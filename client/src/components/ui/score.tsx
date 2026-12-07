import { cn, scoreTone } from '@/lib/utils';

export function ScorePill({ score, className }: { score: number | null | undefined; className?: string }) {
  const t = scoreTone(score);
  const has = score !== null && score !== undefined;
  const color = !has ? 'var(--color-line)' : score >= 60 ? 'var(--color-accent)' : score >= 40 ? 'var(--color-info)' : score >= 20 ? 'var(--color-warn)' : 'var(--color-faint)';
  return (
    <span className={cn('inline-flex shrink-0 items-center gap-2', className)} title={`${t.label} match`}>
      <span className="hidden h-1 w-10 overflow-hidden rounded-full bg-line sm:block">
        <span className="block h-full rounded-full" style={{ width: `${has ? score : 0}%`, background: color }} />
      </span>
      <span className="w-8 text-right font-mono text-[12.5px] font-medium tabular text-ink">{has ? score : '—'}</span>
    </span>
  );
}

export function ScoreRing({ score, size = 64 }: { score: number; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const t = scoreTone(score);
  const color = score >= 60 ? 'var(--color-accent)' : score >= 40 ? 'var(--color-info)' : score >= 20 ? 'var(--color-warn)' : 'var(--color-faint)';
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} title={`${t.label} match`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-line)" strokeWidth={4} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} style={{ transition: 'stroke-dashoffset 500ms ease' }} />
      </svg>
      <span className="absolute font-mono text-[15px] font-medium tabular">{score}</span>
    </div>
  );
}

export function SignalBar({ label, value, weight }: { label: string; value: number; weight: number }) {
  const pts = Math.round(value * weight);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[12.5px]">
        <span className="text-ink-2">{label}</span>
        <span className="tabular text-muted">
          <span className="font-medium text-ink">{pts}</span> / {weight}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.round(value * 100)}%` }} />
      </div>
    </div>
  );
}
