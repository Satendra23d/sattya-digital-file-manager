import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  RefreshCw,
  Settings,
  UserCheck,
} from 'lucide-react';
import { GoogleUserProfile } from '../types/file';

interface UserProfileMenuProps {
  user: GoogleUserProfile | null;
  isDemoMode: boolean;
  isRefreshing: boolean;
  onRefreshFiles: () => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
  onOpenSettings: () => void;
}

export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({
  user,
  isDemoMode,
  isRefreshing,
  onRefreshFiles,
  onSwitchAccount,
  onSignOut,
  onOpenSettings,
}) => {
  const [open, setOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgError(false);
  }, [user?.photoURL]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const initials = (user?.displayName || 'SE')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex min-h-[40px] items-center gap-2 rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        {user?.photoURL && !imgError ? (
          <img
            src={user.photoURL}
            alt={user.displayName}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="h-6 w-6 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#6536D7] to-[#2878FF] text-[11px] font-bold text-white">
            {isDemoMode ? 'DM' : initials}
          </span>
        )}
        <span className="hidden max-w-[120px] truncate xl:inline">
          {isDemoMode ? 'Demo Preview' : user?.displayName}
        </span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-indigo-100 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-[#111936]"
        >
          <div className="border-b border-indigo-50 px-3 py-2.5 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              {user?.photoURL && !imgError ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#6536D7] to-[#2878FF] text-xs font-bold text-white">
                  {isDemoMode ? 'DM' : initials}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#172554] dark:text-white">
                  {isDemoMode ? 'Offline Demo Mode' : user?.displayName}
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {isDemoMode ? 'Sample files only (not saved to Drive)' : user?.email}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-1 space-y-0.5">
            {!isDemoMode && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onRefreshFiles();
                }}
                className="flex w-full min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F4F6FC] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-[#2878FF] ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Sync Google Drive Files</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onOpenSettings();
              }}
              className="flex w-full min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F4F6FC] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Settings className="h-3.5 w-3.5 text-[#6536D7] dark:text-[#A78BFA]" />
              <span>Profile, Storage &amp; Settings</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSwitchAccount();
              }}
              className="flex w-full min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 hover:bg-[#F4F6FC] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <UserCheck className="h-3.5 w-3.5 text-[#00BFA6]" />
              <span>{isDemoMode ? 'Sign in with Google' : 'Switch Google Account'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onSignOut();
              }}
              className="flex w-full min-h-[38px] items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
