import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Feather,
  Flame,
  Flower2,
  Heart,
  Highlighter,
  ListChecks,
  MousePointer2,
  Palette,
  PenTool,
  Plus,
  Redo2,
  Shield,
  Sparkles,
  Sprout,
  Star,
  Swords,
  Trash2,
  Trophy,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  DailyPlannerSheet,
  InkStroke,
  MonthlyPlannerSheet,
  PlannerStyle,
  PlannerTask,
  QuestGoalItem,
  StudyLogEntry,
  WeeklyChallengeItem,
  WeeklyPlannerSheet,
} from '../types';
import { refinePageStrokes, StylusCanvas } from './StylusCanvas';
import { TasksView } from './TasksView';
import {
  BotanicalSprigSvg,
  CatInBoxSvg,
  CatOnBooksSvg,
  CatReadingBookSvg,
  WashiTapeStrip,
} from './PastelCatArt';
import {
  DEFAULT_WEEKLY_CHALLENGES,
  WeeklyChallengesPanel,
} from './WeeklyChallengesPanel';
import { getTodayIso, makeId } from '../utils/storage';

interface PlannersViewProps {
  tasks: PlannerTask[];
  studyLogs: StudyLogEntry[];
  dailyPlanners: Record<string, DailyPlannerSheet>;
  weeklyPlanners: Record<string, WeeklyPlannerSheet>;
  monthlyPlanners: Record<string, MonthlyPlannerSheet>;
  weeklyChallenges: WeeklyChallengeItem[];
  plannerStyle: PlannerStyle;
  dailyHourTarget: number;
  onChangePlannerStyle: (style: PlannerStyle) => void;
  onChangeDailyHourTarget: (hours: number) => void;
  onUpdateWeeklyChallenges: (next: WeeklyChallengeItem[]) => void;
  onAddTask: (task: PlannerTask) => void;
  onUpdateTask: (id: string, patch: Partial<PlannerTask>) => void;
  onDeleteTask: (id: string) => void;
  onUpdateDaily: (dateKey: string, sheet: DailyPlannerSheet) => void;
  onUpdateWeekly: (weekKey: string, sheet: WeeklyPlannerSheet) => void;
  onUpdateMonthly: (monthKey: string, sheet: MonthlyPlannerSheet) => void;
  onNotify: (msg: string) => void;
}

type PlannerTab = 'daily' | 'weekly' | 'monthly' | 'challenges' | 'tasks';
type DrawTool = 'select' | 'pen' | 'highlighter' | 'eraser';

const HOURS = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, '0')}:00`); // 06:00 .. 22:00
const PEN_COLORS = ['#2b231b', '#335073', '#416341', '#8f3a4e', '#63477c', '#9c5634'];
const HL_COLORS = ['#f7dc6f', '#a9dfbf', '#f7b7cd', '#a9cce3', '#d2b4de'];
const WEEK_DAYS = [
  { key: 'mon', short: 'Mo', label: 'Monday', pastelPill: '#c5d7e8', icon: 'flower' },
  { key: 'tue', short: 'Tu', label: 'Tuesday', pastelPill: '#cfe0c7', icon: 'heart' },
  { key: 'wed', short: 'We', label: 'Wednesday', pastelPill: '#c5d7e8', icon: 'flower' },
  { key: 'thu', short: 'Th', label: 'Thursday', pastelPill: '#cfe0c7', icon: 'leaf' },
  { key: 'fri', short: 'Fr', label: 'Friday', pastelPill: '#c5d7e8', icon: 'star' },
  { key: 'sat', short: 'Sa', label: 'Saturday', pastelPill: '#cfe0c7', icon: 'leaf' },
  { key: 'sun', short: 'Su', label: 'Sunday', pastelPill: '#c5d7e8', icon: 'heart' },
] as const;

const SHIELD_COLORS = [
  { bg: '#e9b949', border: '#9c6e18', text: '#4a3208' },
  { bg: '#cfd6dc', border: '#6c7782', text: '#2e363d' },
  { bg: '#cf8e5a', border: '#7a4923', text: '#3d210b' },
  { bg: '#9eb696', border: '#4e6946', text: '#21331c' },
];

function makeEmptyGoals(count: number, prefix: string): QuestGoalItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-${i + 1}`,
    text: '',
    done: false,
  }));
}

function createDefaultDaily(date: string): DailyPlannerSheet {
  return {
    date,
    quests: makeEmptyGoals(13, `dq-${date}`),
    priorities: makeEmptyGoals(3, `dp-${date}`),
    schedule: {},
    notes: '',
    wentWell: '',
    couldBeBetter: '',
    tomorrowWill: '',
    energy: 3,
    focus: 3,
    bonusXp: 0,
    inkStrokes: [],
  };
}

function createDefaultWeekly(weekKey: string): WeeklyPlannerSheet {
  return {
    weekKey,
    topGoals: makeEmptyGoals(4, `wt-${weekKey}`),
    days: WEEK_DAYS.map((d) => ({
      dayKey: d.key,
      label: d.label,
      goals: makeEmptyGoals(5, `wd-${weekKey}-${d.key}`),
    })),
    reflection: '',
    reward: '',
    motivation: '',
    weekCheckIns: {},
    energy: 3,
    inkStrokes: [],
  };
}

function createDefaultMonthly(monthKey: string): MonthlyPlannerSheet {
  return {
    monthKey,
    goals: makeEmptyGoals(8, `mg-${monthKey}`),
    milestones: makeEmptyGoals(4, `mm-${monthKey}`),
    dayNotes: {},
    focusWord: '',
    reflection: '',
    inkStrokes: [],
  };
}

function addDays(iso: string, delta: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getMondayOfWeek(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - day);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

function formatShortSlash(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y.slice(2)}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1, 1);
  return dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function DayBadgeGlyph({ kind }: { kind: string }) {
  if (kind === 'flower') return <Flower2 className="w-3.5 h-3.5 text-[#46515c]" />;
  if (kind === 'star') return <Star className="w-3.5 h-3.5 text-[#a87e2e] fill-[#f2d682]" />;
  if (kind === 'leaf') return <Sprout className="w-3.5 h-3.5 text-[#4e6b46]" />;
  return <Heart className="w-3.5 h-3.5 text-[#6e5f5f]" />;
}

