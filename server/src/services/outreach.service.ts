import type { OutreachStatus, Prisma } from '@prisma/client';
import type { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { founderRepo, logOutreachEvent, outreachRepo } from '../repositories/index.js';
import type { outreachQuery, outreachUpdateSchema } from '../validators/index.js';

export const STATUS_LABEL: Record<OutreachStatus, string> = {
  DISCOVERED: 'Discovered',
  SAVED: 'Saved',
  DRAFT: 'Draft',
  APPROVED: 'Approved',
  TEST_SENT: 'Test sent',
  CONTACTED: 'Contacted',
  REPLIED: 'Replied',
  FOLLOW_UP: 'Follow-up required',
  CLOSED: 'Closed',
};

export async function listOutreach(userId: string, q: z.infer<typeof outreachQuery>) {
  const where: Prisma.OutreachWhereInput = {
    userId,
    ...(q.status.length ? { status: { in: q.status as OutreachStatus[] } } : {}),
    ...(q.q
      ? {
          OR: [
            { founder: { name: { contains: q.q, mode: 'insensitive' } } },
            { founder: { startup: { name: { contains: q.q, mode: 'insensitive' } } } },
            { notes: { contains: q.q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
  const orderBy: Prisma.OutreachOrderByWithRelationInput[] =
    q.sort === 'followup' ? [{ followUpAt: { sort: 'asc', nulls: 'last' } }] : q.sort === 'name' ? [{ founder: { name: 'asc' } }] : [{ lastActivityAt: 'desc' }];
  const [items, counts] = await Promise.all([
    prisma.outreach.findMany({
      where,
      orderBy,
      include: {
        founder: { select: { id: true, name: true, designation: true, startup: { select: { id: true, name: true, industry: true } }, matches: { where: { userId }, select: { score: true } } } },
        _count: { select: { activities: true } },
      },
    }),
    prisma.outreach.groupBy({ by: ['status'], where: { userId }, _count: { _all: true } }),
  ]);
  return {
    items: items.map(({ founder, ...o }) => ({ ...o, founder: { ...founder, score: founder.matches[0]?.score ?? null, matches: undefined } })),
    counts: Object.fromEntries(counts.map((c) => [c.status, c._count._all])),
  };
}

export async function addToOutreach(userId: string, founderId: string, notes?: string) {
  const f = await founderRepo.getVisible(userId, founderId);
  const existing = await prisma.outreach.findUnique({ where: { userId_founderId: { userId, founderId } } });
  if (existing) return { outreach: existing, created: false };
  const saved = await prisma.savedFounder.findUnique({ where: { userId_founderId: { userId, founderId } } });
  const latestDraft = await prisma.emailDraft.findFirst({ where: { userId, founderId }, orderBy: { updatedAt: 'desc' } });
  const status: OutreachStatus = latestDraft ? (latestDraft.status as OutreachStatus) : saved ? 'SAVED' : 'DISCOVERED';
  const o = await prisma.outreach.create({ data: { userId, founderId, status, notes: notes ?? '' } });
  await prisma.outreachActivity.create({ data: { outreachId: o.id, userId, type: 'CREATED', message: `Added ${f.name} (${f.startup.name}) to the pipeline`, toStatus: status } });
  return { outreach: o, created: true };
}

export async function updateOutreach(userId: string, id: string, data: z.infer<typeof outreachUpdateSchema>) {
  const o = await outreachRepo.getOwned(userId, id);
  const ops: Prisma.PrismaPromise<unknown>[] = [];
  const update: Prisma.OutreachUpdateInput = { lastActivityAt: new Date() };
  if (data.status && data.status !== o.status) {
    update.status = data.status;
    ops.push(
      prisma.outreachActivity.create({
        data: { outreachId: id, userId, type: 'STATUS_CHANGE', message: `Status changed from ${STATUS_LABEL[o.status]} to ${STATUS_LABEL[data.status]}`, fromStatus: o.status, toStatus: data.status },
      }),
    );
  }
  if (data.notes !== undefined && data.notes !== o.notes) {
    update.notes = data.notes;
    ops.push(prisma.outreachActivity.create({ data: { outreachId: id, userId, type: 'NOTE', message: 'Notes updated' } }));
  }
  if (data.followUpAt !== undefined) {
    const when = data.followUpAt ? new Date(data.followUpAt) : null;
    if ((when?.getTime() ?? null) !== (o.followUpAt?.getTime() ?? null)) {
      update.followUpAt = when;
      ops.push(
        prisma.outreachActivity.create({
          data: { outreachId: id, userId, type: 'FOLLOW_UP_SET', message: when ? `Follow-up set for ${when.toDateString()}` : 'Follow-up date cleared' },
        }),
      );
    }
  }
  await prisma.$transaction([prisma.outreach.update({ where: { id }, data: update }), ...ops]);
  return outreachRepo.getOwned(userId, id);
}

export async function addNote(userId: string, id: string, message: string) {
  const o = await outreachRepo.getOwned(userId, id);
  await logOutreachEvent(userId, o.founderId, { type: 'NOTE', message });
  return outreachRepo.getOwned(userId, id);
}

export async function deleteOutreach(userId: string, id: string) {
  await outreachRepo.getOwned(userId, id);
  await prisma.outreach.delete({ where: { id } });
}
