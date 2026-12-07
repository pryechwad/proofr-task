import { useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Chip input: Enter or comma adds, Backspace on empty removes last. Optional suggestions. */
export function TagInput({
  value,
  onChange,
  placeholder,
  suggestions = [],
  className,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
  suggestions?: string[];
  className?: string;
}) {
  const [draft, setDraft] = useState('');
  const add = (raw: string) => {
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const next = [...value];
    for (const p of parts) if (!next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
    onChange(next);
    setDraft('');
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'Enter' || e.key === ',') && draft.trim()) {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1));
  };
  const unused = suggestions.filter((s) => !value.some((v) => v.toLowerCase() === s.toLowerCase()));
  return (
    <div className={className}>
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-1.5 transition-colors focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/12 hover:border-line-strong">
        {value.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-[5px] bg-subtle px-1.5 py-0.5 text-[12.5px] text-ink-2">
            {t}
            <button type="button" aria-label={`Remove ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="text-faint hover:text-ink">
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKey}
          onBlur={() => draft.trim() && add(draft)}
          placeholder={value.length ? '' : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent py-0.5 text-[13px] outline-none placeholder:text-faint"
        />
      </div>
      {unused.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {unused.slice(0, 14).map((s) => (
            <button
              type="button"
              key={s}
              onClick={() => onChange([...value, s])}
              className={cn('rounded-full border border-dashed border-line-strong px-2 py-0.5 text-[12px] text-muted transition-colors hover:border-accent hover:text-accent-ink')}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
