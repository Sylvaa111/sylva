export type NavSection =
  | 'home'
  | 'notebook'
  | 'studylog'
  | 'calendar'
  | 'tasks'
  | 'trackers'
  | 'syllabus'
  | 'ai'
  | 'gallery'
  | 'design'
  | 'mocktests'
  | 'profile'
  | 'notes';

export type PlannerTheme =
  | 'sherwood'
  | 'autumn'
  | 'sage'
  | 'lavender'
  | 'strawberry'
  | 'matcha'
  | 'blueberry'
  | 'honey'
  | 'peach'
  | 'ocean'
  | 'midnight';

export type SpiralFinish = 'brass' | 'silver' | 'copper' | 'pine';
export type SeasonName = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export type PaperStyle = 'lined' | 'narrow' | 'dots' | 'grid' | 'blank';
export type NotebookLayout = 'planner' | 'kilonotes' | 'cornell' | 'formula';
export type NotebookSizePreset = 'a4' | 'a5' | 'square' | 'wide' | 'compact' | 'custom';
export type PlannerStyle = 'quest' | 'pastel';
export type AiProvider = 'gemini' | 'claude';

export type CoverPattern = 'linen' | 'leather' | 'gingham' | 'grid' | 'dots' | 'stars' | 'botanical' | 'solid';
export type CoverEmblem =
  | 'leaf'
  | 'star'
  | 'strawberry'
  | 'cat'
  | 'cloud'
  | 'flower'
  | 'heart'
  | 'moon'
  | 'book'
  | 'cup';

export type PageTint =
  | 'cream'
  | 'white'
  | 'pink'
  | 'blue'
  | 'mint'
  | 'butter'
  | 'lavender'
  | 'obsidian';

export type CritterAvatar =
  | 'deer'
  | 'fawn'
  | 'bear'
  | 'fox'
  | 'bunny'
  | 'owl'
  | 'otter'
  | 'frog'
  | 'hedgehog'
  | 'ranger';

export type SceneKey = 'bridge' | 'camp' | 'meadow' | 'cabin' | 'library' | 'pond';

export type StickerKind =
  | 'leaf'
  | 'acorn'
  | 'mushroom'
  | 'star'
  | 'sun'
  | 'moon'
  | 'heart'
  | 'cup'
  | 'flower'
  | 'spark'
  | 'bookmark'
  | 'pine';

export interface CustomSticker {
  id: string;
  label: string;
  pack: string;
  imageUrl: string;
}

export interface PlannerSettings {
  plannerName: string;
  plannerLabel: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  plannerCode: string;
  userName: string;
  userAvatar: CritterAvatar;
  userAvatarUrl?: string;
  userGoal?: string;
  examDate?: string;
  theme: PlannerTheme;
  spiralFinish: SpiralFinish;
  season: SeasonName;
  rating: number;
  defaultPaper: PaperStyle;
  tipOfDay: string;
  featuredSnapshotId: string;
  featuredTrackerId: string;
  aiProvider: AiProvider;
  plannerStyle?: PlannerStyle;
  dailyHourTarget?: number;
  homeBanner?: string;
}

export interface PlannerTask {
  id: string;
  title: string;
  category: string;
  icon: 'star' | 'leaf' | 'book' | 'coffee' | 'users' | 'heart' | 'sun' | 'check';
  current: number;
  target: number;
  completed: boolean;
  priority: 'Low' | 'Medium' | 'High';
  dueDate: string;
  notes?: string;
}

export interface CalendarEvent {
  id: string;
  date: string;
  time: string;
  title: string;
  category: 'Focus' | 'Personal' | 'Social' | 'Errand';
  location?: string;
  notes?: string;
}

export interface TrackerItem {
  id: string;
  name: string;
  done: boolean;
}

export interface PlannerTracker {
  id: string;
  name: string;
  icon: 'book' | 'leaf' | 'cup' | 'flower' | 'spark' | 'music' | 'map' | 'heart';
  current: number;
  target: number;
  subtitle: string;
  items: TrackerItem[];
}