function QuestBanner({
  title,
  subtitle,
  dateBadge,
  isPastel,
}: {
  title: string;
  subtitle: string;
  dateBadge: React.ReactNode;
  isPastel: boolean;
}) {
  if (isPastel) {
    return (
      <div className="relative flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 pb-3 px-5 border-b border-[#3c4146]/20 bg-[#fdfbf5]">
        <div className="flex flex-col items-center sm:items-start gap-1.5">
          <div className="flex items-center gap-2 rounded-full bg-[#d7e4ef] border-[1.75px] border-[#3c4146]/70 px-5 py-1.5 shadow-xs">
            <BotanicalSprigSvg className="w-5 h-6 -ml-1" />
            <h2 className="font-display text-2xl font-bold text-[#2f353b] leading-none">
              {title}
            </h2>
            <Heart className="w-4 h-4 text-[#6d859e] fill-[#c5d7e8]" />
          </div>
          <div className="text-[12px] font-medium text-[#5a6066] pl-2">{dateBadge}</div>
        </div>
        <CatReadingBookSvg className="w-28 h-22 shrink-0 hidden sm:block" />
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center pt-5 pb-3 px-4 border-b-2 border-[#d4c49c] bg-gradient-to-b from-[#f5ecd3] via-[#fbf5e4] to-[#fcf9ee]">
      <div className="flex items-end justify-center gap-4 sm:gap-8 w-full max-w-3xl">
        <svg viewBox="0 0 80 68" className="hidden sm:block w-16 h-14 shrink-0" aria-hidden="true">
          <rect x="6" y="54" width="68" height="12" rx="4" fill="#7c5634" />
          <rect x="4" y="48" width="72" height="10" rx="4" fill="#6f9646" />
          <rect x="33" y="30" width="12" height="22" rx="2" fill="#6d4829" />
          <circle cx="39" cy="24" r="16" fill="#4f7836" />
          <circle cx="29" cy="26" r="11" fill="#659144" />
          <circle cx="49" cy="27" r="10" fill="#5d883f" />
          <circle cx="38" cy="14" r="9" fill="#74a34c" />
        </svg>

        <div className="relative flex-1 max-w-lg">
          <svg
            viewBox="0 0 24 22"
            className="w-5 h-5 absolute -top-5 left-1/2 -translate-x-1/2"
            aria-hidden="true"
          >
            <rect x="3" y="2" width="2.5" height="20" rx="1" fill="#5c3d22" />
            <path d="M5.5 3 L21 7.5 L5.5 12 Z" fill="#c9463c" />
          </svg>
          <div className="rounded-xl bg-gradient-to-b from-[#49372a] via-[#3c2d23] to-[#2e221a] border-[3px] border-[#8b633c] shadow-[0_6px_14px_rgba(48,34,20,0.28)] px-5 py-3 text-center relative">
            <span className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#b98d5c]" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#b98d5c]" />
            <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#b98d5c]" />
            <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#b98d5c]" />
            <div className="flex items-center justify-center gap-2.5">
              <Heart className="w-5 h-5 text-[#df4f48] fill-[#df4f48] shrink-0" />
              <h2 className="font-display text-2xl sm:text-[28px] tracking-wide font-bold text-[#fff8e6] leading-none">
                {title}
              </h2>
            </div>
            <p className="text-[11px] sm:text-[11.5px] font-semibold tracking-[0.14em] uppercase text-[#edd9ae] mt-1.5">
              {subtitle}
            </p>
          </div>
        </div>

        <svg viewBox="0 0 80 68" className="hidden sm:block w-16 h-14 shrink-0" aria-hidden="true">
          <rect x="6" y="54" width="68" height="12" rx="4" fill="#7c5634" />
          <rect x="4" y="48" width="72" height="10" rx="4" fill="#6f9646" />
          <rect x="18" y="20" width="44" height="30" rx="2" fill="#9a958d" stroke="#5f5a52" strokeWidth="1.5" />
          <rect x="15" y="13" width="10" height="9" rx="1" fill="#aba69e" stroke="#5f5a52" strokeWidth="1.5" />
          <rect x="35" y="13" width="10" height="9" rx="1" fill="#aba69e" stroke="#5f5a52" strokeWidth="1.5" />
          <rect x="55" y="13" width="10" height="9" rx="1" fill="#aba69e" stroke="#5f5a52" strokeWidth="1.5" />
          <path d="M33 50 V38 A7 7 0 0 1 47 38 V50 Z" fill="#4f3d2d" />
          <rect x="24" y="26" width="6" height="8" rx="1" fill="#4f3d2d" />
          <rect x="50" y="26" width="6" height="8" rx="1" fill="#4f3d2d" />
          <rect x="36" y="22" width="8" height="10" rx="1" fill="#c9463c" />
        </svg>
      </div>

      <div className="mt-3 rounded-lg bg-[#f3e6c2] border-2 border-[#a78754] px-4 py-1.5 text-[12.5px] font-semibold text-[#47351e] shadow-sm flex items-center gap-2">
        {dateBadge}
      </div>
    </div>
  );
}

function GoalCheckbox({
  checked,
  onToggle,
  label,
  isPastel,
}: {
  checked: boolean;
  onToggle: () => void;
  label?: string;
  isPastel?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={label || (checked ? 'Mark incomplete' : 'Mark complete')}
      aria-pressed={checked}
      className={`w-[18px] h-[18px] border-[1.75px] flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
        isPastel ? 'rounded-full' : 'rounded-[4px]'
      } ${
        checked
          ? isPastel
            ? 'bg-[#8fb087] border-[#4b6145] text-white'
            : 'bg-[#566d3e] border-[#435630] text-[#fff9ec]'
          : isPastel
            ? 'bg-[#fffdf9] border-[#4f565d] hover:border-[#789ab8]'
            : 'bg-[#fffdf6] border-[#6d5d47] hover:border-[#566d3e]'
      }`}
    >
      {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
    </button>
  );
}

export function PlannersView({
  tasks,
  studyLogs,
  dailyPlanners,
  weeklyPlanners,
  monthlyPlanners,
  weeklyChallenges,
  plannerStyle,
  dailyHourTarget,
  onChangePlannerStyle,
  onChangeDailyHourTarget,
  onUpdateWeeklyChallenges,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onUpdateDaily,
  onUpdateWeekly,
  onUpdateMonthly,
  onNotify,
}: PlannersViewProps) {
  const todayIso = getTodayIso();
  const [tab, setTab] = useState<PlannerTab>('daily');
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedWeekKey, setSelectedWeekKey] = useState(() => getMondayOfWeek(todayIso));
  const [selectedMonthKey, setSelectedMonthKey] = useState(() => todayIso.slice(0, 7));

  const isPastel = plannerStyle === 'pastel';

  // Shared stylus toolbar state
  const [drawTool, setDrawTool] = useState<DrawTool>('select');
  const [penColor, setPenColor] = useState(PEN_COLORS[0]);
  const [hlColor, setHlColor] = useState(HL_COLORS[0]);
  const [penSize, setPenSize] = useState(2.6);
  const [smoothLevel, setSmoothLevel] = useState(2);

  const undoRef = useRef<Record<string, InkStroke[][]>>({});
  const redoRef = useRef<Record<string, InkStroke[][]>>({});

  const dailySheet = dailyPlanners[selectedDate] ?? createDefaultDaily(selectedDate);
  const weeklySheet = weeklyPlanners[selectedWeekKey] ?? createDefaultWeekly(selectedWeekKey);
  const monthlySheet = monthlyPlanners[selectedMonthKey] ?? createDefaultMonthly(selectedMonthKey);
  const activeChallenges =
    weeklyChallenges.length > 0 ? weeklyChallenges : DEFAULT_WEEKLY_CHALLENGES;

  const activeSheetKey =
    tab === 'daily'
      ? `d-${selectedDate}`
      : tab === 'weekly'
        ? `w-${selectedWeekKey}`
        : `m-${selectedMonthKey}`;

  const activeStrokes =
    tab === 'daily'
      ? dailySheet.inkStrokes
      : tab === 'weekly'
        ? weeklySheet.inkStrokes
        : monthlySheet.inkStrokes;

  const setActiveStrokes = (next: InkStroke[], recordUndo = true) => {
    if (recordUndo) {
      undoRef.current[activeSheetKey] = [
        ...(undoRef.current[activeSheetKey] ?? []).slice(-24),
        activeStrokes,
      ];
      redoRef.current[activeSheetKey] = [];
    }
    if (tab === 'daily') {
      onUpdateDaily(selectedDate, { ...dailySheet, inkStrokes: next });
    } else if (tab === 'weekly') {
      onUpdateWeekly(selectedWeekKey, { ...weeklySheet, inkStrokes: next });
    } else if (tab === 'monthly') {
      onUpdateMonthly(selectedMonthKey, { ...monthlySheet, inkStrokes: next });
    }
  };

  const handleUndo = () => {
    const stack = undoRef.current[activeSheetKey] ?? [];
    if (stack.length === 0) return;
    const prev = stack[stack.length - 1];
    undoRef.current[activeSheetKey] = stack.slice(0, -1);
    redoRef.current[activeSheetKey] = [...(redoRef.current[activeSheetKey] ?? []), activeStrokes];
    setActiveStrokes(prev, false);
  };

  const handleRedo = () => {
    const stack = redoRef.current[activeSheetKey] ?? [];
    if (stack.length === 0) return;
    const next = stack[stack.length - 1];
    redoRef.current[activeSheetKey] = stack.slice(0, -1);
    undoRef.current[activeSheetKey] = [...(undoRef.current[activeSheetKey] ?? []), activeStrokes];
    setActiveStrokes(next, false);
  };

  const handleTidyInk = () => {
    if (activeStrokes.length === 0) return;
    setActiveStrokes(refinePageStrokes(activeStrokes), true);
    onNotify('Handwriting straightened and tidied!');
  };

  const handleClearInk = () => {
    if (activeStrokes.length === 0) return;
    setActiveStrokes([], true);
    onNotify('Ink cleared (tap Undo to restore).');
  };

  // Daily, Weekly, Monthly progress stats
  const dailyStats = useMemo(() => {
    const activeQuests = dailySheet.quests.filter((q) => q.text.trim() !== '' || q.done);
    const activePrio = dailySheet.priorities.filter((p) => p.text.trim() !== '' || p.done);
    const total = activeQuests.length + activePrio.length;
    const doneQuests = activeQuests.filter((q) => q.done).length;
    const donePrio = activePrio.filter((p) => p.done).length;
    const done = doneQuests + donePrio;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    const xp = doneQuests * 15 + donePrio * 30 + (dailySheet.bonusXp || 0);
    return { done, total, pct, xp };
  }, [dailySheet]);

  const weeklyStats = useMemo(() => {
    const allTop = weeklySheet.topGoals.filter((g) => g.text.trim() !== '' || g.done);
    const allDay = weeklySheet.days.flatMap((d) =>
      d.goals.filter((g) => g.text.trim() !== '' || g.done)
    );
    const total = allTop.length + allDay.length;
    const doneTop = allTop.filter((g) => g.done).length;
    const doneDay = allDay.filter((g) => g.done).length;
    const pct = total === 0 ? 0 : Math.round(((doneTop + doneDay) / total) * 100);
    const xp = doneTop * 50 + doneDay * 15;
    return { done: doneTop + doneDay, total, pct, xp };
  }, [weeklySheet]);

  const monthlyStats = useMemo(() => {
    const allG = monthlySheet.goals.filter((g) => g.text.trim() !== '' || g.done);
    const allM = monthlySheet.milestones.filter((g) => g.text.trim() !== '' || g.done);
    const total = allG.length + allM.length;
    const doneG = allG.filter((g) => g.done).length;
    const doneM = allM.filter((g) => g.done).length;
    const pct = total === 0 ? 0 : Math.round(((doneG + doneM) / total) * 100);
    const xp = doneG * 100 + doneM * 200;
    return { done: doneG + doneM, total, pct, xp };
  }, [monthlySheet]);

  const monthCells = useMemo(() => {
    const [y, m] = selectedMonthKey.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(y, m, 0).getDate();
    const out: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= days; d++) {
      out.push({ day: d, iso: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` });
    }
    return out;
  }, [selectedMonthKey]);

  const handleApplyBlueprintToToday = (scheduleMap: Record<string, string>) => {
    const existing = dailyPlanners[todayIso] ?? createDefaultDaily(todayIso);
    const mergedSchedule: Record<string, string> = { ...scheduleMap };
    // Keep any existing non-empty user entries intact
    for (const [k, v] of Object.entries(existing.schedule)) {
      if (v && v.trim()) mergedSchedule[k] = v;
    }
    onUpdateDaily(todayIso, { ...existing, schedule: mergedSchedule });
    setSelectedDate(todayIso);
    setTab('daily');
    onNotify("12–13 hr block blueprint applied to today's schedule!");
  };

  const renderWeeklyDayCard = (dayKey: string, dIdx: number, showCatInBox?: boolean) => {
    const day = weeklySheet.days.find((d) => d.dayKey === dayKey) ?? weeklySheet.days[dIdx];
    const meta = WEEK_DAYS[dIdx];
    const dateIso = addDays(selectedWeekKey, dIdx);
    const isToday = dateIso === todayIso;

    return (
      <section
        key={day.dayKey}
        className={`relative rounded-2xl bg-[#fffdf9] border-[1.75px] overflow-hidden shadow-xs flex flex-col min-h-[188px] ${
          isToday ? 'border-[#5f8256] ring-1 ring-[#8fb087]/50' : 'border-[#3c4146]/65'
        }`}
      >
        {dIdx === 1 && <WashiTapeStrip color="blue" className="absolute -top-1 right-4 rotate-[8deg] z-10" />}
        {dIdx === 3 && <WashiTapeStrip color="sage" className="absolute -top-1 right-4 rotate-[6deg] z-10" />}

        <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="px-3 py-0.5 rounded-full text-[12px] font-bold tracking-wide uppercase text-[#2f353b]"
              style={{ backgroundColor: meta.pastelPill }}
            >
              {day.label}
            </span>
            <DayBadgeGlyph kind={meta.icon} />
          </div>
          <span className="font-mono text-[10.5px] text-[#7a8086]">{dateIso.slice(5)}</span>
        </div>

        <div
          className="flex-1 px-3.5 pb-3 pt-1 flex flex-col gap-1.5 relative"
          style={{
            backgroundImage: 'radial-gradient(rgba(110, 120, 130, 0.25) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        >
          {day.goals.map((g, gIdx) => (
            <div key={g.id} className="flex items-center gap-2 min-h-[24px]">
              <GoalCheckbox
                checked={g.done}
                isPastel
                label={`Mark ${day.label} goal ${gIdx + 1} done`}
                onToggle={() =>
                  onUpdateWeekly(selectedWeekKey, {
                    ...weeklySheet,
                    days: weeklySheet.days.map((dd) =>
                      dd.dayKey === day.dayKey
                        ? {
                            ...dd,
                            goals: dd.goals.map((gg) =>
                              gg.id === g.id ? { ...gg, done: !gg.done } : gg
                            ),
                          }
                        : dd
                    ),
                  })
                }
              />
              <input
                type="text"
                value={g.text}
                onChange={(e) =>
                  onUpdateWeekly(selectedWeekKey, {
                    ...weeklySheet,
                    days: weeklySheet.days.map((dd) =>
                      dd.dayKey === day.dayKey
                        ? {
                            ...dd,
                            goals: dd.goals.map((gg) =>
                              gg.id === g.id ? { ...gg, text: e.target.value } : gg
                            ),
                          }
                        : dd
                    ),
                  })
                }
                className={`flex-1 min-w-0 bg-transparent text-[13px] focus:outline-none ${
                  g.done ? 'line-through text-[#8c9298]' : 'text-[#2f353b]'
                } ${showCatInBox ? 'pr-20' : ''}`}
              />
            </div>
          ))}
          {showCatInBox && (
            <CatInBoxSvg className="w-20 h-16 absolute bottom-0 right-2 pointer-events-none" />
          )}
        </div>
      </section>
    );
  };

  // Theme colors shared by Daily / Monthly cards
  const sheetBg = isPastel
    ? 'bg-[#fdfbf5] border-[#3c4146]/45'
    : 'bg-[#fbf6e7] border-[#bfa97f]';
  const hdrPrimary = isPastel ? 'bg-[#cfe0c7] text-[#2c3829]' : 'bg-[#566d3e] text-[#fff8e6]';
  const hdrAccent = isPastel ? 'bg-[#c5d7e8] text-[#293540]' : 'bg-[#4e4268] text-[#fff8e6]';
  const hdrSchedule = isPastel ? 'bg-[#d5e2ee] text-[#293540]' : 'bg-[#2d5478] text-[#fff8e6]';
  const borderPrimary = isPastel ? 'border-[#3c4146]/55' : 'border-[#566d3e]';
  const borderAccent = isPastel ? 'border-[#3c4146]/55' : 'border-[#4e4268]';
  const borderSchedule = isPastel ? 'border-[#3c4146]/55' : 'border-[#2d5478]';

  return (
    <div className="p-3 sm:p-5 flex flex-col gap-4 min-h-full">
      {/* Top Planner Type Tabs + Style Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-1 shadow-sm">
          {(
            [
              { id: 'daily', label: 'Daily', icon: Calendar },
              { id: 'weekly', label: 'Weekly', icon: CalendarRange },
              { id: 'monthly', label: 'Monthly', icon: CalendarDays },
              { id: 'challenges', label: 'Challenges', icon: Trophy },
              { id: 'tasks', label: 'Task List', icon: ListChecks },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === id
                  ? 'bg-[var(--accent)] text-white shadow-sm'
                  : 'text-[var(--ink-secondary)] hover:bg-[var(--paper-bg)] hover:text-[var(--ink)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Planner Theme Switcher: Quest RPG vs Cozy Pastel */}
          {tab !== 'tasks' && (
            <div
              className="inline-flex items-center gap-0.5 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-0.5"
              title="Switch planner visual theme"
            >
              <Palette className="w-3.5 h-3.5 text-[var(--ink-muted)] ml-2 mr-1" />
              {(
                [
                  { id: 'quest', label: 'Quest RPG' },
                  { id: 'pastel', label: 'Cozy Pastel' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onChangePlannerStyle(st.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    plannerStyle === st.id
                      ? st.id === 'pastel'
                        ? 'bg-[#c5d7e8] text-[#293540]'
                        : 'bg-[#566d3e] text-[#fff8e6]'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          )}

          {/* Date/Week/Month navigator */}
          {tab === 'daily' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedDate(addDays(selectedDate, -1))}
                className="p-1.5 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] px-2.5 py-1 text-[12.5px] font-medium"
              />
              <button
                type="button"
                onClick={() => setSelectedDate(todayIso)}
                className="px-2 py-1 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[11.5px] font-medium text-[var(--accent)] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(addDays(selectedDate, 1))}
                className="p-1.5 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {(tab === 'weekly' || tab === 'challenges') && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedWeekKey(addDays(selectedWeekKey, -7))}
                className="p-1.5 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Previous week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] px-2.5 py-1 text-[12px] font-semibold whitespace-nowrap">
                {formatShortSlash(selectedWeekKey)} – {formatShortSlash(addDays(selectedWeekKey, 6))}
              </span>
              <button
                type="button"
                onClick={() => setSelectedWeekKey(getMondayOfWeek(todayIso))}
                className="px-2 py-1 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[11.5px] font-medium text-[var(--accent)] cursor-pointer"
              >
                This week
              </button>
              <button
                type="button"
                onClick={() => setSelectedWeekKey(addDays(selectedWeekKey, 7))}
                className="p-1.5 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Next week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {tab === 'monthly' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedMonthKey(shiftMonth(selectedMonthKey, -1))}
                className="p-1.5 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] px-3 py-1 text-[12.5px] font-semibold min-w-[132px] text-center">
                {formatMonthLabel(selectedMonthKey)}
              </span>
              <button
                type="button"
                onClick={() => setSelectedMonthKey(todayIso.slice(0, 7))}
                className="px-2 py-1 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[11.5px] font-medium text-[var(--accent)] cursor-pointer"
              >
                Now
              </button>
              <button
                type="button"
                onClick={() => setSelectedMonthKey(shiftMonth(selectedMonthKey, 1))}
                className="p-1.5 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Classic Task List Sub-tab */}
      {tab === 'tasks' && (
        <div className="-m-3 sm:-m-5">
          <TasksView
            tasks={tasks}
            onAdd={onAddTask}
            onUpdate={onUpdateTask}
            onDelete={onDeleteTask}
          />
        </div>
      )}

      {/* Weekly Challenges Sub-tab */}
      {tab === 'challenges' && (
        <WeeklyChallengesPanel
          challenges={activeChallenges}
          onChangeChallenges={onUpdateWeeklyChallenges}
          studyLogs={studyLogs}
          todayIso={todayIso}
          weekStartIso={selectedWeekKey}
          dailyHourTarget={dailyHourTarget}
          onChangeDailyHourTarget={onChangeDailyHourTarget}
          onApplyBlueprintToToday={handleApplyBlueprintToToday}
          isPastel={isPastel}
        />
      )}

      {/* Stylus & Finger Writing Bar (Daily / Weekly / Monthly) */}
      {(tab === 'daily' || tab === 'weekly' || tab === 'monthly') && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[var(--paper-card)]/95 backdrop-blur-sm border border-[var(--paper-border)] px-3 py-2 shadow-sm">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'select', label: 'Type & Check', icon: MousePointer2 },
                { id: 'pen', label: 'Pen', icon: PenTool },
                { id: 'highlighter', label: 'Highlight', icon: Highlighter },
                { id: 'eraser', label: 'Eraser', icon: Eraser },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setDrawTool(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-medium cursor-pointer transition-colors ${
                  drawTool === id
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}

            {drawTool === 'pen' && (
              <div className="flex items-center gap-1.5 pl-1.5 border-l border-[var(--paper-border)]">
                {PEN_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setPenColor(hex)}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      penColor === hex ? 'ring-2 ring-[var(--accent)] ring-offset-1' : 'border-black/15'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Pen color ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  value={penColor}
                  onChange={(e) => setPenColor(e.target.value)}
                  className="w-6 h-6 rounded border border-[var(--paper-border)] cursor-pointer bg-transparent"
                  title="Custom pen color"
                />
                <input
                  type="range"
                  min={1.4}
                  max={6}
                  step={0.2}
                  value={penSize}
                  onChange={(e) => setPenSize(Number(e.target.value))}
                  className="w-16 accent-[var(--accent)]"
                  title="Pen thickness"
                />
              </div>
            )}

            {drawTool === 'highlighter' && (
              <div className="flex items-center gap-1.5 pl-1.5 border-l border-[var(--paper-border)]">
                {HL_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setHlColor(hex)}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      hlColor === hex ? 'ring-2 ring-[var(--accent)] ring-offset-1' : 'border-black/15'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Highlighter color ${hex}`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSmoothLevel((prev) => (prev === 2 ? 0 : 2))}
              className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium cursor-pointer ${
                smoothLevel === 2
                  ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                  : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
              }`}
              title="Toggle Apple Notes style handwriting refinement"
            >
              {smoothLevel === 2 ? 'Smart Ink' : 'Raw Ink'}
            </button>
            <button
              type="button"
              onClick={handleTidyInk}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[11.5px] font-medium text-[var(--ink-secondary)] cursor-pointer"
              title="Straighten and tidy handwriting"
            >
              <Wand2 className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">Tidy</span>
            </button>
            <button
              type="button"
              onClick={handleUndo}
              className="p-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
              title="Undo ink"
              aria-label="Undo ink"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              className="p-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink-secondary)] cursor-pointer"
              title="Redo ink"
              aria-label="Redo ink"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClearInk}
              className="p-1.5 rounded-lg bg-[var(--paper-bg)] border border-[#e3bdb5] text-[#9b4436] cursor-pointer"
              title="Clear all ink on this sheet"
              aria-label="Clear ink"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== DAILY PLANNER ==================== */}
      {tab === 'daily' && (
        <div className={`relative rounded-2xl border-2 shadow-[0_8px_28px_rgba(48,36,18,0.12)] overflow-hidden ${sheetBg}`}>
          <QuestBanner
            title={isPastel ? 'TODAY' : 'DAILY QUEST'}
            subtitle="PLAN TODAY. LEVEL UP TOMORROW."
            isPastel={isPastel}
            dateBadge={
              <>
                <span className="tracking-wider uppercase opacity-75">Date:</span>
                <span className="font-mono text-[13px]">{formatReadableDate(selectedDate)}</span>
              </>
            }
          />

          <div className="p-4 sm:p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <section className={`lg:col-span-6 rounded-2xl bg-[#fffdf9] border-2 ${borderPrimary} flex flex-col overflow-hidden shadow-xs`}>
                <div className={`${hdrPrimary} px-4 py-2 flex items-center justify-between`}>
                  <span className="inline-flex items-center gap-2 font-display text-[15px] font-bold tracking-wide uppercase">
                    <Swords className="w-4 h-4 opacity-90" />
                    <span>{isPastel ? 'Today’s Checklist' : 'Quest Log (Tasks)'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDaily(selectedDate, {
                        ...dailySheet,
                        quests: [...dailySheet.quests, { id: makeId('dq'), text: '', done: false }],
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/10 hover:bg-black/15 text-[11px] font-medium cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Row</span>
                  </button>
                </div>

                <div className="flex-1 px-4 py-2.5 flex flex-col justify-between gap-1.5">
                  {dailySheet.quests.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-2.5 border-b border-dotted border-[#a6987e] pb-1 min-h-[30px]"
                    >
                      <GoalCheckbox
                        checked={item.done}
                        isPastel={isPastel}
                        label={`Mark quest ${idx + 1} done`}
                        onToggle={() =>
                          onUpdateDaily(selectedDate, {
                            ...dailySheet,
                            quests: dailySheet.quests.map((q) =>
                              q.id === item.id ? { ...q, done: !q.done } : q
                            ),
                          })
                        }
                      />
                      <input
                        type="text"
                        value={item.text}
                        onChange={(e) =>
                          onUpdateDaily(selectedDate, {
                            ...dailySheet,
                            quests: dailySheet.quests.map((q) =>
                              q.id === item.id ? { ...q, text: e.target.value } : q
                            ),
                          })
                        }
                        placeholder={idx === 0 ? 'Write a goal or switch to Pen to handwrite...' : ''}
                        className={`flex-1 bg-transparent text-[13.5px] focus:outline-none ${
                          item.done ? 'line-through text-[#8a806f]' : 'text-[#2e261c]'
                        }`}
                      />
                    </div>
                  ))}
                </div>

                <div
                  className={`text-center py-1.5 text-[11px] font-bold tracking-[0.2em] uppercase ${
                    isPastel
                      ? 'bg-[#cfe0c7] text-[#354431]'
                      : 'bg-gradient-to-r from-[#5a753d] via-[#678546] to-[#5a753d] text-[#f5ebc9]'
                  }`}
                >
                  ✦ Focus. Progress. Victory. ✦
                </div>
              </section>

              <div className="lg:col-span-6 flex flex-col gap-4">
                <section className={`rounded-2xl bg-[#fffdf9] border-2 ${borderAccent} overflow-hidden shadow-xs`}>
                  <div className={`${hdrAccent} px-4 py-2 flex items-center gap-2 font-display text-[15px] font-bold tracking-wide uppercase`}>
                    <Star className="w-4 h-4 text-[#d6a93f] fill-[#f2d682]" />
                    <span>Top Priorities</span>
                  </div>
                  <div className="px-4 py-3 flex flex-col gap-2.5">
                    {dailySheet.priorities.map((prio, idx) => {
                      const shield = SHIELD_COLORS[idx] ?? SHIELD_COLORS[2];
                      return (
                        <div
                          key={prio.id}
                          className="flex items-center gap-2.5 border-b border-dotted border-[#a6987e] pb-1.5 min-h-[34px]"
                        >
                          <span
                            className="w-6 h-6 rounded-md border flex items-center justify-center text-[11.5px] font-bold shrink-0"
                            style={{
                              backgroundColor: shield.bg,
                              borderColor: shield.border,
                              color: shield.text,
                            }}
                          >
                            {idx + 1}
                          </span>
                          <GoalCheckbox
                            checked={prio.done}
                            isPastel={isPastel}
                            label={`Mark priority ${idx + 1} done`}
                            onToggle={() =>
                              onUpdateDaily(selectedDate, {
                                ...dailySheet,
                                priorities: dailySheet.priorities.map((p) =>
                                  p.id === prio.id ? { ...p, done: !p.done } : p
                                ),
                              })
                            }
                          />
                          <input
                            type="text"
                            value={prio.text}
                            onChange={(e) =>
                              onUpdateDaily(selectedDate, {
                                ...dailySheet,
                                priorities: dailySheet.priorities.map((p) =>
                                  p.id === prio.id ? { ...p, text: e.target.value } : p
                                ),
                              })
                            }
                            placeholder={`Top priority #${idx + 1}...`}
                            className={`flex-1 bg-transparent text-[13.5px] font-medium focus:outline-none ${
                              prio.done ? 'line-through text-[#8a806f]' : 'text-[#2e261c]'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className={`rounded-2xl bg-[#fffdf9] border-2 ${borderSchedule} overflow-hidden shadow-xs flex-1 flex flex-col relative`}>
                  <div className={`${hdrSchedule} px-4 py-2 flex items-center justify-between`}>
                    <span className="inline-flex items-center gap-2 font-display text-[15px] font-bold tracking-wide uppercase">
                      <Clock className="w-4 h-4 opacity-90" />
                      <span>Schedule</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('challenges')}
                      className="text-[11px] font-medium underline opacity-90 hover:opacity-100 cursor-pointer"
                    >
                      12h blueprint
                    </button>
                  </div>
                  <div className="px-4 py-2 flex flex-col flex-1 justify-between">
                    {HOURS.map((hr) => (
                      <div
                        key={hr}
                        className="flex items-center gap-2.5 border-b border-dotted border-[#b3c1ce] py-0.5 min-h-[25px]"
                      >
                        <span className="font-mono text-[11.5px] font-semibold text-[#2d5478] w-11 shrink-0 tabular-nums">
                          {hr}
                        </span>
                        <input
                          type="text"
                          value={dailySheet.schedule[hr] ?? ''}
                          onChange={(e) =>
                            onUpdateDaily(selectedDate, {
                              ...dailySheet,
                              schedule: { ...dailySheet.schedule, [hr]: e.target.value },
                            })
                          }
                          className="flex-1 bg-transparent text-[12.5px] text-[#2e261c] focus:outline-none pr-8"
                        />
                      </div>
                    ))}
                  </div>
                  <Trophy
                    className="w-6 h-6 text-[#c58e2b]/65 absolute bottom-2 right-2.5 pointer-events-none"
                    aria-hidden="true"
                  />
                </section>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className={`rounded-2xl bg-[#fffdf9] border-2 ${isPastel ? 'border-[#3c4146]/45' : 'border-[#b99f6b]'} overflow-hidden shadow-xs flex flex-col relative`}>
                <div className={`${isPastel ? 'bg-[#e3edf5] text-[#2d3842]' : 'bg-[#efe2be] text-[#4c391d]'} border-b border-[#c9b27e]/60 px-4 py-1.5 flex items-center gap-2 font-display text-[14px] font-bold tracking-wide uppercase`}>
                  <Feather className="w-4 h-4 opacity-80" />
                  <span>Notes</span>
                </div>
                <textarea
                  value={dailySheet.notes}
                  onChange={(e) =>
                    onUpdateDaily(selectedDate, { ...dailySheet, notes: e.target.value })
                  }
                  placeholder="Jot notes, formulas, quick ideas, or write directly with stylus..."
                  rows={5}
                  className="flex-1 w-full bg-transparent px-4 py-2.5 text-[13.5px] text-[#2e261c] focus:outline-none resize-none writing-dots"
                />
                <Sparkles className="w-5 h-5 text-[#c74f5c]/50 absolute bottom-2.5 right-3 pointer-events-none" />
              </section>

              <section className={`rounded-2xl bg-[#fffdf9] border-2 ${isPastel ? 'border-[#3c4146]/45' : 'border-[#b99f6b]'} overflow-hidden shadow-xs flex flex-col relative`}>
                <div className={`${isPastel ? 'bg-[#e1eddc] text-[#2f3d2b]' : 'bg-[#efe2be] text-[#4c391d]'} border-b border-[#c9b27e]/60 px-4 py-1.5 flex items-center gap-2 font-display text-[14px] font-bold tracking-wide uppercase`}>
                  <Sprout className="w-4 h-4 text-[#567c44]" />
                  <span>End of Day Reflection</span>
                </div>
                <div className="p-3.5 flex flex-col gap-2.5 flex-1">
                  <div>
                    <label className="block text-[10.5px] font-bold tracking-wider uppercase text-[#6e5633] mb-0.5">
                      What went well?
                    </label>
                    <input
                      type="text"
                      value={dailySheet.wentWell}
                      onChange={(e) =>
                        onUpdateDaily(selectedDate, { ...dailySheet, wentWell: e.target.value })
                      }
                      className="w-full bg-transparent border-b border-dotted border-[#a6987e] pb-1 text-[13px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold tracking-wider uppercase text-[#6e5633] mb-0.5">
                      What could be better?
                    </label>
                    <input
                      type="text"
                      value={dailySheet.couldBeBetter}
                      onChange={(e) =>
                        onUpdateDaily(selectedDate, { ...dailySheet, couldBeBetter: e.target.value })
                      }
                      className="w-full bg-transparent border-b border-dotted border-[#a6987e] pb-1 text-[13px] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold tracking-wider uppercase text-[#6e5633] mb-0.5">
                      Tomorrow I will...
                    </label>
                    <input
                      type="text"
                      value={dailySheet.tomorrowWill}
                      onChange={(e) =>
                        onUpdateDaily(selectedDate, { ...dailySheet, tomorrowWill: e.target.value })
                      }
                      className="w-full bg-transparent border-b border-dotted border-[#a6987e] pb-1 text-[13px] focus:outline-none pr-7"
                    />
                  </div>
                </div>
                <Flame className="w-5 h-5 text-[#d96d2b]/70 absolute bottom-2.5 right-3 pointer-events-none" />
              </section>
            </div>

            <footer className={`rounded-xl border-2 px-4 py-2.5 grid grid-cols-2 lg:grid-cols-4 gap-3 items-center shadow-inner ${isPastel ? 'bg-[#edf3f8] border-[#3c4146]/40' : 'bg-[#f3e6c2] border-[#8c6b3d]'}`}>
              <div className="flex flex-col gap-1">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#5b4322]">Energy</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() =>
                        onUpdateDaily(selectedDate, {
                          ...dailySheet,
                          energy: dailySheet.energy === n ? n - 1 : n,
                        })
                      }
                      className="cursor-pointer transition-transform hover:scale-110"
                      aria-label={`Set energy to ${n}`}
                    >
                      <Heart
                        className={`w-5 h-5 ${n <= dailySheet.energy ? 'text-[#d9413b] fill-[#e6544e]' : 'text-[#b5a282]'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#5b4322]">Focus</span>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() =>
                        onUpdateDaily(selectedDate, {
                          ...dailySheet,
                          focus: dailySheet.focus === n ? n - 1 : n,
                        })
                      }
                      className={`w-4.5 h-4.5 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                        n <= dailySheet.focus ? 'bg-[#3c8ed6] border-[#1f5687]' : 'bg-white/70 border-[#9e8b69]'
                      }`}
                      aria-label={`Set focus to ${n}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-[#5b4322]">
                  <span>Progress</span>
                  <span className="tabular-nums">{dailyStats.pct}%</span>
                </div>
                <div className="h-3.5 rounded-md bg-white/70 border border-[#7c6139]/60 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${isPastel ? 'bg-[#8fb087]' : 'bg-[#6d8746]'}`}
                    style={{ width: `${dailyStats.pct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-0.5 lg:items-end">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#5b4322]">Today&apos;s XP</span>
                <span className="font-display text-xl font-bold text-[#3c2d19] tabular-nums leading-none">
                  +{dailyStats.xp} XP
                </span>
              </div>
            </footer>
          </div>

          <StylusCanvas
            strokes={dailySheet.inkStrokes}
            onChangeStrokes={(next) => setActiveStrokes(next, true)}
            active={drawTool !== 'select'}
            tool={drawTool === 'select' ? 'pen' : drawTool}
            penStyle="ballpoint"
            highlighterStyle="chisel"
            color={drawTool === 'highlighter' ? hlColor : penColor}
            size={drawTool === 'highlighter' ? 16 : penSize}
            opacity={drawTool === 'highlighter' ? 0.36 : 1}
            smoothLevel={smoothLevel}
          />
        </div>
      )}

      {/* ==================== WEEKLY PLANNER ==================== */}
      {tab === 'weekly' && isPastel && (
        /* Cute Pastel Cat Weekly Planner matching uploaded reference */
        <div className="relative rounded-2xl bg-[#fdfbf5] border-2 border-[#3c4146]/45 shadow-[0_8px_28px_rgba(48,36,18,0.1)] p-4 sm:p-6 overflow-hidden">
          {/* Header row: THIS WEEK ribbon + Mo-Su circles + Motivation box + Reading Cat */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
            <div className="flex flex-col gap-3 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2.5 rounded-full bg-[#d7e4ef] border-[1.75px] border-[#3c4146]/70 px-5 py-1.5 shadow-xs">
                  <BotanicalSprigSvg className="w-5 h-6 -ml-1" />
                  <h2 className="font-display text-2xl font-bold text-[#2f353b] leading-none">
                    THIS WEEK
                  </h2>
                  <span className="font-mono text-[13px] font-semibold text-[#47515b] pl-1">
                    {formatShortSlash(selectedWeekKey)} – {formatShortSlash(addDays(selectedWeekKey, 6))}
                  </span>
                  <Heart className="w-4 h-4 text-[#5e7184] fill-[#a5c1da]" />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {/* Mo Tu We Th Fr Sa Su circular check-in tracker */}
                <div className="rounded-xl bg-[#fffdf9] border-[1.75px] border-[#3c4146]/65 overflow-hidden grid grid-cols-7 shrink-0">
                  {WEEK_DAYS.map((d, idx) => {
                    const checked = Boolean(weeklySheet.weekCheckIns?.[d.key]);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() =>
                          onUpdateWeekly(selectedWeekKey, {
                            ...weeklySheet,
                            weekCheckIns: {
                              ...(weeklySheet.weekCheckIns ?? {}),
                              [d.key]: !checked,
                            },
                          })
                        }
                        className={`flex flex-col items-center justify-center px-2.5 py-1.5 gap-1 cursor-pointer hover:bg-[#f2f6fa] ${
                          idx < 6 ? 'border-r border-[#3c4146]/25' : ''
                        }`}
                        aria-label={`Check in ${d.label}`}
                      >
                        <span className="text-[11px] font-semibold text-[#3c4146]">{d.short}</span>
                        <span
                          className={`w-4 h-4 rounded-full border-[1.5px] flex items-center justify-center ${
                            checked
                              ? 'bg-[#8fb087] border-[#4b6145] text-white'
                              : 'bg-white border-[#4f565d]'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Motivation of the Week box */}
                <div className="flex-1 rounded-xl bg-[#fffdf9] border-[1.75px] border-[#3c4146]/65 px-3.5 py-2 flex flex-col gap-1">
                  <span className="text-[11px] font-bold tracking-wider uppercase text-[#4b5660] flex items-center gap-1">
                    Motivation of the Week <Heart className="w-3 h-3 text-[#7a8fa3]" />
                  </span>
                  <input
                    type="text"
                    value={weeklySheet.motivation ?? ''}
                    onChange={(e) =>
                      onUpdateWeekly(selectedWeekKey, { ...weeklySheet, motivation: e.target.value })
                    }
                    placeholder="Write your gentle reminder for this week..."
                    className="w-full bg-transparent border-b border-dotted border-[#9aa4ad] text-[13px] text-[#2f353b] focus:outline-none pb-0.5"
                  />
                </div>
              </div>
            </div>

            <CatReadingBookSvg className="w-36 h-28 shrink-0 hidden lg:block -mb-2" />
          </div>

          {/* 2-Column Cozy Pastel Grid: Mon/Tue/Wed + CatOnBooks | Thu/Fri/Sat(CatInBox)/Sun */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-4">
              {renderWeeklyDayCard('mon', 0)}
              {renderWeeklyDayCard('tue', 1)}
              {renderWeeklyDayCard('wed', 2)}
              <div className="flex items-center justify-between px-4 py-2 rounded-2xl bg-[#f5efe2]/70 border border-dashed border-[#3c4146]/25">
                <CatOnBooksSvg className="w-44 h-28 shrink-0" />
                <div className="text-right pr-2">
                  <span className="block font-display text-lg font-bold text-[#35404a]">
                    {weeklyStats.pct}% Done
                  </span>
                  <span className="block text-[12px] text-[#5c6670] tabular-nums">
                    +{weeklyStats.xp} XP this week
                  </span>
                  <button
                    type="button"
                    onClick={() => setTab('challenges')}
                    className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#c5d7e8] hover:bg-[#b5cce0] text-[#293540] text-[11.5px] font-semibold cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Weekly Challenges</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {renderWeeklyDayCard('thu', 3)}
              {renderWeeklyDayCard('fri', 4)}
              {renderWeeklyDayCard('sat', 5, true)}
              {renderWeeklyDayCard('sun', 6)}
            </div>
          </div>

          <StylusCanvas
            strokes={weeklySheet.inkStrokes}
            onChangeStrokes={(next) => setActiveStrokes(next, true)}
            active={drawTool !== 'select'}
            tool={drawTool === 'select' ? 'pen' : drawTool}
            penStyle="ballpoint"
            highlighterStyle="chisel"
            color={drawTool === 'highlighter' ? hlColor : penColor}
            size={drawTool === 'highlighter' ? 16 : penSize}
            opacity={drawTool === 'highlighter' ? 0.36 : 1}
            smoothLevel={smoothLevel}
          />
        </div>
      )}

      {tab === 'weekly' && !isPastel && (
        /* Quest RPG Weekly Planner */
        <div className="relative rounded-2xl bg-[#fbf6e7] border-2 border-[#bfa97f] shadow-[0_8px_28px_rgba(48,36,18,0.14)] overflow-hidden">
          <QuestBanner
            title="WEEKLY QUEST"
            subtitle="SEVEN DAYS. ONE STEADY CLIMB."
            isPastel={false}
            dateBadge={
              <span>
                Week of {formatReadableDate(selectedWeekKey)} – {formatReadableDate(addDays(selectedWeekKey, 6))}
              </span>
            }
          />

          <div className="p-4 sm:p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <section className="lg:col-span-7 rounded-xl bg-[#fffdf7] border-2 border-[#4e4268] overflow-hidden shadow-sm">
                <div className="bg-[#4e4268] text-[#fff8e6] px-4 py-2 flex items-center gap-2 font-display text-[14.5px] font-bold tracking-wide uppercase">
                  <Shield className="w-4 h-4 text-[#f0cf65]" />
                  <span>Top Weekly Goals</span>
                </div>
                <div className="p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
                  {weeklySheet.topGoals.map((goal, idx) => {
                    const shield = SHIELD_COLORS[idx] ?? SHIELD_COLORS[3];
                    return (
                      <div key={goal.id} className="flex items-center gap-2 border-b border-dotted border-[#a6987e] pb-1">
                        <span
                          className="w-5 h-5 rounded border flex items-center justify-center text-[11px] font-bold shrink-0"
                          style={{ backgroundColor: shield.bg, borderColor: shield.border, color: shield.text }}
                        >
                          {idx + 1}
                        </span>
                        <GoalCheckbox
                          checked={goal.done}
                          label={`Mark weekly goal ${idx + 1} done`}
                          onToggle={() =>
                            onUpdateWeekly(selectedWeekKey, {
                              ...weeklySheet,
                              topGoals: weeklySheet.topGoals.map((g) =>
                                g.id === goal.id ? { ...g, done: !g.done } : g
                              ),
                            })
                          }
                        />
                        <input
                          type="text"
                          value={goal.text}
                          onChange={(e) =>
                            onUpdateWeekly(selectedWeekKey, {
                              ...weeklySheet,
                              topGoals: weeklySheet.topGoals.map((g) =>
                                g.id === goal.id ? { ...g, text: e.target.value } : g
                              ),
                            })
                          }
                          placeholder={`Goal #${idx + 1}`}
                          className={`flex-1 min-w-0 bg-transparent text-[13px] focus:outline-none ${
                            goal.done ? 'line-through text-[#8a806f]' : 'text-[#2e261c]'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="lg:col-span-5 rounded-xl bg-[#f3e6c2] border-2 border-[#8c6b3d] p-3.5 flex flex-col justify-between gap-2.5 shadow-inner">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5b4322]">
                    Weekly Progress · {weeklyStats.pct}%
                  </span>
                  <span className="font-display text-lg font-bold text-[#3c2d19] tabular-nums">
                    +{weeklyStats.xp} XP
                  </span>
                </div>
                <div className="h-3.5 rounded-md bg-[#dfd2ad] border border-[#7c6139] overflow-hidden">
                  <div className="h-full bg-[#6d8746] transition-all duration-200" style={{ width: `${weeklyStats.pct}%` }} />
                </div>
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#b37e20] shrink-0" />
                  <input
                    type="text"
                    value={weeklySheet.reward}
                    onChange={(e) =>
                      onUpdateWeekly(selectedWeekKey, { ...weeklySheet, reward: e.target.value })
                    }
                    placeholder="Weekend reward when complete..."
                    className="flex-1 bg-transparent border-b border-dotted border-[#8c6b3d] text-[12.5px] focus:outline-none pb-0.5"
                  />
                </div>
              </section>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {weeklySheet.days.map((day, dIdx) => {
                const dateIso = addDays(selectedWeekKey, dIdx);
                const isToday = dateIso === todayIso;
                return (
                  <section
                    key={day.dayKey}
                    className={`rounded-xl bg-[#fffdf7] border-2 overflow-hidden shadow-sm flex flex-col ${
                      isToday ? 'border-[#566d3e]' : 'border-[#b9a67f]'
                    }`}
                  >
                    <div
                      className={`px-3 py-1.5 flex items-center justify-between text-[12.5px] font-bold uppercase tracking-wide ${
                        isToday ? 'bg-[#566d3e] text-[#fff8e6]' : 'bg-[#e9dcc0] text-[#4c391d]'
                      }`}
                    >
                      <span>{day.label}</span>
                      <span className="font-mono text-[10.5px] opacity-85">{dateIso.slice(5)}</span>
                    </div>
                    <div className="p-2.5 flex flex-col gap-1.5 flex-1">
                      {day.goals.map((g, gIdx) => (
                        <div key={g.id} className="flex items-center gap-1.5 border-b border-dotted border-[#b3a487] pb-1 min-h-[26px]">
                          <GoalCheckbox
                            checked={g.done}
                            label={`Mark ${day.label} goal ${gIdx + 1} done`}
                            onToggle={() =>
                              onUpdateWeekly(selectedWeekKey, {
                                ...weeklySheet,
                                days: weeklySheet.days.map((dd) =>
                                  dd.dayKey === day.dayKey
                                    ? {
                                        ...dd,
                                        goals: dd.goals.map((gg) =>
                                          gg.id === g.id ? { ...gg, done: !gg.done } : gg
                                        ),
                                      }
                                    : dd
                                ),
                              })
                            }
                          />
                          <input
                            type="text"
                            value={g.text}
                            onChange={(e) =>
                              onUpdateWeekly(selectedWeekKey, {
                                ...weeklySheet,
                                days: weeklySheet.days.map((dd) =>
                                  dd.dayKey === day.dayKey
                                    ? {
                                        ...dd,
                                        goals: dd.goals.map((gg) =>
                                          gg.id === g.id ? { ...gg, text: e.target.value } : gg
                                        ),
                                      }
                                    : dd
                                ),
                              })
                            }
                            className={`flex-1 min-w-0 bg-transparent text-[12.5px] focus:outline-none ${
                              g.done ? 'line-through text-[#8a806f]' : 'text-[#2e261c]'
                            }`}
                          />
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}

              <section className="rounded-xl bg-[#fffdf7] border-2 border-[#2d5478] overflow-hidden shadow-sm flex flex-col">
                <div className="bg-[#2d5478] text-[#fff8e6] px-3 py-1.5 text-[12.5px] font-bold uppercase tracking-wide flex items-center gap-1.5">
                  <Sprout className="w-3.5 h-3.5 text-[#cfe6ff]" />
                  <span>Weekly Reflection</span>
                </div>
                <textarea
                  value={weeklySheet.reflection}
                  onChange={(e) =>
                    onUpdateWeekly(selectedWeekKey, { ...weeklySheet, reflection: e.target.value })
                  }
                  placeholder="Biggest wins, weak chapters to revisit, and next week's focus..."
                  className="flex-1 min-h-[150px] p-3 bg-transparent text-[12.5px] text-[#2e261c] focus:outline-none resize-none writing-dots"
                />
              </section>
            </div>
          </div>

          <StylusCanvas
            strokes={weeklySheet.inkStrokes}
            onChangeStrokes={(next) => setActiveStrokes(next, true)}
            active={drawTool !== 'select'}
            tool={drawTool === 'select' ? 'pen' : drawTool}
            penStyle="ballpoint"
            highlighterStyle="chisel"
            color={drawTool === 'highlighter' ? hlColor : penColor}
            size={drawTool === 'highlighter' ? 16 : penSize}
            opacity={drawTool === 'highlighter' ? 0.36 : 1}
            smoothLevel={smoothLevel}
          />
        </div>
      )}

      {/* ==================== MONTHLY PLANNER ==================== */}
      {tab === 'monthly' && (
        <div className={`relative rounded-2xl border-2 shadow-[0_8px_28px_rgba(48,36,18,0.12)] overflow-hidden ${sheetBg}`}>
          <QuestBanner
            title={isPastel ? 'THIS MONTH' : 'MONTHLY QUEST'}
            subtitle="BIG GOALS. STEADY HABITS."
            isPastel={isPastel}
            dateBadge={<span>{formatMonthLabel(selectedMonthKey)}</span>}
          />

          <div className="p-4 sm:p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-4 flex flex-col gap-4">
                <section className={`rounded-2xl bg-[#fffdf9] border-2 ${borderPrimary} overflow-hidden shadow-xs`}>
                  <div className={`${hdrPrimary} px-4 py-2 font-display text-[14.5px] font-bold uppercase tracking-wide flex items-center gap-2`}>
                    <Swords className="w-4 h-4 opacity-85" />
                    <span>Monthly Goals</span>
                  </div>
                  <div className="p-3.5 flex flex-col gap-1.5">
                    {monthlySheet.goals.map((g, idx) => (
                      <div key={g.id} className="flex items-center gap-2 border-b border-dotted border-[#a6987e] pb-1 min-h-[28px]">
                        <GoalCheckbox
                          checked={g.done}
                          isPastel={isPastel}
                          label={`Mark monthly goal ${idx + 1} done`}
                          onToggle={() =>
                            onUpdateMonthly(selectedMonthKey, {
                              ...monthlySheet,
                              goals: monthlySheet.goals.map((item) =>
                                item.id === g.id ? { ...item, done: !item.done } : item
                              ),
                            })
                          }
                        />
                        <input
                          type="text"
                          value={g.text}
                          onChange={(e) =>
                            onUpdateMonthly(selectedMonthKey, {
                              ...monthlySheet,
                              goals: monthlySheet.goals.map((item) =>
                                item.id === g.id ? { ...item, text: e.target.value } : item
                              ),
                            })
                          }
                          placeholder={`Goal ${idx + 1}`}
                          className={`flex-1 bg-transparent text-[13px] focus:outline-none ${
                            g.done ? 'line-through text-[#8a806f]' : 'text-[#2e261c]'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <section className={`rounded-2xl bg-[#fffdf9] border-2 ${borderAccent} overflow-hidden shadow-xs`}>
                  <div className={`${hdrAccent} px-4 py-2 font-display text-[14.5px] font-bold uppercase tracking-wide flex items-center gap-2`}>
                    <Trophy className="w-4 h-4 text-[#d6a93f]" />
                    <span>Milestones</span>
                  </div>
                  <div className="p-3.5 flex flex-col gap-2">
                    {monthlySheet.milestones.map((m, idx) => (
                      <div key={m.id} className="flex items-center gap-2 border-b border-dotted border-[#a6987e] pb-1">
                        <GoalCheckbox
                          checked={m.done}
                          isPastel={isPastel}
                          label={`Mark milestone ${idx + 1} done`}
                          onToggle={() =>
                            onUpdateMonthly(selectedMonthKey, {
                              ...monthlySheet,
                              milestones: monthlySheet.milestones.map((item) =>
                                item.id === m.id ? { ...item, done: !item.done } : item
                              ),
                            })
                          }
                        />
                        <input
                          type="text"
                          value={m.text}
                          onChange={(e) =>
                            onUpdateMonthly(selectedMonthKey, {
                              ...monthlySheet,
                              milestones: monthlySheet.milestones.map((item) =>
                                item.id === m.id ? { ...item, text: e.target.value } : item
                              ),
                            })
                          }
                          placeholder={`Milestone ${idx + 1}`}
                          className={`flex-1 bg-transparent text-[13px] focus:outline-none ${
                            m.done ? 'line-through text-[#8a806f]' : 'text-[#2e261c]'
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                </section>

                <div className={`rounded-xl border-2 p-3.5 flex flex-col gap-2 ${isPastel ? 'bg-[#edf3f8] border-[#3c4146]/40' : 'bg-[#f3e6c2] border-[#8c6b3d]'}`}>
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#5b4322]">
                    <span>Month Progress · {monthlyStats.pct}%</span>
                    <span className="font-display text-base text-[#3c2d19] tabular-nums">
                      +{monthlyStats.xp} XP
                    </span>
                  </div>
                  <div className="h-3.5 rounded-md bg-white/75 border border-[#7c6139]/60 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${isPastel ? 'bg-[#8fb087]' : 'bg-[#6d8746]'}`}
                      style={{ width: `${monthlyStats.pct}%` }}
                    />
                  </div>
                  <input
                    type="text"
                    value={monthlySheet.focusWord}
                    onChange={(e) =>
                      onUpdateMonthly(selectedMonthKey, { ...monthlySheet, focusWord: e.target.value })
                    }
                    placeholder="Word of the month (e.g. Consistency)"
                    className="w-full bg-transparent border-b border-dotted border-[#8c6b3d] text-[12.5px] focus:outline-none pt-1 pb-0.5"
                  />
                </div>
              </div>

              <div className="xl:col-span-8 flex flex-col gap-4">
                <section className={`rounded-2xl bg-[#fffdf9] border-2 ${borderSchedule} overflow-hidden shadow-xs`}>
                  <div className={`grid grid-cols-7 text-center text-[11.5px] font-bold uppercase tracking-wider py-2 ${hdrSchedule}`}>
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 border-t border-[#b3c1ce]">
                    {monthCells.map((cell, idx) => {
                      if (!cell) {
                        return (
                          <div
                            key={`empty-${idx}`}
                            className="min-h-[82px] bg-[#f4efe1]/55 border-r border-b border-[#dfd4ba]"
                          />
                        );
                      }
                      const isToday = cell.iso === todayIso;
                      return (
                        <div
                          key={cell.iso}
                          className={`min-h-[82px] p-1.5 border-r border-b border-[#dfd4ba] flex flex-col ${
                            isToday ? 'bg-[#edf5e4]' : 'bg-[#fffdf9]'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span
                              className={`text-[11px] font-bold px-1.5 py-0.5 rounded tabular-nums ${
                                isToday ? 'bg-[#566d3e] text-white' : 'text-[#5b4c38]'
                              }`}
                            >
                              {cell.day}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedDate(cell.iso);
                                setTab('daily');
                              }}
                              className="text-[10px] text-[#2d5478] hover:underline cursor-pointer"
                            >
                              Open
                            </button>
                          </div>
                          <textarea
                            value={monthlySheet.dayNotes[cell.iso] ?? ''}
                            onChange={(e) =>
                              onUpdateMonthly(selectedMonthKey, {
                                ...monthlySheet,
                                dayNotes: { ...monthlySheet.dayNotes, [cell.iso]: e.target.value },
                              })
                            }
                            className="flex-1 w-full bg-transparent text-[11px] leading-snug text-[#2e261c] focus:outline-none resize-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className={`rounded-2xl bg-[#fffdf9] border-2 ${isPastel ? 'border-[#3c4146]/45' : 'border-[#b99f6b]'} overflow-hidden shadow-xs`}>
                  <div className={`${isPastel ? 'bg-[#e1eddc] text-[#2f3d2b]' : 'bg-[#efe2be] text-[#4c391d]'} border-b border-[#c9b27e]/60 px-4 py-1.5 flex items-center gap-2 font-display text-[14px] font-bold uppercase tracking-wide`}>
                    <Sprout className="w-4 h-4 text-[#567c44]" />
                    <span>Monthly Reflection</span>
                  </div>
                  <textarea
                    value={monthlySheet.reflection}
                    onChange={(e) =>
                      onUpdateMonthly(selectedMonthKey, { ...monthlySheet, reflection: e.target.value })
                    }
                    rows={3}
                    placeholder="What milestones did you conquer this month? What carries into next month?"
                    className="w-full p-3.5 bg-transparent text-[13px] focus:outline-none resize-none writing-dots"
                  />
                </section>
              </div>
            </div>
          </div>

          <StylusCanvas
            strokes={monthlySheet.inkStrokes}
            onChangeStrokes={(next) => setActiveStrokes(next, true)}
            active={drawTool !== 'select'}
            tool={drawTool === 'select' ? 'pen' : drawTool}
            penStyle="ballpoint"
            highlighterStyle="chisel"
            color={drawTool === 'highlighter' ? hlColor : penColor}
            size={drawTool === 'highlighter' ? 16 : penSize}
            opacity={drawTool === 'highlighter' ? 0.36 : 1}
            smoothLevel={smoothLevel}
          />
        </div>
      )}
    </div>
  );
}
