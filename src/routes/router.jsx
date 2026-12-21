import React, { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/guards/ProtectedRoute';
import RoleGuard from '../components/guards/RoleGuard';
import { getRoleHomePath, useAuth } from '../contexts/AuthContext';
import { getTenantContext } from '../utils/tenant';

const HomePage = lazy(() => import('./home/HomePage'));
const TenantMenuPage = lazy(() => import('./home/TenantMenuPage'));
const LoginPage = lazy(() => import('./login/LoginPage'));
const CustomerQrPage = lazy(() => import('./t/[qrToken]/CustomerQrPage'));
const WaiterPage = lazy(() => import('./waiter/WaiterPage'));
const KitchenPage = lazy(() => import('./kitchen/KitchenPage'));
const ManagerPage = lazy(() => import('./manager/ManagerPage'));
const AdminPage = lazy(() => import('./admin/AdminPage'));
const SuperAdminPage = lazy(() => import('./super-admin/SuperAdminPage'));

function RootEntry() {
  const { user } = useAuth();
  const { mode } = getTenantContext();

  if (mode === 'CUSTOMER_MENU') {
    return <TenantMenuPage />;
  }
  if (['OWNER', 'MANAGER', 'WAITER', 'KITCHEN'].includes(mode)) {
    if (user) return <Navigate to={getRoleHomePath(user.role)} replace />;
    return <Navigate to="/login" replace />;
  }
  return <HomePage />;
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

      <Route path="/" element={<RootEntry />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
