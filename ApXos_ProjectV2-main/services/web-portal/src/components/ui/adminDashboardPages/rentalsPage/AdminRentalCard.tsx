import React, { useState, useCallback } from "react";
import {
  Calendar,
  Clock,
  DollarSign,
  CheckCircle,
  XCircle,
  AlertCircle,
  Server,
  MapPin,
  Cpu,
  Gpu,
  User,
  Users,
  Tag,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  StopCircle,
  Square,
  FileText,
  Hash,
} from "lucide-react";
import { RentalWithDetails } from "../../../../types/rental.types";
import { getShortRentalId } from "../../../../utils/formatUtils";

interface AdminRentalCardProps {
  rental: RentalWithDetails;
  onStopRental?: (rental: RentalWithDetails) => void;
  defaultExpanded?: boolean;
}

const AdminRentalCard: React.FC<AdminRentalCardProps> = ({
  rental,
  onStopRental,
  defaultExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => !prev);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <AlertCircle className="w-3 h-3" />;
      case "active":
        return <CheckCircle className="w-3 h-3" />;
      case "cancelled":
        return <XCircle className="w-3 h-3" />;
      case "completed":
        return <StopCircle className="w-3 h-3" />;
      default:
        return <AlertCircle className="w-3 h-3" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border border-yellow-200";
      case "active":
        return "bg-green-100 text-green-800 border border-green-200";
      case "cancelled":
        return "bg-red-100 text-red-800 border border-red-200";
      case "completed":
        return "bg-gray-100 text-gray-800 border border-gray-200";
      default:
        return "bg-gray-100 text-gray-800 border border-gray-200";
    }
  };

  const formatDuration = (hours: number) => {
    if (hours < 1) {
      const minutes = Math.round(hours * 60);
      return `${minutes}m`;
    } else {
      const totalHours = Math.floor(hours);
      const minutes = Math.round((hours - totalHours) * 60);

      if (totalHours < 24) {
        return minutes > 0 ? `${totalHours}h ${minutes}m` : `${totalHours}h`;
      } else {
        const days = Math.floor(totalHours / 24);
        const remainingHours = totalHours % 24;
        if (remainingHours === 0) {
          return minutes > 0 ? `${days}d ${minutes}m` : `${days}d`;
        } else {
          return minutes > 0
            ? `${days}d ${remainingHours}h ${minutes}m`
            : `${days}d ${remainingHours}h`;
        }
      }
    }
  };

  const calculateDuration = (createdAt: string) => {
    const now = new Date();
    const created = new Date(createdAt);
    const diffMs = now.getTime() - created.getTime();
    return diffMs / (1000 * 60 * 60); // Convert to hours
  };

  const calculateTotalCost = (pricingHourly: number, durationHours: number) => {
    return pricingHourly * durationHours;
  };

  const formatTimestamp = (timestamp: string | null | undefined) => {
    if (!timestamp) return "-";
    try {
      const date = new Date(timestamp);
      return (
        date.toLocaleDateString() +
        " - " +
        date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    } catch {
      return "-";
    }
  };

  const calculateDurationFromTimestamps = (
    startedAt: string | null | undefined,
    endedAt: string | null | undefined
  ) => {
    if (!startedAt) return 0;

    const start = new Date(startedAt);
    const end = endedAt ? new Date(endedAt) : new Date();
    const diffMs = end.getTime() - start.getTime();
    return diffMs / (1000 * 60 * 60); // Duration in hours
  };

  const isActive = rental.status === "active";
  const isPending = rental.status === "pending";
  const isCancelled = rental.status === "cancelled";
  const isCompleted = rental.status === "completed";

  // Use started_at/ended_at for duration if available, otherwise fall back to created_at
  const actualDuration = rental.started_at
    ? calculateDurationFromTimestamps(rental.started_at, rental.ended_at)
    : calculateDuration(rental.created_at);
  const totalCost = calculateTotalCost(
    rental.pricing_hourly || 0,
    actualDuration
  );

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg hover:border-blue-400 transition-all duration-300 group">
      {/* HEADER SECTION */}
      <div
        id={`rental-header-${rental.id}`}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-controls={`rental-content-${rental.id}`}
        className="px-6 py-5 border-b border-gray-200 bg-white cursor-pointer transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-200 hover:bg-blue-50/30"
        onClick={toggleExpanded}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleExpanded();
          }
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {/* Collapse/Expand Button */}
            <div className="p-1 rounded-md hover:bg-blue-100 transition-colors">
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-blue-600" />
              ) : (
                <ChevronDown className="w-4 h-4 text-blue-600" />
              )}
            </div>
            <h3 className="text-lg font-semibold text-gray-900">
              Machine Rental #{getShortRentalId(rental.id)}
            </h3>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                rental.status || "active"
              )}`}
            >
              {getStatusIcon(rental.status || "active")}
              <span className="ml-1 capitalize">
                {rental.status || "active"}
              </span>
            </span>
          </div>
          <div className="flex items-center space-x-3">
            {/* View Logs Button - Show for pending and active rentals */}
            {(isPending || isActive) && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // TODO: Implement view logs functionality
                  console.log("View logs clicked for rental:", rental.id);
                }}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors duration-200 focus:outline-none flex items-center space-x-2 border border-gray-300"
                title="View Container Logs"
                aria-label={`View logs for rental ${rental.id}`}
              >
                <FileText className="w-5 h-5 stroke-2" />
                <span>Logs</span>
              </button>
            )}

            {/* Stop Button - Show for pending and active rentals */}
            {(isPending || isActive) && onStopRental && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onStopRental(rental);
                }}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-500 transition-colors duration-200 focus:outline-none flex items-center space-x-2"
                title="Stop Rental"
                aria-label={`Stop rental ${rental.id}`}
              >
                <Square className="w-5 h-5 stroke-2" />
                <span>Stop</span>
              </button>
            )}

            {/* No action buttons for cancelled or completed rentals */}
          </div>
        </div>
      </div>

      {/* MAIN CONTENT SECTION */}
      <div
        id={`rental-content-${rental.id}`}
        role="region"
        aria-labelledby={`rental-header-${rental.id}`}
        className={`transition-all duration-200 ease-in-out overflow-hidden ${
          isExpanded
            ? "max-h-[1000px] opacity-100 px-6 py-6"
            : "max-h-0 opacity-0 px-6 py-0"
        }`}
      >
        <div className="flex flex-col justify-center min-h-[200px] space-y-8">
          {/* SubSection 1: User Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                User Information
              </h4>
            </div>

            <div className="space-y-3 pl-6">
              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <User className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Consumer:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.consumer_username || "Unknown"}
                </span>
              </div>
              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <User className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Provider:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.provider_username || "Unknown"}
                </span>
              </div>
            </div>
          </div>

          {/* Minimal Subsection Separator */}
          <div className="border-t border-gray-200"></div>

          {/* SubSection 2: Machine Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2">
              <Server className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                Machine Information
              </h4>
            </div>

            <div className="space-y-3 pl-6">
              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <Gpu className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">GPU:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.gpu || "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <Cpu className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">CPU:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.cpu_type
                    ? `${rental.cpu_type} (${rental.cpu_cores} cores)`
                    : "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <MapPin className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Location:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.location_display || "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <Clock className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Uptime:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.uptime !== null && rental.uptime !== undefined
                    ? `${rental.uptime}%`
                    : "Unknown"}
                </span>
              </div>
            </div>
          </div>

          {/* Minimal Subsection Separator */}
          <div className="border-t border-gray-200"></div>

          {/* SubSection 3: Docker & Template Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2">
              <Tag className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                Docker & Template
              </h4>
            </div>

            <div className="space-y-3 pl-6">
              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <Server className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Template:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.template_name || "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <Server className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">
                  Docker Image:
                </span>
                <span className="text-sm font-medium text-gray-900 font-mono">
                  {rental.docker_image || "Unknown"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER SECTION */}
      <div
        className={`px-6 bg-gray-50 transition-all duration-200 ${
          isExpanded ? "py-5 border-t border-gray-200" : "py-5 border-t-0"
        }`}
      >
        <div className="flex items-center justify-start">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
              <Calendar className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Created:</span>
              <span className="text-sm font-medium text-gray-900">
                {formatTimestamp(rental.created_at)}
              </span>
            </div>

            <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
              <PlayCircle className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Started:</span>
              <span className="text-sm font-medium text-gray-900">
                {formatTimestamp(rental.started_at)}
              </span>
            </div>

            <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
              <StopCircle className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Ended:</span>
              <span className="text-sm font-medium text-gray-900">
                {formatTimestamp(rental.ended_at)}
              </span>
            </div>

            <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Duration:</span>
              <span className="text-sm font-medium text-gray-900">
                {formatDuration(actualDuration)}
              </span>
            </div>

            <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
              <DollarSign className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">
                Hourly Rate:
              </span>
              <span className="text-sm font-medium text-gray-900">
                ${rental.pricing_hourly?.toFixed(2) || "0.00"}/hr
              </span>
            </div>

            <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
              <DollarSign className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Total Cost:</span>
              <span className="text-sm font-medium text-gray-900">
                ${totalCost.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
              <Hash className="w-4 h-4 text-gray-500" />
              <span className="text-sm text-gray-700">Rental ID:</span>
              <span className="text-sm font-medium text-gray-900 font-mono">
                {rental.id}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminRentalCard;