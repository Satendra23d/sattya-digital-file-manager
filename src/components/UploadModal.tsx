import React, { useRef } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CustomFolder, ManagedFileCategory, UploadQueueItem } from '../types/file';
import { formatBytes } from '../services/storageAdapter';

interface UploadModalProps {
  open: boolean;
  queue: UploadQueueItem[];
  customFolders: CustomFolder[];
  isUploading: boolean;
  isDemoMode: boolean;
  onClose: () => void;
  onAddFiles: (files: FileList | null) => void;
  onUpdateItem: (id: string, patch: Partial<UploadQueueItem>) => void;
  onRemoveItem: (id: string) => void;
  onStartUpload: () => void;
  onRetryItem: (id: string) => void;
}

const CATEGORY_OPTIONS: Array<{ id: ManagedFileCategory; label: string }> = [
  { id: 'documents', label: 'Documents' },
  { id: 'pdf', label: 'PDF Files' },
  { id: 'images', label: 'Images' },
  { id: 'videos', label: 'Videos' },
  { id: 'audio', label: 'Audio' },
  { id: 'other', label: 'Other Files' },
];

export const UploadModal: React.FC<UploadModalProps> = ({
  open,
  queue,
  customFolders,
  isUploading,
  isDemoMode,
  onClose,
  onAddFiles,
  onUpdateItem,
  onRemoveItem,
  onStartUpload,
  onRetryItem,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const pendingCount = queue.filter((q) => q.status === 'pending').length;
  const completedCount = queue.filter((q) => q.status === 'completed').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={() => {
        if (!isUploading) onClose();
      }}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111936]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-indigo-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 id="upload-modal-title" className="font-display text-base font-bold text-[#172554] dark:text-white">
              Upload Files to {isDemoMode ? 'Demo Preview' : 'Google Drive'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Rename if needed, pick a category or custom folder, then start upload.
            </p>
          </div>
          <button
            type="button"
            disabled={isUploading}
            onClick={onClose}
            aria-label="Close upload modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#F4F6FC] hover:text-[#172554] disabled:opacity-40 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <input
            ref={inputRef}
            type="file"
            multiple
            onChange={(e) => {
              onAddFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          {/* Dropzone Trigger */}
          <button
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-[#F4F6FC] px-4 py-6 text-center transition-colors hover:border-[#6536D7] hover:bg-indigo-50/40 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-[#A78BFA]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#6536D7] to-[#2878FF] text-white shadow-sm">
              <Upload className="h-5 w-5" />
            </div>
            <span className="mt-2.5 text-xs font-bold text-[#172554] dark:text-slate-200">
              Click to select one or multiple files (फाइल चुनें)
            </span>
            <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Supports PDF, Images, Videos, Audio, Office Docs, TXT &amp; ZIP · Max 500 MB per file
            </span>
          </button>

          {/* Queue Items */}
          {queue.length > 0 && (
            <div className="space-y-3">
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-indigo-100 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="truncate font-medium text-[#172554] dark:text-slate-300">
                          Original: {item.originalName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-data">{formatBytes(item.sizeBytes)}</span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <input
                          type="text"
                          value={item.customName}
                          disabled={item.status !== 'pending'}
                          onChange={(e) =>
                            onUpdateItem(item.id, { customName: e.target.value })
                          }
                          aria-label={`Custom file name for ${item.originalName}`}
                          className="sm:col-span-6 min-h-[38px] rounded-xl border border-indigo-100 bg-white px-3 py-1.5 text-xs text-[#172554] focus:border-[#6536D7] focus:outline-none disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:disabled:bg-slate-800"
                        />
                        <select
                          value={item.category}
                          disabled={item.status !== 'pending'}
                          onChange={(e) =>
                            onUpdateItem(item.id, {
                              category: e.target.value as ManagedFileCategory,
                            })
                          }
                          aria-label={`Target category folder for ${item.originalName}`}
                          className="sm:col-span-3 min-h-[38px] rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 text-xs font-medium text-[#172554] focus:border-[#6536D7] focus:outline-none disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:disabled:bg-slate-800"
                        >
                          {CATEGORY_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <select
                          value={item.targetFolderId || ''}
                          disabled={item.status !== 'pending'}
                          onChange={(e) =>
                            onUpdateItem(item.id, {
                              targetFolderId: e.target.value || undefined,
                            })
                          }
                          aria-label={`Optional custom folder for ${item.originalName}`}
                          className="sm:col-span-3 min-h-[38px] rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 text-xs font-medium text-[#172554] focus:border-[#6536D7] focus:outline-none disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:disabled:bg-slate-800"
                        >
                          <option value="">Default Folder</option>
                          {customFolders.map((cf) => (
                            <option key={cf.id} value={cf.id}>
                              Folder: {cf.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {item.isDuplicate && item.status === 'pending' && (
                        <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-400">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Duplicate name warning: A file named &quot;{item.customName}&quot; already exists. Rename it or proceed to keep both.
                          </span>
                        </div>
                      )}

                      {item.status === 'error' && item.errorMessage && (
                        <div className="flex items-center justify-between gap-2 text-xs text-red-600 dark:text-red-400">
                          <span>{item.errorMessage}</span>
                          <button
                            type="button"
                            onClick={() => onRetryItem(item.id)}
                            className="inline-flex items-center gap-1 font-semibold text-[#2878FF] hover:underline shrink-0"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Retry</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Right Status / Remove */}
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'uploading' && (
                        <span className="flex items-center gap-1.5 font-mono-data text-xs font-semibold text-[#2878FF]">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>{item.progress}%</span>
                        </span>
                      )}
                      {item.status === 'completed' && (
                        <span className="flex items-center gap-1 text-xs font-semibold text-[#00BFA6]">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Uploaded</span>
                        </span>
                      )}
                      {item.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.originalName} from queue`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  {(item.status === 'uploading' || item.status === 'completed') && (
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                      <div
                        className={`h-full transition-all duration-200 ${
                          item.status === 'completed'
                            ? 'bg-[#00BFA6]'
                            : 'bg-gradient-to-r from-[#6536D7] to-[#2878FF]'
                        }`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-100 px-5 py-4 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono-data font-semibold text-[#172554] dark:text-slate-200">
              {queue.length}
            </span>{' '}
            selected ·{' '}
            <span className="font-mono-data">{completedCount}</span> uploaded
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={isUploading}
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-indigo-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F4F6FC] disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {completedCount > 0 && pendingCount === 0 ? 'Done' : 'Cancel'}
            </button>

            <button
              type="button"
              disabled={isUploading || pendingCount === 0}
              onClick={onStartUpload}
              className="flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-[#572CC2] hover:to-[#1F69EB] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    Start Upload {pendingCount > 0 ? `(${pendingCount})` : ''}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
