import type { TokenPair } from '@/api/types';

export const REFRESH_KEY_REMEMBER = 'login-qianduan:refresh:remember';
export const REFRESH_KEY_SESSION = 'login-qianduan:refresh:session';
export const REMEMBER_FLAG_KEY = 'login-qianduan:rememberMe';

let accessToken: string | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function readRememberFlag(): boolean {
  return sessionStorage.getItem(REMEMBER_FLAG_KEY) === '1';
}

export function writeStoredRefresh(rememberMe: boolean, refreshToken: string): void {
  clearStoredRefresh();
  if (rememberMe) {
    localStorage.setItem(REFRESH_KEY_REMEMBER, refreshToken);
  } else {
    sessionStorage.setItem(REFRESH_KEY_SESSION, refreshToken);
  }
}

export function readStoredRefresh(): string | null {
  return localStorage.getItem(REFRESH_KEY_REMEMBER) ?? sessionStorage.getItem(REFRESH_KEY_SESSION);
}

export function clearStoredRefresh(): void {
  localStorage.removeItem(REFRESH_KEY_REMEMBER);
  sessionStorage.removeItem(REFRESH_KEY_SESSION);
}

export function loginFromPair(pair: TokenPair, rememberMe: boolean): void {
  setAccessToken(pair.accessToken);
  sessionStorage.setItem(REMEMBER_FLAG_KEY, rememberMe ? '1' : '0');
  writeStoredRefresh(rememberMe, pair.refreshToken);
}

export function applyRefreshedPair(pair: TokenPair): void {
  const remember = readRememberFlag();
  setAccessToken(pair.accessToken);
  writeStoredRefresh(remember, pair.refreshToken);
}

export function clearSession(): void {
  setAccessToken(null);
  clearStoredRefresh();
  sessionStorage.removeItem(REMEMBER_FLAG_KEY);
}
