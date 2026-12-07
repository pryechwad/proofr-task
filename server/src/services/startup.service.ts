import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { visibleStartups } from '../repositories/index.js';
import { notFound, badRequest } from '../utils/errors.js';
import { parseCsv, toCsv } from '../utils/csv.js';
import { domainOf, slugify, uniq } from '../utils/text.js';
import type { startupQuery } from '../validators/index.js';
import { candidateEmails, checkDomain, statusFor } from './contactVerification.js';
import { recomputeMatches } from './match.service.js';

const anyContains = (field: 'headquarters' | 'industry', values: string[]): Prisma.StartupWhereInput[] =>
  values.map((v) => ({ [field]: { contains: v, mode: 'insensitive' } }));

export function buildStartupWhere(userId: string, q: Pick<z.infer<typeof startupQuery>, 'q' | 'industry' | 'stage' | 'location'>): Prisma.StartupWhereInput {
  const and: Prisma.StartupWhereInput[] = [visibleStartups(userId)];
  if (q.q) {
    and.push({
      OR: [
        { name: { contains: q.q, mode: 'insensitive' } },
        { description: { contains: q.q, mode: 'insensitive' } },
        { tags: { has: q.q.toLowerCase() } },
        { techKeywords: { has: q.q.toLowerCase() } },
        { founders: { some: { name: { contains: q.q, mode: 'insensitive' } } } },
      ],
    });
  }
  if (q.industry.length) and.push({ OR: anyContains('industry', q.industry) });
  if (q.stage.length) and.push({ stage: { in: q.stage } });
  if (q.location.length) and.push({ OR: anyContains('headquarters', q.location) });
  return { AND: and };
}

export async function listStartups(userId: string, q: z.infer<typeof startupQuery>) {
  const where = buildStartupWhere(userId, q);
  const orderBy: Prisma.StartupOrderByWithRelationInput =
    q.sort === 'founded_desc' ? { foundedYear: 'desc' } : q.sort === 'founded_asc' ? { foundedYear: 'asc' } : q.sort === 'recent' ? { createdAt: 'desc' } : { name: 'asc' };
  const [total, items] = await Promise.all([
    prisma.startup.count({ where }),
    prisma.startup.findMany({
      where,
      orderBy,
      skip: (q.page - 1) * q.pageSize,
      take: q.pageSize,
      include: { founders: { select: { id: true, name: true, designation: true } }, source: { select: { name: true } } },
    }),
  ]);
  return { items, total, page: q.page, pageSize: q.pageSize, pages: Math.max(1, Math.ceil(total / q.pageSize)) };
}

