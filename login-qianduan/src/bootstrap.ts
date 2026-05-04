import { getApiBaseUrl } from '@/lib/env';
import { parseApiJson } from '@/api/errors';
import type { ApiResponse, TokenPair } from '@/api/types';
import * as authStore from '@/stores/auth';

export async function bootstrapAuth(): Promise<void> {
  const rt = authStore.readStoredRefresh();
  if (!rt) return;
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: rt }),
    });
    const json = (await res.json()) as ApiResponse<TokenPair>;
    const pair = parseApiJson<TokenPair>(json);
    authStore.applyRefreshedPair(pair);
  } catch {
    authStore.clearSession();
  }
}
