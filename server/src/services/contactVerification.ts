/**
 * Founder-email discovery & checks that run for free, with no third-party API.
 *
 *  1. Candidate generation — common corporate patterns (first@, first.last@, ...) on the
 *     company's own domain. These are CANDIDATES, never presented as the founder's email.
 *  2. Syntax check (RFC-lite regex).
 *  3. Domain check — the domain resolves (A/AAAA) .
 *  4. MX check — the domain publishes mail exchangers, so it *can* receive mail.
 *
 * What we deliberately do NOT do: SMTP RCPT-TO probing of the founder's mailbox (often
 * blocked on port 25, catch-all domains make it unreliable, and it's a grey area), and we
 * never send a verification email to a founder. "PROVIDER_VERIFIED" is reserved for a future
 * integration with an authorised verification vendor.
 */
import dns from 'node:dns/promises';
import type { ContactStatus } from '@prisma/client';

const SYNTAX = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/i;

export const isValidEmailSyntax = (e: string) => SYNTAX.test(e.trim());

const asciiName = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[^\x00-\x7F]/g, '')
    .toLowerCase()
    .replace(/[^a-z ]/g, '')
    .trim();

/** Ordered by how common the pattern is at Indian startups (first@ dominates at founder level). */
export function candidateEmails(fullName: string, domain: string): string[] {
  const parts = asciiName(fullName).split(/\s+/).filter(Boolean);
  if (!parts.length) return [];
  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const c = [`${first}@${domain}`];
  if (last) c.push(`${first}.${last}@${domain}`, `${first}${last}@${domain}`, `${first[0]}${last}@${domain}`, `${first}${last[0]}@${domain}`);
  return [...new Set(c)].filter(isValidEmailSyntax);
}

export interface DomainCheck {
  domain: string;
  resolves: boolean;
  mxHosts: string[];
}

const cache = new Map<string, Promise<DomainCheck>>();

export function checkDomain(domain: string): Promise<DomainCheck> {
  const d = domain.toLowerCase();
  if (!cache.has(d)) {
    cache.set(
      d,
      (async () => {
        const [a, mx] = await Promise.allSettled([dns.lookup(d), dns.resolveMx(d)]);
        const mxHosts = mx.status === 'fulfilled' ? mx.value.sort((x, y) => x.priority - y.priority).map((r) => r.exchange) : [];
        return { domain: d, resolves: a.status === 'fulfilled', mxHosts };
      })(),
    );
  }
  return cache.get(d)!;
}

/** Highest status a candidate can honestly reach with free checks. */
export function statusFor(email: string, dc: DomainCheck): ContactStatus {
  if (!isValidEmailSyntax(email)) return 'NOT_FOUND';
  if (dc.mxHosts.length) return 'MX_CHECKED';
  if (dc.resolves) return 'DOMAIN_VALID';
  return 'SYNTAX_VALID';
}

export function mailProviderOf(mxHosts: string[]): string {
  const h = mxHosts.join(' ').toLowerCase();
  if (h.includes('google') || h.includes('googlemail')) return 'Google Workspace';
  if (h.includes('outlook') || h.includes('microsoft')) return 'Microsoft 365';
  if (h.includes('zoho')) return 'Zoho Mail';
  if (h.includes('pphosted') || h.includes('mimecast') || h.includes('barracuda')) return 'Secure email gateway';
  return mxHosts.length ? 'Other provider' : 'None';
}

export const CONTACT_STATUS_INFO: Record<ContactStatus, { label: string; description: string; implemented: boolean }> = {
  NOT_FOUND: { label: 'Not found', description: 'No email candidate available.', implemented: true },
  PUBLICLY_LISTED: { label: 'Publicly listed', description: 'Address published by the founder/company on a public page (source linked).', implemented: true },
  SYNTAX_VALID: { label: 'Syntax valid', description: 'Well-formed address; domain not confirmed.', implemented: true },
  DOMAIN_VALID: { label: 'Domain valid', description: 'Domain resolves but publishes no MX records.', implemented: true },
  MX_CHECKED: { label: 'MX checked', description: 'Domain accepts mail (MX found). Mailbox itself NOT confirmed.', implemented: true },
  UNVERIFIED: { label: 'Unverified', description: 'Not yet checked.', implemented: true },
  PROVIDER_VERIFIED: { label: 'Provider verified', description: 'Mailbox confirmed by an authorised verification provider (future integration).', implemented: false },
};
