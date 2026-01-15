import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";

// Admin rental filter types
export interface AdminRentalFilterState {
  // Search
  searchQuery: string;

  // Current Rentals filters
  currentStatus: "all" | "pending" | "active";
  currentGpu: "all" | "nvidia" | "amd" | "intel";
  currentLocation:
    | "all"
    | "north-america"
    | "europe"
    | "asia"
    | "africa"
    | "south-america"
    | "oceania";
  currentSortBy:
    | "newest"
    | "oldest"
    | "duration"
    | "cost"
    | "provider"
    | "consumer";

  // Rental History filters
  historyStatus: "all" | "completed" | "cancelled";
  historyDateRange:
    | "all"
    | "7days"
    | "30days"
    | "3months"
    | "6months"
    | "1year";
  historyDuration:
    | "all"
    | "under1hour"
    | "1-6hours"
    | "6-24hours"
    | "1-7days"
    | "over7days";
  historyCost: "all" | "under10" | "10-50" | "50-100" | "100-500" | "over500";
  historySortBy:
    | "newest"
    | "oldest"
    | "duration"
    | "cost"
    | "status"
    | "provider"
    | "consumer";
}

interface AdminRentalContextType {
  // State
  filters: AdminRentalFilterState;
  setFilters: React.Dispatch<React.SetStateAction<AdminRentalFilterState>>;
  clearFilters: () => void;

  // Rental data
  rentals: any[];
  setRentals: React.Dispatch<React.SetStateAction<any[]>>;

  // Filtered data
  getFilteredCurrentRentals: (rentals: any[]) => any[];
  getFilteredRentalHistory: (rentals: any[]) => any[];
}

const AdminRentalContext = createContext<AdminRentalContextType | undefined>(
  undefined
);

const initialFilters: AdminRentalFilterState = {
  // Search
  searchQuery: "",

  // Current Rentals filters
  currentStatus: "all",
  currentGpu: "all",
  currentLocation: "all",
  currentSortBy: "newest",

  // Rental History filters
  historyStatus: "all",
  historyDateRange: "all",
  historyDuration: "all",
  historyCost: "all",
  historySortBy: "newest",
};

