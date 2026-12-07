import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Label, Select } from '@/components/ui/primitives';
import { TagInput } from '@/components/ui/tag-input';
import { cn } from '@/lib/utils';
import type { Preference } from '@/types';

export const INDUSTRY_OPTIONS = ['Fintech', 'Developer Tools', 'SaaS', 'Artificial Intelligence', 'HR Tech', 'Edtech', 'Healthtech', 'Consumer Internet', 'E-commerce', 'Quick Commerce', 'Mobility', 'Electric Vehicles', 'Spacetech', 'Manufacturing', 'D2C', 'Insurtech', 'Media & Entertainment'];
export const ROLE_OPTIONS = ['Software Engineer', 'Frontend Engineer', 'Backend Engineer', 'Full-stack Engineer', 'Data Scientist', 'ML Engineer', 'Product Manager', 'Product Designer', 'Growth / Marketing', 'Founder\'s Office', 'Operations', 'Hardware Engineer'];
export const STAGE_OPTIONS = ['Early stage', 'Growth', 'Late stage', 'Bootstrapped', 'Public'];
export const LOCATION_OPTIONS = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Gurugram', 'Noida', 'Hyderabad', 'Chennai', 'Pune', 'Remote'];
export const COMPANY_TYPES = ['B2B / SaaS', 'Consumer apps', 'Developer-focused', 'Deep tech / hardware', 'Marketplaces', 'AI-first'];
export const PURPOSES = ['Explore roles and internships', 'Internship', 'Full-time role', 'Advice / mentorship'];

function ChipGroup({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
            className={cn(
              'rounded-full border px-3 py-1 text-[12.5px] transition-colors',
              on ? 'border-accent bg-accent-soft font-medium text-accent-ink' : 'border-line bg-surface text-ink-2 hover:border-line-strong',
            )}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 border-b border-line py-5 first:pt-0 last:border-0 md:grid-cols-[220px_1fr] md:gap-6">
      <div>
        <Label className="mb-0">{label}</Label>
        {hint && <p className="mt-0.5 text-[12px] text-muted">{hint}</p>}
      </div>
      <div>{children}</div>
    </div>
  );
}

export const emptyPreference: Preference = { industries: [], roles: [], stages: [], locations: [], skillsToUse: [], companyTypes: [], purpose: PURPOSES[0] };

export function PreferencesForm({
  initial,
  skillSuggestions,
  onSubmit,
  submitLabel,
  secondary,
}: {
  initial: Preference;
  skillSuggestions: string[];
  onSubmit: (p: Preference) => Promise<void>;
  submitLabel: string;
  secondary?: ReactNode;
}) {
  const [p, setP] = useState<Preference>(initial);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Preference>(k: K) => (v: Preference[K]) => setP((x) => ({ ...x, [k]: v }));
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await onSubmit(p);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Row label="Target industries" hint="Weighted 15% in matching">
        <ChipGroup options={INDUSTRY_OPTIONS} value={p.industries} onChange={set('industries')} />
      </Row>
      <Row label="Preferred roles" hint="Weighted 10%">
        <ChipGroup options={ROLE_OPTIONS} value={p.roles} onChange={set('roles')} />
      </Row>
      <Row label="Startup stages" hint="Part of stage & location (10%)">
        <ChipGroup options={STAGE_OPTIONS} value={p.stages} onChange={set('stages')} />
      </Row>
      <Row label="Locations">
        <ChipGroup options={LOCATION_OPTIONS} value={p.locations} onChange={set('locations')} />
      </Row>
      <Row label="Skills you want to use" hint="Added to skills matching">
        <TagInput value={p.skillsToUse} onChange={set('skillsToUse')} placeholder="Add skills" suggestions={skillSuggestions} />
      </Row>
      <Row label="Company types">
        <ChipGroup options={COMPANY_TYPES} value={p.companyTypes} onChange={set('companyTypes')} />
      </Row>
      <Row label="What are you reaching out for?" hint="Shapes the email's ask">
        <Select value={p.purpose} onChange={(e) => set('purpose')(e.target.value)} className="w-full max-w-xs">
          {PURPOSES.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </Row>
      <div className="mt-6 flex items-center justify-end gap-2">
        {secondary}
        <Button type="submit" variant="primary" loading={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
