import React from 'react';

export function CatReadingBookSvg({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 150 118" fill="none" className={className} aria-hidden="true">
      {/* Sparkles */}
      <path d="M104 16 L106 21 L111 23 L106 25 L104 30 L102 25 L97 23 L102 21 Z" fill="#f3dca2" stroke="#454a50" strokeWidth="1.2" />
      <circle cx="116" cy="36" r="2" fill="#c9d9e8" />
      {/* Tail */}
      <path d="M98 76 C112 72 117 62 112 56 C108 51 102 58 99 66" fill="#d8cfc6" stroke="#3c4146" strokeWidth="2.2" strokeLinecap="round" />
      {/* Head */}
      <path
        d="M42 66 C40 48 44 36 47 26 L58 36 C65 34 75 34 82 36 L93 26 C96 36 100 48 98 66 Z"
        fill="#fffdf8"
        stroke="#3c4146"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Calico ear patches */}
      <path d="M47 26 C44 36 42 44 43 52 C51 49 57 43 58 36 Z" fill="#b4a69c" />
      <path d="M93 26 C96 36 98 44 97 52 C89 49 83 43 82 36 Z" fill="#d9b8a0" />
      {/* Inner ears */}
      <path d="M50 32 L54 38 L47 40 Z" fill="#f0c8c8" />
      <path d="M90 32 L86 38 L93 40 Z" fill="#f0c8c8" />
      {/* Eyes, nose, blush */}
      <circle cx="58" cy="54" r="3" fill="#3c4146" />
      <circle cx="82" cy="54" r="3" fill="#3c4146" />
      <ellipse cx="51" cy="59" rx="4" ry="2.2" fill="#f3c7c7" opacity="0.7" />
      <ellipse cx="89" cy="59" rx="4" ry="2.2" fill="#f3c7c7" opacity="0.7" />
      <path d="M67 59 Q70 62 73 59" stroke="#3c4146" strokeWidth="2" strokeLinecap="round" fill="none" />
      {/* Open blue book */}
      <path d="M26 70 L70 79 L70 109 L26 98 Z" fill="#9fbcd6" stroke="#3c4146" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M114 70 L70 79 L70 109 L114 98 Z" fill="#b4cde2" stroke="#3c4146" strokeWidth="2.4" strokeLinejoin="round" />
      {/* Book pages top rim */}
      <path d="M29 66 L70 75 L111 66" stroke="#3c4146" strokeWidth="2" strokeLinecap="round" fill="none" />
      {/* Little daisy on book */}
      <circle cx="92" cy="91" r="6" fill="#fffdf8" stroke="#3c4146" strokeWidth="1.4" />
      <circle cx="92" cy="91" r="2.2" fill="#f0ce7a" />
      {/* Paws on top of book */}
      <ellipse cx="48" cy="68" rx="6" ry="4.5" fill="#fffdf8" stroke="#3c4146" strokeWidth="2.2" />
      <ellipse cx="92" cy="68" rx="6" ry="4.5" fill="#fffdf8" stroke="#3c4146" strokeWidth="2.2" />
      {/* Cute mug with flower on right */}
      <rect x="116" y="83" width="22" height="24" rx="5" fill="#e8dfc3" stroke="#3c4146" strokeWidth="2.1" />
      <path d="M138 89 C145 89 145 101 138 101" stroke="#3c4146" strokeWidth="2.1" fill="none" strokeLinecap="round" />
      <path d="M127 83 L127 65" stroke="#5b7553" strokeWidth="2" strokeLinecap="round" />
      <circle cx="127" cy="62" r="5" fill="#fffdf8" stroke="#3c4146" strokeWidth="1.5" />
      <circle cx="127" cy="62" r="2" fill="#f0ce7a" />
      <ellipse cx="121" cy="74" rx="4.5" ry="2.2" transform="rotate(-25 121 74)" fill="#b7cfb0" stroke="#3c4146" strokeWidth="1.4" />
      <ellipse cx="133" cy="72" rx="4.5" ry="2.2" transform="rotate(25 133 72)" fill="#b7cfb0" stroke="#3c4146" strokeWidth="1.4" />
    </svg>
  );
}

