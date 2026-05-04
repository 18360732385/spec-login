import { useMemo, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AuthCardLayout } from '@/layouts/AuthCardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert } from '@/components/ui/alert';
import { resetPasswordSchema } from '@/schemas/auth';
import type { z } from 'zod';
import { postJson } from '@/api/client';
import { ApiError } from '@/api/errors';
import { applyFieldErrors } from '@/lib/field-errors';

type Values = z.infer<typeof resetPasswordSchema>;

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const token = params.get('token') ?? '';
  const [banner, setBanner] = useState<string | null>(null);

  const defaultValues = useMemo(
    () => ({
      token,
      newPassword: '',
      confirmPassword: '',
    }),
    [token],
  );

  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
  }, [defaultValues, reset]);

  const onSubmit = async (data: Values) => {
    setBanner(null);
    try {
      await postJson('/api/v1/auth/password/reset', {
        token: data.token,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      nav('/login', {
        replace: true,
        state: { flash: '密码重置成功，请使用新密码登录' },
      });
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.fieldErrors) applyFieldErrors(setError, e.fieldErrors);
        setBanner(e.message);
      } else {
        setBanner('网络错误');
      }
    }
  };

  if (!token) {
    return (
      <AuthCardLayout title="重置密码" subtitle="链接无效">
        <Alert>缺少重置令牌，请从邮件中的链接打开。</Alert>
        <p className="mt-4 text-center text-sm">
          <Link className="text-[hsl(var(--primary))] underline" to="/login">
            返回登录
          </Link>
        </p>
      </AuthCardLayout>
    );
  }

  return (
    <AuthCardLayout title="重置密码" subtitle="设置新密码">
      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
        {banner ? <Alert>{banner}</Alert> : null}
        <input type="hidden" {...register('token')} />
        <div className="space-y-2">
          <Label htmlFor="newPassword">新密码</Label>
          <Input id="newPassword" type="password" autoComplete="new-password" {...register('newPassword')} />
          {errors.newPassword ? <p className="text-sm text-red-600">{errors.newPassword.message}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">确认新密码</Label>
          <Input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
          {errors.confirmPassword ? (
            <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>
          ) : null}
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? '提交中…' : '确认重置'}
        </Button>
        <p className="text-center text-sm">
          <Link className="text-[hsl(var(--primary))] underline" to="/login">
            返回登录
          </Link>
        </p>
      </form>
    </AuthCardLayout>
  );
}
