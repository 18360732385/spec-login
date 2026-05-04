import type { ApiResponse, FieldErrors } from './types';

export class ApiError extends Error {
  readonly code: number;
  readonly data: Record<string, unknown>;

  constructor(code: number, message: string, data: Record<string, unknown> = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.data = data;
  }

  get fieldErrors(): FieldErrors | undefined {
    const fe = this.data.fieldErrors;
    if (!fe || typeof fe !== 'object') return undefined;
    const out: FieldErrors = {};
    for (const [k, v] of Object.entries(fe as Record<string, unknown>)) {
      if (typeof v === 'string') out[k] = v;
    }
    return Object.keys(out).length ? out : undefined;
  }
}

export function parseApiJson<T>(json: unknown): T {
  const body = json as ApiResponse<T>;
  if (!body || typeof body.code !== 'number') {
    throw new ApiError(-1, '响应格式无效', {});
  }
  if (body.code !== 0) {
    const d =
      body.data && typeof body.data === 'object' && !Array.isArray(body.data)
        ? (body.data as Record<string, unknown>)
        : {};
    throw new ApiError(body.code, body.message ?? '请求失败', d);
  }
  return body.data as T;
}
