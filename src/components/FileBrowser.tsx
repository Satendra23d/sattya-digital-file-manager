import React from 'react';
import {
  AudioLines,
  Download,
  Eye,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderInput,
  Image as ImageIcon,
  Info,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import { FileRecord, ManagedFileCategory, ViewMode } from '../types/file';
import { formatBytes, formatUploadDate } from '../services/storageAdapter';

interface FileBrowserProps {
  files: FileRecord[];
  viewMode: ViewMode;
  isLoading: boolean;
  isTrashView?: boolean;
  searchQuery: string;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onPreview: (file: FileRecord) => void;
  onShowDetails: (file: FileRecord) => void;
  onDownload: (file: FileRecord) => void;
  onRename: (file: FileRecord) => void;
  onMove: (file: FileRecord) => void;
  onToggleFavorite: (file: FileRecord) => void;
  onRestore?: (file: FileRecord) => void;
  onDelete: (file: FileRecord) => void;
  onTriggerUpload: () => void;
  onClearSearch: () => void;
}

const CATEGORY_META: Record<
  ManagedFileCategory,
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accentText: string;
    accentSurface: string;
  }
> = {
  documents: {
    label: 'Documents',
    icon: FileSpreadsheet,
    accentText: 'text-[#2878FF]',
    accentSurface: 'bg-blue-50 dark:bg-blue-950/60',
  },
  pdf: {
    label: 'PDF',
    icon: FileText,
    accentText: 'text-[#6536D7] dark:text-[#A78BFA]',
    accentSurface: 'bg-indigo-50 dark:bg-indigo-950/60',
  },
  images: {
    label: 'Images',
    icon: ImageIcon,
    accentText: 'text-[#FF9F43]',
    accentSurface: 'bg-orange-50 dark:bg-orange-950/50',
  },
  videos: {
    label: 'Videos',
    icon: Video,
    accentText: 'text-[#F052A8]',
    accentSurface: 'bg-pink-50 dark:bg-pink-950/50',
  },
  audio: {
    label: 'Audio',
    icon: AudioLines,
    accentText: 'text-[#00BFA6]',
    accentSurface: 'bg-teal-50 dark:bg-teal-950/60',
  },
  other: {
    label: 'Other Files',
    icon: FileArchive,
    accentText: 'text-slate-600 dark:text-slate-300',
    accentSurface: 'bg-slate-100 dark:bg-slate-800',
  },
};

