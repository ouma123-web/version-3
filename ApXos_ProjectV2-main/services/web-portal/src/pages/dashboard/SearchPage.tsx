import React, { useState, useEffect, useMemo } from "react";
import SearchPageLoading from "../../components/ui/dashboardPages/searchPage/SearchPageLoading";
import ProviderMachineRow from "../../components/ui/dashboardPages/searchPage/ProviderMachineRow";
import { useModal } from "../../contexts/ModalContext";
import { useSearch } from "../../contexts/SearchContext";
import { ProviderMachine } from "../../types/provider-machine.types";
import { apiService } from "../../services/api";
import { useWebSocket } from "../../hooks/useWebSocket";
import {
  MachineRegisteredData,
  MachineUnregisteredData,
  MachineAvailabilityChangedData,
} from "../../services/websocket";
import { Server, RefreshCw, AlertCircle, Zap, Cpu, Gpu, MapPin, DollarSign, Activity, Filter, Search as SearchIcon } from 'lucide-react';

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

// Animated Counter Component
const AnimatedCounter: React.FC<{ value: number; duration?: number }> = ({ value, duration = 1500 }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number | undefined;
    const animate = (currentTime: number) => {
      if (!startTime) startTime = currentTime;
      const progress = Math.min((currentTime - startTime) / duration, 1);
      setCount(Math.floor(progress * value));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value, duration]);

  return <span>{count}</span>;
};

