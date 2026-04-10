import { getWavoip } from './wavoip.client';
import { logger } from '../../utils/logger';
import { normalizePhone } from '../../utils/phone.normalizer';

interface WavoipDevice {
  startCall(phone: string): unknown;
  status: string;
}

interface WavoipInstance {
  devices: WavoipDevice[];
}

/**
 * Inicia uma chamada WhatsApp de saída para o número fornecido.
 * Usa o primeiro dispositivo disponível (status 'open').
 * Retorna o objeto de chamada ativa retornado pelo WaVoIP.
 */
export async function startOutboundCall(phone: string): Promise<{ callId: string; activeCall: unknown }> {
  const wavoip = getWavoip() as WavoipInstance;

  const availableDevice = wavoip.devices.find(d => d.status === 'open');
  if (!availableDevice) {
    throw new Error('No available WaVoIP device. All devices are busy or disconnected.');
  }

  const normalized = normalizePhone(phone);
  logger.info(`Starting outbound call to ${normalized}`);

  const activeCall = availableDevice.startCall(normalized);

  // WaVoIP retorna um objeto de chamada; o id pode variar pela versão da lib
  const callId = (activeCall as { id?: string })?.id ?? `out-${Date.now()}`;

  return { callId, activeCall };
}
