import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthCardLayout } from '@/layouts/AuthCardLayout';
import { Alert } from '@/components/ui/alert';
import { getJson } from '@/api/client';
import { ApiError } from '@/api/errors';

export function ActivationCompletePage() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const token = params.get('token');
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        await getJson<Record<string, never>>(`/api/v1/auth/activation/complete?token=${encodeURIComponent(token)}`);
        if (!cancelled) {
          setDone(true);
          nav('/login', { replace: true, state: { flash: '账户激活成功，请登录' } });
        }
      } catch (e) {
        if (!cancelled && e instanceof ApiError) {
          setMessage(e.message);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, nav]);

  if (!token) {
    return (
      <AuthCardLayout title="账户激活" subtitle="链接无效">
        <Alert>缺少激活参数，请从邮件中的链接打开。</Alert>
        <div className="mt-4 flex flex-col gap-2 text-sm">
          <Link className="text-[hsl(var(--primary))] underline" to="/activation/resend">
            重新发送激活邮件
          </Link>
          <Link className="text-[hsl(var(--primary))] underline" to="/login">
            去登录
          </Link>
        </div>
      </AuthCardLayout>
    );
  }

  if (done) {
    return null;
  }

  return (
    <AuthCardLayout title="账户激活" subtitle="正在处理激活链接…">
      {message ? (
        <>
          <Alert>{message}</Alert>
          <div className="mt-4 flex flex-col gap-2 text-sm">
            <Link className="text-[hsl(var(--primary))] underline" to="/activation/resend">
              重新发送激活邮件
            </Link>
            <Link className="text-[hsl(var(--primary))] underline" to="/login">
              去登录
            </Link>
          </div>
        </>
      ) : (
        <p className="text-sm text-zinc-600">正在激活，请稍候…</p>
      )}
    </AuthCardLayout>
  );
}
