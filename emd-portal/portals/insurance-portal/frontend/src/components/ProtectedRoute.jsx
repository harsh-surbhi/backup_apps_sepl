import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { permissionService } from '../services/permission.service';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();
  const [permLoading, setPermLoading] = useState(true);
  const [permAllowed, setPermAllowed] = useState(false);

  // Hook must be called unconditionally, always in same order (before early returns)
  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      if (!isAuthenticated || loading) return;

      setPermLoading(true);
      try {
        await permissionService.checkInsuranceAccess();
        if (!cancelled) setPermAllowed(true);
      } catch (err) {
        if (!cancelled) setPermAllowed(false);
      } finally {
        if (!cancelled) setPermLoading(false);
      }
    };

    verify();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, loading, location.pathname]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    window.location.href = '/login';
    return null;
  }

  if (permLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Checking permissions...</div>
      </div>
    );
  }

  if (!permAllowed) {
    return <Navigate to="/forbidden" replace />;
  }

  if (adminOnly && !isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
