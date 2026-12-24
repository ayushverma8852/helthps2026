import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_TIMEOUT_MS,
  API_TIMEOUT_MS,
  PROBE_MAX_RETRIES,
  PROBE_TIMEOUT_MS,
  createApiClient,
  formatApiError,
  isLongRunningEndpoint,
  resolveClientConfig,
} from './client.js';

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function createFakeEventTarget() {
  const target = new EventTarget();
  const events = [];
  const origDispatch = target.dispatchEvent.bind(target);
  target.dispatchEvent = (evt) => {
    events.push({ type: evt.type, detail: evt.detail });
    return origDispatch(evt);
  };
  return { target, events };
}

function createFakeRawApi(handler) {
  const requestInterceptors = [];
  const responseErrorInterceptors = [];
  return {
    interceptors: {
      request: {
        use: (fn) => requestInterceptors.push(fn),
      },
      response: {
        use: (_onOk, onErr) => responseErrorInterceptors.push(onErr),
      },
    },
    async request(config) {
      let nextConfig = { ...config, headers: { ...(config.headers || {}) } };
      for (const fn of requestInterceptors) {
        nextConfig = await fn(nextConfig);
      }
      try {
        return await handler(nextConfig);
      } catch (err) {
        let currentErr = err;
        for (const fn of responseErrorInterceptors) {
          try {
            return await fn(currentErr);
          } catch (nextErr) {
            currentErr = nextErr;
          }
        }
        throw currentErr;
      }
    },
  };
}

function makeNetworkError(message = 'Network Error') {
  const err = new Error(message);
  err.code = 'ERR_NETWORK';
  return err;
}

function makeTimeoutError(message = 'timeout of 60000ms exceeded') {
  const err = new Error(message);
  err.code = 'ECONNABORTED';
  return err;
}

function makeHttpError(status, message = `HTTP ${status}`) {
  const err = new Error(message);
  err.response = { status, data: { message } };
  return err;
}

const PROD_ENV = {
  PROD: true,
  VITE_API_BASE_URL: 'https://ayusetu-backend-1phf.onrender.com/api',
  VITE_USE_MOCK: 'false',
};

describe('client timeout constants and endpoint detection', () => {
  it('uses 60000ms probe and API timeouts and gives AI/OCR endpoints headroom', () => {
    assert.equal(PROBE_TIMEOUT_MS, 60000);
    assert.equal(API_TIMEOUT_MS, 60000);
    assert.ok(AI_TIMEOUT_MS >= 60000);
    assert.ok(PROBE_MAX_RETRIES >= 1);
  });

  it('detects long-running AI and report endpoints accurately', () => {
    assert.equal(isLongRunningEndpoint('/assistant/conversations/12/messages'), true);
    assert.equal(isLongRunningEndpoint('/reports/upload'), true);
    assert.equal(isLongRunningEndpoint('/reports/42/summarize'), true);
    assert.equal(isLongRunningEndpoint('/hospitals'), false);
    assert.equal(isLongRunningEndpoint('/assistant/conversations'), false);
  });
});

describe('resolveClientConfig', () => {
  it('accepts valid production configuration without trailing slash', () => {
    const cfg = resolveClientConfig({
      PROD: true,
      VITE_API_BASE_URL: 'https://ayusetu-backend-1phf.onrender.com/api/',
      VITE_USE_MOCK: 'false',
    });
    assert.equal(cfg.useMock, false);
    assert.equal(cfg.apiBaseUrl, 'https://ayusetu-backend-1phf.onrender.com/api');
    assert.equal(cfg.configError, null);
  });

  it('refuses to silently fall back to localhost when VITE_API_BASE_URL is missing in production', async () => {
    let mockCalls = 0;
    let probeCalls = 0;
    const client = createApiClient({
      env: { PROD: true, VITE_USE_MOCK: 'false' },
      probeClient: { get: async () => { probeCalls += 1; return { data: {} }; } },
      rawApi: createFakeRawApi(async () => ({ data: {} })),
      mockHandler: async () => { mockCalls += 1; return { data: {} }; },
      storage: createMemoryStorage(),
      eventTarget: createFakeEventTarget().target,
    });

    assert.equal(client.isDemoMode(), false);
    assert.equal(client.config.apiBaseUrl, '');
    assert.ok(client.config.configError);

    await assert.rejects(
      () => client.api.get('/hospitals'),
      (err) => err.code === 'ERR_CONFIG'
    );
    assert.equal(probeCalls, 0);
    assert.equal(mockCalls, 0);
  });

  it('rejects localhost VITE_API_BASE_URL in production live mode', async () => {
    const client = createApiClient({
      env: {
        PROD: true,
        VITE_API_BASE_URL: 'http://localhost:8080/api',
        VITE_USE_MOCK: 'false',
      },
      probeClient: { get: async () => ({ data: {} }) },
      rawApi: createFakeRawApi(async () => ({ data: {} })),
      storage: createMemoryStorage(),
      eventTarget: createFakeEventTarget().target,
    });

    assert.ok(client.config.configError);
    await assert.rejects(
      () => client.api.get('/public/info'),
      (err) => err.code === 'ERR_CONFIG'
    );
  });

  it('allows localhost default in development only', () => {
    const cfg = resolveClientConfig({ PROD: false });
    assert.equal(cfg.apiBaseUrl, 'http://localhost:8080/api');
    assert.equal(cfg.configError, null);
    assert.equal(cfg.useMock, false);
  });
});

