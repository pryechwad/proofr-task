import type { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { profileRepo } from '../repositories/index.js';
import { normalizeSkill } from '../utils/text.js';
import type { preferenceSchema, profileSchema } from '../validators/index.js';
import { extractText, parseResumeText } from './resumeParser.js';
import { recomputeMatches } from './match.service.js';
import { resumeInsights } from './ai.js';
import { badRequest } from '../utils/errors.js';

export async function getProfile(userId: string) {
  const [profile, preference, user] = await Promise.all([
    profileRepo.getFull(userId),
    prisma.userPreference.findUnique({ where: { userId } }),
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
  ]);
  const { resumeText, ...rest } = profile ?? ({} as NonNullable<typeof profile>);
  return { profile: profile ? { ...rest, hasResumeText: Boolean(resumeText) } : null, preference, onboardingStep: user.onboardingStep, onboarded: Boolean(user.onboardedAt) };
}

/** Parse only — returns the extraction for review; nothing is saved to the profile yet. */
export async function parseResume(userId: string, file: Express.Multer.File) {
  const text = await extractText(file.buffer, file.mimetype, file.originalname);
  const parsed = parseResumeText(text);
  await prisma.userProfile.upsert({
    where: { userId },
    update: { resumeFileName: file.originalname, resumeText: text.slice(0, 50000), parsedAt: new Date() },
    create: { userId, resumeFileName: file.originalname, resumeText: text.slice(0, 50000), parsedAt: new Date() },
  });
  await bumpStep(userId, 2);
  return { fileName: file.originalname, characters: text.length, parsed };
}

/** Proofr Assist suggestions for the uploaded resume (strengths, fixes, roles, sectors). */
export async function getResumeInsights(userId: string) {
  const profile = await prisma.userProfile.findUnique({ where: { userId }, select: { resumeText: true } });
  if (!profile?.resumeText?.trim()) throw badRequest('Upload a resume first to get suggestions');
  const industries = (await prisma.startup.findMany({ where: { ownerId: null }, distinct: ['industry'], select: { industry: true } })).map((s) => s.industry).filter(Boolean);
  return resumeInsights(profile.resumeText, industries);
}

/** Replace the profile with the user-reviewed version (the source of truth is always the user). */
export async function saveProfile(userId: string, data: z.infer<typeof profileSchema>) {
  const existing = await prisma.userProfile.upsert({ where: { userId }, update: {}, create: { userId } });
  const seen = new Set<string>();
  const skills = data.skills
    .map((name) => ({ name, normalized: normalizeSkill(name) }))
    .filter((s) => s.normalized && !seen.has(s.normalized) && seen.add(s.normalized));
  await prisma.$transaction([
    prisma.education.deleteMany({ where: { profileId: existing.id } }),
    prisma.experience.deleteMany({ where: { profileId: existing.id } }),
    prisma.skill.deleteMany({ where: { profileId: existing.id } }),
    prisma.project.deleteMany({ where: { profileId: existing.id } }),
    prisma.userProfile.update({
      where: { id: existing.id },
      data: {
        fullName: data.fullName,
        email: data.email,
        phone: data.phone,
        headline: data.headline,
        summary: data.summary,
        location: data.location,
        interests: data.interests,
        achievements: data.achievements,
        ...(data.confirm ? { confirmedAt: new Date() } : {}),
        education: { create: data.education },
        experiences: { create: data.experiences },
        skills: { create: skills },
        projects: { create: data.projects },
      },
    }),
  ]);
  if (data.confirm) await bumpStep(userId, 4);
  const onboarded = (await prisma.user.findUniqueOrThrow({ where: { id: userId } })).onboardedAt;
  if (onboarded) await recomputeMatches(userId);
  return getProfile(userId);
}

export async function savePreferences(userId: string, data: z.infer<typeof preferenceSchema>, completeOnboarding = false) {
  await prisma.userPreference.upsert({ where: { userId }, update: data, create: { userId, ...data } });
  if (completeOnboarding) {
    await prisma.user.update({ where: { id: userId }, data: { onboardedAt: new Date(), onboardingStep: 6 } });
  }
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const matches = user.onboardedAt ? await recomputeMatches(userId) : null;
  return { ...(await getProfile(userId)), matchesComputed: matches?.count ?? 0 };
}

export async function bumpStep(userId: string, step: number) {
  await prisma.user.updateMany({ where: { id: userId, onboardingStep: { lt: step } }, data: { onboardingStep: step } });
}
