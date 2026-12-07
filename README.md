# Proofr Outreach

A cold-emailing tool for people who want to work at Indian startups. Upload a resume, get a ranked list of founders from a self-built database of Indian startups with a **transparent, fact-based reason for every match**, write an honest personalised email, test-send it to yourself, and track what happens next.

Built for the Proofr founding full-stack internship assignment. Mapped (mpped.com) was used only as a public workflow reference. Nothing was copied.

> **Safety by design:** the server only lets test emails go to the signed-in user's own address (or an admin allowlist). The tool cannot email a founder.

## What works (end to end, verified)

| Step | What happens |
|---|---|
| Auth | Register / login / logout, bcrypt hashing, JWT in an **HTTP-only cookie**, protected routes, forgot/reset password, change password, delete account |
| Onboarding | 6 steps: welcome → PDF/DOCX upload → "what we read" → editable review → career preferences → done |
| Resume parsing | `pdf-parse` / `mammoth` + rule-based section parser: name, email, phone, location, education, experience (title/company/dates), skills (normalised), projects, achievements, interests. Warns when a section is missing and never invents data |
| Startup database | 45 curated Indian startups, 102 founders, source URL per record, **live-verified** (website reachable 42/45, MX 45/45, founder name found on company's own site 45/102). Search, filters, sort, pagination, detail pages, CSV export, CSV import (private to the importer) with duplicate detection |
| Founder discovery | Filters: industry, stage, location, minimum match, contact availability, recently added; save, mark not relevant, add to outreach, generate email |
| Matching | Weighted, explainable TF-IDF + rule model (skills 30, experience 15, education 5, industry 15, projects 15, role 10, stage & location 10). Each reason, shared fact, outreach angle and "missing information" line comes from data |
| Emails | Deterministic generator built only from shared facts; regenerate (new phrasing, same facts), edit, save, preview, copy, approve, **test send** (SMTP, or a free Ethereal sandbox inbox when no SMTP is set) |
| Outreach CRM | 9 statuses, notes, follow-up dates, timeline of every event, list + board views, search/filter/sort, delete with confirmation |
| Analytics | Backend aggregation only: KPIs, status distribution, match-score distribution, monthly activity, recent activity, upcoming follow-ups |

## Tech stack

- **Client:** React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui-style components on Radix primitives, TanStack Query, React Router, React Hook Form + Zod, Recharts, Lucide
- **Server:** Node.js, Express 5, TypeScript, Zod validation, JWT + bcrypt, Multer, Nodemailer, helmet, rate limiting, request logging
- **Database:** PostgreSQL + Prisma (migrations + seed)
- **No paid APIs, no API keys, no Docker, no Python services.**

```
client/   React app (pages, components, hooks, services, context, types, utils)
server/   Express API (config, routes, controllers, services, repositories, middleware, validators, utils)
server/prisma/   schema.prisma, migrations/, seed.ts, data/startups.ts (the curated dataset)
server/scripts/  verify-data.ts (live website/robots/MX/founder-evidence checks)
docs/     methodology, research notes, verification report, sample resumes, sample CSV
```

## Run it locally

Prerequisites: Node 20+ and a PostgreSQL 14+ database (a local install, or a free hosted Postgres such as Neon or Supabase; any connection string works).

```bash
# 1. Install
npm run install:all

# 2. Configure the API
cp server/.env.example server/.env
#   set DATABASE_URL and JWT_SECRET (any long random string). SMTP is optional.

# 3. Create tables, load the startup dataset, run the live verification pass
npm run db:migrate
npm run db:seed
npm run verify:data      # optional: fetches each company site (robots.txt respected) + DNS/MX; ~2 min

# 4. Start (two terminals)
npm run dev:server       # http://localhost:4000
npm run dev:client       # http://localhost:5180  (proxies /api → :4000)
```

Try it with the fictional sample resume in [docs/sample-resumes/](docs/sample-resumes/).

**Test emails:** with no SMTP settings, test sends go to an [Ethereal](https://ethereal.email) sandbox and the app shows a link to view the message. To get real delivery to your own inbox, set `SMTP_HOST/PORT/USER/PASS` (for example a Gmail app password or the Brevo free tier).

### Tests

```bash
npm test                    # 21 unit tests: parser, matching, email honesty, CSV, contact checks
npm run test:integration    # 7 API tests on a real Postgres test DB (DATABASE_URL_TEST, default .../proofr_test)
```

The integration suite covers auth, cookie flags, validation, the full profile → match → draft → approve → test-send-restriction → outreach → analytics flow, **cross-user data isolation**, private CSV import with duplicate detection, and rejection of bad uploads.

## Deploying (not deployed yet)

Any Node host plus any Postgres works. For example:
- **API** on Render, Railway or Fly as a Node web service: build `npm install && npm run build`, start `npx prisma migrate deploy && npm start`, root `server/`. Set `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL=https://<your-frontend>`, `NODE_ENV=production`.
- **Client** on Vercel or Netlify: root `client/`, build `npm run build`, output `dist`, env `VITE_API_URL=https://<your-api>`. Add an SPA rewrite to `/index.html`.
- In production the session cookie is `Secure; SameSite=None`, so cross-site frontend and API work over HTTPS.

## Docs

- [Methodology](docs/METHODOLOGY.md): approach, data sourcing, email-finding method and cost per 1,000, matching, stack, costs, limitations, roadmap
- [Product research](docs/RESEARCH.md): reference workflow analysis
- [Verification report](docs/verification-report.md): live check results for every startup
- [Submission notes](docs/SUBMISSION-NOTES.md): short answers for the form