export function CatOnBooksSvg({ className = 'w-44 h-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 185 110" fill="none" className={className} aria-hidden="true">
      {/* Sleeping kitten peeking over books */}
      <path
        d="M66 47 C64 31 68 21 71 13 L81 21 C88 19 97 19 104 21 L114 13 C117 21 121 31 119 47 Z"
        fill="#fffdf8"
        stroke="#3c4146"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M71 13 C68 21 66 28 67 34 C74 31 80 27 81 21 Z" fill="#b8aa9f" />
      <path d="M114 13 C117 21 119 28 118 34 C111 31 105 27 104 21 Z" fill="#d9baa3" />
      <path d="M80 35 Q84 31 88 35" stroke="#3c4146" strokeWidth="2.1" strokeLinecap="round" fill="none" />
      <path d="M97 35 Q101 31 105 35" stroke="#3c4146" strokeWidth="2.1" strokeLinecap="round" fill="none" />
      <path d="M90 39 Q92.5 41.5 95 39" stroke="#3c4146" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <ellipse cx="75" cy="40" rx="4" ry="2" fill="#f3c7c7" opacity="0.7" />
      <ellipse cx="110" cy="40" rx="4" ry="2" fill="#f3c7c7" opacity="0.7" />
      {/* Little paws */}
      <ellipse cx="72" cy="47" rx="7" ry="4" fill="#fffdf8" stroke="#3c4146" strokeWidth="2" />
      <ellipse cx="113" cy="47" rx="7" ry="4" fill="#fffdf8" stroke="#3c4146" strokeWidth="2" />
      {/* Top blue book */}
      <rect x="44" y="48" width="96" height="17" rx="5" fill="#aac5dc" stroke="#3c4146" strokeWidth="2.2" />
      <rect x="118" y="51" width="19" height="11" rx="2" fill="#f9f6ee" stroke="#3c4146" strokeWidth="1.5" />
      {/* Middle sage book */}
      <rect x="34" y="65" width="114" height="19" rx="5" fill="#9fb997" stroke="#3c4146" strokeWidth="2.2" />
      <circle cx="91" cy="74.5" r="4" fill="#fffdf8" stroke="#3c4146" strokeWidth="1.4" />
      {/* Bottom oat book */}
      <rect x="30" y="84" width="122" height="18" rx="5" fill="#d9cca9" stroke="#3c4146" strokeWidth="2.2" />
      <rect x="42" y="88" width="18" height="10" rx="2" fill="#fffdf8" opacity="0.8" />
      {/* Sparkles & pencil */}
      <path d="M164 98 L178 92 L176 99 Z" fill="#e5b887" stroke="#3c4146" strokeWidth="1.4" />
      <path d="M150 22 L152 26 L156 28 L152 30 L150 34 L148 30 L144 28 L148 26 Z" fill="#f3dca2" stroke="#3c4146" strokeWidth="1" />
      <circle cx="48" cy="28" r="2.2" fill="#c9d9e8" />
    </svg>
  );
}

export function CatInBoxSvg({ className = 'w-24 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 110 92" fill="none" className={className} aria-hidden="true">
      {/* Ears + head */}
      <path
        d="M32 54 C30 39 34 30 37 22 L46 30 C52 28 58 28 64 30 L73 22 C76 30 80 39 78 54 Z"
        fill="#fffdf8"
        stroke="#3c4146"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <path d="M37 22 C34 30 32 37 33 43 C40 40 45 36 46 30 Z" fill="#d9baa3" />
      <path d="M73 22 C76 30 78 37 77 43 C70 40 65 36 64 30 Z" fill="#b8aa9f" />
      <circle cx="46" cy="43" r="2.6" fill="#3c4146" />
      <circle cx="64" cy="43" r="2.6" fill="#3c4146" />
      <path d="M52 47 Q55 49.5 58 47" stroke="#3c4146" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      {/* Box flaps */}
      <path d="M24 54 L12 48 L22 40 L34 49 Z" fill="#d9c2a3" stroke="#3c4146" strokeWidth="2" strokeLinejoin="round" />
      <path d="M86 54 L98 48 L88 40 L76 49 Z" fill="#d9c2a3" stroke="#3c4146" strokeWidth="2" strokeLinejoin="round" />
      {/* Box front */}
      <rect x="24" y="52" width="62" height="34" rx="4" fill="#ccb291" stroke="#3c4146" strokeWidth="2.2" />
      <circle cx="55" cy="70" r="6" fill="#e9e2ce" stroke="#3c4146" strokeWidth="1.5" />
      <circle cx="55" cy="70" r="2.2" fill="#d7ad63" />
      {/* Tiny lines above ears */}
      <path d="M25 22 L28 28 M84 20 L80 27" stroke="#3c4146" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function BotanicalSprigSvg({ className = 'w-8 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 52" fill="none" className={className} aria-hidden="true">
      <path d="M20 48 C19 32 19 18 20 6" stroke="#454a50" strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="12" cy="14" rx="6" ry="3" transform="rotate(-35 12 14)" fill="#cfe0c7" stroke="#454a50" strokeWidth="1.4" />
      <ellipse cx="28" cy="14" rx="6" ry="3" transform="rotate(35 28 14)" fill="#cfe0c7" stroke="#454a50" strokeWidth="1.4" />
      <ellipse cx="11" cy="27" rx="7" ry="3.2" transform="rotate(-30 11 27)" fill="#b9d1b0" stroke="#454a50" strokeWidth="1.4" />
      <ellipse cx="29" cy="27" rx="7" ry="3.2" transform="rotate(30 29 27)" fill="#b9d1b0" stroke="#454a50" strokeWidth="1.4" />
      <ellipse cx="20" cy="6" rx="3.2" ry="5" fill="#d7e6d0" stroke="#454a50" strokeWidth="1.4" />
    </svg>
  );
}

export function WashiTapeStrip({ color = 'blue', className = '' }: { color?: 'blue' | 'sage'; className?: string }) {
  const bg =
    color === 'blue'
      ? 'repeating-linear-gradient(45deg, #c5d7e8 0px, #c5d7e8 5px, #dce8f2 5px, #dce8f2 10px)'
      : 'repeating-linear-gradient(45deg, #c7dac0 0px, #c7dac0 5px, #dfecda 5px, #dfecda 10px)';
  return (
    <span
      className={`block h-3.5 w-11 rounded-[2px] border border-[#3c4146]/25 shadow-xs pointer-events-none ${className}`}
      style={{ backgroundImage: bg }}
      aria-hidden="true"
    />
  );
}
