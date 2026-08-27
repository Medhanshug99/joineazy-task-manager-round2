import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute — guards a route behind authentication and optionally role.
 *
 * Props:
 *   allowedRoles?: string[]  — if provided, user.role must be in this array.
 *                              Omit to allow any authenticated user through.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div className="empty-state">
        <span className="meta">Loading session...</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="empty-state">
        <span className="status-tag status-pending" style={{ marginBottom: '16px' }}>[access_denied]</span>
        <p style={{ color: 'var(--ink)' }}>You are not authorized to view this page.</p>
      </div>
    );
  }

  return children;
}
