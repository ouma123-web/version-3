import React, { useState } from "react";
import {
  DollarSign,
  TrendingUp,
  Calendar,
  Download,
  Filter,
  RefreshCw,
  BarChart3,
  PieChart,
  Clock,
  Target,
  Award,
  Database,
  Cpu,
  Box,
  Video,
  ChevronDown,
  CreditCard,
  Star,
} from "lucide-react";

const EarningsPage: React.FC = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState("30d");

  return (
    <div className="min-h-screen bg-white p-8">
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
      `}</style>

      <div className="max-w-8xl mx-auto space-y-10">
        {/* Enhanced Animated Header - Matching My Machines Design */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-red-600 to-blue-700 p-12 text-white shadow-2xl">
          {/* Animated particles */}
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full opacity-20"
              style={{
                width: `${15 + Math.random() * 40}px`,
                height: `${15 + Math.random() * 40}px`,
                background: "radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 70%)",
                animation: `float ${8 + Math.random() * 4}s ease-in-out ${i * 0.3}s infinite`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
            />
          ))}
          
          {/* Content */}
          <div className="relative z-10">
            <div className="flex items-start justify-between flex-wrap gap-8">
              <div className="flex-1 min-w-0">
                <div className="inline-flex items-center gap-4 bg-white/10 backdrop-blur-md rounded-3xl px-8 py-4 mb-6 border border-white/20 shadow-2xl">
                  <DollarSign className="h-10 w-10 text-white animate-pulse" />
                  <h1 className="text-5xl font-black tracking-tight">
                    Earnings & Payments
                  </h1>
                </div>
                <p className="text-blue-100 text-xl max-w-3xl leading-relaxed">
                  Advanced financial tracking and payment management with real-time analytics
                </p>
              </div>
              
              <div className="flex gap-6">
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    €2,847.50
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Total Earnings
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-md rounded-3xl px-8 py-6 border border-white/20 text-center shadow-2xl hover:scale-105 transition-transform duration-300">
                  <div className="text-4xl font-black mb-2">
                    €89.20
                  </div>
                  <div className="text-sm text-blue-200 font-semibold uppercase tracking-wider">
                    Pending
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-6 mt-10">
              <div className="relative group">
                <select 
                  value={selectedTimeRange}
                  onChange={(e) => setSelectedTimeRange(e.target.value)}
                  className="px-8 py-5 bg-white/10 backdrop-blur-md border border-white/30 rounded-2xl text-white focus:bg-white/30 transition-all duration-300 appearance-none pr-12 hover:bg-white/30 text-lg font-medium"
                >
                  <option value="7d" className="text-gray-900">Last 7 Days</option>
                  <option value="30d" className="text-gray-900">Last 30 Days</option>
                  <option value="90d" className="text-gray-900">Last 90 Days</option>
                  <option value="1y" className="text-gray-900">Last Year</option>
                  <option value="all" className="text-gray-900">All Time</option>
                </select>
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 pointer-events-none transition-transform duration-300 group-hover:scale-110">
                  <ChevronDown className="w-6 h-6 text-white" />
                </div>
              </div>
              
              <button
                className="group/btn relative flex items-center gap-4 px-10 py-5 bg-gradient-to-r from-blue-500 via-red-500 to-blue-600 text-white rounded-2xl font-bold shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 overflow-hidden text-lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000" />
                <Download className="h-6 w-6 relative z-10" />
                <span className="relative z-10">Export Data</span>
              </button>
              
              <button
                className="group/refresh flex items-center gap-4 px-10 py-5 bg-white/10 backdrop-blur-md border border-white/30 text-white rounded-2xl font-bold shadow-2xl hover:shadow-white/20 hover:scale-105 transition-all duration-300 text-lg"
              >
                <RefreshCw className="h-6 w-6 group-hover/refresh:rotate-180 transition-transform duration-300" />
                <span>Refresh</span>
              </button>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-48 translate-x-48 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-white/5 rounded-full translate-y-40 -translate-x-40 blur-3xl" />
        </div>

        {/* Enhanced Earnings Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              title: "Total Earnings",
              value: "€2,847.50",
              change: "+12.5% from last month",
              icon: DollarSign,
              color: "from-green-500 to-green-600",
              trend: "up"
            },
            {
              title: "This Month",
              value: "€247.50",
              change: "+8.2% from last month",
              icon: BarChart3,
              color: "from-blue-500 to-blue-600",
              trend: "up"
            },
            {
              title: "Pending Payment",
              value: "€89.20",
              change: "Will be paid Dec 15",
              icon: Clock,
              color: "from-yellow-500 to-yellow-600",
              trend: "pending"
            },
            {
              title: "Hourly Rate",
              value: "€0.85",
              change: "Average this month",
              icon: Award,
              color: "from-purple-500 to-purple-600",
              trend: "target"
            },
          ].map((card, index) => (
            <div key={index} className="relative group/stat">
              <div className={`absolute -inset-2 bg-gradient-to-r ${card.color} rounded-3xl opacity-20 blur-xl group-hover/stat:opacity-40 transition-opacity duration-500`} />
              
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
                <div className="flex items-start justify-between mb-6">
                  <div className={`p-4 bg-gradient-to-br ${card.color} rounded-2xl shadow-xl group-hover/stat:scale-110 transition-transform duration-300`}>
                    <card.icon className="h-8 w-8 text-white" />
                  </div>
                  <div className="text-right">
                    <div className="text-3xl font-black text-gray-900">{card.value}</div>
                    <p className="text-sm text-green-600 font-semibold mt-2">{card.change}</p>
                  </div>
                </div>
                <div className="text-lg font-bold text-gray-600 uppercase tracking-wider mb-4">
                  {card.title}
                </div>
                <div className="flex items-center gap-2">
                  {card.trend === "up" && <TrendingUp className="w-5 h-5 text-green-600" />}
                  {card.trend === "pending" && <Clock className="w-5 h-5 text-yellow-600" />}
                  {card.trend === "target" && <Target className="w-5 h-5 text-blue-600" />}
                  <span className={`text-sm ${
                    card.trend === "up" ? "text-green-600" : 
                    card.trend === "pending" ? "text-yellow-600" : "text-blue-600"
                  } font-medium`}>
                    {card.change}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Enhanced Earnings Analytics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Enhanced Earnings Trend Chart */}
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-gray-900 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                  Earnings Trend
                </h2>
                <div className="flex items-center gap-3">
                  <button className="p-3 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all duration-300 transform hover:scale-110 hover:rotate-12">
                    <BarChart3 className="w-6 h-6" />
                  </button>
                  <button className="p-3 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-2xl transition-all duration-300 transform hover:scale-110 hover:rotate-12">
                    <PieChart className="w-6 h-6" />
                  </button>
                </div>
              </div>
              
              {/* Horizontal Bar Chart */}
              <div className="space-y-6">
                {[
                  { label: "Machine Learning", value: 1250, percentage: 44, color: "from-blue-500 to-blue-600" },
                  { label: "3D Rendering", value: 890, percentage: 31, color: "from-green-500 to-green-600" },
                  { label: "Data Processing", value: 456, percentage: 16, color: "from-purple-500 to-purple-600" },
                  { label: "Video Encoding", value: 250, percentage: 9, color: "from-orange-500 to-orange-600" },
                ].map((item, index) => (
                  <div key={index} className="space-y-3 group/item">
                    <div className="flex justify-between items-center">
                      <span className="text-lg font-medium text-gray-700 group-hover/item:text-blue-600 transition-colors duration-300">
                        {item.label}
                      </span>
                      <span className="text-lg font-bold text-gray-900 group-hover/item:scale-110 transition-transform duration-300">
                        €{item.value}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className={`bg-gradient-to-r ${item.color} h-3 rounded-full transition-all duration-1000 ease-out group-hover/item:scale-x-105 origin-left`}
                          style={{ width: `${item.percentage}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-gray-600 min-w-10 group-hover/item:text-blue-600 transition-colors duration-300">
                        {item.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between text-base text-gray-600 mt-8 pt-6 border-t border-gray-200">
                <span className="hover:text-blue-600 transition-colors duration-300">Dec 1</span>
                <span className="hover:text-blue-600 transition-colors duration-300">Dec 8</span>
                <span className="hover:text-blue-600 transition-colors duration-300">Dec 15</span>
                <span className="hover:text-blue-600 transition-colors duration-300">Dec 22</span>
                <span className="hover:text-blue-600 transition-colors duration-300">Dec 30</span>
              </div>
            </div>
          </div>

          {/* Enhanced Earnings Breakdown */}
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
              <h2 className="text-2xl font-bold text-gray-900 mb-8 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                Earnings Distribution
              </h2>
              <div className="space-y-8">
                {[
                  {
                    type: "Machine Learning",
                    amount: 1250.5,
                    percentage: 44,
                    color: "from-blue-500 to-blue-600",
                    icon: Cpu,
                    trend: "+12%"
                  },
                  {
                    type: "3D Rendering",
                    amount: 890.25,
                    percentage: 31,
                    color: "from-green-500 to-green-600",
                    icon: Box,
                    trend: "+8%"
                  },
                  {
                    type: "Data Processing",
                    amount: 456.75,
                    percentage: 16,
                    color: "from-purple-500 to-purple-600",
                    icon: Database,
                    trend: "+5%"
                  },
                  {
                    type: "Video Encoding",
                    amount: 250.0,
                    percentage: 9,
                    color: "from-orange-500 to-orange-600",
                    icon: Video,
                    trend: "+3%"
                  },
                ].map((item, index) => (
                  <div key={index} className="space-y-4 group/item">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-xl bg-gradient-to-r ${item.color} transition-all duration-300 group-hover/item:scale-110`}>
                          <item.icon className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <span className="text-lg font-medium text-gray-900 group-hover/item:text-blue-600 transition-colors duration-300">
                            {item.type}
                          </span>
                          <span className="text-sm text-green-600 font-bold ml-3 group-hover/item:scale-110 transition-transform duration-300">
                            {item.trend}
                          </span>
                        </div>
                      </div>
                      <span className="text-lg font-bold text-gray-900 group-hover/item:scale-110 transition-transform duration-300">
                        €{item.amount.toFixed(2)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                      <div
                        className={`bg-gradient-to-r ${item.color} h-3 rounded-full transition-all duration-1000 ease-out group-hover/item:from-blue-600 group-hover/item:to-purple-700`}
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                    <div className="text-sm text-gray-500 text-right group-hover/item:text-gray-700 transition-colors duration-300">
                      {item.percentage}% of total earnings • €{(item.amount / 30).toFixed(2)}/day
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Financial Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Performance Metrics */}
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
              <div className="space-y-8">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-4 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                  <div className="p-3 bg-blue-100 rounded-2xl transition-all duration-300 group-hover:scale-110">
                    <Target className="w-6 h-6 text-blue-600" />
                  </div>
                  Performance Metrics
                </h3>
                <div className="space-y-6">
                  {[
                    { label: "Best Day", value: "€45.20 (Dec 12)", icon: TrendingUp },
                    { label: "Best Week", value: "€298.50 (Week 2)", icon: Award },
                    { label: "Best Month", value: "€1,156.80 (Nov 2024)", icon: Star },
                    { label: "Avg. Daily", value: "€8.25", icon: BarChart3 },
                  ].map((metric, index) => (
                    <div 
                      key={index}
                      className="flex justify-between items-center p-4 rounded-2xl hover:bg-blue-50 transition-all duration-300 group/metric"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-gray-100 rounded-xl group-hover/metric:bg-blue-100 transition-colors duration-300">
                          <metric.icon className="w-4 h-4 text-gray-600 group-hover/metric:text-blue-600 transition-colors duration-300" />
                        </div>
                        <span className="text-base text-gray-600 group-hover/metric:text-blue-600 transition-colors duration-300">
                          {metric.label}
                        </span>
                      </div>
                      <span className="text-base font-medium text-gray-900 group-hover/metric:scale-110 transition-transform duration-300">
                        {metric.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Goals & Targets */}
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
              <div className="space-y-8">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-4 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                  <div className="p-3 bg-purple-100 rounded-2xl transition-all duration-300 group-hover:scale-110">
                    <Award className="w-6 h-6 text-purple-600" />
                  </div>
                  Goals & Targets
                </h3>
                <div className="space-y-8">
                  {[
                    { label: "Monthly Goal", current: 300, target: 500, color: "from-blue-500 to-purple-600", progress: 60 },
                    { label: "Weekly Goal", current: 75, target: 125, color: "from-green-500 to-green-600", progress: 60 },
                  ].map((goal, index) => (
                    <div key={index} className="group/goal">
                      <div className="flex justify-between items-center mb-4">
                        <span className="text-base text-gray-600 group-hover/goal:text-blue-600 transition-colors duration-300">
                          {goal.label}
                        </span>
                        <span className="text-base font-medium text-gray-900 group-hover/goal:scale-110 transition-transform duration-300">
                          €{goal.current} / €{goal.target}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className={`bg-gradient-to-r ${goal.color} h-3 rounded-full transition-all duration-1000 ease-out group-hover/goal:scale-y-125 origin-bottom`}
                          style={{ width: `${goal.progress}%` }}
                        />
                      </div>
                      <p className="text-sm text-gray-500 mt-3 text-right group-hover/goal:text-gray-700 transition-colors duration-300">
                        {goal.progress}% complete • €{goal.target - goal.current} to go
                      </p>
                    </div>
                  ))}
                  <div className="p-6 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-3xl group/tip hover:scale-105 transition-all duration-300">
                    <p className="text-base text-blue-800 group-hover/tip:text-blue-900 transition-colors duration-300">
                      <strong className="group-hover/tip:scale-110 transition-transform duration-300 text-lg">🎯 Tip:</strong> You're on track to exceed your monthly goal by 15%!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Payment Schedule */}
          <div className="relative group">
            <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
            
            <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
              <div className="space-y-8">
                <h3 className="text-xl font-bold text-gray-900 flex items-center gap-4 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                  <div className="p-3 bg-green-100 rounded-2xl transition-all duration-300 group-hover:scale-110">
                    <Calendar className="w-6 h-6 text-green-600" />
                  </div>
                  Payment Schedule
                </h3>
                <div className="space-y-6">
                  {[
                    { label: "Next Payout", value: "Dec 15, 2024", icon: Calendar },
                    { label: "Amount", value: "€89.20", icon: DollarSign },
                    { label: "Method", value: "Bank Transfer", icon: CreditCard },
                    { label: "Frequency", value: "Bi-weekly", icon: RefreshCw },
                  ].map((item, index) => (
                    <div 
                      key={index}
                      className="flex justify-between items-center p-4 rounded-2xl hover:bg-green-50 transition-all duration-300 group/item"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 bg-gray-100 rounded-xl group-hover/item:bg-green-100 transition-colors duration-300">
                          <item.icon className="w-4 h-4 text-gray-600 group-hover/item:text-green-600 transition-colors duration-300" />
                        </div>
                        <span className="text-base text-gray-600 group-hover/item:text-green-600 transition-colors duration-300">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-base font-medium text-gray-900 group-hover/item:scale-110 transition-transform duration-300">
                        {item.value}
                      </span>
                    </div>
                  ))}
                  <div className="p-6 bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-3xl group/note hover:scale-105 transition-all duration-300">
                    <p className="text-base text-yellow-800 group-hover/note:text-yellow-900 transition-colors duration-300">
                      <strong className="group-hover/note:scale-110 transition-transform duration-300 text-lg">📝 Note:</strong> Minimum payout threshold is €50. You have €39.20 pending.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Recent Transactions */}
        <div className="relative group">
          <div className="absolute -inset-2 bg-gradient-to-r from-blue-400 to-red-500 rounded-3xl opacity-20 blur-xl group-hover:opacity-30 transition-opacity duration-500" />
          
          <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-200 p-8 hover:shadow-3xl transition-all duration-300">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-bold text-gray-900 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 transition-all duration-300">
                Recent Transactions
              </h2>
              <div className="flex items-center gap-4">
                <button className="p-3 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-2xl transition-all duration-300 transform hover:scale-110 hover:rotate-12">
                  <Filter className="w-6 h-6" />
                </button>
                <button className="px-6 py-3 text-blue-600 hover:text-blue-700 font-bold transition-all duration-300 hover:scale-105 text-lg">
                  View All
                </button>
              </div>
            </div>
            <div className="space-y-4">
              {[
                {
                  id: 1,
                  description: "Job #1234 - Deep Learning Training",
                  amount: "€12.50",
                  date: "Dec 10, 2024",
                  time: "2:15 PM",
                  status: "completed",
                  type: "earning",
                  jobType: "Machine Learning",
                  icon: Cpu
                },
                {
                  id: 2,
                  description: "Job #1233 - 3D Scene Rendering",
                  amount: "€8.75",
                  date: "Dec 10, 2024",
                  time: "1:30 PM",
                  status: "completed",
                  type: "earning",
                  jobType: "3D Rendering",
                  icon: Box
                },
                {
                  id: 3,
                  description: "Job #1232 - Data Processing Pipeline",
                  amount: "€15.25",
                  date: "Dec 9, 2024",
                  time: "4:45 PM",
                  status: "completed",
                  type: "earning",
                  jobType: "Data Processing",
                  icon: Database
                },
                {
                  id: 4,
                  description: "Monthly Payout - November 2024",
                  amount: "+€247.50",
                  date: "Dec 5, 2024",
                  time: "9:00 AM",
                  status: "completed",
                  type: "payout",
                  jobType: "Payment",
                  icon: DollarSign
                },
                {
                  id: 5,
                  description: "Job #1231 - Video Encoding Batch",
                  amount: "€31.20",
                  date: "Dec 4, 2024",
                  time: "3:20 PM",
                  status: "completed",
                  type: "earning",
                  jobType: "Video Encoding",
                  icon: Video
                },
              ].map((transaction, index) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-6 border border-gray-200 rounded-3xl hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 transition-all duration-300 hover:scale-105 group/transaction"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex items-center gap-6">
                    <div className={`p-3 rounded-2xl transition-all duration-300 group-hover/transaction:scale-110 ${
                      transaction.status === "completed" ? "bg-green-100" : 
                      transaction.status === "pending" ? "bg-yellow-100" : "bg-red-100"
                    }`}>
                      <transaction.icon className={`w-6 h-6 ${
                        transaction.status === "completed" ? "text-green-600" : 
                        transaction.status === "pending" ? "text-yellow-600" : "text-red-600"
                      }`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-gray-900 text-lg group-hover/transaction:text-blue-600 transition-colors duration-300">
                        {transaction.description}
                      </p>
                      <div className="flex items-center gap-3 text-base text-gray-600 group-hover/transaction:text-gray-700 transition-colors duration-300">
                        <span>
                          {transaction.date} at {transaction.time}
                        </span>
                        <span className="group-hover/transaction:scale-125 transition-transform duration-300">•</span>
                        <span className="capitalize">{transaction.jobType}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right group/amount">
                    <p
                      className={`font-black text-xl transition-all duration-300 group-hover/amount:scale-110 ${
                        transaction.amount.startsWith("+")
                          ? "text-green-600 group-hover/amount:text-green-700"
                          : "text-gray-900 group-hover/amount:text-blue-600"
                      }`}
                    >
                      {transaction.amount}
                    </p>
                    <p className="text-base text-gray-500 group-hover/transaction:text-gray-700 transition-colors duration-300 capitalize">
                      {transaction.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EarningsPage;