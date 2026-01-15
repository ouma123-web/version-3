import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";
import { useAuth } from "./AuthContext";
import { webSocketService, WebSocketEventHandler } from "../services/websocket";

export interface WebSocketContextType {
  isConnected: boolean;
  currentMachineId: string | null;
  setCurrentMachineId: (machineId: string | null) => void;
  addMessageListener: (listener: WebSocketEventHandler) => void;
  removeMessageListener: (listener: WebSocketEventHandler) => void;
  addEventListener: (listener: WebSocketEventHandler) => void; // Alias for addMessageListener
  removeEventListener: (listener: WebSocketEventHandler) => void; // Alias for removeMessageListener
  subscribeToMachine: (machineId: string) => void;
  unsubscribeFromMachine: (machineId: string) => void;
  connectionInfo: any;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(
  undefined
);

export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error("useWebSocket must be used within a WebSocketProvider");
  }
  return context;
};

interface WebSocketProviderProps {
  children: React.ReactNode;
}

export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({
  children,
}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [currentMachineId, setCurrentMachineId] = useState<string | null>(null);
  const messageListenersRef = useRef<Set<WebSocketEventHandler>>(new Set());
  const { user } = useAuth();

  // Connect to unified WebSocket when user logs in
  useEffect(() => {
    if (user?.id) {
      const userType = user.user_type || "provider";
      console.log(
        "Connecting desktop-agent WebSocket for user:",
        user.id,
        "type:",
        userType
      );
      webSocketService
        .connect(user.id, userType)
        .then(() => {
          console.log(
            "Desktop-agent WebSocket connected:",
            webSocketService.isConnected
          );
          setIsConnected(webSocketService.isConnected);
        })
        .catch((error) => {
          console.error("Failed to connect desktop-agent WebSocket:", error);
        });
    } else {
      console.log("Disconnecting desktop-agent WebSocket - no user");
      webSocketService.disconnect().then(() => {
        setIsConnected(false);
        setCurrentMachineId(null);
      });
    }
  }, [user?.id, user?.user_type]);

  // Handle machine selection - subscribe to specific machine updates
  useEffect(() => {
    if (user?.id && currentMachineId) {
      webSocketService.subscribeToMachine(currentMachineId);
    } else if (currentMachineId) {
      webSocketService.unsubscribeFromMachine(currentMachineId);
    }
  }, [user?.id, currentMachineId]);

  // Set up message listener
  useEffect(() => {
    const handleMessage: WebSocketEventHandler = (message) => {
      messageListenersRef.current.forEach((listener) => {
        try {
          listener(message);
        } catch (error) {
          console.error("Error in WebSocket message listener:", error);
        }
      });
    };

    webSocketService.addEventListener(handleMessage);

    // Monitor connection status
    const statusInterval = setInterval(() => {
      const connected = webSocketService.isConnected;
      setIsConnected(connected);
    }, 2000);

    return () => {
      webSocketService.removeEventListener(handleMessage);
      clearInterval(statusInterval);
    };
  }, []);

  const addMessageListener = useCallback((listener: WebSocketEventHandler) => {
    messageListenersRef.current.add(listener);
    webSocketService.addEventListener(listener);
  }, []);

  const removeMessageListener = useCallback(
    (listener: WebSocketEventHandler) => {
      messageListenersRef.current.delete(listener);
      webSocketService.removeEventListener(listener);
    },
    []
  );

  const subscribeToMachine = useCallback((machineId: string) => {
    webSocketService.subscribeToMachine(machineId);
  }, []);

  const unsubscribeFromMachine = useCallback((machineId: string) => {
    webSocketService.unsubscribeFromMachine(machineId);
  }, []);

  const value: WebSocketContextType = {
    isConnected,
    currentMachineId,
    setCurrentMachineId,
    addMessageListener,
    removeMessageListener,
    addEventListener: addMessageListener, // Alias for compatibility
    removeEventListener: removeMessageListener, // Alias for compatibility
    subscribeToMachine,
    unsubscribeFromMachine,
    connectionInfo: webSocketService.connectionInfo,
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
};
