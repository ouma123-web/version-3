import React, { useState } from "react";
import { X, AlertTriangle, Loader2, User, Shield, Cpu } from "lucide-react";
import { BackendUser } from "../../../../types/user.types";
import { apiService } from "../../../../services/api";
import { useAuth } from "../../../../contexts/AuthContext";
import { useNotification } from "../../../../contexts/NotificationContext";

interface DeleteAccountModalProps {
  user: BackendUser;
  onUserDeleted: () => void;
  onClose: () => void;
}

const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  user,
  onUserDeleted,
  onClose,
}) => {
  const { token } = useAuth();
  const { showSuccess, showError } = useNotification();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!token) {
      setError("Authentication required");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.deleteUser(user.id, token);

      if (response.success) {
        showSuccess("Account deleted successfully!");
        onUserDeleted();
        onClose();
      } else {
        setError(response.message || "Failed to delete user");
        showError("Failed to delete account");
      }
    } catch (error) {
      setError("An unexpected error occurred");
      showError("Failed to delete account");
    } finally {
      setIsLoading(false);
    }
  };

  const getUserTypeIcon = (userType: string) => {
    switch (userType) {
      case "admin":
        return <Shield className="w-4 h-4" />;
      case "provider":
        return <Cpu className="w-4 h-4" />;
      case "consumer":
        return <User className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getUserTypeColor = (userType: string) => {
    switch (userType) {
      case "admin":
        return "text-red-400 bg-red-400/10 border-red-400/20";
      case "provider":
        return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      case "consumer":
        return "text-green-400 bg-green-400/10 border-green-400/20";
      default:
        return "text-gray-400 bg-gray-400/10 border-gray-400/20";
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative bg-background border border-border rounded-lg shadow-lg w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">
            Delete User Account
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors duration-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Warning */}
          <div className="flex items-start space-x-4 p-5 bg-destructive/10 border border-destructive/20 rounded-lg">
            <AlertTriangle className="h-6 w-6 text-destructive flex-shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-destructive">
                Are you sure you want to delete this user account?
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                This action cannot be undone. The user account will be
                permanently removed from the system.
              </p>
            </div>
          </div>

          {error && (
            <div className="p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end space-x-4 pt-2">
            <button
              onClick={onClose}
              className="px-6 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors duration-200"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleDelete}
              disabled={isLoading}
              className="px-6 py-2.5 text-sm font-medium bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isLoading ? "Deleting..." : "Delete Account"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteAccountModal;
