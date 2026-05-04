import { type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getAccessToken } from '@/stores/auth';

export function RequireAuth() {
  const loc = useLocation();
  if (!getAccessToken()) {
    return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  }
  return <Outlet />;
}

export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  if (getAccessToken()) {
    return <Navigate to="/home" replace />;
  }
  return children;
}
