import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Flame,
  Heart,
  Minus,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  Wand2,
} from 'lucide-react';
import { StudyLogEntry, WeeklyChallengeItem } from '../types';
import { makeId } from '../utils/storage';
import { CatInBoxSvg } from './PastelCatArt';

interface WeeklyChallengesPanelProps {
  challenges: WeeklyChallengeItem[];
  onChangeChallenges: (next: WeeklyChallengeItem[]) => void;
  studyLogs: StudyLogEntry[];
  todayIso: string;
  weekStartIso: string; // YYYY-MM-DD (Monday)
  dailyHourTarget: number;
  onChangeDailyHourTarget: (hours: number) => void;
  onApplyBlueprintToToday: (schedule: Record<string, string>) => void;
  isPastel: boolean;
}

export const DEFAULT_WEEKLY_CHALLENGES: WeeklyChallengeItem[] = [
  {
    id: 'ch-hours',
    title: 'Deep Focus Summit',
    description: 'Auto-tracks your logged study hours across this week.',
    current: 0,
    target: 84,
    unit: 'hrs',
    xp: 350,
    category: 'Hours',
    autoSource: 'weekly_hours',
  },
  {
    id: 'ch-target-days',
    title: 'Target Hour Days',
    description: 'Hit your daily hour goal on 3+ days this week.',
    current: 0,
    target: 3,
    unit: 'days',
    xp: 250,
    category: 'Consistency',
    autoSource: 'target_days',
  },
  {
    id: 'ch-no-zero',
    title: 'Zero Blank Days',
    description: 'Show up and log at least one study session every day (Mon–Sun).',
    current: 0,
    target: 7,
    unit: 'days',
    xp: 220,
    category: 'Consistency',
    autoSource: 'active_days',
  },
  {
    id: 'ch-mock',
    title: 'Timed CBT Mock & Analysis',
    description: 'Complete 1 full timed mock test and review every mistake.',
    current: 0,
    target: 1,
    unit: 'mock',
    xp: 180,
    category: 'Practice',
  },
  {
    id: 'ch-mistakes',
    title: 'Mistake Sweep',
    description: 'Re-solve weak or skipped questions from your notebook.',
    current: 0,
    target: 30,
    unit: 'qs',
    xp: 160,
    category: 'Practice',
  },
  {
    id: 'ch-wellness',
    title: 'Rest, Water & 7+ Hr Sleep',
    description: 'Protect your focus during long days—sleep & short walks count!',
    current: 0,
    target: 7,
    unit: 'days',
    xp: 150,
    category: 'Wellness',
  },
];

const TWELVE_HOUR_BLUEPRINT: { time: string; label: string }[] = [
  { time: '06:00', label: 'Wake up, water, light stretch & plan top 3' },
  { time: '07:00', label: 'Block 1 · Hardest Subject (Physics concepts)' },
  { time: '08:00', label: 'Block 1 · Physics problem solving' },
  { time: '09:00', label: 'Block 1 · Physics review + 15m break' },
  { time: '10:00', label: 'Block 2 · Biology NCERT active recall' },
  { time: '11:00', label: 'Block 2 · Biology PYQs & notes' },
  { time: '12:00', label: 'Block 2 · Biology error log' },
  { time: '13:00', label: 'Lunch + real rest (no screens)' },
  { time: '14:00', label: 'Block 3 · Chemistry theory / Organic' },
  { time: '15:00', label: 'Block 3 · Chemistry reaction drills' },
  { time: '16:00', label: 'Block 3 · Short walk / tea break' },
  { time: '17:00', label: 'Block 4 · Timed Mock / DPP sprint' },
  { time: '18:00', label: 'Block 4 · Analyze wrong & skipped Qs' },
  { time: '19:00', label: 'Dinner + reset' },
  { time: '20:00', label: 'Block 5 · Formula revision & flashcards' },
  { time: '21:00', label: 'Wrap up, tick checkboxes & wind down' },
  { time: '22:00', label: 'Sleep (protect 7–8 hrs for memory!)' },
];

