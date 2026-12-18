import React, { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/guards/ProtectedRoute';
import RoleGuard from '../components/guards/RoleGuard';
import { getRoleHomePath, useAuth } from '../contexts/AuthContext';

const LoginPage = lazy(() => import('./login/LoginPage'));
const CustomerQrPage = lazy(() => import('./t/[qrToken]/CustomerQrPage'));
const WaiterPage = lazy(() => import('./waiter/WaiterPage'));
const KitchenPage = lazy(() => import('./kitchen/KitchenPage'));
const ManagerPage = lazy(() => import('./manager/ManagerPage'));
const AdminPage = lazy(() => import('./admin/AdminPage'));
const SuperAdminPage = lazy(() => import('./super-admin/SuperAdminPage'));

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getRoleHomePath(user.role)} replace />;
}

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/t/:qrToken" element={<CustomerQrPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleGuard allowedRoles={['SUPER_ADMIN']} />}>
          <Route path="/super-admin/*" element={<SuperAdminPage />} />
        </Route>

        <Route element={<RoleGuard allowedRoles={['OWNER', 'SUPER_ADMIN']} />}>
          <Route path="/admin/*" element={<AdminPage />} />
        </Route>

        <Route element={<RoleGuard allowedRoles={['MANAGER', 'OWNER', 'SUPER_ADMIN']} />}>
          <Route path="/manager/*" element={<ManagerPage />} />
        </Route>

        <Route element={<RoleGuard allowedRoles={['WAITER', 'MANAGER', 'OWNER', 'SUPER_ADMIN']} />}>
          <Route path="/waiter/*" element={<WaiterPage />} />
        </Route>

        <Route element={<RoleGuard allowedRoles={['KITCHEN', 'MANAGER', 'OWNER', 'SUPER_ADMIN']} />}>
          <Route path="/kitchen/*" element={<KitchenPage />} />
        </Route>
      </Route>

      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
