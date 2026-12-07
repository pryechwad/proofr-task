/**
 * Deterministic personalised email generator.
 *
 * Every sentence is assembled from facts we hold (the user's confirmed profile, the
 * founder/startup record and the match explanation). Nothing is invented: if we have
 * no shared ground for a slot, the slot is skipped rather than filled with flattery.
 * "Regenerate" rotates through phrasing variants, it never changes the facts.
 */
import type { FounderWithStartup, FullProfile, MatchExplanation } from './matching.js';
import { listFmt } from './matching.js';

export interface EmailFacts {
  userName: string;
  userHeadline: string;
  founderFirstName: string;
  startupName: string;
  industry: string;
  startupDescription: string;
  sharedEducation: string[];
  sharedCompanies: string[];
  sharedSkills: string[];
  topExperience: string | null;
  topProject: string | null;
  topProjectDetail: string | null;
  purpose: string;
}

export function collectFacts(profile: FullProfile, founder: FounderWithStartup, exp: MatchExplanation | null, purpose: string): EmailFacts {
  const projectName = exp?.relevantProjects[0] ?? profile.projects[0]?.name ?? null;
  const project = profile.projects.find((p) => p.name === projectName);
  const latestExp = profile.experiences[0];
  return {
    userName: profile.fullName || 'there',
    userHeadline: profile.headline,
    founderFirstName: founder.name.split(' ')[0],
    startupName: founder.startup.name,
    industry: founder.startup.industry,
    startupDescription: founder.startup.description,
    sharedEducation: exp?.sharedEducation ?? [],
    sharedCompanies: exp?.sharedCompanies ?? [],
    // show skills the way the user wrote them ("Node.js", not "node.js")
    sharedSkills: (exp?.sharedSkills ?? []).slice(0, 3).map((k) => profile.skills.find((x) => x.normalized === k)?.name ?? k),
    topExperience: exp?.relevantExperience[0] ?? (latestExp ? [latestExp.title, latestExp.company].filter(Boolean).join(' at ') : null),
    topProject: projectName,
    topProjectDetail: project?.description ? firstSentence(project.description) : null,
    purpose: purpose || 'Explore roles and internships',
  };
}

function firstSentence(s: string): string {
  const one = s.split(/(?<=[.!?])\s/)[0].trim();
  const short = one.length > 160 ? `${one.slice(0, 157).trimEnd()}…` : one;
  return short.replace(/[.]+$/, '');
}

// keep acronyms/brands intact: "UPI app" stays "UPI app", "Payments platform" → "payments platform"
const lowerFirst = (s: string) => (s && !/^[A-Z]{2}/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

function purposeAsk(purpose: string, startup: string, v: number): string {
  const p = purpose.toLowerCase();
  if (p.includes('intern'))
    return [
      `Would you be open to a 15-minute call to see if there's room for an intern on the team?`,
      `If ${startup} is taking interns, I'd love 15 minutes to learn what the team needs.`,
      `Is there someone on the team I could speak with about internship opportunities?`,
    ][v % 3];
  if (p.includes('advice') || p.includes('mentor'))
    return [
      `Would you have 15 minutes in the coming weeks? I'd value your perspective on breaking into ${startup}'s space.`,
      `If you could spare 15 minutes, I'd be grateful for your advice.`,
      `Would a short call sometime this month work for you?`,
    ][v % 3];
  return [
    `Would you be open to a 15-minute call to explore whether I could contribute to ${startup}?`,
    `If there's a fit, I'd love 15 minutes to learn where the team needs help most.`,
    `Could we find 15 minutes to talk about open roles on the team?`,
  ][v % 3];
}

export function generateEmail(f: EmailFacts, variant = 0): { subject: string; body: string } {
  const v = Math.abs(variant);
  // Subject: strongest true common ground
  const subjectOptions = f.sharedEducation.length
    ? [`${f.sharedEducation[0]} → ${f.startupName}`, `Fellow ${f.sharedEducation[0]} alum, interested in ${f.startupName}`, `From one ${f.sharedEducation[0]} grad to another`]
    : f.sharedCompanies.length
      ? [`Ex-${f.sharedCompanies[0]}, curious about ${f.startupName}`, `${f.sharedCompanies[0]} → ${f.startupName}?`, `A fellow ${f.sharedCompanies[0]} alum`]
      : f.sharedSkills.length
        ? [`${capitalise(f.sharedSkills[0])} + ${f.startupName}`, `Building with ${f.sharedSkills[0]} — interested in ${f.startupName}`, `Quick note about ${f.startupName}`]
        : [`Interested in ${f.startupName}`, `Quick note about ${f.startupName}`, `${f.startupName} — a short introduction`];
  const subject = subjectOptions[v % subjectOptions.length];

  const greeting = [`Hi ${f.founderFirstName},`, `Hello ${f.founderFirstName},`, `Hi ${f.founderFirstName},`][v % 3];

  // Opening — personal hook if we have one, else a factual line about what they build
  const opening = f.sharedEducation.length
    ? [`I'm ${f.userName}, and like you I studied at ${f.sharedEducation[0]}.`, `I noticed we share ${f.sharedEducation[0]} — I'm ${f.userName}.`, `Fellow ${f.sharedEducation[0]} alum here — I'm ${f.userName}.`][v % 3]
    : f.sharedCompanies.length
      ? [`I'm ${f.userName}; like you, I spent time at ${f.sharedCompanies[0]}.`, `We have ${f.sharedCompanies[0]} in common — I'm ${f.userName}.`, `I'm ${f.userName}, also an ex-${f.sharedCompanies[0]}.`][v % 3]
      : [`I'm ${f.userName}${f.userHeadline ? `, ${lowerFirst(f.userHeadline)}` : ''}.`, `My name is ${f.userName}${f.userHeadline ? ` — ${lowerFirst(f.userHeadline)}` : ''}.`, `I'm ${f.userName}, and I'm reaching out about ${f.startupName}.`][v % 3];

  const whyThem = [
    `I've been following ${f.startupName} (${lowerFirst(f.startupDescription.replace(/\.$/, ''))}).`,
    `What draws me to ${f.startupName} is the problem you're solving (${lowerFirst(f.startupDescription.replace(/\.$/, ''))}).`,
    `${f.startupName} stands out to me in ${f.industry.toLowerCase()} (${lowerFirst(f.startupDescription.replace(/\.$/, ''))}).`,
  ][v % 3];

  const background: string[] = [];
  if (f.topExperience) background.push(`Most recently I worked as ${f.topExperience}`);
  if (f.topProject) background.push(`I built ${f.topProject}${f.topProjectDetail ? ` (${lowerFirst(f.topProjectDetail)})` : ''}`);
  const backgroundLine = background.length ? `${background.join(', and ')}.` : '';

  const value = f.sharedSkills.length
    ? [
        `I work hands-on with ${listFmt(f.sharedSkills)}, which I understand is part of how ${f.startupName} builds.`,
        `My strongest skills — ${listFmt(f.sharedSkills)} — line up with ${f.startupName}'s stack.`,
        `I'd bring practical ${listFmt(f.sharedSkills)} experience to the team.`,
      ][v % 3]
    : '';

  const ask = purposeAsk(f.purpose, f.startupName, v);
  const closing = ['Thanks for reading,', 'Best regards,', 'Thank you for your time,'][v % 3];

  const body = [greeting, '', [opening, whyThem].join(' '), '', [backgroundLine, value].filter(Boolean).join(' '), '', ask, '', closing, f.userName]
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return { subject, body };
}

const capitalise = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
