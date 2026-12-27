import React, { useMemo, useState } from 'react';
import { Bookmark, Copy, Image as ImageIcon, Plus, StickyNote, Trash2, X } from 'lucide-react';
import { InkStroke, NotebookBook, NotebookSizePreset, NotebookSpread, PageTint } from '../types';

export interface SizePresetMeta {
  id: NotebookSizePreset;
  label: string;
  desc: string;
  widthCm: number;
  heightCm: number;
}

export const NOTEBOOK_SIZE_PRESETS: SizePresetMeta[] = [
  { id: 'wide', label: 'Wide', desc: '28 × 22 cm', widthCm: 28, heightCm: 22 },
  { id: 'a4', label: 'A4', desc: '21 × 29.7 cm', widthCm: 21, heightCm: 29.7 },
  { id: 'square', label: 'Square', desc: '22 × 22 cm', widthCm: 22, heightCm: 22 },
  { id: 'a5', label: 'A5', desc: '14.8 × 21 cm', widthCm: 14.8, heightCm: 21 },
  { id: 'compact', label: 'Compact', desc: '16 × 20 cm', widthCm: 16, heightCm: 20 },
  { id: 'custom', label: 'Custom', desc: 'Your size', widthCm: 24, heightCm: 24 },
];

const TINT_HEX: Record<PageTint, string> = {
  cream: '#fbf8f0',
  white: '#ffffff',
  pink: '#fdf2f5',
  blue: '#f1f6fc',
  mint: '#f0f8f3',
  butter: '#fcf8e6',
  lavender: '#f5f2fc',
  obsidian: '#24272c',
};

export interface ResolvedNotebookSize {
  maxWidthPx: number;
  minHeightPx: number;
  spiralRings: number;
  label: string;
}

/**
 * Converts a notebook's chosen size preset (or custom cm dimensions) into
 * balanced desktop/tablet pixel dimensions for both 1-page and 2-page views.
 */
export function resolveNotebookDimensions(
  book: Pick<NotebookBook, 'sizePreset' | 'customWidthCm' | 'customHeightCm'>,
  spreadMode: 'single' | 'spread'
): ResolvedNotebookSize {
  const preset = book.sizePreset ?? 'wide';
  const meta = NOTEBOOK_SIZE_PRESETS.find((s) => s.id === preset) ?? NOTEBOOK_SIZE_PRESETS[0];

  const widthCm =
    preset === 'custom'
      ? Math.min(40, Math.max(12, book.customWidthCm ?? 26))
      : meta.widthCm;
  const heightCm =
    preset === 'custom'
      ? Math.min(42, Math.max(14, book.customHeightCm ?? 24))
      : meta.heightCm;

  // Map physical cm proportions comfortably onto screen pixels
  const pxPerCmW = spreadMode === 'spread' ? 58 : 38;
  const pxPerCmH = 38;

  let maxWidthPx: number;
  let minHeightPx: number;

  if (preset === 'wide') {
    maxWidthPx = spreadMode === 'spread' ? 1720 : 1060;
    minHeightPx = spreadMode === 'spread' ? 920 : 980;
  } else if (preset === 'a4') {
    maxWidthPx = spreadMode === 'spread' ? 1380 : 860;
    minHeightPx = 1040;
  } else if (preset === 'a5') {
    maxWidthPx = spreadMode === 'spread' ? 1080 : 660;
    minHeightPx = 790;
  } else if (preset === 'square') {
    maxWidthPx = spreadMode === 'spread' ? 1480 : 840;
    minHeightPx = 830;
  } else if (preset === 'compact') {
    maxWidthPx = spreadMode === 'spread' ? 1080 : 680;
    minHeightPx = 760;
  } else {
    maxWidthPx = Math.min(1800, Math.max(520, Math.round(widthCm * pxPerCmW)));
    minHeightPx = Math.min(1480, Math.max(560, Math.round(heightCm * pxPerCmH)));
  }

  const spiralRings = Math.max(12, Math.min(28, Math.round(minHeightPx / 48)));
  const label =
    preset === 'custom'
      ? `${widthCm} × ${heightCm} cm`
      : `${meta.label} (${meta.desc})`;

  return { maxWidthPx, minHeightPx, spiralRings, label };
}

