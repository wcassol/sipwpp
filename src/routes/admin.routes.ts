import { Router } from 'express';
import { getWavoip } from '../services/wavoip/wavoip.client';
import { logger } from '../utils/logger';

export const adminRouter = Router();

// Página simples para exibir status dos dispositivos WaVoIP
adminRouter.get('/qr', (_req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <title>WaVoIP — Status dos Dispositivos</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { font-family: sans-serif; max-width: 600px; margin: 40px auto; padding: 0 20px; }
        .device { border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin: 12px 0; }
        .open { border-color: #22c55e; background: #f0fdf4; }
        .connecting { border-color: #f59e0b; background: #fffbeb; }
        .disconnected { border-color: #ef4444; background: #fef2f2; }
        .status { font-weight: bold; }
      </style>
    </head>
    <body>
      <h1>WaVoIP — Dispositivos</h1>
      <p>Consulte os logs do servidor para ver o QR code de pareamento.</p>
      <p>Para parear um novo dispositivo, o QR code é exibido no console do servidor na inicialização.</p>
      <div id="devices">
        <div class="device">
          <p>Carregando status...</p>
        </div>
      </div>
      <script>
        fetch('/admin/qr/status')
          .then(r => r.json())
          .then(data => {
            const container = document.getElementById('devices');
            if (!data.devices || data.devices.length === 0) {
              container.innerHTML = '<div class="device disconnected"><p>Nenhum dispositivo configurado.</p></div>';
              return;
            }
            container.innerHTML = data.devices.map((d, i) =>
              '<div class="device ' + d.status + '">' +
              '<p><strong>Dispositivo ' + (i + 1) + '</strong></p>' +
              '<p>Status: <span class="status">' + d.status + '</span></p>' +
              '</div>'
            ).join('');
          })
          .catch(() => {
            document.getElementById('devices').innerHTML = '<p>Erro ao carregar status.</p>';
          });
      </script>
    </body>
    </html>
  `);
});

adminRouter.get('/qr/status', (_req, res) => {
  try {
    const wavoip = getWavoip() as { devices?: Array<{ status: string }> };
    const devices = (wavoip.devices ?? []).map((d, i) => ({
      index: i,
      status: d.status,
    }));
    res.json({ devices });
  } catch (err) {
    logger.error('admin/qr/status error', { err });
    res.status(503).json({ error: 'WaVoIP not ready' });
  }
});
