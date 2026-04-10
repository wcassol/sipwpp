import { Request, Response } from 'express';
import { getContactByPhone } from '../services/helena/helena.contacts';
import { logger } from '../utils/logger';

// Palavras-chave que indicam pedido de atendimento por voz
const CALL_REQUEST_PATTERNS = [
  /\bquero\s+falar\b/i,
  /\batendimento\b/i,
  /\batendente\b/i,
  /\bfalar\s+com\s+(algu[eé]m|um\s+agente|uma\s+pessoa)\b/i,
  /\bligar\b/i,
  /\bchamada\b/i,
  /\bpessoa\b/i,
  /\bhumano\b/i,
];

function isCallRequest(text: string): boolean {
  return CALL_REQUEST_PATTERNS.some(p => p.test(text));
}

export async function handleHelenaWebhook(req: Request, res: Response): Promise<void> {
  const payload = req.body as {
    event?: string;
    message?: { from?: string; text?: string; body?: string };
    session?: { id?: string };
  };

  logger.debug('Helena webhook received', { event: payload.event });

  // Responder 200 imediatamente para evitar timeout da Helena
  res.sendStatus(200);

  const text = payload.message?.text ?? payload.message?.body ?? '';
  const phone = payload.message?.from ?? '';
  const sessionId = payload.session?.id ?? '';

  if (!text || !phone) return;

  if (!isCallRequest(text)) {
    logger.debug('Webhook: not a call request, ignoring', { text: text.slice(0, 50) });
    return;
  }

  logger.info(`Call request detected from ${phone}: "${text.slice(0, 60)}"`);

  const contact = await getContactByPhone(phone);
  const name = contact?.name ?? phone;

  logger.info(`Contact resolved: ${name} (sessionId: ${sessionId})`);

  // Notificar agentes via Socket.IO que alguém está pedindo atendimento por voz
  const { emitToAgents } = await import('../server/websocket');
  emitToAgents('voice_request', {
    phone,
    contactName: name,
    contactId: contact?.id ?? null,
    sessionId,
    message: text,
  });
}
