/**
 * API integration tests against a real PostgreSQL test database (DATABASE_URL_TEST).
 * Run: npm run test:integration
 */
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { execSync } from 'node:child_process';

const TEST_DB = process.env.DATABASE_URL_TEST ?? 'postgresql://proofr:proofr_dev@localhost:5440/proofr_test';
process.env.DATABASE_URL = TEST_DB;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.USE_ETHEREAL_FALLBACK = 'false'; // no network in tests
process.env.TEST_EMAIL_ALLOWLIST = '';

let app: import('express').Express;
let prisma: import('@prisma/client').PrismaClient;

beforeAll(async () => {
  if (!/proofr_test/.test(TEST_DB)) throw new Error('Refusing to run integration tests against a non-test database');
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: TEST_DB }, stdio: 'ignore' });
  ({ prisma } = await import('../../src/lib/prisma.js'));
  // clean slate in the dedicated test database only
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(', ')} CASCADE`);
  const { createApp } = await import('../../src/app.js');
  app = createApp();
  // minimal curated fixture
  const s = await prisma.startup.create({
    data: { slug: 'payco', name: 'PayCo', website: 'https://payco.example', domain: 'payco.example', description: 'Payments APIs', industry: 'Fintech', tags: ['fintech'], techKeywords: ['go', 'react'], headquarters: 'Bengaluru', stage: 'Growth', sourceUrl: 'https://payco.example' },
  });
  await prisma.founder.create({ data: { startupId: s.id, name: 'Rahul Verma', designation: 'CEO', education: ['IIT Roorkee'], sourceUrl: 'https://payco.example' } });
}, 120_000);
afterAll(async () => prisma?.$disconnect());

async function signup(email: string) {
  const agent = request.agent(app);
  const r = await agent.post('/api/auth/register').send({ name: 'Test User', email, password: 'password123' });
  expect(r.status).toBe(201);
  return agent;
}

describe('auth', () => {
  it('registers, rejects duplicates, logs in and out', async () => {
    const a = await signup('a@test.dev');
    expect((await a.get('/api/auth/me')).body.user.email).toBe('a@test.dev');
    expect((await request(app).post('/api/auth/register').send({ name: 'x', email: 'a@test.dev', password: 'password123' })).status).toBe(409);
    expect((await request(app).post('/api/auth/login').send({ email: 'a@test.dev', password: 'wrongpass' })).status).toBe(401);
    expect((await a.post('/api/auth/logout')).status).toBe(200);
  });
  it('sets an http-only session cookie', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'C', email: 'c@test.dev', password: 'password123' });
    expect(String(r.headers['set-cookie'])).toMatch(/HttpOnly/i);
  });
  it('protects routes', async () => {
    expect((await request(app).get('/api/profile')).status).toBe(401);
    expect((await request(app).get('/api/founders')).status).toBe(401);
  });
  it('validates input', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: '', email: 'nope', password: '1' });
    expect(r.status).toBe(400);
  });
});

describe('end-to-end flow + isolation', () => {
  it('profile → matches → draft → approve → test-send restriction → outreach → analytics', async () => {
    const a = await signup('flow@test.dev');
    await a
      .put('/api/profile')
      .send({ fullName: 'Flow User', skills: ['Go', 'React'], education: [{ institution: 'IIT Roorkee' }], confirm: true })
      .expect(200);
    const prefs = await a.put('/api/profile/preferences?complete=true').send({ industries: ['Fintech'] });
    expect(prefs.body.matchesComputed).toBe(1);

    const matches = await a.get('/api/matches');
    expect(matches.body.items[0].explanation.sharedEducation).toEqual(['IIT Roorkee']);
    const founderId = matches.body.items[0].founderId;

    const draft = await a.post('/api/emails').send({ founderId });
    expect(draft.status).toBe(201);
    expect(draft.body.subject).toContain('IIT Roorkee');

    await a.put(`/api/emails/${draft.body.id}`).send({ subject: 'Edited', body: 'Edited body' }).expect(200);
    expect((await a.post(`/api/emails/${draft.body.id}/approve`)).body.status).toBe('APPROVED');

    // backend refuses any recipient that is not the user's own address
    const toFounder = await a.post(`/api/emails/${draft.body.id}/test-send`).send({ to: 'rahul@payco.example' });
    expect(toFounder.status).toBe(403);
    // own address passes the guard; sending itself is disabled in tests (503), proving no silent "success"
    expect((await a.post(`/api/emails/${draft.body.id}/test-send`).send({})).status).toBe(503);

    const o = await a.get('/api/outreach');
    expect(o.body.items).toHaveLength(1); // draft creation put the founder into the pipeline
    const oid = o.body.items[0].id;
    await a.patch(`/api/outreach/${oid}`).send({ status: 'REPLIED', followUpAt: '2026-12-20' }).expect(200);
    const detail = await a.get(`/api/outreach/${oid}`);
    expect(detail.body.status).toBe('REPLIED');
    expect(detail.body.activities.map((x: { type: string }) => x.type)).toEqual(expect.arrayContaining(['CREATED', 'DRAFT_SAVED', 'APPROVED', 'STATUS_CHANGE', 'FOLLOW_UP_SET']));

    const an = await a.get('/api/analytics/overview');
    expect(an.body.totals).toMatchObject({ drafts: 1, outreach: 1, matches: 1, testSent: 0 });
    expect(an.body.statusDistribution.find((s: { status: string }) => s.status === 'REPLIED').count).toBe(1);

    // another user sees none of it
    const b = await signup('other@test.dev');
    expect((await b.get(`/api/emails/${draft.body.id}`)).status).toBe(404);
    expect((await b.patch(`/api/outreach/${oid}`).send({ status: 'CLOSED' })).status).toBe(404);
    expect((await b.get('/api/emails')).body).toEqual([]);
    expect((await b.get('/api/analytics/overview')).body.totals.drafts).toBe(0);
  });

  it('CSV import is private to the importer and detects duplicates', async () => {
    const a = await signup('csv@test.dev');
    const csv = 'name,website,industry,founder_name\nNewCo,https://newco.example,SaaS,Asha Rao\nPayCo Dup,https://payco.example,Fintech,X\n';
    const r = await a.post('/api/import/startups').attach('file', Buffer.from(csv), 'startups.csv');
    expect(r.status).toBe(200);
    expect(r.body.created).toBe(1);
    expect(r.body.duplicates[0].reason).toContain('same domain');
    expect((await a.get('/api/startups').query({ q: 'NewCo' })).body.total).toBe(1);
    const b = await signup('csv2@test.dev');
    expect((await b.get('/api/startups').query({ q: 'NewCo' })).body.total).toBe(0);
  });

  it('rejects non-resume uploads', async () => {
    const a = await signup('upload@test.dev');
    const r = await a.post('/api/resume').attach('resume', Buffer.from('hello'), 'notes.txt');
    expect(r.status).toBe(400);
    const fake = await a.post('/api/resume').attach('resume', Buffer.from('not a pdf'), 'cv.pdf');
    expect(fake.status).toBe(400);
  });
});
