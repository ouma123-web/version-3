import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./sidebar/Sidebar";
import { StatusBar } from "./statusbar/StatusBar";
import ContentArea from "./content/ContentArea";

const DashboardLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar - Fixed position */}
      <Sidebar />

      {/* ContentArea - Positioned to avoid Sidebar and StatusBar */}
      <ContentArea>
        <Outlet />
      </ContentArea>

      {/* StatusBar - Fixed at bottom, always visible */}
      <StatusBar />
    </div>
  );
};

export default DashboardLayout;
