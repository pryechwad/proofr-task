/**
 * Matching engine — transparent weighted scoring, no paid AI.
 *
 * score = Σ weight_i × signal_i, each signal ∈ [0,1], computed only from data we hold.
 * Every reason string is generated from a concrete fact that produced the signal, so
 * explanations can never claim something the data does not support.
 */
import type { Education, Experience, Founder, Project, Skill, Startup, UserPreference, UserProfile } from '@prisma/client';
import { TfIdf, canonicalOrg, extractKnownSkills, normalizeSkill, sameOrg, tokenize, uniq } from '../utils/text.js';

export const DEFAULT_WEIGHTS = {
  skills: 30,
  experience: 15,
  education: 5,
  industry: 15,
  projects: 15,
  role: 10,
  stageLocation: 10,
} as const;
export type Weights = Record<keyof typeof DEFAULT_WEIGHTS, number>;
export const SIGNAL_LABELS: Record<keyof Weights, string> = {
  skills: 'Skills overlap',
  experience: 'Experience relevance',
  education: 'Education',
  industry: 'Industry alignment',
  projects: 'Project relevance',
  role: 'Role compatibility',
  stageLocation: 'Stage & location',
};

export type FullProfile = UserProfile & { education: Education[]; experiences: Experience[]; skills: Skill[]; projects: Project[] };
export type FounderWithStartup = Founder & { startup: Startup };

export interface MatchExplanation {
  headline: string;
  reasons: string[];
  sharedSkills: string[];
  sharedEducation: string[];
  sharedCompanies: string[];
  industryOverlap: string[];
  relevantExperience: string[];
  relevantProjects: string[];
  potentialContribution: string;
  outreachAngle: string;
  missingInfo: string[];
}
export interface MatchResult {
  founderId: string;
  score: number;
  breakdown: Record<keyof Weights, number>; // 0..1 per signal
  explanation: MatchExplanation;
}

/** Role families → the startup keywords that indicate the role is likely needed there. */
const ROLE_SIGNALS: Record<string, { match: RegExp; keywords: string[] }> = {
  engineering: { match: /(engineer|developer|sde|software|backend|frontend|full.?stack|devops|sre|mobile|android|ios)/i, keywords: ['react', 'node.js', 'java', 'go', 'python', 'kotlin', 'swift', 'typescript', 'kubernetes', 'apis', 'distributed systems', 'microservices', 'mobile', 'android', 'rust', 'haskell'] },
  data: { match: /(data|ml|machine learning|ai|analyst|scientist|analytics)/i, keywords: ['machine learning', 'data science', 'data engineering', 'llm', 'nlp', 'pytorch', 'deep learning', 'computer vision', 'analytics', 'recommendation systems', 'generative ai'] },
  product: { match: /(product|pm\b|program manager|apm)/i, keywords: ['b2c', 'consumer', 'saas', 'product', 'marketplace'] },
  design: { match: /(design|ui|ux)/i, keywords: ['design systems', 'consumer', 'b2c', 'mobile'] },
  growth: { match: /(growth|marketing|sales|business|bd|partnership|community)/i, keywords: ['consumer', 'b2c', 'marketplace', 'growth', 'd2c', 'community', 'smb'] },
  hardware: { match: /(hardware|embedded|mechanical|electrical|electronics|aerospace|robotics)/i, keywords: ['hardware', 'embedded systems', 'aerospace', 'iot', 'propulsion', 'ev', 'firmware', 'battery'] },
  operations: { match: /(operations|ops|supply|logistics|strategy|founder.?s office)/i, keywords: ['operations', 'logistics', 'supply chain', 'quick commerce', 'marketplace'] },
};

const STAGE_GROUPS: Record<string, string[]> = {
  'early stage': ['Early stage'],
  'growth': ['Growth'],
  'late stage': ['Late stage', 'Public'],
  'bootstrapped': ['Bootstrapped'],
  'public': ['Public'],
};

function startupDoc(s: Startup, f?: Founder): string {
  return [s.name, s.description, s.industry, s.tags.join(' '), s.techKeywords.join(' '), f?.expertise.join(' ') ?? ''].join(' ');
}

export function buildCorpus(founders: FounderWithStartup[]) {
  return new TfIdf(founders.map((f) => tokenize(startupDoc(f.startup, f))));
}

