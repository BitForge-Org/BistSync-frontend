import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, getRoleHomePath } from '../../contexts/AuthContext';

export default function RoleGuard({ allowedRoles }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <Outlet />;
}
