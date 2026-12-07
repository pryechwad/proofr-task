import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bookmark, Mail, KanbanSquare, BookmarkX } from 'lucide-react';
import { api } from '@/services/api';
import { Avatar, Badge, Card, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/states';
import { ScorePill } from '@/components/ui/score';
import { useFounderActions } from '@/hooks/useFounderActions';
import { timeAgo } from '@/lib/utils';
import { STATUS_META } from '@/utils/profile';
import type { OutreachStatus } from '@/types';

interface SavedRow {
  savedAt: string;
  founder: {
    id: string;
    name: string;
    designation: string;
    startup: { id: string; name: string; industry: string; headquarters: string; stage: string };
    score: number | null;
    headline: string | null;
    outreach: { id: string; status: OutreachStatus } | null;
    latestDraft: { id: string; status: string } | null;
  };
}

export default function SavedPage() {
  const q = useQuery({ queryKey: ['saved'], queryFn: () => api.get<SavedRow[]>('/saved-founders') });
  const a = useFounderActions();
  return (
    <>
      <PageHeader title="Saved founders" description="Your shortlist. Generate an email or move them into your outreach pipeline when you're ready." />
      {q.isError ? (
        <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
      ) : q.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44" />)}</div>
      ) : !q.data?.length ? (
        <Card>
          <EmptyState icon={Bookmark} title="No saved founders yet" description="Save founders from your matches to build a shortlist." action={<Button asChild size="sm" variant="primary"><Link to="/app/matches">Browse matches</Link></Button>} />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {q.data.map(({ founder: f, savedAt }) => (
            <Card key={f.id} className="flex flex-col p-4 transition-colors hover:border-line-strong">
              <div className="flex items-start gap-3">
                <Avatar name={f.name} />
                <div className="min-w-0 flex-1">
                  <Link to={`/app/founders/${f.id}`} className="block truncate text-[13.5px] font-medium hover:text-accent-ink">{f.name}</Link>
                  <div className="truncate text-[12.5px] text-muted">{f.designation}, {f.startup.name}</div>
                </div>
                <ScorePill score={f.score} />
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-[12.5px] text-ink-2">{f.headline ?? '—'}</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <Badge tone="outline">{f.startup.industry}</Badge>
                {f.outreach && <Badge tone={STATUS_META[f.outreach.status].tone}>{STATUS_META[f.outreach.status].label}</Badge>}
                <span className="ml-auto text-[11.5px] text-faint">saved {timeAgo(savedAt)}</span>
              </div>
              <div className="mt-4 flex gap-2 border-t border-line pt-3">
                {f.latestDraft ? (
                  <Button size="sm" variant="secondary" asChild className="flex-1">
                    <Link to={`/app/emails/${f.latestDraft.id}`}><Mail /> Open draft</Link>
                  </Button>
                ) : (
                  <Button size="sm" variant="primary" className="flex-1" onClick={() => a.generate.mutate(f.id)} loading={a.generate.isPending && a.generate.variables === f.id}>
                    <Mail /> Generate email
                  </Button>
                )}
                <Button size="icon" variant="secondary" title="Add to outreach" aria-label="Add to outreach" disabled={!!f.outreach} onClick={() => a.addToOutreach.mutate(f.id)}>
                  <KanbanSquare />
                </Button>
                <ConfirmDialog
                  title={`Remove ${f.name} from saved?`}
                  description="Their outreach record and drafts are kept."
                  confirmLabel="Remove"
                  trigger={<Button size="icon" variant="secondary" aria-label="Remove from saved" title="Remove"><BookmarkX /></Button>}
                  onConfirm={() => a.save.mutateAsync({ id: f.id, saved: true })}
                />
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
