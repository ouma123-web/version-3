import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { apiService, User } from "../services/api";

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; message?: string }>;
  register: (data: {
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    password: string;
    confirm_password: string;
  }) => Promise<{
    success: boolean;
    message?: string;
    fieldErrors?: Record<string, string>;
  }>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing authentication on mount
  useEffect(() => {
    const storedToken = localStorage.getItem("apxos_token");
    const storedUser = localStorage.getItem("apxos_user");

    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      } catch (error) {
        // Clear invalid data
        localStorage.removeItem("apxos_token");
        localStorage.removeItem("apxos_user");
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // Use unified web login endpoint (handles both consumer and admin)
      const response = await apiService.login({ email, password });

      if (response.success && response.data) {
        const { token: newToken, user: userData, session_id } = response.data;

        // Store in state
        setToken(newToken);
        setUser(userData);

        // Store in localStorage
        localStorage.setItem("apxos_token", newToken);
        localStorage.setItem("apxos_user", JSON.stringify(userData));

        // Store session_id for WebSocket connection
        if (session_id) {
          localStorage.setItem("apxos_session_id", session_id);
        }

        return { success: true, message: response.message };
      } else {
        return {
          success: false,
          message: response.message || response.error || "Login failed",
        };
      }
    } catch (error) {
      return { success: false, message: "An unexpected error occurred" };
    }
  };

  const register = async (data: {
    first_name: string;
    last_name: string;
    username: string;
    email: string;
    password: string;
    confirm_password: string;
  }) => {
    try {
      const response = await apiService.register(data);

      if (response.success && response.data) {
        // Return success without automatically logging in
        return {
          success: true,
          message: response.message || "Account created successfully",
        };
      } else {
        return {
          success: false,
          message: response.message || response.error || "Registration failed",
          fieldErrors: response.fieldErrors,
        };
      }
    } catch (error) {
      return { success: false, message: "An unexpected error occurred" };
    }
  };

  const logout = async () => {
    try {
      // Call logout API if we have a token
      if (token) {
        await apiService.logout(token);
      }
    } catch (error) {
      // Ignore logout API errors - still clear local state
      console.error("Logout API error:", error);
    } finally {
      // Always clear local state
      setUser(null);
      setToken(null);
      localStorage.removeItem("apxos_token");
      localStorage.removeItem("apxos_user");
      localStorage.removeItem("apxos_session_id");
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated: !!user && !!token,
    isLoading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
