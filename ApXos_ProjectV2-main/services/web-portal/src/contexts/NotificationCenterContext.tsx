import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { useAuth } from "./AuthContext";
import { useWebSocket } from "../hooks/useWebSocket";
import {
  Notification,
  NotificationFilterState,
  RentalNotification,
} from "../types/notification-center.types";
import { getShortRentalId } from "../utils/formatUtils";

interface NotificationCenterContextType {
  notifications: Notification[];
  unreadCount: number;
  filters: NotificationFilterState;
  setFilters: React.Dispatch<React.SetStateAction<NotificationFilterState>>;
  clearFilters: () => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (notificationId: string) => void;
  clearAllNotifications: () => void;
  getFilteredNotifications: () => Notification[];
}

const NotificationCenterContext = createContext<
  NotificationCenterContextType | undefined
>(undefined);

const STORAGE_KEY = "apxos_notifications";

// Load notifications from localStorage
const loadNotificationsFromStorage = (
  userId: string | null
): Notification[] => {
  if (!userId) return [];

  try {
    const stored = localStorage.getItem(`${STORAGE_KEY}_${userId}`);
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.map((n: any) => ({
        ...n,
        timestamp: n.timestamp || new Date(n.createdAt).getTime(),
      }));
    }
  } catch (error) {
    console.error("Failed to load notifications from storage:", error);
  }
  return [];
};

// Save notifications to localStorage
const saveNotificationsToStorage = (
  userId: string | null,
  notifications: Notification[]
): void => {
  if (!userId) return;

  try {
    localStorage.setItem(
      `${STORAGE_KEY}_${userId}`,
      JSON.stringify(notifications)
    );
  } catch (error) {
    console.error("Failed to save notifications to storage:", error);
  }
};

export const NotificationCenterProvider: React.FC<{
  children: ReactNode;
}> = ({ children }) => {
  const { user } = useAuth();
  const { addEventListener, removeEventListener } = useWebSocket();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const hasInitializedRef = useRef(false);

  const [filters, setFilters] = useState<NotificationFilterState>({
    category: "all",
    type: "all",
    readStatus: "all",
    sortBy: "newest",
  });

  // Load notifications from storage on mount and when user changes
  useEffect(() => {
    if (user?.id && !hasInitializedRef.current) {
      const loaded = loadNotificationsFromStorage(user.id);
      setNotifications(loaded);
      hasInitializedRef.current = true;
    } else if (!user?.id) {
      setNotifications([]);
      hasInitializedRef.current = false;
    }
  }, [user?.id]);

  // Save notifications to storage whenever they change
  useEffect(() => {
    if (user?.id && hasInitializedRef.current) {
      saveNotificationsToStorage(user.id, notifications);
    }
  }, [notifications, user?.id]);

  // Create a rental notification
  const createRentalNotification = useCallback(
    (
      type: "success" | "info" | "warning" | "error",
      title: string,
      message: string,
      data: RentalNotification["data"]
    ): RentalNotification => {
      const now = new Date();
      return {
        id: `rental_${data.rentalId}_${now.getTime()}_${Math.random()
          .toString(36)
          .substring(2, 9)}`,
        category: "rental",
        type,
        title,
        message,
        timestamp: now.getTime(),
        isRead: false,
        createdAt: now.toISOString(),
        data,
      };
    },
    []
  );

  // WebSocket event handler for rental notifications
  useEffect(() => {
    // Allow both consumers and admins to receive rental notifications (admins can also rent machines)
    if (
      !user?.id ||
      (user.user_type !== "consumer" && user.user_type !== "admin")
    ) {
      return;
    }

    const handleRentalWebSocketEvent = (message: any) => {
      // Only process rental_started events
      if (message.type !== "rental_started") {
        return;
      }

      // Only process events for the current user (consumer or admin who rented the machine)
      if (!message.data?.user_id || message.data.user_id !== user.id) {
        return;
      }

      // Create notification when rental becomes active
      const rentalData = message.data;
      const shortRentalId = getShortRentalId(rentalData.id);
      const notification = createRentalNotification(
        "success",
        "Rental Notification",
        `Rental #${shortRentalId} is now ready for use`,
        {
          rentalId: rentalData.id,
          rentalStatus: "active",
          templateName: rentalData.template_name,
          gpu: rentalData.gpu,
          providerUsername: rentalData.provider_username,
        }
      );

      setNotifications((prev) => [notification, ...prev]);
    };

    addEventListener(handleRentalWebSocketEvent);

    return () => {
      removeEventListener(handleRentalWebSocketEvent);
    };
  }, [
    user?.id,
    user?.user_type,
    addEventListener,
    removeEventListener,
    createRentalNotification,
  ]);

  // Calculate unread count
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  // Mark notification as read
  const markAsRead = useCallback((notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
    );
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, []);

  // Delete a notification
  const deleteNotification = useCallback((notificationId: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  }, []);

  // Clear all notifications
  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  // Clear filters
  const clearFilters = useCallback(() => {
    setFilters({
      category: "all",
      type: "all",
      readStatus: "all",
      sortBy: "newest",
    });
  }, []);

  // Get filtered notifications
  const getFilteredNotifications = useCallback((): Notification[] => {
    let filtered = [...notifications];

    // Filter by category
    if (filters.category !== "all") {
      filtered = filtered.filter((n) => n.category === filters.category);
    }

    // Filter by type
    if (filters.type !== "all") {
      filtered = filtered.filter((n) => n.type === filters.type);
    }

    // Filter by read status
    if (filters.readStatus === "read") {
      filtered = filtered.filter((n) => n.isRead);
    } else if (filters.readStatus === "unread") {
      filtered = filtered.filter((n) => !n.isRead);
    }

    // Sort
    filtered.sort((a, b) => {
      if (filters.sortBy === "newest") {
        return b.timestamp - a.timestamp;
      } else {
        return a.timestamp - b.timestamp;
      }
    });

    return filtered;
  }, [notifications, filters]);

  return (
    <NotificationCenterContext.Provider
      value={{
        notifications,
        unreadCount,
        filters,
        setFilters,
        clearFilters,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
        getFilteredNotifications,
      }}
    >
      {children}
    </NotificationCenterContext.Provider>
  );
};

export const useNotificationCenter = () => {
  const context = useContext(NotificationCenterContext);
  if (!context) {
    throw new Error(
      "useNotificationCenter must be used within a NotificationCenterProvider"
    );
  }
  return context;
};
