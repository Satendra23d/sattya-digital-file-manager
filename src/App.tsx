import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  Bell,
  Download,
  Folder,
  FolderInput,
  FolderPlus,
  Info,
  LayoutDashboard,
  LayoutGrid,
  List,
  Loader2,
  Menu,
  Moon,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ActivityEvent,
  CustomFolder,
  DashboardWidgetPrefs,
  DateFilter,
  DriveStorageQuota,
  DriveVerificationResult,
  FileRecord,
  GoogleUserProfile,
  ManagedFileCategory,
  NavSection,
  SortDirection,
  SortField,
  UploadQueueItem,
  ViewMode,
} from './types/file';
import {
  detectFileCategory,
  LocalPreviewStorageProvider,
} from './services/storageAdapter';
import {
  clearInMemoryToken,
  getAccessToken,
  getCurrentUserUid,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from './services/googleAuth';
import {
  createCustomDriveFolder,
  deleteDriveFilePermanently,
  DriveApiError,
  DriveFolderMap,
  ensureSattyaFolderStructure,
  fetchDriveFileBlob,
  fetchDriveStorageQuota,
  listCustomDriveFolders,
  listDriveFiles,
  MAX_UPLOAD_SIZE_BYTES,
  moveDriveFile,
  renameDriveFile,
  setDriveFileTrashed,
  toggleDriveFavorite,
  uploadFileToDriveWithProgress,
  verifyDriveConnectionRoundtrip,
} from './services/googleDriveService';
import { OFFICIAL_LOGO_SRC } from './components/BrandLogo';
import { Sidebar } from './components/Sidebar';
import { DashboardOverview } from './components/DashboardOverview';
import { FileBrowser } from './components/FileBrowser';
import { FileDetailsPanel } from './components/FileDetailsPanel';
import { FilePreviewModal } from './components/FilePreviewModal';
import { UploadModal } from './components/UploadModal';
import { UserProfileMenu } from './components/UserProfileMenu';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsView } from './components/SettingsView';
import {
  CreateFolderModal,
  DeleteModal,
  MoveModal,
  RenameModal,
} from './components/FileActionModals';
import { LoginScreen } from './components/LoginScreen';

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  all: 'All Files',
  documents: 'Documents',
  pdf: 'PDF Files',
  images: 'Images',
  videos: 'Videos',
  audio: 'Audio',
  other: 'Other Files',
  favorites: 'Favorites',
  trash: 'Recently Deleted',
  settings: 'Settings',
};

const CATEGORY_LABELS: Record<ManagedFileCategory, string> = {
  pdf: 'PDF Files',
  images: 'Images',
  videos: 'Videos',
  audio: 'Audio',
  documents: 'Documents',
  other: 'Other Files',
};

const DEFAULT_WIDGET_PREFS: DashboardWidgetPrefs = {
  showWelcomeGuide: true,
  showCategoryCards: true,
  showRecentUploads: true,
  showRecentlyOpened: true,
  showStorageChart: true,
  showRecentActivity: true,
};

function readWidgetPrefs(scopeKey: string): DashboardWidgetPrefs {
  if (typeof window === 'undefined') return DEFAULT_WIDGET_PREFS;
  try {
    const raw = localStorage.getItem(`sattya_dashboard_prefs_${scopeKey}`);
    if (!raw) return DEFAULT_WIDGET_PREFS;
    const parsed = JSON.parse(raw) as Partial<DashboardWidgetPrefs>;
    return { ...DEFAULT_WIDGET_PREFS, ...parsed };
  } catch {
    return DEFAULT_WIDGET_PREFS;
  }
}

