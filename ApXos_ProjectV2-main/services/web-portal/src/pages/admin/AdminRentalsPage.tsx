import React, { useState, useEffect, useCallback } from "react";
import {
  AlertCircle,
  BarChart3,
  Users,
  DollarSign,
  Clock,
  HardDrive,
  ChevronDown,
  ChevronUp,
  Server,
  Activity,
  Zap,
  Cpu,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useModal } from "../../contexts/ModalContext";
import { useNotification } from "../../contexts/NotificationContext";
import { useWebSocket } from "../../hooks/useWebSocket";
import { useAdminRental } from "../../contexts/AdminRentalContext";
import { apiService } from "../../services/api";
import AdminRentalCard from "../../components/ui/adminDashboardPages/rentalsPage/AdminRentalCard";
import { RentalWithDetails } from "../../types/rental.types";

// Particle component for header background
const Particle: React.FC<{ delay: number; duration: number; size: string }> = ({ delay, duration, size }) => (
  <div
    className="absolute rounded-full opacity-20"
    style={{
      width: size,
      height: size,
      background: "radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 70%)",
      animation: `float ${duration}s ease-in-out ${delay}s infinite`,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
    }}
  />
);

const AdminRentalsPage: React.FC = () => {
  const { token } = useAuth();
  const { openModal } = useModal();
  const { showSuccess, showError } = useNotification();
  const {
    rentals,
    setRentals,
    getFilteredCurrentRentals,
    getFilteredRentalHistory,
  } = useAdminRental();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for collapsible sections
  const [isCurrentRentalsExpanded, setIsCurrentRentalsExpanded] =
    useState(true);
  const [isRentalHistoryExpanded, setIsRentalHistoryExpanded] = useState(true);

  const loadRentals = useCallback(async () => {
    if (!token) return;

    try {
      setIsLoading(true);
      setError(null);
      const response = await apiService.getAllRentals(token);

      if (response.success && response.data) {
        console.log("AdminRentalsPage: Loaded rentals:", response.data);
        setRentals(response.data);
      } else {
        console.error(
          "AdminRentalsPage: Failed to load rentals:",
          response.message
        );
        setError(response.message || "Failed to load rentals");
      }
    } catch (error) {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadRentals();
  }, [loadRentals]);

  // WebSocket message handler for real-time rental updates
  const handleWebSocketMessage = useCallback(
    (message: any) => {
      console.log("AdminRentalsPage received WebSocket message:", message);

      if (
        message.type === "rental_created" ||
        message.type === "rental_started" ||
        message.type === "rental_stopped" ||
        message.type === "rental_updated" ||
        message.type === "rental_cancelled"
      ) {
        console.log(
          `Rental ${message.type} event received, refreshing rentals`
        );
        // Force refresh rentals immediately
        loadRentals();
      }
    },
    [loadRentals]
  );

  // Set up WebSocket listener
  useWebSocket(handleWebSocketMessage);

  const handleStopRental = (rental: RentalWithDetails) => {
    openModal({
      type: "stopRental",
      props: {
        rental,
        onConfirm: async (rentalId: string) => {
          try {
            const response = await apiService.stopRentalAsAdmin(
              rentalId,
              token!
            );
            if (response.success) {
              showSuccess("Rental stopped successfully!");
              // Refresh rentals after stopping
              loadRentals();
              return true;
            } else {
              console.error("Failed to stop rental:", response.message);
              showError("Failed to stop rental");
              return false;
            }
          } catch (error) {
            console.error("Error stopping rental:", error);
            showError("Failed to stop rental");
            return false;
          }
        },
      },
    });
  };

  // Toggle functions for collapsible sections
  const toggleCurrentRentals = useCallback(() => {
    setIsCurrentRentalsExpanded((prev) => !prev);
  }, []);

  const toggleRentalHistory = useCallback(() => {
    setIsRentalHistoryExpanded((prev) => !prev);
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDuration = (hours: number) => {
    if (hours < 1) {
      const minutes = Math.round(hours * 60);
      return `${minutes}m`;
    } else if (hours < 24) {
      const totalHours = Math.floor(hours);
      const minutes = Math.round((hours - totalHours) * 60);
      return minutes > 0 ? `${totalHours}h ${minutes}m` : `${totalHours}h`;
    } else {
      const days = Math.floor(hours / 24);
      const remainingHours = Math.floor(hours % 24);
      return `${days}d ${remainingHours}h`;
    }
  };

  // Filter rentals using context filters
  const currentRentals = getFilteredCurrentRentals(rentals);
  const rentalHistory = getFilteredRentalHistory(rentals);

  // Helper function to calculate active duration (only time when rental was actually running)
  const calculateActiveDuration = (rental: RentalWithDetails): number => {
    // Only calculate duration if rental was started
    if (!rental.started_at) {
      return 0; // Pending rentals have no active duration
    }

    const startTime = new Date(rental.started_at);
    const endTime = rental.ended_at ? new Date(rental.ended_at) : new Date();
    const diffMs = endTime.getTime() - startTime.getTime();

    // Return duration in hours, minimum 0
    return Math.max(0, diffMs / (1000 * 60 * 60));
  };

  // Calculate statistics
  const totalRentals = rentals.length;
  const totalRevenue = rentals.reduce((sum, rental) => {
    const activeDuration = calculateActiveDuration(rental);
    const hourlyRate = rental.pricing_hourly || 0;
    return sum + activeDuration * hourlyRate;
  }, 0);
  const avgDuration =
    totalRentals > 0
      ? rentals.reduce(
          (sum, rental) => sum + calculateActiveDuration(rental),
          0
        ) / totalRentals
      : 0;

  if (isLoading && rentals.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
        <div className="flex items-center justify-center min-h-[600px]">
          <div className="text-center">
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-xl opacity-30" />
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center">
                <Server className="w-10 h-10 text-white" />
              </div>
            </div>
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600 text-lg font-medium">Loading Rental Management...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(20px, -20px) rotate(90deg); }
          50% { transform: translate(-20px, 20px) rotate(180deg); }
          75% { transform: translate(20px, 20px) rotate(270deg); }
        }
      `}</style>

      <div className="max-w-8xl mx-auto space-y-10">
        {/* Enhanced Header with Particle Animation */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-12 text-white">
          {/* Animated particles */}
          {[...Array(15)].map((_, i) => (
            <Particle
              key={i}
              delay={i * 0.2}
              duration={8 + Math.random() * 4}
              size={`${10 + Math.random() * 30}px`}
            />
          ))}
          
          {/* Floating decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-48 translate-x-48 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full translate-y-40 -translate-x-40 blur-3xl" />
          <div className="absolute top-1/2 left-1/4 w-64 h-64 bg-gradient-to-r from-blue-400/10 to-red-400/10 rounded-full blur-2xl" />
          
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-8">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-3xl px-8 py-4 mb-6 border border-white/20">
                  <Server className="h-10 w-10 text-white" />
                  <h1 className="text-5xl font-black tracking-tight">
                    Rental Management
                  </h1>
                </div>
                <p className="text-blue-100 text-xl max-w-3xl leading-relaxed">
                  Monitor and manage all rental activities across the platform in real-time
                </p>
              </div>
              
              <div className="flex gap-6">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center hover:scale-105 transition-all duration-300">
                  <div className="text-4xl font-black mb-2">
                    {currentRentals.length}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Active Now
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center hover:scale-105 transition-all duration-300">
                  <div className="text-4xl font-black mb-2">
                    {totalRentals}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Total Rentals
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Stats Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {[
            { 
              label: "Total Rentals", 
              value: totalRentals,
              icon: BarChart3,
              gradient: "from-blue-500 to-blue-600",
              subtitle: "All Time Rentals",
              size: "text-3xl"
            },
            { 
              label: "Active Rentals", 
              value: currentRentals.length,
              icon: Activity,
              gradient: "from-green-500 to-green-600",
              subtitle: "Currently Running",
              size: "text-3xl"
            },
            { 
              label: "Total Revenue", 
              value: formatCurrency(totalRevenue),
              icon: DollarSign,
              gradient: "from-red-500 to-red-600",
              subtitle: "All Time Earnings",
              size: "text-2xl"
            },
            { 
              label: "Avg Duration", 
              value: formatDuration(avgDuration),
              icon: Clock,
              gradient: "from-purple-500 to-purple-600",
              subtitle: "Average Rental Time",
              size: "text-2xl"
            },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="relative group/stat">
                <div className={`absolute -inset-2 bg-gradient-to-r ${stat.gradient} rounded-3xl opacity-20 blur-xl group-hover/stat:opacity-40 transition-opacity duration-500`} />
                <div className="relative bg-white rounded-3xl border border-gray-200 p-8 group-hover/stat:scale-[1.02] transition-all duration-300">
                  <div className="flex items-start justify-between mb-6">
                    <div className={`p-4 bg-gradient-to-br ${stat.gradient} rounded-2xl group-hover/stat:scale-110 transition-transform duration-300`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                    <div className="text-right">
                      <div className={`${stat.size} font-black bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                        {stat.value}
                      </div>
                      <p className="text-lg text-gray-500 mt-2">{stat.subtitle}</p>
                    </div>
                  </div>
                  <div className="text-lg font-bold text-gray-600 uppercase tracking-wider">
                    {stat.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Error State */}
        {error && (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-red-400 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl border border-gray-200 overflow-hidden">
              <div className="p-8">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl">
                      <AlertCircle className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-red-600 mb-2">
                      Error Loading Rentals
                    </h4>
                    <p className="text-red-500">{error}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Current Rentals Section */}
        <div className="relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl border border-gray-200 overflow-hidden">
            {/* Section Header */}
            <div
              onClick={toggleCurrentRentals}
              className="cursor-pointer px-8 py-6 border-b border-gray-200 hover:bg-gray-50/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                    <Activity className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      Current Rentals
                    </h2>
                    <p className="text-gray-600 text-sm">
                      Active and pending rentals across the platform
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full font-medium">
                    {currentRentals.length} listings
                  </span>
                  <div className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                    {isCurrentRentalsExpanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-600" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section Content - Collapsible */}
            <div
              className={`transition-all duration-300 ease-in-out ${
                isCurrentRentalsExpanded
                  ? "max-h-[5000px] opacity-100"
                  : "max-h-0 opacity-0"
              } overflow-hidden`}
            >
              <div className="p-8">
                {currentRentals.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="relative inline-block mb-8">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-2xl opacity-30" />
                      <div className="relative w-24 h-24 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center">
                        <HardDrive className="h-12 w-12 text-white" />
                      </div>
                    </div>
                    <div className="text-gray-900 text-2xl font-black mb-4">
                      No Current Rentals
                    </div>
                    <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                      There are currently no active or pending rentals on the platform
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {currentRentals.map((rental) => (
                      <div key={rental.id} className="relative group/card">
                        <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover/card:opacity-30 transition-opacity duration-500" />
                        <div className="relative bg-white rounded-3xl border border-gray-200 p-6 group-hover/card:scale-[1.02] transition-all duration-300">
                          <AdminRentalCard
                            rental={rental}
                            onStopRental={handleStopRental}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Rental History Section */}
        <div className="relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl border border-gray-200 overflow-hidden">
            {/* Section Header */}
            <div
              onClick={toggleRentalHistory}
              className="cursor-pointer px-8 py-6 border-b border-gray-200 hover:bg-gray-50/50 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      Rental History
                    </h2>
                    <p className="text-gray-600 text-sm">
                      Completed and cancelled rental records
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full font-medium">
                    {rentalHistory.length} listings
                  </span>
                  <div className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                    {isRentalHistoryExpanded ? (
                      <ChevronUp className="w-5 h-5 text-gray-600" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-600" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section Content - Collapsible */}
            <div
              className={`transition-all duration-300 ease-in-out ${
                isRentalHistoryExpanded
                  ? "max-h-[5000px] opacity-100"
                  : "max-h-0 opacity-0"
              } overflow-hidden`}
            >
              <div className="p-8">
                {rentalHistory.length === 0 ? (
                  <div className="text-center py-16">
                    <div className="relative inline-block mb-8">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-2xl opacity-30" />
                      <div className="relative w-24 h-24 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center">
                        <HardDrive className="h-12 w-12 text-white" />
                      </div>
                    </div>
                    <div className="text-gray-900 text-2xl font-black mb-4">
                      No Rental History
                    </div>
                    <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                      No completed or cancelled rentals yet
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {rentalHistory.map((rental) => (
                      <div key={rental.id} className="relative group/card">
                        <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover/card:opacity-30 transition-opacity duration-500" />
                        <div className="relative bg-white rounded-3xl border border-gray-200 p-6 group-hover/card:scale-[1.02] transition-all duration-300">
                          <AdminRentalCard
                            rental={rental}
                            onStopRental={handleStopRental}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminRentalsPage;