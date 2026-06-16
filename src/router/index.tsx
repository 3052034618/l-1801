import { createBrowserRouter, Navigate } from 'react-router-dom';
import Layout from '@/components/layout/Layout';
import Dashboard from '@/pages/Dashboard';
import Application from '@/pages/Application';
import Approval from '@/pages/Approval';
import MoveTask from '@/pages/MoveTask';
import BatchMove from '@/pages/BatchMove';
import StationLedger from '@/pages/StationLedger';
import Reports from '@/pages/Reports';
import History from '@/pages/History';
import Settings from '@/pages/Settings';
import { useAuthStore } from '@/store/useAuthStore';
import type { UserRole } from '@/types';
import { useEffect, useState } from 'react';

const ProtectedRoute = ({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: UserRole[];
}) => {
  const { currentUser, isAuthenticated, hasPermission } = useAuthStore();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (currentUser) {
      setIsChecking(false);
    }
  }, [currentUser]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="animate-pulse">
          <div className="w-12 h-12 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white font-bold text-xl">
            智
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!hasPermission(allowedRoles)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: (
          <ProtectedRoute allowedRoles={['employee', 'manager', 'admin', 'property']}>
            <Dashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'application',
        element: (
          <ProtectedRoute allowedRoles={['employee', 'admin']}>
            <Application />
          </ProtectedRoute>
        ),
      },
      {
        path: 'approval',
        element: (
          <ProtectedRoute allowedRoles={['manager', 'admin']}>
            <Approval />
          </ProtectedRoute>
        ),
      },
      {
        path: 'move-task',
        element: (
          <ProtectedRoute allowedRoles={['employee', 'manager', 'admin', 'property']}>
            <MoveTask />
          </ProtectedRoute>
        ),
      },
      {
        path: 'batch-move',
        element: (
          <ProtectedRoute allowedRoles={['admin']}>
            <BatchMove />
          </ProtectedRoute>
        ),
      },
      {
        path: 'station-ledger',
        element: (
          <ProtectedRoute allowedRoles={['admin', 'property']}>
            <StationLedger />
          </ProtectedRoute>
        ),
      },
      {
        path: 'reports',
        element: (
          <ProtectedRoute allowedRoles={['manager', 'admin']}>
            <Reports />
          </ProtectedRoute>
        ),
      },
      {
        path: 'history',
        element: (
          <ProtectedRoute allowedRoles={['employee', 'manager', 'admin', 'property']}>
            <History />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings',
        element: (
          <ProtectedRoute allowedRoles={['admin']}>
            <Settings />
          </ProtectedRoute>
        ),
      },
    ],
  },
  {
    path: '/login',
    element: (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-800 via-primary-900 to-slate-900">
        <div className="text-center text-white">
          <div className="w-20 h-20 bg-gradient-to-br from-cyan-400 to-primary-500 rounded-2xl flex items-center justify-center text-4xl font-bold mx-auto mb-6 shadow-2xl">
            智
          </div>
          <h1 className="text-3xl font-bold mb-2">智能工位管理系统</h1>
          <p className="text-white/60 mb-8">正在自动登录...</p>
          <div className="animate-pulse">
            <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full mx-auto animate-spin"></div>
          </div>
        </div>
      </div>
    ),
  },
]);
