import { Router } from 'express';
import multer from 'multer';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { requireAuth, validate } from '../middleware/index.js';
import { badRequest } from '../utils/errors.js';
import * as v from '../validators/index.js';
import {
  analyticsController as analytics,
  authController as auth,
  emailController as emails,
  founderController as founders,
  matchController as matches,
  outreachController as outreach,
  profileController as profile,
  startupController as startups,
} from '../controllers/index.js';

const isTest = process.env.NODE_ENV === 'test';
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: isTest ? 1000 : 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMIT', message: 'Too many attempts — try again in a few minutes' } } });
const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: isTest ? 1000 : 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => req.userId ?? ipKeyGenerator(req.ip ?? ''),
  handler: (req, res) => {
    const reset = (req as { rateLimit?: { resetTime?: Date } }).rateLimit?.resetTime;
    const mins = reset ? Math.max(1, Math.ceil((reset.getTime() - Date.now()) / 60000)) : 60;
    res.status(429).json({ error: { code: 'RATE_LIMIT', message: `You've used Proofr Assist a lot this hour. Please try again in ${mins} minute${mins === 1 ? '' : 's'}.` } });
  },
});
const sendLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: isTest ? 1000 : 20, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: { code: 'RATE_LIMIT', message: 'Test-send limit reached (20/hour)' } } });

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = /\.(pdf|docx)$/i.test(file.originalname);
    if (ok) cb(null, true);
    else cb(badRequest('Only .pdf and .docx files are accepted'));
  },
});
const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = /\.csv$/i.test(file.originalname);
    if (ok) cb(null, true);
    else cb(badRequest('Only .csv files are accepted'));
  },
});

export const api = Router();

api.get('/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

// auth
api.post('/auth/register', authLimiter, validate(v.registerSchema), auth.register);
api.post('/auth/login', authLimiter, validate(v.loginSchema), auth.login);
api.post('/auth/logout', auth.logout);
api.post('/auth/forgot-password', authLimiter, validate(v.forgotSchema), auth.forgot);
api.post('/auth/reset-password', authLimiter, validate(v.resetSchema), auth.reset);
api.get('/auth/me', requireAuth, auth.me);
api.post('/users/me/password', requireAuth, validate(v.changePasswordSchema), auth.changePassword);
api.delete('/users/me', requireAuth, auth.deleteAccount);

// everything below requires a session
api.use(requireAuth);

api.get('/profile', profile.get);
api.put('/profile', validate(v.profileSchema), profile.save);
api.put('/profile/preferences', validate(v.preferenceSchema), profile.savePreferences);
api.post('/profile/onboarding-step', profile.step);
api.post('/resume', resumeUpload.single('resume'), profile.upload);
api.post('/resume/insights', aiLimiter, profile.insights);

api.get('/startups', validate(v.startupQuery, 'query'), startups.list);
api.get('/startups/facets', startups.facets);
api.get('/startups/export', validate(v.startupQuery, 'query'), startups.exportCsv);
api.get('/startups/sources', startups.sources);
api.get('/import/template', startups.template);
api.post('/import/startups', csvUpload.single('file'), startups.importCsv);
api.get('/startups/:id', startups.get);
api.delete('/startups/:id', startups.remove);

api.get('/founders', validate(v.founderQuery, 'query'), founders.list);
api.get('/founders/contact-statuses', founders.contactStatuses);
api.get('/founders/:id', founders.get);
api.post('/founders/:id/dismiss', founders.dismiss);
api.delete('/founders/:id/dismiss', founders.undismiss);

api.get('/saved-founders', founders.saved);
api.put('/saved-founders/:id', founders.save);
api.delete('/saved-founders/:id', founders.unsave);

api.get('/matches', matches.list);
api.post('/matches/recompute', matches.recompute);
api.get('/matches/weights', matches.weights);

api.get('/emails', emails.list);
api.get('/emails/config', emails.config);
api.post('/emails', validate(v.draftCreateSchema), emails.create);
api.get('/emails/:id', emails.get);
api.put('/emails/:id', validate(v.draftUpdateSchema), emails.update);
api.post('/emails/:id/regenerate', validate(v.regenerateSchema), emails.regenerate);
api.post('/emails/:id/ai-rewrite', aiLimiter, validate(v.aiRewriteSchema), emails.aiRewrite);
api.post('/emails/:id/approve', emails.approve);
api.post('/emails/:id/test-send', sendLimiter, validate(v.testSendSchema), emails.testSend);
api.delete('/emails/:id', emails.remove);

api.get('/outreach', validate(v.outreachQuery, 'query'), outreach.list);
api.post('/outreach', validate(v.outreachCreateSchema), outreach.create);
api.get('/outreach/:id', outreach.get);
api.patch('/outreach/:id', validate(v.outreachUpdateSchema), outreach.update);
api.post('/outreach/:id/notes', validate(v.outreachNoteSchema), outreach.note);
api.delete('/outreach/:id', outreach.remove);

api.get('/analytics/overview', analytics.overview);
