import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
} from "react";

interface SearchFilterState {
  searchTerm: string;
  pricing: "all" | "low" | "medium" | "high";
  location:
    | "all"
    | "north-america"
    | "europe"
    | "asia"
    | "africa"
    | "south-america"
    | "oceania";
  gpu: "all" | "nvidia" | "amd" | "intel";
  uptime: "all" | "high" | "medium" | "low";
  sortBy: "newest" | "oldest" | "price-low" | "price-high" | "uptime";
  viewMode: "table" | "cards"; // Future use
}

interface SearchContextType {
  filters: SearchFilterState;
  setFilters: React.Dispatch<React.SetStateAction<SearchFilterState>>;
  clearFilters: () => void;
}

const SearchContext = createContext<SearchContextType | undefined>(undefined);

export const SearchProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [filters, setFilters] = useState<SearchFilterState>({
    searchTerm: "",
    pricing: "all",
    location: "all",
    gpu: "all",
    uptime: "all",
    sortBy: "newest",
    viewMode: "table",
  });

  const clearFilters = useCallback(() => {
    setFilters({
      searchTerm: "",
      pricing: "all",
      location: "all",
      gpu: "all",
      uptime: "all",
      sortBy: "newest",
      viewMode: "table",
    });
  }, []);

  return (
    <SearchContext.Provider value={{ filters, setFilters, clearFilters }}>
      {children}
    </SearchContext.Provider>
  );
};

export const useSearch = () => {
  const context = useContext(SearchContext);
  if (!context) {
    throw new Error("useSearch must be used within a SearchProvider");
  }
  return context;
};