export interface SyllabusChapter {
  id: string;
  subject: 'Physics' | 'Chemistry' | 'Biology';
  grade: 'Class 11' | 'Class 12';
  unit: string;
  title: string;
  chapterDone: boolean;
  dpp: boolean;
  moduleDone: boolean;
  rev1: boolean;
  rev2: boolean;
  extraPractice: boolean;
  notes?: string;
}

export interface GallerySnapshot {
  id: string;
  title: string;
  date: string;
  caption: string;
  scene?: SceneKey;
  imageUrl?: string;
}

export type VisionFrameStyle = 'raw' | 'rounded' | 'polaroid' | 'tape';
export type VisionRibbonPath = 's-curve' | 'wave' | 'arc';
export type VisionBoardRatio = 'tall' | 'square' | 'wide';

export interface VisionBoardItem {
  id: string;
  kind: 'image' | 'quote';
  imageUrl?: string;
  label?: string;
  text?: string;
  subtext?: string;
  x: number; // % from left
  y: number; // % from top
  w: number; // % width of board
  aspect?: number; // width / height
  rotate: number; // degrees
  z: number; // stacking order
  frameStyle?: VisionFrameStyle;
  bgColor?: string;
  textColor?: string;
  fontStyle?: 'sans' | 'serif' | 'bold';
}

export interface VisionBoard {
  id: string;
  title: string;
  subtitle?: string;
  mode: 'collage' | 'masonry';
  bgColor: string;
  aspectRatio: VisionBoardRatio;
  ribbonEnabled: boolean;
  ribbonText: string;
  ribbonColor: string;
  ribbonTextColor: string;
  ribbonPath: VisionRibbonPath;
  items: VisionBoardItem[];
  updatedAt: string;
}

export interface PlannerNote {
  id: string;
  title: string;
  content: string;
  category: string;
  tint: 'parchment' | 'honey' | 'sage' | 'rose';
  pinned: boolean;
  updatedAt: string;
  icon?: 'leaf' | 'bag' | 'feather' | 'star' | 'book';
}

export interface NotebookChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NotebookTimeSlot {
  id: string;
  time: string;
  text: string;
}

export interface NotebookSticker {
  id: string;
  kind?: StickerKind;
  customImageUrl?: string;
  label?: string;
  x: number;
  y: number;
  scale: number;
  rotate: number;
}

export interface NotebookImage {
  id: string;
  url: string;
  caption?: string;
  x: number;
  y: number;
  width: number;
}

export interface NotebookShape {
  id: string;
  kind: 'rect' | 'rounded' | 'circle' | 'arrow';
  color: string;
  label?: string;
  x: number;
  y: number;
  w: number; // percent width
  h: number; // px height
}

export interface NotebookTextBox {
  id: string;
  text: string;
  x: number; // percent
  y: number; // percent
  w: number; // percent
  color: string;
  bgColor: string;
  fontSize: number;
  bold?: boolean;
  fontStyle?: 'sans' | 'serif';
}

export interface StudySubjectEntry {
  id: string;
  subject: string;
  minutes: number;
  color: string;
}

export interface StudyLogEntry {
  id: string;
  date: string; // YYYY-MM-DD
  sourceApp: string;
  totalMinutes: number;
  subjects: StudySubjectEntry[];
  note?: string;
}

export type PenKind = 'ballpoint' | 'fountain' | 'brush' | 'pencil';
export type HighlighterKind = 'chisel' | 'rounded' | 'straight';

export interface NotebookStickyNote {
  id: string;
  title: string;
  text: string;
  color: string;
  x: number; // percent
  y: number; // percent
  w: number; // percent
  rotate: number;
}

export interface InkPoint {
  x: number;
  y: number;
  p: number;
}

export interface InkStroke {
  id: string;
  tool: 'pen' | 'highlighter';
  penStyle?: PenKind;
  highlighterStyle?: HighlighterKind;
  color: string;
  size: number;
  opacity?: number;
  points: InkPoint[];
}

