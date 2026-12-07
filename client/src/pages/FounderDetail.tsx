import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, Bookmark, BookmarkCheck, Building2, Copy, ExternalLink, EyeOff, Eye, GraduationCap, Briefcase, KanbanSquare, Mail, ShieldCheck, ShieldQuestion, Sparkles, Info } from 'lucide-react';
import { api } from '@/services/api';
import { Avatar, Badge, Card, CardHeader, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/states';
import { ScoreRing } from '@/components/ui/score';
import { MatchBreakdown, MatchReasons } from '@/components/MatchExplain';
import { useFounderActions } from '@/hooks/useFounderActions';
import { fmtDate, timeAgo } from '@/lib/utils';
import { CONTACT_META, STATUS_META } from '@/utils/profile';
import type { FounderDetail } from '@/types';

export default function FounderDetailPage() {
  const { id = '' } = useParams();
  const q = useQuery({ queryKey: ['founder', id], queryFn: () => api.get<FounderDetail>(`/founders/${id}`) });
  const a = useFounderActions();
  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>;
  if (!q.data) return <div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-72" /></div>;
  const f = q.data;
  const profileLink = f.profileUrl ?? f.evidenceUrl ?? f.startup.website;
  const copy = async (text: string, what: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  };

  return (
    <>
      <Link to="/app/founders" className="mb-4 inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> All founders
      </Link>

      <Card className="mb-6 p-5">
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <div className="flex flex-1 items-center gap-4">
            <Avatar name={f.name} className="size-14 text-[17px]" />
            <div className="min-w-0">
              <h1 className="text-[21px] font-semibold tracking-[-0.01em]">{f.name}</h1>
              <p className="text-[13.5px] text-ink-2">
                {f.designation} at{' '}
                <Link to={`/app/startups/${f.startup.slug}`} className="font-medium text-ink hover:text-accent-ink">
                  {f.startup.name}
                </Link>
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone="outline">{f.startup.industry}</Badge>
                <Badge tone="outline">{f.startup.headquarters}</Badge>
                {f.outreach && <Badge tone={STATUS_META[f.outreach.status].tone}>{STATUS_META[f.outreach.status].label}</Badge>}
                {f.match?.dismissed && <Badge tone="warn">Marked not relevant</Badge>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => a.save.mutate({ id: f.id, saved: f.saved })} loading={a.save.isPending}>
              {f.saved ? <BookmarkCheck className="text-accent" /> : <Bookmark />} {f.saved ? 'Saved' : 'Save'}
            </Button>
            <Button onClick={() => a.addToOutreach.mutate(f.id)} disabled={!!f.outreach} loading={a.addToOutreach.isPending}>
              <KanbanSquare /> {f.outreach ? 'In pipeline' : 'Add to outreach'}
            </Button>
            <Button variant="primary" onClick={() => a.generate.mutate(f.id)} loading={a.generate.isPending}>
              <Mail /> Generate email
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <Sparkles className="size-4 text-accent" /> Why {f.name.split(' ')[0]} is relevant to you
                </span>
              }
              description="Every statement below is generated from a fact in your profile or our record of this founder."
              action={
                f.match && (
                  <Button size="sm" variant="ghost" onClick={() => a.dismiss.mutate({ id: f.id, dismissed: f.match!.dismissed })}>
                    {f.match.dismissed ? <Eye /> : <EyeOff />} {f.match.dismissed ? 'Restore' : 'Not relevant'}
                  </Button>
                )
              }
            />
            {f.match ? (
              <div className="grid gap-6 p-5 md:grid-cols-[160px_1fr]">
                <div className="flex flex-col items-center gap-2 md:border-r md:border-line md:pr-6">
                  <ScoreRing score={f.match.score} size={96} />
                  <span className="text-[12px] text-muted">match score</span>
                  <span className="text-[11px] text-faint">computed {timeAgo(f.match.computedAt)}</span>
                </div>
                <MatchReasons match={f.match} />
              </div>
            ) : (
              <p className="p-5 text-[13px] text-muted">No score yet. Complete your profile to compute matches.</p>
            )}
            {f.match && (
              <div className="border-t border-line p-5">
                <div className="mb-3 text-[11.5px] font-medium text-muted">Score breakdown (points / weight)</div>
                <MatchBreakdown match={f.match} />
              </div>
            )}
          </Card>

          <Card>
            <CardHeader title="Background" description="Only facts we hold with a source. Empty means unknown, not absent." />
            <div className="grid gap-5 p-5 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-muted">
                  <Briefcase className="size-3.5" /> Experience
                </div>
                <ul className="space-y-1.5 text-[13px]">
                  <li>
                    <span className="font-medium">{f.designation}</span>, {f.startup.name}
                    <span className="text-muted"> · since {f.startup.foundedYear ?? '—'}</span>
                  </li>
                  {f.previousCompanies.map((c) => (
                    <li key={c} className="text-ink-2">Previously at {c}</li>
                  ))}
                  {!f.previousCompanies.length && <li className="text-faint">Previous employers not recorded</li>}
                </ul>
              </div>
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-muted">
                  <GraduationCap className="size-3.5" /> Education
                </div>
                <ul className="space-y-1.5 text-[13px]">
                  {f.education.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                  {!f.education.length && <li className="text-faint">Not recorded</li>}
                </ul>
              </div>
              {f.expertise.length > 0 && (
                <div className="sm:col-span-2">
                  <div className="mb-2 text-[12px] font-medium text-muted">Known for</div>
                  <div className="flex flex-wrap gap-1.5">{f.expertise.map((x) => <Badge key={x}>{x}</Badge>)}</div>
                </div>
              )}
              {f.colleagues.length > 0 && (
                <div className="sm:col-span-2">
                  <div className="mb-2 text-[12px] font-medium text-muted">Co-founders</div>
                  <div className="flex flex-wrap gap-2">
                    {f.colleagues.map((c) => (
                      <Link key={c.id} to={`/app/founders/${c.id}`} className="inline-flex items-center gap-2 rounded-md border border-line px-2 py-1 text-[12.5px] hover:border-line-strong">
                        <Avatar name={c.name} className="size-5 text-[9px]" /> {c.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title={<span className="flex items-center gap-2"><Building2 className="size-4 text-muted" /> {f.startup.name}</span>} />
            <div className="space-y-3 p-5 text-[13px]">
              <p className="text-ink-2">{f.startup.description}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" asChild>
                  <a href={f.startup.website} target="_blank" rel="noreferrer">
                    Website <ExternalLink />
                  </a>
                </Button>
                <Button size="sm" variant="ghost" onClick={() => copy(profileLink, 'Public profile URL')}>
                  <Copy /> Copy profile URL
                </Button>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Contact & verification" description={`Mail provider: ${f.mailProvider}`} />
            <div className="space-y-3 p-5">
              {f.contacts.length === 0 && <p className="text-[13px] text-muted">No contact candidates.</p>}
              {f.contacts.map((c) => (
                <div key={c.id} className="rounded-md border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <code className="truncate text-[12.5px]">{c.email}</code>
                    <Badge tone={CONTACT_META[c.status]?.tone}>{CONTACT_META[c.status]?.label}</Badge>
                  </div>
                  <p className="mt-1.5 text-[12px] text-muted">{c.evidence}</p>
                  <p className="mt-1 text-[11.5px] text-faint">
                    {c.method === 'PATTERN_CANDIDATE' ? 'Pattern candidate, not a confirmed address' : 'Published publicly'} · checked {fmtDate(c.checkedAt)}
                  </p>
                </div>
              ))}
              <div className="flex gap-2 rounded-md bg-canvas p-3 text-[12px] text-muted">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                Emails are never sent to founders from this tool. Candidate addresses illustrate the finding method; MX checked means the domain accepts mail, not that the mailbox exists.
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title="Source" />
            <div className="space-y-2 p-5 text-[12.5px]">
              <div className="flex items-center gap-2">
                {f.nameOnSite ? <ShieldCheck className="size-4 text-accent" /> : <ShieldQuestion className="size-4 text-warn" />}
                {f.nameOnSite ? (
                  <span>
                    Name found on{' '}
                    <a className="text-accent-ink underline" href={f.evidenceUrl!} target="_blank" rel="noreferrer">
                      company page
                    </a>
                  </span>
                ) : f.nameOnSite === false ? (
                  'Name not found on fetched company pages (may be JS-rendered)'
                ) : (
                  'Evidence check not run'
                )}
              </div>
              <a href={f.sourceUrl} target="_blank" rel="noreferrer" className="block break-all text-accent-ink hover:underline">
                {f.sourceUrl}
              </a>
              <div className="text-faint">Last verified {fmtDate(f.lastVerifiedAt)}</div>
            </div>
          </Card>

          {f.drafts.length > 0 && (
            <Card>
              <CardHeader title="Your drafts" />
              <ul className="divide-y divide-line">
                {f.drafts.map((d) => (
                  <li key={d.id}>
                    <Link to={`/app/emails/${d.id}`} className="flex items-center justify-between gap-2 px-5 py-2.5 text-[13px] hover:bg-subtle">
                      <span className="truncate">{d.subject}</span>
                      <Badge tone={d.status === 'DRAFT' ? 'neutral' : 'info'}>{d.status === 'TEST_SENT' ? 'Test sent' : d.status === 'APPROVED' ? 'Approved' : 'Draft'}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
