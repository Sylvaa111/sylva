import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Bookmark,
  BookOpen,
  Check,
  Cloud,
  Copy,
  Download,
  Eraser,
  FilePlus2,
  FileText,
  Highlighter,
  ImagePlus,
  LayoutGrid,
  Maximize2,
  Minimize2,
  MousePointer2,
  Palette,
  Pause,
  PenTool,
  Play,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Search,
  Shapes,
  Sticker,
  StickyNote,
  Timer,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CoverEmblem,
  CoverPattern,
  CustomSticker,
  HighlighterKind,
  InkStroke,
  NotebookBook,
  NotebookImage,
  NotebookLayout,
  NotebookShape,
  NotebookSizePreset,
  NotebookSpread,
  NotebookSticker,
  NotebookStickyNote,
  NotebookTextBox,
  PageTint,
  PaperStyle,
  PenKind,
  StickerKind,
} from '../types';
import { COVER_SWATCHES, EmblemGlyph, getCoverPatternStyle, NotebookCoverCard } from './NotebookCovers';
import {
  NOTEBOOK_SIZE_PRESETS,
  PageOverviewModal,
  PageThumbnail,
  resolveNotebookDimensions,
} from './PageOverviewModal';
import { SpiralSpine } from './SpiralSpine';
import { refinePageStrokes, StylusCanvas } from './StylusCanvas';
import { Modal } from './Modal';
import { DriveBrowserModal } from './DriveBrowserModal';
import { LeafMark, STICKER_OPTIONS, StickerGlyph } from './WoodlandArt';
import { compressImageFile, isSafeImageUrl } from '../utils/image';
import { getTodayIso, makeId } from '../utils/storage';

interface NotebookViewProps {
  notebooks: NotebookBook[];
  activeNotebookId: string | null;
  activePageId: string;
  defaultPaper: PaperStyle;
  customStickers: CustomSticker[];
  focusMode: boolean;
  onToggleFocusMode: (next: boolean) => void;
  onOpenNotebook: (notebookId: string | null) => void;
  onAddNotebook: (book: NotebookBook) => void;
  onUpdateNotebook: (id: string, patch: Partial<NotebookBook>) => void;
  onDeleteNotebook: (id: string) => void;
  onSelectPage: (pageId: string) => void;
  onUpdatePage: (notebookId: string, pageId: string, patch: Partial<NotebookSpread>) => void;
  onAddPage: (
    notebookId: string,
    layout: NotebookLayout,
    paper: PaperStyle,
    tint: PageTint,
    title: string,
    tabLabel: string
  ) => void;
  onDuplicatePage: (notebookId: string, pageId: string) => void;
  onDeletePage: (notebookId: string, pageId: string) => void;
  onAddCustomSticker: (sticker: CustomSticker) => void;
  onDeleteCustomSticker: (id: string) => void;
  accessToken?: string | null;
  onReauth?: () => void;
  onNotify: (msg: string) => void;
}

type EditorTool = 'select' | 'pen' | 'highlighter' | 'eraser';
type DrawerTab = 'pages' | 'bookmarks' | 'media' | 'paper' | 'search' | 'timer' | null;

const PAGE_TINTS: { id: PageTint; label: string; hex: string; dark?: boolean }[] = [
  { id: 'cream', label: 'Warm Ivory', hex: '#fcfaf3' },
  { id: 'white', label: 'Pure White', hex: '#ffffff' },
  { id: 'pink', label: 'Blush Rose', hex: '#fdf2f4' },
  { id: 'blue', label: 'Cloud Blue', hex: '#f0f6fb' },
  { id: 'mint', label: 'Soft Sage', hex: '#f1f7f2' },
  { id: 'butter', label: 'Butter Cream', hex: '#fdf9e9' },
  { id: 'lavender', label: 'Lilac Mist', hex: '#f6f2fb' },
  { id: 'obsidian', label: 'Dark Slate', hex: '#232830', dark: true },
];

const TINT_META: Record<PageTint, { hex: string; dark?: boolean }> = PAGE_TINTS.reduce(
  (acc, t) => ({ ...acc, [t.id]: { hex: t.hex, dark: t.dark } }),
  {} as Record<PageTint, { hex: string; dark?: boolean }>
);

const CATEGORIES: ('All' | NotebookBook['category'])[] = ['All', 'Planner', 'Study', 'Diary', 'Ideas'];
const BOOK_CATEGORIES: NotebookBook['category'][] = ['Planner', 'Study', 'Diary', 'Ideas'];
const COVER_PATTERNS: { id: CoverPattern; label: string }[] = [
  { id: 'linen', label: 'Linen' },
  { id: 'leather', label: 'Leather' },
  { id: 'solid', label: 'Matte' },
  { id: 'gingham', label: 'Gingham' },
  { id: 'grid', label: 'Grid' },
  { id: 'dots', label: 'Dots' },
  { id: 'stars', label: 'Stars' },
  { id: 'botanical', label: 'Botanical' },
];
const COVER_EMBLEMS: CoverEmblem[] = [
  'book',
  'leaf',
  'star',
  'moon',
  'cloud',
  'flower',
  'heart',
  'cup',
  'strawberry',
  'cat',
];
const LAYOUTS: { id: NotebookLayout; label: string; desc: string }[] = [
  { id: 'kilonotes', label: 'Normal Notes', desc: 'Open canvas for notes, ink & images' },
  { id: 'cornell', label: 'Cornell Notes', desc: 'Questions, main notes & summary' },
  { id: 'formula', label: 'Formula & Errors', desc: 'Key formulas + mistakes log' },
];
const PAPERS: { id: PaperStyle; label: string }[] = [
  { id: 'blank', label: 'Blank' },
  { id: 'lined', label: 'Wide Lined' },
  { id: 'narrow', label: 'Narrow Lined' },
  { id: 'dots', label: 'Dot Grid' },
  { id: 'grid', label: 'Graph' },
];

const PEN_COLORS = [
  '#231f1a',
  '#3b4e66',
  '#1d4ed8',
  '#8c3d52',
  '#be123c',
  '#416341',
  '#0f766e',
  '#9c5634',
  '#685b8a',
  '#d97706',
  '#f7f3ea',
];

const HIGHLIGHTER_COLORS = [
  '#f7dc6f', // sunny yellow
  '#f7b7cd', // soft pink
  '#a9dfbf', // pastel mint
  '#a9cce3', // sky blue
  '#d2b4de', // lavender
  '#fad7a0', // warm peach
  '#e5e7eb', // subtle silver
  '#fb7185', // coral bright
];

const STICKY_COLORS = [
  { label: 'Butter', hex: '#fdf0b3' },
  { label: 'Blush', hex: '#fadce3' },
  { label: 'Sage', hex: '#dcebd9' },
  { label: 'Sky', hex: '#d7eaf7' },
  { label: 'Lilac', hex: '#e9def7' },
  { label: 'Peach', hex: '#fce2ce' },
];

const TEXT_BG_OPTIONS = [
  { label: 'Clear', value: 'transparent' },
  { label: 'Blush', value: '#f8dce4' },
  { label: 'Butter', value: '#faefc7' },
  { label: 'Sage', value: '#e1eedf' },
  { label: 'Sky', value: '#dcebf7' },
  { label: 'Lilac', value: '#eae1f5' },
];

