import React from "react";
import {
  Search,
  X,
  ChevronDown,
  Eye,
  EyeOff,
  FileText,
} from "lucide-react";
import { useTemplate } from "../../../../../contexts/TemplateContext";

const TemplatesContent: React.FC = () => {
  const { filters, setFilters, clearFilters } = useTemplate();

  const handleFilterChange = (key: string, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  // Check if any filters are active (not default values)
  const hasActiveFilters =
    filters.searchTerm !== "" ||
    filters.status !== "all" ||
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
              placeholder="Search by name, description..."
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
              { value: "all", label: "All Templates", icon: FileText },
              { value: "active", label: "Active", icon: Eye },
              { value: "inactive", label: "Inactive", icon: EyeOff },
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
              <option value="status">Status: Active First</option>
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

export default TemplatesContent;