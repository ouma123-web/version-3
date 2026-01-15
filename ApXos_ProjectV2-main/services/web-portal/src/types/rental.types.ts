// Rental contract interface matching C++ backend schema
export interface RentalContract {
  id: string;
  provider_machine_id: string;
  provider_id: string;
  user_id: string;
  template_id: string;
  docker_image: string;
  created_at: string;
  updated_at: string;
}

// Extended rental with additional information for display
export interface RentalWithDetails extends RentalContract {
  // Rental lifecycle timestamps
  started_at?: string | null;
  ended_at?: string | null;
  
  // Machine information (from JOIN with provider_machines) - now directly from backend
  gpu?: string;
  cpu_type?: string;
  cpu_cores?: number;
  location_display?: string;
  location_city?: string;
  location_country?: string;
  pricing_hourly?: number;
  uptime?: number;
  status_message?: string;
  
  // Display information (from JOINs with users and templates)
  provider_username?: string;
  consumer_username?: string;
  template_name?: string;
  template_description?: string;
  template_categories?: string[];
  
  // Computed fields
  duration_hours?: number;
  total_cost?: number;
  status?: 'pending' | 'active' | 'cancelled' | 'completed';
}

// Container progress update (for real-time setup progress)
export interface ContainerProgressUpdate {
  rental_id: string;
  stage: string;
  message: string;
  progress?: number;
  timestamp: string;
}

// Rental creation request
export interface CreateRentalRequest {
  provider_machine_id: string;
  template_id: string;
  docker_image: string;
}

// Rental filter state
export interface RentalFilterState {
  showCurrent: boolean;
  showHistory: boolean;
  // Current Rentals filters
  currentStatus: "all" | "pending" | "active";
  currentTemplate: string;
  currentGpu: string;
  currentSortBy: "newest" | "oldest" | "duration" | "cost";
  // Rental History filters
  historyStatus: "all" | "cancelled" | "completed";
  historyDateRange: "all" | "7days" | "30days" | "3months" | "6months" | "1year";
  historyDuration: string;
  historyCost: string;
  historySortBy: "newest" | "oldest" | "duration" | "cost" | "status";
  // Legacy filters (for backward compatibility)
  status: "all" | "active" | "completed" | "cancelled";
  dateRange: "7days" | "30days" | "all";
  sortBy: "newest" | "oldest" | "duration" | "cost";
}

// Rental context type
export interface RentalContextType {
  // State
  rentals: RentalWithDetails[];
  isLoading: boolean;
  error: string | null;
  
  // Container setup progress tracking
  containerProgress: Map<string, ContainerProgressUpdate>;
  
  // Stopping rentals tracking
  stoppingRentals: Set<string>;
  
  // Filters
  filters: RentalFilterState;
  setFilters: React.Dispatch<React.SetStateAction<RentalFilterState>>;
  clearFilters: () => void;
  
  // Actions
  createRental: (request: CreateRentalRequest) => Promise<boolean>;
  stopRental: (rentalId: string) => Promise<boolean>;
  getRentalJupyterUrl: (rentalId: string) => Promise<string | null>;
  refreshRentals: () => Promise<void>;
  
  // Refresh callback
  onRefresh: (() => void) | null;
  setOnRefresh: (callback: (() => void) | null) => void;
  
  // Filtered data
  getFilteredCurrentRentals: () => RentalWithDetails[];
  getFilteredRentalHistory: () => RentalWithDetails[];
}
