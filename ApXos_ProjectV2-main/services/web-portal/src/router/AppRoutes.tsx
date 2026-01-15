import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import SearchPage from "../pages/dashboard/SearchPage";
import RentalsPage from "../pages/dashboard/RentalsPage";
import BillingPage from "../pages/dashboard/BillingPage";
import BusinessHomePage from "../pages/business/Home";
import DashboardLayout from "../components/layout/DashboardLayout";
import AdminTemplatesPage from "../pages/admin/AdminTemplatesPage";
import AdminAccountsPage from "../pages/admin/AdminAccountsPage";
import AdminMachinesPage from "../pages/admin/AdminMachinesPage";
import AdminRentalsPage from "../pages/admin/AdminRentalsPage";
import ProtectedRoute from "../components/common/ProtectedRoute";
import { AccountsProvider } from "../contexts/AccountsContext";
import { MachineProvider } from "../contexts/MachineContext";
import { TemplateProvider } from "../contexts/TemplateContext";
import { SearchProvider } from "../contexts/SearchContext";
import { RentalProvider } from "../contexts/RentalContext";
import { AdminRentalProvider } from "../contexts/AdminRentalContext";
import { useAuth } from "../contexts/AuthContext";

// Admin Route Protection Component
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // If not admin, redirect to consumer dashboard
  if (user?.user_type !== "admin") {
    return <Navigate to="/dashboard/search" replace />;
  }

  return <>{children}</>;
};

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Default redirect to login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Authentication routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Business routes */}
      <Route path="/home" element={<BusinessHomePage />} />

      {/* Unified Dashboard routes - Both Consumer and Admin */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <SearchProvider>
              <AccountsProvider>
                <MachineProvider>
                  <TemplateProvider>
                    <RentalProvider>
                      <AdminRentalProvider>
                      <DashboardLayout />
                      </AdminRentalProvider>
                    </RentalProvider>
                  </TemplateProvider>
                </MachineProvider>
              </AccountsProvider>
            </SearchProvider>
          </ProtectedRoute>
        }
      >
        {/* Consumer & Admin routes */}
        <Route index element={<Navigate to="/dashboard/search" replace />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="rentals" element={<RentalsPage />} />
        <Route path="billing" element={<BillingPage />} />

        {/* Admin-only routes */}
        <Route
          path="admin/templates"
          element={
            <AdminRoute>
              <AdminTemplatesPage />
            </AdminRoute>
          }
        />
        <Route
          path="admin/accounts"
          element={
            <AdminRoute>
              <AdminAccountsPage />
            </AdminRoute>
          }
        />
        <Route
          path="admin/machines"
          element={
            <AdminRoute>
              <AdminMachinesPage />
            </AdminRoute>
          }
        />
        <Route
          path="admin/all-rentals"
          element={
            <AdminRoute>
              <AdminRentalsPage />
            </AdminRoute>
          }
        />
      </Route>
    </Routes>
  );
};

export default AppRoutes;
