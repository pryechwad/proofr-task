# Proofr Outreach: methodology

*How I scoped, built and would grow a cold-outreach product for people who want to join Indian startups. I separate what is **built and verified** from what is **proposed** throughout.*

**Code:** github.com/pryechwad/proofr-task

## At a glance

| | |
|---|---|
| **The user** | A student or early-career engineer who wants to work at an Indian startup but has no warm network |
| **The job to be done** | "Tell me which founders to write to, why they would care about me, and help me write something true" |
| **What I shipped** | Resume → ranked founders with a fact-based reason for every match → honest draft → approve → test-send to yourself → pipeline → analytics |
| **Data** | 45 Indian startups and 102 founders, every record linked to its source and re-checked by a script (sites 42/45, MX 45/45, founder named on own site 45/102) |
| **Unit cost** | ₹0 cash on the free path; roughly $15–25 per 1,000 founders with paid verification (illustrative) |
| **Quality bar** | 21 unit tests, 7 API integration tests on real Postgres, scripted browser runs at desktop and mobile widths |
| **The metric I'd own** | Reply rate per sent email, not emails sent |

## 1. Approach

### The problem, from the user's side

I started from the person, not the feature list. Someone trying to join an early-stage Indian startup hits three walls:

1. **Who?** There is no clean list of founders who would actually care about *their* background.
2. **Why me?** They can't say in two lines why they are relevant, so emails come out generic.
3. **Trust.** Generic or exaggerated cold emails get ignored, and AI tools make it easy to send polished emails that claim things that aren't true.

Mapped solves a version of this for US banking recruiting: a database, a "connection" signal and drafted emails. The brief asked for the same loop for Indian startups, on a database I build myself, at near-zero cost, without contacting real founders.

### The insight I built around

**Founders don't ignore cold email. They ignore irrelevant cold email.** A founder reads "we both studied at IIT Roorkee and I've shipped Go services like the ones in your stack". They delete "I'm passionate about your mission". So the product is not "write more emails faster". It is **find real overlap, prove it, and say only that.** Every design decision follows from this:

- Matching must be **explainable**, because the explanation *is* the email.
- The email may only contain **facts the user confirmed**. No invention, ever.
- Sending must be **deliberate**: review, approve, test-send. No bulk blasting.

### How I scoped it

- **Non-negotiables first.** No fabricated data, no paid APIs, no emails to founders, every claim traceable. I wrote these down before any code and then enforced them in code (the test-send rule lives on the server, not in the UI).
- **Depth over breadth.** I used 45 well-sourced startups I can stand behind instead of thousands of scraped rows I can't. A small, trustworthy dataset demonstrates the loop; volume is a data-pipeline problem I can solve later (§9).
- **The whole loop, end to end.** A demo of one clever screen teaches nothing. I shipped every step from resume to pipeline so the product can be used, not just watched.
- **Core first, polish second.** Data model, matching engine and email generator came first, all tested. Then the experience: a live dashboard, an app-style mobile layout, and a landing page with a recorded tour of the real product.

### What I chose not to build (yet)

- **An LLM as the main writer.** Templates that cannot hallucinate are the base. AI is an optional layer on top that only re-phrases them and is fact-checked by the server (§4).
- **Real sending.** Out of scope by the brief, and the right call: trust comes before volume.
- **Scraping LinkedIn or Crunchbase.** It breaks their terms and makes the data legally fragile.

## 2. Data sourcing

**What's in the database:** **45 Indian startups and 102 founders** across fintech, developer tools, SaaS, AI, HR and career tech, edtech, consumer, mobility, EV and spacetech.

**How I chose companies.** My test was the user's test: *would an early engineer want to work there?* That means product- and engineering-led companies founded or headquartered in India, with a public website, spread across stages (bootstrapped to listed) and sectors so the ranking has real variance. I deliberately included career and hiring companies (apna, Unstop, Scaler, Darwinbox, Leena AI) because they sit next to Proofr's own market.

**Where the data comes from.**

