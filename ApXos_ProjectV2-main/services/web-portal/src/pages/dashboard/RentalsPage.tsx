import React, { useState, useCallback, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useRental } from "../../contexts/RentalContext";
import { useModal } from "../../contexts/ModalContext";
import { RentalWithDetails } from "../../types/rental.types";
import RentalCard from "../../components/ui/dashboardPages/rentalsPage/RentalCard";
import {
  RefreshCw,
  Plus,
  HardDrive,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Server,
  History,
  Zap,
  Clock,
  Activity,
  Play,
  Database,
  Cpu,
  BarChart3,
} from "lucide-react";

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

// Animated Counter
const AnimatedCounter: React.FC<{ value: number | string; duration?: number }> = ({ value, duration = 2000 }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const end = typeof value === 'string' ? parseInt(value) : value;
    if (isNaN(end)) return;
    
    let startTime: number | undefined;
    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value, duration]);

  return <span>{count}</span>;
};

const RentalsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    rentals,
    isLoading,
    error,
    stopRental,
    getFilteredCurrentRentals,
    getFilteredRentalHistory,
  } = useRental();
  const { openModal } = useModal();

  // State for collapsible sections
  const [isCurrentRentalsExpanded, setIsCurrentRentalsExpanded] = useState(true);
  const [isRentalHistoryExpanded, setIsRentalHistoryExpanded] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Get filtered rentals from context
  const currentRentals = getFilteredCurrentRentals();
  const rentalHistory = getFilteredRentalHistory();

  const handleStopRental = (rental: RentalWithDetails) => {
    openModal({
      type: "stopRental",
      props: {
        rental,
        onConfirm: async (rentalId: string) => {
          const success = await stopRental(rentalId);
          if (success) {
            console.log("Rental stopped successfully");
            return true;
          } else {
            console.error("Failed to stop rental");
            return false;
          }
        },
      },
    });
  };

  const toggleCurrentRentals = useCallback(() => {
    setIsCurrentRentalsExpanded((prev) => !prev);
  }, []);

  const toggleRentalHistory = useCallback(() => {
    setIsRentalHistoryExpanded((prev) => !prev);
  }, []);

  const handleBrowseMachines = () => {
    navigate("/dashboard/search");
  };

  const handleRefreshData = () => {
    setIsRefreshing(true);
    // Simulate refresh
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  // Calculate stats
  const totalRuntime = useMemo(() => {
    return rentalHistory.reduce((total: number, rental: { started_at: string | number | Date; ended_at: string | number | Date; }) => {
      if (rental.started_at && rental.ended_at) {
        const start = new Date(rental.started_at);
        const end = new Date(rental.ended_at);
        return total + (end.getTime() - start.getTime());
      }
      return total;
    }, 0);
  }, [rentalHistory]);

  const successRate = useMemo(() => {
    const completed = rentalHistory.filter((r: { status: string; }) => r.status === "completed").length;
    const total = rentalHistory.length;
    return total > 0 ? (completed / total) * 100 : 0;
  }, [rentalHistory]);

  const formatTotalRuntime = (ms: number) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    const remainingHours = hours % 24;
    if (days > 0) return `${days}d ${remainingHours}h`;
    return `${hours}h`;
  };

  if (isLoading && rentals.length === 0) {
    return (
      <div className="min-h-screen bg-white from-blue-50/30 via-white to-red-50/20 p-6">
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
          
          @keyframes pulse-slow {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.7; }
          }
          
          .animate-pulse-slow {
            animation: pulse-slow 3s ease-in-out infinite;
          }
        `}</style>
        
        <div className="max-w-7xl mx-auto space-y-8">
          {/* Loading Header */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-10 text-white shadow-2xl">
            {/* Animated particles */}
            {[...Array(8)].map((_, i) => (
              <Particle
                key={i}
                delay={i * 0.3}
                duration={8 + Math.random() * 4}
                size={`${10 + Math.random() * 30}px`}
              />
            ))}
            
            <div className="relative z-10">
              <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-md rounded-2xl px-6 py-3 mb-4 border border-white/20 shadow-xl">
                <Server className="h-8 w-8 text-white animate-pulse" />
                <h1 className="text-4xl font-black tracking-tight">
                  Server Rentals
                </h1>
              </div>
              <p className="text-blue-100 text-lg max-w-2xl leading-relaxed">
                Loading your server rentals and rental history...
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center h-64">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-red-600 rounded-3xl opacity-20 blur-xl" />
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-12 flex items-center gap-4">
                <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
                <span className="text-lg font-medium text-gray-900">Loading rentals...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50/30 via-white to-red-50/20 p-6">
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
        
        @keyframes pulse-slow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        
        .animate-shimmer {
          animation: shimmer 3s infinite;
        }
        
        .animate-pulse-slow {
          animation: pulse-slow 3s ease-in-out infinite;
        }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Enhanced Animated Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-10 text-white shadow-2xl">
          {/* Animated particles */}
          {[...Array(15)].map((_, i) => (
            <Particle
              key={i}
              delay={i * 0.3}
              duration={8 + Math.random() * 4}
              size={`${10 + Math.random() * 30}px`}
            />
          ))}
          
          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-6">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-md rounded-2xl px-6 py-3 mb-4 border border-white/20 shadow-xl">
                  <Server className="h-8 w-8 text-white animate-pulse" />
                  <h1 className="text-4xl font-black tracking-tight">
                    Server Rentals
                  </h1>
                </div>
                <p className="text-blue-100 text-lg max-w-2xl leading-relaxed">
                  Monitor your current server rentals and explore complete rental history with detailed analytics
                </p>
              </div>
              
              <div className="flex gap-4">
                <div className="bg-white/10 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/20 text-center shadow-xl hover:scale-105 transition-transform duration-300">
                  <div className="text-3xl font-black mb-1">
                    <AnimatedCounter value={currentRentals.length} />
                  </div>
                  <div className="text-xs text-blue-200 font-semibold uppercase tracking-wider">
                    Active Now
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/20 text-center shadow-xl hover:scale-105 transition-transform duration-300">
                  <div className="text-3xl font-black mb-1">
                    <AnimatedCounter value={rentalHistory.length} />
                  </div>
                  <div className="text-xs text-blue-200 font-semibold uppercase tracking-wider">
                    Total History
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-48 translate-x-48 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full translate-y-40 -translate-x-40 blur-3xl" />
        </div>

        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { 
              label: "Active Rentals", 
              value: currentRentals.length,
              icon: Server,
              gradient: "from-red-500 to-red-600",
              glow: "red",
              subtitle: "Running Now"
            },
            { 
              label: "Total Runtime", 
              value: formatTotalRuntime(totalRuntime),
              icon: Clock,
              gradient: "from-blue-500 to-blue-600",
              glow: "blue",
              subtitle: "All Rentals"
            },
            { 
              label: "History Items", 
              value: rentalHistory.length,
              icon: History,
              gradient: "from-blue-500 to-red-600",
              glow: "blue",
              subtitle: "Completed"
            },
            { 
              label: "Success Rate", 
              value: `${successRate.toFixed(1)}%`,
              icon: Zap,
              gradient: "from-green-500 to-green-600",
              glow: "green",
              subtitle: "Overall"
            },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="relative group/stat">
                <div className={`absolute -inset-1 bg-gradient-to-r ${stat.gradient} rounded-2xl opacity-20 blur-xl group-hover/stat:opacity-40 transition-opacity duration-500`} />
                <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 p-6 hover:shadow-2xl transition-all duration-300">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 bg-gradient-to-br ${stat.gradient} rounded-xl shadow-lg shadow-${stat.glow}-500/30 group-hover/stat:scale-110 transition-transform duration-300`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="text-right">
                      <div className={`text-2xl font-black bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                        {stat.value}
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{stat.subtitle}</p>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-gray-600 uppercase tracking-wider">
                    {stat.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Header Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefreshData}
              disabled={isRefreshing}
              className="relative group/refresh flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-medium shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/50 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/refresh:translate-x-full transition-transform duration-1000" />
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="relative">Refresh</span>
            </button>
            <button
              onClick={handleBrowseMachines}
              className="relative group/browse flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-medium shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/50 hover:scale-105 transition-all duration-300"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/browse:translate-x-full transition-transform duration-1000" />
              <Plus className="w-4 h-4" />
              <span className="relative">Rent Machine</span>
            </button>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-red-400 to-red-600 rounded-3xl opacity-20 blur-xl" />
            <div className="relative bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-300 rounded-3xl p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/30">
                  <AlertCircle className="w-6 h-6 text-white" />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-red-900 text-lg">Error Loading Rentals</h4>
                  <p className="text-red-700 text-sm mt-1">{error}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Current Rentals Section */}
        <div className="relative group">
          {/* Glow effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 via-red-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
            {/* Section Header */}
            <div 
              onClick={toggleCurrentRentals}
              className="relative cursor-pointer bg-gradient-to-r from-blue-50 via-red-50/30 to-blue-50/30 px-8 py-6 border-b border-gray-200 overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
              
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <div className="p-3 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-2xl shadow-xl shadow-blue-500/30 group-hover:scale-110 transition-transform duration-300">
                      <Server className="h-6 w-6 text-white" />
                    </div>
                    {currentRentals.length > 0 && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full border-2 border-white animate-pulse" />
                    )}
                  </div>
                  <div>
                    <h2 className="text-2xl font-black bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 bg-clip-text text-transparent">
                      Current Server Rentals
                    </h2>
                    <p className="text-gray-600 text-sm font-medium">
                      Active and pending server rentals with real-time status
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="bg-gradient-to-r from-blue-500 to-red-600 px-5 py-2 rounded-full shadow-lg">
                    <span className="text-white text-sm font-bold">
                      {currentRentals.length} Running
                    </span>
                  </div>
                  <div className="p-2 rounded-xl hover:bg-blue-50 transition-colors">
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
              className={`transition-all duration-500 ease-out ${
                isCurrentRentalsExpanded
                  ? "max-h-[5000px] opacity-100"
                  : "max-h-0 opacity-0"
              } overflow-hidden`}
            >
              <div className="p-8">
                {currentRentals.length === 0 ? (
                  <div className="relative group/empty">
                    <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-10 blur-xl group-hover/empty:opacity-20 transition-opacity duration-500" />
                    <div className="relative bg-gradient-to-br from-gray-50 via-blue-50/50 to-red-50/30 border-2 border-gray-200 rounded-3xl p-12 text-center">
                      <div className="relative inline-block mb-6">
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-xl opacity-30 animate-pulse" />
                        <div className="relative w-20 h-20 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-2xl">
                          <Server className="h-10 w-10 text-white" />
                        </div>
                      </div>
                      <div className="text-gray-900 text-xl font-black mb-3">
                        No Active Server Rentals
                      </div>
                      <p className="text-gray-600 text-sm mb-8 max-w-md mx-auto leading-relaxed">
                        You don't have any active server rentals. Start by browsing
                        the marketplace to rent available servers.
                      </p>
                      <button
                        onClick={handleBrowseMachines}
                        className="relative group/btn inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden"
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                        <Play className="h-5 w-5 relative z-10" />
                        <span className="relative z-10">Rent a Server</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {currentRentals.map((rental: RentalWithDetails) => (
                      <div key={rental.id} className="animate-fadeIn">
                        <RentalCard
                          rental={rental}
                          onStopRental={handleStopRental}
                        />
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
          {/* Glow effect */}
          <div className="absolute -inset-1 bg-gradient-to-r from-red-400 via-blue-500 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
            {/* Section Header */}
            <div 
              onClick={toggleRentalHistory}
              className="relative cursor-pointer bg-gradient-to-r from-red-50 via-blue-50/30 to-red-50/30 px-8 py-6 border-b border-gray-200 overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
              
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-gradient-to-br from-red-500 via-blue-500 to-red-600 rounded-2xl shadow-xl shadow-red-500/30 group-hover:scale-110 transition-transform duration-300">
                    <History className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black bg-gradient-to-r from-red-600 via-blue-600 to-red-700 bg-clip-text text-transparent">
                      Server Rental History
                    </h2>
                    <p className="text-gray-600 text-sm font-medium">
                      Complete history of all your server rentals with performance metrics
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {rentalHistory.length > 0 && (
                    <div className="bg-gradient-to-r from-red-500 to-blue-600 px-5 py-2 rounded-full shadow-lg">
                      <span className="text-white text-sm font-bold">
                        {rentalHistory.length} Total Rentals
                      </span>
                    </div>
                  )}
                  <div className="p-2 rounded-xl hover:bg-red-50 transition-colors">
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
              className={`transition-all duration-500 ease-out ${
                isRentalHistoryExpanded
                  ? "max-h-[5000px] opacity-100"
                  : "max-h-0 opacity-0"
              } overflow-hidden`}
            >
              <div className="p-8">
                {rentalHistory.length === 0 ? (
                  <div className="relative group/empty">
                    <div className="absolute -inset-1 bg-gradient-to-r from-red-400 to-blue-500 rounded-3xl opacity-10 blur-xl group-hover/empty:opacity-20 transition-opacity duration-500" />
                    <div className="relative bg-gradient-to-br from-gray-50 via-red-50/50 to-blue-50/30 border-2 border-gray-200 rounded-3xl p-12 text-center">
                      <div className="relative inline-block mb-6">
                        <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-blue-600 rounded-full blur-xl opacity-30 animate-pulse" />
                        <div className="relative w-20 h-20 bg-gradient-to-br from-red-500 via-blue-500 to-red-600 rounded-full flex items-center justify-center shadow-2xl">
                          <Database className="h-10 w-10 text-white" />
                        </div>
                      </div>
                      <div className="text-gray-900 text-xl font-black mb-3">
                        No Rental History Yet
                      </div>
                      <p className="text-gray-600 text-sm max-w-sm mx-auto leading-relaxed">
                        Your server rental history will appear here once you start renting servers.
                        Complete your first rental to see analytics and performance metrics.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {rentalHistory.map((rental: RentalWithDetails) => (
                      <div key={rental.id} className="animate-fadeIn">
                        <RentalCard
                          rental={rental}
                          onStopRental={handleStopRental}
                        />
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

export default RentalsPage;