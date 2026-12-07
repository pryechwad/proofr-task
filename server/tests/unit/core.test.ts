import { describe, expect, it } from 'vitest';
import { parseResumeText } from '../../src/services/resumeParser.js';
import { buildCorpus, scoreFounder, DEFAULT_WEIGHTS, type FullProfile, type FounderWithStartup } from '../../src/services/matching.js';
import { collectFacts, generateEmail } from '../../src/services/emailGenerator.js';
import { parseCsv, toCsv } from '../../src/utils/csv.js';
import { candidateEmails, isValidEmailSyntax, statusFor } from '../../src/services/contactVerification.js';
import { normalizeSkill, sameOrg, domainOf } from '../../src/utils/text.js';

const RESUME = `Priya Nair
Backend developer · Bengaluru
priya.sample@example.com | +91 91234 56789
Summary
CS graduate building payment systems.
Education
IIT Roorkee | B.Tech in Computer Science | 2019 - 2023
Experience
Software Engineer | Flipkart | Jul 2023 - Present
• Built Go microservices for payouts on PostgreSQL.
Skills
Languages: Go, TypeScript, Python
Frameworks: React, Node.js, Express
Projects
LedgerLite - double-entry ledger API
• REST API in Go with PostgreSQL for small businesses.
Interests
Fintech, open source`;

const now = new Date();
function profile(over: Partial<FullProfile> = {}): FullProfile {
  return {
    id: 'p', userId: 'u', fullName: 'Priya Nair', email: '', phone: '', headline: 'Backend developer', summary: '', location: 'Bengaluru',
    interests: ['fintech'], achievements: [], resumeFileName: null, resumeText: null, parsedAt: null, confirmedAt: null, createdAt: now, updatedAt: now,
    education: [{ id: 'e', profileId: 'p', institution: 'IIT Roorkee', degree: 'B.Tech', field: 'CS', startYear: '2019', endYear: '2023' }],
    experiences: [{ id: 'x', profileId: 'p', company: 'Flipkart', title: 'Software Engineer', startDate: '', endDate: '', description: 'Go microservices for payouts on PostgreSQL' }],
    skills: ['Go', 'PostgreSQL', 'React'].map((n, i) => ({ id: String(i), profileId: 'p', name: n, normalized: normalizeSkill(n) })),
    projects: [{ id: 'pr', profileId: 'p', name: 'LedgerLite', description: 'Double-entry ledger API for payments', technologies: ['go', 'postgresql'] }],
    ...over,
  };
}
function founder(id: string, s: Partial<FounderWithStartup['startup']>, f: Partial<FounderWithStartup> = {}): FounderWithStartup {
  return {
    id, startupId: 's' + id, name: 'Test Founder', designation: 'CEO', bio: '', education: [], previousCompanies: [], expertise: [], profileUrl: null, sourceUrl: '', nameOnSite: null, evidenceUrl: null, lastVerifiedAt: null, createdAt: now,
    startup: {
      id: 's' + id, slug: id, name: 'Co' + id, website: '', domain: 'x.com', description: '', industry: 'Fintech', tags: [], techKeywords: [], headquarters: 'Bengaluru', foundedYear: 2015, stage: 'Growth',
      sizeRange: '', fundingInfo: '', isSample: true, sourceUrl: '', sourceId: null, ownerId: null, lastVerifiedAt: null, websiteStatus: '', websiteTitle: '', mxStatus: '', mxHosts: [], createdAt: now, updatedAt: now, ...s,
    },
    ...f,
  };
}

describe('resume parser', () => {
  const r = parseResumeText(RESUME);
  it('extracts contact basics', () => {
    expect(r.fullName).toBe('Priya Nair');
    expect(r.email).toBe('priya.sample@example.com');
    expect(r.location).toBe('Bengaluru');
  });
  it('extracts education with years', () => {
    expect(r.education[0]).toMatchObject({ institution: 'IIT Roorkee', startYear: '2019', endYear: '2023' });
  });
  it('extracts experience title, company and full date range', () => {
    expect(r.experiences[0]).toMatchObject({ company: 'Flipkart', title: 'Software Engineer', startDate: 'Jul 2023', endDate: 'Present' });
  });
  it('extracts listed skills without inventing from prose', () => {
    expect(r.skills).toEqual(expect.arrayContaining(['Go', 'TypeScript', 'React', 'Node.js']));
    expect(r.skills.map((s) => s.toLowerCase())).not.toContain('payments');
  });
  it('extracts projects and interests', () => {
    expect(r.projects[0].name).toBe('LedgerLite');
    expect(r.interests).toEqual(['Fintech', 'open source']);
  });
  it('warns instead of guessing when sections are missing', () => {
    const w = parseResumeText('Just a name\nsome text').warnings;
    expect(w.length).toBeGreaterThan(0);
  });
});

