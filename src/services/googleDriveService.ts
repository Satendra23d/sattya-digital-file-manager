import {
  CustomFolder,
  DriveStorageQuota,
  DriveVerificationResult,
  FileRecord,
  ManagedFileCategory,
} from '../types/file';
import { detectFileCategory, extractExtension } from './storageAdapter';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';
const DRIVE_ABOUT_API = 'https://www.googleapis.com/drive/v3/about';

export const ROOT_FOLDER_NAME = 'SATTYA ENTERPRISES';

export const CATEGORY_FOLDER_NAMES: Record<ManagedFileCategory, string> = {
  pdf: 'PDF',
  images: 'Images',
  videos: 'Videos',
  audio: 'Audio',
  documents: 'Documents',
  other: 'Other Files',
};

const RESERVED_FOLDER_NAMES = new Set(Object.values(CATEGORY_FOLDER_NAMES));

export type DriveFolderMap = {
  rootFolderId: string;
  subfolders: Record<ManagedFileCategory, string>;
};

export class DriveApiError extends Error {
  readonly status: number;
  readonly isAuthExpired: boolean;

  constructor(message: string, status = 500) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
    this.isAuthExpired = status === 401;
  }
}

interface RawDriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  parents?: string[];
  webViewLink?: string;
  thumbnailLink?: string;
  starred?: boolean;
  trashed?: boolean;
  appProperties?: {
    customName?: string;
    originalName?: string;
    category?: string;
    starred?: string;
  };
}

const FILE_FIELDS =
  'id,name,mimeType,size,createdTime,modifiedTime,parents,webViewLink,thumbnailLink,starred,trashed,appProperties';

