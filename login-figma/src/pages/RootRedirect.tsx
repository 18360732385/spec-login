import { Navigate } from "react-router-dom";
import { useAuthStore } from "@/stores/auth";

export function RootRedirect() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const isAuthed = useAuthStore((s) => s.isAuthenticated());

  if (!hydrated) return null;
  return <Navigate to={isAuthed ? "/home" : "/login"} replace />;
}
