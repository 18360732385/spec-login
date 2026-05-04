import { describe, expect, it } from 'vitest';
import { ApiError, normalizeFieldErrorsPayload, parseApiJson } from './errors';

describe('normalizeFieldErrorsPayload / ApiError.fieldErrors', () => {
  it('maps 20001 array shape (backend) to Record for react-hook-form', () => {
    const err = new ApiError(20001, '参数校验失败', {
      fieldErrors: [{ field: 'email', message: '邮箱格式不正确', rejected: 'x' }],
    });
    expect(err.fieldErrors).toEqual({ email: '邮箱格式不正确' });
  });

  it('strips property path prefix for ConstraintViolation-style field names', () => {
    const err = new ApiError(20001, 'bad', {
      fieldErrors: [{ field: 'registerRequest.email', message: '不能为空' }],
    });
    expect(err.fieldErrors).toEqual({ email: '不能为空' });
  });

  it('still supports legacy object map', () => {
    expect(normalizeFieldErrorsPayload({ email: 'bad' })).toEqual({ email: 'bad' });
  });

  it('parseApiJson throws ApiError whose fieldErrors works for array payload', () => {
    const body = {
      code: 20001,
      message: '参数校验失败',
      data: {
        fieldErrors: [{ field: 'email', message: '必须是有效的邮箱' }],
      },
    };
    expect(() => parseApiJson(body)).toThrow(ApiError);
    try {
      parseApiJson(body);
    } catch (e) {
      expect((e as ApiError).fieldErrors).toEqual({ email: '必须是有效的邮箱' });
    }
  });
});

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
