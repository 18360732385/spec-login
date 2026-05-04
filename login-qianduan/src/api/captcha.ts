import { getApiBaseUrl } from '@/lib/env';

function build(path: string): string {
  return `${getApiBaseUrl()}${path}`;
}

async function parseCaptcha(res: Response): Promise<{ ticket: string; imageBase64: string }> {
  const json = (await res.json()) as {
    code: number;
    message: string;
    data: { ticket: string; imageBase64: string };
  };
  if (json.code !== 0) throw new Error(json.message);
  return json.data;
}

export async function getCaptchaRegister(): Promise<{ ticket: string; imageBase64: string }> {
  return parseCaptcha(await fetch(build('/api/v1/auth/captcha/register')));
}

export async function getCaptchaLogin(): Promise<{ ticket: string; imageBase64: string }> {
  return parseCaptcha(await fetch(build('/api/v1/auth/captcha/login')));
}

export async function getCaptchaForgotPassword(): Promise<{ ticket: string; imageBase64: string }> {
  return parseCaptcha(await fetch(build('/api/v1/auth/captcha/forgot-password')));
}
