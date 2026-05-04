import { useCallback, useState } from 'react';
import * as CaptchaApi from '@/api/captcha';

export type CaptchaScene = 'register' | 'login' | 'forgot';

export function useCaptcha(scene: CaptchaScene) {
  const [ticket, setTicket] = useState('');
  const [imageSrc, setImageSrc] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data =
        scene === 'register'
          ? await CaptchaApi.getCaptchaRegister()
          : scene === 'login'
            ? await CaptchaApi.getCaptchaLogin()
            : await CaptchaApi.getCaptchaForgotPassword();
      setTicket(data.ticket);
      setImageSrc(`data:image/png;base64,${data.imageBase64}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : '验证码加载失败');
    } finally {
      setLoading(false);
    }
  }, [scene]);

  return { ticket, imageSrc, refresh, loading, error };
}
