import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  RentalWithDetails,
  RentalFilterState,
  RentalContextType,
  ContainerProgressUpdate,
} from "../types/rental.types";
import { listen } from "@tauri-apps/api/event";
import { apiService } from "../services/api";
import { useAuth } from "./AuthContext";
import { useWebSocket } from "./WebSocketContext";
import { NotificationContext } from "./NotificationContext";

const RentalContext = createContext<RentalContextType | undefined>(undefined);

export const useRental = () => {
  const context = useContext(RentalContext);
  if (context === undefined) {
    throw new Error("useRental must be used within a RentalProvider");
  }
  return context;
};

const initialFilters: RentalFilterState = {
  showCurrent: true,
  showHistory: true,
  currentStatus: "all",
  currentTemplate: "",
  currentGpu: "",
  currentSortBy: "newest",
  historyStatus: "all",
  historyDateRange: "all",
  historyDuration: "",
  historyCost: "",
  historySortBy: "newest",
};

export const RentalProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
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
  const [filters, setFilters] = useState<RentalFilterState>(initialFilters);
  const [onRefresh, setOnRefresh] = useState<(() => void) | null>(null);
  const [activeContainers, setActiveContainers] = useState<
    Map<string, { containerId: string; imageName: string }>
  >(new Map()); // rentalId -> containerId
  const activeContainersRef = useRef(activeContainers);
  // Keep ref in sync with state
  useEffect(() => {
    activeContainersRef.current = activeContainers;
  }, [activeContainers]);
  const [containerProgress, setContainerProgress] = useState<
    Map<string, ContainerProgressUpdate>
  >(new Map()); // rentalId -> latest progress update
  const [stoppingRentals, setStoppingRentals] = useState<Set<string>>(
    new Set()
  ); // rentalId -> true if currently stopping
  const { user, token } = useAuth();
  const { addEventListener, removeEventListener, currentMachineId } =
    useWebSocket();

  // Fetch rentals from backend
  const fetchRentals = useCallback(async () => {
    if (!user?.id || !token) {
      setRentals([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.getProviderRentals(token);
      if (response.success && response.data?.rentals) {
        setRentals(response.data.rentals);
      } else {
        setError("Failed to fetch rentals");
        setRentals([]);
      }
    } catch (err) {
      console.error("Error fetching rentals:", err);
      setError("Failed to fetch rentals");
      setRentals([]);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, token]);

  // Refresh rentals
  const refreshRentals = useCallback(async () => {
    await fetchRentals();
  }, [fetchRentals]);

  // Stop rental - cleanup container first, then update backend
  const stopRental = useCallback(
    async (rentalId: string): Promise<boolean> => {
      if (!token) return false;

      // Mark as stopping
      setStoppingRentals((prev) => new Set(prev).add(rentalId));

      // Get rental info to find machine_id
      const rental = rentals.find((r) => r.id === rentalId);
      const machineId = rental?.provider_machine_id;
      const providerId = user?.id;

      try {
        // First, cleanup the container if it exists
        const containerInfo = activeContainers.get(rentalId);
        if (containerInfo && containerInfo.containerId !== "processing") {
          try {
            await apiService.cleanupRentalContainer(
              containerInfo.containerId,
              containerInfo.imageName,
              rentalId,
              token
            );
            // Remove from active containers
            setActiveContainers((prev) => {
              const newMap = new Map(prev);
              newMap.delete(rentalId);
              return newMap;
            });
          } catch (cleanupErr) {
            console.error("Error cleaning up container:", cleanupErr);
            // Continue even if cleanup fails - still update backend status
          }
        }

        // Wait a moment for cleanup to complete
        await new Promise((resolve) => setTimeout(resolve, 1000));

        // Now update backend status
        const response = await apiService.stopRentalExecution(token, rentalId);
        if (response.success) {
          // After container cleanup and backend update, make machine available again
          // Only if we have machine_id and provider_id (desktop-agent is online)
          if (machineId && providerId) {
            try {
              // Check if machine is currently unavailable (should be, since it was rented)
              // Toggle availability to make it available again
              await apiService.toggleMachineAvailability(machineId, providerId, token);
            } catch (availabilityErr) {
              console.error("Error updating machine availability:", availabilityErr);
              // Don't fail the stop operation if availability update fails
            }
          }

          showSuccess("Rental stopped successfully!");
          // Refresh rentals after successful stop
          // The stopping state will be automatically removed by the useEffect when status changes
          await refreshRentals();
          return true;
        }
        
        // Remove from stopping state on failure
        setStoppingRentals((prev) => {
          const newSet = new Set(prev);
          newSet.delete(rentalId);
          return newSet;
        });
        showError("Failed to stop rental");
        return false;
      } catch (err) {
        console.error("Error stopping rental:", err);
        // Remove from stopping state on error
        setStoppingRentals((prev) => {
          const newSet = new Set(prev);
          newSet.delete(rentalId);
          return newSet;
        });
        showError("Failed to stop rental");
        return false;
      }
    },
    [token, refreshRentals, showSuccess, showError, activeContainers, rentals, user]
  );

  // Clear filters
  const clearFilters = useCallback(() => {
    setFilters(initialFilters);
  }, []);

  // Filter current rentals (pending and active)
  // Filter and sort current rentals
  // Include rentals that are stopping (even if status changed) to prevent instant disappearance
  const getFilteredCurrentRentals = useCallback((): RentalWithDetails[] => {
    let filtered = rentals.filter(
      (rental) => 
        rental.status === "pending" || 
        rental.status === "active" ||
        stoppingRentals.has(rental.id) // Include rentals that are stopping
    );

    // Apply status filter
    if (filters.currentStatus !== "all") {
      filtered = filtered.filter(
        (rental) => rental.status === filters.currentStatus
      );
    }

    // Apply template filter
    if (filters.currentTemplate) {
      filtered = filtered.filter((rental) =>
        rental.template_name
          ?.toLowerCase()
          .includes(filters.currentTemplate.toLowerCase())
      );
    }

    // Apply GPU filter
    if (filters.currentGpu) {
      filtered = filtered.filter((rental) =>
        rental.gpu?.toLowerCase().includes(filters.currentGpu.toLowerCase())
      );
    }

    // Apply sorting
    switch (filters.currentSortBy) {
      case "newest":
        filtered.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        break;
      case "oldest":
        filtered.sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        break;
      case "duration":
        filtered.sort(
          (a, b) => (b.duration_hours || 0) - (a.duration_hours || 0)
        );
        break;
      case "cost":
        filtered.sort((a, b) => (b.total_cost || 0) - (a.total_cost || 0));
        break;
    }

    return filtered;
  }, [
    rentals,
    stoppingRentals,
    filters.currentStatus,
    filters.currentTemplate,
    filters.currentGpu,
    filters.currentSortBy,
  ]);

  // Filter rental history (cancelled and completed)
  const getFilteredRentalHistory = useCallback((): RentalWithDetails[] => {
    let filtered = rentals.filter(
      (rental) => rental.status === "cancelled" || rental.status === "completed"
    );

    // Apply status filter
    if (filters.historyStatus !== "all") {
      filtered = filtered.filter(
        (rental) => rental.status === filters.historyStatus
      );
    }

    // Apply date range filter
    const now = new Date();
    let cutoffDate: Date | null = null;

    switch (filters.historyDateRange) {
      case "7days":
        cutoffDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30days":
        cutoffDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "3months":
        cutoffDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "6months":
        cutoffDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
        break;
      case "1year":
        cutoffDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
    }

    if (cutoffDate) {
      filtered = filtered.filter(
        (rental) => new Date(rental.created_at) >= cutoffDate!
      );
    }

    // Apply sorting
    switch (filters.historySortBy) {
      case "newest":
        filtered.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        break;
      case "oldest":
        filtered.sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        break;
      case "duration":
        filtered.sort(
          (a, b) => (b.duration_hours || 0) - (a.duration_hours || 0)
        );
        break;
      case "cost":
        filtered.sort((a, b) => (b.total_cost || 0) - (a.total_cost || 0));
        break;
      case "status":
        filtered.sort((a, b) => (a.status || "").localeCompare(b.status || ""));
        break;
    }

    return filtered;
  }, [
    rentals,
    filters.historyStatus,
    filters.historyDateRange,
    filters.historySortBy,
  ]);

  // Initial fetch
  useEffect(() => {
    fetchRentals();
  }, [fetchRentals]);

  // Set up refresh callback
  useEffect(() => {
    if (onRefresh) {
      onRefresh();
    }
  }, [onRefresh]);

  // WebSocket event handler for real-time rental updates
  useEffect(() => {
    const handleRentalUpdate = (message: any) => {
      if (
        message.type === "rental_created" ||
        message.type === "rental_started" ||
        message.type === "rental_updated"
      ) {
        // Refresh rentals when rental status changes
        refreshRentals();
      } else if (message.type === "rental_stopped") {
        // When a rental is stopped (e.g., from web-portal), set stopping state
        const rentalId = message.data?.rental_id || message.data?.id;
        if (rentalId) {
          // Set stopping state FIRST to show the stopping indicator immediately
          setStoppingRentals((prev) => new Set(prev).add(rentalId));
          
          // Get machine_id from message data or from current rentals
          const machineId = message.data?.provider_machine_id || rentals.find((r) => r.id === rentalId)?.provider_machine_id;
          const providerId = user?.id;
          
          // Cleanup container if it exists (use ref to get latest value)
          const containerInfo = activeContainersRef.current.get(rentalId);
          if (containerInfo && containerInfo.containerId !== "processing") {
            // Cleanup container first (similar to provider stop flow)
            apiService.cleanupRentalContainer(
              containerInfo.containerId,
              containerInfo.imageName,
              rentalId,
              token
            ).then(() => {
              setActiveContainers((prev) => {
                const newMap = new Map(prev);
                newMap.delete(rentalId);
                return newMap;
              });
              
              // After container cleanup, make machine available again
              // Only if we have machine_id and provider_id (desktop-agent is online)
              if (machineId && providerId && token) {
                apiService.toggleMachineAvailability(machineId, providerId, token).catch((err) => {
                  console.error("Error updating machine availability:", err);
                });
              }
              
              // Wait a moment for cleanup to complete, then refresh
              setTimeout(() => {
                // The stopping state will be automatically removed by the useEffect when status changes
                refreshRentals();
              }, 1000);
            }).catch((error) => {
              console.error("Error cleaning up container:", error);
              // Even if cleanup fails, try to update machine availability if we can
              if (machineId && providerId && token) {
                apiService.toggleMachineAvailability(machineId, providerId, token).catch((err) => {
                  console.error("Error updating machine availability:", err);
                });
              }
              // The stopping state will be automatically removed by the useEffect when status changes
              setTimeout(() => {
                refreshRentals();
              }, 1000);
            });
          } else {
            // No container to cleanup - make machine available if we have the info
            if (machineId && providerId && token) {
              apiService.toggleMachineAvailability(machineId, providerId, token).catch((err) => {
                console.error("Error updating machine availability:", err);
              });
            }
            // The stopping state will be automatically removed by the useEffect when status changes
            setTimeout(() => {
              refreshRentals();
            }, 1000);
          }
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
  }, [addEventListener, removeEventListener, refreshRentals, rentals, user, token]);

  // Listen to container-progress events from Tauri
  useEffect(() => {
    let unlisten: (() => void) | undefined;

    const setupProgressListener = async () => {
      try {
        unlisten = await listen<ContainerProgressUpdate>(
          "container-progress",
          (event) => {
            const progress = event.payload;
            setContainerProgress((prev) => {
              const newMap = new Map(prev);
              newMap.set(progress.rental_id, progress);
              return newMap;
            });

            // Clear progress when setup is complete or cancelled
            if (
              progress.stage === "active" ||
              progress.stage === "error" ||
              progress.stage === "cancelled"
            ) {
              // Keep the final status for a bit, then clear after 5 seconds
              setTimeout(() => {
                setContainerProgress((prev) => {
                  const newMap = new Map(prev);
                  newMap.delete(progress.rental_id);
                  return newMap;
                });
              }, 5000);
            }
          }
        );
      } catch (error) {
        console.error("Failed to setup container progress listener:", error);
      }
    };

    setupProgressListener();

    return () => {
      if (unlisten) {
        unlisten();
      }
    };
  }, []);

  // Container management logic
  useEffect(() => {
    if (!currentMachineId || !token) return;

    const handlePendingRentals = async () => {
      const pendingRentals = rentals.filter(
        (rental) =>
          rental.status === "pending" &&
          rental.provider_machine_id === currentMachineId &&
          !activeContainers.has(rental.id)
      );

      for (const rental of pendingRentals) {
        if (rental.docker_image) {
          // Double-check to prevent race conditions
          if (activeContainers.has(rental.id)) {
            continue;
          }

          // Mark as being processed immediately to prevent duplicates
          setActiveContainers((prev) =>
            new Map(prev).set(rental.id, {
              containerId: "processing", // Temporary marker
              imageName: rental.docker_image,
            })
          );

          try {
            // Setup container (token extraction and storage happens automatically)
            if (!token) {
              throw new Error("Provider token not available");
            }
            const containerResponse = await apiService.setupRentalContainer(
              rental.docker_image,
              rental.id,
              token
            );

            if (containerResponse.success && containerResponse.data) {
              // Update with actual container ID (replace "processing" marker)
              setActiveContainers((prev) =>
                new Map(prev).set(rental.id, {
                  containerId: containerResponse.data!,
                  imageName: rental.docker_image,
                })
              );

              // Start rental execution (update backend status to active)
              const startResponse = await apiService.startRentalExecution(
                token,
                rental.id
              );
              if (startResponse.success) {
                showSuccess("Rental started successfully!");
                // Refresh rentals to get updated status
                refreshRentals();
              } else {
                console.error(
                  `Failed to start rental execution:`,
                  startResponse.error
                );
                showError("Failed to start rental");
              }
            } else {
              console.error(`Container setup failed:`, containerResponse.error);
              showError("Failed to setup container");
              // Remove the processing marker on failure
              setActiveContainers((prev) => {
                const newMap = new Map(prev);
                newMap.delete(rental.id);
                return newMap;
              });
            }
          } catch (error) {
            console.error(
              `Failed to setup container for rental ${rental.id}:`,
              error
            );
            showError("Failed to setup container");
            // Remove the processing marker on error
            setActiveContainers((prev) => {
              const newMap = new Map(prev);
              newMap.delete(rental.id);
              return newMap;
            });
          }
        }
      }
    };

    handlePendingRentals();
  }, [rentals, currentMachineId, token, refreshRentals]);

  // Cleanup containers when rentals are stopped (only if not already being stopped manually)
  useEffect(() => {
    const handleStoppedRentals = async () => {
      const stoppedRentals = rentals.filter(
        (rental) =>
          (rental.status === "cancelled" || rental.status === "completed") &&
          activeContainers.has(rental.id) &&
          !stoppingRentals.has(rental.id) // Don't cleanup if already being stopped
      );

      for (const rental of stoppedRentals) {
        const containerInfo = activeContainers.get(rental.id);
        if (containerInfo && containerInfo.containerId !== "processing") {
          try {
            await apiService.cleanupRentalContainer(
              containerInfo.containerId,
              containerInfo.imageName
            );
            setActiveContainers((prev) => {
              const newMap = new Map(prev);
              newMap.delete(rental.id);
              return newMap;
            });
          } catch (error) {
            console.error(
              `Failed to cleanup container for rental ${rental.id}:`,
              error
            );
          }
        }
      }
    };

    handleStoppedRentals();
  }, [rentals, stoppingRentals]);

  // Remove stopping state when rental status changes to cancelled/completed
  // This prevents the brief "Active" flash when transitioning
  useEffect(() => {
    stoppingRentals.forEach((rentalId) => {
      const rental = rentals.find((r) => r.id === rentalId);
      if (rental && (rental.status === "cancelled" || rental.status === "completed")) {
        // Status has changed - safe to remove stopping state
        setStoppingRentals((prev) => {
          const newSet = new Set(prev);
          newSet.delete(rentalId);
          return newSet;
        });
      }
    });
  }, [rentals, stoppingRentals]);

  const value: RentalContextType = {
    rentals,
    isLoading,
    error,
    containerProgress,
    stoppingRentals,
    filters,
    setFilters,
    clearFilters,
    stopRental,
    refreshRentals,
    onRefresh,
    setOnRefresh,
    getFilteredCurrentRentals,
    getFilteredRentalHistory,
  };

  return (
    <RentalContext.Provider value={value}>{children}</RentalContext.Provider>
  );
};
