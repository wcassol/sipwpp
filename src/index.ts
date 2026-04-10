import http from 'http';
import { createApp } from './server/app';
import { initWebSocket } from './server/websocket';
import { initWavoip } from './services/wavoip/wavoip.client';
import { config } from './config';
import { logger } from './utils/logger';

async function main() {
  const app = createApp();
  const server = http.createServer(app);
  initWebSocket(server);

  await initWavoip();

  server.listen(config.port, () => {
    logger.info(`Server running on port ${config.port} [${config.nodeEnv}]`);
    logger.info(`Agent dashboard: ${config.baseUrl}/agent-dashboard/`);
    logger.info(`WaVoIP QR: ${config.baseUrl}/admin/qr`);
  });
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
