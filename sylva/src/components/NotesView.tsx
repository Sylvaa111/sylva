import React, { useMemo, useState } from 'react';
import { Feather, Leaf, Pin, Plus, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { PlannerNote } from '../types';
import { LeafMark } from './WoodlandArt';
import { Modal } from './Modal';
import { formatShortDate, getTodayIso, makeId } from '../utils/storage';

interface NotesViewProps {
  notes: PlannerNote[];
  initialNote: PlannerNote | null;
  onClearInitial: () => void;
  onAdd: (note: PlannerNote) => void;
  onUpdate: (id: string, patch: Partial<PlannerNote>) => void;
  onDelete: (id: string) => void;
}

const TINTS: { id: PlannerNote['tint']; label: string; cls: string }[] = [
  { id: 'parchment', label: 'Parchment', cls: 'bg-[#f4efdf] border-[#dfd5be]' },
  { id: 'honey', label: 'Honey', cls: 'bg-[#f4e9cf] border-[#e0cfa7]' },
  { id: 'sage', label: 'Sage', cls: 'bg-[#e6ece0] border-[#c8d4bc]' },
  { id: 'rose', label: 'Clay Rose', cls: 'bg-[#f4e7e2] border-[#dfc9c0]' },
];

export function NotesView({
  notes,
  initialNote,
  onClearInitial,
  onAdd,
  onUpdate,
  onDelete,
}: NotesViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(Boolean(initialNote));
  const [editing, setEditing] = useState<PlannerNote | null>(initialNote);

  const [title, setTitle] = useState(editing?.title ?? '');
  const [content, setContent] = useState(editing?.content ?? '');
  const [category, setCategory] = useState(editing?.category ?? 'Ideas');
  const [tint, setTint] = useState<PlannerNote['tint']>(editing?.tint ?? 'parchment');
  const [pinned, setPinned] = useState(editing?.pinned ?? true);
  const [icon, setIcon] = useState<NonNullable<PlannerNote['icon']>>(editing?.icon ?? 'leaf');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContent('');
    setCategory('Ideas');
    setTint('parchment');
    setPinned(true);
    setIcon('leaf');
    setModalOpen(true);
  };

  const openEdit = (n: PlannerNote) => {
    setEditing(n);
    setTitle(n.title);
    setContent(n.content);
    setCategory(n.category);
    setTint(n.tint);
    setPinned(n.pinned);
    setIcon(n.icon ?? 'leaf');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    onClearInitial();
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      onUpdate(editing.id, {
        title: title.trim(),
        content,
        category: category.trim() || 'General',
        tint,
        pinned,
        icon,
        updatedAt: getTodayIso(),
      });
    } else {
      onAdd({
        id: makeId('note'),
        title: title.trim(),
        content,
        category: category.trim() || 'General',
        tint,
        pinned,
        icon,
        updatedAt: getTodayIso(),
      });
    }
    closeModal();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...notes]
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.category.toLowerCase().includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [notes, search]);

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              Notes
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Pin quick reminders, shopping lists, and seasonal daydreams.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] text-[13px]"
            />
          </div>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#fbf8ef] text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New note</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((n) => {
          const tintCls = TINTS.find((t) => t.id === n.tint)?.cls ?? TINTS[0].cls;
          return (
            <article
              key={n.id}
              onClick={() => openEdit(n)}
              className={`rounded-2xl border ${tintCls} p-5 flex flex-col gap-3 cursor-pointer hover:border-[var(--accent)]/60 transition-colors min-h-[168px]`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-[17px] font-semibold text-[var(--ink)] truncate">
                    {n.title}
                  </h2>
                  <p className="text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                    {n.category} · {formatShortDate(n.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => onUpdate(n.id, { pinned: !n.pinned })}
                    className={`p-1.5 rounded-lg cursor-pointer ${
                      n.pinned ? 'text-[var(--accent)] bg-white/60' : 'text-[var(--ink-muted)] hover:bg-white/50'
                    }`}
                    title={n.pinned ? 'Unpin from Home' : 'Pin to Home'}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(n.id)}
                    className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-white/60 hover:text-[#9f4a3c] cursor-pointer"
                    aria-label="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)] whitespace-pre-line flex-1">
                {n.content}
              </p>

              <div className="flex justify-end">
                {n.icon === 'bag' ? (
                  <ShoppingBag className="w-4 h-4 text-[#a47435]" />
                ) : n.icon === 'feather' ? (
                  <Feather className="w-4 h-4 text-[#b56654]" />
                ) : (
                  <Leaf className="w-4 h-4 text-[#587447]" />
                )}
              </div>
            </article>
          );
        })}
      </div>

      <Modal open={modalOpen} title={editing ? 'Edit note' : 'New note'} onClose={closeModal}>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={50}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[14px]"
              />
            </div>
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
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Content</label>
            <textarea
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note..."
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2.5 text-[13.5px] leading-relaxed"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {TINTS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTint(t.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11.5px] cursor-pointer ${t.cls} ${
                    tint === t.id ? 'ring-2 ring-[var(--accent)] font-medium' : ''
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="accent-[var(--accent)] w-4 h-4"
              />
              <span>Pin to Home</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13.5px] text-[var(--ink-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13.5px] font-medium cursor-pointer"
            >
              Save note
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