async function parseDriveError(res: Response, fallbackMsg: string): Promise<DriveApiError> {
  if (res.status === 401) {
    return new DriveApiError(
      'Your Google session has expired. Please sign in again to continue.',
      401
    );
  }
  if (res.status === 403) {
    return new DriveApiError(
      'Permission denied or Google Drive storage quota reached.',
      403
    );
  }
  try {
    const body = await res.json();
    const apiMessage = body?.error?.message;
    if (apiMessage) {
      return new DriveApiError(apiMessage, res.status);
    }
  } catch {
    // Ignore JSON parse failure
  }
  return new DriveApiError(fallbackMsg, res.status);
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function findFolderByName(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<string | null> {
  const parentClause = parentId
    ? `and '${escapeDriveQueryValue(parentId)}' in parents`
    : `and 'root' in parents`;
  const q = `mimeType = 'application/vnd.google-apps.folder' and name = '${escapeDriveQueryValue(
    folderName
  )}' and trashed = false ${parentClause}`;

  const url = `${DRIVE_FILES_API}?q=${encodeURIComponent(
    q
  )}&fields=files(id,name)&spaces=drive&pageSize=5`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw await parseDriveError(res, `Failed to look up folder "${folderName}" in Google Drive.`);
  }

  const data = (await res.json()) as { files?: Array<{ id: string; name: string }> };
  return data.files && data.files.length > 0 ? data.files[0].id : null;
}

async function createFolder(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<string> {
  const body: Record<string, unknown> = {
    name: folderName,
    mimeType: 'application/vnd.google-apps.folder',
  };
  if (parentId) {
    body.parents = [parentId];
  }

  const res = await fetch(`${DRIVE_FILES_API}?fields=id,name`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw await parseDriveError(res, `Failed to create folder "${folderName}" in Google Drive.`);
  }

  const created = (await res.json()) as { id: string };
  return created.id;
}

async function ensureFolder(
  accessToken: string,
  folderName: string,
  parentId?: string
): Promise<string> {
  const existing = await findFolderByName(accessToken, folderName, parentId);
  if (existing) return existing;
  return createFolder(accessToken, folderName, parentId);
}

/**
 * Ensures the "SATTYA ENTERPRISES" folder and all 6 category subfolders exist in the user's Google Drive.
 */
export async function ensureSattyaFolderStructure(
  accessToken: string
): Promise<DriveFolderMap> {
  const rootFolderId = await ensureFolder(accessToken, ROOT_FOLDER_NAME);

  const entries = Object.entries(CATEGORY_FOLDER_NAMES) as Array<
    [ManagedFileCategory, string]
  >;

  const subfolderPairs = await Promise.all(
    entries.map(async ([category, folderName]) => {
      const id = await ensureFolder(accessToken, folderName, rootFolderId);
      return [category, id] as const;
    })
  );

  const subfolders = Object.fromEntries(subfolderPairs) as Record<
    ManagedFileCategory,
    string
  >;

  return { rootFolderId, subfolders };
}

/**
 * Fetches real account-wide Google Drive storage quota (limit, usage, drive usage, trash).
 * Never invents fake capacity — returns available: false if inaccessible under current permissions.
 */
export async function fetchDriveStorageQuota(
  accessToken: string
): Promise<DriveStorageQuota> {
  try {
    const res = await fetch(
      `${DRIVE_ABOUT_API}?fields=${encodeURIComponent('storageQuota')}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    if (res.status === 401) {
      throw await parseDriveError(res, 'Session expired while checking Drive storage.');
    }
    if (!res.ok) {
      return {
        available: false,
        limitBytes: null,
        usageBytes: null,
        usageInDriveBytes: null,
        usageInTrashBytes: null,
        unavailableReason:
          'Google Account storage summary is not exposed by current Drive permissions.',
      };
    }

    const data = (await res.json()) as {
      storageQuota?: {
        limit?: string;
        usage?: string;
        usageInDrive?: string;
        usageInDriveTrash?: string;
      };
    };

    const q = data.storageQuota;
    if (!q || (q.usage === undefined && q.limit === undefined)) {
      return {
        available: false,
        limitBytes: null,
        usageBytes: null,
        usageInDriveBytes: null,
        usageInTrashBytes: null,
        unavailableReason: 'Storage quota data was not returned by Google Drive.',
      };
    }

    return {
      available: true,
      limitBytes: q.limit !== undefined ? Number(q.limit) : null,
      usageBytes: q.usage !== undefined ? Number(q.usage) : null,
      usageInDriveBytes: q.usageInDrive !== undefined ? Number(q.usageInDrive) : null,
      usageInTrashBytes: q.usageInDriveTrash !== undefined ? Number(q.usageInDriveTrash) : null,
    };
  } catch (err) {
    if (err instanceof DriveApiError && err.isAuthExpired) {
      throw err;
    }
    return {
      available: false,
      limitBytes: null,
      usageBytes: null,
      usageInDriveBytes: null,
      usageInTrashBytes: null,
      unavailableReason: 'Unable to fetch Google Account quota at this moment.',
    };
  }
}

/**
 * Lists user-created custom folders directly inside the "SATTYA ENTERPRISES" root folder.
 */
export async function listCustomDriveFolders(
  accessToken: string,
  folderMap: DriveFolderMap
): Promise<CustomFolder[]> {
  const q = `'${escapeDriveQueryValue(
    folderMap.rootFolderId
  )}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;

  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,createdTime,parents)',
    orderBy: 'createdTime desc',
    pageSize: '100',
    spaces: 'drive',
  });

  const res = await fetch(`${DRIVE_FILES_API}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw await parseDriveError(res, 'Failed to list custom folders in Google Drive.');
  }

  const data = (await res.json()) as {
    files?: Array<{ id: string; name: string; createdTime?: string; parents?: string[] }>;
  };

  return (data.files || [])
    .filter((f) => !RESERVED_FOLDER_NAMES.has(f.name))
    .map((f) => ({
      id: f.id,
      name: f.name,
      parentId: f.parents?.[0],
      createdAt: f.createdTime || new Date().toISOString(),
      source: 'drive' as const,
    }));
}

/**
 * Creates a real custom folder inside the user's SATTYA ENTERPRISES Google Drive folder.
 */
export async function createCustomDriveFolder(
  accessToken: string,
  folderName: string,
  rootFolderId: string
): Promise<CustomFolder> {
  const trimmed = folderName.trim();
  if (!trimmed) {
    throw new DriveApiError('Folder name cannot be empty.', 400);
  }
  if (RESERVED_FOLDER_NAMES.has(trimmed)) {
    throw new DriveApiError(
      `"${trimmed}" is already a built-in category folder.`,
      400
    );
  }

  const existingId = await findFolderByName(accessToken, trimmed, rootFolderId);
  if (existingId) {
    throw new DriveApiError(`A folder named "${trimmed}" already exists.`, 400);
  }

  const id = await createFolder(accessToken, trimmed, rootFolderId);
  return {
    id,
    name: trimmed,
    parentId: rootFolderId,
    createdAt: new Date().toISOString(),
    source: 'drive',
  };
}

function mapRawDriveFile(
  raw: RawDriveFile,
  folderIdToCategory: Map<string, ManagedFileCategory>,
  customFolderIdToName: Map<string, string>,
  ownerUid?: string
): FileRecord {
  const parentId = raw.parents?.[0];
  let category: ManagedFileCategory = 'other';
  const customFolderName = parentId ? customFolderIdToName.get(parentId) : undefined;

  if (parentId && folderIdToCategory.has(parentId)) {
    category = folderIdToCategory.get(parentId)!;
  } else if (
    raw.appProperties?.category &&
    ['pdf', 'images', 'videos', 'audio', 'documents', 'other'].includes(
      raw.appProperties.category
    )
  ) {
    category = raw.appProperties.category as ManagedFileCategory;
  } else {
    category = detectFileCategory(raw.name, raw.mimeType || '');
  }

  const originalName = raw.appProperties?.originalName || raw.name;
  const customName = raw.appProperties?.customName || raw.name;
  const extFromCustom = extractExtension(customName);
  const extFromOrig = extractExtension(originalName);
  const extension = extFromCustom !== 'FILE' ? extFromCustom : extFromOrig;

  const isFavorite =
    raw.starred === true || raw.appProperties?.starred === 'true';

  return {
    id: raw.id,
    driveFileId: raw.id,
    parentFolderId: parentId,
    customFolderName,
    name: customName,
    originalName,
    extension,
    mimeType: raw.mimeType || 'application/octet-stream',
    category,
    sizeBytes: raw.size ? Number(raw.size) : 0,
    uploadedAt: raw.createdTime || raw.modifiedTime || new Date().toISOString(),
    source: 'drive',
    ownerUid,
    isFavorite,
    isTrashed: Boolean(raw.trashed),
    webViewLink: raw.webViewLink,
    thumbnailLink: raw.thumbnailLink,
  };
}

/**
 * Retrieves active or trashed files stored inside the 6 category subfolders
 * and any user-created custom subfolders inside SATTYA ENTERPRISES.
 */
export async function listDriveFiles(
  accessToken: string,
  folderMap: DriveFolderMap,
  ownerUid: string,
  trashed = false,
  customFolders: CustomFolder[] = []
): Promise<FileRecord[]> {
  const folderIdToCategory = new Map<string, ManagedFileCategory>();
  (Object.entries(folderMap.subfolders) as Array<[ManagedFileCategory, string]>).forEach(
    ([category, folderId]) => {
      folderIdToCategory.set(folderId, category);
    }
  );

  const customFolderIdToName = new Map<string, string>();
  customFolders.forEach((cf) => {
    customFolderIdToName.set(cf.id, cf.name);
  });

  const allParentIds = [
    ...Object.values(folderMap.subfolders),
    ...customFolders.map((cf) => cf.id),
  ];

  const parentQueries = allParentIds
    .map((id) => `'${escapeDriveQueryValue(id)}' in parents`)
    .join(' or ');

  const q = `(${parentQueries}) and mimeType != 'application/vnd.google-apps.folder' and trashed = ${trashed ? 'true' : 'false'}`;

  const collected: FileRecord[] = [];
  let pageToken: string | undefined;

  do {
    const params = new URLSearchParams({
      q,
      fields: `nextPageToken,files(${FILE_FIELDS})`,
      orderBy: 'createdTime desc',
      pageSize: '200',
      spaces: 'drive',
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const res = await fetch(`${DRIVE_FILES_API}?${params.toString()}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      throw await parseDriveError(res, 'Failed to fetch files from Google Drive.');
    }

    const data = (await res.json()) as {
      nextPageToken?: string;
      files?: RawDriveFile[];
    };

    for (const item of data.files || []) {
      collected.push(
        mapRawDriveFile(item, folderIdToCategory, customFolderIdToName, ownerUid)
      );
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  return collected;
}

