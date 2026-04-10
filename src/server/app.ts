import express from 'express';
import { webhookRouter } from '../routes/webhook.routes';
import { callRouter } from '../routes/call.routes';
import { agentRouter } from '../routes/agent.routes';
import { adminRouter } from '../routes/admin.routes';

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(express.static('public'));

  app.use('/webhook', webhookRouter);
  app.use('/api/calls', callRouter);
  app.use('/api/agents', agentRouter);
  app.use('/admin', adminRouter);

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  return app;
}
