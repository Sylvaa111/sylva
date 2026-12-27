import React from 'react';
import { CritterAvatar, SceneKey, SeasonName, StickerKind } from '../types';

export function LeafMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.8 3.2c-4.7.2-9.6 2-12.5 5.4-2.1 2.4-2.9 5.5-2.6 8.3L2 19.6a1 1 0 0 0 1.4 1.4l2.7-1.7c2.8.3 5.9-.5 8.3-2.6 3.4-2.9 5.2-7.8 5.4-12.5a1 1 0 0 0-1-1zm-4.9 11.4c-1.8 1.6-4.2 2.2-6.5 1.8l4.7-4.7a.85.85 0 1 0-1.2-1.2l-4.7 4.7c-.4-2.3.2-4.7 1.8-6.5 2.1-2.4 5.7-3.8 9.2-4.1-.3 3.5-1.7 7.1-4.1 9.2l.8.8z" />
    </svg>
  );
}

export function WoodlandBannerArt({ season }: { season: SeasonName }) {
  const palettes: Record<SeasonName, { skyTop: string; skyBot: string; mist1: string; mist2: string; pine1: string; pine2: string; grass: string; flower1: string; flower2: string; water: string }> = {
    Spring: {
      skyTop: '#d7e6dd',
      skyBot: '#f0ecdc',
      mist1: '#c6d6c3',
      mist2: '#abc1a8',
      pine1: '#4d6f49',
      pine2: '#375639',
      grass: '#90ad6e',
      flower1: '#f4c76c',
      flower2: '#f4eee2',
      water: '#8eb1b4',
    },
    Summer: {
      skyTop: '#cbe2e4',
      skyBot: '#f2edd7',
      mist1: '#b8d1be',
      mist2: '#95b79c',
      pine1: '#416c45',
      pine2: '#2d5234',
      grass: '#7ea65c',
      flower1: '#f7d56e',
      flower2: '#e99680',
      water: '#78a6ad',
    },
    Autumn: {
      skyTop: '#e8dcc9',
      skyBot: '#f5e8cf',
      mist1: '#d8c4ac',
      mist2: '#c0a287',
      pine1: '#8e5a38',
      pine2: '#5d432c',
      grass: '#ad9458',
      flower1: '#df8c46',
      flower2: '#f1d48a',
      water: '#9aaab0',
    },
    Winter: {
      skyTop: '#d6e1e6',
      skyBot: '#eef2f1',
      mist1: '#c7d3d9',
      mist2: '#a8bbc2',
      pine1: '#4a6864',
      pine2: '#334d4b',
      grass: '#d5e0de',
      flower1: '#b3c9d1',
      flower2: '#ffffff',
      water: '#8faab8',
    },
  };
  const p = palettes[season];

  return (
    <svg
      viewBox="0 0 1120 190"
      className="w-full h-full object-cover select-none pointer-events-none"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.skyTop} />
          <stop offset="100%" stopColor={p.skyBot} />
        </linearGradient>
        <linearGradient id="wb-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.water} stopOpacity="0.88" />
          <stop offset="100%" stopColor={p.skyBot} stopOpacity="0.7" />
        </linearGradient>
      </defs>

      <rect width="1120" height="190" fill="url(#wb-sky)" />

      {/* Soft distant hills */}
      <path d="M0 115 Q160 60 320 105 T640 92 T960 110 L1120 88 L1120 190 L0 190 Z" fill={p.mist1} opacity="0.7" />
      <path d="M0 128 Q210 82 410 122 T820 102 T1120 122 L1120 190 L0 190 Z" fill={p.mist2} opacity="0.72" />

      {/* Distant soft evergreens */}
      {[560, 595, 622, 650, 960, 995, 1030, 1068, 1096].map((x, idx) => (
        <g key={x} opacity="0.45">
          <polygon points={`${x},${118 - (idx % 3) * 10} ${x - 14},148 ${x + 14},148`} fill={p.pine2} />
          <polygon points={`${x},${104 - (idx % 3) * 10} ${x - 10},130 ${x + 10},130`} fill={p.pine1} />
        </g>
      ))}

      {/* Calm lake */}
      <path d="M740 148 Q900 138 1120 144 L1120 190 L700 190 Z" fill="url(#wb-water)" />
      <ellipse cx="980" cy="158" rx="46" ry="3" fill="#fff" opacity="0.35" />
      <ellipse cx="910" cy="170" rx="64" ry="2.5" fill="#fff" opacity="0.28" />

      {/* Tiny wooden boat */}
      <g transform="translate(955 142)">
        <path d="M0 10 Q22 20 46 10 L42 16 Q22 24 4 16 Z" fill="#8b623b" />
        <line x1="22" y1="12" x2="22" y2="-10" stroke="#6c4928" strokeWidth="2" />
        <path d="M23 -8 L38 8 L23 8 Z" fill="#f7f1e1" stroke="#b69f7d" strokeWidth="0.6" />
      </g>

      {/* Pine grove on right-center */}
      {[
        { x: 690, s: 1.05 },
        { x: 730, s: 1.25 },
        { x: 774, s: 0.92 },
        { x: 822, s: 0.78 },
        { x: 648, s: 0.8 },
      ].map((t, i) => (
        <g key={i} transform={`translate(${t.x}, ${152}) scale(${t.s})`}>
          <rect x="-4" y="-20" width="8" height="24" rx="2" fill="#6f4d30" />
          <polygon points="0,-92 -28,-46 28,-46" fill={p.pine1} />
          <polygon points="0,-72 -32,-26 32,-26" fill={p.pine2} />
          <polygon points="0,-108 -20,-68 20,-68" fill={p.pine1} />
          {season === 'Winter' && (
            <>
              <polygon points="0,-108 -12,-84 12,-84" fill="#f6f9f9" />
              <polygon points="0,-72 -14,-52 14,-52" fill="#edf4f4" opacity="0.85" />
            </>
          )}
        </g>
      ))}

      {/* Foreground grassy banks */}
      <path d="M0 156 Q220 138 490 158 T870 154 L870 190 L0 190 Z" fill={p.grass} />
      <path d="M0 166 Q300 150 610 172 T1120 168 L1120 190 L0 190 Z" fill={p.pine1} opacity="0.3" />

      {/* String lights from tent to pine */}
      <path d="M770 112 Q810 124 855 106" fill="none" stroke="#5b4630" strokeWidth="1.2" opacity="0.7" />
      {[782, 796, 811, 826, 841].map((x, idx) => (
        <circle key={x} cx={x} cy={115 + Math.sin(idx * 0.9) * 3} r="2.8" fill="#f9dd8b" />
      ))}

      {/* Cozy woodland tent */}
      <g transform="translate(815, 102)">
        <polygon points="48,0 10,58 88,58" fill="#9a8858" stroke="#625233" strokeWidth="1.5" />
        <polygon points="48,0 88,58 112,50 66,2" fill="#7c6e46" stroke="#53462b" strokeWidth="1.2" />
        <polygon points="48,14 34,58 62,58" fill="#3a3322" />
        <circle cx="48" cy="40" r="9" fill="#f7cf75" opacity="0.35" />
        <polygon points="48,26 42,40 54,40" fill="#5e7a4c" opacity="0.85" />
        <line x1="10" y1="58" x2="2" y2="62" stroke="#5a492e" strokeWidth="1.4" />
        <line x1="88" y1="58" x2="96" y2="62" stroke="#5a492e" strokeWidth="1.4" />
      </g>

      {/* Little wooden lantern post */}
      <g transform="translate(792, 134)">
        <rect x="0" y="0" width="3.5" height="24" fill="#63452a" />
        <rect x="-2" y="-6" width="7.5" height="8" rx="1.5" fill="#f7d881" stroke="#63452a" strokeWidth="1" />
      </g>

      {/* Wildflowers along bottom meadow */}
      {[
        { x: 645, y: 164, c: p.flower1 },
        { x: 668, y: 170, c: p.flower2 },
        { x: 696, y: 162, c: p.flower1 },
        { x: 724, y: 172, c: p.flower2 },
        { x: 760, y: 166, c: p.flower1 },
        { x: 790, y: 174, c: p.flower2 },
        { x: 920, y: 176, c: p.flower1 },
        { x: 944, y: 178, c: p.flower2 },
      ].map((f, idx) => (
        <g key={idx}>
          <circle cx={f.x} cy={f.y} r="3.2" fill={f.c} />
          <circle cx={f.x} cy={f.y} r="1.2" fill="#8b6232" />
        </g>
      ))}
    </svg>
  );
}

export function SceneIllustration({ scene, className = 'w-full h-full' }: { scene: SceneKey; className?: string }) {
  if (scene === 'bridge') {
    return (
      <svg viewBox="0 0 420 240" className={`${className} object-cover`} aria-label="Forest bridge scene">
        <defs>
          <linearGradient id="sc-br-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d9e7dc" />
            <stop offset="100%" stopColor="#f0ebd4" />
          </linearGradient>
          <linearGradient id="sc-br-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7caab2" />
            <stop offset="100%" stopColor="#4f7c8a" />
          </linearGradient>
        </defs>
        <rect width="420" height="240" fill="url(#sc-br-sky)" />
        {/* Sunbeams */}
        <polygon points="150,0 240,0 320,240 180,240" fill="#fff6d4" opacity="0.28" />
        {/* Back forest trunks */}
        {[35, 85, 130, 290, 340, 385].map((x, i) => (
          <g key={x}>
            <rect x={x - 10} y="10" width={18 + (i % 2) * 6} height="150" fill={i % 2 === 0 ? '#6e5840' : '#7f674c'} />
            <polygon points={`${x},-5 ${x - 42},88 ${x + 42},88`} fill={i % 2 === 0 ? '#496a42' : '#5b7f4e'} />
            <polygon points={`${x},25 ${x - 46},110 ${x + 46},110`} fill="#3b5a36" />
          </g>
        ))}
        {/* Winding stream */}
        <path d="M160 118 Q210 112 248 128 L315 240 L118 240 Z" fill="url(#sc-br-water)" />
        {/* Shimmer lines */}
        <ellipse cx="212" cy="194" rx="46" ry="3.5" fill="#e8f6f7" opacity="0.45" />
        <ellipse cx="204" cy="216" rx="58" ry="3" fill="#e8f6f7" opacity="0.32" />
        {/* Grass banks */}
        <path d="M0 118 Q105 110 176 142 L136 240 L0 240 Z" fill="#829f5e" />
        <path d="M420 118 Q315 110 244 142 L292 240 L420 240 Z" fill="#779654" />
        {/* Arching wooden footbridge */}
        <path d="M78 158 Q210 86 344 158 L344 176 Q210 108 78 176 Z" fill="#9c7246" stroke="#5d3f22" strokeWidth="2" />
        <path d="M84 134 Q210 66 336 134" fill="none" stroke="#6c4927" strokeWidth="5" strokeLinecap="round" />
        {[104, 144, 184, 224, 264, 304].map((x) => (
          <line key={x} x1={x} y1={134 - Math.sin(((x - 84) / 252) * Math.PI) * 34} x2={x} y2={160 - Math.sin(((x - 84) / 252) * Math.PI) * 34} stroke="#5d3f22" strokeWidth="3.5" />
        ))}
        {/* Wildflowers */}
        {[[42, 178], [62, 198], [94, 214], [326, 206], [358, 186], [386, 212], [28, 220], [116, 192], [306, 176]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="5" fill={i % 2 === 0 ? '#f6e7c1' : '#e9b86c'} />
            <circle cx={x} cy={y} r="2" fill="#8d6232" />
          </g>
        ))}
      </svg>
    );
  }

  if (scene === 'camp') {
    return (
      <svg viewBox="0 0 420 240" className={`${className} object-cover`} aria-label="Lakeside camp scene">
        <rect width="420" height="240" fill="#d9e5dc" />
        <circle cx="322" cy="56" r="28" fill="#f9e6b2" />
        <path d="M0 132 Q120 82 260 124 T420 112 L420 240 L0 240 Z" fill="#9fb99b" />
        <rect x="0" y="150" width="420" height="90" fill="#81a3a8" />
        <path d="M0 162 Q130 144 260 166 L260 240 L0 240 Z" fill="#7c9c5e" />
        {[46, 94, 344, 384].map((x, i) => (
          <g key={x}>
            <rect x={x - 5} y="108" width="10" height="58" fill="#684a31" />
            <polygon points={`${x},${48 + (i % 2) * 12} ${x - 32},120 ${x + 32},120`} fill="#3f613d" />
            <polygon points={`${x},${32 + (i % 2) * 12} ${x - 22},88 ${x + 22},88`} fill="#547a4b" />
          </g>
        ))}
        <polygon points="185,96 122,184 248,184" fill="#b3925d" stroke="#5f4a2b" strokeWidth="2" />
        <polygon points="185,120 162,184 208,184" fill="#3b3222" />
        <circle cx="185" cy="156" r="14" fill="#f9d876" opacity="0.5" />
      </svg>
    );
  }

  if (scene === 'meadow') {
    return (
      <svg viewBox="0 0 420 240" className={`${className} object-cover`} aria-label="Wildflower meadow scene">
        <rect width="420" height="240" fill="#e9efdf" />
        <circle cx="96" cy="58" r="24" fill="#f9e2a4" />
        <path d="M0 120 Q180 78 420 126 L420 240 L0 240 Z" fill="#b4c89b" />
        <path d="M0 156 Q210 112 420 152 L420 240 L0 240 Z" fill="#86a564" />
        {[36, 78, 128, 174, 212, 260, 304, 348, 388].map((x, i) => (
          <g key={x}>
            <line x1={x} y1="220" x2={x + (i % 2 ? 4 : -4)} y2={166 + (i % 3) * 12} stroke="#4e6e3e" strokeWidth="2" />
            <circle cx={x + (i % 2 ? 4 : -4)} cy={164 + (i % 3) * 12} r="7" fill={['#f6e9c8', '#eab86c', '#d88e7d'][i % 3]} />
            <circle cx={x + (i % 2 ? 4 : -4)} cy={164 + (i % 3) * 12} r="2.5" fill="#7c562c" />
          </g>
        ))}
      </svg>
    );
  }

  if (scene === 'cabin') {
    return (
      <svg viewBox="0 0 420 240" className={`${className} object-cover`} aria-label="Cozy cabin scene">
        <rect width="420" height="240" fill="#e4e8dc" />
        <path d="M0 148 Q220 116 420 146 L420 240 L0 240 Z" fill="#88a26a" />
        {[58, 360].map((x) => (
          <g key={x}>
            <rect x={x - 7} y="106" width="14" height="62" fill="#63452a" />
            <polygon points={`${x},34 ${x - 40},126 ${x + 40},126`} fill="#3b5a38" />
          </g>
        ))}
        {/* Cabin */}
        <rect x="136" y="114" width="148" height="82" rx="4" fill="#9a6b42" stroke="#5d3d20" strokeWidth="2" />
        <polygon points="116,118 210,58 304,118" fill="#5e4430" stroke="#402c1d" strokeWidth="2" />
        <rect x="192" y="146" width="36" height="50" rx="4" fill="#614127" />
        <rect x="150" y="136" width="28" height="24" rx="2" fill="#f9dd8e" stroke="#5d3d20" strokeWidth="2" />
        <rect x="242" y="136" width="28" height="24" rx="2" fill="#f9dd8e" stroke="#5d3d20" strokeWidth="2" />
        <rect x="246" y="64" width="16" height="28" fill="#6a4f3b" />
        <circle cx="256" cy="52" r="7" fill="#f6f2e8" opacity="0.7" />
        <circle cx="266" cy="38" r="9" fill="#f6f2e8" opacity="0.55" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 420 240" className={`${className} object-cover`} aria-label="Woodland pond scene">
      <rect width="420" height="240" fill="#dbe5dc" />
      <path d="M0 112 Q200 72 420 118 L420 240 L0 240 Z" fill="#8fa77a" />
      <ellipse cx="210" cy="176" rx="146" ry="44" fill="#7da7ae" stroke="#62868c" strokeWidth="2" />
      <ellipse cx="164" cy="174" rx="18" ry="6" fill="#5e874b" />
      <ellipse cx="248" cy="184" rx="22" ry="7" fill="#6b9656" />
      <circle cx="168" cy="170" r="5" fill="#efb9b0" />
      <circle cx="252" cy="179" r="5" fill="#f6e7c1" />
    </svg>
  );
}

export function IslandMapPreview({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full h-full min-h-[175px] rounded-xl overflow-hidden border border-[#b9c6bd] bg-[#9cb9b9] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      aria-label="Open spiral notebook spread"
    >
      <svg viewBox="0 0 360 220" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]">
        {/* Sea */}
        <rect width="360" height="220" fill="#90b4b5" />
        {/* Foam outline */}
        <path d="M40 42 Q80 18 160 22 T292 34 Q332 52 332 108 T310 182 Q262 204 180 198 T54 186 Q24 156 26 98 Z" fill="#b7d2cf" />
        {/* Sand shore */}
        <path d="M48 48 Q84 28 160 32 T284 44 Q320 62 320 110 T300 174 Q256 194 180 188 T62 178 Q34 152 36 102 Z" fill="#e6d6a9" />
        {/* Island meadow */}
        <path d="M58 58 Q94 38 162 42 T276 54 Q310 70 308 112 T288 164 Q248 182 182 178 T72 168 Q46 146 48 104 Z" fill="#89aa68" />
        {/* Upper hill */}
        <path d="M74 62 Q150 42 266 64 Q276 92 220 96 Q152 88 86 104 Z" fill="#739453" />
        {/* River */}
        <path d="M180 42 Q196 86 154 108 T176 184" fill="none" stroke="#8cb6bc" strokeWidth="18" strokeLinecap="round" />
        {/* Dirt paths */}
        <path d="M98 114 Q158 134 218 122 T278 148" fill="none" stroke="#dfc792" strokeWidth="8" strokeLinecap="round" />
        <path d="M182 178 L182 128" fill="none" stroke="#dfc792" strokeWidth="7" strokeLinecap="round" />
        {/* Trees */}
        {[[82, 76], [108, 66], [244, 72], [272, 86], [88, 146], [116, 158], [268, 128], [286, 114]].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="9" fill="#4f7443" />
            <circle cx={x - 3} cy={y - 3} r="5" fill="#638c52" />
          </g>
        ))}
        {/* Little cottages */}
        {[
          { x: 120, y: 112, roof: '#b56e52' },
          { x: 222, y: 108, roof: '#6f8594' },
          { x: 244, y: 146, roof: '#b78b4b' },
          { x: 170, y: 122, roof: '#5e7a4c' },
        ].map((h, i) => (
          <g key={i} transform={`translate(${h.x}, ${h.y})`}>
            <rect x="-8" y="-3" width="16" height="11" rx="1.5" fill="#f7f1e1" stroke="#6c563a" strokeWidth="1" />
            <polygon points="-10,-2 0,-11 10,-2" fill={h.roof} stroke="#4e3d28" strokeWidth="1" />
          </g>
        ))}
        {/* Pier */}
        <rect x="172" y="182" width="20" height="22" rx="2" fill="#9c7345" stroke="#5f4224" strokeWidth="1" />
      </svg>
    </button>
  );
}

