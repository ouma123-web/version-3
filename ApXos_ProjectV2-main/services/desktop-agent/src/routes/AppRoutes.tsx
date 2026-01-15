import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import MyMachinesPage from "../pages/dashboard/MyMachinesPage";
import RentalsPage from "../pages/dashboard/RentalsPage";
import SystemInfoPage from "../pages/dashboard/SystemInfoPage";
import EarningsPage from "../pages/dashboard/EarningsPage";
import SettingsPage from "../pages/dashboard/SettingsPage";
import NotificationsPage from "../pages/dashboard/NotificationsPage";
import DashboardLayout from "../components/layout/DashboardLayout";

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Default redirect to login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Authentication routes - no layout */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Dashboard routes - with DashboardLayout */}
      <Route path="/dashboard" element={<DashboardLayout />}>
        <Route index element={<SystemInfoPage />} />
        <Route path="my-machines" element={<MyMachinesPage />} />
        <Route path="rentals" element={<RentalsPage />} />
        <Route path="system-info" element={<SystemInfoPage />} />
        <Route path="earnings" element={<EarningsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      {/* Legacy routes - redirect to dashboard equivalents */}
      <Route
        path="/system-info"
        element={<Navigate to="/dashboard/system-info" replace />}
      />
      <Route
        path="/my-machines"
        element={<Navigate to="/dashboard/my-machines" replace />}
      />
      <Route
        path="/earnings"
        element={<Navigate to="/dashboard/earnings" replace />}
      />
      <Route
        path="/settings"
        element={<Navigate to="/dashboard/settings" replace />}
      />
      <Route
        path="/profile"
        element={<Navigate to="/dashboard/settings" replace />}
      />
      <Route
        path="/notifications"
        element={<Navigate to="/dashboard/notifications" replace />}
      />

      {/* Catch all - redirect to login */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
};

export default AppRoutes;
