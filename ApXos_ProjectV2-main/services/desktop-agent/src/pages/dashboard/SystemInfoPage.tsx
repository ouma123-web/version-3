import React, { useState } from "react";
import {
  Monitor,
  HardDrive,
  Activity,
  AlertCircle,
  CheckCircle,
  XCircle,
  Info,
  RefreshCw,
  Clock,
  Wifi,
  Cpu,
  MemoryStick,
  Gpu,
  Network,
  Server,
  ChevronDown,
  ChevronRight,
  AlertTriangle,
  Download,
  Upload,
  ExternalLink,
  Zap,
  Shield,
  Thermometer,
  Database,
} from "lucide-react";
import { useSystemInfo } from "../../hooks/useSystemInfo";

interface CollapsibleSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  badge?: string | number;
  className?: string;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  icon,
  children,
  defaultExpanded = true,
  badge,
  className = "",
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  return (
    <div className={`relative group/section ${className}`}>
      <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 via-red-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover/section:opacity-30 transition-opacity duration-500" />
      
      <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full px-8 py-6 flex items-center justify-between hover:bg-gray-50 transition-all duration-300 group/button"
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-red-600 rounded-2xl shadow-lg shadow-blue-500/30 group-hover/button:scale-110 transition-transform duration-300">
              <div className="text-white">{icon}</div>
            </div>
            <div className="text-left">
              <h3 className="text-xl font-bold text-gray-900">
                {title}
              </h3>
            </div>
            {badge && (
              <span className="px-3 py-1 text-sm font-bold bg-gradient-to-r from-blue-500 to-red-600 text-white rounded-full shadow-lg">
                {badge}
              </span>
            )}
          </div>
          <div className="p-2">
            {isExpanded ? (
              <ChevronDown className="w-6 h-6 text-blue-600 group-hover/button:rotate-180 transition-all duration-300" />
            ) : (
              <ChevronRight className="w-6 h-6 text-blue-600 group-hover/button:rotate-90 transition-all duration-300" />
            )}
          </div>
        </button>
        {isExpanded && (
          <div className="px-8 pb-8 border-t border-gray-200 pt-6">{children}</div>
        )}
      </div>
    </div>
  );
};

