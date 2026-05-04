import { Outlet } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuthStore } from "@/stores/auth";
import { useToast } from "@/components/ui/toast";

export function AppLayout() {
  const signOut = useAuthStore((s) => s.signOut);
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    await signOut();
    toast.success("已安全退出");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-panel-soft">
      <header className="border-b border-ink-line bg-white">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size={36} />
            <span className="text-base font-medium text-ink">login-service · 认证中心</span>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            退出登录
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