export function scoreFounder(
  profile: FullProfile,
  pref: UserPreference | null,
  f: FounderWithStartup,
  tfidf: TfIdf,
  weights: Weights = { ...DEFAULT_WEIGHTS },
): MatchResult {
  const s = f.startup;
  const reasons: string[] = [];
  const missing: string[] = [];

  // ── Skills (exact normalised overlap with the startup's stack/tags and founder expertise) ──
  const userSkills = uniq([...profile.skills.map((k) => k.normalized), ...(pref?.skillsToUse ?? []).map(normalizeSkill)]);
  const startupSkills = new Set([
    ...s.techKeywords.map(normalizeSkill),
    ...s.tags.map(normalizeSkill),
    ...f.expertise.map(normalizeSkill),
    ...extractKnownSkills(s.description),
  ]);
  // Present skills the way the user wrote them ("Node.js", "Go"), not the normalised key.
  const display = (k: string) => profile.skills.find((x) => x.normalized === k)?.name ?? (pref?.skillsToUse ?? []).find((x) => normalizeSkill(x) === k) ?? k;
  const sharedSkills = userSkills.filter((k) => startupSkills.has(k)).map(display);
  const skillsSignal = Math.min(1, sharedSkills.length / 3);
  if (sharedSkills.length) reasons.push(`Your skills in ${listFmt(sharedSkills.slice(0, 3))} overlap with ${s.name}'s stack.`);
  if (!userSkills.length) missing.push('Add skills to your profile to improve skill matching.');

  // ── Experience (shared employer with founder = strongest; otherwise text similarity) ──
  const sharedCompanies = uniq(
    profile.experiences.flatMap((e) => f.previousCompanies.filter((c) => sameOrg(c, e.company)).map(() => e.company)),
  );
  const expTokens = tokenize(profile.experiences.map((e) => `${e.title} ${e.company} ${e.description}`).join(' '));
  const startupVec = tfidf.vector(tokenize(startupDoc(s, f)));
  const expSim = expTokens.length ? TfIdf.cosine(tfidf.vector(expTokens), startupVec) : 0;
  const relevantExperience = profile.experiences
    .filter((e) => TfIdf.cosine(tfidf.vector(tokenize(`${e.title} ${e.description}`)), startupVec) > 0.08)
    .map((e) => [e.title, e.company].filter(Boolean).join(' at '));
  let experienceSignal = Math.min(1, expSim * 3.5);
  if (sharedCompanies.length) {
    experienceSignal = 1;
    reasons.push(`You and ${f.name} both have ${listFmt(sharedCompanies)} on your record.`);
  } else if (relevantExperience.length) {
    reasons.push(`Your experience as ${relevantExperience[0]} is relevant to what ${s.name} builds.`);
  }
  if (!profile.experiences.length) missing.push('No work experience on your profile yet.');
  if (!f.previousCompanies.length) missing.push(`${f.name}'s previous employers are not in our database.`);

  // ── Education (shared institution with the founder) ──
  const sharedEducation = uniq(
    profile.education.flatMap((e) => f.education.filter((fe) => sameOrg(fe, e.institution) || canonicalOrg(fe) === canonicalOrg(e.institution)).map(() => e.institution)),
  );
  const educationSignal = sharedEducation.length ? 1 : 0;
  if (sharedEducation.length) reasons.unshift(`You both studied at ${listFmt(sharedEducation)}.`);
  if (!f.education.length) missing.push(`${f.name}'s education is not in our database.`);

  // ── Industry (stated preferences + interests vs industry & tags) ──
  const wantIndustries = (pref?.industries ?? []).map((x) => x.toLowerCase());
  const interestTokens = new Set(tokenize(profile.interests.join(' ')));
  const startupIndustryTerms = [s.industry.toLowerCase(), ...s.tags.map((t) => t.toLowerCase())];
  const industryOverlap = uniq([
    ...wantIndustries.filter((w) => startupIndustryTerms.some((t) => t.includes(w) || w.includes(t))),
    ...startupIndustryTerms.filter((t) => t.split(' ').some((w) => interestTokens.has(w))),
  ]);
  let industrySignal = 0;
  if (wantIndustries.length) {
    industrySignal = wantIndustries.some((w) => s.industry.toLowerCase().includes(w) || w.includes(s.industry.toLowerCase())) ? 1 : industryOverlap.length ? 0.6 : 0;
  } else {
    industrySignal = industryOverlap.length ? 0.6 : 0.3; // no preference given: mild neutral prior
    missing.push('Pick target industries in your preferences for sharper ranking.');
  }
  if (industryOverlap.length) reasons.push(`${s.name} is in ${s.industry}, which matches your interest in ${listFmt(industryOverlap.slice(0, 2))}.`);

  // ── Projects (TF-IDF similarity + tech overlap) ──
  let projectsSignal = 0;
  const relevantProjects: string[] = [];
  for (const p of profile.projects) {
    const sim = TfIdf.cosine(tfidf.vector(tokenize(`${p.name} ${p.description} ${p.technologies.join(' ')}`)), startupVec);
    const techHit = p.technologies.map(normalizeSkill).filter((t) => startupSkills.has(t)).length;
    const sig = Math.min(1, sim * 3 + techHit * 0.25);
    if (sig >= 0.35) relevantProjects.push(p.name);
    projectsSignal = Math.max(projectsSignal, sig);
  }
  if (relevantProjects.length) reasons.push(`Your project "${relevantProjects[0]}" is close to the problems ${s.name} works on.`);
  if (!profile.projects.length) missing.push('Add projects to show what you have built.');

  // ── Role compatibility (preferred roles vs startup's stack signals) ──
  const roles = pref?.roles ?? [];
  let roleSignal = 0;
  let roleHit = '';
  for (const r of roles) {
    for (const [family, def] of Object.entries(ROLE_SIGNALS)) {
      if (!def.match.test(r)) continue;
      const hits = def.keywords.filter((k) => startupSkills.has(k) || s.tags.includes(k)).length;
      const sig = Math.min(1, hits / 2);
      if (sig > roleSignal) {
        roleSignal = sig;
        roleHit = `${r} (${family})`;
      }
    }
  }
  if (!roles.length) {
    roleSignal = 0.5;
    missing.push('Add preferred roles to check role fit.');
  } else if (roleSignal >= 0.5) reasons.push(`${s.name}'s stack suggests a need for ${roleHit.split(' (')[0]} work.`);

  // ── Stage & location ──
  const stages = pref?.stages ?? [];
  const locations = (pref?.locations ?? []).map((l) => l.toLowerCase());
  const stageOk = stages.length ? stages.some((st) => (STAGE_GROUPS[st.toLowerCase()] ?? [st]).includes(s.stage)) : null;
  const hq = s.headquarters.toLowerCase();
  const locOk = locations.length
    ? locations.some((l) => l === 'remote' || l === 'anywhere' || hq.includes(l) || (l === 'bangalore' && hq.includes('bengaluru')) || (l === 'delhi ncr' && /(delhi|noida|gurugram)/.test(hq)))
    : null;
  const stageLocationSignal = ((stageOk === null ? 0.5 : stageOk ? 1 : 0) + (locOk === null ? 0.5 : locOk ? 1 : 0)) / 2;
  if (stageOk && locOk) reasons.push(`${s.stage} company in ${s.headquarters} — fits your stage and location preferences.`);
  else if (stageOk) reasons.push(`${s.stage} company — fits your stage preference.`);
  else if (locOk) reasons.push(`Based in ${s.headquarters}, one of your preferred locations.`);

  const breakdown = {
    skills: skillsSignal,
    experience: experienceSignal,
    education: educationSignal,
    industry: industrySignal,
    projects: projectsSignal,
    role: roleSignal,
    stageLocation: stageLocationSignal,
  };
  const total = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const raw = (Object.keys(breakdown) as (keyof Weights)[]).reduce((acc, k) => acc + breakdown[k] * weights[k], 0);
  const score = Math.round((raw / total) * 100);

  // Outreach angle = strongest *personal* common ground first, then work fit.
  const outreachAngle = sharedEducation.length
    ? `Open with your shared ${sharedEducation[0]} background, then connect it to ${s.name}.`
    : sharedCompanies.length
      ? `Open with your shared time at ${sharedCompanies[0]}.`
      : relevantProjects.length
        ? `Lead with your project "${relevantProjects[0]}" and how it relates to ${s.name}'s product.`
        : sharedSkills.length
          ? `Lead with your hands-on ${listFmt(sharedSkills.slice(0, 2))} work and ask about ${s.name}'s team.`
          : `Lead with a specific reason you admire ${s.name}'s product; keep the ask small.`;

  const potentialContribution = sharedSkills.length
    ? `You could contribute ${listFmt(sharedSkills.slice(0, 3))} skills to ${s.name}'s ${s.industry.toLowerCase()} product.`
    : relevantExperience.length
      ? `Your background as ${relevantExperience[0]} maps to ${s.name}'s work.`
      : `Fit is unclear from the data we have — research the team before reaching out.`;

  const headline =
    reasons[0] ?? `Limited overlap found — ${s.name} is in ${s.industry}, ${s.headquarters}.`;

  return {
    founderId: f.id,
    score,
    breakdown,
    explanation: {
      headline,
      reasons: reasons.slice(0, 6),
      sharedSkills,
      sharedEducation,
      sharedCompanies,
      industryOverlap,
      relevantExperience,
      relevantProjects,
      potentialContribution,
      outreachAngle,
      missingInfo: uniq(missing),
    },
  };
}

export function listFmt(xs: string[]): string {
  if (xs.length <= 1) return xs[0] ?? '';
  return `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}
