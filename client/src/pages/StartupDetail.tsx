import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, ExternalLink, Globe, MapPin, Calendar, Layers, Users, Trash2, ShieldCheck, ShieldAlert, Mail } from 'lucide-react';
import { api } from '@/services/api';
import { Avatar, Badge, Card, CardHeader, CompanyLogo, Skeleton } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/states';
import { ScorePill } from '@/components/ui/score';
import { fmtDate } from '@/lib/utils';
import type { FounderContact, Startup } from '@/types';

type Detail = Startup & {
  source: { name: string; description: string; kind: string } | null;
  founders: { id: string; name: string; designation: string; education: string[]; previousCompanies: string[]; nameOnSite: boolean | null; evidenceUrl: string | null; contacts: FounderContact[]; matches: { score: number }[] }[];
};

export function Meta({ icon: Icon, label, children }: { icon: typeof Globe; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className="mt-0.5 size-4 shrink-0 text-faint" />
      <div className="min-w-0">
        <div className="text-[11.5px] text-faint">{label}</div>
        <div className="text-[13px] text-ink">{children}</div>
      </div>
    </div>
  );
}

export default function StartupDetailPage() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['startup', id], queryFn: () => api.get<Detail>(`/startups/${id}`) });
  if (q.isError) return <Card><ErrorState error={q.error} onRetry={() => q.refetch()} /></Card>;
  if (!q.data) return <div className="space-y-4"><Skeleton className="h-8 w-60" /><Skeleton className="h-40" /><Skeleton className="h-60" /></div>;
  const s = q.data;

  return (
    <>
      <Link to="/app/startups" className="mb-4 inline-flex items-center gap-1 text-[12.5px] text-muted hover:text-ink">
        <ArrowLeft className="size-3.5" /> All startups
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-4">
          <CompanyLogo name={s.name} website={s.website} className="size-12 rounded-xl text-[18px]" />
          <div>
            <h1 className="text-[20px] font-semibold">{s.name}</h1>
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Badge tone="accent">{s.industry}</Badge>
              <Badge tone="outline">{s.stage}</Badge>
              {s.ownerId ? <Badge tone="info">Your import</Badge> : <Badge tone="outline">Curated sample</Badge>}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <a href={s.website} target="_blank" rel="noreferrer">
              <Globe /> Website
            </a>
          </Button>
          {s.ownerId && (
            <ConfirmDialog
              title={`Delete ${s.name}?`}
              description="This removes the imported startup, its founders and any of your drafts or outreach for them."
              trigger={<Button variant="secondary"><Trash2 /> Delete</Button>}
              onConfirm={async () => {
                await api.del(`/startups/${s.id}`);
                qc.invalidateQueries();
                toast.success('Startup deleted');
                nav('/app/startups');
              }}
            />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="p-5">
            <p className="text-[14px] leading-relaxed text-ink-2">{s.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {s.tags.map((t) => <Badge key={t}>{t}</Badge>)}
            </div>
            {s.techKeywords.length > 0 && (
              <div className="mt-4 border-t border-line pt-4">
                <div className="mb-2 text-[11.5px] text-faint">Stack & focus areas used for matching</div>
                <div className="flex flex-wrap gap-1.5">{s.techKeywords.map((t) => <Badge key={t} tone="outline">{t}</Badge>)}</div>
              </div>
            )}
          </Card>
          <Card>
            <CardHeader title={`Founders (${s.founders.length})`} description="Scores are specific to your profile" />
            <ul className="divide-y divide-line">
              {s.founders.map((f) => (
                <li key={f.id}>
                  <Link to={`/app/founders/${f.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-subtle">
                    <Avatar name={f.name} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-medium">{f.name}</div>
                      <div className="truncate text-[12.5px] text-muted">
                        {f.designation}
                        {f.education.length ? ` · ${f.education.join(', ')}` : ''}
                        {f.previousCompanies.length ? ` · ex-${f.previousCompanies.join(', ')}` : ''}
                      </div>
                    </div>
                    {f.nameOnSite && (
                      <span title="Name found on the company's own website" className="hidden sm:inline">
                        <ShieldCheck className="size-4 text-accent" />
                      </span>
                    )}
                    <ScorePill score={f.matches[0]?.score} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="space-y-6">
          <Card className="px-5 py-2">
            <Meta icon={MapPin} label="Headquarters">{s.headquarters}</Meta>
            <Meta icon={Calendar} label="Founded">{s.foundedYear ?? 'Unknown'}</Meta>
            <Meta icon={Users} label="Team size">{s.sizeRange || 'Unknown'}</Meta>
            <Meta icon={Layers} label="Funding">{s.fundingInfo || 'Not recorded'}</Meta>
          </Card>
          <Card>
            <CardHeader title="Source & verification" />
            <div className="space-y-3 px-5 py-4 text-[12.5px]">
              <div>
                <div className="text-faint">Source</div>
                <div className="text-ink-2">{s.source?.name ?? 'Unknown'}</div>
                <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 break-all text-accent-ink hover:underline">
                  {s.sourceUrl} <ExternalLink className="size-3" />
                </a>
              </div>
              <div className="flex items-center gap-2">
                {s.websiteStatus === 'REACHABLE' ? <ShieldCheck className="size-4 text-accent" /> : <ShieldAlert className="size-4 text-warn" />}
                <span>
                  Website {s.websiteStatus === 'UNCHECKED' ? 'not yet checked' : s.websiteStatus === 'REACHABLE' ? 'reachable' : 'blocked our check or unreachable'}
                  {s.websiteTitle && <span className="block text-faint">“{s.websiteTitle}”</span>}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className={s.mxStatus === 'MX_FOUND' ? 'size-4 text-accent' : 'size-4 text-warn'} />
                <span>
                  {s.mxStatus === 'MX_FOUND' ? `Domain accepts email (${s.mxHosts[0]})` : s.mxStatus === 'NO_MX' ? 'No MX records found' : 'MX not yet checked'}
                </span>
              </div>
              <div className="text-faint">Last verified: {fmtDate(s.lastVerifiedAt)}</div>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
