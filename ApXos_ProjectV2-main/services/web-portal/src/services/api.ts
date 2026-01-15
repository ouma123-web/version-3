import { ProviderMachine } from '../types/provider-machine.types';
import { RentalContract, RentalWithDetails, CreateRentalRequest } from '../types/rental.types';

// API service for communicating with the backend
// Use HTTPS in production, HTTP in development with proper fallback
const getApiBaseUrl = () => {
  // Check if we're in development
  if (process.env.NODE_ENV === 'development') {
    // Try HTTPS first, fallback to HTTP
    return 'https://localhost:8080/api';
  }
  return 'https://localhost:8080/api';
};

const API_BASE_URL = getApiBaseUrl();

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
  user_type: 'consumer' | 'admin';
}

export interface LoginResponse {
  token: string;
  user: User;
  session_id: string;
}

class ApiService {
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const requestOptions = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    };

    // Determine protocol based on current page protocol
    // Fallback for older browsers that might not support window.location.protocol
    const isHttps = typeof window !== 'undefined' && 
                   window.location && 
                   window.location.protocol === 'https:';
    const urls = isHttps 
      ? [
          `https://localhost:8080/api${endpoint}`,
          `http://localhost:8080/api${endpoint}`
        ]
      : [
          `http://localhost:8080/api${endpoint}`,
          `https://localhost:8080/api${endpoint}`
        ];

    for (const url of urls) {
      try {
        // Fallback for older browsers that don't support fetch()
        if (typeof fetch === 'undefined') {
          throw new Error('Fetch API not supported - browser too old');
        }
        
        const response = await fetch(url, requestOptions);
        
        if (response.ok) {
          const data = await response.json();
          return data;
        } else if (response.status === 0) {
          // Network error, try next URL
          continue;
        } else {
          // HTTP error, but connection worked
          const data = await response.json();
          return data;
        }
      } catch (error) {
        // Try next URL
        continue;
      }
    }

    // All URLs failed
    return {
      success: false,
      error: 'Unable to connect to server. Please ensure you are using a modern browser (Chrome 60+, Firefox 55+, Safari 11+, Edge 79+).',
    };
  }

  // Web Portal authentication endpoints (Consumer + Admin)
  async register(data: RegisterRequest): Promise<ApiResponse<User>> {
    return this.makeRequest<User>('/auth/web/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async login(data: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    return this.makeRequest<LoginResponse>('/auth/web/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async logout(token: string): Promise<ApiResponse> {
    return this.makeRequest('/auth/web/logout', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  // Machine marketplace endpoints
  async getAvailableMachines(): Promise<ApiResponse<{
    machines: ProviderMachine[];
    count: number;
  }>> {
    return this.makeRequest('/machine/marketplace/list', {
      method: 'GET',
    });
  }

  async getMachineDetails(machineId: string): Promise<ApiResponse<ProviderMachine>> {
    return this.makeRequest(`/machine/marketplace/${machineId}`, {
      method: 'GET',
    });
  }

  // Template endpoints
  async getTemplateInfo(namespace: string, repository: string): Promise<ApiResponse<{
    imagePath: string;
    availableTags: Array<{
      name: string;
      lastUpdated: string;
      imageSize: number;
    }>;
    categories: string[];
  }>> {
    return this.makeRequest(`/templates/${namespace}/${repository}`, {
      method: 'GET',
    });
  }

  // Admin template management endpoints
  async createTemplate(data: {
    name: string;
    description: string;
    docker_namespace: string;
    docker_repository: string;
    categories?: string[];
  }, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest('/template/create', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async getAllTemplates(token: string): Promise<ApiResponse<any[]>> {
    return this.makeRequest('/template/list', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async getTemplateById(id: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/template/${id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async updateTemplate(id: string, data: {
    name: string;
    description: string;
    docker_namespace: string;
    docker_repository: string;
    is_active: boolean;
    categories?: string[];
  }, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/template/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async deleteTemplate(id: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/template/${id}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async toggleTemplateStatus(id: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/template/${id}/toggle`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  // Consumer template access
  async getActiveTemplates(): Promise<ApiResponse<any[]>> {
    return this.makeRequest('/template/active', {
      method: 'GET',
    });
  }

  // Admin user management
  async getAllUsers(token: string): Promise<ApiResponse<any[]>> {
    return this.makeRequest('/admin/users', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async createUser(data: {
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    password: string;
    user_type: 'consumer' | 'admin' | 'provider';
  }, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest('/admin/users', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async updateUser(userId: string, data: {
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    password?: string;
    user_type: 'consumer' | 'admin' | 'provider';
  }, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/admin/users/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async deleteUser(userId: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/admin/users/${userId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  // Admin machine management
  async getAllMachines(token: string): Promise<ApiResponse<ProviderMachine[]>> {
    return this.makeRequest('/admin/machines', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  // Admin rental management
  async getAllRentals(token: string): Promise<ApiResponse<RentalWithDetails[]>> {
    return this.makeRequest('/admin/rentals', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async stopRentalAsAdmin(rentalId: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/admin/rentals/${rentalId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async updateMachinePricing(machineId: string, pricing: number, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/admin/machines/${machineId}/pricing`, {
      method: 'PUT',
      body: JSON.stringify({ pricing_hourly: pricing }),
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async deleteMachine(machineId: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/admin/machines/${machineId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async toggleMachineAvailability(machineId: string, providerId: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/machine/${machineId}/toggle-availability`, {
      method: 'POST',
      body: JSON.stringify({ provider_id: providerId }),
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async checkProviderOnlineStatus(providerId: string, token: string): Promise<ApiResponse<{provider_id: string, provider_username: string, is_online: boolean}>> {
    return this.makeRequest(`/admin/providers/${providerId}/online-status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  // Rental management endpoints
  async createRental(data: CreateRentalRequest, token: string): Promise<ApiResponse<RentalContract>> {
    return this.makeRequest('/rental/web/rentals', {
      method: 'POST',
      body: JSON.stringify(data),
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async getUserRentals(token: string): Promise<ApiResponse<{
    rentals: RentalWithDetails[];
    count: number;
  }>> {
    return this.makeRequest('/rental/web/rentals', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async getRentalDetails(rentalId: string, token: string): Promise<ApiResponse<RentalContract>> {
    return this.makeRequest(`/rental/web/rentals/${rentalId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async stopRental(rentalId: string, token: string): Promise<ApiResponse<any>> {
    return this.makeRequest(`/rental/web/rentals/${rentalId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

  async getRentalJupyterUrl(rentalId: string, token: string): Promise<ApiResponse<{
    jupyter_url: string;
    rental_id: string;
  }>> {
    return this.makeRequest(`/rental/web/rentals/${rentalId}/jupyter-url`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
  }

}

export const apiService = new ApiService();
