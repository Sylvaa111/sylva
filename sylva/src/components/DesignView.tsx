import React, { useState } from 'react';
import { Download, ImagePlus, RotateCcw, Upload, X } from 'lucide-react';
import {
  CritterAvatar,
  CustomSticker,
  PaperStyle,
  PlannerSettings,
  PlannerState,
  PlannerTheme,
  SeasonName,
  SpiralFinish,
} from '../types';
import { CritterAvatarSvg, LeafMark } from './WoodlandArt';
import { Modal } from './Modal';
import {
  HD_BANNER_LIST,
  SEASONAL_BANNERS,
  SEASON_ORDER,
  resolveHomeBanner,
} from '../data/seasonalBanners';
import { compressImageFile, isSafeImageUrl } from '../utils/image';
import { makeId } from '../utils/storage';

interface DesignViewProps {
  settings: PlannerSettings;
  fullState: PlannerState;
  onUpdateSettings: (patch: Partial<PlannerSettings>) => void;
  onAddCustomSticker: (sticker: CustomSticker) => void;
  onDeleteCustomSticker: (id: string) => void;
  onExportBackup: () => void;
  onImportState: (state: PlannerState) => void;
  onResetState: () => void;
  onNotify: (msg: string) => void;
}

const THEMES: { id: PlannerTheme; name: string; spine: string; accent: string; paper: string }[] = [
  { id: 'sherwood', name: 'Sylva Pine', spine: '#2e412e', accent: '#587447', paper: '#f8f4e9' },
  { id: 'autumn', name: 'Autumn Maple', spine: '#462f26', accent: '#9c5634', paper: '#faf3e8' },
  { id: 'sage', name: 'Misty Sage', spine: '#364b48', accent: '#4c746e', paper: '#f5f7f3' },
  { id: 'lavender', name: 'Lavender Dusk', spine: '#3b354b', accent: '#685b8a', paper: '#f7f4f9' },
  { id: 'strawberry', name: 'Strawberry Milk', spine: '#7a4754', accent: '#c26c82', paper: '#fcf4f6' },
  { id: 'matcha', name: 'Matcha Cream', spine: '#455939', accent: '#6c8f4f', paper: '#f7f9f2' },
  { id: 'blueberry', name: 'Blueberry Cloud', spine: '#364860', accent: '#4e739e', paper: '#f4f7fb' },
  { id: 'honey', name: 'Honey Oat', spine: '#6b522c', accent: '#c48c2d', paper: '#fbf6e9' },
  { id: 'peach', name: 'Peach Blossom', spine: '#784b3e', accent: '#cc795e', paper: '#fcf4f0' },
  { id: 'ocean', name: 'Ocean Breeze', spine: '#1e4656', accent: '#2b7a8c', paper: '#f4fafc' },
  { id: 'midnight', name: 'Midnight Ink', spine: '#1f2838', accent: '#3d5278', paper: '#f3f5f9' },
];

const SPIRALS: { id: SpiralFinish; name: string; swatch: string }[] = [
  { id: 'brass', name: 'Antique Brass', swatch: '#b78d4a' },
  { id: 'silver', name: 'Brushed Silver', swatch: '#9da4ab' },
  { id: 'copper', name: 'Rose Copper', swatch: '#b7765a' },
  { id: 'pine', name: 'Matte Pine', swatch: '#51664c' },
];

const SEASONS: SeasonName[] = SEASON_ORDER;
const PAPERS: { id: PaperStyle; label: string }[] = [
  { id: 'lined', label: 'Wide Lined' },
  { id: 'narrow', label: 'Narrow' },
  { id: 'dots', label: 'Dot Grid' },
  { id: 'grid', label: 'Graph' },
  { id: 'blank', label: 'Blank' },
];
const USER_AVATARS: CritterAvatar[] = ['ranger', 'deer', 'fox', 'bear', 'bunny', 'owl'];

