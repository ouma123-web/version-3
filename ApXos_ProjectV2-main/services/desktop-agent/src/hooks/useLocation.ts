/**
 * useLocation Hook - React Bit Pattern
 *
 * A custom hook that manages geographical location detection.
 * This separates business logic from UI rendering logic.
 *
 * React Bits Pattern: Custom Hook for State Management
 * Reference: https://reactbits.dev/
 */

import { useEffect, useState, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";

export interface LocationData {
  city: string;
  country: string;
  country_code: string;
  region: string;
  timezone: string;
  isLoading: boolean;
  error: string | null;
}

export const useLocation = () => {
  const [location, setLocation] = useState<LocationData>({
    city: "",
    country: "",
    country_code: "",
    region: "",
    timezone: "",
    isLoading: true,
    error: null,
  });

  // React Bit: Memoized location fetcher
  const fetchLocation = useCallback(async () => {
    try {
      setLocation(prev => ({ ...prev, isLoading: true, error: null }));
      
      // Call the Tauri command to get real geographical location
      const locationData = await invoke<LocationData>("get_geographical_location");
      
      setLocation({
        city: locationData.city,
        country: locationData.country,
        country_code: locationData.country_code,
        region: locationData.region,
        timezone: locationData.timezone,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      setLocation(prev => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : "Failed to detect location",
      }));
    }
  }, []);

  // React Bit: Side effect for initial location fetch
  useEffect(() => {
    fetchLocation();
  }, [fetchLocation]);

  // React Bit: Memoized refresh function
  const refresh = useCallback(() => {
    fetchLocation();
  }, [fetchLocation]);

  return { location, refresh };
};
