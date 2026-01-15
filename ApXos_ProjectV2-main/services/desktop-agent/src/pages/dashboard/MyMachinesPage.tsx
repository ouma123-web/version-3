import React, { useState, useEffect, useRef } from "react";
import {
  Server,
  Plus,
  MoreVertical,
  Trash2,
  Loader2,
  MapPin,
  Activity,
  DollarSign,
  Power,
  PowerOff,
  Shield,
  Zap,
  Users,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Cpu,
  MemoryStick,
  HardDrive,
  Network,
  Search,
  Filter,
  RefreshCw,
} from "lucide-react";
import { TippyDropdown } from "../../components/common/TippyDropdown";
import { apiService, Machine } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useWebSocket } from "../../contexts/WebSocketContext";
import { useModal } from "../../contexts/ModalContext";
import { useNotification } from "../../contexts/NotificationContext";

const MyMachinesPage: React.FC = () => {
  const [machines, setMachines] = useState<Machine[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const { user, token } = useAuth();
  const { openModal } = useModal();
  const { showSuccess, showError } = useNotification();
  const {
    currentMachineId,
    setCurrentMachineId,
    addMessageListener,
    removeMessageListener,
    subscribeToMachine,
    unsubscribeFromMachine,
  } = useWebSocket();

  // Location options for filtering
  const locationOptions = [
    { code: "all", name: "All Locations" },
    { code: "TUN", name: "Tunisia" },
    { code: "US", name: "United States" },
    { code: "UK", name: "United Kingdom" },
    { code: "DE", name: "Germany" },
    { code: "FR", name: "France" },
    { code: "CA", name: "Canada" },
    { code: "JP", name: "Japan" },
    { code: "SG", name: "Singapore" },
    { code: "AU", name: "Australia" },
  ];

  // Filter machines based on search and filters
  const filteredMachines = machines.filter((machine) => {
    const matchesSearch = searchTerm === "" ||
      machine.gpu.toLowerCase().includes(searchTerm.toLowerCase()) ||
      machine.cpu_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      machine.location_city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      machine.location_country_code.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "all" ||
      (statusFilter === "active" && machine.is_available) ||
      (statusFilter === "inactive" && !machine.is_available);

    const matchesLocation = locationFilter === "all" ||
      machine.location_country_code === locationFilter;

    return matchesSearch && matchesStatus && matchesLocation;
  });

  // Calculate statistics
  const totalMachines = machines.length;
  const availableMachines = machines.filter((m) => m.is_available).length;
  const unavailableMachines = machines.filter((m) => !m.is_available).length;
  const totalRevenue = machines.reduce((acc, m) => acc + m.pricing_hourly, 0);
  const averageUptime = machines.length > 0
    ? machines.reduce((acc, m) => acc + (m.uptime || 0), 0) / machines.length
    : 0;

  // Fetch real machines from backend
  useEffect(() => {
    const fetchMachines = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const machinesData = await apiService.getProviderMachines(user.id);
        setMachines(machinesData);

        // Set the first available machine as current if none is set
        if (machinesData.length > 0 && !currentMachineId) {
          const firstAvailableMachine = machinesData.find(
            (machine) => machine.is_available
          );
          if (firstAvailableMachine) {
            setCurrentMachineId(firstAvailableMachine.id);
          }
        }
      } catch (error) {
        setMachines([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMachines();
  }, [user?.id]);

  // Subscribe to all user's machines for real-time updates
  const subscribedMachinesRef = useRef<Set<string>>(new Set());
  const hasSubscribedRef = useRef(false);

  // Subscribe to machines when they're first loaded
  useEffect(() => {
    if (user?.id && machines.length > 0 && !hasSubscribedRef.current) {
      machines.forEach((machine) => {
        subscribeToMachine(machine.id);
        subscribedMachinesRef.current.add(machine.id);
      });
      hasSubscribedRef.current = true;
    }
  }, [user?.id, machines.length, subscribeToMachine]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      subscribedMachinesRef.current.forEach((machineId) => {
        unsubscribeFromMachine(machineId);
      });
      subscribedMachinesRef.current.clear();
      hasSubscribedRef.current = false;
    };
  }, [unsubscribeFromMachine]);

  // WebSocket message listener for real-time updates
  useEffect(() => {
    const handleWebSocketMessage = (message: any) => {
      if (message.type === "machine_updated" && message.data) {
        const updatedMachine = message.data;

        // Update the specific machine by ID
        setMachines((prevMachines) => {
          const existingIndex = prevMachines.findIndex(
            (m) => m.id === updatedMachine.id
          );

          if (existingIndex !== -1) {
            const updatedMachines = [...prevMachines];
            updatedMachines[existingIndex] = {
              ...updatedMachines[existingIndex],
              is_available: updatedMachine.is_available,
              pricing_hourly:
                updatedMachine.pricing_hourly ||
                updatedMachines[existingIndex].pricing_hourly,
              status_message:
                updatedMachine.status_message ||
                updatedMachines[existingIndex].status_message,
              updated_at: updatedMachine.updated_at,
            };
            return updatedMachines;
          }

          return prevMachines;
        });
      } else if (message.type === "machine_unregistered" && message.data) {
        const deletedMachineId = message.data.machine_id;

        // Remove the machine from the list
        setMachines((prevMachines) => {
          return prevMachines.filter((m) => m.id !== deletedMachineId);
        });
      }
    };

    addMessageListener(handleWebSocketMessage);

    return () => {
      removeMessageListener(handleWebSocketMessage);
    };
  }, [user?.id, addMessageListener, removeMessageListener]);

  const handleRegisterMachine = () => {
    openModal({
      type: "registerMachine",
      props: {
        onSuccess: async () => {
          setTimeout(() => {
            refreshMachines();
          }, 500);
        },
      },
    });
  };

  const handleUnregisterMachine = (machine: Machine) => {
    openModal({
      type: "confirmDelete",
      props: {
        machine: machine,
        onConfirm: (machineToDelete: Machine) =>
          handleConfirmDelete(machineToDelete),
        isDeleting: isDeleting,
      },
    });
  };

  const handleConfirmDelete = async (machine: Machine) => {
    if (!user?.id || !machine || !token) return;

    setIsDeleting(true);
    try {
      const response = await apiService.unregisterMachine(
        machine.id,
        user.id,
        token
      );
      if (response.success) {
        showSuccess("Machine unregistered successfully!");
        if (currentMachineId === machine.id) {
          setCurrentMachineId(null);
        }
        await refreshMachines();
        return true;
      } else {
        showError("Failed to unregister machine");
        return false;
      }
    } catch (error) {
      showError("Failed to unregister machine");
      return false;
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditPrice = (machine: Machine) => {
    openModal({
      type: "editPricing",
      props: {
        machine: machine,
        onSuccess: handlePricingUpdated,
      },
    });
  };

  const handlePricingUpdated = async () => {
    await refreshMachines();
  };

  const handleToggleAvailability = async (machineId: string) => {
    if (!user?.id || !token) return;

    try {
      const response = await apiService.toggleMachineAvailability(
        machineId,
        user.id,
        token
      );
      if (response.success) {
        const isAvailable = response.data?.is_available;
        showSuccess(isAvailable ? "Machine enabled successfully!" : "Machine disabled successfully!");
        await refreshMachines();

        const updatedMachines = await apiService.getProviderMachines(user.id);
        const updatedMachine = updatedMachines.find((m) => m.id === machineId);

        if (updatedMachine && updatedMachine.is_available) {
          setCurrentMachineId(machineId);
        } else if (currentMachineId === machineId) {
          setCurrentMachineId(null);
        }
      } else {
        showError("Failed to toggle availability");
      }
    } catch (error) {
      showError("Failed to toggle availability");
    }
  };

  const refreshMachines = async () => {
    if (!user?.id) return;

    try {
      const machinesData = await apiService.getProviderMachines(user.id);
      setMachines(machinesData);
    } catch (error) {
      // Handle error silently
    }
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setLocationFilter("all");
  };

  if (loading) {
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
            <p className="text-gray-600 text-lg font-medium">Loading Machine Cluster...</p>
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
        
        @keyframes node-appear {
          0% { opacity: 0; transform: translateY(20px) scale(0.95); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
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
                    My Machine Cluster
                  </h1>
                </div>
                <p className="text-blue-100 text-xl max-w-3xl leading-relaxed">
                  Manage your compute resources, monitor performance, and control availability in real-time
                </p>
              </div>
              
              <div className="flex gap-6">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    {totalMachines}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Total Nodes
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    {availableMachines}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Active Now
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-6 mt-10">
              <button
                onClick={handleRegisterMachine}
                className="group/btn relative flex items-center gap-4 px-10 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                <Plus className="h-6 w-6 relative z-10" />
                <span className="relative z-10">Deploy New Node</span>
              </button>
              <button
                onClick={refreshMachines}
                className="group/refresh flex items-center gap-4 px-10 py-5 bg-white/10 backdrop-blur-md border border-white/30 text-white rounded-2xl font-bold shadow-2xl hover:shadow-white/20 hover:scale-105 transition-all duration-300 text-lg"
              >
                <RefreshCw className="h-6 w-6 group-hover/refresh:rotate-180 transition-transform duration-300" />
                <span>Sync Cluster</span>
              </button>
            </div>
          </div>
        </div>

        {/* Enhanced Stats Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {[
            { 
              label: "Total Nodes", 
              value: totalMachines,
              icon: Server,
              gradient: "from-blue-500 to-blue-600",
              glow: "blue",
              subtitle: "Deployed Machines",
              size: "text-3xl"
            },
            { 
              label: "Active Nodes", 
              value: availableMachines,
              icon: Zap,
              gradient: "from-green-500 to-green-600",
              glow: "green",
              subtitle: "Currently Available",
              size: "text-3xl"
            },
            { 
              label: "Total Revenue/Hour", 
              value: `$${totalRevenue.toFixed(2)}`,
              icon: DollarSign,
              gradient: "from-purple-500 to-purple-600",
              glow: "purple",
              subtitle: "Hourly Potential",
              size: "text-2xl"
            },
            { 
              label: "Average Uptime", 
              value: `${averageUptime.toFixed(1)}%`,
              icon: Activity,
              gradient: "from-red-500 to-red-600",
              glow: "red",
              subtitle: "System Reliability",
              size: "text-2xl"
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

        {/* Search and Filter Bar */}
        {machines.length > 0 && (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8">
              <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
                <div className="flex flex-col sm:flex-row gap-6 flex-1 w-full">
                  {/* Search Bar */}
                  <div className="relative flex-1 min-w-[300px]">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-blue-500" />
                    <input
                      type="text"
                      placeholder="Search machines by GPU, CPU, or location..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-12 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 placeholder-gray-400 focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 text-lg shadow-inner"
                    />
                  </div>

                  {/* Filter Controls */}
                  <div className="flex flex-col sm:flex-row gap-6">
                    {/* Status Filter */}
                    <div className="relative">
                      <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-500" />
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="pl-12 pr-10 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 focus:border-green-400 focus:outline-none focus:ring-4 focus:ring-green-500/20 transition-all duration-300 appearance-none cursor-pointer min-w-[200px] text-lg shadow-inner"
                      >
                        <option value="all" className="bg-white">All Status</option>
                        <option value="active" className="bg-white">Active Only</option>
                        <option value="inactive" className="bg-white">Inactive Only</option>
                      </select>
                    </div>

                    {/* Location Filter */}
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-red-500" />
                      <select
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        className="pl-12 pr-10 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 focus:border-red-400 focus:outline-none focus:ring-4 focus:ring-red-500/20 transition-all duration-300 appearance-none cursor-pointer min-w-[220px] text-lg shadow-inner"
                      >
                        {locationOptions.map(location => (
                          <option key={location.code} value={location.code} className="bg-white">
                            {location.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Clear Filters Button */}
                    {(searchTerm || statusFilter !== "all" || locationFilter !== "all") && (
                      <button
                        onClick={clearFilters}
                        className="px-6 py-4 bg-gradient-to-r from-gray-100 to-gray-200 border border-gray-300 rounded-2xl text-gray-700 font-medium hover:bg-gradient-to-r hover:from-gray-200 hover:to-gray-300 transition-all duration-300 text-lg shadow-inner"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Results Count */}
                <div className="text-blue-600 font-bold text-lg whitespace-nowrap px-4 py-2 bg-blue-50 rounded-xl">
                  {filteredMachines.length} of {machines.length} Nodes
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Machine Nodes Grid */}
        {machines.length === 0 ? (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
              <div className="p-16 text-center">
                <div className="relative inline-block mb-8">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-2xl opacity-30 animate-pulse" />
                  <div className="relative w-24 h-24 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-3xl">
                    <Server className="h-12 w-12 text-white" />
                  </div>
                </div>
                <div className="text-gray-900 text-2xl font-black mb-4">
                  No Machines Deployed
                </div>
                <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                  Start by deploying your first compute node to begin earning from idle resources
                </p>
                <button
                  onClick={handleRegisterMachine}
                  className="relative group/btn inline-flex items-center gap-4 px-12 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                  <Plus className="h-6 w-6 relative z-10" />
                  <span className="relative z-10">Deploy First Node</span>
                </button>
              </div>
            </div>
          </div>
        ) : filteredMachines.length === 0 ? (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
              <div className="p-16 text-center">
                <div className="relative inline-block mb-8">
                  <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 to-orange-600 rounded-full blur-2xl opacity-30 animate-pulse" />
                  <div className="relative w-24 h-24 bg-gradient-to-br from-yellow-500 via-orange-500 to-yellow-600 rounded-full flex items-center justify-center shadow-3xl">
                    <Search className="h-12 w-12 text-white" />
                  </div>
                </div>
                <div className="text-gray-900 text-2xl font-black mb-4">
                  No Matching Machines Found
                </div>
                <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                  Try adjusting your search criteria or filters to find your machines
                </p>
                <button
                  onClick={clearFilters}
                  className="relative group/btn inline-flex items-center gap-4 px-12 py-5 bg-gradient-to-r from-yellow-500 to-orange-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-orange-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                  <Filter className="h-6 w-6 relative z-10" />
                  <span className="relative z-10">Clear All Filters</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {filteredMachines.map((machine, index) => (
              <div
                key={machine.id}
                className="relative group/card"
                style={{ animation: `node-appear 0.6s ease-out ${index * 0.1}s forwards` }}
              >
                <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 via-red-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover/card:opacity-30 transition-opacity duration-500" />
                
                <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300 group-hover/card:scale-105">
                  {/* Node Header */}
                  <div className="flex items-start justify-between mb-8">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-4">
                        <div className={`w-4 h-4 rounded-full ${
                          machine.is_available 
                            ? 'bg-green-400 animate-pulse shadow-lg shadow-green-400/50' 
                            : 'bg-red-400 shadow-lg shadow-red-400/50'
                        }`}></div>
                        <h3 className="text-xl font-bold text-gray-900 truncate" title={machine.gpu}>
                          {machine.gpu}
                        </h3>
                      </div>
                      <p className="text-gray-600 text-base font-medium" title={`${machine.cpu_type} (${machine.cpu_cores} cores)`}>
                        {machine.cpu_type.split(' ')[0]} • {machine.cpu_cores} Cores
                      </p>
                    </div>

                    {/* Node Actions */}
                    <TippyDropdown
                      content={
                        <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl p-3 min-w-[240px]">
                          <button
                            onClick={() => handleEditPrice(machine)}
                            className="flex items-center gap-4 w-full px-5 py-4 text-left text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 font-medium text-lg"
                          >
                            <DollarSign className="w-5 h-5" />
                            <span>Adjust Pricing</span>
                          </button>

                          <div className="border-t border-gray-100 my-2"></div>

                          <button
                            onClick={() => handleToggleAvailability(machine.id)}
                            className="flex items-center gap-4 w-full px-5 py-4 text-left text-yellow-600 hover:bg-yellow-50 rounded-xl transition-all duration-200 font-medium text-lg"
                          >
                            {machine.is_available ? (
                              <>
                                <PowerOff className="w-5 h-5" />
                                <span>Deactivate Node</span>
                              </>
                            ) : (
                              <>
                                <Power className="w-5 h-5" />
                                <span>Activate Node</span>
                              </>
                            )}
                          </button>

                          <div className="border-t border-gray-100 my-2"></div>

                          <button
                            onClick={() => handleUnregisterMachine(machine)}
                            className="flex items-center gap-4 w-full px-5 py-4 text-left text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 font-medium text-lg"
                          >
                            <Trash2 className="w-5 h-5" />
                            <span>Decommission</span>
                          </button>
                        </div>
                      }
                      placement="bottom-end"
                      interactive={true}
                      trigger="click"
                    >
                      <button
                        className="p-3 hover:bg-blue-50 rounded-xl transition-all duration-200 hover:scale-110 border border-transparent hover:border-blue-200"
                        title="Node Controls"
                      >
                        <MoreVertical className="w-6 h-6 text-blue-600" />
                      </button>
                    </TippyDropdown>
                  </div>

                  {/* Node Specs */}
                  <div className="space-y-6 mb-8">
                    <div className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-3 text-gray-700">
                        <Cpu className="w-5 h-5" />
                        <span className="font-medium">CPU</span>
                      </div>
                      <span className="text-gray-900 font-bold">{machine.cpu_cores} Cores</span>
                    </div>

                    <div className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-3 text-gray-700">
                        <MemoryStick className="w-5 h-5" />
                        <span className="font-medium">RAM</span>
                      </div>
                      <span className="text-gray-900 font-bold">32 GB</span>
                    </div>

                    <div className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-3 text-gray-700">
                        <HardDrive className="w-5 h-5" />
                        <span className="font-medium">Storage</span>
                      </div>
                      <span className="text-gray-900 font-bold">1 TB</span>
                    </div>

                    <div className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-3 text-gray-700">
                        <MapPin className="w-5 h-5" />
                        <span className="font-medium">Location</span>
                      </div>
                      <span className="text-gray-900 font-bold">
                        {machine.location_city}, {machine.location_country_code}
                      </span>
                    </div>
                  </div>

                  {/* Node Status Bar */}
                  <div className="border-t-2 border-gray-100 pt-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3">
                          <Network className="w-5 h-5 text-blue-500" />
                          <span className="text-blue-600 font-bold text-lg">${machine.pricing_hourly}/hr</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Activity className="w-5 h-5 text-green-500" />
                          <span className="text-green-600 font-bold text-lg">{machine.uptime || 95}%</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Shield className="w-5 h-5 text-yellow-500" />
                        <span className="text-gray-500 text-base">
                          {new Date(machine.created_at).toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric' 
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyMachinesPage;