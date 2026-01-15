import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
} from "react";
import { useAuth } from "./AuthContext";
import { useWebSocket } from "../hooks/useWebSocket";
import { NotificationContext } from "./NotificationContext";
import { apiService } from "../services/api";
import {
  RentalWithDetails,
  RentalFilterState,
  CreateRentalRequest,
  ContainerProgressUpdate,
} from "../types/rental.types";

const RentalContext = createContext<any>(undefined);

export const RentalProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const { token } = useAuth();
  const { addEventListener, removeEventListener } = useWebSocket();
  const notificationContext = useContext(NotificationContext);
  const showSuccess = useMemo(
    () => notificationContext?.showSuccess || (() => {}),
    [notificationContext?.showSuccess]
  );
  const showError = useMemo(
    () => notificationContext?.showError || (() => {}),
    [notificationContext?.showError]
  );
  const [rentals, setRentals] = useState<RentalWithDetails[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onRefresh, setOnRefresh] = useState<(() => void) | null>(null);
  const [containerProgress, setContainerProgress] = useState<
    Map<string, ContainerProgressUpdate>
  >(new Map()); // rentalId -> latest progress update
  const [stoppingRentals, setStoppingRentals] = useState<Set<string>>(
    new Set()
  ); // rentalId -> true if currently stopping

  const [filters, setFilters] = useState<RentalFilterState>({
    showCurrent: true,
    showHistory: true,
    // Current Rentals filters
    currentStatus: "all",
    currentTemplate: "all",
    currentGpu: "all",
    currentSortBy: "newest",
    // Rental History filters
    historyStatus: "all",
    historyDateRange: "all",
    historyDuration: "all",
    historyCost: "all",
    historySortBy: "newest",
    // Legacy filters (for backward compatibility)
    status: "all",
    dateRange: "all",
    sortBy: "newest",
  });

  const clearFilters = useCallback(() => {
    setFilters({
      showCurrent: true,
      showHistory: true,
      // Current Rentals filters
      currentStatus: "all",
      currentTemplate: "all",
      currentGpu: "all",
      currentSortBy: "newest",
      // Rental History filters
      historyStatus: "all",
      historyDateRange: "all",
      historyDuration: "all",
      historyCost: "all",
      historySortBy: "newest",
      // Legacy filters (for backward compatibility)
      status: "all",
      dateRange: "all",
      sortBy: "newest",
    });
  }, []);

  // Helper function to check if a date is within a range
  const isDateInRange = (dateString: string, range: string): boolean => {
    if (range === "all") return true;

    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );

    switch (range) {
      case "7days":
        return diffInDays <= 7;
      case "30days":
        return diffInDays <= 30;
      case "3months":
        return diffInDays <= 90;
      case "6months":
        return diffInDays <= 180;
      case "1year":
        return diffInDays <= 365;
      default:
        return true;
    }
  };

  // Helper function to check if duration matches filter
  const matchesDurationFilter = (
    rental: RentalWithDetails,
    durationFilter: string
  ): boolean => {
    if (durationFilter === "all") return true;

    const duration = rental.duration_hours || 0;

    switch (durationFilter) {
      case "under1hour":
        return duration < 1;
      case "1-6hours":
        return duration >= 1 && duration <= 6;
      case "6-24hours":
        return duration > 6 && duration <= 24;
      case "1-7days":
        return duration > 24 && duration <= 168; // 7 days = 168 hours
      case "over7days":
        return duration > 168;
      default:
        return true;
    }
  };

  // Helper function to check if cost matches filter
  const matchesCostFilter = (
    rental: RentalWithDetails,
    costFilter: string
  ): boolean => {
    if (costFilter === "all") return true;

    const cost = rental.total_cost || 0;

    switch (costFilter) {
      case "under10":
        return cost < 10;
      case "10-50":
        return cost >= 10 && cost <= 50;
      case "50-100":
        return cost > 50 && cost <= 100;
      case "100-500":
        return cost > 100 && cost <= 500;
      case "over500":
        return cost > 500;
      default:
        return true;
    }
  };

  // Helper function to sort rentals
  const sortRentals = (
    rentals: RentalWithDetails[],
    sortBy: string
  ): RentalWithDetails[] => {
    return [...rentals].sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        case "oldest":
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        case "duration":
          return (b.duration_hours || 0) - (a.duration_hours || 0);
        case "cost":
          return (b.total_cost || 0) - (a.total_cost || 0);
        case "status":
          return (a.status || "").localeCompare(b.status || "");
        default:
          return 0;
      }
    });
  };

  // Filter and sort current rentals
  // Include rentals that are stopping (even if status changed) to prevent instant disappearance
  const getFilteredCurrentRentals = useCallback((): RentalWithDetails[] => {
    let filtered = rentals.filter(
      (rental) =>
        rental.status === "pending" ||
        rental.status === "active" ||
        stoppingRentals.has(rental.id) // Include rentals that are stopping
    );

    // Apply current rentals filters
    if (filters.currentStatus !== "all") {
      filtered = filtered.filter(
        (rental) => rental.status === filters.currentStatus
      );
    }

    if (filters.currentTemplate !== "all") {
      filtered = filtered.filter((rental) =>
        rental.template_name
          ?.toLowerCase()
          .includes(filters.currentTemplate.toLowerCase())
      );
    }

    if (filters.currentGpu !== "all") {
      filtered = filtered.filter((rental) =>
        rental.gpu?.toLowerCase().includes(filters.currentGpu.toLowerCase())
      );
    }

    return sortRentals(filtered, filters.currentSortBy);
  }, [
    rentals,
    stoppingRentals,
    filters.currentStatus,
    filters.currentTemplate,
    filters.currentGpu,
    filters.currentSortBy,
  ]);

  // Filter and sort rental history
  const getFilteredRentalHistory = useCallback((): RentalWithDetails[] => {
    let filtered = rentals.filter(
      (rental) => rental.status === "cancelled" || rental.status === "completed"
    );

    // Apply history filters
    if (filters.historyStatus !== "all") {
      filtered = filtered.filter(
        (rental) => rental.status === filters.historyStatus
      );
    }

    if (filters.historyDateRange !== "all") {
      filtered = filtered.filter((rental) =>
        isDateInRange(rental.created_at, filters.historyDateRange)
      );
    }

    if (filters.historyDuration !== "all") {
      filtered = filtered.filter((rental) =>
        matchesDurationFilter(rental, filters.historyDuration)
      );
    }

    if (filters.historyCost !== "all") {
      filtered = filtered.filter((rental) =>
        matchesCostFilter(rental, filters.historyCost)
      );
    }

    return sortRentals(filtered, filters.historySortBy);
  }, [
    rentals,
    filters.historyStatus,
    filters.historyDateRange,
    filters.historyDuration,
    filters.historyCost,
    filters.historySortBy,
  ]);

  // Fetch user's rentals
  const refreshRentals = useCallback(async () => {
    if (!token) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await apiService.getUserRentals(token);
      if (response.success && response.data) {
        // Backend now returns complete rental data with machine info including status
        const detailedRentals: RentalWithDetails[] = response.data.rentals.map(
          (rental) => ({
            ...rental,
            duration_hours: 0, // Will be calculated based on created_at
            total_cost: 0, // Will be calculated based on pricing and duration
          })
        );
        setRentals(detailedRentals);
      } else {
        setError(response.error || "Failed to fetch rentals");
      }
    } catch (err) {
      console.error("Error fetching rentals:", err);
      setError("Failed to fetch rentals");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // Create new rental
  const createRental = useCallback(
    async (request: CreateRentalRequest): Promise<boolean> => {
      if (!token) return false;

      setIsLoading(true);
      setError(null);

      try {
        const response = await apiService.createRental(request, token);
        if (response.success) {
          showSuccess("Rental request created!");
          // Refresh rentals list
          await refreshRentals();
          return true;
        } else {
          setError(response.error || "Failed to create rental");
          showError("Failed to create rental");
          return false;
        }
      } catch (err) {
        console.error("Error creating rental:", err);
        setError("Failed to create rental");
        showError("Failed to create rental");
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [token, refreshRentals, showSuccess, showError]
  );

  // Stop rental (cancel pending or end active)
  const stopRental = useCallback(
    async (rentalId: string): Promise<boolean> => {
      if (!token) return false;

      // Mark as stopping IMMEDIATELY - this shows "Stopping Container" in UI
      setStoppingRentals((prev) => new Set(prev).add(rentalId));

      try {
        // Call backend to stop rental - this triggers desktop-agent cleanup via WebSocket
        const response = await apiService.stopRental(rentalId, token);
        if (response.success) {
          // Don't refresh immediately - wait for progress updates from desktop-agent
          // The desktop-agent will send progress updates via WebSocket (rental_progress events)
          // The stopping state will be automatically removed by the useEffect when status changes to completed/cancelled
          // This ensures web-portal shows the same messages as desktop-agent in real-time
          showSuccess("Rental stop initiated!");
          return true;
        } else {
          // Remove from stopping state on failure
          setStoppingRentals((prev) => {
            const newSet = new Set(prev);
            newSet.delete(rentalId);
            return newSet;
          });
          setError(response.error || "Failed to stop rental");
          showError("Failed to stop rental");
          return false;
        }
      } catch (err) {
        console.error("Error stopping rental:", err);
        // Remove from stopping state on error
        setStoppingRentals((prev) => {
          const newSet = new Set(prev);
          newSet.delete(rentalId);
          return newSet;
        });
        setError("Failed to stop rental");
        showError("Failed to stop rental");
        return false;
      }
    },
    [token, showSuccess, showError]
  );

  // Get Jupyter Notebook URL for a rental
  const getRentalJupyterUrl = useCallback(
    async (rentalId: string): Promise<string | null> => {
      if (!token) return null;

      try {
        const response = await apiService.getRentalJupyterUrl(rentalId, token);
        if (response.success && response.data) {
          return response.data.jupyter_url;
        } else {
          setError(response.error || "Failed to get Jupyter Notebook URL");
          showError("Jupyter URL not available");
          return null;
        }
      } catch (err) {
        console.error("Error getting Jupyter URL:", err);
        setError("Failed to get Jupyter Notebook URL");
        showError("Jupyter URL not available");
        return null;
      }
    },
    [token, showError]
  );

  // Auto-refresh rentals when token changes
  useEffect(() => {
    if (token) {
      refreshRentals();
    } else {
      setRentals([]);
    }
  }, [token, refreshRentals]);

  // Set up refresh callback
  useEffect(() => {
    if (onRefresh) {
      onRefresh();
    }
  }, [onRefresh]);

  // WebSocket event handler for real-time rental updates
  useEffect(() => {
    const handleRentalUpdate = (message: any) => {
      console.log("Rental WebSocket event received:", message);

      if (message.type === "rental_progress") {
        // Handle container setup progress updates
        const progressData = message.data;
        if (progressData && progressData.rental_id) {
          setContainerProgress((prev) => {
            const newMap = new Map(prev);
            newMap.set(progressData.rental_id, {
              rental_id: progressData.rental_id,
              stage: progressData.stage,
              message: progressData.message,
              progress: progressData.progress,
              timestamp: progressData.timestamp || new Date().toISOString(),
            });
            return newMap;
          });
        }
      } else if (
        message.type === "rental_created" ||
        message.type === "rental_started" ||
        message.type === "rental_updated"
      ) {
        // Refresh rentals when rental status changes
        refreshRentals();
      } else if (message.type === "rental_stopped") {
        // When a rental is stopped (e.g., from desktop-agent), update status IMMEDIATELY
        const rentalId = message.data?.rental_id || message.data?.id;
        if (rentalId) {
          // Get the status from the message (backend calculates it: "completed" or "cancelled")
          const newStatus = message.data?.status;

          // IMMEDIATELY update the rental status in local state for instant UI update
          if (newStatus === "completed" || newStatus === "cancelled") {
            setRentals((prev) => {
              return prev.map((rental) => {
                if (rental.id === rentalId) {
                  // Update with all data from the message to ensure consistency
                  return {
                    ...rental,
                    status: newStatus,
                    ended_at: message.data?.ended_at || rental.ended_at,
                    updated_at: message.data?.updated_at || rental.updated_at,
                  };
                }
                return rental;
              });
            });
          }

          // Set stopping state briefly to show transition (will be removed by useEffect)
          setStoppingRentals((prev) => new Set(prev).add(rentalId));

          // Refresh from backend to ensure full consistency (but UI already updated)
          refreshRentals();
        } else {
          // If no rental ID, just refresh
          refreshRentals();
        }
      }
    };

    // Add event listener for rental events
    addEventListener(handleRentalUpdate);

    // Cleanup on unmount
    return () => {
      removeEventListener(handleRentalUpdate);
    };
  }, [addEventListener, removeEventListener, refreshRentals]);

  // Remove stopping state when rental status changes to cancelled/completed
  // This ensures critical states (completed/cancelled) are shown immediately
  useEffect(() => {
    stoppingRentals.forEach((rentalId) => {
      const rental = rentals.find((r) => r.id === rentalId);
      if (
        rental &&
        (rental.status === "cancelled" || rental.status === "completed")
      ) {
        // Status has changed to critical state - remove stopping state immediately
        // This allows the UI to show the final status instantly
        setStoppingRentals((prev) => {
          const newSet = new Set(prev);
          newSet.delete(rentalId);
          return newSet;
        });
      }
    });
  }, [rentals, stoppingRentals]);

  return (
    <RentalContext.Provider
      value={{
        rentals,
        isLoading,
        error,
        containerProgress,
        stoppingRentals,
        filters,
        setFilters,
        clearFilters,
        createRental,
        stopRental,
        getRentalJupyterUrl,
        refreshRentals,
        onRefresh,
        setOnRefresh,
        getFilteredCurrentRentals,
        getFilteredRentalHistory,
      }}
    >
      {children}
    </RentalContext.Provider>
  );
};

export const useRental = () => {
  const context = useContext(RentalContext);
  if (!context) {
    throw new Error("useRental must be used within a RentalProvider");
  }
  return context;
};
