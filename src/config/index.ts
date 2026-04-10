import 'dotenv/config';

function require_env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  baseUrl: process.env.BASE_URL ?? 'http://localhost:3000',

  wavoip: {
    deviceTokens: require_env('WAVOIP_DEVICE_TOKENS').split(',').map(t => t.trim()).filter(Boolean),
  },

  helena: {
    apiUrl: process.env.HELENA_API_URL ?? 'https://api.helena.run/core/v1',
    bearerToken: require_env('HELENA_BEARER_TOKEN'),
    webhookSecret: process.env.HELENA_WEBHOOK_SECRET ?? '',
  },

  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
  },

  jwt: {
    secret: require_env('JWT_SECRET'),
  },

  call: {
    ringTimeoutSeconds: parseInt(process.env.CALL_RING_TIMEOUT_SECONDS ?? '90', 10),
  },

  authStateDir: process.env.AUTH_STATE_DIR ?? './auth_state',
};
