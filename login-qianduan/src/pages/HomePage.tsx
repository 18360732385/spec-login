import { useNavigate } from 'react-router-dom';
import { AuthCardLayout } from '@/layouts/AuthCardLayout';
import { Button } from '@/components/ui/button';
import { postJson } from '@/api/client';
import { clearSession, readStoredRefresh } from '@/stores/auth';

export function HomePage() {
  const nav = useNavigate();

  const logout = async () => {
    const rt = readStoredRefresh();
    try {
      if (rt) {
        await postJson('/api/v1/auth/logout', { refresh_token: rt });
      }
    } catch {
      /* 仍清理本地 */
    } finally {
      clearSession();
      nav('/login');
    }
  };

  return (
    <AuthCardLayout title="首页" subtitle="占位页面，登录成功">
      <p className="text-sm text-zinc-600">你已登录。后续可在此接入业务首页。</p>
      <Button type="button" className="mt-4 w-full bg-zinc-700" onClick={() => void logout()}>
        退出登录
      </Button>
    </AuthCardLayout>
  );
}
