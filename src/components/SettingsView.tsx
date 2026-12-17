import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Loader2,
  LogOut,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sun,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  DriveStorageQuota,
  DriveVerificationResult,
  GoogleUserProfile,
} from '../types/file';
import { formatBytes } from '../services/storageAdapter';
import { OFFICIAL_LOGO_SRC } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: GoogleUserProfile | null;
  isDemoMode: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  totalSizeBytes: number;
  totalFilesCount: number;
  driveQuota: DriveStorageQuota | null;
  verificationResult: DriveVerificationResult | null;
  onRunDriveVerification: () => Promise<void>;
  onResetDashboardPrefs: () => void;
  onSwitchAccount: () => void;
  onSignOut: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  isDemoMode,
  isDark,
  onToggleTheme,
  totalSizeBytes,
  totalFilesCount,
  driveQuota,
  verificationResult,
  onRunDriveVerification,
  onResetDashboardPrefs,
  onSwitchAccount,
  onSignOut,
}) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const handleTestClick = async () => {
    setIsVerifying(true);
    setVerifyError(null);
    try {
      await onRunDriveVerification();
    } catch (err) {
      setVerifyError(
        err instanceof Error ? err.message : 'Drive connection test failed.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const hasAccountQuota =
    !isDemoMode &&
    driveQuota?.available &&
    driveQuota.limitBytes !== null &&
    driveQuota.limitBytes > 0 &&
    driveQuota.usageBytes !== null;

  return (
    <div className="space-y-6">
      {/* Account & Multi-User Isolation Card */}
      <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-50 pb-5 dark:border-slate-800">
          <div className="flex items-center gap-4 min-w-0">
            {user?.photoURL && !isDemoMode ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded-2xl border border-indigo-100 object-cover dark:border-slate-700"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-indigo-200 bg-[#031130] dark:border-slate-700">
                <img
                  src={OFFICIAL_LOGO_SRC}
                  alt="SATTYA ENTERPRISES official logo"
                  className="h-full w-full object-contain"
                />
              </div>
            )}

            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#172554] dark:text-white truncate">
                {isDemoMode ? 'Offline Demo Session' : user?.displayName}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                {isDemoMode ? 'Not signed into a Google account' : user?.email}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#6536D7] dark:text-[#A78BFA]">
                {isDemoMode
                  ? 'Isolated Demo Preview'
                  : 'Private Google Account Workspace Active'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSwitchAccount}
              className="flex min-h-[40px] items-center gap-2 rounded-xl border border-indigo-200 bg-[#F4F6FC] px-4 py-2 text-xs font-semibold text-[#6536D7] hover:bg-indigo-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-[#A78BFA]"
            >
              <UserCheck className="h-4 w-4" />
              <span>{isDemoMode ? 'Sign in with Google' : 'Switch Google Account'}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="flex min-h-[40px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <LogOut className="h-4 w-4" />
              <span>{isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-indigo-100 bg-[#F4F6FC] p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              SATTYA App Files
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-[#172554] dark:text-white font-mono-data">
              {totalFilesCount}
            </div>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-[#F4F6FC] p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              SATTYA App Folder Usage
            </div>
            <div className="mt-1 font-display text-2xl font-bold text-[#6536D7] dark:text-[#A78BFA] font-mono-data">
              {formatBytes(totalSizeBytes)}
            </div>
          </div>

          <div className="rounded-xl border border-indigo-100 bg-[#F4F6FC] p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Google Account Free Space
            </div>
            <div className="mt-1 font-display text-xl font-bold text-[#00BFA6] font-mono-data">
              {hasAccountQuota
                ? `${formatBytes(Math.max(0, driveQuota!.limitBytes! - driveQuota!.usageBytes!))} free`
                : 'Unavailable'}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              {hasAccountQuota
                ? `of ${formatBytes(driveQuota!.limitBytes!)} total Google account`
                : isDemoMode
                ? 'Sign in with Google for live quota'
                : 'Restricted by current permission'}
            </div>
          </div>
        </div>
      </div>

      {/* Real Google Drive Verification & Zero-Cost Tier Card */}
      <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-display text-base font-bold text-[#172554] dark:text-white">
              <Cloud className="h-5 w-5 text-[#2878FF]" />
              <span>Google Drive Storage Verification</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Runs a real upload, retrieval, and delete test inside your SATTYA ENTERPRISES Google Drive folder.
            </p>
          </div>

          {!isDemoMode && (
            <button
              type="button"
              disabled={isVerifying}
              onClick={handleTestClick}
              className="flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-[#572CC2] hover:to-[#1F69EB] disabled:opacity-60"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Testing Drive Read/Write...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  <span>Run Live Drive Test</span>
                </>
              )}
            </button>
          )}
        </div>

        {verifyError && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>{verifyError}</span>
          </div>
        )}

        {verificationResult && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00BFA6]" />
            <div>
              <div className="font-semibold">{verificationResult.message}</div>
              <div className="mt-0.5 font-mono-data text-[11px] opacity-80">
                {verificationResult.folderCount} category folders verified at{' '}
                {new Date(verificationResult.testedAt).toLocaleTimeString()}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 space-y-2.5 border-t border-indigo-50 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
          <div className="flex items-center gap-2 font-semibold text-[#172554] dark:text-white">
            <ShieldCheck className="h-4 w-4 text-[#00BFA6]" />
            <span>Permission Scope, Privacy &amp; Zero-Cost Guarantees</span>
          </div>
          <ul className="space-y-1.5 pl-1 text-slate-600 dark:text-slate-400">
            <li>• Every user stores files strictly in their own Google Drive account (`SATTYA ENTERPRISES` folder).</li>
            <li>• Uses minimal `drive.file` permission: this app can only read, edit, or delete files and folders created inside SATTYA ENTERPRISES — never unrelated personal Drive files.</li>
            <li>• Zero paid plans or subscriptions: runs on free Firebase Spark authentication and your existing free Google Drive storage (15 GB standard free tier, shared with Gmail &amp; Google Photos).</li>
            <li>• OAuth access tokens stay strictly in memory and are cleared immediately on sign-out or session expiration.</li>
          </ul>
        </div>
      </div>

      {/* Appearance, Dashboard Reset & App Installation Card */}
      <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
        <h3 className="font-display text-base font-bold text-[#172554] dark:text-white">
          Appearance, Dashboard &amp; App Installation
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex min-h-[42px] items-center gap-2 rounded-xl border border-indigo-100 bg-[#F4F6FC] px-4 py-2 text-xs font-semibold text-[#172554] hover:bg-indigo-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {isDark ? <Sun className="h-4 w-4 text-[#FF9F43]" /> : <Moon className="h-4 w-4 text-[#6536D7]" />}
            <span>{isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
          </button>

          <button
            type="button"
            onClick={onResetDashboardPrefs}
            className="flex min-h-[42px] items-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-4 w-4 text-[#2878FF]" />
            <span>Reset Dashboard Layout &amp; Welcome Guide</span>
          </button>

          <PWAInstallButton variant="header" />
        </div>
      </div>
    </div>
  );
};
