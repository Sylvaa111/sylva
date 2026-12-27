import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  FolderOpen,
  ImagePlus,
  Laptop,
  Loader2,
  LogOut,
  RefreshCw,
  Smartphone,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { PlannerSettings, PlannerState } from '../types';
import { compressImageFile, isSafeImageUrl } from '../utils/image';
import {
  deleteDriveFile,
  DriveAuthError,
  DriveBackupMeta,
  formatDriveDate,
  formatFileSize,
  getDriveBackupMeta,
  loadBackupFromDrive,
  PLANNER_FOLDER_NAME,
  saveBackupToDrive,
} from '../utils/googleDrive';
import { CritterAvatarSvg } from './WoodlandArt';
import { Modal } from './Modal';
import { DriveBrowserModal } from './DriveBrowserModal';

interface ProfileViewProps {
  user: User;
  accessToken: string | null;
  settings: PlannerSettings;
  fullState: PlannerState;
  onUpdateSettings: (patch: Partial<PlannerSettings>) => void;
  onDriveBackupSaved: (fileId: string, modifiedTime: string) => void;
  onImportState: (state: PlannerState) => void;
  onSignOut: () => void;
  onReauth: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileView({
  user,
  accessToken,
  settings,
  fullState,
  onUpdateSettings,
  onDriveBackupSaved,
  onImportState,
  onSignOut,
  onReauth,
  onNotify,
}: ProfileViewProps) {
  const [backupMeta, setBackupMeta] = useState<DriveBackupMeta | null>(null);
  const [checkingBackup, setCheckingBackup] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [browserOpen, setBrowserOpen] = useState(false);

  // Explicit confirmation dialogs before overwriting/restoring/deleting Drive data
  const [confirmSaveOverwrite, setConfirmSaveOverwrite] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [confirmDeleteBackup, setConfirmDeleteBackup] = useState(false);

  const checkBackup = useCallback(async () => {
    if (!accessToken) {
      setAuthExpired(true);
      return;
    }
    setCheckingBackup(true);
    setDriveError(null);
    setAuthExpired(false);
    try {
      const meta = await getDriveBackupMeta(accessToken);
      setBackupMeta(meta);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthExpired(true);
        setDriveError(err.message);
      } else {
        setDriveError(err instanceof Error ? err.message : 'Could not reach Google Drive.');
      }
    } finally {
      setCheckingBackup(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void checkBackup();
  }, [checkBackup]);

  const executeSaveToDrive = async () => {
    if (!accessToken) {
      setAuthExpired(true);
      return;
    }
    setConfirmSaveOverwrite(false);
    setSyncing(true);
    setDriveError(null);
    try {
      const saved = await saveBackupToDrive(accessToken, fullState, backupMeta?.id);
      setBackupMeta(saved);
      onDriveBackupSaved(saved.id, saved.modifiedTime || new Date().toISOString());
      onNotify('All planner data saved to your Google Drive!');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthExpired(true);
        setDriveError(err.message);
      } else {
        setDriveError(err instanceof Error ? err.message : 'Could not save backup to Google Drive.');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleSaveClick = () => {
    if (backupMeta) {
      setConfirmSaveOverwrite(true);
    } else {
      void executeSaveToDrive();
    }
  };

  const executeRestoreFromDrive = async () => {
    if (!accessToken || !backupMeta) return;
    setConfirmRestore(false);
    setRestoring(true);
    setDriveError(null);
    try {
      const loaded = await loadBackupFromDrive(accessToken, backupMeta.id);
      onImportState({
        ...loaded,
        driveBackupFileId: backupMeta.id,
        lastDriveSyncAt: backupMeta.modifiedTime || new Date().toISOString(),
      });
      onNotify('Restored your full planner from Google Drive!');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthExpired(true);
        setDriveError(err.message);
      } else {
        setDriveError(err instanceof Error ? err.message : 'Could not restore backup from Google Drive.');
      }
    } finally {
      setRestoring(false);
    }
  };

  const executeDeleteDriveBackup = async () => {
    if (!accessToken || !backupMeta) return;
    setConfirmDeleteBackup(false);
    setDeleting(true);
    setDriveError(null);
    try {
      await deleteDriveFile(accessToken, backupMeta.id);
      setBackupMeta(null);
      onNotify('Deleted backup file from Google Drive.');
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setAuthExpired(true);
        setDriveError(err.message);
      } else {
        setDriveError(err instanceof Error ? err.message : 'Could not delete Drive backup.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const handleProfileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 320, 0.84);
      onUpdateSettings({ userAvatarUrl: dataUrl });
      onNotify('Profile picture updated!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not load that image.');
    }
  };

  const avatarSrc =
    settings.userAvatarUrl && isSafeImageUrl(settings.userAvatarUrl)
      ? settings.userAvatarUrl
      : user.photoURL && isSafeImageUrl(user.photoURL)
        ? user.photoURL
        : null;

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <UserCircle2 className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              Profile &amp; Google Drive
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Manage your personal profile, cloud backups, and photos sent from your iPhone.
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#dfb8ae] bg-[#f8eae6] text-[#8d4234] text-[13px] font-medium cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Personal Profile Card */}
        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-[var(--accent)]/40 shrink-0 bg-white">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={settings.userName || user.displayName || 'Profile'}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <CritterAvatarSvg avatar={settings.userAvatar} size={64} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-semibold text-[var(--ink)] truncate">
                {user.displayName || settings.userName}
              </h2>
              <p className="text-[12.5px] text-[var(--ink-muted)] truncate">{user.email}</p>
              <div className="flex flex-wrap items-center gap-2 mt-2">
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11.5px] font-medium cursor-pointer">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Change photo</span>
                  <input type="file" accept="image/*" onChange={handleProfileUpload} className="hidden" />
                </label>
                {settings.userAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ userAvatarUrl: undefined })}
                    className="px-2.5 py-1 rounded-lg border border-[var(--paper-border)] text-[11.5px] text-[var(--ink-secondary)] cursor-pointer"
                  >
                    Use Google photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--paper-border)]">
            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                Display name in planner
              </label>
              <input
                type="text"
                value={settings.userName}
                onChange={(e) => onUpdateSettings({ userName: e.target.value })}
                maxLength={32}
                placeholder="Your name"
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                Target exam date
              </label>
              <input
                type="date"
                value={settings.examDate ?? ''}
                onChange={(e) => onUpdateSettings({ examDate: e.target.value })}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
              Personal study goal
            </label>
            <input
              type="text"
              value={settings.userGoal ?? ''}
              onChange={(e) => onUpdateSettings({ userGoal: e.target.value })}
              maxLength={90}
              placeholder="e.g. NEET 2027 — 680+ with calm daily revision"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
            />
          </div>
        </section>

        {/* Google Drive Sync & Backup Card */}
        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Cloud className="w-4.5 h-4.5 text-[var(--accent)]" />
                <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                  Google Drive Cloud Backup
                </h2>
              </div>
              <p className="text-[12.5px] text-[var(--ink-secondary)] mt-0.5">
                Stored inside your Drive folder: <strong>{PLANNER_FOLDER_NAME}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => void checkBackup()}
              disabled={checkingBackup}
              className="p-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
              title="Refresh Drive status"
              aria-label="Refresh Drive status"
            >
              <RefreshCw className={`w-4 h-4 ${checkingBackup ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {authExpired ? (
            <div className="rounded-xl bg-[#fae8e4] border border-[#e3bdb5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[12.5px] text-[#8d3d2f]">
                {driveError || 'Your Google Drive session expired. Please sign in again.'}
              </p>
              <button
                type="button"
                onClick={onReauth}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-white text-[12px] font-medium cursor-pointer whitespace-nowrap"
              >
                Reconnect Drive
              </button>
            </div>
          ) : driveError ? (
            <div className="rounded-xl bg-[#fae8e4] border border-[#e3bdb5] p-3.5 text-[12.5px] text-[#8d3d2f]">
              {driveError}
            </div>
          ) : checkingBackup ? (
            <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-4 animate-pulse flex flex-col gap-2">
              <div className="h-4 w-1/2 rounded bg-[#e3dccb]" />
              <div className="h-3 w-2/3 rounded bg-[#ebe5d8]" />
            </div>
          ) : backupMeta ? (
            <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[var(--ink)] truncate">
                  {backupMeta.name}
                </p>
                <p className="text-[11.5px] text-[var(--ink-muted)]">
                  Updated {formatDriveDate(backupMeta.modifiedTime)}
                  {formatFileSize(backupMeta.size) ? ` · ${formatFileSize(backupMeta.size)}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmDeleteBackup(true)}
                disabled={deleting}
                className="p-2 rounded-lg border border-[#dfb8ae] bg-[#f8eae6] text-[#8d4234] cursor-pointer shrink-0"
                title="Delete backup from Drive"
                aria-label="Delete backup from Drive"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-[var(--paper-bg)] border border-dashed border-[var(--paper-border)] p-3.5 text-[12.5px] text-[var(--ink-muted)]">
              No backup saved in Google Drive yet. Save one below to keep all notebooks, mock tests, and logs synced across your devices.
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={syncing || authExpired}
              onClick={handleSaveClick}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              {syncing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudUpload className="w-4 h-4" />
              )}
              <span>{backupMeta ? 'Update Drive Backup' : 'Save Backup to Drive'}</span>
            </button>

            <button
              type="button"
              disabled={!backupMeta || restoring || authExpired}
              onClick={() => setConfirmRestore(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)] text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              {restoring ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CloudDownload className="w-4 h-4" />
              )}
              <span>Restore from Drive</span>
            </button>

            <button
              type="button"
              disabled={authExpired}
              onClick={() => setBrowserOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)] text-[13px] font-medium cursor-pointer disabled:opacity-50"
            >
              <FolderOpen className="w-4 h-4 text-[var(--accent)]" />
              <span>Browse Drive Files</span>
            </button>
          </div>
        </section>
      </div>

      {/* Helpful Guides: iPhone Photo Transfer & Home Screen Shortcut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-3 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4.5 h-4.5 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Send Any Photo from Your iPhone
            </h2>
          </div>
          <ol className="text-[13px] text-[var(--ink-secondary)] leading-relaxed flex flex-col gap-1.5 list-decimal pl-5">
            <li>Open the photo or screenshot in your iPhone <strong>Photos</strong> app.</li>
            <li>Tap <strong>Share</strong> → <strong>Google Drive</strong> and save it into your <strong>{PLANNER_FOLDER_NAME}</strong> folder.</li>
            <li>Inside any <strong>Notebook</strong> or <strong>Mock Test</strong>, tap <strong>From Drive</strong> to pull it straight onto your page from anywhere.</li>
          </ol>
          <p className="text-[12px] text-[var(--ink-muted)]">
            Or open this planner directly in iPhone Safari to upload photos straight from your camera roll.
          </p>
        </section>

        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-3 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center gap-2">
            <Laptop className="w-4.5 h-4.5 text-[var(--accent)]" />
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Add This Planner to Your Home Screen or Laptop
            </h2>
          </div>
          <ul className="text-[13px] text-[var(--ink-secondary)] leading-relaxed flex flex-col gap-1.5 list-disc pl-5">
            <li><strong>iPhone (Safari):</strong> Open the app link → tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.</li>
            <li><strong>Laptop (Chrome / Edge):</strong> Open the app link → click the <strong>Install</strong> icon in the address bar (or menu → <em>Save and share → Install app</em>).</li>
            <li><strong>Mac (Safari):</strong> Open the app link → <strong>File → Add to Dock</strong>.</li>
          </ul>
          <p className="text-[12px] text-[var(--ink-muted)]">
            Bookmark or pin the shared planner link so it opens directly to your desk in one click.
          </p>
        </section>
      </div>

      {/* Drive Browser Modal */}
      <DriveBrowserModal
        open={browserOpen}
        onClose={() => setBrowserOpen(false)}
        accessToken={accessToken}
        defaultKind="all"
        title="Your Google Drive Study Files"
        allowUpload
        allowDelete
        onAuthExpired={onReauth}
        onNotify={onNotify}
      />

      {/* Explicit Confirmation: Overwrite Drive Backup */}
      <Modal
        open={confirmSaveOverwrite}
        title="Update your Google Drive backup?"
        onClose={() => setConfirmSaveOverwrite(false)}
        maxWidth="max-w-md"
      >
        <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed mb-5">
          This will overwrite <strong>{backupMeta?.name}</strong> (last updated{' '}
          {formatDriveDate(backupMeta?.modifiedTime)}) in your Google Drive with the current data in this browser.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmSaveOverwrite(false)}
            className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] text-[var(--ink-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void executeSaveToDrive()}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
          >
            Update Backup
          </button>
        </div>
      </Modal>

      {/* Explicit Confirmation: Restore from Drive */}
      <Modal
        open={confirmRestore}
        title="Restore planner from Google Drive?"
        onClose={() => setConfirmRestore(false)}
        maxWidth="max-w-md"
      >
        <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed mb-5">
          This will replace the current planner data in this browser with the backup saved on{' '}
          <strong>{formatDriveDate(backupMeta?.modifiedTime)}</strong>. Consider downloading a local backup first if you have unsaved edits.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmRestore(false)}
            className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] text-[var(--ink-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void executeRestoreFromDrive()}
            className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
          >
            Restore Now
          </button>
        </div>
      </Modal>

      {/* Explicit Confirmation: Delete Drive Backup */}
      <Modal
        open={confirmDeleteBackup}
        title="Delete backup from Google Drive?"
        onClose={() => setConfirmDeleteBackup(false)}
        maxWidth="max-w-md"
      >
        <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed mb-5">
          This will permanently delete <strong>{backupMeta?.name}</strong> from your Google Drive. Your local copy in this browser will not be affected.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmDeleteBackup(false)}
            className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] text-[var(--ink-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void executeDeleteDriveBackup()}
            className="px-4 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13px] font-medium cursor-pointer"
          >
            Delete Backup
          </button>
        </div>
      </Modal>
    </div>
  );
}
