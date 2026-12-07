/**
 * Optional AI rewrite for email drafts (Grok via xAI, or Groq, both OpenAI-compatible).
 *
 * The deterministic template stays the source of truth. The model only re-phrases it, and
 * only from the same facts object the template used. Every rewrite then passes a grounding
 * check on the server: a proper noun, number, link or email address that is not in the facts
 * or the original draft gets the rewrite rejected (after one corrective retry). The user still
 * reviews, edits and approves the result, and can undo it.
 */
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import type { EmailFacts } from './emailGenerator.js';
import { ungroundedTerms } from '../utils/grounding.js';

export const TONES = ['natural', 'concise', 'warm', 'confident'] as const;
export type Tone = (typeof TONES)[number];

interface Provider {
  name: 'Grok (xAI)' | 'Groq';
  baseUrl: string;
  key: string;
  model: string;
}

function provider(): Provider | null {
  if (env.XAI_API_KEY) return { name: 'Grok (xAI)', baseUrl: env.AI_BASE_URL || 'https://api.x.ai/v1', key: env.XAI_API_KEY, model: env.AI_MODEL || 'grok-3-mini' };
  if (env.GROQ_API_KEY) return { name: 'Groq', baseUrl: env.AI_BASE_URL || 'https://api.groq.com/openai/v1', key: env.GROQ_API_KEY, model: env.AI_MODEL || 'llama-3.3-70b-versatile' };
  return null;
}

export function aiStatus() {
  const p = provider();
  return p ? { enabled: true, provider: p.name, model: p.model } : { enabled: false, provider: null, model: null };
}

const TONE_GUIDE: Record<Tone, string> = {
  natural: 'Sound like a thoughtful student or early-career engineer writing by hand: plain, specific, no hype.',
  concise: 'Make it as short as possible (60-90 words) while keeping the strongest shared fact and the ask.',
  warm: 'Friendly and human, with genuine curiosity about their company, but never flattering or gushing.',
  confident: 'Direct and confident about what the sender can contribute, without exaggerating anything.',
};

const SYSTEM = `You rewrite cold emails from a job seeker to a startup founder.

Hard rules, never break them:
1. Use ONLY the facts in the FACTS JSON and the ORIGINAL draft. Do not add any company, school, person, product, metric, number, date, link, achievement or claim that is not there.
2. Never invent details about the founder or the company (no "I loved your recent launch", no funding news, no compliments that aren't backed by a fact).
3. Write in the first person as the sender. Plain text, no markdown, no emojis, no placeholders like [Name].
4. Keep it under 130 words. Open with the most relevant shared fact, say what the sender could contribute, end with ONE clear ask, then sign off with the sender's name.
5. The subject line must be short (under 9 words), specific, and not clickbait.

Reply with JSON only: {"subject": "...", "body": "..."}`;

async function chat(p: Provider, messages: { role: 'system' | 'user' | 'assistant'; content: string }[]) {
  let res: Response;
  try {
    res = await fetch(`${p.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${p.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: p.model, messages, temperature: 0.5, max_tokens: 600, response_format: { type: 'json_object' } }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new AppError(504, `${p.name} didn't respond in time. Your draft is unchanged.`, 'AI_TIMEOUT');
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.warn(`[ai] ${p.name} ${res.status}:`, detail.slice(0, 300));
    const msg =
      res.status === 401 || res.status === 403
        ? `${p.name} rejected the API key. Check it on the server.`
        : res.status === 429
          ? `${p.name} rate limit or credit limit reached. Try again later.`
          : res.status === 404 || /model/i.test(detail)
            ? `${p.name} doesn't recognise the model "${p.model}". Set AI_MODEL on the server.`
            : `${p.name} returned an error (${res.status}). Your draft is unchanged.`;
    throw new AppError(502, msg, 'AI_FAILED');
  }
  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = j.choices?.[0]?.message?.content ?? '';
  const json = raw.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  try {
    const out = JSON.parse(json) as { subject?: unknown; body?: unknown };
    if (typeof out.subject !== 'string' || typeof out.body !== 'string' || !out.subject.trim() || !out.body.trim()) throw new Error('shape');
    return { subject: out.subject.trim().replace(/\s+/g, ' '), body: out.body.trim().replace(/\n{3,}/g, '\n\n') };
  } catch {
    throw new AppError(502, `${p.name} returned something we couldn't read. Your draft is unchanged.`, 'AI_FAILED');
  }
}

export async function rewriteEmail(facts: EmailFacts, original: { subject: string; body: string }, tone: Tone = 'natural') {
  const p = provider();
  if (!p) throw new AppError(503, 'AI rewrite is not configured on this server (set XAI_API_KEY).', 'AI_DISABLED');

  const corpus = `${JSON.stringify(facts)}\n${original.subject}\n${original.body}`;
  const user = `TONE: ${TONE_GUIDE[tone]}\n\nFACTS:\n${JSON.stringify(facts, null, 2)}\n\nORIGINAL:\nSubject: ${original.subject}\n\n${original.body}`;
  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: user },
  ];

  for (let attempt = 0; attempt < 2; attempt++) {
    const out = await chat(p, messages);
    const words = out.body.split(/\s+/).filter(Boolean).length;
    const bad = ungroundedTerms(`${out.subject}\n${out.body}`, corpus);
    if (!bad.length && words <= 170) return { ...out, provider: p.name, model: p.model };
    messages.push(
      { role: 'assistant', content: JSON.stringify(out) },
      {
        role: 'user',
        content: `Rejected. ${bad.length ? `These are not in the facts, remove them: ${bad.join(', ')}. ` : ''}${words > 170 ? `It is ${words} words; keep it under 130. ` : ''}Rewrite again using only the facts. JSON only.`,
      },
    );
    if (attempt === 1) {
      throw new AppError(
        422,
        `The AI version added details we can't verify${bad.length ? ` (${bad.slice(0, 4).join(', ')})` : ''}, so we kept your draft unchanged. Try again or use Regenerate.`,
        'AI_UNGROUNDED',
      );
    }
  }
  throw new AppError(502, 'AI rewrite failed. Your draft is unchanged.', 'AI_FAILED');
}
