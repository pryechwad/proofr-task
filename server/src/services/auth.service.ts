import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { badRequest, conflict, unauthorized } from '../utils/errors.js';
import { sendMail } from './mailer.js';

const SESSION_DAYS = 7;
export const sessionMaxAgeMs = SESSION_DAYS * 24 * 60 * 60 * 1000;

export const signSession = (userId: string) => jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: `${SESSION_DAYS}d` });

export const publicUser = (u: { id: string; email: string; name: string; onboardingStep: number; onboardedAt: Date | null; createdAt: Date }) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  onboardingStep: u.onboardingStep,
  onboarded: Boolean(u.onboardedAt),
  createdAt: u.createdAt,
});

export async function register(name: string, email: string, password: string) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw conflict('An account with this email already exists');
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, profile: { create: { fullName: name, email } }, preference: { create: {} } },
  });
  return user;
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // Constant-ish time: always run a bcrypt compare
  const ok = await bcrypt.compare(password, user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
  if (!user || !ok) throw unauthorized('Incorrect email or password');
  return user;
}

const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

/**
 * Always responds the same way (no account enumeration). If SMTP/Ethereal is available the
 * link is emailed; in development it is also logged to the server console.
 */
export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return { delivered: false };
  const token = crypto.randomBytes(32).toString('hex');
  await prisma.user.update({ where: { id: user.id }, data: { resetTokenHash: hashToken(token), resetTokenExpiry: new Date(Date.now() + 30 * 60 * 1000) } });
  const link = `${env.clientOrigins[0]}/reset-password?token=${token}`;
  if (!env.isProd) console.log(`[auth] Password reset link for ${email}: ${link}`);
  try {
    const r = await sendMail({ to: user.email, subject: 'Reset your Proofr Outreach password', text: `Reset your password (valid for 30 minutes):\n\n${link}\n\nIf you didn't request this, ignore this email.` });
    return { delivered: true, previewUrl: r.previewUrl };
  } catch {
    return { delivered: false };
  }
}

export async function resetPassword(token: string, password: string) {
  const user = await prisma.user.findFirst({ where: { resetTokenHash: hashToken(token), resetTokenExpiry: { gt: new Date() } } });
  if (!user) throw badRequest('This reset link is invalid or has expired');
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await bcrypt.hash(password, 12), resetTokenHash: null, resetTokenExpiry: null },
  });
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await bcrypt.compare(current, user.passwordHash))) throw badRequest('Current password is incorrect');
  await prisma.user.update({ where: { id: userId }, data: { passwordHash: await bcrypt.hash(next, 12) } });
}
