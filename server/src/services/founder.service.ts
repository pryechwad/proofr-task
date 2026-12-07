import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { founderRepo, logOutreachEvent, visibleFounders } from '../repositories/index.js';
import type { founderQuery } from '../validators/index.js';
import { CONTACT_STATUS_INFO, mailProviderOf } from './contactVerification.js';

const CONTACTABLE = ['PUBLICLY_LISTED', 'MX_CHECKED', 'DOMAIN_VALID', 'PROVIDER_VERIFIED'] as const;

/**
 * Founder discovery. Filtering happens in SQL; ranking by match score happens in memory
 * because the score lives in the per-user Match table (fine at this dataset size; at scale
 * this becomes a materialised per-user ranking — see methodology doc).
 */
export async function listFounders(userId: string, q: z.infer<typeof founderQuery>) {
  const startup: Prisma.StartupWhereInput = { AND: [] };
  const and = startup.AND as Prisma.StartupWhereInput[];
  if (q.industry.length) and.push({ OR: q.industry.map((v) => ({ industry: { contains: v, mode: 'insensitive' as const } })) });
  if (q.stage.length) and.push({ stage: { in: q.stage } });
  if (q.location.length) and.push({ OR: q.location.map((v) => ({ headquarters: { contains: v, mode: 'insensitive' as const } })) });

  const where: Prisma.FounderWhereInput = {
    AND: [
      visibleFounders(userId),
      { startup },
      q.q
        ? {
            OR: [
              { name: { contains: q.q, mode: 'insensitive' } },
              { designation: { contains: q.q, mode: 'insensitive' } },
              { startup: { name: { contains: q.q, mode: 'insensitive' } } },
              { startup: { description: { contains: q.q, mode: 'insensitive' } } },
            ],
          }
        : {},
      q.contact === 'available' ? { contacts: { some: { status: { in: [...CONTACTABLE] } } } } : {},
      q.contact === 'none' ? { contacts: { none: { status: { in: [...CONTACTABLE] } } } } : {},
      q.recentDays ? { createdAt: { gte: new Date(Date.now() - q.recentDays * 86400000) } } : {},
    ],
  };

  const founders = await prisma.founder.findMany({
    where,
    include: {
      startup: { select: { id: true, slug: true, name: true, industry: true, stage: true, headquarters: true, description: true, website: true } },
      contacts: { select: { status: true } },
      matches: { where: { userId }, select: { score: true, dismissed: true, explanation: true } },
      saved: { where: { userId }, select: { id: true } },
      outreach: { where: { userId }, select: { id: true, status: true } },
    },
  });

  let rows = founders.map((f) => {
    const m = f.matches[0];
    const best = bestStatus(f.contacts.map((c) => c.status));
    return {
      id: f.id,
      name: f.name,
      designation: f.designation,
      createdAt: f.createdAt,
      startup: f.startup,
      score: m?.score ?? null,
      dismissed: m?.dismissed ?? false,
      headline: (m?.explanation as { headline?: string } | undefined)?.headline ?? null,
      contactStatus: best,
      contactAvailable: (CONTACTABLE as readonly string[]).includes(best),
      saved: f.saved.length > 0,
      outreach: f.outreach[0] ?? null,
    };
  });
  if (!q.includeDismissed) rows = rows.filter((r) => !r.dismissed);
  if (q.minScore !== undefined) rows = rows.filter((r) => (r.score ?? 0) >= q.minScore!);
  rows.sort((a, b) =>
    q.sort === 'name' ? a.name.localeCompare(b.name) : q.sort === 'recent' ? +b.createdAt - +a.createdAt : (b.score ?? -1) - (a.score ?? -1) || a.name.localeCompare(b.name),
  );
  const total = rows.length;
  return {
    items: rows.slice((q.page - 1) * q.pageSize, q.page * q.pageSize),
    total,
    page: q.page,
    pageSize: q.pageSize,
    pages: Math.max(1, Math.ceil(total / q.pageSize)),
  };
}

const RANK = ['NOT_FOUND', 'UNVERIFIED', 'SYNTAX_VALID', 'DOMAIN_VALID', 'MX_CHECKED', 'PUBLICLY_LISTED', 'PROVIDER_VERIFIED'];
function bestStatus(statuses: string[]): string {
  return statuses.reduce((best, s) => (RANK.indexOf(s) > RANK.indexOf(best) ? s : best), 'NOT_FOUND');
}

export async function getFounder(userId: string, founderId: string) {
  const f = await founderRepo.getVisible(userId, founderId);
  const [match, saved, outreach, drafts, colleagues] = await Promise.all([
    prisma.match.findUnique({ where: { userId_founderId: { userId, founderId } } }),
    prisma.savedFounder.findUnique({ where: { userId_founderId: { userId, founderId } } }),
    prisma.outreach.findUnique({ where: { userId_founderId: { userId, founderId } } }),
    prisma.emailDraft.findMany({ where: { userId, founderId }, orderBy: { updatedAt: 'desc' }, select: { id: true, subject: true, status: true, updatedAt: true } }),
    prisma.founder.findMany({ where: { startupId: f.startupId, id: { not: f.id } }, select: { id: true, name: true, designation: true } }),
  ]);
  return {
    ...f,
    contacts: f.contacts.map((c) => ({ ...c, statusInfo: CONTACT_STATUS_INFO[c.status] })),
    mailProvider: mailProviderOf(f.startup.mxHosts),
    match,
    saved: Boolean(saved),
    outreach,
    drafts,
    colleagues,
  };
}

export async function saveFounder(userId: string, founderId: string) {
  await founderRepo.getVisible(userId, founderId);
  await prisma.savedFounder.upsert({ where: { userId_founderId: { userId, founderId } }, update: {}, create: { userId, founderId } });
  await logOutreachEvent(userId, founderId, { type: 'SAVED', message: 'Saved founder', advanceTo: 'SAVED' });
  return { saved: true };
}

export async function unsaveFounder(userId: string, founderId: string) {
  await prisma.savedFounder.deleteMany({ where: { userId, founderId } });
  return { saved: false };
}

export async function listSaved(userId: string) {
  const rows = await prisma.savedFounder.findMany({
    where: { userId, founder: visibleFounders(userId) },
    orderBy: { createdAt: 'desc' },
    include: {
      founder: {
        include: {
          startup: true,
          matches: { where: { userId }, select: { score: true, explanation: true } },
          outreach: { where: { userId }, select: { id: true, status: true } },
          drafts: { where: { userId }, select: { id: true, status: true }, orderBy: { updatedAt: 'desc' }, take: 1 },
        },
      },
    },
  });
  return rows.map((r) => ({
    savedAt: r.createdAt,
    founder: {
      id: r.founder.id,
      name: r.founder.name,
      designation: r.founder.designation,
      startup: { id: r.founder.startup.id, name: r.founder.startup.name, industry: r.founder.startup.industry, headquarters: r.founder.startup.headquarters, stage: r.founder.startup.stage },
      score: r.founder.matches[0]?.score ?? null,
      headline: (r.founder.matches[0]?.explanation as { headline?: string } | undefined)?.headline ?? null,
      outreach: r.founder.outreach[0] ?? null,
      latestDraft: r.founder.drafts[0] ?? null,
    },
  }));
}
