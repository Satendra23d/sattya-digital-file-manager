export type NavSection =
  | 'dashboard'
  | 'all'
  | 'documents'
  | 'pdf'
  | 'images'
  | 'videos'
  | 'audio'
  | 'other'
  | 'favorites'
  | 'trash'
  | 'settings';

export type FileCategory =
  | 'all'
  | 'pdf'
  | 'images'
  | 'videos'
  | 'audio'
  | 'documents'
  | 'other';

export type ManagedFileCategory = Exclude<FileCategory, 'all'>;

export type SortField = 'name' | 'date' | 'size' | 'type';
export type SortDirection = 'asc' | 'desc';
export type ViewMode = 'list' | 'grid';
export type DateFilter = 'all' | 'today' | '7d' | '30d' | 'year';

export interface CustomFolder {
  id: string;
  name: string;
  parentId?: string;
  createdAt: string;
  source: 'drive' | 'demo';
}

export interface DriveStorageQuota {
  available: boolean;
  limitBytes: number | null;
  usageBytes: number | null;
  usageInDriveBytes: number | null;
  usageInTrashBytes: number | null;
  unavailableReason?: string;
}

export interface DashboardWidgetPrefs {
  showWelcomeGuide: boolean;
  showCategoryCards: boolean;
  showRecentUploads: boolean;
  showRecentlyOpened: boolean;
  showStorageChart: boolean;
  showRecentActivity: boolean;
}

export interface FileRecord {
  id: string;
  name: string;
  originalName: string;
  extension: string;
  mimeType: string;
  category: ManagedFileCategory;
  sizeBytes: number;
  uploadedAt: string;
  source: 'drive' | 'demo' | 'session';
  ownerUid?: string;
  isFavorite?: boolean;
  isTrashed?: boolean;
  driveFileId?: string;
  parentFolderId?: string;
  customFolderName?: string;
  webViewLink?: string;
  thumbnailLink?: string;
  previewUrl?: string;
  posterUrl?: string;
  textContent?: string;
  pdfSummary?: {
    pages: number;
    author: string;
    department: string;
    excerpt: string[];
  };
  durationLabel?: string;
  dimensionsLabel?: string;
}

export interface ActivityEvent {
  id: string;
  action:
    | 'upload'
    | 'rename'
    | 'move'
    | 'delete'
    | 'download'
    | 'sync'
    | 'favorite'
    | 'restore'
    | 'folder'
    | 'preview';
  description: string;
  timestamp: string;
  category?: ManagedFileCategory;
}

export interface UploadQueueItem {
  id: string;
  file: File;
  customName: string;
  originalName: string;
  category: ManagedFileCategory;
  targetFolderId?: string;
  sizeBytes: number;
  progress: number;
  status: 'pending' | 'uploading' | 'completed' | 'error';
  errorMessage?: string;
  isDuplicate?: boolean;
}

export interface GoogleUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

export interface DriveVerificationResult {
  success: boolean;
  testedAt: string;
  message: string;
  folderCount: number;
}
