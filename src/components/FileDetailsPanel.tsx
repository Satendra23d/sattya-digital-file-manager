import React, { useEffect } from 'react';
import {
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileType,
  Folder,
  FolderInput,
  HardDrive,
  Lock,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { FileRecord } from '../types/file';
import { formatBytes, formatUploadDate } from '../services/storageAdapter';

interface FileDetailsPanelProps {
  file: FileRecord | null;
  onClose: () => void;
  onPreview: (file: FileRecord) => void;
  onDownload: (file: FileRecord) => void;
  onRename: (file: FileRecord) => void;
  onMove: (file: FileRecord) => void;
  onToggleFavorite: (file: FileRecord) => void;
  onRestore?: (file: FileRecord) => void;
  onDelete: (file: FileRecord) => void;
}

const CATEGORY_DISPLAY: Record<FileRecord['category'], string> = {
  documents: 'Documents',
  pdf: 'PDF Files',
  images: 'Images',
  videos: 'Videos',
  audio: 'Audio',
  other: 'Other Files',
};

export const FileDetailsPanel: React.FC<FileDetailsPanelProps> = ({
  file,
  onClose,
  onPreview,
  onDownload,
  onRename,
  onMove,
  onToggleFavorite,
  onRestore,
  onDelete,
}) => {
  useEffect(() => {
    if (!file) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [file, onClose]);

  if (!file) return null;

  const isTrashed = Boolean(file.isTrashed);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="file-details-title"
      onClick={onClose}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-indigo-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111936]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-indigo-50 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <h2
              id="file-details-title"
              className="font-display text-base font-bold text-[#172554] dark:text-white truncate"
            >
              File Details
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Metadata &amp; privacy overview
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close file details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-[#F4F6FC] hover:text-[#172554] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* File Title Summary */}
          <div className="rounded-2xl border border-indigo-100 bg-[#F4F6FC] p-4 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="font-display text-sm font-bold text-[#172554] dark:text-white break-words">
              {file.name}
            </div>
            {file.originalName !== file.name && (
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 break-words">
                Original file name: {file.originalName}
              </div>
            )}
            <div className="mt-2.5 flex items-center gap-2 text-xs text-[#6536D7] dark:text-[#A78BFA] font-semibold">
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>
                {file.source === 'drive'
                  ? 'Private in your Google Drive'
                  : 'Local Demo Session File'}
              </span>
            </div>
          </div>

          {/* Metadata Table */}
          <dl className="divide-y divide-indigo-50 rounded-2xl border border-indigo-100 bg-white px-4 text-xs dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Folder className="h-3.5 w-3.5 text-[#2878FF]" />
                <span>Location</span>
              </dt>
              <dd className="font-semibold text-[#172554] dark:text-white text-right">
                {file.customFolderName
                  ? `SATTYA / ${file.customFolderName}`
                  : `SATTYA / ${CATEGORY_DISPLAY[file.category]}`}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <FileType className="h-3.5 w-3.5 text-[#6536D7] dark:text-[#A78BFA]" />
                <span>Type</span>
              </dt>
              <dd className="font-mono-data font-medium text-[#172554] dark:text-slate-200 text-right">
                {file.extension} · {file.mimeType}
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <HardDrive className="h-3.5 w-3.5 text-[#00BFA6]" />
                <span>Size</span>
              </dt>
              <dd className="font-mono-data font-semibold text-[#172554] dark:text-white">
                {formatBytes(file.sizeBytes)} ({file.sizeBytes.toLocaleString()} bytes)
              </dd>
            </div>

            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <Calendar className="h-3.5 w-3.5 text-[#FF9F43]" />
                <span>Uploaded</span>
              </dt>
              <dd className="font-mono-data text-[#172554] dark:text-slate-200">
                {formatUploadDate(file.uploadedAt)}
              </dd>
            </div>

            {file.driveFileId && (
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-slate-500 dark:text-slate-400">Drive ID</dt>
                <dd className="font-mono-data max-w-[200px] truncate text-slate-600 dark:text-slate-300">
                  {file.driveFileId}
                </dd>
              </div>
            )}
          </dl>

          {/* Quick Actions */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Actions
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onPreview(file)}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-3 py-2 text-xs font-semibold text-white"
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </button>

              <button
                type="button"
                onClick={() => onDownload(file)}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-[#F4F6FC] px-3 py-2 text-xs font-semibold text-[#172554] hover:bg-indigo-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <Download className="h-3.5 w-3.5 text-[#2878FF]" />
                <span>Download</span>
              </button>

              {!isTrashed ? (
                <>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(file)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Star className={`h-3.5 w-3.5 text-[#FF9F43] ${file.isFavorite ? 'fill-current' : ''}`} />
                    <span>{file.isFavorite ? 'Favorited' : 'Favorite'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRename(file)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#6536D7] dark:text-[#A78BFA]" />
                    <span>Rename</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onMove(file)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <FolderInput className="h-3.5 w-3.5 text-[#00BFA6]" />
                    <span>Move</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(file)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Trash</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onRestore?.(file)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-[#F4F6FC] px-3 py-2 text-xs font-semibold text-[#6536D7] dark:border-slate-700 dark:bg-slate-800 dark:text-[#A78BFA]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(file)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-900 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Forever</span>
                  </button>
                </>
              )}
            </div>

            {file.webViewLink && (
              <a
                href={file.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-100 bg-white px-4 py-2 text-xs font-semibold text-[#2878FF] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open in Google Drive</span>
              </a>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
