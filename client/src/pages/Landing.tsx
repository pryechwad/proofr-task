import { Link } from 'react-router-dom';
import { ArrowRight, Check, FileText, GraduationCap, KanbanSquare, Mail, Plus, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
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
  { icon: FileText, tag: 'PDF · DOCX', title: 'Upload your resume', body: 'PDF or DOCX. Education, companies, skills and projects are extracted, and you confirm every field.' },
  { icon: Sparkles, tag: '7 signals · 102 founders', title: 'Get ranked founders', body: 'Every founder is scored on seven transparent signals, with the facts behind each point.' },
  { icon: Mail, tag: 'Facts only · test-send', title: 'Review honest drafts', body: 'Short emails built only from what you really share. Edit, approve, test-send to yourself.' },
  { icon: KanbanSquare, tag: '9 statuses · timeline', title: 'Track every thread', body: 'Statuses, notes, follow-up dates and a full timeline per founder.' },
];

function Reveal({ delay = 0, className, children }: { delay?: number; className?: string; children: ReactNode }) {
  return (
    <div className={cn('animate-slide-up [animation-fill-mode:both]', className)} style={{ animationDelay: `${delay}ms`, animationDuration: '700ms' }}>
      {children}
    </div>
  );
}

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setSeen(true), io.disconnect()), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

const DOTS = { backgroundImage: 'radial-gradient(rgb(0 0 0 / 0.09) 1px, transparent 1px)', backgroundSize: '18px 18px', maskImage: 'radial-gradient(ellipse 80% 70% at 50% 40%, black, transparent)' };
const DOTS_DARK = { ...DOTS, backgroundImage: 'radial-gradient(rgb(255 255 255 / 0.10) 1px, transparent 1px)' };

function BentoCard({ kicker, title, body, dark, className, children }: { kicker: string; title: string; body: string; dark?: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'group relative rounded-[26px] p-px transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-30px_rgb(15_118_110/0.45)]',
        dark ? 'bg-gradient-to-b from-white/20 via-white/5 to-white/10' : 'bg-gradient-to-b from-line-strong via-line to-line hover:from-accent/60',
        className,
      )}
    >
      <div className={cn('relative flex h-full flex-col overflow-hidden rounded-[25px]', dark ? 'bg-[#0f0f0e] text-white' : 'bg-surface')}>
        <div className="relative min-h-[250px] flex-1 overflow-hidden p-7">
          <div className="pointer-events-none absolute inset-0" style={dark ? DOTS_DARK : DOTS} />
          <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[#2dd4bf]/25 opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100" />
          <div className="relative flex h-full items-center justify-center">{children}</div>
        </div>
        <div className="relative px-7 pb-7">
          <div className={cn('font-mono text-[11.5px] uppercase tracking-[0.14em]', dark ? 'text-[#5eead4]' : 'text-accent')}>{kicker}</div>
          <h3 className="mt-2 text-[20px] font-semibold tracking-[-0.025em]">{title}</h3>
          <p className={cn('mt-2 text-[14px] leading-relaxed', dark ? 'text-white/55' : 'text-muted')}>{body}</p>
        </div>
      </div>
    </div>
  );
}

