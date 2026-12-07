/**
 * Resume → structured profile, with no AI API.
 *
 * Strategy: extract plain text (pdf-parse / mammoth), split into sections by recognised
 * headings, then apply small, explainable heuristics per section. Everything extracted is
 * shown to the user for review — the parser never invents data; if it can't find a field
 * it leaves it empty.
 */
import mammoth from 'mammoth';
// Import the library entry directly: the package index runs a debug self-test on import.
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { extractKnownSkills, normalizeSkill, uniq } from '../utils/text.js';
import { badRequest } from '../utils/errors.js';

export interface ParsedResume {
  fullName: string;
  email: string;
  phone: string;
  headline: string;
  summary: string;
  location: string;
  education: { institution: string; degree: string; field: string; startYear: string; endYear: string }[];
  experiences: { company: string; title: string; startDate: string; endDate: string; description: string }[];
  skills: string[];
  projects: { name: string; description: string; technologies: string[] }[];
  achievements: string[];
  interests: string[];
  warnings: string[];
}

export async function extractText(buffer: Buffer, mimetype: string, filename: string): Promise<string> {
  const lower = filename.toLowerCase();
  if (mimetype === 'application/pdf' || lower.endsWith('.pdf')) {
    if (buffer.subarray(0, 5).toString() !== '%PDF-') throw badRequest('This file does not look like a valid PDF');
    // pdf.js 1.x (inside pdf-parse) occasionally fails its very first parse in a fresh
    // process with "bad XRef entry"; a single retry is reliable. Real corruption still fails.
    for (let attempt = 1; ; attempt++) {
      try {
        const out = await pdfParse(Buffer.from(buffer));
        return out.text;
      } catch (e) {
        if (attempt >= 2) throw badRequest(`Couldn't read this PDF (${(e as Error).message}). Try exporting it again or upload a DOCX.`);
      }
    }
  }
  if (lower.endsWith('.docx') || mimetype.includes('wordprocessingml')) {
    if (buffer.subarray(0, 2).toString() !== 'PK') throw badRequest('This file does not look like a valid DOCX');
    const out = await mammoth.extractRawText({ buffer });
    return out.value;
  }
  throw badRequest('Only PDF and DOCX resumes are supported');
}

const SECTION_PATTERNS: [keyof Sections, RegExp][] = [
  ['summary', /^(professional\s+)?(summary|profile|about( me)?|objective|career objective)$/i],
  ['education', /^(education|academics?|academic (background|qualifications?)|qualifications?)$/i],
  ['experience', /^((work|professional|relevant)\s+)?(experience|employment( history)?|work history|internships?)$/i],
  ['skills', /^((technical|key|core)\s+)?(skills|technologies|tech stack|tools( & technologies)?|competencies)$/i],
  ['projects', /^((personal|academic|key)\s+)?projects$/i],
  ['achievements', /^(achievements|awards|honou?rs|accomplishments|awards (&|and) achievements|certifications?)$/i],
  ['interests', /^(interests|hobbies|extra[- ]?curricular( activities)?|activities|positions of responsibility)$/i],
];

interface Sections {
  header: string[];
  summary: string[];
  education: string[];
  experience: string[];
  skills: string[];
  projects: string[];
  achievements: string[];
  interests: string[];
}

function splitSections(text: string): Sections {
  const s: Sections = { header: [], summary: [], education: [], experience: [], skills: [], projects: [], achievements: [], interests: [] };
  let current: keyof Sections = 'header';
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    const heading = line.replace(/[:\-–—|]+$/, '').trim();
    const hit = heading.length < 45 ? SECTION_PATTERNS.find(([, re]) => re.test(heading)) : undefined;
    if (hit) {
      current = hit[0];
      continue;
    }
    s[current].push(line);
  }
  return s;
}

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?';
const DATE = `(?:${MONTH}\\s*'?\\d{2,4}|\\d{1,2}/\\d{4}|\\d{4})`;
const RANGE_RE = new RegExp(`(${DATE})\\s*(?:-|–|—|to)\\s*(${DATE}|present|current|now|ongoing)`, 'i');
const YEAR_RANGE_RE = /\b((?:19|20)\d{2})\s*(?:-|–|—|to)\s*((?:19|20)\d{2}|present|current)\b/i;
const DEGREE_RE =
  /\b(b\.?\s?tech|b\.?\s?e\b|b\.?\s?sc|b\.?\s?com|b\.?\s?a\b|bca|mca|m\.?\s?tech|m\.?\s?e\b|m\.?\s?sc|mba|pgdm|ph\.?\s?d|bachelor[a-z]*|master[a-z]*|diploma|class (x|xii|10|12)|hsc|ssc|intermediate)\b/i;
const INSTITUTION_RE = /\b(university|institute|college|iit|nit|iiit|bits|iim|school|academy|vidyalaya|polytechnic)\b/i;
const BULLET_RE = /^[•●▪◦\-*–·➢►]\s*/;

