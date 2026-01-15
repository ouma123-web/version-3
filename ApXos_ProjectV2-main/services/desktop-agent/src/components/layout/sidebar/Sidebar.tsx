import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../contexts/AuthContext";
import { useTippy } from "../../../hooks";
import {
  Monitor,
  Settings,
  DollarSign,
  LogOut,
  Bell,
  Server,
  HardDrive,
} from "lucide-react";

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  // Get initial active item from URL
  const getInitialActiveItem = () => {
    const path = location.pathname;
    if (path === "/dashboard" || path === "/dashboard/") return "system-info";
    if (path === "/dashboard/system-info") return "system-info";
    if (path === "/dashboard/my-machines") return "my-machines";
    if (path === "/dashboard/rentals") return "rentals";
    if (path === "/dashboard/earnings") return "earnings";
    if (path === "/dashboard/settings") return "settings";
    if (path === "/dashboard/notifications") return "notifications";
    return "my-machines";
  };

  const [activeItem, setActiveItem] = useState(getInitialActiveItem);

  // Update active item when URL changes
  useEffect(() => {
    setActiveItem(getInitialActiveItem());
  }, [location.pathname]);

  // Generate simple tooltip content for sidebar items
  const getSidebarTooltipContent = (label: string) => {
    return `
      <div style="
        background: #0a0a0a;
        border: 1px solid #333333;
        border-radius: 6px;
        padding: 8px 12px;
        color: #ffffff;
        font-size: 12px;
        font-weight: 500;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        text-align: center;
        min-width: 80px;
      ">
        ${label}
      </div>
    `;
  };

  const handleItemClick = async (itemId: string) => {
    // Special case for logout
    if (itemId === "logout") {
      logout();
      navigate("/login");
      return;
    }

    // Set active state immediately
    setActiveItem(itemId);

    // Navigate immediately - no delay
    // All items go to /dashboard/{itemId}
    navigate(`/dashboard/${itemId}`);
  };

  const mainNavigation = [
    { id: "system-info", icon: Monitor, label: "System Info" },
    { id: "my-machines", icon: Server, label: "My Machines" },
    { id: "rentals", icon: HardDrive, label: "Rentals" },
    { id: "earnings", icon: DollarSign, label: "Earnings" },
  ];

  const utilitySection = [
    { id: "settings", icon: Settings, label: "Settings" },
    { id: "notifications", icon: Bell, label: "Notifications" },
    { id: "logout", icon: LogOut, label: "Logout" },
  ];

  return (
    <div className="w-12 h-[calc(100vh-2rem)] bg-background border-r border-border flex flex-col py-0 flex-shrink-0 fixed left-0 top-0 z-10">
      {/* Main Navigation Section */}
      <div className="flex flex-col space-y-0 mb-0">
        {mainNavigation.map((item) => {
          const Icon = item.icon;
          const isActive = activeItem === item.id;
          const tooltipRef = useTippy<HTMLButtonElement>({
            content: getSidebarTooltipContent(item.label),
            placement: "right",
            delay: [300, 0],
          });

          return (
            <button
              key={item.id}
              ref={tooltipRef}
              onClick={() => handleItemClick(item.id)}
              className={`w-full flex items-center justify-center p-2 h-12 transition-colors ${
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>

      {/* Empty space */}
      <div className="flex-1"></div>

      {/* Separator */}
      <div className="w-full h-px bg-border"></div>

      {/* Utility Section */}
      <div className="flex flex-col space-y-0 mt-auto">
        {utilitySection.map((item) => {
          const Icon = item.icon;
          const isActive = activeItem === item.id;
          const isLogout = item.id === "logout";
          const tooltipRef = useTippy<HTMLButtonElement>({
            content: getSidebarTooltipContent(item.label),
            placement: "right",
            delay: [300, 0],
          });

          return (
            <button
              key={item.id}
              ref={tooltipRef}
              onClick={() => handleItemClick(item.id)}
              className={`w-full flex items-center justify-center p-2 h-12 transition-colors group ${
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <Icon
                className={`h-4 w-4 transition-colors ${
                  isLogout ? "group-hover:text-red-500" : ""
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Sidebar;
