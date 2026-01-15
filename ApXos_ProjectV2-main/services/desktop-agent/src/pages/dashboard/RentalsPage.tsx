import React, { useState, useCallback } from "react";
import { useRental } from "../../contexts/RentalContext";
import { RentalWithDetails } from "../../types/rental.types";
import RentalCard from "../../components/ui/dashboardPages/rentalsPage/RentalCard";
import { useModal } from "../../contexts/ModalContext";
import {
  HardDrive,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Server,
  Clock,
  DollarSign,
  Activity,
  Users,
  Zap,
  RefreshCw,
  Calendar,
  History,
  TrendingUp,
} from "lucide-react";

const RentalsPage: React.FC = () => {
  const {
    rentals,
    isLoading,
    error,
    stopRental,
    getFilteredCurrentRentals,
    getFilteredRentalHistory,
    refreshRentals,
  } = useRental();

  // State for collapsible sections
  const [isCurrentRentalsExpanded, setIsCurrentRentalsExpanded] =
    useState(true);
  const [isRentalHistoryExpanded, setIsRentalHistoryExpanded] = useState(true);

  // State for modal
  const [selectedRental, setSelectedRental] =
    useState<RentalWithDetails | null>(null);
  const { openModal } = useModal();

  const handleStopRental = (rental: RentalWithDetails) => {
    setSelectedRental(rental);
    openModal({
      type: "stopRental",
      props: {
        rental: rental,
        onConfirm: handleConfirmStop,
      },
    });
  };

  const handleConfirmStop = async (rentalId: string) => {
    const success = await stopRental(rentalId);
    if (success) {
      setSelectedRental(null);
      return true;
    }
    return false;
  };

  const toggleCurrentRentals = useCallback(() => {
    setIsCurrentRentalsExpanded((prev) => !prev);
  }, []);

  const toggleRentalHistory = useCallback(() => {
    setIsRentalHistoryExpanded((prev) => !prev);
  }, []);

  // Get filtered rentals from context
  const currentRentals = getFilteredCurrentRentals();
  const rentalHistory = getFilteredRentalHistory();

  // Calculate statistics
  const totalEarnings = rentalHistory.reduce((acc, rental) => {
    if (rental.status === "completed") {
      return acc + (rental.total_cost || 0);
    }
    return acc;
  }, 0);

  const activeRentalsCount = currentRentals.length;
  const totalRentalsCount = currentRentals.length + rentalHistory.length;
  const completionRate = rentalHistory.length > 0 
    ? (rentalHistory.filter(r => r.status === "completed").length / rentalHistory.length * 100).toFixed(1)
    : "0.0";

  if (isLoading && rentals.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
        <div className="flex items-center justify-center min-h-[600px]">
          <div className="text-center">
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-xl opacity-30 animate-pulse" />
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-2xl">
                <Server className="w-10 h-10 text-white" />
              </div>
            </div>
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600 text-lg font-medium">Loading Rentals Dashboard...</p>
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
        
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        
        @keyframes card-appear {
          0% { opacity: 0; transform: translateY(20px) scale(0.95); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }

        .animate-card-appear {
          animation: card-appear 0.6s ease-out forwards;
          opacity: 0;
        }
      `}</style>

      <div className="max-w-8xl mx-auto space-y-10">
        {/* Enhanced Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-12 text-white shadow-2xl">
          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-8">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-3xl px-8 py-4 mb-6 border border-white/20 shadow-2xl">
                  <Server className="h-10 w-10 text-white animate-pulse" />
                  <h1 className="text-5xl font-black tracking-tight">
                    Rentals Dashboard
                  </h1>
                </div>
                <p className="text-blue-100 text-xl max-w-3xl leading-relaxed">
                  Monitor your active rentals, track earnings, and manage compute resource allocation
                </p>
              </div>
              
              <div className="flex gap-6">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    {activeRentalsCount}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Active Now
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    ${totalEarnings.toFixed(2)}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Total Earnings
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-6 mt-10">
              <button
                onClick={refreshRentals}
                className="group/refresh relative flex items-center gap-4 px-10 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/refresh:translate-x-full transition-transform duration-1000" />
                <RefreshCw className="h-6 w-6 group-hover/refresh:rotate-180 transition-transform duration-300 relative z-10" />
                <span className="relative z-10">Refresh Data</span>
              </button>
              <div className="text-blue-100 text-lg bg-white/10 backdrop-blur-md rounded-2xl px-6 py-3 border border-white/20">
                Total Rentals: {totalRentalsCount}
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Stats Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {[
            { 
              label: "Active Rentals", 
              value: activeRentalsCount,
              icon: Activity,
              gradient: "from-blue-500 to-blue-600",
              glow: "blue",
              subtitle: "Currently Running",
              size: "text-3xl"
            },
            { 
              label: "Total Earnings", 
              value: `$${totalEarnings.toFixed(2)}`,
              icon: DollarSign,
              gradient: "from-green-500 to-green-600",
              glow: "green",
              subtitle: "Lifetime Revenue",
              size: "text-2xl"
            },
            { 
              label: "Completion Rate", 
              value: `${completionRate}%`,
              icon: TrendingUp,
              gradient: "from-purple-500 to-purple-600",
              glow: "purple",
              subtitle: "Successful Rentals",
              size: "text-3xl"
            },
            { 
              label: "Rental History", 
              value: rentalHistory.length,
              icon: History,
              gradient: "from-red-500 to-red-600",
              glow: "red",
              subtitle: "Total Transactions",
              size: "text-3xl"
            },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="relative group/stat">
                <div className={`absolute -inset-2 bg-gradient-to-r ${stat.gradient} rounded-3xl opacity-20 blur-xl group-hover/stat:opacity-40 transition-opacity duration-500`} />
                <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
                  <div className="flex items-start justify-between mb-6">
                    <div className={`p-4 bg-gradient-to-br ${stat.gradient} rounded-2xl shadow-xl group-hover/stat:scale-110 transition-transform duration-300`}>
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
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
              <div className="p-8">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg shadow-red-500/30">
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
        <div className="relative group/section">
          <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 via-red-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover/section:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
            {/* Section Header */}
            <button
              onClick={toggleCurrentRentals}
              className="w-full px-8 py-6 flex items-center justify-between hover:bg-gray-50 transition-all duration-300 group/button"
            >
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-red-600 rounded-2xl shadow-lg shadow-blue-500/30 group-hover/button:scale-110 transition-transform duration-300">
                  <div className="text-white">
                    <Activity className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-left">
                  <h3 className="text-xl font-bold text-gray-900">
                    Current Rentals
                  </h3>
                  <p className="text-gray-500 mt-1">
                    Machines currently being rented by users
                  </p>
                </div>
                <span className="px-3 py-1 text-sm font-bold bg-gradient-to-r from-blue-500 to-red-600 text-white rounded-full shadow-lg">
                  {currentRentals.length}
                </span>
              </div>
              <div className="p-2">
                {isCurrentRentalsExpanded ? (
                  <ChevronUp className="w-6 h-6 text-blue-600 group-hover/button:rotate-180 transition-all duration-300" />
                ) : (
                  <ChevronDown className="w-6 h-6 text-blue-600 group-hover/button:rotate-90 transition-all duration-300" />
                )}
              </div>
            </button>
            
            {/* Section Content */}
            {isCurrentRentalsExpanded && (
              <div className="px-8 pb-8 border-t border-gray-200 pt-6">
                {currentRentals.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="relative inline-block mb-6">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-xl opacity-30 animate-pulse" />
                      <div className="relative w-20 h-20 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-2xl">
                        <HardDrive className="w-10 h-10 text-white" />
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">
                      No Current Rentals
                    </h3>
                    <p className="text-gray-600 text-lg max-w-md mx-auto leading-relaxed">
                      Your machines will appear here when they are rented by users
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {currentRentals.map((rental: RentalWithDetails, index) => (
                      <div 
                        key={rental.id}
                        className="animate-card-appear"
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <RentalCard
                          rental={rental}
                          onStopRental={handleStopRental}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Rental History Section */}
        <div className="relative group/section">
          <div className="absolute -inset-2 bg-gradient-to-r from-purple-400 via-red-500 to-purple-600 rounded-3xl opacity-20 blur-xl group-hover/section:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
            {/* Section Header */}
            <button
              onClick={toggleRentalHistory}
              className="w-full px-8 py-6 flex items-center justify-between hover:bg-gray-50 transition-all duration-300 group/button"
            >
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-red-600 rounded-2xl shadow-lg shadow-purple-500/30 group-hover/button:scale-110 transition-transform duration-300">
                  <div className="text-white">
                    <History className="w-5 h-5" />
                  </div>
                </div>
                <div className="text-left">
                  <h3 className="text-xl font-bold text-gray-900">
                    Rental History
                  </h3>
                  <p className="text-gray-500 mt-1">
                    Completed and cancelled rental transactions
                  </p>
                </div>
                <span className="px-3 py-1 text-sm font-bold bg-gradient-to-r from-purple-500 to-red-600 text-white rounded-full shadow-lg">
                  {rentalHistory.length}
                </span>
              </div>
              <div className="p-2">
                {isRentalHistoryExpanded ? (
                  <ChevronUp className="w-6 h-6 text-purple-600 group-hover/button:rotate-180 transition-all duration-300" />
                ) : (
                  <ChevronDown className="w-6 h-6 text-purple-600 group-hover/button:rotate-90 transition-all duration-300" />
                )}
              </div>
            </button>
            
            {/* Section Content */}
            {isRentalHistoryExpanded && (
              <div className="px-8 pb-8 border-t border-gray-200 pt-6">
                {rentalHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="relative inline-block mb-6">
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-500 to-red-600 rounded-full blur-xl opacity-30 animate-pulse" />
                      <div className="relative w-20 h-20 bg-gradient-to-br from-purple-500 via-red-500 to-purple-600 rounded-full flex items-center justify-center shadow-2xl">
                        <AlertCircle className="w-10 h-10 text-white" />
                      </div>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-3">
                      No Rental History
                    </h3>
                    <p className="text-gray-600 text-lg max-w-md mx-auto leading-relaxed">
                      Your completed and cancelled rentals will appear here
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {rentalHistory.map((rental: RentalWithDetails, index) => (
                      <div 
                        key={rental.id}
                        className="animate-card-appear"
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <RentalCard
                          rental={rental}
                          onStopRental={handleStopRental}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RentalsPage;