const SystemInfoPage: React.FC = () => {
  const { systemInfo, loading, error, refetch } = useSystemInfo();
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const handleRefresh = async () => {
    await refetch();
    setLastRefresh(new Date());
  };

  const getUsageColor = (usage: number) => {
    if (usage >= 90) return "bg-red-500";
    if (usage >= 70) return "bg-orange-500";
    if (usage >= 50) return "bg-yellow-500";
    return "bg-green-500";
  };

  const getHealthIcon = (health: string) => {
    switch (health?.toLowerCase()) {
      case "ok":
      case "good":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "warning":
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case "error":
      case "critical":
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Info className="w-5 h-5 text-gray-500" />;
    }
  };

  const formatBytes = (bytes: number) => {
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    if (bytes === 0) return "0 B";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
        <div className="flex items-center justify-center min-h-[600px]">
          <div className="text-center">
            <div className="relative inline-block mb-6">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-xl opacity-30 animate-pulse" />
              <div className="relative w-20 h-20 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-2xl">
                <Server className="w-10 h-10 text-white" />
              </div>
            </div>
            <RefreshCw className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600 text-lg font-medium">Fetching System Information...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
        <div className="relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-red-400 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
            <div className="p-16 text-center">
              <div className="relative inline-block mb-8">
                <div className="absolute inset-0 bg-gradient-to-r from-red-500 to-red-600 rounded-full blur-2xl opacity-30 animate-pulse" />
                <div className="relative w-24 h-24 bg-gradient-to-br from-red-500 via-red-600 to-red-500 rounded-full flex items-center justify-center shadow-3xl">
                  <AlertCircle className="h-12 w-12 text-white" />
                </div>
              </div>
              <div className="text-gray-900 text-2xl font-black mb-4">
                Error Loading System Information
              </div>
              <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                {error}
              </p>
              <button
                onClick={handleRefresh}
                className="relative group/btn inline-flex items-center gap-4 px-12 py-5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-red-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                <RefreshCw className="h-6 w-6 relative z-10" />
                <span className="relative z-10">Try Again</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!systemInfo) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
        <div className="relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
            <div className="p-16 text-center">
              <div className="relative inline-block mb-8">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-2xl opacity-30 animate-pulse" />
                <div className="relative w-24 h-24 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-3xl">
                  <Server className="h-12 w-12 text-white" />
                </div>
              </div>
              <div className="text-gray-900 text-2xl font-black mb-4">
                No System Information Available
              </div>
              <p className="text-gray-600 text-lg mb-10 max-w-2xl mx-auto leading-relaxed">
                Unable to retrieve system information from the server.
              </p>
              <button
                onClick={handleRefresh}
                className="relative group/btn inline-flex items-center gap-4 px-12 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                <RefreshCw className="h-6 w-6 relative z-10" />
                <span className="relative z-10">Refresh</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Check for GPU vendors for warnings
  const hasAmdGpus = systemInfo.gpus.some((gpu) => gpu.vendor === "AMD");
  const hasNvidiaGpus = systemInfo.gpus.some((gpu) => gpu.vendor === "NVIDIA");

  // Calculate stats for dashboard
  const gpuCount = systemInfo.gpus.length;
  const storageCount = systemInfo.storage.length;
  const interfaceCount = systemInfo.network.interfaces.length;
  const cpuUsage = systemInfo.cpu.usage_percent;
  const memoryUsage = systemInfo.memory.usage_percent;
  const totalStorage = systemInfo.storage.reduce((acc, s) => {
    const total = parseFloat(s.total);
    return acc + (isNaN(total) ? 0 : total);
  }, 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white p-8">
      <style>{`
        @keyframes float {
          0%, 100% { transform: translate(0, 0) rotate(0deg); }
          25% { transform: translate(20px, -20px) rotate(90deg); }
          50% { transform: translate(-20px, 20px) rotate(180deg); }
          75% { transform: translate(20px, 20px) rotate(270deg); }
        }
        
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        
        @keyframes shimmer-slow {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        
        .animate-shimmer {
          animation: shimmer 3s infinite;
        }
        
        .animate-shimmer-slow {
          animation: shimmer-slow 4s infinite;
        }
      `}</style>

      <div className="max-w-8xl mx-auto space-y-10">
        {/* Enhanced Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-12 text-white shadow-2xl">
          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-8">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-3xl px-8 py-4 mb-6 border border-white/20 shadow-2xl">
                  <Server className="h-10 w-10 text-white animate-pulse" />
                  <h1 className="text-5xl font-black tracking-tight">
                    System Dashboard
                  </h1>
                </div>
                <p className="text-blue-100 text-xl max-w-3xl leading-relaxed">
                  Real-time hardware monitoring and comprehensive system diagnostics
                </p>
              </div>
              
              <div className="flex gap-6">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    {gpuCount}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    GPUs
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    {storageCount}
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Storage
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-6 mt-10">
              <button
                onClick={handleRefresh}
                className="group/refresh relative flex items-center gap-4 px-10 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/refresh:translate-x-full transition-transform duration-1000" />
                <RefreshCw className="h-6 w-6 group-hover/refresh:rotate-180 transition-transform duration-300 relative z-10" />
                <span className="relative z-10">Refresh Data</span>
              </button>
              <div className="text-blue-100 text-lg bg-white/10 backdrop-blur-md rounded-2xl px-6 py-3 border border-white/20">
                Last updated: {lastRefresh.toLocaleTimeString()}
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Stats Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {[
            { 
              label: "CPU Usage", 
              value: `${cpuUsage.toFixed(1)}%`,
              icon: Cpu,
              gradient: "from-blue-500 to-blue-600",
              glow: "blue",
              subtitle: "Processor Load",
              size: "text-3xl"
            },
            { 
              label: "Memory Usage", 
              value: `${memoryUsage.toFixed(1)}%`,
              icon: MemoryStick,
              gradient: "from-green-500 to-green-600",
              glow: "green",
              subtitle: "RAM Utilization",
              size: "text-3xl"
            },
            { 
              label: "Network Interfaces", 
              value: interfaceCount,
              icon: Network,
              gradient: "from-purple-500 to-purple-600",
              glow: "purple",
              subtitle: "Active Connections",
              size: "text-3xl"
            },
            { 
              label: "Total Storage", 
              value: `${totalStorage.toFixed(1)} GB`,
              icon: Database,
              gradient: "from-red-500 to-red-600",
              glow: "red",
              subtitle: "Across Devices",
              size: "text-2xl"
            },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="relative group/stat">
                <div className={`absolute -inset-2 bg-gradient-to-r ${stat.gradient} rounded-3xl opacity-20 blur-xl group-hover/stat:opacity-40 transition-opacity duration-500`} />
                <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
                  <div className="flex items-start justify-between mb-6">
                    <div className={`p-4 bg-gradient-to-br ${stat.gradient} rounded-2xl shadow-xl group-hover/stat:scale-110 transition-transform duration-300`}>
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

        {/* System Overview */}
        <CollapsibleSection
          title="System Overview"
          icon={<Server className="w-5 h-5" />}
          defaultExpanded={true}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Operating System Card */}
            <div className="relative group/card">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 to-blue-600 rounded-2xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
              <div className="relative bg-white rounded-2xl border border-gray-200 p-6 shadow-xl">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg shadow-blue-500/30">
                    <Monitor className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900">Operating System</h4>
                </div>
                <div className="space-y-4">
                  {[
                    { label: "Platform", value: systemInfo.os.platform },
                    { label: "Version", value: systemInfo.os.version },
                    { label: "Architecture", value: systemInfo.os.arch },
                    { label: "Kernel", value: systemInfo.os.kernel_version },
                    { label: "Hostname", value: systemInfo.os.hostname },
                    { label: "Boot Time", value: systemInfo.os.boot_time }
                  ].map((item, index) => (
                    <div key={index} className="flex justify-between items-center group/item">
                      <span className="text-sm text-gray-600 group-hover/item:text-gray-900 transition-colors">
                        {item.label}:
                      </span>
                      <span className="text-sm font-medium text-gray-900 font-mono">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* CPU Information Card */}
            <div className="relative group/card">
              <div className="absolute -inset-1 bg-gradient-to-r from-green-400 to-green-600 rounded-2xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
              <div className="relative bg-white rounded-2xl border border-gray-200 p-6 shadow-xl">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg shadow-green-500/30">
                    <Cpu className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900">CPU Information</h4>
                </div>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Model</div>
                      <div className="text-sm font-medium text-gray-900 truncate">{systemInfo.cpu.model}</div>
                    </div>
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Cores</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.cpu.cores}</div>
                    </div>
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Threads</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.cpu.threads}</div>
                    </div>
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Frequency</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.cpu.frequency}</div>
                    </div>
                  </div>

                  {/* Additional CPU Info */}
                  {systemInfo.cpu.architecture && (
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Architecture</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.cpu.architecture}</div>
                    </div>
                  )}
                  {systemInfo.cpu.microarchitecture && (
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Microarchitecture</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.cpu.microarchitecture}</div>
                    </div>
                  )}
                  {systemInfo.cpu.temperature && (
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Temperature</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.cpu.temperature}°C</div>
                    </div>
                  )}

                  {/* CPU Usage with Progress Bar */}
                  <div className="pt-4 mt-4 border-t border-gray-100">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm font-medium text-gray-700">CPU Usage</span>
                      <span className="text-lg font-bold text-gray-900">
                        {systemInfo.cpu.usage_percent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          systemInfo.cpu.usage_percent < 50 
                            ? "bg-green-500" 
                            : systemInfo.cpu.usage_percent < 80 
                            ? "bg-yellow-500" 
                            : "bg-red-500"
                        }`}
                        style={{
                          width: `${Math.min(systemInfo.cpu.usage_percent, 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* CPU Features */}
                  {systemInfo.cpu.features.length > 0 && (
                    <div className="pt-4 border-t border-gray-100">
                      <div className="text-xs text-gray-500 mb-2">Features</div>
                      <div className="flex flex-wrap gap-1">
                        {systemInfo.cpu.features.slice(0, 5).map((feature, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs rounded"
                          >
                            {feature}
                          </span>
                        ))}
                        {systemInfo.cpu.features.length > 5 && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                            +{systemInfo.cpu.features.length - 5} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Memory Information Card */}
            <div className="relative group/card">
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-400 to-purple-600 rounded-2xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
              <div className="relative bg-white rounded-2xl border border-gray-200 p-6 shadow-xl">
                <div className="flex items-center space-x-3 mb-6">
                  <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg shadow-purple-500/30">
                    <MemoryStick className="w-5 h-5 text-white" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900">Memory Information</h4>
                </div>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Total</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.memory.total}</div>
                    </div>
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Used</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.memory.used}</div>
                    </div>
                    <div className="group/item">
                      <div className="text-xs text-gray-500 mb-1">Available</div>
                      <div className="text-sm font-medium text-gray-900">{systemInfo.memory.available}</div>
                    </div>
                    {systemInfo.memory.memory_type && (
                      <div className="group/item">
                        <div className="text-xs text-gray-500 mb-1">Type</div>
                        <div className="text-sm font-medium text-gray-900">{systemInfo.memory.memory_type}</div>
                      </div>
                    )}
                    {systemInfo.memory.memory_speed && (
                      <div className="group/item">
                        <div className="text-xs text-gray-500 mb-1">Speed</div>
                        <div className="text-sm font-medium text-gray-900">{systemInfo.memory.memory_speed}</div>
                      </div>
                    )}
                    {systemInfo.memory.memory_channels && (
                      <div className="group/item">
                        <div className="text-xs text-gray-500 mb-1">Channels</div>
                        <div className="text-sm font-medium text-gray-900">{systemInfo.memory.memory_channels}</div>
                      </div>
                    )}
                  </div>

                  {/* Memory Usage with Progress Bar */}
                  <div className="pt-4 mt-4 border-t border-gray-100">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm font-medium text-gray-700">Memory Usage</span>
                      <span className="text-lg font-bold text-gray-900">
                        {systemInfo.memory.usage_percent.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          systemInfo.memory.usage_percent < 70 
                            ? "bg-purple-500" 
                            : systemInfo.memory.usage_percent < 90 
                            ? "bg-orange-500" 
                            : "bg-red-500"
                        }`}
                        style={{
                          width: `${Math.min(systemInfo.memory.usage_percent, 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Swap Usage */}
                  {systemInfo.memory.swap_total !== "0.0 GB" && (
                    <div className="pt-4 border-t border-gray-100">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-sm font-medium text-gray-700">Swap Usage</span>
                        <span className="text-lg font-bold text-gray-900">
                          {systemInfo.memory.swap_usage_percent.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${getUsageColor(systemInfo.memory.swap_usage_percent)}`}
                          style={{
                            width: `${Math.min(systemInfo.memory.swap_usage_percent, 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CollapsibleSection>

        {/* GPU Information */}
        <CollapsibleSection
          title="Graphics Processing Units"
          icon={<Gpu className="w-5 h-5" />}
          badge={gpuCount}
          defaultExpanded={true}
        >
          {systemInfo.gpus.length === 0 ? (
            <div className="text-center py-8">
              <div className="relative inline-block mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 to-orange-600 rounded-full blur-xl opacity-30 animate-pulse" />
                <div className="relative w-20 h-20 bg-gradient-to-br from-yellow-500 via-orange-500 to-yellow-600 rounded-full flex items-center justify-center shadow-2xl">
                  <Gpu className="w-10 h-10 text-white" />
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">No GPUs Detected</h3>
              <p className="text-gray-600 text-lg mb-8 max-w-md mx-auto leading-relaxed">
                No graphics processing units were found on this system.
              </p>
              <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl p-6 max-w-lg mx-auto">
                <div className="flex items-start gap-4">
                  <AlertTriangle className="w-6 h-6 text-yellow-600 mt-1 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-yellow-800 mb-2">GPU Detection Issues</p>
                    <p className="text-yellow-700 text-sm">
                      This could be due to missing drivers or unsupported hardware. 
                      Make sure your GPU drivers are properly installed.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* All GPUs - Responsive Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {systemInfo.gpus.map((gpu, index) => (
                  <div key={index} className="relative group/card">
                    <div className="absolute -inset-1 bg-gradient-to-r from-orange-400 to-orange-600 rounded-2xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                    <div className="relative bg-white rounded-2xl border border-gray-200 p-6 shadow-xl">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                          <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl shadow-lg shadow-orange-500/30">
                            <Gpu className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h4 className="text-lg font-bold text-gray-900 truncate max-w-[200px]">
                              {gpu.name}
                            </h4>
                            <p className="text-sm text-gray-500">{gpu.vendor}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {getHealthIcon(gpu.health || "OK")}
                          <span className="px-3 py-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-bold rounded-full">
                            {gpu.is_dedicated ? "Dedicated" : "Integrated"}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div className="group/item">
                            <div className="text-xs text-gray-500 mb-1">Memory</div>
                            <div className="text-sm font-medium text-gray-900">{gpu.memory}</div>
                          </div>
                          {gpu.memory_used && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Used Memory</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.memory_used}</div>
                            </div>
                          )}
                          {gpu.memory_usage_percent && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Memory Usage</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.memory_usage_percent.toFixed(1)}%</div>
                            </div>
                          )}
                          <div className="group/item">
                            <div className="text-xs text-gray-500 mb-1">Driver</div>
                            <div className="text-sm font-medium text-gray-900">{gpu.driver}</div>
                          </div>
                          {gpu.cuda_version && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">CUDA Version</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.cuda_version}</div>
                            </div>
                          )}
                          {gpu.compute_capability && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Compute Capability</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.compute_capability}</div>
                            </div>
                          )}
                          {gpu.temperature && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Temperature</div>
                              <div className="text-sm font-medium text-gray-900 flex items-center gap-2">
                                {gpu.temperature}°C
                                <Thermometer className="w-4 h-4 text-red-500" />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="space-y-4">
                          {gpu.utilization && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Utilization</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.utilization}%</div>
                            </div>
                          )}
                          {gpu.power_usage && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Power Usage</div>
                              <div className="text-sm font-medium text-gray-900">
                                {gpu.power_usage}W
                                {gpu.power_limit && ` / ${gpu.power_limit}W`}
                              </div>
                            </div>
                          )}
                          {gpu.pci_bus_id && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">PCI Bus ID</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.pci_bus_id}</div>
                            </div>
                          )}
                          {gpu.device_index !== null && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Device Index</div>
                              <div className="text-sm font-medium text-gray-900">#{gpu.device_index}</div>
                            </div>
                          )}
                          {gpu.memory_type && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Memory Type</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.memory_type}</div>
                            </div>
                          )}
                          {gpu.memory_bandwidth && (
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Memory Bandwidth</div>
                              <div className="text-sm font-medium text-gray-900">{gpu.memory_bandwidth}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* CUDA/ROCm Detection Warnings */}
              {hasNvidiaGpus &&
                !systemInfo.gpus.some((gpu) => gpu.cuda_version) && (
                  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl p-6">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="p-2 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl">
                          <AlertTriangle className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-bold text-yellow-800 mb-2">
                          CUDA Not Detected
                        </h4>
                        <p className="text-sm text-yellow-700 mb-4 leading-relaxed">
                          NVIDIA GPUs detected but CUDA Toolkit is not installed or not in PATH. 
                          Install CUDA Toolkit to enable GPU computing capabilities.
                        </p>
                        <a
                          href="https://developer.nvidia.com/cuda-downloads"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-bold rounded-lg transition-all duration-200 hover:scale-105"
                        >
                          Download CUDA Toolkit
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}

              {hasAmdGpus &&
                !systemInfo.gpus.some(
                  (gpu) => gpu.vendor === "AMD" && gpu.driver.includes("ROCm")
                ) && (
                  <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 rounded-2xl p-6">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="p-2 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl">
                          <AlertTriangle className="w-6 h-6 text-white" />
                        </div>
                      </div>
                      <div className="flex-1">
                        <h4 className="text-lg font-bold text-yellow-800 mb-2">
                          ROCm Not Detected
                        </h4>
                        <p className="text-sm text-yellow-700 mb-4 leading-relaxed">
                          AMD GPUs detected but ROCm is not installed or not in PATH. 
                          Install ROCm to enable GPU computing capabilities.
                        </p>
                        <a
                          href="https://rocm.docs.amd.com/en/latest/deploy/linux/quick_start.html"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-bold rounded-lg transition-all duration-200 hover:scale-105"
                        >
                          Install ROCm
                          <ExternalLink className="w-4 h-4 ml-2" />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
            </div>
          )}
        </CollapsibleSection>

        {/* Storage Information */}
        <CollapsibleSection
          title="Storage Devices"
          icon={<HardDrive className="w-5 h-5" />}
          badge={storageCount}
          defaultExpanded={true}
        >
          {systemInfo.storage.length === 0 ? (
            <div className="text-center py-8">
              <div className="relative inline-block mb-6">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-red-600 rounded-full blur-xl opacity-30 animate-pulse" />
                <div className="relative w-20 h-20 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-full flex items-center justify-center shadow-2xl">
                  <HardDrive className="w-10 h-10 text-white" />
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">No Storage Devices Detected</h3>
              <p className="text-gray-600 text-lg max-w-md mx-auto leading-relaxed">
                No storage devices were found on this system.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
              {systemInfo.storage.map((storage, index) => (
                <div key={index} className="relative group/card">
                  <div className="absolute -inset-1 bg-gradient-to-r from-green-400 to-green-600 rounded-2xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                  <div className="relative bg-white rounded-2xl border border-gray-200 p-6 shadow-xl">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg shadow-green-500/30">
                          <HardDrive className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h4 className="text-lg font-bold text-gray-900">{storage.device}</h4>
                          <p className="text-sm text-gray-500">{storage.type_}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getHealthIcon(storage.health_status || "OK")}
                      </div>
                    </div>

                    <div className="space-y-6">
                      {/* Storage Stats */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center group/item">
                          <div className="text-xs text-gray-500 mb-1">Total</div>
                          <div className="text-lg font-bold text-gray-900">{storage.total}</div>
                        </div>
                        <div className="text-center group/item">
                          <div className="text-xs text-gray-500 mb-1">Used</div>
                          <div className="text-lg font-bold text-gray-900">{storage.used}</div>
                        </div>
                        <div className="text-center group/item">
                          <div className="text-xs text-gray-500 mb-1">Available</div>
                          <div className="text-lg font-bold text-gray-900">{storage.available}</div>
                        </div>
                      </div>

                      {/* Usage Bar */}
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-gray-600">Usage</span>
                          <span className="font-bold text-gray-900">
                            {storage.usage_percent.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full transition-all duration-500 ${getUsageColor(storage.usage_percent)}`}
                            style={{
                              width: `${Math.min(storage.usage_percent, 100)}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* Additional Info */}
                      {(storage.manufacturer || storage.model || storage.interface_type || storage.temperature) && (
                        <div className="pt-4 border-t border-gray-100">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            {storage.manufacturer && storage.manufacturer !== "Unknown" && (
                              <div className="group/item">
                                <div className="text-xs text-gray-500 mb-1">Manufacturer</div>
                                <div className="font-medium text-gray-900">{storage.manufacturer}</div>
                              </div>
                            )}
                            {storage.model && storage.model !== "Unknown" && (
                              <div className="group/item">
                                <div className="text-xs text-gray-500 mb-1">Model</div>
                                <div className="font-medium text-gray-900">{storage.model}</div>
                              </div>
                            )}
                            {storage.interface_type && storage.interface_type !== "Unknown" && (
                              <div className="group/item">
                                <div className="text-xs text-gray-500 mb-1">Interface</div>
                                <div className="font-medium text-gray-900">{storage.interface_type}</div>
                              </div>
                            )}
                            {storage.temperature && storage.temperature > 0 && (
                              <div className="group/item">
                                <div className="text-xs text-gray-500 mb-1">Temperature</div>
                                <div className="font-medium text-gray-900">{storage.temperature}°C</div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Performance Data */}
                      {storage.read_speed && storage.write_speed && (
                        <div className="pt-4 border-t border-gray-100">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Read Speed</div>
                              <div className="font-medium text-gray-900">{storage.read_speed}</div>
                            </div>
                            <div className="group/item">
                              <div className="text-xs text-gray-500 mb-1">Write Speed</div>
                              <div className="font-medium text-gray-900">{storage.write_speed}</div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CollapsibleSection>

        {/* Network Information */}
        <CollapsibleSection
          title="Network Information"
          icon={<Network className="w-5 h-5" />}
          badge={interfaceCount}
          defaultExpanded={true}
        >
          <div className="space-y-8">
            {/* Network Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="relative group/card">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 to-blue-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Wifi className="w-5 h-5 text-blue-600" />
                    <h4 className="font-medium text-gray-900">Hostname</h4>
                  </div>
                  <p className="text-lg font-bold text-gray-900 font-mono">
                    {systemInfo.network.hostname}
                  </p>
                </div>
              </div>

              <div className="relative group/card">
                <div className="absolute -inset-1 bg-gradient-to-r from-green-400 to-green-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Activity className="w-5 h-5 text-green-600" />
                    <h4 className="font-medium text-gray-900">Local IP</h4>
                  </div>
                  <p className="text-lg font-bold text-gray-900 font-mono">
                    {systemInfo.network.ip_address}
                  </p>
                </div>
              </div>

              <div className="relative group/card">
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-400 to-purple-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <ExternalLink className="w-5 h-5 text-purple-600" />
                    <h4 className="font-medium text-gray-900">Public IP</h4>
                  </div>
                  <p className="text-lg font-bold text-gray-900 font-mono">
                    {systemInfo.network.public_ip}
                  </p>
                </div>
              </div>

              <div className="relative group/card">
                <div className="absolute -inset-1 bg-gradient-to-r from-red-400 to-red-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Server className="w-5 h-5 text-red-600" />
                    <h4 className="font-medium text-gray-900">DNS Servers</h4>
                  </div>
                  <p className="text-lg font-bold text-gray-900 font-mono">
                    {systemInfo.network.dns_servers}
                  </p>
                </div>
              </div>
            </div>

            {/* Network Interfaces */}
            <div>
              <h4 className="text-xl font-bold text-gray-900 mb-6">Network Interfaces</h4>
              <div className="space-y-4">
                {systemInfo.network.interfaces.map((iface, index) => (
                  <div key={index} className="relative group/card">
                    <div className="absolute -inset-1 bg-gradient-to-r from-gray-400 to-gray-600 rounded-2xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                    <div className="relative bg-white rounded-2xl border border-gray-200 p-6 shadow-xl">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-xl shadow-lg ${
                            iface.connection_type === "WiFi"
                              ? "bg-gradient-to-br from-blue-500 to-blue-600 shadow-blue-500/30"
                              : iface.connection_type === "Ethernet"
                              ? "bg-gradient-to-br from-green-500 to-green-600 shadow-green-500/30"
                              : "bg-gradient-to-br from-gray-500 to-gray-600 shadow-gray-500/30"
                          }`}>
                            <Wifi className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <h5 className="font-bold text-gray-900">{iface.name}</h5>
                            <p className="text-sm text-gray-500">{iface.connection_type}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${
                            iface.is_active 
                              ? "bg-green-500 animate-pulse shadow-lg shadow-green-500/50" 
                              : "bg-gray-400"
                          }`} />
                          <span className="text-sm font-medium text-gray-900">
                            {iface.is_active ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
                        <div>
                          <div className="text-xs text-gray-500 mb-1">IP Address</div>
                          <div className="font-medium text-gray-900 font-mono">{iface.ip_address}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">MAC Address</div>
                          <div className="font-medium text-gray-900 font-mono">{iface.mac_address}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Bytes Sent</div>
                          <div className="font-medium text-gray-900">{formatBytes(iface.bytes_sent)}</div>
                        </div>
                        <div>
                          <div className="text-xs text-gray-500 mb-1">Bytes Received</div>
                          <div className="font-medium text-gray-900">{formatBytes(iface.bytes_received)}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Network Speed Test */}
            {systemInfo.network_speed && (
              <div className="pt-8 border-t border-gray-200">
                <h4 className="text-xl font-bold text-gray-900 mb-6">Network Speed Test</h4>
                <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-2xl p-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="text-center">
                      <Download className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                      <p className="text-sm text-gray-600">Download Speed</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {systemInfo.network_speed.download_speed_mbps.toFixed(1)} Mbps
                      </p>
                    </div>
                    <div className="text-center">
                      <Upload className="w-12 h-12 text-green-600 mx-auto mb-4" />
                      <p className="text-sm text-gray-600">Upload Speed</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {systemInfo.network_speed.upload_speed_mbps.toFixed(1)} Mbps
                      </p>
                    </div>
                    <div className="text-center">
                      <Activity className="w-12 h-12 text-purple-600 mx-auto mb-4" />
                      <p className="text-sm text-gray-600">Ping</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {systemInfo.network_speed.ping_ms.toFixed(1)} ms
                      </p>
                    </div>
                  </div>
                  <div className="mt-8 text-center text-sm text-gray-600">
                    <p>Server: {systemInfo.network_speed.server_location}</p>
                    <p>Tested: {systemInfo.network_speed.test_timestamp}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CollapsibleSection>

        {/* Uptime Information */}
        {systemInfo.uptime && (
          <CollapsibleSection
            title="System Uptime"
            icon={<Clock className="w-5 h-5" />}
            defaultExpanded={true}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="relative group/card">
                <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 to-blue-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Clock className="w-5 h-5 text-blue-600" />
                    <h4 className="font-medium text-gray-900">Uptime</h4>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">
                    {systemInfo.uptime.uptime_formatted}
                  </p>
                  <p className="text-sm text-gray-600 mt-2">
                    {systemInfo.uptime.uptime_seconds} seconds
                  </p>
                </div>
              </div>

              <div className="relative group/card">
                <div className="absolute -inset-1 bg-gradient-to-r from-green-400 to-green-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Activity className="w-5 h-5 text-green-600" />
                    <h4 className="font-medium text-gray-900">Reliability Score</h4>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">
                    {systemInfo.uptime.reliability_score.toFixed(1)}%
                  </p>
                  <p className="text-sm text-gray-600 mt-2">
                    {systemInfo.uptime.uptime_category}
                  </p>
                </div>
              </div>

              <div className="relative group/card">
                <div className="absolute -inset-1 bg-gradient-to-r from-purple-400 to-purple-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                  <div className="flex items-center space-x-3 mb-3">
                    <Server className="w-5 h-5 text-purple-600" />
                    <h4 className="font-medium text-gray-900">Boot Time</h4>
                  </div>
                  <p className="text-lg font-bold text-gray-900">
                    {systemInfo.uptime.boot_time}
                  </p>
                </div>
              </div>

              {systemInfo.uptime.last_reboot_reason && (
                <div className="relative group/card">
                  <div className="absolute -inset-1 bg-gradient-to-r from-orange-400 to-orange-600 rounded-xl opacity-20 blur-lg group-hover/card:opacity-30 transition-opacity duration-500" />
                  <div className="relative bg-white rounded-xl border border-gray-200 p-6 shadow-lg">
                    <div className="flex items-center space-x-3 mb-3">
                      <Info className="w-5 h-5 text-orange-600" />
                      <h4 className="font-medium text-gray-900">Last Reboot</h4>
                    </div>
                    <p className="text-sm text-gray-900">
                      {systemInfo.uptime.last_reboot_reason}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CollapsibleSection>
        )}
      </div>
    </div>
  );
};

export default SystemInfoPage;