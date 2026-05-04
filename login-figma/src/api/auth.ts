import { request } from "./client";
import type {
  ActivationResendRequest,
  CaptchaData,
  EmptyData,
  ForgotPasswordRequest,
  LoginRequest,
  LogoutRequest,
  RefreshRequest,
  RegisterRequest,
  ResetPasswordRequest,
  TokenPair,
} from "./types";

/** GET /api/v1/auth/captcha/register */
export function fetchRegisterCaptcha() {
  return request<CaptchaData>("/auth/captcha/register", { auth: false });
}

/** GET /api/v1/auth/captcha/login */
export function fetchLoginCaptcha() {
  return request<CaptchaData>("/auth/captcha/login", { auth: false });
}

/** GET /api/v1/auth/captcha/forgot-password */
export function fetchForgotPasswordCaptcha() {
  return request<CaptchaData>("/auth/captcha/forgot-password", { auth: false });
}

/** POST /api/v1/auth/register */
export function register(body: RegisterRequest) {
  return request<EmptyData>("/auth/register", {
    method: "POST",
    body,
    auth: false,
  });
}

/** POST /api/v1/auth/activation/resend */
export function resendActivation(body: ActivationResendRequest) {
  return request<EmptyData>("/auth/activation/resend", {
    method: "POST",
    body,
    auth: false,
  });
}

/** GET /api/v1/auth/activation/complete?token=... */
export function completeActivation(token: string) {
  return request<EmptyData>("/auth/activation/complete", {
    method: "GET",
    query: { token },
    auth: false,
  });
}

/** POST /api/v1/auth/login */
export function login(body: LoginRequest) {
  return request<TokenPair>("/auth/login", {
    method: "POST",
    body,
    auth: false,
  });
}

/** POST /api/v1/auth/refresh */
export function refreshTokens(refreshToken: string) {
  const body: RefreshRequest = { refresh_token: refreshToken };
  return request<TokenPair>("/auth/refresh", {
    method: "POST",
    body,
    auth: false,
  });
}

/** POST /api/v1/auth/logout */
export function logout(refreshToken: string) {
  const body: LogoutRequest = { refresh_token: refreshToken };
  return request<EmptyData>("/auth/logout", {
    method: "POST",
    body,
    auth: false,
  });
}

/** POST /api/v1/auth/password/forgot */
export function forgotPassword(body: ForgotPasswordRequest) {
  return request<EmptyData>("/auth/password/forgot", {
    method: "POST",
    body,
    auth: false,
  });
}

/** POST /api/v1/auth/password/reset */
export function resetPassword(body: ResetPasswordRequest) {
  return request<EmptyData>("/auth/password/reset", {
    method: "POST",
    body,
    auth: false,
  });
}
