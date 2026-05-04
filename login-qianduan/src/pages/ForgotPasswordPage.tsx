import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCardLayout } from '@/layouts/AuthCardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert } from '@/components/ui/alert';
import { CaptchaField } from '@/components/CaptchaField';
import { forgotPasswordSchema } from '@/schemas/auth';
import type { z } from 'zod';
import { postJson } from '@/api/client';
import { ApiError } from '@/api/errors';
import { applyFieldErrors } from '@/lib/field-errors';
import { useCaptcha } from '@/hooks/useCaptcha';

type Values = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const captcha = useCaptcha('forgot');
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '', captchaTicket: '', captchaAnswer: '' },
  });

  useEffect(() => {
    void captcha.refresh();
  }, [captcha.refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (captcha.ticket) setValue('captchaTicket', captcha.ticket);
  }, [captcha.ticket, setValue]);

  const onSubmit = async (data: Values) => {
    try {
      await postJson('/api/v1/auth/password/forgot', {
        email: data.email,
        captchaTicket: data.captchaTicket,
        captchaAnswer: data.captchaAnswer,
      });
      setSuccess(true);
      void captcha.refresh();
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.fieldErrors) applyFieldErrors(setError, e.fieldErrors);
        void captcha.refresh();
      }
    }
  };

  return (
    <AuthCardLayout title="忘记密码" subtitle="我们将向您的邮箱发送重置链接">
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        {success ? <Alert>重置邮件已发送，请查收</Alert> : null}
        <div className="space-y-2">
          <Label htmlFor="email">注册邮箱</Label>
          <Input id="email" type="email" autoComplete="email" {...register('email')} disabled={success} />
          {errors.email ? <p className="text-sm text-red-600">{errors.email.message}</p> : null}
        </div>
        {!success ? (
          <>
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
              {isSubmitting ? '提交中…' : '发送重置邮件'}
            </Button>
          </>
        ) : null}
        <p className="text-center text-sm">
          <Link className="text-[hsl(var(--primary))] underline" to="/login">
            返回登录
          </Link>
        </p>
      </form>
    </AuthCardLayout>
  );
}
