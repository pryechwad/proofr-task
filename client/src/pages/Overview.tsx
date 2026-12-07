import type * as React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, CartesianGrid, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, ArrowUpRight, CalendarClock, Check, GraduationCap, KanbanSquare, MailCheck, ShieldCheck, Sparkles, Target, Upload } from 'lucide-react';
import { api } from '@/services/api';
import { useAuth } from '@/context/auth';
import { Badge, Card, CompanyLogo, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState } from '@/components/ui/states';
import { ScoreRing } from '@/components/ui/score';
import { cn, fmtDate, timeAgo } from '@/lib/utils';
import { STATUS_META } from '@/utils/profile';
import type { MatchListItem, Weight } from '@/types';

export interface AnalyticsOverview {
  totals: { startups: number; founders: number; matches: number; strongMatches: number; saved: number; drafts: number; approved: number; testSent: number; outreach: number; contactable: number; avgScore: number | null };
  statusDistribution: { status: string; label: string; count: number }[];
  matchDistribution: { range: string; count: number }[];
  monthly: { month: string; outreach: number; drafts: number; testSends: number; statusChanges: number }[];
  recentActivity: { id: string; type: string; message: string; createdAt: string; outreachId: string; founder: { id: string; name: string; startup: { name: string } } }[];
  upcomingFollowUps: { id: string; followUpAt: string; status: string; founder: { id: string; name: string; startup: { name: string } } }[];
}

/** One cell of a stat strip. Several sit inside <StatStrip>, divided by hairlines. */
export function Kpi({ label, value, sub, to }: { icon?: unknown; label: string; value: number | string; sub?: string; to?: string }) {
  const inner = (
    <div className={cn('h-full px-5 py-4', to && 'transition-colors hover:bg-subtle')}>
      <div className="flex items-center justify-between text-[12.5px] text-muted">
        {label}
        {to && <ArrowUpRight className="size-3.5 text-faint opacity-0 transition-opacity group-hover:opacity-100" />}
      </div>
      <div className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.03em] tabular">{value}</div>
      {sub && <div className="mt-1.5 truncate text-[12px] text-faint">{sub}</div>}
    </div>
  );
  return to ? (
    <Link to={to} className="group block">
      {inner}
    </Link>
  ) : (
    inner
  );
}

export function StatStrip({ children, loading, count = 6 }: { children?: React.ReactNode; loading?: boolean; count?: number }) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-line md:grid-cols-3 xl:grid-cols-6 [&>*]:border-line max-md:[&>*:nth-child(odd)]:border-r max-md:[&>*:nth-child(n+3)]:border-t md:max-xl:[&>*:not(:nth-child(3n))]:border-r md:max-xl:[&>*:nth-child(n+4)]:border-t xl:[&>*:not(:last-child)]:border-r">
      {loading ? Array.from({ length: count }).map((_, i) => <div key={i} className="px-5 py-4"><Skeleton className="h-3 w-16" /><Skeleton className="mt-3 h-6 w-10" /></div>) : children}
    </div>
  );
}

function Panel({ title, action, children, className }: { title: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-[20px] border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.03)]', className)}>
      <div className="flex items-center justify-between px-6 pb-1 pt-5">
        <h2 className="text-[15.5px] font-semibold tracking-[-0.02em]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const TINTS = {
  teal: 'bg-[#e6f6f3] text-[#0f766e] ring-[#0f766e]/15',
  blue: 'bg-[#eaf2fd] text-[#1d63c4] ring-[#1d63c4]/15',
  orange: 'bg-[#fdf0e8] text-[#c2541b] ring-[#c2541b]/15',
  green: 'bg-[#e8f8f2] text-[#008a6c] ring-[#008a6c]/15',
};

function MetricCard({ icon: Icon, label, value, foot, to, tint = 'teal', children }: { icon: typeof Target; label: string; value: React.ReactNode; foot?: React.ReactNode; to: string; tint?: keyof typeof TINTS; children?: React.ReactNode }) {
  return (
    <Link to={to} className="group relative flex flex-col overflow-hidden rounded-[20px] border border-line bg-surface p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[0_12px_28px_-16px_rgb(0_0_0/0.25)]">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2.5 text-[14px] font-medium text-ink-2">
          <span className={cn('grid size-8 place-items-center rounded-xl ring-1', TINTS[tint])}>
            <Icon className="size-4" />
          </span>
          {label}
        </span>
        <ArrowUpRight className="size-4 text-faint transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="text-[38px] font-semibold leading-none tracking-[-0.05em] tabular">{value}</div>
        <div className="mb-0.5">{children}</div>
      </div>
      {foot && <div className="mt-3 text-[13px] text-muted">{foot}</div>}
    </Link>
  );
}

/** Mini histogram of the real match-score distribution. */
function MiniBars({ data }: { data: { range: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div className="flex h-10 items-end gap-[3px]" aria-hidden>
      {data.map((d, i) => (
        <span key={d.range} title={`${d.range}: ${d.count}`} className="w-[7px] rounded-[2px]" style={{ height: `${Math.max(8, (d.count / max) * 100)}%`, background: i >= 3 ? 'var(--color-accent)' : 'var(--color-line-strong)' }} />
      ))}
    </div>
  );
}

function Meter({ value, total }: { value: number; total: number }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div className="w-20 text-right">
      <div className="font-mono text-[11px] text-muted">{pct}%</div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-subtle ring-1 ring-line">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Funnel({ t }: { t: AnalyticsOverview['totals'] }) {
  const stages = [
    { label: 'Scored', value: t.matches, to: '/app/matches' },
    { label: 'Strong fit', value: t.strongMatches, to: '/app/matches' },
    { label: 'Saved', value: t.saved, to: '/app/saved' },
    { label: 'Drafted', value: t.drafts, to: '/app/emails' },
    { label: 'Approved', value: t.approved, to: '/app/emails' },
    { label: 'Test sent', value: t.testSent, to: '/app/pipeline' },
  ];
  const max = Math.max(1, stages[0].value);
  return (
    <section className="relative overflow-hidden rounded-[24px] bg-[#0f0f0e] text-white">
      <div className="pointer-events-none absolute -left-24 -top-32 size-96 rounded-full bg-[#2dd4bf]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 right-10 size-96 rounded-full bg-[#257de0]/15 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{ backgroundImage: 'linear-gradient(rgb(255 255 255 / 0.05) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / 0.05) 1px, transparent 1px)', backgroundSize: '32px 32px', maskImage: 'linear-gradient(to bottom, black, transparent)' }}
      />
      <div className="relative flex flex-col gap-1 px-7 pt-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[#5eead4]">Outreach funnel</p>
          <h2 className="mt-2 text-[22px] font-semibold tracking-[-0.03em]">From {t.matches} scored founders to your inbox</h2>
        </div>
        <p className="text-[13px] text-white/45">Live counts from your workspace</p>
      </div>
      <div className="relative grid grid-cols-2 gap-2 p-5 pt-5 sm:grid-cols-3 lg:grid-cols-6">
        {stages.map((st, i) => {
          const prev = i > 0 ? stages[i - 1].value : null;
          const conv = prev ? Math.round((st.value / prev) * 100) : null;
          return (
            <Link key={st.label} to={st.to} className="group rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 transition-colors hover:border-white/15 hover:bg-white/[0.06]">
              <div className="flex items-center justify-between text-[13px] text-white/55">
                <span>{st.label}</span>
                {conv !== null && <span className="font-mono text-white/35">{conv}%</span>}
              </div>
              <div className="mt-3 text-[34px] font-semibold leading-none tracking-[-0.05em] tabular">{st.value}</div>
              <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-[#5eead4] to-[#2dd4bf] transition-[width] duration-700" style={{ width: `${Math.max(st.value ? 4 : 0, (st.value / max) * 100)}%` }} />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

const SERIES = [
  { key: 'outreach', label: 'Added to pipeline', color: '#257de0' },
  { key: 'drafts', label: 'Drafts saved', color: '#f47230' },
  { key: 'testSends', label: 'Test sends', color: '#00b894' },
] as const;

function ActivityChart({ data }: { data: AnalyticsOverview['monthly'] }) {
  const rows = data.map((d) => {
    const dt = new Date(/^\d{4}-\d{2}$/.test(d.month) ? `${d.month}-01T00:00:00` : d.month);
    return { ...d, label: Number.isNaN(dt.getTime()) ? d.month : dt.toLocaleDateString('en-IN', { month: 'short' }) };
  });
  const total = data.reduce((a, d) => a + d.outreach + d.drafts + d.testSends, 0);
  return (
    <Panel
      title="Outreach activity"
      action={
        <div className="flex items-center gap-3">
          {SERIES.map((s) => (
            <span key={s.key} className="hidden items-center gap-1.5 text-[11.5px] text-muted sm:inline-flex">
              <span className="size-2 rounded-full" style={{ background: s.color }} /> {s.label}
            </span>
          ))}
        </div>
      }
    >
      <div className="px-6 pb-1 text-[13px] text-muted">
        <span className="text-[26px] font-semibold tracking-[-0.04em] text-ink">{total}</span> actions in the last 6 months
      </div>
      <div className="h-[230px] px-2 pb-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 10, right: 14, left: -18, bottom: 0 }}>
            <defs>
              {SERIES.map((s) => (
                <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--color-line)" strokeDasharray="3 4" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11.5, fill: 'var(--color-muted)' }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11.5, fill: 'var(--color-faint)' }} />
            <Tooltip
              cursor={{ stroke: 'var(--color-line-strong)', strokeDasharray: '3 3' }}
              contentStyle={{ borderRadius: 10, border: '1px solid var(--color-line)', boxShadow: '0 12px 32px -12px rgb(0 0 0/0.2)', fontSize: 12 }}
            />
            {SERIES.map((s) => (
              <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} fill={`url(#g-${s.key})`} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function FitRadar({ match, weights }: { match: MatchListItem; weights: Weight[] }) {
  const data = weights.map((w) => ({ signal: w.label.replace(/ (overlap|relevance|alignment|compatibility)$/i, ''), value: Math.round((match.breakdown[w.key] ?? 0) * 100) }));
  return (
    <Panel title="Fit profile" action={<span className="text-[12px] text-muted">vs. {match.founder.name.split(' ')[0]}</span>}>
      <div className="h-[262px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} outerRadius="70%" margin={{ top: 4, right: 24, bottom: 4, left: 24 }}>
            <PolarGrid stroke="var(--color-line)" />
            <PolarAngleAxis dataKey="signal" tick={{ fontSize: 11, fill: 'var(--color-muted)' }} />
            <Tooltip formatter={(v) => [`${v}%`, 'Signal strength']} contentStyle={{ borderRadius: 10, border: '1px solid var(--color-line)', fontSize: 12 }} />
            <Radar dataKey="value" stroke="#0f766e" strokeWidth={2} fill="#0f766e" fillOpacity={0.16} dot={{ r: 2.5, fill: '#0f766e' }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

function IndustryMix({ items }: { items: MatchListItem[] }) {
  const strong = items.filter((x) => x.score >= 50);
  const counts = new Map<string, number>();
  for (const x of strong) {
    const k = x.founder.startup.industry ?? 'Other';
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <Panel title="Where your strong matches are" action={<span className="font-mono text-[12px] text-muted">{strong.length} founders</span>}>
      <ul className="space-y-3 px-5 pb-5 pt-3">
        {rows.map(([k, v]) => (
          <li key={k}>
            <Link to={`/app/founders?industry=${encodeURIComponent(k)}`} className="group block">
              <div className="mb-1.5 flex items-center justify-between text-[14px]">
                <span className="text-ink-2 group-hover:text-ink">{k}</span>
                <span className="font-mono text-[11.5px] text-muted">{v}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-subtle">
                <div className="h-full rounded-full bg-gradient-to-r from-accent to-[#2dd4bf] transition-[width] duration-700" style={{ width: `${(v / max) * 100}%` }} />
              </div>
            </Link>
          </li>
        ))}
        {!rows.length && <li className="text-[12.5px] text-muted">No strong matches yet.</li>}
      </ul>
    </Panel>
  );
}

export default function OverviewPage() {
  const { user } = useAuth();
  const a = useQuery({ queryKey: ['analytics'], queryFn: () => api.get<AnalyticsOverview>('/analytics/overview') });
  const m = useQuery({ queryKey: ['matches', 'top'], queryFn: () => api.get<{ items: MatchListItem[]; weights: Weight[] }>('/matches', { limit: 8 }) });
  const all = useQuery({ queryKey: ['matches', 'mix'], queryFn: () => api.get<{ items: MatchListItem[]; weights: Weight[] }>('/matches', { limit: 100 }) });
  const t = a.data?.totals;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const steps = t
    ? [
        { done: true, label: 'Confirm your profile', to: '/app/profile' },
        { done: t.saved > 0, label: 'Save founders worth contacting', to: '/app/matches' },
        { done: t.drafts > 0, label: 'Generate a personalised draft', to: '/app/emails' },
        { done: t.approved > 0, label: 'Review and approve a draft', to: '/app/emails' },
        { done: t.testSent > 0, label: 'Test-send it to your own inbox', to: '/app/emails' },
      ]
    : [];
  const doneCount = steps.filter((s) => s.done).length;
  const [hero, ...rest] = m.data?.items ?? [];

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[13.5px] text-muted">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2 py-px text-[11px]">
              <span className="relative flex size-1.5"><span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60" /><span className="relative size-1.5 rounded-full bg-accent" /></span> Live
            </span>
          </p>
          <h1 className="mt-1.5 text-[32px] font-semibold leading-tight tracking-[-0.04em]">
            {greet}, {user?.name.split(' ')[0]}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" asChild>
            <Link to="/app/profile">
              <Upload /> Update resume
            </Link>
          </Button>
          <Button variant="primary" asChild>
            <Link to="/app/matches">
              Review matches <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>

      {a.isError ? (
        <Card>
          <ErrorState error={a.error} onRetry={() => a.refetch()} />
        </Card>
      ) : !t || !a.data ? (
        <>
          <Skeleton className="h-[180px] rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[136px] rounded-2xl" />)}</div>
        </>
      ) : (
        <>
          <Funnel t={t} />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={Target} label="Strong matches" value={t.strongMatches} foot={`of ${t.matches} founders score 50 or more`} to="/app/matches">
              <MiniBars data={a.data.matchDistribution} />
            </MetricCard>
            <MetricCard tint="blue" icon={Sparkles} label="Average match" value={t.avgScore !== null ? <>{t.avgScore}<span className="text-[18px] text-faint">%</span></> : '—'} foot="across every founder in the database" to="/app/analytics">
              <ScoreRing score={t.avgScore ?? 0} size={44} />
            </MetricCard>
            <MetricCard tint="green" icon={ShieldCheck} label="Contactable founders" value={t.contactable} foot={`domain and MX checked, of ${t.founders}`} to="/app/founders">
              <Meter value={t.contactable} total={t.founders} />
            </MetricCard>
            <MetricCard tint="orange" icon={MailCheck} label="Test sends" value={t.testSent} foot={`${t.drafts} draft${t.drafts === 1 ? '' : 's'} · ${t.approved} approved`} to="/app/emails">
              <Meter value={t.testSent} total={Math.max(t.drafts, 1)} />
            </MetricCard>
          </div>
        </>
      )}

      {a.data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <ActivityChart data={a.data.monthly} />
          {hero && m.data ? <FitRadar match={hero} weights={m.data.weights} /> : <Skeleton className="h-[300px] rounded-2xl" />}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
        <Panel
          title="Top matches for you"
          action={
            <Link to="/app/matches" className="inline-flex items-center gap-1 text-[12.5px] text-muted transition-colors hover:text-ink">
              View all <ArrowRight className="size-3.5" />
            </Link>
          }
        >
          {m.isLoading ? (
            <div className="space-y-2 p-5">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : !hero ? (
            <EmptyState icon={Sparkles} title="No matches yet" description="Complete your profile to get ranked founders." action={<Button asChild size="sm"><Link to="/app/profile">Edit profile</Link></Button>} />
          ) : (
            <div className="p-3 pt-2">
              {/* #1 match, featured */}
              <Link to={`/app/founders/${hero.founderId}`} className="group block rounded-xl border border-line bg-gradient-to-br from-accent-soft/70 via-surface to-surface p-4 transition-colors hover:border-accent/30">
                <div className="flex items-start gap-4">
                  <CompanyLogo name={hero.founder.startup.name} website={hero.founder.startup.website} className="size-11 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-ink px-2 py-px text-[10.5px] font-medium text-white">Best match</span>
                      <span className="truncate text-[12px] text-muted">{hero.founder.designation}, {hero.founder.startup.name}</span>
                    </div>
                    <div className="mt-1.5 text-[19px] font-semibold tracking-[-0.025em]">{hero.founder.name}</div>
                    <p className="mt-1 line-clamp-2 text-[14px] text-ink-2">{hero.explanation.headline}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {hero.explanation.sharedEducation.slice(0, 1).map((e) => (
                        <Badge key={e} tone="outline"><GraduationCap className="size-3" /> {e}</Badge>
                      ))}
                      {hero.explanation.sharedSkills.slice(0, 4).map((k) => (
                        <Badge key={k} tone="outline">{k}</Badge>
                      ))}
                    </div>
                  </div>
                  <ScoreRing score={hero.score} size={56} />
                </div>
              </Link>
              <ul className="mt-1">
                {rest.map((x) => (
                  <li key={x.id}>
                    <Link to={`/app/founders/${x.founderId}`} className="flex items-center gap-3.5 rounded-xl px-3 py-3 transition-colors hover:bg-subtle">
                      <CompanyLogo name={x.founder.startup.name} website={x.founder.startup.website} className="size-10 rounded-xl" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14.5px] font-medium">
                          {x.founder.name} <span className="font-normal text-faint">· {x.founder.startup.name}</span>
                        </div>
                        <div className="truncate text-[13px] text-muted">{x.explanation.headline}</div>
                      </div>
                      <div className="flex w-24 items-center gap-2">
                        <div className="h-1 flex-1 overflow-hidden rounded-full bg-subtle">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${x.score}%` }} />
                        </div>
                        <span className="w-7 text-right font-mono text-[13.5px] font-semibold tabular">{x.score}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
          <Panel title="Recent activity">
            {!a.data?.recentActivity.length ? (
              <EmptyState className="py-7" icon={KanbanSquare} title="No activity yet" description="Save a founder or generate an email to get started." />
            ) : (
              <ol className="relative mx-5 mb-4 mt-2 border-l border-line pl-4">
                {a.data.recentActivity.slice(0, 6).map((r) => (
                  <li key={r.id} className="relative pb-3.5 last:pb-0">
                    <span className="absolute -left-[20.5px] top-[7px] size-[7px] rounded-full ring-2 ring-surface" style={{ background: STATUS_META[r.type === 'TEST_SENT' ? 'TEST_SENT' : 'DRAFT']?.dot }} />
                    <div className="text-[13.5px] leading-snug">
                      <span className="font-medium text-ink">{r.founder.name}</span> <span className="text-muted">{r.message}</span>
                    </div>
                    <div className="mt-0.5 text-[11.5px] text-faint">{timeAgo(r.createdAt)}</div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </div>

        <div className="min-w-0 space-y-6">
          {all.data && <IndustryMix items={all.data.items} />}
          <Panel title="Next steps" action={t && <span className="font-mono text-[12px] text-muted">{doneCount}/{steps.length}</span>}>
            {!t ? (
              <Skeleton className="m-5 h-40" />
            ) : (
              <div className="px-5 pb-4 pt-2">
                <div className="mb-3 h-1 overflow-hidden rounded-full bg-subtle">
                  <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
                </div>
                <ol className="space-y-0.5">
                  {steps.map((s) => (
                    <li key={s.label}>
                      <Link to={s.to} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2.5 text-[14px] transition-colors hover:bg-subtle">
                        <span className={cn('grid size-[18px] shrink-0 place-items-center rounded-full border', s.done ? 'border-accent bg-accent text-white' : 'border-line-strong text-transparent')}>
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                        <span className={cn('flex-1', s.done ? 'text-faint line-through decoration-line-strong' : 'text-ink')}>{s.label}</span>
                        {!s.done && <ArrowRight className="size-3.5 text-faint" />}
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Panel>

          <Panel title="Follow-ups" action={<Link to="/app/pipeline" className="text-[12.5px] text-muted hover:text-ink">Pipeline</Link>}>
            {!a.data?.upcomingFollowUps.length ? (
              <EmptyState className="py-7" icon={CalendarClock} title="Nothing scheduled" description="Set follow-up dates in your pipeline." />
            ) : (
              <ul className="px-2 pb-2">
                {a.data.upcomingFollowUps.map((f) => {
                  const overdue = new Date(f.followUpAt) < new Date();
                  return (
                    <li key={f.id}>
                      <Link to={`/app/pipeline?open=${f.id}`} className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-subtle">
                        <div className="min-w-0">
                          <div className="truncate text-[14px] font-medium">{f.founder.name}</div>
                          <div className="truncate text-[12px] text-muted">{f.founder.startup.name}</div>
                        </div>
                        <Badge tone={overdue ? 'danger' : 'outline'}>{overdue ? 'Overdue · ' : ''}{fmtDate(f.followUpAt, { day: 'numeric', month: 'short' })}</Badge>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

        </div>
      </div>
    </div>
  );
}
