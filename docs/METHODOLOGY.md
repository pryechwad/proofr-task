# Proofr Outreach: methodology

*A cold-emailing tool for reaching founders of Indian startups. Everything below separates **built and verified** from **proposed**.*

---

## 1. Approach

**The problem as I understood it.** Someone who wants to join an Indian startup has three hard problems. They don't know which founders to contact. They can't explain quickly why they are relevant. And cold emails fail when they are generic or, worse, untrue. Mapped solves this for US banking recruiting with a database of bankers, a "connection" signal and drafted emails. The brief asks for the same loop for Indian startups, on a database I build myself, at near-zero cost, without contacting real founders.

**What I built.** A working full-stack product covering the whole loop:

resume → editable profile → my own startup and founder database (live-verified) → explainable ranking → founder profile → honest draft → edit / approve → test send to self → pipeline with timeline → analytics.

**How I went from a minimal brief to a product.**

1. **Read the reference publicly.** I read the Mapped landing page (no sign-up). It has no product video, so I worked from its step mock-ups and FAQ. Backdoor AI's site no longer resolves, so I claim nothing about it.
2. **Wrote down the non-negotiables first.** No fabricated data, no paid APIs, no emails to founders, and every claim traceable to a fact. These became design rules, and then code rules (see §4).
3. **Chose depth over breadth.** I used a small, real, source-attributed dataset with a reproducible verification script, rather than thousands of scraped rows I couldn't stand behind.
4. **Built the core first, then polished.** The core is the data model, the matching engine and the email generator. Then I tested it end to end: 21 unit tests, 7 API integration tests on real Postgres, and a scripted browser walkthrough of the full journey at desktop and mobile widths.

## 2. Data sourcing

**What's in the database:** **45 Indian startups and 102 founders** across fintech, developer tools, SaaS, AI, HR/career tech, edtech, consumer, mobility, EV and spacetech.

**How companies were chosen.** The test was "would I want to work there as an early engineer?" That means product- and engineering-led companies founded or headquartered in India, with a public website. I spread them across stages (bootstrapped → public) and sectors so ranking has real variance. Career and hiring companies (apna, Unstop, Scaler, Darwinbox, Leena AI) are included because they sit close to Proofr's own space.

**Where the data came from.**

- **Company facts** (name, website, one-line description, industry, HQ, founding year, coarse stage): public information, with the company's own website as the source URL on every record.
- **Founder names and roles:** public information such as company sites and press coverage.
- **Founder background** (education, previous employers): filled **only where widely reported**, otherwise left empty. Empty fields appear in the UI as "not in our database", so the matching engine never assumes anything.
- **Funding amounts are deliberately not stored.** They change often and are easy to get wrong. The record keeps only a checkable descriptor such as "Bootstrapped", "Venture-funded (YC alumnus)" or "Listed on NSE/BSE".

**Verification, which actually ran (`npm run verify:data`, results in `docs/verification-report.md`).** For every startup, the script:

- fetches `robots.txt` and requests only allowed paths (`/`, `/about`, `/about-us`, `/team`, `/company`) with a polite user agent, one request at a time and a 10 s timeout;
- records whether the site is reachable and its page title;
- searches the fetched pages for each founder's name and stores the URL where it was found as **evidence**;
- resolves DNS A and MX records for the domain;
- stamps `lastVerifiedAt` on every record.

**Results (7 Dec 2026):**

| Check | Result | Notes |
|---|---|---|
| Website reachable | **42/45** | Freshworks, Meesho and Zetwerk refused automated requests. Recorded as "blocked or unreachable", not as wrong. |
| Domain publishes MX | **45/45** | 41 on Google Workspace, 2 on Microsoft 365, 2 behind security gateways |
| Founder name found on the company's own pages | **45/102** | The rest are not contradicted. Many sites render team pages in JavaScript or have none. |

**Scraping and terms.** No LinkedIn, Crunchbase or other ToS-restricted source was scraped. Users can add data through a **CSV import**. Imported rows are private to the importer, so one user's data never pollutes another's. They are de-duplicated by domain and by name against everything the user can see, and attributed to a "CSV import" source.

## 3. Email-finding method

