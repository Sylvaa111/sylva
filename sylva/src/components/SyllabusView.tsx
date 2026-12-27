import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { SyllabusChapter } from '../types';
import { LeafMark } from './WoodlandArt';
import { Modal } from './Modal';
import { getChapterPercent } from '../data/neetSyllabus';
import { makeId } from '../utils/storage';

interface SyllabusViewProps {
  chapters: SyllabusChapter[];
  onToggleField: (
    id: string,
    field: 'chapterDone' | 'dpp' | 'moduleDone' | 'rev1' | 'rev2' | 'extraPractice'
  ) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onAddChapter: (chapter: SyllabusChapter) => void;
  onDeleteChapter: (id: string) => void;
  onAskAiAboutPending: (summary: string) => void;
}

const COLUMNS: {
  key: 'chapterDone' | 'dpp' | 'moduleDone' | 'rev1' | 'rev2' | 'extraPractice';
  label: string;
}[] = [
  { key: 'chapterDone', label: 'Done' },
  { key: 'dpp', label: 'DPP' },
  { key: 'moduleDone', label: 'Module' },
  { key: 'rev1', label: 'Rev 1' },
  { key: 'rev2', label: 'Rev 2' },
  { key: 'extraPractice', label: 'Extra' },
];

export function SyllabusView({
  chapters,
  onToggleField,
  onUpdateNotes,
  onAddChapter,
  onDeleteChapter,
  onAskAiAboutPending,
}: SyllabusViewProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | 'Physics' | 'Chemistry' | 'Biology'>('All');
  const [gradeFilter, setGradeFilter] = useState<'All' | 'Class 11' | 'Class 12'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pending' | 'In Progress' | 'Completed'>('All');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState<SyllabusChapter['subject']>('Physics');
  const [newGrade, setNewGrade] = useState<SyllabusChapter['grade']>('Class 11');
  const [newUnit, setNewUnit] = useState('');

  const stats = useMemo(() => {
    const calc = (list: SyllabusChapter[]) => {
      if (list.length === 0) return { count: 0, pct: 0, completed: 0, pending: 0 };
      const totalPct = list.reduce((sum, c) => sum + getChapterPercent(c), 0);
      const completed = list.filter((c) => getChapterPercent(c) === 100).length;
      const chaptersTicked = list.filter((c) => c.chapterDone).length;
      return {
        count: list.length,
        pct: Math.round(totalPct / list.length),
        completed,
        pending: list.length - chaptersTicked,
        chaptersTicked,
      };
    };

    return {
      overall: calc(chapters),
      physics: calc(chapters.filter((c) => c.subject === 'Physics')),
      chemistry: calc(chapters.filter((c) => c.subject === 'Chemistry')),
      biology: calc(chapters.filter((c) => c.subject === 'Biology')),
    };
  }, [chapters]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chapters.filter((c) => {
      if (subjectFilter !== 'All' && c.subject !== subjectFilter) return false;
      if (gradeFilter !== 'All' && c.grade !== gradeFilter) return false;
      const pct = getChapterPercent(c);
      if (statusFilter === 'Pending' && pct > 0) return false;
      if (statusFilter === 'In Progress' && (pct === 0 || pct === 100)) return false;
      if (statusFilter === 'Completed' && pct < 100) return false;
      if (q && !c.title.toLowerCase().includes(q) && !c.unit.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [chapters, subjectFilter, gradeFilter, statusFilter, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddChapter({
      id: makeId('ch'),
      subject: newSubject,
      grade: newGrade,
      unit: newUnit.trim() || 'Custom Unit',
      title: newTitle.trim(),
      chapterDone: false,
      dpp: false,
      moduleDone: false,
      rev1: false,
      rev2: false,
      extraPractice: false,
      notes: '',
    });
    setNewTitle('');
    setNewUnit('');
    setModalOpen(false);
  };

  const triggerAiStudyPlan = () => {
    const pendingList = chapters
      .filter((c) => !c.chapterDone)
      .slice(0, 12)
      .map((c) => `${c.subject} (${c.grade}): ${c.title}`)
      .join('; ');
    onAskAiAboutPending(
      `Overall NEET syllabus progress: ${stats.overall.pct}% (Physics ${stats.physics.pct}%, Chemistry ${stats.chemistry.pct}%). Pending chapters include: ${pendingList || 'None left!'}`
    );
  };

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              NEET Syllabus Tracker
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Track every Physics & Chemistry chapter across Done, DPP, Module, Revision 1, Revision 2, and Extra Practice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerAiStudyPlan}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] hover:border-[var(--accent)] text-[var(--ink)] text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[var(--gold)]" />
            <span>Plan with AI</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#fbf8ef] text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add chapter</span>
          </button>
        </div>
      </div>

      {/* Progress summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 shadow-[0_2px_8px_rgba(45,38,29,0.03)]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">Overall Goal Progress</span>
            <span className="font-display text-xl font-semibold text-[var(--accent)] tabular-nums">
              {stats.overall.pct}%
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#e6dfd0] overflow-hidden mb-2">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${stats.overall.pct}%` }}
            />
          </div>
          <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
            {stats.overall.pending} chapters pending · {stats.overall.completed} fully mastered
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 shadow-[0_2px_8px_rgba(45,38,29,0.03)]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">Physics</span>
            <span className="font-display text-xl font-semibold text-[#55708a] tabular-nums">
              {stats.physics.pct}%
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#e2e7ea] overflow-hidden mb-2">
            <div
              className="h-full rounded-full bg-[#55708a] transition-all duration-200"
              style={{ width: `${stats.physics.pct}%` }}
            />
          </div>
          <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
            {stats.physics.pending} pending · {stats.physics.count} chapters total
          </p>
        </div>

        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 shadow-[0_2px_8px_rgba(45,38,29,0.03)]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">Chemistry</span>
            <span className="font-display text-xl font-semibold text-[#9c6639] tabular-nums">
              {stats.chemistry.pct}%
            </span>
          </div>
          <div className="h-2.5 rounded-full bg-[#eae2d6] overflow-hidden mb-2">
            <div
              className="h-full rounded-full bg-[#9c6639] transition-all duration-200"
              style={{ width: `${stats.chemistry.pct}%` }}
            />
          </div>
          <p className="text-[12px] text-[var(--ink-muted)] tabular-nums">
            {stats.chemistry.pending} pending · {stats.chemistry.count} chapters total
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-0.5 p-1 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)]">
            {(['All', 'Physics', 'Chemistry', ...(stats.biology.count > 0 ? ['Biology'] : [])] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSubjectFilter(s as typeof subjectFilter)}
                className={`px-3 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer whitespace-nowrap ${
                  subjectFilter === s
                    ? 'bg-[var(--paper-card)] text-[var(--ink)] shadow-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value as typeof gradeFilter)}
            className="rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px] text-[var(--ink)] cursor-pointer"
          >
            <option value="All">All classes</option>
            <option value="Class 11">Class 11</option>
            <option value="Class 12">Class 12</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] px-3 py-2 text-[12.5px] text-[var(--ink)] cursor-pointer"
          >
            <option value="All">All statuses</option>
            <option value="Pending">Not started</option>
            <option value="In Progress">In progress</option>
            <option value="Completed">100% completed</option>
          </select>
        </div>

        <div className="relative lg:w-64">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapters..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[13px]"
          />
        </div>
      </div>

      {/* Chapter Matrix Table */}
      <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] shadow-[0_2px_10px_rgba(45,38,29,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[780px]">
            <thead>
              <tr className="bg-[var(--paper-bg)] border-b border-[var(--paper-border)] text-[12px] font-semibold text-[var(--ink-secondary)]">
                <th className="py-3 pl-4 pr-3">Chapter</th>
                {COLUMNS.map((col) => (
                  <th key={col.key} className="py-3 px-2 text-center whitespace-nowrap w-[66px]">
                    {col.label}
                  </th>
                ))}
                <th className="py-3 px-3 w-[132px]">Progress</th>
                <th className="py-3 pr-3 w-10" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((ch) => {
                const pct = getChapterPercent(ch);
                return (
                  <tr
                    key={ch.id}
                    className="border-b border-[var(--paper-border)]/65 last:border-b-0 hover:bg-[var(--paper-bg)]/45 transition-colors"
                  >
                    <td className="py-3 pl-4 pr-3">
                      <p className="text-[13.5px] font-medium text-[var(--ink)] leading-snug">
                        {ch.title}
                      </p>
                      <p className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                        {ch.subject} · {ch.grade} · {ch.unit}
                      </p>
                    </td>

                    {COLUMNS.map((col) => {
                      const checked = ch[col.key];
                      return (
                        <td key={col.key} className="py-3 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleField(ch.id, col.key)}
                            className={`w-6 h-6 mx-auto rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                              checked
                                ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                                : 'bg-white/75 border-[#bfb39a] hover:border-[var(--accent)]'
                            }`}
                            aria-label={`${ch.title} — ${col.label}: ${checked ? 'completed' : 'not completed'}`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      );
                    })}

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 rounded-full bg-[#e6dfd0] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[12px] font-semibold text-[var(--ink-secondary)] tabular-nums w-9 text-right">
                          {pct}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3 pr-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteChapter(ch.id)}
                        className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[#f6e4e0] hover:text-[#9f4a3c] cursor-pointer"
                        title="Remove chapter"
                        aria-label={`Remove ${ch.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length + 3} className="py-10 text-center text-[13.5px] text-[var(--ink-muted)]">
                    No chapters match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick chapter note hint */}
      {filtered.length > 0 && (
        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4">
          <label className="block text-[12px] font-medium text-[var(--ink-secondary)] mb-1.5">
            Quick note for "{filtered[0].title}"
          </label>
          <input
            type="text"
            value={filtered[0].notes ?? ''}
            onChange={(e) => onUpdateNotes(filtered[0].id, e.target.value)}
            placeholder="Write coaching batch date, weak topic, or DPP page number..."
            className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
          />
        </div>
      )}

      <Modal open={modalOpen} title="Add syllabus chapter" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAdd} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">
              Chapter name
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              maxLength={80}
              placeholder="e.g., Cell: The Unit of Life"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Subject</label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value as SyllabusChapter['subject'])}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              >
                <option value="Physics">Physics</option>
                <option value="Chemistry">Chemistry</option>
                <option value="Biology">Biology</option>
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Class</label>
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value as SyllabusChapter['grade'])}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              >
                <option value="Class 11">Class 11</option>
                <option value="Class 12">Class 12</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Unit</label>
            <input
              type="text"
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value)}
              maxLength={40}
              placeholder="e.g., Mechanics, Organic Chemistry"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[13.5px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13.5px] text-[var(--ink-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13.5px] font-medium cursor-pointer"
            >
              Add chapter
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
