import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  Clock,
  Flame,
  ImagePlus,
  Loader2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { StudyLogEntry, StudySubjectEntry } from '../types';
import { LeafMark } from './WoodlandArt';
import { compressImageFile } from '../utils/image';
import { formatDayMonth, getTodayIso, makeId } from '../utils/storage';

interface StudyLogViewProps {
  logs: StudyLogEntry[];
  onAddLog: (entry: StudyLogEntry) => void;
  onDeleteLog: (id: string) => void;
  onNotify: (msg: string) => void;
}

const SUBJECT_COLORS: Record<string, string> = {
  Physics: '#5a7ea6',
  Chemistry: '#b8687c',
  Biology: '#5b8a5a',
  Botany: '#6d9960',
  Zoology: '#4c746e',
  Revision: '#c48c2d',
  'Mock Test': '#7a639c',
  Study: '#6d8858',
};

const PALETTE_CYCLE = ['#5a7ea6', '#b8687c', '#5b8a5a', '#c48c2d', '#7a639c', '#c47b5a', '#4c746e'];

function getColorForSubject(name: string, idx = 0): string {
  const key = Object.keys(SUBJECT_COLORS).find(
    (k) => k.toLowerCase() === name.trim().toLowerCase()
  );
  if (key) return SUBJECT_COLORS[key];
  return PALETTE_CYCLE[idx % PALETTE_CYCLE.length];
}