describe('recoverable connectivity checks, retries, and backoff', () => {
  it('retries transient probe failures with exponential backoff and recovers cleanly', async () => {
    const delays = [];
    let probeAttempts = 0;
    let mockCalls = 0;
    const { target } = createFakeEventTarget();

    const client = createApiClient({
      env: PROD_ENV,
      sleep: async (ms) => { delays.push(ms); },
      maxProbeRetries: 2,
      retryBaseDelayMs: 500,
      probeClient: {
        get: async (url, cfg) => {
          probeAttempts += 1;
          assert.equal(url, 'https://ayusetu-backend-1phf.onrender.com/api/public/info');
          assert.equal(cfg.timeout, 60000);
          if (probeAttempts === 1) throw makeNetworkError();
          if (probeAttempts === 2) throw makeHttpError(503, 'Service waking up');
          return { data: { groqConfigured: true } };
        },
      },
      rawApi: createFakeRawApi(async (cfg) => ({ data: [{ id: 1 }], seenTimeout: cfg.timeout })),
      mockHandler: async () => { mockCalls += 1; return { data: [] }; },
      storage: createMemoryStorage(),
      eventTarget: target,
    });

    const res = await client.api.get('/hospitals');
    assert.deepEqual(res.data, [{ id: 1 }]);
    assert.equal(res.seenTimeout, 60000);
    assert.equal(probeAttempts, 3);
    assert.deepEqual(delays, [500, 1000]);
    assert.equal(client.isDemoMode(), false);
    assert.equal(client.getConnectionState().status, 'online');
    assert.equal(mockCalls, 0);
  });

  it('resets failed probe promise and recovers on the next request without switching to mock', async () => {
    let backendOnline = false;
    let probeCalls = 0;
    let mockCalls = 0;
    const { target, events } = createFakeEventTarget();

    const client = createApiClient({
      env: PROD_ENV,
      sleep: async () => {},
      maxProbeRetries: 1,
      probeClient: {
        get: async () => {
          probeCalls += 1;
          if (!backendOnline) throw makeNetworkError();
          return { data: { groqConfigured: true } };
        },
      },
      rawApi: createFakeRawApi(async () => ({ data: { ok: true } })),
      mockHandler: async () => { mockCalls += 1; return { data: { fake: true } }; },
      storage: createMemoryStorage(),
      eventTarget: target,
    });

    // First attempt fails after bounded retries (1 + 1 = 2 calls).
    await assert.rejects(() => client.api.get('/hospitals'), (err) => err.code === 'ERR_NETWORK');
    assert.equal(probeCalls, 2);
    assert.equal(client.isDemoMode(), false);
    assert.equal(client.getConnectionState().status, 'offline');
    assert.equal(mockCalls, 0);

    // Backend recovers; subsequent request MUST re-probe and succeed.
    backendOnline = true;
    const res = await client.api.get('/hospitals');
    assert.deepEqual(res.data, { ok: true });
    assert.equal(probeCalls, 3);
    assert.equal(client.isDemoMode(), false);
    assert.equal(client.getConnectionState().status, 'online');
    assert.ok(events.some((e) => e.type === 'hn:connection-restored'));
    assert.equal(mockCalls, 0);
  });

  it('deduplicates concurrent in-flight probe calls', async () => {
    let probeCalls = 0;
    const client = createApiClient({
      env: PROD_ENV,
      probeClient: {
        get: async () => {
          probeCalls += 1;
          await new Promise((r) => setTimeout(r, 25));
          return { data: { groqConfigured: true } };
        },
      },
      rawApi: createFakeRawApi(async (cfg) => ({ data: cfg.url })),
      storage: createMemoryStorage(),
      eventTarget: createFakeEventTarget().target,
    });

    const results = await Promise.all([
      client.api.get('/hospitals'),
      client.api.get('/doctors'),
      client.api.get('/costs/treatments'),
    ]);

    assert.equal(probeCalls, 1);
    assert.deepEqual(
      results.map((r) => r.data),
      ['/hospitals', '/doctors', '/costs/treatments']
    );
  });

  it('does not endlessly retry a full probe timeout and resets probe state', async () => {
    let probeCalls = 0;
    const client = createApiClient({
      env: PROD_ENV,
      sleep: async () => { throw new Error('sleep should not be called on timeout'); },
      maxProbeRetries: 2,
      probeClient: {
        get: async () => {
          probeCalls += 1;
          throw makeTimeoutError();
        },
      },
      rawApi: createFakeRawApi(async () => ({ data: {} })),
      storage: createMemoryStorage(),
      eventTarget: createFakeEventTarget().target,
    });

    await assert.rejects(() => client.api.get('/hospitals'), (err) => err.code === 'ECONNABORTED');
    assert.equal(probeCalls, 1);
    assert.equal(client.getConnectionState().status, 'offline');
    assert.equal(client.isDemoMode(), false);

    // Next attempt runs a fresh probe instead of returning a cached rejected promise.
    await assert.rejects(() => client.api.get('/hospitals'), (err) => err.code === 'ECONNABORTED');
    assert.equal(probeCalls, 2);
  });
});

