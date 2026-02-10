import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './db';
import { seedTemplates } from './seed';
import { templatesRouter } from './routes/templates';
import { invoicesRouter } from './routes/invoices';
import { agentRouter } from './routes/agent';
import { renderRouter } from './routes/render';
import { paymentsRouter } from './routes/payments';

const app = express();
const PORT = process.env.PORT || 8080;

// ── Middleware ──
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// ── Static files (PDFs) ──
app.use('/static', express.static('public'));

// ── Health ──
app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// ── Routes ──
app.use('/templates', templatesRouter);
app.use('/invoices', invoicesRouter);
app.use('/agent', agentRouter);
app.use('/render', renderRouter);
app.use('/payments', paymentsRouter);

// ── Start ──
async function start() {
  await connectDB();
  await seedTemplates();
  app.listen(PORT, () => {
    console.log(`[api] Listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('[api] Failed to start:', err);
  process.exit(1);
});
