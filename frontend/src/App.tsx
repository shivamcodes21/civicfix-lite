import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { ThemeProvider } from "./context/ThemeContext";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { AdminDashboardPage } from "./modules/AdminDashboardPage";
import { CitizenPortalPage } from "./modules/CitizenPortalPage";
import { ComplaintManagementPage } from "./modules/ComplaintManagementPage";
import { ComplaintTrackingPage } from "./modules/ComplaintTrackingPage";
import { InteractiveMapPage } from "./modules/InteractiveMapPage";
import { NotificationsPage } from "./modules/NotificationsPage";
import { LoginPage } from "./pages/LoginPage";
import type { UserRole } from "./types";

const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  roles?: UserRole[];
}> = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F8FC] dark:bg-[#0B1220] text-sm text-slate-500">
        Loading CivicFix Lite session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <Navigate
        to={user.role === "admin" ? "/analytics" : "/citizen-portal"}
        replace
      />
    );
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => {
  const { user } = useAuth();
  const defaultHome = user?.role === "admin" ? "/analytics" : "/citizen-portal";

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to={defaultHome} replace /> : <LoginPage />}
      />

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route
          path="/citizen-portal"
          element={
            <ProtectedRoute roles={["citizen"]}>
              <CitizenPortalPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tracking"
          element={
            <ProtectedRoute roles={["citizen"]}>
              <ComplaintTrackingPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/complaints"
          element={
            <ProtectedRoute roles={["admin"]}>
              <ComplaintManagementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/map"
          element={
            <ProtectedRoute roles={["admin"]}>
              <InteractiveMapPage />
            </ProtectedRoute>
          }
        />
        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route path="*" element={<Navigate to={user ? defaultHome : "/login"} replace />} />
    </Routes>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
