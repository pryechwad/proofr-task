# Proofr Outreach

**Cold emails founders actually want to read.**

Proofr Outreach helps students and early-career engineers reach founders of Indian startups. You upload your resume and the app ranks founders from its own startup database, explains each match with facts, and drafts a short, honest email. You review and approve the draft, test-send it to your own inbox, and track every conversation in a simple pipeline.

**Proofr Assist**, an optional AI assistant on Groq's free tier, suggests resume improvements right after upload and rewrites drafts in your chosen tone. The server fact-checks everything it writes.

**Live:** [proofr-task.vercel.app](https://proofr-task.vercel.app) (frontend on Vercel, API and Postgres on Render's free plan; the first request after a quiet period can take 30–60 s while the API wakes up).

I built it for the **Proofr founding full-stack internship assignment**. Mapped (mpped.com) was used only as a public workflow reference. No code, data or design was copied.

> **Safety by design.** The server only allows test emails to the signed-in user's own address (or an admin allowlist). The app cannot email a founder; the API returns `403` for any other recipient.

![Landing page](docs/screenshots/landing.png)

---

## Contents

- [Product tour](#product-tour)
- [Screenshots](#screenshots)
- [Features](#features)
- [How matching works](#how-matching-works)
- [Honest email generation](#honest-email-generation)
- [Proofr Assist (optional AI)](#proofr-assist-optional-ai)
- [The startup and founder database](#the-startup-and-founder-database)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Run it locally](#run-it-locally)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [Tests](#tests)
- [API reference](#api-reference)
- [Data model](#data-model)
- [Security](#security)
- [Mobile and installable app](#mobile-and-installable-app)
- [Deployment](#deployment)
- [Limitations and next steps](#limitations-and-next-steps)
- [Docs](#docs)

---

## Product tour

The landing page plays an 80-second recording of the real app in use: sign up, resume upload, profile review, matches, founder profile, email draft, approval, test send and the dashboard. The camera zooms into each step.

▶ [Watch the product tour](client/public/tour/product-tour.webm) (`client/public/tour/product-tour.webm`)

## Screenshots

| Dashboard | Matches |
|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Matches](docs/screenshots/matches.png) |

| Founder profile with match explanation | Email workspace |
|---|---|
| ![Founder profile](docs/screenshots/founder.png) | ![Email workspace](docs/screenshots/email.png) |

| Proofr Assist: resume suggestions | Proofr Assist: rewrite in the email editor |
|---|---|
| ![Proofr Assist resume suggestions](docs/screenshots/assist-resume.png) | ![Proofr Assist in the email editor](docs/screenshots/assist-email.png) |

| Startup database | Analytics |
|---|---|
| ![Startups](docs/screenshots/startups.png) | ![Analytics](docs/screenshots/analytics.png) |

<p align="center"><img src="docs/screenshots/mobile.png" width="300" alt="Mobile app view with bottom tab bar" /></p>

---

## Features

| Area | What it does |
|---|---|
| **Auth** | Register, login and logout. Passwords are hashed with bcrypt and the session JWT lives in an **HTTP-only cookie**. Protected routes, forgot/reset password, change password and delete account. |
| **Onboarding** | Six steps: welcome → PDF/DOCX upload → "Resume uploaded successfully" + "here's what we read" + Proofr Assist suggestions → editable profile review → career preferences → done. |
| **Resume parsing** | Uses `pdf-parse` / `mammoth` plus a rule-based section parser. Extracts name, email, phone, location, education, experience (title, company, dates), normalised skills, projects, achievements and interests. It warns when a section is missing and **never invents data**. |
| **Startup database** | 45 curated Indian startups and 102 founders, each record with a source URL and live verification. Search, filters, sort, pagination, detail pages, CSV export, and CSV import (private to the importer) with duplicate detection. |
| **Founder discovery** | Filter by industry, stage, location, minimum match score, contact availability and recently added. Save a founder, mark one not relevant, add to outreach, or generate an email. |
| **Matching** | A transparent weighted model (TF-IDF + rules) across 7 signals. Every reason, shared fact, outreach angle and "missing information" note comes from real data. |
| **Email workspace** | Drafts are built only from shared facts. Regenerate (new wording, same facts), **Rewrite with Proofr Assist (AI, fact-checked server-side)**, edit, save, preview, copy, approve, then **test-send** (via Brevo or SMTP, or a free Ethereal sandbox). |
| **Proofr Assist (AI)** | Optional. Resume suggestions (what stands out, how to make it stronger, roles to target, matching sectors, a headline you can apply) and draft rewrites in four tones. Server-side fact checks, undo, re-approval, and clear wait-time messages on rate limits. |
| **Outreach pipeline** | 9 statuses, notes, follow-up dates and a full timeline per founder. List and board views, search, filter and sort. |
| **Dashboard** | Live outreach funnel, metric cards with small charts, 6-month activity chart, a fit-profile radar for your best match, an industry breakdown of strong matches, a next-steps checklist, follow-ups and recent activity. |
| **Analytics** | Aggregated on the backend: KPIs, status distribution, match-score distribution and monthly activity. Every chart has a table view. |
| **Mobile** | App-style layout with a bottom tab bar and a "More" sheet. Installable as a home-screen app (web manifest). |

## How matching works

Each founder gets a 0–100 score from seven weighted signals:

| Signal | Weight | What it compares |
|---|---|---|
| Skills overlap | 30 | Your normalised skills vs. the startup's stack and the founder's expertise (68 skill families with aliases) |
| Experience relevance | 15 | TF-IDF similarity between your roles and the startup's domain |
| Industry alignment | 15 | Your preferred industries vs. the startup's industry |
| Project relevance | 15 | Your projects vs. the problems the startup works on |
| Role compatibility | 10 | Your target roles vs. what the stack suggests they need |
| Stage & location | 10 | Your preferred stages and cities |
| Education | 5 | Shared colleges with the founder |

The explanation is built from the same data as the score. Example: "You both studied at IIT Roorkee", or "Your skills in Go, Kubernetes and React overlap with Razorpay's stack". If something is unknown, the app says so ("previous employers are not in our database") instead of guessing.

## Honest email generation

The base generator is deterministic, with no LLM and no API key needed:

1. It builds a facts object: your shared education, companies, skills, top project and most recent role, plus the founder's company description.
2. It fills short, varied templates from those facts only.
3. The workspace shows "Facts this draft is built from", so you can check every claim.

Nothing is invented: no fake achievements, mutual connections or flattery about funding rounds.

## Proofr Assist (optional AI)

When `GROQ_API_KEY` is set (Groq's free tier, open-weight model `openai/gpt-oss-120b` by default), two features switch on. Without the key, the UI hides them and everything else works the same.

**1. Rewrite with Proofr Assist** (email editor, with tones: natural, concise, warm, confident)

- Re-phrases the template draft using **only the same facts object**.
- The server checks every rewrite before saving it (`server/src/utils/grounding.ts`). It rejects:
  - any name, acronym, number, link or email address that isn't in the facts;
  - inflated words the facts don't use ("graduate", "led", "senior", "founded", …);
  - a project credited to a job when they are separate facts ("at Flipkart I built PayLens").
- On a rejection the model gets one corrective retry. If it fails again, the draft is left unchanged and the user is told why.
- A rewrite resets approval, can be undone from the toast, and is logged in the founder's timeline.

**2. Resume suggestions** (right after upload, and under Profile → Resume suggestions)

- *What stands out*, *Make your resume stronger*, *Roles to target*, *Sectors in our database that fit you*, and a suggested headline you can apply.
- Statements about the user are checked against the resume text, and any that can't be traced back to it are dropped. Sectors are limited to the ones in the database.

![Proofr Assist resume suggestions](docs/screenshots/assist-resume.png)

**Limits:** 30 requests an hour per user. When the user's hourly limit or Groq's free-tier limit is hit, the user sees a clear message with the wait time ("Proofr Assist is handling a lot of requests right now. Please try again in 23 seconds."). The assistant never sends email.

## The startup and founder database

- **45 Indian startups and 102 founders** across fintech, developer tools, SaaS, AI, HR/career tech, edtech, consumer, mobility, EV and spacetech (`server/prisma/data/startups.ts`).
- Every record links to the company's own website as its source.
- `npm run verify:data` re-checks every record live and respects `robots.txt`:
  - **Website reachable:** 42/45
  - **MX records found:** 45/45 (41 on Google Workspace, 2 on Microsoft, 2 behind a security gateway)
  - **Founder name found on the company's own site:** 45/102, with the evidence URL stored
- **Contact addresses** are pattern candidates (`first@`, `first.last@`) on the verified domain, checked for syntax, domain and MX. The app **never claims a mailbox exists**: status stops at "MX checked" until a real verification provider confirms it.

Full results: [docs/verification-report.md](docs/verification-report.md).

---

## Tech stack

**Client**
- React 19, Vite, TypeScript
- Tailwind CSS v4, shadcn/ui-style components on Radix primitives, Geist font
- TanStack Query, React Router, React Hook Form + Zod
- Recharts, Lucide icons

**Server**
- Node.js, Express 5, TypeScript
- Zod validation, JWT + bcrypt, Multer (uploads), Nodemailer
- helmet, rate limiting, request logging

**Database:** PostgreSQL with Prisma (migrations and seed)

**AI (optional):** Groq API, free tier, open-weight `openai/gpt-oss-120b` via the OpenAI-compatible endpoint. Plain `fetch`, no SDK.

No Docker and no Python services. The core product needs no API keys. Proofr Assist is optional (`GROQ_API_KEY`, free tier).

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React app<br/>TanStack Query]
  end
  subgraph API[Express API]
    R[Routes + Zod validators] --> C[Controllers]
    C --> S[Services<br/>resume parser · matching · email generator<br/>Proofr Assist · contact checks · mailer · analytics]
    S --> RP[Repositories<br/>every query scoped by userId]
  end
  UI -- "/api, HTTP-only cookie" --> R
  RP --> DB[(PostgreSQL<br/>Prisma)]
  S -- test send only --> M[Brevo / SMTP / Ethereal sandbox]
  S -- optional, fact-checked --> G[Groq API<br/>Proofr Assist]
  V[verify-data script] -- website, robots.txt, DNS/MX --> DB
```

- **Layered server:** routes → controllers → services → repositories. Business logic lives in services, and data access goes through repositories that always filter by the signed-in user.
- **Analytics** are computed in the database (counts, `groupBy`, a raw SQL `date_trunc` for monthly activity), not in the browser.
- **The client** never computes scores. It shows what the API returns.

## Project structure

```
client/                   React app
  public/tour/            product-tour video + poster
  src/
    components/           UI primitives, filters, profile editor, landing film,
                          ResumeInsights (Proofr Assist suggestions)
    layouts/AppShell.tsx  sidebar, breadcrumb, mobile tab bar
    pages/                Landing, Auth, Onboarding, Overview, Startups, Founders,
                          Matches, Saved, EmailWorkspace, Pipeline, Analytics, Profile, Settings
    services/api.ts       fetch wrapper
    context/ hooks/ types/ utils/
server/
  prisma/                 schema.prisma, migrations/, seed.ts, data/startups.ts
  scripts/verify-data.ts  live website / robots / MX / founder-evidence checks
  src/
    config/ routes/ controllers/ services/ repositories/ middleware/ validators/ utils/
    services/ai.ts        Proofr Assist: email rewrite + resume suggestions (Groq)
    utils/grounding.ts    fact checks for AI output (unknown terms, inflated words, merged claims)
  tests/unit/             parser, matching, email honesty, CSV, contact checks, AI fact checks
  tests/integration/      full API flow on a real Postgres test database
docs/                     methodology, research, verification report, sample resumes, sample CSV, screenshots
```

---

## Run it locally

**Prerequisites:** Node 20+ and PostgreSQL 14+. A local install works, or any hosted Postgres (Neon, Supabase, Render); you just need a connection string.

```bash
# 1. Install dependencies for both apps
npm run install:all

# 2. Configure the API
cp server/.env.example server/.env
#    set DATABASE_URL and JWT_SECRET (any long random string). SMTP is optional.
#    Optional: GROQ_API_KEY (free at console.groq.com) to turn on Proofr Assist.

# 3. Create tables and load the startup dataset
npm run db:migrate
npm run db:seed
npm run verify:data      # optional: live website/robots/DNS/MX checks, about 2 minutes

# 4. Start both apps (two terminals)
npm run dev:server       # API  → http://localhost:4000
npm run dev:client       # Web  → http://localhost:5180  (proxies /api to :4000)
```

Open http://localhost:5180, create an account and upload the fictional sample resume from [docs/sample-resumes/](docs/sample-resumes/) (PDF and DOCX versions).

**Test emails:** without SMTP settings, test sends go to an [Ethereal](https://ethereal.email) sandbox and the app links to the message. For real delivery to your own inbox, set the `SMTP_*` variables (for example a Gmail app password or the Brevo free tier).

## Environment variables

`server/.env` (see `server/.env.example`):

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | Long random string used to sign session tokens |
| `CLIENT_URL` | yes | Frontend origin, for CORS and password-reset links (`http://localhost:5180` locally) |
| `PORT` | no | API port, default `4000` |
| `NODE_ENV` | no | `development` or `production` (production sets `Secure; SameSite=None` cookies) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | no | Real SMTP for test sends and reset emails |
| `GROQ_API_KEY` | no | Turns on Proofr Assist (email rewrite + resume suggestions). Leave empty to turn it off |
| `AI_MODEL` | no | Model override (default `openai/gpt-oss-120b`) |
| `AI_BASE_URL` | no | Any OpenAI-compatible endpoint instead of Groq (default `https://api.groq.com/openai/v1`) |
| `BREVO_API_KEY` | no | Send via Brevo's HTTPS API instead of SMTP (hosts that block SMTP, e.g. Render free); needs `SMTP_FROM` |
| `TRUST_PROXY` | no | Proxy hops in front of the API (`2` for Vercel → Render) |
| `USE_ETHEREAL_FALLBACK` | no | `true` sends test mails to an Ethereal sandbox when SMTP is not set |
| `TEST_EMAIL_ALLOWLIST` | no | Extra comma-separated addresses that test sends may go to |
| `DATABASE_URL_TEST` | no | Database for the integration tests (defaults to `.../proofr_test`) |

`client/.env` (optional, see `client/.env.example`):

| Variable | Description |
|---|---|
| `VITE_API_URL` | API base URL when the client is hosted separately. Leave empty locally (the Vite proxy handles `/api`). |

Real `.env` files are git-ignored. Only the `.env.example` templates are committed.

## Scripts

Run from the repository root:

| Command | What it does |
|---|---|
| `npm run install:all` | Install server and client dependencies |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Load the curated startups and founders (idempotent) |
| `npm run verify:data` | Live-verify websites, robots.txt, MX and founder evidence; writes `docs/verification-report.md` |
| `npm run dev:server` | Start the API in watch mode |
| `npm run dev:client` | Start the Vite dev server |
| `npm run build` | Build the server and the client |
| `npm test` | Unit tests |
| `npm run test:integration` | API integration tests on a real Postgres test database |

## Tests

```bash
npm test                    # 28 unit tests
npm run test:integration    # 7 integration tests
```

- **Unit tests:** resume parsing, skill normalisation, the matching model, email honesty (drafts contain only facts that exist), CSV parsing and formula-injection escaping, contact verification statuses, and the AI fact checks (invented names, numbers, links, inflated words like "graduate" or "led", and a project credited to a job).
- **Integration tests:** auth and cookie flags, validation errors, the full profile → match → draft → approve → test-send restriction → outreach → analytics flow, **cross-user data isolation**, private CSV import with duplicate detection, and rejection of bad uploads.

The UI flow was also checked in a real browser (Microsoft Edge via Playwright) with both the PDF and DOCX resumes, at desktop and mobile widths. In a full run every API call returned 2xx except the expected `401` from the session check before login.

## API reference

All routes are under `/api`. Everything except health and auth requires the session cookie.

| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Session management |
| POST | `/auth/forgot-password`, `/auth/reset-password` | Password reset |
| GET | `/auth/me` | Current user |
| POST / DELETE | `/users/me/password`, `/users/me` | Change password, delete account |
| GET / PUT | `/profile` | Read or update the profile |
| PUT | `/profile/preferences` | Career preferences |
| POST | `/profile/onboarding-step` | Save onboarding progress |
| POST | `/resume` | Upload and parse a PDF/DOCX resume |
| POST | `/resume/insights` | Proofr Assist suggestions for the uploaded resume (30/hour) |
| GET | `/startups`, `/startups/:id`, `/startups/facets`, `/startups/sources` | Browse the database |
| GET | `/startups/export`, `/import/template` | CSV export and import template |
| POST | `/import/startups` | Private CSV import with duplicate detection |
| DELETE | `/startups/:id` | Delete one of your imported startups |
| GET | `/founders`, `/founders/:id`, `/founders/contact-statuses` | Founder discovery |
| POST / DELETE | `/founders/:id/dismiss` | Mark or unmark a founder as not relevant |
| GET / PUT / DELETE | `/saved-founders`, `/saved-founders/:id` | Saved founders |
| GET | `/matches`, `/matches/weights` | Ranked matches and the scoring model |
| POST | `/matches/recompute` | Recompute matches after a profile change |
| GET / POST | `/emails`, `/emails/config` | List or create drafts; mail transport status |
| GET / PUT / DELETE | `/emails/:id` | Read, edit or delete a draft |
| POST | `/emails/:id/regenerate`, `/emails/:id/approve`, `/emails/:id/test-send` | Draft actions |
| POST | `/emails/:id/ai-rewrite` | Proofr Assist rewrite, body `{ tone: natural \| concise \| warm \| confident }` (30/hour) |
| GET / POST | `/outreach` | Pipeline list, add a founder |
| GET / PATCH / DELETE | `/outreach/:id` | Read, update status/follow-up, remove |
| POST | `/outreach/:id/notes` | Add a note to the timeline |
| GET | `/analytics/overview` | Dashboard and analytics aggregates |

## Data model

16 Prisma models (see [server/prisma/schema.prisma](server/prisma/schema.prisma)):

- **User and profile:** `User`, `UserProfile`, `Education`, `Experience`, `Skill`, `Project`, `UserPreference`
- **Database:** `DataSource`, `Startup` (with website/MX verification fields and an optional `ownerId` for private imports), `Founder` (education, previous companies, expertise, evidence URL), `FounderContact` (method, status, source)
- **Workflow:** `Match` (score, per-signal breakdown, explanation), `SavedFounder`, `EmailDraft` (facts used, approval and test-send state), `Outreach`, `OutreachActivity` (timeline)

## Security

- Passwords are hashed with bcrypt; sessions are JWTs in HTTP-only cookies.
- Every request body and query is validated with Zod; bodies are sanitised.
- Repositories scope every query by `userId`. Another user's data returns `404`, and integration tests cover this.
- Test sends are restricted on the **server** to the user's own email (or the allowlist).
- Uploads are limited by type and size; bad files are rejected with a clear error.
- helmet headers, CORS limited to the client origin, and rate limits on auth and upload routes.
- CSV export escapes spreadsheet formula injection.
- **AI safety:** the Groq key stays on the server. AI output is fact-checked before it is saved, any rewrite needs fresh approval, and Proofr Assist is rate-limited per user (30 requests an hour). It can't send email.
- **Privacy note:** when Proofr Assist is used, the resume text (for suggestions) or the draft's facts (for rewrites) are sent to Groq to generate the answer. Nothing is sent when the key isn't set.

## Mobile and installable app

- Below the desktop breakpoint, the sidebar becomes a bottom tab bar (Home, Matches, Emails, Pipeline, More) and a bottom sheet with every page.
- A web app manifest, app icons and mobile meta tags let you add it to the home screen, where it opens full-screen like a native app.
- Every page was checked at 390px width with no horizontal overflow.

## Deployment

- **Frontend:** Vercel (`client/`)
- **Backend + database:** Render free plan. API at `https://proofr-outreach.onrender.com/api`, plus a free Render Postgres.

**How they connect.** `client/vercel.json` forwards every `/api/*` request from the Vercel site to the Render API, so the browser only ever talks to the Vercel domain. The HTTP-only session cookie is first-party, so it works on Safari and mobile, and no CORS setup is needed. `VITE_API_URL` stays unset.

**Backend (Render)** comes from [`render.yaml`](render.yaml):

- root `server/`, build `npm ci --include=dev && npm run build`
- start: `prisma migrate deploy`, then the seed (upserts only: 45 startups, 102 founders), then the server
- env:
  - `NODE_ENV=production` and a generated `JWT_SECRET`
  - `CLIENT_URL` = the Vercel URL (used for password-reset links)
  - `TRUST_PROXY=2` (Vercel edge + Render load balancer)
  - `GROQ_API_KEY` to turn on Proofr Assist (optional)
- **Email:** Render's free plan blocks outbound SMTP, so test sends go through **Brevo's HTTPS API**. Set `BREVO_API_KEY` (free: 300 emails a day) and `SMTP_FROM` (a sender verified in Brevo). Without them, sending fails within about 10 s with a clear message, and the draft can still be copied. Test sends only ever go to your own account email, never to founders.

**Frontend (Vercel):** import the repo, set **Root Directory = `client`**, deploy. The framework (Vite), build command and rewrites come from `client/vercel.json`. If the backend runs under another hostname, change it there.

Free-plan limits: the API sleeps after 15 minutes idle (the first request then takes about 30–60 s), and the free Postgres expires after 30 days unless it is upgraded or moved (any Postgres URL works, e.g. Supabase or Neon).

## Limitations and next steps

- **Mailboxes are not confirmed.** Contact addresses are pattern candidates with MX checks. Confirming a mailbox needs an authorised verification provider, which costs money.
- **The database is hand-curated.** The 45 startups are enough to demo matching; scaling means adding sources (with permission) and refreshing data on a schedule.
- **Parsing is rule-based**, so it works best on typical one- or two-page resumes. Unusual layouts may need more manual edits on the review screen.
- **No real delivery tracking.** Opens and replies are not tracked; statuses after "Test sent" are set by the user.
- **AI fact checks are rules, not proof.** They catch invented names, numbers, links, inflated titles and a project credited to a job, but not every subtle rewording. That's why every AI draft goes back to the user for approval.
- **Free-tier AI limits.** Groq's free tier allows about 8,000 tokens a minute, so heavy use shows a "try again in N seconds" message. The tones sound similar more often than they should.

Next steps:
- "Why now" signals (hiring, launches, funding)
- Warm paths through shared colleges and employers across the whole team
- A quality gate before sending
- A follow-up assistant that stops on reply
- Learning signal weights from reply rates

## Docs

- [Methodology](docs/METHODOLOGY.md): approach, data sourcing, email-finding method and cost per 1,000 founders, matching, tools, stack, costs, limitations, and beyond the product. A `.docx` copy is included for Google Docs.
- [Product research](docs/RESEARCH.md): notes on the reference workflow
- [Verification report](docs/verification-report.md): live check results for every startup
- [Submission notes](docs/SUBMISSION-NOTES.md): short answers for the form
- [Sample CSV](docs/sample-import.csv) and [sample resumes](docs/sample-resumes/)
