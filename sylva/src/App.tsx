import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { BookOpen, Loader2, Menu } from 'lucide-react';
import {
  CustomSticker,
  DailyPlannerSheet,
  MockTest,
  MonthlyPlannerSheet,
  NavSection,
  NotebookBook,
  NotebookLayout,
  NotebookSpread,
  PageTint,
  PaperStyle,
  PlannerNote,
  PlannerSettings,
  PlannerState,
  StudyLogEntry,
  WeeklyPlannerSheet,
} from './types';
import { COZY_TIPS, getDefaultState } from './data/defaultState';
import { getChapterPercent } from './data/neetSyllabus';
import { getTodayIso, loadPlannerState, makeId, savePlannerState } from './utils/storage';
import { Sidebar } from './components/Sidebar';
import { SpiralSpine } from './components/SpiralSpine';
import { HomeView } from './components/HomeView';
import { NotebookView } from './components/NotebookView';
import { SyllabusView } from './components/SyllabusView';
import { StudyLogView } from './components/StudyLogView';
import { AiHelperView } from './components/AiHelperView';
import { PlannersView } from './components/PlannersView';
import { CalendarView } from './components/CalendarView';
import { TrackersView } from './components/TrackersView';
import { VisionBoardView } from './components/VisionBoardView';
import { getDefaultVisionBoards } from './data/defaultVisionBoards';
import { NotesView } from './components/NotesView';
import { MockTestView } from './components/MockTestView';
import { DesignView } from './components/DesignView';
import { LoginScreen } from './components/LoginScreen';
import { ProfileView } from './components/ProfileView';
import { clearAccessToken, googleSignIn, initAuth, logout } from './utils/googleAuth';