const SHAPE_COLORS = ['#f7d6e0', '#d7e7f5', '#dcebd9', '#faebc5', '#e7dcf5', '#f7dfd2'];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function NotebookView({
  notebooks,
  activeNotebookId,
  activePageId,
  defaultPaper,
  customStickers,
  focusMode,
  onToggleFocusMode,
  onOpenNotebook,
  onAddNotebook,
  onUpdateNotebook,
  onDeleteNotebook,
  onSelectPage,
  onUpdatePage,
  onAddPage,
  onDuplicatePage,
  onDeletePage,
  onAddCustomSticker,
  onDeleteCustomSticker,
  accessToken = null,
  onReauth,
  onNotify,
}: NotebookViewProps) {
  // Shelf state
  const [categoryFilter, setCategoryFilter] = useState<'All' | NotebookBook['category']>('All');
  const [sortAsc, setSortAsc] = useState(true);
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);

  // Cover modal form
  const [nbTitle, setNbTitle] = useState('');
  const [nbSubtitle, setNbSubtitle] = useState('');
  const [nbCategory, setNbCategory] = useState<NotebookBook['category']>('Study');
  const [nbCoverColor, setNbCoverColor] = useState(COVER_SWATCHES[0]);
  const [nbCoverPattern, setNbCoverPattern] = useState<CoverPattern>('linen');
  const [nbCoverEmblem, setNbCoverEmblem] = useState<CoverEmblem>('book');
  const [nbCoverImageUrl, setNbCoverImageUrl] = useState<string | undefined>(undefined);
  const [nbDefaultLayout, setNbDefaultLayout] = useState<NotebookLayout>('kilonotes');
  const [nbDefaultPaper, setNbDefaultPaper] = useState<PaperStyle>(defaultPaper);
  const [nbDefaultTint, setNbDefaultTint] = useState<PageTint>('cream');
  const [nbSizePreset, setNbSizePreset] = useState<NotebookSizePreset>('wide');
  const [nbCustomWidthCm, setNbCustomWidthCm] = useState(26);
  const [nbCustomHeightCm, setNbCustomHeightCm] = useState(24);

  // Kilonotes Studio Editor state
  const [tool, setTool] = useState<EditorTool>('select');
  const [spreadMode, setSpreadMode] = useState<'single' | 'spread'>('single');
  const [penStyle, setPenStyle] = useState<PenKind>('fountain');
  const [penColor, setPenColor] = useState('#231f1a');
  const [penSize, setPenSize] = useState(2.5);
  const [highlighterStyle, setHighlighterStyle] = useState<HighlighterKind>('chisel');
  const [highlighterColor, setHighlighterColor] = useState('#f7dc6f');
  const [highlighterSize, setHighlighterSize] = useState(4.5);
  const [highlighterOpacity, setHighlighterOpacity] = useState(0.32);
  const [smoothLevel, setSmoothLevel] = useState(2); // 0 = Raw, 1 = Polish, 2 = Smart (Apple Notes style)
  const [penPopoverOpen, setPenPopoverOpen] = useState(false);
  const [hlPopoverOpen, setHlPopoverOpen] = useState(false);
  const [shapePopoverOpen, setShapePopoverOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>(null);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [searchQuery, setSearchQuery] = useState('');
  const [newPageOpen, setNewPageOpen] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [newPageTab, setNewPageTab] = useState('');
  const [newPageLayout, setNewPageLayout] = useState<NotebookLayout>('kilonotes');
  const [newPagePaper, setNewPagePaper] = useState<PaperStyle>(defaultPaper);
  const [newPageTint, setNewPageTint] = useState<PageTint>('cream');
  const [stickerPackName, setStickerPackName] = useState('My Pack');
  const [confirmDeletePage, setConfirmDeletePage] = useState(false);
  const [newTaskText, setNewTaskText] = useState('');
  const [newSlotTime, setNewSlotTime] = useState('09:00');
  const [newSlotText, setNewSlotText] = useState('');
  const [selectedTextBoxId, setSelectedTextBoxId] = useState<string | null>(null);

  // Undo / Redo ink stacks keyed by pageId
  const [redoByPage, setRedoByPage] = useState<Record<string, InkStroke[][]>>({});

  // Pomodoro Timer inside floating drawer
  const [timerMode, setTimerMode] = useState<'focus' | 'break'>('focus');
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Dragging refs for stickers, images, shapes, textboxes, sticky notes
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    kind:
      | 'sticker'
      | 'image'
      | 'shape'
      | 'textbox'
      | 'sticky'
      | 'image-resize'
      | 'shape-resize'
      | 'textbox-resize'
      | 'sticky-resize';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const activeBook = useMemo(
    () => notebooks.find((n) => n.id === activeNotebookId) ?? null,
    [notebooks, activeNotebookId]
  );

  const activePage = useMemo(() => {
    if (!activeBook) return null;
    return activeBook.pages.find((p) => p.id === activePageId) ?? activeBook.pages[0] ?? null;
  }, [activeBook, activePageId]);

  useEffect(() => {
    if (!activeBook) onToggleFocusMode(false);
  }, [activeBook, onToggleFocusMode]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          onNotify(timerMode === 'focus' ? 'Focus session complete!' : 'Break finished!');
          return timerMode === 'focus' ? 5 * 60 : 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode, onNotify]);

  const shelfBooks = useMemo(() => {
    const filtered =
      categoryFilter === 'All' ? notebooks : notebooks.filter((n) => n.category === categoryFilter);
    return [...filtered].sort((a, b) =>
      sortAsc ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title)
    );
  }, [notebooks, categoryFilter, sortAsc]);

  const openCreateBookModal = () => {
    setEditingBookId(null);
    setNbTitle('');
    setNbSubtitle('Study notebook');
    setNbCategory('Study');
    setNbCoverColor(COVER_SWATCHES[0]);
    setNbCoverPattern('linen');
    setNbCoverEmblem('book');
    setNbCoverImageUrl(undefined);
    setNbDefaultLayout('kilonotes');
    setNbDefaultPaper(defaultPaper);
    setNbDefaultTint('cream');
    setNbSizePreset('wide');
    setNbCustomWidthCm(26);
    setNbCustomHeightCm(24);
    setCoverModalOpen(true);
  };

  const openEditBookModal = (book: NotebookBook) => {
    setEditingBookId(book.id);
    setNbTitle(book.title);
    setNbSubtitle(book.subtitle);
    setNbCategory(book.category);
    setNbCoverColor(book.coverColor);
    setNbCoverPattern(book.coverPattern);
    setNbCoverEmblem(book.coverEmblem);
    setNbCoverImageUrl(book.coverImageUrl);
    setNbDefaultLayout(book.defaultLayout);
    setNbDefaultPaper(book.defaultPaper);
    setNbDefaultTint(book.defaultTint);
    setNbSizePreset(book.sizePreset ?? 'wide');
    setNbCustomWidthCm(book.customWidthCm ?? 26);
    setNbCustomHeightCm(book.customHeightCm ?? 24);
    setCoverModalOpen(true);
  };

  const handleCoverPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const url = await compressImageFile(file, 720, 0.85);
      setNbCoverImageUrl(url);
      onNotify('Cover photo ready!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not load cover photo.');
    }
  };

  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = nbTitle.trim();
    if (!cleanTitle) return;
    if (editingBookId) {
      onUpdateNotebook(editingBookId, {
        title: cleanTitle,
        subtitle: nbSubtitle.trim() || 'Notebook',
        category: nbCategory,
        coverColor: nbCoverColor,
        coverPattern: nbCoverPattern,
        coverEmblem: nbCoverEmblem,
        coverImageUrl: nbCoverImageUrl,
        defaultLayout: nbDefaultLayout,
        defaultPaper: nbDefaultPaper,
        defaultTint: nbDefaultTint,
        sizePreset: nbSizePreset,
        customWidthCm: Math.min(40, Math.max(12, nbCustomWidthCm || 26)),
        customHeightCm: Math.min(42, Math.max(14, nbCustomHeightCm || 24)),
      });
      onNotify('Notebook settings updated!');
    } else {
      const pageId = makeId('pg');
      const newBook: NotebookBook = {
        id: makeId('nb'),
        title: cleanTitle,
        subtitle: nbSubtitle.trim() || 'Notebook',
        category: nbCategory,
        coverColor: nbCoverColor,
        coverPattern: nbCoverPattern,
        coverEmblem: nbCoverEmblem,
        coverImageUrl: nbCoverImageUrl,
        defaultLayout: nbDefaultLayout,
        defaultPaper: nbDefaultPaper,
        defaultTint: nbDefaultTint,
        sizePreset: nbSizePreset,
        customWidthCm: Math.min(40, Math.max(12, nbCustomWidthCm || 26)),
        customHeightCm: Math.min(42, Math.max(14, nbCustomHeightCm || 24)),
        pages: [
          {
            id: pageId,
            title: `${cleanTitle} — Page 1`,
            tabLabel: 'Page 1',
            date: getTodayIso(),
            layout: nbDefaultLayout,
            paperStyle: nbDefaultPaper,
            pageTint: nbDefaultTint,
            bookmarked: false,
            reviewCaption: '',
            leftTitle: nbDefaultLayout === 'formula' ? 'Key Formulas' : 'Notes',
            leftBody: '',
            leftChecklist: [],
            rightTitle: nbDefaultLayout === 'formula' ? 'Mistakes to Avoid' : 'More Notes',
            rightBody: '',
            rightSchedule: [],
            cueNotes: '',
            summaryNotes: '',
            mood: 'Focused',
            gratitude: '',
            accentColor: '#587447',
            stickers: [],
            images: [],
            shapes: [],
            textBoxes: [],
            inkStrokes: [],
          },
        ],
      };
      onAddNotebook(newBook);
      onOpenNotebook(newBook.id);
      onSelectPage(pageId);
      setSpreadMode(nbDefaultLayout === 'planner' ? 'spread' : 'single');
    }
    setCoverModalOpen(false);
  };

  // Dragging inside canvas
  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const el = canvasRef.current;
    if (!d || !el || !activeBook || !activePage) return;
    const rect = el.getBoundingClientRect();
    const scale = zoom / 100;
    const dxPx = (e.clientX - d.startX) / scale;
    const dyPx = (e.clientY - d.startY) / scale;
    const dxPct = (dxPx / Math.max(1, rect.width / scale)) * 100;
    const dyPct = (dyPx / Math.max(1, rect.height / scale)) * 100;

    if (d.kind === 'sticker') {
      onUpdatePage(activeBook.id, activePage.id, {
        stickers: activePage.stickers.map((s) =>
          s.id === d.id
            ? { ...s, x: Math.min(96, Math.max(4, d.origX + dxPct)), y: Math.min(96, Math.max(4, d.origY + dyPct)) }
            : s
        ),
      });
    } else if (d.kind === 'image') {
      onUpdatePage(activeBook.id, activePage.id, {
        images: activePage.images.map((im) =>
          im.id === d.id
            ? { ...im, x: Math.min(90, Math.max(2, d.origX + dxPct)), y: Math.min(90, Math.max(2, d.origY + dyPct)) }
            : im
        ),
      });
    } else if (d.kind === 'image-resize') {
      onUpdatePage(activeBook.id, activePage.id, {
        images: activePage.images.map((im) =>
          im.id === d.id ? { ...im, width: Math.min(72, Math.max(14, d.origW + dxPct)) } : im
        ),
      });
    } else if (d.kind === 'shape') {
      onUpdatePage(activeBook.id, activePage.id, {
        shapes: (activePage.shapes ?? []).map((sh) =>
          sh.id === d.id
            ? { ...sh, x: Math.min(90, Math.max(2, d.origX + dxPct)), y: Math.min(92, Math.max(2, d.origY + dyPct)) }
            : sh
        ),
      });
    } else if (d.kind === 'shape-resize') {
      onUpdatePage(activeBook.id, activePage.id, {
        shapes: (activePage.shapes ?? []).map((sh) =>
          sh.id === d.id
            ? { ...sh, w: Math.min(60, Math.max(10, d.origW + dxPct)), h: Math.min(260, Math.max(36, d.origH + dyPx)) }
            : sh
        ),
      });
    } else if (d.kind === 'textbox') {
      onUpdatePage(activeBook.id, activePage.id, {
        textBoxes: (activePage.textBoxes ?? []).map((tb) =>
          tb.id === d.id
            ? { ...tb, x: Math.min(86, Math.max(2, d.origX + dxPct)), y: Math.min(92, Math.max(2, d.origY + dyPct)) }
            : tb
        ),
      });
    } else if (d.kind === 'textbox-resize') {
      onUpdatePage(activeBook.id, activePage.id, {
        textBoxes: (activePage.textBoxes ?? []).map((tb) =>
          tb.id === d.id ? { ...tb, w: Math.min(85, Math.max(16, d.origW + dxPct)) } : tb
        ),
      });
    } else if (d.kind === 'sticky') {
      onUpdatePage(activeBook.id, activePage.id, {
        stickyNotes: (activePage.stickyNotes ?? []).map((sn) =>
          sn.id === d.id
            ? { ...sn, x: Math.min(84, Math.max(2, d.origX + dxPct)), y: Math.min(88, Math.max(2, d.origY + dyPct)) }
            : sn
        ),
      });
    } else if (d.kind === 'sticky-resize') {
      onUpdatePage(activeBook.id, activePage.id, {
        stickyNotes: (activePage.stickyNotes ?? []).map((sn) =>
          sn.id === d.id ? { ...sn, w: Math.min(48, Math.max(16, d.origW + dxPct)) } : sn
        ),
      });
    }
  };

  const handleCanvasPointerUp = () => {
    dragRef.current = null;
  };

  // Ink undo/redo
  const handleInkChange = (nextStrokes: InkStroke[]) => {
    if (!activeBook || !activePage) return;
    setRedoByPage((prev) => ({ ...prev, [activePage.id]: [] }));
    onUpdatePage(activeBook.id, activePage.id, { inkStrokes: nextStrokes });
  };

  const handleUndoInk = () => {
    if (!activeBook || !activePage || activePage.inkStrokes.length === 0) return;
    const prev = activePage.inkStrokes;
    setRedoByPage((m) => ({ ...m, [activePage.id]: [...(m[activePage.id] ?? []), prev] }));
    onUpdatePage(activeBook.id, activePage.id, { inkStrokes: prev.slice(0, -1) });
  };

  const handleRedoInk = () => {
    if (!activeBook || !activePage) return;
    const stack = redoByPage[activePage.id] ?? [];
    if (stack.length === 0) return;
    const restored = stack[stack.length - 1];
    setRedoByPage((m) => ({ ...m, [activePage.id]: stack.slice(0, -1) }));
    onUpdatePage(activeBook.id, activePage.id, { inkStrokes: restored });
  };

  const handleTidyHandwriting = () => {
    if (!activeBook || !activePage) return;
    const penCount = activePage.inkStrokes.filter((s) => s.tool === 'pen').length;
    if (penCount === 0) {
      onNotify('Write something with the Pen first to gently tidy it.');
      return;
    }
    const prev = activePage.inkStrokes;
    setRedoByPage((m) => ({ ...m, [activePage.id]: [] }));
    const refined = refinePageStrokes(prev);
    onUpdatePage(activeBook.id, activePage.id, { inkStrokes: refined });
    onNotify('Handwriting gently refined & straightened.');
  };

  const addSticker = (kind?: StickerKind, customImageUrl?: string, label?: string) => {
    if (!activeBook || !activePage) return;
    const st: NotebookSticker = {
      id: makeId('st'),
      kind,
      customImageUrl,
      label,
      x: 42 + Math.round(Math.random() * 22),
      y: 26 + Math.round(Math.random() * 28),
      scale: 1,
      rotate: Math.round((Math.random() - 0.5) * 12),
    };
    onUpdatePage(activeBook.id, activePage.id, { stickers: [...activePage.stickers, st] });
    setTool('select');
    setDrawerTab(null);
    onNotify('Sticker placed! Drag anywhere on the page.');
  };

  const addShape = (kind: NotebookShape['kind']) => {
    if (!activeBook || !activePage) return;
    const color = SHAPE_COLORS[Math.floor(Math.random() * SHAPE_COLORS.length)];
    const shape: NotebookShape = {
      id: makeId('shp'),
      kind,
      color,
      label: kind === 'arrow' ? '' : 'Highlight note',
      x: 24 + Math.round(Math.random() * 24),
      y: 24 + Math.round(Math.random() * 24),
      w: kind === 'arrow' ? 18 : kind === 'circle' ? 18 : 30,
      h: kind === 'arrow' ? 38 : kind === 'circle' ? 92 : 52,
    };
    onUpdatePage(activeBook.id, activePage.id, { shapes: [...(activePage.shapes ?? []), shape] });
    setShapePopoverOpen(false);
    setTool('select');
  };

  const addTextBox = () => {
    if (!activeBook || !activePage) return;
    const tb: NotebookTextBox = {
      id: makeId('tb'),
      text: 'Heading or note…',
      x: 12 + Math.round(Math.random() * 14),
      y: 18 + Math.round(Math.random() * 20),
      w: 36,
      color: TINT_META[activePage.pageTint ?? activeBook.defaultTint ?? 'cream'].dark
        ? '#f3efe6'
        : '#2a2219',
      bgColor: '#faefc7',
      fontSize: 15,
      bold: false,
      fontStyle: 'sans',
    };
    onUpdatePage(activeBook.id, activePage.id, { textBoxes: [...(activePage.textBoxes ?? []), tb] });
    setSelectedTextBoxId(tb.id);
    setTool('select');
    onNotify('Text box added! Drag its top edge to move anywhere.');
  };

  const addStickyNote = () => {
    if (!activeBook || !activePage) return;
    const choice = STICKY_COLORS[Math.floor(Math.random() * STICKY_COLORS.length)];
    const sn: NotebookStickyNote = {
      id: makeId('stk'),
      title: 'Quick note',
      text: '',
      color: choice.hex,
      x: 56 + Math.round(Math.random() * 14),
      y: 16 + Math.round(Math.random() * 20),
      w: spreadMode === 'spread' ? 20 : 28,
      rotate: Math.round((Math.random() - 0.5) * 4),
    };
    onUpdatePage(activeBook.id, activePage.id, {
      stickyNotes: [...(activePage.stickyNotes ?? []), sn],
    });
    setTool('select');
    setPenPopoverOpen(false);
    setHlPopoverOpen(false);
    setShapePopoverOpen(false);
    onNotify('Sticky note added! Drag its tape strip to move.');
  };

  const insertImageFile = async (file: File) => {
    if (!activeBook || !activePage) return;
    try {
      const url = await compressImageFile(file, 960, 0.85);
      const im: NotebookImage = {
        id: makeId('img'),
        url,
        caption: file.name.replace(/\.[^/.]+$/, '').slice(0, 26),
        x: 42,
        y: 26,
        width: 32,
      };
      onUpdatePage(activeBook.id, activePage.id, { images: [...activePage.images, im] });
      setTool('select');
      onNotify('Photo added! Drag to move or pull corner to resize.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add photo.');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await insertImageFile(file);
  };

  const handleStickerPackUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imageUrl = await compressImageFile(file, 260, 0.86);
      onAddCustomSticker({
        id: makeId('cst'),
        label: file.name.replace(/\.[^/.]+$/, '').slice(0, 18) || 'Sticker',
        pack: stickerPackName.trim() || 'My Pack',
        imageUrl,
      });
      onNotify('Sticker saved to your pack!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not upload sticker.');
    }
  };

  const handleExportPage = () => {
    if (!activeBook || !activePage) return;
    const blob = new Blob([JSON.stringify({ notebook: activeBook.title, page: activePage }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeBook.title.toLowerCase().replace(/\s+/g, '-')}-${activePage.tabLabel.toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Page exported as JSON.');
  };

  // ==================== CLASSY HARDCOVER BOOKSHELF ====================
  if (!activeBook || !activePage) {
    return (
      <div className="p-5 sm:p-7 lg:p-8 flex flex-col gap-6 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <LeafMark className="w-5 h-5 text-[var(--accent)]" />
              <h1 className="font-display text-2xl sm:text-[30px] font-semibold text-[var(--ink)]">
                Notebook Library
              </h1>
            </div>
            <p className="text-[13.5px] text-[var(--ink-secondary)] mt-1">
              Hardcover bound notebooks with stacked pages, smooth stylus ink, movable text boxes, shapes, and full-width focus mode.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSortAsc((s) => !s)}
              className="w-10 h-10 rounded-full bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)] flex items-center justify-center cursor-pointer"
              title={sortAsc ? 'Sorted A–Z' : 'Sorted Z–A'}
              aria-label="Sort notebooks"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={openCreateBookModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium shadow-sm cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>New Notebook</span>
            </button>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                  : 'bg-[var(--paper-card)] border-[var(--paper-border)] text-[var(--ink-secondary)] hover:bg-[var(--paper-bg)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Chunky, classy hardcover grid (max 3 per row so books look thick & substantial!) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8 pt-1">
          {shelfBooks.map((book) => (
            <NotebookCoverCard
              key={book.id}
              book={book}
              onOpen={() => {
                onOpenNotebook(book.id);
                onSelectPage(book.pages[0]?.id ?? '');
                setSpreadMode(book.defaultLayout === 'planner' ? 'spread' : 'single');
              }}
              onEdit={() => openEditBookModal(book)}
            />
          ))}

          {/* New notebook hardcover slot */}
          <button
            type="button"
            onClick={openCreateBookModal}
            className="aspect-[4/4.65] mr-3 mb-3 rounded-r-[16px] rounded-l-[6px] border-2 border-dashed border-[var(--paper-border)] bg-[var(--paper-card)]/55 hover:bg-[var(--paper-card)] hover:border-[var(--accent)] transition-all flex flex-col items-center justify-center gap-3 text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer p-6"
          >
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center">
              <Plus className="w-6 h-6 text-[var(--accent)]" />
            </div>
            <span className="font-display text-[17px] font-semibold">Add Hardcover</span>
            <span className="text-[12.5px] text-center max-w-[190px]">
              Choose linen, leather, pastel cloth, or upload your own cover photo
            </span>
          </button>
        </div>

        {/* Create / Edit Hardcover Modal */}
        <Modal
          open={coverModalOpen}
          title={editingBookId ? 'Customize Notebook Cover' : 'Create Hardcover Notebook'}
          onClose={() => setCoverModalOpen(false)}
          maxWidth="max-w-xl"
        >
          <form onSubmit={handleSaveBook} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
              {/* Live preview */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative pr-2 pb-2">
                  <div
                    className="absolute top-1.5 bottom-0.5 right-0 left-2 rounded-r-[12px] bg-[#f4efe5] border border-[#cfc5b2]"
                    aria-hidden="true"
                  />
                  <div
                    className="relative w-32 aspect-[4/4.7] rounded-r-[12px] rounded-l-[5px] overflow-hidden border border-black/15 shadow-md flex flex-col justify-between p-3 pl-5"
                    style={
                      nbCoverImageUrl && isSafeImageUrl(nbCoverImageUrl)
                        ? undefined
                        : getCoverPatternStyle(nbCoverPattern, nbCoverColor)
                    }
                  >
                    {nbCoverImageUrl && isSafeImageUrl(nbCoverImageUrl) && (
                      <img src={nbCoverImageUrl} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                    )}
                    <div className="relative z-10 w-7 h-7 rounded-lg bg-white/85 flex items-center justify-center">
                      <EmblemGlyph emblem={nbCoverEmblem} className="w-5 h-5" />
                    </div>
                    <div className="relative z-10 rounded bg-white/88 px-2 py-1">
                      <p className="font-display text-[11px] font-semibold text-[#2d251d] truncate">
                        {nbTitle || 'Untitled'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-1.5">
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-medium cursor-pointer">
                    <ImagePlus className="w-3 h-3" />
                    <span>Photo</span>
                    <input type="file" accept="image/*" onChange={handleCoverPhotoUpload} className="hidden" />
                  </label>
                  {nbCoverImageUrl && (
                    <button
                      type="button"
                      onClick={() => setNbCoverImageUrl(undefined)}
                      className="px-2 py-1 rounded-lg border border-[var(--paper-border)] text-[11px] cursor-pointer"
                    >
                      Use texture
                    </button>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">Title</label>
                    <input
                      type="text"
                      value={nbTitle}
                      onChange={(e) => setNbTitle(e.target.value)}
                      required
                      maxLength={28}
                      placeholder="e.g. Organic Chem"
                      className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">Subtitle</label>
                    <input
                      type="text"
                      value={nbSubtitle}
                      onChange={(e) => setNbSubtitle(e.target.value)}
                      maxLength={26}
                      placeholder="e.g. Class 12"
                      className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">Category</label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BOOK_CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNbCategory(c)}
                        className={`py-1.5 rounded-lg border text-[12px] font-medium cursor-pointer ${
                          nbCategory === c
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">Cover color</label>
                  <div className="flex flex-wrap gap-1.5">
                    {COVER_SWATCHES.map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => {
                          setNbCoverColor(sw);
                          setNbCoverImageUrl(undefined);
                        }}
                        className={`w-6.5 h-6.5 rounded-full border-2 cursor-pointer ${
                          !nbCoverImageUrl && nbCoverColor === sw ? 'border-[var(--ink)] scale-110' : 'border-white shadow-sm'
                        }`}
                        style={{ backgroundColor: sw }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">Texture / Pattern</label>
                  <div className="flex flex-wrap gap-1.5">
                    {COVER_PATTERNS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setNbCoverPattern(p.id);
                          setNbCoverImageUrl(undefined);
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11.5px] cursor-pointer ${
                          !nbCoverImageUrl && nbCoverPattern === p.id
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1.5">Cover emblem</label>
              <div className="flex flex-wrap gap-1.5">
                {COVER_EMBLEMS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setNbCoverEmblem(em)}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                      nbCoverEmblem === em
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--paper-border)] bg-[var(--paper-bg)]'
                    }`}
                  >
                    <EmblemGlyph emblem={em} className="w-6 h-6" />
                  </button>
                ))}
              </div>
            </div>

            {/* Notebook Size Selector (Presets + Custom cm) */}
            <div className="pt-2 border-t border-[var(--paper-border)] flex flex-col gap-2">
              <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)]">
                Notebook size
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {NOTEBOOK_SIZE_PRESETS.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    onClick={() => {
                      setNbSizePreset(sz.id);
                      if (sz.id !== 'custom') {
                        setNbCustomWidthCm(sz.widthCm);
                        setNbCustomHeightCm(sz.heightCm);
                      }
                    }}
                    className={`rounded-xl border px-2 py-1.5 text-center cursor-pointer ${
                      nbSizePreset === sz.id
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)] hover:bg-white'
                    }`}
                  >
                    <div className="text-[11.5px] font-semibold leading-tight">{sz.label}</div>
                    <div className="text-[9.5px] opacity-80 leading-tight mt-0.5">{sz.desc}</div>
                  </button>
                ))}
              </div>
              {nbSizePreset === 'custom' && (
                <div className="grid grid-cols-2 gap-2.5 bg-[var(--paper-bg)] border border-[var(--paper-border)] rounded-xl p-2.5">
                  <div>
                    <label className="block text-[10.5px] text-[var(--ink-muted)] mb-0.5">Width (cm)</label>
                    <input
                      type="number"
                      min={12}
                      max={40}
                      step={0.5}
                      value={nbCustomWidthCm}
                      onChange={(e) => setNbCustomWidthCm(Number(e.target.value))}
                      className="w-full rounded-lg bg-white border border-[var(--paper-border)] px-2.5 py-1.5 text-[12.5px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] text-[var(--ink-muted)] mb-0.5">Height (cm)</label>
                    <input
                      type="number"
                      min={14}
                      max={42}
                      step={0.5}
                      value={nbCustomHeightCm}
                      onChange={(e) => setNbCustomHeightCm(Number(e.target.value))}
                      className="w-full rounded-lg bg-white border border-[var(--paper-border)] px-2.5 py-1.5 text-[12.5px]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Page Type: Planner vs Normal Notes vs Cornell vs Formula */}
            <div className="flex flex-col gap-1.5">
              <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)]">
                Inside page style
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {LAYOUTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setNbDefaultLayout(l.id)}
                    className={`text-left rounded-xl border px-3 py-2 cursor-pointer ${
                      nbDefaultLayout === l.id
                        ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--ink)]'
                        : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)] hover:bg-white'
                    }`}
                  >
                    <div className="text-[12px] font-semibold leading-tight">{l.label}</div>
                    <div className="text-[10.5px] opacity-75 mt-0.5 leading-snug">{l.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">Default paper</label>
              <select
                value={nbDefaultPaper}
                onChange={(e) => setNbDefaultPaper(e.target.value as PaperStyle)}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px]"
              >
                {PAPERS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1.5">Inside page color</label>
              <div className="flex flex-wrap gap-2">
                {PAGE_TINTS.map((pt) => (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={() => setNbDefaultTint(pt.id)}
                    className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                      nbDefaultTint === pt.id ? 'border-[var(--accent)] scale-110' : 'border-[#d0c7b8]'
                    }`}
                    style={{ backgroundColor: pt.hex }}
                    title={pt.label}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {editingBookId && notebooks.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteBookId(editingBookId);
                    setCoverModalOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#dfb8ae] bg-[#f8eae6] text-[#8d4234] text-[12.5px] font-medium cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCoverModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer"
                >
                  {editingBookId ? 'Save Cover' : 'Create & Open'}
                </button>
              </div>
            </div>
          </form>
        </Modal>

        <Modal
          open={Boolean(confirmDeleteBookId)}
          title="Delete this notebook?"
          onClose={() => setConfirmDeleteBookId(null)}
          maxWidth="max-w-sm"
        >
          <p className="text-[13.5px] text-[var(--ink-secondary)] mb-4">
            All pages, ink, text boxes, and photos inside this notebook will be removed.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDeleteBookId(null)}
              className="px-3.5 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmDeleteBookId) {
                  onDeleteNotebook(confirmDeleteBookId);
                  onNotify('Notebook deleted.');
                }
                setConfirmDeleteBookId(null);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13px] font-medium cursor-pointer"
            >
              Delete notebook
            </button>
          </div>
        </Modal>
      </div>
    );
  }

  // ==================== FULL-SPACE KILONOTES / GOODNOTES STUDIO ====================
  const tintMeta = TINT_META[activePage.pageTint ?? activeBook.defaultTint ?? 'cream'];
  const isDarkPaper = Boolean(tintMeta.dark);
  const paperInkClass = isDarkPaper ? 'text-[#f2ede2] placeholder:text-[#a8b0bc]' : 'text-[var(--ink)]';
  const writingClass =
    activePage.paperStyle === 'lined'
      ? 'writing-lined'
      : activePage.paperStyle === 'narrow'
        ? 'writing-narrow'
        : activePage.paperStyle === 'dots'
          ? 'writing-dots'
          : activePage.paperStyle === 'grid'
            ? 'writing-grid'
            : 'writing-blank';
  const surfaceClass = `paper-surface-${activePage.paperStyle}`;
  const isDrawing = tool === 'pen' || tool === 'highlighter' || tool === 'eraser';
  const redoCount = (redoByPage[activePage.id] ?? []).length;
  const pageIdx = activeBook.pages.findIndex((p) => p.id === activePage.id);
  const bookmarkedPages = activeBook.pages.filter(
    (p) => p.bookmarked || (p.reviewCaption ?? '').trim().length > 0
  );
  const resolvedSize = resolveNotebookDimensions(activeBook, spreadMode);
  const searchMatches = searchQuery.trim()
    ? activeBook.pages.filter((p) => {
        const q = searchQuery.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          (p.reviewCaption ?? '').toLowerCase().includes(q) ||
          p.leftBody.toLowerCase().includes(q) ||
          p.rightBody.toLowerCase().includes(q) ||
          (p.textBoxes ?? []).some((tb) => tb.text.toLowerCase().includes(q))
        );
      })
    : activeBook.pages;

  const toggleDrawer = (tab: Exclude<DrawerTab, null>) => {
    setDrawerTab((curr) => (curr === tab ? null : tab));
    setPenPopoverOpen(false);
    setHlPopoverOpen(false);
    setShapePopoverOpen(false);
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-[#dcd6c8]/55">
      {/* SINGLE, AIRY KILONOTES TOP BAR */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[var(--paper-card)] border-b border-[var(--paper-border)] shrink-0 z-30">
        {/* Left: Back, Pages, Undo/Redo */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              onToggleFocusMode(false);
              onOpenNotebook(null);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[var(--paper-bg)] hover:bg-[var(--accent-soft)] border border-[var(--paper-border)] text-[12px] font-medium text-[var(--ink)] cursor-pointer shrink-0"
            title="Back to Library"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Library</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('pages')}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              drawerTab === 'pages' ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--paper-bg)] text-[var(--ink-secondary)]'
            }`}
            title="Pages grid"
            aria-label="Pages grid"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>

          <span className="hidden xl:inline text-[12.5px] font-semibold text-[var(--ink)] truncate max-w-[150px] px-1">
            {activeBook.title}
          </span>

          <div className="h-4 w-px bg-[var(--paper-border)] mx-0.5 hidden sm:block" />

          <button
            type="button"
            onClick={handleUndoInk}
            disabled={activePage.inkStrokes.length === 0}
            className="w-8 h-8 rounded-lg hover:bg-[var(--paper-bg)] disabled:opacity-35 flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
            title="Undo ink"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedoInk}
            disabled={redoCount === 0}
            className="w-8 h-8 rounded-lg hover:bg-[var(--paper-bg)] disabled:opacity-35 flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
            title="Redo ink"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Center Kilonotes Tool Strip */}
        <div className="relative flex items-center gap-0.5 sm:gap-1 bg-[var(--paper-bg)] border border-[var(--paper-border)] rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              setTool('select');
              setPenPopoverOpen(false);
              setShapePopoverOpen(false);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer ${
              tool === 'select' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-secondary)] hover:bg-white/70'
            }`}
            title="Select, type & move"
          >
            <MousePointer2 className="w-3.5 h-3.5" />
          </button>

          {/* Pen button + dropdown studio */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (tool === 'pen') {
                  setPenPopoverOpen((o) => !o);
                } else {
                  setTool('pen');
                  setPenPopoverOpen(true);
                }
                setShapePopoverOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer ${
                tool === 'pen' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-secondary)] hover:bg-white/70'
              }`}
              title="Stylus Pen"
            >
              <PenTool className="w-3.5 h-3.5" />
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/80"
                style={{ backgroundColor: penColor }}
              />
            </button>

            {penPopoverOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] shadow-xl p-3.5 flex flex-col gap-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[var(--ink)]">Pen Studio</span>
                  <button
                    type="button"
                    onClick={() => setPenPopoverOpen(false)}
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <span className="text-[11px] text-[var(--ink-muted)] block mb-1">Pen style</span>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'ballpoint', label: 'Ball' },
                        { id: 'fountain', label: 'Fountain' },
                        { id: 'brush', label: 'Brush' },
                        { id: 'pencil', label: 'Pencil' },
                      ] as const
                    ).map((ps) => (
                      <button
                        key={ps.id}
                        type="button"
                        onClick={() => setPenStyle(ps.id)}
                        className={`py-1 rounded-lg border text-[10.5px] font-medium cursor-pointer ${
                          penStyle === ps.id
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {ps.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-[var(--ink-muted)] block mb-1">Ink color</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PEN_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setPenColor(c)}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          penColor === c ? 'border-[var(--ink)] scale-110' : 'border-white shadow-sm'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <label
                      className="w-6 h-6 rounded-full border border-dashed border-[var(--ink-muted)] flex items-center justify-center text-[11px] font-bold cursor-pointer overflow-hidden"
                      title="Pick any custom color"
                    >
                      +
                      <input
                        type="color"
                        value={penColor}
                        onChange={(e) => setPenColor(e.target.value)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-[var(--ink-muted)] mb-1">
                    <span>Thickness</span>
                    <span className="font-mono">{penSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={1.2}
                    max={12}
                    step={0.5}
                    value={penSize}
                    onChange={(e) => setPenSize(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] text-[var(--ink-muted)]">Handwriting refine</span>
                    <button
                      type="button"
                      onClick={handleTidyHandwriting}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] text-[10.5px] font-medium hover:brightness-95 cursor-pointer"
                      title="Gently straighten and polish existing handwriting on this page"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>Tidy Page</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 0, label: 'Raw' },
                        { id: 1, label: 'Polish' },
                        { id: 2, label: 'Smart' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.label}
                        type="button"
                        onClick={() => setSmoothLevel(mode.id)}
                        className={`py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                          smoothLevel === mode.id
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-[var(--ink-muted)] mt-1 leading-snug">
                    {smoothLevel === 2
                      ? 'Smooth live writing — gently polishes & straightens your own handwriting when you pause.'
                      : smoothLevel === 1
                        ? 'Cleans light finger wobble on lift while keeping your corners crisp.'
                        : 'Pure raw strokes with no automatic adjustments.'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Highlighter button + dropdown studio */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (tool === 'highlighter') {
                  setHlPopoverOpen((o) => !o);
                } else {
                  setTool('highlighter');
                  setHlPopoverOpen(true);
                }
                setPenPopoverOpen(false);
                setShapePopoverOpen(false);
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer ${
                tool === 'highlighter' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-secondary)] hover:bg-white/70'
              }`}
              title="Highlighter Studio"
            >
              <Highlighter className="w-3.5 h-3.5" />
              <span
                className="w-2.5 h-2.5 rounded-full border border-white/80"
                style={{ backgroundColor: highlighterColor }}
              />
            </button>

            {hlPopoverOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-64 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] shadow-xl p-3.5 flex flex-col gap-3 z-50">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[var(--ink)]">Highlighter</span>
                  <button
                    type="button"
                    onClick={() => setHlPopoverOpen(false)}
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'chisel', label: 'Chisel' },
                      { id: 'rounded', label: 'Soft' },
                      { id: 'straight', label: 'Straight' },
                    ] as const
                  ).map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => setHighlighterStyle(hs.id)}
                      className={`py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        highlighterStyle === hs.id
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                          : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {HIGHLIGHTER_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setHighlighterColor(c)}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        highlighterColor === c ? 'border-[var(--ink)] scale-110' : 'border-white shadow-sm'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <label
                    className="w-6 h-6 rounded-full border border-dashed border-[var(--ink-muted)] flex items-center justify-center text-[11px] font-bold cursor-pointer"
                    title="Custom color"
                  >
                    +
                    <input
                      type="color"
                      value={highlighterColor}
                      onChange={(e) => setHighlighterColor(e.target.value)}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-[var(--ink-muted)] mb-1">
                    <span>Width</span>
                    <span className="font-mono">{highlighterSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={2.5}
                    max={9}
                    step={0.5}
                    value={highlighterSize}
                    onChange={(e) => setHighlighterSize(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-[var(--ink-muted)] mb-1">
                    <span>Opacity</span>
                    <span className="font-mono">{Math.round(highlighterOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={0.65}
                    step={0.05}
                    value={highlighterOpacity}
                    onChange={(e) => setHighlighterOpacity(Number(e.target.value))}
                    className="w-full accent-[var(--accent)]"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setTool('eraser');
              setPenPopoverOpen(false);
              setHlPopoverOpen(false);
              setShapePopoverOpen(false);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer ${
              tool === 'eraser' ? 'bg-[var(--accent)] text-white shadow-sm' : 'text-[var(--ink-secondary)] hover:bg-white/70'
            }`}
            title="Stroke Eraser"
          >
            <Eraser className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={addTextBox}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-white/70 cursor-pointer"
            title="Add movable text box"
          >
            <Type className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={addStickyNote}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-white/70 cursor-pointer"
            title="Add sticky note"
          >
            <StickyNote className="w-3.5 h-3.5" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShapePopoverOpen((s) => !s);
                setPenPopoverOpen(false);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer ${
                shapePopoverOpen ? 'bg-[var(--accent)] text-white' : 'text-[var(--ink-secondary)] hover:bg-white/70'
              }`}
              title="Insert Shape"
            >
              <Shapes className="w-3.5 h-3.5" />
            </button>
            {shapePopoverOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 bg-[var(--paper-card)] border border-[var(--paper-border)] rounded-2xl shadow-xl p-2 flex items-center gap-1.5 z-50">
                {(
                  [
                    { kind: 'rounded', label: 'Pill' },
                    { kind: 'rect', label: 'Box' },
                    { kind: 'circle', label: 'Circle' },
                    { kind: 'arrow', label: 'Arrow' },
                  ] as const
                ).map((sh) => (
                  <button
                    key={sh.kind}
                    type="button"
                    onClick={() => addShape(sh.kind)}
                    className="px-2.5 py-1.5 rounded-xl bg-[var(--paper-bg)] hover:bg-[var(--accent-soft)] text-[11.5px] font-medium text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-white/70 cursor-pointer"
            title="Insert photo from laptop"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
          </label>

          {onReauth && (
            <button
              type="button"
              onClick={() => setDrivePickerOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-white/70 cursor-pointer"
              title="Insert photo from Google Drive (iPhone uploads)"
              aria-label="Insert photo from Google Drive"
            >
              <Cloud className="w-3.5 h-3.5 text-[var(--accent)]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleDrawer('media')}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer ${
              drawerTab === 'media' ? 'bg-[var(--accent-soft)] text-[var(--accent)]' : 'text-[var(--ink-secondary)] hover:bg-white/70'
            }`}
            title="Stickers"
          >
            <Sticker className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Single/Spread view, Bookmark, +Page, Paper, Timer, Focus Expand */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              const next = spreadMode === 'single' ? 'spread' : 'single';
              setSpreadMode(next);
              if (next === 'spread') {
                onToggleFocusMode(true);
              }
            }}
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11.5px] font-medium cursor-pointer ${
              spreadMode === 'spread'
                ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            }`}
            title="Toggle Single Page / Full-Width 2-Page Spread"
          >
            {spreadMode === 'single' ? <FileText className="w-3.5 h-3.5" /> : <BookOpen className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{spreadMode === 'single' ? '1 Page' : '2 Pages'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdatePage(activeBook.id, activePage.id, { bookmarked: !activePage.bookmarked })
            }
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              activePage.bookmarked ? 'bg-[#fae8b9] text-[#9a6b13]' : 'hover:bg-[var(--paper-bg)] text-[var(--ink-secondary)]'
            }`}
            title="Bookmark page"
          >
            <Bookmark className="w-4 h-4" fill={activePage.bookmarked ? 'currentColor' : 'none'} />
          </button>

          <button
            type="button"
            onClick={() => {
              setNewPageLayout(activeBook.defaultLayout);
              setNewPagePaper(activeBook.defaultPaper);
              setNewPageTint(activeBook.defaultTint);
              setNewPageTitle(`Page ${activeBook.pages.length + 1}`);
              setNewPageTab(`Page ${activeBook.pages.length + 1}`);
              setNewPageOpen(true);
            }}
            className="w-8 h-8 rounded-lg hover:bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center cursor-pointer"
            title="New page"
          >
            <FilePlus2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('paper')}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              drawerTab === 'paper' ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--paper-bg)] text-[var(--ink-secondary)]'
            }`}
            title="Paper templates & tint"
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => toggleDrawer('timer')}
            className={`hidden sm:flex w-8 h-8 rounded-lg items-center justify-center cursor-pointer ${
              drawerTab === 'timer' || timerRunning
                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'hover:bg-[var(--paper-bg)] text-[var(--ink-secondary)]'
            }`}
            title="Pomodoro timer"
          >
            <Timer className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleFocusMode(!focusMode)}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
              focusMode ? 'bg-[var(--accent)] text-white' : 'hover:bg-[var(--paper-bg)] text-[var(--ink-secondary)]'
            }`}
            title={focusMode ? 'Show planner sidebar' : 'Full-width focus mode'}
            aria-label="Toggle focus mode"
          >
            {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* MAIN WIDE CANVAS AREA (zero squeezed triple rails!) */}
      <div className="relative flex-1 min-h-0 overflow-auto flex justify-center items-start p-2 sm:p-3 lg:px-4 lg:py-2 pl-9 sm:pl-11">
        {/* SIDEWAYS PAGES OVERVIEW INDEX TAB (always reachable on the side!) */}
        <button
          type="button"
          onClick={() => setOverviewOpen(true)}
          className="fixed left-1 sm:left-2 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-1.5 py-3 px-1.5 rounded-r-xl bg-[var(--paper-card)] hover:bg-[var(--accent-soft)] border border-l-0 border-[var(--paper-border)] shadow-lg text-[var(--ink-secondary)] hover:text-[var(--accent)] cursor-pointer transition-colors"
          title="Open visual overview of all pages, marks & review captions"
          aria-label="Open pages overview"
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          <span
            className="text-[10.5px] font-semibold tracking-wider uppercase"
            style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
          >
            Overview
          </span>
          {bookmarkedPages.length > 0 && (
            <span className="min-w-[16px] h-4 px-1 rounded-full bg-[#e3aa2b] text-white text-[9.5px] font-bold flex items-center justify-center">
              {bookmarkedPages.length}
            </span>
          )}
        </button>

        {/* FLOATING OVERLAY DRAWER (never squeezes the page width!) */}
        {drawerTab && (
          <aside className="fixed sm:absolute top-3 left-3 bottom-3 w-64 sm:w-72 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] shadow-2xl p-4 flex flex-col gap-3 overflow-y-auto z-40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 bg-[var(--paper-bg)] rounded-xl p-1 border border-[var(--paper-border)]">
                {(
                  [
                    { id: 'pages', icon: LayoutGrid },
                    { id: 'bookmarks', icon: Bookmark },
                    { id: 'media', icon: Sticker },
                    { id: 'paper', icon: Palette },
                    { id: 'search', icon: Search },
                    { id: 'timer', icon: Timer },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDrawerTab(t.id)}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer ${
                        drawerTab === t.id ? 'bg-[var(--accent)] text-white' : 'text-[var(--ink-secondary)] hover:bg-white'
                      }`}
                      title={t.id}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setDrawerTab(null)}
                className="w-7 h-7 rounded-lg hover:bg-[var(--paper-bg)] flex items-center justify-center text-[var(--ink-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {drawerTab === 'pages' && (
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="font-display text-[15px] font-semibold">Pages ({activeBook.pages.length})</h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerTab(null);
                        setOverviewOpen(true);
                      }}
                      className="px-2 py-1 rounded-lg border border-[var(--paper-border)] bg-[var(--paper-bg)] text-[11px] font-medium cursor-pointer hover:bg-white"
                      title="Open full visual overview grid"
                    >
                      Overview
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPageLayout(activeBook.defaultLayout);
                        setNewPagePaper(activeBook.defaultPaper);
                        setNewPageTint(activeBook.defaultTint);
                        setNewPageTitle(`Page ${activeBook.pages.length + 1}`);
                        setNewPageTab(`Page ${activeBook.pages.length + 1}`);
                        setNewPageOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-white text-[11.5px] font-medium cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add
                    </button>
                  </div>
                </div>
                {activeBook.pages.map((pg, idx) => (
                  <div
                    key={pg.id}
                    onClick={() => onSelectPage(pg.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && onSelectPage(pg.id)}
                    className={`rounded-xl border p-2 cursor-pointer flex flex-col gap-1.5 ${
                      pg.bookmarked
                        ? 'border-[#dfb048] bg-[#fdf7e4]/60'
                        : pg.id === activePage.id
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/45'
                          : 'border-[var(--paper-border)] bg-[var(--paper-bg)] hover:bg-white'
                    }`}
                  >
                    <PageThumbnail page={pg} fallbackTint={activeBook.defaultTint} compact />
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-medium text-[var(--ink)] truncate">
                        {idx + 1}. {pg.title}
                      </span>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdatePage(activeBook.id, pg.id, { bookmarked: !pg.bookmarked });
                          }}
                          className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${
                            pg.bookmarked ? 'text-[#d3961a]' : 'text-[var(--ink-muted)] hover:bg-white'
                          }`}
                          title={pg.bookmarked ? 'Unmark page' : 'Mark page for review'}
                        >
                          <Bookmark className="w-3 h-3" fill={pg.bookmarked ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicatePage(activeBook.id, pg.id);
                          }}
                          className="w-6 h-6 rounded hover:bg-white flex items-center justify-center text-[var(--ink-muted)] cursor-pointer"
                          title="Duplicate"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        {activeBook.pages.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectPage(pg.id);
                              setConfirmDeletePage(true);
                            }}
                            className="w-6 h-6 rounded hover:bg-[#f8eae6] flex items-center justify-center text-[#9b4b3d] cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    {(pg.reviewCaption ?? '').trim() && (
                      <p className="text-[10.5px] leading-snug text-[#735412] bg-[#faeec2]/75 rounded-lg px-2 py-1">
                        {pg.reviewCaption}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {drawerTab === 'bookmarks' && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[15px] font-semibold">Marked Pages</h3>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab(null);
                      setOverviewOpen(true);
                    }}
                    className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    Expand
                  </button>
                </div>
                {bookmarkedPages.length === 0 ? (
                  <p className="text-[12.5px] text-[var(--ink-muted)]">No marked pages yet.</p>
                ) : (
                  bookmarkedPages.map((pg) => (
                    <button
                      key={pg.id}
                      type="button"
                      onClick={() => onSelectPage(pg.id)}
                      className="text-left rounded-xl border border-[#e3c373] bg-[#fdf7e4]/80 p-2.5 cursor-pointer flex flex-col gap-1"
                    >
                      <div className="flex items-center gap-1.5">
                        <Bookmark className="w-3.5 h-3.5 text-[#b3821c]" fill="currentColor" />
                        <span className="text-[12.5px] font-medium truncate">{pg.title}</span>
                      </div>
                      {(pg.reviewCaption ?? '').trim() && (
                        <p className="text-[11px] text-[#6d4f10] leading-snug">{pg.reviewCaption}</p>
                      )}
                      <span className="text-[10.5px] text-[var(--ink-muted)]">{pg.date}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            {drawerTab === 'media' && (
              <div className="flex flex-col gap-4">
                <h3 className="font-display text-[15px] font-semibold">Stickers & Photos</h3>
                <label className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-white text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer">
                  <ImagePlus className="w-4 h-4" />
                  <span>Insert photo from laptop</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {onReauth && (
                  <button
                    type="button"
                    onClick={() => setDrivePickerOpen(true)}
                    className="w-full py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)] text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:border-[var(--accent)]/60"
                  >
                    <Cloud className="w-4 h-4 text-[var(--accent)]" />
                    <span>From Google Drive (iPhone)</span>
                  </button>
                )}

                <div className="grid grid-cols-4 gap-1.5">
                  {STICKER_OPTIONS.map((opt) => (
                    <button
                      key={opt.kind}
                      type="button"
                      onClick={() => addSticker(opt.kind, undefined, opt.label)}
                      className="aspect-square rounded-xl bg-[var(--paper-bg)] hover:bg-[var(--accent-soft)] border border-[var(--paper-border)] flex items-center justify-center cursor-pointer"
                      title={opt.label}
                    >
                      <StickerGlyph kind={opt.kind} className="w-7 h-7" />
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-[var(--paper-border)] flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold">My Sticker Pack</span>
                    <input
                      type="text"
                      value={stickerPackName}
                      onChange={(e) => setStickerPackName(e.target.value)}
                      className="w-24 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2 py-0.5 text-[11px]"
                    />
                  </div>
                  <label className="py-1.5 rounded-xl border border-dashed border-[var(--paper-border)] text-[12px] text-[var(--ink-secondary)] flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload sticker</span>
                    <input type="file" accept="image/*" onChange={handleStickerPackUpload} className="hidden" />
                  </label>
                  {customStickers.length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {customStickers.map((cs) => (
                        <div key={cs.id} className="relative group">
                          <button
                            type="button"
                            onClick={() => addSticker(undefined, cs.imageUrl, cs.label)}
                            className="w-full aspect-square rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-1 flex items-center justify-center cursor-pointer"
                          >
                            <img src={cs.imageUrl} alt={cs.label} className="w-full h-full object-contain" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCustomSticker(cs.id)}
                            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#3d3225] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {drawerTab === 'paper' && (
              <div className="flex flex-col gap-4">
                <h3 className="font-display text-[15px] font-semibold">Paper & Template</h3>
                <div>
                  <span className="text-[11.5px] font-semibold text-[var(--ink-secondary)] block mb-1.5">Layout</span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {LAYOUTS.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => {
                          onUpdatePage(activeBook.id, activePage.id, { layout: l.id });
                          if (l.id === 'planner') setSpreadMode('spread');
                        }}
                        className={`text-left px-3 py-2 rounded-xl border cursor-pointer ${
                          activePage.layout === l.id
                            ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)]'
                        }`}
                      >
                        <div className="text-[12.5px] font-medium">{l.label}</div>
                        <div className="text-[10.5px] text-[var(--ink-muted)]">{l.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11.5px] font-semibold text-[var(--ink-secondary)] block mb-1.5">Paper ruling</span>
                  <div className="flex flex-wrap gap-1.5">
                    {PAPERS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onUpdatePage(activeBook.id, activePage.id, { paperStyle: p.id })}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium cursor-pointer ${
                          activePage.paperStyle === p.id
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="text-[11.5px] font-semibold text-[var(--ink-secondary)] block mb-1.5">Page color tint</span>
                  <div className="flex flex-wrap gap-2">
                    {PAGE_TINTS.map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onUpdatePage(activeBook.id, activePage.id, { pageTint: pt.id })}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                          (activePage.pageTint ?? activeBook.defaultTint) === pt.id
                            ? 'border-[var(--accent)] scale-110'
                            : 'border-[#c8bfb0]'
                        }`}
                        style={{ backgroundColor: pt.hex }}
                        title={pt.label}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--paper-border)] flex gap-2">
                  <button
                    type="button"
                    onClick={handleExportPage}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[12px] font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[12px] font-medium cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (activePage.inkStrokes.length > 0) {
                      setRedoByPage((m) => ({
                        ...m,
                        [activePage.id]: [...(m[activePage.id] ?? []), activePage.inkStrokes],
                      }));
                      onUpdatePage(activeBook.id, activePage.id, { inkStrokes: [] });
                      onNotify('Cleared ink (tap Undo to restore).');
                    }
                  }}
                  className="py-2 rounded-xl border border-[#dfb8ae] bg-[#f8eae6] text-[#8d4234] text-[12px] font-medium cursor-pointer"
                >
                  Clear ink strokes
                </button>
              </div>
            )}

            {drawerTab === 'search' && (
              <div className="flex flex-col gap-2.5">
                <h3 className="font-display text-[15px] font-semibold">Search Notebook</h3>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find words across pages…"
                  className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px]"
                />
                {searchMatches.map((pg) => (
                  <button
                    key={pg.id}
                    type="button"
                    onClick={() => onSelectPage(pg.id)}
                    className="text-left rounded-xl border border-[var(--paper-border)] bg-[var(--paper-bg)] p-2.5 cursor-pointer"
                  >
                    <p className="text-[12.5px] font-medium truncate">{pg.title}</p>
                    <p className="text-[11px] text-[var(--ink-muted)] truncate">{pg.leftBody || pg.date}</p>
                  </button>
                ))}
              </div>
            )}

            {drawerTab === 'timer' && (
              <div className="flex flex-col items-center gap-3">
                <h3 className="font-display text-[15px] font-semibold self-start">Focus Timer</h3>
                <div className="grid grid-cols-2 gap-1.5 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerMode('focus');
                      setTimerSeconds(25 * 60);
                    }}
                    className={`py-1.5 rounded-lg border text-[12px] font-medium cursor-pointer ${
                      timerMode === 'focus'
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--paper-bg)] border-[var(--paper-border)]'
                    }`}
                  >
                    25m Focus
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerMode('break');
                      setTimerSeconds(5 * 60);
                    }}
                    className={`py-1.5 rounded-lg border text-[12px] font-medium cursor-pointer ${
                      timerMode === 'break'
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--paper-bg)] border-[var(--paper-border)]'
                    }`}
                  >
                    5m Break
                  </button>
                </div>
                <div className="w-36 h-36 rounded-full border-[6px] border-[var(--accent-soft)] bg-[var(--paper-bg)] flex flex-col items-center justify-center">
                  <span className="font-mono text-3xl font-semibold tabular-nums">{formatTimer(timerSeconds)}</span>
                  <span className="text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">{timerMode}</span>
                </div>
                <div className="flex gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
                  >
                    {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{timerRunning ? 'Pause' : 'Start'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(timerMode === 'focus' ? 25 * 60 : 5 * 60);
                    }}
                    className="w-10 rounded-xl border border-[var(--paper-border)] bg-[var(--paper-bg)] flex items-center justify-center cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* DYNAMIC-SIZE BROAD 2-PAGE SPREAD OR SINGLE-PAGE SHEET */}
        <div
          className="w-full transition-transform duration-150 origin-top"
          style={{
            maxWidth: `${resolvedSize.maxWidthPx}px`,
            transform: `scale(${zoom / 100})`,
            ['--page-tint' as string]: tintMeta.hex,
          }}
        >
          {/* Minimal page caption strip + inline Mark/Review caption above sheet */}
          <div className="flex flex-col gap-1.5 mb-1.5 px-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="text-[11px] font-mono text-[var(--ink-muted)] shrink-0">
                  {pageIdx + 1}/{activeBook.pages.length}
                </span>
                <input
                  type="text"
                  value={activePage.title}
                  onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { title: e.target.value })}
                  className="font-display text-[19px] font-semibold text-[var(--ink)] bg-transparent border-b border-transparent focus:border-[var(--accent)] px-1 min-w-0 flex-1 max-w-[380px]"
                />
              </div>

              <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--ink-muted)]">
                <span className="hidden lg:inline px-2 py-1 rounded-lg bg-[var(--paper-card)] border border-[var(--paper-border)] text-[10.5px]">
                  {resolvedSize.label}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePage(activeBook.id, activePage.id, { bookmarked: !activePage.bookmarked })
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border font-medium cursor-pointer ${
                    activePage.bookmarked
                      ? 'bg-[#e3aa2b] border-[#d39a1c] text-white'
                      : 'bg-[var(--paper-card)] border-[var(--paper-border)] text-[var(--ink-secondary)] hover:bg-white'
                  }`}
                  title="Mark page for review in Overview"
                >
                  <Bookmark className="w-3 h-3" fill={activePage.bookmarked ? 'currentColor' : 'none'} />
                  <span>{activePage.bookmarked ? 'Marked' : 'Mark'}</span>
                </button>
                <input
                  type="date"
                  value={activePage.date}
                  onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { date: e.target.value })}
                  className="bg-[var(--paper-card)] border border-[var(--paper-border)] rounded-lg px-2 py-1"
                />
                <button
                  type="button"
                  onClick={() => openEditBookModal(activeBook)}
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--paper-card)] border border-[var(--paper-border)] hover:bg-white cursor-pointer"
                  title="Edit cover, size & page style"
                >
                  <EmblemGlyph emblem={activeBook.coverEmblem} className="w-3.5 h-3.5" />
                  <span>Cover & Size</span>
                </button>
              </div>
            </div>

            {(activePage.bookmarked || (activePage.reviewCaption ?? '').trim().length > 0) && (
              <div className="flex items-center gap-2 bg-[#fdf6dc] border border-[#e5c573] rounded-xl px-3 py-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#c78d16] shrink-0" fill="currentColor" />
                <input
                  type="text"
                  value={activePage.reviewCaption ?? ''}
                  onChange={(e) =>
                    onUpdatePage(activeBook.id, activePage.id, { reviewCaption: e.target.value })
                  }
                  placeholder="Write a review caption shown under this page in Overview (e.g. review these questions again)…"
                  className="flex-1 bg-transparent text-[12px] text-[#5e4410] placeholder:text-[#9c7f3b] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Physical stacked pad edge below sheet */}
          <div className="relative pb-2.5 pr-2">
            <div
              className="absolute inset-x-2 bottom-0 top-2 rounded-2xl bg-[#efe9dc] border border-[#d2c8b6] shadow-[0_22px_48px_-18px_rgba(38,28,16,0.34)]"
              aria-hidden="true"
            />
            <div
              ref={canvasRef}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerLeave={handleCanvasPointerUp}
              onClick={() => {
                setSelectedTextBoxId(null);
                setPenPopoverOpen(false);
                setHlPopoverOpen(false);
                setShapePopoverOpen(false);
              }}
              className={`relative z-10 rounded-2xl border border-[#d4cab7] overflow-hidden ${
                spreadMode === 'spread'
                  ? 'grid grid-cols-1 md:grid-cols-[1fr_auto_1fr]'
                  : 'flex flex-col'
              }`}
              style={{ minHeight: `${resolvedSize.minHeightPx}px` }}
            >
              {/* PRIMARY PAGE */}
              <div className={`${surfaceClass} ${spreadMode === 'spread' ? 'notebook-page-left' : ''} p-4 sm:p-6 flex flex-col gap-3 flex-1 relative min-w-0 min-h-[600px] md:min-h-0 overflow-hidden`}>
                <input
                  type="text"
                  value={activePage.leftTitle}
                  onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { leftTitle: e.target.value })}
                  className={`font-display text-[20px] sm:text-[21px] font-semibold bg-transparent border-b border-black/15 pb-1 shrink-0 ${paperInkClass}`}
                />

                {activePage.layout === 'cornell' ? (
                  <div className="flex flex-col gap-3 flex-1 min-h-0">
                    <div
                      className={`grid grid-cols-[26%_1px_1fr] gap-3 flex-1 ${
                        spreadMode === 'spread' ? 'min-h-[630px] lg:min-h-[760px]' : 'min-h-[540px] lg:min-h-[670px]'
                      }`}
                    >
                      <div className="flex flex-col gap-1 min-h-0">
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] opacity-60 shrink-0">
                          Questions / Cues
                        </span>
                        <textarea
                          value={activePage.cueNotes ?? ''}
                          onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { cueNotes: e.target.value })}
                          placeholder="Key questions, keywords, doubts…"
                          className={`w-full flex-1 min-h-0 resize-none text-[13.5px] overflow-y-auto ${writingClass} ${paperInkClass}`}
                        />
                      </div>

                      {/* Crisp Cornell vertical divider line */}
                      <div className={`w-px self-stretch ${isDarkPaper ? 'bg-white/25' : 'bg-[#b7857e]/65'}`} aria-hidden="true" />

                      <div className="flex flex-col gap-1 min-h-0">
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] opacity-60 shrink-0">
                          Main Lecture Notes
                        </span>
                        <textarea
                          value={activePage.leftBody}
                          onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { leftBody: e.target.value })}
                          placeholder="Write detailed lecture notes, derivations & examples…"
                          className={`w-full flex-1 min-h-0 resize-none text-[15px] overflow-y-auto ${writingClass} ${paperInkClass}`}
                        />
                      </div>
                    </div>

                    {/* Summary takeaway box under horizontal rule */}
                    {spreadMode === 'single' && (
                      <div className={`border-t-2 pt-2.5 flex flex-col gap-1 shrink-0 ${isDarkPaper ? 'border-white/25' : 'border-[#b7857e]/55'}`}>
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] opacity-70">
                          Summary Takeaway
                        </span>
                        <textarea
                          value={activePage.summaryNotes ?? ''}
                          onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { summaryNotes: e.target.value })}
                          placeholder="Summarize the key takeaway in 2–3 lines for quick exam revision…"
                          className={`w-full h-24 resize-none rounded-xl border border-black/10 bg-black/[0.03] p-2.5 text-[13.5px] ${paperInkClass}`}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <textarea
                    value={activePage.leftBody}
                    onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { leftBody: e.target.value })}
                    placeholder="Write freely, click Pen to handwrite smoothly, or drop sticky notes, question screenshots, text boxes & shapes anywhere…"
                    className={`w-full flex-1 min-h-[630px] lg:min-h-[760px] resize-none text-[15px] overflow-y-auto ${writingClass} ${paperInkClass}`}
                  />
                )}

                {activePage.layout === 'planner' && (
                  <div className="border-t border-black/10 pt-3 flex flex-col gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider opacity-65">Checklist</span>
                    {activePage.leftChecklist.map((item) => (
                      <div key={item.id} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePage(activeBook.id, activePage.id, {
                              leftChecklist: activePage.leftChecklist.map((c) =>
                                c.id === item.id ? { ...c, done: !c.done } : c
                              ),
                            })
                          }
                          className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                            item.done ? 'bg-[var(--accent)] border-[var(--accent)] text-white' : 'border-current/40 bg-white/70'
                          }`}
                        >
                          {item.done && <Check className="w-3 h-3" />}
                        </button>
                        <span className={`text-[13.5px] flex-1 ${item.done ? 'line-through opacity-55' : ''}`}>{item.text}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePage(activeBook.id, activePage.id, {
                              leftChecklist: activePage.leftChecklist.filter((c) => c.id !== item.id),
                            })
                          }
                          className="opacity-50 hover:opacity-100 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <div className="flex gap-2 mt-1">
                      <input
                        type="text"
                        value={newTaskText}
                        onChange={(e) => setNewTaskText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newTaskText.trim()) {
                            onUpdatePage(activeBook.id, activePage.id, {
                              leftChecklist: [...activePage.leftChecklist, { id: makeId('cl'), text: newTaskText.trim(), done: false }],
                            });
                            setNewTaskText('');
                          }
                        }}
                        placeholder="Add task…"
                        className="flex-1 rounded-lg bg-white/60 border border-black/10 px-3 py-1.5 text-[12.5px] text-[#2d251d]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!newTaskText.trim()) return;
                          onUpdatePage(activeBook.id, activePage.id, {
                            leftChecklist: [...activePage.leftChecklist, { id: makeId('cl'), text: newTaskText.trim(), done: false }],
                          });
                          setNewTaskText('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-[12px] cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* SECOND PAGE (ONLY IN 2-PAGE SPREAD MODE) */}
              {spreadMode === 'spread' && (
                <>
                  <SpiralSpine rings={resolvedSize.spiralRings} variant="center-gutter" className="hidden md:flex py-6 shrink-0" />
                  <div className={`${surfaceClass} notebook-page-right p-4 sm:p-6 flex flex-col gap-3 flex-1 relative min-w-0 min-h-[600px] md:min-h-0 overflow-hidden`}>
                    <input
                      type="text"
                      value={activePage.rightTitle}
                      onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { rightTitle: e.target.value })}
                      className={`font-display text-[20px] sm:text-[21px] font-semibold bg-transparent border-b border-black/15 pb-1 shrink-0 ${paperInkClass}`}
                    />
                    <textarea
                      value={activePage.rightBody}
                      onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { rightBody: e.target.value })}
                      placeholder="Continued notes, step-by-step solutions, diagrams, sticky notes, or reflections…"
                      className={`w-full flex-1 resize-none text-[15px] overflow-y-auto ${
                        activePage.layout === 'cornell'
                          ? 'min-h-[550px] lg:min-h-[670px]'
                          : 'min-h-[630px] lg:min-h-[760px]'
                      } ${writingClass} ${paperInkClass}`}
                    />

                    {/* Summary takeaway panel on the right page in 2-page Cornell spread */}
                    {activePage.layout === 'cornell' && (
                      <div className={`border-t-2 pt-2.5 flex flex-col gap-1 shrink-0 ${isDarkPaper ? 'border-white/25' : 'border-[#b7857e]/55'}`}>
                        <span className="text-[10.5px] font-semibold uppercase tracking-[0.14em] opacity-70">
                          Summary Takeaway
                        </span>
                        <textarea
                          value={activePage.summaryNotes ?? ''}
                          onChange={(e) => onUpdatePage(activeBook.id, activePage.id, { summaryNotes: e.target.value })}
                          placeholder="Wrap up the main takeaway from both pages in 2–3 clear lines…"
                          className={`w-full h-24 resize-none rounded-xl border border-black/10 bg-black/[0.03] p-2.5 text-[13.5px] ${paperInkClass}`}
                        />
                      </div>
                    )}
                    {activePage.layout === 'planner' && (
                      <div className="border-t border-black/10 pt-3 flex flex-col gap-1.5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider opacity-65">Time Schedule</span>
                        {activePage.rightSchedule.map((slot) => (
                          <div key={slot.id} className="flex items-center gap-2 text-[13px]">
                            <span className="font-mono text-[11.5px] text-[var(--accent)] w-12 shrink-0">{slot.time}</span>
                            <span className="flex-1">{slot.text}</span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdatePage(activeBook.id, activePage.id, {
                                  rightSchedule: activePage.rightSchedule.filter((s) => s.id !== slot.id),
                                })
                              }
                              className="opacity-50 hover:opacity-100 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                        <div className="flex gap-1.5 mt-1">
                          <input
                            type="text"
                            value={newSlotTime}
                            onChange={(e) => setNewSlotTime(e.target.value)}
                            className="w-16 rounded-lg bg-white/60 border border-black/10 px-2 py-1 text-[11.5px] font-mono text-[#2d251d]"
                          />
                          <input
                            type="text"
                            value={newSlotText}
                            onChange={(e) => setNewSlotText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && newSlotText.trim()) {
                                onUpdatePage(activeBook.id, activePage.id, {
                                  rightSchedule: [...activePage.rightSchedule, { id: makeId('ts'), time: newSlotTime || '09:00', text: newSlotText.trim() }],
                                });
                                setNewSlotText('');
                              }
                            }}
                            placeholder="Study block…"
                            className="flex-1 rounded-lg bg-white/60 border border-black/10 px-2.5 py-1 text-[12px] text-[#2d251d]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newSlotText.trim()) return;
                              onUpdatePage(activeBook.id, activePage.id, {
                                rightSchedule: [...activePage.rightSchedule, { id: makeId('ts'), time: newSlotTime || '09:00', text: newSlotText.trim() }],
                              });
                              setNewSlotText('');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-white text-[12px] cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* ====== MOVABLE KILONOTES TEXT BOXES ====== */}
              {(activePage.textBoxes ?? []).map((tb) => {
                const isSelected = selectedTextBoxId === tb.id && !isDrawing;
                return (
                  <div
                    key={tb.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTextBoxId(tb.id);
                    }}
                    style={{
                      left: `${tb.x}%`,
                      top: `${tb.y}%`,
                      width: `${tb.w}%`,
                      backgroundColor: tb.bgColor,
                    }}
                    className={`group absolute z-22 rounded-xl transition-shadow ${
                      isSelected ? 'ring-2 ring-[var(--accent)] shadow-lg' : 'hover:ring-1 hover:ring-[var(--accent)]/50'
                    } ${isDrawing ? 'pointer-events-none' : ''}`}
                  >
                    {/* Tiny drag handle strip */}
                    <div
                      onPointerDown={(e) => {
                        if (isDrawing) return;
                        e.stopPropagation();
                        setSelectedTextBoxId(tb.id);
                        dragRef.current = {
                          kind: 'textbox',
                          id: tb.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: tb.x,
                          origY: tb.y,
                          origW: tb.w,
                          origH: 0,
                        };
                      }}
                      className={`h-4 rounded-t-xl cursor-grab active:cursor-grabbing flex items-center justify-between px-2 ${
                        isSelected ? 'bg-[var(--accent)]/15' : 'bg-transparent group-hover:bg-black/5'
                      }`}
                    >
                      <span className="w-6 h-1 rounded-full bg-black/20 mx-auto" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdatePage(activeBook.id, activePage.id, {
                            textBoxes: (activePage.textBoxes ?? []).filter((x) => x.id !== tb.id),
                          });
                        }}
                        className="text-black/50 hover:text-[#9b4b3d] opacity-0 group-hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>

                    <textarea
                      value={tb.text}
                      rows={Math.max(1, tb.text.split('\n').length)}
                      onChange={(e) =>
                        onUpdatePage(activeBook.id, activePage.id, {
                          textBoxes: (activePage.textBoxes ?? []).map((x) =>
                            x.id === tb.id ? { ...x, text: e.target.value } : x
                          ),
                        })
                      }
                      style={{
                        color: tb.color,
                        fontSize: `${tb.fontSize}px`,
                        fontWeight: tb.bold ? 600 : 400,
                      }}
                      className={`w-full resize-none bg-transparent px-3 pb-2 outline-none leading-snug ${
                        tb.fontStyle === 'serif' ? 'font-display' : 'font-sans'
                      }`}
                    />

                    {/* Quick styling toolbar when selected */}
                    {isSelected && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="absolute -top-9 left-0 bg-[var(--paper-card)] border border-[var(--paper-border)] rounded-xl shadow-md px-2 py-1 flex items-center gap-1.5 z-50"
                      >
                        {TEXT_BG_OPTIONS.map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() =>
                              onUpdatePage(activeBook.id, activePage.id, {
                                textBoxes: (activePage.textBoxes ?? []).map((x) =>
                                  x.id === tb.id ? { ...x, bgColor: opt.value } : x
                                ),
                              })
                            }
                            className="w-4 h-4 rounded-full border border-black/20 cursor-pointer"
                            style={{ backgroundColor: opt.value === 'transparent' ? '#ffffff' : opt.value }}
                            title={opt.label}
                          />
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePage(activeBook.id, activePage.id, {
                              textBoxes: (activePage.textBoxes ?? []).map((x) =>
                                x.id === tb.id ? { ...x, bold: !x.bold } : x
                              ),
                            })
                          }
                          className="text-[11px] font-bold px-1.5 rounded hover:bg-[var(--paper-bg)] cursor-pointer"
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePage(activeBook.id, activePage.id, {
                              textBoxes: (activePage.textBoxes ?? []).map((x) =>
                                x.id === tb.id
                                  ? { ...x, fontStyle: x.fontStyle === 'serif' ? 'sans' : 'serif' }
                                  : x
                              ),
                            })
                          }
                          className="text-[11px] px-1.5 rounded hover:bg-[var(--paper-bg)] cursor-pointer"
                        >
                          {tb.fontStyle === 'serif' ? 'Aa' : 'Serif'}
                        </button>
                      </div>
                    )}

                    {/* Resize width handle */}
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        dragRef.current = {
                          kind: 'textbox-resize',
                          id: tb.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: tb.x,
                          origY: tb.y,
                          origW: tb.w,
                          origH: 0,
                        };
                      }}
                      className="absolute bottom-1 right-1 w-3 h-3 rounded-sm bg-black/20 opacity-0 group-hover:opacity-100 cursor-ew-resize"
                    />
                  </div>
                );
              })}

              {/* ====== SHAPES ====== */}
              {(activePage.shapes ?? []).map((sh) => (
                <div
                  key={sh.id}
                  onPointerDown={(e) => {
                    if (isDrawing || (e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).closest('button')) return;
                    e.stopPropagation();
                    dragRef.current = {
                      kind: 'shape',
                      id: sh.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: sh.x,
                      origY: sh.y,
                      origW: sh.w,
                      origH: sh.h,
                    };
                  }}
                  style={{
                    left: `${sh.x}%`,
                    top: `${sh.y}%`,
                    width: `${sh.w}%`,
                    height: `${sh.h}px`,
                    backgroundColor: sh.kind === 'arrow' ? 'transparent' : sh.color,
                  }}
                  className={`group absolute z-15 flex items-center justify-center p-2 border border-black/10 select-none ${
                    isDrawing ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
                  } ${
                    sh.kind === 'circle' || sh.kind === 'rounded'
                      ? 'rounded-full'
                      : sh.kind === 'arrow'
                        ? 'border-0'
                        : 'rounded-xl'
                  }`}
                >
                  {sh.kind === 'arrow' ? (
                    <svg viewBox="0 0 120 30" className="w-full h-full" preserveAspectRatio="none">
                      <line x1="4" y1="15" x2="104" y2="15" stroke="#8c3d52" strokeWidth="3.5" strokeLinecap="round" />
                      <polyline points="92,6 108,15 92,24" fill="none" stroke="#8c3d52" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    <input
                      type="text"
                      value={sh.label ?? ''}
                      onChange={(e) =>
                        onUpdatePage(activeBook.id, activePage.id, {
                          shapes: (activePage.shapes ?? []).map((item) =>
                            item.id === sh.id ? { ...item, label: e.target.value } : item
                          ),
                        })
                      }
                      className="w-full bg-transparent text-center text-[12.5px] font-semibold text-[#3a2e22] outline-none"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePage(activeBook.id, activePage.id, {
                        shapes: (activePage.shapes ?? []).filter((item) => item.id !== sh.id),
                      })
                    }
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#3c3024] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      dragRef.current = {
                        kind: 'shape-resize',
                        id: sh.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: sh.x,
                        origY: sh.y,
                        origW: sh.w,
                        origH: sh.h,
                      };
                    }}
                    className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-sm bg-black/20 opacity-0 group-hover:opacity-100 cursor-nwse-resize"
                  />
                </div>
              ))}

              {/* ====== PHOTOS ====== */}
              {activePage.images.map((im) =>
                isSafeImageUrl(im.url) ? (
                  <div
                    key={im.id}
                    onPointerDown={(e) => {
                      if (isDrawing || (e.target as HTMLElement).closest('button')) return;
                      e.stopPropagation();
                      dragRef.current = {
                        kind: 'image',
                        id: im.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: im.x,
                        origY: im.y,
                        origW: im.width,
                        origH: 0,
                      };
                    }}
                    style={{ left: `${im.x}%`, top: `${im.y}%`, width: `${im.width}%` }}
                    className={`group absolute z-18 bg-white p-1.5 pb-3 rounded-xl shadow-md border border-[#d8cebd] select-none ${
                      isDrawing ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
                    }`}
                  >
                    <img src={im.url} alt={im.caption ?? 'Attachment'} className="w-full rounded-lg pointer-events-none" />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePage(activeBook.id, activePage.id, {
                          images: activePage.images.filter((x) => x.id !== im.id),
                        })
                      }
                      className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#3c3024] text-white flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                      aria-label="Delete photo"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        dragRef.current = {
                          kind: 'image-resize',
                          id: im.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: im.x,
                          origY: im.y,
                          origW: im.width,
                          origH: 0,
                        };
                      }}
                      className="absolute bottom-1 right-1 w-4 h-4 rounded bg-[var(--accent)]/60 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 cursor-ew-resize"
                    />
                  </div>
                ) : null
              )}

              {/* ====== DRAGGABLE STICKY NOTES ====== */}
              {(activePage.stickyNotes ?? []).map((sn) => (
                <div
                  key={sn.id}
                  style={{
                    left: `${sn.x}%`,
                    top: `${sn.y}%`,
                    width: `${sn.w}%`,
                    backgroundColor: sn.color,
                    transform: `rotate(${sn.rotate}deg)`,
                  }}
                  className={`group absolute z-21 rounded-lg border border-black/10 shadow-[0_8px_18px_-6px_rgba(40,30,18,0.28)] flex flex-col overflow-hidden ${
                    isDrawing ? 'pointer-events-none' : ''
                  }`}
                >
                  {/* Translucent top tape drag bar */}
                  <div
                    onPointerDown={(e) => {
                      if (isDrawing || (e.target as HTMLElement).closest('button')) return;
                      e.stopPropagation();
                      dragRef.current = {
                        kind: 'sticky',
                        id: sn.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: sn.x,
                        origY: sn.y,
                        origW: sn.w,
                        origH: 0,
                      };
                    }}
                    className="h-6 bg-black/[0.06] cursor-grab active:cursor-grabbing flex items-center justify-between px-2"
                  >
                    <div className="flex items-center gap-1">
                      {STICKY_COLORS.map((sc) => (
                        <button
                          key={sc.hex}
                          type="button"
                          onClick={() =>
                            onUpdatePage(activeBook.id, activePage.id, {
                              stickyNotes: (activePage.stickyNotes ?? []).map((x) =>
                                x.id === sn.id ? { ...x, color: sc.hex } : x
                              ),
                            })
                          }
                          className="w-2.5 h-2.5 rounded-full border border-black/20 cursor-pointer"
                          style={{ backgroundColor: sc.hex }}
                          title={sc.label}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePage(activeBook.id, activePage.id, {
                          stickyNotes: (activePage.stickyNotes ?? []).filter((x) => x.id !== sn.id),
                        })
                      }
                      className="text-black/55 hover:text-[#8d3a2c] cursor-pointer"
                      aria-label="Delete sticky note"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={sn.title}
                    onChange={(e) =>
                      onUpdatePage(activeBook.id, activePage.id, {
                        stickyNotes: (activePage.stickyNotes ?? []).map((x) =>
                          x.id === sn.id ? { ...x, title: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Title"
                    className="bg-transparent px-3 pt-2 pb-1 text-[12.5px] font-semibold text-[#33291e] outline-none border-b border-black/10"
                  />
                  <textarea
                    value={sn.text}
                    rows={4}
                    onChange={(e) =>
                      onUpdatePage(activeBook.id, activePage.id, {
                        stickyNotes: (activePage.stickyNotes ?? []).map((x) =>
                          x.id === sn.id ? { ...x, text: e.target.value } : x
                        ),
                      })
                    }
                    placeholder="Write a quick reminder…"
                    className="bg-transparent px-3 py-2 text-[12.5px] leading-snug text-[#3a3023] resize-none outline-none"
                  />

                  <div
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      dragRef.current = {
                        kind: 'sticky-resize',
                        id: sn.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: sn.x,
                        origY: sn.y,
                        origW: sn.w,
                        origH: 0,
                      };
                    }}
                    className="absolute bottom-1 right-1 w-3 h-3 rounded-sm bg-black/18 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 cursor-ew-resize"
                    title="Resize sticky note"
                  />
                </div>
              ))}

              {/* ====== STICKERS ====== */}
              {activePage.stickers.map((st) => (
                <div
                  key={st.id}
                  onPointerDown={(e) => {
                    if (isDrawing || (e.target as HTMLElement).closest('button')) return;
                    e.stopPropagation();
                    dragRef.current = {
                      kind: 'sticker',
                      id: st.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: st.x,
                      origY: st.y,
                      origW: 0,
                      origH: 0,
                    };
                  }}
                  style={{
                    left: `${st.x}%`,
                    top: `${st.y}%`,
                    transform: `translate(-50%, -50%) rotate(${st.rotate}deg) scale(${st.scale})`,
                  }}
                  className={`group absolute z-20 select-none ${
                    isDrawing ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'
                  }`}
                >
                  {st.customImageUrl && isSafeImageUrl(st.customImageUrl) ? (
                    <img src={st.customImageUrl} alt={st.label ?? 'Sticker'} className="w-16 h-16 object-contain drop-shadow pointer-events-none" />
                  ) : st.kind ? (
                    <StickerGlyph kind={st.kind} className="w-12 h-12 drop-shadow-sm" />
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      onUpdatePage(activeBook.id, activePage.id, {
                        stickers: activePage.stickers.filter((item) => item.id !== st.id),
                      })
                    }
                    className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#3c3024] text-white flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                    aria-label="Delete sticker"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}

              {/* SMOOTHED STYLUS & FINGER INK CANVAS */}
              <StylusCanvas
                strokes={activePage.inkStrokes}
                onChangeStrokes={handleInkChange}
                active={isDrawing}
                tool={tool === 'highlighter' ? 'highlighter' : tool === 'eraser' ? 'eraser' : 'pen'}
                penStyle={penStyle}
                highlighterStyle={highlighterStyle}
                color={tool === 'highlighter' ? highlighterColor : penColor}
                size={tool === 'highlighter' ? highlighterSize : penSize}
                opacity={tool === 'highlighter' ? highlighterOpacity : undefined}
                smoothLevel={smoothLevel}
              />
            </div>
          </div>

          {/* Quiet floating bottom page & zoom strip */}
          <div className="mt-2 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pageIdx <= 0}
                onClick={() => pageIdx > 0 && onSelectPage(activeBook.pages[pageIdx - 1].id)}
                className="px-3 py-1 rounded-full bg-[var(--paper-card)] border border-[var(--paper-border)] text-[12px] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={pageIdx >= activeBook.pages.length - 1}
                onClick={() =>
                  pageIdx < activeBook.pages.length - 1 && onSelectPage(activeBook.pages[pageIdx + 1].id)
                }
                className="px-3 py-1 rounded-full bg-[var(--paper-card)] border border-[var(--paper-border)] text-[12px] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>

            <div className="flex items-center gap-1.5 bg-[var(--paper-card)] border border-[var(--paper-border)] rounded-full px-2 py-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(75, z - 10))}
                className="p-1 text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Zoom out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[11px] tabular-nums w-9 text-center">{zoom}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(130, z + 10))}
                className="p-1 text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Zoom in"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Add Page Modal */}
      <Modal open={newPageOpen} title="Add New Page" onClose={() => setNewPageOpen(false)} maxWidth="max-w-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAddPage(
              activeBook.id,
              newPageLayout,
              newPagePaper,
              newPageTint,
              newPageTitle.trim() || `Page ${activeBook.pages.length + 1}`,
              newPageTab.trim() || `P${activeBook.pages.length + 1}`
            );
            setNewPageOpen(false);
          }}
          className="flex flex-col gap-3.5"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-medium mb-1">Title</label>
              <input
                type="text"
                value={newPageTitle}
                onChange={(e) => setNewPageTitle(e.target.value)}
                required
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium mb-1">Tab label</label>
              <input
                type="text"
                value={newPageTab}
                onChange={(e) => setNewPageTab(e.target.value)}
                required
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={newPageLayout}
              onChange={(e) => setNewPageLayout(e.target.value as NotebookLayout)}
              className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px]"
            >
              {LAYOUTS.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>
            <select
              value={newPagePaper}
              onChange={(e) => setNewPagePaper(e.target.value as PaperStyle)}
              className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px]"
            >
              {PAPERS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap gap-2">
            {PAGE_TINTS.map((pt) => (
              <button
                key={pt.id}
                type="button"
                onClick={() => setNewPageTint(pt.id)}
                className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                  newPageTint === pt.id ? 'border-[var(--accent)] scale-110' : 'border-[#c8bfb0]'
                }`}
                style={{ backgroundColor: pt.hex }}
                title={pt.label}
              />
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewPageOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer">
              Add page
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit cover, size & page style modal */}
      <Modal open={coverModalOpen} title="Notebook Cover, Size & Style" onClose={() => setCoverModalOpen(false)} maxWidth="max-w-lg">
        <form onSubmit={handleSaveBook} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={nbTitle}
              onChange={(e) => setNbTitle(e.target.value)}
              required
              placeholder="Title"
              className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
            />
            <input
              type="text"
              value={nbSubtitle}
              onChange={(e) => setNbSubtitle(e.target.value)}
              placeholder="Subtitle"
              className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[var(--ink-muted)] mb-1">Notebook size</label>
            <div className="grid grid-cols-3 gap-1.5">
              {NOTEBOOK_SIZE_PRESETS.map((sz) => (
                <button
                  key={sz.id}
                  type="button"
                  onClick={() => {
                    setNbSizePreset(sz.id);
                    if (sz.id !== 'custom') {
                      setNbCustomWidthCm(sz.widthCm);
                      setNbCustomHeightCm(sz.heightCm);
                    }
                  }}
                  className={`rounded-xl border px-2 py-1.5 text-center cursor-pointer ${
                    nbSizePreset === sz.id
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                  }`}
                >
                  <div className="text-[11.5px] font-semibold">{sz.label}</div>
                  <div className="text-[9.5px] opacity-80">{sz.desc}</div>
                </button>
              ))}
            </div>
            {nbSizePreset === 'custom' && (
              <div className="grid grid-cols-2 gap-2 mt-2">
                <input
                  type="number"
                  min={12}
                  max={40}
                  step={0.5}
                  value={nbCustomWidthCm}
                  onChange={(e) => setNbCustomWidthCm(Number(e.target.value))}
                  placeholder="Width (cm)"
                  className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-1.5 text-[12.5px]"
                />
                <input
                  type="number"
                  min={14}
                  max={42}
                  step={0.5}
                  value={nbCustomHeightCm}
                  onChange={(e) => setNbCustomHeightCm(Number(e.target.value))}
                  placeholder="Height (cm)"
                  className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-1.5 text-[12.5px]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {LAYOUTS.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setNbDefaultLayout(l.id)}
                className={`text-left rounded-xl border px-2.5 py-1.5 cursor-pointer ${
                  nbDefaultLayout === l.id
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--ink)]'
                    : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                }`}
              >
                <div className="text-[11.5px] font-semibold">{l.label}</div>
                <div className="text-[10px] opacity-75">{l.desc}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 items-center">
            {COVER_SWATCHES.map((sw) => (
              <button
                key={sw}
                type="button"
                onClick={() => {
                  setNbCoverColor(sw);
                  setNbCoverImageUrl(undefined);
                }}
                className={`w-6.5 h-6.5 rounded-full border-2 cursor-pointer ${
                  !nbCoverImageUrl && nbCoverColor === sw ? 'border-[var(--ink)] scale-110' : 'border-white shadow-sm'
                }`}
                style={{ backgroundColor: sw }}
              />
            ))}
            <label className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11.5px] font-medium cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Photo</span>
              <input type="file" accept="image/*" onChange={handleCoverPhotoUpload} className="hidden" />
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COVER_PATTERNS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setNbCoverPattern(p.id);
                  setNbCoverImageUrl(undefined);
                }}
                className={`px-2.5 py-1 rounded-lg border text-[11.5px] cursor-pointer ${
                  !nbCoverImageUrl && nbCoverPattern === p.id ? 'bg-[var(--accent)] border-[var(--accent)] text-white' : 'bg-[var(--paper-bg)] border-[var(--paper-border)]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCoverModalOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer">
              Save changes
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={confirmDeletePage} title="Delete this page?" onClose={() => setConfirmDeletePage(false)} maxWidth="max-w-sm">
        <p className="text-[13.5px] text-[var(--ink-secondary)] mb-4">This removes the current page, ink, text boxes, and photos.</p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmDeletePage(false)} className="px-3.5 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer">Cancel</button>
          <button
            type="button"
            onClick={() => {
              onDeletePage(activeBook.id, activePage.id);
              setConfirmDeletePage(false);
            }}
            className="px-3.5 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13px] font-medium cursor-pointer"
          >
            Delete page
          </button>
        </div>
      </Modal>

      {/* Full visual pages overview with marks & editable review captions */}
      <PageOverviewModal
        open={overviewOpen}
        onClose={() => setOverviewOpen(false)}
        book={activeBook}
        activePageId={activePage.id}
        onSelectPage={onSelectPage}
        onUpdatePage={(pageId, patch) => onUpdatePage(activeBook.id, pageId, patch)}
        onAddPage={() => {
          setOverviewOpen(false);
          setNewPageLayout(activeBook.defaultLayout);
          setNewPagePaper(activeBook.defaultPaper);
          setNewPageTint(activeBook.defaultTint);
          setNewPageTitle(`Page ${activeBook.pages.length + 1}`);
          setNewPageTab(`Page ${activeBook.pages.length + 1}`);
          setNewPageOpen(true);
        }}
        onDuplicatePage={(pageId) => onDuplicatePage(activeBook.id, pageId)}
        onRequestDeletePage={(pageId) => {
          setOverviewOpen(false);
          onSelectPage(pageId);
          setConfirmDeletePage(true);
        }}
      />

      {onReauth && (
        <DriveBrowserModal
          open={drivePickerOpen}
          onClose={() => setDrivePickerOpen(false)}
          accessToken={accessToken}
          defaultKind="image"
          title="Insert Photo from Google Drive"
          selectLabel="Add to page"
          allowUpload
          onSelectFile={(file) => insertImageFile(file)}
          onAuthExpired={onReauth}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
