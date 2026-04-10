import { Router } from 'express';
import { handleHelenaWebhook } from '../controllers/webhook.controller';

export const webhookRouter = Router();

webhookRouter.post('/', (req, res) => {
  handleHelenaWebhook(req, res).catch(() => {
    if (!res.headersSent) res.sendStatus(500);
  });
});
