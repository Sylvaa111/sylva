import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Coffee,
  Flower2,
  Heart,
  Leaf,
  Map as MapIcon,
  Minus,
  Music,
  Pin,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PlannerTracker } from '../types';
import { LeafMark } from './WoodlandArt';
import { Modal } from './Modal';
import { makeId } from '../utils/storage';

interface TrackersViewProps {
  trackers: PlannerTracker[];
  featuredId: string;
  onPinFeatured: (id: string) => void;
  onAddTracker: (tracker: PlannerTracker) => void;
  onUpdateTracker: (id: string, patch: Partial<PlannerTracker>) => void;
  onDeleteTracker: (id: string) => void;
}

const ICONS: PlannerTracker['icon'][] = ['book', 'leaf', 'cup', 'flower', 'spark', 'music', 'map', 'heart'];

function RenderTrackerIcon({ name, className = 'w-5 h-5' }: { name: PlannerTracker['icon']; className?: string }) {
  switch (name) {
    case 'book':
      return <BookOpen className={`${className} text-[#7d5632]`} />;
    case 'leaf':
      return <Leaf className={`${className} text-[#527841]`} />;
    case 'cup':
      return <Coffee className={`${className} text-[#8f6743]`} />;
    case 'flower':
      return <Flower2 className={`${className} text-[#be7268]`} />;
    case 'music':
      return <Music className={`${className} text-[#647b8c]`} />;
    case 'map':
      return <MapIcon className={`${className} text-[#587447]`} />;
    case 'heart':
      return <Heart className={`${className} text-[#bd6e68]`} />;
    default:
      return <Sparkles className={`${className} text-[#c28e34]`} />;
  }
}

export function TrackersView({
  trackers,
  featuredId,
  onPinFeatured,
  onAddTracker,
  onUpdateTracker,
  onDeleteTracker,
}: TrackersViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [target, setTarget] = useState(20);
  const [icon, setIcon] = useState<PlannerTracker['icon']>('book');
  const [itemDrafts, setItemDrafts] = useState<Record<string, string>>({});

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddTracker({
      id: makeId('trk'),
      name: name.trim(),
      icon,
      current: 0,
      target: Math.max(1, Number(target) || 10),
      subtitle: subtitle.trim() || 'Personal collection tracker',
      items: [],
    });
    setName('');
    setSubtitle('');
    setTarget(20);
    setModalOpen(false);
  };

  const handleAddItem = (trk: PlannerTracker) => {
    const val = (itemDrafts[trk.id] ?? '').trim();
    if (!val) return;
    onUpdateTracker(trk.id, {
      items: [...trk.items, { id: makeId('ti'), name: val, done: false }],
    });
    setItemDrafts((prev) => ({ ...prev, [trk.id]: '' }));
  };

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              Trackers & Collections
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Keep counts and checklists for books, habits, recipes, plants, or anything you love.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#fbf8ef] text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New tracker</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {trackers.map((trk) => {
          const pct = Math.min(100, Math.round((trk.current / Math.max(1, trk.target)) * 100));
          const isFeatured = trk.id === featuredId;
          return (
            <section
              key={trk.id}
              className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center shrink-0">
                    <RenderTrackerIcon name={trk.icon} className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold text-[var(--ink)] truncate">
                      {trk.name}
                    </h2>
                    <p className="text-[12px] text-[var(--ink-muted)] truncate">{trk.subtitle}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onPinFeatured(trk.id)}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                      isFeatured
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--ink-muted)] hover:bg-[var(--paper-bg)]'
                    }`}
                    title={isFeatured ? 'Featured on Home' : 'Feature on Home'}
                    aria-label="Feature tracker on Home"
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTracker(trk.id)}
                    className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[#f6e4e0] hover:text-[#9f4a3c] cursor-pointer"
                    aria-label="Delete tracker"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Progress + Counter */}
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="h-2.5 rounded-full bg-[#e6dfd0] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums shrink-0">
                  {trk.current} / {trk.target}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateTracker(trk.id, { current: Math.max(0, trk.current - 1) })}
                    className="w-7 h-7 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center cursor-pointer"
                    aria-label="Decrease count"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTracker(trk.id, { current: Math.min(trk.target, trk.current + 1) })
                    }
                    className="w-7 h-7 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-[var(--accent)] flex items-center justify-center cursor-pointer"
                    aria-label="Increase count"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Checklist */}
              <div className="border-t border-[var(--paper-border)]/80 pt-3 flex flex-col gap-1.5">
                {trk.items.map((item) => (
                  <div key={item.id} className="group flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTracker(trk.id, {
                          items: trk.items.map((i) =>
                            i.id === item.id ? { ...i, done: !i.done } : i
                          ),
                        })
                      }
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                        item.done
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                          : 'border-[#b9ad94] bg-white/70'
                      }`}
                    >
                      {item.done && <Check className="w-2.5 h-2.5" />}
                    </button>
                    <span
                      className={`flex-1 text-[13px] ${
                        item.done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'
                      }`}
                    >
                      {item.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTracker(trk.id, {
                          items: trk.items.filter((i) => i.id !== item.id),
                        })
                      }
                      className="opacity-0 group-hover:opacity-100 p-0.5 text-[var(--ink-muted)] hover:text-[#9f4a3c] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                <div className="flex items-center gap-2 mt-1.5">
                  <input
                    type="text"
                    value={itemDrafts[trk.id] ?? ''}
                    onChange={(e) => setItemDrafts((prev) => ({ ...prev, [trk.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddItem(trk)}
                    placeholder={`Add ${trk.name.toLowerCase()} entry...`}
                    maxLength={80}
                    className="flex-1 text-[12.5px] bg-[var(--paper-bg)] border border-[var(--paper-border)] rounded-lg px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddItem(trk)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-[12px] font-medium cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <Modal open={modalOpen} title="New tracker" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={30}
              placeholder="e.g., Movies, Walks, Tea blends"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Short note</label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              maxLength={80}
              placeholder="e.g., Cozy films to watch this year"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Goal target</label>
            <input
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[13.5px] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1.5">Icon</label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  className={`p-2.5 rounded-xl border cursor-pointer ${
                    icon === i
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                      : 'bg-[var(--paper-bg)] border-[var(--paper-border)]'
                  }`}
                >
                  <RenderTrackerIcon name={i} />
                </button>
              ))}
            </div>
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
              Create tracker
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
