import { createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from '@/routes/guards';
import { RootRedirect } from '@/pages/RootRedirect';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { RegisterSuccessPage } from '@/pages/RegisterSuccessPage';
import { ActivationResendPage } from '@/pages/ActivationResendPage';
import { ActivationCompletePage } from '@/pages/ActivationCompletePage';
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { HomePage } from '@/pages/HomePage';

export const router = createBrowserRouter([
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/register/success', element: <RegisterSuccessPage /> },
  { path: '/activation/resend', element: <ActivationResendPage /> },
  { path: '/activation/complete', element: <ActivationCompletePage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [{ path: '/home', element: <HomePage /> }],
  },
]);
