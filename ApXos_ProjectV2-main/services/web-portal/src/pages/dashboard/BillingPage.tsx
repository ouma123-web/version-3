import React, { useState, useEffect } from "react";
import BillingPageLoading from "../../components/ui/dashboardPages/billingPage/BillingPageLoading";
import CreditsBalanceCard from "../../components/ui/dashboardPages/billingPage/CreditsBalanceCard";
import TopUpHistory from "../../components/ui/dashboardPages/billingPage/TopUpHistory";
import AnalyticsCard from "../../components/ui/dashboardPages/billingPage/AnalyticsCard";
import { CreditTransaction } from "../../types/credits.types";
import { useModal } from "../../contexts/ModalContext";
import { CreditCard, TrendingUp, Calendar, Download, Settings, AlertCircle, Filter, HelpCircle, Clock, History, Database, Zap, Activity } from 'lucide-react';
// import { apiService } from "../../services/api"; // TODO: Uncomment when implementing API calls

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

const BillingPage: React.FC = () => {
  const { openModal } = useModal();
  const [isLoading, setIsLoading] = useState(true);
  const [creditsBalance, setCreditsBalance] = useState(0);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [usageStats, setUsageStats] = useState({
    creditsSpentThisMonth: 0,
    averageDailyUsage: 0,
    totalTransactions: 0,
    lastTopUp: null as string | null,
    totalCreditsSpent: 0,
    monthlyTrend: 15, // percentage increase/decrease
  });

  // Fetch credits data
  useEffect(() => {
    const fetchCreditsData = async () => {
      try {
        setIsLoading(true);

        // TODO: Replace with actual API calls
        // const balanceResponse = await apiService.getCreditsBalance();
        // const transactionsResponse = await apiService.getCreditTransactions();

        // Mock data for now
        setCreditsBalance(247.5);
        setUsageStats({
          creditsSpentThisMonth: 152.5,
          averageDailyUsage: 5.1,
          totalTransactions: 5,
          lastTopUp: "2024-12-10T10:00:00Z",
          totalCreditsSpent: 845.2,
          monthlyTrend: 15,
        });
        setTransactions([
          {
            id: "550e8400-e29b-41d4-a716-446655440001",
            user_id: "550e8400-e29b-41d4-a716-446655440000",
            amount: 50.0,
            currency: "usd",
            transaction_type: "topup",
            description: "Credits Top-up",
            status: "completed",
            provider: "stripe",
            provider_transaction_id: "pi_3OjK8r2eZvKYlo2C0YJ8X1X2",
            provider_charge_id: "ch_3OjK8r2eZvKYlo2C0YJ8X1X2",
            created_at: "2024-12-10T10:00:00Z",
            updated_at: "2024-12-10T10:00:00Z",
          },
          {
            id: "550e8400-e29b-41d4-a716-446655440002",
            user_id: "550e8400-e29b-41d4-a716-446655440000",
            amount: 100.0,
            currency: "usd",
            transaction_type: "topup",
            description: "Credits Top-up",
            status: "completed",
            provider: "stripe",
            provider_transaction_id: "pi_3OjK8r2eZvKYlo2C0YJ8X1X3",
            provider_charge_id: "ch_3OjK8r2eZvKYlo2C0YJ8X1X3",
            created_at: "2024-12-08T14:30:00Z",
            updated_at: "2024-12-08T14:30:00Z",
          },
          {
            id: "550e8400-e29b-41d4-a716-446655440003",
            user_id: "550e8400-e29b-41d4-a716-446655440000",
            amount: 25.0,
            currency: "usd",
            transaction_type: "topup",
            description: "Credits Top-up",
            status: "pending",
            provider: "stripe",
            provider_transaction_id: "pi_3OjK8r2eZvKYlo2C0YJ8X1X4",
            provider_charge_id: undefined,
            created_at: "2024-12-12T08:30:00Z",
            updated_at: "2024-12-12T08:30:00Z",
          },
          {
            id: "550e8400-e29b-41d4-a716-446655440004",
            user_id: "550e8400-e29b-41d4-a716-446655440000",
            amount: 75.0,
            currency: "usd",
            transaction_type: "topup",
            description: "Credits Top-up",
            status: "completed",
            provider: "coinbase" as const,
            provider_transaction_id: "cb_1234567890",
            provider_charge_id: "ch_coinbase_123",
            created_at: "2024-12-05T16:45:00Z",
            updated_at: "2024-12-05T16:45:00Z",
          },
          {
            id: "550e8400-e29b-41d4-a716-446655440005",
            user_id: "550e8400-e29b-41d4-a716-446655440000",
            amount: 200.0,
            currency: "usd",
            transaction_type: "topup",
            description: "Credits Top-up",
            status: "completed",
            provider: "paypal" as const,
            provider_transaction_id: "pp_9876543210",
            provider_charge_id: "ch_paypal_987",
            created_at: "2024-12-01T09:20:00Z",
            updated_at: "2024-12-01T09:20:00Z",
          },
        ]);
      } catch (error) {
        console.error("Failed to fetch credits data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCreditsData();
  }, []);

  const handleTopUpClick = () => {
    openModal({
      type: "topUpCredits",
      props: {
        onTopUpSuccess: () => {
          // Refresh credits data after successful top-up
          // TODO: Implement actual refresh logic
          console.log("Top-up successful, refreshing data...");
        },
      },
    });
  };

  if (isLoading) {
    return <BillingPageLoading />;
  }

  return (
    <div className="min-h-screen bg-white from-blue-50/30 via-white to-red-50/20 p-6">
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
        
        @keyframes pulse-slow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        
        .animate-shimmer {
          animation: shimmer 3s infinite;
        }
        
        .animate-shimmer-slow {
          animation: shimmer-slow 4s infinite;
        }
        
        .animate-pulse-slow {
          animation: pulse-slow 3s ease-in-out infinite;
        }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-8">
        {/* Enhanced Animated Header */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-10 text-white shadow-2xl">
          {/* Animated particles */}
          {[...Array(15)].map((_, i) => (
            <Particle
              key={i}
              delay={i * 0.3}
              duration={8 + Math.random() * 4}
              size={`${10 + Math.random() * 30}px`}
            />
          ))}
          
          {/* Animated gradient overlay */}
          
          
          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-6">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-3 bg-white/10 backdrop-blur-md rounded-2xl px-6 py-3 mb-4 border border-white/20 shadow-xl">
                  <CreditCard className="h-8 w-8 text-white animate-pulse" />
                  <h1 className="text-4xl font-black tracking-tight">
                    Billing & Credits
                  </h1>
                </div>
                <p className="text-blue-100 text-lg max-w-2xl leading-relaxed">
                  Manage your credits, track usage, and view transaction history with real-time insights
                </p>
              </div>
              
              <div className="flex gap-4">
                <div className="bg-white/10 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/20 text-center shadow-xl hover:scale-105 transition-transform duration-300">
                  <div className="text-3xl font-black mb-1">
                    {creditsBalance}
                  </div>
                  <div className="text-xs text-blue-200 font-semibold uppercase tracking-wider">
                    Available Credits
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-2xl px-6 py-4 border border-white/20 text-center shadow-xl hover:scale-105 transition-transform duration-300">
                  <div className="text-3xl font-black mb-1">
                    {usageStats.totalTransactions}
                  </div>
                  <div className="text-xs text-blue-200 font-semibold uppercase tracking-wider">
                    Total Transactions
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-48 translate-x-48 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full translate-y-40 -translate-x-40 blur-3xl" />
        </div>

        {/* Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { 
              label: "Available Credits", 
              value: creditsBalance,
              icon: CreditCard,
              gradient: "from-blue-500 to-blue-600",
              glow: "blue",
              subtitle: "Current Balance"
            },
            { 
              label: "Monthly Usage", 
              value: usageStats.creditsSpentThisMonth,
              icon: TrendingUp,
              gradient: "from-red-500 to-red-600",
              glow: "red",
              subtitle: "This Month"
            },
            { 
              label: "Avg Daily Usage", 
              value: usageStats.averageDailyUsage,
              icon: Activity,
              gradient: "from-blue-500 to-red-600",
              glow: "blue",
              subtitle: "Usage Pattern"
            },
            { 
              label: "Monthly Trend", 
              value: `+${usageStats.monthlyTrend}%`,
              icon: Zap,
              gradient: "from-green-500 to-green-600",
              glow: "green",
              subtitle: "vs Last Month"
            },
          ].map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="relative group/stat">
                <div className={`absolute -inset-1 bg-gradient-to-r ${stat.gradient} rounded-2xl opacity-20 blur-xl group-hover/stat:opacity-40 transition-opacity duration-500`} />
                <div className="relative bg-white rounded-2xl shadow-xl border border-gray-200 p-6 hover:shadow-2xl transition-all duration-300">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`p-3 bg-gradient-to-br ${stat.gradient} rounded-xl shadow-lg shadow-${stat.glow}-500/30 group-hover/stat:scale-110 transition-transform duration-300`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="text-right">
                      <div className={`text-2xl font-black bg-gradient-to-r ${stat.gradient} bg-clip-text text-transparent`}>
                        {stat.value}
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{stat.subtitle}</p>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-gray-600 uppercase tracking-wider">
                    {stat.label}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Left Column - Balance & Quick Actions */}
          <div className="xl:col-span-1 space-y-8">
            {/* Enhanced Credits Balance Card */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 via-red-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
              
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
                <div className="relative bg-gradient-to-r from-blue-50 via-red-50/30 to-blue-50/30 px-6 py-6 border-b border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Available Balance</p>
                      <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 bg-clip-text text-transparent mt-2">
                        {creditsBalance} Credits
                      </h2>
                      <p className="text-gray-500 text-sm mt-1">≈ {(creditsBalance * 0.1).toFixed(2)} USD</p>
                    </div>
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                      <CreditCard className="w-6 h-6 text-white" />
                    </div>
                  </div>
                  <button
                    onClick={handleTopUpClick}
                    className="w-full bg-gradient-to-r from-blue-500 to-red-600 text-white py-4 rounded-xl font-bold shadow-xl shadow-blue-500/30 hover:shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300"
                  >
                    Top Up Credits
                  </button>
                </div>
              </div>
            </div>

            {/* Enhanced Quick Actions */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-red-400 via-blue-500 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
              
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
                <div className="relative bg-gradient-to-r from-red-50 via-blue-50/30 to-red-50/30 px-6 py-6 border-b border-gray-200">
                  <h3 className="font-bold text-lg bg-gradient-to-r from-red-600 via-blue-600 to-red-700 bg-clip-text text-transparent mb-4">
                    Quick Actions
                  </h3>
                  <div className="space-y-3">
                    <button className="w-full flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50 hover:scale-105 transition-all duration-300 group/action">
                      <Download className="w-5 h-5 text-gray-500 group-hover/action:text-blue-600 transition-colors duration-300" />
                      <span className="text-gray-700 group-hover/action:text-blue-600 font-medium transition-colors duration-300">Export Statements</span>
                    </button>
                    <button className="w-full flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white hover:border-red-300 hover:bg-red-50 hover:scale-105 transition-all duration-300 group/action">
                      <Settings className="w-5 h-5 text-gray-500 group-hover/action:text-red-600 transition-colors duration-300" />
                      <span className="text-gray-700 group-hover/action:text-red-600 font-medium transition-colors duration-300">Billing Settings</span>
                    </button>
                    <button className="w-full flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50 hover:scale-105 transition-all duration-300 group/action">
                      <HelpCircle className="w-5 h-5 text-gray-500 group-hover/action:text-blue-600 transition-colors duration-300" />
                      <span className="text-gray-700 group-hover/action:text-blue-600 font-medium transition-colors duration-300">Support & Help</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Analytics & History */}
          <div className="xl:col-span-2 space-y-8">
            {/* Enhanced Low Balance Alert */}
            {creditsBalance < 50 && (
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-red-400 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
                
                <div className="relative bg-gradient-to-r from-red-50 to-red-100 border-2 border-red-300 rounded-3xl p-6 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-red-400/10 to-red-500/10 animate-pulse-slow" />
                  
                  <div className="relative z-10 flex items-center gap-4">
                    <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/30">
                      <AlertCircle className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-red-900 text-lg">Low Credit Balance</h4>
                      <p className="text-red-700 text-sm mt-1">
                        Your balance is running low. Top up now to ensure uninterrupted service.
                      </p>
                    </div>
                    <button
                      onClick={handleTopUpClick}
                      className="bg-gradient-to-r from-red-500 to-red-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-red-500/30 hover:shadow-2xl hover:shadow-red-500/50 hover:scale-105 transition-all duration-300 whitespace-nowrap"
                    >
                      Top Up Now
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Enhanced Usage Analytics Section */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 via-red-500 to-blue-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
              
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
                <div className="relative bg-gradient-to-r from-blue-50 via-red-50/30 to-blue-50/30 px-6 py-6 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 via-red-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30">
                        <TrendingUp className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 bg-clip-text text-transparent">
                          Usage Analytics
                        </h3>
                        <p className="text-gray-600 text-sm">Detailed credit usage and spending patterns</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-gradient-to-br from-blue-50 via-red-50/20 to-blue-50/30 rounded-2xl p-5 border border-blue-200">
                      <h4 className="font-semibold text-gray-900 mb-3">Total Credits Spent</h4>
                      <div className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-red-600 bg-clip-text text-transparent">
                        {usageStats.totalCreditsSpent}
                      </div>
                      <p className="text-gray-600 text-sm mt-2">All-time total</p>
                    </div>
                    
                    <div className="bg-gradient-to-br from-red-50 via-blue-50/20 to-red-50/30 rounded-2xl p-5 border border-red-200">
                      <h4 className="font-semibold text-gray-900 mb-3">Monthly Trend</h4>
                      <div className="text-3xl font-bold bg-gradient-to-r from-red-600 to-blue-600 bg-clip-text text-transparent">
                        +{usageStats.monthlyTrend}%
                      </div>
                      <p className="text-gray-600 text-sm mt-2">vs previous month</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced Transaction History */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-red-400 via-blue-500 to-red-600 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
              
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
                <div className="relative bg-gradient-to-r from-red-50 via-blue-50/30 to-red-50/30 px-6 py-6 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-red-500 via-blue-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg shadow-red-500/30">
                        <History className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold bg-gradient-to-r from-red-600 via-blue-600 to-red-700 bg-clip-text text-transparent">
                          Top-up History
                        </h3>
                        <p className="text-gray-600 text-sm">Recent credit transactions and purchases</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-300 hover:scale-110">
                        <Download className="w-5 h-5" />
                      </button>
                      <button className="p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-300 hover:scale-110">
                        <Filter className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
                <div>
                  <TopUpHistory transactions={transactions} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BillingPage;