describe('slow responses', () => {
  it('succeeds for slow probes and slow AI/report requests with generous timeouts', async () => {
    const seenTimeouts = {};
    let mockCalls = 0;
    const client = createApiClient({
      env: PROD_ENV,
      probeClient: {
        get: async (_url, cfg) => {
          seenTimeouts.probe = cfg.timeout;
          await new Promise((r) => setTimeout(r, 40));
          return { data: { groqConfigured: true } };
        },
      },
      rawApi: createFakeRawApi(async (cfg) => {
        seenTimeouts[cfg.url] = cfg.timeout;
        await new Promise((r) => setTimeout(r, 40));
        return { data: { reply: 'Real AI answer' } };
      }),
      mockHandler: async () => { mockCalls += 1; return { data: { reply: 'Mock' } }; },
      storage: createMemoryStorage(),
      eventTarget: createFakeEventTarget().target,
    });

    const res = await client.api.post('/assistant/conversations/7/messages', { content: 'Hi' });
    assert.deepEqual(res.data, { reply: 'Real AI answer' });
    assert.equal(seenTimeouts.probe, 60000);
    assert.equal(seenTimeouts['/assistant/conversations/7/messages'], AI_TIMEOUT_MS);
    assert.equal(client.isDemoMode(), false);
    assert.equal(mockCalls, 0);
  });
});

describe('explicit mock mode', () => {
  it('routes to mockHandler only when VITE_USE_MOCK=true', async () => {
    let mockCalls = 0;
    let probeCalls = 0;
    const client = createApiClient({
      env: { PROD: true, VITE_USE_MOCK: 'true' },
      probeClient: { get: async () => { probeCalls += 1; return { data: {} }; } },
      rawApi: createFakeRawApi(async () => ({ data: {} })),
      mockHandler: async (req) => {
        mockCalls += 1;
        return { data: { mocked: true, url: req.url } };
      },
      storage: createMemoryStorage(),
      eventTarget: createFakeEventTarget().target,
    });

    assert.equal(client.isDemoMode(), true);
    assert.equal(client.getConnectionState().status, 'mock');

    const res = await client.api.get('/hospitals');
    assert.deepEqual(res.data, { mocked: true, url: '/hospitals' });
    assert.equal(mockCalls, 1);
    assert.equal(probeCalls, 0);
    assert.equal(await client.checkBackendHealth(), false);
  });

  it('keeps live mode when VITE_USE_MOCK is not exactly "true"', () => {
    const cfgFalse = resolveClientConfig({ PROD: true, VITE_API_BASE_URL: 'https://api.example.com/api', VITE_USE_MOCK: 'false' });
    const cfgOther = resolveClientConfig({ PROD: true, VITE_API_BASE_URL: 'https://api.example.com/api', VITE_USE_MOCK: '1' });
    assert.equal(cfgFalse.useMock, false);
    assert.equal(cfgOther.useMock, false);
  });
});