- **Company facts** (name, website, one-line description, industry, HQ, founding year, coarse stage): public information, with the company's own website stored as the source on every record.
- **Founder names and roles:** public information such as company websites and press coverage.
- **Founder background** (education, previous employers): filled **only where widely reported**, otherwise left empty. Empty fields show in the product as "not in our database", so the matching engine never assumes anything.
- **Funding amounts are deliberately not stored.** They change often and are easy to get wrong. The record keeps a checkable descriptor such as "Bootstrapped", "Venture-funded" or "Listed on NSE/BSE".

**Verification that actually ran** (`npm run verify:data`, results in `docs/verification-report.md`). For every startup the script:

- reads `robots.txt` and fetches only allowed pages (`/`, `/about`, `/team`, …), one request at a time with a 10-second timeout;
- records whether the site is reachable, and its page title;
- searches those pages for each founder's name and stores the URL as **evidence**;
- resolves DNS and MX records for the domain;
- stamps `lastVerifiedAt` on the record.

**Results (7 December 2026):**

| Check | Result | Notes |
|---|---|---|
| Website reachable | **42/45** | Freshworks, Meesho and Zetwerk refused automated requests; recorded as "blocked", not as wrong |
| Domain accepts email (MX) | **45/45** | 41 on Google Workspace, 2 on Microsoft 365, 2 behind security gateways |
| Founder named on the company's own pages | **45/102** | The rest are not contradicted; many sites render team pages in JavaScript or have none |

**Growing the data without breaking trust.** Users can add their own startups by **CSV import**. Imported rows are private to that user, de-duplicated by domain and name, and attributed to a "CSV import" source. One user's data never pollutes another's.

## 3. Email-finding method

### How founder emails are found

Built and free:

1. **Public sources first.** Use an address the founder or company has published (website, blog, press kit, a public commit email), stored as `PUBLICLY_LISTED` with its source URL. The CSV import accepts a `founder_email` column for this.
2. **Pattern candidates.** On the company's verified domain, generate the most common patterns at Indian startups: `first@`, `first.last@`, `firstlast@`, `flast@`, `firstl@`. The product stores the top two per founder and **labels them as candidates, never as the founder's address**.

Proposed for production:

3. **Learn each company's pattern.** One published address at a domain (for example `kunal@`) reveals the pattern for everyone there, which sharply raises accuracy at almost no cost.
4. **Paid fallback** through a commercial email-finder API, only for founders still unresolved after steps 1–3.

### How we check they work

| Status | What it means | State |
|---|---|---|
| `SYNTAX_VALID` | The address is well formed | Built |
| `DOMAIN_VALID` | The domain resolves | Built |
| `MX_CHECKED` | The domain can receive mail. **The mailbox itself is not confirmed.** | Built, ran on all 45 domains |
| `PUBLICLY_LISTED` | Published by the person or company, with the source linked | Built (CSV or manual) |
| `PROVIDER_VERIFIED` | Mailbox confirmed by an authorised verification provider | Proposed |

**What I deliberately did not do:** probe mail servers from my own machine (SMTP "RCPT TO" checks). Port 25 is blocked on most home connections, the probes look like abuse, and catch-all domains make the answers unreliable. I also never emailed a founder to "test" an address. In production, mailbox checks would run through a paid verifier, or from a dedicated server that first tests whether a domain is catch-all. Because 41 of 45 domains are on Google Workspace, one provider's behaviour dominates, which makes this easier to calibrate.

### Cost per 1,000 founders

Assumptions: about two candidates per founder, and founder names already in the database. Vendor prices change, so the paid column is a **formula with an illustrative price**, not a quote.

| Step | Free path (what I ran) | Paid path |
|---|---|---|
| Finding names and roles | Manual curation from public sources, about 1–2 minutes per founder, so **~17–33 hours per 1,000** | Same, or a licensed data provider |
| Generating candidates | ₹0 (code) | ₹0 |
| Syntax, domain and MX checks | ₹0; lookups are cached per domain | ₹0 |
| Mailbox verification | Not done (see above) | **≈ 2,000 × V**, where V is the price per check. At an illustrative $0.004, about $8 |
| Finder API for unresolved founders | — | **≈ U × F**, where U is the number unresolved and F the price per lookup. At an illustrative 30% and $0.03, about $9 |
| **Total** | **₹0 cash + ~17–33 hours** | **Roughly $15–25 per 1,000**, plus curation time |

