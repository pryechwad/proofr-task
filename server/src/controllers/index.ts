/** Thin HTTP layer: parse request → call service → shape response. No business logic here. */
import type { Request, Response } from 'express';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { SESSION_COOKIE, uid } from '../middleware/index.js';
import { badRequest } from '../utils/errors.js';
import { draftRepo, outreachRepo } from '../repositories/index.js';
import * as auth from '../services/auth.service.js';
import * as profile from '../services/profile.service.js';
import * as startups from '../services/startup.service.js';
import * as founders from '../services/founder.service.js';
import * as matches from '../services/match.service.js';
import * as emails from '../services/email.service.js';
import * as outreach from '../services/outreach.service.js';
import * as analytics from '../services/analytics.service.js';
import { CONTACT_STATUS_INFO } from '../services/contactVerification.js';

const cookieOpts = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: (env.isProd ? 'none' : 'lax') as 'none' | 'lax',
  maxAge: auth.sessionMaxAgeMs,
  path: '/',
});
const p = (req: Request, k: string) => String(req.params[k]);

export const authController = {
  async register(req: Request, res: Response) {
    const u = await auth.register(req.body.name, req.body.email, req.body.password);
    res.cookie(SESSION_COOKIE, auth.signSession(u.id), cookieOpts()).status(201).json({ user: auth.publicUser(u) });
  },
  async login(req: Request, res: Response) {
    const u = await auth.login(req.body.email, req.body.password);
    res.cookie(SESSION_COOKIE, auth.signSession(u.id), cookieOpts()).json({ user: auth.publicUser(u) });
  },
  logout(_req: Request, res: Response) {
    res.clearCookie(SESSION_COOKIE, { ...cookieOpts(), maxAge: undefined }).json({ ok: true });
  },
  async me(req: Request, res: Response) {
    const u = await prisma.user.findUnique({ where: { id: uid(req) } });
    if (!u) return res.clearCookie(SESSION_COOKIE).status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Account no longer exists' } });
    res.json({ user: auth.publicUser(u) });
  },
  async forgot(req: Request, res: Response) {
    const r = await auth.forgotPassword(req.body.email);
    res.json({ ok: true, message: 'If an account exists for that email, a reset link has been sent.', ...(env.isProd ? {} : { previewUrl: r.previewUrl ?? null }) });
  },
  async reset(req: Request, res: Response) {
    await auth.resetPassword(req.body.token, req.body.password);
    res.json({ ok: true });
  },
  async changePassword(req: Request, res: Response) {
    await auth.changePassword(uid(req), req.body.currentPassword, req.body.newPassword);
    res.json({ ok: true });
  },
  async deleteAccount(req: Request, res: Response) {
    await prisma.user.delete({ where: { id: uid(req) } });
    res.clearCookie(SESSION_COOKIE, { ...cookieOpts(), maxAge: undefined }).json({ ok: true });
  },
};

export const profileController = {
  get: async (req: Request, res: Response) => res.json(await profile.getProfile(uid(req))),
  async upload(req: Request, res: Response) {
    if (!req.file) throw badRequest('Attach a resume file (PDF or DOCX) in the "resume" field');
    res.json(await profile.parseResume(uid(req), req.file));
  },
  insights: async (req: Request, res: Response) => res.json(await profile.getResumeInsights(uid(req))),
  save: async (req: Request, res: Response) => res.json(await profile.saveProfile(uid(req), req.body)),
  savePreferences: async (req: Request, res: Response) =>
    res.json(await profile.savePreferences(uid(req), req.body, req.query.complete === 'true')),
  async step(req: Request, res: Response) {
    const step = Number(req.body?.step);
    if (!Number.isInteger(step) || step < 0 || step > 6) throw badRequest('Invalid step');
    await profile.bumpStep(uid(req), step);
    res.json({ ok: true });
  },
};

export const startupController = {
  list: async (req: Request, res: Response) => res.json(await startups.listStartups(uid(req), req.query as never)),
  facets: async (req: Request, res: Response) => res.json(await startups.facets(uid(req))),
  get: async (req: Request, res: Response) => res.json(await startups.getStartup(uid(req), p(req, 'id'))),
  async exportCsv(req: Request, res: Response) {
    const csv = await startups.exportCsv(uid(req), req.query as never);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="indian-startups-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send(`﻿${csv}`);
  },
  template(_req: Request, res: Response) {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="startup-import-template.csv"');
    res.send(startups.IMPORT_TEMPLATE);
  },
  async importCsv(req: Request, res: Response) {
    if (!req.file) throw badRequest('Attach a CSV file in the "file" field');
    res.json(await startups.importCsv(uid(req), req.file.buffer.toString('utf8')));
  },
  async remove(req: Request, res: Response) {
    await startups.deleteOwnStartup(uid(req), p(req, 'id'));
    res.json({ ok: true });
  },
  sources: async (_req: Request, res: Response) =>
    res.json(await prisma.dataSource.findMany({ include: { _count: { select: { startups: true } } }, orderBy: { name: 'asc' } })),
};

