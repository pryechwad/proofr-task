import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Briefcase, CheckCircle2, Compass, PenLine, RefreshCw, Sparkles, Wand2 } from 'lucide-react';
import { api, ApiError } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Badge, Card, Skeleton } from '@/components/ui/primitives';
import { cn } from '@/lib/utils';

export interface ResumeInsightsData {
  headline: string | null;
  summary: string | null;
  strengths: string[];
  improvements: string[];
  targetRoles: string[];
  industries: string[];
}

/** Whether Proofr Assist is switched on for this server. */
export function useAssist() {
  const cfg = useQuery({
    queryKey: ['emails', 'config'],
    queryFn: () => api.get<{ ai?: { enabled: boolean; name: string } }>('/emails/config'),
    staleTime: 5 * 60_000,
  });
  return { enabled: Boolean(cfg.data?.ai?.enabled), name: cfg.data?.ai?.name ?? 'Proofr Assist', loading: cfg.isLoading };
}

/**
 * Proofr Assist suggestions for the uploaded resume. `version` (e.g. parsedAt) re-runs it after
 * a new upload; results are cached for the session so revisiting doesn't spend another request.
 */
export function ResumeInsights({ version, onUseHeadline, usedHeadline, className }: { version: string; onUseHeadline?: (h: string) => void; usedHeadline?: string | null; className?: string }) {
  const assist = useAssist();
  const q = useQuery({
    queryKey: ['resume-insights', version],
    queryFn: () => api.post<ResumeInsightsData>('/resume/insights'),
    enabled: assist.enabled,
    staleTime: Infinity,
    retry: false,
  });
  if (!assist.enabled) return null;

  const d = q.data;
  const busy = q.error instanceof ApiError && q.error.status === 429;

  return (
    <Card className={cn('overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-gradient-to-r from-accent-soft/60 to-transparent px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-ink text-white">
            <Sparkles className="size-4" />
          </span>
          <div>
            <div className="text-[14px] font-semibold text-ink">{assist.name} suggestions</div>
            <div className="text-[12px] text-muted">Read from your resume only. Nothing here is added to your profile unless you choose it.</div>
          </div>
        </div>
        {d && (
          <Button variant="ghost" size="sm" onClick={() => q.refetch()} loading={q.isFetching} aria-label="Refresh suggestions">
            <RefreshCw />
          </Button>
        )}
      </div>

      {q.isLoading ? (
        <div className="space-y-3 p-5">
          <div className="flex items-center gap-2 text-[13px] text-muted">
            <Sparkles className="size-3.5 animate-pulse text-accent" /> {assist.name} is reading your resume…
          </div>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : q.isError ? (
        <div className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className={cn('text-[13px]', busy ? 'text-warn' : 'text-muted')}>{(q.error as Error).message}</p>
          <Button size="sm" onClick={() => q.refetch()} loading={q.isFetching}>
            Try again
          </Button>
        </div>
      ) : d ? (
        <div className="divide-y divide-line">
          {(d.summary || d.headline) && (
            <div className="space-y-3 p-5">
              {d.summary && <p className="text-[14px] leading-relaxed text-ink-2">{d.summary}</p>}
              {d.headline && (
                <div className="flex flex-col gap-2 rounded-lg border border-line bg-canvas px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-medium uppercase tracking-wide text-faint">Suggested headline</div>
                    <div className="text-[13.5px] font-medium text-ink">{d.headline}</div>
                  </div>
                  {onUseHeadline &&
                    (usedHeadline === d.headline ? (
                      <Badge tone="accent">
                        <CheckCircle2 className="size-3" /> Using this
                      </Badge>
                    ) : (
                      <Button size="sm" onClick={() => onUseHeadline(d.headline!)}>
                        <PenLine /> Use this headline
                      </Button>
                    ))}
                </div>
              )}
            </div>
          )}

          <div className="grid gap-0 md:grid-cols-2 md:divide-x md:divide-line">
            <Section icon={CheckCircle2} tone="text-accent" title="What stands out" items={d.strengths} empty="Add more detail to your resume and we'll highlight your strengths." />
            <Section icon={Wand2} tone="text-info" title="Make your resume stronger" items={d.improvements} empty="Nothing obvious to fix. Nice." className="border-t border-line md:border-t-0" />
          </div>

          {(d.targetRoles.length > 0 || d.industries.length > 0) && (
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              {d.targetRoles.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                    <Briefcase className="size-3.5 text-muted" /> Roles to target
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {d.targetRoles.map((r) => (
                      <Badge key={r} tone="outline" className="px-2 py-0.5 text-[12.5px]">
                        {r}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              {d.industries.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                    <Compass className="size-3.5 text-muted" /> Sectors in our database that fit you
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {d.industries.map((i) => (
                      <Badge key={i} tone="accent" className="px-2 py-0.5 text-[12.5px]">
                        {i}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : null}
    </Card>
  );
}

function Section({ icon: Icon, tone, title, items, empty, className }: { icon: typeof Sparkles; tone: string; title: string; items: string[]; empty: string; className?: string }) {
  return (
    <div className={cn('p-5', className)}>
      <div className="mb-3 text-[12.5px] font-semibold text-ink">{title}</div>
      {items.length ? (
        <ul className="space-y-2.5">
          {items.map((s) => (
            <li key={s} className="flex gap-2.5 text-[13.5px] leading-snug text-ink-2">
              <Icon className={cn('mt-0.5 size-4 shrink-0', tone)} />
              <span>{s}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-1.5 text-[13px] text-muted">
          <ArrowUpRight className="size-3.5" /> {empty}
        </p>
      )}
    </div>
  );
}
