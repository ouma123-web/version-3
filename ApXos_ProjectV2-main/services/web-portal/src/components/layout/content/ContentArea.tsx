import React from "react";
import { useLocation } from "react-router-dom";
import { getDashboardPageFromPath } from "../../../utils/sidebar.utils";

interface ContentAreaProps {
  children: React.ReactNode;
  isModalOpen?: boolean;
  isSecondaryCollapsed?: boolean;
  isPrimaryExpanded?: boolean;
}

const ContentArea: React.FC<ContentAreaProps> = ({
  children,
  isModalOpen = false,
  isSecondaryCollapsed = false, // Default to false (always open)
  isPrimaryExpanded = false,
}) => {
  const location = useLocation();
  const currentPage = getDashboardPageFromPath(location.pathname);

  // For billing page, always use collapsed layout (no secondary sidebar)
  const isBillingPage = currentPage === "billing";
  const effectiveSecondaryCollapsed = isBillingPage
    ? true
    : isSecondaryCollapsed;

  // Calculate left position based on primary sidebar width and secondary sidebar state
  const primaryWidth = isPrimaryExpanded ? "11rem" : "3rem"; // 176px or 48px
  const secondaryWidth = effectiveSecondaryCollapsed ? "0rem" : "16rem"; // 0px or 256px
  const leftPosition = `calc(${primaryWidth} + ${secondaryWidth})`;

  return (
    <div
      className="fixed right-0 top-0 bottom-0 p-4 md:p-6 lg:p-8 overflow-y-auto bg-white smooth-scroll-container scroll-smooth transition-all duration-300"
      style={{
        left: leftPosition,
        filter: isModalOpen ? "blur(4px)" : "none",
      }}
    >
      {children}
    </div>
  );
};

export default ContentArea;
