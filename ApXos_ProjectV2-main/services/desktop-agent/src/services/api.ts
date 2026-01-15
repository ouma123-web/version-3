// API service for communicating with the backend via Tauri commands
import { invoke } from '@tauri-apps/api/core';

export interface RegisterRequest {
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  password: string;
  confirm_password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export interface User {
  id: string;
  email: string;
  username: string;
  user_type: 'provider';
}

export interface LoginResponse {
  token: string;
  user: User;
  session_id: string;
}

export interface MachineRegistrationData {
  gpu: string;
  cpu_type: string;
  cpu_cores: number;
  uptime: number;
  location_country: string;
  location_country_code: string;
  location_city: string;
  location_district: string;
  location_timezone: string;
  location_display: string;
  pricing_hourly: number;
  is_available?: boolean; // Optional - defaults to true
  status_message?: string; // Optional - defaults to "Online"
}

export interface Machine {
  id: string;
  gpu: string;
  cpu_type: string;
  cpu_cores: number;
  uptime: number;
  location_country: string;
  location_country_code: string;
  location_city: string;
  location_district: string;
  location_timezone: string;
  location_display: string;
  pricing_hourly: number;
  is_available: boolean;
  last_heartbeat: string;
  status_message: string;
  created_at: string;
  updated_at: string;
}

export interface RegistrationResponse {
  success: boolean;
  machine_id?: string;
  message: string;
  error?: string;
}

class ApiService {
  // Desktop Agent authentication endpoints (Provider + Admin) using Tauri commands
  async register(data: RegisterRequest): Promise<ApiResponse<User>> {
    try {
      const response = await invoke<ApiResponse<User>>('register_agent', { data });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Registration failed',
        fieldErrors: undefined,
      };
    }
  }

  async login(data: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    try {
      const response = await invoke<ApiResponse<LoginResponse>>('login_agent', { data });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Login failed',
        fieldErrors: undefined,
      };
    }
  }

  async logout(token: string): Promise<ApiResponse> {
    try {
      const response = await invoke<ApiResponse>('logout_agent', { token });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Logout failed',
      };
    }
  }

  // Token validation using Tauri command
  async validateToken(token: string): Promise<boolean> {
    try {
      await invoke('validate_token', { token });
      return true;
    } catch (error) {
      return false;
    }
  }

  // Machine registration using Tauri command
  async registerMachine(data: MachineRegistrationData, providerId: string): Promise<RegistrationResponse> {
    try {
      const response = await invoke<RegistrationResponse>('register_machine_command', { 
        data, 
        providerId 
      });
      return response;
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Machine registration failed',
        error: 'registration_failed',
      };
    }
  }

  // Fetch provider machines using Tauri command
  async getProviderMachines(providerId: string): Promise<Machine[]> {
    try {
      const machines = await invoke<Machine[]>('get_provider_machines_command', { 
        providerId 
      });
      return machines;
    } catch (error) {
      return [];
    }
  }

  // Toggle machine availability using Tauri command
  async toggleMachineAvailability(machineId: string, providerId: string, token: string): Promise<ApiResponse<{is_available: boolean, status_message: string, action: string}>> {
    try {
      const response = await invoke<ApiResponse<{is_available: boolean, status_message: string, action: string}>>('toggle_machine_availability_command', { 
        machineId,
        providerId,
        token
      });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to toggle availability',
      };
    }
  }

  // Update machine using Tauri command
  async updateMachine(machineId: string, providerId: string, updateData: {pricing_hourly?: number, is_available?: boolean, status_message?: string}, token: string): Promise<ApiResponse> {
    try {
      const response = await invoke<ApiResponse>('update_machine_command', { 
        machineId,
        providerId,
        updateData,
        token
      });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update machine',
      };
    }
  }

  // Unregister machine using Tauri command
  async unregisterMachine(machineId: string, providerId: string, token: string): Promise<ApiResponse> {
    try {
      const response = await invoke<ApiResponse>('unregister_machine_command', { 
        machineId,
        providerId,
        token
      });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to unregister machine',
      };
    }
  }

  // Rental management endpoints
  async getProviderRentals(token: string): Promise<ApiResponse<{rentals: any[], count: number}>> {
    try {
      const response = await invoke<ApiResponse<{rentals: any[], count: number}>>('get_provider_rentals_command', { token });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch rentals',
      };
    }
  }

  async getProviderRentalDetails(token: string, rentalId: string): Promise<ApiResponse<any>> {
    try {
      const response = await invoke<ApiResponse<any>>('get_provider_rental_details_command', { token, rentalId });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch rental details',
      };
    }
  }

  async startRentalExecution(token: string, rentalId: string): Promise<ApiResponse<any>> {
    try {
      const response = await invoke<ApiResponse<any>>('start_rental_execution_command', { token, rentalId });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to start rental',
      };
    }
  }

  async stopRentalExecution(token: string, rentalId: string): Promise<ApiResponse> {
    try {
      const response = await invoke<ApiResponse>('stop_rental_execution_command', { token, rentalId });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to stop rental',
      };
    }
  }

  // Container management
  async setupRentalContainer(imageName: string, rentalId: string, providerToken: string): Promise<ApiResponse<string>> {
    try {
      const response = await invoke<ApiResponse<string>>('setup_rental_container_command', { 
        imageName, 
        rentalId,
        providerToken 
      });
      
      // The Tauri command now returns the proper ApiResponse format
      return response as ApiResponse<string>;
    } catch (error) {
      console.error(`Tauri command failed:`, error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to setup container',
      };
    }
  }

  async cleanupRentalContainer(containerId: string, imageName: string, rentalId: string, token: string): Promise<ApiResponse> {
    try {
      const response = await invoke<ApiResponse>('cleanup_rental_container_command', { 
        containerId, 
        imageName,
        rentalId,
        providerToken: token
      });
      return response;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to cleanup container',
      };
    }
  }



  // Jupyter notebook management
  async setupJupyterNotebook(_containerId: string, _image: string, _tag: string): Promise<JupyterInfo | null> {
    try {
      // Note: Jupyter setup is not implemented yet - return placeholder
      console.warn('Jupyter setup not implemented yet');
      return null;
    } catch (error) {
      console.error('Failed to setup Jupyter notebook:', error);
      return null;
    }
  }

  async getJupyterStatus(_containerId: string): Promise<JupyterInfo | null> {
    try {
      // Note: Jupyter status is not implemented yet - return placeholder
      console.warn('Jupyter status not implemented yet');
      return null;
    } catch (error) {
      console.error('Failed to get Jupyter status:', error);
      return null;
    }
  }

}

export const apiService = new ApiService();

