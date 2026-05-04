import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/stores/auth";

/** 要求已登录；否则跳 /login?redirect=<当前路径> */
export function RequireAuth() {
  const location = useLocation();
  const isAuthed = useAuthStore((s) => s.isAuthenticated());
  const hydrated = useAuthStore((s) => s.hydrated);

  if (!hydrated) return null;
  if (!isAuthed) {
    const redirect = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />;
  }
  return <Outlet />;
}

/** 若已登录则直接跳 /home（用于 /login、/register 等访客页） */
export function RedirectIfAuth() {
  const isAuthed = useAuthStore((s) => s.isAuthenticated());
  const hydrated = useAuthStore((s) => s.hydrated);

  if (!hydrated) return null;
  if (isAuthed) return <Navigate to="/home" replace />;
  return <Outlet />;
}
