import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Cloud,
  FileText,
  FileUp,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { AiProvider, MockTest, MockTestAttempt, MockTestQuestion } from '../types';
import { compressImageFile } from '../utils/image';
import { getTodayIso, makeId } from '../utils/storage';
import { Modal } from './Modal';
import { DriveBrowserModal } from './DriveBrowserModal';

interface MockTestViewProps {
  tests: MockTest[];
  provider: AiProvider;
  onChangeProvider: (next: AiProvider) => void;
  onAddTest: (test: MockTest) => void;
  onUpdateTest: (id: string, patch: Partial<MockTest>) => void;
  onDeleteTest: (id: string) => void;
  accessToken?: string | null;
  onReauth?: () => void;
  onNotify: (msg: string) => void;
}

type ViewMode = 'library' | 'taking' | 'result' | 'edit';

interface UploadedSheet {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function MockTestView({
  tests,
  provider,
  onChangeProvider,
  onAddTest,
  onUpdateTest,
  onDeleteTest,
  accessToken = null,
  onReauth,
  onNotify,
}: MockTestViewProps) {
  const [mode, setMode] = useState<ViewMode>('library');
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [drivePickerOpen, setDrivePickerOpen] = useState(false);

  // AI provider availability
  const [status, setStatus] = useState<{ geminiAvailable: boolean; claudeAvailable: boolean }>({
    geminiAvailable: true,
    claudeAvailable: false,
  });

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setStatus(data);
      })
      .catch(() => {});
  }, []);

  // Upload & generate form state
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDuration, setUploadDuration] = useState(30);
  const [uploadPosMarks, setUploadPosMarks] = useState(4);
  const [uploadNegMarks, setUploadNegMarks] = useState(1);
  const [uploadInstructions, setUploadInstructions] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<UploadedSheet[]>([]);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');

  // CBT active exam state
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [markedIds, setMarkedIds] = useState<Record<string, boolean>>({});
  const [visitedIds, setVisitedIds] = useState<Record<string, boolean>>({});
  const [remainingSec, setRemainingSec] = useState(600);
  const [paused, setPaused] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [activeSubjectFilter, setActiveSubjectFilter] = useState<string>('All');
  const [lastAttempt, setLastAttempt] = useState<MockTestAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'skipped' | 'correct'>('all');

  // Test editor & AI modifier state
  const [editInstruction, setEditInstruction] = useState('');
  const [modifying, setModifying] = useState(false);
  const [editError, setEditError] = useState('');

  const submittedRef = useRef(false);
  const activeTest = tests.find((t) => t.id === activeTestId) ?? null;

  // Countdown timer for CBT mode
  useEffect(() => {
    if (mode !== 'taking' || paused || !activeTest) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, paused, activeTest]);

  // Auto-submit when timer reaches 0
  useEffect(() => {
    if (mode === 'taking' && activeTest && remainingSec === 0 && !submittedRef.current) {
      handleSubmitTest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSec, mode, activeTest]);

  // Keyboard shortcuts during CBT test
  useEffect(() => {
    if (mode !== 'taking' || paused || confirmSubmitOpen || !activeTest) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const q = activeTest.questions[currentIdx];
      if (!q) return;
      const k = e.key.toLowerCase();
      if (k === '1' || k === 'a') setAnswers((prev) => ({ ...prev, [q.id]: 0 }));
      else if (k === '2' || k === 'b') setAnswers((prev) => ({ ...prev, [q.id]: 1 }));
      else if (k === '3' || k === 'c') setAnswers((prev) => ({ ...prev, [q.id]: 2 }));
      else if (k === '4' || k === 'd') setAnswers((prev) => ({ ...prev, [q.id]: 3 }));
      else if (k === 'arrowright' && currentIdx < activeTest.questions.length - 1) {
        goToQuestion(currentIdx + 1);
      } else if (k === 'arrowleft' && currentIdx > 0) {
        goToQuestion(currentIdx - 1);
      } else if (k === 'm') {
        setMarkedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, paused, confirmSubmitOpen, activeTest, currentIdx]);

  const appendFiles = async (fileList: File[]) => {
    if (fileList.length === 0) return;

    const addedSheets: UploadedSheet[] = [];
    const textChunks: string[] = [];

    for (const file of fileList) {
      if (uploadedFiles.length + addedSheets.length >= 5) {
        onNotify('You can attach up to 5 image/PDF sheets at once.');
        break;
      }
      try {
        if (file.type.startsWith('image/')) {
          const dataUrl = await compressImageFile(file, 1400, 0.86);
          const mime = dataUrl.match(/^data:(image\/[^;]+);/)?.[1] || 'image/jpeg';
          addedSheets.push({ id: makeId('sheet'), name: file.name, mimeType: mime, dataUrl });
        } else if (file.type === 'application/pdf') {
          if (file.size > 6.5 * 1024 * 1024) {
            onNotify(`${file.name} is over 6.5 MB — split it or paste text.`);
            continue;
          }
          const dataUrl = await readFileAsDataUrl(file);
          addedSheets.push({
            id: makeId('sheet'),
            name: file.name,
            mimeType: 'application/pdf',
            dataUrl,
          });
        } else {
          const txt = await file.text();
          if (txt.trim()) {
            textChunks.push(`--- ${file.name} ---\n${txt.trim().slice(0, 12000)}`);
          }
        }
      } catch {
        onNotify(`Could not read ${file.name}.`);
      }
    }

    if (addedSheets.length > 0) {
      setUploadedFiles((prev) => [...prev, ...addedSheets]);
    }
    if (textChunks.length > 0) {
      setPastedText((prev) => [prev.trim(), ...textChunks].filter(Boolean).join('\n\n'));
    }
    if (addedSheets.length > 0 || textChunks.length > 0) {
      onNotify(`Added ${addedSheets.length + textChunks.length} file(s).`);
    }
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    await appendFiles(fileList);
  };

  const handleGenerateMockTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError('');
    if (!pastedText.trim() && uploadedFiles.length === 0) {
      setGenError('Upload at least one sheet (image, PDF, or text file) or paste questions first.');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/ai/generate-mocktest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          title: uploadTitle.trim(),
          instructions: uploadInstructions.trim(),
          textContent: pastedText.trim(),
          files: uploadedFiles.map((f) => ({ name: f.name, mimeType: f.mimeType, dataUrl: f.dataUrl })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGenError(data.error || 'Could not build the mock test.');
        return;
      }

      const questions: MockTestQuestion[] = (data.questions ?? []).map((q: Omit<MockTestQuestion, 'id'>) => ({
        ...q,
        id: makeId('q'),
      }));

      const newTest: MockTest = {
        id: makeId('mt'),
        title: uploadTitle.trim() || data.title || 'Custom Mock Test',
        description: data.summary || 'Created from your uploaded study sheets.',
        durationMinutes: Math.max(1, Math.min(360, Number(uploadDuration) || 30)),
        positiveMarks: Math.max(0.5, Number(uploadPosMarks) || 4),
        negativeMarks: Math.max(0, Number(uploadNegMarks) || 0),
        createdAt: getTodayIso(),
        sourceLabel:
          uploadedFiles.length > 0
            ? `${uploadedFiles.length} sheet(s) · ${provider === 'claude' ? 'Claude' : 'Gemini'}`
            : `Text · ${provider === 'claude' ? 'Claude' : 'Gemini'}`,
        questions,
        attempts: [],
      };

      onAddTest(newTest);
      setUploadTitle('');
      setUploadInstructions('');
      setPastedText('');
      setUploadedFiles([]);
      setActiveTestId(newTest.id);
      onNotify(`Created "${newTest.title}" with ${questions.length} questions!`);
    } catch {
      setGenError('Network error while contacting the server. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateBlankTest = () => {
    const blank: MockTest = {
      id: makeId('mt'),
      title: 'Untitled Mock Test',
      description: 'Edit manually or ask AI to add questions.',
      durationMinutes: 30,
      positiveMarks: 4,
      negativeMarks: 1,
      createdAt: getTodayIso(),
      sourceLabel: 'Custom',
      questions: [
        {
          id: makeId('q'),
          subject: 'Physics',
          question: 'Type your question here…',
          options: ['Option A', 'Option B', 'Option C', 'Option D'],
          correctIndex: 0,
          explanation: '',
        },
      ],
      attempts: [],
    };
    onAddTest(blank);
    setActiveTestId(blank.id);
    setMode('edit');
  };

  const startTest = (test: MockTest) => {
    if (test.questions.length === 0) {
      onNotify('Add at least one question first.');
      return;
    }
    submittedRef.current = false;
    setActiveTestId(test.id);
    setCurrentIdx(0);
    setAnswers({});
    setMarkedIds({});
    setVisitedIds({ [test.questions[0].id]: true });
    setRemainingSec(Math.max(60, test.durationMinutes * 60));
    setPaused(false);
    setActiveSubjectFilter('All');
    setConfirmSubmitOpen(false);
    setMode('taking');
  };

  const goToQuestion = (idx: number) => {
    if (!activeTest) return;
    const targetQ = activeTest.questions[idx];
    if (!targetQ) return;
    setCurrentIdx(idx);
    setVisitedIds((prev) => ({ ...prev, [targetQ.id]: true }));
  };

  const handleSubmitTest = () => {
    if (!activeTest || submittedRef.current) return;
    submittedRef.current = true;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    for (const q of activeTest.questions) {
      const chosen = answers[q.id];
      if (chosen === undefined) {
        skipped += 1;
      } else if (chosen === q.correctIndex) {
        correct += 1;
      } else {
        wrong += 1;
      }
    }

    const score = Number(
      (correct * activeTest.positiveMarks - wrong * activeTest.negativeMarks).toFixed(2)
    );
    const maxScore = activeTest.questions.length * activeTest.positiveMarks;
    const totalAllocated = Math.max(60, activeTest.durationMinutes * 60);
    const attempt: MockTestAttempt = {
      id: makeId('att'),
      date: getTodayIso(),
      score,
      maxScore,
      correct,
      wrong,
      skipped,
      timeTakenSec: Math.max(1, totalAllocated - remainingSec),
      answers: { ...answers },
    };

    onUpdateTest(activeTest.id, { attempts: [attempt, ...activeTest.attempts].slice(0, 20) });
    setLastAttempt(attempt);
    setReviewFilter('all');
    setConfirmSubmitOpen(false);
    setPaused(false);
    setMode('result');
    onNotify(`Test submitted! Score: ${score} / ${maxScore}`);
  };

  const handleAiModify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTest || !editInstruction.trim()) return;
    setEditError('');
    setModifying(true);
    try {
      const res = await fetch('/api/ai/modify-mocktest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          title: activeTest.title,
          instruction: editInstruction.trim(),
          questions: activeTest.questions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setEditError(data.error || 'Could not modify this test.');
        return;
      }
      const nextQuestions: MockTestQuestion[] = (data.questions ?? []).map(
        (q: Omit<MockTestQuestion, 'id'>) => ({
          ...q,
          id: makeId('q'),
        })
      );
      onUpdateTest(activeTest.id, {
        title: data.title || activeTest.title,
        description: data.summary || activeTest.description,
        questions: nextQuestions,
      });
      setEditInstruction('');
      onNotify(data.summary || 'Mock test updated with AI!');
    } catch {
      setEditError('Could not reach the server. Please try again.');
    } finally {
      setModifying(false);
    }
  };

  const subjects = useMemo(() => {
    if (!activeTest) return ['All'];
    const set = new Set<string>(activeTest.questions.map((q) => q.subject || 'General'));
    return ['All', ...Array.from(set)];
  }, [activeTest]);

  // ==================== CBT TAKING MODE ====================
  if (mode === 'taking' && activeTest) {
    const currentQ = activeTest.questions[currentIdx];
    const totalQ = activeTest.questions.length;

    let answeredCount = 0;
    let markedCount = 0;
    let notAnsweredVisited = 0;
    for (const q of activeTest.questions) {
      const hasAns = answers[q.id] !== undefined;
      const isMark = Boolean(markedIds[q.id]);
      if (hasAns) answeredCount += 1;
      if (isMark) markedCount += 1;
      if (!hasAns && visitedIds[q.id]) notAnsweredVisited += 1;
    }

    const lowTime = remainingSec <= 300;
    const chosenOpt = currentQ ? answers[currentQ.id] : undefined;

    return (
      <div className="flex-1 flex flex-col min-h-0 bg-[var(--paper-bg)]">
        {/* CBT Exam Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[var(--spine-bg)] text-[var(--spine-text)] shrink-0">
          <div className="min-w-0">
            <h1 className="font-display text-[18px] sm:text-[20px] font-semibold truncate">
              {activeTest.title}
            </h1>
            <p className="text-[11.5px] text-[var(--spine-muted)]">
              +{activeTest.positiveMarks} correct · -{activeTest.negativeMarks} wrong · {totalQ} questions
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-[14px] font-semibold ${
                paused
                  ? 'bg-[#e3aa2b] text-[#2a1f0a]'
                  : lowTime
                    ? 'bg-[#b34435] text-white'
                    : 'bg-white/12 text-white'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatClock(remainingSec)}</span>
            </div>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[12.5px] font-medium cursor-pointer"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-[var(--spine-active-bg)] text-[var(--spine-active-text)] text-[12.5px] font-semibold cursor-pointer"
            >
              Submit Test
            </button>
          </div>
        </header>

        {/* Subject Tabs */}
        {subjects.length > 2 && (
          <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2 bg-[var(--paper-card)] border-b border-[var(--paper-border)] overflow-x-auto shrink-0">
            {subjects.map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => {
                  setActiveSubjectFilter(sub);
                  if (sub !== 'All') {
                    const firstIdx = activeTest.questions.findIndex((q) => (q.subject || 'General') === sub);
                    if (firstIdx >= 0) goToQuestion(firstIdx);
                  }
                }}
                className={`px-3 py-1 rounded-lg text-[12px] font-medium whitespace-nowrap cursor-pointer ${
                  activeSubjectFilter === sub
                    ? 'bg-[var(--accent)] text-white'
                    : 'bg-[var(--paper-bg)] text-[var(--ink-secondary)] hover:bg-[var(--accent-soft)]'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}

        {/* Exam Body */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 p-4 sm:p-6 overflow-y-auto">
          {/* Question Card (obscured cleanly while paused) */}
          <div className="flex flex-col gap-4">
            {paused ? (
              <div className="flex-1 min-h-[360px] rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-8 flex flex-col items-center justify-center text-center gap-3 shadow-sm">
                <Pause className="w-10 h-10 text-[var(--accent)]" />
                <h2 className="font-display text-2xl font-semibold text-[var(--ink)]">Test Paused</h2>
                <p className="text-[13.5px] text-[var(--ink-secondary)] max-w-sm">
                  Your timer is frozen at <span className="font-mono font-semibold">{formatClock(remainingSec)}</span>. Take a quick breather and resume whenever you are ready.
                </p>
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] text-white text-[13.5px] font-medium cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>Resume Test</span>
                </button>
              </div>
            ) : currentQ ? (
              <>
                <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 sm:p-7 flex flex-col gap-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--paper-border)]">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-mono font-semibold px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                        Question {currentIdx + 1} of {totalQ}
                      </span>
                      <span className="text-[12px] text-[var(--ink-muted)] font-medium">
                        {currentQ.subject}
                      </span>
                    </div>
                    <span className="text-[11.5px] text-[var(--ink-muted)]">
                      +{activeTest.positiveMarks} / -{activeTest.negativeMarks}
                    </span>
                  </div>

                  <p className="text-[15.5px] sm:text-[16.5px] leading-relaxed text-[var(--ink)] whitespace-pre-wrap">
                    {currentQ.question}
                  </p>

                  <div className="flex flex-col gap-2.5">
                    {currentQ.options.map((opt, optIdx) => {
                      const selected = chosenOpt === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: optIdx }))}
                          className={`w-full text-left flex items-start gap-3 px-4 py-3 rounded-xl border transition-colors cursor-pointer ${
                            selected
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--ink)] ring-1 ring-[var(--accent)]'
                              : 'border-[var(--paper-border)] bg-[var(--paper-bg)] hover:bg-white text-[var(--ink)]'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] font-semibold shrink-0 mt-0.5 ${
                              selected
                                ? 'bg-[var(--accent)] text-white'
                                : 'bg-white border border-[var(--paper-border)] text-[var(--ink-secondary)]'
                            }`}
                          >
                            {OPTION_LETTERS[optIdx]}
                          </span>
                          <span className="text-[14.5px] leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Action strip */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMarkedIds((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
                        if (currentIdx < totalQ - 1) goToQuestion(currentIdx + 1);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-[12.5px] font-medium cursor-pointer ${
                        markedIds[currentQ.id]
                          ? 'bg-[#e3aa2b] border-[#d39a1c] text-white'
                          : 'bg-[var(--paper-card)] border-[var(--paper-border)] text-[var(--ink)] hover:bg-[#fdf7e4]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" fill={markedIds[currentQ.id] ? 'currentColor' : 'none'} />
                      <span>{markedIds[currentQ.id] ? 'Unmark & Next' : 'Mark for Review & Next'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => {
                          const copy = { ...prev };
                          delete copy[currentQ.id];
                          return copy;
                        })
                      }
                      disabled={chosenOpt === undefined}
                      className="px-3.5 py-2 rounded-xl border border-[var(--paper-border)] bg-[var(--paper-card)] text-[12.5px] text-[var(--ink-secondary)] disabled:opacity-40 cursor-pointer"
                    >
                      Clear Response
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={currentIdx === 0}
                      onClick={() => goToQuestion(currentIdx - 1)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-[var(--paper-border)] bg-[var(--paper-card)] text-[12.5px] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>
                    {currentIdx < totalQ - 1 ? (
                      <button
                        type="button"
                        onClick={() => goToQuestion(currentIdx + 1)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[12.5px] font-medium cursor-pointer"
                      >
                        <span>Save & Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmSubmitOpen(true)}
                        className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[12.5px] font-semibold cursor-pointer"
                      >
                        Finish & Submit
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          {/* Right CBT Question Palette */}
          <aside className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 flex flex-col gap-4 h-fit shadow-sm">
            <div>
              <h2 className="font-display text-[15.5px] font-semibold text-[var(--ink)]">Question Palette</h2>
              <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                Tip: Keys A–D pick options, ←/→ move, M marks.
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activeTest.questions.map((q, idx) => {
                const hasAns = answers[q.id] !== undefined;
                const isMark = Boolean(markedIds[q.id]);
                const isVisited = Boolean(visitedIds[q.id]);

                let cls = 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]';
                if (hasAns && isMark) {
                  cls = 'bg-[#6b4f8c] border-[#594076] text-white';
                } else if (isMark) {
                  cls = 'bg-[#e3aa2b] border-[#d39a1c] text-white';
                } else if (hasAns) {
                  cls = 'bg-[#4f7c4f] border-[#3f663f] text-white';
                } else if (isVisited) {
                  cls = 'bg-[#d98474] border-[#c46f5f] text-white';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToQuestion(idx)}
                    className={`h-9 rounded-lg border text-[12.5px] font-semibold cursor-pointer ${cls} ${
                      idx === currentIdx ? 'ring-2 ring-[var(--ink)] ring-offset-1' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[var(--paper-border)] text-[11.5px] text-[var(--ink-secondary)]">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#4f7c4f]" />
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#d98474]" />
                <span>Skipped ({notAnsweredVisited})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#e3aa2b]" />
                <span>Marked ({markedCount})</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[var(--paper-bg)] border border-[var(--paper-border)]" />
                <span>Not visited ({totalQ - Object.keys(visitedIds).length})</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode('library')}
              className="w-full py-2 rounded-xl border border-[var(--paper-border)] text-[12px] text-[var(--ink-secondary)] hover:bg-[var(--paper-bg)] cursor-pointer"
            >
              Exit without saving
            </button>
          </aside>
        </div>

        <Modal
          open={confirmSubmitOpen}
          title="Submit this CBT mock test?"
          onClose={() => setConfirmSubmitOpen(false)}
          maxWidth="max-w-sm"
        >
          <div className="grid grid-cols-3 gap-2 mb-4 text-center">
            <div className="rounded-xl bg-[#e7f1e7] p-2.5">
              <p className="text-[18px] font-bold text-[#356135]">{answeredCount}</p>
              <p className="text-[11px] text-[#456345]">Answered</p>
            </div>
            <div className="rounded-xl bg-[#f8eae6] p-2.5">
              <p className="text-[18px] font-bold text-[#8d4234]">{totalQ - answeredCount}</p>
              <p className="text-[11px] text-[#8d4234]">Unanswered</p>
            </div>
            <div className="rounded-xl bg-[#fcf3d9] p-2.5">
              <p className="text-[18px] font-bold text-[#9c6f11]">{markedCount}</p>
              <p className="text-[11px] text-[#9c6f11]">Marked</p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(false)}
              className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer"
            >
              Keep going
            </button>
            <button
              type="button"
              onClick={handleSubmitTest}
              className="px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
            >
              Submit now
            </button>
          </div>
        </Modal>
      </div>
    );
  }

  // ==================== RESULT & REVIEW MODE ====================
  if (mode === 'result' && activeTest && lastAttempt) {
    const accuracy =
      lastAttempt.correct + lastAttempt.wrong > 0
        ? Math.round((lastAttempt.correct / (lastAttempt.correct + lastAttempt.wrong)) * 100)
        : 0;

    const subjectStats = new Map<string, { total: number; correct: number; wrong: number }>();
    for (const q of activeTest.questions) {
      const sub = q.subject || 'General';
      const entry = subjectStats.get(sub) ?? { total: 0, correct: 0, wrong: 0 };
      entry.total += 1;
      const ans = lastAttempt.answers[q.id];
      if (ans !== undefined) {
        if (ans === q.correctIndex) entry.correct += 1;
        else entry.wrong += 1;
      }
      subjectStats.set(sub, entry);
    }

    const filteredQs = activeTest.questions.filter((q) => {
      const ans = lastAttempt.answers[q.id];
      if (reviewFilter === 'correct') return ans === q.correctIndex;
      if (reviewFilter === 'wrong') return ans !== undefined && ans !== q.correctIndex;
      if (reviewFilter === 'skipped') return ans === undefined;
      return true;
    });

    return (
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setMode('library')}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--ink-secondary)] hover:text-[var(--accent)] mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Mock Tests</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
              {activeTest.title} — Results
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--paper-border)] bg-[var(--paper-card)] text-[13px] font-medium cursor-pointer"
            >
              <Wand2 className="w-4 h-4" />
              <span>Modify with AI</span>
            </button>
            <button
              type="button"
              onClick={() => startTest(activeTest)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retake Test</span>
            </button>
          </div>
        </div>

        {/* Score KPI strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 flex flex-col gap-1">
            <span className="text-[11.5px] text-[var(--ink-muted)]">Score</span>
            <p className="font-display text-2xl font-bold text-[var(--accent)]">
              {lastAttempt.score} <span className="text-[14px] text-[var(--ink-muted)]">/ {lastAttempt.maxScore}</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 flex flex-col gap-1">
            <span className="text-[11.5px] text-[var(--ink-muted)]">Accuracy</span>
            <p className="font-display text-2xl font-bold text-[var(--ink)]">{accuracy}%</p>
          </div>
          <div className="rounded-2xl bg-[#ebf3eb] border border-[#c6dcc6] p-4 flex flex-col gap-1">
            <span className="text-[11.5px] text-[#436843]">Correct</span>
            <p className="font-display text-2xl font-bold text-[#2f5c2f]">{lastAttempt.correct}</p>
          </div>
          <div className="rounded-2xl bg-[#f9ece9] border border-[#e3c2ba] p-4 flex flex-col gap-1">
            <span className="text-[11.5px] text-[#8a4234]">Wrong</span>
            <p className="font-display text-2xl font-bold text-[#8a4234]">{lastAttempt.wrong}</p>
          </div>
          <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 flex flex-col gap-1">
            <span className="text-[11.5px] text-[var(--ink-muted)]">Time taken</span>
            <p className="font-display text-2xl font-bold text-[var(--ink)]">{formatClock(lastAttempt.timeTakenSec)}</p>
          </div>
        </div>

        {/* Subject breakdown */}
        {subjectStats.size > 0 && (
          <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-3">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink)]">Subject Breakdown</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {Array.from(subjectStats.entries()).map(([sub, st]) => {
                const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
                return (
                  <div key={sub} className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-3 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[13px] font-medium">
                      <span>{sub}</span>
                      <span className="font-mono text-[12px] text-[var(--ink-muted)]">
                        {st.correct}/{st.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/8 overflow-hidden">
                      <div className="h-full bg-[var(--accent)] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Answer Review */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-[18px] font-semibold text-[var(--ink)]">Answer Review</h2>
            <div className="flex items-center gap-1.5">
              {(['all', 'wrong', 'skipped', 'correct'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setReviewFilter(f)}
                  className={`px-3 py-1 rounded-lg text-[12px] font-medium capitalize cursor-pointer ${
                    reviewFilter === f
                      ? 'bg-[var(--accent)] text-white'
                      : 'bg-[var(--paper-card)] border border-[var(--paper-border)] text-[var(--ink-secondary)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredQs.map((q) => {
            const idx = activeTest.questions.findIndex((item) => item.id === q.id);
            const chosen = lastAttempt.answers[q.id];
            const isCorrect = chosen === q.correctIndex;
            const isSkipped = chosen === undefined;
            return (
              <div
                key={q.id}
                className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-mono font-semibold text-[var(--ink-muted)]">Q{idx + 1}</span>
                    <span className="text-[11.5px] px-2 py-0.5 rounded bg-[var(--paper-bg)] text-[var(--ink-secondary)]">
                      {q.subject}
                    </span>
                  </div>
                  {isSkipped ? (
                    <span className="text-[11.5px] font-medium text-[var(--ink-muted)]">Skipped</span>
                  ) : isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#366436]">
                      <CheckCircle2 className="w-4 h-4" /> Correct
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#923c2f]">
                      <XCircle className="w-4 h-4" /> Wrong
                    </span>
                  )}
                </div>
                <p className="text-[14.5px] text-[var(--ink)]">{q.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oi) => {
                    const isRight = oi === q.correctIndex;
                    const isPick = oi === chosen;
                    return (
                      <div
                        key={oi}
                        className={`px-3 py-2 rounded-xl border text-[13px] ${
                          isRight
                            ? 'bg-[#e7f3e7] border-[#96be96] text-[#234723] font-medium'
                            : isPick
                              ? 'bg-[#f8eae6] border-[#d99d91] text-[#7c3024]'
                              : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        <strong className="mr-1.5">{OPTION_LETTERS[oi]}.</strong>
                        {opt}
                      </div>
                    );
                  })}
                </div>
                {q.explanation && (
                  <p className="text-[12.5px] leading-relaxed bg-[var(--paper-bg)] rounded-xl px-3 py-2 text-[var(--ink-secondary)]">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ==================== EDIT & AI MODIFY MODE ====================
  if (mode === 'edit' && activeTest) {
    const updateQuestion = (qid: string, patch: Partial<MockTestQuestion>) => {
      onUpdateTest(activeTest.id, {
        questions: activeTest.questions.map((q) => (q.id === qid ? { ...q, ...patch } : q)),
      });
    };

    return (
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setMode('library')}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--ink-secondary)] hover:text-[var(--accent)] mb-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Mock Tests</span>
            </button>
            <h1 className="font-display text-2xl font-semibold text-[var(--ink)]">
              Edit & Customize Test
            </h1>
          </div>
          <button
            type="button"
            onClick={() => startTest(activeTest)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Start CBT Test</span>
          </button>
        </div>

        {/* AI Modifier card */}
        <form
          onSubmit={handleAiModify}
          className="rounded-2xl bg-[var(--paper-card)] border border-[var(--accent)]/40 p-5 flex flex-col gap-3 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" />
              <h2 className="font-display text-[17px] font-semibold text-[var(--ink)]">
                Modify with AI
              </h2>
            </div>
            <div className="inline-flex rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-1">
              {(['gemini', 'claude'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onChangeProvider(p)}
                  className={`px-3 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer ${
                    provider === p ? 'bg-[var(--accent)] text-white' : 'text-[var(--ink-secondary)]'
                  }`}
                >
                  {p === 'gemini' ? 'Gemini' : 'Claude'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={editInstruction}
              onChange={(e) => setEditInstruction(e.target.value)}
              placeholder="e.g. Add 3 more Chemistry questions on Equilibrium, make Q1 harder, simplify wording…"
              className="flex-1 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2.5 text-[13.5px]"
            />
            <button
              type="submit"
              disabled={modifying || !editInstruction.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white text-[13px] font-medium disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Wand2 className="w-4 h-4" />
              <span>{modifying ? 'Updating…' : 'Apply with AI'}</span>
            </button>
          </div>
          {editError && <p className="text-[12.5px] text-[#9b3d2f]">{editError}</p>}
          {provider === 'claude' && !status.claudeAvailable && (
            <p className="text-[11.5px] text-[var(--ink-muted)]">
              Claude can be enabled anytime by adding ANTHROPIC_API_KEY in Settings &gt; Secrets — Gemini works right away.
            </p>
          )}
        </form>

        {/* Test settings */}
        <div className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">Test title</label>
            <input
              type="text"
              value={activeTest.title}
              onChange={(e) => onUpdateTest(activeTest.id, { title: e.target.value })}
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">Timer (minutes)</label>
            <input
              type="number"
              min={1}
              max={360}
              value={activeTest.durationMinutes}
              onChange={(e) =>
                onUpdateTest(activeTest.id, { durationMinutes: Math.max(1, Number(e.target.value) || 1) })
              }
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">+Marks</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={activeTest.positiveMarks}
                onChange={(e) =>
                  onUpdateTest(activeTest.id, { positiveMarks: Math.max(0.5, Number(e.target.value) || 1) })
                }
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2.5 py-2 text-[13.5px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">-Wrong</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={activeTest.negativeMarks}
                onChange={(e) =>
                  onUpdateTest(activeTest.id, { negativeMarks: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2.5 py-2 text-[13.5px]"
              />
            </div>
          </div>
        </div>

        {/* Manual questions editor */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[18px] font-semibold text-[var(--ink)]">
              Questions ({activeTest.questions.length})
            </h2>
            <button
              type="button"
              onClick={() =>
                onUpdateTest(activeTest.id, {
                  questions: [
                    ...activeTest.questions,
                    {
                      id: makeId('q'),
                      subject: 'General',
                      question: '',
                      options: ['', '', '', ''],
                      correctIndex: 0,
                      explanation: '',
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--accent)] text-white text-[12.5px] font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Question</span>
            </button>
          </div>

          {activeTest.questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-mono font-semibold text-[var(--ink-muted)]">Q{idx + 1}</span>
                  <input
                    type="text"
                    value={q.subject}
                    onChange={(e) => updateQuestion(q.id, { subject: e.target.value })}
                    placeholder="Subject"
                    className="w-32 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2.5 py-1 text-[12px]"
                  />
                </div>
                {activeTest.questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTest(activeTest.id, {
                        questions: activeTest.questions.filter((item) => item.id !== q.id),
                      })
                    }
                    className="p-1.5 rounded-lg hover:bg-[#f8eae6] text-[#9b4b3d] cursor-pointer"
                    title="Delete question"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <textarea
                rows={2}
                value={q.question}
                onChange={(e) => updateQuestion(q.id, { question: e.target.value })}
                placeholder="Write the question prompt…"
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13.5px]"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuestion(q.id, { correctIndex: oi })}
                      className={`w-7 h-7 rounded-full text-[11.5px] font-semibold shrink-0 cursor-pointer border ${
                        q.correctIndex === oi
                          ? 'bg-[#4f7c4f] border-[#3f663f] text-white'
                          : 'bg-[var(--paper-bg)] border-[var(--paper-border)] text-[var(--ink-secondary)]'
                      }`}
                      title="Click to mark as correct answer"
                    >
                      {OPTION_LETTERS[oi]}
                    </button>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const nextOpts = [...q.options] as [string, string, string, string];
                        nextOpts[oi] = e.target.value;
                        updateQuestion(q.id, { options: nextOpts });
                      }}
                      placeholder={`Option ${OPTION_LETTERS[oi]}`}
                      className="flex-1 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2.5 py-1.5 text-[13px]"
                    />
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={q.explanation}
                onChange={(e) => updateQuestion(q.id, { explanation: e.target.value })}
                placeholder="Explanation / solution hint (shown after submitting)…"
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-1.5 text-[12.5px]"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ==================== LIBRARY & AI UPLOAD CREATOR ====================
  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[28px] sm:text-[32px] leading-tight font-semibold text-[var(--ink)]">
            CBT Mock Tests
          </h1>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Upload your question sheets, PDFs, or notes — let AI turn them into timed CBT mock tests you can pause, review, and customize anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCreateBlankTest}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--paper-border)] bg-[var(--paper-card)] hover:bg-white text-[13px] font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Blank Test</span>
        </button>
      </div>

      {/* Upload & Build with AI Card */}
      <form
        onSubmit={handleGenerateMockTest}
        className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-4 shadow-[0_2px_10px_rgba(45,38,29,0.04)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
            <h2 className="font-display text-[19px] font-semibold text-[var(--ink)]">
              Create Mock Test from Your Sheets
            </h2>
          </div>

          <div className="inline-flex rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] p-1">
            {(['gemini', 'claude'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onChangeProvider(p)}
                className={`px-3 py-1 rounded-lg text-[12px] font-medium cursor-pointer ${
                  provider === p ? 'bg-[var(--accent)] text-white' : 'text-[var(--ink-secondary)]'
                }`}
              >
                {p === 'gemini' ? 'Gemini' : 'Claude'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* File upload drop area */}
          <div className="flex flex-col gap-2.5">
            <label className="rounded-2xl border-2 border-dashed border-[var(--paper-border)] hover:border-[var(--accent)] bg-[var(--paper-bg)] p-5 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors">
              <FileUp className="w-6 h-6 text-[var(--accent)]" />
              <span className="text-[13.5px] font-medium text-[var(--ink)]">
                Upload PDFs, question sheet images, or text files
              </span>
              <span className="text-[11.5px] text-[var(--ink-muted)]">
                Up to 5 images/PDFs + any .txt/.md sheets
              </span>
              <input
                type="file"
                accept="image/*,application/pdf,.txt,.md,.csv"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>

            {onReauth && (
              <button
                type="button"
                onClick={() => setDrivePickerOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] hover:border-[var(--accent)]/60 text-[12.5px] font-medium text-[var(--ink)] cursor-pointer transition-colors"
              >
                <Cloud className="w-4 h-4 text-[var(--accent)]" />
                <span>Import sheet or photo from Google Drive</span>
              </button>
            )}

            {uploadedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {uploadedFiles.map((f) => (
                  <div
                    key={f.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11.5px] font-medium"
                  >
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span className="max-w-[160px] truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setUploadedFiles((prev) => prev.filter((item) => item.id !== f.id))}
                      className="cursor-pointer"
                      aria-label={`Remove ${f.name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Paste text area */}
          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            rows={5}
            placeholder="…or paste questions, DPP text, or chapter notes here so AI can convert them into CBT MCQs."
            className="w-full rounded-2xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-3 text-[13.5px] resize-none"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="col-span-2">
            <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">Test title (optional)</label>
            <input
              type="text"
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="e.g. Thermodynamics DPP Test"
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">Timer (minutes)</label>
            <input
              type="number"
              min={1}
              max={360}
              value={uploadDuration}
              onChange={(e) => setUploadDuration(Number(e.target.value))}
              className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3 py-2 text-[13px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">+Marks</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={uploadPosMarks}
                onChange={(e) => setUploadPosMarks(Number(e.target.value))}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[var(--ink-muted)] mb-1">-Wrong</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={uploadNegMarks}
                onChange={(e) => setUploadNegMarks(Number(e.target.value))}
                className="w-full rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-2 py-2 text-[13px]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="text"
            value={uploadInstructions}
            onChange={(e) => setUploadInstructions(e.target.value)}
            placeholder="Optional instructions (e.g. Make 15 NEET-level questions, focus on numericals, include explanations)"
            className="flex-1 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-3.5 py-2.5 text-[13px]"
          />
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13.5px] font-medium disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? 'Building test…' : 'Build Mock Test'}</span>
          </button>
        </div>

        {genError && <p className="text-[12.5px] text-[#9b3d2f]">{genError}</p>}
        {provider === 'claude' && !status.claudeAvailable && (
          <p className="text-[11.5px] text-[var(--ink-muted)]">
            Claude can be enabled anytime by adding ANTHROPIC_API_KEY in Settings &gt; Secrets — Gemini works right now.
          </p>
        )}
      </form>

      {/* Saved Mock Tests Grid */}
      <div className="flex flex-col gap-3">
        <h2 className="font-display text-[20px] font-semibold text-[var(--ink)]">
          Your Mock Tests ({tests.length})
        </h2>

        {tests.length === 0 ? (
          <p className="text-[13.5px] text-[var(--ink-muted)]">
            No mock tests yet. Upload your first sheet above to build one!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {tests.map((test) => {
              const best =
                test.attempts.length > 0
                  ? Math.max(...test.attempts.map((a) => a.score))
                  : null;
              const maxScore = test.questions.length * test.positiveMarks;

              return (
                <div
                  key={test.id}
                  className="rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] p-5 flex flex-col gap-3 shadow-[0_2px_10px_rgba(45,38,29,0.04)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-[18px] font-semibold text-[var(--ink)] truncate">
                        {test.title}
                      </h3>
                      <p className="text-[12px] text-[var(--ink-muted)] line-clamp-2 mt-0.5">
                        {test.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(test.id)}
                      className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[#9b3d2f] hover:bg-[#f8eae6] cursor-pointer shrink-0"
                      title="Delete mock test"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--ink-secondary)]">
                    <span className="px-2 py-0.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)]">
                      {test.questions.length} Qs
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)] inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {test.durationMinutes} min
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-[var(--paper-bg)] border border-[var(--paper-border)]">
                      +{test.positiveMarks} / -{test.negativeMarks}
                    </span>
                  </div>

                  {best !== null && (
                    <div className="inline-flex items-center gap-1.5 text-[12px] text-[#3a683a] font-medium">
                      <Trophy className="w-3.5 h-3.5" />
                      <span>
                        Best: {best}/{maxScore} ({test.attempts.length} attempt{test.attempts.length === 1 ? '' : 's'})
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-auto pt-1">
                    <button
                      type="button"
                      onClick={() => startTest(test)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[13px] font-medium cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start CBT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTestId(test.id);
                        setMode('edit');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--paper-border)] bg-[var(--paper-bg)] hover:bg-white text-[12.5px] font-medium cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit / AI</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(confirmDeleteId)}
        title="Delete this mock test?"
        onClose={() => setConfirmDeleteId(null)}
        maxWidth="max-w-sm"
      >
        <p className="text-[13.5px] text-[var(--ink-secondary)] mb-4">
          This permanently removes the mock test and its attempt history.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="px-4 py-2 rounded-xl border border-[var(--paper-border)] text-[13px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (confirmDeleteId) onDeleteTest(confirmDeleteId);
              setConfirmDeleteId(null);
            }}
            className="px-4 py-2 rounded-xl bg-[#9f4a3c] text-white text-[13px] font-medium cursor-pointer"
          >
            Delete test
          </button>
        </div>
      </Modal>

      {onReauth && (
        <DriveBrowserModal
          open={drivePickerOpen}
          onClose={() => setDrivePickerOpen(false)}
          accessToken={accessToken}
          defaultKind="all"
          title="Import Question Sheet from Google Drive"
          selectLabel="Attach sheet"
          allowUpload
          onSelectFile={(file) => appendFiles([file])}
          onAuthExpired={onReauth}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
