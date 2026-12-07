# Submission notes (short answers for the form)

## Your database and founder-email approach

**How many startups:** 45 Indian startups and 102 founders across fintech, developer tools, SaaS, AI, HR/career tech, edtech, consumer, mobility, EV and spacetech.

**How sourced:** Hand-curated from public information, with the company's own website as the source on every record. I picked product- and engineering-led companies I would want to join, spread across stages. Founder backgrounds are filled only where widely reported. A reproducible script (`npm run verify:data`) re-checks every record live and respects robots.txt: website reachable for 42/45, MX records found for 45/45, and the founder's name found on the company's own pages for 45/102 (evidence URL stored). Users can add private records by CSV import, with duplicate detection.

**How I'd find and check founder emails:** Use publicly published addresses first, with the source stored. Otherwise generate pattern candidates on the verified company domain (`first@`, `first.last@`, …). Then run free checks for syntax, domain and MX, all implemented and run on every domain (41/45 are on Google Workspace). We never claim a mailbox exists: status stops at "MX checked" until an authorised verification provider confirms it. No probing, and no emails to founders. Cost per 1,000 founders is ₹0 in cash on the free path (plus roughly 17–33 hours of curation), or about $15–25 with a paid finder and verifier under stated illustrative unit prices.

## Beyond the product (optional)

Why-now signals (hiring, launches, funding), warm paths through shared colleges and employers across the whole team, an email quality gate before sending, a follow-up assistant that stops on reply, and learning signal weights from reply rates. As a product: make it two-sided with Proofr's startup network. Founders opt in to the kinds of outreach they want, and the north-star metric is reply rate per sent email, not emails sent.