export const FileBrowser: React.FC<FileBrowserProps> = ({
  files,
  viewMode,
  isLoading,
  isTrashView = false,
  searchQuery,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onPreview,
  onShowDetails,
  onDownload,
  onRename,
  onMove,
  onToggleFavorite,
  onRestore,
  onDelete,
  onTriggerUpload,
  onClearSearch,
}) => {
  if (isLoading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111936]">
        <div className="divide-y divide-indigo-50 dark:divide-slate-800">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div className="flex items-center gap-3 flex-1">
                <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
                <div className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="hidden sm:block h-3.5 w-20 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-16 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-white px-6 py-14 text-center shadow-xs dark:border-slate-700 dark:bg-[#111936]">
        {/* Custom Clean Inline SVG Illustration */}
        <svg
          viewBox="0 0 120 96"
          className="h-24 w-28"
          aria-hidden="true"
        >
          <rect x="14" y="22" width="92" height="60" rx="14" className="fill-[#F4F6FC] dark:fill-slate-900" />
          <path
            d="M22 24h26l8 9h42a8 8 0 0 1 8 8v32a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10V32a8 8 0 0 1 8-8z"
            className="fill-indigo-100 dark:fill-indigo-950/60"
          />
          <circle cx="60" cy="54" r="16" className="fill-[#6536D7]/15 dark:fill-[#6536D7]/30" />
          <path
            d="M60 46v16m-7-9 7-7 7 7"
            fill="none"
            stroke="#6536D7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <h3 className="mt-3 font-display text-base font-bold text-[#172554] dark:text-white">
          {searchQuery
            ? 'No matching files found'
            : isTrashView
            ? 'Recently Deleted is empty'
            : 'No files in this folder yet'}
        </h3>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {searchQuery
            ? `No files matched "${searchQuery}" across custom names, original names, or file types.`
            : isTrashView
            ? 'Files you delete are kept safely here so you can restore or permanently remove them.'
            : 'Click Upload Files or drag & drop files anywhere to store them safely in your private SATTYA ENTERPRISES Google Drive folder.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              className="min-h-[42px] rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Clear Search
            </button>
          )}
          {!isTrashView && (
            <button
              type="button"
              onClick={onTriggerUpload}
              className="flex min-h-[44px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:from-[#572CC2] hover:to-[#1F69EB]"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Files</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const allSelected = files.length > 0 && files.every((f) => selectedIds.has(f.id));

  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {files.map((file) => {
          const meta = CATEGORY_META[file.category];
          const Icon = meta.icon;
          const thumbUrl =
            file.category === 'images'
              ? file.previewUrl || file.thumbnailLink
              : file.posterUrl || file.thumbnailLink;
          const isChecked = selectedIds.has(file.id);

          return (
            <article
              key={file.id}
              className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:bg-[#111936] ${
                isChecked
                  ? 'border-[#6536D7] ring-1 ring-[#6536D7] dark:border-[#A78BFA]'
                  : 'border-indigo-100 hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-700'
              }`}
            >
              {/* Multi-Select Checkbox */}
              <label className="absolute left-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white/95 shadow-xs dark:border-slate-600 dark:bg-slate-900/95">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleSelect(file.id)}
                  aria-label={`Select ${file.name}`}
                  className="h-4 w-4 accent-[#6536D7]"
                />
              </label>

              {/* Favorite Star Toggle */}
              {!isTrashView && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(file)}
                  title={file.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                  aria-label={file.isFavorite ? `Unfavorite ${file.name}` : `Favorite ${file.name}`}
                  className={`absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-lg border shadow-xs transition-colors ${
                    file.isFavorite
                      ? 'border-amber-300 bg-amber-50 text-[#FF9F43] dark:border-amber-700 dark:bg-amber-950/90'
                      : 'border-slate-200 bg-white/95 text-slate-400 hover:text-[#FF9F43] dark:border-slate-700 dark:bg-slate-900/95'
                  }`}
                >
                  <Star className={`h-4 w-4 ${file.isFavorite ? 'fill-current' : ''}`} />
                </button>
              )}

              {/* Visual Preview Area */}
              <button
                type="button"
                onClick={() => onPreview(file)}
                className="relative flex aspect-video w-full items-center justify-center overflow-hidden border-b border-indigo-50 bg-[#F4F6FC] text-left focus:outline-none dark:border-slate-800 dark:bg-slate-900"
                aria-label={`Preview ${file.name}`}
              >
                {thumbUrl ? (
                  <>
                    <img
                      src={thumbUrl}
                      alt={file.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                    {file.category === 'videos' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/30">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#172554] shadow-sm">
                          <Video className="h-5 w-5" />
                        </span>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 p-4">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-xl ${meta.accentSurface} ${meta.accentText}`}
                    >
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="font-mono-data text-xs font-medium text-slate-500 dark:text-slate-400">
                      {file.extension}
                    </span>
                  </div>
                )}
              </button>

              {/* Details & Actions */}
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <button
                    type="button"
                    onClick={() => onPreview(file)}
                    className="block w-full truncate text-left font-display text-sm font-bold text-[#172554] hover:text-[#6536D7] dark:text-white dark:hover:text-[#A78BFA]"
                    title={file.name}
                  >
                    {file.name}
                  </button>
                  {file.originalName !== file.name && (
                    <div className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                      Original: {file.originalName}
                    </div>
                  )}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>{file.customFolderName || meta.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-data">{file.extension}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-data">{formatBytes(file.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatUploadDate(file.uploadedAt)}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-1 border-t border-indigo-50 pt-3 dark:border-slate-800/80">
                  {isTrashView ? (
                    <>
                      <button
                        type="button"
                        onClick={() => onRestore?.(file)}
                        className="flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F4F6FC] px-3 py-1.5 text-xs font-semibold text-[#6536D7] hover:bg-indigo-100/70 dark:bg-indigo-950/60 dark:text-[#A78BFA]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(file)}
                        className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Forever</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onPreview(file)}
                        className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#6536D7] hover:bg-[#F4F6FC] dark:text-[#A78BFA] dark:hover:bg-indigo-950/60"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </button>

                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onShowDetails(file)}
                          title="File Details"
                          aria-label={`Details for ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#00BFA6] dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownload(file)}
                          title="Download"
                          aria-label={`Download ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#2878FF] dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRename(file)}
                          title="Rename"
                          aria-label={`Rename ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMove(file)}
                          title="Move to folder"
                          aria-label={`Move ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#2878FF] dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <FolderInput className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(file)}
                          title="Move to Recently Deleted"
                          aria-label={`Delete ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  // List / Data Table View + Mobile Cards
  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111936]">
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-indigo-100 bg-[#F4F6FC]/80 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
              <th className="w-10 py-3 pl-4 pr-2">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  aria-label="Select all visible files"
                  className="h-4 w-4 accent-[#6536D7]"
                />
              </th>
              <th className="py-3 pl-2 pr-3">File Name</th>
              <th className="px-3 py-3 whitespace-nowrap">Folder / Type</th>
              <th className="px-3 py-3 whitespace-nowrap">Upload Date</th>
              <th className="px-3 py-3 text-right whitespace-nowrap">File Size</th>
              <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-indigo-50 dark:divide-slate-800/80">
            {files.map((file) => {
              const meta = CATEGORY_META[file.category];
              const Icon = meta.icon;
              const isChecked = selectedIds.has(file.id);

              return (
                <tr
                  key={file.id}
                  className={`group transition-colors duration-100 ${
                    isChecked
                      ? 'bg-indigo-50/60 dark:bg-indigo-950/35'
                      : 'hover:bg-[#F4F6FC]/70 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <td className="py-2.5 pl-4 pr-2">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => onToggleSelect(file.id)}
                      aria-label={`Select ${file.name}`}
                      className="h-4 w-4 accent-[#6536D7]"
                    />
                  </td>
                  <td className="py-2.5 pl-2 pr-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onPreview(file)}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${meta.accentSurface} ${meta.accentText}`}
                        aria-label={`Preview ${file.name}`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onPreview(file)}
                            className="block max-w-xs lg:max-w-md truncate text-left text-sm font-semibold text-[#172554] hover:text-[#6536D7] dark:text-slate-100 dark:hover:text-[#A78BFA]"
                            title={file.name}
                          >
                            {file.name}
                          </button>
                          {file.isFavorite && !isTrashView && (
                            <Star className="h-3.5 w-3.5 shrink-0 fill-[#FF9F43] text-[#FF9F43]" />
                          )}
                        </div>
                        {file.originalName !== file.name && (
                          <div className="max-w-xs truncate text-[11px] text-slate-400 dark:text-slate-500">
                            Original: {file.originalName}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="px-3 py-2.5 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                    <span>{file.customFolderName || meta.label}</span>
                    <span className="mx-1.5 text-slate-300 dark:text-slate-600" aria-hidden="true">
                      /
                    </span>
                    <span className="font-mono-data text-slate-500 dark:text-slate-400">
                      {file.extension}
                    </span>
                  </td>

                  <td className="px-3 py-2.5 whitespace-nowrap font-mono-data text-xs text-slate-500 dark:text-slate-400">
                    {formatUploadDate(file.uploadedAt)}
                  </td>

                  <td className="px-3 py-2.5 text-right whitespace-nowrap font-mono-data text-xs text-slate-600 dark:text-slate-300">
                    {formatBytes(file.sizeBytes)}
                  </td>

                  <td className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                    {isTrashView ? (
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onRestore?.(file)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#F4F6FC] px-2.5 py-1 text-xs font-semibold text-[#6536D7] hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-[#A78BFA]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(file)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete Forever</span>
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(file)}
                          title={file.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                          aria-label={file.isFavorite ? `Unfavorite ${file.name}` : `Favorite ${file.name}`}
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            file.isFavorite
                              ? 'text-[#FF9F43] hover:bg-amber-50 dark:hover:bg-amber-950/40'
                              : 'text-slate-400 hover:bg-[#F4F6FC] hover:text-[#FF9F43] dark:hover:bg-slate-800'
                          }`}
                        >
                          <Star className={`h-4 w-4 ${file.isFavorite ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onPreview(file)}
                          title="Preview"
                          aria-label={`Preview ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:text-slate-400 dark:hover:bg-indigo-950/60 dark:hover:text-[#A78BFA]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onShowDetails(file)}
                          title="File Details"
                          aria-label={`Details for ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#00BFA6] dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDownload(file)}
                          title="Download"
                          aria-label={`Download ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#2878FF] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRename(file)}
                          title="Rename"
                          aria-label={`Rename ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#6536D7] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMove(file)}
                          title="Move"
                          aria-label={`Move ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#2878FF] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <FolderInput className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(file)}
                          title="Move to Recently Deleted"
                          aria-label={`Delete ${file.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Cards (Touch-Friendly >= 44px buttons) */}
      <div className="divide-y divide-indigo-50 md:hidden dark:divide-slate-800/80">
        {files.map((file) => {
          const meta = CATEGORY_META[file.category];
          const Icon = meta.icon;
          const isChecked = selectedIds.has(file.id);

          return (
            <div key={file.id} className={`p-4 ${isChecked ? 'bg-indigo-50/50 dark:bg-indigo-950/25' : ''}`}>
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => onToggleSelect(file.id)}
                  aria-label={`Select ${file.name}`}
                  className="mt-3 h-4 w-4 shrink-0 accent-[#6536D7]"
                />
                <button
                  type="button"
                  onClick={() => onPreview(file)}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${meta.accentSurface} ${meta.accentText}`}
                  aria-label={`Preview ${file.name}`}
                >
                  <Icon className="h-5 w-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onPreview(file)}
                    className="block w-full truncate text-left text-sm font-bold text-[#172554] dark:text-white"
                  >
                    {file.name}
                  </button>
                  {file.originalName !== file.name && (
                    <div className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                      Original: {file.originalName}
                    </div>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span>{file.customFolderName || meta.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-data">{file.extension}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-data">{formatBytes(file.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatUploadDate(file.uploadedAt)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5">
                {isTrashView ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onRestore?.(file)}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F4F6FC] px-3.5 py-2 text-xs font-semibold text-[#6536D7] dark:bg-indigo-950/60 dark:text-[#A78BFA]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(file)}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 dark:border-red-900/60 dark:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete Forever</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(file)}
                      aria-label={file.isFavorite ? `Unfavorite ${file.name}` : `Favorite ${file.name}`}
                      className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                        file.isFavorite
                          ? 'border-amber-200 bg-amber-50 text-[#FF9F43] dark:border-amber-800 dark:bg-amber-950/50'
                          : 'border-indigo-100 text-slate-400 dark:border-slate-700'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${file.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onPreview(file)}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F4F6FC] px-3.5 py-2 text-xs font-semibold text-[#6536D7] dark:bg-indigo-950/60 dark:text-[#A78BFA]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onShowDetails(file)}
                      aria-label={`Details for ${file.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Info className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDownload(file)}
                      aria-label={`Download ${file.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRename(file)}
                      aria-label={`Rename ${file.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMove(file)}
                      aria-label={`Move ${file.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-100 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      <FolderInput className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(file)}
                      aria-label={`Delete ${file.name}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 text-red-600 dark:border-red-900/60 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