function strokesToSvgPaths(strokes: InkStroke[]) {
  return strokes.slice(0, 120).map((s) => {
    if (s.points.length < 2) return null;
    const d = s.points
      .filter((_, idx) => idx % (s.points.length > 40 ? 2 : 1) === 0 || idx === s.points.length - 1)
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(p.x * 100).toFixed(1)} ${(p.y * 100).toFixed(1)}`)
      .join(' ');
    return {
      id: s.id,
      d,
      color: s.color,
      opacity: s.tool === 'highlighter' ? 0.36 : 0.92,
      width: s.tool === 'highlighter' ? Math.max(1.8, s.size * 0.55) : Math.max(0.55, s.size * 0.25),
    };
  });
}

interface PageThumbnailProps {
  page: NotebookSpread;
  fallbackTint: PageTint;
  compact?: boolean;
}

export function PageThumbnail({ page, fallbackTint, compact = false }: PageThumbnailProps) {
  const tint = page.pageTint ?? fallbackTint ?? 'cream';
  const bg = TINT_HEX[tint] ?? '#fbf8f0';
  const isDark = tint === 'obsidian';

  const paths = useMemo(() => strokesToSvgPaths(page.inkStrokes), [page.inkStrokes]);
  const snippet = (page.leftBody || page.cueNotes || page.rightBody || '').trim();
  const stickyCount = (page.stickyNotes ?? []).length;
  const imgCount = page.images.length;

  return (
    <div
      className={`relative w-full rounded-xl border overflow-hidden select-none ${
        compact ? 'h-20' : 'h-36 sm:h-40'
      } ${isDark ? 'border-white/20 text-[#efe8dc]' : 'border-black/12 text-[#2d251d]'}`}
      style={{ backgroundColor: bg }}
    >
      {/* Subtle rule lines hinting at paper type */}
      {page.paperStyle !== 'blank' && (
        <div
          className="absolute inset-0 opacity-25 pointer-events-none"
          style={{
            backgroundImage:
              page.paperStyle === 'dots'
                ? `radial-gradient(${isDark ? '#ffffff' : '#8b7e6b'} 0.8px, transparent 0.8px)`
                : page.paperStyle === 'grid'
                  ? `linear-gradient(to right, ${isDark ? '#ffffff30' : '#a99c8755'} 1px, transparent 1px), linear-gradient(to bottom, ${isDark ? '#ffffff30' : '#a99c8755'} 1px, transparent 1px)`
                  : `linear-gradient(to bottom, transparent 92%, ${isDark ? '#ffffff35' : '#9c8f7b55'} 93%)`,
            backgroundSize:
              page.paperStyle === 'dots'
                ? '10px 10px'
                : page.paperStyle === 'grid'
                  ? '12px 12px'
                  : page.paperStyle === 'narrow'
                    ? '100% 9px'
                    : '100% 13px',
          }}
        />
      )}

      {/* Cornell dividing rule preview */}
      {page.layout === 'cornell' && (
        <div
          className={`absolute top-4 bottom-4 left-[28%] w-px ${isDark ? 'bg-white/25' : 'bg-[#b7857e]/55'}`}
          aria-hidden="true"
        />
      )}

      {/* Text snippet */}
      <div className="relative z-10 p-2 flex flex-col gap-1">
        <p className={`font-display font-semibold truncate ${compact ? 'text-[9.5px]' : 'text-[11px]'} opacity-85`}>
          {page.leftTitle || page.title}
        </p>
        {snippet && (
          <p
            className={`${compact ? 'text-[7.5px] line-clamp-2' : 'text-[9px] line-clamp-4'} leading-tight opacity-60 whitespace-pre-wrap`}
          >
            {snippet}
          </p>
        )}
      </div>

      {/* Tiny sticky note indicators */}
      {(page.stickyNotes ?? []).slice(0, 4).map((sn) => (
        <div
          key={sn.id}
          className="absolute rounded-[2px] border border-black/10 shadow-xs z-15"
          style={{
            left: `${Math.min(82, Math.max(4, sn.x))}%`,
            top: `${Math.min(76, Math.max(12, sn.y))}%`,
            width: compact ? 10 : 18,
            height: compact ? 8 : 14,
            backgroundColor: sn.color,
          }}
        />
      ))}

      {/* Miniature SVG ink preview */}
      {paths.length > 0 && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full z-20 pointer-events-none"
        >
          {paths.map(
            (p) =>
              p && (
                <path
                  key={p.id}
                  d={p.d}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={p.width}
                  strokeOpacity={p.opacity}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )
          )}
        </svg>
      )}

      {/* Bottom micro badges for photos / sticky notes / mark */}
      <div className="absolute bottom-1.5 right-1.5 z-30 flex items-center gap-1">
        {imgCount > 0 && (
          <span className="inline-flex items-center gap-0.5 rounded bg-black/55 text-white px-1 py-0.5 text-[8.5px] font-medium">
            <ImageIcon className="w-2.5 h-2.5" />
            {imgCount}
          </span>
        )}
        {stickyCount > 0 && !compact && (
          <span className="inline-flex items-center gap-0.5 rounded bg-[#f5df8c]/90 text-[#4a3a14] px-1 py-0.5 text-[8.5px] font-medium">
            <StickyNote className="w-2.5 h-2.5" />
            {stickyCount}
          </span>
        )}
      </div>

      {page.bookmarked && (
        <div
          className="absolute top-1.5 right-1.5 z-30 w-5 h-5 rounded-full bg-[#e3aa2b] text-white flex items-center justify-center shadow-sm"
          title="Marked for review"
        >
          <Bookmark className="w-3 h-3" fill="currentColor" />
        </div>
      )}
    </div>
  );
}

interface PageOverviewModalProps {
  open: boolean;
  onClose: () => void;
  book: NotebookBook;
  activePageId: string;
  onSelectPage: (pageId: string) => void;
  onUpdatePage: (pageId: string, patch: Partial<NotebookSpread>) => void;
  onAddPage: () => void;
  onDuplicatePage: (pageId: string) => void;
  onRequestDeletePage: (pageId: string) => void;
}

export function PageOverviewModal({
  open,
  onClose,
  book,
  activePageId,
  onSelectPage,
  onUpdatePage,
  onAddPage,
  onDuplicatePage,
  onRequestDeletePage,
}: PageOverviewModalProps) {
  const [filter, setFilter] = useState<'all' | 'marked'>('all');

  if (!open) return null;

  const markedCount = book.pages.filter((p) => p.bookmarked || (p.reviewCaption ?? '').trim().length > 0).length;
  const visiblePages =
    filter === 'marked'
      ? book.pages.filter((p) => p.bookmarked || (p.reviewCaption ?? '').trim().length > 0)
      : book.pages;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Pages overview"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] rounded-3xl bg-[var(--paper-card)] border border-[var(--paper-border)] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[var(--paper-border)] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-[20px] font-semibold text-[var(--ink)] truncate">
              {book.title} — Pages Overview
            </h2>
            <p className="text-[12px] text-[var(--ink-muted)]">
              Mark any page and add a short caption underneath to remember what to review later.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-lg text-[12px] font-medium cursor-pointer ${
                  filter === 'all' ? 'bg-[var(--accent)] text-white' : 'text-[var(--ink-secondary)]'
                }`}
              >
                All ({book.pages.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('marked')}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[12px] font-medium cursor-pointer ${
                  filter === 'marked' ? 'bg-[#d99b1e] text-white' : 'text-[var(--ink-secondary)]'
                }`}
              >
                <Bookmark className="w-3 h-3" fill={filter === 'marked' ? 'currentColor' : 'none'} />
                <span>Marked ({markedCount})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onAddPage}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--accent)] text-white text-[12px] font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Page</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl hover:bg-[var(--paper-bg)] flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
              aria-label="Close overview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Grid of visual page previews with mark & caption */}
        <div className="flex-1 overflow-y-auto p-5">
          {visiblePages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center gap-2">
              <Bookmark className="w-8 h-8 text-[var(--ink-muted)] opacity-50" />
              <p className="text-[14px] font-medium text-[var(--ink)]">No marked pages yet</p>
              <p className="text-[12.5px] text-[var(--ink-muted)] max-w-xs">
                Switch back to All pages and tap Mark or type a reminder caption under any page.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visiblePages.map((pg) => {
                const pageNum = book.pages.findIndex((p) => p.id === pg.id) + 1;
                const isActive = pg.id === activePageId;
                const isMarked = Boolean(pg.bookmarked);

                return (
                  <div
                    key={pg.id}
                    className={`rounded-2xl border p-3 flex flex-col gap-2.5 transition-shadow ${
                      isMarked
                        ? 'border-[#dfb048] bg-[#fdf7e4]/70 shadow-sm'
                        : isActive
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35 shadow-sm'
                          : 'border-[var(--paper-border)] bg-[var(--paper-bg)] hover:shadow-md'
                    }`}
                  >
                    {/* Clickable preview */}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPage(pg.id);
                        onClose();
                      }}
                      className="text-left w-full cursor-pointer group"
                    >
                      <div className="transition-transform group-hover:scale-[1.01]">
                        <PageThumbnail page={pg} fallbackTint={book.defaultTint} />
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-2">
                        <span className="text-[11px] font-mono text-[var(--ink-muted)]">
                          Page {pageNum}
                        </span>
                        <span className="text-[11px] text-[var(--ink-muted)]">{pg.date}</span>
                      </div>
                      <p className="font-display text-[14.5px] font-semibold text-[var(--ink)] truncate">
                        {pg.title}
                      </p>
                    </button>

                    {/* User's own review caption right under the page preview */}
                    <textarea
                      value={pg.reviewCaption ?? ''}
                      onChange={(e) => onUpdatePage(pg.id, { reviewCaption: e.target.value })}
                      rows={2}
                      placeholder="Write a caption (e.g. review these questions again)…"
                      className={`w-full resize-none rounded-xl border px-2.5 py-1.5 text-[12px] leading-snug text-[var(--ink)] placeholder:text-[var(--ink-muted)]/75 focus:outline-none focus:ring-2 ${
                        isMarked
                          ? 'bg-white/90 border-[#e2c275] focus:ring-[#e2c275]/40'
                          : 'bg-white/80 border-[var(--paper-border)] focus:ring-[var(--accent)]/30'
                      }`}
                    />

                    {/* Actions row: Mark toggle, Duplicate, Delete */}
                    <div className="flex items-center justify-between gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdatePage(pg.id, { bookmarked: !isMarked })}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer border ${
                          isMarked
                            ? 'bg-[#e3aa2b] border-[#d39a1c] text-white'
                            : 'bg-white border-[var(--paper-border)] text-[var(--ink-secondary)] hover:border-[#dfb048]'
                        }`}
                      >
                        <Bookmark className="w-3 h-3" fill={isMarked ? 'currentColor' : 'none'} />
                        <span>{isMarked ? 'Marked' : 'Mark page'}</span>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDuplicatePage(pg.id)}
                          className="w-7 h-7 rounded-lg hover:bg-white flex items-center justify-center text-[var(--ink-muted)] cursor-pointer"
                          title="Duplicate page"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {book.pages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onRequestDeletePage(pg.id)}
                            className="w-7 h-7 rounded-lg hover:bg-[#f8eae6] flex items-center justify-center text-[#9b4b3d] cursor-pointer"
                            title="Delete page"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
