import { Router } from 'express';

export const agentRouter = Router();

// Lista agentes conectados via Socket.IO
agentRouter.get('/', async (_req, res) => {
  try {
    const { Server } = await import('socket.io');
    // Retorna contagem básica — expandível com store de agentes
    res.json({ status: 'ok', message: 'Use Socket.IO /agents namespace for real-time agent status' });
  } catch {
    res.json({ status: 'ok' });
  }
});
