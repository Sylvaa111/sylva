import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, MapPin, Plus, Trash2 } from 'lucide-react';
import { CalendarEvent } from '../types';
import { LeafMark } from './WoodlandArt';
import { Modal } from './Modal';
import { formatShortDate, getTodayIso, makeId } from '../utils/storage';

interface CalendarViewProps {
  events: CalendarEvent[];
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  onAddEvent: (ev: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CATEGORIES: CalendarEvent['category'][] = ['Focus', 'Personal', 'Social', 'Errand'];

export function CalendarView({
  events,
  selectedDate,
  onSelectDate,
  onAddEvent,
  onDeleteEvent,
}: CalendarViewProps) {
  const todayIso = getTodayIso();
  const initialDate = useMemo(() => {
    const parts = (selectedDate || todayIso).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, 1);
  }, [selectedDate, todayIso]);

  const [viewMonth, setViewMonth] = useState(initialDate);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('10:00');
  const [category, setCategory] = useState<CalendarEvent['category']>('Personal');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const cells = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = viewMonth.getMonth();
    const first = new Date(y, m, 1);
    const offset = (first.getDay() + 6) % 7;
    const days = new Date(y, m + 1, 0).getDate();
    const arr: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < offset; i++) arr.push(null);
    for (let d = 1; d <= days; d++) {
      arr.push({
        day: d,
        iso: `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }
    return arr;
  }, [viewMonth]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => a.time.localeCompare(b.time));
    }
    return map;
  }, [events]);

  const dayEvents = eventsByDate.get(selectedDate) ?? [];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddEvent({
      id: makeId('evt'),
      date: selectedDate || todayIso,
      time: time || '10:00',
      title: title.trim(),
      category,
      location: location.trim(),
      notes: notes.trim(),
    });
    setTitle('');
    setLocation('');
    setNotes('');
    setModalOpen(false);
  };

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              Calendar
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Schedule cozy plans, appointments, and weekly routines.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[#fbf8ef] text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add event</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Month Grid */}
        <section className="xl:col-span-8 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)]">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-semibold text-[var(--ink)]">
              {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  onSelectDate(todayIso);
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))}
                className="w-8 h-8 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))}
                className="w-8 h-8 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[12px] font-medium text-[var(--ink-muted)] mb-2">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {cells.map((cell, idx) => {
              if (!cell) return <div key={`e-${idx}`} className="min-h-[68px] sm:min-h-[82px]" />;
              const list = eventsByDate.get(cell.iso) ?? [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => onSelectDate(cell.iso)}
                  className={`min-h-[68px] sm:min-h-[82px] rounded-xl border p-2 text-left flex flex-col gap-1 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)]'
                      : 'bg-[var(--paper-bg)]/55 border-[var(--paper-border)]/70 hover:bg-[var(--paper-bg)]'
                  }`}
                >
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[12px] tabular-nums font-medium ${
                      isToday
                        ? 'bg-[var(--accent)] text-white font-semibold'
                        : 'text-[var(--ink)]'
                    }`}
                  >
                    {cell.day}
                  </span>
                  <div className="flex flex-col gap-0.5 overflow-hidden">
                    {list.slice(0, 2).map((ev) => (
                      <span
                        key={ev.id}
                        className="text-[10.5px] leading-tight text-[var(--ink-secondary)] truncate"
                      >
                        {ev.time} {ev.title}
                      </span>
                    ))}
                    {list.length > 2 && (
                      <span className="text-[10px] text-[var(--accent)] font-medium">
                        +{list.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Daily Agenda Sidebar */}
        <section className="xl:col-span-4 rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 shadow-[0_2px_10px_rgba(45,38,29,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--paper-border)]">
            <div>
              <span className="block text-[11.5px] text-[var(--ink-muted)]">Selected date</span>
              <h2 className="font-display text-lg font-semibold text-[var(--ink)] tabular-nums">
                {formatShortDate(selectedDate || todayIso)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[12px] font-medium hover:bg-[var(--accent)] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              + New
            </button>
          </div>

          <div className="flex flex-col gap-3 flex-1">
            {dayEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-3.5 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] text-[var(--ink-muted)] flex items-center gap-1.5 tabular-nums mb-0.5">
                    <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{ev.time}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ev.category}</span>
                  </div>
                  <h3 className="text-[14px] font-semibold text-[var(--ink)]">{ev.title}</h3>
                  {ev.location && (
                    <p className="text-[12px] text-[var(--ink-secondary)] flex items-center gap-1 mt-1">
                      <MapPin className="w-3 h-3 text-[var(--ink-muted)]" />
                      {ev.location}
                    </p>
                  )}
                  {ev.notes && (
                    <p className="text-[12px] text-[var(--ink-muted)] mt-1">{ev.notes}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteEvent(ev.id)}
                  className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:bg-[#f6e4e0] hover:text-[#9f4a3c] cursor-pointer"
                  aria-label="Delete event"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {dayEvents.length === 0 && (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-[13px] text-[var(--ink-muted)]">
                <p>No plans on this day yet.</p>
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="mt-2 text-[var(--accent)] font-medium hover:underline cursor-pointer"
                >
                  Add an event
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      <Modal open={modalOpen} title={`New event · ${formatShortDate(selectedDate || todayIso)}`} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Event title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              placeholder="e.g., Afternoon walk in the park"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[14px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEvent['category'])}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              maxLength={60}
              placeholder="Optional"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={200}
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
              Save event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
