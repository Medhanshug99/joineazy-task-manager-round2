import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppShell from './components/AppShell';
import ProtectedRoute from './components/ProtectedRoute';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import GroupsPage from './pages/GroupsPage';
import AssignmentsPage from './pages/AssignmentsPage';
import AdminAssignmentsPage from './pages/AdminAssignmentsPage';
import CourseDashboard from './pages/CourseDashboard';
import ProfessorCourseDashboard from './pages/ProfessorCourseDashboard';
import './index.css';

/**
 * AssignmentsRouter dispatches based on role
 */
function AssignmentsRouter() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <AdminAssignmentsPage /> : <AssignmentsPage />;
}

/**
 * CoursesRouter dispatches based on role
 */
function CoursesRouter() {
  const { user } = useAuth();
  return user?.role === 'admin' ? <ProfessorCourseDashboard /> : <CourseDashboard />;
}

/**
 * PublicRoute redirects logged-in users away from auth pages
 */
function PublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return null;

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <AppShell>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={
                <PublicRoute>
                  <LoginPage />
                </PublicRoute>
              } />
              <Route path="/register" element={
                <PublicRoute>
                  <RegisterPage />
                </PublicRoute>
              } />

              {/* Protected Routes */}
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              } />
              <Route path="/groups" element={
                <ProtectedRoute allowedRoles={['student', 'admin']}>
                  <GroupsPage />
                </ProtectedRoute>
              } />
              <Route path="/assignments" element={
                <ProtectedRoute allowedRoles={['student', 'admin']}>
                  <AssignmentsRouter />
                </ProtectedRoute>
              } />

              <Route path="/courses" element={
                <ProtectedRoute allowedRoles={['student', 'admin']}>
                  <CoursesRouter />
                </ProtectedRoute>
              } />

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </AppShell>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}