export async function facets(userId: string) {
  const rows = await prisma.startup.findMany({ where: visibleStartups(userId), select: { industry: true, stage: true, headquarters: true } });
  const cities = rows.flatMap((r) => r.headquarters.split(/&|,/).map((c) => c.trim())).filter(Boolean);
  const count = (xs: string[]) =>
    Object.entries(xs.reduce<Record<string, number>>((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {}))
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
  return { industries: count(rows.map((r) => r.industry)), stages: count(rows.map((r) => r.stage)), locations: count(cities) };
}

export async function getStartup(userId: string, idOrSlug: string) {
  const s = await prisma.startup.findFirst({
    where: { AND: [visibleStartups(userId), { OR: [{ id: idOrSlug }, { slug: idOrSlug }] }] },
    include: {
      source: true,
      founders: {
        include: { contacts: true, matches: { where: { userId }, select: { score: true, dismissed: true } } },
        orderBy: { name: 'asc' },
      },
    },
  });
  if (!s) throw notFound('Startup');
  return s;
}

const EXPORT_COLUMNS = ['name', 'website', 'description', 'industry', 'tags', 'tech_keywords', 'headquarters', 'founded_year', 'stage', 'size', 'funding', 'founders', 'source_url', 'last_verified_at', 'website_status', 'mx_status'];

export async function exportCsv(userId: string, q: z.infer<typeof startupQuery>) {
  const rows = await prisma.startup.findMany({ where: buildStartupWhere(userId, q), orderBy: { name: 'asc' }, include: { founders: true } });
  return toCsv(
    rows.map((s) => ({
      name: s.name,
      website: s.website,
      description: s.description,
      industry: s.industry,
      tags: s.tags,
      tech_keywords: s.techKeywords,
      headquarters: s.headquarters,
      founded_year: s.foundedYear,
      stage: s.stage,
      size: s.sizeRange,
      funding: s.fundingInfo,
      founders: s.founders.map((f) => `${f.name} (${f.designation})`),
      source_url: s.sourceUrl,
      last_verified_at: s.lastVerifiedAt?.toISOString() ?? '',
      website_status: s.websiteStatus,
      mx_status: s.mxStatus,
    })),
    EXPORT_COLUMNS,
  );
}

export const IMPORT_TEMPLATE = toCsv(
  [
    {
      name: 'Example Labs',
      website: 'https://example.com',
      description: 'What the company does, in one sentence.',
      industry: 'SaaS',
      headquarters: 'Bengaluru',
      founded_year: 2021,
      stage: 'Early stage',
      tags: 'saas; b2b',
      tech_keywords: 'react; node.js',
      source_url: 'https://example.com/about',
      founder_name: 'Jane Doe',
      founder_title: 'Co-founder & CEO',
      founder_email: '',
    },
  ],
  ['name', 'website', 'description', 'industry', 'headquarters', 'founded_year', 'stage', 'tags', 'tech_keywords', 'source_url', 'founder_name', 'founder_title', 'founder_email'],
);

const STAGES = ['Bootstrapped', 'Early stage', 'Growth', 'Late stage', 'Public', 'Acquired'];
const splitList = (v: string | undefined) => uniq((v ?? '').split(/[;|]/).map((s) => s.trim().toLowerCase()).filter(Boolean));

/**
 * Import startups from CSV as the user's PRIVATE records (ownerId = user), so one user's
 * import never pollutes another user's database. One row per founder; rows for the same
 * company are merged. Duplicates are detected by domain and by name against everything the
 * user can already see.
 */
export async function importCsv(userId: string, csvText: string) {
  const rows = parseCsv(csvText);
  if (!rows.length) throw badRequest('The CSV is empty or has no data rows');
  if (rows.length > 2000) throw badRequest('Import at most 2,000 rows at a time');
  const required = ['name', 'website'];
  const missingCols = required.filter((c) => !(c in rows[0]));
  if (missingCols.length) throw badRequest(`Missing required column(s): ${missingCols.join(', ')}`);

  const visible = await prisma.startup.findMany({ where: visibleStartups(userId), select: { domain: true, name: true, ownerId: true, id: true } });
  const byDomain = new Map(visible.map((s) => [s.domain, s]));
  const byName = new Map(visible.map((s) => [slugify(s.name), s]));

  const source = await prisma.dataSource.upsert({
    where: { name: 'CSV import' },
    update: {},
    create: { name: 'CSV import', kind: 'CSV_IMPORT', description: 'Records uploaded by a user via CSV; private to that user.' },
  });

  const report = { created: 0, foundersAdded: 0, duplicates: [] as { row: number; name: string; reason: string }[], errors: [] as { row: number; message: string }[] };
  const createdInRun = new Map<string, string>(); // domain -> startupId

  for (const [i, r] of rows.entries()) {
    const rowNo = i + 2;
    const name = r.name?.trim();
    const website = r.website?.trim();
    if (!name || !website) {
      report.errors.push({ row: rowNo, message: 'name and website are required' });
      continue;
    }
    const domain = domainOf(website);
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
      report.errors.push({ row: rowNo, message: `invalid website "${website}"` });
      continue;
    }
    let startupId = createdInRun.get(domain);
    if (!startupId) {
      const dup = byDomain.get(domain) ?? byName.get(slugify(name));
      if (dup) {
        report.duplicates.push({ row: rowNo, name, reason: dup.domain === domain ? `same domain as existing "${dup.name}"` : `same name as existing "${dup.name}"` });
        continue;
      }
      const year = Number(r.founded_year);
      const stage = STAGES.find((s) => s.toLowerCase() === (r.stage ?? '').toLowerCase()) ?? 'Early stage';
      const s = await prisma.startup.create({
        data: {
          slug: `${slugify(name)}-${Math.random().toString(36).slice(2, 7)}`,
          name,
          website: website.startsWith('http') ? website : `https://${website}`,
          domain,
          description: r.description || '',
          industry: r.industry || 'Other',
          tags: splitList(r.tags),
          techKeywords: splitList(r.tech_keywords),
          headquarters: r.headquarters || 'India',
          foundedYear: Number.isFinite(year) && year > 1900 ? year : null,
          stage,
          sizeRange: r.size || '',
          fundingInfo: r.funding || '',
          isSample: false,
          sourceUrl: r.source_url || website,
          sourceId: source.id,
          ownerId: userId,
        },
      });
      startupId = s.id;
      createdInRun.set(domain, s.id);
      report.created++;
    }
    if (r.founder_name) {
      const founder = await prisma.founder.upsert({
        where: { startupId_name: { startupId, name: r.founder_name } },
        update: {},
        create: { startupId, name: r.founder_name, designation: r.founder_title || 'Founder', sourceUrl: r.source_url || website },
      });
      report.foundersAdded++;
      const dc = await checkDomain(domain);
      const listed = r.founder_email?.trim().toLowerCase();
      const emails = listed ? [listed] : candidateEmails(founder.name, domain).slice(0, 2);
      for (const email of emails) {
        const status = listed ? 'PUBLICLY_LISTED' : statusFor(email, dc);
        await prisma.founderContact.upsert({
          where: { founderId_email: { founderId: founder.id, email } },
          update: {},
          create: {
            founderId: founder.id,
            email,
            method: listed ? 'PUBLIC_SOURCE' : 'PATTERN_CANDIDATE',
            status,
            sourceUrl: listed ? r.source_url || null : null,
            evidence: listed ? 'Provided in CSV import (user-attributed source)' : `Pattern candidate; ${dc.mxHosts.length ? `MX: ${dc.mxHosts[0]}` : 'no MX found'}`,
            checkedAt: new Date(),
          },
        });
      }
    }
  }
  if (report.created || report.foundersAdded) await recomputeMatches(userId);
  return report;
}

export async function deleteOwnStartup(userId: string, id: string) {
  const r = await prisma.startup.deleteMany({ where: { id, ownerId: userId } });
  if (!r.count) throw notFound('Imported startup');
}