function formatDuration(totalMinutes: number): string {
  const m = Math.max(0, Math.round(totalMinutes));
  const hrs = Math.floor(m / 60);
  const mins = m % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function StudyLogView({ logs, onAddLog, onDeleteLog, onNotify }: StudyLogViewProps) {
  const todayIso = getTodayIso();

  // Screenshot import state
  const [parsing, setParsing] = useState(false);
  const [previewImg, setPreviewImg] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [draftDate, setDraftDate] = useState(todayIso);
  const [draftApp, setDraftApp] = useState('YPT');
  const [draftNote, setDraftNote] = useState('');
  const [draftSubjects, setDraftSubjects] = useState<StudySubjectEntry[]>([]);
  const [showDraftEditor, setShowDraftEditor] = useState(false);

  // Built-in live subject timer
  const [timerSubject, setTimerSubject] = useState('Physics');
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setTimerSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Metrics & charts
  const stats = useMemo(() => {
    const byDate: Record<string, number> = {};
    const bySubject: Record<string, { minutes: number; color: string }> = {};

    for (const entry of logs) {
      byDate[entry.date] = (byDate[entry.date] ?? 0) + entry.totalMinutes;
      for (const s of entry.subjects) {
        const key = s.subject.trim() || 'Study';
        const prev = bySubject[key] ?? { minutes: 0, color: s.color || getColorForSubject(key) };
        bySubject[key] = { minutes: prev.minutes + s.minutes, color: prev.color };
      }
    }

    const todayMinutes = byDate[todayIso] ?? 0;

    // Last 7 days array
    const last7: { iso: string; label: string; minutes: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      last7.push({
        iso,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        minutes: byDate[iso] ?? 0,
      });
    }

    const weekTotal = last7.reduce((sum, d) => sum + d.minutes, 0);
    const weekMax = Math.max(60, ...last7.map((d) => d.minutes));
    const totalAll = Object.values(byDate).reduce((a, b) => a + b, 0);

    // Streak counting backward from today (or yesterday if today is still empty)
    let streak = 0;
    const cursor = new Date();
    if (!byDate[todayIso]) cursor.setDate(cursor.getDate() - 1);
    for (let i = 0; i < 365; i++) {
      const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(
        cursor.getDate()
      ).padStart(2, '0')}`;
      if ((byDate[iso] ?? 0) > 0) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    const subjectRows = Object.entries(bySubject)
      .map(([subject, val]) => ({ subject, ...val }))
      .sort((a, b) => b.minutes - a.minutes);

    return { todayMinutes, weekTotal, weekMax, totalAll, streak, last7, subjectRows };
  }, [logs, todayIso]);

  const sortedLogs = useMemo(
    () => [...logs].sort((a, b) => b.date.localeCompare(a.date)),
    [logs]
  );

  const handleScreenshotUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setParseError(null);
    setParsing(true);
    try {
      const compressed = await compressImageFile(file, 1400, 0.88);
      setPreviewImg(compressed);

      const res = await fetch('/api/ai/parse-study-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: compressed, todayIso }),
      });

      const data = await res.json();
      if (!res.ok) {
        setParseError(data.error || 'Could not read that screenshot.');
        setDraftDate(todayIso);
        setDraftApp('YPT');
        setDraftNote('');
        setDraftSubjects([{ id: makeId('ss'), subject: 'Physics', minutes: 60, color: '#5a7ea6' }]);
        setShowDraftEditor(true);
        return;
      }

      setDraftDate(data.date || todayIso);
      setDraftApp(data.sourceApp || 'Study App');
      setDraftNote(data.note || '');
      const mapped: StudySubjectEntry[] = (data.subjects ?? []).map(
        (s: { subject: string; minutes: number }, idx: number) => ({
          id: makeId('ss'),
          subject: s.subject,
          minutes: s.minutes,
          color: getColorForSubject(s.subject, idx),
        })
      );
      setDraftSubjects(
        mapped.length > 0
          ? mapped
          : [{ id: makeId('ss'), subject: 'Study', minutes: data.totalMinutes || 60, color: '#6d8858' }]
      );
      setShowDraftEditor(true);
      onNotify(`Read ${data.sourceApp || 'screenshot'}! Review and tap Save.`);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : 'Could not upload screenshot. Try another image.'
      );
    } finally {
      setParsing(false);
    }
  };

  const openManualLog = () => {
    setPreviewImg(null);
    setParseError(null);
    setDraftDate(todayIso);
    setDraftApp('Manual');
    setDraftNote('');
    setDraftSubjects([
      { id: makeId('ss'), subject: 'Physics', minutes: 90, color: getColorForSubject('Physics') },
      { id: makeId('ss'), subject: 'Chemistry', minutes: 60, color: getColorForSubject('Chemistry') },
    ]);
    setShowDraftEditor(true);
  };

  const handleSaveDraft = () => {
    const clean = draftSubjects
      .map((s) => ({
        ...s,
        subject: s.subject.trim() || 'Study',
        minutes: Math.max(0, Math.round(Number(s.minutes) || 0)),
      }))
      .filter((s) => s.minutes > 0);

    if (clean.length === 0) {
      onNotify('Add at least one subject with minutes above 0.');
      return;
    }

    const totalMinutes = clean.reduce((sum, s) => sum + s.minutes, 0);
    onAddLog({
      id: makeId('slog'),
      date: draftDate || todayIso,
      sourceApp: draftApp.trim() || 'Study App',
      totalMinutes,
      subjects: clean,
      note: draftNote.trim() || undefined,
    });
    setShowDraftEditor(false);
    setPreviewImg(null);
    setParseError(null);
    onNotify(`Saved ${formatDuration(totalMinutes)} from ${draftApp || 'Study App'}!`);
  };

  const handleSaveTimerSession = () => {
    const mins = Math.max(1, Math.round(timerSeconds / 60));
    onAddLog({
      id: makeId('slog'),
      date: todayIso,
      sourceApp: 'Focus Timer',
      totalMinutes: mins,
      subjects: [
        {
          id: makeId('ss'),
          subject: timerSubject,
          minutes: mins,
          color: getColorForSubject(timerSubject),
        },
      ],
    });
    setTimerRunning(false);
    setTimerSeconds(0);
    onNotify(`Logged ${formatDuration(mins)} of ${timerSubject}!`);
  };

  const draftTotal = draftSubjects.reduce((sum, s) => sum + (Number(s.minutes) || 0), 0);

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              Study Hours & Imports
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Drop a screenshot from YPT, Forest, Toggl, Screen Time, or any timer app to keep an exact copy of your study track here.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openManualLog}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink)] text-[13px] font-medium hover:bg-[var(--paper-bg)] cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add manually</span>
          </button>
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium shadow-sm cursor-pointer whitespace-nowrap">
            {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
            <span>{parsing ? 'Reading screenshot…' : 'Import screenshot'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleScreenshotUpload}
              disabled={parsing}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
            <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Today</span>
          </div>
          <p className="font-display text-2xl font-semibold text-[var(--ink)] mt-1 tabular-nums">
            {formatDuration(stats.todayMinutes)}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
            <TrendingUp className="w-3.5 h-3.5 text-[#5a7ea6]" />
            <span>Last 7 Days</span>
          </div>
          <p className="font-display text-2xl font-semibold text-[var(--ink)] mt-1 tabular-nums">
            {formatDuration(stats.weekTotal)}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
            <Flame className="w-3.5 h-3.5 text-[#c47b35]" />
            <span>Study Streak</span>
          </div>
          <p className="font-display text-2xl font-semibold text-[var(--ink)] mt-1 tabular-nums">
            {stats.streak} {stats.streak === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center gap-1.5 text-[12px] text-[var(--ink-muted)]">
            <Sparkles className="w-3.5 h-3.5 text-[#7a639c]" />
            <span>All-Time Logged</span>
          </div>
          <p className="font-display text-2xl font-semibold text-[var(--ink)] mt-1 tabular-nums">
            {formatDuration(stats.totalAll)}
          </p>
        </div>
      </div>

      {/* Screenshot Import Preview / Editor */}
      {showDraftEditor && (
        <section className="rounded-2xl bg-[var(--paper-card)] border-2 border-[var(--accent)]/40 p-5 shadow-md flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                {previewImg ? 'Confirm Imported Study Log' : 'Add Study Session'}
              </h2>
              <p className="text-[12.5px] text-[var(--ink-secondary)]">
                Verify every subject and duration so it matches your app down to the exact minute.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowDraftEditor(false);
                setPreviewImg(null);
                setParseError(null);
              }}
              className="w-8 h-8 rounded-lg hover:bg-[var(--paper-bg)] flex items-center justify-center text-[var(--ink-muted)] cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {parseError && (
            <div className="rounded-xl bg-[#f8eae6] border border-[#dfb8ae] px-3.5 py-2.5 text-[12.5px] text-[#8d4234]">
              {parseError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-5 items-start">
            {previewImg && (
              <div className="w-full max-w-[210px] rounded-xl overflow-hidden border border-[var(--paper-border)] bg-[var(--paper-bg)] shrink-0">
                <img src={previewImg} alt="Imported study screenshot" className="w-full object-contain max-h-[290px]" />
              </div>
            )}

            <div className="flex flex-col gap-3 min-w-0">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">
                    App / Source
                  </label>
                  <input
                    type="text"
                    value={draftApp}
                    onChange={(e) => setDraftApp(e.target.value)}
                    placeholder="YPT, Forest…"
                    className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-[var(--ink-secondary)] mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={draftDate}
                    onChange={(e) => setDraftDate(e.target.value)}
                    className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
                  />
                </div>
                <div className="flex flex-col justify-end">
                  <div className="rounded-xl bg-[var(--accent-soft)]/70 border border-[var(--accent)]/25 px-3 py-2 flex items-center justify-between">
                    <span className="text-[11.5px] font-medium text-[var(--ink-secondary)]">Total</span>
                    <span className="font-mono text-[13.5px] font-semibold text-[var(--accent)] tabular-nums">
                      {formatDuration(draftTotal)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[var(--ink-secondary)]">
                    Subject Breakdown (minutes)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftSubjects((prev) => [
                        ...prev,
                        {
                          id: makeId('ss'),
                          subject: '',
                          minutes: 30,
                          color: PALETTE_CYCLE[prev.length % PALETTE_CYCLE.length],
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add subject</span>
                  </button>
                </div>

                {draftSubjects.map((s) => (
                  <div key={s.id} className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <input
                      type="text"
                      value={s.subject}
                      onChange={(e) =>
                        setDraftSubjects((prev) =>
                          prev.map((row) =>
                            row.id === s.id
                              ? {
                                  ...row,
                                  subject: e.target.value,
                                  color: getColorForSubject(e.target.value),
                                }
                              : row
                          )
                        )
                      }
                      placeholder="Subject name"
                      className="flex-1 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-1.5 text-[13px]"
                    />
                    <input
                      type="number"
                      min={0}
                      max={1440}
                      value={s.minutes}
                      onChange={(e) =>
                        setDraftSubjects((prev) =>
                          prev.map((row) =>
                            row.id === s.id ? { ...row, minutes: Number(e.target.value) } : row
                          )
                        )
                      }
                      className="w-24 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2.5 py-1.5 text-[13px] font-mono tabular-nums"
                    />
                    <span className="text-[11.5px] text-[var(--ink-muted)] w-12 text-right tabular-nums shrink-0">
                      {formatDuration(s.minutes)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSubjects((prev) => prev.filter((row) => row.id !== s.id))
                      }
                      className="w-7 h-7 rounded-lg hover:bg-[#f8eae6] text-[#9b4b3d] flex items-center justify-center cursor-pointer"
                      aria-label="Remove row"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Optional note (e.g., calm focus day, rank #4 in YPT group)"
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px]"
              />

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowDraftEditor(false);
                    setPreviewImg(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] text-[var(--ink-secondary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save to Study Log</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Middle Row: Dropzone / Live Subject Timer + 7-Day Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Universal Screenshot Drop Card + Live Subject Timer */}
        <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Live Subject Timer
            </h2>
            <p className="text-[12px] text-[var(--ink-muted)] mt-0.5">
              Or track right here without leaving your planner.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['Physics', 'Chemistry', 'Biology', 'Revision', 'Mock Test'].map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setTimerSubject(subj)}
                className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border cursor-pointer transition-colors ${
                  timerSubject === subj
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                }`}
              >
                {subj}
              </button>
            ))}
          </div>

          <div className="rounded-2xl bg-[var(--paper-bg)] border border-[var(--paper-border)] py-5 flex flex-col items-center justify-center">
            <span className="font-mono text-3xl sm:text-4xl font-semibold text-[var(--ink)] tabular-nums tracking-tight">
              {formatClock(timerSeconds)}
            </span>
            <span className="text-[11.5px] text-[var(--ink-muted)] mt-1">{timerSubject}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timerRunning ? 'Pause' : 'Start'}</span>
            </button>
            {timerSeconds >= 10 && (
              <button
                type="button"
                onClick={handleSaveTimerSession}
                className="px-3.5 py-2.5 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] text-[12.5px] font-semibold cursor-pointer"
              >
                Save
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(0);
              }}
              className="w-10 h-10 rounded-xl border border-[var(--paper-border)] bg-[var(--paper-bg)] flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
              aria-label="Reset timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          <label className="mt-1 rounded-xl border border-dashed border-[var(--paper-border)] hover:border-[var(--accent)] bg-[var(--paper-bg)]/60 p-3 flex items-center justify-center gap-2 text-[12.5px] text-[var(--ink-secondary)] cursor-pointer transition-colors">
            <Upload className="w-4 h-4 text-[var(--accent)]" />
            <span>Drop or choose a YPT / timer screenshot</span>
            <input type="file" accept="image/*" onChange={handleScreenshotUpload} className="hidden" />
          </label>
        </section>

        {/* Weekly Hours Bar Chart & Subject Split */}
        <section className="lg:col-span-2 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
              Weekly Rhythm
            </h2>
            <p className="text-[12px] text-[var(--ink-muted)] mt-0.5">
              Every screenshot import and saved timer session updates this view automatically.
            </p>
          </div>

          <div className="h-44 flex items-end justify-between gap-2.5 px-1 pt-4">
            {stats.last7.map((d) => {
              const pct = Math.max(4, Math.round((d.minutes / stats.weekMax) * 100));
              const isToday = d.iso === todayIso;
              return (
                <div key={d.iso} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10.5px] font-mono text-[var(--ink-muted)] tabular-nums">
                    {d.minutes > 0 ? formatDuration(d.minutes) : ''}
                  </span>
                  <div className="w-full max-w-[42px] flex-1 bg-[var(--paper-bg)] rounded-xl overflow-hidden flex items-end border border-[var(--paper-border)]/60">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${d.minutes > 0 ? pct : 0}%`,
                        backgroundColor: isToday ? 'var(--accent)' : 'var(--accent)',
                        opacity: isToday ? 1 : 0.65,
                      }}
                    />
                  </div>
                  <span
                    className={`text-[11.5px] ${
                      isToday ? 'font-semibold text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Subject Breakdown */}
          {stats.subjectRows.length > 0 && (
            <div className="pt-3 border-t border-[var(--paper-border)] flex flex-col gap-2">
              <h3 className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">
                Subject Split
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {stats.subjectRows.slice(0, 6).map((row) => {
                  const pct = stats.totalAll > 0 ? Math.round((row.minutes / stats.totalAll) * 100) : 0;
                  return (
                    <div key={row.subject} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-medium text-[var(--ink)] truncate">{row.subject}</span>
                        <span className="font-mono text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                          {formatDuration(row.minutes)} · {pct}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--paper-bg)] overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: row.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Study Log History */}
      <section className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
            Logged Sessions
          </h2>
          <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
            {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="rounded-xl bg-[var(--paper-bg)] border border-dashed border-[var(--paper-border)] p-8 text-center">
            <p className="font-display text-[16px] text-[var(--ink)]">No study logs yet</p>
            <p className="text-[13px] text-[var(--ink-muted)] mt-1 max-w-md mx-auto">
              Upload a screenshot from YPT, Forest, or any study timer app above—or start the built-in timer—and your exact subject breakdown will show up here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {sortedLogs.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                      <CalendarIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                      {formatDayMonth(entry.date)}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] font-medium">
                      {entry.sourceApp}
                    </span>
                    <span className="font-mono text-[13px] font-semibold text-[var(--ink)] tabular-nums">
                      {formatDuration(entry.totalMinutes)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {entry.subjects.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[var(--paper-border)] text-[11.5px] text-[var(--ink)]"
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                        <span>{s.subject}</span>
                        <span className="font-mono text-[var(--ink-muted)] tabular-nums">
                          {formatDuration(s.minutes)}
                        </span>
                      </span>
                    ))}
                  </div>
                  {entry.note && (
                    <p className="text-[12px] text-[var(--ink-muted)] italic">{entry.note}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteLog(entry.id)}
                  className="self-start sm:self-center w-8 h-8 rounded-lg hover:bg-[#f8eae6] text-[var(--ink-muted)] hover:text-[#9b4b3d] flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Delete study log"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
