import { describe, expect, it } from 'vitest';
import { ApiError, parseApiJson } from './errors';

describe('parseApiJson', () => {
  it('throws ApiError on business failure', () => {
    const body = { code: 31006, message: '邮箱或密码错误', data: {} };
    expect(() => parseApiJson(body)).toThrow(ApiError);
    try {
      parseApiJson(body);
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).code).toBe(31006);
      expect((e as ApiError).message).toBe('邮箱或密码错误');
    }
  });

  it('returns data on code 0', () => {
    const body = { code: 0, message: 'ok', data: { a: 1 } };
    expect(parseApiJson(body)).toEqual({ a: 1 });
  });
});
