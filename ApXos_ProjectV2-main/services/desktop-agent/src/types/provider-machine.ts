// Provider machine types for desktop agent
export interface ProviderMachine {
  id: string;
  provider_id: string;
  
  // Core hardware information (auto-detected, read-only)
  gpu: string;
  cpu_type: string;
  cpu_cores: number;
  uptime: number;
  
  // Location information (auto-detected from IP geolocation)
  location_country: string;
  location_country_code: string;
  location_city: string;
  location_district?: string;
  location_timezone?: string;
  location_display: string; // Display format: "City, Country Code"
  
  // Pricing (user-editable)
  pricing_hourly: number;
  
  // System information (auto-detected)
  system_os?: string;
  system_arch?: string;
  system_ram_gb?: number;
  system_storage_gb?: number;
  
  // Network information
  public_ip?: string;
  network_speed_mbps?: number;
  
  // Machine status and availability
  is_available: boolean;
  last_heartbeat: string;
  status_message: string;
  
  // Timestamps
  created_at: string;
  updated_at: string;
}

export interface CreateMachineRequest {
  // Core hardware information (auto-detected)
  gpu: string;
  cpu: string;
  uptime: number;
  
  // Location information (auto-detected)
  location_city: string;
  location_country: string;
  location_country_code: string;
  location_district?: string;
  location_timezone?: string;
  location_latitude?: number;
  location_longitude?: number;
  location_display: string;
  
  // Pricing (user-editable)
  pricing_hourly: number;
  
  // System information (auto-detected)
  system_os?: string;
  system_arch?: string;
  system_ram_gb?: number;
  system_storage_gb?: number;
  
  // Network information
  public_ip?: string;
  network_speed_mbps?: number;
}

export interface UpdateMachineRequest {
  id: string;
  // Only allow updating pricing and availability
  pricing_hourly?: number;
  is_available?: boolean;
  status_message?: string;
}

export interface LocationSuggestion {
  city: string;
  country: string;
  country_code: string;
  full_name: string; // e.g., "New York, US"
}

export interface MachineFormData {
  // Core hardware information (auto-detected, read-only)
  gpu: string;
  cpu_type: string;
  cpu_cores: number;
  uptime: number;
  
  // Location information (auto-detected)
  location_city: string;
  location_country: string;
  location_country_code: string;
  location_district?: string;
  location_timezone?: string;
  location_latitude?: number;
  location_longitude?: number;
  location_display: string;
  
  // Pricing (user-editable)
  pricing_hourly: number;
  
  // System information (auto-detected)
  system_os?: string;
  system_arch?: string;
  system_ram_gb?: number;
  system_storage_gb?: number;
  
  // Network information
  public_ip?: string;
  network_speed_mbps?: number;
}

export interface MachineFormErrors {
  // Only pricing can have validation errors (other fields are auto-detected)
  pricing_hourly?: string;
}

// System info to machine data conversion
export interface SystemToMachineData {
  gpu: string;
  cpu: string;
  memory: string;
  storage: string;
  network: string;
}