export const MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024; // 500 MB safe browser upload cap

export async function uploadFileToDriveWithProgress(
  accessToken: string,
  file: File,
  customName: string,
  category: ManagedFileCategory,
  folderMap: DriveFolderMap,
  ownerUid: string,
  onProgress: (percent: number) => void,
  customFolder?: CustomFolder
): Promise<FileRecord> {
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new DriveApiError(
      `"${file.name}" exceeds the 500 MB browser upload limit.`,
      400
    );
  }

  const targetFolderId = customFolder?.id || folderMap.subfolders[category];
  const finalCustomName = customName.trim() || file.name;
  const mimeType = file.type || 'application/octet-stream';

  const metadata = {
    name: finalCustomName,
    parents: [targetFolderId],
    mimeType,
    appProperties: {
      customName: finalCustomName,
      originalName: file.name,
      category,
      starred: 'false',
    },
  };

  const initRes = await fetch(
    `${DRIVE_UPLOAD_API}?uploadType=resumable&fields=${encodeURIComponent(FILE_FIELDS)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
        'X-Upload-Content-Type': mimeType,
        'X-Upload-Content-Length': String(file.size),
      },
      body: JSON.stringify(metadata),
    }
  );

  if (!initRes.ok) {
    throw await parseDriveError(initRes, `Could not start upload for "${finalCustomName}".`);
  }

  const uploadUrl = initRes.headers.get('Location');
  if (!uploadUrl) {
    throw new DriveApiError('Google Drive did not return an upload session URL.', 500);
  }

  const uploadedRaw = await new Promise<RawDriveFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', mimeType);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        try {
          resolve(JSON.parse(xhr.responseText) as RawDriveFile);
        } catch {
          reject(new DriveApiError('Invalid response from Google Drive after upload.', 500));
        }
      } else if (xhr.status === 401) {
        reject(
          new DriveApiError(
            'Your Google session expired during upload. Please sign in again.',
            401
          )
        );
      } else {
        reject(
          new DriveApiError(
            `Upload failed (status ${xhr.status}). Please retry.`,
            xhr.status
          )
        );
      }
    };

    xhr.onerror = () => {
      reject(
        new DriveApiError(
          'Network interruption while uploading to Google Drive. Check your connection and retry.',
          0
        )
      );
    };

    xhr.send(file);
  });

  const folderIdToCategory = new Map<string, ManagedFileCategory>();
  (Object.entries(folderMap.subfolders) as Array<[ManagedFileCategory, string]>).forEach(
    ([cat, id]) => folderIdToCategory.set(id, cat)
  );
  const customFolderIdToName = new Map<string, string>();
  if (customFolder) {
    customFolderIdToName.set(customFolder.id, customFolder.name);
  }

  return mapRawDriveFile(
    uploadedRaw,
    folderIdToCategory,
    customFolderIdToName,
    ownerUid
  );
}

export async function renameDriveFile(
  accessToken: string,
  fileId: string,
  newCustomName: string,
  ownerUid: string
): Promise<FileRecord> {
  const trimmed = newCustomName.trim();
  if (!trimmed) {
    throw new DriveApiError('File name cannot be empty.', 400);
  }

  const res = await fetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(FILE_FIELDS)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: trimmed,
        appProperties: {
          customName: trimmed,
        },
      }),
    }
  );

  if (!res.ok) {
    throw await parseDriveError(res, 'Failed to rename file in Google Drive.');
  }

  const raw = (await res.json()) as RawDriveFile;
  return mapRawDriveFile(raw, new Map(), new Map(), ownerUid);
}

export async function moveDriveFile(
  accessToken: string,
  fileId: string,
  oldParentId: string | undefined,
  targetCategory: ManagedFileCategory,
  folderMap: DriveFolderMap,
  ownerUid: string,
  customFolder?: CustomFolder
): Promise<FileRecord> {
  const targetFolderId = customFolder?.id || folderMap.subfolders[targetCategory];
  const params = new URLSearchParams({
    addParents: targetFolderId,
    fields: FILE_FIELDS,
  });
  if (oldParentId && oldParentId !== targetFolderId) {
    params.set('removeParents', oldParentId);
  }

  const res = await fetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?${params.toString()}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        appProperties: {
          category: targetCategory,
        },
      }),
    }
  );

  if (!res.ok) {
    throw await parseDriveError(res, 'Failed to move file in Google Drive.');
  }

  const raw = (await res.json()) as RawDriveFile;
  const folderIdToCategory = new Map<string, ManagedFileCategory>();
  (Object.entries(folderMap.subfolders) as Array<[ManagedFileCategory, string]>).forEach(
    ([cat, id]) => folderIdToCategory.set(id, cat)
  );
  const customFolderIdToName = new Map<string, string>();
  if (customFolder) {
    customFolderIdToName.set(customFolder.id, customFolder.name);
  }
  return mapRawDriveFile(raw, folderIdToCategory, customFolderIdToName, ownerUid);
}

export async function toggleDriveFavorite(
  accessToken: string,
  fileId: string,
  nextFavorite: boolean
): Promise<void> {
  const res = await fetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?fields=id,starred,appProperties`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        starred: nextFavorite,
        appProperties: {
          starred: nextFavorite ? 'true' : 'false',
        },
      }),
    }
  );

  if (!res.ok) {
    throw await parseDriveError(res, 'Failed to update favorite status in Google Drive.');
  }
}

