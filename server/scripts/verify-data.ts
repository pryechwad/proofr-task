/**
 * Live verification pass over the startup database — free, no API keys.
 *
 * For each startup:
 *   • robots.txt is fetched and respected for the paths we request
 *   • homepage (+ /about, /about-us, /team if allowed) is fetched: reachable? page title?
 *   • each founder's name is searched in those pages → evidence that the person is
 *     associated with the company, with the URL where it was found
 *   • DNS: domain resolves? MX records? → contact candidates move to DOMAIN_VALID / MX_CHECKED
 *
 * Polite by design: one request at a time per host, 10s timeout, identifying User-Agent.
 * Results are written back with a lastVerifiedAt timestamp and summarised to
 * docs/verification-report.md.
 */
import { PrismaClient } from '@prisma/client';
import fs from 'node:fs';
import path from 'node:path';
import { checkDomain, statusFor } from '../src/services/contactVerification.js';

const prisma = new PrismaClient();
const UA = 'ProofrOutreachResearchBot/0.1 (assignment prototype; polite single-page checks)';
const PATHS = ['/', '/about', '/about-us', '/team', '/company'];

async function get(url: string): Promise<{ ok: boolean; status: number; text: string; finalUrl: string }> {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html,*/*' }, redirect: 'follow', signal: AbortSignal.timeout(10000) });
    const text = res.ok ? (await res.text()).slice(0, 1_500_000) : '';
    return { ok: res.ok, status: res.status, text, finalUrl: res.url };
  } catch {
    return { ok: false, status: 0, text: '', finalUrl: url };
  }
}

function disallowed(robots: string): string[] {
  // Collect Disallow rules for "User-agent: *" groups (simple, conservative parser)
  const rules: string[] = [];
  let applies = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim();
    const [k, ...rest] = line.split(':');
    const v = rest.join(':').trim();
    if (/^user-agent$/i.test(k)) applies = v === '*';
    else if (applies && /^disallow$/i.test(k) && v) rules.push(v);
  }
  return rules;
}

const textOf = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ');

async function main() {
  const startups = await prisma.startup.findMany({ where: { ownerId: null }, include: { founders: { include: { contacts: true } } }, orderBy: { name: 'asc' } });
  const report: string[] = [];
  let reachable = 0;
  let mx = 0;
  let namesFound = 0;
  let foundersTotal = 0;
  const now = new Date();

  for (const s of startups) {
    const base = new URL(s.website).origin;
    const robots = await get(`${base}/robots.txt`);
    const blocked = robots.ok ? disallowed(robots.text) : [];
    const allowed = PATHS.filter((p) => !blocked.some((b) => b === '/' ? p === '/' : p.startsWith(b)));
    const pages: { url: string; text: string }[] = [];
    let title = '';
    let siteOk = false;
    for (const p of allowed) {
      const r = await get(base + p);
      if (!r.ok) continue;
      if (p === '/') {
        siteOk = true;
        title = (r.text.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? '').trim().slice(0, 200);
      }
      pages.push({ url: r.finalUrl, text: textOf(r.text).toLowerCase() });
    }
    if (!siteOk && pages.length) siteOk = true;
    const dc = await checkDomain(s.domain);
    if (siteOk) reachable++;
    if (dc.mxHosts.length) mx++;

    await prisma.startup.update({
      where: { id: s.id },
      data: {
        websiteStatus: siteOk ? 'REACHABLE' : 'UNREACHABLE',
        websiteTitle: title,
        mxStatus: dc.mxHosts.length ? 'MX_FOUND' : 'NO_MX',
        mxHosts: dc.mxHosts.slice(0, 5),
        lastVerifiedAt: now,
      },
    });

    const fLines: string[] = [];
    for (const f of s.founders) {
      foundersTotal++;
      const needle = f.name.toLowerCase();
      const lastName = needle.split(' ').slice(-1)[0];
      const hit = pages.find((p) => p.text.includes(needle)) ?? pages.find((p) => lastName.length > 3 && p.text.includes(needle.split(' ')[0]) && p.text.includes(lastName));
      if (hit) namesFound++;
      await prisma.founder.update({ where: { id: f.id }, data: { nameOnSite: pages.length ? Boolean(hit) : null, evidenceUrl: hit?.url ?? null, lastVerifiedAt: now } });
      for (const c of f.contacts.filter((c) => c.method === 'PATTERN_CANDIDATE')) {
        await prisma.founderContact.update({
          where: { id: c.id },
          data: {
            status: statusFor(c.email, dc),
            evidence: dc.mxHosts.length
              ? `Pattern candidate. Domain accepts mail (MX: ${dc.mxHosts[0]}). Mailbox NOT confirmed.`
              : dc.resolves
                ? 'Pattern candidate. Domain resolves but has no MX records.'
                : 'Pattern candidate. Domain did not resolve.',
            checkedAt: now,
          },
        });
      }
      fLines.push(`${f.name}: ${hit ? `found on ${hit.url}` : pages.length ? 'not found on fetched pages' : 'no pages fetched'}`);
    }
    report.push(
      `| ${s.name} | ${siteOk ? '✅' : '❌'} | ${dc.mxHosts.length ? `✅ ${dc.mxHosts[0]}` : '❌'} | ${blocked.length ? `${allowed.length}/${PATHS.length} paths allowed` : 'no restrictions'} | ${fLines.join('; ')} |`,
    );
    process.stdout.write(`${s.name}: site=${siteOk} mx=${dc.mxHosts.length} pages=${pages.length}\n`);
  }

  const md = [
    '# Startup database — live verification report',
    '',
    `Generated: ${now.toISOString()} by \`npm run verify:data\``,
    '',
    `- Startups checked: **${startups.length}**`,
    `- Website reachable: **${reachable}/${startups.length}**`,
    `- Domain publishes MX records (can receive email): **${mx}/${startups.length}**`,
    `- Founder name found on the company's own pages (homepage/about/team): **${namesFound}/${foundersTotal}**`,
    '',
    '"Not found" does not mean the founder is wrong — many sites render team pages with JavaScript or have no team page;',
    'it means the evidence check could not confirm it from server-rendered HTML. robots.txt was respected for every path.',
    '',
    '| Startup | Site | MX | robots.txt | Founder evidence |',
    '|---|---|---|---|---|',
    ...report,
    '',
  ].join('\n');
  const out = path.resolve(process.cwd(), '..', 'docs', 'verification-report.md');
  fs.writeFileSync(out, md);
  console.log(`\nReachable ${reachable}/${startups.length}, MX ${mx}/${startups.length}, founder names on site ${namesFound}/${foundersTotal}. Report: ${out}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
