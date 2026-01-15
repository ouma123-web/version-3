import React from "react";
import {
  Users,
  Shield,
  Cpu,
  UserCheck,
  Search,
  X,
  ChevronDown,
  Wifi,
  WifiOff,
  SortDesc,
  Calendar,
  Clock,
} from "lucide-react";
import { useAccounts } from "../../../../../contexts/AccountsContext";

const AccountsContent: React.FC = () => {
  const { filters, setFilters, clearFilters } = useAccounts();

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  // Check if any filters are active (not default values)
  const hasActiveFilters =
    filters.searchTerm !== "" ||
    filters.userType !== "all" ||
    filters.onlineStatus !== "all" ||
    filters.dateRange !== "all" ||
    filters.sortBy !== "newest";

  return (
    <div className="h-full flex flex-col bg-white border-r border-gray-200">
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-6">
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
              placeholder="Search by name, email, or username..."
              value={filters.searchTerm}
              onChange={(e) => handleFilterChange("searchTerm", e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 hover:border-blue-400 transition-colors"
            />
          </div>
        </div>

        {/* User Type */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">User Type</h3>
          <div className="space-y-2">
            {[
              { value: "all", label: "All Users", icon: Users },
              { value: "admin", label: "Administrators", icon: Shield },
              { value: "provider", label: "Providers", icon: Cpu },
              { value: "consumer", label: "Consumers", icon: UserCheck },
            ].map((type) => (
              <label
                key={type.value}
                className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
              >
                <div className="relative">
                  <input
                    type="radio"
                    name="userType"
                    value={type.value}
                    checked={filters.userType === type.value}
                    onChange={(e) =>
                      handleFilterChange("userType", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                      filters.userType === type.value
                        ? "border-blue-600 bg-blue-600"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {filters.userType === type.value && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <type.icon className={`w-4 h-4 ${
                  filters.userType === type.value ? "text-blue-600" : "text-gray-500"
                }`} />
                <span className={`text-xs ${
                  filters.userType === type.value ? "text-blue-600 font-medium" : "text-gray-700"
                }`}>
                  {type.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Online Status */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Online Status</h3>
          <div className="space-y-2">
            {[
              { value: "all", label: "All Status", icon: Users },
              { value: "online", label: "Online", icon: Wifi },
              { value: "offline", label: "Offline", icon: WifiOff },
            ].map((status) => (
              <label
                key={status.value}
                className="flex items-center space-x-3 cursor-pointer p-2 rounded-lg hover:bg-blue-50 transition-colors duration-200"
              >
                <div className="relative">
                  <input
                    type="radio"
                    name="onlineStatus"
                    value={status.value}
                    checked={filters.onlineStatus === status.value}
                    onChange={(e) =>
                      handleFilterChange("onlineStatus", e.target.value)
                    }
                    className="sr-only"
                  />
                  <div
                    className={`w-4 h-4 border-2 rounded-full flex items-center justify-center transition-colors ${
                      filters.onlineStatus === status.value
                        ? "border-blue-600 bg-blue-600"
                        : "border-gray-300 bg-white hover:border-blue-400"
                    }`}
                  >
                    {filters.onlineStatus === status.value && (
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    )}
                  </div>
                </div>
                <status.icon className={`w-4 h-4 ${
                  filters.onlineStatus === status.value ? "text-blue-600" : "text-gray-500"
                }`} />
                <span className={`text-xs ${
                  filters.onlineStatus === status.value ? "text-blue-600 font-medium" : "text-gray-700"
                }`}>
                  {status.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Date Range */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-gray-700">Date Range</h3>
          <div className="relative">
            <select
              value={filters.dateRange}
              onChange={(e) => handleFilterChange("dateRange", e.target.value)}
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-lg text-gray-900 text-xs appearance-none cursor-pointer hover:border-blue-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-colors"
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>
            <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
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
              <option value="name-asc">Name A-Z</option>
              <option value="name-desc">Name Z-A</option>
              <option value="email-asc">Email A-Z</option>
              <option value="email-desc">Email Z-A</option>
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

export default AccountsContent;