describe('failed writes, authentication, and AI requests never fall back to mock', () => {
  it('rejects failed POST/PUT/DELETE writes, login, and AI calls without calling mockHandler', async () => {
    let mockCalls = 0;
    let failWrites = true;
    const { target } = createFakeEventTarget();

    const client = createApiClient({
      env: PROD_ENV,
      sleep: async () => {},
      probeClient: { get: async () => ({ data: { groqConfigured: true } }) },
      rawApi: createFakeRawApi(async (cfg) => {
        if (failWrites) {
          throw cfg.url.includes('/messages') ? makeTimeoutError() : makeNetworkError();
        }
        return { data: { saved: true, url: cfg.url } };
      }),
      mockHandler: async () => {
        mockCalls += 1;
        return { data: { fakeSuccess: true } };
      },
      storage: createMemoryStorage({ hn_token: 'jwt-123' }),
      eventTarget: target,
    });

    await assert.rejects(() => client.api.post('/auth/login', { email: 'a@b.com', password: 'x' }));
    await assert.rejects(() => client.api.post('/planner/appointments', { title: 'Visit' }));
    await assert.rejects(() => client.api.put('/reports/1/text', { extractedText: 'Hb 12' }));
    await assert.rejects(() => client.api.delete('/planner/appointments/1'));
    await assert.rejects(
      () => client.api.post('/assistant/conversations/1/messages', { content: 'Help' }),
      (err) => err.code === 'ECONNABORTED'
    );

    assert.equal(mockCalls, 0);
    assert.equal(client.isDemoMode(), false);
    assert.equal(client.getConnectionState().status, 'offline');

    // Recovery after transient outage
    failWrites = false;
    const saved = await client.api.post('/planner/appointments', { title: 'Visit' });
    assert.deepEqual(saved.data, { saved: true, url: '/planner/appointments' });
    assert.equal(client.getConnectionState().status, 'online');
    assert.equal(mockCalls, 0);
  });

  it('attaches JWT Authorization header and clears session on HTTP 401', async () => {
    const storage = createMemoryStorage({ hn_token: 'jwt-abc', hn_user: '{"id":1}' });
    const { target, events } = createFakeEventTarget();
    let seenAuth = null;

    const client = createApiClient({
      env: PROD_ENV,
      probeClient: { get: async () => ({ data: {} }) },
      rawApi: createFakeRawApi(async (cfg) => {
        seenAuth = cfg.headers.Authorization;
        throw makeHttpError(401, 'Unauthorized');
      }),
      storage,
      eventTarget: target,
      getPathname: () => '/dashboard',
    });

    await assert.rejects(() => client.api.get('/auth/me'), (err) => err.response?.status === 401);
    assert.equal(seenAuth, 'Bearer jwt-abc');
    assert.equal(storage.getItem('hn_token'), null);
    assert.equal(storage.getItem('hn_user'), null);
    assert.ok(events.some((e) => e.type === 'hn:unauthorized'));
  });
});

describe('formatApiError', () => {
  it('returns clear messages without mentioning port 8080 in production', () => {
    const netMsg = formatApiError(makeNetworkError(), undefined, { isProd: true });
    assert.doesNotMatch(netMsg, /8080/);
    assert.match(netMsg, /Cannot reach the backend server/i);

    const timeoutMsg = formatApiError(makeTimeoutError(), undefined, { isProd: true });
    assert.match(timeoutMsg, /too long to respond/i);

    const configErr = new Error('Missing VITE_API_BASE_URL');
    configErr.code = 'ERR_CONFIG';
    assert.equal(formatApiError(configErr, undefined, { isProd: true }), 'Missing VITE_API_BASE_URL');

    assert.equal(
      formatApiError(makeHttpError(400, 'Invalid credentials'), undefined, { isProd: true }),
      'Invalid credentials'
    );
  });
});
