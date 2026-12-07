import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronDown, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '@/services/api';
import { Avatar, Badge, Card, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/states';
import { ScorePill } from '@/components/ui/score';
import { MatchBreakdown, MatchReasons } from '@/components/MatchExplain';
import { FounderRowActions } from '@/components/FounderActions';
import { cn } from '@/lib/utils';
import type { MatchListItem, Weight } from '@/types';

export default function MatchesPage() {
  const qc = useQueryClient();
  const [showHidden, setShowHidden] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const q = useQuery({
    queryKey: ['matches', { showHidden }],
    queryFn: () => api.get<{ items: MatchListItem[]; weights: Weight[] }>('/matches', { includeDismissed: showHidden || undefined, limit: 100 }),
  });
  const recompute = useMutation({
    mutationFn: () => api.post<{ count: number }>('/matches/recompute'),
    onSuccess: (r) => {
      toast.success(`Re-scored ${r.count} founders`);
      qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <>
      <PageHeader
        title="My matches"
        description="Founders ranked by how well they fit your profile. Open any row to see exactly where the score comes from."
        actions={
          <>
            <label className="flex items-center gap-1.5 text-[12.5px] text-muted">
              <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} className="accent-[var(--color-accent)]" /> Show hidden
            </label>
            <Button onClick={() => recompute.mutate()} loading={recompute.isPending}>
              <RefreshCw /> Recompute
            </Button>
          </>
        }
      />
      {q.data && q.data.weights && (
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-line bg-surface px-4 py-2.5 text-[12px] text-muted">
          <span className="font-medium text-ink-2">Scoring model</span>
          {q.data.weights.map((w) => (
            <span key={w.key}>
              {w.label} <span className="tabular text-ink">{w.weight}%</span>
            </span>
          ))}
        </div>
      )}
      <Card className="overflow-hidden">
        {q.isError ? (
          <ErrorState error={q.error} onRetry={() => q.refetch()} />
        ) : q.isLoading ? (
          <div className="space-y-2 p-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : !q.data?.items.length ? (
          <EmptyState icon={Sparkles} title="No matches yet" description="Add skills, projects and preferences to your profile, then recompute." action={<Button asChild size="sm"><Link to="/app/profile">Edit profile</Link></Button>} />
        ) : (
          <ul className="divide-y divide-line">
            {q.data.items.map((m) => {
              const expanded = open === m.id;
              return (
                <li key={m.id} className={cn(m.dismissed && 'opacity-60')}>
                  <div className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
                    <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOpen(expanded ? null : m.id)} aria-expanded={expanded}>
                      <span className="w-6 text-right text-[12px] tabular text-faint">{m.rank}</span>
                      <Avatar name={m.founder.name} />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px]">
                          <span className="font-medium">{m.founder.name}</span>{' '}
                          <span className="text-muted">
                            · {m.founder.designation}, <span className="text-ink-2">{m.founder.startup.name}</span>
                          </span>
                        </div>
                        <div className="truncate text-[12.5px] text-muted">{m.explanation.headline}</div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {m.explanation.sharedEducation.map((s) => <Badge key={s} tone="accent">Alumni · {s}</Badge>)}
                          {m.explanation.sharedCompanies.map((s) => <Badge key={s} tone="accent">ex-{s}</Badge>)}
                          {m.explanation.sharedSkills.slice(0, 4).map((s) => <Badge key={s}>{s}</Badge>)}
                          {m.dismissed && <Badge tone="warn">Hidden</Badge>}
                        </div>
                      </div>
                      <ChevronDown className={cn('size-4 shrink-0 text-faint transition-transform', expanded && 'rotate-180')} />
                    </button>
                    <div className="flex items-center justify-between gap-3 pl-9 sm:pl-0">
                      <ScorePill score={m.score} />
                      <FounderRowActions id={m.founderId} saved={m.saved} dismissed={m.dismissed} inOutreach={false} />
                    </div>
                  </div>
                  {expanded && (
                    <div className="grid gap-6 border-t border-line bg-canvas/60 px-5 py-5 animate-fade-in md:grid-cols-[1.3fr_1fr] sm:pl-[76px]">
                      <MatchReasons match={m} />
                      <div>
                        <div className="mb-3 text-[11.5px] font-medium text-muted">Breakdown</div>
                        <MatchBreakdown match={m} weights={q.data.weights} />
                        <Button size="sm" variant="link" className="mt-3" asChild>
                          <Link to={`/app/founders/${m.founderId}`}>Open full profile →</Link>
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
