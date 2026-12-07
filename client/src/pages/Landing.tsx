import { Link } from 'react-router-dom';
import { ArrowRight, Check, FileText, GraduationCap, KanbanSquare, Mail, Plus, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Logo } from '@/layouts/AppShell';
import { cn } from '@/lib/utils';
import { HeroFilm } from '@/components/landing/HeroFilm';

/* Numbers below are the real figures from the seeded database and `npm run verify:data`. */
const PROOF = [
  { value: '45', label: 'Indian startups, hand-curated' },
  { value: '102', label: 'founders with source links' },
  { value: '45/45', label: 'company domains MX-checked' },
  { value: '₹0', label: 'paid AI. Runs fully local' },
];

/* Startups that are really in the seeded database (server/prisma/data/startups.ts). */
const LOGOS: [string, string][] = [
  ['Razorpay', 'razorpay.com'], ['Zerodha', 'zerodha.com'], ['Postman', 'postman.com'], ['BrowserStack', 'browserstack.com'],
  ['CRED', 'cred.club'], ['Groww', 'groww.in'], ['Freshworks', 'freshworks.com'], ['Chargebee', 'chargebee.com'],
  ['Hasura', 'hasura.io'], ['Sarvam AI', 'sarvam.ai'], ['Zepto', 'zeptonow.com'], ['Swiggy', 'swiggy.com'],
  ['Meesho', 'meesho.com'], ['Ather Energy', 'atherenergy.com'], ['Skyroot', 'skyroot.in'], ['Darwinbox', 'darwinbox.com'],
  ['CleverTap', 'clevertap.com'], ['Juspay', 'juspay.in'], ['Urban Company', 'urbancompany.com'], ['Pixxel', 'pixxel.space'],
];

const COMPARE: [string, string, string][] = [
  ['Who you email', 'Scraped lists, everyone at once', 'Founders ranked against your own resume'],
  ['Why they should reply', 'Generic template with a first-name merge', 'Shared college, company, stack or project'],
  ['Claims in the email', 'Whatever the AI invents', 'Only facts you confirmed, each one traceable'],
  ['Contact data', 'Unverified guesses sold as "verified"', 'Source, pattern and MX status shown honestly'],
  ['Sending', 'Bulk blasts from day one', 'You review, approve and test-send first'],
];

const FAQ: [string, string][] = [
  ['Does Proofr email founders for me?', 'No. Every draft can only be test-sent to your own inbox, and the server enforces that rule. You decide what to send, from your own mailbox.'],
  ['Where does the founder data come from?', 'A hand-curated set of 45 Indian startups and 102 founders, each linked to the company\'s own website and re-checked by a script for site, robots.txt and mail-server status.'],
  ['Is there AI writing my emails?', 'No paid AI and no black box. Matching is a transparent weighted model and drafts are assembled from facts you confirmed, so nothing is invented.'],
  ['Can I add my own list of startups?', 'Yes. Import a CSV and the records stay private to your account, with duplicate detection against the shared database.'],
];

