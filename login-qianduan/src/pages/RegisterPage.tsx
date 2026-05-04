import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCardLayout } from '@/layouts/AuthCardLayout';
import { RedirectIfAuthed } from '@/routes/guards';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert } from '@/components/ui/alert';
import { CaptchaField } from '@/components/CaptchaField';
import { registerSchema } from '@/schemas/auth';
import type { z } from 'zod';
import { postJson } from '@/api/client';
import { ApiError } from '@/api/errors';
import { applyFieldErrors } from '@/lib/field-errors';
import { useCaptcha } from '@/hooks/useCaptcha';
type Values = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const nav = useNavigate();
  const captcha = useCaptcha('register');
  const [banner, setBanner] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      captchaTicket: '',
      captchaAnswer: '',
    },
  });

  useEffect(() => {
    void captcha.refresh();
  }, [captcha.refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (captcha.ticket) setValue('captchaTicket', captcha.ticket);
  }, [captcha.ticket, setValue]);

  const onSubmit = async (data: Values) => {
    setBanner(null);
    try {
      await postJson('/api/v1/auth/register', {
        email: data.email,
        password: data.password,
        confirmPassword: data.confirmPassword,
        captchaTicket: data.captchaTicket,
        captchaAnswer: data.captchaAnswer,
      });
      nav('/register/success');
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.fieldErrors) applyFieldErrors(setError, e.fieldErrors);
        setBanner(e.message);
        void captcha.refresh();
      } else {
        setBanner('网络错误');
      }
    }
  };

  return (
    <RedirectIfAuthed>
      <AuthCardLayout title="注册" subtitle="注册后请查收激活邮件">
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          {banner ? <Alert>{banner}</Alert> : null}
          <div className="space-y-2">
            <Label htmlFor="email">邮箱</Label>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
            {errors.email ? <p className="text-sm text-red-600">{errors.email.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">密码</Label>
            <Input id="password" type="password" autoComplete="new-password" {...register('password')} />
            {errors.password ? <p className="text-sm text-red-600">{errors.password.message}</p> : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">确认密码</Label>
            <Input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
            {errors.confirmPassword ? (
              <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>
            ) : null}
          </div>
          <CaptchaField
            register={register}
            name="captchaAnswer"
            imageSrc={captcha.imageSrc}
            onImageClick={() => void captcha.refresh()}
            onRefreshClick={() => void captcha.refresh()}
            loading={captcha.loading}
            error={captcha.error}
          />
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? '提交中…' : '注册'}
          </Button>
          <p className="text-center text-sm">
            <Link className="text-[hsl(var(--primary))] underline" to="/login">
              已有账号？去登录
            </Link>
          </p>
        </form>
      </AuthCardLayout>
    </RedirectIfAuthed>
  );
}
