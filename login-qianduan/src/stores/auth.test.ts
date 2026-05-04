import { beforeEach, describe, expect, it } from 'vitest';
import {
  REFRESH_KEY_REMEMBER,
  REFRESH_KEY_SESSION,
  REMEMBER_FLAG_KEY,
  applyRefreshedPair,
  clearSession,
  loginFromPair,
  readRememberFlag,
  readStoredRefresh,
  writeStoredRefresh,
} from './auth';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

describe('refresh storage', () => {
  it('writes remember to localStorage', () => {
    writeStoredRefresh(true, 'rt1');
    expect(localStorage.getItem(REFRESH_KEY_REMEMBER)).toBe('rt1');
    expect(sessionStorage.getItem(REFRESH_KEY_SESSION)).toBeNull();
  });

  it('writes session to sessionStorage', () => {
    writeStoredRefresh(false, 'rt2');
    expect(sessionStorage.getItem(REFRESH_KEY_SESSION)).toBe('rt2');
    expect(localStorage.getItem(REFRESH_KEY_REMEMBER)).toBeNull();
  });

  it('readStoredRefresh prefers remember bucket', () => {
    writeStoredRefresh(true, 'a');
    expect(readStoredRefresh()).toBe('a');
  });

  it('clearSession removes remember flag', () => {
    sessionStorage.setItem(REMEMBER_FLAG_KEY, '1');
    writeStoredRefresh(true, 'x');
    clearSession();
    expect(readStoredRefresh()).toBeNull();
    expect(sessionStorage.getItem(REMEMBER_FLAG_KEY)).toBeNull();
  });
});

describe('loginFromPair and applyRefreshedPair', () => {
  it('loginFromPair sets remember flag and refresh', () => {
    loginFromPair(
      {
        accessToken: 'a',
        refreshToken: 'r1',
        accessExpiresAtEpochSeconds: 1,
        refreshExpiresAtEpochSeconds: 2,
      },
      true,
    );
    expect(readRememberFlag()).toBe(true);
    expect(readStoredRefresh()).toBe('r1');
  });

  it('applyRefreshedPair keeps bucket from flag', () => {
    loginFromPair(
      {
        accessToken: 'a',
        refreshToken: 'r1',
        accessExpiresAtEpochSeconds: 1,
        refreshExpiresAtEpochSeconds: 2,
      },
      true,
    );
    applyRefreshedPair({
      accessToken: 'b',
      refreshToken: 'r2',
      accessExpiresAtEpochSeconds: 3,
      refreshExpiresAtEpochSeconds: 4,
    });
    expect(localStorage.getItem(REFRESH_KEY_REMEMBER)).toBe('r2');
    expect(readRememberFlag()).toBe(true);
  });
});
