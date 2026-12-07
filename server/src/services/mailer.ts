/**
 * Test-send only. The recipient restriction lives HERE (server side), so no client can
 * route a message to a founder: the only allowed recipients are the signed-in user's own
 * account email and addresses in TEST_EMAIL_ALLOWLIST.
 */
import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { forbidden, AppError } from '../utils/errors.js';

let transporterPromise: Promise<{ t: Transporter; mode: 'smtp' | 'ethereal' } | null> | null = null;

async function getTransport() {
  if (!transporterPromise) {
    transporterPromise = (async () => {
      if (env.smtpConfigured) {
        return {
          t: nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465, auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } }),
          mode: 'smtp' as const,
        };
      }
      if (env.USE_ETHEREAL_FALLBACK) {
        try {
          const acct = await nodemailer.createTestAccount();
          return {
            t: nodemailer.createTransport({ host: acct.smtp.host, port: acct.smtp.port, secure: acct.smtp.secure, auth: { user: acct.user, pass: acct.pass } }),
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

export function mailStatus() {
  return {
    smtpConfigured: env.smtpConfigured,
    mode: env.smtpConfigured ? 'smtp' : env.USE_ETHEREAL_FALLBACK ? 'ethereal' : 'disabled',
    allowlist: env.testAllowlist,
  };
}

export function assertAllowedRecipient(to: string, accountEmail: string) {
  const t = to.trim().toLowerCase();
  if (t !== accountEmail.toLowerCase() && !env.testAllowlist.includes(t)) {
    throw forbidden('Test sends can only go to your own account email (or an address on the server allowlist). Emails are never sent to founders.');
  }
}

export async function sendMail(opts: { to: string; subject: string; text: string; replyTo?: string }) {
  const tr = await getTransport();
  if (!tr) throw new AppError(503, 'Email sending is not configured. You can still copy the draft.', 'MAIL_DISABLED');
  const from = env.SMTP_FROM || (tr.mode === 'smtp' ? env.SMTP_USER : 'Proofr Outreach <no-reply@proofr.test>');
  const info = await tr.t.sendMail({ from, to: opts.to, subject: opts.subject, text: opts.text, replyTo: opts.replyTo });
  return {
    mode: tr.mode,
    messageId: info.messageId as string,
    previewUrl: tr.mode === 'ethereal' ? (nodemailer.getTestMessageUrl(info) || null) : null,
  };
}
