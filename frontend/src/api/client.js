import axios from 'axios';
import { handleMockRequest } from './mockServer.js';

export const PROBE_TIMEOUT_MS = 60000;
export const API_TIMEOUT_MS = 60000;
// Backend Groq client uses 15s connect + 45s read (60s total), and OCR uses 60s.
// Add headroom so slow AI/report responses are not prematurely aborted client-side.
export const AI_TIMEOUT_MS = 75000;
export const PROBE_MAX_RETRIES = 2;
export const PROBE_RETRY_BASE_DELAY_MS = 500;

const LOCALHOST_URL_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?(\/|$)/i;
const LONG_RUNNING_PATH_PATTERNS = [
  /^\/assistant\/conversations\/[^/]+\/messages\/?$/,
  /^\/reports\/upload\/?$/,
  /^\/reports\/[^/]+\/summarize\/?$/,
];

const RETRYABLE_HTTP_STATUSES = new Set([502, 503, 504]);

export function isLocalhostUrl(url) {
  return typeof url === 'string' && LOCALHOST_URL_PATTERN.test(url.trim());
}

export function isLongRunningEndpoint(url) {
  if (typeof url !== 'string') return false;
  const pathname = url.split('?')[0];
  return LONG_RUNNING_PATH_PATTERNS.some((pattern) => pattern.test(pathname));
}

export function isTimeoutError(error) {
  if (!error) return false;
  return (
    error.code === 'ECONNABORTED' ||
    error.code === 'ETIMEDOUT' ||
    /timeout/i.test(String(error.message || ''))
  );
}

export function isTransientNetworkError(error) {
  if (!error) return false;
  if (error.code === 'ERR_CONFIG' || error.code === 'ERR_CANCELED') return false;
  if (!error.response) {
    return (
      error.code === 'ERR_NETWORK' ||
      error.code === 'ECONNABORTED' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ERR_CONNECTION_REFUSED' ||
      error.code === 'ECONNRESET' ||
      error.code === 'ENOTFOUND' ||
      Boolean(error.request)
    );
  }
  return RETRYABLE_HTTP_STATUSES.has(error.response.status);
}

export function createConfigError(message) {
  const err = new Error(message);
  err.code = 'ERR_CONFIG';
  return err;
}

export function resolveClientConfig(env = {}) {
  const isProd = Boolean(env?.PROD);
  const useMock = env?.VITE_USE_MOCK === 'true';
  const rawBaseUrl = typeof env?.VITE_API_BASE_URL === 'string'
    ? env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
    : '';

  if (useMock) {
    return {
      apiBaseUrl: rawBaseUrl || '',
      useMock: true,
      isProd,
      configError: null,
    };
  }

  if (!isProd) {
    return {
      apiBaseUrl: rawBaseUrl || 'http://localhost:8080/api',
      useMock: false,
      isProd,
      configError: null,
    };
  }

  if (!rawBaseUrl) {
    return {
      apiBaseUrl: '',
      useMock: false,
      isProd,
      configError:
        'VITE_API_BASE_URL is not configured for this production build. Set it to your deployed backend API URL (for example, https://ayusetu-backend-1phf.onrender.com/api).',
    };
  }

  if (isLocalhostUrl(rawBaseUrl)) {
    return {
      apiBaseUrl: rawBaseUrl,
      useMock: false,
      isProd,
      configError:
        'VITE_API_BASE_URL cannot point to localhost in a production build. Configure it to your deployed backend API URL.',
    };
  }

  return {
    apiBaseUrl: rawBaseUrl,
    useMock: false,
    isProd,
    configError: null,
  };
}

export function formatApiError(error, fallback = 'Something went wrong. Please try again.', options = {}) {
  const { isProd = Boolean(import.meta.env?.PROD) } = options;
  if (!error) return fallback;
  if (error.code === 'ERR_CONFIG') return error.message || fallback;
  if (error.response?.data?.message) return error.response.data.message;
  if (isTimeoutError(error)) {
    return 'The server took too long to respond. If the backend is waking up or processing an AI/report request, please wait a moment and try again.';
  }
  if (error.code === 'ERR_NETWORK' || (!error.response && isTransientNetworkError(error))) {
    return isProd
      ? 'Cannot reach the backend server right now. Please check your connection and try again.'
      : 'Cannot reach the backend server. Please confirm the Spring Boot backend is running and reachable.';
  }
  if (error.response?.status >= 500) {
    return 'The backend server is temporarily unavailable. Please try again shortly.';
  }
  return fallback;
}

