import React from 'react';
import {
  BookOpen,
  Calendar,
  ClipboardCheck,
  Clock,
  Cloud,
  Compass,
  Download,
  GraduationCap,
  Home,
  LayoutGrid,
  Palette,
  RefreshCw,
  ScrollText,
  Sparkles,
  UserCircle2,
  X,
} from 'lucide-react';
import { NavSection, PlannerSettings } from '../types';
import { isSafeImageUrl } from '../utils/image';
import { KeeperMascot, LeafMark } from './WoodlandArt';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  settings: PlannerSettings;
  authUser?: { name: string; email: string; photoURL?: string | null } | null;
  onCycleTip: () => void;
  onBackupNow: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'notebook', label: 'Notebooks', icon: BookOpen },
  { id: 'syllabus', label: 'Syllabus', icon: GraduationCap },
  { id: 'studylog', label: 'Study Log', icon: Clock },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'tasks', label: 'Planners', icon: ScrollText },
  { id: 'trackers', label: 'Trackers', icon: Compass },
  { id: 'ai', label: 'AI Helper', icon: Sparkles },
  { id: 'gallery', label: 'Vision Board', icon: LayoutGrid },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'mocktests', label: 'Mock Tests', icon: ClipboardCheck },
  { id: 'profile', label: 'Profile & Drive', icon: Cloud },
];

export function Sidebar({
  active,
  onSelect,
  settings,
  authUser,
  onCycleTip,
  onBackupNow,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarBody = (
    <div className="flex flex-col h-full bg-[var(--spine-bg)] text-[var(--spine-text)] px-4 py-5 select-none">
      {/* Mobile close */}
      <div className="flex justify-end lg:hidden mb-1">
        <button
          type="button"
          onClick={onCloseMobile}
          className="p-2 rounded-lg text-[var(--spine-muted)] hover:text-white hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Carved wooden signboard */}
      <button
        type="button"
        onClick={() => {
          onSelect('home');
          onCloseMobile();
        }}
        className="wood-sign relative rounded-xl px-4 py-3.5 text-center mb-6 cursor-pointer transition-transform duration-150 hover:scale-[1.015] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0d79c]"
      >
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-[#5f824b] border-2 border-[#425c32] flex items-center justify-center text-[#f4e8ca] shadow-sm">
          <LeafMark className="w-3.5 h-3.5" />
        </span>
        <span className="block text-[11px] tracking-wide text-[#f0dec2] font-medium mt-0.5">
          Welcome to
        </span>
        <span className="block font-display text-[22px] leading-tight font-semibold text-[#fff9ec] truncate">
          {settings.plannerName || 'Sylva'}
        </span>
        <span className="block text-[12px] text-[#e7d4b3] truncate">
          {settings.plannerLabel || 'Planner'}
        </span>
        {/* Corner nails */}
        <span className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-[#472d18]/70" />
        <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-[#472d18]/70" />
        <span className="absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full bg-[#472d18]/70" />
        <span className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-[#472d18]/70" />
      </button>

      {/* Navigation items */}
      <nav className="flex flex-col gap-1 flex-1" aria-label="Planner sections">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                onSelect(id);
                onCloseMobile();
              }}
              className={`group flex items-center gap-3 px-4 py-2.5 rounded-xl text-[14px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer text-left ${
                isActive
                  ? 'bg-[var(--spine-active-bg)] text-[var(--spine-active-text)] shadow-sm'
                  : 'text-[var(--spine-text)]/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon
                className={`w-[17px] h-[17px] shrink-0 transition-colors ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--spine-muted)] group-hover:text-[#f6edd6]'
                }`}
              />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mascot & Tip of the Day */}
      <div className="mt-5 pt-2 shrink-0 hidden sm:block">
        <div className="-mb-3 relative z-10">
          <KeeperMascot />
        </div>
        <div className="relative rounded-xl bg-[#4c6443]/90 border border-[#6e8a5f]/60 px-3.5 py-3 text-center shadow-inner">
          <div className="flex items-center justify-center gap-1.5 text-[12px] font-display font-semibold text-[#f3e8c8] mb-1">
            <span>Tip of the day</span>
            <button
              type="button"
              onClick={onCycleTip}
              className="p-0.5 rounded hover:bg-white/15 text-[#dce4c9] transition-colors cursor-pointer"
              title="Next tip"
              aria-label="Show next tip"
            >
              <RefreshCw className="w-3 h-3" />
            </button>
          </div>
          <p className="text-[11.5px] leading-relaxed text-[#e6e8dc]">
            {settings.tipOfDay}
          </p>
        </div>

        {authUser && (
          <button
            type="button"
            onClick={() => {
              onSelect('profile');
              onCloseMobile();
            }}
            className="mt-2.5 w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/12 text-left cursor-pointer transition-colors"
            title="Open Profile & Google Drive"
          >
            <span className="w-7 h-7 rounded-full overflow-hidden bg-white/20 flex items-center justify-center shrink-0">
              {settings.userAvatarUrl && isSafeImageUrl(settings.userAvatarUrl) ? (
                <img src={settings.userAvatarUrl} alt="" className="w-full h-full object-cover" />
              ) : authUser.photoURL && isSafeImageUrl(authUser.photoURL) ? (
                <img src={authUser.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <UserCircle2 className="w-4.5 h-4.5 text-[#f2ead8]" />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11.5px] font-semibold text-[#fff9ec] truncate">
                {settings.userName || authUser.name}
              </span>
              <span className="block text-[10px] text-[var(--spine-muted)] truncate">
                {authUser.email}
              </span>
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onBackupNow}
          className="mt-2 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/15 text-[12px] font-medium text-[#f2ead8] cursor-pointer transition-colors"
          title="Download a full backup file of all notebooks, tests, logs & settings"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Backup All Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop cover spine */}
      <aside className="hidden lg:block w-[228px] shrink-0 border-r border-[#1c281b] rounded-l-2xl overflow-hidden">
        {sidebarBody}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[256px] max-w-[82vw] h-full shadow-2xl">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
