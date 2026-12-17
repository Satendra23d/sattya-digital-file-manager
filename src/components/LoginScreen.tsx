import React from 'react';
import {
  AlertCircle,
  Cloud,
  FolderLock,
  Loader2,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { OFFICIAL_LOGO_SRC } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onGoogleSignIn: () => void;
  onEnterDemoMode: () => void;
  isSigningIn: boolean;
  authNotice: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  isDark,
  onToggleTheme,
  onGoogleSignIn,
  onEnterDemoMode,
  isSigningIn,
  authNotice,
}) => {
  return (
    <div className="flex min-h-screen flex-col bg-[#F4F6FC] text-[#172554] dark:bg-[#0B1124] dark:text-slate-100">
      {/* Top Header */}
      <header className="flex h-16 items-center justify-between gap-3 border-b border-indigo-100 bg-white/95 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-[#111936]/95 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-indigo-200/70 bg-[#031130] shadow-xs dark:border-slate-700">
            <img
              src={OFFICIAL_LOGO_SRC}
              alt="SATTYA ENTERPRISES official logo"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-[#172554] dark:text-white truncate">
            SATTYA ENTERPRISES
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-600 shadow-xs transition-colors hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Centered Login Card */}
      <main className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
        {/* Vibrant multi-accent backdrop glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-gradient-to-tr from-[#6536D7]/20 via-[#2878FF]/15 to-[#00BFA6]/20 blur-3xl"
        />

        <div className="relative w-full max-w-lg rounded-3xl border border-indigo-100 bg-white p-6 shadow-xl shadow-indigo-950/5 dark:border-slate-800 dark:bg-[#111936] dark:shadow-none sm:p-8">
          {/* Official Centered Logo Showcase */}
          <div className="flex flex-col items-center text-center">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-indigo-200/70 bg-[#031130] shadow-md dark:border-slate-700 sm:h-32 sm:w-32">
              <img
                src={OFFICIAL_LOGO_SRC}
                alt="SATTYA ENTERPRISES official logo"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="mt-5 font-display text-2xl font-bold tracking-tight text-[#172554] dark:text-white">
              SATTYA ENTERPRISES
            </h1>
            <p className="mt-1 bg-gradient-to-r from-[#6536D7] via-[#2878FF] to-[#00BFA6] bg-clip-text text-sm font-bold text-transparent">
              Personal Cloud File Manager
            </p>
            <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Namaste! Sign in with your own Google account to keep all your PDFs, documents, photos, videos, and audio organized inside your private{' '}
              <strong className="font-semibold text-[#172554] dark:text-white">SATTYA ENTERPRISES</strong>{' '}
              folder on Google Drive.
            </p>
          </div>

          {/* Auth Error / Session Notice */}
          {authNotice && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authNotice}</span>
            </div>
          )}

          {/* Primary Google Sign-In CTA */}
          <div className="mt-6">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={isSigningIn}
              className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition-all duration-150 hover:from-[#572CC2] hover:to-[#1F69EB] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-white" />
                  <span>Signing in with Google...</span>
                </>
              ) : (
                <>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white p-0.5">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  </span>
                  <span>Sign in with Google (Apna Account Jodein)</span>
                </>
              )}
            </button>
          </div>

          {/* Isolated Offline Demo Mode */}
          <div className="mt-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-indigo-100 dark:bg-slate-800" />
            <span className="text-xs text-slate-400 dark:text-slate-500">or try preview</span>
            <div className="h-px flex-1 bg-indigo-100 dark:bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={onEnterDemoMode}
            disabled={isSigningIn}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center rounded-2xl border border-indigo-100 bg-[#F4F6FC] px-4 py-2 text-xs font-semibold text-[#172554] transition-colors hover:bg-indigo-100/70 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Explore Offline Demo Mode (Sample Files Only)
          </button>

          {/* Privacy, Permission & Zero-Cost Summary */}
          <div className="mt-6 space-y-2.5 border-t border-indigo-100 pt-5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#6536D7] dark:text-[#A78BFA]" />
              <span>
                Private multi-user workspaces: every person signs in with their own Google account and sees only their own files.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00BFA6]" />
              <span>
                Minimal permission (`drive.file`): we only access files &amp; folders created inside SATTYA ENTERPRISES — never your other personal Drive files.
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <Cloud className="mt-0.5 h-4 w-4 shrink-0 text-[#2878FF]" />
              <span>
                100% free using your personal Google Drive storage quota (no subscriptions or billing required).
              </span>
            </div>
            <div className="flex items-start gap-2.5">
              <FolderLock className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9F43]" />
              <span>
                Installable on Windows laptops, tablets, and Android phones.
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
