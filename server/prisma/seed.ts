/**
 * Seeds the curated Indian startup sample. Idempotent: re-running updates records in place.
 * Founder email CANDIDATES are generated from name + company domain and stored as UNVERIFIED;
 * `npm run verify:data` then runs the real DNS/MX/website checks and upgrades statuses.
 */
import { PrismaClient } from '@prisma/client';
import { STARTUPS } from './data/startups.js';
import { candidateEmails } from '../src/services/contactVerification.js';
import { domainOf, slugify } from '../src/utils/text.js';

const prisma = new PrismaClient();

async function main() {
  const official = await prisma.dataSource.upsert({
    where: { name: 'Company official websites' },
    update: {},
    create: {
      name: 'Company official websites',
      kind: 'OFFICIAL_SITE',
      description: "Each record's source URL is the company's own website; founder names are checked against the company's own pages by the verification script.",
    },
  });
  await prisma.dataSource.upsert({
    where: { name: 'Curated research (public information)' },
    update: {},
    create: {
      name: 'Curated research (public information)',
      kind: 'CURATED',
      description: 'Hand-curated from public information (company sites, press coverage). Background fields are filled only where widely reported.',
    },
  });

  let founders = 0;
  for (const s of STARTUPS) {
    const domain = domainOf(s.website);
    const slug = slugify(s.name);
    const data = {
      name: s.name,
      website: s.website,
      domain,
      description: s.description,
      industry: s.industry,
      tags: s.tags,
      techKeywords: s.techKeywords,
      headquarters: s.headquarters,
      foundedYear: s.foundedYear,
      stage: s.stage,
      sizeRange: s.sizeRange,
      fundingInfo: s.fundingInfo,
      isSample: true,
      sourceUrl: s.website,
      sourceId: official.id,
    };
    const startup = await prisma.startup.upsert({ where: { slug }, update: data, create: { slug, ...data } });
    for (const f of s.founders) {
      const fd = {
        designation: f.designation,
        education: f.education ?? [],
        previousCompanies: f.previousCompanies ?? [],
        expertise: f.expertise ?? [],
        sourceUrl: s.website,
      };
      const founder = await prisma.founder.upsert({
        where: { startupId_name: { startupId: startup.id, name: f.name } },
        update: fd,
        create: { startupId: startup.id, name: f.name, ...fd },
      });
      founders++;
      for (const email of candidateEmails(f.name, domain).slice(0, 2)) {
        await prisma.founderContact.upsert({
          where: { founderId_email: { founderId: founder.id, email } },
          update: {},
          create: { founderId: founder.id, email, method: 'PATTERN_CANDIDATE', status: 'UNVERIFIED', evidence: 'Pattern candidate (first@ / first.last@ on company domain) — not yet checked' },
        });
      }
    }
  }
  console.log(`Seeded ${STARTUPS.length} startups and ${founders} founders.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
