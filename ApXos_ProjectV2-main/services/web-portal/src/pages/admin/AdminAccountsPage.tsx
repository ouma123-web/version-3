import React, { useState, useEffect, useCallback } from "react";
import { Plus, Loader2, Edit, Trash2, Search, Filter, Users, UserCheck, Shield, Cpu, Globe, Activity, Mail, Calendar } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useModal } from "../../contexts/ModalContext";
import { useAccounts } from "../../contexts/AccountsContext";
import { useWebSocket } from "../../hooks/useWebSocket";
import { apiService } from "../../services/api";
import { BackendUser } from "../../types/user.types";

// Particle component for header background
const Particle: React.FC<{ delay: number; duration: number; size: string }> = ({ delay, duration, size }) => (
  <div
    className="absolute rounded-full opacity-20"
    style={{
      width: size,
      height: size,
      background: "radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 70%)",
      animation: `float ${duration}s ease-in-out ${delay}s infinite`,
      left: `${Math.random() * 100}%`,
      top: `${Math.random() * 100}%`,
    }}
  />
);

const AdminAccountsPage: React.FC = () => {
  const { token } = useAuth();
  const { openModal } = useModal();
  const { filters, setFilters, clearFilters } = useAccounts();
  const [users, setUsers] = useState<BackendUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    if (!token) return;

    try {
      setIsLoading(true);
      setError(null);
      const response = await apiService.getAllUsers(token);

      if (response.success && response.data) {
        setUsers(response.data);
      } else {
        setError(response.message || "Failed to load users");
      }
    } catch (error) {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // WebSocket message handler for real-time user status updates
  const handleWebSocketMessage = useCallback((message: any) => {
    console.log("AdminAccountsPage received WebSocket message:", message);

    if (message.type === "user_status_changed") {
      const { user_id, is_online } = message.data;
      console.log(
        `User ${user_id} status changed to ${is_online ? "online" : "offline"}`
      );

      setUsers((prevUsers) => {
        const updatedUsers = prevUsers.map((user) =>
          user.id === user_id ? { ...user, is_online } : user
        );
        console.log("Updated users list:", updatedUsers);
        return updatedUsers;
      });
    }
  }, []);

  // Connect to WebSocket for real-time updates
  useWebSocket(handleWebSocketMessage);

  const handleUserCreated = () => {
    loadUsers();
  };

  const handleCreateAccount = () => {
    openModal({
      type: "createAccount",
      props: {
        onUserCreated: handleUserCreated,
      },
    });
  };

  const handleEditUser = (user: BackendUser) => {
    openModal({
      type: "editAccount",
      props: {
        user: user,
        onUserUpdated: handleUserCreated,
      },
    });
  };

  const handleDeleteUser = (user: BackendUser) => {
    openModal({
      type: "deleteAccount",
      props: {
        user,
        onUserDeleted: () => {
          loadUsers();
        },
      },
    });
  };

  const getUserTypeGradient = (userType: string) => {
    switch (userType) {
      case "admin":
        return "from-red-500 via-red-600 to-red-500";
      case "provider":
        return "from-blue-500 via-blue-600 to-blue-500";
      case "consumer":
        return "from-green-500 via-green-600 to-green-500";
      default:
        return "from-gray-500 via-gray-600 to-gray-500";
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
        return <Users className="w-4 h-4" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Filter and sort users based on current filters
  const filteredUsers = users
    .filter((user) => {
      const matchesSearch =
        user.first_name
          .toLowerCase()
          .includes(filters.searchTerm.toLowerCase()) ||
        user.last_name
          .toLowerCase()
          .includes(filters.searchTerm.toLowerCase()) ||
        user.username
          .toLowerCase()
          .includes(filters.searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(filters.searchTerm.toLowerCase());

      const matchesUserType =
        filters.userType === "all" || user.user_type === filters.userType;

      const matchesOnlineStatus =
        filters.onlineStatus === "all" ||
        (filters.onlineStatus === "online" && user.is_online) ||
        (filters.onlineStatus === "offline" && !user.is_online);

      const matchesDateRange = filters.dateRange === "all" || true;

      return (
        matchesSearch &&
        matchesUserType &&
        matchesOnlineStatus &&
        matchesDateRange
      );
    })
    .sort((a, b) => {
      switch (filters.sortBy) {
        case "newest":
          return (
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );
        case "oldest":
          return (
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        case "name-asc":
          return `${a.first_name} ${a.last_name}`.localeCompare(
            `${b.first_name} ${b.last_name}`
          );
        case "name-desc":
          return `${b.first_name} ${b.last_name}`.localeCompare(
            `${a.first_name} ${a.last_name}`
          );
        case "email-asc":
          return a.email.localeCompare(b.email);
        case "email-desc":
          return b.email.localeCompare(a.email);
        default:
          return 0;
      }
    });

  // Calculate statistics
  const totalUsers = users.length;
  const onlineUsers = users.filter(user => user.is_online).length;
  const adminCount = users.filter(user => user.user_type === "admin").length;
  const providerCount = users.filter(user => user.user_type === "provider").length;
  const consumerCount = users.filter(user => user.user_type === "consumer").length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
        <div className="flex items-center justify-center min-h-[600px]">
          <div className="text-center">
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-xl opacity-30 animate-pulse" />
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center">
                <Users className="w-10 h-10 text-white" />
              </div>
            </div>
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600 text-lg font-medium">Loading User Management...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(20px, -20px) rotate(90deg); }
          50% { transform: translate(-20px, 20px) rotate(180deg); }
          75% { transform: translate(20px, 20px) rotate(270deg); }
        }
        
        @keyframes shimmer-slow {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        
        @keyframes pulse-slow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        
        .animate-shimmer-slow {
          animation: shimmer-slow 4s infinite;
        }
        
        .animate-pulse-slow {
          animation: pulse-slow 3s ease-in-out infinite;
        }
      `}</style>

      <div className="max-w-8xl mx-auto space-y-10">
        {/* Enhanced Header with Particle Animation */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-12 text-white">
          {/* Animated particles */}
          {[...Array(15)].map((_, i) => (
            <Particle
              key={i}
              delay={i * 0.2}
              duration={8 + Math.random() * 4}
              size={`${10 + Math.random() * 30}px`}
            />
          ))}
          
          {/* Animated gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer-slow" />
          
          {/* Floating decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-48 translate-x-48 blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full translate-y-40 -translate-x-40 blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }} />
          <div className="absolute top-1/2 left-1/4 w-64 h-64 bg-gradient-to-r from-blue-400/10 to-red-400/10 rounded-full blur-2xl animate-pulse-slow" style={{ animationDelay: '2s' }} />
          
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-8">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-3xl px-8 py-4 mb-6 border border-white/20">
                  <Users className="h-10 w-10 text-white" />
                  <h1 className="text-5xl font-black tracking-tight">
                    User Management
                  </h1>
                </div>
                <p className="text-blue-100 text-xl max-w-3xl leading-relaxed">
                  Manage user accounts, monitor activity, and control access across the platform
                </p>
              </div>
              
              <div className="flex gap-6">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center hover:scale-105 transition-all duration-300">
                  <div className="text-4xl font-black mb-2">
                    {totalUsers}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Total Users
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center hover:scale-105 transition-all duration-300">
                  <div className="text-4xl font-black mb-2">
                    {onlineUsers}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Online Now
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-6 mt-10">
              <button
                onClick={handleCreateAccount}
                className="group/btn relative flex items-center gap-4 px-10 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                <Plus className="h-6 w-6 relative z-10" />
                <span className="relative z-10">Create New Account</span>
              </button>
            </div>
          </div>
        </div>

        {/* Enhanced Stats Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {[
            { 
              label: "Total Users", 
              value: totalUsers,
              icon: Users,
              gradient: "from-blue-500 to-blue-600",
              glow: "blue",
              subtitle: "All Registered Accounts",
              size: "text-3xl"
            },
            { 
              label: "Active Users", 
              value: onlineUsers,
              icon: Activity,
              gradient: "from-green-500 to-green-600",
              glow: "green",
              subtitle: "Currently Online",
              size: "text-3xl"
            },
            { 
              label: "Administrators", 
              value: adminCount,
              icon: Shield,
              gradient: "from-red-500 to-red-600",
              glow: "red",
              subtitle: "System Administrators",
              size: "text-3xl"
            },
            { 
              label: "Providers", 
              value: providerCount,
              icon: Cpu,
              gradient: "from-purple-500 to-purple-600",
              glow: "purple",
              subtitle: "Compute Providers",
              size: "text-3xl"
            },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="relative group/stat">
                <div className={`absolute -inset-2 bg-gradient-to-r ${stat.gradient} rounded-3xl opacity-20 blur-xl group-hover/stat:opacity-40 transition-opacity duration-500`} />
                <div className="relative bg-white rounded-3xl border border-gray-200 p-8 group-hover/stat:scale-[1.02] transition-all duration-300">
                  <div className="flex items-start justify-between mb-6">
                    <div className={`p-4 bg-gradient-to-br ${stat.gradient} rounded-2xl group-hover/stat:scale-110 transition-transform duration-300`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                    <div className="text-right">
                      <div className={`${stat.size} font-black bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                        {stat.value}
                      </div>
                      <p className="text-lg text-gray-500 mt-2">{stat.subtitle}</p>
                    </div>
                  </div>
                  <div className="text-lg font-bold text-gray-600 uppercase tracking-wider">
                    {stat.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Search and Filter Bar */}
        <div className="relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl border border-gray-200 p-8">
            <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-6 flex-1 w-full">
                {/* Search Bar */}
                <div className="relative flex-1 min-w-[300px]">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-6 h-6 text-blue-500" />
                  <input
                    type="text"
                    placeholder="Search users by name, username, or email..."
                    value={filters.searchTerm}
                    onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                    className="w-full pl-12 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 placeholder-gray-400 focus:border-blue-400 focus:outline-none focus:ring-4 focus:ring-blue-500/20 transition-all duration-300 text-lg"
                  />
                </div>

                {/* Filter Controls */}
                <div className="flex flex-col sm:flex-row gap-6">
                  {/* User Type Filter */}
                  <div className="relative">
                    <Filter className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-500" />
                    <select
                      value={filters.userType}
                      onChange={(e) => setFilters(prev => ({ ...prev, userType: e.target.value }))}
                      className="pl-12 pr-10 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 focus:border-purple-400 focus:outline-none focus:ring-4 focus:ring-purple-500/20 transition-all duration-300 appearance-none cursor-pointer min-w-[200px] text-lg"
                    >
                      <option value="all" className="bg-white">All User Types</option>
                      <option value="admin" className="bg-white">Administrators</option>
                      <option value="provider" className="bg-white">Providers</option>
                      <option value="consumer" className="bg-white">Consumers</option>
                    </select>
                  </div>

                  {/* Online Status Filter */}
                  <div className="relative">
                    <Activity className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-green-500" />
                    <select
                      value={filters.onlineStatus}
                      onChange={(e) => setFilters(prev => ({ ...prev, onlineStatus: e.target.value }))}
                      className="pl-12 pr-10 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-gray-800 focus:border-green-400 focus:outline-none focus:ring-4 focus:ring-green-500/20 transition-all duration-300 appearance-none cursor-pointer min-w-[200px] text-lg"
                    >
                      <option value="all" className="bg-white">All Status</option>
                      <option value="online" className="bg-white">Online Only</option>
                      <option value="offline" className="bg-white">Offline Only</option>
                    </select>
                  </div>

                  {/* Clear Filters Button */}
                  {(filters.searchTerm || filters.userType !== "all" || filters.onlineStatus !== "all") && (
                    <button
                      onClick={clearFilters}
                      className="px-6 py-4 bg-gradient-to-r from-gray-100 to-gray-200 border border-gray-300 rounded-2xl text-gray-700 font-medium hover:bg-gradient-to-r hover:from-gray-200 hover:to-gray-300 transition-all duration-300 text-lg"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              </div>

              {/* Results Count */}
              <div className="text-blue-600 font-bold text-lg whitespace-nowrap px-4 py-2 bg-blue-50 rounded-xl">
                {filteredUsers.length} of {totalUsers} Users
              </div>
            </div>
          </div>
        </div>

        {/* Error State */}
        {error && (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-red-400 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl border border-gray-200 overflow-hidden">
              <div className="p-8">
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl">
                      <Shield className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-lg font-bold text-red-600 mb-2">
                      Error Loading Users
                    </h4>
                    <p className="text-red-500">{error}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Users Grid */}
        {filteredUsers.length === 0 ? (
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl border border-gray-200 overflow-hidden">
              <div className="p-16 text-center">
                <div className="relative inline-block mb-8">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-2xl opacity-30" />
                  <div className="relative w-24 h-24 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center">
                    <Users className="h-12 w-12 text-white" />
                  </div>
                </div>
                <div className="text-gray-900 text-2xl font-black mb-4">
                  No Users Found
                </div>
                <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                  {filters.searchTerm || filters.userType !== "all" || filters.onlineStatus !== "all"
                    ? "No users match your current filters. Try adjusting your search criteria."
                    : "No users are registered in the system yet."
                  }
                </p>
                {filters.searchTerm || filters.userType !== "all" || filters.onlineStatus !== "all" ? (
                  <button
                    onClick={clearFilters}
                    className="relative group/btn inline-flex items-center gap-4 px-12 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                    <Filter className="h-6 w-6 relative z-10" />
                    <span className="relative z-10">Clear All Filters</span>
                  </button>
                ) : (
                  <button
                    onClick={handleCreateAccount}
                    className="relative group/btn inline-flex items-center gap-4 px-12 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                    <Plus className="h-6 w-6 relative z-10" />
                    <span className="relative z-10">Create First User</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
            {filteredUsers.map((user, index) => (
              <div
                key={user.id}
                className="relative group/card"
              >
                <div className={`absolute -inset-2 bg-gradient-to-r ${getUserTypeGradient(user.user_type)} rounded-3xl opacity-20 blur-xl group-hover/card:opacity-30 transition-opacity duration-500`} />
                
                <div className="relative bg-white rounded-3xl border border-gray-200 p-8 group-hover/card:scale-[1.02] transition-all duration-300">
                  {/* User Header */}
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-4">
                        <div className={`w-3 h-3 rounded-full ${
                          user.is_online 
                            ? 'bg-green-400' 
                            : 'bg-red-400'
                        }`}></div>
                        <h3 className="text-xl font-bold text-gray-900 truncate" title={`${user.first_name} ${user.last_name}`}>
                          {user.first_name} {user.last_name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-3">
                        <Globe className="w-4 h-4 text-gray-400" />
                        <p className="text-gray-600 text-base font-medium">
                          @{user.username}
                        </p>
                      </div>
                    </div>

                    {/* User Type Badge */}
                    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-white bg-gradient-to-r ${getUserTypeGradient(user.user_type)}`}>
                      {getUserTypeIcon(user.user_type)}
                      <span className="text-sm font-bold capitalize">{user.user_type}</span>
                    </div>
                  </div>

                  {/* User Details */}
                  <div className="space-y-6 mb-8">
                    {/* Email */}
                    <div className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-3 text-gray-700">
                        <Mail className="w-5 h-5" />
                        <span className="font-medium">Email</span>
                      </div>
                      <span className="text-gray-900 font-bold truncate max-w-[200px]" title={user.email}>
                        {user.email}
                      </span>
                    </div>

                    {/* Status */}
                    <div className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-3 text-gray-700">
                        <Activity className="w-5 h-5" />
                        <span className="font-medium">Status</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {user.is_online ? (
                          <>
                            <div className="w-2 h-2 bg-green-500 rounded-full" />
                            <span className="text-green-600 font-bold">Online</span>
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 bg-gray-400 rounded-full" />
                            <span className="text-gray-600 font-bold">Offline</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Created Date */}
                    <div className="flex items-center justify-between text-lg">
                      <div className="flex items-center gap-3 text-gray-700">
                        <Calendar className="w-5 h-5" />
                        <span className="font-medium">Joined</span>
                      </div>
                      <span className="text-gray-900 font-bold">
                        {formatDate(user.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="border-t-2 border-gray-100 pt-6">
                    <div className="flex items-center justify-between">
                      <div className="text-xs text-gray-500">
                        ID: <span className="font-mono font-medium">{user.id.slice(0, 8)}...</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleEditUser(user)}
                          className="p-2.5 text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 hover:scale-110 border border-transparent hover:border-blue-200"
                          title="Edit user"
                        >
                          <Edit className="h-5 w-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteUser(user)}
                          className="p-2.5 text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 hover:scale-110 border border-transparent hover:border-red-200"
                          title="Delete user"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAccountsPage;