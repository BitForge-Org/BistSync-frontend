import React, { lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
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

const ROLE_ORIGINS = {
  '/super-admin': 'https://super-admin.tabcore.tech',
  '/admin': 'https://owner.tabcore.tech',
  '/owner': 'https://owner.tabcore.tech',
  '/manager': 'https://manager.tabcore.tech',
  '/waiter': 'https://waiter.tabcore.tech',
  '/kitchen': 'https://kitchen.tabcore.tech',
};

function MarketingRedirectGuard({ children }) {
  const { pathname, search, hash } = useLocation();
  const { mode } = getTenantContext();

  const matchedEntry =
    mode !== 'LOCAL_HUB'
      ? Object.entries(ROLE_ORIGINS).find(
          ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`)
        )
      : null;

  const shouldRedirect =
    Boolean(matchedEntry) &&
    typeof window !== 'undefined' &&
    matchedEntry[1] !== window.location.origin;

  useEffect(() => {
    if (shouldRedirect) {
      const [prefix, targetOrigin] = matchedEntry;
      const rest = pathname.slice(prefix.length) || '/';
      window.location.replace(`${targetOrigin}${rest}${search}${hash}`);
    }
  }, [shouldRedirect, matchedEntry, pathname, search, hash]);

  if (shouldRedirect) return null;
  return children;
}

function RootEntry() {
  const { user } = useAuth();
  const { mode } = getTenantContext();

  if (mode === 'CUSTOMER_MENU') {
    return <TenantMenuPage />;
  }
  if (mode === 'SUPER_ADMIN') {
    return user ? <SuperAdminPage /> : <Navigate to="/login" replace />;
  }
  if (mode === 'OWNER') {
    return user ? <AdminPage /> : <Navigate to="/login" replace />;
  }
  if (mode === 'MANAGER') {
    return user ? <ManagerPage /> : <Navigate to="/login" replace />;
  }
  if (mode === 'WAITER') {
    return user ? <WaiterPage /> : <Navigate to="/login" replace />;
  }
  if (mode === 'KITCHEN') {
    return user ? <KitchenPage /> : <Navigate to="/login" replace />;
  }
  return <HomePage />;
}

export default function AppRouter() {
  return (
    <MarketingRedirectGuard>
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
    </MarketingRedirectGuard>
  );
}
