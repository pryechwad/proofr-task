/**
 * Test-send only. The recipient restriction lives HERE (server side), so no client can
 * route a message to a founder: the only allowed recipients are the signed-in user's own
 * account email and addresses in TEST_EMAIL_ALLOWLIST.
 */
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { forbidden, AppError } from '../utils/errors.js';

type MailMode = 'brevo' | 'smtp' | 'ethereal' | 'disabled';

// Fail fast instead of hanging when a host blocks outbound SMTP (Render's free plan blocks 25/465/587).
const SMTP_TIMEOUTS = { connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 20_000 };

let transporterPromise: Promise<{ t: Transporter; mode: 'smtp' | 'ethereal' } | null> | null = null;

async function getTransport() {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (env.smtpConfigured) {
        return {
          t: nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS }, ...SMTP_TIMEOUTS }),
          mode: 'smtp' as const,
        };
      }
      if (env.USE_ETHEREAL_FALLBACK) {
        try {
          const acct = await nodemailer.createTestAccount();
          return {
            t: nodemailer.createTransport({ host: acct.smtp.host, port: acct.smtp.port, secure: acct.smtp.secure, auth: { user: acct.user, pass: acct.pass }, ...SMTP_TIMEOUTS }),
            mode: 'ethereal' as const,
          };
        } catch (e) {
          console.warn('[mailer] Ethereal sandbox unavailable:', (e as Error).message);
          transporterPromise = null; // allow a retry later
          return null;
        }
      }
      return null;
    })();
  }
  return transporterPromise;
}

function currentMode(): MailMode {
  if (env.BREVO_API_KEY && env.SMTP_FROM) return 'brevo';
  if (env.smtpConfigured) return 'smtp';
  return env.USE_ETHEREAL_FALLBACK ? 'ethereal' : 'disabled';
}

export function mailStatus() {
  return {
    smtpConfigured: env.smtpConfigured || currentMode() === 'brevo',
    mode: currentMode(),
    allowlist: env.testAllowlist,
  };
}

export function assertAllowedRecipient(to: string, accountEmail: string) {
  const t = to.trim().toLowerCase();
  if (t !== accountEmail.toLowerCase() && !env.testAllowlist.includes(t)) {
    throw forbidden('Test sends can only go to your own account email (or an address on the server allowlist). Emails are never sent to founders.');
  }
}

/** "Name <addr>" or "addr" -> Brevo sender object. */
function parseFrom(from: string) {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m ? { name: m[1] || undefined, email: m[2] } : { email: from.trim() };
}

/** Brevo's transactional API over HTTPS (port 443), for hosts that block SMTP. */
async function sendViaBrevo(opts: { to: string; subject: string; text: string; replyTo?: string }) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: parseFrom(env.SMTP_FROM),
      to: [{ email: opts.to }],
      subject: opts.subject,
      textContent: opts.text,
      ...(opts.replyTo ? { replyTo: { email: opts.replyTo } } : {}),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.warn('[mailer] Brevo rejected the message:', res.status, detail.slice(0, 300));
    throw new AppError(502, 'The email provider rejected this message. Your draft is saved.', 'MAIL_FAILED');
  }
  const j = (await res.json().catch(() => ({}))) as { messageId?: string };
  return { mode: 'brevo' as const, messageId: j.messageId ?? '', previewUrl: null };
}

export async function sendMail(opts: { to: string; subject: string; text: string; replyTo?: string }) {
  if (currentMode() === 'brevo') return sendViaBrevo(opts);
  const tr = await getTransport();
  if (!tr) throw new AppError(503, 'Email sending is not configured. You can still copy the draft.', 'MAIL_DISABLED');
  const from = env.SMTP_FROM || (tr.mode === 'smtp' ? env.SMTP_USER : 'Proofr Outreach <no-reply@proofr.test>');
  let info;
  try {
    info = await tr.t.sendMail({ from, to: opts.to, subject: opts.subject, text: opts.text, replyTo: opts.replyTo });
  } catch (e) {
    console.warn(`[mailer] ${tr.mode} send failed:`, (e as Error).message);
    throw new AppError(503, "Couldn't reach the mail server from this host, so nothing was sent. Your draft is saved and you can copy it.", 'MAIL_UNREACHABLE');
  }
  return {
    mode: tr.mode,
    messageId: info.messageId as string,
    previewUrl: tr.mode === 'ethereal' ? (nodemailer.getTestMessageUrl(info) || null) : null,
  };
}