### How founder emails are found

Free and implemented:

1. **Public sources first.** Use the address the founder or company publishes (site, blog, press kit, a GitHub commit email the person made public). Store it as `PUBLICLY_LISTED` with the source URL. The CSV import accepts `founder_email` for this.
2. **Pattern candidates.** On the company's verified domain, generate likely addresses in order of how common they are at Indian startups: `first@`, `first.last@`, `firstlast@`, `flast@`, `firstl@`. The app stores the top two per founder and **labels them as candidates, never as the founder's address**.

Proposed for production:

3. **Learn each company's pattern.** One publicly listed address at a domain (say `kunal@`) reveals the pattern for every founder there, which raises candidate precision sharply.
4. **Paid fallback** through a commercial finder API, only for founders still unresolved after steps 1–3.

### How we check they work

| Status | Check | State |
|---|---|---|
| `SYNTAX_VALID` | RFC-style format check | Implemented |
| `DOMAIN_VALID` | Domain resolves | Implemented |
| `MX_CHECKED` | Domain publishes MX, so it can receive mail. **The mailbox itself is not confirmed.** | Implemented, ran on all 45 domains |
| `PUBLICLY_LISTED` | Published by the person or company (source linked) | Implemented (CSV / manual) |
| `PROVIDER_VERIFIED` | Mailbox confirmed by an authorised verification provider | **Proposed**, not implemented |

