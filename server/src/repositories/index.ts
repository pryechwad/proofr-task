/**
 * Repositories: every query that touches user-owned data goes through a helper that takes
 * the userId, so data isolation is enforced in one place rather than per route.
 */
import type { OutreachStatus, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { notFound } from '../utils/errors.js';

/** Curated (shared) startups + the user's own private CSV imports. */
export const visibleStartups = (userId: string): Prisma.StartupWhereInput => ({ OR: [{ ownerId: null }, { ownerId: userId }] });
export const visibleFounders = (userId: string): Prisma.FounderWhereInput => ({ startup: visibleStartups(userId) });

export const profileRepo = {
  getFull: (userId: string) =>
    prisma.userProfile.findUnique({
      where: { userId },
      include: {
        education: true,
        experiences: { orderBy: { id: 'asc' } },
        skills: { orderBy: { name: 'asc' } },
        projects: true,
      },
    }),
};

export const founderRepo = {
  async getVisible(userId: string, founderId: string) {
    const f = await prisma.founder.findFirst({
      where: { id: founderId, ...visibleFounders(userId) },
      include: { startup: true, contacts: { orderBy: { createdAt: 'asc' } } },
    });
    if (!f) throw notFound('Founder');
    return f;
  },
  allVisibleWithStartup: (userId: string) => prisma.founder.findMany({ where: visibleFounders(userId), include: { startup: true } }),
};

export const draftRepo = {
  async getOwned(userId: string, id: string) {
    const d = await prisma.emailDraft.findFirst({ where: { id, userId }, include: { founder: { include: { startup: true } } } });
    if (!d) throw notFound('Draft');
    return d;
  },
};

export const outreachRepo = {
  async getOwned(userId: string, id: string) {
    const o = await prisma.outreach.findFirst({
      where: { id, userId },
      include: { founder: { include: { startup: true } }, activities: { orderBy: { createdAt: 'desc' } } },
    });
    if (!o) throw notFound('Outreach record');
    return o;
  },
};

/** Pipeline order for the automatic, forward-only status moves (manual moves can go anywhere). */
const AUTO_ORDER: OutreachStatus[] = ['DISCOVERED', 'SAVED', 'DRAFT', 'APPROVED', 'TEST_SENT'];

/**
 * Record an event on the founder's outreach record, optionally advancing its status.
 * Automatic advances only move forward through the early stages and never override a
 * status the user set manually (CONTACTED, REPLIED, FOLLOW_UP, CLOSED).
 */
export async function logOutreachEvent(
  userId: string,
  founderId: string,
  e: { type: string; message: string; advanceTo?: OutreachStatus; createIfMissing?: boolean },
) {
  let o = await prisma.outreach.findUnique({ where: { userId_founderId: { userId, founderId } } });
  if (!o) {
    if (!e.createIfMissing) return null;
    o = await prisma.outreach.create({ data: { userId, founderId, status: e.advanceTo ?? 'DISCOVERED' } });
    await prisma.outreachActivity.create({ data: { outreachId: o.id, userId, type: 'CREATED', message: 'Added to outreach pipeline', toStatus: o.status } });
    if (e.type === 'CREATED') return o;
  }
  let toStatus: OutreachStatus | undefined;
  if (e.advanceTo) {
    const cur = AUTO_ORDER.indexOf(o.status);
    const next = AUTO_ORDER.indexOf(e.advanceTo);
    if (cur !== -1 && next > cur) toStatus = e.advanceTo;
  }
  await prisma.$transaction([
    prisma.outreach.update({ where: { id: o.id }, data: { lastActivityAt: new Date(), ...(toStatus ? { status: toStatus } : {}) } }),
    prisma.outreachActivity.create({
      data: { outreachId: o.id, userId, type: e.type, message: e.message, fromStatus: toStatus ? o.status : null, toStatus: toStatus ?? null },
    }),
  ]);
  return o;
}
