import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  FolderInput,
  FolderPlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { CustomFolder, FileRecord, ManagedFileCategory } from '../types/file';
import { formatBytes } from '../services/storageAdapter';

const CATEGORY_CHOICES: Array<{ id: ManagedFileCategory; label: string }> = [
  { id: 'documents', label: 'Documents' },
  { id: 'pdf', label: 'PDF Files' },
  { id: 'images', label: 'Images' },
  { id: 'videos', label: 'Videos' },
  { id: 'audio', label: 'Audio' },
  { id: 'other', label: 'Other Files' },
];

interface CreateFolderModalProps {
  open: boolean;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (folderName: string) => void;
}

export const CreateFolderModal: React.FC<CreateFolderModalProps> = ({
  open,
  isProcessing,
  onClose,
  onConfirm,
}) => {
  const [folderName, setFolderName] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setFolderName('');
      setError('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = folderName.trim();
    if (!trimmed) {
      setError('Please enter a folder name.');
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-folder-title"
      onClick={() => !isProcessing && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111936]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FolderPlus className="h-5 w-5 text-[#6536D7] dark:text-[#A78BFA]" />
            <h3 id="create-folder-title" className="font-display text-base font-bold text-[#172554] dark:text-white">
              Create New Folder
            </h3>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            aria-label="Close create folder modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#F4F6FC] dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Creates a private folder inside your <strong>SATTYA ENTERPRISES</strong> workspace on Google Drive.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="new-folder-name"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Folder Name
            </label>
            <input
              ref={inputRef}
              id="new-folder-name"
              type="text"
              disabled={isProcessing}
              value={folderName}
              onChange={(e) => {
                setFolderName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Client Invoices 2027"
              className="mt-1.5 w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-[#172554] focus:border-[#6536D7] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            {error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-indigo-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F4F6FC] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white hover:from-[#572CC2] hover:to-[#1F69EB] disabled:opacity-60"
            >
              {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isProcessing ? 'Creating...' : 'Create Folder'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface RenameModalProps {
  file: FileRecord | null;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (file: FileRecord, newName: string) => void;
}

export const RenameModal: React.FC<RenameModalProps> = ({
  file,
  isProcessing,
  onClose,
  onConfirm,
}) => {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (file) {
      setName(file.name);
      setError('');
      setTimeout(() => inputRef.current?.select(), 30);
    }
  }, [file]);

  if (!file) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter a valid file name.');
      return;
    }
    onConfirm(file, trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rename-modal-title"
      onClick={() => !isProcessing && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111936]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 id="rename-modal-title" className="font-display text-base font-bold text-[#172554] dark:text-white">
            Rename File
          </h3>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            aria-label="Close rename modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#F4F6FC] hover:text-[#172554] dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="rename-file-input"
              className="block text-xs font-medium text-slate-600 dark:text-slate-300"
            >
              Custom File Name
            </label>
            <input
              ref={inputRef}
              id="rename-file-input"
              type="text"
              disabled={isProcessing}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              className="mt-1.5 w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2.5 text-sm text-[#172554] focus:border-[#6536D7] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              placeholder="Enter file name..."
            />
            {file.originalName !== file.name && (
              <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                Original file name: {file.originalName}
              </p>
            )}
            {error && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{error}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-indigo-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F4F6FC] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white hover:from-[#572CC2] hover:to-[#1F69EB] disabled:opacity-60"
            >
              {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isProcessing ? 'Updating...' : 'Save Name'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MoveModalProps {
  files: FileRecord[];
  customFolders: CustomFolder[];
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (
    files: FileRecord[],
    targetCategory: ManagedFileCategory,
    customFolder?: CustomFolder
  ) => void;
}

export const MoveModal: React.FC<MoveModalProps> = ({
  files,
  customFolders,
  isProcessing,
  onClose,
  onConfirm,
}) => {
  const [targetCategory, setTargetCategory] = useState<ManagedFileCategory>('documents');
  const [selectedCustomFolderId, setSelectedCustomFolderId] = useState<string>('');

  useEffect(() => {
    if (files.length === 1) {
      setTargetCategory(files[0].category);
      const matchingCustom = customFolders.find((cf) => cf.id === files[0].parentFolderId);
      setSelectedCustomFolderId(matchingCustom?.id || '');
    } else if (files.length > 1) {
      setTargetCategory('documents');
      setSelectedCustomFolderId('');
    }
  }, [files, customFolders]);

  if (files.length === 0) return null;

  const chosenCustomFolder = customFolders.find((cf) => cf.id === selectedCustomFolderId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="move-modal-title"
      onClick={() => !isProcessing && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111936]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FolderInput className="h-5 w-5 text-[#2878FF]" />
            <h3 id="move-modal-title" className="font-display text-base font-bold text-[#172554] dark:text-white">
              Move {files.length === 1 ? 'File' : `${files.length} Files`}
            </h3>
          </div>
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            aria-label="Close move modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-[#F4F6FC] dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Choose a category folder or custom folder inside <strong>SATTYA ENTERPRISES</strong>.
        </p>

        <div className="mt-4">
          <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Category Folders
          </div>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORY_CHOICES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  setTargetCategory(opt.id);
                  setSelectedCustomFolderId('');
                }}
                className={`min-h-[40px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  !selectedCustomFolderId && targetCategory === opt.id
                    ? 'border-[#6536D7] bg-[#F4F6FC] text-[#6536D7] dark:border-[#A78BFA] dark:bg-indigo-950/50 dark:text-[#A78BFA]'
                    : 'border-indigo-100 bg-white text-slate-700 hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {customFolders.length > 0 && (
          <div className="mt-4">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Your Custom Folders
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto">
              {customFolders.map((cf) => (
                <button
                  key={cf.id}
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setSelectedCustomFolderId(cf.id)}
                  className={`min-h-[40px] truncate rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    selectedCustomFolderId === cf.id
                      ? 'border-[#00BFA6] bg-teal-50 text-teal-800 dark:border-[#00BFA6] dark:bg-teal-950/40 dark:text-teal-300'
                      : 'border-indigo-100 bg-white text-slate-700 hover:bg-[#F4F6FC] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {cf.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-indigo-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F4F6FC] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => onConfirm(files, targetCategory, chosenCustomFolder)}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6536D7] to-[#2878FF] px-4 py-2 text-xs font-semibold text-white hover:from-[#572CC2] hover:to-[#1F69EB] disabled:opacity-60"
          >
            {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isProcessing ? 'Moving...' : 'Confirm Move'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteModalProps {
  files: FileRecord[];
  mode: 'trash' | 'permanent';
  isDemoMode: boolean;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (files: FileRecord[], mode: 'trash' | 'permanent') => void;
}

export const DeleteModal: React.FC<DeleteModalProps> = ({
  files,
  mode,
  isDemoMode,
  isProcessing,
  onClose,
  onConfirm,
}) => {
  if (files.length === 0) return null;

  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);
  const isPermanent = mode === 'permanent';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={() => !isProcessing && onClose()}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-indigo-100 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-[#111936]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              isPermanent
                ? 'bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                : 'bg-amber-50 text-[#FF9F43] dark:bg-amber-950/50'
            }`}
          >
            {isPermanent ? <AlertTriangle className="h-5 w-5" /> : <Trash2 className="h-5 w-5" />}
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="delete-modal-title" className="font-display text-base font-bold text-[#172554] dark:text-white">
              {isPermanent
                ? `Permanently Delete ${files.length === 1 ? 'File' : `${files.length} Files`}?`
                : `Move ${files.length === 1 ? 'File' : `${files.length} Files`} to Recently Deleted?`}
            </h3>
            {files.length === 1 ? (
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                {isPermanent
                  ? 'Are you sure you want to permanently delete '
                  : 'Move '}
                <span className="font-semibold text-[#172554] dark:text-white break-all">
                  {files[0].name}
                </span>{' '}
                <span className="font-mono-data text-xs text-slate-500">
                  ({formatBytes(files[0].sizeBytes)})
                </span>
                {isPermanent ? '?' : ' to Recently Deleted?'}
              </p>
            ) : (
              <div className="mt-1.5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <p>
                  {isPermanent ? 'You are about to permanently delete ' : 'Move '}
                  <strong className="text-[#172554] dark:text-white">{files.length} files</strong>{' '}
                  (<span className="font-mono-data text-xs">{formatBytes(totalBytes)}</span>)
                  {isPermanent ? ':' : ' to Recently Deleted:'}
                </p>
                <ul className="max-h-28 space-y-1 overflow-y-auto rounded-xl border border-indigo-100 bg-[#F4F6FC] p-2 text-xs dark:border-slate-800 dark:bg-slate-900">
                  {files.map((f) => (
                    <li key={f.id} className="truncate font-medium text-slate-700 dark:text-slate-300">
                      • {f.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {isPermanent
                ? isDemoMode
                  ? 'This permanently removes the selected sample file(s) from this demo session.'
                  : 'This permanently deletes the file(s) from your Google Drive and cannot be undone.'
                : 'You can restore deleted files anytime from Recently Deleted.'}
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-indigo-100 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-[#F4F6FC] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => onConfirm(files, mode)}
            className={`flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${
              isPermanent
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#FF9F43] text-slate-950 hover:bg-amber-500'
            }`}
          >
            {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>
              {isProcessing
                ? isPermanent
                  ? 'Deleting...'
                  : 'Moving...'
                : isPermanent
                ? 'Delete Forever'
                : 'Move to Trash'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