**What I deliberately did not do:** SMTP RCPT-TO probing from my machine. Port 25 is blocked on most consumer connections, the probes look like abuse, and catch-all domains make results unreliable. I also never sent a verification email to a founder. In production, mailbox checks would run either through a paid verifier or from a dedicated server with port 25 open, a warmed IP, and a catch-all probe first (try a random address; if that is accepted, mark the domain catch-all and don't trust its acceptances). Because 41/45 domains are on Google Workspace, the catch-all and greylisting behaviour of one provider dominates, which makes calibration simpler.

### Cost per 1,000 founders

Assumptions, stated plainly: about 2 candidates per founder; founder names already in the database; the free path dominates. Vendor prices change, so the paid tier is a **formula with an illustrative unit price**, not a quote.

| Step | Free path (what I ran) | Paid path |
|---|---|---|
| Name and role discovery | Manual curation from public sources. About 1–2 min per founder at my pace for this sample, so **~17–33 hours per 1,000** of human time | Same, or a licensed data provider |
| Candidate generation | ₹0 (code) | ₹0 |
| Syntax + DNS + MX checks | ₹0. 1,000 DNS lookups take seconds and are cached per domain | ₹0 |
| Mailbox verification | Not done (see above) | **≈ 2,000 × V**, where V is the verifier's per-check price. With an *illustrative* V of $0.004, that is about $8 per 1,000 founders |
| Finder API for unresolved founders | — | **≈ U × F**, where U is the number unresolved and F the per-lookup price. With an *illustrative* 30% unresolved and F = $0.03, about $9 |
| **Total** | **₹0 cash + ~17–33 h curation** | **Roughly $15–25 per 1,000 under these assumptions**, plus curation time |

Cash is not the main lever. **Curation time** dominates, so the roadmap automates discovery from consented and permitted sources (§9).

## 4. Matching and personalisation

### How people are matched and ranked

Every visible founder gets a transparent score. Each signal is a number from 0 to 1, the weights sum to 100, and the weights are configurable in `DEFAULT_WEIGHTS`:

| Signal | Weight | How it is computed |
|---|---:|---|
| Skills overlap | 30 | Exact overlap after **normalising** ~70 skill families with aliases (`node`/`express` → `node.js`, `k8s` → `kubernetes`), against the startup's stack, tags and the founder's expertise. Three or more shared skills score in full. |
| Experience relevance | 15 | **Shared employer with the founder scores in full.** Otherwise, TF-IDF cosine between the user's roles and the startup's description, tags and stack (IDF fitted on the startup corpus). |
| Education | 5 | Same institution as the founder. "IIT Bombay" matches "Indian Institute of Technology Bombay", but two *different* IITs never match. |
| Industry alignment | 15 | Preferred industries and stated interests against the startup's industry and tags |
| Project relevance | 15 | TF-IDF similarity between each project and the startup, plus tech overlap |
| Role compatibility | 10 | Preferred role families (engineering, data, product, design, growth, hardware, ops) against the startup's stack signals |
| Stage & location | 10 | Stated stage and location preferences (`Remote` always fits) |

If a preference is missing, the signal takes a neutral value and the UI says what to add. Explanations are generated **from the same facts that produced the score**: shared skills, education, companies, industry overlap, relevant experience and projects, a "potential contribution" line, an "outreach angle", and a list of **missing information**. If the data doesn't support a sentence, the sentence isn't written.

**Sanity check on the real data.** For the sample profile (IIT Roorkee, ex-Flipkart intern, React/Node/Go/Postgres, interested in fintech and dev tools), the top matches are the two Razorpay founders (shared IIT Roorkee, payments stack) and the Postman and LambdaTest founders (stack overlap). The aerospace founders land at the bottom. That is what a person would pick.

### How each email stays true and personal

- The generator receives a **facts object**: the user's confirmed profile, the founder and startup record, and the match explanation. It fills slots for opening, why-them, background, value and ask **only from those facts**. With no shared school or employer, there is no "fellow alum" line.
- The facts used are **stored with the draft and shown beside the editor**, so the user can see exactly what is being claimed.
- **Regenerate** rotates phrasing variants and never changes the facts. The ask adapts to the user's purpose (internship, full-time, advice).
- Editing an approved draft drops it back to *Draft*, so approval always covers the final text.
- Unit tests assert that a profile with no overlap produces **no** claims of common ground.

I deliberately chose **templates over an LLM for v1**. They are free, instant, deterministic and can't hallucinate. The trade-off is less varied prose (see §8).

## 5. Tools and AI used

- **AI coding tool:** Claude Code (Anthropic, Claude Opus 5.5) was my pair programmer for scaffolding, implementation, tests and debugging. I set the architecture, data rules, scoring model and honesty constraints, and reviewed and tested the output.
- **AI inside the product:** none at runtime. Matching uses a hand-written TF-IDF plus rule model in TypeScript, emails use deterministic templates, and parsing uses rules. **No API keys are needed.**
- **Free and open-source tools:** pdf-parse and mammoth (resume text), Node `dns` (MX checks), Nodemailer with an **Ethereal** sandbox (free test inbox when no SMTP is configured), Prisma, PostgreSQL, Recharts, Radix UI, Tailwind, and Playwright-core with the system Edge browser for UI verification.

## 6. Tech stack and architecture

```
React (Vite, TS) ──/api (cookie session)──▶ Express 5 (TS)
  TanStack Query                              routes → controllers → services → repositories → Prisma → PostgreSQL
  RHF + Zod forms                             middleware: helmet, CORS, rate limits, Zod validation, sanitisation, auth, errors
  Recharts                                    services: resumeParser, matching (TF-IDF), emailGenerator, contactVerification, mailer
                                              scripts:  seed.ts (dataset), verify-data.ts (robots/website/MX/evidence)
```

- **Data model (16 tables):** User, UserProfile, Education, Experience, Skill, Project, UserPreference, Startup, Founder, FounderContact, DataSource, Match, SavedFounder, EmailDraft, Outreach and OutreachActivity. It has foreign keys, cascades, unique constraints (`userId+founderId` on per-user tables) and indexes on filter columns.
- **Isolation:** every per-user query goes through repository helpers that take the `userId`. Shared curated records have `ownerId = null`, and CSV imports belong to their importer. Integration tests confirm user B gets 404 on user A's drafts and outreach.
- **Security:** bcrypt (cost 12), JWT in an **HTTP-only, SameSite** cookie (`Secure` in production), rate limits on auth and test sends, upload type, size and magic-byte checks, CSV formula-injection escaping, and no stack traces leaked.
- **The test-send restriction lives on the server.** The recipient must equal the account email or appear in `TEST_EMAIL_ALLOWLIST`, otherwise the server returns 403.
- **Why this stack:** one language end to end. Postgres gives relational integrity and array columns for tags and skills. Prisma gives typed queries and migrations. Express keeps the API simple to host anywhere. There is no Docker and no Python, per the brief.

## 7. Costs

| | Today | At scale (illustrative) |
|---|---|---|
| Runtime AI | ₹0 (no LLM) | Optional small open model for phrasing; still no per-token API |
| Hosting | ₹0 on free tiers (a Vercel/Netlify static frontend, a free Node web service, free Postgres such as Neon or Supabase) | A small paid API instance plus managed Postgres, roughly tens of dollars a month for thousands of users |
| Email (test sends) | ₹0 (Ethereal, or the user's own SMTP) | Production sends go **from the user's own Gmail/Outlook via OAuth**, so there is no sending infrastructure cost and deliverability stays tied to the user |
| Data | ₹0 cash + curation time | ≈ $15–25 per 1,000 founders for paid mailbox verification and finding (§3) |
| Matching compute | Milliseconds per user for 102 founders, in memory | Precompute per-user rankings on profile change; pgvector or full-text search when the corpus reaches ~100k |

## 8. Limitations and trade-offs

- **Small dataset (45 startups / 102 founders), on purpose.** Quality and provenance over volume. Founder backgrounds are sparse where I wasn't confident, so education and employer signals fire less often than they would with richer data.
- **Founder evidence is partial:** 45/102 names were confirmed on company pages. The rest are unconfirmed by the script, not disproven.
- **Email candidates are not confirmed mailboxes.** We stop at MX-checked and say so everywhere. No `PROVIDER_VERIFIED` integration exists yet.
- **Resume parsing is rule-based.** It works well on conventional text resumes (PDF and DOCX tested) and will miss parts of unusual layouts. Scanned or image PDFs are not supported (no OCR). The review step exists so users can fix this.
- **Templates are less varied than an LLM** (3 phrasing variants per slot). I chose correctness and zero cost over fluency.
- **No real sending to founders and no reply detection.** *Contacted* and *Replied* are set by the user, so analytics never claim delivery, opens or replies.
- **Founder ranking sorts in memory.** That is fine at this size; it needs precomputed rankings at scale.
- **Not yet deployed.** It runs locally with clear setup steps, and deployment steps are in the README.
- **Cut for time:** email verification on signup (test sends go to the account email, not a *verified* one), LinkedIn-style profile links for founders (no reliable public source without scraping), and dark mode.

## 9. Beyond the product

**What I'd add to the reference workflow**

1. **Why-now signals.** Hiring pages, recent launches and funding announcements, from permitted sources. The best cold email is timely, and "you just launched X" beats "we both like fintech".
2. **Warm paths before cold emails.** Detect shared colleges and employers across the whole team, not just founders, and suggest the warmest first contact.
3. **An email quality score before sending.** Length, specificity (how many facts are used), a clear ask, and no claims outside the facts object. Block sending below a threshold.
4. **Follow-up assistant.** Nudge at 4–7 days with a short, different-angle follow-up. Stop automatically on reply (Gmail API thread watch).
5. **Learning from outcomes.** Use reply rates by signal to re-weight the model per user cohort: explainable scoring now, learned weights later.

**How I'd engineer it to scale**

- **Data:** a source registry with freshness SLAs, and re-verify on a schedule. Each fact carries `{value, source, observedAt, confidence}`, the matching engine uses confidence, and the UI shows provenance.
- **Matching:** precomputed per-user top-K on profile change in a job queue, Postgres full-text plus pgvector embeddings from a small open model, and the current rule model kept as the explainable layer on top.
- **Sending:** user OAuth to Gmail/Outlook with per-email confirmation, sending windows, daily caps and unsubscribe handling. Comply with the DPDP Act: honour opt-outs and make it easy for founders to remove their data.
- **Reliability:** idempotent jobs, an audit log (the activity table already does this), and per-user rate limits.

**Where I'd take it as product owner**

Proofr already has a community of job seekers and a hiring-side relationship with startups. That makes this tool **two-sided**. Founders could opt in to say "we're hiring for X, open to cold emails about Y". Opted-in founders get prioritised, better-matched outreach, and candidates get higher reply rates. The metric I'd own is **reply rate per sent email**, not emails sent. It aligns the tool with both sides and punishes spam.
