/**
 * 认证域错误码（31xxx），与后端 `com.ai.spec.login.enums.ErrorCode` 保持一致。
 * 参见 api-docs/modules/login-service/errors.md
 */
export const ErrorCode = {
  SUCCESS: 0,

  VALIDATION_FAILED: 20001,

  UNAUTHORIZED: 31000,
  CAPTCHA_INVALID: 31001,
  EMAIL_ALREADY_REGISTERED: 31002,
  ACCOUNT_NOT_ACTIVATED: 31003,
  ACCOUNT_DISABLED: 31004,
  LOGIN_LOCKED: 31005,
  BAD_CREDENTIALS: 31006,
  ACTIVATION_LINK_INVALID: 31007,
  ACCOUNT_ALREADY_ACTIVATED: 31008,
  MAIL_RATE_LIMITED: 31009,
  MAIL_SEND_FAILED: 31010,
  PASSWORD_POLICY: 31011,
  PASSWORD_CONFIRM_MISMATCH: 31012,
  RESET_LINK_INVALID: 31013,

  RESOURCE_NOT_FOUND: 40001,
} as const;

export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode];

/**
 * 业务异常（code ≠ 0）
 * HTTP 错误或网络错误请用 `NetworkError`。
 */
export class ApiError extends Error {
  public readonly code: number;
  public readonly httpStatus: number;
  public readonly data: unknown;

  constructor(params: {
    code: number;
    message: string;
    httpStatus: number;
    data?: unknown;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.code = params.code;
    this.httpStatus = params.httpStatus;
    this.data = params.data;
  }

  /** 后端要求重新打码（登录失败 3 次触发） */
  get isCaptchaRequired(): boolean {
    return this.code === ErrorCode.CAPTCHA_INVALID;
  }

  get isUnauthorized(): boolean {
    return this.code === ErrorCode.UNAUTHORIZED || this.httpStatus === 401;
  }
}

export class NetworkError extends Error {
  constructor(message = "网络异常，请检查网络后重试") {
    super(message);
    this.name = "NetworkError";
  }
}
