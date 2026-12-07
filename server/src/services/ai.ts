/**
 * Proofr Assist: the optional AI layer (Groq's OpenAI-compatible API).
 *
 * 1. Email rewrite. The deterministic template stays the source of truth; the model only
 *    re-phrases it from the same facts object. Every rewrite passes a server-side grounding
 *    check (any name, number, link or email not in the facts gets it rejected after one
 *    corrective retry). The user still reviews, approves and can undo it.
 * 2. Resume suggestions. Strengths, fixes and target roles read from the user's own resume
 *    text. Statements about the user are grounding-checked against the resume; anything that
 *    can't be traced back to it is dropped.
 *
 * With no GROQ_API_KEY the product works exactly as before and the UI hides these features.
 */
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { inflatedWords, mergedClaim, ungroundedTerms } from '../utils/grounding.js';
import type { EmailFacts } from './emailGenerator.js';

export const ASSISTANT = 'Proofr Assist';
export const TONES = ['natural', 'concise', 'warm', 'confident'] as const;
export type Tone = (typeof TONES)[number];

type Msg = { role: 'system' | 'user' | 'assistant'; content: string };

/** Models like typographic hyphens/spaces (U+2010-2015, NBSP); keep plain text for emails and UI. */
const plain = (s: string) => s.replace(/[\u2010-\u2013]/g, '-').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2014\u2015]/g, ' - ').replace(/[\u00a0\u202f]/g, ' ');

function config() {
  if (!env.GROQ_API_KEY) return null;
  return { baseUrl: env.AI_BASE_URL || 'https://api.groq.com/openai/v1', key: env.GROQ_API_KEY, model: env.AI_MODEL || 'openai/gpt-oss-120b' };
}

export function aiStatus() {
  return { enabled: Boolean(config()), name: ASSISTANT };
}

/** "1m26.4s" / "3.9s" / "12" -> seconds (rounded up, at least 1). */
function seconds(v: string | null): number | null {
  if (!v) return null;
  if (/^\d+(\.\d+)?$/.test(v)) return Math.max(1, Math.ceil(Number(v)));
  const m = v.match(/(?:(\d+)h)?(?:(\d+)m(?!s))?(?:([\d.]+)s)?(?:(\d+)ms)?/);
  if (!m) return null;
  const s = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) + Number(m[4] ?? 0) / 1000;
  return s > 0 ? Math.max(1, Math.ceil(s)) : null;
}

function waitText(s: number) {
  if (s < 60) return `${s} second${s === 1 ? '' : 's'}`;
  const m = Math.ceil(s / 60);
  return `${m} minute${m === 1 ? '' : 's'}`;
}

/** One JSON chat completion. Errors come back as friendly, user-facing AppErrors. */
async function chatJson<T>(messages: Msg[], maxTokens = 1200): Promise<T> {
  const c = config();
  if (!c) throw new AppError(503, `${ASSISTANT} isn't switched on for this workspace yet.`, 'AI_DISABLED');
  let res: Response;
  try {
    res = await fetch(`${c.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${c.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: c.model,
        messages,
        temperature: 0.5,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
        ...(c.model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
      }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new AppError(504, `${ASSISTANT} is taking too long to respond. Please try again in a moment.`, 'AI_TIMEOUT');
  }

  if (res.status === 429) {
    const wait = seconds(res.headers.get('retry-after')) ?? seconds(res.headers.get('x-ratelimit-reset-tokens')) ?? seconds(res.headers.get('x-ratelimit-reset-requests')) ?? 30;
    console.warn(`[ai] rate limited, retry in ${wait}s`);
    throw new AppError(429, `${ASSISTANT} is handling a lot of requests right now. Please try again in ${waitText(wait)}.`, 'AI_BUSY');
  }
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.warn(`[ai] ${res.status}:`, detail.slice(0, 300));
    if (res.status === 401 || res.status === 403) throw new AppError(503, `${ASSISTANT} is temporarily unavailable. Please try again later.`, 'AI_AUTH');
    if (res.status >= 500) throw new AppError(503, `${ASSISTANT} is temporarily unavailable. Please try again in a minute.`, 'AI_UNAVAILABLE');
    throw new AppError(502, `${ASSISTANT} couldn't complete this request. Please try again.`, 'AI_FAILED');
  }

  const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = (j.choices?.[0]?.message?.content ?? '').replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new AppError(502, `${ASSISTANT} returned an unexpected answer. Please try again.`, 'AI_FAILED');
  }
}

