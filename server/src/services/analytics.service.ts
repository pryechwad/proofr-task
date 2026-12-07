import { prisma } from '../lib/prisma.js';
import { visibleFounders, visibleStartups } from '../repositories/index.js';
import { STATUS_LABEL } from './outreach.service.js';

/** All numbers come from live aggregation queries — nothing is hardcoded. */
export async function overview(userId: string) {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [startups, founders, matches, strongMatches, saved, drafts, approved, testSent, outreachTotal, statusGroups, scores, recent, monthly, followUps, contactable] =
    await Promise.all([
      prisma.startup.count({ where: visibleStartups(userId) }),
      prisma.founder.count({ where: visibleFounders(userId) }),
      prisma.match.count({ where: { userId, dismissed: false } }),
      prisma.match.count({ where: { userId, dismissed: false, score: { gte: 50 } } }),
      prisma.savedFounder.count({ where: { userId } }),
      prisma.emailDraft.count({ where: { userId } }),
      prisma.emailDraft.count({ where: { userId, status: { in: ['APPROVED', 'TEST_SENT'] } } }),
      prisma.outreachActivity.count({ where: { userId, type: 'TEST_SENT' } }),
      prisma.outreach.count({ where: { userId } }),
      prisma.outreach.groupBy({ by: ['status'], where: { userId }, _count: { _all: true } }),
      prisma.match.findMany({ where: { userId, dismissed: false }, select: { score: true } }),
      prisma.outreachActivity.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 12,
        include: { outreach: { select: { id: true, founder: { select: { id: true, name: true, startup: { select: { name: true } } } } } } },
      }),
      prisma.$queryRaw<{ month: Date; type: string; n: bigint }[]>`
        SELECT date_trunc('month', "createdAt") AS month, "type", COUNT(*)::bigint AS n
        FROM "OutreachActivity"
        WHERE "userId" = ${userId} AND "createdAt" >= ${sixMonthsAgo}
        GROUP BY 1, 2 ORDER BY 1`,
      prisma.outreach.findMany({
        where: { userId, followUpAt: { not: null }, status: { notIn: ['CLOSED'] } },
        orderBy: { followUpAt: 'asc' },
        take: 5,
        include: { founder: { select: { id: true, name: true, startup: { select: { name: true } } } } },
      }),
      prisma.founder.count({ where: { ...visibleFounders(userId), contacts: { some: { status: { in: ['MX_CHECKED', 'PUBLICLY_LISTED', 'DOMAIN_VALID'] } } } } }),
    ]);

  const buckets = [
    { range: '0–19', min: 0, max: 19 },
    { range: '20–39', min: 20, max: 39 },
    { range: '40–59', min: 40, max: 59 },
    { range: '60–79', min: 60, max: 79 },
    { range: '80–100', min: 80, max: 100 },
  ].map((b) => ({ range: b.range, count: scores.filter((s) => s.score >= b.min && s.score <= b.max).length }));

  const months: { month: string; key: string; outreach: number; drafts: number; testSends: number; statusChanges: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsAgo);
    d.setMonth(d.getMonth() + i);
    months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, month: d.toLocaleString('en-US', { month: 'short' }), outreach: 0, drafts: 0, testSends: 0, statusChanges: 0 });
  }
  for (const r of monthly) {
    const d = new Date(r.month);
    const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
    if (!m) continue;
    const n = Number(r.n);
    if (r.type === 'CREATED') m.outreach += n;
    else if (r.type === 'DRAFT_SAVED') m.drafts += n;
    else if (r.type === 'TEST_SENT') m.testSends += n;
    else if (r.type === 'STATUS_CHANGE') m.statusChanges += n;
  }

  const byStatus = Object.fromEntries(statusGroups.map((g) => [g.status, g._count._all]));
  const avgScore = scores.length ? Math.round(scores.reduce((a, s) => a + s.score, 0) / scores.length) : null;
  return {
    totals: { startups, founders, matches, strongMatches, saved, drafts, approved, testSent, outreach: outreachTotal, contactable, avgScore },
    statusDistribution: Object.entries(STATUS_LABEL).map(([status, label]) => ({ status, label, count: byStatus[status] ?? 0 })),
    matchDistribution: buckets,
    monthly: months.map(({ key: _k, ...m }) => m),
    recentActivity: recent.map((a) => ({ id: a.id, type: a.type, message: a.message, createdAt: a.createdAt, outreachId: a.outreach.id, founder: a.outreach.founder })),
    upcomingFollowUps: followUps.map((o) => ({ id: o.id, followUpAt: o.followUpAt, status: o.status, founder: o.founder })),
  };
}