function stripBullet(l: string) {
  return l.replace(BULLET_RE, '').trim();
}

function parseHeader(lines: string[], fullText: string) {
  const email = fullText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0] ?? '';
  const phone = fullText.match(/(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/)?.[0] ?? fullText.match(/\+?\d[\d\s-]{8,14}\d/)?.[0] ?? '';
  const nameLine =
    lines.find(
      (l) =>
        l.length <= 40 &&
        !/@|\d|http|www\.|linkedin|github|resume|curriculum/i.test(l) &&
        /^[A-Za-z][A-Za-z .'-]+$/.test(l) &&
        l.split(' ').length <= 5 &&
        l.split(' ').length >= 1,
    ) ?? '';
  const fullName = nameLine
    .split(' ')
    .map((w) => (w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w))
    .join(' ')
    .trim();
  const location =
    lines
      .join(' | ')
      .match(
        /\b(Bengaluru|Bangalore|Mumbai|Delhi|New Delhi|Gurugram|Gurgaon|Noida|Hyderabad|Chennai|Pune|Kolkata|Ahmedabad|Jaipur|Indore|Chandigarh|Kochi|Coimbatore|Remote)\b/i,
      )?.[0] ?? '';
  // "Full-stack developer · Pune, India" → "Full-stack developer" (location is captured separately)
  const headline = (lines.find((l) => l !== nameLine && l.length > 8 && l.length < 90 && !/@|\+?\d{5}|http|linkedin|github/i.test(l)) ?? '')
    .split(/\s[·|•]\s/)[0]
    .trim();
  return { email, phone: phone.trim(), fullName, location, headline };
}

function parseEducation(lines: string[]): ParsedResume['education'] {
  const out: ParsedResume['education'] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = stripBullet(lines[i]);
    if (!INSTITUTION_RE.test(l)) continue;
    const ctx = [lines[i - 1] ?? '', l, lines[i + 1] ?? '', lines[i + 2] ?? ''].join(' ');
    const yr = ctx.match(YEAR_RANGE_RE);
    const single = ctx.match(/\b(?:19|20)\d{2}\b/g) ?? [];
    const degreeLine = [l, lines[i + 1] ?? '', lines[i - 1] ?? ''].find((x) => DEGREE_RE.test(x)) ?? '';
    const degree = degreeLine.match(DEGREE_RE)?.[0] ?? '';
    const field = degreeLine.match(/\b(?:in|of)\s+([A-Z][A-Za-z &]+?)(?:[,|(]|\s{2}|$)/)?.[1]?.trim() ?? '';
    const institution = l
      .split(/[|,–—]| - /)
      .map((p) => p.trim())
      .find((p) => INSTITUTION_RE.test(p))!
      .replace(YEAR_RANGE_RE, '')
      .replace(/\b(?:19|20)\d{2}\b/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (out.some((e) => e.institution === institution)) continue;
    out.push({
      institution,
      degree: degree.replace(/\s+/g, ''),
      field,
      startYear: yr?.[1] ?? (single.length >= 2 ? single[0] ?? '' : ''),
      endYear: yr?.[2] ?? single[single.length - 1] ?? '',
    });
  }
  return out.slice(0, 6);
}

/**
 * Experience blocks usually start with a line holding a date range, or a "Title at Company" /
 * "Company | Title" line. We group lines into blocks and pull title/company from the block head.
 */
function parseExperience(lines: string[]): ParsedResume['experiences'] {
  const blocks: string[][] = [];
  for (const raw of lines) {
    const l = raw.trim();
    const isBullet = BULLET_RE.test(l);
    const looksLikeHead = !isBullet && (RANGE_RE.test(l) || YEAR_RANGE_RE.test(l) || /\s(at|@)\s/i.test(l) || /\|/.test(l));
    if (looksLikeHead && (blocks.length === 0 || blocks[blocks.length - 1].some((x) => BULLET_RE.test(x)) || blocks[blocks.length - 1].length > 2)) {
      blocks.push([l]);
    } else if (blocks.length === 0) {
      blocks.push([l]);
    } else {
      blocks[blocks.length - 1].push(l);
    }
  }
  const out: ParsedResume['experiences'] = [];
  for (const b of blocks) {
    const headLines = b.filter((x) => !BULLET_RE.test(x)).slice(0, 3);
    const head = headLines.join(' | ');
    const range = head.match(RANGE_RE) ?? head.match(YEAR_RANGE_RE);
    const headNoDate = head.replace(RANGE_RE, '').replace(YEAR_RANGE_RE, '').replace(/\s*\|\s*\|/g, ' |');
    let title = '';
    let company = '';
    const at = headNoDate.match(/^(.+?)\s+(?:at|@)\s+(.+?)(?:\||,|$)/i);
    if (at) {
      title = at[1];
      company = at[2];
    } else {
      const parts = headNoDate
        .split(/\||,| – | — | - /)
        .map((p) => p.trim())
        .filter((p) => p && !/^(remote|hybrid|on-?site)$/i.test(p) && !/^(bengaluru|bangalore|mumbai|delhi|pune|hyderabad|chennai|noida|gurugram|gurgaon|india)$/i.test(p));
      const titleIdx = parts.findIndex((p) => /(intern|engineer|developer|analyst|manager|lead|designer|associate|consultant|scientist|founder|head|executive|trainee|member)/i.test(p));
      if (titleIdx >= 0) {
        title = parts[titleIdx];
        company = parts.find((_, i) => i !== titleIdx) ?? '';
      } else {
        company = parts[0] ?? '';
        title = parts[1] ?? '';
      }
    }
    company = company.replace(/[.;]+$/, '').trim();
    title = title.replace(/[.;]+$/, '').trim();
    if (!company && !title) continue;
    const description = b
      .filter((x) => BULLET_RE.test(x) || !headLines.includes(x))
      .map(stripBullet)
      .join(' ')
      .slice(0, 1200);
    out.push({ company: company.slice(0, 120), title: title.slice(0, 120), startDate: range?.[1] ?? '', endDate: range?.[2] ?? '', description });
  }
  return out.slice(0, 10);
}

function parseSkills(lines: string[], fullText: string): string[] {
  const listed = lines
    .map((l) => stripBullet(l).replace(/^[A-Za-z /&]{2,30}:\s*/, '')) // drop "Languages:" labels
    .flatMap((l) => l.split(/[,|•·;\/]| {2,}/))
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length <= 32 && !/^(and|etc\.?)$/i.test(s));
  // With an explicit Skills section, trust it (plus known terms inside it); only infer from
  // the whole resume when there is no such section — prose like "payments operations team"
  // should not turn into a skill.
  const known = extractKnownSkills(lines.length ? lines.join(' ') : fullText);
  const display = new Map<string, string>();
  for (const s of listed) {
    const n = normalizeSkill(s);
    if (!display.has(n)) display.set(n, s);
  }
  for (const k of known) if (!display.has(k)) display.set(k, k);
  return uniq([...display.values()]).slice(0, 60);
}

function parseProjects(lines: string[]): ParsedResume['projects'] {
  const out: ParsedResume['projects'] = [];
  for (const raw of lines) {
    const l = raw.trim();
    const isBullet = BULLET_RE.test(l);
    // A project title is short, or "Name - tagline" / "Name: tagline". Sentence-like lines
    // (ending in a period, or long prose) are descriptions — DOCX bullets carry no bullet glyph.
    const hasSeparator = /\s[|–—-]\s|:\s/.test(l);
    const words = l.split(/\s+/).length;
    const looksLikeTitle = !isBullet && l.length < 100 && !/[.;]$/.test(l) && (hasSeparator ? words <= 14 : words <= 6);
    if (looksLikeTitle || (!out.length && !isBullet)) {
      const [name, ...rest] = l.split(/\s[|–—-]\s|:\s/);
      out.push({ name: name.trim(), description: rest.join(' ').trim(), technologies: [] });
    } else if (out.length) {
      // Tagline then bullet are separate sentences: join with ". " unless the tagline already ends one.
      const prev = out[out.length - 1].description;
      const next = stripBullet(l);
      out[out.length - 1].description = !prev ? next : /[.!?:;]$/.test(prev) ? `${prev} ${next}` : `${prev}. ${next}`;
    }
  }
  for (const p of out) {
    p.technologies = extractKnownSkills(`${p.name} ${p.description}`);
    p.description = p.description.slice(0, 800);
  }
  return out.filter((p) => p.name.length > 1).slice(0, 8);
}

const listItems = (lines: string[]) =>
  lines
    .flatMap((l) => (BULLET_RE.test(l) ? [stripBullet(l)] : l.split(/[,;•·|]/)))
    .map((s) => s.trim())
    .filter((s) => s.length > 2)
    .slice(0, 15);

export function parseResumeText(text: string): ParsedResume {
  const warnings: string[] = [];
  const sections = splitSections(text);
  const header = parseHeader(sections.header.slice(0, 8), text);
  const education = parseEducation(sections.education.length ? sections.education : sections.header);
  const experiences = parseExperience(sections.experience);
  const skills = parseSkills(sections.skills, text);
  const projects = parseProjects(sections.projects);
  if (!header.fullName) warnings.push('Could not detect your name — please add it.');
  if (!sections.education.length) warnings.push('No "Education" heading found — education may be incomplete.');
  if (!sections.experience.length) warnings.push('No "Experience" heading found — add past roles manually if you have any.');
  if (!sections.skills.length) warnings.push('No "Skills" heading found — skills were inferred from the whole resume.');
  if (text.trim().length < 200) warnings.push('Very little text was extracted. Scanned/image PDFs are not supported — try a text-based PDF or DOCX.');
  return {
    ...header,
    summary: sections.summary.join(' ').slice(0, 1500),
    education,
    experiences,
    skills,
    projects,
    achievements: listItems(sections.achievements),
    interests: listItems(sections.interests),
    warnings,
  };
}
