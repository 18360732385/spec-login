import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCardLayout } from '@/layouts/AuthCardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert } from '@/components/ui/alert';
import { CaptchaField } from '@/components/CaptchaField';
import { loginSchema } from '@/schemas/auth';
import type { z } from 'zod';
import { postJson } from '@/api/client';
import { ApiError } from '@/api/errors';
import { applyFieldErrors } from '@/lib/field-errors';
import { loginFromPair } from '@/stores/auth';
import type { TokenPair } from '@/api/types';
import { useCaptcha } from '@/hooks/useCaptcha';

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const nav = useNavigate();
  const location = useLocation();
  const initialFlash = (location.state as { flash?: string } | undefined)?.flash;
  const clearedFlash = useRef(false);
  const [banner, setBanner] = useState<string | null>(() => initialFlash ?? null);
  const [showLoginCaptcha, setShowLoginCaptcha] = useState(false);
  const captcha = useCaptcha('login');

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false, captchaTicket: '', captchaAnswer: '' },
  });

  useEffect(() => {
    if (initialFlash && !clearedFlash.current) {
      clearedFlash.current = true;
      nav('.', { replace: true, state: {} });
    }
  }, [initialFlash, nav]);

  useEffect(() => {
    if (showLoginCaptcha) {
      void captcha.refresh();
    }
  }, [showLoginCaptcha, captcha.refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (captcha.ticket) {
      setValue('captchaTicket', captcha.ticket);
    }
  }, [captcha.ticket, setValue]);

  const onSubmit = async (data: LoginValues) => {
    setBanner(null);
    if (showLoginCaptcha && !String(data.captchaAnswer ?? '').trim()) {
      setError('captchaAnswer', { type: 'manual', message: '请输入右侧验证码' });
      return;
    }
    try {
      const body: Record<string, unknown> = {
        email: data.email,
        password: data.password,
        rememberMe: Boolean(data.rememberMe),
      };
      if (showLoginCaptcha) {
        body.captchaTicket = data.captchaTicket;
        body.captchaAnswer = data.captchaAnswer;
      }
      const pair = await postJson<TokenPair>('/api/v1/auth/login', body);
      loginFromPair(pair, Boolean(data.rememberMe));
      nav('/home');
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.fieldErrors) applyFieldErrors(setError, e.fieldErrors);
        setBanner(e.message);
        if (e.code === 31001) {
          setShowLoginCaptcha(true);
        }
        if (e.code === 31006 && showLoginCaptcha) {
          void captcha.refresh();
        }
        if (e.code === 31003) {
          setBanner(`${e.message} 可前往重新发送激活邮件。`);
        }
      } else {
        setBanner('网络错误');
      }
    }
  };

  return (
    <AuthCardLayout title="登录" subtitle="使用注册邮箱与密码登录">
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        {banner ? <Alert>{banner}</Alert> : null}
        <div className="space-y-2">
          <Label htmlFor="email">邮箱</Label>
          <Input id="email" type="email" autoComplete="email" {...register('email')} />
          {errors.email ? <p className="text-sm text-red-600">{errors.email.message}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">密码</Label>
          <Input id="password" type="password" autoComplete="current-password" {...register('password')} />
          {errors.password ? <p className="text-sm text-red-600">{errors.password.message}</p> : null}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" {...register('rememberMe')} />
          记住我
        </label>
        {showLoginCaptcha ? (
          <CaptchaField
            register={register}
            name="captchaAnswer"
            imageSrc={captcha.imageSrc}
            onImageClick={() => void captcha.refresh()}
            onRefreshClick={() => void captcha.refresh()}
            loading={captcha.loading}
            error={captcha.error}
          />
        ) : null}
        {errors.captchaAnswer ? <p className="text-sm text-red-600">{errors.captchaAnswer.message}</p> : null}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? '登录中…' : '登录'}
        </Button>
        <div className="flex flex-col gap-2 text-center text-sm text-zinc-600">
          <Link className="text-[hsl(var(--primary))] underline" to="/register">
            注册
          </Link>
          <Link className="text-[hsl(var(--primary))] underline" to="/forgot-password">
            忘记密码？
          </Link>
          <Link className="text-[hsl(var(--primary))] underline" to="/activation/resend">
            未收到激活邮件？重新发送
          </Link>
        </div>
      </form>
    </AuthCardLayout>
  );
}
