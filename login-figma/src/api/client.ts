import { API_BASE, STORAGE_KEYS } from "@/lib/env";
import { ApiError, ErrorCode, NetworkError } from "./errors";
import type { ApiResponse, TokenPair } from "./types";

type TokenSnapshot = {
  accessToken: string | null;
  refreshToken: string | null;
  accessExpiresAt: number | null;
};

let tokenGetter: () => TokenSnapshot = () => ({
  accessToken: localStorage.getItem(STORAGE_KEYS.accessToken),
  refreshToken: localStorage.getItem(STORAGE_KEYS.refreshToken),
  accessExpiresAt: Number(localStorage.getItem(STORAGE_KEYS.accessExpiresAt)) || null,
});

let onTokensRefreshed: (tokens: TokenPair) => void = () => {};
let onSessionInvalid: () => void = () => {};

export function registerTokenBridge(bridge: {
  getTokens: () => TokenSnapshot;
  setTokens: (tokens: TokenPair) => void;
  clearSession: () => void;
}) {
  tokenGetter = bridge.getTokens;
  onTokensRefreshed = bridge.setTokens;
  onSessionInvalid = bridge.clearSession;
}

let refreshInflight: Promise<TokenPair | null> | null = null;

async function doRefresh(): Promise<TokenPair | null> {
  const { refreshToken } = tokenGetter();
  if (!refreshToken) return null;

  try {
    // 直接 fetch，避免走 request() 的递归拦截
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    const payload = (await res.json()) as ApiResponse<TokenPair>;
    if (!res.ok || payload.code !== ErrorCode.SUCCESS) {
      return null;
    }
    onTokensRefreshed(payload.data);
    return payload.data;
  } catch {
    return null;
  }
}

interface RequestOptions {
  method?: "GET" | "POST";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  /** 默认带上 Bearer；白名单端点（login/register/refresh/...）可显式置 false */
  auth?: boolean;
  /** 已经尝试过 refresh 的递归标记 */
  _retried?: boolean;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const url = new URL(
    path.startsWith("/") ? `${API_BASE}${path}` : `${API_BASE}/${path}`,
    window.location.origin,
  );
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
  }
  // 仅保留 path + search，vite dev proxy 或部署同域
  return `${url.pathname}${url.search}`;
}

export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, query, auth = true, _retried = false, signal } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const { accessToken } = tokenGetter();
    if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new NetworkError();
  }

  let payload: ApiResponse<T>;
  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError({
      code: -1,
      message: `请求失败（HTTP ${res.status}）`,
      httpStatus: res.status,
    });
  }

  if (res.status === 401 || payload.code === ErrorCode.UNAUTHORIZED) {
    // 白名单端点（如 login）不应触发 refresh
    if (!_retried && auth) {
      if (!refreshInflight) refreshInflight = doRefresh().finally(() => (refreshInflight = null));
      const refreshed = await refreshInflight;
      if (refreshed) {
        return request<T>(path, { ...options, _retried: true });
      }
      onSessionInvalid();
    } else if (auth) {
      onSessionInvalid();
    }
  }

  if (payload.code !== ErrorCode.SUCCESS) {
    throw new ApiError({
      code: payload.code,
      message: payload.message,
      httpStatus: res.status,
      data: payload.data,
    });
  }

  return payload.data;
}
