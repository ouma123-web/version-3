import React, { useRef, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../../contexts/AuthContext";
import { useNotificationCenter } from "../../../../contexts/NotificationCenterContext";
import {
  Home,
  Search,
  CreditCard,
  FileText,
  Users,
  Cpu,
  Bell,
  Info,
  Settings,
  LogOut,
  HardDrive,
  Layers,
} from "lucide-react";
import {
  PageWithSecondaryContent,
  MainNavigationPage,
  SidebarItem,
} from "../../../../types/sidebar.types";
import {
  isConsumerNavigationPage,
  isAdminNavigationPage,
} from "../../../../utils/sidebar.utils";

interface PrimarySidebarProps {
  activeItem: PageWithSecondaryContent;
  setActiveItem: (item: PageWithSecondaryContent) => void;
  isSecondaryCollapsed: boolean;
  setIsSecondaryCollapsed: (collapsed: boolean) => void;
  currentPage: MainNavigationPage; // The actual page we're on (search/billing)
  isExpanded: boolean;
  setIsExpanded: (expanded: boolean) => void;
}

const PrimarySidebar: React.FC<PrimarySidebarProps> = ({
  activeItem,
  setActiveItem,
  isSecondaryCollapsed,
  setIsSecondaryCollapsed,
  currentPage,
  isExpanded,
  setIsExpanded,
}) => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const { unreadCount } = useNotificationCenter();
  const dragRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging.current) return;

      const sidebar = dragRef.current?.parentElement;
      if (!sidebar) return;

      const rect = sidebar.getBoundingClientRect();
      const mouseX = e.clientX;
      const sidebarLeft = rect.left;

      // Calculate if we should expand or collapse based on mouse position
      const threshold = sidebarLeft + 120; // 120px threshold
      const shouldExpand = mouseX > threshold;

      // Always update the state based on current mouse position
      setIsExpanded(shouldExpand);
    },
    [setIsExpanded]
  );

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    document.body.style.cursor = "";
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseMove]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      isDragging.current = true;
      document.body.style.cursor = "col-resize";
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [handleMouseMove, handleMouseUp]
  );

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  const topSection = [
    { id: "home", icon: Home, label: "Home", isNavigation: true },
  ];

  // Consumer navigation items
  const consumerNavigation = [
    { id: "search", icon: Search, label: "Search", isNavigation: false },
    {
      id: "rentals",
      icon: Layers,
      label: "Rentals",
      isNavigation: false,
    },
    {
      id: "billing",
      icon: CreditCard,
      label: "Credit Card",
      isNavigation: false,
    },
  ];

  // Admin navigation items
  const adminNavigation = [
    {
      id: "templates",
      icon: FileText,
      label: "Templates",
      isNavigation: false,
    },
    { id: "accounts", icon: Users, label: "Accounts", isNavigation: false },
    { id: "machines", icon: Cpu, label: "Machines", isNavigation: false },
    {
      id: "all-rentals",
      icon: HardDrive,
      label: "All Rentals",
      isNavigation: false,
    },
  ];

  // Utility section (same for all users)
  const utilitySection = [
    {
      id: "notifications",
      icon: Bell,
      label: "Notifications",
      isNavigation: false,
    },
    { id: "info", icon: Info, label: "Info", isNavigation: false },
    { id: "settings", icon: Settings, label: "Settings", isNavigation: false },
    { id: "logout", icon: LogOut, label: "Logout", isNavigation: false },
  ];

  // Simple toggle for now - we can add drag later

  const handleItemClick = (itemId: string) => {
    // Special case for logout
    if (itemId === "logout") {
      logout();
      navigate("/login");
      return;
    }

    // Set active item for secondary sidebar content
    setActiveItem(itemId as PageWithSecondaryContent);

    // Always expand secondary sidebar when clicking any primary sidebar item
    if (isSecondaryCollapsed) {
      setIsSecondaryCollapsed(false);
    }

    // Handle navigation based on item type
    if (isConsumerNavigationPage(itemId as string)) {
      // Consumer routes
      navigate(`/dashboard/${itemId}`);
    } else if (isAdminNavigationPage(itemId as string)) {
      // Admin routes
      navigate(`/dashboard/admin/${itemId}`);
    }
    // Utility items (notifications, info, settings) don't change route
  };

  return (
    <div
      className={`h-screen bg-background border-r border-border flex-col py-0 flex-shrink-0 hidden sm:flex relative transition-all duration-150 overflow-hidden ${
        isExpanded ? "w-44" : "w-12"
      }`}
    >
      {/* Drag Handle */}
      <div
        ref={dragRef}
        className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-accent/50 transition-colors z-10"
        onMouseDown={handleMouseDown}
        title="Drag to resize sidebar"
      />

      {/* Top Section - Home */}
      <div className="flex flex-col space-y-0 mb-0">
        {topSection.map((item) => {
          const Icon = item.icon;

          if (item.isNavigation) {
            return (
              <button
                key={item.id}
                onClick={() => navigate("/home")}
                className="w-full flex items-center p-2 h-12 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors relative"
                title={!isExpanded ? item.label : undefined}
              >
                {/* Icon positioned at exact center of sidebar */}
                <div
                  className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2"
                  style={{ left: "24px" }}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                </div>
                {/* Text positioned to the right of icon */}
                <span
                  className={`absolute text-sm font-medium truncate transition-all duration-150 ${
                    isExpanded ? "opacity-100" : "opacity-0 pointer-events-none"
                  }`}
                  style={{
                    top: "50%",
                    transform: "translateY(-50%)",
                    left: isExpanded ? "48px" : "48px",
                    pointerEvents: isExpanded ? "auto" : "none",
                  }}
                >
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id as SidebarItem)}
              className="w-full flex items-center p-2 h-12 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors relative"
              title={!isExpanded ? item.label : undefined}
            >
              {/* Icon positioned at exact center of sidebar */}
              <div
                className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2"
                style={{ left: "24px" }}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
              </div>
              {/* Text positioned to the right of icon */}
              <span
                className={`absolute text-sm font-medium truncate transition-all duration-150 ${
                  isExpanded ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
                style={{
                  top: "50%",
                  transform: "translateY(-50%)",
                  left: isExpanded ? "48px" : "48px",
                  pointerEvents: isExpanded ? "auto" : "none",
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Separator */}
      <div className="w-full h-px bg-border"></div>

      {/* Consumer Navigation Section */}
      <div className="flex flex-col space-y-0 mb-0">
        {consumerNavigation.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id as SidebarItem)}
              className={`w-full flex items-center p-2 h-12 transition-colors relative ${
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
              title={!isExpanded ? item.label : undefined}
            >
              {/* Icon positioned at exact center of sidebar */}
              <div
                className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2"
                style={{ left: "24px" }}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
              </div>
              {/* Text positioned to the right of icon */}
              <span
                className={`absolute text-sm font-medium truncate transition-all duration-150 ${
                  isExpanded ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
                style={{
                  top: "50%",
                  transform: "translateY(-50%)",
                  left: isExpanded ? "48px" : "48px",
                  pointerEvents: isExpanded ? "auto" : "none",
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Admin Navigation Section - Only for admins */}
      {user?.user_type === "admin" && (
        <>
          {/* Separator */}
          <div className="w-full h-px bg-border"></div>

          <div className="flex flex-col space-y-0 mb-0">
            {adminNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id as SidebarItem)}
                  className={`w-full flex items-center p-2 h-12 transition-colors relative ${
                    isActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                  title={!isExpanded ? item.label : undefined}
                >
                  {/* Icon positioned at exact center of sidebar */}
                  <div
                    className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2"
                    style={{ left: "24px" }}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                  </div>
                  {/* Text positioned to the right of icon */}
                  <span
                    className={`absolute text-sm font-medium truncate transition-all duration-150 ${
                      isExpanded ? "opacity-100" : "opacity-0"
                    }`}
                    style={{
                      top: "50%",
                      transform: "translateY(-50%)",
                      left: isExpanded ? "48px" : "48px",
                    }}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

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
          const isNotifications = item.id === "notifications";
          const hasUnreadNotifications = isNotifications && unreadCount > 0;

          return (
            <button
              key={item.id}
              onClick={() => handleItemClick(item.id as SidebarItem)}
              className={`w-full flex items-center p-2 h-12 transition-colors group relative ${
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
              title={!isExpanded ? item.label : undefined}
            >
              {/* Icon positioned at exact center of sidebar */}
              <div
                className="absolute top-1/2 transform -translate-y-1/2 -translate-x-1/2"
                style={{ left: "24px" }}
              >
                <div className="relative">
                <Icon
                  className={`h-4 w-4 flex-shrink-0 transition-colors ${
                    isLogout ? "group-hover:text-red-500" : ""
                  }`}
                />
                  {/* Red dot indicator for unread notifications */}
                  {hasUnreadNotifications && (
                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-background"></div>
                  )}
                </div>
              </div>
              {/* Text positioned to the right of icon */}
              <span
                className={`absolute text-sm font-medium truncate transition-all duration-150 ${
                  isExpanded ? "opacity-100" : "opacity-0 pointer-events-none"
                } ${isLogout ? "group-hover:text-red-500" : ""}`}
                style={{
                  top: "50%",
                  transform: "translateY(-50%)",
                  left: isExpanded ? "48px" : "48px",
                  pointerEvents: isExpanded ? "auto" : "none",
                }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PrimarySidebar;