export const founderController = {
  list: async (req: Request, res: Response) => res.json(await founders.listFounders(uid(req), req.query as never)),
  get: async (req: Request, res: Response) => res.json(await founders.getFounder(uid(req), p(req, 'id'))),
  save: async (req: Request, res: Response) => res.json(await founders.saveFounder(uid(req), p(req, 'id'))),
  unsave: async (req: Request, res: Response) => res.json(await founders.unsaveFounder(uid(req), p(req, 'id'))),
  dismiss: async (req: Request, res: Response) => res.json(await matches.setDismissed(uid(req), p(req, 'id'), true)),
  undismiss: async (req: Request, res: Response) => res.json(await matches.setDismissed(uid(req), p(req, 'id'), false)),
  saved: async (req: Request, res: Response) => res.json(await founders.listSaved(uid(req))),
  contactStatuses: (_req: Request, res: Response) => res.json(CONTACT_STATUS_INFO),
};

export const matchController = {
  list: async (req: Request, res: Response) =>
    res.json({ items: await matches.listMatches(uid(req), { includeDismissed: req.query.includeDismissed === 'true', limit: Math.min(200, Number(req.query.limit) || 100) }), weights: matches.weightsInfo() }),
  recompute: async (req: Request, res: Response) => res.json(await matches.recomputeMatches(uid(req))),
  weights: (_req: Request, res: Response) => res.json(matches.weightsInfo()),
};

export const emailController = {
  list: async (req: Request, res: Response) => res.json(await emails.listDrafts(uid(req))),
  get: async (req: Request, res: Response) => {
    res.json(await draftRepo.getOwned(uid(req), p(req, 'id')));
  },
  create: async (req: Request, res: Response) => res.status(201).json(await emails.createDraft(uid(req), req.body.founderId, req.body.purpose, req.body.variant)),
  update: async (req: Request, res: Response) => res.json(await emails.updateDraft(uid(req), p(req, 'id'), req.body.subject, req.body.body)),
  regenerate: async (req: Request, res: Response) => res.json(await emails.regenerate(uid(req), p(req, 'id'), req.body?.purpose)),
  aiRewrite: async (req: Request, res: Response) => res.json(await emails.aiRewrite(uid(req), p(req, 'id'), req.body?.tone)),
  approve: async (req: Request, res: Response) => res.json(await emails.approveDraft(uid(req), p(req, 'id'))),
  testSend: async (req: Request, res: Response) => res.json(await emails.testSend(uid(req), p(req, 'id'), req.body?.to)),
  async remove(req: Request, res: Response) {
    await emails.deleteDraft(uid(req), p(req, 'id'));
    res.json({ ok: true });
  },
  async config(req: Request, res: Response) {
    const u = await prisma.user.findUniqueOrThrow({ where: { id: uid(req) } });
    res.json(emails.emailConfig(u.email));
  },
};

export const outreachController = {
  list: async (req: Request, res: Response) => res.json(await outreach.listOutreach(uid(req), req.query as never)),
  get: async (req: Request, res: Response) => {
    res.json(await outreachRepo.getOwned(uid(req), p(req, 'id')));
  },
  async create(req: Request, res: Response) {
    const r = await outreach.addToOutreach(uid(req), req.body.founderId, req.body.notes);
    res.status(r.created ? 201 : 200).json(r);
  },
  update: async (req: Request, res: Response) => res.json(await outreach.updateOutreach(uid(req), p(req, 'id'), req.body)),
  note: async (req: Request, res: Response) => res.json(await outreach.addNote(uid(req), p(req, 'id'), req.body.message)),
  async remove(req: Request, res: Response) {
    await outreach.deleteOutreach(uid(req), p(req, 'id'));
    res.json({ ok: true });
  },
};

export const analyticsController = {
  overview: async (req: Request, res: Response) => res.json(await analytics.overview(uid(req))),
};
