import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { draftRepo, founderRepo, logOutreachEvent, profileRepo } from '../repositories/index.js';
import { badRequest } from '../utils/errors.js';
import { collectFacts, generateEmail } from './emailGenerator.js';
import type { MatchExplanation } from './matching.js';
import { assertAllowedRecipient, mailStatus, sendMail } from './mailer.js';
import { aiStatus, rewriteEmail, type Tone } from './ai.js';

async function buildFacts(userId: string, founderId: string, purposeOverride?: string) {
  const [profile, pref, founder, match] = await Promise.all([
    profileRepo.getFull(userId),
    prisma.userPreference.findUnique({ where: { userId } }),
    founderRepo.getVisible(userId, founderId),
    prisma.match.findUnique({ where: { userId_founderId: { userId, founderId } } }),
  ]);
  if (!profile || !profile.fullName) throw badRequest('Complete your profile (at least your name) before generating emails');
  return collectFacts(profile, founder, (match?.explanation as unknown as MatchExplanation) ?? null, purposeOverride ?? pref?.purpose ?? '');
}

export async function createDraft(userId: string, founderId: string, purpose?: string, variant = 0) {
  const facts = await buildFacts(userId, founderId, purpose);
  const { subject, body } = generateEmail(facts, variant);
  const draft = await prisma.emailDraft.create({
    data: { userId, founderId, subject, body, variant, facts: facts as unknown as Prisma.InputJsonValue },
  });
  await logOutreachEvent(userId, founderId, { type: 'DRAFT_SAVED', message: `Draft created: "${subject}"`, advanceTo: 'DRAFT', createIfMissing: true });
  return draftRepo.getOwned(userId, draft.id);
}

/** Regenerate = next phrasing variant from the same (re-read) facts. Overwrites the draft text. */
export async function regenerate(userId: string, id: string, purpose?: string) {
  const d = await draftRepo.getOwned(userId, id);
  const facts = await buildFacts(userId, d.founderId, purpose);
  const variant = d.variant + 1;
  const { subject, body } = generateEmail(facts, variant);
  await prisma.emailDraft.update({ where: { id }, data: { subject, body, variant, status: 'DRAFT', approvedAt: null, facts: facts as unknown as Prisma.InputJsonValue } });
  return draftRepo.getOwned(userId, id);
}

/** AI rewrite (Grok): re-phrases the current draft from the same facts; grounding-checked server-side. */
export async function aiRewrite(userId: string, id: string, tone?: Tone) {
  const d = await draftRepo.getOwned(userId, id);
  const facts = await buildFacts(userId, d.founderId);
  const out = await rewriteEmail(facts, { subject: d.subject, body: d.body }, tone);
  await prisma.emailDraft.update({
    where: { id },
    // an AI rewrite always needs a fresh human approval
    data: { subject: out.subject.slice(0, 200), body: out.body, status: 'DRAFT', approvedAt: null, facts: facts as unknown as Prisma.InputJsonValue },
  });
  await logOutreachEvent(userId, d.founderId, { type: 'DRAFT_SAVED', message: `Draft rewritten with AI (${out.provider}, ${tone ?? 'natural'} tone), fact-checked against your profile` });
  return { draft: await draftRepo.getOwned(userId, id), previous: { subject: d.subject, body: d.body }, provider: out.provider, model: out.model };
}

export async function updateDraft(userId: string, id: string, subject: string, body: string) {
  const d = await draftRepo.getOwned(userId, id);
  const changed = d.subject !== subject || d.body !== body;
  await prisma.emailDraft.update({
    where: { id },
    // editing an approved draft sends it back to DRAFT so approval always covers the final text
    data: { subject, body, ...(changed && d.status !== 'DRAFT' ? { status: 'DRAFT', approvedAt: null } : {}) },
  });
  if (changed) await logOutreachEvent(userId, d.founderId, { type: 'DRAFT_SAVED', message: 'Draft edited and saved' });
  return draftRepo.getOwned(userId, id);
}

export async function approveDraft(userId: string, id: string) {
  const d = await draftRepo.getOwned(userId, id);
  await prisma.emailDraft.update({ where: { id }, data: { status: 'APPROVED', approvedAt: new Date() } });
  await logOutreachEvent(userId, d.founderId, { type: 'APPROVED', message: `Approved draft "${d.subject}"`, advanceTo: 'APPROVED', createIfMissing: true });
  return draftRepo.getOwned(userId, id);
}

export async function testSend(userId: string, id: string, to?: string) {
  const d = await draftRepo.getOwned(userId, id);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const recipient = (to ?? user.email).toLowerCase();
  assertAllowedRecipient(recipient, user.email); // server-side guard — never a founder
  const result = await sendMail({
    to: recipient,
    subject: `[TEST] ${d.subject}`,
    text: `This is a TEST send of your draft to ${d.founder.name} (${d.founder.startup.name}). It was NOT sent to the founder.\n\n────────\n\n${d.body}`,
  });
  await prisma.emailDraft.update({ where: { id }, data: { status: 'TEST_SENT', testSentAt: new Date(), testSentTo: recipient } });
  await logOutreachEvent(userId, d.founderId, {
    type: 'TEST_SENT',
    message: `Test email sent to ${recipient} via ${result.mode === 'ethereal' ? 'Ethereal sandbox (not delivered to a real inbox)' : result.mode === 'brevo' ? 'Brevo' : 'SMTP'}`,
    advanceTo: 'TEST_SENT',
    createIfMissing: true,
  });
  return { ...result, to: recipient, draft: await draftRepo.getOwned(userId, id) };
}

export const listDrafts = (userId: string) =>
  prisma.emailDraft.findMany({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: { founder: { select: { id: true, name: true, designation: true, startup: { select: { name: true } } } } },
  });

export async function deleteDraft(userId: string, id: string) {
  await draftRepo.getOwned(userId, id);
  await prisma.emailDraft.delete({ where: { id } });
}

export const emailConfig = (accountEmail: string) => ({ ...mailStatus(), accountEmail, ai: aiStatus() });
