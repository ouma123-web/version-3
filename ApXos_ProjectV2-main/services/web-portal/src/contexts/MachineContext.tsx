import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
} from "react";

interface MachineFilterState {
  searchTerm: string;
  status: "all" | "enabled" | "disabled";
  location:
    | "all"
    | "north-america"
    | "europe"
    | "asia"
    | "africa"
    | "south-america"
    | "oceania";
  gpu: "all" | "nvidia" | "amd" | "intel";
  pricing: "all" | "low" | "medium" | "high";
  uptime: "all" | "high" | "medium" | "low";
  sortBy: "newest" | "oldest" | "price-low" | "price-high" | "uptime";
  viewMode: "table" | "cards"; // Future use
}

interface MachineContextType {
  filters: MachineFilterState;
  setFilters: React.Dispatch<React.SetStateAction<MachineFilterState>>;
  clearFilters: () => void;
}

const MachineContext = createContext<MachineContextType | undefined>(undefined);

export const MachineProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [filters, setFilters] = useState<MachineFilterState>({
    searchTerm: "",
    status: "all",
    location: "all",
    gpu: "all",
    pricing: "all",
    uptime: "all",
    sortBy: "newest",
    viewMode: "table",
  });

  const clearFilters = useCallback(() => {
    setFilters({
      searchTerm: "",
      status: "all",
      location: "all",
      gpu: "all",
      pricing: "all",
      uptime: "all",
      sortBy: "newest",
      viewMode: "table",
    });
  }, []);

  return (
    <MachineContext.Provider value={{ filters, setFilters, clearFilters }}>
      {children}
    </MachineContext.Provider>
  );
};

export const useMachine = () => {
  const context = useContext(MachineContext);
  if (!context) {
    throw new Error("useMachine must be used within a MachineProvider");
  }
  return context;
};
