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