**The business takeaway:** cash is not the constraint, **curation time is**. So the first thing worth automating is discovery from permitted sources (§9), not verification.

## 4. Matching and personalisation

### How people are matched and ranked

Every founder gets a 0–100 score from seven signals. Each signal is a number from 0 to 1; the weights add up to 100 and are configurable.

| Signal | Weight | How it is computed |
|---|---|---|
| Skills overlap | 30 | Exact overlap after **normalising** about 70 skill families with aliases (`node`/`express` → Node.js, `k8s` → Kubernetes), against the startup's stack and the founder's expertise. Three or more shared skills score in full. |
| Experience relevance | 15 | **A shared employer with the founder scores in full.** Otherwise, text similarity (TF-IDF) between the user's roles and the startup's description and stack. |
| Industry alignment | 15 | Preferred industries and interests against the startup's industry and tags |
| Project relevance | 15 | Text similarity between each project and the startup, plus technology overlap |
| Role compatibility | 10 | Target roles (engineering, data, product, design, growth, hardware, operations) against what the stack suggests the startup needs |
| Stage & location | 10 | Preferred stages and cities ("Remote" always fits) |
| Education | 5 | Same institution as the founder. "IIT Bombay" matches "Indian Institute of Technology Bombay", but two *different* IITs never match. |

**Why weights and rules, not a model, for v1.** With no reply data yet, a learned model would just be guessing. Transparent weights let the user see *why*, let me debug the ranking, and give a baseline to learn from once replies come in (§9).

If a preference is missing, the signal takes a neutral value and the product tells the user what to add. The explanation is built **from the same facts that produced the score**: shared skills, school and companies, industry overlap, relevant experience and projects, a "potential contribution" line, an "outreach angle", and a list of **missing information**. If the data doesn't support a sentence, the sentence isn't written.

**Sanity check on real data.** For the sample profile (IIT Roorkee, ex-Flipkart intern, React/Node/Go/Postgres, interested in fintech and developer tools), the top matches are the two Razorpay founders (shared IIT Roorkee, payments stack), then Postman and LambdaTest founders (stack overlap). The spacetech founders land at the bottom. That's the order a thoughtful person would pick by hand.

### How each email stays true and personal

- The generator receives a **facts object**: the user's confirmed profile, the founder and startup record, and the match explanation. It fills five parts (opening, why them, background, value, ask) **only from those facts**. With no shared school or employer, there is no "fellow alum" line.
- The facts used are **saved with the draft and shown next to the editor**, so the user sees exactly what is being claimed.
- **Regenerate** changes the wording, never the facts. The ask adapts to the user's goal (internship, full-time, advice).
- Editing an approved draft sends it back to *Draft*, so approval always covers the final text.
- A unit test checks that a profile with no overlap produces **no** claims of common ground.

**The trade-off, stated plainly:** templates read less naturally than an LLM, but they are free, instant, predictable and cannot make things up. For a product whose whole promise is honesty, that was the right first bet.

### Proofr Assist: optional AI, with a fact-check

Templates fix accuracy, but they can sound stiff. So I added an assistant, **Proofr Assist**, on top of them, not instead of them. It runs on Groq's free tier (open-weight `gpt-oss-120b`), so it still costs ₹0.

- **Email rewrite.** The model gets **only the same facts object** plus the template draft, with a tone: natural, concise, warm or confident.
- The prompt forbids new companies, schools, people, numbers, links or claims. I don't rely on the prompt alone: the **server fact-checks every rewrite**. Any proper noun, acronym, number, link or email address that isn't in the facts or the original draft gets the rewrite rejected. So do inflated words the facts don't use ("graduate" for someone who studied there, "led", "senior"), and a project credited to a job when the two are separate facts. In my first tests, the model kept writing "at Flipkart I built PayLens". The prompt alone didn't stop it, so this check is deterministic code. The model gets one corrective retry; if it still invents something, the user keeps their draft and sees exactly what was rejected ("added details we can't verify (Google)").
- An AI rewrite always needs a **fresh human approval**, it can be **undone in one click**, and it is logged in the founder's activity timeline.
- **Resume suggestions.** Right after upload: what stands out, how to make the resume stronger, roles to target, matching sectors from the database, and a headline the user can apply. Statements about the user are checked against the resume text and dropped if they can't be traced to it.
- **Limits are explained, not hidden.** 30 requests an hour per user. When that limit or the provider's limit is hit, the user sees the actual wait time.
- It is off unless `GROQ_API_KEY` is set. Without it, the product works exactly as before.