describe('matching engine', () => {
  const strong = founder('a', { techKeywords: ['go', 'postgresql', 'payments'], tags: ['fintech', 'payments'], description: 'Payments infrastructure' }, { education: ['IIT Roorkee'], previousCompanies: ['Flipkart'] });
  const weak = founder('b', { industry: 'Spacetech', techKeywords: ['aerospace', 'propulsion'], tags: ['spacetech'], description: 'Rocket launch vehicles', headquarters: 'Hyderabad', stage: 'Early stage' });
  const corpus = buildCorpus([strong, weak]);
  const pref = { id: 'x', userId: 'u', industries: ['Fintech'], roles: ['Backend Engineer'], stages: ['Growth'], locations: ['Bengaluru'], skillsToUse: [], companyTypes: [], purpose: 'Internship', updatedAt: now };

  it('ranks the fitting founder above the unrelated one', () => {
    const a = scoreFounder(profile(), pref, strong, corpus);
    const b = scoreFounder(profile(), pref, weak, corpus);
    expect(a.score).toBeGreaterThan(b.score);
    expect(a.score).toBeGreaterThanOrEqual(70);
    expect(b.score).toBeLessThan(30);
  });
  it('is deterministic', () => {
    expect(scoreFounder(profile(), pref, strong, corpus)).toEqual(scoreFounder(profile(), pref, strong, corpus));
  });
  it('explains only true shared facts', () => {
    const a = scoreFounder(profile(), pref, strong, corpus).explanation;
    expect(a.sharedEducation).toEqual(['IIT Roorkee']);
    expect(a.sharedCompanies).toEqual(['Flipkart']);
    expect(a.sharedSkills).toEqual(expect.arrayContaining(['Go', 'PostgreSQL']));
    const b = scoreFounder(profile(), pref, weak, corpus).explanation;
    expect(b.sharedEducation).toEqual([]);
    expect(b.reasons.join(' ')).not.toMatch(/studied|IIT/);
  });
  it('reports missing information instead of guessing', () => {
    const b = scoreFounder(profile(), pref, weak, corpus).explanation;
    expect(b.missingInfo.some((m) => m.includes('education'))).toBe(true);
  });
  it('weights sum to 100 and the score stays in range', () => {
    expect(Object.values(DEFAULT_WEIGHTS).reduce((x, y) => x + y, 0)).toBe(100);
    const s = scoreFounder(profile(), pref, strong, corpus).score;
    expect(s).toBeGreaterThanOrEqual(0);
    expect(s).toBeLessThanOrEqual(100);
  });
  it('does not claim a shared IIT just because both are IITs', () => {
    expect(sameOrg('IIT Bombay', 'IIT Delhi')).toBe(false);
    expect(sameOrg('Indian Institute of Technology Bombay', 'IIT Bombay')).toBe(true);
  });
});

describe('email generator', () => {
  const pref = null;
  const strong = founder('a', { name: 'PayCo', techKeywords: ['go'], description: 'Payments infrastructure for businesses.' }, { name: 'Rahul Verma', education: ['IIT Roorkee'] });
  const corpus = buildCorpus([strong]);
  const m = scoreFounder(profile(), pref, strong, corpus);
  it('uses shared education when it exists', () => {
    const e = generateEmail(collectFacts(profile(), strong, m.explanation, 'Internship'), 0);
    expect(e.subject).toContain('IIT Roorkee');
    expect(e.body).toContain('Hi Rahul,');
    expect(e.body).toContain('intern');
  });
  it('never invents common ground when there is none', () => {
    const p = profile({ education: [], experiences: [], projects: [], skills: [] });
    const f = founder('z', { name: 'Zed', description: 'Something unrelated.' }, { name: 'Zoe Q' });
    const ex = scoreFounder(p, null, f, buildCorpus([f])).explanation;
    const { subject, body } = generateEmail(collectFacts(p, f, ex, ''), 0);
    expect(body).not.toMatch(/studied|alum|both|in common/i);
    expect(subject).not.toMatch(/alum/i);
  });
  it('regenerate changes phrasing but keeps facts', () => {
    const facts = collectFacts(profile(), strong, m.explanation, 'Internship');
    const a = generateEmail(facts, 0);
    const b = generateEmail(facts, 1);
    expect(a.body).not.toEqual(b.body);
    for (const e of [a, b]) expect(e.body).toContain('IIT Roorkee');
  });
});

describe('csv', () => {
  it('round-trips quotes, commas and newlines', () => {
    const csv = toCsv([{ a: 'x, "y"', b: 'line1\nline2' }], ['a', 'b']);
    expect(parseCsv(csv)).toEqual([{ a: 'x, "y"', b: 'line1\nline2' }]);
  });
  it('neutralises spreadsheet formulas', () => {
    expect(toCsv([{ a: '=HYPERLINK("x")' }], ['a'])).toContain(`'=HYPERLINK`);
  });
});

describe('contact discovery', () => {
  it('generates pattern candidates on the company domain', () => {
    expect(candidateEmails('Harshil Mathur', 'razorpay.com')).toEqual(['harshil@razorpay.com', 'harshil.mathur@razorpay.com', 'harshilmathur@razorpay.com', 'hmathur@razorpay.com', 'harshilm@razorpay.com']);
  });
  it('validates syntax', () => {
    expect(isValidEmailSyntax('a.b@c.co')).toBe(true);
    expect(isValidEmailSyntax('bad@')).toBe(false);
  });
  it('never claims more than MX_CHECKED from free checks', () => {
    expect(statusFor('a@b.com', { domain: 'b.com', resolves: true, mxHosts: ['mx.b.com'] })).toBe('MX_CHECKED');
    expect(statusFor('a@b.com', { domain: 'b.com', resolves: true, mxHosts: [] })).toBe('DOMAIN_VALID');
    expect(statusFor('a@b.com', { domain: 'b.com', resolves: false, mxHosts: [] })).toBe('SYNTAX_VALID');
  });
  it('normalises domains', () => {
    expect(domainOf('https://www.Zerodha.com/about')).toBe('zerodha.com');
  });
});
