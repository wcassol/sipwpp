import { getContactByPhone } from '../helena/helena.contacts';
import { emitToAgents } from '../../server/websocket';
import { createCall, getState, setState } from '../../managers/call.manager';
import { config } from '../../config';
import { logger } from '../../utils/logger';
import { normalizePhone } from '../../utils/phone.normalizer';

interface CallOffer {
  id: string;
  peer: { phone: string; name?: string };
  accept(): void;
  reject(): void;
}

interface WavoipDevice {
  onOffer(cb: (offer: CallOffer) => void): void;
  status: string;
}

interface WavoipInstance {
  devices: WavoipDevice[];
}

export function setupInboundHandler(wavoip: WavoipInstance): void {
  if (!Array.isArray(wavoip.devices)) {
    logger.warn('WaVoIP: no devices array found');
    return;
  }

  wavoip.devices.forEach((device, index) => {
    device.onOffer(async (callOffer: CallOffer) => {
      const rawPhone = callOffer.peer?.phone ?? '';
      const phone = normalizePhone(rawPhone);
      const callId = callOffer.id;

      logger.info(`Incoming call: ${phone} (callId: ${callId}, device: ${index})`);

      const contact = await getContactByPhone(phone);

      await createCall({
        callId,
        phone,
        contactId: contact?.id,
        contactName: contact?.name ?? phone,
        offer: callOffer,
        startedAt: new Date(),
      });

      emitToAgents('incoming_call', {
        callId,
        phone,
        contactName: contact?.name ?? phone,
        contactId: contact?.id ?? null,
      });

      // Timeout: sem agente em N segundos → MISSED
      const timeoutMs = config.call.ringTimeoutSeconds * 1000;
      setTimeout(async () => {
        const state = await getState(callId);
        if (state === 'RINGING') {
          logger.info(`Call ${callId} timed out — marking as MISSED`);
          callOffer.reject();
          await setState(callId, 'MISSED');
          emitToAgents('call_missed', { callId, phone, contactName: contact?.name ?? phone });
        }
      }, timeoutMs);
    });
  });
}