## 5. Tools and AI used

- **AI coding assistant:** I used Claude Code (Anthropic) as a pair programmer for scaffolding, implementation, tests and debugging. I owned the product decisions: the problem framing, the data rules, the scoring model, the honesty constraints and the architecture. I reviewed and tested what was produced.
- **AI inside the product:** one optional feature, **Proofr Assist**, an optional assistant on Groq's free tier (open-weight `gpt-oss-120b`). It re-phrases template drafts and gives resume suggestions, and the server fact-checks both before the user sees them (§4). Everything else is deterministic: matching is a hand-written TF-IDF plus rules model in TypeScript, the base email comes from templates, and resume parsing is rule-based. **The core product needs no API keys.**
- **Free and open-source tools:** pdf-parse and mammoth (resume text), Node's built-in DNS (MX checks), Nodemailer with an **Ethereal** sandbox (a free test inbox when no SMTP is configured), Prisma, PostgreSQL, Recharts, Radix UI, Tailwind CSS, and Playwright with the system Edge browser for automated UI checks and the recorded product tour.

## 6. Tech stack and architecture

```
React (Vite, TypeScript) ── /api, session cookie ──▶ Express 5 (TypeScript)
  TanStack Query, React Hook Form + Zod, Recharts      routes → controllers → services → repositories → Prisma → PostgreSQL
                                                       middleware: helmet, CORS, rate limits, validation, auth, errors
                                                       services: resume parser, matching, email generator, contact checks, mailer
                                                       scripts: seed (dataset), verify-data (robots, website, MX, evidence)
```

- **Why this stack:** one language end to end, so one person can move fast across the whole product. Postgres gives relational integrity and array columns for skills and tags; Prisma gives typed queries and migrations; Express is simple to host anywhere. No Docker and no Python services, per the brief.
- **Data model (16 tables):** users and profiles (education, experience, skills, projects, preferences), startups, founders and contacts with their sources, and the workflow (matches, saved founders, email drafts, outreach and its activity timeline). Foreign keys, cascades, unique constraints and indexes on filter columns.
- **Isolation:** every per-user query goes through helpers that require the user's ID. Shared records have no owner; CSV imports belong to the importer. Integration tests confirm one user gets "not found" on another user's drafts and pipeline.
- **Security:** bcrypt password hashing, session token in an **HTTP-only** cookie (secure in production), rate limits on login and test sends, file type, size and signature checks on uploads, protection against spreadsheet formula injection in CSV exports, and no internal errors leaked.
- **The safety rule lives on the server.** A test email may only go to the account's own address (or an admin allowlist). Anything else is refused with a 403, whatever the frontend does.
- **Experience:** a live dashboard (outreach funnel, six-month activity, fit profile, industry mix), list and board pipeline views, an app-style mobile layout with a bottom tab bar that can be installed on the home screen, and analytics with a table view for every chart.

## 7. Costs

