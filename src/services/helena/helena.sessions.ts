import { helenaClient } from './helena.client';
import { logger } from '../../utils/logger';

export interface HelenaSession {
  id: string;
  status?: string;
  [key: string]: unknown;
}

export async function getSessionById(sessionId: string): Promise<HelenaSession | null> {
  try {
    const res = await helenaClient.get<HelenaSession>(`/chat/v2/session/${sessionId}`);
    return res.data ?? null;
  } catch (err) {
    logger.error('helena.sessions.getSessionById error', { sessionId, err });
    return null;
  }
}

export async function updateSessionStatus(sessionId: string, status: string): Promise<void> {
  try {
    await helenaClient.put(`/v1/session/${sessionId}/status`, { status });
  } catch (err) {
    logger.error('helena.sessions.updateSessionStatus error', { sessionId, status, err });
  }
}
