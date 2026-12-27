import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Coffee,
  Heart,
  Leaf,
  Minus,
  Pencil,
  Plus,
  Search,
  Star,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import { PlannerTask } from '../types';
import { LeafMark } from './WoodlandArt';
import { Modal } from './Modal';
import { formatShortDate, getTodayIso, makeId } from '../utils/storage';

interface TasksViewProps {
  tasks: PlannerTask[];
  onAdd: (task: PlannerTask) => void;
  onUpdate: (id: string, patch: Partial<PlannerTask>) => void;
  onDelete: (id: string) => void;
}

const ICONS: { id: PlannerTask['icon']; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'leaf', label: 'Leaf' },
  { id: 'book', label: 'Book' },
  { id: 'coffee', label: 'Coffee' },
  { id: 'users', label: 'Social' },
  { id: 'heart', label: 'Heart' },
  { id: 'sun', label: 'Sun' },
  { id: 'check', label: 'Check' },
];

function RenderTaskIcon({ name }: { name: PlannerTask['icon'] }) {
  switch (name) {
    case 'star':
      return <Star className="w-4.5 h-4.5 text-[#c89132] fill-[#e5b858]" />;
    case 'leaf':
      return <Leaf className="w-4.5 h-4.5 text-[#567c44]" />;
    case 'book':
      return <BookOpen className="w-4.5 h-4.5 text-[#93623a]" />;
    case 'coffee':
      return <Coffee className="w-4.5 h-4.5 text-[#6d7a82]" />;
    case 'users':
      return <Users className="w-4.5 h-4.5 text-[#8c6443]" />;
    case 'heart':
      return <Heart className="w-4.5 h-4.5 text-[#c47264]" />;
    case 'sun':
      return <Sun className="w-4.5 h-4.5 text-[#cf9533]" />;
    default:
      return <Check className="w-4.5 h-4.5 text-[#567c44]" />;
  }
}

export function TasksView({ tasks, onAdd, onUpdate, onDelete }: TasksViewProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlannerTask | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Habits');
  const [icon, setIcon] = useState<PlannerTask['icon']>('leaf');
  const [current, setCurrent] = useState(0);
  const [target, setTarget] = useState(1);
  const [priority, setPriority] = useState<PlannerTask['priority']>('Medium');
  const [dueDate, setDueDate] = useState(getTodayIso());
  const [notes, setNotes] = useState('');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setCategory('Habits');
    setIcon('leaf');
    setCurrent(0);
    setTarget(1);
    setPriority('Medium');
    setDueDate(getTodayIso());
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (t: PlannerTask) => {
    setEditing(t);
    setTitle(t.title);
    setCategory(t.category);
    setIcon(t.icon);
    setCurrent(t.current);
    setTarget(t.target);
    setPriority(t.priority);
    setDueDate(t.dueDate);
    setNotes(t.notes ?? '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const safeTarget = Math.max(1, Number(target) || 1);
    const safeCurrent = Math.min(safeTarget, Math.max(0, Number(current) || 0));
    if (editing) {
      onUpdate(editing.id, {
        title: title.trim(),
        category: category.trim() || 'General',
        icon,
        current: safeCurrent,
        target: safeTarget,
        completed: safeCurrent >= safeTarget,
        priority,
        dueDate,
        notes: notes.trim(),
      });
    } else {
      onAdd({
        id: makeId('task'),
        title: title.trim(),
        category: category.trim() || 'General',
        icon,
        current: safeCurrent,
        target: safeTarget,
        completed: safeCurrent >= safeTarget,
        priority,
        dueDate,
        notes: notes.trim(),
      });
    }
    setModalOpen(false);
  };

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (filter === 'active' && t.completed) return false;
      if (filter === 'done' && !t.completed) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tasks, filter, search]);

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              Tasks & Goals
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5 tabular-nums">
            {completedCount} of {tasks.length} goals completed · Track daily habits or bigger milestones.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#fbf8ef] text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add task</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] self-start">
          {[
            { id: 'all', label: 'All' },
            { id: 'active', label: 'In progress' },
            { id: 'done', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-[var(--paper-card)] text-[var(--ink)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[13px] text-[var(--ink)]"
          />
        </div>
      </div>

      {/* Task rows */}
      <div className="flex flex-col gap-3">
        {filtered.map((task) => {
          const pct = Math.min(100, Math.round((task.current / Math.max(1, task.target)) * 100));
          return (
            <div
              key={task.id}
              className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 shadow-[0_2px_8px_rgba(45,38,29,0.03)]"
            >
              <button
                type="button"
                onClick={() => {
                  const nextDone = !task.completed;
                  onUpdate(task.id, {
                    completed: nextDone,
                    current: nextDone ? task.target : Math.min(task.current, Math.max(0, task.target - 1)),
                  });
                }}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  task.completed
                    ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                    : 'bg-[var(--paper-bg)] border-[var(--paper-border)] hover:border-[var(--accent)]'
                }`}
                aria-label={task.completed ? 'Mark task incomplete' : 'Mark task complete'}
              >
                {task.completed ? <Check className="w-4.5 h-4.5" /> : <RenderTaskIcon name={task.icon} />}
              </button>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3
                    className={`font-display text-[16px] font-semibold truncate ${
                      task.completed ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                    }`}
                  >
                    {task.title}
                  </h3>
                  <span className="text-[12.5px] font-semibold text-[var(--ink-secondary)] tabular-nums">
                    {task.current} / {task.target}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-muted)] mt-0.5 mb-2.5">
                  <span>{task.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{task.priority} priority</span>
                  {task.dueDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Due {formatShortDate(task.dueDate)}</span>
                    </>
                  )}
                </div>

                <div className="h-2 w-full rounded-full bg-[#e6dfd0] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.max(0, task.current - 1);
                    onUpdate(task.id, { current: next, completed: next >= task.target });
                  }}
                  className="w-8 h-8 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
                  aria-label="Decrease progress"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.min(task.target, task.current + 1);
                    onUpdate(task.id, { current: next, completed: next >= task.target });
                  }}
                  className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/40 flex items-center justify-center text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer"
                  aria-label="Increase progress"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(task)}
                  className="w-8 h-8 rounded-lg hover:bg-[var(--paper-bg)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  aria-label="Edit task"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(task.id)}
                  className="w-8 h-8 rounded-lg hover:bg-[#f6e4e0] flex items-center justify-center text-[var(--ink-muted)] hover:text-[#9f4a3c] cursor-pointer"
                  aria-label="Delete task"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-10 text-center">
            <p className="text-[var(--ink-secondary)] mb-3">No matching tasks found.</p>
            <button
              type="button"
              onClick={openNew}
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
            >
              Create a task
            </button>
          </div>
        )}
      </div>

      <Modal open={modalOpen} title={editing ? 'Edit task' : 'New task'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder="e.g., Read 20 pages each evening"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[14px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                maxLength={24}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PlannerTask['priority'])}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Progress</label>
              <input
                type="number"
                min={0}
                value={current}
                onChange={(e) => setCurrent(Number(e.target.value))}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Target</label>
              <input
                type="number"
                min={1}
                value={target}
                onChange={(e) => setTarget(Number(e.target.value))}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Due date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2.5 py-2 text-[12.5px] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">Icon</label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIcon(opt.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[12px] cursor-pointer ${
                    icon === opt.id
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--ink)] font-medium'
                      : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                  }`}
                >
                  <RenderTaskIcon name={opt.id} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={240}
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
              className="px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13.5px] font-medium cursor-pointer"
            >
              Save task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