const SearchPage: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [machines, setMachines] = useState<ProviderMachine[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { openModal } = useModal();
  const { filters } = useSearch();

  // WebSocket connection for real-time updates
  useWebSocket((message) => {
    switch (message.type) {
      case "machine_registered":
        // Add new machine to the top of the list
        setMachines((prevMachines) => {
          const newMachine = message.data as MachineRegisteredData;
          // Check if machine already exists to avoid duplicates
          const exists = prevMachines.some((m) => m.id === newMachine.id);
          if (!exists) {
            // Add new machine at the top and sort by creation date (newest first)
            const updatedMachines = [
              {
                ...newMachine,
                location_district: newMachine.location_display || "Unknown",
                location_timezone: "UTC",
                last_heartbeat: new Date().toISOString(),
              } as ProviderMachine,
              ...prevMachines,
            ];
            return updatedMachines.sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );
          }
          return prevMachines;
        });
        break;

      case "machine_unregistered":
        // Remove machine from the list
        setMachines((prevMachines) => {
          const data = message.data as MachineUnregisteredData;
          return prevMachines.filter((m) => m.id !== data.machine_id);
        });
        break;

      case "machine_updated":
        // Update existing machine in the list or add/remove based on availability
        setMachines((prevMachines) => {
          const updatedMachine = message.data as ProviderMachine;
          const existingIndex = prevMachines.findIndex(
            (m) => m.id === updatedMachine.id
          );

          if (existingIndex !== -1) {
            // Machine exists - update or remove based on availability
            if (updatedMachine.is_available) {
              // Machine is available - update it
              const updatedMachines = [...prevMachines];
              updatedMachines[existingIndex] = updatedMachine;
              return updatedMachines;
            } else {
              // Machine is unavailable - remove it from marketplace
              return prevMachines.filter((m) => m.id !== updatedMachine.id);
            }
          } else {
            // Machine doesn't exist - only add if it's available
            if (updatedMachine.is_available) {
              return [updatedMachine, ...prevMachines].sort(
                (a, b) =>
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime()
              );
            }
            // If machine is unavailable and doesn't exist, don't add it
            return prevMachines;
          }
        });
        break;

      case "machine_availability_changed":
        // Machine became unavailable - remove it from marketplace
        setMachines((prevMachines) => {
          const data = message.data as MachineAvailabilityChangedData;
          return prevMachines.filter((m) => m.id !== data.id);
        });
        break;

      default:
      // Unknown message type, ignore
    }
  });

  // Fetch real machines from backend
  useEffect(() => {
    const fetchMachines = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await apiService.getAvailableMachines();

        if (response.success && response.data) {
          // Sort machines by creation date (newest first)
          const sortedMachines = response.data.machines.sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          );
          setMachines(sortedMachines);
        } else {
          setError(response.error || "Failed to fetch machines");
        }
      } catch (err) {
        setError("Network error occurred");
      } finally {
        setIsLoading(false);
      }
    };

    fetchMachines();
  }, []);

  // Filter and sort machines based on current filters
  const filteredMachines = useMemo(() => {
    let filtered = [...machines];

    // Search filter
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (machine) =>
          machine.provider_username.toLowerCase().includes(searchLower) ||
          machine.gpu.toLowerCase().includes(searchLower) ||
          machine.cpu_type.toLowerCase().includes(searchLower)
      );
    }

    // Pricing filter
    if (filters.pricing !== "all") {
      filtered = filtered.filter((machine) => {
        const price = machine.pricing_hourly;
        switch (filters.pricing) {
          case "low":
            return price >= 0 && price <= 0.5;
          case "medium":
            return price > 0.5 && price <= 1.0;
          case "high":
            return price > 1.0;
          default:
            return true;
        }
      });
    }

    // Location filter (continent-based)
    if (filters.location !== "all") {
      const continentMap: { [key: string]: string[] } = {
        "north-america": ["US", "CA", "MX"],
        europe: [
          "GB",
          "DE",
          "FR",
          "IT",
          "ES",
          "NL",
          "SE",
          "NO",
          "DK",
          "FI",
          "PL",
          "CZ",
          "HU",
          "RO",
          "BG",
          "HR",
          "SI",
          "SK",
          "LT",
          "LV",
          "EE",
          "IE",
          "PT",
          "GR",
          "AT",
          "BE",
          "CH",
          "LU",
          "IS",
          "MT",
          "CY",
        ],
        asia: [
          "CN",
          "JP",
          "KR",
          "IN",
          "SG",
          "HK",
          "TW",
          "TH",
          "MY",
          "ID",
          "PH",
          "VN",
          "BD",
          "PK",
          "LK",
          "MM",
          "KH",
          "LA",
          "MN",
          "NP",
          "BT",
          "MV",
        ],
        africa: [
          "ZA",
          "NG",
          "EG",
          "KE",
          "MA",
          "TN",
          "DZ",
          "GH",
          "ET",
          "UG",
          "TZ",
          "ZW",
          "BW",
          "NA",
          "ZM",
          "MW",
          "MG",
          "SN",
          "CI",
          "CM",
          "AO",
          "MZ",
          "BF",
          "ML",
          "NE",
          "TD",
          "SD",
          "SS",
          "ER",
          "DJ",
          "SO",
          "RW",
          "BI",
          "SL",
          "LR",
          "GM",
          "GW",
          "GN",
          "MR",
          "CV",
          "ST",
          "GQ",
          "GA",
          "CG",
          "CD",
          "CF",
          "TD",
        ],
        "south-america": [
          "BR",
          "AR",
          "CL",
          "CO",
          "PE",
          "VE",
          "EC",
          "BO",
          "PY",
          "UY",
          "GY",
          "SR",
          "GF",
        ],
        oceania: [
          "AU",
          "NZ",
          "FJ",
          "PG",
          "NC",
          "VU",
          "SB",
          "WS",
          "KI",
          "TO",
          "TV",
          "NR",
          "CK",
          "NU",
          "TK",
          "WF",
        ],
      };

      const countryCodes = continentMap[filters.location] || [];
      filtered = filtered.filter((machine) =>
        countryCodes.includes(machine.location_country_code)
      );
    }

    // GPU type filter
    if (filters.gpu !== "all") {
      filtered = filtered.filter((machine) => {
        const gpuLower = machine.gpu.toLowerCase();
        switch (filters.gpu) {
          case "nvidia":
            return (
              gpuLower.includes("nvidia") ||
              gpuLower.includes("geforce") ||
              gpuLower.includes("rtx") ||
              gpuLower.includes("gtx") ||
              gpuLower.includes("quadro") ||
              gpuLower.includes("tesla")
            );
          case "amd":
            return (
              gpuLower.includes("amd") ||
              gpuLower.includes("radeon") ||
              gpuLower.includes("rx") ||
              gpuLower.includes("vega") ||
              gpuLower.includes("navi")
            );
          case "intel":
            return (
              gpuLower.includes("intel") ||
              gpuLower.includes("arc") ||
              gpuLower.includes("iris") ||
              gpuLower.includes("uhd") ||
              gpuLower.includes("hd graphics")
            );
          default:
            return true;
        }
      });
    }

    // Uptime filter
    if (filters.uptime !== "all") {
      filtered = filtered.filter((machine) => {
        const uptime = machine.uptime;
        switch (filters.uptime) {
          case "high":
            return uptime >= 90;
          case "medium":
            return uptime >= 70 && uptime < 90;
          case "low":
            return uptime < 70;
          default:
            return true;
        }
      });
    }

    // Sort machines
    filtered.sort((a, b) => {
      switch (filters.sortBy) {
        case "price-low":
          return a.pricing_hourly - b.pricing_hourly;
        case "price-high":
          return b.pricing_hourly - a.pricing_hourly;
        case "uptime":
          return b.uptime - a.uptime;
        case "oldest":
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        case "newest":
        default:
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
      }
    });

    return filtered;
  }, [machines, filters]);

  // Calculate market statistics
  const marketStats = useMemo(() => {
    if (machines.length === 0) {
      return {
        totalMachines: 0,
        avgPrice: 0,
        highUptimeCount: 0,
        avgUptime: 0,
      };
    }

    const avgPrice = machines.reduce((sum, machine) => sum + machine.pricing_hourly, 0) / machines.length;
    const highUptimeCount = machines.filter(m => m.uptime >= 90).length;
    const avgUptime = machines.reduce((sum, machine) => sum + machine.uptime, 0) / machines.length;

    return {
      totalMachines: machines.length,
      avgPrice,
      highUptimeCount,
      avgUptime,
    };
  }, [machines]);

  const handleRefresh = () => {
    window.location.reload();
  };

  // Handle opening modal
  const handleOpenModal = (machine: ProviderMachine) => {
    openModal({
      type: "providerMachineDetails",
      props: {
        machine: {
          ...machine,
          image: undefined,
        },
      },
    });
  };

  // Handle opening template selection modal
  const handleRentClick = (machine: ProviderMachine) => {
    openModal({
      type: "templateSelection",
      props: {
        machine: machine,
        onTemplateSelected: (deploymentId: string) => {
          // TODO: Implement template deployment logic
          console.log("Template selected for machine:", deploymentId);
        },
      },
    });
  };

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
        
        @keyframes shimmer-slow {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        
        @keyframes pulse-slow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-shimmer {
          animation: shimmer 3s infinite;
        }
        
        .animate-shimmer-slow {
          animation: shimmer-slow 4s infinite;
        }
        
        .animate-pulse-slow {
          animation: pulse-slow 3s ease-in-out infinite;
        }
        
        .animate-slide-in {
          animation: slideIn 0.5s ease-out forwards;
        }
      `}</style>

      <div className="max-w-8xl mx-auto space-y-8">
        {/* Enhanced Animated Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-10 text-white shadow-2xl">
          {/* Animated particles */}
          {[...Array(20)].map((_, i) => (
            <Particle
              key={i}
              delay={i * 0.3}
              duration={8 + Math.random() * 4}
              size={`${15 + Math.random() * 40}px`}
            />
          ))}
          
          {/* Animated gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer-slow" />
          
          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-6">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-3xl px-8 py-4 mb-6 border border-white/20 shadow-2xl">
                  <Server className="h-10 w-10 text-white animate-pulse" />
                  <h1 className="text-5xl font-black tracking-tight">
                    Compute Marketplace
                  </h1>
                </div>
                <p className="text-blue-100 text-xl max-w-3xl leading-relaxed">
                  Discover and rent high-performance GPU servers with real-time availability, competitive pricing, and global coverage
                </p>
              </div>
              
              <div className="flex gap-6">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    <AnimatedCounter value={filteredMachines.length} />
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Available Now
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-48 translate-x-48 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full translate-y-40 -translate-x-40 blur-3xl" />
        </div>

        {/* Enhanced Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-40 transition-opacity duration-500" />
            <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg shadow-blue-500/30">
                  <Server className="h-6 w-6 text-white" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-gray-900">
                    {filteredMachines.length}
                  </div>
                  <div className="text-sm text-gray-500">Available</div>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm font-semibold text-gray-600">Active Machines</div>
                <div className="text-xs text-gray-500">Real-time availability</div>
              </div>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-red-500 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-40 transition-opacity duration-500" />
            <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-lg shadow-red-500/30">
                  <DollarSign className="h-6 w-6 text-white" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-gray-900">
                    ${marketStats.avgPrice.toFixed(2)}
                  </div>
                  <div className="text-sm text-gray-500">Avg/Hour</div>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm font-semibold text-gray-600">Market Price</div>
                <div className="text-xs text-gray-500">Competitive rates</div>
              </div>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-40 transition-opacity duration-500" />
            <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-gradient-to-br from-blue-500 to-red-600 rounded-xl shadow-lg shadow-blue-500/30">
                  <Activity className="h-6 w-6 text-white" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-gray-900">
                    {marketStats.highUptimeCount}
                  </div>
                  <div className="text-sm text-gray-500">High Uptime</div>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm font-semibold text-gray-600">Reliability</div>
                <div className="text-xs text-gray-500">90%+ uptime</div>
              </div>
            </div>
          </div>

          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-green-500 to-green-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-40 transition-opacity duration-500" />
            <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg shadow-green-500/30">
                  <Zap className="h-6 w-6 text-white" />
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-gray-900">
                    {marketStats.totalMachines}
                  </div>
                  <div className="text-sm text-gray-500">Total</div>
                </div>
              </div>
              <div className="mt-4">
                <div className="text-sm font-semibold text-gray-600">Network Size</div>
                <div className="text-xs text-gray-500">Global coverage</div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl opacity-10 blur" />
              <button
                onClick={handleRefresh}
                className="relative flex items-center gap-3 px-6 py-3.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl font-semibold shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300"
              >
                <RefreshCw className="w-5 h-5" />
                Refresh Marketplace
              </button>
            </div>
            
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-red-500 to-red-600 rounded-2xl opacity-10 blur" />
              <button className="relative flex items-center gap-3 px-6 py-3.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl font-semibold shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-500/50 hover:scale-105 transition-all duration-300">
                <Filter className="w-5 h-5" />
                Advanced Filters
              </button>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-xl border border-blue-200">
              <SearchIcon className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-700">Live Updates</span>
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            </div>
            <div className="text-gray-600 text-sm">
              Last update: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>

        {/* Content based on state */}
        {isLoading ? (
          <SearchPageLoading />
        ) : error ? (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-red-400 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
              <div className="relative bg-gradient-to-r from-red-50 to-red-100 p-12 text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-red-500/30">
                  <AlertCircle className="w-10 h-10 text-white" />
                </div>
                <div className="text-red-800 text-2xl font-bold mb-4">
                  ⚠ Error Loading Machines
                </div>
                <div className="text-red-700 text-lg mb-8">{error}</div>
                <button
                  onClick={handleRefresh}
                  className="bg-gradient-to-r from-red-500 to-red-600 text-white px-10 py-4 rounded-2xl font-bold shadow-xl shadow-red-500/30 hover:shadow-2xl hover:shadow-red-500/50 hover:scale-105 transition-all duration-300 text-lg"
                >
                  Retry Connection
                </button>
              </div>
            </div>
          </div>
        ) : filteredMachines.length === 0 ? (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
              <div className="relative bg-gradient-to-r from-blue-50 via-red-50/30 to-blue-50/30 p-16 text-center">
                <div className="relative inline-block mb-8">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-2xl opacity-30 animate-pulse" />
                  <div className="relative w-24 h-24 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-3xl">
                    <Server className="h-12 w-12 text-white" />
                  </div>
                </div>
                <div className="text-gray-900 text-2xl font-black mb-4">
                  No Machines Available
                </div>
                <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                  Try adjusting your search filters or check back later for new compute resources.
                </p>
                <button
                  onClick={handleRefresh}
                  className="relative group/btn inline-flex items-center gap-4 px-12 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                  <RefreshCw className="h-6 w-6 relative z-10" />
                  <span className="relative z-10">Refresh Marketplace</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 via-red-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
              {/* Enhanced Table Header */}
              <div className="relative bg-gradient-to-r from-blue-50 via-red-50/30 to-blue-50/30 px-8 py-6 border-b border-gray-200 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer-slow" />
                
                <div className="relative z-10 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                      <Server className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 bg-clip-text text-transparent">
                        Available Compute Resources
                      </h3>
                      <p className="text-gray-600 text-sm">Real-time marketplace with live availability updates</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="bg-gradient-to-r from-blue-500 to-red-600 px-4 py-2 rounded-full shadow-lg">
                      <span className="text-white text-sm font-bold">
                        {filteredMachines.length} Results
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Enhanced Machines Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1200px]">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Server className="w-4 h-4 text-blue-600" />
                          </div>
                          Provider & Machine
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                            <MapPin className="w-4 h-4 text-red-600" />
                          </div>
                          Location
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Gpu className="w-4 h-4 text-blue-600" />
                          </div>
                          GPU
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                            <Cpu className="w-4 h-4 text-red-600" />
                          </div>
                          CPU
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Activity className="w-4 h-4 text-blue-600" />
                          </div>
                          Uptime
                        </div>
                      </th>
                      <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                            <DollarSign className="w-4 h-4 text-red-600" />
                          </div>
                          Pricing
                        </div>
                      </th>
                      <th className="px-6 py-4 text-sm font-bold text-gray-700 uppercase tracking-wider">
                        <div className="flex items-center gap-2 justify-center">
                          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Zap className="w-4 h-4 text-blue-600" />
                          </div>
                          Actions
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {filteredMachines.map((machine, index) => (
                      <ProviderMachineRow
                        key={machine.id}
                        machine={machine}
                        onModalOpen={handleOpenModal}
                        onRentClick={handleRentClick}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Enhanced Table Footer */}
              <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-6 py-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="text-gray-600 text-sm">
                    Showing <span className="font-bold text-blue-600">{filteredMachines.length}</span> of{" "}
                    <span className="font-bold text-red-600">{machines.length}</span> machines
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-gray-500 text-sm">
                      Updated: <span className="font-semibold">{new Date().toLocaleTimeString()}</span>
                    </div>
                    <button
                      onClick={handleRefresh}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Refresh
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;