export function CritterAvatarSvg({ avatar, size = 48 }: { avatar: CritterAvatar; size?: number }) {
  const configs: Record<CritterAvatar, { bg: string; face: string; ear: string; accent: string }> = {
    deer: { bg: '#ead9c6', face: '#d28b52', ear: '#b8723d', accent: '#f6e6d4' },
    fawn: { bg: '#e9e2d2', face: '#c28b5e', ear: '#9f6a41', accent: '#f5ebdf' },
    bear: { bg: '#e6dfd3', face: '#efe9dd', ear: '#d8ceb9', accent: '#6d5742' },
    fox: { bg: '#ebe0d3', face: '#d97843', ear: '#a64d24', accent: '#fbf2e6' },
    bunny: { bg: '#ebe2dc', face: '#c87e52', ear: '#a66039', accent: '#faefe6' },
    owl: { bg: '#e2e6de', face: '#8d7a64', ear: '#6b5a47', accent: '#efe7d8' },
    otter: { bg: '#dce8ea', face: '#7da9be', ear: '#5d8499', accent: '#edf4f6' },
    frog: { bg: '#e0eadc', face: '#82aa6e', ear: '#668c54', accent: '#eef4e7' },
    hedgehog: { bg: '#ebe3d5', face: '#b79772', ear: '#8c6d4b', accent: '#f8f0e2' },
    ranger: { bg: '#e4e8d5', face: '#f0cdb0', ear: '#6e5238', accent: '#567847' },
  };
  const c = configs[avatar];

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="rounded-full shrink-0" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill={c.bg} />
      {avatar === 'ranger' ? (
        <>
          <circle cx="32" cy="37" r="15" fill={c.face} />
          <path d="M16 32 Q16 20 32 20 Q48 20 48 32" fill={c.ear} />
          <path d="M13 28 L33 10 L51 28 Z" fill={c.accent} stroke="#3c5631" strokeWidth="1.5" />
          <line x1="40" y1="18" x2="49" y2="10" stroke="#c88d3a" strokeWidth="3" strokeLinecap="round" />
          <circle cx="26" cy="37" r="2.2" fill="#3a2f24" />
          <circle cx="38" cy="37" r="2.2" fill="#3a2f24" />
          <path d="M29 43 Q32 46 35 43" fill="none" stroke="#855a44" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="22" cy="41" r="2.5" fill="#e69e8a" opacity="0.55" />
          <circle cx="42" cy="41" r="2.5" fill="#e69e8a" opacity="0.55" />
        </>
      ) : avatar === 'bunny' ? (
        <>
          <ellipse cx="22" cy="18" rx="6" ry="13" fill={c.ear} />
          <ellipse cx="42" cy="18" rx="6" ry="13" fill={c.ear} />
          <ellipse cx="22" cy="19" rx="3" ry="8" fill="#ebc0b4" />
          <ellipse cx="42" cy="19" rx="3" ry="8" fill="#ebc0b4" />
          <circle cx="32" cy="39" r="17" fill={c.accent} />
          <path d="M17 31 Q32 22 47 31 L45 38 Q32 30 19 38 Z" fill={c.face} />
          <circle cx="26" cy="39" r="2.4" fill="#2f251b" />
          <circle cx="38" cy="39" r="2.4" fill="#2f251b" />
          <circle cx="32" cy="43" r="2" fill="#d97d72" />
          <path d="M29 46 Q32 49 35 46" fill="none" stroke="#5d4838" strokeWidth="1.5" strokeLinecap="round" />
        </>
      ) : avatar === 'deer' || avatar === 'fawn' ? (
        <>
          <path d="M20 20 L13 10 M16 15 L19 9" stroke="#7c5230" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M44 20 L51 10 M48 15 L45 9" stroke="#7c5230" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="16" cy="28" rx="7" ry="4" transform="rotate(-24 16 28)" fill={c.ear} />
          <ellipse cx="48" cy="28" rx="7" ry="4" transform="rotate(24 48 28)" fill={c.ear} />
          <circle cx="32" cy="38" r="17" fill={c.face} />
          <ellipse cx="32" cy="44" rx="11" ry="8" fill={c.accent} />
          <circle cx="25" cy="36" r="2.4" fill="#2e2318" />
          <circle cx="39" cy="36" r="2.4" fill="#2e2318" />
          <ellipse cx="32" cy="42" rx="3.2" ry="2.2" fill="#473323" />
          <circle cx="24" cy="27" r="1.8" fill={c.accent} opacity="0.85" />
          <circle cx="32" cy="25" r="1.8" fill={c.accent} opacity="0.85" />
          <circle cx="40" cy="27" r="1.8" fill={c.accent} opacity="0.85" />
        </>
      ) : avatar === 'owl' ? (
        <>
          <polygon points="18,22 24,13 28,24" fill={c.ear} />
          <polygon points="46,22 40,13 36,24" fill={c.ear} />
          <circle cx="32" cy="37" r="18" fill={c.face} />
          <circle cx="24" cy="35" r="7.5" fill={c.accent} />
          <circle cx="40" cy="35" r="7.5" fill={c.accent} />
          <circle cx="24" cy="35" r="3" fill="#2e241b" />
          <circle cx="40" cy="35" r="3" fill="#2e241b" />
          <polygon points="32,37 28,44 36,44" fill="#d99a3e" />
        </>
      ) : avatar === 'frog' ? (
        <>
          <circle cx="22" cy="24" r="7" fill={c.face} />
          <circle cx="42" cy="24" r="7" fill={c.face} />
          <circle cx="22" cy="23" r="3" fill="#2a3322" />
          <circle cx="42" cy="23" r="3" fill="#2a3322" />
          <ellipse cx="32" cy="40" rx="19" ry="15" fill={c.face} />
          <ellipse cx="32" cy="45" rx="12" ry="7" fill={c.accent} opacity="0.7" />
          <path d="M24 41 Q32 47 40 41" fill="none" stroke="#3c5231" strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="39" r="3" fill="#e69e8a" opacity="0.5" />
          <circle cx="44" cy="39" r="3" fill="#e69e8a" opacity="0.5" />
        </>
      ) : (
        <>
          <circle cx="19" cy="22" r="7" fill={c.ear} />
          <circle cx="45" cy="22" r="7" fill={c.ear} />
          <circle cx="32" cy="38" r="17.5" fill={c.face} />
          <ellipse cx="32" cy="44" rx="10" ry="7.5" fill={c.accent} />
          <circle cx="25" cy="36" r="2.4" fill="#2d231a" />
          <circle cx="39" cy="36" r="2.4" fill="#2d231a" />
          <ellipse cx="32" cy="41.5" rx="3.2" ry="2.2" fill="#413022" />
          <circle cx="20" cy="40" r="2.6" fill="#df9380" opacity="0.45" />
          <circle cx="44" cy="40" r="2.6" fill="#df9380" opacity="0.45" />
        </>
      )}
    </svg>
  );
}

