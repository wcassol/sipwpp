import axios from 'axios';
import axiosRetry from 'axios-retry';
import PQueue from 'p-queue';
import { config } from '../../config';
import { logger } from '../../utils/logger';

// Fila: max 5 requests simultâneos, intervalo de 200ms (≈300 req/min < limite Helena 1000/5min)
const queue = new PQueue({ concurrency: 5, interval: 200, intervalCap: 1 });

const client = axios.create({
  baseURL: config.helena.apiUrl,
  headers: {
    Authorization: `Bearer ${config.helena.bearerToken}`,
    'Content-Type': 'application/json',
  },
  timeout: 10_000,
});

axiosRetry(client, {
  retries: 3,
  retryDelay: axiosRetry.exponentialDelay,
  retryCondition: (err) => {
    const status = err.response?.status;
    return status === 429 || status === 503 || axiosRetry.isNetworkError(err);
  },
  onRetry: (count, err) => {
    logger.warn(`Helena API retry ${count}: ${err.message}`);
  },
});

type RequestFn = () => Promise<unknown>;

function enqueue<T>(fn: RequestFn): Promise<T> {
  return queue.add(fn) as Promise<T>;
}

export const helenaClient = {
  get:    <T = unknown>(url: string, cfg?: object) => enqueue<{ data: T }>(() => client.get(url, cfg)),
  post:   <T = unknown>(url: string, body?: unknown, cfg?: object) => enqueue<{ data: T }>(() => client.post(url, body, cfg)),
  put:    <T = unknown>(url: string, body?: unknown, cfg?: object) => enqueue<{ data: T }>(() => client.put(url, body, cfg)),
  patch:  <T = unknown>(url: string, body?: unknown, cfg?: object) => enqueue<{ data: T }>(() => client.patch(url, body, cfg)),
  delete: <T = unknown>(url: string, cfg?: object) => enqueue<{ data: T }>(() => client.delete(url, cfg)),
};
