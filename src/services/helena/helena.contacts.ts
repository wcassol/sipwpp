import { helenaClient } from './helena.client';
import { logger } from '../../utils/logger';

export interface HelenaContact {
  id: string;
  name?: string;
  phone?: string;
  [key: string]: unknown;
}

export async function getContactByPhone(phone: string): Promise<HelenaContact | null> {
  try {
    // Helena espera número sem o '+'
    const normalized = phone.replace(/^\+/, '');
    const res = await helenaClient.get<HelenaContact>(`/contact/phonenumber/${normalized}`);
    return res.data ?? null;
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status;
    if (status === 404) return null;
    logger.error('helena.contacts.getContactByPhone error', { phone, err });
    return null;
  }
}