export async function setDriveFileTrashed(
  accessToken: string,
  fileId: string,
  trashed: boolean
): Promise<void> {
  const res = await fetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?fields=id,trashed`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ trashed }),
    }
  );

  if (!res.ok) {
    throw await parseDriveError(
      res,
      trashed ? 'Failed to move file to Trash in Google Drive.' : 'Failed to restore file from Trash.'
    );
  }
}

export async function deleteDriveFilePermanently(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`${DRIVE_FILES_API}/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok && res.status !== 404) {
    throw await parseDriveError(res, 'Failed to permanently delete file from Google Drive.');
  }
}

export async function fetchDriveFileBlob(
  accessToken: string,
  fileId: string
): Promise<Blob> {
  const res = await fetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    throw await parseDriveError(res, 'Failed to download file content from Google Drive.');
  }

  return res.blob();
}

/**
 * Runs a real end-to-end Google Drive write -> read -> delete verification roundtrip
 * inside the user's SATTYA ENTERPRISES folder so cloud connectivity is genuinely verified.
 */
export async function verifyDriveConnectionRoundtrip(
  accessToken: string,
  folderMap: DriveFolderMap,
  ownerUid: string
): Promise<DriveVerificationResult> {
  const testBlob = new Blob(['sattya-drive-health-check'], { type: 'text/plain' });
  const testFile = new File([testBlob], '.sattya_connection_check.txt', {
    type: 'text/plain',
  });

  const uploaded = await uploadFileToDriveWithProgress(
    accessToken,
    testFile,
    '.sattya_connection_check.txt',
    'other',
    folderMap,
    ownerUid,
    () => {}
  );

  const retrievedBlob = await fetchDriveFileBlob(accessToken, uploaded.driveFileId || uploaded.id);
  if (!retrievedBlob || retrievedBlob.size === 0) {
    throw new DriveApiError('Verification file could not be read back from Google Drive.', 500);
  }

  await deleteDriveFilePermanently(accessToken, uploaded.driveFileId || uploaded.id);

  return {
    success: true,
    testedAt: new Date().toISOString(),
    message: 'Verified real upload, retrieval, and cleanup in your Google Drive.',
    folderCount: Object.keys(folderMap.subfolders).length,
  };
}
