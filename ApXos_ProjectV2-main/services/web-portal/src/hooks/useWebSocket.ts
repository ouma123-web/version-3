import { useEffect, useRef, useState } from 'react';
import { webSocketService, WebSocketMessage, WebSocketEventHandler } from '../services/websocket';
import { useAuth } from '../contexts/AuthContext';

export const useWebSocket = (onMessage?: WebSocketEventHandler) => {
  const onMessageRef = useRef(onMessage);
  const [isConnected, setIsConnected] = useState(webSocketService.isConnected);
  const { user } = useAuth();

  // Update the ref when onMessage changes
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    // Determine user type based on user data or default to consumer
    const userType = user?.user_type || 'consumer';
    
    // Connect to WebSocket with user ID and type
    if (user?.id) {
      webSocketService.connect(user.id, userType);
      
      // Set up subscriptions based on user type
      if (userType === 'admin') {
        webSocketService.subscribeToUserStatus();
        webSocketService.subscribeToAdminUpdates();
      } else if (userType === 'consumer') {
        // Consumers automatically get machine updates for marketplace
        webSocketService.subscribeToUserStatus();
      }
    } else {
      webSocketService.disconnect();
    }

    // Set up event handler
    const handleMessage: WebSocketEventHandler = (message) => {
      if (onMessageRef.current) {
        onMessageRef.current(message);
      }
    };

    webSocketService.addEventListener(handleMessage);

    // Check connection status periodically and reconnect if needed
    const statusInterval = setInterval(() => {
      const connected = webSocketService.isConnected;
      setIsConnected(connected);
      
      // If not connected and not currently connecting, try to reconnect
      if (!connected && !webSocketService.isConnecting && user?.id) {
        webSocketService.connect(user.id, userType);
      }
    }, 2000);

    // Cleanup on unmount
    return () => {
      webSocketService.removeEventListener(handleMessage);
      clearInterval(statusInterval);
    };
  }, [user?.id, user?.user_type]);

  return {
    isConnected,
    connect: webSocketService.connect.bind(webSocketService),
    disconnect: webSocketService.disconnect.bind(webSocketService),
    subscribeToMachine: webSocketService.subscribeToMachine.bind(webSocketService),
    unsubscribeFromMachine: webSocketService.unsubscribeFromMachine.bind(webSocketService),
    addEventListener: webSocketService.addEventListener.bind(webSocketService),
    removeEventListener: webSocketService.removeEventListener.bind(webSocketService),
    connectionInfo: webSocketService.connectionInfo,
  };
};
