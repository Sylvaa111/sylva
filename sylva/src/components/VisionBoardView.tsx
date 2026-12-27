import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  Download,
  ImagePlus,
  LayoutGrid,
  Move,
  Palette,
  Pencil,
  Plus,
  Quote,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  GallerySnapshot,
  VisionBoard,
  VisionBoardItem,
  VisionBoardRatio,
  VisionFrameStyle,
  VisionRibbonPath,
} from '../types';
import { LeafMark, SceneIllustration } from './WoodlandArt';
import { DriveBrowserModal } from './DriveBrowserModal';
import { Modal } from './Modal';
import { compressPhotoForCollage, isSafeImageUrl } from '../utils/image';
import { formatShortDate, getTodayIso, makeId } from '../utils/storage';

interface VisionBoardViewProps {
  boards: VisionBoard[];
  activeBoardId: string;
  snapshots: GallerySnapshot[];
  featuredSnapshotId: string;
  accessToken: string | null;
  onSelectBoard: (id: string) => void;
  onCreateBoard: (board: VisionBoard) => void;
  onUpdateBoard: (id: string, patch: Partial<VisionBoard>) => void;
  onDeleteBoard: (id: string) => void;
  onAddSnapshot: (snap: GallerySnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onPinToHome: (imageUrl: string, title: string) => void;
  onReauth: () => void;
  onNotify: (msg: string) => void;
}

const BOARD_BG_SWATCHES = [
  { color: '#ece7dc', label: 'Warm Cream' },
  { color: '#dceaf0', label: 'Ocean Mist' },
  { color: '#dde6dc', label: 'Sage Paper' },
  { color: '#f3e3e4', label: 'Soft Blush' },
  { color: '#c8a986', label: 'Corkboard' },
  { color: '#1f2833', label: 'Midnight' },
  { color: '#ffffff', label: 'Crisp White' },
];

const QUOTE_PRESET_COLORS = [
  { bg: '#c94a2b', fg: '#fff5e6', label: 'Terracotta' },
  { bg: '#3a4552', fg: '#f5f2ea', label: 'Slate' },
  { bg: '#2b7a8c', fg: '#f4fafc', label: 'Ocean' },
  { bg: '#4e6c45', fg: '#f7f4eb', label: 'Forest' },
  { bg: '#f4efe2', fg: '#23201b', label: 'Cream' },
  { bg: '#e6b856', fg: '#2d2415', label: 'Honey' },
  { bg: '#c26c82', fg: '#fff7f8', label: 'Berry' },
];

const RIBBON_STYLES: { id: VisionRibbonPath; label: string }[] = [
  { id: 's-curve', label: 'S-Curve' },
  { id: 'wave', label: 'Wave' },
  { id: 'arc', label: 'Soft Arc' },
];

const RATIO_META: Record<VisionBoardRatio, { label: string; css: string; w: number; h: number }> = {
  wide: { label: 'Wide (16:9)', css: 'aspect-[16/9]', w: 1600, h: 900 },
  square: { label: 'Square (1:1)', css: 'aspect-square max-w-[760px] mx-auto', w: 1200, h: 1200 },
  tall: { label: 'Tall (3:4)', css: 'aspect-[3/4] max-w-[580px] mx-auto', w: 1080, h: 1440 },
};

function getRibbonPathD(path: VisionRibbonPath, w: number, h: number): string {
  if (path === 'wave') {
    return `M -40 ${h * 0.56} C ${w * 0.18} ${h * 0.25}, ${w * 0.36} ${h * 0.84}, ${w * 0.55} ${h * 0.5} C ${w * 0.72} ${h * 0.18}, ${w * 0.86} ${h * 0.74}, ${w + 40} ${h * 0.42}`;
  }
  if (path === 'arc') {
    return `M -30 ${h * 0.72} Q ${w * 0.5} ${h * 0.12} ${w + 30} ${h * 0.68}`;
  }
  // Signature S-curve inspired by user's collage screenshot
  return `M -30 ${h * 0.44} C ${w * 0.16} ${h * 0.14}, ${w * 0.34} ${h * 0.32}, ${w * 0.48} ${h * 0.48} C ${w * 0.64} ${h * 0.68}, ${w * 0.74} ${h * 0.92}, ${w + 30} ${h * 0.68}`;
}

function autoArrangeItems(items: VisionBoardItem[], ratio: VisionBoardRatio): VisionBoardItem[] {
  const images = items.filter((i) => i.kind === 'image');
  const quotes = items.filter((i) => i.kind === 'quote');
  const count = images.length;

  const cols =
    count <= 2
      ? Math.max(1, count)
      : ratio === 'tall'
        ? count <= 6
          ? 2
          : count <= 15
            ? 3
            : 4
        : ratio === 'square'
          ? count <= 4
            ? 2
            : count <= 9
              ? 3
              : 4
          : count <= 3
            ? count
            : count <= 8
              ? 3
              : count <= 15
                ? 4
                : 5;

  const rows = Math.max(1, Math.ceil(count / cols));
  const baseW = 100 / cols;
  const baseH = 100 / rows;

  const arrangedImages = images.map((img, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const seed = (idx * 37 + 13) % 19;
    const jitterX = (seed - 9) * 0.35;
    const jitterY = (((idx * 23 + 7) % 17) - 8) * 0.4;
    const tilt = (((idx * 19 + 5) % 11) - 5) * 0.55;
    // Slight intentional overlap so the collage feels dense & magazine-like
    const w = Math.min(92, Math.max(14, baseW * 1.12));
    const x = Math.max(-2, Math.min(100 - w + 2, col * baseW - baseW * 0.05 + jitterX));
    const y = Math.max(-2, Math.min(82, row * baseH - baseH * 0.04 + jitterY));
    return {
      ...img,
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      w: Number(w.toFixed(1)),
      rotate: Number(tilt.toFixed(1)),
      z: idx + 1,
    };
  });

  const arrangedQuotes = quotes.map((q, idx) => ({
    ...q,
    x: Number((10 + ((idx * 31) % 58)).toFixed(1)),
    y: Number((16 + ((idx * 29) % 54)).toFixed(1)),
    rotate: idx % 2 === 0 ? -5 : 3.5,
    z: arrangedImages.length + idx + 2,
  }));

  return [...arrangedImages, ...arrangedQuotes];
}

export function VisionBoardView({
  boards,
  activeBoardId,
  snapshots,
  featuredSnapshotId,
  accessToken,
  onSelectBoard,
  onCreateBoard,
  onUpdateBoard,
  onDeleteBoard,
  onDeleteSnapshot,
  onPinToHome,
  onReauth,
  onNotify,
}: VisionBoardViewProps) {
  const [subTab, setSubTab] = useState<'board' | 'snapshots'>('board');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [driveOpen, setDriveOpen] = useState(false);
  const [showRibbonPanel, setShowRibbonPanel] = useState(false);
  const [showStylePanel, setShowStylePanel] = useState(false);
  const [editingBoardTitle, setEditingBoardTitle] = useState(false);
  const [boardTitleDraft, setBoardTitleDraft] = useState('');
  const [newBoardOpen, setNewBoardOpen] = useState(false);
  const [newBoardTitle, setNewBoardTitle] = useState('');
  const [newBoardRatio, setNewBoardRatio] = useState<VisionBoardRatio>('wide');
  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  const [quoteText, setQuoteText] = useState('DOING IT SCARED');
  const [quoteSubtext, setQuoteSubtext] = useState('IS JUST AS BRAVE');
  const [quoteBg, setQuoteBg] = useState('#c94a2b');
  const [quoteFg, setQuoteFg] = useState('#fff5e6');
  const [quoteFont, setQuoteFont] = useState<'sans' | 'serif' | 'bold'>('bold');
  const [confirmDeleteBoard, setConfirmDeleteBoard] = useState(false);
  const [confirmClearBoard, setConfirmClearBoard] = useState(false);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragStateRef = useRef<{
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
  } | null>(null);

  const activeBoard = useMemo(
    () => boards.find((b) => b.id === activeBoardId) ?? boards[0],
    [boards, activeBoardId]
  );

  const selectedItem = useMemo(
    () => activeBoard?.items.find((i) => i.id === selectedId) ?? null,
    [activeBoard, selectedId]
  );

  if (!activeBoard) return null;

  const ratioInfo = RATIO_META[activeBoard.aspectRatio] ?? RATIO_META.wide;
  const maxZ = activeBoard.items.reduce((m, i) => Math.max(m, i.z), 1);

  const updateItem = (itemId: string, patch: Partial<VisionBoardItem>) => {
    onUpdateBoard(activeBoard.id, {
      items: activeBoard.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
      updatedAt: getTodayIso(),
    });
  };

  const removeItem = (itemId: string) => {
    onUpdateBoard(activeBoard.id, {
      items: activeBoard.items.filter((it) => it.id !== itemId),
      updatedAt: getTodayIso(),
    });
    if (selectedId === itemId) setSelectedId(null);
  };

  const addMultipleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      onNotify('Please select image files (JPG, PNG, WebP).');
      return;
    }

