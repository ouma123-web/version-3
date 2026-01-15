import React from "react";
import { ArrowLeftToLine } from "lucide-react";
import SearchContent from "./content/SearchContent";
import TemplatesContent from "./content/TemplatesContent";
import AccountsContent from "./content/AccountsContent";
import MachinesContent from "./content/MachinesContent";
import RentalsContent from "./content/RentalsContent";
import AdminRentalsContent from "./content/AdminRentalsContent";
import NotificationsContent from "./content/NotificationsContent";
import InfoContent from "./content/InfoContent";
import SettingsContent from "./content/SettingsContent";

interface SecondarySidebarProps {
  activeItem: string;
  isSecondaryCollapsed: boolean;
  setIsSecondaryCollapsed: (collapsed: boolean) => void;
}

const SecondarySidebar: React.FC<SecondarySidebarProps> = ({
  activeItem,
  isSecondaryCollapsed,
  setIsSecondaryCollapsed,
}) => {
  const renderContent = () => {
    switch (activeItem) {
      case "search":
        return <SearchContent />;
      case "templates":
        return <TemplatesContent />;
      case "accounts":
        return <AccountsContent />;
      case "machines":
        return <MachinesContent />;
      case "rentals":
        return <RentalsContent />;
      case "all-rentals":
        return <AdminRentalsContent />;
      case "notifications":
        return <NotificationsContent />;
      case "info":
        return <InfoContent />;
      case "settings":
        return <SettingsContent />;
      default:
        return <SearchContent />;
    }
  };

  return (
    <div className="w-64 h-screen bg-background border-r border-border flex flex-col flex-shrink-0">
      {/* Collapse Button */}
      <button
        onClick={() => setIsSecondaryCollapsed(true)}
        className="flex items-center justify-center bg-white p-2 h-12 w-full text-muted-foreground hover:text-foreground hover:text-black transition-colors duration-200 flex-shrink-0"
        title="Collapse sidebar"
      >
        <ArrowLeftToLine className="h-4 w-4" />
        <span className="text-sm ml-2">Collapse</span>
      </button>

      {/* Separator */}
      <div className="w-full h-px bg-border flex-shrink-0"></div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto">{renderContent()}</div>
    </div>
  );
};

export default SecondarySidebar;
