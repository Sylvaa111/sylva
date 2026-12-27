import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function hasClaudeKey(): boolean {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  return Boolean(key && key.length > 10);
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/ai/status', (_req, res) => {
    res.json({
      geminiAvailable: Boolean(getGeminiClient()),
      claudeAvailable: hasClaudeKey(),
    });
  });

  app.post('/api/ai/ask', async (req, res) => {
    try {
      const body = req.body ?? {};
      const provider = body.provider === 'claude' ? 'claude' : 'gemini';
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const context = typeof body.context === 'string' ? body.context.trim().slice(0, 4000) : '';

      if (!prompt) {
        return res.status(400).json({ error: 'Please type a question first.' });
      }
      if (prompt.length > 4000) {
        return res.status(400).json({ error: 'Your message is too long (max 4,000 characters).' });
      }

      const systemInstruction = [
        'You are a warm, encouraging study assistant built inside the Sylva digital notebook.',
        'The student is preparing for NEET (Physics, Chemistry, Biology) and organizing daily study plans.',
        'Give concise, clear, step-by-step explanations using clean plain text and simple formulas.',
        'Keep formatting tidy with short bullet points when listing steps or revision plans.',
      ].join(' ');

      const fullPrompt = context
        ? `Student planner context:\n${context}\n\nQuestion:\n${prompt}`
        : prompt;

      if (provider === 'claude') {
        const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
        if (!anthropicKey) {
          return res.status(400).json({
            error:
              'Claude is not connected yet. Add ANTHROPIC_API_KEY in Settings > Secrets, or switch to Gemini.',
          });
        }

        const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': anthropicKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-latest',
            max_tokens: 1024,
            system: systemInstruction,
            messages: [{ role: 'user', content: fullPrompt }],
          }),
        });

        if (!anthropicRes.ok) {
          const errText = await anthropicRes.text();
          return res.status(anthropicRes.status >= 400 && anthropicRes.status < 600 ? anthropicRes.status : 502).json({
            error: `Claude returned an error (${anthropicRes.status}). Check ANTHROPIC_API_KEY in Settings > Secrets.`,
            details: errText.slice(0, 240),
          });
        }

        const data = (await anthropicRes.json()) as {
          content?: Array<{ type?: string; text?: string }>;
        };
        const reply = (data.content ?? [])
          .filter((b) => b.type === 'text' && typeof b.text === 'string')
          .map((b) => b.text)
          .join('\n')
          .trim();

        return res.json({
          provider: 'claude',
          reply: reply || 'No response text was returned.',
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Gemini is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: fullPrompt,
        system_instruction: systemInstruction,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'Gemini returned an empty response. Try asking again.' });
      }

      return res.json({ provider: 'gemini', reply });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        return res.status(403).json({
          error: 'Please check your API key in the Settings > Secrets panel.',
        });
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'Usage quota reached for now. Please wait a moment and try again.',
        });
      }
      return res.status(500).json({ error: 'Could not reach the AI service right now. Please try again.' });
    }
  });

  app.post('/api/ai/parse-study-screenshot', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const body = req.body ?? {};
      const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl.trim() : '';
      const todayIso =
        typeof body.todayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.todayIso)
          ? body.todayIso
          : new Date().toISOString().slice(0, 10);

      const match = imageDataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        return res.status(400).json({
          error: 'Please upload a valid PNG, JPG, or WebP screenshot.',
        });
      }

      const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
      const base64Data = match[2];
      if (base64Data.length > 7_000_000) {
        return res.status(400).json({ error: 'Screenshot is too large. Please pick a smaller image.' });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: `Extract the exact study time tracking data shown in this screenshot (it may be from YPT / Yeolpumta, Forest, Study Bunny, Toggl, Apple Screen Time, Focus To-Do, or any study timer app). Today's date fallback is ${todayIso}. Convert every duration accurately to total integer minutes (for example, 2h 35m 20s = 155 minutes, 01:45:00 = 105 minutes). Extract each subject/category row visible with its exact duration in minutes. If the screenshot shows a single total without subjects, return one subject called "Study" with that total. Return strict JSON matching the schema.`,
          },
        ],
        system_instruction:
          'You read study-timer screenshots accurately and return exact minutes per subject without inventing extra subjects.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              sourceApp: {
                type: 'string',
                description: 'Detected app name like YPT, Forest, Toggl, Screen Time, or Study Timer.',
              },
              date: {
                type: 'string',
                description: 'Date shown in screenshot formatted as YYYY-MM-DD, or the fallback date if not visible.',
              },
              totalMinutes: {
                type: 'integer',
                description: 'Exact total study minutes shown in the screenshot.',
              },
              subjects: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    subject: { type: 'string' },
                    minutes: { type: 'integer' },
                  },
                  required: ['subject', 'minutes'],
                },
              },
              note: {
                type: 'string',
                description: 'Short summary note about anything else helpful seen (like rank, goal %, or streak).',
              },
            },
            required: ['sourceApp', 'date', 'totalMinutes', 'subjects'],
          },
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson) as {
        sourceApp?: string;
        date?: string;
        totalMinutes?: number;
        subjects?: Array<{ subject?: string; minutes?: number }>;
        note?: string;
      };

      const subjects = Array.isArray(parsed.subjects)
        ? parsed.subjects
            .filter((s) => typeof s?.subject === 'string' && s.subject.trim().length > 0)
            .map((s) => ({
              subject: s.subject!.trim().slice(0, 40),
              minutes: Math.max(0, Math.round(Number(s.minutes) || 0)),
            }))
            .filter((s) => s.minutes > 0)
        : [];

      const sumSub = subjects.reduce((acc, s) => acc + s.minutes, 0);
      const totalMinutes = Math.max(sumSub, Math.round(Number(parsed.totalMinutes) || 0));
      const safeDate =
        typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
          ? parsed.date
          : todayIso;

      return res.json({
        sourceApp: (typeof parsed.sourceApp === 'string' && parsed.sourceApp.trim()) || 'Study App',
        date: safeDate,
        totalMinutes,
        subjects: subjects.length > 0 ? subjects : [{ subject: 'Study', minutes: totalMinutes }],
        note: typeof parsed.note === 'string' ? parsed.note.trim().slice(0, 160) : '',
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        return res.status(403).json({
          error: 'Please check your API key in the Settings > Secrets panel.',
        });
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({
          error: 'Usage quota reached for now. Please wait a moment and try again.',
        });
      }
      return res.status(500).json({
        error: 'Could not read that screenshot cleanly. Try a clearer crop or enter the hours manually.',
      });
    }
  });

  type RawMockQuestion = {
    subject?: string;
    question?: string;
    options?: string[];
    correctIndex?: number;
    explanation?: string;
  };

  function sanitizeMockQuestions(list: unknown): Array<{
    subject: string;
    question: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  }> {
    if (!Array.isArray(list)) return [];
    const cleaned: Array<{
      subject: string;
      question: string;
      options: [string, string, string, string];
      correctIndex: number;
      explanation: string;
    }> = [];

    for (const item of list.slice(0, 60)) {
      const q = item as RawMockQuestion;
      if (!q || typeof q.question !== 'string' || !q.question.trim()) continue;
      const rawOpts = Array.isArray(q.options) ? q.options.map((o) => String(o ?? '').trim()) : [];
      while (rawOpts.length < 4) rawOpts.push(`Option ${rawOpts.length + 1}`);
      const options: [string, string, string, string] = [
        rawOpts[0] || 'Option A',
        rawOpts[1] || 'Option B',
        rawOpts[2] || 'Option C',
        rawOpts[3] || 'Option D',
      ];
      const idx = Math.round(Number(q.correctIndex));
      const correctIndex = Number.isFinite(idx) ? Math.min(3, Math.max(0, idx)) : 0;
      cleaned.push({
        subject: (typeof q.subject === 'string' && q.subject.trim().slice(0, 32)) || 'General',
        question: q.question.trim().slice(0, 1200),
        options,
        correctIndex,
        explanation: typeof q.explanation === 'string' ? q.explanation.trim().slice(0, 800) : '',
      });
    }
    return cleaned;
  }

  function extractJsonObject(raw: string): Record<string, unknown> {
    const trimmed = raw.trim();
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : trimmed;
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    const jsonSlice = start >= 0 && end > start ? candidate.slice(start, end + 1) : candidate;
    return JSON.parse(jsonSlice) as Record<string, unknown>;
  }

  const MOCK_TEST_SCHEMA = {
    type: 'object',
    properties: {
      title: { type: 'string', description: 'Short descriptive title for the mock test.' },
      summary: { type: 'string', description: 'One-sentence summary of what was created or changed.' },
      questions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            subject: { type: 'string', description: 'Subject like Physics, Chemistry, Biology, or topic.' },
            question: { type: 'string', description: 'Clear single-choice MCQ prompt.' },
            options: {
              type: 'array',
              items: { type: 'string' },
              description: 'Exactly 4 distinct answer choices.',
            },
            correctIndex: {
              type: 'integer',
              description: '0-based index (0, 1, 2, or 3) of the correct option.',
            },
            explanation: {
              type: 'string',
              description: 'Concise step-by-step explanation for the correct answer.',
            },
          },
          required: ['subject', 'question', 'options', 'correctIndex', 'explanation'],
        },
      },
    },
    required: ['title', 'questions'],
  };

  app.post('/api/ai/generate-mocktest', async (req, res) => {
    try {
      const body = req.body ?? {};
      const provider = body.provider === 'claude' ? 'claude' : 'gemini';
      const titleHint = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';
      const instructions = typeof body.instructions === 'string' ? body.instructions.trim().slice(0, 1500) : '';
      const textContent = typeof body.textContent === 'string' ? body.textContent.trim().slice(0, 24000) : '';
      const rawFiles = Array.isArray(body.files) ? body.files.slice(0, 5) : [];

      const parsedFiles: Array<{ name: string; mimeType: string; base64: string }> = [];
      for (const f of rawFiles) {
        if (!f || typeof f.dataUrl !== 'string') continue;
        const m = f.dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/);
        if (!m) continue;
        const mimeType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
        if (m[2].length > 9_000_000) continue;
        parsedFiles.push({
          name: typeof f.name === 'string' ? f.name.slice(0, 60) : 'Sheet',
          mimeType,
          base64: m[2],
        });
      }

      if (!textContent && parsedFiles.length === 0) {
        return res.status(400).json({
          error: 'Please upload at least one question sheet (image, PDF, or text file) or paste questions first.',
        });
      }

      const systemInstruction =
        'You are an expert NEET & exam mock-test builder. Convert uploaded question sheets, PDFs, or study notes into clean single-choice MCQ questions (4 options each, 0-based correctIndex, clear concise explanation). Extract existing MCQs faithfully; if notes are provided instead of MCQs, create high-yield exam-style MCQs strictly grounded in the material. Always return valid JSON matching the requested schema.';

      const userPrompt = [
        titleHint ? `Preferred test title: ${titleHint}` : 'Suggest a clean concise test title.',
        instructions ? `Student instructions: ${instructions}` : 'Create up to 20 well-structured questions covering the uploaded material.',
        textContent ? `Pasted / text file content:\n${textContent}` : '',
        parsedFiles.length > 0 ? `Attached sheets (${parsedFiles.length}): ${parsedFiles.map((f) => f.name).join(', ')}` : '',
        'Return JSON with keys: title, summary, questions (array of {subject, question, options[4], correctIndex, explanation}).',
      ]
        .filter(Boolean)
        .join('\n\n');

      if (provider === 'claude') {
        const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
        if (!anthropicKey) {
          return res.status(400).json({
            error: 'Claude is not connected yet. Add ANTHROPIC_API_KEY in Settings > Secrets, or switch to Gemini.',
          });
        }

        const contentBlocks: Array<Record<string, unknown>> = [];
        for (const f of parsedFiles) {
          if (f.mimeType === 'application/pdf') {
            contentBlocks.push({
              type: 'document',
              source: { type: 'base64', media_type: 'application/pdf', data: f.base64 },
            });
          } else {
            contentBlocks.push({
              type: 'image',
              source: { type: 'base64', media_type: f.mimeType, data: f.base64 },
            });
          }
        }
        contentBlocks.push({ type: 'text', text: `${userPrompt}\nRespond with JSON only.` });

        const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': anthropicKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-latest',
            max_tokens: 4096,
            system: systemInstruction,
            messages: [{ role: 'user', content: contentBlocks }],
          }),
        });

        if (!anthropicRes.ok) {
          return res.status(anthropicRes.status >= 400 && anthropicRes.status < 600 ? anthropicRes.status : 502).json({
            error: `Claude returned an error (${anthropicRes.status}). Check ANTHROPIC_API_KEY or switch to Gemini.`,
          });
        }

        const data = (await anthropicRes.json()) as {
          content?: Array<{ type?: string; text?: string }>;
        };
        const rawText = (data.content ?? [])
          .filter((b) => b.type === 'text' && typeof b.text === 'string')
          .map((b) => b.text)
          .join('\n');
        const parsed = extractJsonObject(rawText);
        const questions = sanitizeMockQuestions(parsed.questions);
        if (questions.length === 0) {
          return res.status(422).json({ error: 'Could not extract any MCQ questions from those files.' });
        }
        return res.json({
          provider: 'claude',
          title: (typeof parsed.title === 'string' && parsed.title.trim()) || titleHint || 'Custom Mock Test',
          summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
          questions,
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const inputBlocks: Array<
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
        | { type: 'text'; text: string }
      > = [];

      for (const f of parsedFiles) {
        inputBlocks.push({
          type: f.mimeType === 'application/pdf' ? 'document' : 'image',
          mime_type: f.mimeType,
          data: f.base64,
        });
      }
      inputBlocks.push({ type: 'text', text: userPrompt });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputBlocks,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: MOCK_TEST_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = extractJsonObject(rawJson);
      const questions = sanitizeMockQuestions(parsed.questions);
      if (questions.length === 0) {
        return res.status(422).json({ error: 'Could not extract any MCQ questions from those files. Try clearer sheets or paste the text.' });
      }

      return res.json({
        provider: 'gemini',
        title: (typeof parsed.title === 'string' && parsed.title.trim()) || titleHint || 'Custom Mock Test',
        summary: typeof parsed.summary === 'string' ? parsed.summary.trim() : '',
        questions,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        return res.status(403).json({ error: 'Please check your API key in the Settings > Secrets panel.' });
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({ error: 'Usage quota reached for now. Please wait a moment and try again.' });
      }
      return res.status(500).json({ error: 'Could not build the mock test right now. Please try smaller or clearer files.' });
    }
  });

  app.post('/api/ai/modify-mocktest', async (req, res) => {
    try {
      const body = req.body ?? {};
      const provider = body.provider === 'claude' ? 'claude' : 'gemini';
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 100) : 'Mock Test';
      const instruction = typeof body.instruction === 'string' ? body.instruction.trim().slice(0, 2000) : '';
      const currentQuestions = sanitizeMockQuestions(body.questions);

      if (!instruction) {
        return res.status(400).json({ error: 'Please describe how you want to modify this mock test.' });
      }

      const systemInstruction =
        'You modify exam mock tests strictly according to the student instructions. Keep untouched questions intact unless asked to rewrite, remove, add, reorder, or fix them. Always ensure every question has 4 distinct options, a valid 0-based correctIndex (0..3), a subject tag, and a concise explanation. Return valid JSON matching the schema.';

      const userPrompt = `Current test title: ${title}\nCurrent questions JSON:\n${JSON.stringify(currentQuestions)}\n\nStudent modification request:\n${instruction}\n\nReturn the updated full test as JSON with title, summary (what changed), and questions.`;

      if (provider === 'claude') {
        const anthropicKey = process.env.ANTHROPIC_API_KEY?.trim();
        if (!anthropicKey) {
          return res.status(400).json({
            error: 'Claude is not connected yet. Add ANTHROPIC_API_KEY in Settings > Secrets, or switch to Gemini.',
          });
        }

        const anthropicRes = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': anthropicKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-latest',
            max_tokens: 4096,
            system: systemInstruction,
            messages: [{ role: 'user', content: `${userPrompt}\nRespond with JSON only.` }],
          }),
        });

        if (!anthropicRes.ok) {
          return res.status(anthropicRes.status >= 400 && anthropicRes.status < 600 ? anthropicRes.status : 502).json({
            error: `Claude returned an error (${anthropicRes.status}). Check ANTHROPIC_API_KEY or switch to Gemini.`,
          });
        }

        const data = (await anthropicRes.json()) as {
          content?: Array<{ type?: string; text?: string }>;
        };
        const rawText = (data.content ?? [])
          .filter((b) => b.type === 'text' && typeof b.text === 'string')
          .map((b) => b.text)
          .join('\n');
        const parsed = extractJsonObject(rawText);
        const questions = sanitizeMockQuestions(parsed.questions);
        if (questions.length === 0) {
          return res.status(422).json({ error: 'The updated test had no valid questions. Please rephrase your request.' });
        }
        return res.json({
          provider: 'claude',
          title: (typeof parsed.title === 'string' && parsed.title.trim()) || title,
          summary: (typeof parsed.summary === 'string' && parsed.summary.trim()) || 'Mock test updated.',
          questions,
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: MOCK_TEST_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = extractJsonObject(rawJson);
      const questions = sanitizeMockQuestions(parsed.questions);
      if (questions.length === 0) {
        return res.status(422).json({ error: 'The updated test had no valid questions. Please rephrase your request.' });
      }

      return res.json({
        provider: 'gemini',
        title: (typeof parsed.title === 'string' && parsed.title.trim()) || title,
        summary: (typeof parsed.summary === 'string' && parsed.summary.trim()) || 'Mock test updated.',
        questions,
      });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        return res.status(403).json({ error: 'Please check your API key in the Settings > Secrets panel.' });
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        return res.status(429).json({ error: 'Usage quota reached for now. Please wait a moment and try again.' });
      }
      return res.status(500).json({ error: 'Could not modify the mock test right now. Please try again.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sylva server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
