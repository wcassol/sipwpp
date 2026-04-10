import { Router } from 'express';
import { acceptCall, rejectCall, endCall, outboundCall } from '../controllers/call.controller';

export const callRouter = Router();

callRouter.post('/:id/accept', (req, res) => {
  acceptCall(req, res).catch(() => {
    if (!res.headersSent) res.sendStatus(500);
  });
});

callRouter.post('/:id/reject', (req, res) => {
  rejectCall(req, res).catch(() => {
    if (!res.headersSent) res.sendStatus(500);
  });
});

callRouter.post('/:id/end', (req, res) => {
  endCall(req, res).catch(() => {
    if (!res.headersSent) res.sendStatus(500);
  });
});

callRouter.post('/outbound', (req, res) => {
  outboundCall(req, res).catch(() => {
    if (!res.headersSent) res.sendStatus(500);
  });
});