    setUploading(true);
    try {
      const existingCount = activeBoard.items.length;
      const newItems: VisionBoardItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const { dataUrl, aspect } = await compressPhotoForCollage(files[i], 760, 0.74);
        const idx = existingCount + i;
        const col = idx % 4;
        const row = Math.floor(idx / 4) % 4;
        const w = activeBoard.aspectRatio === 'tall' ? 36 : 26;
        newItems.push({
          id: makeId('vbi'),
          kind: 'image',
          imageUrl: dataUrl,
          label: files[i].name.replace(/\.[^/.]+$/, '').slice(0, 32) || 'Vision photo',
          x: Math.min(72, Math.max(1, col * 23 + ((idx * 13) % 7) - 2)),
          y: Math.min(74, Math.max(1, row * 22 + ((idx * 11) % 7) - 2)),
          w,
          aspect,
          rotate: (((idx * 17) % 9) - 4) * 1.1,
          z: maxZ + i + 1,
          frameStyle: 'raw',
        });
      }

      const combined = [...activeBoard.items, ...newItems];
      // If user uploads a batch of 3+ photos, neatly auto-arrange images while preserving quotes
      const nextItems =
        files.length >= 3
          ? autoArrangeItems(combined, activeBoard.aspectRatio)
          : combined;

