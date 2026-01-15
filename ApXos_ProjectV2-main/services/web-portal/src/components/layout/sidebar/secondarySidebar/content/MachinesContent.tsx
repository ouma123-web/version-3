import React from "react";
import {
  Cpu,
  MapPin,
  Search,
  X,
  ChevronDown,
  Eye,
  EyeOff,
  Server,
  DollarSign,
  Activity,
  Clock,
  CheckCircle,
} from "lucide-react";
import { useMachine } from "../../../../../contexts/MachineContext";

const MachinesContent: React.FC = () => {
  const { filters, setFilters } = useMachine();

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    setFilters({
      searchTerm: "",
      status: "all",
      location: "all",
      gpu: "all",
      pricing: "all",
      uptime: "all",
      sortBy: "newest",
      viewMode: "table",
    });
  };

  // Check if any filters are active (not default values)
  const hasActiveFilters =
    filters.searchTerm !== "" ||
    filters.status !== "all" ||
    filters.location !== "all" ||
    filters.gpu !== "all" ||
    filters.pricing !== "all" ||
    filters.uptime !== "all" ||
    filters.sortBy !== "newest";

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">
          Filter Options
        </h2>
      </div>

      {/* Filter Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-6">
        {/* Search */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Search</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search by GPU, CPU, or location..."
              value={filters.searchTerm}
              onChange={(e) => handleFilterChange("searchTerm", e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-blue-400 transition-colors"
            />
          </div>
        </div>

        {/* Status */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Status</h3>
          <div className="space-y-2">
            {[
              { value: "all", label: "All Machines", icon: Server },
              { value: "enabled", label: "Enabled", icon: Eye },
              { value: "disabled", label: "Disabled", icon: EyeOff },
            ].map((status) => (
              <label
                key={status.value}
                className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
              >
                <div className="relative">
                  <input
                    type="radio"
                    name="status"
                    value={status.value}
                    checked={filters.status === status.value}
                    onChange={(e) =>
                      handleFilterChange("status", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                      filters.status === status.value
                        ? "border-blue-600 bg-blue-600"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {filters.status === status.value && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <status.icon className={`w-4 h-4 ${
                  filters.status === status.value ? "text-blue-600" : "text-gray-500"
                }`} />
                <span className={`text-xs ${
                  filters.status === status.value ? "text-blue-600 font-medium" : "text-gray-700"
                }`}>
                  {status.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Pricing */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Pricing</h3>
          <div className="space-y-2">
            {[
              { value: "all", label: "All Pricing", icon: DollarSign },
              { value: "low", label: "Low ($0-$0.50)", icon: DollarSign },
              {
                value: "medium",
                label: "Medium ($0.50-$1.00)",
                icon: DollarSign,
              },
              { value: "high", label: "High ($1.00+)", icon: DollarSign },
            ].map((pricing) => (
              <label
                key={pricing.value}
                className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
              >
                <div className="relative">
                  <input
                    type="radio"
                    name="pricing"
                    value={pricing.value}
                    checked={filters.pricing === pricing.value}
                    onChange={(e) =>
                      handleFilterChange("pricing", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                      filters.pricing === pricing.value
                        ? "border-blue-600 bg-blue-600"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {filters.pricing === pricing.value && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <pricing.icon className={`w-4 h-4 ${
                  filters.pricing === pricing.value ? "text-blue-600" : "text-gray-500"
                }`} />
                <span className={`text-xs ${
                  filters.pricing === pricing.value ? "text-blue-600 font-medium" : "text-gray-700"
                }`}>
                  {pricing.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Location */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Location</h3>
          <div className="space-y-2">
            {[
              { value: "all", label: "All Locations", icon: MapPin },
              { value: "north-america", label: "North America", icon: MapPin },
              { value: "europe", label: "Europe", icon: MapPin },
              { value: "asia", label: "Asia", icon: MapPin },
              { value: "africa", label: "Africa", icon: MapPin },
              { value: "south-america", label: "South America", icon: MapPin },
              { value: "oceania", label: "Oceania", icon: MapPin },
            ].map((location) => (
              <label
                key={location.value}
                className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
              >
                <div className="relative">
                  <input
                    type="radio"
                    name="location"
                    value={location.value}
                    checked={filters.location === location.value}
                    onChange={(e) =>
                      handleFilterChange("location", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                      filters.location === location.value
                        ? "border-blue-600 bg-blue-600"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {filters.location === location.value && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <location.icon className={`w-4 h-4 ${
                  filters.location === location.value ? "text-blue-600" : "text-gray-500"
                }`} />
                <span className={`text-xs ${
                  filters.location === location.value ? "text-blue-600 font-medium" : "text-gray-700"
                }`}>
                  {location.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* GPU Type */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">GPU Type</h3>
          <div className="space-y-2">
            {[
              { value: "all", label: "All GPUs", icon: Cpu },
              { value: "nvidia", label: "NVIDIA", icon: Cpu },
              { value: "amd", label: "AMD", icon: Cpu },
              { value: "intel", label: "Intel", icon: Cpu },
            ].map((gpu) => (
              <label
                key={gpu.value}
                className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
              >
                <div className="relative">
                  <input
                    type="radio"
                    name="gpu"
                    value={gpu.value}
                    checked={filters.gpu === gpu.value}
                    onChange={(e) => handleFilterChange("gpu", e.target.value)}
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                      filters.gpu === gpu.value
                        ? "border-blue-600 bg-blue-600"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {filters.gpu === gpu.value && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <gpu.icon className={`w-4 h-4 ${
                  filters.gpu === gpu.value ? "text-blue-600" : "text-gray-500"
                }`} />
                <span className={`text-xs ${
                  filters.gpu === gpu.value ? "text-blue-600 font-medium" : "text-gray-700"
                }`}>
                  {gpu.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Uptime */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Uptime</h3>
          <div className="space-y-2">
            {[
              { value: "all", label: "All Uptime", icon: Activity },
              { value: "high", label: "High (90%+)", icon: Activity },
              { value: "medium", label: "Medium (70-90%)", icon: Activity },
              { value: "low", label: "Low (<70%)", icon: Activity },
            ].map((uptime) => (
              <label
                key={uptime.value}
                className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
              >
                <div className="relative">
                  <input
                    type="radio"
                    name="uptime"
                    value={uptime.value}
                    checked={filters.uptime === uptime.value}
                    onChange={(e) =>
                      handleFilterChange("uptime", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                      filters.uptime === uptime.value
                        ? "border-blue-600 bg-blue-600"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {filters.uptime === uptime.value && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <uptime.icon className={`w-4 h-4 ${
                  filters.uptime === uptime.value ? "text-blue-600" : "text-gray-500"
                }`} />
                <span className={`text-xs ${
                  filters.uptime === uptime.value ? "text-blue-600 font-medium" : "text-gray-700"
                }`}>
                  {uptime.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Sort By */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Sort By</h3>
          <div className="relative">
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange("sortBy", e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="uptime">Uptime: High to Low</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Clear Filters Button */}
      {hasActiveFilters && (
        <>
          <div className="w-full h-px bg-gray-200 flex-shrink-0"></div>
          <button
            onClick={clearFilters}
            className="flex items-center justify-center p-2 h-12 w-full text-gray-600 hover:text-gray-900 hover:bg-blue-50 transition-colors duration-200 flex-shrink-0"
            title="Clear all filters"
          >
            <X className="h-4 w-4" />
            <span className="text-sm ml-2">Clear Filters</span>
          </button>
        </>
      )}
    </div>
  );
};

export default MachinesContent;