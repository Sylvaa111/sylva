import { NotebookBook, NotebookSpread, PlannerState } from '../types';
import { getDefaultState } from '../data/defaultState';

const STORAGE_KEY = 'sherwood-planner-state-v3';

function normalizePage(p: Partial<NotebookSpread>, fallback: NotebookSpread): NotebookSpread {
  return {
    ...fallback,
    ...p,
    layout: p.layout ?? 'planner',
    paperStyle: p.paperStyle ?? 'lined',
    pageTint: p.pageTint ?? 'cream',
    bookmarked: Boolean(p.bookmarked),
    reviewCaption: typeof p.reviewCaption === 'string' ? p.reviewCaption : '',
    leftChecklist: Array.isArray(p.leftChecklist) ? p.leftChecklist : [],
    rightSchedule: Array.isArray(p.rightSchedule) ? p.rightSchedule : [],
    stickers: Array.isArray(p.stickers) ? p.stickers : [],
    images: Array.isArray(p.images) ? p.images : [],
    shapes: Array.isArray(p.shapes) ? p.shapes : [],
    textBoxes: Array.isArray(p.textBoxes) ? p.textBoxes : [],
    stickyNotes: Array.isArray(p.stickyNotes) ? p.stickyNotes : [],
    inkStrokes: Array.isArray(p.inkStrokes) ? p.inkStrokes : [],
  };
}

function normalizeBook(b: Partial<NotebookBook>, fallback: NotebookBook): NotebookBook {
  const pages =
    Array.isArray(b.pages) && b.pages.length > 0
      ? b.pages.map((p, idx) => normalizePage(p, fallback.pages[idx] ?? fallback.pages[0]))
      : fallback.pages;
  return {
    ...fallback,
    ...b,
    sizePreset: b.sizePreset ?? 'wide',
    customWidthCm: typeof b.customWidthCm === 'number' ? b.customWidthCm : 26,
    customHeightCm: typeof b.customHeightCm === 'number' ? b.customHeightCm : 24,
    pages,
  };
}

export function loadPlannerState(): PlannerState {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('sherwood-planner-state-v2') ||
      window.localStorage.getItem('sherwood-planner-state-v1');
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<PlannerState>;
    const fallback = getDefaultState();

    let notebooks: NotebookBook[] = fallback.notebooks;
    if (Array.isArray(parsed.notebooks) && parsed.notebooks.length > 0) {
      notebooks = parsed.notebooks.map((nb, idx) =>
        normalizeBook(nb, fallback.notebooks[idx] ?? fallback.notebooks[0])
      );
    } else if (Array.isArray(parsed.notebookPages) && parsed.notebookPages.length > 0) {
      // Preserve older single-notebook pages inside the Daily Planner notebook
      notebooks = fallback.notebooks.map((nb, idx) =>
        idx === 0
          ? {
              ...nb,
              pages: parsed.notebookPages!.map((pg) =>
                normalizePage(pg, nb.pages[0])
              ),
            }
          : nb
      );
    }

    const mergedSettings = { ...fallback.settings, ...(parsed.settings ?? {}) };
    if (mergedSettings.plannerName === 'Sherwood') {
      mergedSettings.plannerName = 'Sylva';
    }
    if (mergedSettings.welcomeSubtitle === "Here's an overview of your Sherwood Study Planner") {
      mergedSettings.welcomeSubtitle = "Here's an overview of your Sylva Study Planner";
    }
    if (mergedSettings.homeBanner?.startsWith('/assets/aistudio/')) {
      mergedSettings.homeBanner = undefined;
    }

    return {
      settings: mergedSettings,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : fallback.tasks,
      events: Array.isArray(parsed.events) ? parsed.events : fallback.events,
      trackers: Array.isArray(parsed.trackers) ? parsed.trackers : fallback.trackers,
      syllabus:
        Array.isArray(parsed.syllabus) && parsed.syllabus.length > 0
          ? parsed.syllabus
          : fallback.syllabus,
      snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : fallback.snapshots,
      visionBoards: Array.isArray(parsed.visionBoards) ? parsed.visionBoards : undefined,
      activeVisionBoardId:
        typeof parsed.activeVisionBoardId === 'string'
          ? parsed.activeVisionBoardId
          : undefined,
      notes: Array.isArray(parsed.notes) ? parsed.notes : fallback.notes,
      customStickers: Array.isArray(parsed.customStickers) ? parsed.customStickers : [],
      studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : [],
      mockTests: Array.isArray(parsed.mockTests) ? parsed.mockTests : fallback.mockTests,
      dailyPlanners:
        parsed.dailyPlanners && typeof parsed.dailyPlanners === 'object'
          ? parsed.dailyPlanners
          : {},
      weeklyPlanners:
        parsed.weeklyPlanners && typeof parsed.weeklyPlanners === 'object'
          ? parsed.weeklyPlanners
          : {},
      monthlyPlanners:
        parsed.monthlyPlanners && typeof parsed.monthlyPlanners === 'object'
          ? parsed.monthlyPlanners
          : {},
      weeklyChallenges: Array.isArray(parsed.weeklyChallenges)
        ? parsed.weeklyChallenges
        : undefined,
      lastBackupAt: typeof parsed.lastBackupAt === 'string' ? parsed.lastBackupAt : undefined,
      lastDriveSyncAt: typeof parsed.lastDriveSyncAt === 'string' ? parsed.lastDriveSyncAt : undefined,
      driveBackupFileId: typeof parsed.driveBackupFileId === 'string' ? parsed.driveBackupFileId : undefined,
      notebooks,
    };
  } catch {
    return getDefaultState();
  }
}

export function savePlannerState(state: PlannerState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully skip if browser storage quota is full
  }
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDayMonth(iso: string): string {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

export function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
