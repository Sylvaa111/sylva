import React, { useCallback, useEffect, useState } from 'react';
import {
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Search,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { Modal } from './Modal';
import {
  deleteDriveFile,
  downloadDriveFileAsFile,
  DriveAuthError,
  DriveFileMeta,
  formatDriveDate,
  formatFileSize,
  listDriveFiles,
  PLANNER_FOLDER_NAME,
  uploadFileToPlannerFolder,
} from '../utils/googleDrive';

interface DriveBrowserModalProps {
  open: boolean;
  onClose: () => void;
  accessToken: string | null;
  defaultKind?: 'all' | 'image' | 'pdf';
  title?: string;
  selectLabel?: string;
  allowUpload?: boolean;
  allowDelete?: boolean;
  onSelectFile?: (file: File, meta: DriveFileMeta) => Promise<void> | void;
  onAuthExpired: () => void;
  onNotify: (msg: string) => void;
}

export function DriveBrowserModal({
  open,
  onClose,
  accessToken,
  defaultKind = 'all',
  title = 'Import from Google Drive',
  selectLabel = 'Insert',
  allowUpload = true,
  allowDelete = false,
  onSelectFile,
  onAuthExpired,
  onNotify,
}: DriveBrowserModalProps) {
  const [files, setFiles] = useState<DriveFileMeta[]>([]);
  const [kind, setKind] = useState<'all' | 'image' | 'pdf'>(defaultKind);
  const [folderOnly, setFolderOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authNeeded, setAuthNeeded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmDeleteMeta, setConfirmDeleteMeta] = useState<DriveFileMeta | null>(null);

  useEffect(() => {
    if (open) {
      setKind(defaultKind);
      setError(null);
      setAuthNeeded(false);
    }
  }, [open, defaultKind]);

  const loadFiles = useCallback(async () => {
    if (!open) return;
    if (!accessToken) {
      setAuthNeeded(true);
      setFiles([]);
      return;
    }
    setLoading(true);
    setError(null);
    setAuthNeeded(false);
    try {
      const list = await listDriveFiles(accessToken, {
        kind,
        query: query.trim() || undefined,
        plannerFolderOnly: folderOnly,
        pageSize: 36,
      });
      setFiles(list);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthNeeded(true);
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Could not load files from Google Drive.');
      }
    } finally {
      setLoading(false);
    }
  }, [open, accessToken, kind, folderOnly, query]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      void loadFiles();
    }, 180);
    return () => window.clearTimeout(t);
  }, [open, loadFiles]);

  const handleSelect = async (meta: DriveFileMeta) => {
    if (!accessToken || !onSelectFile) return;
    setBusyId(meta.id);
    try {
      const file = await downloadDriveFileAsFile(accessToken, meta);
      await onSelectFile(file, meta);
      onClose();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthNeeded(true);
        setError(err.message);
      } else {
        onNotify(err instanceof Error ? err.message : 'Could not import that file.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadToDrive = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !accessToken) return;
    setUploading(true);
    try {
      await uploadFileToPlannerFolder(accessToken, file);
      onNotify(`Saved ${file.name} to Google Drive → ${PLANNER_FOLDER_NAME}!`);
      await loadFiles();
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthNeeded(true);
        setError(err.message);
      } else {
        onNotify(err instanceof Error ? err.message : 'Could not upload to Google Drive.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteMeta || !accessToken) return;
    const target = confirmDeleteMeta;
    setConfirmDeleteMeta(null);
    setBusyId(target.id);
    try {
      await deleteDriveFile(accessToken, target.id);
      setFiles((prev) => prev.filter((f) => f.id !== target.id));
      onNotify(`Deleted "${target.name}" from Google Drive.`);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthNeeded(true);
        setError(err.message);
      } else {
        onNotify(err instanceof Error ? err.message : 'Could not delete that Drive file.');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <Modal open={open} title={title} onClose={onClose} maxWidth="max-w-3xl">
        <div className="flex flex-col gap-3.5">
          {/* Controls bar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search file name..."
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] pl-9 pr-3 py-2 text-[13px]"
              />
            </div>

            <div className="inline-flex rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-0.5 text-[12px]">
              {(['all', 'image', 'pdf'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  className={`px-2.5 py-1.5 rounded-lg font-medium cursor-pointer ${
                    kind === k
                      ? 'bg-[var(--accent)] text-white'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  {k === 'all' ? 'All' : k === 'image' ? 'Photos' : 'PDF / Text'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setFolderOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-medium cursor-pointer ${
                folderOnly
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                  : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
              }`}
              title={`Show only files inside your "${PLANNER_FOLDER_NAME}" Drive folder`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{folderOnly ? `${PLANNER_FOLDER_NAME} only` : 'All Drive'}</span>
            </button>

            <button
              type="button"
              onClick={() => void loadFiles()}
              className="p-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
              title="Refresh Drive files"
              aria-label="Refresh Drive files"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {allowUpload && !authNeeded && (
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12px] font-medium cursor-pointer whitespace-nowrap">
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>Upload to Drive</span>
                <input
                  type="file"
                  accept="image/*,application/pdf,.txt,.md"
                  onChange={handleUploadToDrive}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Auth error */}
          {authNeeded && (
            <div className="rounded-2xl bg-[#fae8e4] border border-[#e3bdb5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[13px] text-[#8d3d2f]">
                {error || 'Your Google Drive session needs to be refreshed. Sign in again to browse files.'}
              </p>
              <button
                type="button"
                onClick={onAuthExpired}
                className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[12.5px] font-medium cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign in again
              </button>
            </div>
          )}

          {/* Non-auth error */}
          {error && !authNeeded && (
            <div className="rounded-2xl bg-[#fae8e4] border border-[#e3bdb5] p-3.5 flex items-center justify-between gap-3">
              <p className="text-[13px] text-[#8d3d2f]">{error}</p>
              <button
                type="button"
                onClick={() => void loadFiles()}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#e3bdb5] text-[12px] font-medium text-[#8d3d2f] cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {/* File list / loading skeletons / empty state */}
          {!authNeeded && (
            <div className="max-h-[55vh] overflow-y-auto pr-1">
              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="rounded-2xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-3 animate-pulse flex flex-col gap-2"
                    >
                      <div className="h-24 rounded-xl bg-[#e3dccb]" />
                      <div className="h-3.5 w-3/4 rounded bg-[#e3dccb]" />
                      <div className="h-3 w-1/2 rounded bg-[#ebe5d8]" />
                    </div>
                  ))}
                </div>
              ) : files.length === 0 ? (
                <div className="rounded-2xl bg-[var(--paper-bg)] border border-dashed border-[var(--paper-border)] p-6 text-center flex flex-col items-center gap-2.5">
                  <Smartphone className="w-7 h-7 text-[var(--accent)]" />
                  <p className="font-display text-base font-semibold text-[var(--ink)]">
                    No matching files found in Google Drive
                  </p>
                  <p className="text-[12.5px] text-[var(--ink-secondary)] max-w-md leading-relaxed">
                    To send any photo from your iPhone: open <strong>Photos</strong> → tap{' '}
                    <strong>Share</strong> → <strong>Google Drive</strong> → save into your{' '}
                    <strong>{PLANNER_FOLDER_NAME}</strong> folder, then click refresh above.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {files.map((file) => {
                    const isImage = file.mimeType.startsWith('image/');
                    const isBusy = busyId === file.id;
                    return (
                      <div
                        key={file.id}
                        className="rounded-2xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-2.5 flex flex-col gap-2 hover:border-[var(--accent)]/60 transition-colors"
                      >
                        <div className="h-28 rounded-xl bg-[#efe9da] overflow-hidden flex items-center justify-center relative">
                          {isImage && file.thumbnailLink ? (
                            <img
                              src={file.thumbnailLink}
                              alt={file.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : isImage ? (
                            <ImageIcon className="w-7 h-7 text-[var(--ink-muted)]" />
                          ) : (
                            <FileText className="w-7 h-7 text-[var(--accent)]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-medium text-[var(--ink)] truncate" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-[10.5px] text-[var(--ink-muted)] truncate">
                            {[formatFileSize(file.size), formatDriveDate(file.modifiedTime)]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 mt-auto">
                          {onSelectFile && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSelect(file)}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12px] font-medium cursor-pointer disabled:opacity-60"
                            >
                              {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                              <span>{selectLabel}</span>
                            </button>
                          )}
                          {allowDelete && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteMeta(file)}
                              className="p-1.5 rounded-lg border border-[#dfb8ae] bg-[#f8eae6] text-[#8d4234] hover:bg-[#f2dad3] cursor-pointer"
                              aria-label={`Delete ${file.name} from Google Drive`}
                              title="Delete from Google Drive"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmDeleteMeta)}
        title="Delete file from Google Drive?"
        onClose={() => setConfirmDeleteMeta(null)}
        maxWidth="max-w-md"
      >
        <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed mb-5">
          This will permanently delete <strong>{confirmDeleteMeta?.name}</strong> from your Google Drive. This cannot be undone.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmDeleteMeta(null)}
            className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] text-[var(--ink-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmDelete()}
            className="px-4 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13px] font-medium cursor-pointer"
          >
            Delete file
          </button>
        </div>
      </Modal>
    </>
  );
}
