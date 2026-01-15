/**
 * useDockerStatus Hook - React Bit Pattern
 *
 * A custom hook that manages Docker status state and events following React Bits patterns.
 * This separates business logic from UI rendering logic.
 *
 * React Bits Pattern: Custom Hook for State Management
 * Reference: https://reactbits.dev/
 */

import { useEffect, useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import type {
  DockerStatusPayload,
  ProcessedDockerStatus,
} from "../types/hooks/docker";
import { processDockerPayload } from "../types/hooks/docker";

export const useDockerStatus = () => {
  const [docker, setDocker] = useState<ProcessedDockerStatus>({
    status: "Loading",
    color: "#6b7280", // Gray for loading state
    version: null,
    message: null,
  });
  const [isLoading, setIsLoading] = useState(true);

  // React Bit: Memoized status fetcher
  const fetchDockerStatus = useCallback(async () => {
    try {
      const payload = await invoke<DockerStatusPayload>("get_docker_status");
      const processed = processDockerPayload(payload);
      setDocker(processed);
    } catch (error) {
      setDocker({
        status: "Error",
        color: "#ef4444",
        version: null,
        message: "Failed to connect to backend",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // React Bit: Memoized event handler
  const handleDockerStatusChange = useCallback((event: { payload: DockerStatusPayload }) => {
    const processed = processDockerPayload(event.payload);
    setDocker(processed);
  }, []);

  // React Bit: Side effect for initial status
  useEffect(() => {
    fetchDockerStatus();
  }, [fetchDockerStatus]);

  // React Bit: Side effect for event listeners
  useEffect(() => {
    let unlisten: UnlistenFn | undefined;
    
    const setupEventListeners = async () => {
      try {
        unlisten = await listen<DockerStatusPayload>(
          "docker_status_changed",
          handleDockerStatusChange
        );
    } catch (error) {
      // Handle error silently
    }
    };

    setupEventListeners();

    return () => {
      if (unlisten) unlisten();
    };
  }, [handleDockerStatusChange]);

  return { docker, isLoading };
};
