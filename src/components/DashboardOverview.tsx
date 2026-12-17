import React, { useState } from 'react';
import {
  Activity,
  AudioLines,
  BookOpen,
  Clock,
  Download,
  Eye,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  HardDrive,
  History,
  Image as ImageIcon,
  Info,
  SlidersHorizontal,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  ActivityEvent,
  DashboardWidgetPrefs,
  DriveStorageQuota,
  FileRecord,
  ManagedFileCategory,
  NavSection,
} from '../types/file';
import { formatBytes, formatUploadDate } from '../services/storageAdapter';

interface DashboardOverviewProps {
  files: FileRecord[];
  recentlyOpenedFiles: FileRecord[];
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  counts: Record<
    'all' | 'pdf' | 'images' | 'videos' | 'audio' | 'documents' | 'other' | 'favorites' | 'trash',
    number
  >;
  sizes: Record<ManagedFileCategory, number>;
  totalSizeBytes: number;
  driveQuota: DriveStorageQuota | null;
  recentActivity: ActivityEvent[];
  widgetPrefs: DashboardWidgetPrefs;
  onUpdateWidgetPrefs: (patch: Partial<DashboardWidgetPrefs>) => void;
  onPreview: (file: FileRecord) => void;
  onDownload: (file: FileRecord) => void;
  onShowDetails: (file: FileRecord) => void;
  onQuickUpload: () => void;
  onCreateFolder: () => void;
  isDemoMode: boolean;
}

const HERO_CATEGORY_CARDS: Array<{
  id: ManagedFileCategory;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  shadow: string;
}> = [
  {
    id: 'documents',
    label: 'Documents',
    subtitle: 'DOCX, XLSX, PPTX, TXT',
    icon: FileSpreadsheet,
    gradient: 'from-[#2878FF] to-[#5196FF]',
    shadow: 'shadow-blue-500/20',
  },
  {
    id: 'images',
    label: 'Images',
    subtitle: 'JPG, PNG, WEBP',
    icon: ImageIcon,
    gradient: 'from-[#FF9F43] to-[#FF7B3B]',
    shadow: 'shadow-orange-500/20',
  },
  {
    id: 'videos',
    label: 'Videos',
    subtitle: 'MP4, MOV, MKV',
    icon: Video,
    gradient: 'from-[#F052A8] to-[#DB348C]',
    shadow: 'shadow-pink-500/20',
  },
  {
    id: 'audio',
    label: 'Audio',
    subtitle: 'MP3, WAV, AAC',
    icon: AudioLines,
    gradient: 'from-[#00BFA6] to-[#0D9488]',
    shadow: 'shadow-teal-500/20',
  },
];