/* Illustrations. Values come from the bundled sample resume (docs/sample-resumes). */
function ParseVisual() {
  return (
    <div className="flex w-full max-w-[520px] items-center gap-5">
      <div className="relative w-[36%] shrink-0 -rotate-3 rounded-xl border border-line bg-surface p-4 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.3)] transition-transform duration-500 group-hover:rotate-0">
        <div className="mb-1 flex items-center gap-1.5 text-[10px] font-medium text-muted">
          <FileText className="size-3" /> resume.pdf
        </div>
        <div className="mb-2.5 mt-2 h-2 w-2/3 rounded bg-ink/85" />
        {[90, 70, 80, 55, 75, 60, 85, 50].map((w, i) => (
          <div key={i} className="mb-1.5 h-1.5 rounded bg-line" style={{ width: `${w}%` }} />
        ))}
        <div className="absolute inset-x-0 top-0 h-full overflow-hidden rounded-xl">
          <div className="h-8 w-full animate-[scan_2.6s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-[#2dd4bf]/25 to-transparent" />
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        {[
          ['Education', 'IIT Roorkee · B.Tech'],
          ['Experience', 'Flipkart · SWE Intern'],
          ['Skills', 'Go · React · Kubernetes'],
          ['Project', 'PayLens · 300 users'],
        ].map(([k, v], i) => (
          <div
            key={k}
            className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface/95 px-3.5 py-2.5 text-[12.5px] shadow-[0_1px_2px_rgb(0_0_0/0.04)] backdrop-blur transition-transform duration-500 group-hover:translate-x-1"
            style={{ transitionDelay: `${i * 60}ms` }}
          >
            <span className="flex items-center gap-2 text-muted">
              <Check className="size-3.5 text-accent" /> {k}
            </span>
            <span className="truncate font-medium">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ScoreVisual() {
  const [ref, seen] = useInView<HTMLDivElement>();
  const rows: [string, number, number][] = [
    ['Skills overlap', 30, 30],
    ['Industry', 15, 15],
    ['Experience', 12, 15],
    ['Projects', 11, 15],
    ['Education', 5, 5],
  ];
  return (
    <div ref={ref} className="w-full max-w-[300px]">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <div className="text-[11px] text-white/45">Match score</div>
          <div className="text-[44px] font-semibold leading-none tracking-[-0.05em]">
            94<span className="text-[18px] text-white/35">/100</span>
          </div>
        </div>
        <span className="rounded-full bg-[#2dd4bf]/15 px-2.5 py-1 text-[11px] font-medium text-[#5eead4]">Shared IIT Roorkee</span>
      </div>
      <div className="space-y-2.5">
        {rows.map(([l, v, w], i) => (
          <div key={l}>
            <div className="mb-1 flex justify-between text-[11.5px]">
              <span className="text-white/70">{l}</span>
              <span className="font-mono text-white/45">
                {v}/{w}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-gradient-to-r from-[#0f766e] to-[#5eead4] transition-[width] duration-1000 ease-out" style={{ width: seen ? `${(v / w) * 100}%` : '0%', transitionDelay: `${i * 120}ms` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function EmailVisual() {
  const fact = 'rounded-md bg-accent-soft px-1 py-px font-medium text-accent-ink ring-1 ring-accent/15';
  return (
    <div className="w-full max-w-[440px] rounded-2xl border border-line bg-surface p-5 text-[13px] leading-relaxed shadow-[0_24px_50px_-28px_rgb(0_0_0/0.35)]">
      <div className="mb-3 flex items-center gap-3 border-b border-line pb-3">
        <span className="grid size-8 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">AM</span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12.5px] font-medium">To: Shashank Kumar · Razorpay</div>
          <div className="truncate text-[11.5px] text-muted">Subject: IIT Roorkee → Razorpay</div>
        </div>
        <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10.5px] text-muted">89 words</span>
      </div>
      <p className="text-ink-2">
        I'm Aarav, and like you I studied at <span className={fact}>IIT Roorkee</span>. Most recently I was a <span className={fact}>SWE Intern at Flipkart</span> and built <span className={fact}>PayLens</span>. I work with <span className={fact}>Go and React</span>…
      </p>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-subtle px-3 py-2 text-[11.5px] text-muted">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-accent" /> 4 of 4 claims traced to facts
        </span>
        <span className="font-medium text-accent-ink">Approved</span>
      </div>
    </div>
  );
}

function PipelineVisual() {
  const cols = [
    { t: 'Saved', n: 3, dot: '#a3a39d' },
    { t: 'Draft', n: 2, dot: '#f47230' },
    { t: 'Test sent', n: 1, dot: '#257de0' },
    { t: 'Replied', n: 1, dot: '#00b894' },
  ];
  return (
    <div className="grid w-full max-w-[560px] grid-cols-4 gap-2.5">
      {cols.map((c, ci) => (
        <div key={c.t} className="rounded-xl border border-line bg-subtle/70 p-2">
          <div className="mb-2 flex items-center gap-1.5 px-0.5 text-[11px] font-medium text-ink-2">
            <span className="size-1.5 rounded-full" style={{ background: c.dot }} /> {c.t}
            <span className="ml-auto font-mono text-faint">{c.n}</span>
          </div>
          {Array.from({ length: c.n }).map((_, i) => (
            <div
              key={i}
              className="mb-1.5 rounded-lg border border-line bg-surface p-2 shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-transform duration-500 group-hover:-translate-y-0.5"
              style={{ transitionDelay: `${(ci * 3 + i) * 40}ms` }}
            >
              <div className="h-1.5 w-3/4 rounded bg-ink/70" />
              <div className="mt-1.5 h-1.5 w-1/2 rounded bg-line" />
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
      <section className="relative mx-auto max-w-6xl px-6 py-28">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-ink-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
            <span className="size-1.5 rounded-full bg-accent" /> The product
          </span>
          <h2 className="mt-5 text-[38px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[54px]">
            Everything between
            <br />
            <span className="bg-gradient-to-r from-[#0f766e] via-[#14b8a6] to-[#0f766e] bg-clip-text text-transparent">a resume and a reply.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-[16px] leading-relaxed text-muted">No black-box AI. Every score, sentence and contact status can be traced back to a fact you can inspect.</p>
        </div>
        <div className="mt-16 grid gap-5 md:grid-cols-12">
          <BentoCard className="md:col-span-7" kicker="01 · Parse" title="Resume to structured profile" body="PDF and DOCX parsing into education, experience, skills and projects. Nothing is used until you confirm it.">
            <ParseVisual />
          </BentoCard>
          <BentoCard dark className="md:col-span-5" kicker="02 · Score" title="Scores you can read" body="Seven weighted signals, shown point by point, with the fact behind each one.">
            <ScoreVisual />
          </BentoCard>
          <BentoCard className="md:col-span-5" kicker="03 · Write" title="Emails with zero invention" body="Drafts are assembled from shared facts only. No made-up achievements, no fake connections.">
            <EmailVisual />
          </BentoCard>
          <BentoCard className="md:col-span-7" kicker="04 · Track" title="A pipeline, not a spreadsheet" body="Board and list views, notes, follow-up dates and a full timeline for every founder.">
            <PipelineVisual />
          </BentoCard>
        </div>
      </section>

      {/* ───────── How it works ───────── */}
      <section className="relative overflow-hidden bg-[#0d0d0c] text-white">
        <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgb(255 255 255 / 0.04) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.04) 1px, transparent 1px)', backgroundSize: '56px 56px', maskImage: 'radial-gradient(ellipse 70% 80% at 50% 0%, black, transparent)' }} />
        <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[700px] -translate-x-1/2 rounded-full bg-[#2dd4bf]/10 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 py-28">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <span className="font-mono text-[12px] uppercase tracking-[0.16em] text-[#5eead4]">How it works</span>
              <h2 className="mt-4 text-[38px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[52px]">
                Four steps,
                <br />
                <span className="text-white/45">about ten minutes.</span>
              </h2>
            </div>
            <p className="max-w-sm text-[15px] leading-relaxed text-white/55">From a PDF on your laptop to an approved, fact-checked email in your own inbox, without a single founder being contacted.</p>
          </div>

          <ol className="relative mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="group relative flex flex-col rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition-all duration-500 hover:-translate-y-1 hover:border-[#2dd4bf]/40 hover:bg-white/[0.05]">
                <div className="flex items-center justify-between">
                  <span className="relative grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-[#2dd4bf] to-[#0f766e] text-[#0d0d0c] shadow-[0_10px_30px_-10px_rgb(45_212_191/0.6)]">
                    <s.icon className="size-5" strokeWidth={2.2} />
                  </span>
                  <span className="bg-gradient-to-b from-white/80 to-white/5 bg-clip-text font-mono text-[44px] font-semibold leading-none tracking-[-0.06em] text-transparent">0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-[18px] font-semibold tracking-[-0.025em]">{s.title}</h3>
                <p className="mb-6 mt-2 text-[14px] leading-relaxed text-white/55">{s.body}</p>
                <span className="mt-auto inline-flex self-start rounded-full border border-white/10 px-2.5 py-1 font-mono text-[11px] text-white/50">{s.tag}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── Comparison ───────── */}
      <section className="mx-auto max-w-6xl px-6 pt-28">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-ink-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
            <span className="size-1.5 rounded-full bg-accent" /> Why it works
          </span>
          <h2 className="mt-5 text-[38px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[54px]">
            Founders ignore spam.
            <br />
            <span className="text-muted">They answer relevance.</span>
          </h2>
        </div>
        <div className="mt-16 grid items-stretch gap-5 lg:grid-cols-2">
          <div className="rounded-[26px] border border-line bg-surface/70 p-8">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold text-muted">Mass cold-email tools</div>
              <span className="rounded-full bg-danger-soft px-2.5 py-1 text-[11px] font-medium text-danger">Ignored</span>
            </div>
            <ul className="mt-6 space-y-5">
              {COMPARE.map(([k, them]) => (
                <li key={k} className="flex gap-3.5">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-subtle text-faint ring-1 ring-line">
                    <X className="size-3.5" />
                  </span>
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-faint">{k}</div>
                    <div className="mt-0.5 text-[14.5px] text-muted">{them}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-[26px] bg-[#0f0f0e] p-8 text-white shadow-[0_40px_80px_-40px_rgb(15_118_110/0.6)]">
            <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#2dd4bf]/20 blur-3xl" />
            <div className="pointer-events-none absolute inset-0" style={DOTS_DARK} />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-[15px] font-semibold">
                <Logo className="[&_span]:hidden [&_svg_rect]:fill-white [&_svg_path]:stroke-[#0f0f0e]" /> Proofr
              </div>
              <span className="rounded-full bg-[#2dd4bf]/15 px-2.5 py-1 text-[11px] font-medium text-[#5eead4]">Worth replying to</span>
            </div>
            <ul className="relative mt-6 space-y-5">
              {COMPARE.map(([k, , us]) => (
                <li key={k} className="flex gap-3.5">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#2dd4bf] to-[#0f766e] text-[#0f0f0e]">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  <div>
                    <div className="text-[11px] font-medium uppercase tracking-[0.1em] text-white/40">{k}</div>
                    <div className="mt-0.5 text-[14.5px] font-medium text-white/90">{us}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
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