function readRecentlyOpenedIds(scopeKey: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`sattya_recent_opened_${scopeKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string').slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

export default function App() {
  const demoStorageRef = useRef<LocalPreviewStorageProvider | null>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const bellMenuRef = useRef<HTMLDivElement>(null);

  // Auth & Mode state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [user, setUser] = useState<GoogleUserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Drive state
  const [folderMap, setFolderMap] = useState<DriveFolderMap | null>(null);
  const [customFolders, setCustomFolders] = useState<CustomFolder[]>([]);
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [trashedFiles, setTrashedFiles] = useState<FileRecord[]>([]);
  const [driveQuota, setDriveQuota] = useState<DriveStorageQuota | null>(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] =
    useState<DriveVerificationResult | null>(null);
  const [recentActivity, setRecentActivity] = useState<ActivityEvent[]>([]);

  // Navigation / Filter / View state
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [selectedFolderFilter, setSelectedFolderFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [globalSearchEnabled, setGlobalSearchEnabled] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Per-user UI preferences (never stores tokens/secrets)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('sattya_sidebar_collapsed') === 'true';
  });
  const [widgetPrefs, setWidgetPrefs] = useState<DashboardWidgetPrefs>(DEFAULT_WIDGET_PREFS);
  const [recentlyOpenedIds, setRecentlyOpenedIds] = useState<string[]>([]);

  // Theme state
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('sattya_theme') === 'dark';
  });

  // UI / Modals state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounterRef = useRef(0);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);
  const [detailsFile, setDetailsFile] = useState<FileRecord | null>(null);
  const [createFolderModalOpen, setCreateFolderModalOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<FileRecord | null>(null);
  const [moveTargets, setMoveTargets] = useState<FileRecord[]>([]);
  const [deleteTargets, setDeleteTargets] = useState<FileRecord[]>([]);
  const [deleteModalMode, setDeleteModalMode] = useState<'trash' | 'permanent'>('trash');
  const [isMutating, setIsMutating] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const prefScopeKey = isDemoMode ? 'demo' : user?.uid || 'guest';

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
  }, []);

  const recordActivity = useCallback(
    (action: ActivityEvent['action'], description: string, category?: ManagedFileCategory) => {
      setRecentActivity((prev) => [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          action,
          description,
          timestamp: new Date().toISOString(),
          category,
        },
        ...prev.slice(0, 19),
      ]);
    },
    []
  );

  // Sync theme
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('sattya_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('sattya_theme', 'light');
    }
  }, [isDark]);

  // Persist sidebar collapsed state
  useEffect(() => {
    localStorage.setItem('sattya_sidebar_collapsed', sidebarCollapsed ? 'true' : 'false');
  }, [sidebarCollapsed]);

  // Load per-user dashboard widget prefs & recently opened IDs when active workspace changes
  useEffect(() => {
    if (needsAuth && !isDemoMode) {
      setWidgetPrefs(DEFAULT_WIDGET_PREFS);
      setRecentlyOpenedIds([]);
      return;
    }
    setWidgetPrefs(readWidgetPrefs(prefScopeKey));
    setRecentlyOpenedIds(readRecentlyOpenedIds(prefScopeKey));
  }, [isDemoMode, needsAuth, prefScopeKey]);

  const handleUpdateWidgetPrefs = useCallback(
    (patch: Partial<DashboardWidgetPrefs>) => {
      setWidgetPrefs((prev) => {
        const next = { ...prev, ...patch };
        try {
          localStorage.setItem(`sattya_dashboard_prefs_${prefScopeKey}`, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [prefScopeKey]
  );

  const handleResetDashboardPrefs = useCallback(() => {
    setWidgetPrefs(DEFAULT_WIDGET_PREFS);
    try {
      localStorage.setItem(
        `sattya_dashboard_prefs_${prefScopeKey}`,
        JSON.stringify(DEFAULT_WIDGET_PREFS)
      );
    } catch {
      // Ignore storage quota errors
    }
    showToast('Dashboard widgets restored to default.');
  }, [prefScopeKey, showToast]);

  const clearWorkspaceData = useCallback(() => {
    setFolderMap(null);
    setCustomFolders([]);
    setSelectedFolderFilter('');
    setFiles([]);
    setTrashedFiles([]);
    setDriveQuota(null);
    setSelectedIds(new Set());
    setPreviewFile(null);
    setDetailsFile(null);
    setRecentlyOpenedIds([]);
    setVerificationResult(null);
    setRecentActivity([]);
    setNotificationsOpen(false);
  }, []);

  const handleSessionExpired = useCallback(() => {
    clearInMemoryToken();
    setAccessToken(null);
    setUser(null);
    clearWorkspaceData();
    setNeedsAuth(true);
    setIsDemoMode(false);
    setAuthNotice('Your Google session expired. Please sign in with Google again to continue.');
  }, [clearWorkspaceData]);

  /**
   * Verifies both Google OAuth access token and active Firebase user UID match
   * before any private Drive read or mutation.
   */
  const assertAuthorizedSession = useCallback(
    (explicitUserUid?: string, explicitToken?: string): { token: string; uid: string } | null => {
      const token = explicitToken || getAccessToken() || accessToken;
      const activeUid = getCurrentUserUid();
      const targetUid = explicitUserUid || user?.uid;

      if (!token || !activeUid || !targetUid || activeUid !== targetUid) {
        handleSessionExpired();
        return null;
      }
      return { token, uid: activeUid };
    },
    [accessToken, handleSessionExpired, user?.uid]
  );

  const syncDriveWorkspace = useCallback(
    async (token: string, ownerUid: string) => {
      const session = assertAuthorizedSession(ownerUid, token);
      if (!session) return;

      setIsLoadingFiles(true);
      setDriveError(null);
      try {
        const structure = await ensureSattyaFolderStructure(session.token);
        if (getCurrentUserUid() !== session.uid) {
          handleSessionExpired();
          return;
        }
        setFolderMap(structure);

        const folders = await listCustomDriveFolders(session.token, structure);
        if (getCurrentUserUid() !== session.uid) {
          handleSessionExpired();
          return;
        }
        setCustomFolders(folders);

        const [activeDriveFiles, trashedDriveFiles, quota] = await Promise.all([
          listDriveFiles(session.token, structure, session.uid, false, folders),
          listDriveFiles(session.token, structure, session.uid, true, folders),
          fetchDriveStorageQuota(session.token),
        ]);

        if (getCurrentUserUid() !== session.uid) {
          handleSessionExpired();
          return;
        }

        setFiles(activeDriveFiles);
        setTrashedFiles(trashedDriveFiles);
        setDriveQuota(quota);
        recordActivity(
          'sync',
          `Synced ${activeDriveFiles.length} active file(s) from Google Drive`
        );
      } catch (err) {
        if (err instanceof DriveApiError && err.isAuthExpired) {
          handleSessionExpired();
          return;
        }
        setDriveError(
          err instanceof Error
            ? err.message
            : 'Unable to load files from Google Drive. Check your connection and retry.'
        );
      } finally {
        setIsLoadingFiles(false);
      }
    },
    [assertAuthorizedSession, handleSessionExpired, recordActivity]
  );

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setIsDemoMode(false);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        setVerificationResult(null);
        syncDriveWorkspace(token, signedInUser.uid);
      },
      (firebaseUserPresentWithoutToken) => {
        if (!isDemoMode) {
          setUser(null);
          setAccessToken(null);
          clearWorkspaceData();
          setNeedsAuth(true);
          if (firebaseUserPresentWithoutToken) {
            setAuthNotice(
              'For security, please click "Sign in with Google" to reconnect your private Google Drive session.'
            );
          }
        }
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [clearWorkspaceData, isDemoMode, syncDriveWorkspace]);

  // Close activity bell popover on outside click or Escape, plus keyboard shortcuts
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (bellMenuRef.current && !bellMenuRef.current.contains(e.target as Node)) {
        setNotificationsOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotificationsOpen(false);
        return;
      }

      if (needsAuth) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isTyping =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (isTyping) return;

      const hasModalOpen =
        uploadModalOpen ||
        Boolean(previewFile) ||
        Boolean(detailsFile) ||
        createFolderModalOpen ||
        Boolean(renameTarget) ||
        moveTargets.length > 0 ||
        deleteTargets.length > 0;

      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        if (desktopSearchInputRef.current && desktopSearchInputRef.current.offsetParent !== null) {
          desktopSearchInputRef.current.focus();
        } else {
          mobileSearchInputRef.current?.focus();
        }
      } else if ((e.key === 'u' || e.key === 'U') && !hasModalOpen && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setUploadModalOpen(true);
      }
    };

    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    createFolderModalOpen,
    deleteTargets.length,
    detailsFile,
    moveTargets.length,
    needsAuth,
    previewFile,
    renameTarget,
    uploadModalOpen,
  ]);

  const handleGoogleSignIn = async (switchAccount = false) => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn(switchAccount);
      clearWorkspaceData();
      setActiveSection('dashboard');

      setUser(result.user);
      setAccessToken(result.accessToken);
      setIsDemoMode(false);
      setNeedsAuth(false);
      await syncDriveWorkspace(result.accessToken, result.user.uid);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setAuthNotice(
        msg.includes('popup')
          ? 'Sign-in pop-up was closed or blocked. Please allow pop-ups and try again.'
          : msg
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEnterDemoMode = async () => {
    demoStorageRef.current = new LocalPreviewStorageProvider();
    const [demoFiles, demoTrash, demoFolders] = await Promise.all([
      demoStorageRef.current.listFiles(false),
      demoStorageRef.current.listFiles(true),
      demoStorageRef.current.listFolders(),
    ]);
    clearWorkspaceData();
    setIsDemoMode(true);
    setNeedsAuth(false);
    setUser(null);
    setAccessToken(null);
    setDriveError(null);
    setFiles(demoFiles);
    setTrashedFiles(demoTrash);
    setCustomFolders(demoFolders);
    setDriveQuota({
      available: false,
      limitBytes: null,
      usageBytes: null,
      usageInDriveBytes: null,
      usageInTrashBytes: null,
      unavailableReason: 'Offline Demo Mode does not connect to Google Drive quota.',
    });
    setActiveSection('dashboard');
    setRecentActivity([
      {
        id: 'demo-init',
        action: 'sync',
        description: 'Opened Offline Demo Mode with sample files',
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleSignOut = async () => {
    clearWorkspaceData();
    setDriveError(null);
    setAuthNotice(null);
    setSearchQuery('');
    setActiveSection('dashboard');
    if (isDemoMode) {
      setIsDemoMode(false);
      setNeedsAuth(true);
      return;
    }
    await logoutGoogle();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
  };

  // Strict per-user filtering safeguard on active and trashed lists
  const scopedFiles = useMemo(() => {
    if (isDemoMode) return files;
    if (!user?.uid) return [];
    return files.filter((f) => !f.ownerUid || f.ownerUid === user.uid);
  }, [files, isDemoMode, user?.uid]);

  const scopedTrashedFiles = useMemo(() => {
    if (isDemoMode) return trashedFiles;
    if (!user?.uid) return [];
    return trashedFiles.filter((f) => !f.ownerUid || f.ownerUid === user.uid);
  }, [trashedFiles, isDemoMode, user?.uid]);

  const recentlyOpenedFiles = useMemo(() => {
    if (recentlyOpenedIds.length === 0) return [];
    const byId = new Map(scopedFiles.map((f) => [f.id, f]));
    return recentlyOpenedIds
      .map((id) => byId.get(id))
      .filter((f): f is FileRecord => Boolean(f));
  }, [recentlyOpenedIds, scopedFiles]);

  // Computed metrics
  const sectionCounts = useMemo(() => {
    const counts = {
      all: scopedFiles.length,
      pdf: 0,
      images: 0,
      videos: 0,
      audio: 0,
      documents: 0,
      other: 0,
      favorites: 0,
      trash: scopedTrashedFiles.length,
    };
    for (const file of scopedFiles) {
      counts[file.category] += 1;
      if (file.isFavorite) {
        counts.favorites += 1;
      }
    }
    return counts;
  }, [scopedFiles, scopedTrashedFiles]);

  const categorySizes = useMemo(() => {
    const sizes: Record<ManagedFileCategory, number> = {
      pdf: 0,
      images: 0,
      videos: 0,
      audio: 0,
      documents: 0,
      other: 0,
    };
    for (const file of scopedFiles) {
      sizes[file.category] += file.sizeBytes;
    }
    return sizes;
  }, [scopedFiles]);

  const totalSizeBytes = useMemo(
    () => scopedFiles.reduce((sum, item) => sum + item.sizeBytes, 0),
    [scopedFiles]
  );

  // Smart Global Search + Section + Custom Folder + Date + Sort
  const visibleFiles = useMemo(() => {
    const sourceList = activeSection === 'trash' ? scopedTrashedFiles : scopedFiles;
    const query = searchQuery.trim().toLowerCase();
    const isSearchingGlobally =
      activeSection !== 'trash' && Boolean(query) && globalSearchEnabled;
    const now = Date.now();

    const filtered = sourceList.filter((file) => {
      let matchesSection = true;
      if (!isSearchingGlobally) {
        if (activeSection === 'favorites') {
          matchesSection = Boolean(file.isFavorite);
        } else if (
          activeSection !== 'dashboard' &&
          activeSection !== 'all' &&
          activeSection !== 'trash' &&
          activeSection !== 'settings'
        ) {
          matchesSection = file.category === activeSection;
        }
      }

      const matchesFolder =
        activeSection === 'trash' ||
        !selectedFolderFilter ||
        file.parentFolderId === selectedFolderFilter;

      const matchesSearch =
        !query ||
        file.name.toLowerCase().includes(query) ||
        file.originalName.toLowerCase().includes(query) ||
        file.extension.toLowerCase().includes(query) ||
        (file.customFolderName && file.customFolderName.toLowerCase().includes(query)) ||
        CATEGORY_LABELS[file.category].toLowerCase().includes(query);

      let matchesDate = true;
      if (dateFilter !== 'all') {
        const uploadedMs = new Date(file.uploadedAt).getTime();
        const diffMs = now - uploadedMs;
        if (dateFilter === 'today') matchesDate = diffMs <= 24 * 60 * 60 * 1000;
        else if (dateFilter === '7d') matchesDate = diffMs <= 7 * 24 * 60 * 60 * 1000;
        else if (dateFilter === '30d') matchesDate = diffMs <= 30 * 24 * 60 * 60 * 1000;
        else if (dateFilter === 'year') {
          matchesDate = new Date(file.uploadedAt).getFullYear() === new Date().getFullYear();
        }
      }

      return matchesSection && matchesFolder && matchesSearch && matchesDate;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') {
        cmp = a.name.localeCompare(b.name);
      } else if (sortField === 'size') {
        cmp = a.sizeBytes - b.sizeBytes;
      } else if (sortField === 'type') {
        cmp = a.extension.localeCompare(b.extension);
      } else {
        cmp = new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime();
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [
    activeSection,
    scopedFiles,
    scopedTrashedFiles,
    selectedFolderFilter,
    searchQuery,
    globalSearchEnabled,
    dateFilter,
    sortField,
    sortDirection,
  ]);

  const handleOpenPreview = useCallback(
    (file: FileRecord) => {
      setPreviewFile(file);
      setRecentlyOpenedIds((prev) => {
        const next = [file.id, ...prev.filter((id) => id !== file.id)].slice(0, 8);
        try {
          localStorage.setItem(`sattya_recent_opened_${prefScopeKey}`, JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    },
    [prefScopeKey]
  );

  // Create custom folder
  const handleCreateFolderConfirm = async (folderName: string) => {
    setIsMutating(true);
    try {
      if (isDemoMode && demoStorageRef.current) {
        const created = await demoStorageRef.current.createFolder(folderName);
        setCustomFolders(await demoStorageRef.current.listFolders());
        recordActivity('folder', `Created folder "${created.name}" (Demo)`);
        showToast(`Created folder "${created.name}".`);
        setCreateFolderModalOpen(false);
        return;
      }

      const session = assertAuthorizedSession();
      if (!session || !folderMap) {
        showToast('Google Drive session not ready. Please try again.');
        return;
      }

      const created = await createCustomDriveFolder(
        session.token,
        folderName,
        folderMap.rootFolderId
      );
      setCustomFolders((prev) => [created, ...prev]);
      recordActivity('folder', `Created folder "${created.name}" in Google Drive`);
      showToast(`Created folder "${created.name}" in Google Drive.`);
      setCreateFolderModalOpen(false);
    } catch (err) {
      if (err instanceof DriveApiError && err.isAuthExpired) {
        handleSessionExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Unable to create folder.');
    } finally {
      setIsMutating(false);
    }
  };

  // Upload Queue helpers
  const queueFilesForUpload = useCallback(
    (incomingList: FileList | null) => {
      if (!incomingList || incomingList.length === 0) return;
      const existingNames = new Set(scopedFiles.map((f) => f.name.toLowerCase()));
      const nextItems: UploadQueueItem[] = [];

      for (const file of Array.from(incomingList)) {
        if (file.size <= 0) {
          showToast(`Skipped "${file.name}" because it is empty (0 bytes).`);
          continue;
        }
        if (file.size > MAX_UPLOAD_SIZE_BYTES) {
          showToast(`Skipped "${file.name}" because it exceeds the 500 MB upload limit.`);
          continue;
        }
        const category = detectFileCategory(file.name, file.type);
        nextItems.push({
          id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          customName: file.name,
          originalName: file.name,
          category,
          targetFolderId: selectedFolderFilter || undefined,
          sizeBytes: file.size,
          progress: 0,
          status: 'pending',
          isDuplicate: existingNames.has(file.name.toLowerCase()),
        });
      }

      if (nextItems.length > 0) {
        setUploadQueue((prev) => [...prev, ...nextItems]);
        setUploadModalOpen(true);
      }
    },
    [scopedFiles, selectedFolderFilter, showToast]
  );

  const updateQueueItem = (id: string, patch: Partial<UploadQueueItem>) => {
    setUploadQueue((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const merged = { ...item, ...patch };
        if (patch.customName !== undefined) {
          const dup = scopedFiles.some(
            (f) => f.name.toLowerCase() === patch.customName!.trim().toLowerCase()
          );
          merged.isDuplicate = dup;
        }
        return merged;
      })
    );
  };

  const uploadSingleQueueItem = async (item: UploadQueueItem) => {
    updateQueueItem(item.id, { status: 'uploading', progress: 5, errorMessage: undefined });
    const chosenCustomFolder = item.targetFolderId
      ? customFolders.find((cf) => cf.id === item.targetFolderId)
      : undefined;

    if (isDemoMode && demoStorageRef.current) {
      updateQueueItem(item.id, { progress: 65 });
      const created = await demoStorageRef.current.uploadFile(
        item.file,
        item.customName,
        item.category,
        chosenCustomFolder?.id
      );
      const updated = await demoStorageRef.current.listFiles(false);
      setFiles(updated);
      updateQueueItem(item.id, { status: 'completed', progress: 100 });
      recordActivity(
        'upload',
        `Added "${created.name}" to ${chosenCustomFolder?.name || CATEGORY_LABELS[item.category]} (Demo)`,
        item.category
      );
      return;
    }

    const session = assertAuthorizedSession();
    if (!session || !folderMap) {
      updateQueueItem(item.id, {
        status: 'error',
        errorMessage: 'Session expired. Please sign in again.',
      });
      return;
    }

    try {
      const created = await uploadFileToDriveWithProgress(
        session.token,
        item.file,
        item.customName,
        item.category,
        folderMap,
        session.uid,
        (pct) => updateQueueItem(item.id, { progress: pct }),
        chosenCustomFolder
      );
      setFiles((prev) => [created, ...prev]);
      updateQueueItem(item.id, { status: 'completed', progress: 100 });
      recordActivity(
        'upload',
        `Uploaded "${created.name}" to Google Drive / ${chosenCustomFolder?.name || CATEGORY_LABELS[item.category]}`,
        item.category
      );
    } catch (err) {
      if (err instanceof DriveApiError && err.isAuthExpired) {
        updateQueueItem(item.id, {
          status: 'error',
          errorMessage: 'Session expired. Please sign in again.',
        });
        handleSessionExpired();
        return;
      }
      updateQueueItem(item.id, {
        status: 'error',
        errorMessage:
          err instanceof Error ? err.message : 'Upload failed. Please retry.',
      });
    }
  };

  const handleStartQueueUpload = async () => {
    const pending = uploadQueue.filter((q) => q.status === 'pending');
    if (pending.length === 0) return;
    setIsUploading(true);
    for (const item of pending) {
      await uploadSingleQueueItem(item);
    }
    setIsUploading(false);
    showToast('Upload queue finished.');
  };

  const handleRetryQueueItem = async (id: string) => {
    const target = uploadQueue.find((q) => q.id === id);
    if (!target) return;
    setIsUploading(true);
    await uploadSingleQueueItem(target);
    setIsUploading(false);
  };

  const handleCloseUploadModal = () => {
    setUploadModalOpen(false);
    setUploadQueue((prev) => prev.filter((item) => item.status === 'uploading'));
  };

  // File mutations (Rename, Move, Favorite, Trash, Restore, Permanent Delete, Download)
  const handleRenameConfirm = async (file: FileRecord, newName: string) => {
    setIsMutating(true);
    try {
      if (isDemoMode && demoStorageRef.current) {
        const renamed = await demoStorageRef.current.renameFile(file.id, newName);
        setFiles(await demoStorageRef.current.listFiles(false));
        if (previewFile?.id === file.id && renamed) setPreviewFile(renamed);
        if (detailsFile?.id === file.id && renamed) setDetailsFile(renamed);
        recordActivity('rename', `Renamed "${file.name}" to "${newName}" (Demo)`);
        showToast(`Renamed file to "${newName}".`);
        setRenameTarget(null);
        return;
      }

      const session = assertAuthorizedSession();
      if (!session) return;

      const updated = await renameDriveFile(
        session.token,
        file.driveFileId || file.id,
        newName,
        session.uid
      );
      const merged: FileRecord = {
        ...file,
        name: updated.name,
        extension: updated.extension,
      };
      setFiles((prev) => prev.map((f) => (f.id === file.id ? merged : f)));
      if (previewFile?.id === file.id) setPreviewFile(merged);
      if (detailsFile?.id === file.id) setDetailsFile(merged);
      recordActivity('rename', `Renamed "${file.name}" to "${newName}" in Google Drive`);
      showToast(`Renamed "${newName}" in Google Drive.`);
      setRenameTarget(null);
    } catch (err) {
      if (err instanceof DriveApiError && err.isAuthExpired) {
        handleSessionExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Rename failed.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleMoveConfirm = async (
    targets: FileRecord[],
    targetCategory: ManagedFileCategory,
    customFolder?: CustomFolder
  ) => {
    setIsMutating(true);
    const destinationLabel = customFolder?.name || CATEGORY_LABELS[targetCategory];
    try {
      if (isDemoMode && demoStorageRef.current) {
        for (const f of targets) {
          await demoStorageRef.current.moveFile(f.id, targetCategory, customFolder?.id);
        }
        const updatedList = await demoStorageRef.current.listFiles(false);
        setFiles(updatedList);
        if (detailsFile && targets.some((t) => t.id === detailsFile.id)) {
          const fresh = updatedList.find((x) => x.id === detailsFile.id) || null;
          setDetailsFile(fresh);
        }
        recordActivity(
          'move',
          `Moved ${targets.length} file(s) to ${destinationLabel} (Demo)`,
          targetCategory
        );
        showToast(`Moved ${targets.length} file(s) to ${destinationLabel}.`);
        setMoveTargets([]);
        setSelectedIds(new Set());
        return;
      }

      const session = assertAuthorizedSession();
      if (!session || !folderMap) return;

      const updatedMap = new Map<string, FileRecord>();
      for (const f of targets) {
        const updated = await moveDriveFile(
          session.token,
          f.driveFileId || f.id,
          f.parentFolderId,
          targetCategory,
          folderMap,
          session.uid,
          customFolder
        );
        updatedMap.set(f.id, updated);
      }

      setFiles((prev) => prev.map((f) => updatedMap.get(f.id) || f));
      if (previewFile && updatedMap.has(previewFile.id)) {
        setPreviewFile(updatedMap.get(previewFile.id)!);
      }
      if (detailsFile && updatedMap.has(detailsFile.id)) {
        setDetailsFile(updatedMap.get(detailsFile.id)!);
      }
      recordActivity(
        'move',
        `Moved ${targets.length} file(s) to Google Drive / ${destinationLabel}`,
        targetCategory
      );
      showToast(`Moved ${targets.length} file(s) to ${destinationLabel}.`);
      setMoveTargets([]);
      setSelectedIds(new Set());
    } catch (err) {
      if (err instanceof DriveApiError && err.isAuthExpired) {
        handleSessionExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Move failed.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleFavorite = async (file: FileRecord) => {
    const nextFav = !file.isFavorite;

    if (isDemoMode && demoStorageRef.current) {
      await demoStorageRef.current.toggleFavorite(file.id, nextFav);
      setFiles(await demoStorageRef.current.listFiles(false));
      if (previewFile?.id === file.id) {
        setPreviewFile({ ...file, isFavorite: nextFav });
      }
      if (detailsFile?.id === file.id) {
        setDetailsFile({ ...file, isFavorite: nextFav });
      }
      recordActivity(
        'favorite',
        `${nextFav ? 'Added' : 'Removed'} "${file.name}" ${nextFav ? 'to' : 'from'} Favorites (Demo)`
      );
      showToast(nextFav ? `Added "${file.name}" to Favorites.` : `Removed from Favorites.`);
      return;
    }

    const session = assertAuthorizedSession();
    if (!session) return;

    setFiles((prev) =>
      prev.map((f) => (f.id === file.id ? { ...f, isFavorite: nextFav } : f))
    );
    if (previewFile?.id === file.id) {
      setPreviewFile({ ...file, isFavorite: nextFav });
    }
    if (detailsFile?.id === file.id) {
      setDetailsFile({ ...file, isFavorite: nextFav });
    }

    try {
      await toggleDriveFavorite(session.token, file.driveFileId || file.id, nextFav);
      recordActivity(
        'favorite',
        `${nextFav ? 'Starred' : 'Unstarred'} "${file.name}" in Google Drive`
      );
      showToast(nextFav ? `Added "${file.name}" to Favorites.` : `Removed from Favorites.`);
    } catch (err) {
      setFiles((prev) =>
        prev.map((f) => (f.id === file.id ? { ...f, isFavorite: !nextFav } : f))
      );
      if (previewFile?.id === file.id) {
        setPreviewFile({ ...file, isFavorite: !nextFav });
      }
      if (detailsFile?.id === file.id) {
        setDetailsFile({ ...file, isFavorite: !nextFav });
      }
      if (err instanceof DriveApiError && err.isAuthExpired) {
        handleSessionExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Unable to update Favorites.');
    }
  };

  const handleRestoreFiles = async (targets: FileRecord[]) => {
    if (targets.length === 0) return;
    setIsMutating(true);
    try {
      if (isDemoMode && demoStorageRef.current) {
        for (const f of targets) {
          await demoStorageRef.current.setTrashed(f.id, false);
        }
        const [activeList, trashList] = await Promise.all([
          demoStorageRef.current.listFiles(false),
          demoStorageRef.current.listFiles(true),
        ]);
        setFiles(activeList);
        setTrashedFiles(trashList);
        if (previewFile && targets.some((t) => t.id === previewFile.id)) {
          setPreviewFile({ ...previewFile, isTrashed: false });
        }
        if (detailsFile && targets.some((t) => t.id === detailsFile.id)) {
          setDetailsFile({ ...detailsFile, isTrashed: false });
        }
        setSelectedIds(new Set());
        recordActivity('restore', `Restored ${targets.length} file(s) from Recently Deleted (Demo)`);
        showToast(`Restored ${targets.length} file(s).`);
        return;
      }

      const session = assertAuthorizedSession();
      if (!session) return;

      const restoredIds = new Set<string>();
      const restoredRecords: FileRecord[] = [];
      for (const f of targets) {
        await setDriveFileTrashed(session.token, f.driveFileId || f.id, false);
        restoredIds.add(f.id);
        restoredRecords.push({ ...f, isTrashed: false });
      }

      setTrashedFiles((prev) => prev.filter((f) => !restoredIds.has(f.id)));
      setFiles((prev) => [...restoredRecords, ...prev]);
      if (previewFile && restoredIds.has(previewFile.id)) {
        setPreviewFile({ ...previewFile, isTrashed: false });
      }
      if (detailsFile && restoredIds.has(detailsFile.id)) {
        setDetailsFile({ ...detailsFile, isTrashed: false });
      }
      setSelectedIds(new Set());
      recordActivity('restore', `Restored ${targets.length} file(s) from Google Drive Trash`);
      showToast(`Restored ${targets.length} file(s) to your workspace.`);
    } catch (err) {
      if (err instanceof DriveApiError && err.isAuthExpired) {
        handleSessionExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteConfirm = async (
    targets: FileRecord[],
    mode: 'trash' | 'permanent'
  ) => {
    setIsMutating(true);
    try {
      if (isDemoMode && demoStorageRef.current) {
        for (const f of targets) {
          if (mode === 'permanent') {
            await demoStorageRef.current.deleteFilePermanently(f.id);
          } else {
            await demoStorageRef.current.setTrashed(f.id, true);
          }
        }
        const [activeList, trashList] = await Promise.all([
          demoStorageRef.current.listFiles(false),
          demoStorageRef.current.listFiles(true),
        ]);
        setFiles(activeList);
        setTrashedFiles(trashList);
        if (previewFile && targets.some((t) => t.id === previewFile.id)) {
          setPreviewFile(null);
        }
        if (detailsFile && targets.some((t) => t.id === detailsFile.id)) {
          setDetailsFile(null);
        }
        recordActivity(
          'delete',
          mode === 'permanent'
            ? `Permanently deleted ${targets.length} file(s) (Demo)`
            : `Moved ${targets.length} file(s) to Recently Deleted (Demo)`
        );
        showToast(
          mode === 'permanent'
            ? `Permanently deleted ${targets.length} file(s).`
            : `Moved ${targets.length} file(s) to Recently Deleted.`
        );
        setDeleteTargets([]);
        setSelectedIds(new Set());
        return;
      }

      const session = assertAuthorizedSession();
      if (!session) return;

      const affectedIds = new Set<string>();
      const movedToTrash: FileRecord[] = [];

      for (const f of targets) {
        const driveId = f.driveFileId || f.id;
        if (mode === 'permanent') {
          await deleteDriveFilePermanently(session.token, driveId);
        } else {
          await setDriveFileTrashed(session.token, driveId, true);
          movedToTrash.push({ ...f, isTrashed: true });
        }
        affectedIds.add(f.id);
      }

      if (mode === 'permanent') {
        setFiles((prev) => prev.filter((f) => !affectedIds.has(f.id)));
        setTrashedFiles((prev) => prev.filter((f) => !affectedIds.has(f.id)));
      } else {
        setFiles((prev) => prev.filter((f) => !affectedIds.has(f.id)));
        setTrashedFiles((prev) => [...movedToTrash, ...prev]);
      }

      if (previewFile && affectedIds.has(previewFile.id)) {
        setPreviewFile(null);
      }
      if (detailsFile && affectedIds.has(detailsFile.id)) {
        setDetailsFile(null);
      }
      recordActivity(
        'delete',
        mode === 'permanent'
          ? `Permanently deleted ${targets.length} file(s) from Google Drive`
          : `Moved ${targets.length} file(s) to Recently Deleted`
      );
      showToast(
        mode === 'permanent'
          ? `Permanently deleted ${targets.length} file(s) from Google Drive.`
          : `Moved ${targets.length} file(s) to Recently Deleted.`
      );
      setDeleteTargets([]);
      setSelectedIds(new Set());
    } catch (err) {
      if (err instanceof DriveApiError && err.isAuthExpired) {
        handleSessionExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Delete operation failed.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleDownload = async (file: FileRecord) => {
    if (isDemoMode && demoStorageRef.current) {
      await demoStorageRef.current.downloadFile(file);
      recordActivity('download', `Downloaded "${file.name}" (Demo)`);
      showToast(`Downloading "${file.name}".`);
      return;
    }

    const session = assertAuthorizedSession();
    if (!session || !file.driveFileId) {
      if (!file.driveFileId) showToast('Missing Google Drive file identifier.');
      return;
    }

    try {
      showToast(`Preparing download for "${file.name}"...`);
      const blob = await fetchDriveFileBlob(session.token, file.driveFileId);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      recordActivity('download', `Downloaded "${file.name}" from Google Drive`);
    } catch (err) {
      if (err instanceof DriveApiError && err.isAuthExpired) {
        handleSessionExpired();
        return;
      }
      showToast(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const handleRunDriveVerification = async () => {
    const session = assertAuthorizedSession();
    if (!session) {
      throw new Error('Please sign in with Google to run Drive verification.');
    }
    const structure = folderMap || (await ensureSattyaFolderStructure(session.token));
    setFolderMap(structure);
    const result = await verifyDriveConnectionRoundtrip(
      session.token,
      structure,
      session.uid
    );
    setVerificationResult(result);
    recordActivity('sync', 'Verified live Google Drive upload, read, and cleanup');
    showToast('Google Drive read/write verification passed!');
  };

  const handleBulkDownload = async () => {
    const sourceList = activeSection === 'trash' ? scopedTrashedFiles : scopedFiles;
    const selectedFiles = sourceList.filter((f) => selectedIds.has(f.id));
    for (const f of selectedFiles) {
      await handleDownload(f);
    }
  };

  const openTrashConfirm = (targets: FileRecord[]) => {
    setDeleteModalMode(activeSection === 'trash' ? 'permanent' : 'trash');
    setDeleteTargets(targets);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    const allSelected =
      visibleFiles.length > 0 && visibleFiles.every((f) => selectedIds.has(f.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleFiles.map((f) => f.id)));
    }
  };

  const handleSelectSection = (sec: NavSection) => {
    setActiveSection(sec);
    setSelectedIds(new Set());
    setSelectedFolderFilter('');
  };

  // Drag & Drop handlers on workspace
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDraggingOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDraggingOver(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDraggingOver(false);
    queueFilesForUpload(e.dataTransfer.files);
  };

  // Auth loading state
  if (isCheckingAuth) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6FC] p-6 text-[#172554] dark:bg-[#0B1124] dark:text-slate-100">
        <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-indigo-200 bg-[#031130] shadow-md dark:border-slate-700">
          <img
            src={OFFICIAL_LOGO_SRC}
            alt="SATTYA ENTERPRISES official logo"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-[#6536D7] dark:text-[#A78BFA]" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  // Signed-out gate
  if (needsAuth && !isDemoMode) {
    return (
      <>
        <LoginScreen
          isDark={isDark}
          onToggleTheme={() => setIsDark((d) => !d)}
          onGoogleSignIn={() => handleGoogleSignIn(false)}
          onEnterDemoMode={handleEnterDemoMode}
          isSigningIn={isSigningIn}
          authNotice={authNotice}
        />
        <OfflineIndicator />
      </>
    );
  }

  const isTrashView = activeSection === 'trash';
  const isSettingsView = activeSection === 'settings';
  const showDashboardOverview =
    activeSection === 'dashboard' ||
    activeSection === 'all' ||
    activeSection === 'pdf' ||
    activeSection === 'images' ||
    activeSection === 'videos' ||
    activeSection === 'audio' ||
    activeSection === 'documents' ||
    activeSection === 'other';

  const currentSourceList = isTrashView ? scopedTrashedFiles : scopedFiles;
  const selectedFilesList = currentSourceList.filter((f) => selectedIds.has(f.id));
  const isSearchingGlobally =
    !isTrashView && !isSettingsView && Boolean(searchQuery.trim()) && globalSearchEnabled;
  const firstName = isDemoMode
    ? 'Demo'
    : (user?.displayName || 'Workspace').split(' ')[0];
  const alertCount = recentActivity.length + (driveError ? 1 : 0);

  return (
    <div
      className="flex min-h-screen overflow-x-hidden bg-[#F4F6FC] text-[#172554] dark:bg-[#0B1124] dark:text-slate-100"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        counts={sectionCounts}
        totalSizeBytes={totalSizeBytes}
        driveQuota={driveQuota}
        isDemoMode={isDemoMode}
        user={user}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-indigo-100 bg-white/95 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-[#111936]/95 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-200 bg-[#031130] dark:border-slate-700 sm:h-10 sm:w-10">
              <img
                src={OFFICIAL_LOGO_SRC}
                alt="SATTYA ENTERPRISES official logo"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-[#172554] dark:text-white truncate">
                  SATTYA ENTERPRISES
                </span>
                <span className="hidden xl:inline text-slate-300 dark:text-slate-600" aria-hidden="true">
                  /
                </span>
                <span className="hidden xl:inline text-xs font-semibold text-[#6536D7] dark:text-[#A78BFA] whitespace-nowrap">
                  {isSearchingGlobally ? 'Global Search' : SECTION_LABELS[activeSection]}
                </span>
              </div>
              <p className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Welcome, {firstName} · {isDemoMode ? 'Offline Preview' : 'Private Cloud Workspace'}
              </p>
            </div>
          </div>

          {/* Wide Header Search Bar (Desktop & Tablet) */}
          {!isSettingsView && (
            <div className="hidden md:flex flex-1 max-w-md mx-2">
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6536D7] dark:text-[#A78BFA]" />
                <input
                  ref={desktopSearchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isTrashView
                      ? 'Search deleted files...'
                      : 'Search files by name, type, or folder...'
                  }
                  aria-label="Global file search"
                  className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-[#F4F6FC] pl-10 pr-16 text-xs font-medium text-[#172554] placeholder:text-slate-400 focus:border-[#6536D7] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-indigo-100 hover:text-[#172554] dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono-data text-slate-400">
                    /
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
            <div className="hidden lg:block">
              <PWAInstallButton variant="header" />
            </div>

            {/* Real Activity & Alerts Bell */}
            <div className="relative" ref={bellMenuRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-expanded={notificationsOpen}
                aria-haspopup="dialog"
                aria-label="Activity and alerts"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-600 hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {alertCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F052A8] px-1 text-[10px] font-bold text-white tabular-nums">
                    {alertCount > 9 ? '9+' : alertCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div
                  role="dialog"
                  aria-label="Workspace alerts and session activity"
                  className="absolute right-0 mt-2 w-80 origin-top-right rounded-2xl border border-indigo-100 bg-white p-3.5 shadow-xl dark:border-slate-800 dark:bg-[#111936]"
                >
                  <div className="flex items-center justify-between border-b border-indigo-50 pb-2.5 dark:border-slate-800">
                    <span className="font-display text-xs font-bold text-[#172554] dark:text-white">
                      Activity &amp; Alerts
                    </span>
                    {recentActivity.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRecentActivity([])}
                        className="text-[11px] font-semibold text-[#6536D7] hover:underline dark:text-[#A78BFA]"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 max-h-72 space-y-2 overflow-y-auto">
                    {driveError && (
                      <div className="flex items-start gap-2 rounded-xl bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{driveError}</span>
                      </div>
                    )}

                    {recentActivity.length === 0 && !driveError ? (
                      <p className="py-5 text-center text-xs text-slate-400">
                        No recent session activity yet.
                      </p>
                    ) : (
                      recentActivity.slice(0, 8).map((ev) => (
                        <div
                          key={ev.id}
                          className="rounded-xl bg-[#F4F6FC] px-3 py-2 text-xs text-[#172554] dark:bg-slate-900/80 dark:text-slate-200"
                        >
                          <p className="leading-snug">{ev.description}</p>
                          <p className="mt-0.5 text-[10px] font-mono-data text-slate-400">
                            {new Date(ev.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-600 hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
            >
              {isDark ? <Sun className="h-4 w-4 text-[#FF9F43]" /> : <Moon className="h-4 w-4" />}
            </button>

            <UserProfileMenu
              user={user}
              isDemoMode={isDemoMode}
              isRefreshing={isLoadingFiles}
              onRefreshFiles={() =>
                accessToken && user?.uid && syncDriveWorkspace(accessToken, user.uid)
              }
              onSwitchAccount={() => handleGoogleSignIn(true)}
              onSignOut={handleSignOut}
              onOpenSettings={() => handleSelectSection('settings')}
            />

            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="hidden sm:flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition-all hover:from-[#572CC2] hover:to-[#1F69EB] whitespace-nowrap shrink-0"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Files</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Body (with safe bottom padding for Mobile Nav Bar) */}
        <main className="flex-1 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-6 lg:pb-8">
          <div className="mx-auto max-w-7xl space-y-6">
            {/* Mode Banner (Demo isolation notice) */}
            {isDemoMode && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <div className="flex items-start gap-2.5 sm:items-center">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 sm:mt-0" />
                  <span>
                    <strong className="font-semibold">Offline Demo Mode:</strong> Sample files are temporary and strictly isolated from real Google Drive accounts.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleGoogleSignIn(true)}
                  className="font-semibold text-[#6536D7] hover:underline dark:text-[#A78BFA] whitespace-nowrap"
                >
                  Sign in with Google →
                </button>
              </div>
            )}

            {/* Drive API Error / Retry Banner */}
            {driveError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                <div className="flex items-center gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{driveError}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    accessToken && user?.uid && syncDriveWorkspace(accessToken, user.uid)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry Sync</span>
                </button>
              </div>
            )}

            {isSettingsView ? (
              <>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h1 className="font-display text-xl font-bold text-[#172554] dark:text-white">
                    Workspace Settings &amp; Drive Verification
                  </h1>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Multi-user privacy, free-tier quota &amp; appearance
                  </span>
                </div>
                <SettingsView
                  user={user}
                  isDemoMode={isDemoMode}
                  isDark={isDark}
                  onToggleTheme={() => setIsDark((d) => !d)}
                  totalSizeBytes={totalSizeBytes}
                  totalFilesCount={scopedFiles.length}
                  driveQuota={driveQuota}
                  verificationResult={verificationResult}
                  onRunDriveVerification={handleRunDriveVerification}
                  onResetDashboardPrefs={handleResetDashboardPrefs}
                  onSwitchAccount={() => handleGoogleSignIn(true)}
                  onSignOut={handleSignOut}
                />
              </>
            ) : (
              <>
                {/* Dashboard Analytics Overview */}
                {showDashboardOverview && (
                  <DashboardOverview
                    files={scopedFiles}
                    recentlyOpenedFiles={recentlyOpenedFiles}
                    activeSection={activeSection}
                    onSelectSection={handleSelectSection}
                    counts={sectionCounts}
                    sizes={categorySizes}
                    totalSizeBytes={totalSizeBytes}
                    driveQuota={driveQuota}
                    recentActivity={recentActivity}
                    widgetPrefs={widgetPrefs}
                    onUpdateWidgetPrefs={handleUpdateWidgetPrefs}
                    onPreview={handleOpenPreview}
                    onDownload={handleDownload}
                    onShowDetails={setDetailsFile}
                    onQuickUpload={() => setUploadModalOpen(true)}
                    onCreateFolder={() => setCreateFolderModalOpen(true)}
                    isDemoMode={isDemoMode}
                  />
                )}

                {/* Dedicated Favorites / Recently Deleted Banner */}
                {(activeSection === 'favorites' || activeSection === 'trash') && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl text-white ${
                          isTrashView
                            ? 'bg-gradient-to-br from-[#F052A8] to-rose-600'
                            : 'bg-gradient-to-br from-[#FF9F43] to-orange-500'
                        }`}
                      >
                        {isTrashView ? (
                          <Trash2 className="h-5 w-5" />
                        ) : (
                          <Star className="h-5 w-5 fill-current" />
                        )}
                      </div>
                      <div>
                        <h1 className="font-display text-lg font-bold text-[#172554] dark:text-white">
                          {SECTION_LABELS[activeSection]}
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {isTrashView
                            ? 'Restore files back to your folders or permanently delete them to free Google Drive space.'
                            : 'Quick access to your starred important files across all SATTYA ENTERPRISES folders.'}
                        </p>
                      </div>
                    </div>

                    {isTrashView && scopedTrashedFiles.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteModalMode('permanent');
                          setDeleteTargets(scopedTrashedFiles);
                        }}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Empty Trash ({scopedTrashedFiles.length})</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Custom Folders Bar (visible on All Files / Category views) */}
                {!isTrashView && activeSection !== 'dashboard' && (
                  <section
                    aria-label="Custom folders"
                    className="flex flex-wrap items-center gap-2 rounded-2xl border border-indigo-100 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-[#111936]"
                  >
                    <button
                      type="button"
                      onClick={() => setCreateFolderModalOpen(true)}
                      className="flex min-h-[36px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-3 py-1.5 text-xs font-semibold text-white hover:from-[#572CC2] hover:to-[#1F69EB]"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      <span>New Folder</span>
                    </button>

                    {customFolders.length > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSelectedFolderFilter('')}
                          className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                            !selectedFolderFilter
                              ? 'bg-[#F4F6FC] text-[#6536D7] ring-1 ring-indigo-200 dark:bg-slate-800 dark:text-[#A78BFA] dark:ring-slate-700'
                              : 'text-slate-600 hover:bg-[#F4F6FC] dark:text-slate-300 dark:hover:bg-slate-800'
                          }`}
                        >
                          All Folders
                        </button>
                        {customFolders.map((cf) => {
                          const active = selectedFolderFilter === cf.id;
                          const folderCount = scopedFiles.filter(
                            (f) => f.parentFolderId === cf.id
                          ).length;
                          return (
                            <button
                              key={cf.id}
                              type="button"
                              onClick={() =>
                                setSelectedFolderFilter(active ? '' : cf.id)
                              }
                              className={`flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                                active
                                  ? 'bg-[#6536D7] text-white'
                                  : 'bg-[#F4F6FC] text-[#172554] hover:bg-indigo-100/70 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Folder className="h-3.5 w-3.5" />
                              <span>{cf.name}</span>
                              <span className="font-mono-data opacity-75">
                                ({folderCount})
                              </span>
                            </button>
                          );
                        })}
                      </>
                    )}
                  </section>
                )}

                {/* Search (Mobile), Date Filter, Sort & View Controls */}
                <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="relative flex-1 md:hidden">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6536D7] dark:text-[#A78BFA]" />
                      <input
                        ref={mobileSearchInputRef}
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={
                          isTrashView
                            ? 'Search deleted files...'
                            : 'Search custom name, original name, or type...'
                        }
                        aria-label="Mobile file search"
                        className="min-h-[44px] w-full rounded-xl border border-indigo-100 bg-white pl-10 pr-9 text-sm text-[#172554] shadow-xs placeholder:text-slate-400 focus:border-[#6536D7] focus:outline-none dark:border-slate-800 dark:bg-[#111936] dark:text-white dark:placeholder:text-slate-500"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-[#F4F6FC] hover:text-[#172554] dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    {!isTrashView && searchQuery.trim() && (
                      <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl border border-indigo-100 bg-white px-3 text-xs font-medium text-slate-600 shadow-xs dark:border-slate-800 dark:bg-[#111936] dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={globalSearchEnabled}
                          onChange={(e) => setGlobalSearchEnabled(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#6536D7]"
                        />
                        <span>Search across all categories</span>
                      </label>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value as DateFilter)}
                      aria-label="Filter by upload date"
                      className="min-h-[40px] rounded-xl border border-indigo-100 bg-white px-3 text-xs font-medium text-[#172554] shadow-xs focus:outline-none dark:border-slate-800 dark:bg-[#111936] dark:text-slate-200"
                    >
                      <option value="all" className="dark:bg-slate-900">Date: All Time</option>
                      <option value="today" className="dark:bg-slate-900">Last 24 Hours</option>
                      <option value="7d" className="dark:bg-slate-900">Last 7 Days</option>
                      <option value="30d" className="dark:bg-slate-900">Last 30 Days</option>
                      <option value="year" className="dark:bg-slate-900">This Year</option>
                    </select>

                    <div className="flex items-center rounded-xl border border-indigo-100 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111936]">
                      <select
                        value={sortField}
                        onChange={(e) => setSortField(e.target.value as SortField)}
                        aria-label="Sort files by"
                        className="min-h-[40px] bg-transparent pl-3 pr-2 text-xs font-medium text-[#172554] focus:outline-none dark:text-slate-200"
                      >
                        <option value="date" className="dark:bg-slate-900">Sort: Upload Date</option>
                        <option value="name" className="dark:bg-slate-900">Sort: File Name</option>
                        <option value="size" className="dark:bg-slate-900">Sort: File Size</option>
                        <option value="type" className="dark:bg-slate-900">Sort: File Type</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'))}
                        aria-label={`Sort direction: ${sortDirection === 'asc' ? 'Ascending' : 'Descending'}`}
                        className="flex h-10 w-10 items-center justify-center border-l border-indigo-100 text-slate-500 hover:text-[#6536D7] dark:border-slate-800 dark:text-slate-400 dark:hover:text-white"
                      >
                        <ArrowDownUp className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div
                      className="flex items-center rounded-xl border border-indigo-100 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-[#111936]"
                      role="group"
                      aria-label="View mode"
                    >
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        aria-label="List view"
                        className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                          viewMode === 'list'
                            ? 'bg-gradient-to-r from-[#6536D7] to-[#2878FF] text-white'
                            : 'text-slate-600 hover:text-[#172554] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <List className="h-3.5 w-3.5" />
                        <span>List</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-label="Grid view"
                        className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                          viewMode === 'grid'
                            ? 'bg-gradient-to-r from-[#6536D7] to-[#2878FF] text-white'
                            : 'text-slate-600 hover:text-[#172554] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        <span>Grid</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* Multi-Select Bulk Action Toolbar */}
                {selectedIds.size > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 dark:border-indigo-800 dark:bg-indigo-950/50">
                    <span className="text-xs font-semibold text-[#172554] dark:text-indigo-200">
                      <span className="font-mono-data">{selectedIds.size}</span>{' '}
                      {selectedIds.size === 1 ? 'file' : 'files'} selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {isTrashView ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRestoreFiles(selectedFilesList)}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteModalMode('permanent');
                              setDeleteTargets(selectedFilesList);
                            }}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete Forever</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleBulkDownload}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Download</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setMoveTargets(selectedFilesList)}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                          >
                            <FolderInput className="h-3.5 w-3.5" />
                            <span>Move</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openTrashConfirm(selectedFilesList)}
                            className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Move to Trash</span>
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedIds(new Set())}
                        className="min-h-[38px] rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#172554] dark:text-slate-300 dark:hover:text-white"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}

                {/* Active Section Title & Result Count */}
                {activeSection !== 'favorites' && activeSection !== 'trash' && (
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h1 className="font-display text-lg font-bold text-[#172554] dark:text-white">
                      {isSearchingGlobally
                        ? 'Search Results across All Categories'
                        : activeSection === 'dashboard'
                        ? 'All Files Library'
                        : SECTION_LABELS[activeSection]}
                    </h1>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono-data font-semibold text-[#172554] dark:text-slate-200">
                        {visibleFiles.length}
                      </span>{' '}
                      {visibleFiles.length === 1 ? 'file' : 'files'} shown
                      <span className="mx-1.5 hidden sm:inline" aria-hidden="true">
                        ·
                      </span>
                      <span className="hidden sm:inline">
                        Drag &amp; drop files anywhere or press U to upload
                      </span>
                    </div>
                  </div>
                )}

                {/* File Browser */}
                <FileBrowser
                  files={visibleFiles}
                  viewMode={viewMode}
                  isLoading={isLoadingFiles}
                  isTrashView={isTrashView}
                  searchQuery={searchQuery}
                  selectedIds={selectedIds}
                  onToggleSelect={toggleSelect}
                  onToggleSelectAll={toggleSelectAllVisible}
                  onPreview={handleOpenPreview}
                  onShowDetails={setDetailsFile}
                  onDownload={handleDownload}
                  onRename={setRenameTarget}
                  onMove={(file) => setMoveTargets([file])}
                  onToggleFavorite={handleToggleFavorite}
                  onRestore={(file) => handleRestoreFiles([file])}
                  onDelete={(file) => openTrashConfirm([file])}
                  onTriggerUpload={() => setUploadModalOpen(true)}
                  onClearSearch={() => setSearchQuery('')}
                />
              </>
            )}
          </div>
        </main>
      </div>

      {/* Dedicated Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-indigo-100 bg-white/95 px-2 py-1.5 backdrop-blur-md dark:border-slate-800 dark:bg-[#111936]/95 lg:hidden"
      >
        <button
          type="button"
          onClick={() => handleSelectSection('dashboard')}
          className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-semibold ${
            activeSection === 'dashboard'
              ? 'text-[#6536D7] dark:text-[#A78BFA]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <LayoutDashboard className="h-5 w-5" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('all')}
          className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-semibold ${
            activeSection === 'all'
              ? 'text-[#2878FF]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Folder className="h-5 w-5" />
          <span>Files</span>
        </button>

        <button
          type="button"
          onClick={() => setUploadModalOpen(true)}
          aria-label="Upload files"
          className="flex min-h-[46px] min-w-[64px] items-center justify-center gap-1 rounded-2xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-3.5 text-xs font-bold text-white shadow-md shadow-indigo-500/25"
        >
          <Upload className="h-4 w-4" />
          <span>Upload</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('favorites')}
          className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-semibold ${
            activeSection === 'favorites'
              ? 'text-[#FF9F43]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Star className={`h-5 w-5 ${activeSection === 'favorites' ? 'fill-current' : ''}`} />
          <span>Starred</span>
        </button>

        <button
          type="button"
          onClick={() => handleSelectSection('trash')}
          className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 text-[11px] font-semibold ${
            activeSection === 'trash'
              ? 'text-[#F052A8]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Trash2 className="h-5 w-5" />
          <span>Deleted</span>
        </button>
      </nav>

      {/* Drag-and-Drop Overlay */}
      {isDraggingOver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1124]/70 p-6 backdrop-blur-xs">
          <div className="flex max-w-md flex-col items-center rounded-2xl border-2 border-dashed border-[#00BFA6] bg-white px-10 py-12 text-center shadow-2xl dark:bg-[#111936]">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F4F6FC] text-[#6536D7] dark:bg-indigo-950 dark:text-[#A78BFA]">
              <Upload className="h-7 w-7" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-[#172554] dark:text-white">
              Drop files to upload
            </h2>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Files are auto-sorted into Documents, PDF Files, Images, Videos, Audio, or Other Files.
            </p>
          </div>
        </div>
      )}

      {/* Upload Queue Modal */}
      <UploadModal
        open={uploadModalOpen}
        queue={uploadQueue}
        customFolders={customFolders}
        isUploading={isUploading}
        isDemoMode={isDemoMode}
        onClose={handleCloseUploadModal}
        onAddFiles={queueFilesForUpload}
        onUpdateItem={updateQueueItem}
        onRemoveItem={(id) =>
          setUploadQueue((prev) => prev.filter((item) => item.id !== id))
        }
        onStartUpload={handleStartQueueUpload}
        onRetryItem={handleRetryQueueItem}
      />

      {/* Preview Modal */}
      <FilePreviewModal
        file={previewFile}
        accessToken={getAccessToken() || accessToken}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
        onRename={(f) => setRenameTarget(f)}
        onMove={(f) => setMoveTargets([f])}
        onShowDetails={(f) => setDetailsFile(f)}
        onToggleFavorite={handleToggleFavorite}
        onRestore={(f) => handleRestoreFiles([f])}
        onDelete={(f) => openTrashConfirm([f])}
        onAuthExpired={handleSessionExpired}
      />

      {/* File Details Slide-Over Panel */}
      <FileDetailsPanel
        file={detailsFile}
        onClose={() => setDetailsFile(null)}
        onPreview={handleOpenPreview}
        onDownload={handleDownload}
        onRename={(f) => setRenameTarget(f)}
        onMove={(f) => setMoveTargets([f])}
        onToggleFavorite={handleToggleFavorite}
        onRestore={(f) => handleRestoreFiles([f])}
        onDelete={(f) => openTrashConfirm([f])}
      />

      {/* Create Folder Modal */}
      <CreateFolderModal
        open={createFolderModalOpen}
        isProcessing={isMutating}
        onClose={() => setCreateFolderModalOpen(false)}
        onConfirm={handleCreateFolderConfirm}
      />

      {/* Rename Modal */}
      <RenameModal
        file={renameTarget}
        isProcessing={isMutating}
        onClose={() => setRenameTarget(null)}
        onConfirm={handleRenameConfirm}
      />

      {/* Move Modal (Single or Bulk) */}
      <MoveModal
        files={moveTargets}
        customFolders={customFolders}
        isProcessing={isMutating}
        onClose={() => setMoveTargets([])}
        onConfirm={handleMoveConfirm}
      />

      {/* Delete / Move to Trash Confirmation Modal */}
      <DeleteModal
        files={deleteTargets}
        mode={deleteModalMode}
        isDemoMode={isDemoMode}
        isProcessing={isMutating}
        onClose={() => setDeleteTargets([])}
        onConfirm={handleDeleteConfirm}
      />

      {/* Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-indigo-200 bg-[#172554] px-4 py-3 text-xs font-medium text-white shadow-xl dark:border-slate-700 dark:bg-[#111936] lg:bottom-4"
        >
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
