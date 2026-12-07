import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Building2, Download, ExternalLink, FileSpreadsheet, Upload, CheckCircle2, ShieldCheck } from 'lucide-react';
import { api } from '@/services/api';
import { Badge, Card, CompanyLogo, Select } from '@/components/ui/primitives';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { EmptyState, ErrorState, LoadingRows, PageHeader } from '@/components/ui/states';
import { MultiSelect, Pagination, SearchInput, useUrlState } from '@/components/Filters';
import { downloadBlob, fmtDate } from '@/lib/utils';
import type { Facet, Paged, Startup } from '@/types';

type StartupRow = Startup & { founders: { id: string; name: string; designation: string }[] };

export default function StartupsPage() {
  const u = useUrlState();
  const params = { q: u.get('q'), industry: u.getList('industry'), stage: u.getList('stage'), location: u.getList('location'), sort: u.get('sort') || 'name', page: u.page, pageSize: 15 };
  const list = useQuery({ queryKey: ['startups', params], queryFn: () => api.get<Paged<StartupRow>>('/startups', params), placeholderData: (p) => p });
  const facets = useQuery({ queryKey: ['startups', 'facets'], queryFn: () => api.get<{ industries: Facet[]; stages: Facet[]; locations: Facet[] }>('/startups/facets') });
  const [importOpen, setImportOpen] = useState(false);
  const filtered = params.q || params.industry.length || params.stage.length || params.location.length;

  const exportCsv = async () => {
    try {
      const blob = await api.blob('/startups/export', { q: params.q, industry: params.industry, stage: params.stage, location: params.location });
      downloadBlob(blob, `indian-startups-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <>
      <PageHeader
        title="Discover startups"
        description="A curated, source-attributed database of Indian startups, re-checked against each company's live website and DNS."
        actions={
          <>
            <Button onClick={() => setImportOpen(true)}>
              <Upload /> Import CSV
            </Button>
            <Button onClick={exportCsv}>
              <Download /> Export
            </Button>
          </>
        }
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <SearchInput value={params.q} onChange={(q) => u.set({ q })} placeholder="Search name, description, founder…" />
        <div className="flex flex-wrap gap-2">
          <MultiSelect label="Industry" options={facets.data?.industries ?? []} value={params.industry} onChange={(v) => u.set({ industry: v })} />
          <MultiSelect label="Stage" options={facets.data?.stages ?? []} value={params.stage} onChange={(v) => u.set({ stage: v })} />
          <MultiSelect label="Location" options={facets.data?.locations ?? []} value={params.location} onChange={(v) => u.set({ location: v })} />
          {filtered ? (
            <Button variant="ghost" onClick={() => u.set({ q: '', industry: [], stage: [], location: [] })}>
              Clear
            </Button>
          ) : null}
        </div>
        <Select className="sm:ml-auto" value={params.sort} onChange={(e) => u.set({ sort: e.target.value })} aria-label="Sort">
          <option value="name">Name A–Z</option>
          <option value="founded_desc">Newest founded</option>
          <option value="founded_asc">Oldest founded</option>
          <option value="recent">Recently added</option>
        </Select>
      </div>

      <Card className="overflow-hidden">
        {list.isError ? (
          <ErrorState error={list.error} onRetry={() => list.refetch()} />
        ) : list.isLoading ? (
          <LoadingRows />
        ) : !list.data?.items.length ? (
          <EmptyState icon={Building2} title="No startups match these filters" description="Try removing a filter or searching for something broader." />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-line bg-subtle text-[11.5px] text-muted">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Company</th>
                    <th className="px-3 py-2.5 font-medium">Industry</th>
                    <th className="px-3 py-2.5 font-medium">HQ</th>
                    <th className="px-3 py-2.5 font-medium">Stage</th>
                    <th className="px-3 py-2.5 font-medium">Founded</th>
                    <th className="px-3 py-2.5 font-medium">Founders</th>
                    <th className="px-5 py-2.5 font-medium">Verified</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {list.data.items.map((s) => (
                    <tr key={s.id} className="group transition-colors hover:bg-subtle">
                      <td className="max-w-[360px] px-5 py-3">
                        <div className="flex items-center gap-3">
                          <CompanyLogo name={s.name} website={s.website} className="size-8" />
                          <div className="min-w-0">
                            <Link to={`/app/startups/${s.slug}`} className="font-medium text-ink group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-2">
                              {s.name}
                            </Link>
                            {s.ownerId && <Badge tone="info" className="ml-2">Imported</Badge>}
                            <div className="truncate text-[12.5px] text-muted">{s.description}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-ink-2">{s.industry}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-ink-2">{s.headquarters}</td>
                      <td className="px-3 py-3">
                        <Badge tone="outline">{s.stage}</Badge>
                      </td>
                      <td className="px-3 py-3 tabular text-ink-2">{s.foundedYear ?? '—'}</td>
                      <td className="px-3 py-3 tabular text-ink-2">{s.founders.length}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-[12px] text-muted">
                        {s.lastVerifiedAt ? (
                          <span className="inline-flex items-center gap-1" title={`Website ${s.websiteStatus.toLowerCase()}, ${s.mxStatus === 'MX_FOUND' ? 'MX found' : 'no MX'}`}>
                            <ShieldCheck className={s.websiteStatus === 'REACHABLE' ? 'size-3.5 text-accent' : 'size-3.5 text-warn'} />
                            {fmtDate(s.lastVerifiedAt, { day: 'numeric', month: 'short' })}
                          </span>
                        ) : (
                          'Not yet'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {list.data.items.map((s) => (
                <li key={s.id}>
                  <Link to={`/app/startups/${s.slug}`} className="block px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{s.name}</span>
                      <Badge tone="outline">{s.stage}</Badge>
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[12.5px] text-muted">{s.description}</p>
                    <p className="mt-1.5 text-[12px] text-faint">
                      {s.industry} · {s.headquarters} · {s.founders.length} founders
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onPage={(page) => u.set({ page }, false)} />
          </>
        )}
      </Card>
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </>
  );
}

interface ImportReport {
  created: number;
  foundersAdded: number;
  duplicates: { row: number; name: string; reason: string }[];
  errors: { row: number; message: string }[];
}

function ImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const run = async (file?: File) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setBusy(true);
    try {
      const r = await api.post<ImportReport>('/import/startups', fd);
      setReport(r);
      qc.invalidateQueries();
      toast.success(`Imported ${r.created} startup${r.created === 1 ? '' : 's'}`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setReport(null);
      }}
    >
      <DialogContent title="Import startups from CSV" description="Imported records are private to your account. Duplicates (same domain or name) are skipped." wide>
        <div className="space-y-4">
          <div className="rounded-lg border border-line bg-canvas p-3 text-[12.5px] text-ink-2">
            Columns: <code className="text-[12px]">name, website</code> (required), <code className="text-[12px]">description, industry, headquarters, founded_year, stage, tags, tech_keywords, source_url, founder_name, founder_title, founder_email</code>. One row per founder; rows with the same website are merged.
            <div className="mt-2">
              <Button
                size="sm"
                variant="link"
                onClick={async () => downloadBlob(await api.blob('/import/template'), 'startup-import-template.csv')}
              >
                <FileSpreadsheet /> Download template
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="primary" loading={busy} onClick={() => input.current?.click()}>
              <Upload /> Choose CSV file
            </Button>
            <input ref={input} type="file" accept=".csv" className="hidden" onChange={(e) => run(e.target.files?.[0])} />
            <span className="text-[12px] text-faint">Max 2 MB · 2,000 rows</span>
          </div>
          {report && (
            <div className="space-y-3 rounded-lg border border-line p-3 text-[13px]">
              <div className="flex flex-wrap gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="size-4 text-accent" /> {report.created} startups created
                </span>
                <span>{report.foundersAdded} founders added</span>
                <span className="text-warn">{report.duplicates.length} duplicates skipped</span>
                <span className="text-danger">{report.errors.length} errors</span>
              </div>
              {report.duplicates.length > 0 && (
                <ul className="max-h-32 space-y-0.5 overflow-y-auto text-[12px] text-muted">
                  {report.duplicates.map((d) => (
                    <li key={d.row}>
                      Row {d.row}: <strong className="text-ink-2">{d.name}</strong>, {d.reason}
                    </li>
                  ))}
                </ul>
              )}
              {report.errors.length > 0 && (
                <ul className="max-h-32 space-y-0.5 overflow-y-auto text-[12px] text-danger">
                  {report.errors.map((d) => (
                    <li key={d.row}>
                      Row {d.row}: {d.message}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <p className="flex items-center gap-1 text-[12px] text-faint">
            <ExternalLink className="size-3" /> Only import data you sourced in line with each site's terms.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
