import Redis from 'ioredis';
import { config } from '../config';
import { logger } from '../utils/logger';

export type CallState = 'PENDING' | 'RINGING' | 'ACTIVE' | 'ENDED' | 'MISSED' | 'REJECTED';

export interface CallRecord {
  callId: string;
  phone: string;
  contactId?: string;
  contactName: string;
  state: CallState;
  agentId?: string;
  agentName?: string;
  sessionId?: string;
  startedAt: string;     // ISO string
  answeredAt?: string;
  endedAt?: string;
}

// Mapa em memória dos objetos CallOffer (não serializáveis no Redis)
const offerMap = new Map<string, { offer: unknown }>();

const redis = new Redis(config.redis.url);
const TTL = 3600; // 1 hora

function key(callId: string) {
  return `call:${callId}`;
}

export async function createCall(params: {
  callId: string;
  phone: string;
  contactId?: string;
  contactName: string;
  offer: unknown;
  startedAt: Date;
}): Promise<CallRecord> {
  const record: CallRecord = {
    callId: params.callId,
    phone: params.phone,
    contactId: params.contactId,
    contactName: params.contactName,
    state: 'RINGING',
    startedAt: params.startedAt.toISOString(),
  };

  await redis.setex(key(params.callId), TTL, JSON.stringify(record));
  offerMap.set(params.callId, { offer: params.offer });

  logger.debug(`Call created: ${params.callId} → RINGING`);
  return record;
}

export async function getCall(callId: string): Promise<CallRecord | null> {
  const raw = await redis.get(key(callId));
  if (!raw) return null;
  return JSON.parse(raw) as CallRecord;
}

export async function getState(callId: string): Promise<CallState | null> {
  const record = await getCall(callId);
  return record?.state ?? null;
}

export async function setState(callId: string, state: CallState): Promise<void> {
  const record = await getCall(callId);
  if (!record) {
    logger.warn(`setState: call ${callId} not found`);
    return;
  }
  record.state = state;
  if (state === 'ACTIVE') record.answeredAt = new Date().toISOString();
  if (['ENDED', 'MISSED', 'REJECTED'].includes(state)) record.endedAt = new Date().toISOString();

  await redis.setex(key(callId), TTL, JSON.stringify(record));
  logger.debug(`Call ${callId} → ${state}`);
}

export async function setAgentOnCall(callId: string, agentId: string, agentName: string): Promise<void> {
  const record = await getCall(callId);
  if (!record) return;
  record.agentId = agentId;
  record.agentName = agentName;
  await redis.setex(key(callId), TTL, JSON.stringify(record));
}

export async function setSessionOnCall(callId: string, sessionId: string): Promise<void> {
  const record = await getCall(callId);
  if (!record) return;
  record.sessionId = sessionId;
  await redis.setex(key(callId), TTL, JSON.stringify(record));
}

export function getOffer(callId: string): unknown | null {
  return offerMap.get(callId)?.offer ?? null;
}

export function removeOffer(callId: string): void {
  offerMap.delete(callId);
}

export function getDurationSeconds(record: CallRecord): number {
  const start = record.answeredAt ?? record.startedAt;
  const end = record.endedAt ?? new Date().toISOString();
  return Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000);
}
