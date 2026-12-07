import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { founderRepo, profileRepo } from '../repositories/index.js';
import { DEFAULT_WEIGHTS, SIGNAL_LABELS, buildCorpus, scoreFounder } from './matching.js';

/** Score every visible founder for the user and upsert Match rows (keeps `dismissed`). */
export async function recomputeMatches(userId: string) {
  const [profile, pref, founders] = await Promise.all([
    profileRepo.getFull(userId),
    prisma.userPreference.findUnique({ where: { userId } }),
    founderRepo.allVisibleWithStartup(userId),
  ]);
  if (!profile || !founders.length) return { count: 0 };
  const tfidf = buildCorpus(founders);
  const results = founders.map((f) => scoreFounder(profile, pref, f, tfidf));
  const now = new Date();
  await prisma.$transaction(
    results.map((r) =>
      prisma.match.upsert({
        where: { userId_founderId: { userId, founderId: r.founderId } },
        update: { score: r.score, breakdown: r.breakdown as Prisma.InputJsonValue, explanation: r.explanation as unknown as Prisma.InputJsonValue, computedAt: now },
        create: { userId, founderId: r.founderId, score: r.score, breakdown: r.breakdown as Prisma.InputJsonValue, explanation: r.explanation as unknown as Prisma.InputJsonValue, computedAt: now },
      }),
    ),
  );
  return { count: results.length };
}

export async function listMatches(userId: string, opts: { includeDismissed?: boolean; limit?: number }) {
  const matches = await prisma.match.findMany({
    where: { userId, ...(opts.includeDismissed ? {} : { dismissed: false }), founder: { startup: { OR: [{ ownerId: null }, { ownerId: userId }] } } },
    orderBy: [{ score: 'desc' }, { founder: { name: 'asc' } }],
    take: opts.limit ?? 100,
    include: { founder: { include: { startup: true, contacts: true } } },
  });
  const saved = new Set((await prisma.savedFounder.findMany({ where: { userId }, select: { founderId: true } })).map((s) => s.founderId));
  return matches.map((m, i) => ({ rank: i + 1, ...m, saved: saved.has(m.founderId) }));
}

export async function setDismissed(userId: string, founderId: string, dismissed: boolean) {
  const r = await prisma.match.updateMany({ where: { userId, founderId }, data: { dismissed } });
  return { updated: r.count };
}

export const weightsInfo = () =>
  Object.entries(DEFAULT_WEIGHTS).map(([key, weight]) => ({ key, label: SIGNAL_LABELS[key as keyof typeof SIGNAL_LABELS], weight }));
