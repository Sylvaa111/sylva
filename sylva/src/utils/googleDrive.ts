import { PlannerState } from '../types';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
export const PLANNER_FOLDER_NAME = 'Sylva';
export const BACKUP_FILENAME = 'sylva-backup.json';

export class DriveAuthError extends Error {
  constructor(message = 'Your Google Drive session expired. Please sign in again.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

export interface DriveFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  thumbnailLink?: string;
  webViewLink?: string;
}

export interface DriveBackupMeta {
  id: string;
  name: string;
  size?: string;
  modifiedTime?: string;
}

async function driveFetch(token: string, url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401) {
    throw new DriveAuthError();
  }
  return res;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export async function findOrCreatePlannerFolder(token: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${escapeDriveQueryValue(PLANNER_FOLDER_NAME)}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await driveFetch(
    token,
    `${DRIVE_API}/files?q=${q}&fields=files(id,name)&pageSize=5`
  );
  if (!searchRes.ok) {
    throw new Error('Could not check your Google Drive folders.');
  }
  const searchData = (await searchRes.json()) as { files?: { id: string; name: string }[] };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await driveFetch(token, `${DRIVE_API}/files?fields=id,name`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: PLANNER_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) {
    throw new Error('Could not create the Sylva folder in Google Drive.');
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function getDriveBackupMeta(token: string): Promise<DriveBackupMeta | null> {
  const q = encodeURIComponent(
    `name = '${escapeDriveQueryValue(BACKUP_FILENAME)}' and trashed = false`
  );
  const res = await driveFetch(
    token,
    `${DRIVE_API}/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,size,modifiedTime)&pageSize=5`
  );
  if (!res.ok) {
    throw new Error('Could not check Google Drive for backups.');
  }
  const data = (await res.json()) as { files?: DriveBackupMeta[] };
  return data.files?.[0] ?? null;
}

export async function saveBackupToDrive(
  token: string,
  state: PlannerState,
  existingFileId?: string
): Promise<DriveBackupMeta> {
  const payload = JSON.stringify(state, null, 2);
  const boundary = `sherwood_${Date.now().toString(36)}`;

  let folderId: string | undefined;
  let targetId = existingFileId;
  if (!targetId) {
    const existing = await getDriveBackupMeta(token);
    if (existing) {
      targetId = existing.id;
    } else {
      folderId = await findOrCreatePlannerFolder(token);
    }
  }

  const metadata: Record<string, unknown> = {
    name: BACKUP_FILENAME,
    mimeType: 'application/json',
  };
  if (!targetId && folderId) {
    metadata.parents = [folderId];
  }

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${payload}\r\n` +
    `--${boundary}--`;

  const url = targetId
    ? `${DRIVE_UPLOAD_API}/files/${encodeURIComponent(targetId)}?uploadType=multipart&fields=id,name,size,modifiedTime`
    : `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,size,modifiedTime`;

  const res = await driveFetch(token, url, {
    method: targetId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      errText.includes('storageQuotaExceeded')
        ? 'Your Google Drive storage is full.'
        : 'Could not save backup to Google Drive.'
    );
  }
  return (await res.json()) as DriveBackupMeta;
}

export async function loadBackupFromDrive(token: string, fileId: string): Promise<PlannerState> {
  const res = await driveFetch(
    token,
    `${DRIVE_API}/files/${encodeURIComponent(fileId)}?alt=media`
  );
  if (!res.ok) {
    throw new Error('Could not download the backup file from Google Drive.');
  }
  const parsed = (await res.json()) as PlannerState;
  if (!parsed || !parsed.settings || (!Array.isArray(parsed.notebooks) && !Array.isArray(parsed.notebookPages))) {
    throw new Error('The Drive backup file does not look valid.');
  }
  return parsed;
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  const res = await driveFetch(token, `${DRIVE_API}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
  });
  if (!res.ok && res.status !== 404) {
    throw new Error('Could not delete that file from Google Drive.');
  }
}

export interface ListDriveOptions {
  kind?: 'all' | 'image' | 'pdf';
  query?: string;
  plannerFolderOnly?: boolean;
  pageSize?: number;
}

export async function listDriveFiles(
  token: string,
  options: ListDriveOptions = {}
): Promise<DriveFileMeta[]> {
  const clauses: string[] = ['trashed = false'];

  if (options.plannerFolderOnly) {
    const folderId = await findOrCreatePlannerFolder(token);
    clauses.push(`'${folderId}' in parents`);
  }

  if (options.kind === 'image') {
    clauses.push(`mimeType contains 'image/'`);
  } else if (options.kind === 'pdf') {
    clauses.push(`(mimeType = 'application/pdf' or mimeType = 'text/plain')`);
  } else {
    clauses.push(
      `(mimeType contains 'image/' or mimeType = 'application/pdf' or mimeType = 'text/plain')`
    );
  }

  if (options.query?.trim()) {
    clauses.push(`name contains '${escapeDriveQueryValue(options.query.trim())}'`);
  }

  const q = encodeURIComponent(clauses.join(' and '));
  const pageSize = options.pageSize ?? 36;
  const res = await driveFetch(
    token,
    `${DRIVE_API}/files?q=${q}&orderBy=modifiedTime desc&pageSize=${pageSize}&fields=files(id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink)`
  );
  if (!res.ok) {
    throw new Error('Could not list your Google Drive files.');
  }
  const data = (await res.json()) as { files?: DriveFileMeta[] };
  return data.files ?? [];
}

export async function downloadDriveFileAsFile(
  token: string,
  meta: DriveFileMeta
): Promise<File> {
  const res = await driveFetch(
    token,
    `${DRIVE_API}/files/${encodeURIComponent(meta.id)}?alt=media`
  );
  if (!res.ok) {
    throw new Error(`Could not download ${meta.name} from Google Drive.`);
  }
  const blob = await res.blob();
  return new File([blob], meta.name, { type: meta.mimeType || blob.type || 'application/octet-stream' });
}

export async function uploadFileToPlannerFolder(
  token: string,
  file: File
): Promise<DriveFileMeta> {
  const folderId = await findOrCreatePlannerFolder(token);
  const metadata = {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
    parents: [folderId],
  };

  const form = new FormData();
  form.append(
    'metadata',
    new Blob([JSON.stringify(metadata)], { type: 'application/json' })
  );
  form.append('file', file);

  const res = await driveFetch(
    token,
    `${DRIVE_UPLOAD_API}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,thumbnailLink,webViewLink`,
    {
      method: 'POST',
      body: form,
    }
  );
  if (!res.ok) {
    throw new Error(`Could not upload ${file.name} to Google Drive.`);
  }
  return (await res.json()) as DriveFileMeta;
}

export function formatFileSize(sizeStr?: string): string {
  const bytes = Number(sizeStr || 0);
  if (!bytes || Number.isNaN(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDriveDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
