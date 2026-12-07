import { describe, expect, it } from 'vitest';
import { ungroundedTerms } from '../../src/utils/grounding.js';

const corpus = JSON.stringify({
  userName: 'Aarav Mehta',
  founderFirstName: 'Shashank',
  startupName: 'Razorpay',
  sharedEducation: ['IIT Roorkee'],
  sharedSkills: ['Go', 'Kubernetes', 'React'],
  topProject: 'PayLens',
}) + '\nWould you be open to a 15-minute call?';

describe('AI rewrite grounding check', () => {
  it('accepts a rewrite that only uses known facts', () => {
    const text = `Hi Shashank,\n\nWe both studied at IIT Roorkee. I built PayLens with React and Go, and I'd love to help Razorpay.\n\nWould a 15-minute call work?\n\nBest,\nAarav Mehta`;
    expect(ungroundedTerms(text, corpus)).toEqual([]);
  });

  it('ignores ordinary capitalised words at the start of sentences', () => {
    const text = `Your work is close to mine. Would you be open to a call? Thanks, Aarav`;
    expect(ungroundedTerms(text, corpus)).toEqual([]);
  });

  it('flags invented companies, schools and acronyms mid-sentence', () => {
    const text = `I interned at Google and studied at BITS before building PayLens.`;
    expect(ungroundedTerms(text, corpus)).toEqual(expect.arrayContaining(['Google', 'BITS']));
  });

  it('flags invented numbers, links and email addresses', () => {
    const text = `I grew PayLens to 10,000 users. See https://example.com or mail me at a@b.com.`;
    const bad = ungroundedTerms(text, corpus);
    expect(bad).toEqual(expect.arrayContaining(['10,000', 'https://example.com', 'a@b.com']));
  });
});