// ───────────────────────────── email rewrite ─────────────────────────────

const TONE_GUIDE: Record<Tone, string> = {
  natural: 'Sound like a thoughtful student or early-career engineer writing by hand: plain, specific, no hype.',
  concise: 'Make it as short as possible (60-90 words) while keeping the strongest shared fact and the ask.',
  warm: 'Friendly and human, with genuine curiosity about their company, but never flattering or gushing.',
  confident: 'Direct and confident about what the sender can contribute, without exaggerating anything.',
};

const REWRITE_SYSTEM = `You rewrite cold emails from a job seeker to a startup founder.

Hard rules, never break them:
1. Use ONLY the facts in the FACTS JSON and the ORIGINAL draft. Do not add any company, school, person, product, metric, number, date, link, achievement or claim that is not there.
2. Never invent details about the founder or the company (no "I loved your recent launch", no funding news, no compliments that aren't backed by a fact).
3. Never merge separate facts into a new claim. A project and a job are separate unless the facts link them: do not write "at <Company> I built <Project>" when they are listed separately. Do not upgrade roles (an intern is an intern), and do not imply skills were used somewhere the facts don't say.
4. Write in the first person as the sender. Plain text, no markdown, no emojis, no placeholders like [Name].
5. Keep it under 130 words. Open with the most relevant shared fact, say what the sender could contribute, end with ONE clear ask, then sign off with the sender's name.
6. The subject line must be short (under 9 words), specific, and not clickbait.

Reply with JSON only: {"subject": "...", "body": "..."}`;

export async function rewriteEmail(facts: EmailFacts, original: { subject: string; body: string }, tone: Tone = 'natural') {
  const corpus = `${JSON.stringify(facts)}\n${original.subject}\n${original.body}`;
  const company = facts.topExperience?.split(/ at /i).pop()?.trim() || null;
  const notes = [
    facts.topExperience && facts.topProject
      ? `"${facts.topExperience}" (a job) and "${facts.topProject}" (a project) are SEPARATE facts. Never say the project was built at, during or for that job.`
      : '',
    facts.sharedEducation.length ? `Shared education means they both studied at ${facts.sharedEducation[0]}. Say "studied at", not graduate.` : '',
    'Keep every role exactly as written (an intern is an intern).',
  ].filter(Boolean);
  const messages: Msg[] = [
    { role: 'system', content: REWRITE_SYSTEM },
    {
      role: 'user',
      content: `TONE: ${TONE_GUIDE[tone]}\n\nFACTS:\n${JSON.stringify(facts, null, 2)}\n\nNOTES:\n- ${notes.join('\n- ')}\n\nORIGINAL:\nSubject: ${original.subject}\n\n${original.body}`,
    },
  ];

  let bad: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const out = await chatJson<{ subject?: unknown; body?: unknown }>(messages);
    if (typeof out.subject !== 'string' || typeof out.body !== 'string' || !out.subject.trim() || !out.body.trim()) {
      throw new AppError(502, `${ASSISTANT} returned an unexpected answer. Please try again.`, 'AI_FAILED');
    }
    const subject = plain(out.subject).trim().replace(/\s+/g, ' ');
    const body = plain(out.body).trim().replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    const text = `${subject}\n${body}`;
    const words = body.split(/\s+/).filter(Boolean).length;
    bad = [...ungroundedTerms(text, corpus), ...inflatedWords(text, corpus)];
    const merged = mergedClaim(body, company, facts.topProject);
    if (!bad.length && !merged && words <= 170) return { subject, body };
    if (merged) bad.push('a project credited to a job');
    const problems = [
      ungroundedTerms(text, corpus).length ? `These are not in the facts, remove them: ${ungroundedTerms(text, corpus).join(', ')}.` : '',
      inflatedWords(text, corpus).length ? `These words overstate the facts, remove them: ${inflatedWords(text, corpus).join(', ')}.` : '',
      merged ? `This sentence links the project to the job, which the facts don't say: "${merged}". Mention them separately.` : '',
      words > 170 ? `It is ${words} words; keep it under 130.` : '',
    ].filter(Boolean);
    messages.push({ role: 'assistant', content: JSON.stringify({ subject, body }) }, { role: 'user', content: `Rejected. ${problems.join(' ')} Rewrite again using only the facts. JSON only.` });
  }
  throw new AppError(
    422,
    `${ASSISTANT}'s version added details we couldn't verify${bad.length ? ` (${bad.slice(0, 4).join(', ')})` : ''}, so your draft was kept as it is. Try again, or use Regenerate.`,
    'AI_UNGROUNDED',
  );
}

