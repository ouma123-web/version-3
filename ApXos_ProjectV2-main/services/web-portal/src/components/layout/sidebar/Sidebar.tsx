import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import PrimarySidebar from "./primarySidebar/PrimarySidebar";
import SecondarySidebar from "./secondarySidebar/SecondarySidebar";
import {
  isMainNavigationPage,
  getDashboardPageFromPath,
} from "../../../utils/sidebar.utils";
import {
  PageWithSecondaryContent,
  MainNavigationPage,
} from "../../../types/sidebar.types";

interface SidebarProps {
  isSecondaryCollapsed: boolean;
  setIsSecondaryCollapsed: (collapsed: boolean) => void;
  isPrimaryExpanded: boolean;
  setIsPrimaryExpanded: (expanded: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  isSecondaryCollapsed,
  setIsSecondaryCollapsed,
  isPrimaryExpanded,
  setIsPrimaryExpanded,
}) => {
  const location = useLocation();
  const [activeItem, setActiveItem] =
    useState<PageWithSecondaryContent>("search");
  const [currentPage, setCurrentPage] = useState<MainNavigationPage>("search");

  // Update activeItem and currentPage based on current route
  useEffect(() => {
    const dashboardPage = getDashboardPageFromPath(location.pathname);

    if (dashboardPage) {
      if (isMainNavigationPage(dashboardPage)) {
        // Main navigation page - update both activeItem and currentPage
        if (dashboardPage === "billing") {
          // Billing page doesn't have secondary sidebar
          setActiveItem("search"); // Keep previous active item or default to search
          setCurrentPage(dashboardPage as MainNavigationPage);
        } else {
          setActiveItem(dashboardPage as PageWithSecondaryContent);
          setCurrentPage(dashboardPage as MainNavigationPage);
        }
      } else {
        // Utility page - only update activeItem, keep currentPage
        setActiveItem(dashboardPage as PageWithSecondaryContent);
      }
    } else {
      // Default to search
      setActiveItem("search");
      setCurrentPage("search");
    }
  }, [location.pathname]);

  const handleItemClick = (item: string) => {
    // Only set activeItem for pages that have secondary content (not logout, not billing)
    if (item !== "logout" && item !== "billing") {
      setActiveItem(item as PageWithSecondaryContent);
    }

    // Only expand secondary sidebar for non-logout, non-billing pages
    if (item !== "logout" && item !== "billing" && isSecondaryCollapsed) {
      setIsSecondaryCollapsed(false);
    }
  };

  return (
    <div className="fixed left-0 top-0 h-screen flex z-10 bg-white">
      <PrimarySidebar
        activeItem={activeItem}
        setActiveItem={handleItemClick}
        isSecondaryCollapsed={isSecondaryCollapsed}
        setIsSecondaryCollapsed={setIsSecondaryCollapsed}
        currentPage={currentPage}
        isExpanded={isPrimaryExpanded}
        setIsExpanded={setIsPrimaryExpanded}
      />
      {!isSecondaryCollapsed && currentPage !== "billing" && (
        <SecondarySidebar
          activeItem={activeItem}
          isSecondaryCollapsed={isSecondaryCollapsed}
          setIsSecondaryCollapsed={setIsSecondaryCollapsed}
        />
      )}
    </div>
  );
};

export default Sidebar;