export default function App() {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [state, setState] = useState<PlannerState>(() => loadPlannerState());
  const [section, setSection] = useState<NavSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notebookFocusMode, setNotebookFocusMode] = useState(false);
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);
  const [activePageId, setActivePageId] = useState<string>(
    () => state.notebooks[0]?.pages[0]?.id ?? ''
  );
  const [selectedCalDate, setSelectedCalDate] = useState<string>(getTodayIso());
  const [initialNote, setInitialNote] = useState<PlannerNote | null>(null);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, token) => {
        setAuthUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setAuthUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => savePlannerState(state), 240);
    return () => window.clearTimeout(t);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.setAttribute('data-spiral', state.settings.spiralFinish);
  }, [state.settings.theme, state.settings.spiralFinish]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  }, []);

  const updateSettings = useCallback((patch: Partial<PlannerSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleGoogleLogin = useCallback(async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    try {
      const result = await googleSignIn();
      setAuthUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      if (result.user.displayName) {
        const firstName = result.user.displayName.split(' ')[0];
        setState((prev) => {
          if (!prev.settings.userName || prev.settings.userName === 'Robin' || prev.settings.userName === 'Student') {
            return { ...prev, settings: { ...prev.settings, userName: firstName } };
          }
          return prev;
        });
      }
      notify(`Welcome, ${result.user.displayName?.split(' ')[0] || 'friend'}!`);
    } catch (err) {
      console.error('Sign in failed:', err);
      setAuthNotice('Sign-in was cancelled or blocked. Please allow pop-ups and try again.');
    } finally {
      setIsLoggingIn(false);
    }
  }, [notify]);

  const handleReauth = useCallback(async () => {
    clearAccessToken();
    try {
      const result = await googleSignIn();
      setAuthUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      notify('Google Drive reconnected!');
    } catch {
      setAccessToken(null);
      setNeedsAuth(true);
      setAuthNotice('Please sign in again to reconnect Google Drive.');
    }
  }, [notify]);

  const handleSignOut = useCallback(async () => {
    await logout();
    setAuthUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    setSection('home');
    setNotebookFocusMode(false);
  }, []);

  const syllabusSummary = useMemo(() => {
    const total = state.syllabus.length || 1;
    const avg = Math.round(
      state.syllabus.reduce((s, c) => s + getChapterPercent(c), 0) / total
    );
    const pending = state.syllabus
      .filter((c) => !c.chapterDone)
      .slice(0, 12)
      .map((c) => `${c.subject} (${c.grade}): ${c.title}`)
      .join('; ');
    return `NEET Syllabus completion: ${avg}%. Pending chapters: ${pending || 'All chapters marked done!'}`;
  }, [state.syllabus]);

  const handleCycleTip = useCallback(() => {
    setState((prev) => {
      const idx = COZY_TIPS.indexOf(prev.settings.tipOfDay);
      const next = COZY_TIPS[(idx + 1) % COZY_TIPS.length];
      return { ...prev, settings: { ...prev.settings, tipOfDay: next } };
    });
  }, []);

  const handleIncrementTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const next = t.current >= t.target ? 0 : t.current + 1;
        return { ...t, current: next, completed: next >= t.target };
      }),
    }));
  }, []);

  const handleIncrementTracker = useCallback((trackerId: string) => {
    setState((prev) => ({
      ...prev,
      trackers: prev.trackers.map((t) => {
        if (t.id !== trackerId) return t;
        const next = t.current >= t.target ? t.current : t.current + 1;
        return { ...t, current: next };
      }),
    }));
  }, []);

  const handleAddNotebook = useCallback(
    (book: NotebookBook) => {
      setState((prev) => ({
        ...prev,
        notebooks: [book, ...prev.notebooks],
      }));
      notify('New notebook created!');
    },
    [notify]
  );

  const handleUpdateNotebook = useCallback((id: string, patch: Partial<NotebookBook>) => {
    setState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  }, []);

  const handleDeleteNotebook = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.notebooks.length <= 1) return prev;
        return { ...prev, notebooks: prev.notebooks.filter((n) => n.id !== id) };
      });
      if (activeNotebookId === id) setActiveNotebookId(null);
    },
    [activeNotebookId]
  );

  const handleUpdatePage = useCallback(
    (notebookId: string, pageId: string, patch: Partial<NotebookSpread>) => {
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((n) =>
          n.id !== notebookId
            ? n
            : {
                ...n,
                pages: n.pages.map((p) => (p.id === pageId ? { ...p, ...patch } : p)),
              }
        ),
      }));
    },
    []
  );

  const handleAddNotebookPage = useCallback(
    (
      notebookId: string,
      layout: NotebookLayout,
      template: PaperStyle,
      tint: PageTint,
      title: string,
      tabLabel: string
    ) => {
      const newPage: NotebookSpread = {
        id: makeId('pg'),
        title,
        tabLabel,
        date: getTodayIso(),
        layout,
        paperStyle: template,
        pageTint: tint,
        bookmarked: false,
        leftTitle: layout === 'formula' ? 'Key Formulas' : 'Notes & Ideas',
        leftBody: '',
        leftChecklist: [],
        rightTitle: layout === 'formula' ? 'Mistakes to Avoid' : 'Schedule & Reflections',
        rightBody: '',
        rightSchedule: [],
        cueNotes: '',
        summaryNotes: '',
        mood: 'Focused',
        gratitude: '',
        accentColor: '#587447',
        stickers: [],
        images: [],
        shapes: [],
        inkStrokes: [],
      };
      setState((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((n) =>
          n.id === notebookId ? { ...n, pages: [...n.pages, newPage] } : n
        ),
      }));
      setActivePageId(newPage.id);
      notify('New notebook page added.');
    },
    [notify]
  );

  const handleDuplicateNotebookPage = useCallback(
    (notebookId: string, pageId: string) => {
      setState((prev) => {
        const nb = prev.notebooks.find((n) => n.id === notebookId);
        const orig = nb?.pages.find((p) => p.id === pageId);
        if (!nb || !orig) return prev;
        const copy: NotebookSpread = {
          ...orig,
          id: makeId('pg'),
          title: `${orig.title} (Copy)`,
          tabLabel: `${orig.tabLabel}*`.slice(0, 14),
          leftChecklist: orig.leftChecklist.map((c) => ({ ...c, id: makeId('cl') })),
          rightSchedule: orig.rightSchedule.map((s) => ({ ...s, id: makeId('ts') })),
          stickers: orig.stickers.map((st) => ({ ...st, id: makeId('st') })),
          images: orig.images.map((im) => ({ ...im, id: makeId('img') })),
          shapes: (orig.shapes ?? []).map((sh) => ({ ...sh, id: makeId('shp') })),
          inkStrokes: orig.inkStrokes.map((sk) => ({ ...sk, id: makeId('ink') })),
        };
        setActivePageId(copy.id);
        return {
          ...prev,
          notebooks: prev.notebooks.map((n) =>
            n.id === notebookId ? { ...n, pages: [...n.pages, copy] } : n
          ),
        };
      });
      notify('Page duplicated.');
    },
    [notify]
  );

  const handleDeleteNotebookPage = useCallback(
    (notebookId: string, pageId: string) => {
      setState((prev) => {
        const nb = prev.notebooks.find((n) => n.id === notebookId);
        if (!nb || nb.pages.length <= 1) return prev;
        const nextPages = nb.pages.filter((p) => p.id !== pageId);
        if (activePageId === pageId) setActivePageId(nextPages[0]?.id ?? '');
        return {
          ...prev,
          notebooks: prev.notebooks.map((n) =>
            n.id === notebookId ? { ...n, pages: nextPages } : n
          ),
        };
      });
      notify('Page removed.');
    },
    [activePageId, notify]
  );

  const handleAddCustomSticker = useCallback((sticker: CustomSticker) => {
    setState((prev) => ({
      ...prev,
      customStickers: [sticker, ...prev.customStickers],
    }));
  }, []);

  const handleDeleteCustomSticker = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customStickers: prev.customStickers.filter((s) => s.id !== id),
    }));
  }, []);

  const handleOpenNotebookSpread = useCallback(
    (spreadId?: string) => {
      if (spreadId) {
        const owner = state.notebooks.find((n) => n.pages.some((p) => p.id === spreadId));
        if (owner) {
          setActiveNotebookId(owner.id);
          setActivePageId(spreadId);
        } else {
          setActiveNotebookId(null);
        }
      } else {
        setActiveNotebookId(null);
      }
      setSection('notebook');
    },
    [state.notebooks]
  );

  const handleAddStudyLog = useCallback((entry: StudyLogEntry) => {
    setState((prev) => ({
      ...prev,
      studyLogs: [entry, ...prev.studyLogs],
    }));
  }, []);

  const handleDeleteStudyLog = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        studyLogs: prev.studyLogs.filter((l) => l.id !== id),
      }));
      notify('Study log removed.');
    },
    [notify]
  );

  const handleAddMockTest = useCallback((test: MockTest) => {
    setState((prev) => ({
      ...prev,
      mockTests: [test, ...(prev.mockTests ?? [])],
    }));
  }, []);

  const handleUpdateMockTest = useCallback((id: string, patch: Partial<MockTest>) => {
    setState((prev) => ({
      ...prev,
      mockTests: (prev.mockTests ?? []).map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const handleDeleteMockTest = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        mockTests: (prev.mockTests ?? []).filter((t) => t.id !== id),
      }));
      notify('Mock test deleted.');
    },
    [notify]
  );

  const handleExportFullBackup = useCallback(() => {
    const today = getTodayIso();
    const stamped: PlannerState = { ...state, lastBackupAt: today };
    const blob = new Blob([JSON.stringify(stamped, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (state.settings.plannerName || 'sylva').toLowerCase().replace(/\s+/g, '-');
    a.download = `${slug}-full-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setState(stamped);
    notify('Full backup file downloaded! Keep it safe to restore anytime.');
  }, [state, notify]);

  const hideOuterChrome = section === 'notebook' && notebookFocusMode;

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen woodland-desk flex flex-col items-center justify-center gap-3 p-6 text-[var(--ink)]">
        <Loader2 className="w-7 h-7 animate-spin text-[var(--accent)]" />
        <p className="font-display text-lg">Opening your desk...</p>
      </div>
    );
  }

  if (needsAuth || !authUser) {
    return (
      <LoginScreen
        onSignIn={() => void handleGoogleLogin()}
        isSigningIn={isLoggingIn}
        notice={authNotice}
      />
    );
  }

  return (
    <div
      className={`min-h-screen woodland-desk flex flex-col ${
        hideOuterChrome ? 'p-1 sm:p-2 lg:p-2.5' : 'p-2 sm:p-4 lg:p-6'
      }`}
    >
      {/* Mobile top bar */}
      {!hideOuterChrome && (
        <div className="lg:hidden flex items-center justify-between gap-3 px-3 py-2.5 mb-2 rounded-2xl bg-[var(--spine-bg)] text-[var(--spine-text)] shadow-md">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 rounded-xl hover:bg-white/10 cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSection('home')}
            className="font-display text-lg font-semibold truncate cursor-pointer"
          >
            {state.settings.plannerName} {state.settings.plannerLabel}
          </button>
          <button
            type="button"
            onClick={() => handleOpenNotebookSpread()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--spine-active-bg)] text-[var(--spine-active-text)] text-[12px] font-medium whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Notebooks</span>
          </button>
        </div>
      )}

      {/* Main open spiral-bound digital planner frame */}
      <div
        className={`w-full mx-auto flex-1 flex rounded-2xl binder-shadow border border-[#3e3322]/25 overflow-visible relative ${
          hideOuterChrome ? 'max-w-none' : 'max-w-[1440px]'
        }`}
      >
        {!hideOuterChrome && (
          <>
            <Sidebar
              active={section}
              onSelect={(sec) => {
                if (sec !== 'notebook') setNotebookFocusMode(false);
                setSection(sec);
              }}
              settings={state.settings}
              authUser={{
                name: authUser.displayName || state.settings.userName,
                email: authUser.email || '',
                photoURL: authUser.photoURL,
              }}
              onCycleTip={handleCycleTip}
              onBackupNow={handleExportFullBackup}
              mobileOpen={mobileMenuOpen}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />

            <SpiralSpine rings={18} variant="binder-seam" className="hidden lg:flex py-10 shrink-0" />
          </>
        )}

        <main
          className={`flex-1 min-w-0 parchment-canvas overflow-hidden flex flex-col ${
            hideOuterChrome ? 'rounded-2xl' : 'rounded-2xl lg:rounded-l-none'
          }`}
        >
          {section === 'home' && (
            <HomeView
              settings={state.settings}
              tasks={state.tasks}
              events={state.events}
              trackers={state.trackers}
              syllabus={state.syllabus}
              snapshots={state.snapshots}
              notes={state.notes}
              onNavigate={setSection}
              onUpdateSettings={updateSettings}
              onIncrementTask={handleIncrementTask}
              onIncrementTracker={handleIncrementTracker}
              onQuickAddEvent={(dateIso) => {
                setSelectedCalDate(dateIso);
                setSection('calendar');
              }}
              onOpenNote={(note) => {
                setInitialNote(note);
                setSection('notes');
              }}
              onOpenNotebookSpread={handleOpenNotebookSpread}
            />
          )}

          {section === 'notebook' && (
            <NotebookView
              notebooks={state.notebooks}
              activeNotebookId={activeNotebookId}
              activePageId={activePageId}
              defaultPaper={state.settings.defaultPaper}
              customStickers={state.customStickers}
              focusMode={notebookFocusMode}
              onToggleFocusMode={setNotebookFocusMode}
              onOpenNotebook={setActiveNotebookId}
              onAddNotebook={handleAddNotebook}
              onUpdateNotebook={handleUpdateNotebook}
              onDeleteNotebook={handleDeleteNotebook}
              onSelectPage={setActivePageId}
              onUpdatePage={handleUpdatePage}
              onAddPage={handleAddNotebookPage}
              onDuplicatePage={handleDuplicateNotebookPage}
              onDeletePage={handleDeleteNotebookPage}
              onAddCustomSticker={handleAddCustomSticker}
              onDeleteCustomSticker={handleDeleteCustomSticker}
              accessToken={accessToken}
              onReauth={() => void handleReauth()}
              onNotify={notify}
            />
          )}

          {section === 'studylog' && (
            <StudyLogView
              logs={state.studyLogs}
              onAddLog={handleAddStudyLog}
              onDeleteLog={handleDeleteStudyLog}
              onNotify={notify}
            />
          )}

          {section === 'syllabus' && (
            <SyllabusView
              chapters={state.syllabus}
              onToggleField={(id, field) =>
                setState((prev) => ({
                  ...prev,
                  syllabus: prev.syllabus.map((c) =>
                    c.id === id ? { ...c, [field]: !c[field] } : c
                  ),
                }))
              }
              onUpdateNotes={(id, notes) =>
                setState((prev) => ({
                  ...prev,
                  syllabus: prev.syllabus.map((c) => (c.id === id ? { ...c, notes } : c)),
                }))
              }
              onAddChapter={(chapter) => {
                setState((prev) => ({ ...prev, syllabus: [...prev.syllabus, chapter] }));
                notify('Chapter added to syllabus.');
              }}
              onDeleteChapter={(id) => {
                setState((prev) => ({
                  ...prev,
                  syllabus: prev.syllabus.filter((c) => c.id !== id),
                }));
                notify('Chapter removed.');
              }}
              onAskAiAboutPending={(summary) => {
                setAiInitialPrompt(
                  `Based on my NEET progress, make a realistic calm study plan for this week:\n${summary}`
                );
                setSection('ai');
              }}
            />
          )}

          {section === 'ai' && (
            <AiHelperView
              provider={state.settings.aiProvider}
              onChangeProvider={(aiProvider) => updateSettings({ aiProvider })}
              syllabusSummary={syllabusSummary}
              initialPrompt={aiInitialPrompt}
              onClearInitialPrompt={() => setAiInitialPrompt('')}
              onSaveToNote={(title, content) => {
                setState((prev) => ({
                  ...prev,
                  notes: [
                    {
                      id: makeId('note'),
                      title,
                      content,
                      category: 'AI Study',
                      tint: 'sage',
                      pinned: true,
                      updatedAt: getTodayIso(),
                      icon: 'leaf',
                    },
                    ...prev.notes,
                  ],
                }));
                notify('Saved answer to Notes!');
              }}
            />
          )}

          {section === 'tasks' && (
            <PlannersView
              tasks={state.tasks}
              studyLogs={state.studyLogs}
              dailyPlanners={state.dailyPlanners ?? {}}
              weeklyPlanners={state.weeklyPlanners ?? {}}
              monthlyPlanners={state.monthlyPlanners ?? {}}
              weeklyChallenges={state.weeklyChallenges ?? []}
              plannerStyle={state.settings.plannerStyle ?? 'quest'}
              dailyHourTarget={state.settings.dailyHourTarget ?? 12}
              onChangePlannerStyle={(plannerStyle) => updateSettings({ plannerStyle })}
              onChangeDailyHourTarget={(dailyHourTarget) => updateSettings({ dailyHourTarget })}
              onUpdateWeeklyChallenges={(weeklyChallenges) =>
                setState((prev) => ({ ...prev, weeklyChallenges }))
              }
              onAddTask={(task) => {
                setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
                notify('Task added.');
              }}
              onUpdateTask={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
                }))
              }
              onDeleteTask={(id) => {
                setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
                notify('Task removed.');
              }}
              onUpdateDaily={(dateKey: string, sheet: DailyPlannerSheet) =>
                setState((prev) => ({
                  ...prev,
                  dailyPlanners: { ...(prev.dailyPlanners ?? {}), [dateKey]: sheet },
                }))
              }
              onUpdateWeekly={(weekKey: string, sheet: WeeklyPlannerSheet) =>
                setState((prev) => ({
                  ...prev,
                  weeklyPlanners: { ...(prev.weeklyPlanners ?? {}), [weekKey]: sheet },
                }))
              }
              onUpdateMonthly={(monthKey: string, sheet: MonthlyPlannerSheet) =>
                setState((prev) => ({
                  ...prev,
                  monthlyPlanners: { ...(prev.monthlyPlanners ?? {}), [monthKey]: sheet },
                }))
              }
              onNotify={notify}
            />
          )}

          {section === 'calendar' && (
            <CalendarView
              events={state.events}
              selectedDate={selectedCalDate}
              onSelectDate={setSelectedCalDate}
              onAddEvent={(ev) => {
                setState((prev) => ({ ...prev, events: [...prev.events, ev] }));
                notify('Event saved to calendar.');
              }}
              onDeleteEvent={(id) => {
                setState((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
                notify('Event removed.');
              }}
            />
          )}

          {section === 'trackers' && (
            <TrackersView
              trackers={state.trackers}
              featuredId={state.settings.featuredTrackerId}
              onPinFeatured={(id) => {
                updateSettings({ featuredTrackerId: id });
                notify('Tracker pinned to Home.');
              }}
              onAddTracker={(tracker) => {
                setState((prev) => ({ ...prev, trackers: [...prev.trackers, tracker] }));
                notify('New tracker created.');
              }}
              onUpdateTracker={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  trackers: prev.trackers.map((t) => (t.id === id ? { ...t, ...patch } : t)),
                }))
              }
              onDeleteTracker={(id) => {
                setState((prev) => ({
                  ...prev,
                  trackers: prev.trackers.filter((t) => t.id !== id),
                }));
                notify('Tracker deleted.');
              }}
            />
          )}

          {section === 'gallery' && (() => {
            const boards =
              state.visionBoards && state.visionBoards.length > 0
                ? state.visionBoards
                : getDefaultVisionBoards();
            const currentBoardId =
              state.activeVisionBoardId &&
              boards.some((b) => b.id === state.activeVisionBoardId)
                ? state.activeVisionBoardId
                : boards[0].id;
            return (
              <VisionBoardView
                boards={boards}
                activeBoardId={currentBoardId}
                snapshots={state.snapshots}
                featuredSnapshotId={state.settings.featuredSnapshotId}
                accessToken={accessToken}
                onSelectBoard={(id) =>
                  setState((prev) => ({
                    ...prev,
                    visionBoards: prev.visionBoards?.length ? prev.visionBoards : boards,
                    activeVisionBoardId: id,
                  }))
                }
                onCreateBoard={(board) =>
                  setState((prev) => ({
                    ...prev,
                    visionBoards: [...(prev.visionBoards?.length ? prev.visionBoards : boards), board],
                    activeVisionBoardId: board.id,
                  }))
                }
                onUpdateBoard={(id, patch) =>
                  setState((prev) => {
                    const base = prev.visionBoards?.length ? prev.visionBoards : boards;
                    return {
                      ...prev,
                      visionBoards: base.map((b) => (b.id === id ? { ...b, ...patch } : b)),
                    };
                  })
                }
                onDeleteBoard={(id) =>
                  setState((prev) => {
                    const base = prev.visionBoards?.length ? prev.visionBoards : boards;
                    const next = base.filter((b) => b.id !== id);
                    const safeNext = next.length > 0 ? next : getDefaultVisionBoards();
                    return {
                      ...prev,
                      visionBoards: safeNext,
                      activeVisionBoardId: safeNext[0].id,
                    };
                  })
                }
                onAddSnapshot={(snap) => {
                  setState((prev) => ({ ...prev, snapshots: [snap, ...prev.snapshots] }));
                  notify('Snapshot saved.');
                }}
                onDeleteSnapshot={(id) => {
                  setState((prev) => ({
                    ...prev,
                    snapshots: prev.snapshots.filter((s) => s.id !== id),
                  }));
                  notify('Snapshot removed.');
                }}
                onPinToHome={(imageUrl, title) => {
                  const id = makeId('snap-vb');
                  setState((prev) => ({
                    ...prev,
                    snapshots: [
                      {
                        id,
                        title: title.slice(0, 48) || 'Vision Board Photo',
                        date: getTodayIso(),
                        caption: 'Pinned from your Vision Board.',
                        imageUrl,
                      },
                      ...prev.snapshots,
                    ],
                    settings: { ...prev.settings, featuredSnapshotId: id },
                  }));
                  notify('Pinned to your Home Latest snapshot card!');
                }}
                onReauth={() => void handleReauth()}
                onNotify={notify}
              />
            );
          })()}

          {section === 'notes' && (
            <NotesView
              notes={state.notes}
              initialNote={initialNote}
              onClearInitial={() => setInitialNote(null)}
              onAdd={(note) => {
                setState((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
                notify('Note created.');
              }}
              onUpdate={(id, patch) =>
                setState((prev) => ({
                  ...prev,
                  notes: prev.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
                }))
              }
              onDelete={(id) => {
                setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
                notify('Note deleted.');
              }}
            />
          )}

          {section === 'mocktests' && (
            <MockTestView
              tests={state.mockTests ?? []}
              provider={state.settings.aiProvider}
              onChangeProvider={(aiProvider) => updateSettings({ aiProvider })}
              onAddTest={handleAddMockTest}
              onUpdateTest={handleUpdateMockTest}
              onDeleteTest={handleDeleteMockTest}
              accessToken={accessToken}
              onReauth={() => void handleReauth()}
              onNotify={notify}
            />
          )}

          {section === 'profile' && (
            <ProfileView
              user={authUser}
              accessToken={accessToken}
              settings={state.settings}
              fullState={state}
              onUpdateSettings={updateSettings}
              onDriveBackupSaved={(fileId, modifiedTime) =>
                setState((prev) => ({
                  ...prev,
                  driveBackupFileId: fileId,
                  lastDriveSyncAt: modifiedTime,
                  lastBackupAt: getTodayIso(),
                }))
              }
              onImportState={(imported) => {
                savePlannerState(imported);
                const normalized = loadPlannerState();
                setState(normalized);
                setActiveNotebookId(null);
                setActivePageId(normalized.notebooks[0]?.pages[0]?.id ?? '');
              }}
              onSignOut={() => void handleSignOut()}
              onReauth={() => void handleReauth()}
              onNotify={notify}
            />
          )}

          {section === 'design' && (
            <DesignView
              settings={state.settings}
              fullState={state}
              onUpdateSettings={updateSettings}
              onAddCustomSticker={handleAddCustomSticker}
              onDeleteCustomSticker={handleDeleteCustomSticker}
              onExportBackup={handleExportFullBackup}
              onImportState={(imported) => {
                savePlannerState(imported);
                const normalized = loadPlannerState();
                setState(normalized);
                setActiveNotebookId(null);
                setActivePageId(normalized.notebooks[0]?.pages[0]?.id ?? '');
              }}
              onResetState={() => {
                const fresh = getDefaultState();
                setState(fresh);
                setActiveNotebookId(null);
                setActivePageId(fresh.notebooks[0]?.pages[0]?.id ?? '');
                notify('Planner reset to starter template.');
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-[var(--spine-bg)] text-[var(--spine-text)] border border-[#6e8a5f]/60 px-4 py-2.5 text-[13px] font-medium shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
