import { Request, Response } from 'express';
import {
  getCall,
  getOffer,
  getState,
  removeOffer,
  setAgentOnCall,
  setSessionOnCall,
  setState,
  getDurationSeconds,
  createCall,
} from '../managers/call.manager';
import { startOutboundCall } from '../services/wavoip/wavoip.outbound';
import { createNote, buildCallNote } from '../services/helena/helena.notes';
import { getContactByPhone } from '../services/helena/helena.contacts';
import { emitToAgents } from '../server/websocket';
import { logger } from '../utils/logger';

export async function acceptCall(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const agentId = (req as Request & { agentId?: string }).agentId ?? 'agent';
  const agentName = (req as Request & { agentName?: string }).agentName ?? agentId;

  const state = await getState(id);
  if (state !== 'RINGING') {
    res.status(409).json({ error: `Call is not in RINGING state (current: ${state})` });
    return;
  }

  const offer = getOffer(id) as { accept(): void } | null;
  if (!offer) {
    res.status(404).json({ error: 'Call offer not found' });
    return;
  }

  offer.accept();
  await setState(id, 'ACTIVE');
  await setAgentOnCall(id, agentId, agentName);
  removeOffer(id);

  emitToAgents('call_accepted', { callId: id, agentId, agentName });
  logger.info(`Call ${id} accepted by agent ${agentName}`);

  res.json({ ok: true, callId: id });
}

export async function rejectCall(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const offer = getOffer(id) as { reject(): void } | null;
  if (offer) {
    offer.reject();
    removeOffer(id);
  }

  await setState(id, 'REJECTED');
  emitToAgents('call_rejected', { callId: id });
  logger.info(`Call ${id} rejected`);

  res.json({ ok: true });
}

export async function endCall(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const record = await getCall(id);
  if (!record) {
    res.status(404).json({ error: 'Call not found' });
    return;
  }

  await setState(id, 'ENDED');
  emitToAgents('call_ended', { callId: id });

  // Log no Helena CRM se houver sessionId
  if (record.sessionId) {
    const duration = getDurationSeconds(record);
    const note = buildCallNote({
      durationSeconds: duration,
      agentName: record.agentName,
      status: 'Encerrada pelo agente',
      startedAt: new Date(record.startedAt),
    });
    await createNote(record.sessionId, note);
  }

  logger.info(`Call ${id} ended`);
  res.json({ ok: true });
}

export async function outboundCall(req: Request, res: Response): Promise<void> {
  const { phone, sessionId } = req.body as { phone?: string; sessionId?: string };

  if (!phone) {
    res.status(400).json({ error: 'phone is required' });
    return;
  }

  try {
    const { callId } = await startOutboundCall(phone);
    const contact = await getContactByPhone(phone);

    await createCall({
      callId,
      phone,
      contactId: contact?.id,
      contactName: contact?.name ?? phone,
      offer: null,
      startedAt: new Date(),
    });

    if (sessionId) {
      await setSessionOnCall(callId, sessionId);
    }

    await setState(callId, 'ACTIVE');
    emitToAgents('outbound_call_started', { callId, phone, contactName: contact?.name ?? phone });

    logger.info(`Outbound call to ${phone}, callId: ${callId}`);
    res.json({ ok: true, callId });
  } catch (err) {
    logger.error('outboundCall error', { phone, err });
    res.status(503).json({ error: (err as Error).message });
  }
}
