import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import './index.css';
import { bootstrapAuth } from '@/bootstrap';
import { router } from '@/routes';

void (async () => {
  await bootstrapAuth();
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
})();
