// Notification Center Types
// These types are designed to be extensible for future notification types

export type NotificationCategory = 'rental' | 'billing' | 'system' | 'security';

export type NotificationType = 'info' | 'success' | 'warning' | 'error';

export interface BaseNotification {
  id: string;
  category: NotificationCategory;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: number; // Unix timestamp in milliseconds
  isRead: boolean;
  createdAt: string; // ISO string
}

// Rental-specific notification data
export interface RentalNotificationData {
  rentalId: string;
  rentalStatus?: 'pending' | 'active' | 'cancelled' | 'completed';
  templateName?: string;
  gpu?: string;
  providerUsername?: string;
}

// Rental notification extends base with rental-specific data
export interface RentalNotification extends BaseNotification {
  category: 'rental';
  data: RentalNotificationData;
}

// Union type for all notification types (extensible for future types)
export type Notification = RentalNotification; // Add more types here as needed, e.g., | BillingNotification | SystemNotification

// Notification filter state
export interface NotificationFilterState {
  category: 'all' | NotificationCategory;
  type: 'all' | NotificationType;
  readStatus: 'all' | 'read' | 'unread';
  sortBy: 'newest' | 'oldest';
}

