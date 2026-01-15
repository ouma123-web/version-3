import React, { useState, useCallback, useMemo } from "react";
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
  Tag,
  ChevronDown,
  ChevronUp,
  PlayCircle,
  StopCircle,
  Square,
  FileText,
  Loader2,
} from "lucide-react";
import { RentalWithDetails } from "../../../../types/rental.types";
import { useModal } from "../../../../contexts/ModalContext";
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
  const { openModal } = useModal();
  const { containerProgress, stoppingRentals } = useRental();

  // Get progress for this rental
  const progress = useMemo(() => {
    return containerProgress.get(rental.id);
  }, [containerProgress, rental.id]);

  // Get stage label for progress indicators (generic messages for providers)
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
      case "stopping":
        return "Stopping Container";
      case "stopped":
        return "Container Stopped";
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
    
    // Check for stopping progress (from progress updates)
    if (progress && (progress.stage === "stopping" || progress.stage === "stopped")) {
      return progress.message || "Stopping Container";
    }
    
    if (isStopping) {
      // Show base status with stopping message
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
    
    // Check for stopping progress (from progress updates)
    if (progress && (progress.stage === "stopping" || progress.stage === "stopped")) {
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border border-orange-200 dark:border-orange-800";
    }
    
    if (isStopping) {
      return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border border-orange-200 dark:border-orange-800";
    }
    return getStatusColor(rental.status || "active");
  };

  // Get unified status icon
  const getUnifiedStatusIcon = () => {
    // If status is completed or cancelled, show it immediately (critical state)
    if (rental.status === "completed" || rental.status === "cancelled") {
      return getStatusIcon(rental.status);
    }
    
    // Check for stopping progress (from progress updates)
    if (progress && (progress.stage === "stopping" || progress.stage === "stopped")) {
      return <Loader2 className="w-3 h-3 animate-spin" />;
    }
    
    if (isStopping || (isPending && progress)) {
      return <Loader2 className="w-3 h-3 animate-spin" />;
    }
    return getStatusIcon(rental.status || "active");
  };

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
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 border border-yellow-200 dark:border-yellow-800";
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 border border-green-200 dark:border-green-800";
      case "stopping":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300 border border-orange-200 dark:border-orange-800";
      case "cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 border border-red-200 dark:border-red-800";
      case "completed":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300 border border-gray-200 dark:border-gray-800";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300 border border-gray-200 dark:border-gray-800";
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
  const isStopping = stoppingRentals.has(rental.id);
  // Only calculate duration if rental was started (active time only)
  const actualDuration = rental.started_at
    ? calculateDurationFromTimestamps(rental.started_at, rental.ended_at)
    : 0; // Pending rentals have no active duration
  const totalCost = calculateTotalCost(
    rental.pricing_hourly || 0,
    actualDuration
  );

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-xl hover:border-primary/20 transition-all duration-300 group">
      {/* HEADER SECTION */}
      <div
        id={`rental-header-${rental.id}`}
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-controls={`rental-content-${rental.id}`}
        className="px-6 py-5 border-b border-border bg-card cursor-pointer transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/20 hover:bg-muted/5"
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
            {/* Collapse/Expand Button - Moved to left */}
            <div className="p-1 rounded-md hover:bg-muted/50 transition-colors">
              {isExpanded ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
            <h3 className="text-lg font-semibold text-foreground">
              Machine Rental #{getShortRentalId(rental.id)}
            </h3>
            {/* Unified Status Badge - combines status and progress/stopping messages */}
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${getUnifiedStatusColor()}`}
            >
              {getUnifiedStatusIcon()}
              <span className="ml-1 capitalize">
                {getUnifiedStatusText()}
              </span>
            </span>
          </div>
          <div className="flex items-center space-x-3">
            {/* View Logs Button - Show for pending and active rentals (not when stopping) */}
            {(isPending || isActive) && !isStopping && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openModal({
                    type: "containerLogs",
                    props: {
                      rentalId: rental.id,
                      dockerImage: rental.docker_image || "unknown",
                    },
                  });
                }}
                className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-500 transition-colors duration-200 focus:outline-none flex items-center space-x-2"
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
          {/* SubSection 1: Machine Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2">
              <Server className="w-4 h-4 text-primary" />
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wide">
                Machine Information
              </h4>
            </div>

            <div className="space-y-3 pl-6">
              <div className="flex items-center space-x-2">
                <Gpu className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">GPU:</span>
                <span className="text-sm font-medium text-foreground">
                  {rental.gpu || "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <Cpu className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">CPU:</span>
                <span className="text-sm font-medium text-foreground">
                  {rental.cpu_type
                    ? `${rental.cpu_type} (${rental.cpu_cores} cores)`
                    : "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Location:</span>
                <span className="text-sm font-medium text-foreground">
                  {rental.location_display || "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Uptime:</span>
                <span className="text-sm font-medium text-foreground">
                  {rental.uptime !== null && rental.uptime !== undefined
                    ? `${rental.uptime}%`
                    : "Unknown"}
                </span>
              </div>
            </div>
          </div>

          {/* Minimal Subsection Separator */}
          <div className="border-t border-border/30"></div>

          {/* SubSection 2: Docker & Template Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 pb-2">
              <Tag className="w-4 h-4 text-primary" />
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wide">
                Docker & Template
              </h4>
            </div>

            <div className="space-y-3 pl-6">
              <div className="flex items-center space-x-2">
                <Server className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Template:</span>
                <span className="text-sm font-medium text-foreground">
                  {rental.template_name || "Unknown"}
                </span>
              </div>

              <div className="flex items-center space-x-2">
                <Server className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  Docker Image:
                </span>
                <span className="text-sm font-medium text-foreground font-mono">
                  {rental.docker_image || "Unknown"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER SECTION */}
      <div
        className={`px-6 bg-card transition-all duration-200 ${
          isExpanded ? "py-5 border-t border-border/50" : "py-5 border-t-0"
        }`}
      >
        <div className="flex items-center justify-start">
          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Created:</span>
              <span className="text-sm font-medium text-foreground">
                {formatTimestamp(rental.created_at)}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <PlayCircle className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Started:</span>
              <span className="text-sm font-medium text-foreground">
                {formatTimestamp(rental.started_at)}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <StopCircle className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Ended:</span>
              <span className="text-sm font-medium text-foreground">
                {formatTimestamp(rental.ended_at)}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Duration:</span>
              <span className="text-sm font-medium text-foreground">
                {formatDuration(actualDuration)}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Hourly Rate:
              </span>
              <span className="text-sm font-medium text-foreground">
                ${rental.pricing_hourly?.toFixed(2) || "0.00"}/hr
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                Total Earnings:
              </span>
              <span className="text-sm font-medium text-foreground">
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
