import type { ApiResponse, FieldErrors } from './types';

/** 将 Bean Validation 路径（如 `registerRequest.email`）压成表单字段名 `email` */
function normalizeFieldKey(raw: string): string {
  const t = raw.trim();
  if (!t) return t;
  const i = t.lastIndexOf('.');
  return i >= 0 ? t.slice(i + 1) : t;
}

/**
 * 后端 20001 的 `data.fieldErrors` 为 `{ field, message }[]`（见 GlobalRestExceptionHandler）；
 * 兼容历史对象形态 `Record<string, string>`。
 */
export function normalizeFieldErrorsPayload(fe: unknown): FieldErrors | undefined {
  if (fe == null) return undefined;
  if (Array.isArray(fe)) {
    const out: FieldErrors = {};
    for (const row of fe) {
      if (!row || typeof row !== 'object') continue;
      const r = row as Record<string, unknown>;
      const fieldRaw = typeof r.field === 'string' ? r.field : '';
      const message = typeof r.message === 'string' ? r.message : '';
      const field = normalizeFieldKey(fieldRaw);
      if (field && message) out[field] = message;
    }
    return Object.keys(out).length ? out : undefined;
  }
  if (typeof fe === 'object' && !Array.isArray(fe)) {
    const out: FieldErrors = {};
    for (const [k, v] of Object.entries(fe as Record<string, unknown>)) {
      if (typeof v === 'string') out[k] = v;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return undefined;
}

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
    return normalizeFieldErrorsPayload(this.data.fieldErrors);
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