export function DesignView({
  settings,
  fullState,
  onUpdateSettings,
  onAddCustomSticker,
  onDeleteCustomSticker,
  onExportBackup,
  onImportState,
  onResetState,
  onNotify,
}: DesignViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [packName, setPackName] = useState('My Pack');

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

  const handleStickerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imageUrl = await compressImageFile(file, 260, 0.86);
      onAddCustomSticker({
        id: makeId('cst'),
        label: file.name.replace(/\.[^/.]+$/, '').slice(0, 18) || 'Sticker',
        pack: packName.trim() || 'My Pack',
        imageUrl,
      });
      onNotify('Custom sticker saved to your pack!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Could not upload sticker.');
    }
  };

  const handleExport = () => {
    onExportBackup();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as PlannerState;
        if (
          parsed &&
          parsed.settings &&
          (Array.isArray(parsed.notebooks) || Array.isArray(parsed.notebookPages))
        ) {
          onImportState(parsed);
          onNotify('Planner backup restored.');
        } else {
          onNotify('That file does not look like a valid planner backup.');
        }
      } catch {
        onNotify('Could not read that backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      <div>
        <div className="flex items-center gap-2">
          <LeafMark className="w-5 h-5 text-[var(--accent)]" />
          <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
            Design Your Planner
          </h1>
        </div>
        <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
          Upload your profile photo, build custom sticker packs, customize colors, spiral finish, and backups.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Identity & Custom Profile Picture */}
        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Cover & Profile
          </h2>

          <div className="flex items-center gap-4 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-3.5">
            <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-[var(--accent)]/40 shrink-0 bg-white">
              {settings.userAvatarUrl && isSafeImageUrl(settings.userAvatarUrl) ? (
                <img
                  src={settings.userAvatarUrl}
                  alt={settings.userName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <CritterAvatarSvg avatar={settings.userAvatar} size={64} />
              )}
            </div>
            <div className="flex flex-col gap-1.5 min-w-0">
              <span className="text-[13px] font-semibold text-[var(--ink)]">Profile picture</span>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12px] font-medium cursor-pointer whitespace-nowrap">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Upload from files</span>
                  <input type="file" accept="image/*" onChange={handleProfileUpload} className="hidden" />
                </label>
                {settings.userAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ userAvatarUrl: undefined })}
                    className="px-2.5 py-1.5 rounded-xl border border-[var(--paper-border)] text-[12px] text-[var(--ink-secondary)] cursor-pointer"
                  >
                    Use icon
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                Planner name
              </label>
              <input
                type="text"
                value={settings.plannerName}
                onChange={(e) => onUpdateSettings({ plannerName: e.target.value })}
                maxLength={20}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
                Sign subtitle
              </label>
              <input
                type="text"
                value={settings.plannerLabel}
                onChange={(e) => onUpdateSettings({ plannerLabel: e.target.value })}
                maxLength={20}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
              Welcome headline
            </label>
            <input
              type="text"
              value={settings.welcomeTitle}
              onChange={(e) => onUpdateSettings({ welcomeTitle: e.target.value })}
              maxLength={40}
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1">
              Welcome subtitle
            </label>
            <input
              type="text"
              value={settings.welcomeSubtitle}
              onChange={(e) => onUpdateSettings({ welcomeSubtitle: e.target.value })}
              maxLength={90}
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
              Or pick a built-in avatar
            </label>
            <div className="flex flex-wrap gap-2">
              {USER_AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => onUpdateSettings({ userAvatar: av, userAvatarUrl: undefined })}
                  className={`rounded-full p-0.5 cursor-pointer transition-all ${
                    !settings.userAvatarUrl && settings.userAvatar === av
                      ? 'ring-2 ring-[var(--accent)] scale-105'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <CritterAvatarSvg avatar={av} size={42} />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Visual Theme & Binding */}
        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)] mb-3">
              Color Palette
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    settings.theme === t.id
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--paper-bg)]'
                      : 'border-[var(--paper-border)] hover:bg-[var(--paper-bg)]/60'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: t.spine }} />
                    <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: t.accent }} />
                    <span className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: t.paper }} />
                  </div>
                  <span className="text-[12.5px] font-medium text-[var(--ink)] leading-tight block truncate">
                    {t.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)] mb-2.5">
              Spiral Ring Finish
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SPIRALS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onUpdateSettings({ spiralFinish: s.id })}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border py-2.5 px-2 cursor-pointer ${
                    settings.spiralFinish === s.id
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
                      : 'border-[var(--paper-border)] hover:bg-[var(--paper-bg)]'
                  }`}
                >
                  <span className="w-7 h-3.5 rounded-full border border-black/15" style={{ backgroundColor: s.swatch }} />
                  <span className="text-[11.5px] font-medium text-[var(--ink)] text-center leading-tight">
                    {s.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <h3 className="text-[13px] font-semibold text-[var(--ink)] mb-2">Banner season</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {SEASONS.map((season) => (
                  <button
                    key={season}
                    type="button"
                    onClick={() => {
                      const nextBanner = SEASONAL_BANNERS[season];
                      onUpdateSettings({ season, homeBanner: nextBanner.url });
                      onNotify(`Banner season set to ${season} — ${nextBanner.label}.`);
                    }}
                    className={`px-3 py-1.5 rounded-lg border text-[12.5px] font-medium cursor-pointer transition-colors ${
                      settings.season === season
                        ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                        : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)] hover:border-[var(--accent)]/60'
                    }`}
                  >
                    {season}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-[13px] font-semibold text-[var(--ink)] mb-2">Default paper</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {PAPERS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onUpdateSettings({ defaultPaper: p.id })}
                    className={`px-3 py-1.5 rounded-lg border text-[12.5px] font-medium cursor-pointer ${
                      settings.defaultPaper === p.id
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
        </section>
      </div>

      {/* Home Banner Picker (HD Seasonal Anime Scenes) */}
      <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Home Banner Scene (HD)
          </h2>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            Each season swaps your Home banner to a crisp full-screen anime coastal scene. You can also click the season label right on Home to cycle through them.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 min-w-0">
          {HD_BANNER_LIST.map((b) => {
            const active = resolveHomeBanner(settings).url === b.url;
            return (
              <button
                key={b.season}
                type="button"
                onClick={() => {
                  onUpdateSettings({ season: b.season, homeBanner: b.url });
                  onNotify(`Banner set to ${b.label} (${b.season}).`);
                }}
                className={`group min-w-0 rounded-xl overflow-hidden border-2 text-left cursor-pointer transition-all bg-[var(--paper-bg)] ${
                  active
                    ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/30'
                    : 'border-[var(--paper-border)] hover:border-[var(--accent)]/50'
                }`}
              >
                <div className="aspect-[16/9] overflow-hidden bg-[var(--paper-bg)]">
                  <img
                    src={b.url}
                    alt={b.label}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="px-3 py-2 min-w-0">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wide text-[var(--accent)]">
                    {b.season}
                  </span>
                  <span className="block text-[12.5px] font-semibold text-[var(--ink)] leading-snug">
                    {b.label}
                  </span>
                  <span className="block text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                    {b.description}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Custom Sticker Pack Uploader */}
      <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Custom Sticker Pack
            </h2>
            <p className="text-[12.5px] text-[var(--ink-secondary)]">
              Upload PNG, WebP, or JPG stickers from your laptop to stamp onto any notebook spread.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={packName}
              onChange={(e) => setPackName(e.target.value)}
              maxLength={20}
              placeholder="Pack name"
              className="w-28 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px]"
            />
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12.5px] font-medium cursor-pointer whitespace-nowrap">
              <Upload className="w-4 h-4" />
              <span>Upload sticker</span>
              <input type="file" accept="image/*" onChange={handleStickerUpload} className="hidden" />
            </label>
          </div>
        </div>

        {fullState.customStickers.length > 0 ? (
          <div className="flex flex-wrap gap-3 pt-1">
            {fullState.customStickers.map((cs) => (
              <div
                key={cs.id}
                className="group relative rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-2 flex flex-col items-center gap-1"
              >
                <img src={cs.imageUrl} alt={cs.label} className="w-12 h-12 object-contain" />
                <span className="text-[10.5px] text-[var(--ink-muted)] max-w-[64px] truncate">
                  {cs.label}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteCustomSticker(cs.id)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-[#3e3426] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer"
                  aria-label={`Delete sticker ${cs.label}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12.5px] text-[var(--ink-muted)]">
            No custom stickers uploaded yet. Add your first one above and it will appear in every notebook's Sticker tray!
          </p>
        )}
      </section>

      {/* Full Backup & Restore */}
      <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Full Data Backup & Restore
            </h2>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-0.5">
              Everything saves locally in this browser. Download one complete backup file to restore all your data on any other device or browser.
            </p>
            {fullState.lastBackupAt && (
              <p className="text-[11.5px] font-medium text-[var(--accent)] mt-1">
                Last backup saved: {fullState.lastBackupAt}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Download Full Backup</span>
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)] text-[13px] font-medium cursor-pointer whitespace-nowrap">
              <Upload className="w-4 h-4" />
              <span>Restore Backup</span>
              <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
            </label>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#dfb8ae] bg-[#f8eae6] text-[#8d4234] text-[13px] font-medium cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 pt-3 border-t border-[var(--paper-border)] text-[11.5px]">
          <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2">
            <span className="text-[var(--ink-muted)] block">Notebooks</span>
            <strong className="text-[13.5px] text-[var(--ink)]">
              {fullState.notebooks.length} ({fullState.notebooks.reduce((s, n) => s + n.pages.length, 0)} pgs)
            </strong>
          </div>
          <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2">
            <span className="text-[var(--ink-muted)] block">Mock Tests</span>
            <strong className="text-[13.5px] text-[var(--ink)]">
              {(fullState.mockTests ?? []).length}
            </strong>
          </div>
          <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2">
            <span className="text-[var(--ink-muted)] block">Study Logs</span>
            <strong className="text-[13.5px] text-[var(--ink)]">
              {(fullState.studyLogs ?? []).length}
            </strong>
          </div>
          <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2">
            <span className="text-[var(--ink-muted)] block">Tasks & Events</span>
            <strong className="text-[13.5px] text-[var(--ink)]">
              {fullState.tasks.length + fullState.events.length}
            </strong>
          </div>
          <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2">
            <span className="text-[var(--ink-muted)] block">Syllabus</span>
            <strong className="text-[13.5px] text-[var(--ink)]">
              {fullState.syllabus.length} ch
            </strong>
          </div>
          <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2">
            <span className="text-[var(--ink-muted)] block">Vision &amp; Stickers</span>
            <strong className="text-[13.5px] text-[var(--ink)]">
              {fullState.snapshots.length +
                fullState.customStickers.length +
                (fullState.visionBoards ?? []).reduce((s, b) => s + b.items.length, 0)}
            </strong>
          </div>
        </div>
      </section>

      <Modal open={confirmReset} title="Reset planner to starter template?" onClose={() => setConfirmReset(false)} maxWidth="max-w-md">
        <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed mb-5">
          This restores the default NEET syllabus, sample notebooks, tasks, notes, and settings.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmReset(false)}
            className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13.5px] text-[var(--ink-secondary)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onResetState();
              setConfirmReset(false);
            }}
            className="px-4 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13.5px] font-medium cursor-pointer"
          >
            Reset planner
          </button>
        </div>
      </Modal>
    </div>
  );
}