function LogoMarquee() {
  const row = [...LOGOS, ...LOGOS];
  return (
    <div className="relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max animate-[marquee_60s_linear_infinite] gap-3 hover:[animation-play-state:paused]">
        {row.map(([name, domain], i) => (
          <div key={i} className="flex items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] py-1.5 pl-1.5 pr-4 text-[13px] text-white/70">
            <span className="grid size-6 place-items-center overflow-hidden rounded-full bg-white">
              <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`} alt="" className="size-4" />
            </span>
            {name}
          </div>
        ))}
      </div>
    </div>
  );
}

const STEPS = [
  { icon: FileText, title: 'Upload your resume', body: 'PDF or DOCX. Education, companies, skills and projects are extracted, and you confirm every field.' },
  { icon: Sparkles, title: 'Get ranked founders', body: 'Every founder is scored on seven transparent signals, with the facts behind each point.' },
  { icon: Mail, title: 'Review honest drafts', body: 'Short emails built only from what you really share. Edit, approve, test-send to yourself.' },
  { icon: KanbanSquare, title: 'Track every thread', body: 'Statuses, notes, follow-up dates and a full timeline per founder.' },
];

function Reveal({ delay = 0, className, children }: { delay?: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn('animate-slide-up [animation-fill-mode:both]', className)} style={{ animationDelay: `${delay}ms`, animationDuration: '700ms' }}>
      {children}
    </div>
  );
}

function BentoCard({ title, body, className, children }: { title: string; body: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-24px_rgb(0_0_0/0.25)]', className)}>
      <div className="relative flex-1 overflow-hidden border-b border-line bg-subtle/60 p-6">{children}</div>
      <div className="p-6">
        <h3 className="text-[15px] font-semibold tracking-[-0.02em]">{title}</h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{body}</p>
      </div>
    </div>
  );
}

/* Small illustrations. The values come from the bundled sample resume (docs/sample-resumes). */
function ParseVisual() {
  return (
    <div className="flex h-full items-center gap-4">
      <div className="w-[38%] shrink-0 rounded-lg border border-line bg-surface p-3 shadow-sm">
        <div className="mb-2 h-2 w-2/3 rounded bg-ink/80" />
        {[90, 70, 80, 55, 75, 60, 85].map((w, i) => (
          <div key={i} className="mb-1.5 h-1.5 rounded bg-line" style={{ width: `${w}%` }} />
        ))}
      </div>
      <ArrowRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-1" />
      <div className="min-w-0 flex-1 space-y-2">
        {[
          ['Education', 'IIT Roorkee · B.Tech'],
          ['Experience', 'Flipkart · SWE Intern'],
          ['Skills', 'Go · React · Kubernetes'],
          ['Project', 'PayLens · 300 users'],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-[12px]">
            <span className="text-muted">{k}</span>
            <span className="truncate font-medium">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScoreVisual() {
  const rows: [string, number, number][] = [
    ['Skills overlap', 30, 30],
    ['Experience', 12, 15],
    ['Industry', 15, 15],
    ['Projects', 11, 15],
    ['Education', 5, 5],
  ];
  return (
    <div className="space-y-2.5 rounded-xl border border-line bg-surface p-4 shadow-sm">
      {rows.map(([l, v, w]) => (
        <div key={l}>
          <div className="mb-1 flex justify-between text-[11.5px]">
            <span className="text-ink-2">{l}</span>
            <span className="font-mono text-muted">{v}/{w}</span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-subtle">
            <div className="h-full rounded-full bg-accent transition-[width] duration-700 group-hover:opacity-90" style={{ width: `${(v / w) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmailVisual() {
  const fact = 'rounded bg-accent-soft px-1 text-accent-ink';
  return (
    <div className="rounded-xl border border-line bg-surface p-4 text-[12.5px] leading-relaxed shadow-sm">
      <div className="mb-2 flex items-center justify-between border-b border-line pb-2 text-[11.5px] text-muted">
        <span>Subject: IIT Roorkee → Razorpay</span>
        <span className="rounded-full bg-subtle px-2 py-px">89 words</span>
      </div>
      <p className="text-ink-2">
        I'm Aarav, and like you I studied at <span className={fact}>IIT Roorkee</span>. Most recently I worked as a <span className={fact}>Software Engineering Intern at Flipkart</span> and built <span className={fact}>PayLens</span>. I work hands-on with <span className={fact}>Go and React</span>…
      </p>
      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
        <ShieldCheck className="size-3.5 text-accent" /> Every highlighted phrase traces to a stored fact
      </div>
    </div>
  );
}

function PipelineVisual() {
  const cols = [
    { t: 'Saved', n: 3 },
    { t: 'Draft', n: 2 },
    { t: 'Test sent', n: 1 },
  ];
  return (
    <div className="grid h-full grid-cols-3 gap-2">
      {cols.map((c) => (
        <div key={c.t} className="rounded-lg border border-line bg-surface/70 p-2">
          <div className="mb-2 text-[11px] font-medium text-muted">{c.t}</div>
          {Array.from({ length: c.n }).map((_, i) => (
            <div key={i} className="mb-1.5 rounded-md border border-line bg-surface p-2 shadow-sm transition-transform group-hover:-translate-y-px">
              <div className="h-1.5 w-3/4 rounded bg-ink/70" />
              <div className="mt-1 h-1.5 w-1/2 rounded bg-line" />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-canvas">
      {/* ───────── Hero ───────── */}
      <section className="relative overflow-hidden bg-[#0d0d0c] text-white">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'linear-gradient(rgb(255 255 255 / 0.045) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.045) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 70% 60% at 50% 30%, black, transparent)',
          }}
        />
        <header className="relative mx-auto flex h-16 max-w-6xl items-center justify-between px-6 [&_svg_rect]:fill-white [&_svg_path]:stroke-[#0d0d0c]">
          <Logo className="[&_span]:text-white" />
          <nav className="flex items-center gap-1.5">
            <Link to="/login" className="rounded-md px-3 py-1.5 text-[13px] text-white/70 transition-colors hover:text-white">
              Sign in
            </Link>
            <Link to="/register" className="rounded-md bg-white px-3 py-1.5 text-[13px] font-medium text-[#0d0d0c] transition-colors hover:bg-white/90">
              Get started
            </Link>
          </nav>
        </header>

        <div className="relative mx-auto max-w-6xl px-6 pb-0 pt-16 text-center sm:pt-24">
          <Reveal>
            <Link to="/register" className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] py-1 pl-1 pr-3 text-[12px] text-white/70 transition-colors hover:border-white/20">
              <span className="rounded-full bg-[#2dd4bf] px-2 py-px text-[11px] font-medium text-[#0d0d0c]">New</span>
              Founder discovery for Indian startups <ArrowRight className="size-3" />
            </Link>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mx-auto mt-7 max-w-4xl text-[42px] font-semibold leading-[1.02] tracking-[-0.05em] sm:text-[68px]">
              Cold emails founders
              <br />
              <span className="bg-gradient-to-b from-white/90 to-white/35 bg-clip-text text-transparent">actually want to read.</span>
            </h1>
          </Reveal>
          <Reveal delay={160}>
            <p className="mx-auto mt-6 max-w-xl text-[16px] leading-relaxed text-white/60">
              Turn your resume into a ranked list of startup founders, see exactly why each one fits, and send short emails built only on what you really share.
            </p>
          </Reveal>
          <Reveal delay={240} className="mt-9 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-[14px] font-medium text-[#0d0d0c] shadow-[0_8px_30px_-8px_rgb(255_255_255/0.35)] transition-transform hover:-translate-y-px">
              Build my profile <ArrowRight className="size-4" />
            </Link>
            <Link to="/login" className="inline-flex h-11 items-center rounded-lg border border-white/15 px-5 text-[14px] font-medium text-white/85 transition-colors hover:bg-white/[0.06]">
              I have an account
            </Link>
          </Reveal>
          <Reveal delay={300}>
            <p className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[12px] text-white/40">
              {['No paid AI', 'Test-send only', 'Your data stays private'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Check className="size-3.5 text-[#2dd4bf]" /> {t}
                </span>
              ))}
            </p>
          </Reveal>

          {/* Cinematic product tour built from real screenshots */}
          <Reveal delay={380} className="relative mx-auto mt-16 max-w-5xl pb-14">
            <div className="absolute -inset-x-10 -top-10 bottom-0 bg-[radial-gradient(ellipse_at_top,rgb(45_212_191/0.16),transparent_60%)]" />
            <HeroFilm />
          </Reveal>
        </div>
        <div className="relative mx-auto max-w-6xl px-6 pb-16">
          <p className="mb-5 text-center text-[12.5px] text-white/40">Founders from 45 Indian startups, every record linked to its source</p>
          <LogoMarquee />
        </div>
      </section>

      {/* ───────── Proof strip ───────── */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-2 px-6 lg:grid-cols-4">
          {PROOF.map((p, i) => (
            <div key={p.label} className={cn('px-2 py-8 sm:px-6', i > 0 && 'lg:border-l', i % 2 === 1 && 'border-l', i > 1 && 'max-lg:border-t', 'border-line')}>
              <div className="text-[30px] font-semibold tracking-[-0.04em] tabular">{p.value}</div>
              <div className="mt-1 text-[13px] text-muted">{p.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── Features ───────── */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="max-w-2xl">
          <p className="text-[13px] font-medium text-accent">The product</p>
          <h2 className="mt-2 text-[34px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[42px]">Everything between a resume and a reply.</h2>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">No black-box AI. Every score, sentence and contact status can be traced back to a fact you can inspect.</p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-6">
          <BentoCard className="md:col-span-4" title="Resume to structured profile" body="PDF and DOCX parsing into education, experience, skills and projects. Nothing is used until you confirm it.">
            <ParseVisual />
          </BentoCard>
          <BentoCard className="md:col-span-2" title="Scores you can read" body="Seven weighted signals, shown point by point.">
            <ScoreVisual />
          </BentoCard>
          <BentoCard className="md:col-span-3" title="Emails with zero invention" body="Drafts are assembled from shared facts only. No made-up achievements, no fake connections.">
            <EmailVisual />
          </BentoCard>
          <BentoCard className="md:col-span-3" title="A pipeline, not a spreadsheet" body="Board and list views, notes, follow-ups and a timeline for every founder.">
            <PipelineVisual />
          </BentoCard>
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-[28px] font-semibold tracking-[-0.035em]">Four steps, about ten minutes.</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-xl bg-ink text-white">
                    <s.icon className="size-4" />
                  </span>
                  <span className="h-px flex-1 bg-line" />
                  <span className="font-mono text-[12px] text-faint">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-[15px] font-semibold tracking-[-0.02em]">{s.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Comparison ───────── */}
      <section className="mx-auto max-w-6xl px-6 pt-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[13px] font-medium text-accent">Why it works</p>
          <h2 className="mt-2 text-[34px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[42px]">Founders ignore spam. They answer relevance.</h2>
        </div>
        <div className="mt-12 overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_24px_60px_-32px_rgb(0_0_0/0.25)]">
          <div className="grid grid-cols-[1fr_1fr] border-b border-line text-[12.5px] font-medium sm:grid-cols-[0.8fr_1fr_1fr]">
            <div className="hidden px-6 py-4 text-muted sm:block" />
            <div className="px-6 py-4 text-muted">Mass cold-email tools</div>
            <div className="flex items-center gap-2 bg-[#121211] px-6 py-4 text-white">
              <span className="size-1.5 rounded-full bg-[#2dd4bf]" /> Proofr
            </div>
          </div>
          {COMPARE.map(([k, them, us], i) => (
            <div key={k} className={cn('grid grid-cols-[1fr_1fr] text-[13.5px] sm:grid-cols-[0.8fr_1fr_1fr]', i > 0 && 'border-t border-line')}>
              <div className="col-span-2 px-6 pt-4 text-[12px] font-medium text-faint sm:col-span-1 sm:py-4 sm:text-[13px] sm:text-ink">{k}</div>
              <div className="flex items-start gap-2 px-6 py-4 text-muted">
                <X className="mt-0.5 size-4 shrink-0 text-faint" /> {them}
              </div>
              <div className="flex items-start gap-2 bg-accent-soft/50 px-6 py-4 font-medium text-ink">
                <Check className="mt-0.5 size-4 shrink-0 text-accent" /> {us}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section className="mx-auto grid max-w-6xl gap-10 px-6 pt-24 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.04em]">Questions, answered honestly.</h2>
          <p className="mt-3 text-[14px] text-muted">Built for people who would rather send ten good emails than a thousand ignored ones.</p>
        </div>
        <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[14.5px] font-medium">
                {q}
                <Plus className="size-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ───────── Trust + CTA ───────── */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="relative overflow-hidden rounded-3xl bg-[#0d0d0c] px-8 py-14 text-white sm:px-14">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ backgroundImage: 'linear-gradient(rgb(255 255 255 / 0.04) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.04) 1px, transparent 1px)', backgroundSize: '40px 40px', maskImage: 'linear-gradient(to left, black, transparent 70%)' }}
          />
          <div className="relative grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-center">
            <div>
              <h2 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[40px]">Reach the right founders, for the right reasons.</h2>
              <p className="mt-4 max-w-md text-[15px] text-white/55">Start with your resume. Your first ranked list is ready in under a minute.</p>
              <Link to="/register" className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-[14px] font-medium text-[#0d0d0c] transition-transform hover:-translate-y-px">
                Get started free <ArrowRight className="size-4" />
              </Link>
            </div>
            <ul className="space-y-3">
              {[
                [ShieldCheck, 'Test-send only, enforced on the server. Founders are never emailed.'],
                [GraduationCap, 'Shared colleges and companies surfaced from real records.'],
                [Sparkles, 'Deterministic matching. No paid AI APIs, no hidden prompts.'],
              ].map(([Icon, text], i) => {
                const I = Icon as typeof ShieldCheck;
                return (
                  <li key={i} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-[13.5px] text-white/75">
                    <I className="mt-0.5 size-4 shrink-0 text-[#2dd4bf]" /> {text as string}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-[12.5px] text-muted sm:flex-row">
          <Logo />
          <span>Proofr assignment prototype. No emails are sent to real founders.</span>
        </div>
      </footer>
    </div>
  );
}

