import React, { useEffect, useState, useRef } from "react";
import { X } from "lucide-react";
import { useModal } from "../../contexts/ModalContext";
import { listen } from "@tauri-apps/api/event";

interface ProgressUpdate {
  rental_id: string;
  stage: string;
  message: string;
  progress?: number;
  timestamp: string;
}

interface ContainerLogsModalProps {
  isOpen: boolean;
  rentalId: string;
  dockerImage: string;
}

const ContainerLogsModal: React.FC<ContainerLogsModalProps> = ({
  isOpen,
  rentalId,
  dockerImage,
}) => {
  const { closeModal } = useModal();
  const [logs, setLogs] = useState<ProgressUpdate[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const terminalRef = useRef<HTMLDivElement>(null);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [currentProgress, setCurrentProgress] = useState<number>(0);
  const [currentStage, setCurrentStage] = useState<string>("initializing");

  // Store logs in a ref to persist across modal close/reopen
  const logsRef = useRef<ProgressUpdate[]>([]);

  // Clear logs when rental changes
  useEffect(() => {
    logsRef.current = [];
    setLogs([]);
    setIsInitializing(true);
    setStartTime(null);
  }, [rentalId]);

  // Helper function to estimate remaining time
  const estimateRemainingTime = (progress: number) => {
    if (!startTime || progress <= 0) return null;

    const elapsed = (Date.now() - startTime) / 1000; // seconds
    const rate = progress / elapsed; // progress per second
    const remaining = (1 - progress) / rate; // seconds remaining

    if (remaining < 60) {
      return `${Math.round(remaining)}s`;
    } else if (remaining < 3600) {
      return `${Math.round(remaining / 60)}m`;
    } else {
      return `${Math.round(remaining / 3600)}h`;
    }
  };

  // Helper function to get stage message
  const getStageMessage = (stage: string) => {
    switch (stage) {
      case "pulling":
        return "Pulling Docker image...";
      case "creating":
        return "Creating container...";
      case "starting":
        return "Starting container...";
      case "verifying":
        return "Verifying container...";
      case "running":
        return "Container is running!";
      default:
        return "Processing...";
    }
  };

  // Professional progress bar component
  const ProgressBar = ({
    progress,
    stage,
    message,
  }: {
    progress: number;
    stage: string;
    message: string;
  }) => {
    const getStageColor = (stage: string) => {
      switch (stage) {
        case "pulling":
          return "bg-blue-500";
        case "creating":
          return "bg-yellow-500";
        case "starting":
          return "bg-orange-500";
        case "verifying":
          return "bg-purple-500";
        case "running":
          return "bg-green-500";
        default:
          return "bg-gray-500";
      }
    };

    const getStageIcon = (stage: string) => {
      switch (stage) {
        case "pulling":
          return "⬇️";
        case "creating":
          return "🔨";
        case "starting":
          return "🚀";
        case "verifying":
          return "🔍";
        case "running":
          return "✅";
        default:
          return "⏳";
      }
    };

    return (
      <div className="mb-4 p-3 bg-gray-900 rounded-lg border border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <span className="text-lg">{getStageIcon(stage)}</span>
            <span className="text-sm text-gray-300">{message}</span>
          </div>
          <div className="text-sm text-gray-400">
            {Math.round(progress * 100)}%
            {startTime && estimateRemainingTime(progress) && (
              <span className="ml-2 text-gray-500">
                ~{estimateRemainingTime(progress)} left
              </span>
            )}
          </div>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
          <div
            className={`h-2 rounded-full transition-all duration-500 ease-out ${getStageColor(
              stage
            )}`}
            style={{ width: `${progress * 100}%` }}
          >
            <div className="h-full bg-gradient-to-r from-transparent via-white to-transparent opacity-30 animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  };

  // Listen for real-time progress updates
  useEffect(() => {
    if (!isOpen) return;

    let unlisten: (() => void) | undefined;

    const setupEventListener = async () => {
      try {
        unlisten = await listen<ProgressUpdate>(
          "container-progress",
          (event) => {
            const progress = event.payload;
            // Only process events for this specific rental
            if (progress.rental_id === rentalId) {
              // Set start time for first progress event
              if (
                !startTime &&
                progress.progress !== undefined &&
                progress.progress > 0
              ) {
                setStartTime(Date.now());
              }

              // Update current progress and stage
              if (progress.progress !== undefined) {
                setCurrentProgress(progress.progress);
                setCurrentStage(progress.stage);
              }

              setLogs((prev) => {
                // Check for duplicates based on message and timestamp
                const isDuplicate = prev.some(
                  (log) =>
                    log.message === progress.message &&
                    log.timestamp === progress.timestamp &&
                    log.stage === progress.stage
                );

                if (isDuplicate) {
                  return prev;
                }

                // Only add meaningful log entries (not every progress update)
                const shouldAddLog =
                  progress.stage === "error" ||
                  progress.stage === "active" ||
                  progress.message.includes("Successfully") ||
                  progress.message.includes("Container") ||
                  progress.message.includes("$ docker") ||
                  progress.message.includes("Docker:") ||
                  progress.message.includes("Failed");

                if (!shouldAddLog) {
                  return prev;
                }

                const newLogs = [...prev, progress];
                logsRef.current = newLogs; // Store in ref for persistence
                return newLogs;
              });
              setIsInitializing(false);
            }
          }
        );
      } catch (error) {
        console.error("Failed to setup progress listener:", error);
      }
    };

    setupEventListener();

    return () => {
      if (unlisten) {
        unlisten();
      }
    };
  }, [isOpen]);

  // Auto-scroll to bottom when new logs arrive
  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  // Initialize with starting message or restore previous logs
  useEffect(() => {
    if (isOpen) {
      if (logsRef.current.length > 0) {
        // Restore previous logs
        setLogs(logsRef.current);
        setIsInitializing(false);
      } else {
        // First time opening - show initial message
        const initialLog = {
          rental_id: rentalId,
          stage: "initializing",
          message: `Starting container setup for rental ${rentalId}`,
          timestamp: new Date().toISOString(),
        };
        setLogs([initialLog]);
        logsRef.current = [initialLog];
        setIsInitializing(true);
      }
    }
  }, [isOpen, rentalId]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && isOpen) {
        closeModal();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, closeModal]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={closeModal}
      />

      {/* Modal */}
      <div className="relative w-full max-w-6xl h-[80vh] bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header Section */}
        <div className="flex items-center justify-between p-6 border-b border-border flex-shrink-0">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              Container Logs
            </h2>
          </div>
        </div>

        {/* Terminal Section */}
        <div
          ref={terminalRef}
          className="flex-1 bg-black p-4 font-mono text-sm text-green-400 overflow-y-auto scroll-smooth min-h-0 border border-gray-700"
        >
          <div className="space-y-1">
            {/* Professional Progress Bar */}
            {currentProgress > 0 && currentProgress < 1 && (
              <ProgressBar
                progress={currentProgress}
                stage={currentStage}
                message={getStageMessage(currentStage)}
              />
            )}

            {/* Log Messages */}
            {logs.map((log, index) => {
              const getLogColor = (stage: string) => {
                switch (stage) {
                  case "initializing":
                    return "text-blue-400";
                  case "pulling":
                    return "text-yellow-400";
                  case "creating":
                    return "text-orange-400";
                  case "starting":
                    return "text-purple-400";
                  case "verifying":
                    return "text-cyan-400";
                  case "running":
                    return "text-green-400";
                  case "active":
                    return "text-green-500";
                  case "error":
                    return "text-red-400";
                  default:
                    return "text-gray-400";
                }
              };

              return (
                <div key={index} className={`${getLogColor(log.stage)} py-1`}>
                  <span className="text-green-400">$</span>{" "}
                  <span>{log.message}</span>
                </div>
              );
            })}

            {/* Completion Message */}
            {currentProgress === 1 && currentStage === "running" && (
              <div className="text-green-500 py-2 border-t border-gray-700 mt-4">
                <span className="text-green-400">$</span>{" "}
                <span className="font-semibold">
                  ✓ Container setup complete!
                </span>
              </div>
            )}

            {isInitializing && (
              <div className="text-gray-500 mt-2">
                <span className="text-green-400">$</span>{" "}
                <span className="animate-pulse">█</span> Waiting for container
                setup...
              </div>
            )}
          </div>
        </div>

        {/* Footer Section */}
        <div className="flex items-center justify-end gap-4 p-6 border-t border-border bg-muted/30">
          <button
            onClick={closeModal}
            className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 flex items-center space-x-2"
            style={{ backgroundColor: "#333333" }}
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ContainerLogsModal;
