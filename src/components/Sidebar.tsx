import React from 'react';
import {
  AudioLines,
  ChevronLeft,
  ChevronRight,
  Cloud,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Settings,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { DriveStorageQuota, GoogleUserProfile, NavSection } from '../types/file';
import { formatBytes } from '../services/storageAdapter';
import { OFFICIAL_LOGO_SRC } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  counts: Record<
    'all' | 'pdf' | 'images' | 'videos' | 'audio' | 'documents' | 'other' | 'favorites' | 'trash',
    number
  >;
  totalSizeBytes: number;
  driveQuota: DriveStorageQuota | null;
  isDemoMode: boolean;
  user: GoogleUserProfile | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

type NavItemDef = {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  countKey?: keyof SidebarProps['counts'];
  iconColor: string;
};

const PRIMARY_ITEMS: NavItemDef[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, iconColor: 'text-[#6536D7] dark:text-[#A78BFA]' },
  { id: 'all', label: 'All Files', icon: FolderOpen, countKey: 'all', iconColor: 'text-[#2878FF]' },
];

const CATEGORY_ITEMS: NavItemDef[] = [
  { id: 'documents', label: 'Documents', icon: FileSpreadsheet, countKey: 'documents', iconColor: 'text-[#2878FF]' },
  { id: 'pdf', label: 'PDF Files', icon: FileText, countKey: 'pdf', iconColor: 'text-[#6536D7] dark:text-[#A78BFA]' },
  { id: 'images', label: 'Images', icon: ImageIcon, countKey: 'images', iconColor: 'text-[#FF9F43]' },
  { id: 'videos', label: 'Videos', icon: Video, countKey: 'videos', iconColor: 'text-[#F052A8]' },
  { id: 'audio', label: 'Audio', icon: AudioLines, countKey: 'audio', iconColor: 'text-[#00BFA6]' },
  { id: 'other', label: 'Other Files', icon: FileArchive, countKey: 'other', iconColor: 'text-slate-500 dark:text-slate-400' },
];

