import React from 'react';
import { CoverEmblem, CoverPattern, NotebookBook } from '../types';
import { Pencil } from 'lucide-react';
import { isSafeImageUrl } from '../utils/image';

export const COVER_SWATCHES = [
  '#3f5a44', // forest linen
  '#8c5b65', // dusty rose leather
  '#3b4e66', // slate navy
  '#8f6c47', // saddle tan
  '#5c5070', // plum velvet
  '#2c2e33', // charcoal cloth
  '#dce3d3', // matcha oat
  '#f2d6d8', // blush silk
  '#dce6e8', // cloud blue
  '#f2eadb', // warm butter
];

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 < 152;
}

export function EmblemGlyph({ emblem, className = 'w-8 h-8' }: { emblem: CoverEmblem; className?: string }) {
  switch (emblem) {
    case 'strawberry':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 9c-7 0-11 6-10 13 1 8 6 12 10 12s9-4 10-12c1-7-3-13-10-13z" fill="#df7b82" stroke="#9e4850" strokeWidth="1.8" />
          <path d="M13 11c2-3 5-2 7-4 2 2 5 1 7 4-3 1-5 3-7 3s-4-2-7-3z" fill="#6d9960" stroke="#426138" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="16" cy="21" r="1.2" fill="#f9d8c9" />
          <circle cx="24" cy="20" r="1.2" fill="#f9d8c9" />
          <circle cx="20" cy="27" r="1.2" fill="#f9d8c9" />
        </svg>
      );
    case 'cat':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M10 18l2-9 6 5c2-.5 2-.5 4 0l6-5 2 9c2 4 1 13-10 13S8 22 10 18z" fill="#89929e" stroke="#4c5561" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="15" cy="21" r="1.8" fill="#2c3138" />
          <circle cx="25" cy="21" r="1.8" fill="#2c3138" />
          <circle cx="20" cy="24" r="1.6" fill="#e6a3a9" />
        </svg>
      );
    case 'cloud':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M12 28h17a6 6 0 0 0 1-12 8 8 0 0 0-15-2 6 6 0 0 0-3 14z" fill="#dceaf3" stroke="#6d8ea6" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 7l3.8 8.6 9.3 1.1-6.8 6.4 1.7 9.3L20 27.9 12 32.4l1.7-9.3-6.8-6.4 9.3-1.1z" fill="#e5be67" stroke="#997324" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx="20" cy="12" r="5" fill="#f7d8de" stroke="#b87b88" strokeWidth="1.3" transform={`rotate(${a} 20 20)`} />
          ))}
          <circle cx="20" cy="20" r="4.5" fill="#efc366" stroke="#997324" strokeWidth="1.3" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 31S8 24 8 15.5a6.5 6.5 0 0 1 12-3.5 6.5 6.5 0 0 1 12 3.5C32 24 20 31 20 31z" fill="#dc8690" stroke="#91434b" strokeWidth="1.5" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M25 8a12 12 0 1 0 7 22 10 10 0 0 1-7-22z" fill="#ebd999" stroke="#947e37" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'cup':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M9 17h18v8a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7v-8z" fill="#f7f0e0" stroke="#786147" strokeWidth="1.6" />
          <path d="M27 19h2a3.5 3.5 0 0 1 0 7h-2" fill="none" stroke="#786147" strokeWidth="1.6" />
        </svg>
      );
    case 'book':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="9" y="8" width="22" height="24" rx="3" fill="#f5ead4" stroke="#7a6244" strokeWidth="1.6" />
          <line x1="15" y1="8" x2="15" y2="32" stroke="#7a6244" strokeWidth="1.6" />
          <line x1="19" y1="15" x2="27" y2="15" stroke="#a68a64" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="19" y1="21" x2="26" y2="21" stroke="#a68a64" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M31 9C20 9 11 16 9 29l-3 3 3-3c13-2 20-11 22-20z" fill="#779c60" stroke="#425e31" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 29L25 14" stroke="#dcebd0" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

