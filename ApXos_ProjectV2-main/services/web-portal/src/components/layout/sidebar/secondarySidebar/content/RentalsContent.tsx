import React, { useState } from "react";
import {
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Calendar,
  X,
  SortAsc,
  SortDesc,
  HardDrive,
  History,
  ChevronDown,
  ChevronUp,
  Cpu,
  MapPin,
  DollarSign,
  Tag,
} from "lucide-react";
import { useRental } from "../../../../../contexts/RentalContext";

const RentalsContent: React.FC = () => {
  const { filters, setFilters, clearFilters } = useRental();

  const [isCurrentRentalsExpanded, setIsCurrentRentalsExpanded] =
    useState(true);
  const [isRentalHistoryExpanded, setIsRentalHistoryExpanded] = useState(true);

  const handleFilterChange = (key: string, value: string | boolean) => {
    setFilters({ ...filters, [key]: value });
  };

  // Check if any filters are active (not default values)
  const hasActiveFilters =
    filters.currentStatus !== "all" ||
    filters.currentTemplate !== "all" ||
    filters.currentGpu !== "all" ||
    filters.currentSortBy !== "newest" ||
    filters.historyStatus !== "all" ||
    filters.historyDateRange !== "all" ||
    filters.historyDuration !== "all" ||
    filters.historyCost !== "all" ||
    filters.historySortBy !== "newest";

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">
          Filter Options
        </h2>
      </div>

      {/* Filter Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Current Rentals Section */}
        <div className="space-y-3">
          <div>
            <button
              onClick={() =>
                setIsCurrentRentalsExpanded(!isCurrentRentalsExpanded)
              }
              className="flex items-center justify-between w-full text-left p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
            >
              <h3 className="text-sm font-medium text-gray-900 flex items-center space-x-2">
                <HardDrive className="w-4 h-4" />
                <span>Current Rentals</span>
              </h3>
              {isCurrentRentalsExpanded ? (
                <ChevronUp className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              )}
            </button>
            {/* Separator line */}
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
                        filters.currentStatus === status.value ? "text-blue-600 font-medium" : "text-gray-900"
                      }`}>
                        {status.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Template Filter for Current */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Template
                </h4>
                <div className="relative">
                  <select
                    value={filters.currentTemplate || "all"}
                    onChange={(e) =>
                      handleFilterChange("currentTemplate", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
                  >
                    <option value="all">All Templates</option>
                    <option value="ubuntu">Ubuntu</option>
                    <option value="windows">Windows</option>
                    <option value="centos">CentOS</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <Tag className="h-3 w-3 text-gray-500" />
                  </div>
                </div>
              </div>

              {/* GPU Filter for Current */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  GPU
                </h4>
                <div className="relative">
                  <select
                    value={filters.currentGpu || "all"}
                    onChange={(e) =>
                      handleFilterChange("currentGpu", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
                  >
                    <option value="all">All GPUs</option>
                    <option value="rtx4090">RTX 4090</option>
                    <option value="rtx4080">RTX 4080</option>
                    <option value="rtx3090">RTX 3090</option>
                    <option value="a100">A100</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <Cpu className="h-3 w-3 text-gray-500" />
                  </div>
                </div>
              </div>

              {/* Sort for Current */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Sort By
                </h4>
                <div className="relative">
                  <select
                    value={filters.currentSortBy || "newest"}
                    onChange={(e) =>
                      handleFilterChange("currentSortBy", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="duration">Duration</option>
                    <option value="cost">Cost</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <SortDesc className="h-3 w-3 text-gray-500" />
                  </div>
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
              <h3 className="text-sm font-medium text-gray-900 flex items-center space-x-2">
                <History className="w-4 h-4" />
                <span>Rental History</span>
              </h3>
              {isRentalHistoryExpanded ? (
                <ChevronUp className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              )}
            </button>
            {/* Separator line */}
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
                    { value: "cancelled", label: "Cancelled", icon: XCircle },
                    { value: "ended", label: "Ended", icon: CheckCircle },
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
                        filters.historyStatus === status.value ? "text-blue-600 font-medium" : "text-gray-900"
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
                        filters.historyDateRange === dateRange.value ? "text-blue-600 font-medium" : "text-gray-900"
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
                <div className="relative">
                  <select
                    value={filters.historyDuration || "all"}
                    onChange={(e) =>
                      handleFilterChange("historyDuration", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
                  >
                    <option value="all">All Durations</option>
                    <option value="under1hour">Under 1 Hour</option>
                    <option value="1-6hours">1-6 Hours</option>
                    <option value="6-24hours">6-24 Hours</option>
                    <option value="1-7days">1-7 Days</option>
                    <option value="over7days">Over 7 Days</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <Clock className="h-3 w-3 text-gray-500" />
                  </div>
                </div>
              </div>

              {/* Cost Filter for History */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Cost Range
                </h4>
                <div className="relative">
                  <select
                    value={filters.historyCost || "all"}
                    onChange={(e) =>
                      handleFilterChange("historyCost", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
                  >
                    <option value="all">All Costs</option>
                    <option value="under10">Under $10</option>
                    <option value="10-50">$10-$50</option>
                    <option value="50-100">$50-$100</option>
                    <option value="100-500">$100-$500</option>
                    <option value="over500">Over $500</option>
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <DollarSign className="h-3 w-3 text-gray-500" />
                  </div>
                </div>
              </div>

              {/* Sort for History */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-gray-700">
                  Sort By
                </h4>
                <div className="relative">
                  <select
                    value={filters.historySortBy || "newest"}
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
                  </select>
                  <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
                    <SortDesc className="h-3 w-3 text-gray-500" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Clear Filters Button - Anchored at bottom */}
      {hasActiveFilters && (
        <>
          {/* Separator */}
          <div className="w-full h-px bg-gray-200 flex-shrink-0"></div>

          {/* Clear Filters Button */}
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

export default RentalsContent;