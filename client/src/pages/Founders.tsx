import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { api } from '@/services/api';
import { Avatar, Badge, Card, Select } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { EmptyState, ErrorState, LoadingRows, PageHeader } from '@/components/ui/states';
import { MultiSelect, Pagination, SearchInput, useUrlState } from '@/components/Filters';
import { ScorePill } from '@/components/ui/score';
import { FounderRowActions } from '@/components/FounderActions';
import { CONTACT_META, STATUS_META } from '@/utils/profile';
import type { Facet, FounderListItem, Paged } from '@/types';

export default function FoundersPage() {
  const u = useUrlState();
  const nav = useNavigate();
  const params = {
    q: u.get('q'),
    industry: u.getList('industry'),
    stage: u.getList('stage'),
    location: u.getList('location'),
    minScore: u.get('minScore') || undefined,
    contact: u.get('contact') || 'any',
    recentDays: u.get('recentDays') || undefined,
    includeDismissed: u.get('includeDismissed') || undefined,
    sort: u.get('sort') || 'score',
    page: u.page,
    pageSize: 20,
  };
  const list = useQuery({ queryKey: ['founders', params], queryFn: () => api.get<Paged<FounderListItem>>('/founders', params), placeholderData: (p) => p });
  const facets = useQuery({ queryKey: ['startups', 'facets'], queryFn: () => api.get<{ industries: Facet[]; stages: Facet[]; locations: Facet[] }>('/startups/facets') });
  const anyFilter = params.q || params.industry.length || params.stage.length || params.location.length || params.minScore || params.contact !== 'any' || params.recentDays;

  return (
    <>
      <PageHeader title="Discover founders" description="Every founder in your database, scored against your profile. Contact status shows only checks we actually ran." />
      <div className="mb-4 flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
        <SearchInput value={params.q} onChange={(q) => u.set({ q })} placeholder="Search founder, role, startup…" />
        <div className="flex flex-wrap gap-2">
          <MultiSelect label="Industry" options={facets.data?.industries ?? []} value={params.industry} onChange={(v) => u.set({ industry: v })} />
          <MultiSelect label="Stage" options={facets.data?.stages ?? []} value={params.stage} onChange={(v) => u.set({ stage: v })} />
          <MultiSelect label="Location" options={facets.data?.locations ?? []} value={params.location} onChange={(v) => u.set({ location: v })} />
          <Select value={params.minScore ?? ''} onChange={(e) => u.set({ minScore: e.target.value })} aria-label="Minimum match">
            <option value="">Any match</option>
            <option value="20">≥ 20% match</option>
            <option value="40">≥ 40% match</option>
            <option value="60">≥ 60% match</option>
          </Select>
          <Select value={params.contact} onChange={(e) => u.set({ contact: e.target.value === 'any' ? '' : e.target.value })} aria-label="Contact availability">
            <option value="any">Any contact status</option>
            <option value="available">Contact candidate checked</option>
            <option value="none">No checked contact</option>
          </Select>
          <Select value={params.recentDays ?? ''} onChange={(e) => u.set({ recentDays: e.target.value })} aria-label="Recently added">
            <option value="">Added any time</option>
            <option value="7">Added in last 7 days</option>
            <option value="30">Added in last 30 days</option>
          </Select>
          {anyFilter ? (
            <Button variant="ghost" onClick={() => u.set({ q: '', industry: [], stage: [], location: [], minScore: '', contact: '', recentDays: '' })}>
              Clear
            </Button>
          ) : null}
        </div>
        <div className="flex items-center gap-3 lg:ml-auto">
          <label className="flex items-center gap-1.5 text-[12.5px] text-muted">
            <input type="checkbox" checked={!!params.includeDismissed} onChange={(e) => u.set({ includeDismissed: e.target.checked ? 'true' : '' })} className="accent-[var(--color-accent)]" />
            Show hidden
          </label>
          <Select value={params.sort} onChange={(e) => u.set({ sort: e.target.value })} aria-label="Sort">
            <option value="score">Best match</option>
            <option value="name">Name A–Z</option>
            <option value="recent">Recently added</option>
          </Select>
        </div>
      </div>

      <Card className="overflow-hidden">
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isLoading ? (
          <LoadingRows rows={8} />
        ) : !list.data?.items.length ? (
          <EmptyState icon={Users} title="No founders found" description="Loosen your filters, or import more startups from the Startups page." />
        ) : (
          <>
            <ul className="divide-y divide-line">
              {list.data.items.map((f) => (
                <li
                  key={f.id}
                  onClick={() => nav(`/app/founders/${f.id}`)}
                  className={`flex cursor-pointer flex-col gap-3 px-4 py-3.5 transition-colors hover:bg-subtle sm:flex-row sm:items-center sm:px-5 ${f.dismissed ? 'opacity-55' : ''}`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={f.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <Link to={`/app/founders/${f.id}`} onClick={(e) => e.stopPropagation()} className="text-[13.5px] font-medium hover:text-accent-ink">
                          {f.name}
                        </Link>
                        <span className="text-[12.5px] text-muted">
                          {f.designation} · <span className="text-ink-2">{f.startup.name}</span>
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[12.5px] text-muted">{f.headline ?? f.startup.description}</div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Badge tone="outline">{f.startup.industry}</Badge>
                        <Badge tone="outline">{f.startup.headquarters}</Badge>
                        <Badge tone="outline">{f.startup.stage}</Badge>
                        <Badge tone={CONTACT_META[f.contactStatus]?.tone ?? 'outline'}>{CONTACT_META[f.contactStatus]?.label ?? f.contactStatus}</Badge>
                        {f.outreach && <Badge tone={STATUS_META[f.outreach.status].tone}>{STATUS_META[f.outreach.status].label}</Badge>}
                        {f.dismissed && <Badge tone="warn">Hidden</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <ScorePill score={f.score} />
                    <FounderRowActions id={f.id} saved={f.saved} dismissed={f.dismissed} inOutreach={!!f.outreach} />
                  </div>
                </li>
              ))}
            </ul>
            <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={(page) => u.set({ page }, false)} />
          </>
        )}
      </Card>
    </>
  );
}
