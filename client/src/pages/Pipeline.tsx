import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CalendarClock, KanbanSquare, LayoutList, MessageSquarePlus, Trash2, Columns3, ArrowRight } from 'lucide-react';
import { api } from '@/services/api';
import { Avatar, Badge, Card, Input, Label, Select, Skeleton, Textarea } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/states';
import { SearchInput, useUrlState } from '@/components/Filters';
import { ScorePill } from '@/components/ui/score';
import { cn, fmtDate, timeAgo } from '@/lib/utils';
import { STATUS_META } from '@/utils/profile';
import type { Outreach, OutreachStatus } from '@/types';

const STATUSES = Object.keys(STATUS_META) as OutreachStatus[];

export default function PipelinePage() {
  const u = useUrlState();
  const qc = useQueryClient();
  const [view, setView] = useState<'list' | 'board'>(() => (localStorage.getItem('pipelineView') as 'list' | 'board') || 'list');
  const params = { q: u.get('q'), status: u.getList('status'), sort: u.get('sort') || 'recent' };
  const q = useQuery({ queryKey: ['outreach', params], queryFn: () => api.get<{ items: Outreach[]; counts: Record<string, number> }>('/outreach', params), placeholderData: (p) => p });
  const openId = u.get('open');
  useEffect(() => localStorage.setItem('pipelineView', view), [view]);

  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OutreachStatus }) => api.patch(`/outreach/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['outreach'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Status updated');
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const total = Object.values(q.data?.counts ?? {}).reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        title="Outreach pipeline"
        description="Who you've worked on, and what happened next. Statuses after Test sent (Contacted, Replied…) are set by you; we never assume a delivery or reply."
        actions={
          <div className="flex rounded-md border border-line bg-surface p-0.5">
            {(['list', 'board'] as const).map((v) => (
              <button key={v} onClick={() => setView(v)} className={cn('flex items-center gap-1.5 rounded px-2.5 py-1 text-[12.5px]', view === v ? 'bg-subtle font-medium text-ink' : 'text-muted')}>
                {v === 'list' ? <LayoutList className="size-3.5" /> : <Columns3 className="size-3.5" />} {v === 'list' ? 'List' : 'Board'}
              </button>
            ))}
          </div>
        }
      />
      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => u.set({ status: [] })} className={cn('rounded-full border px-3 py-1 text-[12.5px]', !params.status.length ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink-2')}>
            All <span className="tabular opacity-70">{total}</span>
          </button>
          {STATUSES.map((s) => {
            const on = params.status.includes(s);
            return (
              <button
                key={s}
                onClick={() => u.set({ status: on ? params.status.filter((x) => x !== s) : [...params.status, s] })}
                className={cn('flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px]', on ? 'border-accent bg-accent-soft text-accent-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong')}
              >
                <span className="size-1.5 rounded-full" style={{ background: STATUS_META[s].dot }} />
                {STATUS_META[s].label} <span className="tabular opacity-60">{q.data?.counts[s] ?? 0}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput value={params.q} onChange={(v) => u.set({ q: v })} placeholder="Search founder, startup, notes…" />
          <Select className="sm:ml-auto" value={params.sort} onChange={(e) => u.set({ sort: e.target.value })} aria-label="Sort">
            <option value="recent">Recent activity</option>
            <option value="followup">Follow-up date</option>
            <option value="name">Name A–Z</option>
          </Select>
        </div>
      </div>

      {q.isError ? (
        <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>
      ) : q.isLoading ? (
        <Skeleton className="h-80" />
      ) : !q.data?.items.length ? (
        <Card>
          <EmptyState
            icon={KanbanSquare}
            title={total ? 'Nothing matches these filters' : 'Your pipeline is empty'}
            description={total ? 'Clear a filter to see more.' : 'Add founders to outreach from their profile, or generate an email; drafts are tracked here automatically.'}
            action={!total && <Button asChild size="sm" variant="primary"><Link to="/app/matches">Find founders</Link></Button>}
          />
        </Card>
      ) : view === 'list' ? (
        <Card className="overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-line bg-subtle text-[11.5px] text-muted">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Founder</th>
                  <th className="px-3 py-2.5 font-medium">Match</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Follow-up</th>
                  <th className="px-3 py-2.5 font-medium">Last activity</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {q.data.items.map((o) => (
                  <tr key={o.id} className="hover:bg-subtle">
                    <td className="px-5 py-3">
                      <button onClick={() => u.set({ open: o.id }, false)} className="flex items-center gap-3 text-left">
                        <Avatar name={o.founder.name} className="size-8 text-[11px]" />
                        <div>
                          <div className="font-medium hover:text-accent-ink">{o.founder.name}</div>
                          <div className="text-[12px] text-muted">{o.founder.startup.name}</div>
                        </div>
                      </button>
                    </td>
                    <td className="px-3 py-3"><ScorePill score={o.founder.score} /></td>
                    <td className="px-3 py-3">
                      <Select value={o.status} onChange={(e) => setStatus.mutate({ id: o.id, status: e.target.value as OutreachStatus })} className="h-8 text-[12.5px]" aria-label="Status">
                        {STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
                      </Select>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[12.5px]">
                      {o.followUpAt ? <Badge tone={new Date(o.followUpAt) < new Date() && o.status !== 'CLOSED' ? 'danger' : 'outline'}>{fmtDate(o.followUpAt, { day: 'numeric', month: 'short' })}</Badge> : <span className="text-faint">—</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[12.5px] text-muted">{timeAgo(o.lastActivityAt)}</td>
                    <td className="px-5 py-3 text-right">
                      <Button size="sm" variant="ghost" onClick={() => u.set({ open: o.id }, false)}>Open <ArrowRight /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-line md:hidden">
            {q.data.items.map((o) => (
              <li key={o.id}>
                <button onClick={() => u.set({ open: o.id }, false)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                  <Avatar name={o.founder.name} className="size-8 text-[11px]" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{o.founder.name}</div>
                    <div className="truncate text-[12px] text-muted">{o.founder.startup.name} · {timeAgo(o.lastActivityAt)}</div>
                  </div>
                  <Badge tone={STATUS_META[o.status].tone}>{STATUS_META[o.status].label}</Badge>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          <div className="flex min-w-max gap-3">
            {STATUSES.filter((s) => !params.status.length || params.status.includes(s)).map((s) => {
              const items = q.data!.items.filter((o) => o.status === s);
              return (
                <div key={s} className="w-[248px] shrink-0 rounded-lg border border-line bg-subtle/60">
                  <div className="flex items-center justify-between px-3 py-2.5">
                    <span className="flex items-center gap-1.5 text-[12.5px] font-medium">
                      <span className="size-1.5 rounded-full" style={{ background: STATUS_META[s].dot }} /> {STATUS_META[s].label}
                    </span>
                    <span className="text-[12px] tabular text-muted">{items.length}</span>
                  </div>
                  <div className="min-h-24 space-y-2 px-2 pb-2">
                    {items.map((o) => (
                      <div key={o.id} className="rounded-md border border-line bg-surface p-2.5">
                        <button className="w-full text-left" onClick={() => u.set({ open: o.id }, false)}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-medium">{o.founder.name}</span>
                            <ScorePill score={o.founder.score} className="min-w-0 px-1.5 py-0.5 text-[11px]" />
                          </div>
                          <div className="truncate text-[12px] text-muted">{o.founder.startup.name}</div>
                          {o.followUpAt && <div className="mt-1 flex items-center gap-1 text-[11.5px] text-warn"><CalendarClock className="size-3" /> {fmtDate(o.followUpAt, { day: 'numeric', month: 'short' })}</div>}
                        </button>
                        <Select value={o.status} onChange={(e) => setStatus.mutate({ id: o.id, status: e.target.value as OutreachStatus })} className="mt-2 h-7 w-full text-[12px]" aria-label="Move to">
                          {STATUSES.map((x) => <option key={x} value={x}>{STATUS_META[x].label}</option>)}
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <OutreachDrawer id={openId} onClose={() => u.set({ open: '' }, false)} />
    </>
  );
}

function OutreachDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['outreach', 'detail', id], queryFn: () => api.get<Outreach>(`/outreach/${id}`), enabled: !!id });
  const [notes, setNotes] = useState('');
  const [follow, setFollow] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => {
    if (q.data) {
      setNotes(q.data.notes);
      setFollow(q.data.followUpAt ? q.data.followUpAt.slice(0, 10) : '');
    }
  }, [q.data]);
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['outreach'] });
    qc.invalidateQueries({ queryKey: ['analytics'] });
  };
  const update = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.patch<Outreach>(`/outreach/${id}`, body),
    onSuccess: () => { invalidate(); toast.success('Saved'); },
    onError: (e: Error) => toast.error(e.message),
  });
  const addNote = useMutation({
    mutationFn: () => api.post(`/outreach/${id}/notes`, { message: note }),
    onSuccess: () => { setNote(''); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });
  const o = q.data;
  return (
    <Dialog open={!!id} onOpenChange={(v) => !v && onClose()}>
      <DialogContent title={o ? `${o.founder.name} · ${o.founder.startup.name}` : 'Loading…'} description={o ? `In pipeline since ${fmtDate(o.createdAt)}` : undefined} wide>
        {!o ? (
          <Skeleton className="h-60" />
        ) : (
          <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
            <div className="space-y-4">
              <div>
                <Label>Status</Label>
                <Select value={o.status} onChange={(e) => update.mutate({ status: e.target.value })} className="w-full">
                  {STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
                </Select>
              </div>
              <div>
                <Label>Follow-up date</Label>
                <div className="flex gap-2">
                  <Input type="date" value={follow} onChange={(e) => setFollow(e.target.value)} />
                  <Button onClick={() => update.mutate({ followUpAt: follow || null })} disabled={follow === (o.followUpAt?.slice(0, 10) ?? '')}>Set</Button>
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Context, what you discussed, next step…" />
                <div className="mt-2 flex justify-end">
                  <Button size="sm" onClick={() => update.mutate({ notes })} disabled={notes === o.notes} loading={update.isPending}>Save notes</Button>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-4">
                <Button size="sm" variant="link" asChild>
                  <Link to={`/app/founders/${o.founder.id}`} onClick={onClose}>Open founder profile</Link>
                </Button>
                <ConfirmDialog
                  title="Remove from pipeline?"
                  description="Deletes this outreach record and its timeline. Drafts and saved status are kept."
                  trigger={<Button size="sm" variant="ghost" className="text-danger"><Trash2 /> Delete</Button>}
                  onConfirm={async () => {
                    await api.del(`/outreach/${id}`);
                    invalidate();
                    toast.success('Removed from pipeline');
                    onClose();
                  }}
                />
              </div>
            </div>
            <div>
              <Label>Timeline</Label>
              <form
                className="mb-3 flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (note.trim()) addNote.mutate();
                }}
              >
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Log an update…" />
                <Button type="submit" size="icon" aria-label="Add note" loading={addNote.isPending}><MessageSquarePlus /></Button>
              </form>
              <ol className="max-h-[360px] space-y-0 overflow-y-auto pr-1">
                {o.activities?.map((a, i) => (
                  <li key={a.id} className="relative flex gap-3 pb-4">
                    {i < (o.activities?.length ?? 0) - 1 && <span className="absolute left-[4px] top-3 h-full w-px bg-line" />}
                    <span className="relative mt-1.5 size-2 shrink-0 rounded-full ring-2 ring-surface" style={{ background: STATUS_META[a.toStatus ?? (a.type === 'TEST_SENT' ? 'TEST_SENT' : 'DISCOVERED')]?.dot ?? '#a8a29e' }} />
                    <div className="text-[12.5px]">
                      <div className="text-ink-2">{a.message}</div>
                      <div className="text-[11.5px] text-faint">{new Date(a.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
