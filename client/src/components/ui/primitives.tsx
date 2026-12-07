import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'h-8 w-full rounded-md border border-line bg-surface px-3 text-[13px] text-ink placeholder:text-faint transition-colors',
      'hover:border-line-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/12 disabled:opacity-60',
      'aria-[invalid=true]:border-danger',
      className,
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full rounded-md border border-line bg-surface px-3 py-2 text-[13px] leading-relaxed text-ink placeholder:text-faint transition-colors',
      'hover:border-line-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/12',
      className,
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';

const CHEVRON =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2378716c' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";
export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, children, style, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-8 appearance-none rounded-md border border-line bg-surface pl-3 pr-8 text-[13px] text-ink transition-colors hover:border-line-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent/12',
      className,
    )}
    // background-image via style so tailwind-merge can't drop it in favour of bg-surface
    style={{ backgroundImage: CHEVRON, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', backgroundSize: '12px', ...style }}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = 'Select';

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('mb-1.5 block text-[12.5px] font-medium text-ink', className)} {...props} />;
}

export function FieldError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return <p className="mt-1 text-[12px] text-danger">{children}</p>;
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-xl border border-line bg-surface', className)} {...props} />;
}
export function CardHeader({ title, description, action, className }: { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-start justify-between gap-3 border-b border-line px-5 py-3', className)}>
      <div className="min-w-0">
        <h3 className="text-[13px] font-medium text-ink">{title}</h3>
        {description && <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

const badgeTones = {
  neutral: 'bg-subtle text-ink-2 border-line',
  accent: 'bg-accent-soft text-accent-ink border-transparent',
  info: 'bg-info-soft text-info border-transparent',
  warn: 'bg-warn-soft text-warn border-transparent',
  danger: 'bg-danger-soft text-danger border-transparent',
  outline: 'bg-surface text-ink-2 border-line',
};
export function Badge({ tone = 'neutral', className, ...props }: React.HTMLAttributes<HTMLSpanElement> & { tone?: keyof typeof badgeTones }) {
  return <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-px text-[11.5px] font-medium', badgeTones[tone], className)} {...props} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-subtle', className)} />;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
  return (
    <div
      className={cn('grid size-9 shrink-0 place-items-center rounded-full border border-line bg-subtle text-[11.5px] font-medium text-ink-2', className)}
      aria-hidden
    >
      {initials}
    </div>
  );
}

/** Company mark: the site's favicon (public Google favicon service) with a letter fallback. */
export function CompanyLogo({ name, website, className }: { name: string; website?: string | null; className?: string }) {
  const [failed, setFailed] = React.useState(false);
  let domain = '';
  try {
    domain = website ? new URL(website.startsWith('http') ? website : `https://${website}`).hostname : '';
  } catch {
    domain = '';
  }
  return (
    <div className={cn('grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface text-[13px] font-semibold text-ink-2', className)} aria-hidden>
      {domain && !failed ? (
        <img src={`https://www.google.com/s2/favicons?domain=${domain}&sz=64`} alt="" className="size-[62%] object-contain" onError={() => setFailed(true)} />
      ) : (
        name[0]?.toUpperCase()
      )}
    </div>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-line bg-subtle px-1 text-[11px] text-muted">{children}</kbd>;
}
