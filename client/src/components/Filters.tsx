import { useEffect, useState } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { Facet } from '@/types';

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  useEffect(() => {
    const t = setTimeout(() => local !== value && onChange(local), 300);
    return () => clearTimeout(t);
  }, [local, value, onChange]);
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-faint" />
      <input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="h-9 w-full rounded-md border border-line bg-surface pl-8 pr-8 text-[13px] placeholder:text-faint hover:border-line-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/12"
      />
      {local && (
        <button onClick={() => setLocal('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-faint hover:text-ink" aria-label="Clear search">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function MultiSelect({ label, options, value, onChange }: { label: string; options: Facet[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <button
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[13px] transition-colors',
            value.length ? 'border-accent/40 bg-accent-soft text-accent-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong',
          )}
        >
          {label}
          {value.length > 0 && <span className="rounded bg-accent px-1 text-[11px] font-semibold text-white">{value.length}</span>}
          <ChevronDown className="size-3.5 opacity-60" />
        </button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="start" sideOffset={6} className="z-50 max-h-80 min-w-[220px] overflow-y-auto rounded-lg border border-line bg-surface p-1 shadow-pop animate-fade-in">
          {options.map((o) => {
            const on = value.includes(o.value);
            return (
              <Dropdown.CheckboxItem
                key={o.value}
                checked={on}
                onSelect={(e) => e.preventDefault()}
                onCheckedChange={() => onChange(on ? value.filter((v) => v !== o.value) : [...value, o.value])}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] outline-none data-[highlighted]:bg-subtle"
              >
                <span className={cn('grid size-4 place-items-center rounded border', on ? 'border-accent bg-accent text-white' : 'border-line-strong')}>{on && <Check className="size-3" />}</span>
                <span className="flex-1">{o.value}</span>
                <span className="text-[11.5px] tabular text-faint">{o.count}</span>
              </Dropdown.CheckboxItem>
            );
          })}
          {value.length > 0 && (
            <>
              <Dropdown.Separator className="my-1 h-px bg-line" />
              <Dropdown.Item onSelect={() => onChange([])} className="cursor-pointer rounded-md px-2 py-1.5 text-[12.5px] text-muted outline-none data-[highlighted]:bg-subtle">
                Clear selection
              </Dropdown.Item>
            </>
          )}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export function Pagination({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (p: number) => void }) {
  return (
    <div className="flex items-center justify-between border-t border-line px-5 py-3 text-[12.5px] text-muted">
      <span className="tabular">
        {total} result{total === 1 ? '' : 's'}
      </span>
      <div className="flex items-center gap-2">
        <span className="tabular">
          Page {page} of {pages}
        </span>
        <Button size="icon" variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft />
        </Button>
        <Button size="icon" variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/** URL-backed filter state so filters survive reloads and are shareable. */
import { useSearchParams } from 'react-router-dom';
export function useUrlState() {
  const [sp, setSp] = useSearchParams();
  const get = (k: string) => sp.get(k) ?? '';
  const getList = (k: string) => (sp.get(k) ? sp.get(k)!.split(',') : []);
  const set = (patch: Record<string, string | string[] | number | undefined>, resetPage = true) => {
    const next = new URLSearchParams(sp);
    for (const [k, v] of Object.entries(patch)) {
      const s = Array.isArray(v) ? v.join(',') : v === undefined ? '' : String(v);
      if (s) next.set(k, s);
      else next.delete(k);
    }
    if (resetPage && !('page' in patch)) next.delete('page');
    setSp(next, { replace: true });
  };
  return { get, getList, set, page: Number(sp.get('page') || 1) };
}