// ─────────────────────────── resume suggestions ───────────────────────────

export interface ResumeInsights {
  headline: string | null;
  summary: string | null;
  strengths: string[];
  improvements: string[];
  targetRoles: string[];
  industries: string[];
}

const INSIGHTS_SYSTEM = `You are a career coach for students and early-career engineers in India who want to join startups.
You read ONE resume and give short, specific, honest suggestions.

Rules:
- "headline", "summary" and "strengths" describe the person: use ONLY facts written in the resume. Never invent companies, schools, numbers, awards or skills.
- Never merge separate facts into a new claim (e.g. don't say a project was built at a company unless the resume says so).
- "improvements" are concrete edits to the resume itself (e.g. "Add a measurable result to the PayLens project, such as users or latency"). Do not claim results they don't have; suggest what to add.
- "targetRoles" are 2-3 realistic job titles at startups, based on their skills and experience.
- "industries" must be chosen only from the ALLOWED INDUSTRIES list, at most 3.
- Each list item is one sentence, under 22 words. Plain text, no markdown.

Reply with JSON only:
{"headline": "...", "summary": "...", "strengths": ["...","...","..."], "improvements": ["...","...","..."], "targetRoles": ["...","..."], "industries": ["..."]}`;

const str = (v: unknown) => (typeof v === 'string' ? plain(v).trim().replace(/\s+/g, ' ') : '');
const list = (v: unknown, n: number) => (Array.isArray(v) ? v.map(str).filter(Boolean).slice(0, n) : []);

export async function resumeInsights(resumeText: string, allowedIndustries: string[]): Promise<ResumeInsights> {
  const resume = resumeText.slice(0, 7000);
  const out = await chatJson<Record<string, unknown>>(
    [
      { role: 'system', content: INSIGHTS_SYSTEM },
      { role: 'user', content: `ALLOWED INDUSTRIES: ${allowedIndustries.join(', ')}\n\nRESUME:\n${resume}` },
    ],
    1500,
  );

  // statements about the user must be traceable to the resume; drop any that aren't
  const grounded = (s: string) => Boolean(s) && ungroundedTerms(s, resume).length === 0;
  const headline = str(out.headline);
  const summary = str(out.summary);
  const allowed = new Map(allowedIndustries.map((i) => [i.toLowerCase(), i]));

  return {
    headline: grounded(headline) && headline.length <= 120 ? headline : null,
    summary: grounded(summary) ? summary : null,
    strengths: list(out.strengths, 4).filter(grounded),
    improvements: list(out.improvements, 4),
    targetRoles: list(out.targetRoles, 3),
    industries: list(out.industries, 3)
      .map((i) => allowed.get(i.toLowerCase()))
      .filter((i): i is string => Boolean(i)),
  };
}