export const AdminRentalProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [filters, setFilters] =
    useState<AdminRentalFilterState>(initialFilters);
  const [rentals, setRentals] = useState<any[]>([]);

  const clearFilters = useCallback(() => {
    setFilters(initialFilters);
  }, []);

  // Helper function to check if rental matches search query
  const matchesSearch = useCallback((rental: any, query: string): boolean => {
    if (!query.trim()) return true;

    const searchTerm = query.toLowerCase().trim();
    return (
      rental.provider_username?.toLowerCase().includes(searchTerm) ||
      rental.provider_email?.toLowerCase().includes(searchTerm) ||
      rental.consumer_username?.toLowerCase().includes(searchTerm) ||
      rental.consumer_email?.toLowerCase().includes(searchTerm) ||
      rental.template_name?.toLowerCase().includes(searchTerm) ||
      rental.gpu?.toLowerCase().includes(searchTerm) ||
      rental.id?.toLowerCase().includes(searchTerm) ||
      rental.location_display?.toLowerCase().includes(searchTerm) ||
      false
    );
  }, []);

  // Helper function to check if rental matches GPU filter
  const matchesGpuFilter = useCallback(
    (rental: any, gpuFilter: string): boolean => {
      if (gpuFilter === "all") return true;

      const gpu = rental.gpu?.toLowerCase() || "";
      switch (gpuFilter) {
        case "nvidia":
          return (
            gpu.includes("nvidia") || gpu.includes("rtx") || gpu.includes("gtx")
          );
        case "amd":
          return gpu.includes("amd") || gpu.includes("radeon");
        case "intel":
          return gpu.includes("intel") || gpu.includes("arc");
        default:
          return true;
      }
    },
    []
  );

  // Helper function to check if rental matches location filter
  const matchesLocationFilter = useCallback(
    (rental: any, locationFilter: string): boolean => {
      if (locationFilter === "all") return true;

      const location = rental.location_display?.toLowerCase() || "";
      const country = rental.location_country?.toLowerCase() || "";

      switch (locationFilter) {
        case "north-america":
          return (
            country.includes("united states") ||
            country.includes("canada") ||
            country.includes("mexico")
          );
        case "europe":
          return (
            country.includes("germany") ||
            country.includes("france") ||
            country.includes("united kingdom") ||
            country.includes("spain") ||
            country.includes("italy") ||
            country.includes("netherlands")
          );
        case "asia":
          return (
            country.includes("japan") ||
            country.includes("singapore") ||
            country.includes("south korea") ||
            country.includes("china") ||
            country.includes("india")
          );
        case "africa":
          return (
            country.includes("south africa") ||
            country.includes("egypt") ||
            country.includes("nigeria")
          );
        case "south-america":
          return (
            country.includes("brazil") ||
            country.includes("argentina") ||
            country.includes("chile")
          );
        case "oceania":
          return (
            country.includes("australia") || country.includes("new zealand")
          );
        default:
          return true;
      }
    },
    []
  );

  // Filter current rentals (pending and active)
  const getFilteredCurrentRentals = useCallback(
    (rentals: any[]) => {
      return rentals
        .filter((rental) => {
          const isCurrent =
            rental.status === "pending" || rental.status === "active";
          if (!isCurrent) return false;

          // Apply search filter
          if (!matchesSearch(rental, filters.searchQuery)) return false;

          // Apply status filter
          if (
            filters.currentStatus !== "all" &&
            rental.status !== filters.currentStatus
          ) {
            return false;
          }

          // Apply GPU filter
          if (!matchesGpuFilter(rental, filters.currentGpu)) {
            return false;
          }

          // Apply location filter
          if (!matchesLocationFilter(rental, filters.currentLocation)) {
            return false;
          }

          return true;
        })
        .sort((a, b) => {
          // Apply sorting
          switch (filters.currentSortBy) {
            case "newest":
              return (
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
              );
            case "oldest":
              return (
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime()
              );
            case "duration":
              return (b.duration_hours || 0) - (a.duration_hours || 0);
            case "cost":
              return (b.total_cost || 0) - (a.total_cost || 0);
            case "provider":
              return (a.provider_username || "").localeCompare(
                b.provider_username || ""
              );
            case "consumer":
              return (a.consumer_username || "").localeCompare(
                b.consumer_username || ""
              );
            default:
              return 0;
          }
        });
    },
    [filters, matchesSearch, matchesGpuFilter, matchesLocationFilter]
  );

  // Filter rental history (completed and cancelled)
  const getFilteredRentalHistory = useCallback(
    (rentals: any[]) => {
      return rentals
        .filter((rental) => {
          const isHistory =
            rental.status === "completed" || rental.status === "cancelled";
          if (!isHistory) return false;

          // Apply search filter
          if (!matchesSearch(rental, filters.searchQuery)) return false;

          // Apply status filter
          if (
            filters.historyStatus !== "all" &&
            rental.status !== filters.historyStatus
          ) {
            return false;
          }

          // Apply date range filter
          if (filters.historyDateRange !== "all") {
            const rentalDate = new Date(rental.created_at);
            const now = new Date();
            const daysDiff =
              (now.getTime() - rentalDate.getTime()) / (1000 * 60 * 60 * 24);

            switch (filters.historyDateRange) {
              case "7days":
                if (daysDiff > 7) return false;
                break;
              case "30days":
                if (daysDiff > 30) return false;
                break;
              case "3months":
                if (daysDiff > 90) return false;
                break;
              case "6months":
                if (daysDiff > 180) return false;
                break;
              case "1year":
                if (daysDiff > 365) return false;
                break;
            }
          }

          // Apply duration filter
          if (filters.historyDuration !== "all") {
            const duration = rental.duration_hours || 0;
            switch (filters.historyDuration) {
              case "under1hour":
                if (duration >= 1) return false;
                break;
              case "1-6hours":
                if (duration < 1 || duration >= 6) return false;
                break;
              case "6-24hours":
                if (duration < 6 || duration >= 24) return false;
                break;
              case "1-7days":
                if (duration < 24 || duration >= 168) return false;
                break;
              case "over7days":
                if (duration < 168) return false;
                break;
            }
          }

          // Apply cost filter
          if (filters.historyCost !== "all") {
            const cost = rental.total_cost || 0;
            switch (filters.historyCost) {
              case "under10":
                if (cost >= 10) return false;
                break;
              case "10-50":
                if (cost < 10 || cost >= 50) return false;
                break;
              case "50-100":
                if (cost < 50 || cost >= 100) return false;
                break;
              case "100-500":
                if (cost < 100 || cost >= 500) return false;
                break;
              case "over500":
                if (cost < 500) return false;
                break;
            }
          }

          return true;
        })
        .sort((a, b) => {
          // Apply sorting
          switch (filters.historySortBy) {
            case "newest":
              return (
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
              );
            case "oldest":
              return (
                new Date(a.created_at).getTime() -
                new Date(b.created_at).getTime()
              );
            case "duration":
              return (b.duration_hours || 0) - (a.duration_hours || 0);
            case "cost":
              return (b.total_cost || 0) - (a.total_cost || 0);
            case "status":
              return (a.status || "").localeCompare(b.status || "");
            case "provider":
              return (a.provider_username || "").localeCompare(
                b.provider_username || ""
              );
            case "consumer":
              return (a.consumer_username || "").localeCompare(
                b.consumer_username || ""
              );
            default:
              return 0;
          }
        });
    },
    [filters, matchesSearch]
  );

  const value: AdminRentalContextType = {
    filters,
    setFilters,
    clearFilters,
    rentals,
    setRentals,
    getFilteredCurrentRentals,
    getFilteredRentalHistory,
  };

  return (
    <AdminRentalContext.Provider value={value}>
      {children}
    </AdminRentalContext.Provider>
  );
};

export const useAdminRental = () => {
  const context = useContext(AdminRentalContext);
  if (context === undefined) {
    throw new Error(
      "useAdminRental must be used within an AdminRentalProvider"
    );
  }
  return context;
};
