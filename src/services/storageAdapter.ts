import { CustomFolder, FileRecord, ManagedFileCategory } from '../types/file';

export const FREE_DRIVE_QUOTA_BYTES = 15 * 1024 * 1024 * 1024; // 15 GB standard Google Drive free tier

export function detectFileCategory(fileName: string, mimeType: string): ManagedFileCategory {
  const lowerName = fileName.toLowerCase();
  const ext = lowerName.includes('.') ? lowerName.split('.').pop() || '' : '';
  const mime = mimeType.toLowerCase();

  if (mime === 'application/pdf' || ext === 'pdf') {
    return 'pdf';
  }
  if (
    mime.startsWith('image/') ||
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'avif'].includes(ext)
  ) {
    return 'images';
  }
  if (
    mime.startsWith('video/') ||
    ['mp4', 'mov', 'mkv', 'webm', 'avi', 'm4v'].includes(ext)
  ) {
    return 'videos';
  }
  if (
    mime.startsWith('audio/') ||
    ['mp3', 'wav', 'aac', 'ogg', 'm4a', 'flac'].includes(ext)
  ) {
    return 'audio';
  }
  if (
    mime.includes('wordprocessingml') ||
    mime.includes('spreadsheetml') ||
    mime.includes('presentationml') ||
    mime === 'application/msword' ||
    mime === 'application/vnd.ms-excel' ||
    mime === 'application/vnd.ms-powerpoint' ||
    mime === 'text/plain' ||
    mime === 'text/csv' ||
    ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf', 'odt', 'ods', 'odp', 'md'].includes(ext)
  ) {
    return 'documents';
  }
  return 'other';
}

export function extractExtension(fileName: string): string {
  const parts = fileName.split('.');
  if (parts.length > 1) {
    return parts.pop()?.toUpperCase() || 'FILE';
  }
  return 'FILE';
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = bytes / Math.pow(k, i);
  return `${val >= 100 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${sizes[i]}`;
}