export interface NotebookSpread {
  id: string;
  title: string;
  tabLabel: string;
  date: string;
  layout: NotebookLayout;
  paperStyle: PaperStyle;
  pageTint?: PageTint;
  bookmarked?: boolean;
  reviewCaption?: string;
  leftTitle: string;
  leftBody: string;
  leftChecklist: NotebookChecklistItem[];
  rightTitle: string;
  rightBody: string;
  rightSchedule: NotebookTimeSlot[];
  cueNotes?: string;
  summaryNotes?: string;
  mood: 'Peaceful' | 'Inspired' | 'Focused' | 'Cozy' | 'Grateful';
  gratitude: string;
  accentColor: string;
  stickers: NotebookSticker[];
  images: NotebookImage[];
  shapes?: NotebookShape[];
  textBoxes?: NotebookTextBox[];
  stickyNotes?: NotebookStickyNote[];
  inkStrokes: InkStroke[];
}

export interface NotebookBook {
  id: string;
  title: string;
  subtitle: string;
  category: 'Planner' | 'Study' | 'Diary' | 'Ideas';
  coverColor: string;
  coverPattern: CoverPattern;
  coverEmblem: CoverEmblem;
  coverImageUrl?: string;
  defaultLayout: NotebookLayout;
  defaultPaper: PaperStyle;
  defaultTint: PageTint;
  sizePreset?: NotebookSizePreset;
  customWidthCm?: number;
  customHeightCm?: number;
  pages: NotebookSpread[];
}

export interface MockTestQuestion {
  id: string;
  subject: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number; // 0..3
  explanation: string;
}

export interface MockTestAttempt {
  id: string;
  date: string;
  score: number;
  maxScore: number;
  correct: number;
  wrong: number;
  skipped: number;
  timeTakenSec: number;
  answers: Record<string, number>; // questionId -> optionIndex
}

export interface MockTest {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  positiveMarks: number;
  negativeMarks: number;
  createdAt: string;
  sourceLabel?: string;
  questions: MockTestQuestion[];
  attempts: MockTestAttempt[];
}

export interface QuestGoalItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DailyPlannerSheet {
  date: string; // YYYY-MM-DD
  quests: QuestGoalItem[];
  priorities: QuestGoalItem[];
  schedule: Record<string, string>;
  notes: string;
  wentWell: string;
  couldBeBetter: string;
  tomorrowWill: string;
  energy: number; // 0..5
  focus: number; // 0..5
  bonusXp: number;
  inkStrokes: InkStroke[];
}

export interface WeeklyPlannerDay {
  dayKey: string;
  label: string;
  goals: QuestGoalItem[];
}

export interface WeeklyPlannerSheet {
  weekKey: string; // YYYY-MM-DD of Monday
  topGoals: QuestGoalItem[];
  days: WeeklyPlannerDay[];
  reflection: string;
  reward: string;
  motivation?: string;
  weekCheckIns?: Record<string, boolean>; // mon..sun circle check-ins
  energy: number; // 0..5
  inkStrokes: InkStroke[];
}

export interface WeeklyChallengeItem {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unit: string;
  xp: number;
  category: 'Hours' | 'Consistency' | 'Practice' | 'Wellness';
  autoSource?: 'weekly_hours' | 'active_days' | 'target_days';
}

export interface MonthlyPlannerSheet {
  monthKey: string; // YYYY-MM
  goals: QuestGoalItem[];
  milestones: QuestGoalItem[];
  dayNotes: Record<string, string>;
  focusWord: string;
  reflection: string;
  inkStrokes: InkStroke[];
}

export interface PlannerState {
  settings: PlannerSettings;
  tasks: PlannerTask[];
  events: CalendarEvent[];
  trackers: PlannerTracker[];
  syllabus: SyllabusChapter[];
  snapshots: GallerySnapshot[];
  visionBoards?: VisionBoard[];
  activeVisionBoardId?: string;
  notes: PlannerNote[];
  customStickers: CustomSticker[];
  studyLogs: StudyLogEntry[];
  mockTests: MockTest[];
  notebooks: NotebookBook[];
  dailyPlanners?: Record<string, DailyPlannerSheet>;
  weeklyPlanners?: Record<string, WeeklyPlannerSheet>;
  monthlyPlanners?: Record<string, MonthlyPlannerSheet>;
  weeklyChallenges?: WeeklyChallengeItem[];
  lastBackupAt?: string;
  lastDriveSyncAt?: string;
  driveBackupFileId?: string;
  notebookPages?: NotebookSpread[]; // legacy migration field
}