export function getCoverPatternStyle(pattern: CoverPattern, baseColor: string): React.CSSProperties {
  if (pattern === 'linen') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 4px), repeating-linear-gradient(90deg, rgba(0,0,0,0.06) 0px, rgba(0,0,0,0.06) 1px, transparent 1px, transparent 4px)',
    };
  }
  if (pattern === 'leather') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), radial-gradient(rgba(0,0,0,0.08) 1.2px, transparent 1.2px), linear-gradient(135deg, rgba(255,255,255,0.12) 0%, transparent 45%, rgba(0,0,0,0.14) 100%)',
      backgroundSize: '14px 14px, 19px 19px, 100% 100%',
      backgroundPosition: '0 0, 7px 9px, 0 0',
    };
  }
  if (pattern === 'gingham') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'linear-gradient(90deg, rgba(255,255,255,0.34) 50%, transparent 50%), linear-gradient(rgba(255,255,255,0.34) 50%, transparent 50%)',
      backgroundSize: '22px 22px',
    };
  }
  if (pattern === 'grid') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'linear-gradient(to right, rgba(255,255,255,0.32) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.32) 1px, transparent 1px)',
      backgroundSize: '20px 20px',
    };
  }
  if (pattern === 'dots') {
    return {
      backgroundColor: baseColor,
      backgroundImage: 'radial-gradient(rgba(255,255,255,0.46) 1.8px, transparent 1.8px)',
      backgroundSize: '18px 18px',
    };
  }
  if (pattern === 'stars') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'radial-gradient(rgba(235,198,108,0.52) 2.2px, transparent 2.2px), radial-gradient(rgba(255,255,255,0.42) 1.3px, transparent 1.3px)',
      backgroundSize: '30px 30px',
      backgroundPosition: '0 0, 15px 15px',
    };
  }
  if (pattern === 'botanical') {
    return {
      backgroundColor: baseColor,
      backgroundImage:
        'radial-gradient(ellipse 6px 3px at 14px 14px, rgba(255,255,255,0.16), transparent), radial-gradient(ellipse 4px 7px at 34px 28px, rgba(0,0,0,0.09), transparent)',
      backgroundSize: '46px 46px',
    };
  }
  return {
    backgroundColor: baseColor,
    backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, transparent 55%, rgba(0,0,0,0.1) 100%)',
  };
}

interface NotebookCoverCardProps {
  book: NotebookBook;
  onOpen: () => void;
  onEdit: () => void;
}

/**
 * Classy, thick hardcover bound notebook card with real stacked paper edges,
 * molded cloth/leather spine, ribbon bookmark tail, and foil title plate.
 */