export function formatUploadDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function createSampleWavBlobUrl(frequencyHz = 440, durationSec = 4): string {
  if (typeof window === 'undefined') return '';
  const sampleRate = 22050;
  const numSamples = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const notes = [frequencyHz, frequencyHz * 1.25, frequencyHz * 1.5, frequencyHz * 2];
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIndex = Math.min(notes.length - 1, Math.floor(t));
    const localT = t - noteIndex;
    const envelope = Math.sin(Math.min(1, localT * 6) * (Math.PI / 2)) * Math.exp(-localT * 1.6);
    const sample = Math.sin(2 * Math.PI * notes[noteIndex] * t) * 0.25 * envelope;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function getInitialDemoFiles(): FileRecord[] {
  const sampleAudioUrl1 = createSampleWavBlobUrl(392, 4);

  return [
    {
      id: 'demo-pdf-1',
      name: 'Sattya_Enterprises_Annual_Audit_2026.pdf',
      originalName: 'Annual_Audit_Draft_v3.pdf',
      extension: 'PDF',
      mimeType: 'application/pdf',
      category: 'pdf',
      sizeBytes: 3_482_110,
      uploadedAt: '2026-12-14T09:30:00Z',
      source: 'demo',
      isFavorite: true,
      isTrashed: false,
      pdfSummary: {
        pages: 24,
        author: 'Finance & Compliance Office',
        department: 'Corporate Accounting',
        excerpt: [
          'Executive Financial Overview — Fiscal Year 2026 consolidated statements and quarterly working capital schedule.',
          'All regional distribution branches achieved 99.4% inventory reconciliation accuracy across audited warehouse zones.',
        ],
      },
    },
    {
      id: 'demo-img-1',
      name: 'Corporate_Headquarters_Exterior.jpg',
      originalName: 'IMG_20261216_HQ.jpg',
      extension: 'JPG',
      mimeType: 'image/jpeg',
      category: 'images',
      sizeBytes: 2_845_000,
      uploadedAt: '2026-12-16T11:20:00Z',
      source: 'demo',
      isFavorite: true,
      isTrashed: false,
      previewUrl: '/src/assets/images/sample_corporate_hq_1797536576772.jpg',
      dimensionsLabel: '1920 × 1080',
    },
    {
      id: 'demo-img-2',
      name: 'Product_Catalog_Print_Proof.jpg',
      originalName: 'Catalog_Scan_02.jpg',
      extension: 'JPG',
      mimeType: 'image/jpeg',
      category: 'images',
      sizeBytes: 1_960_400,
      uploadedAt: '2026-12-12T16:45:00Z',
      source: 'demo',
      isFavorite: false,
      isTrashed: false,
      previewUrl: '/src/assets/images/sample_product_catalog_1797536577028.jpg',
      dimensionsLabel: '1600 × 1200',
    },
    {
      id: 'demo-vid-1',
      name: 'Q4_Leadership_Keynote_Briefing.mp4',
      originalName: 'Keynote_2026_Final.mp4',
      extension: 'MP4',
      mimeType: 'video/mp4',
      category: 'videos',
      sizeBytes: 48_650_000,
      uploadedAt: '2026-12-15T17:05:00Z',
      source: 'demo',
      isFavorite: false,
      isTrashed: false,
      posterUrl: '/src/assets/images/sample_video_keynote_1797536578596.jpg',
      durationLabel: '04:32',
      dimensionsLabel: '1920 × 1080',
    },
    {
      id: 'demo-aud-1',
      name: 'Executive_Board_Meeting_Recording.wav',
      originalName: 'Voice_Memo_1213.wav',
      extension: 'WAV',
      mimeType: 'audio/wav',
      category: 'audio',
      sizeBytes: 4_520_000,
      uploadedAt: '2026-12-13T15:40:00Z',
      source: 'demo',
      isFavorite: false,
      isTrashed: false,
      previewUrl: sampleAudioUrl1,
      durationLabel: '00:04 (Demo Chime)',
    },
    {
      id: 'demo-doc-1',
      name: 'Q1_2027_Operations_Roadmap.docx',
      originalName: 'Operations_Plan_2027.docx',
      extension: 'DOCX',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      category: 'documents',
      sizeBytes: 642_300,
      uploadedAt: '2026-12-16T18:10:00Z',
      source: 'demo',
      isFavorite: true,
      isTrashed: false,
      textContent: [
        'SATTYA ENTERPRISES — Q1 2027 OPERATIONS ROADMAP',
        '',
        '1. Consolidate regional supplier invoices into the central Google Drive archive.',
        '2. Standardize file naming across Finance, Operations, and Client Relations.',
      ].join('\n'),
    },
    {
      id: 'demo-other-1',
      name: 'Warehouse_Scanner_Config_Bundle.zip',
      originalName: 'scanner_presets_v2.zip',
      extension: 'ZIP',
      mimeType: 'application/zip',
      category: 'other',
      sizeBytes: 912_400,
      uploadedAt: '2026-12-11T10:15:00Z',
      source: 'demo',
      isFavorite: false,
      isTrashed: false,
    },
  ];
}

export class LocalPreviewStorageProvider {
  private files: FileRecord[];
  private folders: CustomFolder[];

  constructor(initialFiles?: FileRecord[]) {
    this.files = initialFiles ?? getInitialDemoFiles();
    this.folders = [
      {
        id: 'demo-folder-invoices',
        name: 'Client Invoices 2026',
        createdAt: '2026-12-10T09:00:00Z',
        source: 'demo',
      },
    ];
  }

  async listFiles(trashed = false): Promise<FileRecord[]> {
    return this.files.filter((f) => Boolean(f.isTrashed) === trashed);
  }

  async listFolders(): Promise<CustomFolder[]> {
    return [...this.folders];
  }

  async createFolder(name: string): Promise<CustomFolder> {
    const trimmed = name.trim();
    const created: CustomFolder = {
      id: `demo-folder-${Date.now()}`,
      name: trimmed,
      createdAt: new Date().toISOString(),
      source: 'demo',
    };
    this.folders = [created, ...this.folders];
    return created;
  }

  async uploadFile(
    file: File,
    customName: string,
    category: ManagedFileCategory,
    customFolderId?: string
  ): Promise<FileRecord> {
    const extension = extractExtension(customName || file.name);
    const objectUrl = URL.createObjectURL(file);

    let textContent: string | undefined;
    if (
      category === 'documents' &&
      file.size <= 512 * 1024 &&
      (file.type.startsWith('text/') ||
        ['txt', 'md', 'csv', 'json', 'log', 'xml'].includes(extension.toLowerCase()))
    ) {
      try {
        textContent = await file.text();
      } catch {
        textContent = undefined;
      }
    }

    const folderObj = customFolderId
      ? this.folders.find((fl) => fl.id === customFolderId)
      : undefined;

    const record: FileRecord = {
      id: `demo-session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: customName.trim() || file.name,
      originalName: file.name,
      extension,
      mimeType: file.type || 'application/octet-stream',
      category,
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
      source: 'session',
      isFavorite: false,
      isTrashed: false,
      parentFolderId: folderObj?.id,
      customFolderName: folderObj?.name,
      previewUrl: objectUrl,
      textContent,
    };

    this.files = [record, ...this.files];
    return record;
  }

  async renameFile(fileId: string, newName: string): Promise<FileRecord | null> {
    const trimmed = newName.trim();
    if (!trimmed) return null;
    let updated: FileRecord | null = null;
    this.files = this.files.map((item) => {
      if (item.id !== fileId) return item;
      const newExt = extractExtension(trimmed);
      updated = {
        ...item,
        name: trimmed,
        extension: newExt === 'FILE' ? item.extension : newExt,
      };
      return updated;
    });
    return updated;
  }

  async moveFile(
    fileId: string,
    category: ManagedFileCategory,
    customFolderId?: string
  ): Promise<FileRecord | null> {
    const folderObj = customFolderId
      ? this.folders.find((fl) => fl.id === customFolderId)
      : undefined;
    let updated: FileRecord | null = null;
    this.files = this.files.map((item) => {
      if (item.id !== fileId) return item;
      updated = {
        ...item,
        category,
        parentFolderId: folderObj?.id,
        customFolderName: folderObj?.name,
      };
      return updated;
    });
    return updated;
  }

  async toggleFavorite(fileId: string, nextFavorite: boolean): Promise<void> {
    this.files = this.files.map((item) =>
      item.id === fileId ? { ...item, isFavorite: nextFavorite } : item
    );
  }

  async setTrashed(fileId: string, trashed: boolean): Promise<void> {
    this.files = this.files.map((item) =>
      item.id === fileId ? { ...item, isTrashed: trashed } : item
    );
  }

  async deleteFilePermanently(fileId: string): Promise<boolean> {
    const target = this.files.find((f) => f.id === fileId);
    if (!target) return false;
    if (target.source === 'session' && target.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(target.previewUrl);
    }
    this.files = this.files.filter((f) => f.id !== fileId);
    return true;
  }

  async downloadFile(file: FileRecord): Promise<void> {
    if (file.previewUrl) {
      const link = document.createElement('a');
      link.href = file.previewUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    const content =
      file.textContent ||
      (file.pdfSummary
        ? [
            `SATTYA ENTERPRISES — DEMO PREVIEW`,
            `File: ${file.name}`,
            `Original: ${file.originalName}`,
            ...file.pdfSummary.excerpt,
          ].join('\n\n')
        : `SATTYA ENTERPRISES Demo File: ${file.name}`);

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name.endsWith('.pdf') ? `${file.name}.txt` : file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
