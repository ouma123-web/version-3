import React, { useState } from "react";
import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  X,
  ChevronDown,
  HardDrive,
  History,
  Cpu,
  MapPin,
  DollarSign,
  Search,
} from "lucide-react";
import { useAdminRental } from "../../../../../contexts/AdminRentalContext";

const AdminRentalsContent: React.FC = () => {
  const { filters, setFilters, clearFilters } = useAdminRental();

  const [isCurrentRentalsExpanded, setIsCurrentRentalsExpanded] =
    useState(true);
  const [isRentalHistoryExpanded, setIsRentalHistoryExpanded] = useState(true);

  const handleFilterChange = (key: string, value: string | boolean) => {
    setFilters({ ...filters, [key]: value });
  };

  // Check if any filters are active (not default values)
  const hasActiveFilters =
    filters.searchQuery !== "" ||
    filters.currentStatus !== "all" ||
    filters.currentGpu !== "all" ||
    filters.currentLocation !== "all" ||
    filters.currentSortBy !== "newest" ||
    filters.historyStatus !== "all" ||
    filters.historyDateRange !== "all" ||
    filters.historyDuration !== "all" ||
    filters.historyCost !== "all" ||
    filters.historySortBy !== "newest";

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Filter Options
        </h2>

        {/* Search */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Search</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search by provider, consumer, template, GPU..."
              value={filters.searchQuery}
              onChange={(e) =>
                handleFilterChange("searchQuery", e.target.value)
              }
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-blue-400 transition-colors"
            />
          </div>
        </div>

        {/* Current Rentals Section */}
        <div className="space-y-3">
          <div>
            <button
              onClick={() =>
                setIsCurrentRentalsExpanded(!isCurrentRentalsExpanded)
              }
              className="flex items-center justify-between w-full text-left p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
            >
              <h3 className="text-sm font-medium text-gray-700 flex items-center space-x-2">
                <HardDrive className="w-4 h-4" />
                <span>Current Rentals</span>
              </h3>
              {isCurrentRentalsExpanded ? (
                <ChevronDown className="w-4 h-4 text-gray-500 transform rotate-180" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              )}
            </button>
            <div className="w-full border-b border-gray-200 mt-3"></div>
          </div>

          {isCurrentRentalsExpanded && (
            <div className="space-y-4">
              {/* Status Filter for Current */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Status
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Current", icon: AlertCircle },
                    { value: "pending", label: "Pending", icon: Clock },
                    { value: "active", label: "Active", icon: CheckCircle },
                  ].map((status) => (
                    <label
                      key={status.value}
                      className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="currentStatus"
                          value={status.value}
                          checked={filters.currentStatus === status.value}
                          onChange={(e) =>
                            handleFilterChange("currentStatus", e.target.value)
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                            filters.currentStatus === status.value
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300 bg-white hover:border-blue-400"
                          }`}
                        >
                          {filters.currentStatus === status.value && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <status.icon className={`w-4 h-4 ${
                        filters.currentStatus === status.value ? "text-blue-600" : "text-gray-500"
                      }`} />
                      <span className={`text-xs ${
                        filters.currentStatus === status.value ? "text-blue-600 font-medium" : "text-gray-700"
                      }`}>
                        {status.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* GPU Filter for Current */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  GPU Type
                </h4>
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
                          name="currentGpu"
                          value={gpu.value}
                          checked={filters.currentGpu === gpu.value}
                          onChange={(e) =>
                            handleFilterChange("currentGpu", e.target.value)
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                            filters.currentGpu === gpu.value
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300 bg-white hover:border-blue-400"
                          }`}
                        >
                          {filters.currentGpu === gpu.value && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <gpu.icon className={`w-4 h-4 ${
                        filters.currentGpu === gpu.value ? "text-blue-600" : "text-gray-500"
                      }`} />
                      <span className={`text-xs ${
                        filters.currentGpu === gpu.value ? "text-blue-600 font-medium" : "text-gray-700"
                      }`}>
                        {gpu.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Location Filter for Current */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Location
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Locations", icon: MapPin },
                    {
                      value: "north-america",
                      label: "North America",
                      icon: MapPin,
                    },
                    { value: "europe", label: "Europe", icon: MapPin },
                    { value: "asia", label: "Asia", icon: MapPin },
                    { value: "africa", label: "Africa", icon: MapPin },
                    {
                      value: "south-america",
                      label: "South America",
                      icon: MapPin,
                    },
                    { value: "oceania", label: "Oceania", icon: MapPin },
                  ].map((location) => (
                    <label
                      key={location.value}
                      className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="currentLocation"
                          value={location.value}
                          checked={filters.currentLocation === location.value}
                          onChange={(e) =>
                            handleFilterChange(
                              "currentLocation",
                              e.target.value
                            )
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                            filters.currentLocation === location.value
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300 bg-white hover:border-blue-400"
                          }`}
                        >
                          {filters.currentLocation === location.value && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <location.icon className={`w-4 h-4 ${
                        filters.currentLocation === location.value ? "text-blue-600" : "text-gray-500"
                      }`} />
                      <span className={`text-xs ${
                        filters.currentLocation === location.value ? "text-blue-600 font-medium" : "text-gray-700"
                      }`}>
                        {location.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Sort for Current */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Sort By
                </h4>
                <div className="relative">
                  <select
                    value={filters.currentSortBy}
                    onChange={(e) =>
                      handleFilterChange("currentSortBy", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="duration">Duration</option>
                    <option value="cost">Cost</option>
                    <option value="provider">Provider</option>
                    <option value="consumer">Consumer</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Rental History Section */}
        <div className="space-y-3">
          <div>
            <button
              onClick={() =>
                setIsRentalHistoryExpanded(!isRentalHistoryExpanded)
              }
              className="flex items-center justify-between w-full text-left p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
            >
              <h3 className="text-sm font-medium text-gray-700 flex items-center space-x-2">
                <History className="w-4 h-4" />
                <span>Rental History</span>
              </h3>
              {isRentalHistoryExpanded ? (
                <ChevronDown className="w-4 h-4 text-gray-500 transform rotate-180" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              )}
            </button>
            <div className="w-full border-b border-gray-200 mt-3"></div>
          </div>

          {isRentalHistoryExpanded && (
            <div className="space-y-4">
              {/* Status Filter for History */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Status
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All History", icon: AlertCircle },
                    {
                      value: "completed",
                      label: "Completed",
                      icon: CheckCircle,
                    },
                    { value: "cancelled", label: "Cancelled", icon: XCircle },
                  ].map((status) => (
                    <label
                      key={status.value}
                      className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="historyStatus"
                          value={status.value}
                          checked={filters.historyStatus === status.value}
                          onChange={(e) =>
                            handleFilterChange("historyStatus", e.target.value)
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                            filters.historyStatus === status.value
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300 bg-white hover:border-blue-400"
                          }`}
                        >
                          {filters.historyStatus === status.value && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <status.icon className={`w-4 h-4 ${
                        filters.historyStatus === status.value ? "text-blue-600" : "text-gray-500"
                      }`} />
                      <span className={`text-xs ${
                        filters.historyStatus === status.value ? "text-blue-600 font-medium" : "text-gray-700"
                      }`}>
                        {status.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Date Range Filter for History */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Date Range
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Time", icon: Calendar },
                    { value: "7days", label: "Last 7 Days", icon: Calendar },
                    { value: "30days", label: "Last 30 Days", icon: Calendar },
                    {
                      value: "3months",
                      label: "Last 3 Months",
                      icon: Calendar,
                    },
                    {
                      value: "6months",
                      label: "Last 6 Months",
                      icon: Calendar,
                    },
                    { value: "1year", label: "Last Year", icon: Calendar },
                  ].map((dateRange) => (
                    <label
                      key={dateRange.value}
                      className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="historyDateRange"
                          value={dateRange.value}
                          checked={filters.historyDateRange === dateRange.value}
                          onChange={(e) =>
                            handleFilterChange(
                              "historyDateRange",
                              e.target.value
                            )
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                            filters.historyDateRange === dateRange.value
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300 bg-white hover:border-blue-400"
                          }`}
                        >
                          {filters.historyDateRange === dateRange.value && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <dateRange.icon className={`w-4 h-4 ${
                        filters.historyDateRange === dateRange.value ? "text-blue-600" : "text-gray-500"
                      }`} />
                      <span className={`text-xs ${
                        filters.historyDateRange === dateRange.value ? "text-blue-600 font-medium" : "text-gray-700"
                      }`}>
                        {dateRange.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Duration Filter for History */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Duration
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Durations", icon: Clock },
                    { value: "under1hour", label: "Under 1 Hour", icon: Clock },
                    { value: "1-6hours", label: "1-6 Hours", icon: Clock },
                    { value: "6-24hours", label: "6-24 Hours", icon: Clock },
                    { value: "1-7days", label: "1-7 Days", icon: Clock },
                    { value: "over7days", label: "Over 7 Days", icon: Clock },
                  ].map((duration) => (
                    <label
                      key={duration.value}
                      className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="historyDuration"
                          value={duration.value}
                          checked={filters.historyDuration === duration.value}
                          onChange={(e) =>
                            handleFilterChange(
                              "historyDuration",
                              e.target.value
                            )
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                            filters.historyDuration === duration.value
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300 bg-white hover:border-blue-400"
                          }`}
                        >
                          {filters.historyDuration === duration.value && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <duration.icon className={`w-4 h-4 ${
                        filters.historyDuration === duration.value ? "text-blue-600" : "text-gray-500"
                      }`} />
                      <span className={`text-xs ${
                        filters.historyDuration === duration.value ? "text-blue-600 font-medium" : "text-gray-700"
                      }`}>
                        {duration.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Cost Filter for History */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Cost Range
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Costs", icon: DollarSign },
                    { value: "under10", label: "Under $10", icon: DollarSign },
                    { value: "10-50", label: "$10-$50", icon: DollarSign },
                    { value: "50-100", label: "$50-$100", icon: DollarSign },
                    { value: "100-500", label: "$100-$500", icon: DollarSign },
                    { value: "over500", label: "Over $500", icon: DollarSign },
                  ].map((cost) => (
                    <label
                      key={cost.value}
                      className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="historyCost"
                          value={cost.value}
                          checked={filters.historyCost === cost.value}
                          onChange={(e) =>
                            handleFilterChange("historyCost", e.target.value)
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                            filters.historyCost === cost.value
                              ? "border-blue-600 bg-blue-600"
                              : "border-gray-300 bg-white hover:border-blue-400"
                          }`}
                        >
                          {filters.historyCost === cost.value && (
                            <div className="w-2 h-2 bg-white rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <cost.icon className={`w-4 h-4 ${
                        filters.historyCost === cost.value ? "text-blue-600" : "text-gray-500"
                      }`} />
                      <span className={`text-xs ${
                        filters.historyCost === cost.value ? "text-blue-600 font-medium" : "text-gray-700"
                      }`}>
                        {cost.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Sort for History */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Sort By
                </h4>
                <div className="relative">
                  <select
                    value={filters.historySortBy}
                    onChange={(e) =>
                      handleFilterChange("historySortBy", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
                  >
                    <option value="newest">Most Recent</option>
                    <option value="oldest">Oldest First</option>
                    <option value="duration">Duration</option>
                    <option value="cost">Cost</option>
                    <option value="status">Status</option>
                    <option value="provider">Provider</option>
                    <option value="consumer">Consumer</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
              </div>
            </div>
          )}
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

export default AdminRentalsContent;