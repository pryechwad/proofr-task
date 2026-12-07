# Reference research

## What was inspected, and what wasn't

| Source | Status |
|---|---|
| Mapped landing page (mpped.com) | Read on 7 Dec 2026 (public page only; no sign-up, no payment). |
| Mapped product video | **Not found.** The landing page has no embedded YouTube, Loom or other video. The workflow below comes from the page's step-by-step product mock-ups and FAQ. |
| Backdoor AI | **Not inspected.** `trybackdoor.ai` did not resolve, and `backdoor.ai` redirects to a domain-marketplace listing. No other official page was found, so nothing here is claimed about its product. |

## Mapped: the workflow, as described publicly

Mapped targets students recruiting for **investment banking in the US**. It works in three steps:

1. **Add your background.** Upload a PDF resume, then answer prompts about hometown, high school and activities. A side panel ("What Mapped read") shows the facts it extracted.
2. **Find the right bankers.** A ranked table of people from its database (rank, name, role, firm, location) with a **connection** column (for example a shared school or sport). A profile view shows experience, education and the shared connection.
3. **Review and send emails.** A draft per person references the connection and asks for a 15–20 minute call. Drafts are reviewed and edited, then scheduled and sent from the user's own Gmail or Outlook during chosen hours.
4. **Track.** A pipeline from first email to coffee chat, notes per contact, and analytics for sends, replies and calls.

Pricing is a paid subscription with draft quotas; regenerations count against the quota.

## What I kept, changed and added

| Pattern | Decision |
|---|---|
| Resume → visible "what we read" panel | **Kept.** Users trust a tool more when they can see the extraction. Added an editable review step and parser warnings. |
| Ranked list with a connection column | **Kept and made explicit.** Every score has a 7-signal breakdown, and every reason is generated from a specific fact. Rows also show what is *missing*, so a low score reads as "we don't know" rather than "bad fit". |
| Database of people | **Changed.** The brief requires my own database of **Indian startups and founders**, with a source and a verification timestamp on every record. Users can import private records by CSV. |
| Sending from the user's mailbox | **Restricted.** The assignment forbids emailing real founders, so the server enforces self-only test sends. The production design (user OAuth to Gmail/Outlook, per-email confirmation) is in the methodology doc. |
| Pipeline + notes + analytics | **Kept.** Added follow-up dates, a full event timeline, and an honesty rule: we never mark an email delivered, opened or replied without evidence. |
| Regeneration as a quota cost | **Avoided.** Generation is deterministic and free, so regenerating costs nothing. |

## Differentiators of this build

1. **Explainability as the core feature.** It shows *why* a person fits, which signal contributed what, and what data is missing.
2. **Honesty guarantees in code.** The email generator only uses shared facts and skips a slot rather than inventing one. Contact status never claims more than the checks that actually ran.
3. **Free to run.** No LLM API: TF-IDF + rules for matching, templates for writing, DNS for email checks.
4. **Startup-first, not person-first.** Users browse companies they would want to work at and then reach the founders, which suits joining an early team.
