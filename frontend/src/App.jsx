import React, { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';
import useUIStore from './store/uiStore';

// Layouts
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';

// Pages
import LoginPage from './pages/auth/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import FacultyPage from './pages/faculty/FacultyPage';
import StudentsPage from './pages/students/StudentsPage';
import ProgramsPage from './pages/programs/ProgramsPage';
import BeneficiariesPage from './pages/beneficiaries/BeneficiariesPage';
import ReportsPage from './pages/reports/ReportsPage';
import AuditPage from './pages/audit/AuditPage';
import UsersPage from './pages/users/UsersPage';
import SettingsPage from './pages/settings/SettingsPage';

// Route Guards
function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function GuestRoute({ children }) {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  // Apply the persisted theme class once on first mount.
  // initTheme is a stable plain function (no Zustand set), so the empty
  // dep-array is intentional and safe here.
  useEffect(() => {
    useUIStore.getState().initTheme();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Routes>
      {/* Auth Routes */}
      <Route element={<GuestRoute><AuthLayout /></GuestRoute>}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Protected Routes */}
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/faculty" element={<FacultyPage />} />
        <Route path="/students" element={<StudentsPage />} />
        <Route path="/programs" element={<ProgramsPage />} />
        <Route path="/beneficiaries" element={<BeneficiariesPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route
          path="/audit-logs"
          element={
            <ProtectedRoute roles={['super_admin', 'gad_coordinator']}>
              <AuditPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute roles={['super_admin']}>
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
