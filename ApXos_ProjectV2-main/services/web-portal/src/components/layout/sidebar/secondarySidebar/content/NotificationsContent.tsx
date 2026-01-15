import React, { useState } from "react";
import {
  Bell,
  CheckCircle,
  AlertCircle,
  Info,
  XCircle,
  X,
  Check,
  Trash2,
  Clock,
  HardDrive,
  ChevronDown,
  ChevronUp,
  Filter,
  CheckCheck,
} from "lucide-react";
import { useNotificationCenter } from "../../../../../contexts/NotificationCenterContext";
import {
  Notification,
  NotificationCategory,
} from "../../../../../types/notification-center.types";

const NotificationsContent: React.FC = () => {
  const {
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
  } = useNotificationCenter();

  const [isFiltersExpanded, setIsFiltersExpanded] = useState(false);

  const filteredNotifications = getFilteredNotifications();

  const handleFilterChange = (key: keyof typeof filters, value: any) => {
    setFilters({ ...filters, [key]: value });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "success":
        return CheckCircle;
      case "error":
        return XCircle;
      case "warning":
        return AlertCircle;
      default:
        return Info;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "success":
        return "text-green-500";
      case "error":
        return "text-red-500";
      case "warning":
        return "text-yellow-500";
      default:
        return "text-blue-500";
    }
  };

  const hasActiveFilters =
    filters.category !== "all" ||
    filters.type !== "all" ||
    filters.readStatus !== "all" ||
    filters.sortBy !== "newest";

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-foreground text-center flex items-center justify-center gap-2 flex-1">
        Notifications
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 text-xs font-medium bg-primary text-primary-foreground rounded-full">
                {unreadCount}
              </span>
            )}
      </h2>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-6">
        {/* Filters Section */}
      <div className="space-y-3">
          <div>
            <button
              onClick={() => setIsFiltersExpanded(!isFiltersExpanded)}
              className="flex items-center justify-between w-full text-left"
            >
              <h3 className="text-sm font-medium text-foreground flex items-center space-x-2">
                <Filter className="w-4 h-4" />
                <span>Filters</span>
              </h3>
              {isFiltersExpanded ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
            {/* Separator line */}
            <div className="w-full border-b border-border/60 mt-3"></div>
          </div>

          {isFiltersExpanded && (
            <div className="space-y-4">
              {/* Category Filter */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground">
                  Category
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Categories", icon: Bell },
                    { value: "rental", label: "Rentals", icon: HardDrive },
                  ].map((category) => (
                    <label
                      key={category.value}
                      className="flex items-center space-x-3 cursor-pointer"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="category"
                          value={category.value}
                          checked={filters.category === category.value}
                          onChange={(e) =>
                            handleFilterChange("category", e.target.value)
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center ${
                            filters.category === category.value
                              ? "border-foreground bg-foreground"
                              : "border-border bg-muted"
                          }`}
                        >
                          {filters.category === category.value && (
                            <div className="w-2 h-2 bg-background rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <category.icon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-xs text-foreground">
                        {category.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Type Filter */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground">
                  Type
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Types", icon: Bell },
                    { value: "success", label: "Success", icon: CheckCircle },
                    { value: "info", label: "Info", icon: Info },
                    { value: "warning", label: "Warning", icon: AlertCircle },
                    { value: "error", label: "Error", icon: XCircle },
                  ].map((type) => (
                    <label
                      key={type.value}
                      className="flex items-center space-x-3 cursor-pointer"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="type"
                          value={type.value}
                          checked={filters.type === type.value}
                          onChange={(e) =>
                            handleFilterChange("type", e.target.value)
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center ${
                            filters.type === type.value
                              ? "border-foreground bg-foreground"
                              : "border-border bg-muted"
                          }`}
                        >
                          {filters.type === type.value && (
                            <div className="w-2 h-2 bg-background rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <type.icon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-xs text-foreground">
                        {type.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Read Status Filter */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground">
                  Status
                </h4>
                <div className="space-y-2">
                  {[
                    { value: "all", label: "All Status", icon: Bell },
                    { value: "unread", label: "Unread", icon: AlertCircle },
                    { value: "read", label: "Read", icon: CheckCircle },
                  ].map((status) => (
                    <label
                      key={status.value}
                      className="flex items-center space-x-3 cursor-pointer"
                    >
                      <div className="relative">
                        <input
                          type="radio"
                          name="readStatus"
                          value={status.value}
                          checked={filters.readStatus === status.value}
                          onChange={(e) =>
                            handleFilterChange("readStatus", e.target.value)
                          }
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 border-2 rounded-full flex items-center justify-center ${
                            filters.readStatus === status.value
                              ? "border-foreground bg-foreground"
                              : "border-border bg-muted"
                          }`}
                        >
                          {filters.readStatus === status.value && (
                            <div className="w-2 h-2 bg-background rounded-full"></div>
                          )}
                        </div>
                      </div>
                      <status.icon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-xs text-foreground">
                        {status.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Sort By */}
              <div className="space-y-2">
                <h4 className="text-xs font-medium text-muted-foreground">
                  Sort By
                </h4>
                <div className="relative">
                  <select
                    value={filters.sortBy}
                    onChange={(e) =>
                      handleFilterChange("sortBy", e.target.value)
                    }
                    className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground text-xs appearance-none cursor-pointer"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                  <Clock className="absolute right-3 top-1/2 transform -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Notifications Section */}
        <div className="space-y-2">
          {filteredNotifications.length === 0 ? (
            <div className="py-8 text-center">
              <Bell className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-xs text-muted-foreground">
                {notifications.length === 0
                  ? "No notifications yet"
                  : "No notifications match your filters"}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notification) => {
              const TypeIcon = getTypeIcon(notification.type);
              const typeColor = getTypeColor(notification.type);

              return (
                <div
                  key={notification.id}
                  className={`group relative w-full rounded-lg border transition-all duration-200 ${
                    !notification.isRead
                      ? "bg-muted/50 border-primary/30 shadow-sm"
                      : "bg-muted/20 border-border hover:bg-muted/30"
                  }`}
                >
                  {/* Section 1: Title */}
                  <div className="px-4 pt-3 pb-2 border-b border-border/50">
                    <div className="flex items-center gap-2">
                      {/* Type Icon */}
                      <div className={`flex-shrink-0 ${typeColor}`}>
                        <TypeIcon className="w-4 h-4" />
                      </div>
                      <h4 className="text-sm font-semibold text-foreground flex-1">
                        {notification.title}
                      </h4>
                    </div>
                  </div>

                  {/* Section 2: Message */}
                  <div className="px-4 py-3">
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {notification.message}
                    </p>
                  </div>

                  {/* Section 3: Mark as Read - Expand on hover for unread notifications */}
                  {!notification.isRead && (
                    <div className="overflow-hidden transition-all duration-300 ease-in-out border-t border-border/50 group-hover:max-h-20 max-h-0">
                      <div className="px-4 pb-3 pt-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notification.id);
                          }}
                          className="w-full px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors flex items-center justify-center gap-2"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Mark as read</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Clear Filters Button - Anchored at bottom */}
      {hasActiveFilters && (
        <>
          {/* Separator */}
          <div className="w-full h-px bg-border flex-shrink-0"></div>

          {/* Clear Filters Button */}
          <button
            onClick={clearFilters}
            className="flex items-center justify-center p-2 h-12 w-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-200 flex-shrink-0"
            title="Clear all filters"
          >
            <X className="h-4 w-4" />
            <span className="text-sm ml-2">Clear Filters</span>
          </button>
        </>
      )}

      {/* Mark All as Read Button - Only show if there are unread notifications */}
      {unreadCount > 0 && (
        <>
          {/* Separator */}
          <div className="w-full h-px bg-border flex-shrink-0"></div>

          {/* Mark All as Read Button */}
          <button
            onClick={markAllAsRead}
            className="flex items-center justify-center p-2 h-12 w-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-200 flex-shrink-0"
            title="Mark all notifications as read"
          >
            <CheckCheck className="h-4 w-4" />
            <span className="text-sm ml-2">Mark all as read</span>
          </button>
        </>
      )}
    </div>
  );
};

export default NotificationsContent;
