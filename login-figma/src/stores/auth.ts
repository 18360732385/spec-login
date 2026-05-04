import { create } from "zustand";
import { logout as logoutApi } from "@/api/auth";
import { registerTokenBridge } from "@/api/client";
import { STORAGE_KEYS } from "@/lib/env";
import type { TokenPair } from "@/api/types";

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  accessExpiresAt: number | null;
  refreshExpiresAt: number | null;
  hydrated: boolean;

  isAuthenticated: () => boolean;
  hydrate: () => void;
  setTokens: (tokens: TokenPair) => void;
  clearSession: () => void;
  signOut: () => Promise<void>;
}

function readNumber(key: string): number | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function persistTokens(tokens: TokenPair) {
  localStorage.setItem(STORAGE_KEYS.accessToken, tokens.accessToken);
  localStorage.setItem(STORAGE_KEYS.refreshToken, tokens.refreshToken);
  localStorage.setItem(
    STORAGE_KEYS.accessExpiresAt,
    String(tokens.accessExpiresAtEpochSeconds),
  );
  localStorage.setItem(
    STORAGE_KEYS.refreshExpiresAt,
    String(tokens.refreshExpiresAtEpochSeconds),
  );
}

function purgeTokens() {
  localStorage.removeItem(STORAGE_KEYS.accessToken);
  localStorage.removeItem(STORAGE_KEYS.refreshToken);
  localStorage.removeItem(STORAGE_KEYS.accessExpiresAt);
  localStorage.removeItem(STORAGE_KEYS.refreshExpiresAt);
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  accessToken: null,
  refreshToken: null,
  accessExpiresAt: null,
  refreshExpiresAt: null,
  hydrated: false,

  isAuthenticated: () => {
    const { accessToken, refreshToken, refreshExpiresAt } = get();
    if (!accessToken && !refreshToken) return false;
    // 若 access 过期，只要 refresh 仍在有效期内也视为已登录（由拦截器兜底续期）
    if (refreshExpiresAt && refreshExpiresAt * 1000 < Date.now()) return false;
    return true;
  },

  hydrate: () => {
    set({
      accessToken: localStorage.getItem(STORAGE_KEYS.accessToken),
      refreshToken: localStorage.getItem(STORAGE_KEYS.refreshToken),
      accessExpiresAt: readNumber(STORAGE_KEYS.accessExpiresAt),
      refreshExpiresAt: readNumber(STORAGE_KEYS.refreshExpiresAt),
      hydrated: true,
    });
  },

  setTokens: (tokens) => {
    persistTokens(tokens);
    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresAt: tokens.accessExpiresAtEpochSeconds,
      refreshExpiresAt: tokens.refreshExpiresAtEpochSeconds,
      hydrated: true,
    });
  },

  clearSession: () => {
    purgeTokens();
    set({
      accessToken: null,
      refreshToken: null,
      accessExpiresAt: null,
      refreshExpiresAt: null,
    });
  },

  signOut: async () => {
    const { refreshToken } = get();
    if (refreshToken) {
      // 服务端失败不影响本地登出
      try {
        await logoutApi(refreshToken);
      } catch {
        /* no-op */
      }
    }
    get().clearSession();
  },
}));

// 把 store 接到 api client 上，供 401 拦截器读取/写入/清空
registerTokenBridge({
  getTokens: () => {
    const { accessToken, refreshToken, accessExpiresAt } = useAuthStore.getState();
    return { accessToken, refreshToken, accessExpiresAt };
  },
  setTokens: (tokens) => useAuthStore.getState().setTokens(tokens),
  clearSession: () => useAuthStore.getState().clearSession(),
});
