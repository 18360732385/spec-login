/**
 * 统一响应壳
 * 参见 api-docs/modules/login-service/errors.md
 */
export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

export type EmptyData = Record<string, never>;

export interface FieldError {
  field: string;
  rejected?: unknown;
  message: string;
}

export interface ValidationErrorData {
  fieldErrors: FieldError[];
}

export interface NotFoundData {
  path?: string;
}

export interface CaptchaData {
  /** 后端写入 Redis 的一次性票据，提交时原样带上 */
  ticket: string;
  /** PNG 图片 Base64，**不含** `data:` 前缀；UI 需自行拼装 */
  imageBase64: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Unix 秒 */
  accessExpiresAtEpochSeconds: number;
  /** Unix 秒 */
  refreshExpiresAtEpochSeconds: number;
}

export interface RegisterRequest {
  email: string;
  password: string;
  confirmPassword: string;
  captchaTicket: string;
  captchaAnswer: string;
}

export interface ActivationResendRequest {
  email: string;
  captchaTicket: string;
  captchaAnswer: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
  /** 失败 ≥ 3 次后服务端强制要求；其它情况后端忽略 */
  captchaTicket?: string;
  captchaAnswer?: string;
}

export interface ForgotPasswordRequest {
  email: string;
  captchaTicket: string;
  captchaAnswer: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

/** refresh / logout 请求体使用 snake_case（后端约定） */
export interface RefreshRequest {
  refresh_token: string;
}

export interface LogoutRequest {
  refresh_token: string;
}
