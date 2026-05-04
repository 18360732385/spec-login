import { getApiBaseUrl } from '@/lib/env';
import * as authStore from '@/stores/auth';
import { ApiError, parseApiJson } from './errors';
import type { ApiResponse, TokenPair } from './types';

const JSON_HDR = { 'Content-Type': 'application/json' };

const AUTH_WHITELIST_PREFIXES = [
  '/api/v1/auth/register',
  '/api/v1/auth/login',
  '/api/v1/auth/refresh',
  '/api/v1/auth/logout',
  '/api/v1/auth/captcha/',
  '/api/v1/auth/activation/resend',
  '/api/v1/auth/activation/complete',
  '/api/v1/auth/password/forgot',
  '/api/v1/auth/password/reset',
  '/api/v1/health',
  '/api/v1/ping',
];

function buildUrl(path: string): string {
  return `${getApiBaseUrl()}${path}`;
}

function isWhitelisted(path: string): boolean {
  return AUTH_WHITELIST_PREFIXES.some((p) => path.startsWith(p));
}

async function tryRefresh(): Promise<boolean> {
  const rt = authStore.readStoredRefresh();
  if (!rt) return false;
  try {
    const res = await fetch(buildUrl('/api/v1/auth/refresh'), {
      method: 'POST',
      headers: JSON_HDR,
      body: JSON.stringify({ refresh_token: rt }),
    });
    const json = (await res.json()) as ApiResponse<TokenPair>;
    const pair = parseApiJson<TokenPair>(json);
    authStore.applyRefreshedPair(pair);
    return true;
  } catch {
    authStore.clearSession();
    return false;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (!init.skipAuth && !isWhitelisted(path)) {
    const at = authStore.getAccessToken();
    if (at) headers.set('Authorization', `Bearer ${at}`);
  }

  const doFetch = () =>
    fetch(buildUrl(path), {
      ...init,
      headers,
    });

  let res = await doFetch();
  if (res.status === 401 && !path.startsWith('/api/v1/auth/refresh')) {
    const ok = await tryRefresh();
    if (ok) {
      const at2 = authStore.getAccessToken();
      if (at2) headers.set('Authorization', `Bearer ${at2}`);
      res = await doFetch();
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok && (json as ApiResponse<unknown>).code === undefined) {
    throw new ApiError(res.status, res.statusText, {});
  }
  return parseApiJson<T>(json);
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  return apiRequest<T>(path, { method: 'POST', body: JSON.stringify(body) });
}

export async function getJson<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: 'GET' });
}