export function KeeperMascot() {
  return (
    <svg viewBox="0 0 140 132" className="w-28 h-26 mx-auto select-none pointer-events-none" aria-hidden="true">
      {/* Ears */}
      <circle cx="44" cy="30" r="12" fill="#7c5230" />
      <circle cx="96" cy="30" r="12" fill="#7c5230" />
      <circle cx="44" cy="30" r="6" fill="#b98b61" />
      <circle cx="96" cy="30" r="6" fill="#b98b61" />
      {/* Body shirt */}
      <path d="M40 84 Q70 74 100 84 L106 126 L34 126 Z" fill="#6f8964" stroke="#42563b" strokeWidth="2" />
      <path d="M58 80 L70 98 L82 80" fill="#f3ede0" />
      <rect x="64" y="96" width="12" height="16" rx="2" fill="#9c7246" opacity="0.85" />
      {/* Paws */}
      <ellipse cx="34" cy="96" rx="8" ry="12" transform="rotate(28 34 96)" fill="#9c6a42" />
      <ellipse cx="106" cy="84" rx="8" ry="12" transform="rotate(-38 106 84)" fill="#9c6a42" />
      {/* Head */}
      <ellipse cx="70" cy="54" rx="34" ry="29" fill="#9c6a42" stroke="#623f23" strokeWidth="1.5" />
      {/* Mask */}
      <ellipse cx="70" cy="50" rx="24" ry="14" fill="#694326" />
      {/* Eyes */}
      <circle cx="56" cy="50" r="6" fill="#f6f1e4" />
      <circle cx="84" cy="50" r="6" fill="#f6f1e4" />
      <circle cx="57" cy="50" r="3.2" fill="#2c2218" />
      <circle cx="85" cy="50" r="3.2" fill="#2c2218" />
      {/* Nose & smile */}
      <ellipse cx="70" cy="60" rx="5.5" ry="4" fill="#472d18" />
      <path d="M62 67 Q70 73 78 67" fill="none" stroke="#53351d" strokeWidth="2" strokeLinecap="round" />
      {/* Little sprout */}
      <path d="M70 24 Q70 15 62 12 M70 24 Q72 15 79 13" fill="none" stroke="#9ac079" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function StickerGlyph({ kind, className = 'w-9 h-9' }: { kind: StickerKind; className?: string }) {
  switch (kind) {
    case 'leaf':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M32 8C20 8 10 16 8 30l-3 4 4-3c14-2 22-12 23-23z" fill="#6f9458" stroke="#3c5630" strokeWidth="2" strokeLinejoin="round" />
          <path d="M9 31L26 14" stroke="#d5e5c4" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'acorn':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 6c0 3 0 5-2 7" stroke="#5e3e22" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M11 19h18v4c0 7-4 12-9 13-5-1-9-6-9-13v-4z" fill="#c79046" stroke="#694620" strokeWidth="2" />
          <path d="M9 19c0-5 5-8 11-8s11 3 11 8H9z" fill="#7a512d" stroke="#4f331b" strokeWidth="2" />
        </svg>
      );
    case 'mushroom':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="15" y="21" width="10" height="13" rx="4" fill="#f3e9d3" stroke="#7d6448" strokeWidth="2" />
          <path d="M7 22c0-9 6-15 13-15s13 6 13 15H7z" fill="#c96b54" stroke="#753829" strokeWidth="2" />
          <circle cx="15" cy="15" r="2.2" fill="#f8eedc" />
          <circle cx="24" cy="14" r="2.8" fill="#f8eedc" />
          <circle cx="20" cy="19" r="1.8" fill="#f8eedc" />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 5l4.4 9.5 10.4 1.3-7.6 7.2 1.9 10.3L20 28.2l-9.1 5.1 1.9-10.3-7.6-7.2 10.4-1.3z" fill="#e5b34c" stroke="#8f681d" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="8" fill="#ebb752" stroke="#996d22" strokeWidth="1.8" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="20" y1="6" x2="20" y2="9" stroke="#c99335" strokeWidth="2.4" strokeLinecap="round" transform={`rotate(${a} 20 20)`} />
          ))}
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M26 7a13 13 0 1 0 7 23 10.5 10.5 0 0 1-7-23z" fill="#e2d18e" stroke="#8f7d3d" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 33S7 25 7 15a7 7 0 0 1 13-3.5A7 7 0 0 1 33 15c0 10-13 18-13 18z" fill="#cf7f70" stroke="#7c4237" strokeWidth="1.8" />
        </svg>
      );
    case 'cup':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M9 17h18v9a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7v-9z" fill="#f3ead5" stroke="#6f5a42" strokeWidth="2" />
          <path d="M27 19h2a4 4 0 0 1 0 8h-2" fill="none" stroke="#6f5a42" strokeWidth="2" />
          <path d="M15 11c-2 2 2 3 0 5M21 10c-2 2 2 3 0 5" fill="none" stroke="#9e8e74" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'flower':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx="20" cy="12" r="5.5" fill="#f3d8d1" stroke="#b37c70" strokeWidth="1.2" transform={`rotate(${a} 20 20)`} />
          ))}
          <circle cx="20" cy="20" r="5" fill="#e2b04d" stroke="#8f6b24" strokeWidth="1.2" />
        </svg>
      );
    case 'bookmark':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M12 6h16v28l-8-6-8 6V6z" fill="#6b8856" stroke="#3f5430" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'pine':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="17" y="28" width="6" height="7" fill="#6d4a2d" />
          <polygon points="20,6 9,22 31,22" fill="#4f7443" stroke="#2f4929" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="20,14 7,29 33,29" fill="#3f6138" stroke="#284023" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 5l2.8 11.2L34 19l-11.2 2.8L20 33l-2.8-11.2L6 19l11.2-2.8z" fill="#e6b85c" stroke="#966e22" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
  }
}

export const STICKER_OPTIONS: { kind: StickerKind; label: string }[] = [
  { kind: 'leaf', label: 'Leaf' },
  { kind: 'acorn', label: 'Acorn' },
  { kind: 'mushroom', label: 'Mushroom' },
  { kind: 'star', label: 'Star' },
  { kind: 'flower', label: 'Blossom' },
  { kind: 'cup', label: 'Tea Cup' },
  { kind: 'heart', label: 'Heart' },
  { kind: 'moon', label: 'Moon' },
  { kind: 'sun', label: 'Sun' },
  { kind: 'pine', label: 'Pine' },
  { kind: 'bookmark', label: 'Flag' },
  { kind: 'spark', label: 'Spark' },
];