function addDaysIso(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getLevelInfo(xp: number) {
  const levels = [
    { level: 1, title: 'Seedling', min: 0, max: 250 },
    { level: 2, title: 'Trailblazer', min: 250, max: 550 },
    { level: 3, title: 'Scholar', min: 550, max: 900 },
    { level: 4, title: 'Focus Master', min: 900, max: 1300 },
    { level: 5, title: 'Sylva Legend', min: 1300, max: 2000 },
  ];
  for (let i = levels.length - 1; i >= 0; i--) {
    if (xp >= levels[i].min) return levels[i];
  }
  return levels[0];
}

export function WeeklyChallengesPanel({
  challenges,
  onChangeChallenges,
  studyLogs,
  todayIso,
  weekStartIso,
  dailyHourTarget,
  onChangeDailyHourTarget,
  onApplyBlueprintToToday,
  isPastel,
}: WeeklyChallengesPanelProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState(5);
  const [newUnit, setNewUnit] = useState('sessions');
  const [showBlueprint, setShowBlueprint] = useState(true);

  // Real Study Log stats for the active week (Mon..Sun)
  const studyStats = useMemo(() => {
    const weekDates = Array.from({ length: 7 }, (_, i) => addDaysIso(weekStartIso, i));
    const weekSet = new Set(weekDates);
    const byDate: Record<string, number> = {};
    for (const log of studyLogs) {
      byDate[log.date] = (byDate[log.date] || 0) + (log.totalMinutes || 0);
    }

    const totalMinutes = weekDates.reduce((s, d) => s + (byDate[d] || 0), 0);
    const activeDays = weekDates.filter((d) => (byDate[d] || 0) > 0).length;
    const targetDays = weekDates.filter(
      (d) => (byDate[d] || 0) >= dailyHourTarget * 60
    ).length;
    const todayMinutes = byDate[todayIso] || 0;

    // Streak ending today (or yesterday if not logged yet today)
    let streak = 0;
    let cursor = todayMinutes > 0 ? todayIso : addDaysIso(todayIso, -1);
    while ((byDate[cursor] || 0) > 0 && streak < 365) {
      streak++;
      cursor = addDaysIso(cursor, -1);
    }

    return {
      weekDates,
      weekSet,
      weeklyHours: Math.round((totalMinutes / 60) * 10) / 10,
      todayHours: Math.round((todayMinutes / 60) * 10) / 10,
      activeDays,
      targetDays,
      streak,
      byDate,
    };
  }, [studyLogs, weekStartIso, todayIso, dailyHourTarget]);

  const resolvedChallenges = useMemo(() => {
    return challenges.map((ch) => {
      if (ch.autoSource === 'weekly_hours') {
        return {
          ...ch,
          target: Math.max(1, dailyHourTarget * 7),
          current: Math.min(dailyHourTarget * 7, studyStats.weeklyHours),
        };
      }
      if (ch.autoSource === 'active_days') {
        return { ...ch, current: Math.min(ch.target, studyStats.activeDays) };
      }
      if (ch.autoSource === 'target_days') {
        return { ...ch, current: Math.min(ch.target, studyStats.targetDays) };
      }
      return ch;
    });
  }, [challenges, dailyHourTarget, studyStats]);

  const totalPct = useMemo(() => {
    if (resolvedChallenges.length === 0) return 0;
    const sum = resolvedChallenges.reduce(
      (acc, c) => acc + Math.min(1, c.current / Math.max(1, c.target)),
      0
    );
    return Math.round((sum / resolvedChallenges.length) * 100);
  }, [resolvedChallenges]);

  const earnedXp = useMemo(() => {
    return resolvedChallenges.reduce((acc, c) => {
      const ratio = Math.min(1, c.current / Math.max(1, c.target));
      return acc + Math.round(ratio * c.xp);
    }, 0);
  }, [resolvedChallenges]);

  const completedCount = resolvedChallenges.filter((c) => c.current >= c.target).length;
  const levelInfo = getLevelInfo(earnedXp);

  const handleAddChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    onChangeChallenges([
      ...challenges,
      {
        id: makeId('ch'),
        title,
        description: 'Custom weekly challenge',
        current: 0,
        target: Math.max(1, newTarget),
        unit: newUnit.trim() || 'times',
        xp: 120,
        category: 'Practice',
      },
    ]);
    setNewTitle('');
    setNewTarget(5);
  };

  const stepChallenge = (id: string, delta: number) => {
    onChangeChallenges(
      challenges.map((c) => {
        if (c.id !== id || c.autoSource) return c;
        const next = Math.max(0, Math.min(c.target, c.current + delta));
        return { ...c, current: next };
      })
    );
  };

  const toggleChallengeComplete = (id: string) => {
    onChangeChallenges(
      challenges.map((c) => {
        if (c.id !== id || c.autoSource) return c;
        return { ...c, current: c.current >= c.target ? 0 : c.target };
      })
    );
  };

  const handleApplyBlueprint = () => {
    const map: Record<string, string> = {};
    for (const slot of TWELVE_HOUR_BLUEPRINT) {
      map[slot.time] = slot.label;
    }
    onApplyBlueprintToToday(map);
  };

  const cardClass = isPastel
    ? 'rounded-2xl bg-[#fffdf9] border-2 border-[#3c4146]/25 shadow-sm'
    : 'rounded-2xl bg-[#fffdf7] border-2 border-[#b99f6b] shadow-sm';

  return (
    <div className="flex flex-col gap-4">
      {/* Moving Trail Journey Header */}
      <section
        className={`rounded-2xl border-2 p-5 shadow-[0_8px_24px_rgba(48,36,18,0.1)] ${
          isPastel
            ? 'bg-gradient-to-br from-[#eef4fa] via-[#fdfbf5] to-[#ebf3e7] border-[#3c4146]/30'
            : 'bg-gradient-to-br from-[#f6edd2] via-[#fbf6e7] to-[#eae0c2] border-[#8c6b3d]'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <CatInBoxSvg className="w-16 h-14 shrink-0 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--accent)] text-white text-[11px] font-bold tracking-wide uppercase">
                  <Sparkles className="w-3 h-3" />
                  Level {levelInfo.level} · {levelInfo.title}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fae6d7] border border-[#e3bea0] text-[#9b4b1e] text-[11px] font-semibold">
                  <Flame className="w-3 h-3" />
                  {studyStats.streak}-day streak
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[var(--ink)] mt-1">
                Weekly Challenge Journey
              </h2>
              <p className="text-[12.5px] text-[var(--ink-secondary)]">
                {completedCount}/{resolvedChallenges.length} challenges cleared ·{' '}
                <strong className="tabular-nums">{studyStats.weeklyHours} / {dailyHourTarget * 7} hrs</strong> logged this week ·{' '}
                <strong className="tabular-nums">+{earnedXp} XP</strong>
              </p>
            </div>
          </div>

          {/* Daily Target Adjuster */}
          <div className="rounded-xl bg-white/80 border border-[var(--paper-border)] px-3.5 py-2.5 flex items-center gap-3 shrink-0">
            <Clock className="w-4.5 h-4.5 text-[var(--accent)] shrink-0" />
            <div>
              <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Daily Target
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <button
                  type="button"
                  onClick={() => onChangeDailyHourTarget(Math.max(4, dailyHourTarget - 1))}
                  className="w-6 h-6 rounded-md bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center cursor-pointer"
                  aria-label="Decrease daily target"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="font-display text-lg font-bold text-[var(--ink)] tabular-nums w-12 text-center">
                  {dailyHourTarget}h
                </span>
                <button
                  type="button"
                  onClick={() => onChangeDailyHourTarget(Math.min(14, dailyHourTarget + 1))}
                  className="w-6 h-6 rounded-md bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center cursor-pointer"
                  aria-label="Increase daily target"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Visual Moving Stepping-Stone Path */}
        <div className="relative pt-7 pb-3 px-2">
          <div className="h-3 rounded-full bg-[#e3dccb] border border-[#3c4146]/20 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isPastel ? 'bg-gradient-to-r from-[#9cbdd9] to-[#8eb386]' : 'bg-gradient-to-r from-[#6d8746] to-[#d9a441]'
              }`}
              style={{ width: `${Math.max(4, totalPct)}%` }}
            />
          </div>

          {/* Moving Explorer Marker */}
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-500"
            style={{ left: `${Math.min(96, Math.max(4, totalPct))}%` }}
          >
            <span className="rounded-full bg-[var(--accent)] text-white text-[10.5px] font-bold px-2 py-0.5 shadow-sm tabular-nums whitespace-nowrap">
              {totalPct}%
            </span>
            <span className="w-2.5 h-2.5 rotate-45 -mt-1.5 bg-[var(--accent)]" />
          </div>

          {/* 7 day dots */}
          <div className="grid grid-cols-7 gap-1 mt-3 text-center">
            {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((lbl, idx) => {
              const iso = studyStats.weekDates[idx];
              const hrs = Math.round(((studyStats.byDate[iso] || 0) / 60) * 10) / 10;
              const hitTarget = hrs >= dailyHourTarget;
              const hasAny = hrs > 0;
              return (
                <div key={lbl} className="flex flex-col items-center gap-0.5">
                  <span
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-bold transition-colors ${
                      hitTarget
                        ? 'bg-[#5d8246] border-[#3d572c] text-white'
                        : hasAny
                          ? 'bg-[#cfe0c7] border-[#6b8760] text-[#2c3d26]'
                          : 'bg-white/80 border-[#b8aa92] text-[#7a6d59]'
                    }`}
                  >
                    {hitTarget ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : lbl}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--ink-muted)] tabular-nums">
                    {hrs > 0 ? `${hrs}h` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gentle Sustainable High-Hours Note */}
        <div className="mt-2 rounded-xl bg-white/75 border border-[var(--paper-border)] px-3.5 py-2 flex items-start gap-2.5 text-[12px] text-[var(--ink-secondary)]">
          <Heart className="w-4 h-4 text-[#cf5d58] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Pace smart for {dailyHourTarget}h days:</strong> Split study into 4–5 deep blocks with real meals, water, short walks, and 7–8 hrs of sleep—that keeps your focus razor-sharp instead of burning out by mid-week.
            Today logged: <strong className="tabular-nums">{studyStats.todayHours}h / {dailyHourTarget}h</strong>.
          </p>
        </div>
      </section>

      {/* Challenge Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {resolvedChallenges.map((ch) => {
          const pct = Math.min(100, Math.round((ch.current / Math.max(1, ch.target)) * 100));
          const done = ch.current >= ch.target;
          return (
            <section
              key={ch.id}
              className={`${cardClass} p-4 flex flex-col gap-2.5 transition-colors ${
                done ? 'ring-2 ring-[#6d8746]/50' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <button
                    type="button"
                    disabled={Boolean(ch.autoSource)}
                    onClick={() => toggleChallengeComplete(ch.id)}
                    className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-[#566d3e] border-[#435630] text-white'
                        : ch.autoSource
                          ? 'bg-[#eef2ea] border-[#a5b59b] text-transparent cursor-default'
                          : 'bg-white border-[#7a6b56] hover:border-[#566d3e] cursor-pointer'
                    }`}
                    aria-label={ch.autoSource ? 'Auto-tracked from Study Log' : `Toggle ${ch.title}`}
                  >
                    {done && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </button>
                  <div className="min-w-0">
                    <h3 className={`font-display text-[15.5px] font-semibold leading-snug ${done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'}`}>
                      {ch.title}
                    </h3>
                    <p className="text-[11.5px] text-[var(--ink-secondary)] mt-0.5 leading-snug">
                      {ch.description}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#f5e7c2] text-[#7a5418] text-[10.5px] font-bold shrink-0">
                  <Trophy className="w-3 h-3" />+{ch.xp}
                </span>
              </div>

              <div className="h-2.5 rounded-full bg-[#e6dfd0] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    done ? 'bg-[#566d3e]' : isPastel ? 'bg-[#8db3d1]' : 'bg-[var(--accent)]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-mono font-semibold text-[var(--ink-secondary)] tabular-nums">
                  {ch.current} / {ch.target} {ch.unit}
                  {ch.autoSource && (
                    <span className="ml-1.5 text-[10.5px] font-sans font-normal text-[var(--accent)]">
                      (auto-synced)
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-1">
                  {!ch.autoSource && (
                    <>
                      <button
                        type="button"
                        onClick={() => stepChallenge(ch.id, -1)}
                        className="w-6 h-6 rounded-md bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center cursor-pointer"
                        aria-label={`Decrease ${ch.title}`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => stepChallenge(ch.id, 1)}
                        className="w-6 h-6 rounded-md bg-[var(--accent)] text-white flex items-center justify-center cursor-pointer"
                        aria-label={`Increase ${ch.title}`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onChangeChallenges(challenges.filter((item) => item.id !== ch.id))}
                        className="p-1 text-[var(--ink-muted)] hover:text-[#9f4a3c] cursor-pointer ml-1"
                        aria-label={`Delete ${ch.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Add Custom Challenge + 12-Hr Day Blueprint */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form onSubmit={handleAddChallenge} className={`lg:col-span-5 ${cardClass} p-4 flex flex-col gap-2.5`}>
          <h3 className="font-display text-base font-semibold text-[var(--ink)]">
            Add Your Own Weekly Challenge
          </h3>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Revise 10 Inorganic reactions daily"
            className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-[var(--ink-muted)] mb-0.5">Target count</label>
              <input
                type="number"
                min={1}
                max={200}
                value={newTarget}
                onChange={(e) => setNewTarget(Number(e.target.value) || 1)}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-1.5 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[var(--ink-muted)] mb-0.5">Unit</label>
              <input
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="sessions / pages / Qs"
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-1.5 text-[13px]"
              />
            </div>
          </div>
          <button
            type="submit"
            className="mt-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Challenge</span>
          </button>
        </form>

        <section className={`lg:col-span-7 ${cardClass} p-4 flex flex-col gap-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[var(--ink)]">
                How to Hit 12–13 Hrs Sustainably (Block Blueprint)
              </h3>
              <p className="text-[12px] text-[var(--ink-secondary)]">
                5 calm focus blocks with built-in meals, short breaks &amp; 7–8h sleep.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleApplyBlueprint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[12px] font-medium cursor-pointer whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Fill Today&apos;s Schedule</span>
              </button>
              <button
                type="button"
                onClick={() => setShowBlueprint((v) => !v)}
                className="px-2.5 py-1.5 rounded-xl border border-[var(--paper-border)] text-[12px] text-[var(--ink-secondary)] cursor-pointer"
              >
                {showBlueprint ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {showBlueprint && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1 text-[12px]">
              {TWELVE_HOUR_BLUEPRINT.map((row) => (
                <div
                  key={row.time}
                  className="flex items-center gap-2 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)]/70 px-2.5 py-1.5"
                >
                  <span className="font-mono font-semibold text-[var(--accent)] w-11 shrink-0 tabular-nums">
                    {row.time}
                  </span>
                  <span className="text-[var(--ink)] truncate">{row.label}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
