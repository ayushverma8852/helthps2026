import axios from 'axios';
import { handleMockRequest } from './mockServer.js';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';
const FORCE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

let usingDemoFallback = FORCE_MOCK;
let probePromise = null;

export function isDemoMode() {
  return usingDemoFallback;
}

function notifyDemoMode() {
  window.dispatchEvent(new Event('hn:demo-mode'));
}

async function checkBackendOnce() {
  if (FORCE_MOCK) return false;
  if (usingDemoFallback) return false;
  if (probePromise) return probePromise;
  probePromise = axios
    .get(`${API_BASE_URL}/public/info`, { timeout: 1200 })
    .then(() => true)
    .catch(() => {
      usingDemoFallback = true;
      notifyDemoMode();
      return false;
    });
  return probePromise;
}

const rawApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

rawApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('hn_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

rawApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    if (status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('hn_token');
      localStorage.removeItem('hn_user');
      window.dispatchEvent(new Event('hn:unauthorized'));
    }
    return Promise.reject(error);
  }
);

async function dispatch(method, url, data, config = {}) {
  const backendUp = await checkBackendOnce();
  if (!backendUp) {
    return handleMockRequest({ method, url, data, params: config.params, headers: config.headers });
  }
  try {
    return await rawApi.request({ method, url, data, ...config });
  } catch (error) {
    if (!error.response && (error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED')) {
      usingDemoFallback = true;
      notifyDemoMode();
      return handleMockRequest({ method, url, data, params: config.params, headers: config.headers });
    }
    throw error;
  }
}

const api = {
  get: (url, config) => dispatch('get', url, undefined, config),
  post: (url, data, config) => dispatch('post', url, data, config),
  put: (url, data, config) => dispatch('put', url, data, config),
  patch: (url, data, config) => dispatch('patch', url, data, config),
  delete: (url, config) => dispatch('delete', url, undefined, config),
};

export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === 'ERR_NETWORK') {
    return 'Cannot reach the backend server. Please confirm Spring Boot is running on port 8080.';
  }
  return fallback;
}

export default api;
