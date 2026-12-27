import React, { useEffect, useState } from 'react';
import { BookOpen, Loader2, Send, Sparkles } from 'lucide-react';
import { AiProvider } from '../types';
import { LeafMark } from './WoodlandArt';

interface AiHelperViewProps {
  provider: AiProvider;
  onChangeProvider: (provider: AiProvider) => void;
  syllabusSummary: string;
  initialPrompt?: string;
  onClearInitialPrompt: () => void;
  onSaveToNote: (title: string, content: string) => void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  provider?: AiProvider;
  text: string;
  isError?: boolean;
}

const STARTER_PROMPTS = [
  'Make a calm 7-day study plan from my pending Physics & Chemistry chapters.',
  'Explain the difference between isothermal and adiabatic work simply for NEET.',
  'Give me a quick cheat sheet for VSEPR shapes and bond angles.',
  'Quiz me with 3 NEET-level MCQs on Laws of Motion with answers.',
];

export function AiHelperView({
  provider,
  onChangeProvider,
  syllabusSummary,
  initialPrompt,
  onClearInitialPrompt,
  onSaveToNote,
}: AiHelperViewProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(initialPrompt ?? '');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ geminiAvailable: boolean; claudeAvailable: boolean } | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      onClearInitialPrompt();
    }
  }, [initialPrompt, onClearInitialPrompt]);

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((data) => setStatus(data))
      .catch(() => setStatus(null));
  }, []);

  const askAi = async (textToSend?: string) => {
    const prompt = (textToSend ?? input).trim();
    if (!prompt || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: prompt,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          prompt,
          context: syllabusSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            provider,
            text: data.error || 'Could not reach the AI service.',
            isError: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            provider: data.provider || provider,
            text: data.reply || 'No response received.',
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          provider,
          text: 'Network error while connecting to the AI server route.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 flex flex-col gap-5 h-full min-h-[620px]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <LeafMark className="w-5 h-5 text-[var(--accent)]" />
            <h1 className="font-display text-2xl sm:text-[28px] font-semibold text-[var(--ink)]">
              AI Study Helper
            </h1>
          </div>
          <p className="text-[13.5px] text-[var(--ink-secondary)] mt-0.5">
            Ask Physics & Chemistry doubts, generate revision plans from your pending syllabus, or save answers directly into Notes.
          </p>
        </div>

        {/* Provider Switcher — no API key inputs in UI */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] self-start">
          <button
            type="button"
            onClick={() => onChangeProvider('gemini')}
            className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
              provider === 'gemini'
                ? 'bg-[var(--paper-card)] text-[var(--ink)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Gemini
          </button>
          <button
            type="button"
            onClick={() => onChangeProvider('claude')}
            className={`px-3.5 py-1.5 rounded-lg text-[12.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
              provider === 'claude'
                ? 'bg-[var(--paper-card)] text-[var(--ink)] shadow-sm'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            Claude
          </button>
        </div>
      </div>

      {/* Subtle connection note for Claude if not configured on server */}
      {provider === 'claude' && status && !status.claudeAvailable && (
        <div className="rounded-xl bg-[#f6ebd8] border border-[#e0cda6] px-4 py-2.5 text-[12.5px] text-[#6d5227]">
          Claude uses a server-side secret. To connect Claude, add <code className="font-mono font-semibold">ANTHROPIC_API_KEY</code> in <strong>Settings &gt; Secrets</strong>, or switch back to <strong>Gemini</strong> (ready right away when <code className="font-mono">GEMINI_API_KEY</code> is set).
        </div>
      )}

      {/* Conversation Card */}
      <section className="flex-1 flex flex-col rounded-2xl bg-[var(--paper-card)] border border-[var(--paper-border)] shadow-[0_2px_10px_rgba(45,38,29,0.04)] overflow-hidden min-h-[420px]">
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {messages.length === 0 ? (
            <div className="my-auto flex flex-col items-center text-center max-w-xl mx-auto gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)]">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-semibold text-[var(--ink)]">
                  What are we studying today?
                </h2>
                <p className="text-[13px] text-[var(--ink-muted)] mt-1">
                  I can see your current NEET syllabus progress so plans fit your pending chapters.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full mt-2">
                {STARTER_PROMPTS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => askAi(sp)}
                    className="rounded-xl bg-[var(--paper-bg)] border border-[var(--paper-border)] hover:border-[var(--accent)]/60 px-3.5 py-2.5 text-left text-[12.5px] text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col max-w-[88%] ${
                  m.role === 'user' ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div
                  className={`rounded-2xl px-4 py-3 text-[13.5px] leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[var(--accent)] text-[#fbf8ef]'
                      : m.isError
                        ? 'bg-[#f8e6e2] border border-[#e2bdb5] text-[#833b2e]'
                        : 'bg-[var(--paper-bg)] border border-[var(--paper-border)] text-[var(--ink)]'
                  }`}
                >
                  {m.text}
                </div>
                {m.role === 'assistant' && !m.isError && (
                  <button
                    type="button"
                    onClick={() =>
                      onSaveToNote(
                        `AI Study Note (${m.provider === 'claude' ? 'Claude' : 'Gemini'})`,
                        m.text
                      )
                    }
                    className="mt-1 inline-flex items-center gap-1 text-[11.5px] text-[var(--ink-muted)] hover:text-[var(--accent)] cursor-pointer px-1"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Save to Notes</span>
                  </button>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="self-start inline-flex items-center gap-2 rounded-2xl bg-[var(--paper-bg)] border border-[var(--paper-border)] px-4 py-2.5 text-[13px] text-[var(--ink-secondary)]">
              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
              <span>Thinking with {provider === 'claude' ? 'Claude' : 'Gemini'}...</span>
            </div>
          )}
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askAi();
          }}
          className="border-t border-[var(--paper-border)] bg-[var(--paper-bg)] p-3 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask ${provider === 'claude' ? 'Claude' : 'Gemini'} a Physics, Chemistry, or study planning question...`}
            maxLength={3500}
            className="flex-1 rounded-xl bg-[var(--paper-card)] border border-[var(--paper-border)] px-3.5 py-2.5 text-[13.5px] text-[var(--ink)]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white text-[13px] font-medium cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Send className="w-4 h-4" />
            <span>Ask</span>
          </button>
        </form>
      </section>
    </div>
  );
}
