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
  Tag,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  StopCircle,
  Square,
  FileText,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { RentalWithDetails } from "../../../../types/rental.types";
import { useRental } from "../../../../contexts/RentalContext";
import { getShortRentalId } from "../../../../utils/formatUtils";

interface RentalCardProps {
  rental: RentalWithDetails;
  onStopRental?: (rental: RentalWithDetails) => void;
  defaultExpanded?: boolean;
}

const RentalCard: React.FC<RentalCardProps> = ({
  rental,
  onStopRental,
  defaultExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [isLoadingJupyter, setIsLoadingJupyter] = useState(false);
  const { getRentalJupyterUrl, containerProgress, stoppingRentals } =
    useRental();

  // Get progress for this rental
  const progress = containerProgress.get(rental.id);

  // Get stopping state
  const isStopping = stoppingRentals.has(rental.id);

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

  // Get stage label for progress indicators (generic messages for consumers)
  const getStageLabel = (stage: string) => {
    switch (stage) {
      case "pulling":
        return "Pulling Image";
      case "creating":
        return "Creating Container";
      case "starting":
        return "Starting Container";
      case "jupyter_setup":
      case "jupyter_verify":
      case "verifying":
        return "Setting Up Container";
      case "frp_setup":
      case "frp_ready":
        return "Configuring Network";
      case "active":
        return "Ready";
      case "error":
        return "Error";
      case "cancelled":
        return "Cancelled";
      default:
        return "Processing";
    }
  };

  // Get unified status display text
  const getUnifiedStatusText = () => {
    // If status is completed or cancelled, show it immediately (critical state)
    if (rental.status === "completed" || rental.status === "cancelled") {
      return rental.status;
    }

    // Check for stopping progress (from progress updates - matches desktop-agent)
    if (
      progress &&
      (progress.stage === "stopping" || progress.stage === "stopped")
    ) {
      return progress.message || "Stopping Container";
    }

    if (isStopping) {
      // Show base status with stopping message (only if still active)
      const baseStatus = rental.status || "active";
      return `${baseStatus} - Stopping Container`;
    }
    if (isPending && progress) {
      // Show pending status with progress message
      return `${rental.status || "pending"} - ${getStageLabel(progress.stage)}`;
    }
    // Just show the status
    return rental.status || "active";
  };

  // Get unified status color
  const getUnifiedStatusColor = () => {
    // If status is completed or cancelled, show it immediately (critical state)
    if (rental.status === "completed" || rental.status === "cancelled") {
      return getStatusColor(rental.status);
    }

    // Check for stopping progress (from progress updates - matches desktop-agent)
    if (
      progress &&
      (progress.stage === "stopping" || progress.stage === "stopped")
    ) {
      return "bg-orange-100 text-orange-800 border border-orange-200";
    }

    if (isStopping) {
      return "bg-orange-100 text-orange-800 border border-orange-200";
    }
    return getStatusColor(rental.status || "active");
  };

  // Get unified status icon
  const getUnifiedStatusIcon = () => {
    // If status is completed or cancelled, show it immediately (critical state)
    if (rental.status === "completed" || rental.status === "cancelled") {
      return getStatusIcon(rental.status);
    }

    // Check for stopping progress (from progress updates - matches desktop-agent)
    if (
      progress &&
      (progress.stage === "stopping" || progress.stage === "stopped")
    ) {
      return <Loader2 className="w-3 h-3 animate-spin" />;
    }

    if (isStopping || (isPending && progress)) {
      return <Loader2 className="w-3 h-3 animate-spin" />;
    }
    return getStatusIcon(rental.status || "active");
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
  // Only calculate duration if rental was started (active time only)
  const actualDuration = rental.started_at
    ? calculateDurationFromTimestamps(rental.started_at, rental.ended_at)
    : 0; // Pending rentals have no active duration
  const totalCost = calculateTotalCost(
    rental.pricing_hourly || 0,
    actualDuration
  );

  const handleOpenJupyter = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsLoadingJupyter(true);

      try {
        const jupyterUrl = await getRentalJupyterUrl(rental.id);
        if (jupyterUrl) {
          // Open Jupyter Notebook in a new tab
          window.open(jupyterUrl, "_blank", "noopener,noreferrer");
        } else {
          // Error is already set in context, but we can show an alert as well
          alert("Failed to get Jupyter Notebook URL. Please try again later.");
        }
      } catch (error) {
        console.error("Error opening Jupyter Notebook:", error);
        alert("Failed to open Jupyter Notebook. Please try again later.");
      } finally {
        setIsLoadingJupyter(false);
      }
    },
    [rental.id, getRentalJupyterUrl]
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
            {/* Unified Status Badge */}
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getUnifiedStatusColor()}`}
            >
              {getUnifiedStatusIcon()}
              <span className="ml-1 capitalize">{getUnifiedStatusText()}</span>
            </span>
          </div>
          <div className="flex items-center space-x-3">
            {/* Open Jupyter Button - Show only for active rentals (not when stopping) */}
            {isActive && !isStopping && (
              <button
                onClick={handleOpenJupyter}
                disabled={isLoadingJupyter}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-500 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors duration-200 focus:outline-none flex items-center space-x-2"
                title="Open Jupyter Notebook"
                aria-label={`Open Jupyter Notebook for rental ${rental.id}`}
              >
                {isLoadingJupyter ? (
                  <Loader2 className="w-5 h-5 stroke-2 animate-spin" />
                ) : (
                  <ExternalLink className="w-5 h-5 stroke-2" />
                )}
                <span>{isLoadingJupyter ? "Loading..." : "Jupyter"}</span>
              </button>
            )}

            {/* View Logs Button - Show for pending and active rentals (not when stopping) */}
            {(isPending || isActive) && !isStopping && (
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

            {/* Stop Button - Show for pending and active rentals (not when already stopping) */}
            {(isPending || isActive) && !isStopping && onStopRental && (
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
          {/* SubSection 1: Machine Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2">
              <Server className="w-4 h-4 text-blue-600" />
              <h4 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                Machine Information
              </h4>
            </div>

            <div className="space-y-3 pl-6">
              <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-blue-50 transition-colors">
                <User className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Provider:</span>
                <span className="text-sm font-medium text-gray-900">
                  {rental.provider_username || "Unknown"}
                </span>
              </div>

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

          {/* SubSection 2: Docker & Template Information */}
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default RentalCard;