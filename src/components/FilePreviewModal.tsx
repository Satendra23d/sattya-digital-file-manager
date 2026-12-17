import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  AudioLines,
  Download,
  ExternalLink,
  FileArchive,
  FileSpreadsheet,
  FileText,
  FolderInput,
  Image as ImageIcon,
  Info,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Star,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { FileRecord } from '../types/file';
import { formatBytes, formatUploadDate } from '../services/storageAdapter';
import { DriveApiError, fetchDriveFileBlob } from '../services/googleDriveService';

interface FilePreviewModalProps {
  file: FileRecord | null;
  accessToken: string | null;
  onClose: () => void;
  onDownload: (file: FileRecord) => void;
  onRename: (file: FileRecord) => void;
  onMove: (file: FileRecord) => void;
  onShowDetails: (file: FileRecord) => void;
  onToggleFavorite: (file: FileRecord) => void;
  onRestore?: (file: FileRecord) => void;
  onDelete: (file: FileRecord) => void;
  onAuthExpired: () => void;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  file,
  accessToken,
  onClose,
  onDownload,
  onRename,
  onMove,
  onShowDetails,
  onToggleFavorite,
  onRestore,
  onDelete,
  onAuthExpired,
}) => {
  const [imageZoomed, setImageZoomed] = useState(false);
  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [demoVideoPlaying, setDemoVideoPlaying] = useState(false);
  const [demoVideoProgress, setDemoVideoProgress] = useState(18);

  const [driveObjectUrl, setDriveObjectUrl] = useState<string | null>(null);
  const [driveTextContent, setDriveTextContent] = useState<string | null>(null);
  const [loadingDriveMedia, setLoadingDriveMedia] = useState(false);
  const [drivePreviewError, setDrivePreviewError] = useState<string | null>(null);

  useEffect(() => {
    setImageZoomed(false);
    setImageLoadFailed(false);
    setDemoVideoPlaying(false);
    setDemoVideoProgress(18);
    setDrivePreviewError(null);
    setDriveTextContent(null);

    let revoked = false;
    let createdUrl: string | null = null;

    const loadDrivePreview = async () => {
      if (!file || file.source !== 'drive' || !file.driveFileId || !accessToken) {
        setDriveObjectUrl(null);
        setLoadingDriveMedia(false);
        return;
      }

      if (file.sizeBytes > 35 * 1024 * 1024) {
        setDrivePreviewError(
          'This file is larger than 35 MB. Click Download or Open in Google Drive to view it.'
        );
        return;
      }

      setLoadingDriveMedia(true);
      try {
        const blob = await fetchDriveFileBlob(accessToken, file.driveFileId);
        if (revoked) return;

        const isTextLike =
          file.category === 'documents' &&
          (file.mimeType.startsWith('text/') ||
            ['TXT', 'CSV', 'JSON', 'MD', 'LOG', 'XML'].includes(file.extension));

        if (isTextLike) {
          const txt = await blob.text();
          if (!revoked) setDriveTextContent(txt);
        } else {
          createdUrl = URL.createObjectURL(blob);
          if (!revoked) setDriveObjectUrl(createdUrl);
        }
      } catch (err) {
        if (revoked) return;
        if (err instanceof DriveApiError && err.isAuthExpired) {
          onAuthExpired();
          return;
        }
        setDrivePreviewError(
          err instanceof Error ? err.message : 'Unable to load preview from Google Drive.'
        );
      } finally {
        if (!revoked) setLoadingDriveMedia(false);
      }
    };

    loadDrivePreview();

    return () => {
      revoked = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [file?.id, accessToken, onAuthExpired]);

  useEffect(() => {
    if (!file) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [file, onClose]);

  useEffect(() => {
    if (!demoVideoPlaying) return;
    const timer = window.setInterval(() => {
      setDemoVideoProgress((prev) => (prev >= 100 ? 0 : prev + 2));
    }, 250);
    return () => window.clearInterval(timer);
  }, [demoVideoPlaying]);

  if (!file) return null;

  const activeMediaUrl = file.source === 'drive' ? driveObjectUrl : file.previewUrl;
  const activeTextContent =
    file.source === 'drive' ? driveTextContent : file.textContent;
  const isTrashed = Boolean(file.isTrashed);

  const renderPreviewBody = () => {
    if (loadingDriveMedia) {
      return (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-indigo-100 bg-[#F4F6FC] p-8 dark:border-slate-800 dark:bg-slate-900">
          <Loader2 className="h-8 w-8 animate-spin text-[#6536D7] dark:text-[#A78BFA]" />
          <p className="mt-3 text-xs font-medium text-slate-600 dark:text-slate-300">
            Loading secure preview from Google Drive...
          </p>
        </div>
      );
    }

    if (drivePreviewError) {
      return (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-indigo-100 bg-[#F4F6FC] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <AlertCircle className="h-10 w-10 text-[#FF9F43]" />
          <p className="mt-3 max-w-md text-sm font-medium text-[#172554] dark:text-slate-200">
            {drivePreviewError}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download File</span>
            </button>
            {file.webViewLink && (
              <a
                href={file.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open in Drive</span>
              </a>
            )}
          </div>
        </div>
      );
    }

    if (file.category === 'images') {
      if (activeMediaUrl && !imageLoadFailed) {
        return (
          <div className="relative flex flex-col items-center justify-center rounded-xl border border-indigo-100 bg-[#F4F6FC] p-3 dark:border-slate-800 dark:bg-slate-950">
            <div className="flex w-full justify-end pb-2">
              <button
                type="button"
                onClick={() => setImageZoomed((z) => !z)}
                className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-medium text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {imageZoomed ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Fit to Frame</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Actual Size</span>
                  </>
                )}
              </button>
            </div>
            <div className="max-h-[60vh] w-full overflow-auto flex items-center justify-center">
              <img
                src={activeMediaUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                onError={() => setImageLoadFailed(true)}
                className={`rounded-lg transition-transform duration-200 ${
                  imageZoomed ? 'max-w-none w-auto' : 'max-h-[55vh] w-auto object-contain'
                }`}
              />
            </div>
          </div>
        );
      }

      return (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-xl border border-indigo-100 bg-[#F4F6FC] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <ImageIcon className="h-12 w-12 text-[#FF9F43]" />
          <p className="mt-3 text-sm font-semibold text-[#172554] dark:text-white">{file.name}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Image preview unavailable for this format. Use Download to save it locally.
          </p>
        </div>
      );
    }

    if (file.category === 'videos') {
      if (activeMediaUrl) {
        return (
          <div className="overflow-hidden rounded-xl border border-indigo-100 bg-slate-950 dark:border-slate-800">
            <video src={activeMediaUrl} controls className="max-h-[60vh] w-full" />
          </div>
        );
      }

      return (
        <div className="overflow-hidden rounded-xl border border-indigo-100 bg-slate-950 dark:border-slate-800">
          <div className="relative aspect-video w-full bg-slate-900">
            {file.posterUrl ? (
              <img
                src={file.posterUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-90"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Video className="h-14 w-14 text-[#F052A8]" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-white">
              <div className="flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setDemoVideoPlaying((p) => !p)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F052A8] text-white hover:opacity-90"
                  aria-label={demoVideoPlaying ? 'Pause preview' : 'Play preview'}
                >
                  {demoVideoPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <div className="flex-1">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={demoVideoProgress}
                    onChange={(e) => setDemoVideoProgress(Number(e.target.value))}
                    aria-label="Video preview timeline"
                    className="w-full accent-[#F052A8]"
                  />
                </div>
                <span className="font-mono-data text-xs text-slate-200 whitespace-nowrap">
                  {file.durationLabel || '03:00'}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-300">
                Sample video storyboard preview. Upload an MP4 or WebM file for full native playback.
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (file.category === 'audio') {
      return (
        <div className="rounded-xl border border-indigo-100 bg-[#F4F6FC] p-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#00BFA6] to-[#0D9488] text-white">
              <AudioLines className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="truncate text-sm font-semibold text-[#172554] dark:text-white">
                {file.name}
              </h4>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {file.extension} Audio · {formatBytes(file.sizeBytes)}
                {file.durationLabel ? ` · ${file.durationLabel}` : ''}
              </p>
            </div>
          </div>
          {activeMediaUrl ? (
            <audio src={activeMediaUrl} controls className="mt-5 w-full" />
          ) : (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Audio preview unavailable. Click Download to play locally.
            </p>
          )}
        </div>
      );
    }

    if (file.category === 'pdf') {
      if (activeMediaUrl) {
        return (
          <div className="overflow-hidden rounded-xl border border-indigo-100 bg-white dark:border-slate-800 dark:bg-slate-950">
            <iframe title={file.name} src={activeMediaUrl} className="h-[62vh] w-full" />
          </div>
        );
      }

      return (
        <div className="rounded-xl border border-indigo-100 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-950 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-indigo-50 pb-4 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-[#6536D7] dark:bg-indigo-950 dark:text-[#A78BFA]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#6536D7] dark:text-[#A78BFA]">
                  SATTYA ENTERPRISES · PDF Document Sheet
                </div>
                <div className="text-sm font-semibold text-[#172554] dark:text-white">
                  {file.pdfSummary?.department || 'Corporate Archive'}
                </div>
              </div>
            </div>
            <div className="font-mono-data text-xs text-slate-500 dark:text-slate-400">
              {file.pdfSummary?.pages || 1} pages
            </div>
          </div>

          <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {(file.pdfSummary?.excerpt || ['No preview excerpt available.']).map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>
        </div>
      );
    }

    if (file.category === 'other') {
      return (
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-indigo-100 bg-[#F4F6FC] p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <FileArchive className="h-12 w-12 text-[#6536D7] dark:text-[#A78BFA]" />
          <p className="mt-3 text-sm font-semibold text-[#172554] dark:text-white">{file.name}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {file.extension} archive/binary file ({formatBytes(file.sizeBytes)}). Click Download to save locally.
          </p>
        </div>
      );
    }

    return (
      <div className="rounded-xl border border-indigo-100 bg-[#F4F6FC] p-5 dark:border-slate-800 dark:bg-slate-950">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          <FileSpreadsheet className="h-4 w-4 text-[#2878FF]" />
          <span>Document Preview</span>
        </div>
        {activeTextContent ? (
          <pre className="max-h-[52vh] overflow-auto whitespace-pre-wrap rounded-lg border border-indigo-100 bg-white p-4 font-mono-data text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            {activeTextContent}
          </pre>
        ) : (
          <div className="rounded-lg border border-indigo-100 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-[#172554] dark:text-slate-200">
              {file.extension} document ready
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Inline reader displays TXT, CSV, JSON, and MD files. Download or open in Google Drive for Office formats (DOCX, XLSX, PPTX).
            </p>
            {file.webViewLink && (
              <a
                href={file.webViewLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 px-3.5 py-1.5 text-xs font-semibold text-[#2878FF] hover:bg-[#F4F6FC] dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open in Google Drive</span>
              </a>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111936]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-indigo-100 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h3
              id="preview-modal-title"
              className="truncate font-display text-base font-bold text-[#172554] dark:text-white"
            >
              {file.name}
            </h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {file.originalName !== file.name && (
                <>
                  <span className="truncate max-w-[200px]">Original: {file.originalName}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span className="font-mono-data">{file.extension}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-data">{formatBytes(file.sizeBytes)}</span>
              <span aria-hidden="true">·</span>
              <span>Uploaded {formatUploadDate(file.uploadedAt)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onShowDetails(file)}
              title="File details"
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 text-xs font-medium text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 whitespace-nowrap"
            >
              <Info className="h-3.5 w-3.5 text-[#00BFA6]" />
              <span className="hidden sm:inline">Details</span>
            </button>

            {isTrashed ? (
              <>
                <button
                  type="button"
                  onClick={() => onRestore?.(file)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restore</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(file)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap"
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
                  title={file.isFavorite ? 'Remove from Favorites' : 'Add to Favorites'}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                    file.isFavorite
                      ? 'border-amber-200 bg-amber-50 text-[#FF9F43] dark:border-amber-800 dark:bg-amber-950/40'
                      : 'border-indigo-100 bg-white text-slate-600 hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${file.isFavorite ? 'fill-current' : ''}`} />
                  <span className="hidden sm:inline">{file.isFavorite ? 'Favorited' : 'Favorite'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRename(file)}
                  title="Rename file"
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 text-xs font-medium text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Rename</span>
                </button>
                <button
                  type="button"
                  onClick={() => onMove(file)}
                  title="Move to folder"
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 text-xs font-medium text-[#172554] hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Move</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(file)}
                  title="Move to Recently Deleted"
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-red-900/60 dark:bg-slate-800 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Trash</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-[#F4F6FC] hover:text-[#172554] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">{renderPreviewBody()}</div>
      </div>
    </div>
  );
};