export function NotebookCoverCard({ book, onOpen, onEdit }: NotebookCoverCardProps) {
  const patternStyle = getCoverPatternStyle(book.coverPattern, book.coverColor);
  const hasPhoto = Boolean(book.coverImageUrl && isSafeImageUrl(book.coverImageUrl));
  const dark = !hasPhoto && isDarkHex(book.coverColor);

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="group relative cursor-pointer transition-all duration-300 hover:-translate-y-1.5 select-none pr-3 pb-3"
    >
      {/* Subtle trailing satin ribbon bookmark */}
      <div
        className="absolute bottom-0 left-14 w-3.5 h-6 rounded-b-[3px] shadow-sm z-0 transition-transform duration-300 group-hover:translate-y-0.5"
        style={{
          backgroundColor: dark ? '#d4b47c' : '#8c5b65',
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
        }}
        aria-hidden="true"
      />

      {/* Real stacked paper pages block behind right & bottom edge */}
      <div
        className="absolute top-2 bottom-1 right-0 left-4 rounded-r-[16px] rounded-bl-[14px] bg-[#f5f0e6] border border-[#cfc5b2] shadow-[0_14px_26px_-10px_rgba(38,28,18,0.34)]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, #f7f3ea 0px, #f7f3ea 2px, #e3dac8 2px, #e3dac8 3px)',
        }}
        aria-hidden="true"
      />

      {/* Thick back hardcover rim */}
      <div
        className="absolute top-1.5 bottom-0 right-1 left-2 rounded-r-[17px] rounded-l-[6px] opacity-80"
        style={{ backgroundColor: book.coverColor, filter: 'brightness(0.76)' }}
        aria-hidden="true"
      />

      {/* Main chunky front hardcover */}
      <div
        className="relative z-10 aspect-[4/4.65] rounded-r-[16px] rounded-l-[6px] overflow-hidden border border-black/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_12px_rgba(30,22,12,0.18)] flex flex-col justify-between p-5 pl-9"
        style={hasPhoto ? undefined : patternStyle}
      >
        {hasPhoto && (
          <img
            src={book.coverImageUrl}
            alt={book.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Rounded cloth spine ridge + debossed hinge groove */}
        <div
          className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/28 via-black/10 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-y-0 left-7 w-px bg-black/20 shadow-[1px_0_0_rgba(255,255,255,0.18)] pointer-events-none"
          aria-hidden="true"
        />

        {/* Delicate vertical elastic strap near the right edge */}
        <div
          className="absolute inset-y-0 right-6 w-2.5 bg-gradient-to-r from-black/20 via-white/12 to-black/25 opacity-60 pointer-events-none"
          style={{ backgroundColor: dark ? 'rgba(20,18,16,0.42)' : 'rgba(92,78,62,0.24)' }}
          aria-hidden="true"
        />

        {/* Inner blind-debossed frame rule */}
        {!hasPhoto && (
          <div
            className={`absolute inset-y-4 left-10 right-11 rounded-md border pointer-events-none ${
              dark ? 'border-[#f3e6c8]/22' : 'border-black/10'
            }`}
            aria-hidden="true"
          />
        )}

        {/* Top row: subtle emblem + category + edit cover button */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center backdrop-blur-[2px] border ${
              hasPhoto || !dark
                ? 'bg-white/82 border-white/90 shadow-sm'
                : 'bg-white/14 border-[#f2dfb7]/30'
            }`}
          >
            <EmblemGlyph emblem={book.coverEmblem} className="w-7 h-7" />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              hasPhoto || !dark
                ? 'bg-white/82 hover:bg-white text-[#4b3e30] shadow-sm'
                : 'bg-white/16 hover:bg-white/28 text-[#f7eedc]'
            }`}
            title="Customize cover"
            aria-label={`Edit cover for ${book.title}`}
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center/Lower embossed foil title plate */}
        <div
          className={`relative z-10 mt-auto rounded-lg px-3.5 py-3 backdrop-blur-[2px] ${
            hasPhoto
              ? 'bg-[#fcfaf5]/92 border border-[#d6cbb7] shadow-sm text-[#2d251d]'
              : dark
                ? 'bg-black/16 border border-[#e8cfa0]/32 text-[#faf3e4]'
                : 'bg-white/62 border border-black/10 text-[#2b231b]'
          }`}
        >
          <span
            className={`text-[10px] uppercase tracking-[0.16em] font-semibold block mb-1 ${
              hasPhoto ? 'text-[#7c6d59]' : dark ? 'text-[#e8cfa0]' : 'text-[#6c5e4c]'
            }`}
          >
            {book.category}
          </span>
          <h3 className="font-display text-[19px] font-semibold leading-snug tracking-tight truncate">
            {book.title}
          </h3>
          <p
            className={`text-[12px] mt-1 tabular-nums truncate ${
              hasPhoto ? 'text-[#6c5f4e]' : dark ? 'text-[#e6dcc8]/85' : 'text-[#5b4f41]'
            }`}
          >
            {book.pages.length} {book.pages.length === 1 ? 'page' : 'pages'} · {book.subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
