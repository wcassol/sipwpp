import { helenaClient } from './helena.client';
import { logger } from '../../utils/logger';

export async function createNote(sessionId: string, text: string): Promise<void> {
  try {
    await helenaClient.post(`/session/${sessionId}/note`, { text });
  } catch (err) {
    logger.error('helena.notes.createNote error', { sessionId, err });
  }
}

export function buildCallNote(params: {
  durationSeconds: number;
  agentName?: string;
  status: string;
  startedAt: Date;
}): string {
  const mins = Math.floor(params.durationSeconds / 60);
  const secs = params.durationSeconds % 60;
  const duration = `${mins}m ${String(secs).padStart(2, '0')}s`;
  const startedAt = params.startedAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

  return [
    '📞 Chamada WhatsApp (WaVoIP)',
    `Duração: ${duration}`,
    `Agente: ${params.agentName ?? 'Desconhecido'}`,
    `Status: ${params.status}`,
    `Início: ${startedAt}`,
  ].join('\n');
}