const DONUT_SEGMENTS: Array<{
  id: ManagedFileCategory;
  label: string;
  stroke: string;
  dot: string;
}> = [
  { id: 'documents', label: 'Documents', stroke: '#2878FF', dot: 'bg-[#2878FF]' },
  { id: 'pdf', label: 'PDF Files', stroke: '#6536D7', dot: 'bg-[#6536D7]' },
  { id: 'images', label: 'Images', stroke: '#FF9F43', dot: 'bg-[#FF9F43]' },
  { id: 'videos', label: 'Videos', stroke: '#F052A8', dot: 'bg-[#F052A8]' },
  { id: 'audio', label: 'Audio', stroke: '#00BFA6', dot: 'bg-[#00BFA6]' },
  { id: 'other', label: 'Other Files', stroke: '#94A3B8', dot: 'bg-slate-400' },
];

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  files,
  recentlyOpenedFiles,
  activeSection,
  onSelectSection,
  counts,
  sizes,
  totalSizeBytes,
  driveQuota,
  recentActivity,
  widgetPrefs,
  onUpdateWidgetPrefs,
  onPreview,
  onDownload,
  onShowDetails,
  onQuickUpload,
  onCreateFolder,
  isDemoMode,
}) => {
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const isFullDashboard = activeSection === 'dashboard';
  const recentUploads = files.slice(0, 6);

  const hasAccountQuota =
    !isDemoMode &&
    driveQuota?.available &&
    driveQuota.limitBytes !== null &&
    driveQuota.limitBytes > 0 &&
    driveQuota.usageBytes !== null;

  const accountTotal = hasAccountQuota ? driveQuota!.limitBytes! : 0;
  const accountUsed = hasAccountQuota ? driveQuota!.usageBytes! : 0;
  const accountFree = hasAccountQuota ? Math.max(0, accountTotal - accountUsed) : 0;
  const accountPct = hasAccountQuota
    ? Math.min(100, (accountUsed / accountTotal) * 100)
    : 0;

  // Circular SVG Donut Geometry (r = 52 -> circumference ≈ 326.73)
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const donutArcs = (() => {
    if (totalSizeBytes <= 0) return [];
    let offset = 0;
    return DONUT_SEGMENTS.map((seg) => {
      const value = sizes[seg.id];
      if (value <= 0) return null;
      const ratio = value / totalSizeBytes;
      const dashLength = Math.max(4, ratio * circumference);
      const item = {
        ...seg,
        dashArray: `${dashLength} ${circumference}`,
        dashOffset: -offset,
        bytes: value,
        pct: (ratio * 100).toFixed(1),
      };
      offset += dashLength;
      return item;
    }).filter((x): x is NonNullable<typeof x> => Boolean(x));
  })();

  return (
    <section aria-label="Dashboard overview" className="space-y-6">
      {/* Quick Actions & Customize Bar (on Full Dashboard) */}
      {isFullDashboard && (
        <div className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Quick Actions:
            </span>
            <button
              type="button"
              onClick={onQuickUpload}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-transform duration-150 hover:scale-[1.02]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Files</span>
            </button>
            <button
              type="button"
              onClick={onCreateFolder}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-[#F4F6FC] px-3 py-1.5 text-xs font-semibold text-[#172554] hover:bg-indigo-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <FolderPlus className="h-3.5 w-3.5 text-[#2878FF]" />
              <span>New Folder</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('pdf')}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-1.5 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <FileText className="h-3.5 w-3.5 text-[#6536D7] dark:text-[#A78BFA]" />
              <span>PDF Files</span>
              <span className="font-mono-data text-slate-400">({counts.pdf})</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('favorites')}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-1.5 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Star className="h-3.5 w-3.5 text-[#FF9F43]" />
              <span>Favorites</span>
              <span className="font-mono-data text-slate-400">({counts.favorites})</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('trash')}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-1.5 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Trash2 className="h-3.5 w-3.5 text-[#F052A8]" />
              <span>Recently Deleted</span>
              <span className="font-mono-data text-slate-400">({counts.trash})</span>
            </button>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCustomizeOpen((o) => !o)}
              aria-expanded={customizeOpen}
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-[#F4F6FC] px-3 py-1.5 text-xs font-semibold text-[#6536D7] hover:bg-indigo-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-[#A78BFA]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Customize</span>
            </button>

            {customizeOpen && (
              <div className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-indigo-100 bg-white p-3.5 shadow-xl dark:border-slate-700 dark:bg-[#111936]">
                <div className="flex items-center justify-between pb-2 border-b border-indigo-50 dark:border-slate-800">
                  <span className="text-xs font-bold text-[#172554] dark:text-white">
                    Customize Dashboard
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomizeOpen(false)}
                    aria-label="Close customize menu"
                    className="text-slate-400 hover:text-[#172554] dark:hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2.5 space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {(
                    [
                      ['showWelcomeGuide', 'First-Time User Guide'],
                      ['showCategoryCards', '4 Category Gradient Cards'],
                      ['showRecentUploads', 'Recent Uploads Table'],
                      ['showRecentlyOpened', 'Recently Opened Files'],
                      ['showStorageChart', 'Circular Storage Panel'],
                      ['showRecentActivity', 'Recent Activity Feed'],
                    ] as Array<[keyof DashboardWidgetPrefs, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="flex cursor-pointer items-center justify-between gap-2 py-0.5">
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={widgetPrefs[key]}
                        onChange={(e) =>
                          onUpdateWidgetPrefs({ [key]: e.target.checked })
                        }
                        className="h-4 w-4 accent-[#6536D7]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* First-Time User Welcome Guide (Hindi-Friendly Simple English) */}
      {isFullDashboard && widgetPrefs.showWelcomeGuide && (
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-[#6536D7]/8 via-[#2878FF]/8 to-[#00BFA6]/8 p-5 dark:border-slate-800 dark:bg-[#111936]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#6536D7] to-[#2878FF] text-white">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-display text-sm font-bold text-[#172554] dark:text-white">
                  Quick Start Guide · Pehli Baar Use Kar Rahe Hain?
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  4 easy steps to upload, find, view, and download your files safely.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUpdateWidgetPrefs({ showWelcomeGuide: false })}
              className="rounded-lg border border-indigo-200 bg-white px-3 py-1 text-xs font-semibold text-[#172554] hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Hide Guide
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-indigo-100/80 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="text-xs font-bold text-[#6536D7] dark:text-[#A78BFA]">
                1. Upload (फाइल अपलोड)
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Click <strong>Upload Files</strong> or drag &amp; drop files anywhere on screen.
              </p>
            </div>
            <div className="rounded-xl border border-indigo-100/80 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="text-xs font-bold text-[#2878FF]">
                2. Find (नाम से खोजें)
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Use the top search bar (press <kbd className="rounded border px-1 font-mono-data">/</kbd>) or pick a category.
              </p>
            </div>
            <div className="rounded-xl border border-indigo-100/80 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="text-xs font-bold text-[#FF9F43]">
                3. Preview (देखें और संपादित करें)
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Click any file name to preview PDFs, photos, videos, or rename &amp; star it.
              </p>
            </div>
            <div className="rounded-xl border border-indigo-100/80 bg-white/90 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="text-xs font-bold text-[#00BFA6]">
                4. Download &amp; Trash (सुरक्षित सेव)
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Download anytime. Deleted files stay recoverable in <strong>Recently Deleted</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4 Colorful Category Gradient Cards (Documents Blue, Images Orange, Videos Pink, Audio Teal) */}
      {(widgetPrefs.showCategoryCards || !isFullDashboard) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {HERO_CATEGORY_CARDS.map((card) => {
            const Icon = card.icon;
            const count = counts[card.id];
            const bytes = sizes[card.id];
            const pct = totalSizeBytes > 0 ? Math.round((bytes / totalSizeBytes) * 100) : 0;
            const isSelected = activeSection === card.id;

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectSection(isSelected ? 'all' : card.id)}
                className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.gradient} p-5 text-left text-white shadow-lg ${card.shadow} transition-all duration-150 hover:-translate-y-0.5 hover:shadow-xl ${
                  isSelected ? 'ring-2 ring-[#172554] ring-offset-2 dark:ring-white dark:ring-offset-[#0B1124]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 backdrop-blur-xs transition-transform duration-150 group-hover:scale-105">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-bold font-mono-data leading-none">
                      {count}
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-white/85">
                      {count === 1 ? 'file' : 'files'}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <div>
                    <div className="font-display text-base font-bold">{card.label}</div>
                    <div className="text-[11px] text-white/80">{card.subtitle}</div>
                  </div>
                  <span className="font-mono-data text-xs font-semibold text-white">
                    {formatBytes(bytes)}
                  </span>
                </div>

                {/* Real Visual Progress Indicator */}
                <div className="mt-3.5">
                  <div className="flex items-center justify-between text-[11px] text-white/85">
                    <span>App Share</span>
                    <span className="font-mono-data font-semibold">{pct}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${bytes > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Multi-Column Balanced Dashboard Workspace (Recent Uploads + Storage Donut Chart + Activity) */}
      {isFullDashboard && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left 8 Columns: Recent Uploads Table + Recently Opened */}
          <div className="space-y-6 xl:col-span-8">
            {widgetPrefs.showRecentUploads && (
              <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111936]">
                <div className="flex items-center justify-between border-b border-indigo-50 px-5 py-4 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#6536D7] dark:text-[#A78BFA]" />
                    <h2 className="font-display text-sm font-bold text-[#172554] dark:text-white">
                      Recent Uploads
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSection('all')}
                    className="text-xs font-semibold text-[#2878FF] hover:underline"
                  >
                    View All Files →
                  </button>
                </div>

                {recentUploads.length === 0 ? (
                  <div className="px-6 py-10 text-center">
                    <p className="text-sm font-medium text-[#172554] dark:text-white">
                      No uploaded files yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Click Upload Files to add your first document, PDF, image, video, or audio file.
                    </p>
                    <button
                      type="button"
                      onClick={onQuickUpload}
                      className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload First File</span>
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-b border-indigo-50 bg-[#F4F6FC]/80 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                          <th className="py-2.5 pl-5 pr-3">File Name</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Type / Folder</th>
                          <th className="px-3 py-2.5 whitespace-nowrap">Date</th>
                          <th className="px-3 py-2.5 text-right whitespace-nowrap">Size</th>
                          <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-indigo-50 dark:divide-slate-800/80">
                        {recentUploads.map((file) => (
                          <tr
                            key={file.id}
                            className="hover:bg-[#F4F6FC]/70 dark:hover:bg-slate-800/40"
                          >
                            <td className="py-2.5 pl-5 pr-3">
                              <button
                                type="button"
                                onClick={() => onPreview(file)}
                                className="block max-w-[210px] sm:max-w-[280px] truncate text-left text-xs font-semibold text-[#172554] hover:text-[#6536D7] dark:text-slate-100 dark:hover:text-[#A78BFA]"
                                title={file.name}
                              >
                                {file.name}
                              </button>
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono-data">{file.extension}</span>
                              {file.customFolderName && (
                                <>
                                  <span className="mx-1" aria-hidden="true">·</span>
                                  <span>{file.customFolderName}</span>
                                </>
                              )}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap font-mono-data text-xs text-slate-500 dark:text-slate-400">
                              {formatUploadDate(file.uploadedAt)}
                            </td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap font-mono-data text-xs text-slate-600 dark:text-slate-300">
                              {formatBytes(file.sizeBytes)}
                            </td>
                            <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => onPreview(file)}
                                  title="Preview"
                                  aria-label={`Preview ${file.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:hover:bg-slate-800"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDownload(file)}
                                  title="Download"
                                  aria-label={`Download ${file.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#2878FF] dark:hover:bg-slate-800"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onShowDetails(file)}
                                  title="File details"
                                  aria-label={`Details for ${file.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#00BFA6] dark:hover:bg-slate-800"
                                >
                                  <Info className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Recently Opened Files */}
            {widgetPrefs.showRecentlyOpened && (
              <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
                <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4 text-[#00BFA6]" />
                    <h2 className="font-display text-sm font-bold text-[#172554] dark:text-white">
                      Recently Opened Files
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">Quick Resume</span>
                </div>

                {recentlyOpenedFiles.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Files you preview or open will appear here for fast access.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {recentlyOpenedFiles.slice(0, 4).map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => onPreview(file)}
                        className="flex items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-[#F4F6FC]/70 px-3.5 py-2.5 text-left transition-colors hover:border-[#6536D7]/40 hover:bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:hover:bg-slate-800"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-semibold text-[#172554] dark:text-white">
                            {file.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="font-mono-data">{file.extension}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-data">{formatBytes(file.sizeBytes)}</span>
                          </div>
                        </div>
                        <Eye className="h-4 w-4 shrink-0 text-[#6536D7] dark:text-[#A78BFA]" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right 4 Columns: Storage Details Donut Chart + Recent Activity */}
          <div className="space-y-6 xl:col-span-4">
            {widgetPrefs.showStorageChart && (
              <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
                <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-4 w-4 text-[#2878FF]" />
                    <h2 className="font-display text-sm font-bold text-[#172554] dark:text-white">
                      Storage Details
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectSection('settings')}
                    className="text-xs font-semibold text-[#6536D7] hover:underline dark:text-[#A78BFA]"
                  >
                    Verify
                  </button>
                </div>

                {/* Circular SVG Donut Chart for App Category Breakdown */}
                <div className="mt-4 flex flex-col items-center">
                  <div className="relative flex h-36 w-36 items-center justify-center">
                    <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="14"
                        className="text-indigo-100 dark:text-slate-800"
                      />
                      {donutArcs.map((arc) => (
                        <circle
                          key={arc.id}
                          cx="64"
                          cy="64"
                          r={radius}
                          fill="none"
                          stroke={arc.stroke}
                          strokeWidth="14"
                          strokeDasharray={arc.dashArray}
                          strokeDashoffset={arc.dashOffset}
                          strokeLinecap="butt"
                        />
                      ))}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-display text-base font-bold text-[#172554] dark:text-white font-mono-data">
                        {formatBytes(totalSizeBytes)}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {counts.all} app {counts.all === 1 ? 'file' : 'files'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Real Category Usage Breakdown */}
                <div className="mt-4 space-y-2 border-t border-indigo-50 pt-3.5 text-xs dark:border-slate-800">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    SATTYA App Folder Breakdown
                  </div>
                  {DONUT_SEGMENTS.map((seg) => (
                    <div key={seg.id} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <span className={`h-2.5 w-2.5 rounded-full ${seg.dot}`} />
                        <span>{seg.label}</span>
                        <span className="font-mono-data text-[11px] text-slate-400">
                          ({counts[seg.id]})
                        </span>
                      </span>
                      <span className="font-mono-data font-medium text-[#172554] dark:text-white">
                        {formatBytes(sizes[seg.id])}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Account-Wide Real Google Drive Quota (Clearly Separated) */}
                <div className="mt-4 rounded-xl border border-indigo-100 bg-[#F4F6FC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="font-semibold text-[#172554] dark:text-white">
                    Google Account-Wide Storage
                  </div>
                  {hasAccountQuota ? (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>Total Capacity</span>
                        <span className="font-mono-data font-semibold">
                          {formatBytes(accountTotal)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>Account Used</span>
                        <span className="font-mono-data font-semibold text-[#6536D7] dark:text-[#A78BFA]">
                          {formatBytes(accountUsed)} ({accountPct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <span>Free Storage</span>
                        <span className="font-mono-data font-semibold text-[#00BFA6]">
                          {formatBytes(accountFree)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {isDemoMode
                        ? 'Offline Demo Mode: sign in with Google to view live Drive account quota.'
                        : driveQuota?.unavailableReason ||
                          'Account-wide Drive quota unavailable with current permissions.'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Recent Activity Section */}
            {widgetPrefs.showRecentActivity && (
              <div className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111936]">
                <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#F052A8]" />
                    <h2 className="font-display text-sm font-bold text-[#172554] dark:text-white">
                      Recent Activity
                    </h2>
                  </div>
                  <span className="text-xs text-slate-400">Live Log</span>
                </div>

                {recentActivity.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    Your uploads, folders, renames, favorites, and deletes appear here.
                  </p>
                ) : (
                  <ul className="divide-y divide-indigo-50 dark:divide-slate-800/80">
                    {recentActivity.slice(0, 6).map((evt) => (
                      <li key={evt.id} className="flex items-center justify-between gap-3 py-2.5">
                        <span className="min-w-0 truncate text-xs text-slate-700 dark:text-slate-300">
                          {evt.description}
                        </span>
                        <span className="font-mono-data shrink-0 text-[11px] text-slate-400">
                          {new Date(evt.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Compact Secondary Strip for PDF & Other Files on Category views */}
      {!isFullDashboard && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectSection('pdf')}
            className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeSection === 'pdf'
                ? 'border-[#6536D7] bg-[#6536D7] text-white'
                : 'border-indigo-100 bg-white text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-800 dark:bg-[#111936] dark:text-slate-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>PDF Files ({counts.pdf})</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectSection('other')}
            className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeSection === 'other'
                ? 'border-[#6536D7] bg-[#6536D7] text-white'
                : 'border-indigo-100 bg-white text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-800 dark:bg-[#111936] dark:text-slate-200'
            }`}
          >
            <FileArchive className="h-3.5 w-3.5" />
            <span>Other Files ({counts.other})</span>
          </button>
        </div>
      )}
    </section>
  );
};
