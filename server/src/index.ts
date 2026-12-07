import { env } from './config/env.js';
import { createApp } from './app.js';
import { prisma } from './lib/prisma.js';

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.log(`Proofr Outreach API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  console.log(`Mail: ${env.smtpConfigured ? 'SMTP' : env.USE_ETHEREAL_FALLBACK ? 'Ethereal sandbox fallback' : 'disabled'}`);
});

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
