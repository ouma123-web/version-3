import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredUserType?: "consumer" | "admin";
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredUserType,
}) => {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  // If not authenticated, redirect to login
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user type is specified and doesn't match, redirect to appropriate dashboard
  if (requiredUserType && user?.user_type !== requiredUserType) {
    if (user?.user_type === "admin") {
      return <Navigate to="/dashboard/admin/templates" replace />;
    } else {
      return <Navigate to="/dashboard/search" replace />;
    }
  }

  return <>{children}</>;
};

export default ProtectedRoute;
