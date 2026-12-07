import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const fmtDate = (d: string | Date | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString('en-IN', opts) : '—';

export function timeAgo(d: string | Date): string {
  const s = Math.round((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days}d ago`;
  return fmtDate(d);
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');

export function scoreTone(score: number | null | undefined) {
  if (score === null || score === undefined) return { label: 'Not scored', cls: 'text-muted bg-subtle', bar: 'bg-line-strong' };
  if (score >= 60) return { label: 'Strong', cls: 'text-accent-ink bg-accent-soft', bar: 'bg-accent' };
  if (score >= 40) return { label: 'Good', cls: 'text-info bg-info-soft', bar: 'bg-info' };
  if (score >= 20) return { label: 'Weak', cls: 'text-warn bg-warn-soft', bar: 'bg-warn' };
  return { label: 'Low', cls: 'text-muted bg-subtle', bar: 'bg-faint' };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
