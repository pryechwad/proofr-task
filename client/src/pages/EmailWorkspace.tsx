import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Copy, Eye, Inbox, Mail, RefreshCw, Save, Send, ShieldCheck, Sparkles, Trash2, ExternalLink, Info, ArrowLeft } from 'lucide-react';
import { api } from '@/services/api';
import { Avatar, Badge, Card, CardHeader, Input, Label, Select, Skeleton, Textarea } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState, ErrorState, PageHeader } from '@/components/ui/states';
import { cn, timeAgo, fmtDate } from '@/lib/utils';
import type { Draft } from '@/types';

const DRAFT_BADGE = { DRAFT: { label: 'Draft', tone: 'neutral' as const }, APPROVED: { label: 'Approved', tone: 'info' as const }, TEST_SENT: { label: 'Test sent', tone: 'accent' as const } };

export default function EmailWorkspacePage() {
  const { id } = useParams();
  const list = useQuery({ queryKey: ['emails'], queryFn: () => api.get<Draft[]>('/emails') });
  return (
    <>
      <PageHeader title="Email workspace" description="Every draft is built from facts you and the founder actually share. Review, edit, approve, then test-send to yourself." />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <Card className={cn('overflow-hidden lg:block', id && 'hidden')}>
          <CardHeader title="Drafts" description={list.data ? `${list.data.length} total` : undefined} />
          {list.isError ? (
            <ErrorState error={list.error} onRetry={() => list.refetch()} />
          ) : list.isLoading ? (
            <div className="space-y-2 p-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : !list.data?.length ? (
            <EmptyState className="py-10" icon={Inbox} title="No drafts yet" description="Generate one from any founder's profile or your matches." action={<Button asChild size="sm" variant="primary"><Link to="/app/matches">Go to matches</Link></Button>} />
          ) : (
            <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto">
              {list.data.map((d) => (
                <li key={d.id}>
                  <Link to={`/app/emails/${d.id}`} className={cn('block px-4 py-3 transition-colors hover:bg-subtle', d.id === id && 'bg-accent-soft/50 hover:bg-accent-soft/60')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-medium">{d.founder.name}</span>
                      <Badge tone={DRAFT_BADGE[d.status].tone}>{DRAFT_BADGE[d.status].label}</Badge>
                    </div>
                    <div className="truncate text-[12.5px] text-ink-2">{d.subject}</div>
                    <div className="text-[11.5px] text-faint">
                      {d.founder.startup.name} · {timeAgo(d.updatedAt)}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className={cn(!id && 'hidden lg:block')}>
          {id ? (
            <DraftEditor id={id} key={id} />
          ) : (
            <Card>
              <EmptyState icon={Mail} title="Select a draft" description="Pick a draft on the left, or generate a new one from a founder's profile." />
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function DraftEditor({ id }: { id: string }) {
  const qc = useQueryClient();
  const nav = useNavigate();
  const q = useQuery({ queryKey: ['emails', id], queryFn: () => api.get<Draft>(`/emails/${id}`) });
  const cfg = useQuery({ queryKey: ['emails', 'config'], queryFn: () => api.get<{ mode: 'brevo' | 'smtp' | 'ethereal' | 'disabled'; accountEmail: string; allowlist: string[]; ai?: { enabled: boolean; provider: string | null; model: string | null } }>('/emails/config') });
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [preview, setPreview] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [sendTo, setSendTo] = useState('');
  const [sent, setSent] = useState<{ to: string; mode: string; previewUrl: string | null } | null>(null);
  const [tone, setTone] = useState<'natural' | 'concise' | 'warm' | 'confident'>('natural');

  useEffect(() => {
    if (q.data) {
      setSubject(q.data.subject);
      setBody(q.data.body);
    }
  }, [q.data]);

  const dirty = !!q.data && (subject !== q.data.subject || body !== q.data.body);
  const refresh = (d: Draft) => {
    qc.setQueryData(['emails', id], d);
    qc.invalidateQueries({ queryKey: ['emails'], exact: true });
    for (const k of ['analytics', 'outreach', 'founder', 'saved']) qc.invalidateQueries({ queryKey: [k] });
  };
  const onError = (e: Error) => toast.error(e.message);

  const save = useMutation({ mutationFn: () => api.put<Draft>(`/emails/${id}`, { subject, body }), onSuccess: (d) => { refresh(d); toast.success('Draft saved'); }, onError });
  const regen = useMutation({ mutationFn: () => api.post<Draft>(`/emails/${id}/regenerate`), onSuccess: (d) => { refresh(d); toast.success('Regenerated with a new phrasing (same facts)'); }, onError });
  const ai = cfg.data?.ai;
  const aiRewrite = useMutation({
    mutationFn: async () => {
      if (dirty) await api.put(`/emails/${id}`, { subject, body });
      return api.post<{ draft: Draft; previous: { subject: string; body: string }; provider: string }>(`/emails/${id}/ai-rewrite`, { tone });
    },
    onSuccess: (r) => {
      refresh(r.draft);
      toast.success(`Rewritten with ${r.provider}. Every detail was checked against your facts.`, {
        duration: 10_000,
        action: {
          label: 'Undo',
          onClick: () => api.put<Draft>(`/emails/${id}`, r.previous).then((d) => { refresh(d); toast.success('Restored the previous version'); }, onError),
        },
      });
    },
    onError,
  });
  const approve = useMutation({
    mutationFn: async () => {
      if (dirty) await api.put(`/emails/${id}`, { subject, body });
      return api.post<Draft>(`/emails/${id}/approve`);
    },
    onSuccess: (d) => { refresh(d); toast.success('Approved'); },
    onError,
  });
  const testSend = useMutation({
    mutationFn: async () => {
      if (dirty) await api.put(`/emails/${id}`, { subject, body });
      return api.post<{ to: string; mode: string; previewUrl: string | null; draft: Draft }>(`/emails/${id}/test-send`, sendTo ? { to: sendTo } : {});
    },
    onSuccess: (r) => {
      refresh(r.draft);
      setSent(r);
      toast.success(`Test email sent to ${r.to}`);
    },
    onError,
  });

  const facts = useMemo(() => (q.data?.facts ?? {}) as Record<string, unknown>, [q.data]);
  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>;
  if (!q.data) return <Skeleton className="h-[520px]" />;
  const d = q.data;
  const words = body.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <Link to="/app/emails" className="inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink lg:hidden">
        <ArrowLeft className="size-3.5" /> All drafts
      </Link>
      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Avatar name={d.founder.name} />
            <div>
              <div className="text-[13.5px] font-medium">
                To: <Link to={`/app/founders/${d.founderId}`} className="hover:text-accent-ink">{d.founder.name}</Link>
                <span className="font-normal text-muted"> · {d.founder.designation}, {d.founder.startup.name}</span>
              </div>
              <div className="text-[12px] text-faint">
                Variant {d.variant + 1} · updated {timeAgo(d.updatedAt)}
                {d.testSentAt && ` · test-sent to ${d.testSentTo} ${fmtDate(d.testSentAt, { day: 'numeric', month: 'short' })}`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {dirty && <Badge tone="warn">Unsaved changes</Badge>}
            <Badge tone={DRAFT_BADGE[d.status].tone}>{DRAFT_BADGE[d.status].label}</Badge>
          </div>
        </div>
        <div className="space-y-4 p-5">
          <div>
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={200} />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <Label htmlFor="body">Body</Label>
              <span className={cn('text-[11.5px] tabular', words > 160 ? 'text-warn' : 'text-faint')}>{words} words{words > 160 ? ': founders skim, aim for under 150' : ''}</span>
            </div>
            <Textarea id="body" rows={14} value={body} onChange={(e) => setBody(e.target.value)} className="font-[450] leading-[1.7]" />
            {ai?.enabled && (
              <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-faint">
                <Sparkles className="size-3" /> AI rewrites ({ai.provider}) only use the facts on this page. The server rejects any name, number or link it can't trace back to them, and you approve every word.
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-canvas/60 px-5 py-3">
          {dirty ? (
            <ConfirmDialog
              title="Discard your edits and regenerate?"
              description="Regenerating writes a new phrasing from the same facts and replaces your current text."
              confirmLabel="Regenerate"
              destructive={false}
              trigger={<Button variant="ghost" loading={regen.isPending}><RefreshCw /> Regenerate</Button>}
              onConfirm={() => regen.mutateAsync()}
            />
          ) : (
            <Button variant="ghost" onClick={() => regen.mutate()} loading={regen.isPending}>
              <RefreshCw /> Regenerate
            </Button>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-line bg-surface p-0.5" title={ai?.enabled ? `Re-phrase with ${ai.provider} using only the facts below` : 'AI rewrite is not configured on this server'}>
            <Button variant="ghost" size="sm" onClick={() => aiRewrite.mutate()} loading={aiRewrite.isPending} disabled={!ai?.enabled} className="text-accent-ink">
              <Sparkles /> Rewrite with AI
            </Button>
            <Select aria-label="AI tone" value={tone} onChange={(e) => setTone(e.target.value as typeof tone)} disabled={!ai?.enabled} className="h-8 w-[112px] border-0 bg-transparent text-[12.5px] shadow-none">
              <option value="natural">Natural</option>
              <option value="concise">Concise</option>
              <option value="warm">Warm</option>
              <option value="confident">Confident</option>
            </Select>
          </div>
          <Button variant="ghost" onClick={() => setPreview(true)}>
            <Eye /> Preview
          </Button>
          <Button
            variant="ghost"
            onClick={async () => {
              await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
              toast.success('Copied subject and body');
            }}
          >
            <Copy /> Copy
          </Button>
          <ConfirmDialog
            title="Delete this draft?"
            description="This can't be undone. Your outreach history is kept."
            trigger={<Button variant="ghost" aria-label="Delete draft"><Trash2 /></Button>}
            onConfirm={async () => {
              await api.del(`/emails/${id}`);
              qc.invalidateQueries({ queryKey: ['emails'] });
              toast.success('Draft deleted');
              nav('/app/emails');
            }}
          />
          <div className="ml-auto flex flex-wrap gap-2">
            <Button onClick={() => save.mutate()} disabled={!dirty || !subject.trim() || !body.trim()} loading={save.isPending}>
              <Save /> Save draft
            </Button>
            <Button onClick={() => approve.mutate()} disabled={d.status !== 'DRAFT' && !dirty} loading={approve.isPending}>
              <CheckCircle2 /> {d.status === 'DRAFT' || dirty ? 'Approve' : 'Approved'}
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setSent(null);
                setSendTo('');
                setSendOpen(true);
              }}
            >
              <Send /> Test send
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title={<span className="flex items-center gap-2"><ShieldCheck className="size-4 text-accent" /> Facts this draft is built from</span>} description="Nothing outside this list is claimed. Edit your profile to change them." />
        <dl className="grid gap-x-6 gap-y-2 px-5 py-4 text-[12.5px] sm:grid-cols-2">
          {(
            [
              ['Shared education', facts.sharedEducation],
              ['Shared companies', facts.sharedCompanies],
              ['Shared skills', facts.sharedSkills],
              ['Your experience used', facts.topExperience],
              ['Your project used', facts.topProject],
              ['Purpose', facts.purpose],
            ] as [string, unknown][]
          ).map(([k, v]) => (
            <div key={k} className="flex gap-2">
              <dt className="w-36 shrink-0 text-muted">{k}</dt>
              <dd className="text-ink-2">{Array.isArray(v) ? (v.length ? v.join(', ') : <span className="text-faint">none</span>) : v ? String(v) : <span className="text-faint">none</span>}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent title="Preview" description="How the email will read in an inbox." wide>
          <div className="rounded-lg border border-line">
            <div className="space-y-1 border-b border-line bg-canvas px-4 py-3 text-[12.5px]">
              <div><span className="text-muted">From:</span> {cfg.data?.accountEmail}</div>
              <div><span className="text-muted">To:</span> {d.founder.name} (never sent from this tool)</div>
              <div><span className="text-muted">Subject:</span> <span className="font-medium">{subject}</span></div>
            </div>
            <div className="whitespace-pre-wrap px-4 py-4 text-[14px] leading-[1.7]">{body}</div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={sendOpen} onOpenChange={setSendOpen}>
        <DialogContent title="Send a test email" description="The server only allows your own account email (or an admin-allowlisted address). It will never go to the founder.">
          {sent ? (
            <div className="space-y-3 text-[13px]">
              <div className="flex items-center gap-2 text-accent-ink">
                <CheckCircle2 className="size-5" /> Sent to {sent.to}
              </div>
              {sent.mode === 'ethereal' ? (
                <p className="text-muted">
                  SMTP isn't configured, so this went to a disposable <strong>Ethereal</strong> sandbox inbox (not delivered to a real mailbox).{' '}
                  {sent.previewUrl && (
                    <a className="inline-flex items-center gap-1 text-accent-ink underline" href={sent.previewUrl} target="_blank" rel="noreferrer">
                      Open the sent message <ExternalLink className="size-3" />
                    </a>
                  )}
                </p>
              ) : (
                <p className="text-muted">Delivered via your configured SMTP server. Check your inbox.</p>
              )}
              <div className="flex justify-end">
                <Button onClick={() => setSendOpen(false)}>Done</Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label>Recipient</Label>
                <Input value={sendTo || cfg.data?.accountEmail || ''} onChange={(e) => setSendTo(e.target.value)} />
                <p className="mt-1 text-[12px] text-faint">Defaults to your account email. Other addresses are rejected by the server unless allowlisted.</p>
              </div>
              <div className="flex gap-2 rounded-md bg-canvas p-3 text-[12px] text-muted">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                {cfg.data?.mode === 'brevo'
                  ? 'Sending through Brevo, only to your own account email.'
                  : cfg.data?.mode === 'smtp'
                  ? 'Sending through your configured SMTP server.'
                  : cfg.data?.mode === 'ethereal'
                    ? 'No SMTP configured: the test goes to an Ethereal sandbox inbox you can open in the browser.'
                    : 'Email sending is disabled on this server; use Copy instead.'}
                {dirty && ' Your unsaved edits will be saved first.'}
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setSendOpen(false)}>Cancel</Button>
                <Button variant="primary" loading={testSend.isPending} onClick={() => testSend.mutate()} disabled={cfg.data?.mode === 'disabled'}>
                  <Send /> Send test
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
