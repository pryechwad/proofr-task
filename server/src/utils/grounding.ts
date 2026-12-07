/** Grounding check for AI-written text: everything specific must come from the source facts. */

const ALWAYS_OK = new Set(
  'i,i\'m,i\'ve,i\'d,i\'ll,hi,hello,hey,dear,thanks,thank,best,regards,cheers,warm,warmly,sincerely,kind,looking,ps,re,ai,monday,tuesday,wednesday,thursday,friday,saturday,sunday'.split(','),
);

/** Proper nouns (mid-sentence capitals), acronyms, numbers, links and emails that aren't in the source text. */
export function ungroundedTerms(text: string, corpus: string): string[] {
  const src = corpus.toLowerCase();
  const bad = new Set<string>();
  for (const raw of text.match(/[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/\S+|www\.\S+/g) ?? []) {
    const m = raw.replace(/[.,;:)!?]+$/, '');
    if (!src.includes(m.toLowerCase())) bad.add(m);
  }
  for (const m of text.match(/\d[\d,.]*/g) ?? []) if (!src.includes(m.replace(/[.,]$/, ''))) bad.add(m.replace(/[.,]$/, ''));
  // capitalised words that don't start a sentence or a line
  const re = /(^|[\s(“"'])([A-Z][\w&.+#'-]*[\w+#])/g;
  for (const line of text.split('\n')) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(line))) {
      const word = m[2].replace(/['’]s$/, '');
      const before = line.slice(0, m.index + m[1].length).trimEnd();
      const sentenceStart = before === '' || /[.!?:]$/.test(before);
      if (sentenceStart && !/^[A-Z0-9]{2,}$/.test(word)) continue;
      if (ALWAYS_OK.has(word.toLowerCase())) continue;
      if (!src.includes(word.toLowerCase())) bad.add(word);
    }
  }
  return [...bad];
}

const escapeRe = (s: string) => s.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');

/** Words that upgrade a claim (status, seniority, ownership). Allowed only if the source already uses them. */
const INFLATION = ['graduate', 'graduated', 'alumnus', 'alumna', 'alumni', 'alum', 'grad', 'senior', 'lead', 'led', 'leading', 'founded', 'co-founded', 'cofounded', 'founder of', 'manager', 'managed', 'head of', 'architected', 'expert', 'award', 'awarded', 'won', 'ranked', 'published', 'patent'];

export function inflatedWords(text: string, corpus: string): string[] {
  const t = text.toLowerCase();
  const src = corpus.toLowerCase();
  const has = (s: string, w: string) => new RegExp(`(^|[^a-z])${escapeRe(w)}([^a-z]|$)`).test(s);
  return INFLATION.filter((w) => has(t, w) && !has(src, w));
}

/**
 * Two separate facts merged into one claim, e.g. "at Flipkart I built PayLens" when the job and
 * the project are listed separately. Returns the offending sentence, or null.
 */
export function mergedClaim(text: string, company: string | null, project: string | null): string | null {
  if (!company || !project) return null;
  const c = company.toLowerCase();
  const p = project.toLowerCase();
  const verbs = '(built|build|created|developed|made|shipped|launched|designed)';
  const link = new RegExp(
    String.raw`\b(where|during|while|there|as part of|in that role)\b[^.]*\b` + verbs + String.raw`\b` +
      String.raw`|\bat ` + escapeRe(c) + String.raw`\b,?\s+(i\s+)?` + verbs + String.raw`\b`,
  );
  for (const s of text.split(/(?<=[.!?])\s+|\n+/)) {
    const l = s.toLowerCase();
    if (l.includes(c) && l.includes(p) && link.test(l)) return s.trim();
  }
  return null;
}
