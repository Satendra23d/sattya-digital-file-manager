import React from 'react';

export const OFFICIAL_LOGO_SRC =
  '/assets/aistudio/WhatsApp_Image_2026-12-15_at_11.44.25_PM_b16fb6ae.jpeg';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#031130] dark:border-slate-700">
        <img
          src={OFFICIAL_LOGO_SRC}
          alt="SATTYA ENTERPRISES official logo"
          className="h-full w-full object-contain"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white truncate">
          SATTYA ENTERPRISES
        </div>
        {!compact && (
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
            Digital File Manager
          </div>
        )}
      </div>
    </div>
  );
};
