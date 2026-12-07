import type { ProfileForm } from '@/components/ProfileEditor';
import type { Profile } from '@/types';

export function profileToForm(p: Profile): ProfileForm {
  return {
    fullName: p.fullName,
    email: p.email,
    phone: p.phone,
    headline: p.headline,
    summary: p.summary,
    location: p.location,
    skills: p.skills.map((s) => s.name),
    interests: p.interests,
    achievements: p.achievements,
    education: p.education.map(({ institution, degree, field, startYear, endYear }) => ({ institution, degree, field, startYear, endYear })),
    experiences: p.experiences.map(({ company, title, startDate, endDate, description }) => ({ company, title, startDate, endDate, description })),
    projects: p.projects.map(({ name, description, technologies }) => ({ name, description, technologies })),
  };
}

export const STATUS_META: Record<string, { label: string; tone: 'neutral' | 'accent' | 'info' | 'warn' | 'danger' | 'outline'; dot: string }> = {
  DISCOVERED: { label: 'Discovered', tone: 'outline', dot: '#a8a29e' },
  SAVED: { label: 'Saved', tone: 'neutral', dot: '#78716c' },
  DRAFT: { label: 'Draft', tone: 'neutral', dot: '#57534e' },
  APPROVED: { label: 'Approved', tone: 'info', dot: '#2f5bb7' },
  TEST_SENT: { label: 'Test sent', tone: 'info', dot: '#5b7fd1' },
  CONTACTED: { label: 'Contacted', tone: 'accent', dot: '#0d7a5f' },
  REPLIED: { label: 'Replied', tone: 'accent', dot: '#10a37f' },
  FOLLOW_UP: { label: 'Follow-up required', tone: 'warn', dot: '#b45309' },
  CLOSED: { label: 'Closed', tone: 'outline', dot: '#d6d3cb' },
};

export const CONTACT_META: Record<string, { label: string; tone: 'neutral' | 'accent' | 'info' | 'warn' | 'danger' | 'outline' }> = {
  NOT_FOUND: { label: 'No contact', tone: 'outline' },
  UNVERIFIED: { label: 'Unverified', tone: 'outline' },
  SYNTAX_VALID: { label: 'Syntax valid', tone: 'neutral' },
  DOMAIN_VALID: { label: 'Domain valid', tone: 'neutral' },
  MX_CHECKED: { label: 'MX checked', tone: 'info' },
  PUBLICLY_LISTED: { label: 'Publicly listed', tone: 'accent' },
  PROVIDER_VERIFIED: { label: 'Provider verified', tone: 'accent' },
};
