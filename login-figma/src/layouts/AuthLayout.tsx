import { Outlet } from "react-router-dom";
import { AuthIllustration } from "@/components/AuthIllustration";

/**
 * 认证页分栏壳
 * - 左：白底表单区（移动端独占；桌面下 440px 居中容器，对齐 Figma Login1 inner frame）
 * - 右：大屏显示的 #E2F0FF 插画面板
 */
export function AuthLayout() {
  return (
    <div className="min-h-screen bg-auth-page lg:bg-white">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <section className="flex flex-1 items-center justify-center px-4 py-12 sm:px-10 lg:w-1/2 lg:flex-none lg:basis-1/2 lg:px-0">
          <div className="w-full max-w-[440px]">
            <Outlet />
          </div>
        </section>
        <aside
          className="hidden lg:block lg:w-1/2 lg:flex-none"
          aria-hidden
        >
          <div className="sticky top-0 h-screen">
            <AuthIllustration />
          </div>
        </aside>
      </div>
    </div>
  );
}