| | Today | At scale (illustrative) |
|---|---|---|
| AI at runtime | ₹0: Proofr Assist runs on Groq's free tier (about 1,000-2,000 tokens per request) | Capped per user (30 rewrites an hour); a small open model could replace it at scale |
| Hosting | ₹0 on free tiers (static frontend, a free Node service, free Postgres such as Neon or Supabase) | A small paid server and managed Postgres: roughly tens of dollars a month for thousands of users |
| Sending email | ₹0 (Ethereal, or the user's own SMTP) | Real sends go **from the user's own Gmail or Outlook via OAuth**: no sending infrastructure to pay for, and deliverability stays tied to the user's reputation, not ours |
| Data | ₹0 cash + curation time | About $15–25 per 1,000 founders for paid verification and finding (§3) |
| Matching compute | Milliseconds per user for 102 founders | Pre-compute each user's ranking when their profile changes; add search indexes past ~100,000 founders |

**Unit economics in one line:** the expensive inputs are data curation and verification, and both are paid once per founder and shared across every user. Each additional user costs almost nothing, which is what makes a free or low-price tier viable.

## 8. Limitations and trade-offs

- **Small dataset (45 startups, 102 founders), on purpose.** Quality and provenance over volume. Founder backgrounds are sparse where I wasn't confident, so the education and employer signals fire less often than they would with richer data.
- **Founder evidence is partial.** 45 of 102 names were confirmed on company pages. The rest are unconfirmed by the script, not disproven.
- **Email candidates are not confirmed mailboxes.** The product stops at "MX checked" and says so everywhere. There is no paid verifier integration yet.
- **Resume parsing is rule-based.** It works well on typical text resumes (PDF and DOCX tested) and can miss parts of unusual layouts. Scanned or image-only PDFs aren't supported. The review step exists so users can fix anything.
- **Templates are less varied than an LLM** (three phrasings per part). Proofr Assist adds fluency. Its fact-check catches invented names, numbers and links, but not a subtly reworded claim, which is why a human approves every draft.
- **No real sending and no reply detection.** "Contacted" and "Replied" are set by the user, so analytics never claim delivery, opens or replies.
- **Ranking is computed on request.** Fine at this size; at scale it would be pre-computed.
- **Not deployed yet.** It runs locally with clear setup steps; deployment steps are in the README.
- **Cut for time:** verifying the account email at sign-up, founder social profile links (no reliable public source without scraping), and dark mode.

## 9. Beyond the product

### What I'd add to the reference workflow

1. **"Why now" signals.** Hiring pages, recent launches and funding news from permitted sources. "You just launched X" beats "we both like fintech", because timing is half of relevance.
2. **Warm paths before cold emails.** Find shared colleges and employers across the whole team, not just founders, and suggest the warmest first contact.
3. **A quality gate before sending.** Score each draft on length, specificity (how many real facts it uses) and a clear ask, and block anything that makes claims outside the facts object.
4. **A follow-up assistant.** A short, different-angle nudge after 4–7 days that stops automatically when the founder replies.
5. **Learning from outcomes.** Use reply rates by signal to re-weight the model for each type of user: explainable rules now, learned weights later.

### How I'd know it's working

| Stage | Metric | Why it matters |
|---|---|---|
| Activation | % of sign-ups who confirm a profile and approve a first draft | Proves the setup isn't too much work |
| Core value | **Reply rate per sent email** | The only number founders and users both care about |
| Quality | % of drafts sent without heavy edits | Tells me if matching and drafting are actually good |
| Retention | Users who send again within 14 days | Outreach is a habit, not a one-off |
| Trust | Founder opt-outs and complaints per 1,000 emails | Must stay near zero, or the channel dies for everyone |

### How I'd engineer it to scale

- **Data:** a registry of sources with refresh schedules. Every fact carries its value, source, date seen and confidence. Matching uses the confidence, and the product shows where each fact came from.
- **Matching:** each user's top matches pre-computed in a background job when their profile changes, plus full-text and semantic search, with the current rule model kept as the explainable layer on top.
- **Sending:** the user connects Gmail or Outlook, confirms every email, and has daily caps, sending windows and unsubscribe handling. Comply with India's DPDP Act: honour opt-outs and make it easy for founders to remove their data.
- **Reliability:** idempotent background jobs, a full audit log (the activity timeline already does this), and per-user rate limits.

### Where I'd take it as product owner

Proofr already has job seekers on one side and a relationship with hiring startups on the other. That makes this tool naturally **two-sided**:

- **Founders opt in:** "we're hiring for X, open to cold emails about Y".
- **Candidates get better odds:** opted-in founders are prioritised, so emails reach people who want them.
- **Founders get better inbound:** fewer, more relevant emails instead of spam.

The wedge is the free candidate tool. The business is the founder side, through priority placement, hiring signals and, eventually, paid access to pre-qualified candidates. The metric I'd own throughout is **reply rate per sent email**. It rewards relevance, punishes spam, and keeps both sides of the marketplace honest.
