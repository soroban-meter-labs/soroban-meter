import { redactUrl, scrubUrl } from './redact.js';

export class RpcError extends Error {
  /**
   * @param {string} message
   * @param {{ status?: number|null, code?: number|null, retryable?: boolean }} [details]
   */
  constructor(message, { status = null, code = null, retryable = false } = {}) {
    super(message);
    this.name = 'RpcError';
    this.status = status;
    this.code = code;
    this.retryable = retryable;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Delay before retry number `attempt + 1`: `baseMs * 2 ** attempt`, scaled by a
 * random factor in [0.5, 1.5) so parallel clients do not retry in lockstep.
 *
 * @param {number} baseMs
 * @param {number} attempt zero-based index of the attempt that just failed
 * @param {() => number} [random] returns a number in [0, 1), like `Math.random`
 * @returns {number}
 */
export function backoffDelay(baseMs, attempt, random = Math.random) {
  return baseMs * 2 ** attempt * (0.5 + random());
}
function requireInteger(name, value, min) {
  if (!Number.isInteger(value) || value < min) {
    const kind = min > 0 ? 'a positive integer' : 'a non-negative integer';
    throw new TypeError(`${name} must be ${kind}, got ${String(value)}`);
  }
}

function parseRpcUrl(rpcUrl) {
  let url;
  try {
    url = new URL(rpcUrl);
  } catch {
    throw new TypeError('invalid RPC URL (not shown because it may contain an API key)');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new TypeError(`RPC URL must be http(s): ${redactUrl(rpcUrl)}`);
  }
  return url;
}

async function attemptOnce({ url, body, timeoutMs, fetchImpl }) {
  const rpcError = (message, details) => new RpcError(scrubUrl(message, url), details);
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (cause) {
    if (cause?.name === 'TimeoutError') {
      throw rpcError(`request timed out after ${timeoutMs} ms`, { retryable: true });
    }
    throw rpcError(`network error: ${cause.message}`, { retryable: true });
  }
  if (response.status === 429 || response.status >= 500) {
    throw rpcError(`RPC returned HTTP ${response.status}`, { status: response.status, retryable: true });
  }
  if (!response.ok) {
    throw rpcError(`RPC returned HTTP ${response.status}`, { status: response.status });
  }
  let raw;
  try {
    raw = await response.text();
  } catch (cause) {
    throw rpcError(`failed to read RPC response body: ${cause.message}`, { status: response.status, retryable: true });
  }
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    throw rpcError(`RPC returned invalid JSON: ${scrubUrl(raw, url).slice(0, 200)}`, { status: response.status });
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw rpcError('RPC response was not a JSON-RPC object', { status: response.status });
  }
  if (payload.error) {
    throw rpcError(`RPC error ${payload.error.code}: ${payload.error.message}`, {
      code: payload.error.code ?? null,
    });
  }
  if (!payload.result) throw rpcError('RPC response had no result');
  return payload.result;
}

/**
 * Send one JSON-RPC request and return its `result`.
 * Network errors, also while the response body is read, timeouts, HTTP 429 and HTTP 5xx are retried with exponential
 * backoff and jitter.
 *
 * @param {string} method
 * @param {object} params
 * @param {object} options
 * @param {string} options.rpcUrl
 * @param {number} [options.timeoutMs] positive integer
 * @param {number} [options.retries] extra attempts after the first, non-negative integer
 * @param {number} [options.retryDelayMs] base delay, doubled after each failed attempt, non-negative integer
 * @param {typeof fetch} [options.fetchImpl]
 * @param {() => number} [options.random] jitter source returning [0, 1), defaults to `Math.random`
 */
export async function callRpc(method, params, {
  rpcUrl,
  timeoutMs = 15000,
  retries = 2,
  retryDelayMs = 500,
  fetchImpl = globalThis.fetch,
  random = Math.random,
}) {
  const url = parseRpcUrl(rpcUrl);
  requireInteger('timeoutMs', timeoutMs, 1);
  requireInteger('retries', retries, 0);
  requireInteger('retryDelayMs', retryDelayMs, 0);
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params });

  for (let attempt = 0; ; attempt += 1) {
    try {
      return await attemptOnce({ url, body, timeoutMs, fetchImpl });
    } catch (error) {
      if (!error.retryable || attempt >= retries) throw error;
      await sleep(backoffDelay(retryDelayMs, attempt, random));
    }
  }
}

/**
 * Call simulateTransaction and return the JSON-RPC `result`. Also takes every option of `callRpc`.
 *
 * @param {object} options
 * @param {string} options.transaction base64 TransactionEnvelope with one invokeHostFunction operation
 * @param {number} [options.instructionLeeway] sent as resourceConfig.instructionLeeway when set
 */
export async function simulateTransaction({ transaction, instructionLeeway, ...options }) {
  if (typeof transaction !== 'string' || transaction === '') {
    throw new TypeError('transaction must be a non-empty base64 string');
  }
  const params = { transaction };
  if (instructionLeeway !== undefined) params.resourceConfig = { instructionLeeway };
  return callRpc('simulateTransaction', params, options);
}
