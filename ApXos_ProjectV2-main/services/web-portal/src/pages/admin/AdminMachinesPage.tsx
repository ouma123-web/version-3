import React, { useState, useEffect, useCallback } from "react";
import { Loader2, Edit, Trash2, Eye, EyeOff, Server, MapPin, Cpu, Gpu, Activity, DollarSign, Zap } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useModal } from "../../contexts/ModalContext";
import { useMachine } from "../../contexts/MachineContext";
import { useNotification } from "../../contexts/NotificationContext";
import { useWebSocket } from "../../hooks/useWebSocket";
import { apiService } from "../../services/api";
import { ProviderMachine } from "../../types/provider-machine.types";
import {
  WebSocketMessage,
  MachineRegisteredData,
  MachineUnregisteredData,
  MachineAvailabilityChangedData,
} from "../../services/websocket";

const AdminMachinesPage: React.FC = () => {
  const { token } = useAuth();
  const { openModal } = useModal();
  const { filters } = useMachine();
  const { showSuccess, showError } = useNotification();
  const [machines, setMachines] = useState<ProviderMachine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMachines = useCallback(async () => {
    if (!token) return;

    try {
      setIsLoading(true);
      setError(null);
      const response = await apiService.getAllMachines(token);

      if (response.success && response.data) {
        setMachines(response.data);
      } else {
        setError(response.message || "Failed to load machines");
      }
    } catch (error) {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  // WebSocket message handler for real-time updates
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case "machine_registered":
        const newMachine = message.data as MachineRegisteredData;
        setMachines((prevMachines) => {
          // Check if machine already exists (avoid duplicates)
          const exists = prevMachines.some((m) => m.id === newMachine.id);
          if (exists) return prevMachines;

          // Convert MachineRegisteredData to ProviderMachine format
          const providerMachine: ProviderMachine = {
            ...newMachine,
            location_district: newMachine.location_display || "Unknown",
            location_timezone: "UTC",
            last_heartbeat: new Date().toISOString(),
          };

          // Add new machine to the list
          return [providerMachine, ...prevMachines].sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          );
        });
        break;

      case "machine_unregistered":
        const unregisteredData = message.data as MachineUnregisteredData;
        setMachines((prevMachines) =>
          prevMachines.filter(
            (machine) => machine.id !== unregisteredData.machine_id
          )
        );
        break;

      case "machine_updated":
        const updatedMachine = message.data as MachineRegisteredData;
        console.log("Machine updated via WebSocket:", updatedMachine);
        setMachines((prevMachines) => {
          const existingIndex = prevMachines.findIndex(
            (m) => m.id === updatedMachine.id
          );
          if (existingIndex !== -1) {
            // Update existing machine - merge with existing data to preserve missing fields
            const updatedMachines = [...prevMachines];
            const existingMachine = updatedMachines[existingIndex];
            updatedMachines[existingIndex] = {
              ...existingMachine,
              ...updatedMachine,
              // Ensure required fields are present
              gpu: updatedMachine.gpu || existingMachine.gpu || "Unknown GPU",
              cpu_type:
                updatedMachine.cpu_type ||
                existingMachine.cpu_type ||
                "Unknown CPU",
              cpu_cores:
                updatedMachine.cpu_cores || existingMachine.cpu_cores || 0,
              uptime: updatedMachine.uptime || existingMachine.uptime || 0,
              pricing_hourly:
                updatedMachine.pricing_hourly ||
                existingMachine.pricing_hourly ||
                0,
              location_city:
                updatedMachine.location_city ||
                existingMachine.location_city ||
                "Unknown",
              location_country:
                updatedMachine.location_country ||
                existingMachine.location_country ||
                "Unknown",
              location_country_code:
                updatedMachine.location_country_code ||
                existingMachine.location_country_code ||
                "XX",
              location_display:
                updatedMachine.location_display ||
                existingMachine.location_display ||
                "Unknown Location",
              provider_username:
                updatedMachine.provider_username ||
                existingMachine.provider_username ||
                "Unknown Provider",
              // Preserve ProviderMachine specific fields
              location_district:
                existingMachine.location_district ||
                updatedMachine.location_display ||
                "Unknown",
              location_timezone: existingMachine.location_timezone || "UTC",
              last_heartbeat:
                existingMachine.last_heartbeat || new Date().toISOString(),
            };
            return updatedMachines;
          } else {
            // Add new machine if it doesn't exist - ensure all required fields are present
            const newMachine = {
              ...updatedMachine,
              gpu: updatedMachine.gpu || "Unknown GPU",
              cpu_type: updatedMachine.cpu_type || "Unknown CPU",
              cpu_cores: updatedMachine.cpu_cores || 0,
              uptime: updatedMachine.uptime || 0,
              pricing_hourly: updatedMachine.pricing_hourly || 0,
              location_city: updatedMachine.location_city || "Unknown",
              location_country: updatedMachine.location_country || "Unknown",
              location_country_code:
                updatedMachine.location_country_code || "XX",
              location_display:
                updatedMachine.location_display || "Unknown Location",
              provider_username:
                updatedMachine.provider_username || "Unknown Provider",
              // Add ProviderMachine specific fields
              location_district: updatedMachine.location_display || "Unknown",
              location_timezone: "UTC",
              last_heartbeat: new Date().toISOString(),
            };
            return [newMachine, ...prevMachines].sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );
          }
        });
        break;

      case "machine_availability_changed":
        const availabilityData = message.data as MachineAvailabilityChangedData;
        setMachines((prevMachines) =>
          prevMachines.map((machine) =>
            machine.id === availabilityData.id
              ? {
                  ...machine,
                  is_available: availabilityData.is_available,
                  status_message: availabilityData.status_message,
                  updated_at: availabilityData.updated_at,
                }
              : machine
          )
        );
        // Notification is shown immediately on button click, no need to show again here
        break;
    }
  }, [showSuccess]);

  // Set up WebSocket connection
  useWebSocket(handleWebSocketMessage);

  useEffect(() => {
    loadMachines();
  }, [loadMachines]);

  const handleEditMachine = (machine: ProviderMachine) => {
    openModal({
      type: "editMachine",
      props: {
        machine: machine,
        onMachineUpdated: loadMachines,
      },
    });
  };

  const handleDeleteMachine = (machine: ProviderMachine) => {
    openModal({
      type: "deleteMachine",
      props: {
        machine: machine,
        onMachineDeleted: loadMachines,
      },
    });
  };

  const handleToggleAvailability = async (machine: ProviderMachine) => {
    if (!token) return;

    try {
      // First check if the provider is online
      const providerStatusResponse = await apiService.checkProviderOnlineStatus(
        machine.provider_id,
        token
      );

      if (!providerStatusResponse.success) {
        console.error(
          "Failed to check provider status:",
          providerStatusResponse.message
        );
        return;
      }

      // If provider is offline, show the modal
      if (!providerStatusResponse.data?.is_online) {
        openModal({
          type: "providerOffline",
          props: {
            providerUsername: machine.provider_username,
            machineGpu: machine.gpu,
          },
        });
        return;
      }

      // Provider is online, proceed with toggle
      const response = await apiService.toggleMachineAvailability(
        machine.id,
        machine.provider_id,
        token
      );

      if (response.success) {
        const isAvailable = response.data?.is_available;
        showSuccess(isAvailable ? "Machine enabled successfully!" : "Machine disabled successfully!");
        // The WebSocket will handle the real-time update
      } else {
        console.error(
          "Failed to toggle machine availability:",
          response.message
        );
        showError("Failed to toggle availability");
      }
    } catch (error) {
      console.error("Error toggling machine availability:", error);
      showError("Failed to toggle availability");
    }
  };

  const getStatusColor = (isAvailable: boolean) => {
    if (!isAvailable) return "text-red-400 bg-red-400/10 border-red-400/20";
    return "text-green-400 bg-green-400/10 border-green-400/20";
  };

  const getStatusText = (isAvailable: boolean) => {
    if (!isAvailable) return "Disabled";
    return "Enabled";
  };

  // Filter and sort machines based on current filters
  const filteredMachines = machines.filter((machine) => {
    // Search term filter
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      const matchesSearch =
        machine.provider_username?.toLowerCase().includes(searchLower) ||
        machine.gpu?.toLowerCase().includes(searchLower) ||
        machine.cpu_type?.toString().toLowerCase().includes(searchLower) ||
        machine.location_city?.toLowerCase().includes(searchLower) ||
        machine.location_country?.toLowerCase().includes(searchLower);
      if (!matchesSearch) return false;
    }

    // Status filter
    if (filters.status !== "all") {
      if (filters.status === "enabled" && !machine.is_available) return false;
      if (filters.status === "disabled" && machine.is_available) return false;
    }

    // Pricing filter
    if (filters.pricing !== "all") {
      if (filters.pricing === "low" && machine.pricing_hourly > 0.5)
        return false;
      if (
        filters.pricing === "medium" &&
        (machine.pricing_hourly <= 0.5 || machine.pricing_hourly > 1.0)
      )
        return false;
      if (filters.pricing === "high" && machine.pricing_hourly <= 1.0)
        return false;
    }

    // Uptime filter
    if (filters.uptime !== "all") {
      if (filters.uptime === "high" && machine.uptime < 90) return false;
      if (
        filters.uptime === "medium" &&
        (machine.uptime < 70 || machine.uptime >= 90)
      )
        return false;
      if (filters.uptime === "low" && machine.uptime >= 70) return false;
    }

    // Location filter (continent-based)
    if (filters.location !== "all" && machine.location_country_code) {
      const countryCode = machine.location_country_code.toLowerCase();

      // Define country codes by continent
      const continentCountries = {
        "north-america": [
          "us",
          "ca",
          "mx",
          "gt",
          "bz",
          "sv",
          "hn",
          "ni",
          "cr",
          "pa",
          "cu",
          "jm",
          "ht",
          "do",
          "pr",
          "tt",
          "bb",
          "lc",
          "vc",
          "gd",
          "ag",
          "kn",
          "dm",
          "bs",
          "bz",
        ],
        europe: [
          "ad",
          "al",
          "at",
          "by",
          "be",
          "ba",
          "bg",
          "hr",
          "cy",
          "cz",
          "dk",
          "ee",
          "fi",
          "fr",
          "de",
          "gr",
          "hu",
          "is",
          "ie",
          "it",
          "lv",
          "li",
          "lt",
          "lu",
          "mk",
          "mt",
          "md",
          "mc",
          "me",
          "nl",
          "no",
          "pl",
          "pt",
          "ro",
          "ru",
          "sm",
          "rs",
          "sk",
          "si",
          "es",
          "se",
          "ch",
          "ua",
          "gb",
          "va",
        ],
        asia: [
          "af",
          "am",
          "az",
          "bh",
          "bd",
          "bt",
          "bn",
          "kh",
          "cn",
          "cy",
          "ge",
          "in",
          "id",
          "ir",
          "iq",
          "il",
          "jp",
          "jo",
          "kz",
          "kw",
          "kg",
          "la",
          "lb",
          "my",
          "mv",
          "mn",
          "mm",
          "np",
          "kp",
          "om",
          "pk",
          "ps",
          "ph",
          "qa",
          "sa",
          "sg",
          "kr",
          "lk",
          "sy",
          "tw",
          "tj",
          "th",
          "tl",
          "tr",
          "tm",
          "ae",
          "uz",
          "vn",
          "ye",
        ],
        africa: [
          "dz",
          "ao",
          "bw",
          "bf",
          "bi",
          "cm",
          "cv",
          "cf",
          "td",
          "km",
          "cg",
          "cd",
          "ci",
          "dj",
          "eg",
          "gq",
          "er",
          "et",
          "ga",
          "gm",
          "gh",
          "gn",
          "gw",
          "ke",
          "ls",
          "lr",
          "ly",
          "mg",
          "mw",
          "ml",
          "mr",
          "mu",
          "ma",
          "mz",
          "na",
          "ne",
          "ng",
          "rw",
          "st",
          "sn",
          "sc",
          "sl",
          "so",
          "za",
          "ss",
          "sd",
          "sz",
          "tz",
          "tg",
          "tn",
          "ug",
          "zm",
          "zw",
        ],
        "south-america": [
          "ar",
          "bo",
          "br",
          "cl",
          "co",
          "ec",
          "fk",
          "gf",
          "gy",
          "py",
          "pe",
          "sr",
          "uy",
          "ve",
        ],
        oceania: [
          "au",
          "fj",
          "ki",
          "mh",
          "fm",
          "nr",
          "nz",
          "pw",
          "pg",
          "ws",
          "sb",
          "to",
          "tv",
          "vu",
          "as",
          "ck",
          "pf",
          "nc",
          "nu",
          "nf",
          "mp",
          "gu",
          "vi",
        ],
      };

      const countries =
        continentCountries[filters.location as keyof typeof continentCountries];
      if (countries && !countries.includes(countryCode)) {
        return false;
      }
    }

    // GPU filter
    if (filters.gpu !== "all" && machine.gpu) {
      const gpuLower = machine.gpu.toLowerCase();

      if (filters.gpu === "nvidia") {
        // Check for NVIDIA variations: nvidia, geforce, rtx, gtx, quadro, tesla
        const nvidiaPatterns = [
          "nvidia",
          "geforce",
          "rtx",
          "gtx",
          "quadro",
          "tesla",
        ];
        if (!nvidiaPatterns.some((pattern) => gpuLower.includes(pattern))) {
          return false;
        }
      }

      if (filters.gpu === "amd") {
        // Check for AMD variations: amd, radeon, rx, vega, navi
        const amdPatterns = ["amd", "radeon", "rx", "vega", "navi"];
        if (!amdPatterns.some((pattern) => gpuLower.includes(pattern))) {
          return false;
        }
      }

      if (filters.gpu === "intel") {
        // Check for Intel variations: intel, arc, iris, uhd, hd graphics
        const intelPatterns = ["intel", "arc", "iris", "uhd", "hd graphics"];
        if (!intelPatterns.some((pattern) => gpuLower.includes(pattern))) {
          return false;
        }
      }
    }

    return true;
  });

  // Sort filtered machines
  const sortedMachines = [...filteredMachines].sort((a, b) => {
    switch (filters.sortBy) {
      case "oldest":
        return (
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
      case "price-low":
        return a.pricing_hourly - b.pricing_hourly;
      case "price-high":
        return b.pricing_hourly - a.pricing_hourly;
      case "uptime":
        return b.uptime - a.uptime;
      case "newest":
      default:
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-destructive mb-4">{error}</p>
          <button
            onClick={loadMachines}
            className="px-4 py-2 bg-accent text-accent-foreground rounded-lg hover:bg-accent/90 transition-colors duration-200"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Spacer */}
      <div className="h-4"></div>

      {/* Machines Table */}
      {sortedMachines.length === 0 ? (
        <div className="w-full h-full flex items-center justify-center px-4 sm:px-6 lg:px-8">
          <div className="bg-background rounded-lg border border-border/60 overflow-hidden shadow-sm max-w-md w-full">
            <div className="p-8 text-center">
              <div className="text-muted-foreground text-lg font-medium">
                No Machines Available
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="w-full">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
            {/* Enhanced Table Header */}
            <div className="relative bg-gradient-to-r from-blue-50 via-red-50/30 to-blue-50/30 px-8 py-6 border-b border-gray-200 overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
              
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                    <Server className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 bg-clip-text text-transparent">
                      Available Compute Resources
                    </h3>
                    <p className="text-gray-600 text-sm">Admin management dashboard</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-r from-blue-500 to-red-600 px-4 py-2 rounded-full shadow-lg">
                    <span className="text-white text-sm font-bold">
                      {sortedMachines.length} Machines
                    </span>
                  </div>
                </div>
              </div>
            </div>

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
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                          <Activity className="w-4 h-4 text-blue-600" />
                        </div>
                        Status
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
                  {sortedMachines.map((machine) => (
                    <tr key={machine.id} className="hover:bg-gray-50/50 transition-colors duration-150">
                      {/* Provider & Machine */}
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <div className="font-semibold text-gray-900">
                            {machine.provider_username || "Unknown"}
                          </div>
                          <div className="text-sm text-gray-500 mt-1">
                            ID: {machine.id.slice(0, 8)}...
                          </div>
                        </div>
                      </td>

                      {/* Location */}
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">
                          {machine.location_city || "Unknown"}, {machine.location_country_code || "XX"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {machine.location_country || "Unknown"}
                        </div>
                      </td>

                      {/* GPU */}
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">
                          {machine.gpu || "Unknown GPU"}
                        </div>
                      </td>

                      {/* CPU */}
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">
                          {machine.cpu_type || "Unknown CPU"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {machine.cpu_cores || 0} cores
                        </div>
                      </td>

                      {/* Uptime */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="font-bold text-green-600">
                            {machine.uptime || 0}%
                          </div>
                        </div>
                      </td>

                      {/* Pricing */}
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900">
                          ${machine.pricing_hourly?.toFixed(2) || "0.00"}/hr
                        </div>
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold border ${getStatusColor(
                          machine.is_available
                        )}`}>
                          <span>{getStatusText(machine.is_available)}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditMachine(machine);
                            }}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors duration-200 hover:scale-110"
                            title="Edit pricing"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleAvailability(machine);
                            }}
                            className={`p-2 rounded-lg transition-colors duration-200 hover:scale-110 ${
                              machine.is_available
                                ? "text-orange-600 hover:bg-orange-50"
                                : "text-green-600 hover:bg-green-50"
                            }`}
                            title={
                              machine.is_available
                                ? "Disable machine"
                                : "Enable machine"
                            }
                          >
                            {machine.is_available ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteMachine(machine);
                            }}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors duration-200 hover:scale-110"
                            title="Delete machine"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Enhanced Table Footer */}
            <div className="bg-gradient-to-r from-gray-50 to-blue-50 px-6 py-4 border-t border-gray-200">
              <div className="flex items-center justify-between">
                <div className="text-gray-600 text-sm">
                  Showing <span className="font-bold text-blue-600">{sortedMachines.length}</span> of{" "}
                  <span className="font-bold text-red-600">{machines.length}</span> machines
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-gray-500 text-sm">
                    Updated: <span className="font-semibold">{new Date().toLocaleTimeString()}</span>
                  </div>
                  <button
                    onClick={loadMachines}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <Loader2 className="w-4 h-4" />
                    Refresh
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMachinesPage;