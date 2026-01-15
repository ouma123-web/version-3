// Provider machine interface matching C++ backend schema
export interface ProviderMachine {
  storage_gb: number;
  memory_gb: number;
  id: string;
  provider_id: string;
  provider_username: string; // From JOIN with users table
  
  // Core hardware information (auto-detected, read-only)
  gpu: string; // GPU model (e.g., "GeForce RTX 3050 Laptop GPU")
  cpu_type: string; // CPU type (e.g., "12th Gen Intel(R) Core(TM) i5-12450H")
  cpu_cores: number; // CPU cores count (e.g., 12)
  uptime: number; // Uptime percentage (0-100)
  
  // Location information (auto-detected from IP geolocation)
  location_country: string;
  location_country_code: string;
  location_city: string;
  location_district: string; // Now required (not optional)
  location_timezone: string; // Now required (not optional)
  location_display: string; // Display format: "City, Country" (e.g., "Tunis, Tunisia")
  
  // Pricing (user-editable)
  pricing_hourly: number; // Hourly rate in USD
  
  // Machine status and availability
  is_available: boolean;
  last_heartbeat: string;
  status_message: string;
  
  // Timestamps
  created_at: string;
  updated_at: string;
}
