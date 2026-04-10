import { helenaClient } from './helena.client';
import { logger } from '../../utils/logger';

export async function sendText(phone: string, text: string): Promise<void> {
  try {
    await helenaClient.post('/send/text', { phone, text });
  } catch (err) {
    logger.error('helena.messages.sendText error', { phone, err });
    throw err;
  }
}
