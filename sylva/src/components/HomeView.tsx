import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Feather,
  Flower2,
  GraduationCap,
  Heart,
  Leaf,
  Map as MapIcon,
  Music,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Users,
} from 'lucide-react';
import {
  CalendarEvent,
  GallerySnapshot,
  NavSection,
  PlannerNote,
  PlannerSettings,
  PlannerTask,
  PlannerTracker,
  SeasonName,
  SyllabusChapter,
} from '../types';
import {
  CritterAvatarSvg,
  LeafMark,
} from './WoodlandArt';
import { getChapterPercent } from '../data/neetSyllabus';
import {
  NOTEBOOKS_CARD_IMAGE_HD,
  SEASONAL_BANNERS,
  SNAPSHOT_FALLBACK_IMAGE_HD,
  getNextSeason,
  resolveHomeBanner,
} from '../data/seasonalBanners';
import { isSafeImageUrl } from '../utils/image';
import { formatDayMonth, getTodayIso } from '../utils/storage';

interface HomeViewProps {
  settings: PlannerSettings;
  tasks: PlannerTask[];
  events: CalendarEvent[];
  trackers: PlannerTracker[];
  syllabus: SyllabusChapter[];
  snapshots: GallerySnapshot[];
  notes: PlannerNote[];
  onNavigate: (section: NavSection) => void;
  onUpdateSettings: (patch: Partial<PlannerSettings>) => void;
  onIncrementTask: (taskId: string) => void;
  onIncrementTracker: (trackerId: string) => void;
  onQuickAddEvent: (dateIso: string) => void;
  onOpenNote: (note: PlannerNote) => void;
  onOpenNotebookSpread: (spreadId?: string) => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function TaskIcon({ name }: { name: PlannerTask['icon'] }) {
  switch (name) {
    case 'star':
      return <Star className="w-4 h-4 text-[#c89132] fill-[#e5b858]" />;
    case 'leaf':
      return <Leaf className="w-4 h-4 text-[#567c44]" />;
    case 'book':
      return <BookOpen className="w-4 h-4 text-[#93623a]" />;
    case 'coffee':
      return <Coffee className="w-4 h-4 text-[#6d7a82]" />;
    case 'users':
      return <Users className="w-4 h-4 text-[#8c6443]" />;
    case 'heart':
      return <Heart className="w-4 h-4 text-[#c47264]" />;
    case 'sun':
      return <Sun className="w-4 h-4 text-[#cf9533]" />;
    default:
      return <Check className="w-4 h-4 text-[#567c44]" />;
  }
}

function TrackerIcon({ name }: { name: PlannerTracker['icon'] }) {
  const cls = 'w-7 h-7';
  switch (name) {
    case 'book':
      return <BookOpen className={`${cls} text-[#7d5632]`} />;
    case 'leaf':
      return <Leaf className={`${cls} text-[#527841]`} />;
    case 'cup':
      return <Coffee className={`${cls} text-[#8f6743]`} />;
    case 'flower':
      return <Flower2 className={`${cls} text-[#be7268]`} />;
    case 'music':
      return <Music className={`${cls} text-[#647b8c]`} />;
    case 'map':
      return <MapIcon className={`${cls} text-[#587447]`} />;
    case 'heart':
      return <Heart className={`${cls} text-[#bd6e68]`} />;
    default:
      return <Sparkles className={`${cls} text-[#c28e34]`} />;
  }
}

export function HomeView({
  settings,
  tasks,
  events,
  trackers,
  syllabus,
  snapshots,
  notes,
  onNavigate,
  onUpdateSettings,
  onIncrementTask,
  onIncrementTracker,
  onQuickAddEvent,
  onOpenNote,
  onOpenNotebookSpread,
}: HomeViewProps) {
  const [now, setNow] = useState(() => new Date());
  const [calMonth, setCalMonth] = useState(() => new Date());
  const [editingCode, setEditingCode] = useState(false);
  const [codeDraft, setCodeDraft] = useState(settings.plannerCode);
  const todayIso = getTodayIso();

  useEffect(() => {
    setCodeDraft(settings.plannerCode);
  }, [settings.plannerCode]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const syllabusStats = useMemo(() => {
    const calc = (list: SyllabusChapter[]) => {
      if (list.length === 0) return { pct: 0, pending: 0, total: 0 };
      const sum = list.reduce((acc, c) => acc + getChapterPercent(c), 0);
      const pending = list.filter((c) => !c.chapterDone).length;
      return { pct: Math.round(sum / list.length), pending, total: list.length };
    };
    return {
      overall: calc(syllabus),
      physics: calc(syllabus.filter((c) => c.subject === 'Physics')),
      chemistry: calc(syllabus.filter((c) => c.subject === 'Chemistry')),
      nextPending: syllabus.filter((c) => !c.chapterDone).slice(0, 3),
    };
  }, [syllabus]);

  const calendarCells = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso });
    }
    return cells;
  }, [calMonth]);

  const eventDates = useMemo(() => new Set(events.map((e) => e.date)), [events]);

  const nextEvent = useMemo(() => {
    const upcoming = [...events]
      .filter((e) => e.date >= todayIso)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return upcoming[0] ?? events[0] ?? null;
  }, [events, todayIso]);

  const featuredSnapshot =
    snapshots.find((s) => s.id === settings.featuredSnapshotId) ?? snapshots[0];

  const featuredTracker =
    trackers.find((t) => t.id === settings.featuredTrackerId) ?? trackers[0];

  const homeNotes = useMemo(() => {
    const sorted = [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
    return sorted.slice(0, 3);
  }, [notes]);

  const monthLabel = calMonth.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const dateLabel = now.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  const timeLabel = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

  const savePlannerCode = () => {
    onUpdateSettings({ plannerCode: codeDraft.trim() || 'NEET-2026' });
    setEditingCode(false);
  };

  const noteTintClasses: Record<PlannerNote['tint'], string> = {
    parchment: 'bg-[#f4efdf] border-[#dfd5be]',
    honey: 'bg-[#f4e9cf] border-[#e0cfa7]',
    sage: 'bg-[#e6ece0] border-[#c8d4bc]',
    rose: 'bg-[#f4e7e2] border-[#dfc9c0]',
  };

  const activeBanner = resolveHomeBanner(settings);

  const cycleSeason = () => {
    const next: SeasonName = getNextSeason(settings.season);
    onUpdateSettings({
      season: next,
      homeBanner: SEASONAL_BANNERS[next].url,
    });
  };

  const SeasonIcon =
    settings.season === 'Spring'
      ? Flower2
      : settings.season === 'Summer'
        ? Sun
        : settings.season === 'Autumn'
          ? Leaf
          : Snowflake;

  return (
    <div className="flex flex-col min-h-full">
      {/* Top crisp HD seasonal anime hero — full uncropped 16:9 scenery */}
      <header className="relative border-b border-[var(--paper-border)] bg-[var(--paper-card)] overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center">
          {/* Left welcome & controls zone */}
          <div className="flex-1 min-w-0 px-5 sm:px-7 py-5 sm:py-6 flex flex-col justify-between gap-4">
            {/* Compact date / clickable season / clock + profile avatar */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[var(--ink-secondary)] tabular-nums">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <CalendarIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{dateLabel}</span>
                </span>
                <button
                  type="button"
                  onClick={cycleSeason}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2 py-0.5 hover:border-[var(--accent)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                  title={`Switch banner season (${activeBanner.label})`}
                  aria-label={`Banner season: ${settings.season}. Click to switch season banner.`}
                >
                  <SeasonIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="font-medium">{settings.season}</span>
                </button>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="font-mono text-[11.5px]">{timeLabel}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="w-[42px] h-[42px] rounded-full overflow-hidden ring-2 ring-[var(--paper-border)] hover:ring-[var(--accent)] transition-all cursor-pointer shrink-0 bg-[var(--paper-bg)]"
                title={`${settings.userName} — Open profile & Google Drive`}
                aria-label="Open profile and Google Drive"
              >
                {settings.userAvatarUrl && isSafeImageUrl(settings.userAvatarUrl) ? (
                  <img
                    src={settings.userAvatarUrl}
                    alt={settings.userName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <CritterAvatarSvg avatar={settings.userAvatar} size={42} />
                )}
              </button>
            </div>

            {/* Headline & subtitle */}
            <div>
              <div className="flex items-center gap-2.5">
                <LeafMark className="w-7 h-7 text-[var(--accent)] shrink-0" />
                <h1 className="font-display text-3xl sm:text-[34px] leading-tight font-semibold text-[var(--ink)] tracking-tight">
                  {settings.welcomeTitle}
                </h1>
              </div>
              <p className="mt-1.5 text-[14.5px] text-[var(--ink-secondary)] leading-relaxed">
                {settings.welcomeSubtitle}
              </p>
            </div>

            {/* Primary CTA buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenNotebookSpread()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#f9f6ee] text-[13.5px] font-medium shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Open Notebooks</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ai')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-bg)] hover:bg-[var(--accent-soft)]/50 border border-[var(--paper-border)] text-[var(--ink)] text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[var(--gold)]" />
                <span>Ask AI Helper</span>
              </button>
            </div>
          </div>

          {/* Right full uncropped 16:9 HD anime banner showcase */}
          <div className="relative w-full lg:w-[54%] xl:w-[56%] lg:max-w-[680px] aspect-[16/9] shrink-0 overflow-hidden border-t lg:border-t-0 border-[var(--paper-border)] bg-[var(--paper-bg)]">
            <img
              src={activeBanner.url}
              alt={activeBanner.label}
              className="w-full h-full object-cover object-center transition-opacity duration-300"
            />
            {/* Narrow subtle edge blend into the left paper card on laptop/desktop */}
            <div className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[var(--paper-card)] to-transparent" />
          </div>
        </div>
      </header>

      {/* Main Bento Dashboard Grid */}
      <div className="p-4 sm:p-6 flex flex-col gap-5 flex-1">
        {/* Row 1: Overview | Tasks | Latest Snapshot */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Overview Card */}
          <section className="xl:col-span-5 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <LeafMark className="w-4.5 h-4.5 text-[var(--accent)]" />
                <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">Overview</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap"
              >
                Open calendar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 flex-1">
              <div className="sm:col-span-5 flex flex-col gap-3">
                <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 px-3.5 py-2.5">
                  <span className="block text-[11.5px] text-[var(--ink-muted)] mb-1">Daily balance</span>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => onUpdateSettings({ rating: star })}
                          className="p-0.5 cursor-pointer hover:scale-110 transition-transform"
                          aria-label={`Set balance rating to ${star} out of 5`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= settings.rating
                                ? 'text-[#c99238] fill-[#e5b858]'
                                : 'text-[#cfc5ae]'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums">
                      {settings.rating}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 px-3.5 py-2.5">
                  <span className="block text-[11.5px] text-[var(--ink-muted)] mb-0.5">Goal code</span>
                  {editingCode ? (
                    <input
                      type="text"
                      value={codeDraft}
                      onChange={(e) => setCodeDraft(e.target.value)}
                      onBlur={savePlannerCode}
                      onKeyDown={(e) => e.key === 'Enter' && savePlannerCode()}
                      autoFocus
                      maxLength={24}
                      className="w-full bg-white/80 rounded px-1.5 py-0.5 text-[13px] font-mono text-[var(--ink)] border border-[var(--accent)]"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingCode(true)}
                      className="text-left text-[13px] font-mono font-medium text-[var(--ink)] hover:text-[var(--accent)] cursor-pointer truncate w-full"
                    >
                      {settings.plannerCode}
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('syllabus')}
                  className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 hover:border-[var(--accent)]/50 px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                >
                  <span className="block text-[11.5px] text-[var(--ink-muted)] mb-0.5">NEET Syllabus</span>
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ink)] tabular-nums">
                    <GraduationCap className="w-4 h-4 text-[var(--accent)]" />
                    {syllabusStats.overall.pct}%
                  </span>
                </button>
              </div>

              <div className="sm:col-span-7 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between mb-2 px-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))
                      }
                      className="p-1 rounded-lg hover:bg-[var(--paper-bg)] text-[var(--ink-secondary)] cursor-pointer"
                      aria-label="Previous month"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {monthLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))
                      }
                      className="p-1 rounded-lg hover:bg-[var(--paper-bg)] text-[var(--ink-secondary)] cursor-pointer"
                      aria-label="Next month"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-y-0.5 text-center text-[11px] font-medium text-[var(--ink-muted)] mb-1">
                    {WEEKDAYS.map((w, i) => (
                      <span key={i}>{w}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-0.5 text-center">
                    {calendarCells.map((cell, idx) => {
                      if (!cell) return <span key={`empty-${idx}`} className="h-6" />;
                      const isToday = cell.iso === todayIso;
                      const hasEvent = eventDates.has(cell.iso);
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => onQuickAddEvent(cell.iso)}
                          className={`relative h-6 w-6 mx-auto rounded-full text-[11.5px] tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                            isToday
                              ? 'bg-[var(--accent)] text-[#fbf8ef] font-semibold'
                              : hasEvent
                                ? 'bg-[var(--accent-soft)] text-[var(--ink)] font-medium'
                                : 'text-[var(--ink-secondary)] hover:bg-[var(--paper-bg)]'
                          }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="flex items-center gap-3 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-left hover:border-[var(--accent)]/50 cursor-pointer"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold text-[var(--ink)] truncate">
                      {nextEvent ? nextEvent.title : 'No upcoming events yet'}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)] truncate tabular-nums">
                      {nextEvent
                        ? `${formatDayMonth(nextEvent.date)} · ${nextEvent.time}`
                        : 'Click to schedule a study block'}
                    </p>
                  </div>
                  <CritterAvatarSvg avatar="owl" size={34} />
                </button>
              </div>
            </div>
          </section>

          {/* Tasks Card */}
          <section className="xl:col-span-4 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <LeafMark className="w-4.5 h-4.5 text-[var(--accent)]" />
                <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">Tasks</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap"
              >
                View all
              </button>
            </div>

            <div className="flex flex-col gap-3.5 flex-1">
              {tasks.slice(0, 5).map((task) => {
                const pct = Math.min(100, Math.round((task.current / Math.max(1, task.target)) * 100));
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onIncrementTask(task.id)}
                    className="group text-left cursor-pointer rounded-lg p-1 -m-1 hover:bg-[var(--paper-bg)] transition-colors"
                    title="Click to log progress (+1)"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="flex items-center gap-2 min-w-0">
                        <TaskIcon name={task.icon} />
                        <span
                          className={`text-[13.5px] font-medium truncate ${
                            task.completed
                              ? 'line-through text-[var(--ink-muted)]'
                              : 'text-[var(--ink)] group-hover:text-[var(--accent)]'
                          }`}
                        >
                          {task.title}
                        </span>
                      </span>
                      <span className="text-[12px] font-medium text-[var(--ink-secondary)] tabular-nums shrink-0">
                        {task.current} / {task.target}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#e6dfd0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Latest Snapshot Card */}
          <section className="xl:col-span-3 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <LeafMark className="w-4.5 h-4.5 text-[var(--accent)]" />
                <h2 className="font-display text-[19px] font-semibold text-[var(--ink)] truncate">
                  Latest snapshot
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap"
              >
                View all
              </button>
            </div>

            {featuredSnapshot ? (
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="group flex flex-col flex-1 text-left cursor-pointer"
              >
                <div className="rounded-xl overflow-hidden border border-[var(--paper-border)] bg-[var(--paper-bg)] flex-1 min-h-[168px]">
                  {featuredSnapshot.imageUrl && isSafeImageUrl(featuredSnapshot.imageUrl) ? (
                    <img
                      src={featuredSnapshot.imageUrl}
                      alt={featuredSnapshot.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <img
                      src={SNAPSHOT_FALLBACK_IMAGE_HD}
                      alt={featuredSnapshot.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="mt-3">
                  <p className="text-[14px] font-medium text-[var(--ink)] truncate">
                    {featuredSnapshot.title}
                  </p>
                  <p className="text-[12px] text-[var(--ink-muted)] tabular-nums mt-0.5">
                    {formatDayMonth(featuredSnapshot.date)}
                  </p>
                </div>
              </button>
            ) : (
              <div className="flex-1 flex items-center justify-center text-[13px] text-[var(--ink-muted)]">
                Add photos in Vision Board
              </div>
            )}
          </section>
        </div>

        {/* Row 2: Trackers | My Notebooks Map | NEET Syllabus Tracker (replacing Circle!) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* Trackers Card */}
          <section className="xl:col-span-5 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <LeafMark className="w-4.5 h-4.5 text-[var(--accent)]" />
                  <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">Trackers</h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('trackers')}
                  className="text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap"
                >
                  View all
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {trackers.slice(0, 5).map((trk) => (
                  <button
                    key={trk.id}
                    type="button"
                    onClick={() => onIncrementTracker(trk.id)}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 hover:border-[var(--accent)]/60 py-3 px-2 cursor-pointer"
                  >
                    <TrackerIcon name={trk.icon} />
                    <span className="text-[12px] font-medium text-[var(--ink)] truncate w-full text-center">
                      {trk.name}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--ink-secondary)] tabular-nums">
                      {trk.current} / {trk.target}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {featuredTracker && (
              <div className="mt-4 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 px-4 py-3 flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center shrink-0">
                  <TrackerIcon name={featuredTracker.icon} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
                      Goal: {featuredTracker.name}
                    </span>
                    <span className="text-[12px] font-semibold text-[var(--ink-secondary)] tabular-nums shrink-0">
                      {featuredTracker.current} / {featuredTracker.target}
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#e3dccb] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (featuredTracker.current / Math.max(1, featuredTracker.target)) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11.5px] text-[var(--ink-muted)] mt-1 truncate">
                    {featuredTracker.subtitle}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* My Notebook Map Card */}
          <section className="xl:col-span-3 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col">
            <div className="flex items-center gap-2 mb-3.5">
              <LeafMark className="w-4.5 h-4.5 text-[var(--accent)]" />
              <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">
                My notebooks
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onOpenNotebookSpread()}
              className="group flex-1 min-h-[168px] rounded-xl overflow-hidden border border-[var(--paper-border)] bg-[var(--paper-bg)] relative cursor-pointer text-left"
              aria-label="Open notebooks"
            >
              <img
                src={NOTEBOOKS_CARD_IMAGE_HD}
                alt="Open spiral notebook beside an ocean-view window"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="absolute bottom-2.5 left-2.5 right-2.5 rounded-lg bg-[var(--paper-card)]/90 backdrop-blur-[2px] border border-[var(--paper-border)] px-2.5 py-1.5 text-[11.5px] font-medium text-[var(--ink)] flex items-center justify-between shadow-sm">
                <span>Spiral notes &amp; sketches</span>
                <BookOpen className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenNotebookSpread()}
              className="mt-3.5 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#f9f6ee] text-[13.5px] font-medium whitespace-nowrap cursor-pointer"
            >
              <span>Open notebooks</span>
              <LeafMark className="w-3.5 h-3.5" />
            </button>
          </section>

          {/* NEET Syllabus Tracker Summary Card */}
          <section className="xl:col-span-4 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center gap-2">
                  <LeafMark className="w-4.5 h-4.5 text-[var(--accent)]" />
                  <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">
                    Syllabus tracker
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('syllabus')}
                  className="text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap"
                >
                  View all
                </button>
              </div>

              <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 p-3.5 mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
                    NEET Overall Progress
                  </span>
                  <span className="font-display text-[18px] font-semibold text-[var(--accent)] tabular-nums">
                    {syllabusStats.overall.pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#e3dccb] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                    style={{ width: `${syllabusStats.overall.pct}%` }}
                  />
                </div>
                <p className="text-[11.5px] text-[var(--ink-muted)] mt-1.5 tabular-nums">
                  {syllabusStats.overall.pending} chapters pending of {syllabusStats.overall.total}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 p-2.5">
                  <div className="flex items-center justify-between text-[12px] mb-1">
                    <span className="font-medium text-[var(--ink)]">Physics</span>
                    <span className="font-semibold text-[#55708a] tabular-nums">
                      {syllabusStats.physics.pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#e0e6e9] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#55708a]"
                      style={{ width: `${syllabusStats.physics.pct}%` }}
                    />
                  </div>
                  <span className="block text-[10.5px] text-[var(--ink-muted)] mt-1 tabular-nums">
                    {syllabusStats.physics.pending} pending
                  </span>
                </div>

                <div className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]/80 p-2.5">
                  <div className="flex items-center justify-between text-[12px] mb-1">
                    <span className="font-medium text-[var(--ink)]">Chemistry</span>
                    <span className="font-semibold text-[#9c6639] tabular-nums">
                      {syllabusStats.chemistry.pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#eae2d6] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#9c6639]"
                      style={{ width: `${syllabusStats.chemistry.pct}%` }}
                    />
                  </div>
                  <span className="block text-[10.5px] text-[var(--ink-muted)] mt-1 tabular-nums">
                    {syllabusStats.chemistry.pending} pending
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('syllabus')}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#f9f6ee] text-[13.5px] font-medium cursor-pointer whitespace-nowrap"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Open syllabus</span>
            </button>
          </section>
        </div>

        {/* Row 3: Notes Strip */}
        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2">
              <LeafMark className="w-4.5 h-4.5 text-[var(--accent)]" />
              <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">Notes</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="text-[12.5px] font-medium text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer whitespace-nowrap"
            >
              View all
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {homeNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                onClick={() => onOpenNote(note)}
                className={`group rounded-xl border ${noteTintClasses[note.tint]} p-4 text-left flex items-start justify-between gap-3 hover:border-[var(--accent)]/60 transition-colors cursor-pointer`}
              >
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-[15px] font-semibold text-[var(--ink)] truncate mb-1">
                    {note.title}
                  </h3>
                  <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)] whitespace-pre-line line-clamp-3">
                    {note.content}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-full bg-white/60 flex items-center justify-center shrink-0 mt-1">
                  {note.icon === 'bag' ? (
                    <ShoppingBag className="w-4.5 h-4.5 text-[#a47435]" />
                  ) : note.icon === 'feather' ? (
                    <Feather className="w-4.5 h-4.5 text-[#b56654]" />
                  ) : (
                    <Leaf className="w-4.5 h-4.5 text-[#587447]" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
