import { API_CONFIG } from './config';

const STORAGE_MODE_KEY = 'velora_api_mode';
const STORAGE_MODE_ENV_KEY = 'velora_api_mode_env';
const STORAGE_URL_KEY = 'velora_api_base_url';
const AUTH_TOKEN_KEY = 'velora_auth_token';

let memoryToken = null;
const unauthorizedListeners = new Set();

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.isNetworkError = code === 'NETWORK_ERROR';
    this.isTimeout = code === 'TIMEOUT';
    this.isUnauthorized = status === 401 || status === 403;
  }
}

export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

function notifyUnauthorized(error) {
  for (const listener of unauthorizedListeners) {
    try {
      listener(error);
    } catch {
      // Ignore listener errors
    }
  }
}

export function getAuthToken() {
  if (memoryToken) return memoryToken;
  try {
    return sessionStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  memoryToken = token || null;
  try {
    if (token) {
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

function syncModeWithEnv() {
  try {
    const currentEnvSig = String(API_CONFIG.seedDataEnabled);
    const savedEnvSig = localStorage.getItem(STORAGE_MODE_ENV_KEY);
    if (savedEnvSig !== currentEnvSig) {
      localStorage.setItem(STORAGE_MODE_ENV_KEY, currentEnvSig);
      localStorage.removeItem(STORAGE_MODE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getUseMockApi() {
  syncModeWithEnv();
  try {
    const saved = localStorage.getItem(STORAGE_MODE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return API_CONFIG.seedDataEnabled;
}

export function setUseMockApi(useMock) {
  try {
    localStorage.setItem(STORAGE_MODE_ENV_KEY, String(API_CONFIG.seedDataEnabled));
    localStorage.setItem(STORAGE_MODE_KEY, String(Boolean(useMock)));
  } catch {
    // Ignore storage errors
  }
}

export function getApiBaseUrl() {
  try {
    return localStorage.getItem(STORAGE_URL_KEY) || API_CONFIG.baseUrl;
  } catch {
    return API_CONFIG.baseUrl;
  }
}

export function setApiBaseUrl(url) {
  const trimmed = (url || '').trim().replace(/\/+$/, '');
  try {
    if (trimmed) {
      localStorage.setItem(STORAGE_URL_KEY, trimmed);
    } else {
      localStorage.removeItem(STORAGE_URL_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function resetMockDb() {
  const { resetMockDb: resetSeed } = await import('./mockService');
  return resetSeed();
}

function buildRequestUrl(baseUrl, path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

export async function apiRequest(path, options = {}) {
  const forceLive = options.forceLive === true;
  if (!forceLive && getUseMockApi()) {
    await new Promise((resolve) => setTimeout(resolve, 60));
    if (options.signal?.aborted) {
      const abortError = new Error('Request was cancelled.');
      abortError.name = 'AbortError';
      throw abortError;
    }
    const { handleMockRequest } = await import('./mockService');
    try {
      return handleMockRequest(path, options);
    } catch (err) {
      throw new ApiError(err.message, {
        status: err.status || 400,
        code: err.code || 'SEED_ERROR',
      });
    }
  }

  const timeoutMs = options.timeoutMs || API_CONFIG.timeoutMs;
  const controller = new AbortController();
  const abortFromCaller = () => controller.abort();
  if (options.signal?.aborted) abortFromCaller();
  else options.signal?.addEventListener('abort', abortFromCaller, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  const token = getAuthToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const baseUrl = getApiBaseUrl();
  const url = buildRequestUrl(baseUrl, path);

  try {
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body,
      credentials: options.credentials || 'same-origin',
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    let data = null;
    if (response.status !== 204) {
      data = contentType.includes('application/json')
        ? await response.json().catch(() => null)
        : await response.text().catch(() => '');
    }

    if (!response.ok) {
      const msg =
        (data && typeof data === 'object' && (data.error || data.message || data.detail)) ||
        (typeof data === 'string' && data.trim()) ||
        `HTTP ${response.status} ${response.statusText}`;

      const apiErr = new ApiError(msg, {
        status: response.status,
        code:
          response.status === 401
            ? 'UNAUTHORIZED'
            : response.status === 403
              ? 'FORBIDDEN'
              : response.status === 404
                ? 'NOT_FOUND'
                : 'HTTP_ERROR',
        details: data,
      });

      if (apiErr.isUnauthorized) {
        clearAuthToken();
        notifyUnauthorized(apiErr);
      }

      throw apiErr;
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err.name === 'AbortError') {
      if (options.signal?.aborted) throw err;
      throw new ApiError(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s while contacting ${baseUrl}.`,
        { status: 408, code: 'TIMEOUT' }
      );
    }
    if (err instanceof TypeError) {
      throw new ApiError(
        `Unable to reach backend at ${baseUrl}. Check that the server is running and CORS allows this origin.`,
        { status: 0, code: 'NETWORK_ERROR' }
      );
    }
    throw new ApiError(err.message || 'Unexpected API failure.', {
      status: 0,
      code: 'UNKNOWN_ERROR',
    });
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abortFromCaller);
  }
}
