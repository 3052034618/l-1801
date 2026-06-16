import { RouterProvider } from 'react-router-dom';
import { router } from '@/router';
import { useEffect } from 'react';
import { initAuth } from '@/store/useAuthStore';

export default function App() {
  useEffect(() => {
    initAuth();
  }, []);

  return <RouterProvider router={router} />;
}
