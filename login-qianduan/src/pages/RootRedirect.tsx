import { Navigate } from 'react-router-dom';
import { getAccessToken } from '@/stores/auth';

export function RootRedirect() {
  if (getAccessToken()) {
    return <Navigate to="/home" replace />;
  }
  return <Navigate to="/login" replace />;
}
