import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
} from "react";

interface TemplateFilterState {
  searchTerm: string;
  status: "all" | "active" | "inactive";
  sortBy: "newest" | "oldest" | "name-asc" | "name-desc" | "status";
  viewMode: "table" | "cards"; // Future use
}

interface TemplateContextType {
  filters: TemplateFilterState;
  setFilters: React.Dispatch<React.SetStateAction<TemplateFilterState>>;
  clearFilters: () => void;
}

const TemplateContext = createContext<TemplateContextType | undefined>(
  undefined
);

export const TemplateProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [filters, setFilters] = useState<TemplateFilterState>({
    searchTerm: "",
    status: "all",
    sortBy: "newest",
    viewMode: "cards",
  });

  const clearFilters = useCallback(() => {
    setFilters({
      searchTerm: "",
      status: "all",
      sortBy: "newest",
      viewMode: "cards",
    });
  }, []);

  return (
    <TemplateContext.Provider value={{ filters, setFilters, clearFilters }}>
      {children}
    </TemplateContext.Provider>
  );
};

export const useTemplate = () => {
  const context = useContext(TemplateContext);
  if (!context) {
    throw new Error("useTemplate must be used within a TemplateProvider");
  }
  return context;
};
