export type ApiResponse<T> = {
  code: number;
  message: string;
  data: T;
};

export type FieldErrors = Record<string, string>;

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAtEpochSeconds: number;
  refreshExpiresAtEpochSeconds: number;
};
