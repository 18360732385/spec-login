import { Link } from 'react-router-dom';
import { AuthCardLayout } from '@/layouts/AuthCardLayout';
import { Alert } from '@/components/ui/alert';

export function RegisterSuccessPage() {
  return (
    <AuthCardLayout title="注册成功" subtitle="请查收激活邮件完成账户激活">
      <Alert>注册成功，请查收激活邮件完成账户激活。</Alert>
      <div className="mt-4 flex flex-col gap-2 text-center text-sm">
        <Link className="text-[hsl(var(--primary))] underline" to="/activation/resend">
          未收到邮件？重新发送
        </Link>
        <Link className="text-[hsl(var(--primary))] underline" to="/login">
          返回登录
        </Link>
      </div>
    </AuthCardLayout>
  );
}
