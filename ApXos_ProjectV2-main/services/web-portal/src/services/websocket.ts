// Unified WebSocket service for real-time updates
export interface WebSocketMessage {
  type: 'machine_registered' | 'machine_unregistered' | 'machine_updated' | 'machine_availability_changed' | 'user_status_changed' | 'subscription_confirmed' | 'pong' | 'rental_created' | 'rental_started' | 'rental_stopped' | 'rental_updated' | 'rental_progress';
  data: any;
  target?: 'all' | 'user' | 'machine' | 'admin';
  machine_id?: string;
  user_id?: string;
}

export interface MachineRegisteredData {
  id: string;
  provider_id: string;
  provider_username: string;
  gpu: string;
  cpu_type: string;
  cpu_cores: number;
  memory_gb: number;
  storage_gb: number;
  location_city: string;
  location_country: string;
  location_country_code: string;
  location_display: string;
  pricing_hourly: number;
  is_available: boolean;
  status_message: string;
  uptime: number;
  created_at: string;
  updated_at: string;
}

export interface MachineUnregisteredData {
  machine_id: string;
}

export interface MachineAvailabilityChangedData {
  id: string;
  is_available: boolean;
  status_message: string;
  updated_at: string;
}

export type WebSocketEventHandler = (message: WebSocketMessage) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private baseReconnectDelay = 1000;
  private maxReconnectDelay = 10000;
  private eventHandlers: Set<WebSocketEventHandler> = new Set();
  private _isConnecting = false;
  private _isConnected = false;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private connectionCheckInterval: NodeJS.Timeout | null = null;
  private userId: string | null = null;
  private userType: string = 'consumer';
  private subscriptions: {
    machines: Set<string>;
    userStatus: boolean;
    adminUpdates: boolean;
  } = {
    machines: new Set(),
    userStatus: false,
    adminUpdates: false
  };

  connect(userId?: string, userType: string = 'consumer'): void {
    if (this._isConnecting || this._isConnected) {
      return;
    }

    // Store user info
    this.userId = userId || null;
    this.userType = userType;

    // Clean up existing connection
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    this._isConnecting = true;
    
    // Build WebSocket URL with parameters
    const params = new URLSearchParams();
    if (this.userId) params.append('user_id', this.userId);
    params.append('user_type', this.userType);
    
    // Determine protocol based on current page protocol
    // Fallback for older browsers that might not support window.location.protocol
    const isHttps = typeof window !== 'undefined' && 
                   window.location && 
                   window.location.protocol === 'https:';
    const wsUrls = isHttps
      ? [
          `wss://localhost:8080/ws/machines?${params.toString()}`,
          `ws://localhost:8080/ws/machines?${params.toString()}`
        ]
      : [
          `ws://localhost:8080/ws/machines?${params.toString()}`,
          `wss://localhost:8080/ws/machines?${params.toString()}`
        ];
    
    this.tryWebSocketConnection(wsUrls, 0);
  }

  private tryWebSocketConnection(urls: string[], index: number): void {
    if (index >= urls.length) {
      this._isConnecting = false;
      return;
    }

    const wsUrl = urls[index];
    
    // Check WebSocket support for older browsers
    if (typeof WebSocket === 'undefined') {
      this._isConnecting = false;
      return;
    }
    
    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log("WebSocket connected successfully:", wsUrl);
        this._isConnecting = false;
        this._isConnected = true;
        this.reconnectAttempts = 0;
        
        // Start heartbeat to keep connection alive
        this.startHeartbeat();
        
        // Start connection monitoring
        this.startConnectionMonitoring();
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          console.log("WebSocket message received:", message);
          this.handleMessage(message);
        } catch (error) {
          console.error("WebSocket message parse error:", error);
        }
      };

      this.ws.onclose = (event) => {
        this._isConnecting = false;
        this._isConnected = false;
        
        // Stop heartbeat and monitoring
        this.stopHeartbeat();
        this.stopConnectionMonitoring();
        
        // Only attempt reconnect if it wasn't a clean close
        if (event.code !== 1000) {
          this.attemptReconnect();
        }
      };

      this.ws.onerror = (error) => {
        this._isConnecting = false;
        // Try next URL
        this.tryWebSocketConnection(urls, index + 1);
      };

    } catch (error) {
      this._isConnecting = false;
      // Try next URL
      this.tryWebSocketConnection(urls, index + 1);
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.stopHeartbeat();
    this.stopConnectionMonitoring();
    this._isConnected = false;
    this._isConnecting = false;
  }

  // Smart subscription management
  subscribeToMachine(machineId: string): void {
    if (!this.ws || !this._isConnected) {
      console.warn("Cannot subscribe to machine: WebSocket not connected");
      return;
    }

    this.subscriptions.machines.add(machineId);
    
    this.send({
      action: 'subscribe',
      subscribe_type: 'machine',
      target_id: machineId
    });
    
    console.log(`Subscribed to machine: ${machineId}`);
  }

  unsubscribeFromMachine(machineId: string): void {
    if (!this.ws || !this._isConnected) {
      return;
    }

    this.subscriptions.machines.delete(machineId);
    
    this.send({
      action: 'unsubscribe',
      subscribe_type: 'machine',
      target_id: machineId
    });
    
    console.log(`Unsubscribed from machine: ${machineId}`);
  }

  subscribeToUserStatus(): void {
    this.subscriptions.userStatus = true;
    console.log("Subscribed to user status updates");
  }

  subscribeToAdminUpdates(): void {
    this.subscriptions.adminUpdates = true;
    console.log("Subscribed to admin updates");
  }

  // Event handling
  addEventListener(handler: WebSocketEventHandler): void {
    this.eventHandlers.add(handler);
  }

  removeEventListener(handler: WebSocketEventHandler): void {
    this.eventHandlers.delete(handler);
  }

  private handleMessage(message: WebSocketMessage): void {
    console.log("WebSocket service handling message:", message, "to", this.eventHandlers.size, "handlers");
    
    // Smart message filtering based on subscriptions and user type
    if (this.shouldHandleMessage(message)) {
      // Notify all event handlers
      this.eventHandlers.forEach(handler => {
        try {
          handler(message);
        } catch (error) {
          console.error("Error in WebSocket message handler:", error);
        }
      });
    } else {
      console.log("Message filtered out based on subscriptions:", message.type);
    }
  }

  private shouldHandleMessage(message: WebSocketMessage): boolean {
    // Always handle system messages
    if (message.type === 'subscription_confirmed' || message.type === 'pong') {
      return true;
    }

    // Handle user status changes if subscribed
    if (message.type === 'user_status_changed') {
      return this.subscriptions.userStatus || this.userType === 'admin';
    }

    // Handle machine messages based on subscriptions
    if (message.type === 'machine_registered' || message.type === 'machine_unregistered') {
      return this.userType === 'consumer' || this.userType === 'admin';
    }

    if (message.type === 'machine_updated') {
      // Check if we're subscribed to this specific machine
      if (message.machine_id && this.subscriptions.machines.has(message.machine_id)) {
        return true;
      }
      
      // Or if we're a consumer/admin (for marketplace updates)
      return this.userType === 'consumer' || this.userType === 'admin';
    }

    // Handle rental events - all users should receive rental updates
    if (message.type === 'rental_created' || message.type === 'rental_started' || 
        message.type === 'rental_stopped' || message.type === 'rental_updated' ||
        message.type === 'rental_progress') {
      return true; // All connected users receive rental updates
    }

    return false;
  }

  private send(data: any): void {
    if (this.ws && this._isConnected) {
      this.ws.send(JSON.stringify(data));
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this._isConnected && this.userId) {
        this.send({
          action: 'ping',
          user_id: this.userId
        });
        console.log("Sent heartbeat ping for user:", this.userId);
      }
    }, 60000); // Send ping every 60 seconds
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private startConnectionMonitoring(): void {
    if (this.connectionCheckInterval) {
      clearInterval(this.connectionCheckInterval);
    }

    this.connectionCheckInterval = setInterval(() => {
      if (!this._isConnected && !this._isConnecting) {
        console.log("Connection lost, attempting to reconnect...");
        this.attemptReconnect();
      }
    }, 10000); // Check every 10 seconds
  }

  private stopConnectionMonitoring(): void {
    if (this.connectionCheckInterval) {
      clearInterval(this.connectionCheckInterval);
      this.connectionCheckInterval = null;
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      return;
    }

    if (this._isConnecting) {
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(
      this.baseReconnectDelay * Math.pow(2, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    );

    setTimeout(() => {
      if (!this._isConnected && !this._isConnecting) {
        this.connect(this.userId || undefined, this.userType);
      }
    }, delay);
  }

  // Getters
  get isConnected(): boolean {
    return this._isConnected;
  }

  get isConnecting(): boolean {
    return this._isConnecting;
  }

  get connectionInfo(): { userId: string | null; userType: string; subscriptions: any } {
    return {
      userId: this.userId,
      userType: this.userType,
      subscriptions: {
        machines: Array.from(this.subscriptions.machines),
        userStatus: this.subscriptions.userStatus,
        adminUpdates: this.subscriptions.adminUpdates
      }
    };
  }
}

// Export singleton instance
export const webSocketService = new WebSocketService();