      onUpdateBoard(activeBoard.id, {
        items: nextItems,
        updatedAt: getTodayIso(),
      });
      setSelectedId(newItems[newItems.length - 1]?.id ?? null);
      onNotify(
        files.length === 1
          ? 'Photo added to your vision board!'
          : `${files.length} photos added and arranged!`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not add those photos.');
    } finally {
      setUploading(false);
    }
  };

  const handleCanvasPointerDown = (
    e: React.PointerEvent,
    item: VisionBoardItem,
    mode: 'move' | 'resize'
  ) => {
    if (activeBoard.mode !== 'collage') return;
    e.stopPropagation();
    setSelectedId(item.id);
    if (mode === 'move') {
      updateItem(item.id, { z: maxZ + 1 });
    }
    dragStateRef.current = {
      id: item.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.w,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    const drag = dragStateRef.current;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!drag || !rect || rect.width === 0 || rect.height === 0) return;

    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;

    if (drag.mode === 'move') {
      const nextX = Math.max(-10, Math.min(92, drag.origX + dxPct));
      const nextY = Math.max(-8, Math.min(92, drag.origY + dyPct));
      updateItem(drag.id, {
        x: Number(nextX.toFixed(1)),
        y: Number(nextY.toFixed(1)),
      });
    } else {
      const nextW = Math.max(10, Math.min(96, drag.origW + dxPct));
      updateItem(drag.id, { w: Number(nextW.toFixed(1)) });
    }
  };

  const handleCanvasPointerUp = () => {
    dragStateRef.current = null;
  };

  const openAddQuote = () => {
    setEditingQuoteId(null);
    setQuoteText('DREAM IT. BUILD IT.');
    setQuoteSubtext('ONE DAY AT A TIME');
    setQuoteBg('#c94a2b');
    setQuoteFg('#fff5e6');
    setQuoteFont('bold');
    setQuoteModalOpen(true);
  };

  const openEditQuote = (item: VisionBoardItem) => {
    setEditingQuoteId(item.id);
    setQuoteText(item.text ?? '');
    setQuoteSubtext(item.subtext ?? '');
    setQuoteBg(item.bgColor ?? '#c94a2b');
    setQuoteFg(item.textColor ?? '#fff5e6');
    setQuoteFont(item.fontStyle ?? 'bold');
    setQuoteModalOpen(true);
  };

  const saveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteText.trim()) return;
    if (editingQuoteId) {
      updateItem(editingQuoteId, {
        text: quoteText.trim(),
        subtext: quoteSubtext.trim() || undefined,
        bgColor: quoteBg,
        textColor: quoteFg,
        fontStyle: quoteFont,
      });
      onNotify('Quote card updated.');
    } else {
      const item: VisionBoardItem = {
        id: makeId('vbi-q'),
        kind: 'quote',
        text: quoteText.trim(),
        subtext: quoteSubtext.trim() || undefined,
        x: 34,
        y: 34,
        w: activeBoard.aspectRatio === 'tall' ? 38 : 22,
        rotate: -3,
        z: maxZ + 2,
        frameStyle: 'raw',
        bgColor: quoteBg,
        textColor: quoteFg,
        fontStyle: quoteFont,
      };
      onUpdateBoard(activeBoard.id, {
        items: [...activeBoard.items, item],
        updatedAt: getTodayIso(),
      });
      setSelectedId(item.id);
      onNotify('Quote card added!');
    }
    setQuoteModalOpen(false);
  };

  const handleCreateBoard = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newBoardTitle.trim() || 'New Vision Board';
    const board: VisionBoard = {
      id: makeId('vb'),
      title: clean,
      subtitle: 'Upload your photos to fill this board.',
      mode: 'collage',
      bgColor: '#ece7dc',
      aspectRatio: newBoardRatio,
      ribbonEnabled: true,
      ribbonText: 'TRUST THE PROCESS & KEEP GOING',
      ribbonColor: '#f4f0e4',
      ribbonTextColor: '#1d2420',
      ribbonPath: 's-curve',
      items: [],
      updatedAt: getTodayIso(),
    };
    onCreateBoard(board);
    setNewBoardTitle('');
    setNewBoardOpen(false);
    setSubTab('board');
    onNotify(`Created "${clean}".`);
  };

  const handleExportPng = async () => {
    setExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = ratioInfo.w;
      canvas.height = ratioInfo.h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      ctx.fillStyle = activeBoard.bgColor || '#ece7dc';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        });

      const sorted = [...activeBoard.items].sort((a, b) => a.z - b.z);
      for (const item of sorted) {
        const x = (item.x / 100) * canvas.width;
        const y = (item.y / 100) * canvas.height;
        const w = (item.w / 100) * canvas.width;

        if (item.kind === 'image' && item.imageUrl && isSafeImageUrl(item.imageUrl)) {
          const img = await loadImg(item.imageUrl);
          if (!img) continue;
          const aspect = item.aspect && item.aspect > 0 ? item.aspect : img.width / Math.max(1, img.height);
          const h = w / aspect;
          ctx.save();
          ctx.translate(x + w / 2, y + h / 2);
          ctx.rotate((item.rotate * Math.PI) / 180);

          if (item.frameStyle === 'polaroid') {
            ctx.fillStyle = '#fcfaf4';
            ctx.shadowColor = 'rgba(0,0,0,0.18)';
            ctx.shadowBlur = 18;
            ctx.fillRect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 46);
            ctx.shadowBlur = 0;
          }
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
          ctx.restore();
        } else if (item.kind === 'quote' && item.text) {
          const pad = w * 0.08;
          const h = item.subtext ? w * 0.56 : w * 0.4;
          ctx.save();
          ctx.translate(x + w / 2, y + h / 2);
          ctx.rotate((item.rotate * Math.PI) / 180);
          ctx.fillStyle = item.bgColor || '#c94a2b';
          ctx.shadowColor = 'rgba(0,0,0,0.16)';
          ctx.shadowBlur = 14;
          ctx.fillRect(-w / 2, -h / 2, w, h);
          ctx.shadowBlur = 0;
          ctx.fillStyle = item.textColor || '#fff5e6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          const fontSize = Math.max(16, Math.round(w * 0.11));
          ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
          ctx.fillText(item.text, 0, item.subtext ? -h * 0.12 : 0, w - pad * 2);
          if (item.subtext) {
            ctx.font = `600 ${Math.round(fontSize * 0.68)}px Inter, system-ui, sans-serif`;
            ctx.fillText(item.subtext, 0, h * 0.18, w - pad * 2);
          }
          ctx.restore();
        }
      }

      if (activeBoard.ribbonEnabled && activeBoard.ribbonText.trim()) {
        const pathD = getRibbonPathD(activeBoard.ribbonPath, canvas.width, canvas.height);
        const safeText = activeBoard.ribbonText
          .toUpperCase()
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        const fontSize = Math.round(canvas.width * 0.036);
        const strokeW = Math.round(fontSize * 1.9);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">
          <defs><path id="rpath" d="${pathD}" /></defs>
          <path d="${pathD}" fill="none" stroke="${activeBoard.ribbonColor}" stroke-width="${strokeW}" stroke-linecap="round" />
          <text fill="${activeBoard.ribbonTextColor}" font-family="Inter, Arial, sans-serif" font-weight="800" font-size="${fontSize}" letter-spacing="4">
            <textPath href="#rpath" startOffset="50%" text-anchor="middle" dominant-baseline="central">${safeText}</textPath>
          </text>
        </svg>`;
        const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        const ribbonImg = await loadImg(svgUrl);
        if (ribbonImg) ctx.drawImage(ribbonImg, 0, 0);
      }

      const link = document.createElement('a');
      link.download = `${activeBoard.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'vision-board'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      onNotify('Vision board exported as PNG!');
    } catch {
      onNotify('Could not export PNG — try removing any external image URLs.');
    } finally {
      setExporting(false);
    }
  };

  const addSnapshotToBoard = (snap: GallerySnapshot) => {
    if (!snap.imageUrl) {
      onNotify('Only uploaded photo snapshots can be placed on a collage.');
      return;
    }
    const item: VisionBoardItem = {
      id: makeId('vbi'),
      kind: 'image',
      imageUrl: snap.imageUrl,
      label: snap.title,
      x: 18 + (activeBoard.items.length % 5) * 8,
      y: 14 + (activeBoard.items.length % 4) * 9,
      w: 28,
      aspect: 1.33,
      rotate: (((activeBoard.items.length * 13) % 7) - 3) * 1.4,
      z: maxZ + 1,
      frameStyle: 'polaroid',
    };
    onUpdateBoard(activeBoard.id, {
      items: [...activeBoard.items, item],
      updatedAt: getTodayIso(),
    });
    setSubTab('board');
    setSelectedId(item.id);
    onNotify(`Added "${snap.title}" to ${activeBoard.title}.`);
  };

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-4 min-h-full">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              Vision Board
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Upload as many photos as you like, layer quotes and curved ribbons, and craft your dream collage.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--paper-card)] border border-[var(--paper-border)] p-1 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSubTab('board')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium cursor-pointer transition-colors ${
              subTab === 'board'
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            }`}
          >
            Boards ({boards.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('snapshots')}
            className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium cursor-pointer transition-colors ${
              subTab === 'snapshots'
                ? 'bg-[var(--accent)] text-white'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            }`}
          >
            Saved Snapshots ({snapshots.length})
          </button>
        </div>
      </div>

      {subTab === 'board' ? (
        <>
          {/* Board Switcher Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            {boards.map((b) => {
              const active = b.id === activeBoard.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    onSelectBoard(b.id);
                    setSelectedId(null);
                    setEditingBoardTitle(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl border text-[13px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--paper-card)] border-[var(--accent)] text-[var(--ink)] shadow-xs'
                      : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  {b.title}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setNewBoardOpen(true)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-dashed border-[var(--accent)]/60 text-[12.5px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]/50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New board</span>
            </button>
          </div>

          {/* Primary Studio Toolbar */}
          <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <ImagePlus className="w-4 h-4" />
                <span>{uploading ? 'Adding photos…' : 'Upload Photos'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.length) void addMultipleFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <button
                type="button"
                onClick={() => setDriveOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] hover:border-[var(--accent)]/60 text-[var(--ink)] text-[12.5px] font-medium cursor-pointer whitespace-nowrap"
              >
                <Cloud className="w-4 h-4 text-[var(--accent)]" />
                <span>From Drive</span>
              </button>

              <button
                type="button"
                onClick={openAddQuote}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] hover:border-[var(--accent)]/60 text-[var(--ink)] text-[12.5px] font-medium cursor-pointer whitespace-nowrap"
              >
                <Quote className="w-4 h-4 text-[var(--accent)]" />
                <span>Add Quote</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowRibbonPanel((v) => !v);
                  setShowStylePanel(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12.5px] font-medium cursor-pointer whitespace-nowrap ${
                  showRibbonPanel || activeBoard.ribbonEnabled
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--ink)]'
                    : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                <span>Ribbon Quote</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-0.5">
                <button
                  type="button"
                  onClick={() => onUpdateBoard(activeBoard.id, { mode: 'collage' })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer ${
                    activeBoard.mode === 'collage'
                      ? 'bg-[var(--paper-card)] text-[var(--ink)] shadow-xs'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  <Move className="w-3.5 h-3.5" />
                  <span>Collage</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateBoard(activeBoard.id, { mode: 'masonry' })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer ${
                    activeBoard.mode === 'masonry'
                      ? 'bg-[var(--paper-card)] text-[var(--ink)] shadow-xs'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Tight Grid</span>
                </button>
              </div>

              {activeBoard.mode === 'collage' && activeBoard.items.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateBoard(activeBoard.id, {
                      items: autoArrangeItems(activeBoard.items, activeBoard.aspectRatio),
                      updatedAt: getTodayIso(),
                    });
                    onNotify('Photos auto-arranged into a fresh collage!');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] hover:border-[var(--accent)]/60 text-[var(--ink)] text-[12.5px] font-medium cursor-pointer whitespace-nowrap"
                  title="Automatically pack all photos into an overlapping collage"
                >
                  <Shuffle className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Auto-Arrange</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowStylePanel((v) => !v);
                  setShowRibbonPanel(false);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12.5px] font-medium cursor-pointer whitespace-nowrap ${
                  showStylePanel
                    ? 'bg-[var(--accent-soft)] border-[var(--accent)]/50 text-[var(--ink)]'
                    : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink)]'
                }`}
              >
                <Palette className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Board</span>
              </button>

              <button
                type="button"
                onClick={() => void handleExportPng()}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] hover:border-[var(--accent)]/60 text-[var(--ink)] text-[12.5px] font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{exporting ? 'Exporting…' : 'Export PNG'}</span>
              </button>
            </div>
          </div>

          {/* Expandable Ribbon Quote Editor */}
          {showRibbonPanel && (
            <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 flex flex-col gap-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeBoard.ribbonEnabled}
                    onChange={(e) =>
                      onUpdateBoard(activeBoard.id, { ribbonEnabled: e.target.checked })
                    }
                    className="rounded accent-[var(--accent)]"
                  />
                  <span>Show wavy ribbon quote across the collage</span>
                </label>
                <button
                  type="button"
                  onClick={() => setShowRibbonPanel(false)}
                  className="p-1 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--paper-bg)] cursor-pointer"
                  aria-label="Close ribbon settings"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-6">
                  <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">
                    Ribbon text
                  </label>
                  <input
                    type="text"
                    value={activeBoard.ribbonText}
                    onChange={(e) =>
                      onUpdateBoard(activeBoard.id, { ribbonText: e.target.value })
                    }
                    maxLength={80}
                    placeholder="CHANGE IS SCARY BUT SO IS STAYING THE SAME"
                    className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">
                    Curve shape
                  </label>
                  <div className="flex gap-1">
                    {RIBBON_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onUpdateBoard(activeBoard.id, { ribbonPath: st.id })}
                        className={`flex-1 py-2 px-1.5 rounded-lg border text-[11.5px] font-medium cursor-pointer ${
                          activeBoard.ribbonPath === st.id
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="md:col-span-3 flex items-center gap-3">
                  <label className="flex flex-col text-[11px] font-medium text-[var(--ink-secondary)]">
                    Ribbon
                    <input
                      type="color"
                      value={activeBoard.ribbonColor}
                      onChange={(e) =>
                        onUpdateBoard(activeBoard.id, { ribbonColor: e.target.value })
                      }
                      className="w-10 h-8 rounded cursor-pointer border border-[var(--paper-border)] mt-1"
                    />
                  </label>
                  <label className="flex flex-col text-[11px] font-medium text-[var(--ink-secondary)]">
                    Text
                    <input
                      type="color"
                      value={activeBoard.ribbonTextColor}
                      onChange={(e) =>
                        onUpdateBoard(activeBoard.id, { ribbonTextColor: e.target.value })
                      }
                      className="w-10 h-8 rounded cursor-pointer border border-[var(--paper-border)] mt-1"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Expandable Board Settings */}
          {showStylePanel && (
            <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 flex flex-col gap-3 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {editingBoardTitle ? (
                    <input
                      type="text"
                      value={boardTitleDraft}
                      onChange={(e) => setBoardTitleDraft(e.target.value)}
                      onBlur={() => {
                        onUpdateBoard(activeBoard.id, {
                          title: boardTitleDraft.trim() || activeBoard.title,
                        });
                        setEditingBoardTitle(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          onUpdateBoard(activeBoard.id, {
                            title: boardTitleDraft.trim() || activeBoard.title,
                          });
                          setEditingBoardTitle(false);
                        }
                      }}
                      autoFocus
                      maxLength={36}
                      className="rounded-lg bg-[var(--paper-bg)] border border-[var(--accent)] px-2.5 py-1 text-[13.5px] font-semibold"
                    />
                  ) : (
                    <>
                      <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                        {activeBoard.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setBoardTitleDraft(activeBoard.title);
                          setEditingBoardTitle(true);
                        }}
                        className="p-1 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--paper-bg)] hover:text-[var(--ink)] cursor-pointer"
                        title="Rename board"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {activeBoard.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearBoard(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--paper-border)] text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--paper-bg)] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Clear items</span>
                    </button>
                  )}
                  {boards.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteBoard(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#dfb8ae] bg-[#f8eae6] text-[12px] text-[#8d4234] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete board</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowStylePanel(false)}
                    className="p-1 rounded-lg text-[var(--ink-muted)] hover:bg-[var(--paper-bg)] cursor-pointer"
                    aria-label="Close board settings"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <div>
                  <span className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                    Canvas shape
                  </span>
                  <div className="flex gap-1.5">
                    {(['wide', 'square', 'tall'] as VisionBoardRatio[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => onUpdateBoard(activeBoard.id, { aspectRatio: r })}
                        className={`px-3 py-1.5 rounded-lg border text-[12px] font-medium cursor-pointer ${
                          activeBoard.aspectRatio === r
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                            : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {RATIO_META[r].label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
                    Board background
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {BOARD_BG_SWATCHES.map((sw) => (
                      <button
                        key={sw.color}
                        type="button"
                        onClick={() => onUpdateBoard(activeBoard.id, { bgColor: sw.color })}
                        title={sw.label}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                          activeBoard.bgColor === sw.color
                            ? 'border-[var(--accent)] scale-110'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Selected Item Floating Inspector */}
          {selectedItem && activeBoard.mode === 'collage' && (
            <div className="rounded-xl bg-[var(--paper-card)] border border-[var(--accent)]/40 px-3.5 py-2.5 flex flex-wrap items-center gap-3 shadow-xs text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent)]" />
                {selectedItem.kind === 'quote' ? 'Quote card' : 'Selected photo'}
              </span>

              <label className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                <span>Size</span>
                <input
                  type="range"
                  min={10}
                  max={92}
                  value={Math.round(selectedItem.w)}
                  onChange={(e) => updateItem(selectedItem.id, { w: Number(e.target.value) })}
                  className="w-20 accent-[var(--accent)]"
                />
              </label>

              <label className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
                <span>Tilt</span>
                <input
                  type="range"
                  min={-25}
                  max={25}
                  step={0.5}
                  value={selectedItem.rotate}
                  onChange={(e) =>
                    updateItem(selectedItem.id, { rotate: Number(e.target.value) })
                  }
                  className="w-20 accent-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => updateItem(selectedItem.id, { rotate: 0 })}
                  className="text-[11px] underline text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  0°
                </button>
              </label>

              <div className="flex items-center gap-1">
                {(['raw', 'rounded', 'polaroid', 'tape'] as VisionFrameStyle[]).map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => updateItem(selectedItem.id, { frameStyle: fs })}
                    className={`px-2 py-1 rounded-md border text-[11px] capitalize cursor-pointer ${
                      (selectedItem.frameStyle ?? 'raw') === fs
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {fs}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 ml-auto">
                <button
                  type="button"
                  onClick={() => updateItem(selectedItem.id, { z: maxZ + 1 })}
                  className="p-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
                  title="Bring to front"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateItem(selectedItem.id, { z: Math.max(0, selectedItem.z - 2) })
                  }
                  className="p-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
                  title="Send backward"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                {selectedItem.kind === 'quote' ? (
                  <button
                    type="button"
                    onClick={() => openEditQuote(selectedItem)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)] cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                ) : selectedItem.imageUrl ? (
                  <button
                    type="button"
                    onClick={() =>
                      onPinToHome(selectedItem.imageUrl!, selectedItem.label || activeBoard.title)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)] cursor-pointer"
                    title="Show this photo in the Latest snapshot card on Home"
                  >
                    <Star className="w-3 h-3 text-[#c99238]" />
                    <span>Pin to Home</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => removeItem(selectedItem.id)}
                  className="p-1.5 rounded-lg bg-[#f8eae6] border border-[#dfb8ae] text-[#8d4234] cursor-pointer"
                  title="Remove item"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* MAIN VISION BOARD CANVAS */}
          <div
            className="w-full"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files?.length) {
                void addMultipleFiles(e.dataTransfer.files);
              }
            }}
          >
            {activeBoard.mode === 'collage' ? (
              <div
                ref={canvasRef}
                onPointerDown={() => setSelectedId(null)}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className={`relative w-full ${ratioInfo.css} rounded-2xl overflow-hidden border-2 transition-colors shadow-[0_8px_28px_rgba(32,26,18,0.12)] select-none touch-none ${
                  dragOver ? 'border-[var(--accent)] border-dashed' : 'border-[var(--paper-border)]'
                }`}
                style={{ backgroundColor: activeBoard.bgColor || '#ece7dc' }}
              >
                {/* Empty Board Drop Prompt */}
                {activeBoard.items.length === 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center z-20">
                    <div className="rounded-2xl bg-[var(--paper-card)]/90 border border-dashed border-[var(--accent)]/60 p-6 max-w-md shadow-sm">
                      <ImagePlus className="w-9 h-9 text-[var(--accent)] mx-auto mb-2.5" />
                      <h3 className="font-display text-lg font-semibold text-[var(--ink)]">
                        Drop your photos to build this vision board
                      </h3>
                      <p className="text-[12.5px] text-[var(--ink-secondary)] mt-1 mb-4">
                        Select 5, 10, or 25+ images at once—we automatically layer them into a tight collage you can drag, tilt, and resize.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
                        >
                          <ImagePlus className="w-4 h-4" />
                          <span>Upload Photos</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDriveOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)] text-[13px] font-medium cursor-pointer"
                        >
                          <Cloud className="w-4 h-4 text-[var(--accent)]" />
                          <span>From Drive</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Layered Photos & Quote Cutouts */}
                {[...activeBoard.items]
                  .sort((a, b) => a.z - b.z)
                  .map((item) => {
                    const isSelected = selectedId === item.id;
                    const frame = item.frameStyle ?? 'raw';
                    return (
                      <div
                        key={item.id}
                        onPointerDown={(e) => handleCanvasPointerDown(e, item, 'move')}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (item.kind === 'quote') openEditQuote(item);
                        }}
                        style={{
                          left: `${item.x}%`,
                          top: `${item.y}%`,
                          width: `${item.w}%`,
                          zIndex: item.z,
                          transform: `rotate(${item.rotate}deg)`,
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing transition-shadow ${
                          isSelected
                            ? 'ring-2 ring-[var(--accent)] ring-offset-1 shadow-xl'
                            : 'hover:shadow-lg'
                        } ${
                          frame === 'polaroid'
                            ? 'bg-[#fcfaf4] p-[1.2%] pb-[3.6%] shadow-md'
                            : frame === 'rounded'
                              ? 'rounded-xl overflow-hidden shadow-md'
                              : ''
                        }`}
                      >
                        {frame === 'tape' && (
                          <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-[36%] h-4 bg-[#f4ebd3]/80 border border-black/5 rotate-[-2deg] z-10 pointer-events-none shadow-xs" />
                        )}

                        {item.kind === 'image' && item.imageUrl && isSafeImageUrl(item.imageUrl) ? (
                          <img
                            src={item.imageUrl}
                            alt={item.label || 'Vision board photo'}
                            draggable={false}
                            referrerPolicy="no-referrer"
                            className={`w-full h-auto block pointer-events-none ${
                              frame === 'rounded' ? 'rounded-xl' : ''
                            }`}
                          />
                        ) : item.kind === 'quote' ? (
                          <div
                            className={`px-3 py-2.5 text-center shadow-md ${
                              frame === 'rounded' ? 'rounded-xl' : ''
                            }`}
                            style={{
                              backgroundColor: item.bgColor || '#c94a2b',
                              color: item.textColor || '#fff5e6',
                            }}
                          >
                            <p
                              className={`leading-tight tracking-wide ${
                                item.fontStyle === 'serif'
                                  ? 'font-display font-semibold'
                                  : item.fontStyle === 'bold'
                                    ? 'font-extrabold uppercase'
                                    : 'font-medium'
                              }`}
                              style={{ fontSize: 'clamp(10px, 1.4vw, 18px)' }}
                            >
                              {item.text}
                            </p>
                            {item.subtext && (
                              <p
                                className="mt-0.5 uppercase tracking-wider opacity-90 font-semibold"
                                style={{ fontSize: 'clamp(8px, 0.95vw, 12px)' }}
                              >
                                {item.subtext}
                              </p>
                            )}
                          </div>
                        ) : null}

                        {/* Resize handle corner */}
                        {isSelected && (
                          <button
                            type="button"
                            onPointerDown={(e) => handleCanvasPointerDown(e, item, 'resize')}
                            className="absolute -right-2 -bottom-2 w-4.5 h-4.5 rounded-full bg-[var(--accent)] border-2 border-white shadow cursor-nwse-resize z-30"
                            aria-label="Resize item"
                            title="Drag to resize"
                          />
                        )}
                      </div>
                    );
                  })}

                {/* Signature Curved Ribbon Quote Overlay */}
                {activeBoard.ribbonEnabled && activeBoard.ribbonText.trim() && (
                  <svg
                    viewBox={`0 0 ${ratioInfo.w} ${ratioInfo.h}`}
                    className="absolute inset-0 w-full h-full pointer-events-none z-20"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <path
                        id={`ribbon-path-${activeBoard.id}`}
                        d={getRibbonPathD(activeBoard.ribbonPath, ratioInfo.w, ratioInfo.h)}
                      />
                    </defs>
                    <path
                      d={getRibbonPathD(activeBoard.ribbonPath, ratioInfo.w, ratioInfo.h)}
                      fill="none"
                      stroke={activeBoard.ribbonColor || '#f4f0e4'}
                      strokeWidth={Math.round(ratioInfo.w * 0.068)}
                      strokeLinecap="round"
                      style={{ filter: 'drop-shadow(0 3px 8px rgba(0,0,0,0.16))' }}
                    />
                    <text
                      fill={activeBoard.ribbonTextColor || '#1d2420'}
                      fontWeight="800"
                      fontSize={Math.round(ratioInfo.w * 0.032)}
                      letterSpacing="4"
                    >
                      <textPath
                        href={`#ribbon-path-${activeBoard.id}`}
                        startOffset="50%"
                        textAnchor="middle"
                        dominantBaseline="central"
                      >
                        {activeBoard.ribbonText.toUpperCase()}
                      </textPath>
                    </text>
                  </svg>
                )}

                {dragOver && (
                  <div className="absolute inset-0 bg-[var(--accent)]/15 backdrop-blur-[1px] z-40 flex items-center justify-center pointer-events-none">
                    <span className="px-5 py-2.5 rounded-2xl bg-[var(--paper-card)] border border-[var(--accent)] text-[14px] font-semibold text-[var(--ink)] shadow-lg">
                      Drop images to add to {activeBoard.title}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              /* Tight Masonry Grid Mode */
              <div
                className="rounded-2xl border border-[var(--paper-border)] p-3 min-h-[320px]"
                style={{ backgroundColor: activeBoard.bgColor || '#ece7dc' }}
              >
                {activeBoard.items.length === 0 ? (
                  <div className="py-16 text-center text-[13.5px] text-[var(--ink-secondary)]">
                    Click <strong>Upload Photos</strong> above to add lots of images to your tight masonry grid.
                  </div>
                ) : (
                  <div className="columns-2 sm:columns-3 lg:columns-4 gap-2 space-y-2">
                    {activeBoard.items.map((item) => (
                      <div
                        key={item.id}
                        className="group relative break-inside-avoid rounded-xl overflow-hidden shadow-xs"
                      >
                        {item.kind === 'image' && item.imageUrl && isSafeImageUrl(item.imageUrl) ? (
                          <img
                            src={item.imageUrl}
                            alt={item.label || 'Vision board photo'}
                            referrerPolicy="no-referrer"
                            className="w-full h-auto block"
                          />
                        ) : (
                          <div
                            className="px-4 py-6 text-center cursor-pointer"
                            onClick={() => openEditQuote(item)}
                            style={{
                              backgroundColor: item.bgColor || '#c94a2b',
                              color: item.textColor || '#fff5e6',
                            }}
                          >
                            <p className="font-extrabold uppercase text-[14px] leading-snug tracking-wide">
                              {item.text}
                            </p>
                            {item.subtext && (
                              <p className="text-[11px] uppercase tracking-wider mt-1 opacity-90">
                                {item.subtext}
                              </p>
                            )}
                          </div>
                        )}
                        <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {item.kind === 'image' && item.imageUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                onPinToHome(item.imageUrl!, item.label || activeBoard.title)
                              }
                              className="p-1.5 rounded-lg bg-white/90 text-[#c99238] cursor-pointer shadow-xs"
                              title="Pin to Home"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="p-1.5 rounded-lg bg-white/90 text-[#8d4234] cursor-pointer shadow-xs"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="text-[11.5px] text-[var(--ink-muted)] text-center">
            {activeBoard.items.length} items · Drag any photo to move · Double-click a quote card to edit · Drag image files directly onto the board
          </p>
        </>
      ) : (
        /* Preserved Saved Snapshots Tab */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {snapshots.map((snap) => {
            const isFeatured = snap.id === featuredSnapshotId;
            return (
              <article
                key={snap.id}
                className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-3.5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col gap-3"
              >
                <div className="aspect-[16/10] rounded-xl overflow-hidden border border-[var(--paper-border)] bg-[var(--paper-bg)]">
                  {snap.imageUrl && isSafeImageUrl(snap.imageUrl) ? (
                    <img
                      src={snap.imageUrl}
                      alt={snap.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <SceneIllustration scene={snap.scene ?? 'bridge'} className="w-full h-full" />
                  )}
                </div>
                <div className="px-1 flex-1">
                  <h2 className="font-display text-[16px] font-semibold text-[var(--ink)] truncate">
                    {snap.title}
                  </h2>
                  <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                    {formatShortDate(snap.date)}
                  </p>
                  {snap.caption && (
                    <p className="text-[12.5px] text-[var(--ink-secondary)] mt-1.5 leading-relaxed">
                      {snap.caption}
                    </p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--paper-border)]/70 px-1 gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => snap.imageUrl && onPinToHome(snap.imageUrl, snap.title)}
                      disabled={!snap.imageUrl}
                      className={`inline-flex items-center gap-1 text-[12px] font-medium cursor-pointer disabled:opacity-40 ${
                        isFeatured ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFeatured ? 'fill-[#e5b858] text-[#c99238]' : ''}`} />
                      <span>{isFeatured ? 'On Home' : 'Pin Home'}</span>
                    </button>
                    {snap.imageUrl && (
                      <button
                        type="button"
                        onClick={() => addSnapshotToBoard(snap)}
                        className="text-[12px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        + Add to board
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[#f6e4e0] hover:text-[#9f4a3c] cursor-pointer"
                    aria-label="Delete snapshot"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* New Board Modal */}
      <Modal open={newBoardOpen} title="Create new vision board" onClose={() => setNewBoardOpen(false)} maxWidth="max-w-md">
        <form onSubmit={handleCreateBoard} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Board title
            </label>
            <input
              type="text"
              required
              value={newBoardTitle}
              onChange={(e) => setNewBoardTitle(e.target.value)}
              maxLength={36}
              placeholder="e.g., NEET 2026 Dream Board"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Shape
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['wide', 'square', 'tall'] as VisionBoardRatio[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setNewBoardRatio(r)}
                  className={`py-2 px-2 rounded-xl border text-[12px] font-medium cursor-pointer ${
                    newBoardRatio === r
                      ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                      : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {RATIO_META[r].label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewBoardOpen(false)}
              className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
            >
              Create board
            </button>
          </div>
        </form>
      </Modal>

      {/* Quote Cutout Modal */}
      <Modal
        open={quoteModalOpen}
        title={editingQuoteId ? 'Edit quote card' : 'Add quote cutout card'}
        onClose={() => setQuoteModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={saveQuote} className="flex flex-col gap-4">
          <div
            className="rounded-xl px-4 py-4 text-center shadow-sm"
            style={{ backgroundColor: quoteBg, color: quoteFg }}
          >
            <p
              className={`text-[18px] leading-tight ${
                quoteFont === 'serif'
                  ? 'font-display font-semibold'
                  : quoteFont === 'bold'
                    ? 'font-extrabold uppercase'
                    : 'font-medium'
              }`}
            >
              {quoteText || 'YOUR QUOTE'}
            </p>
            {quoteSubtext && (
              <p className="text-[12px] uppercase tracking-wider mt-1 opacity-90 font-semibold">
                {quoteSubtext}
              </p>
            )}
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
              Main line
            </label>
            <input
              type="text"
              required
              value={quoteText}
              onChange={(e) => setQuoteText(e.target.value)}
              maxLength={60}
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
              Second line (optional)
            </label>
            <input
              type="text"
              value={quoteSubtext}
              onChange={(e) => setQuoteSubtext(e.target.value)}
              maxLength={60}
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {QUOTE_PRESET_COLORS.map((c) => (
              <button
                key={c.bg}
                type="button"
                onClick={() => {
                  setQuoteBg(c.bg);
                  setQuoteFg(c.fg);
                }}
                title={c.label}
                className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                  quoteBg === c.bg ? 'border-[var(--accent)] scale-110' : 'border-black/15'
                }`}
                style={{ backgroundColor: c.bg }}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {(['bold', 'serif', 'sans'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setQuoteFont(f)}
                className={`flex-1 py-1.5 rounded-lg border text-[12px] capitalize cursor-pointer ${
                  quoteFont === f
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuoteModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
            >
              Save quote
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Clear */}
      <Modal open={confirmClearBoard} title="Clear all items from this board?" onClose={() => setConfirmClearBoard(false)} maxWidth="max-w-sm">
        <p className="text-[13.5px] text-[var(--ink-secondary)] mb-4">
          This removes every photo and quote card from <strong>{activeBoard.title}</strong> so you can start fresh.
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmClearBoard(false)} className="px-3.5 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onUpdateBoard(activeBoard.id, { items: [], updatedAt: getTodayIso() });
              setSelectedId(null);
              setConfirmClearBoard(false);
              onNotify('Board cleared.');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13px] font-medium cursor-pointer"
          >
            Clear board
          </button>
        </div>
      </Modal>

      {/* Confirm Delete Board */}
      <Modal open={confirmDeleteBoard} title="Delete this vision board?" onClose={() => setConfirmDeleteBoard(false)} maxWidth="max-w-sm">
        <p className="text-[13.5px] text-[var(--ink-secondary)] mb-4">
          Delete <strong>{activeBoard.title}</strong> permanently?
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmDeleteBoard(false)} className="px-3.5 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onDeleteBoard(activeBoard.id);
              setConfirmDeleteBoard(false);
              onNotify('Vision board deleted.');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13px] font-medium cursor-pointer"
          >
            Delete
          </button>
        </div>
      </Modal>

      {/* Google Drive Photo Importer */}
      <DriveBrowserModal
        open={driveOpen}
        onClose={() => setDriveOpen(false)}
        accessToken={accessToken}
        defaultKind="image"
        title="Add photo from Google Drive"
        selectLabel="Add to board"
        onSelectFile={async (file) => {
          await addMultipleFiles([file]);
          setDriveOpen(false);
        }}
        onAuthExpired={onReauth}
        onNotify={onNotify}
      />
    </div>
  );
}
