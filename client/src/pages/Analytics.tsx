import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { BarChart3, Bookmark, Mail, Send, Sparkles, Table2, KanbanSquare, Gauge } from 'lucide-react';
import { api } from '@/services/api';
import { Card, CardHeader, Skeleton } from '@/components/ui/primitives';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/states';
import { Kpi, StatStrip, type AnalyticsOverview } from './Overview';
import { cn } from '@/lib/utils';

// Validated categorical slots 1–3 (blue, orange, aqua), fixed order, never cycled.
const SERIES = [
  { key: 'outreach', label: 'Added to pipeline', color: '#257de0' },
  { key: 'drafts', label: 'Drafts saved', color: '#f47230' },
  { key: 'testSends', label: 'Test sends', color: '#00b894' },
] as const;
const SINGLE = '#257de0';
const AXIS = { fontSize: 11.5, fill: '#78716c' };

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 text-[12px] shadow-pop">
      <div className="mb-1 font-medium text-ink">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2 text-ink-2">
          <span className="size-2 rounded-sm" style={{ background: p.color }} />
          <span className="flex-1">{p.name}</span>
          <span className="tabular font-medium text-ink">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function ViewToggle({ table, onChange }: { table: boolean; onChange: (t: boolean) => void }) {
  return (
    <button onClick={() => onChange(!table)} className="flex items-center gap-1 rounded px-1.5 py-1 text-[12px] text-muted hover:bg-subtle hover:text-ink" aria-pressed={table}>
      {table ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />} {table ? 'Chart' : 'Table'}
    </button>
  );
}

function DataTable({ cols, rows }: { cols: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full text-[12.5px]">
      <thead className="text-left text-muted">
        <tr>{cols.map((c) => <th key={c} className="border-b border-line py-1.5 font-medium">{c}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-b border-line last:border-0">
            {r.map((v, j) => <td key={j} className={cn('py-1.5', j > 0 && 'tabular')}>{v}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function AnalyticsPage() {
  const q = useQuery({ queryKey: ['analytics'], queryFn: () => api.get<AnalyticsOverview>('/analytics/overview') });
  const [tables, setTables] = useState<Record<string, boolean>>({});
  const tog = (k: string) => (v: boolean) => setTables((t) => ({ ...t, [k]: v }));
  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>;
  const d = q.data;
  const t = d?.totals;
  const hasOutreach = (t?.outreach ?? 0) > 0;
  const monthlyEmpty = !d?.monthly.some((m) => m.outreach || m.drafts || m.testSends);

  return (
    <>
      <PageHeader title="Analytics" description="Computed live from your data by backend aggregation queries. Delivery, opens and replies are not tracked automatically, so we only count what we can prove." />
      <StatStrip loading={!t}>
        {t && [
              <Kpi key="1" icon={Sparkles} label="Founders scored" value={t.matches} sub={`${t.strongMatches} at ≥50%`} />,
              <Kpi key="2" icon={Gauge} label="Average match" value={t.avgScore !== null ? `${t.avgScore}%` : '—'} />,
              <Kpi key="3" icon={Bookmark} label="Saved" value={t.saved} />,
              <Kpi key="4" icon={KanbanSquare} label="In pipeline" value={t.outreach} />,
              <Kpi key="5" icon={Mail} label="Drafts" value={t.drafts} sub={`${t.approved} approved`} />,
              <Kpi key="6" icon={Send} label="Test sends" value={t.testSent} />,
            ]}
      </StatStrip>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Outreach by status" description="Founders in your pipeline" action={<ViewToggle table={!!tables.status} onChange={tog('status')} />} />
          <div className="p-5">
            {!d ? (
              <Skeleton className="h-64" />
            ) : !hasOutreach ? (
              <EmptyState className="py-12" icon={KanbanSquare} title="No outreach yet" description="Add founders to your pipeline to see this." />
            ) : tables.status ? (
              <DataTable cols={['Status', 'Founders']} rows={d.statusDistribution.map((s) => [s.label, s.count])} />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={d.statusDistribution} layout="vertical" margin={{ left: 8, right: 16 }} barCategoryGap={4}>
                  <CartesianGrid horizontal={false} stroke="#eeece7" />
                  <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="label" width={130} tick={AXIS} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f3f2ee' }} />
                  <Bar dataKey="count" name="Founders" fill={SINGLE} radius={[0, 4, 4, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Match score distribution" description="How your scored founders spread across score ranges" action={<ViewToggle table={!!tables.match} onChange={tog('match')} />} />
          <div className="p-5">
            {!d ? (
              <Skeleton className="h-64" />
            ) : !t?.matches ? (
              <EmptyState className="py-12" icon={Sparkles} title="No scores yet" description="Complete your profile to compute matches." />
            ) : tables.match ? (
              <DataTable cols={['Score range', 'Founders']} rows={d.matchDistribution.map((m) => [m.range, m.count])} />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={d.matchDistribution} margin={{ top: 8, right: 8 }} barCategoryGap={2}>
                  <CartesianGrid vertical={false} stroke="#eeece7" />
                  <XAxis dataKey="range" tick={AXIS} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={32} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f3f2ee' }} />
                  <Bar dataKey="count" name="Founders" radius={[4, 4, 0, 0]} maxBarSize={56}>
                    {d.matchDistribution.map((m, i) => (
                      // one hue, light→dark: higher score ranges are darker (sequential magnitude)
                      <Cell key={m.range} fill={['#b6d5f8', '#84b9f3', '#519ced', '#257de0', '#1757ac'][i]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Monthly outreach activity"
            description="Last 6 months, counted from your activity log"
            action={<ViewToggle table={!!tables.monthly} onChange={tog('monthly')} />}
          />
          <div className="p-5">
            {!d ? (
              <Skeleton className="h-72" />
            ) : monthlyEmpty ? (
              <EmptyState className="py-12" icon={BarChart3} title="No activity yet" description="Generate drafts and build your pipeline to see trends here." />
            ) : tables.monthly ? (
              <DataTable cols={['Month', ...SERIES.map((s) => s.label)]} rows={d.monthly.map((m) => [m.month, m.outreach, m.drafts, m.testSends])} />
            ) : (
              <>
                <div className="mb-3 flex flex-wrap gap-4 text-[12px] text-ink-2">
                  {SERIES.map((s) => (
                    <span key={s.key} className="flex items-center gap-1.5">
                      <span className="size-2.5 rounded-sm" style={{ background: s.color }} /> {s.label}
                    </span>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={d.monthly} margin={{ top: 4, right: 8 }} barGap={2} barCategoryGap="24%">
                    <CartesianGrid vertical={false} stroke="#eeece7" />
                    <XAxis dataKey="month" tick={AXIS} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} width={32} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: '#f3f2ee' }} />
                    {SERIES.map((s) => (
                      <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
          </div>
        </Card>
      </div>
    </>
  );
}