function dispatchDomEvent(eventTarget, type, detail) {
  if (!eventTarget || typeof eventTarget.dispatchEvent !== 'function') return;
  if (typeof CustomEvent === 'function' && detail !== undefined) {
    eventTarget.dispatchEvent(new CustomEvent(type, { detail }));
  } else if (typeof Event === 'function') {
    const evt = new Event(type);
    if (detail !== undefined) evt.detail = detail;
    eventTarget.dispatchEvent(evt);
  }
}

export function createApiClient(options = {}) {
  const env = options.env ?? (import.meta.env || {});
  const config = resolveClientConfig(env);
  const probeTimeoutMs = options.probeTimeoutMs ?? PROBE_TIMEOUT_MS;
  const apiTimeoutMs = options.apiTimeoutMs ?? API_TIMEOUT_MS;
  const aiTimeoutMs = options.aiTimeoutMs ?? AI_TIMEOUT_MS;
  const maxProbeRetries = options.maxProbeRetries ?? PROBE_MAX_RETRIES;
  const retryBaseDelayMs = options.retryBaseDelayMs ?? PROBE_RETRY_BASE_DELAY_MS;
  const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const mockHandler = options.mockHandler ?? handleMockRequest;
  const storage = options.storage !== undefined
    ? options.storage
    : (typeof localStorage !== 'undefined' ? localStorage : null);
  const eventTarget = options.eventTarget !== undefined
    ? options.eventTarget
    : (typeof window !== 'undefined' ? window : null);
  const getPathname = options.getPathname ?? (() => (typeof window !== 'undefined' ? window.location.pathname : ''));

  const probeClient = options.probeClient ?? axios;
  const rawApi = options.rawApi ?? axios.create({
    baseURL: config.apiBaseUrl || undefined,
    timeout: apiTimeoutMs,
  });

  if (rawApi?.interceptors?.request?.use) {
    rawApi.interceptors.request.use((reqConfig) => {
      const token = storage?.getItem?.('hn_token');
      if (token) {
        reqConfig.headers = reqConfig.headers || {};
        reqConfig.headers.Authorization = `Bearer ${token}`;
      }
      return reqConfig;
    });
  }

  if (rawApi?.interceptors?.response?.use) {
    rawApi.interceptors.response.use(
      (response) => response,
      async (error) => {
        const status = error?.response?.status;
        if (status === 401 && !getPathname().includes('/login')) {
          storage?.removeItem?.('hn_token');
          storage?.removeItem?.('hn_user');
          dispatchDomEvent(eventTarget, 'hn:unauthorized');
        }
        return Promise.reject(error);
      }
    );
  }

  let backendReachable = false;
  let probePromise = null;
  let connectionState = {
    status: config.useMock ? 'mock' : config.configError ? 'config-error' : 'idle',
    lastError: config.configError,
    lastCheckedAt: null,
    attempt: 0,
    maxAttempts: maxProbeRetries + 1,
  };

  function setConnectionState(patch, extraEvent) {
    connectionState = { ...connectionState, ...patch };
    dispatchDomEvent(eventTarget, 'hn:connection-status', { ...connectionState });
    if (extraEvent) {
      dispatchDomEvent(eventTarget, extraEvent, { ...connectionState });
    }
  }

  function formatErr(error, fallback) {
    return formatApiError(error, fallback, { isProd: config.isProd });
  }

  async function ensureBackendReady({ force = false } = {}) {
    if (config.useMock) return false;
    if (config.configError) {
      setConnectionState({
        status: 'config-error',
        lastError: config.configError,
        lastCheckedAt: new Date().toISOString(),
      });
      throw createConfigError(config.configError);
    }

    if (force && backendReachable) {
      backendReachable = false;
    }
    if (backendReachable) return true;
    if (probePromise) return probePromise;

    const wasOffline = connectionState.status === 'offline';

    probePromise = (async () => {
      let lastError = null;

      for (let attempt = 0; attempt <= maxProbeRetries; attempt += 1) {
        setConnectionState({
          status: 'checking',
          attempt: attempt + 1,
          maxAttempts: maxProbeRetries + 1,
        });

        try {
          await probeClient.get(`${config.apiBaseUrl}/public/info`, { timeout: probeTimeoutMs });
          backendReachable = true;
          setConnectionState(
            {
              status: 'online',
              lastError: null,
              lastCheckedAt: new Date().toISOString(),
              attempt: attempt + 1,
            },
            wasOffline ? 'hn:connection-restored' : undefined
          );
          return true;
        } catch (error) {
          lastError = error;
          const canRetry =
            attempt < maxProbeRetries &&
            isTransientNetworkError(error) &&
            !isTimeoutError(error);

          if (!canRetry) break;

          const backoffMs = retryBaseDelayMs * Math.pow(2, attempt);
          await sleep(backoffMs);
        }
      }

      backendReachable = false;
      setConnectionState(
        {
          status: 'offline',
          lastError: formatErr(lastError, 'Cannot reach the backend server right now.'),
          lastCheckedAt: new Date().toISOString(),
        },
        'hn:connection-error'
      );
      throw lastError;
    })().finally(() => {
      // Always reset probePromise so subsequent requests or manual retries can recover.
      probePromise = null;
    });

    return probePromise;
  }

  async function checkBackendHealth(checkOptions = {}) {
    if (config.useMock) return false;
    try {
      return await ensureBackendReady(checkOptions);
    } catch {
      return false;
    }
  }

  async function dispatch(method, url, data, reqConfig = {}) {
    // Explicit opt-in demo mode only — never fall back to mocks in live mode.
    if (config.useMock) {
      return mockHandler({
        method,
        url,
        data,
        params: reqConfig.params,
        headers: reqConfig.headers,
      });
    }

    if (config.configError) {
      throw createConfigError(config.configError);
    }

    await ensureBackendReady();

    const timeout = reqConfig.timeout ?? (isLongRunningEndpoint(url) ? aiTimeoutMs : apiTimeoutMs);

    try {
      const response = await rawApi.request({
        method,
        url,
        data,
        ...reqConfig,
        timeout,
      });

      if (connectionState.status !== 'online') {
        backendReachable = true;
        setConnectionState(
          {
            status: 'online',
            lastError: null,
            lastCheckedAt: new Date().toISOString(),
          },
          'hn:connection-restored'
        );
      }

      return response;
    } catch (error) {
      if (error?.code !== 'ERR_CANCELED' && error?.name !== 'CanceledError' && error?.name !== 'AbortError' && !error?.response && isTransientNetworkError(error)) {
        backendReachable = false;
        probePromise = null;
        setConnectionState(
          {
            status: 'offline',
            lastError: formatErr(error, 'Cannot reach the backend server right now.'),
            lastCheckedAt: new Date().toISOString(),
          },
          'hn:connection-error'
        );
      }
      throw error;
    }
  }

  const clientApi = {
    get: (url, reqConfig) => dispatch('get', url, undefined, reqConfig),
    post: (url, data, reqConfig) => dispatch('post', url, data, reqConfig),
    put: (url, data, reqConfig) => dispatch('put', url, data, reqConfig),
    patch: (url, data, reqConfig) => dispatch('patch', url, data, reqConfig),
    delete: (url, reqConfig) => dispatch('delete', url, undefined, reqConfig),
  };

  function getConnectionState() {
    return { ...connectionState };
  }

  function subscribeConnectionState(listener) {
    if (!eventTarget?.addEventListener || typeof listener !== 'function') {
      return () => {};
    }
    const handler = (event) => listener(event?.detail ?? getConnectionState());
    eventTarget.addEventListener('hn:connection-status', handler);
    return () => eventTarget.removeEventListener?.('hn:connection-status', handler);
  }

  function resetConnectionState() {
    backendReachable = false;
    probePromise = null;
    connectionState = {
      status: config.useMock ? 'mock' : config.configError ? 'config-error' : 'idle',
      lastError: config.configError,
      lastCheckedAt: null,
      attempt: 0,
      maxAttempts: maxProbeRetries + 1,
    };
  }

  return {
    api: clientApi,
    config,
    isDemoMode: () => config.useMock,
    checkBackendHealth,
    retryConnection: () => checkBackendHealth({ force: true }),
    getConnectionState,
    subscribeConnectionState,
    resetConnectionState,
    getApiError: formatErr,
  };
}

const defaultClient = createApiClient();

export const apiConfig = defaultClient.config;
export const isDemoMode = defaultClient.isDemoMode;
export const checkBackendHealth = defaultClient.checkBackendHealth;
export const retryConnection = defaultClient.retryConnection;
export const getConnectionState = defaultClient.getConnectionState;
export const subscribeConnectionState = defaultClient.subscribeConnectionState;
export const getApiError = defaultClient.getApiError;

export default defaultClient.api;
