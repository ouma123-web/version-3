import React, { useState } from "react";
import {
  X,
  User,
  Mail,
  Lock,
  UserCheck,
  Shield,
  Cpu,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { apiService } from "../../../../services/api";
import { useAuth } from "../../../../contexts/AuthContext";
import { useNotification } from "../../../../contexts/NotificationContext";
import { CreateUserModalProps } from "../../../../types/user.types";

const CreateAccountModal: React.FC<CreateUserModalProps> = ({
  isOpen,
  onClose,
  onUserCreated,
}) => {
  const { token } = useAuth();
  const { showSuccess, showError } = useNotification();
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    password: "",
    user_type: "consumer" as "consumer" | "admin" | "provider",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);

  // Helper function to render field error
  const renderFieldError = (fieldName: string) => {
    if (errors[fieldName]) {
      return (
        <div
          id={`${fieldName}-error`}
          className="mt-2 flex items-start space-x-2"
          role="alert"
        >
          <AlertCircle
            className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-sm text-red-400">{errors[fieldName]}</p>
        </div>
      );
    }
    return null;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Clear error when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrors({});

    try {
      const response = await apiService.createUser(formData, token!);

      if (response.success) {
        showSuccess("Account created successfully!");
        onUserCreated();
        onClose();
        setFormData({
          first_name: "",
          last_name: "",
          username: "",
          email: "",
          password: "",
          user_type: "consumer",
        });
      } else {
        if (response.fieldErrors) {
          setErrors(response.fieldErrors);
        } else {
          setErrors({
            general: response.message || "Failed to create account",
          });
        }
        showError("Failed to create account");
      }
    } catch (error) {
      setErrors({ general: "An unexpected error occurred" });
      showError("Failed to create account");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
      setFormData({
        first_name: "",
        last_name: "",
        username: "",
        email: "",
        password: "",
        user_type: "consumer",
      });
      setErrors({});
    }
  };

  const getUserTypeIcon = (userType: string) => {
    switch (userType) {
      case "admin":
        return <Shield className="w-4 h-4" />;
      case "provider":
        return <Cpu className="w-4 h-4" />;
      case "consumer":
        return <UserCheck className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-3xl max-h-[90vh] bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              {getUserTypeIcon(formData.user_type)}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                Create New Account
              </h2>
              <p className="text-sm text-muted-foreground">
                Add a new {formData.user_type} to the system
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="p-2 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content - Scrollable */}
        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* General Error Message */}
            {errors.general && (
              <div className="bg-red-50/10 border border-red-500/30 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-400">
                    {errors.general}
                  </p>
                  <p className="text-xs text-red-300/80 mt-1">
                    Please check your input and try again.
                  </p>
                </div>
              </div>
            )}

            {/* User Type */}
            <div>
              <label className="block text-sm font-medium text-white mb-2 text-left">
                Account Type <span className="text-blue-400">*</span>
              </label>
              <div className="relative">
                <select
                  name="user_type"
                  value={formData.user_type}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2.5 border rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 border-gray-600 hover:border-gray-500"
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                  disabled={isLoading}
                >
                  <option value="consumer">Consumer</option>
                  <option value="provider">Provider</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            {/* First Name */}
            <div>
              <label className="block text-sm font-medium text-white mb-2 text-left">
                First Name <span className="text-blue-400">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleInputChange}
                  required
                  aria-invalid={errors.first_name ? "true" : "false"}
                  aria-describedby={
                    errors.first_name ? "first_name-error" : undefined
                  }
                  className={`w-full pl-10 pr-3 py-2.5 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 ${
                    errors.first_name
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                  placeholder="Enter first name"
                  disabled={isLoading}
                />
              </div>
              {renderFieldError("first_name")}
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-sm font-medium text-white mb-2 text-left">
                Last Name <span className="text-blue-400">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleInputChange}
                  required
                  aria-invalid={errors.last_name ? "true" : "false"}
                  aria-describedby={
                    errors.last_name ? "last_name-error" : undefined
                  }
                  className={`w-full pl-10 pr-3 py-2.5 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 ${
                    errors.last_name
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                  placeholder="Enter last name"
                  disabled={isLoading}
                />
              </div>
              {renderFieldError("last_name")}
            </div>

            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-white mb-2 text-left">
                Username <span className="text-blue-400">*</span>
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  required
                  aria-invalid={errors.username ? "true" : "false"}
                  aria-describedby={
                    errors.username ? "username-error" : undefined
                  }
                  className={`w-full pl-10 pr-3 py-2.5 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 ${
                    errors.username
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                  placeholder="Enter username"
                  disabled={isLoading}
                />
              </div>
              {renderFieldError("username")}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-white mb-2 text-left">
                Email <span className="text-blue-400">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  aria-invalid={errors.email ? "true" : "false"}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className={`w-full pl-10 pr-3 py-2.5 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 ${
                    errors.email
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                  placeholder="Enter email address"
                  disabled={isLoading}
                />
              </div>
              {renderFieldError("email")}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-white mb-2 text-left">
                Password <span className="text-blue-400">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  aria-invalid={errors.password ? "true" : "false"}
                  aria-describedby={
                    errors.password ? "password-error" : undefined
                  }
                  className={`w-full pl-10 pr-10 py-2.5 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 ${
                    errors.password
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                  placeholder="Enter password"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-300 transition-colors duration-200"
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {renderFieldError("password")}
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 p-6 border-t border-border bg-muted/30">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
            style={{ backgroundColor: "#333333" }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            style={{ backgroundColor: "#333333" }}
          >
            {isLoading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            )}
            {isLoading ? "Creating Account..." : "Create Account"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateAccountModal;