const WORKSPACE_ITEMS: NavItemDef[] = [
  { id: 'favorites', label: 'Favorites', icon: Star, countKey: 'favorites', iconColor: 'text-[#FF9F43]' },
  { id: 'trash', label: 'Recently Deleted', icon: Trash2, countKey: 'trash', iconColor: 'text-[#F052A8]' },
  { id: 'settings', label: 'Settings', icon: Settings, iconColor: 'text-[#00BFA6]' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  counts,
  totalSizeBytes,
  driveQuota,
  isDemoMode,
  user,
  collapsed,
  onToggleCollapse,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const hasRealAccountQuota =
    !isDemoMode &&
    driveQuota?.available &&
    driveQuota.limitBytes !== null &&
    driveQuota.limitBytes > 0 &&
    driveQuota.usageBytes !== null;

  const usagePercent = hasRealAccountQuota
    ? Math.min(100, Math.max(1.5, ((driveQuota.usageBytes || 0) / driveQuota.limitBytes!) * 100))
    : 0;

  const initials = (user?.displayName || 'SE')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const renderNavButton = (item: NavItemDef, isCompact: boolean) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const countVal = item.countKey ? counts[item.countKey] : undefined;

    return (
      <button
        key={item.id}
        type="button"
        title={item.label}
        onClick={() => {
          onSelectSection(item.id);
          onCloseMobile();
        }}
        className={`flex w-full min-h-[42px] items-center rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 ${
          isCompact ? 'justify-center px-2' : 'justify-between'
        } ${
          isActive
            ? 'bg-gradient-to-r from-[#6536D7] to-[#2878FF] text-white shadow-md shadow-indigo-600/20'
            : 'text-[#172554]/85 hover:bg-[#F4F6FC] hover:text-[#172554] dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
        }`}
      >
        <span className={`flex items-center whitespace-nowrap min-w-0 ${isCompact ? 'justify-center' : 'gap-3'}`}>
          <Icon
            className={`h-4 w-4 shrink-0 ${
              isActive ? 'text-white' : item.iconColor
            }`}
          />
          {!isCompact && <span className="truncate">{item.label}</span>}
        </span>
        {!isCompact && countVal !== undefined && (
          <span
            className={`font-mono-data text-xs shrink-0 ${
              isActive ? 'font-semibold text-white/95' : 'text-slate-400 dark:text-slate-500'
            }`}
          >
            {countVal}
          </span>
        )}
      </button>
    );
  };

  const buildSidebarContent = (isCompact: boolean) => (
    <div className="flex h-full flex-col border-r border-indigo-100 bg-white text-[#172554] dark:border-slate-800 dark:bg-[#111936] dark:text-white">
      {/* Brand Header + Collapse Control */}
      <div className={`flex items-center border-b border-indigo-50 px-3.5 py-3.5 dark:border-slate-800 ${isCompact ? 'justify-center' : 'justify-between gap-2'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-200/70 bg-[#031130] shadow-xs dark:border-slate-700">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="SATTYA ENTERPRISES official logo"
              className="h-full w-full object-contain"
            />
          </div>
          {!isCompact && (
            <div className="min-w-0 flex-1">
              <div className="font-display text-sm font-bold tracking-tight text-[#172554] dark:text-white truncate">
                SATTYA ENTERPRISES
              </div>
              <div className="bg-gradient-to-r from-[#6536D7] to-[#2878FF] bg-clip-text text-[11px] font-bold text-transparent truncate">
                Cloud File Manager
              </div>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-indigo-100 text-slate-500 hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white lg:flex"
        >
          {isCompact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        {/* Mobile Drawer Close */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <nav className="space-y-1" aria-label="Primary Workspace">
          {PRIMARY_ITEMS.map((item) => renderNavButton(item, isCompact))}
        </nav>

        <div>
          {!isCompact && (
            <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
              File Categories
            </div>
          )}
          <nav className="space-y-1" aria-label="File Categories">
            {CATEGORY_ITEMS.map((item) => renderNavButton(item, isCompact))}
          </nav>
        </div>

        <div>
          {!isCompact && (
            <div className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
              Workspace
            </div>
          )}
          <nav className="space-y-1" aria-label="Personal Workspace">
            {WORKSPACE_ITEMS.map((item) => renderNavButton(item, isCompact))}
          </nav>
        </div>

        {!isCompact && (
          <div className="pt-1">
            <PWAInstallButton variant="sidebar" />
          </div>
        )}
      </div>

      {/* Storage Summary + User Profile & Logout */}
      <div className="border-t border-indigo-50 p-3 space-y-2.5 dark:border-slate-800">
        {!isCompact && (
          <div className="rounded-2xl border border-indigo-100 bg-[#F4F6FC] p-3 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex items-center justify-between text-xs font-semibold text-[#172554] dark:text-white">
              <span className="flex items-center gap-1.5">
                <Cloud className="h-3.5 w-3.5 text-[#2878FF]" />
                <span>{isDemoMode ? 'Demo Files' : 'App Folder'}</span>
              </span>
              <span className="font-mono-data text-[#6536D7] dark:text-[#A78BFA]">
                {formatBytes(totalSizeBytes)}
              </span>
            </div>

            {hasRealAccountQuota ? (
              <>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6536D7] via-[#2878FF] to-[#00BFA6]"
                    style={{ width: `${usagePercent}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Account Drive: {formatBytes(driveQuota.usageBytes || 0)} / {formatBytes(driveQuota.limitBytes!)}
                </p>
              </>
            ) : (
              <p className="mt-1.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                {isDemoMode
                  ? 'Sample files only (not connected to Drive).'
                  : 'Private SATTYA ENTERPRISES folder usage.'}
              </p>
            )}
          </div>
        )}

        {/* User Profile + Logout Row */}
        <div className={`flex items-center rounded-xl border border-indigo-100 bg-white p-2 dark:border-slate-800 dark:bg-slate-900/60 ${isCompact ? 'justify-center flex-col gap-2' : 'justify-between gap-2'}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            {user?.photoURL && !isDemoMode ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="h-8 w-8 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6536D7] to-[#2878FF] text-xs font-bold text-white">
                {isDemoMode ? 'DM' : initials}
              </span>
            )}
            {!isCompact && (
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#172554] dark:text-white">
                  {isDemoMode ? 'Demo Preview' : user?.displayName}
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {isDemoMode ? 'Local sample session' : user?.email}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onSignOut();
              onCloseMobile();
            }}
            title={isDemoMode ? 'Exit Demo' : 'Sign Out'}
            aria-label={isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block lg:shrink-0 lg:sticky lg:top-0 lg:h-screen transition-[width] duration-200 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        }`}
      >
        {buildSidebarContent(collapsed)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            {buildSidebarContent(false)}
          </aside>
        </div>
      )}
    </>
  );
};
