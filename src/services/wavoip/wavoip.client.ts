import { config } from '../../config';
import { logger } from '../../utils/logger';
import { setupInboundHandler } from './wavoip.inbound';

// wavoip-api é uma biblioteca TypeScript para interagir com o servidor WaVoIP
// Documentação: https://wavoip.gitbook.io/api/websocket
let wavoipInstance: unknown = null;

export function getWavoip(): unknown {
  if (!wavoipInstance) throw new Error('WaVoIP not initialized. Call initWavoip() first.');
  return wavoipInstance;
}

export async function initWavoip(): Promise<void> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Wavoip } = require('wavoip-api');

    const wavoip = new Wavoip({ deviceTokens: config.wavoip.deviceTokens });
    wavoipInstance = wavoip;

    setupInboundHandler(wavoip);

    logger.info(`WaVoIP initialized with ${config.wavoip.deviceTokens.length} device(s)`);

    // Log status de cada dispositivo
    if (Array.isArray(wavoip.devices)) {
      wavoip.devices.forEach((device: { status: string; id?: string }, i: number) => {
        logger.info(`WaVoIP device[${i}] status: ${device.status}`);
      });
    }
  } catch (err) {
    logger.error('Failed to initialize WaVoIP', { err });
    throw err;
  }
}
