import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export const RoleGuard = ({ children, allowedRoles }) => {
  const { userRole } = useAuth();

  if (!userRole) {
    // If roles are still loading, you could show a spinner here
    // But AuthProvider only renders children when loading is false
    return null;
  }

  if (!allowedRoles.includes(userRole)) {
    // Redirect to dashboard if user role is not allowed
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};
