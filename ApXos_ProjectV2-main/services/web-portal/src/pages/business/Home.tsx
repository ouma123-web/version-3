import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Cpu,
  Zap,
  Shield,
  Globe,
  ArrowRight,
  Play,
  CheckCircle,
  Star,
  Users,
  Server,
  DollarSign,
  TrendingUp,
  Clock,
  ChevronRight,
  Activity,
  MapPin,
  Twitter,
  Github,
  Linkedin,
  Sparkles,
} from "lucide-react";
import Navbar from "../../components/layout/navbar/Navbar";
import heroNetwork from "../business/assets/hero-network.jpg";
import serversNetwork from "../business/assets/servers-network.jpg";
import globalNetwork from "../business/assets/global-network.jpg";

const BusinessHomePage: React.FC = () => {
  const navigate = useNavigate();
  const [activeFeature, setActiveFeature] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const [isVisible, setIsVisible] = useState<{ [key: string]: boolean }>({});

  // Color definitions with red, blue, white, grey and their gradients
  const colors = {
    // White shades
    white: "#ffffff",
    white90: "rgba(255,255,255,0.9)",
    white80: "rgba(255,255,255,0.8)",
    white50: "rgba(255,255,255,0.5)",
    white20: "rgba(255,255,255,0.2)",
    white10: "rgba(255,255,255,0.1)",
    white5: "rgba(255,255,255,0.05)",

    // Grey shades
    grey50: "#f9fafb",
    grey100: "#f3f4f6",
    grey200: "#e5e7eb",
    grey300: "#d1d5db",
    grey400: "#9ca3af",
    grey500: "#6b7280",
    grey600: "#4b5563",
    grey700: "#374151",
    grey800: "#1f2937",
    grey900: "#111827",

    // Blue shades
    blue50: "#eff6ff",
    blue100: "#dbeafe",
    blue200: "#bfdbfe",
    blue300: "#93c5fd",
    blue400: "#60a5fa",
    blue500: "#3b82f6",
    blue600: "#2563eb",
    blue700: "#1d4ed8",
    blue800: "#1e40af",
    blue900: "#1e3a8a",

    // Red shades
    red50: "#fef2f2",
    red100: "#fee2e2",
    red200: "#fecaca",
    red300: "#fca5a5",
    red400: "#f87171",
    red500: "#ef4444",
    red600: "#dc2626",
    red700: "#b91c1c",
    red800: "#991b1b",
    red900: "#7f1d1d",

    // Semantic names for easier usage
    background: "#ffffff",
    foreground: "#111827",
    primary: "#dc2626", // red600
    primaryForeground: "#ffffff",
    secondary: "#f9fafb", // grey50
    secondaryForeground: "#111827",
    accent: "#dc2626", // red600
    accentForeground: "#ffffff",
    border: "#e5e7eb", // grey200
    muted: "#f3f4f6", // grey100
    mutedForeground: "#6b7280", // grey500
  };

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll);
    
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible((prev) => ({ ...prev, [entry.target.id]: true }));
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('[data-animate]').forEach((el) => {
      observer.observe(el);
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % features.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const features = [
    {
      icon: Cpu,
      title: "Decentralized Computing",
      description: "Access powerful computing resources from a global network of providers. No single point of failure, no vendor lock-in.",
    },
    {
      icon: DollarSign,
      title: "Cost-Effective",
      description: "Pay only for what you use. Competitive pricing from providers worldwide. No upfront costs or long-term commitments.",
    },
    {
      icon: Globe,
      title: "Global Network",
      description: "Access computing power from providers worldwide. Choose the best location for your needs and reduce latency.",
    },
    {
      icon: Shield,
      title: "Secure & Private",
      description: "Your data stays secure with encrypted connections and privacy-focused architecture. No data mining or surveillance.",
    },
  ];

  const benefits = [
    {
      icon: TrendingUp,
      title: "Scale Instantly",
      description: "Scale your computing needs up or down instantly based on demand. No capacity planning required.",
    },
    {
      icon: Clock,
      title: "24/7 Availability",
      description: "Access computing resources around the clock from our global network of providers.",
    },
    {
      icon: Users,
      title: "Community Driven",
      description: "Join a growing community of developers, researchers, and organizations using decentralized computing.",
    },
    {
      icon: Zap,
      title: "Easy to Use",
      description: "Simple interface to find and rent computing power. No complex setup or technical expertise required.",
    },
  ];

  const stats = [
    { icon: Users, value: "1,000+", label: "Active Users", change: "+25%" },
    { icon: Server, value: "500+", label: "Available Machines", change: "+40%" },
    { icon: MapPin, value: "50+", label: "Countries", change: "+15%" },
    { icon: Activity, value: "99.9%", label: "Uptime", change: "+0.1%" },
  ];

  const testimonials = [
    {
      name: "Sarah Chen",
      role: "AI Researcher",
      company: "TechCorp",
      content: "APXOS has revolutionized our ML training pipeline. We can access powerful GPUs on-demand without the upfront costs of buying hardware.",
      rating: 5,
    },
    {
      name: "Michael Rodriguez",
      role: "CTO",
      company: "StartupXYZ",
      content: "The marketplace model is brilliant. We can scale our computing needs instantly and only pay for what we use.",
      rating: 5,
    },
    {
      name: "Dr. Emily Watson",
      role: "Data Scientist",
      company: "ResearchLab",
      content: "Access to high-performance computing has accelerated our research. The global provider network gives us great options.",
      rating: 5,
    },
  ];

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ backgroundColor: colors.background }}>
      {/* Inline Styles */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes slide-in-left {
          from {
            opacity: 0;
            transform: translateX(-50px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        @keyframes slide-in-right {
          from {
            opacity: 0;
            transform: translateX(50px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        @keyframes scale-in {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes pulse-glow {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.8; }
        }
        @keyframes gradient-shift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes bounce {
          0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
          40% { transform: translateY(-10px); }
          60% { transform: translateY(-5px); }
        }
        @keyframes red-pulse {
          0%, 100% { 
            opacity: 0.2;
            filter: brightness(0.8) hue-rotate(0deg);
          }
          50% { 
            opacity: 0.4;
            filter: brightness(1.2) hue-rotate(10deg);
          }
        }
        .animate-fade-in { animation: fade-in 1s ease-out; }
        .animate-fade-in-up { animation: fade-in-up 1s ease-out; }
        .animate-slide-in-left { animation: slide-in-left 1s ease-out; }
        .animate-slide-in-right { animation: slide-in-right 1s ease-out; }
        .animate-scale-in { animation: scale-in 0.6s ease-out; }
        .animate-float { animation: float 6s ease-in-out infinite; }
        .animate-pulse-glow { animation: pulse-glow 4s ease-in-out infinite; }
        .animate-gradient-shift { 
          animation: gradient-shift 3s ease infinite;
          background-size: 200% 200%;
        }
        .animate-bounce { animation: bounce 2s infinite; }
        .animate-red-pulse { animation: red-pulse 3s ease-in-out infinite; }
      `}</style>

      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-40 overflow-hidden">
        {/* White Background */}
        <div className="absolute inset-0 bg-white" />

        {/* Animated World Network Background with Red Theme */}
        <div className="absolute inset-0">
          {/* Main World Network Image with Red Filter */}
          <div 
            className="absolute inset-0 opacity-15 transition-transform duration-700 animate-red-pulse"
            style={{
              backgroundImage: `url(${heroNetwork})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              transform: `translateY(${scrollY * 0.4}px) scale(1.1)`,
              filter: 'hue-rotate(-30deg) saturate(2) brightness(0.8)'
            }}
          />

          {/* Red Network Lines Overlay */}
          <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* Animated red network paths */}
            <path
              d="M10,50 Q25,30 40,50 T70,50 T90,30"
              stroke={colors.red500}
              strokeWidth="0.5"
              fill="none"
              className="animate-pulse-glow"
            />
            <path
              d="M10,30 Q35,60 50,30 T80,70 T95,40"
              stroke={colors.red400}
              strokeWidth="0.5"
              fill="none"
              className="animate-pulse-glow"
              style={{ animationDelay: '1s' }}
            />
            <path
              d="M5,70 Q30,40 60,70 T80,20 T95,60"
              stroke={colors.red300}
              strokeWidth="0.3"
              fill="none"
              className="animate-pulse-glow"
              style={{ animationDelay: '2s' }}
            />
            <path
              d="M20,10 Q40,80 70,10 T90,90"
              stroke={colors.red600}
              strokeWidth="0.4"
              fill="none"
              className="animate-pulse-glow"
              style={{ animationDelay: '1.5s' }}
            />
          </svg>

          {/* Red Animated nodes/points */}
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full animate-float opacity-50"
              style={{
                width: `${Math.random() * 6 + 2}px`,
                height: `${Math.random() * 6 + 2}px`,
                background: `radial-gradient(circle, ${colors.red400}, ${colors.red600})`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 5}s`,
                animationDuration: `${8 + Math.random() * 10}s`,
                boxShadow: `0 0 15px ${colors.red500}, 0 0 30px ${colors.red400}`
              }}
            />
          ))}
        </div>

        {/* Red Gradient Mesh Background */}
        <div className="absolute inset-0">
          <div style={{ 
            background: `linear-gradient(135deg, ${colors.white}, ${colors.red50}30, ${colors.white})`,
            position: 'absolute',
            inset: 0
          }} />
          <div className="absolute top-0 left-0 w-full h-full opacity-30">
            {/* Red Animated orbs */}
            <div style={{ 
              background: `radial-gradient(circle, ${colors.red200}40, transparent 70%)`,
              position: 'absolute',
              top: '5rem',
              left: '2.5rem',
              width: '24rem',
              height: '24rem',
              borderRadius: '50%',
              filter: 'blur(60px)',
              animation: 'pulse-glow 6s ease-in-out infinite',
            }} />
            <div style={{ 
              background: `radial-gradient(circle, ${colors.red300}50, transparent 70%)`,
              position: 'absolute',
              bottom: '5rem',
              right: '2.5rem',
              width: '500px',
              height: '500px',
              borderRadius: '50%',
              filter: 'blur(60px)',
              animation: 'pulse-glow 6s ease-in-out infinite 2s',
            }} />
            <div style={{ 
              background: `radial-gradient(circle, ${colors.red100}30, transparent 70%)`,
              position: 'absolute',
              top: '50%',
              left: '33%',
              width: '18rem',
              height: '18rem',
              borderRadius: '50%',
              filter: 'blur(60px)',
              animation: 'float 8s ease-in-out infinite 1s',
            }} />
          </div>
        </div>

        {/* Red Floating Particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(25)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full animate-float"
              style={{
                width: `${Math.random() * 4 + 1}px`,
                height: `${Math.random() * 4 + 1}px`,
                backgroundColor: colors.red500,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 8}s`,
                animationDuration: `${6 + Math.random() * 12}s`,
                opacity: 0.3 + Math.random() * 0.3,
                boxShadow: `0 0 ${Math.random() * 10 + 5}px ${colors.red400}`
              }}
            />
          ))}
        </div>

        {/* Red Animated Grid Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {/* Horizontal lines */}
            {[...Array(10)].map((_, i) => (
              <line
                key={`h-${i}`}
                x1="0"
                y1={i * 10}
                x2="100"
                y2={i * 10}
                stroke={colors.red400}
                strokeWidth="0.2"
                className="animate-pulse-glow"
                style={{ animationDelay: `${i * 0.3}s` }}
              />
            ))}
            {/* Vertical lines */}
            {[...Array(10)].map((_, i) => (
              <line
                key={`v-${i}`}
                x1={i * 10}
                y1="0"
                x2={i * 10}
                y2="100"
                stroke={colors.red400}
                strokeWidth="0.2"
                className="animate-pulse-glow"
                style={{ animationDelay: `${i * 0.3 + 1.5}s` }}
              />
            ))}
          </svg>
        </div>

        <div className="relative max-w-7xl mx-auto px-6" id="hero" data-animate>
          <div className="text-center">

            <h1 className="text-6xl md:text-8xl font-bold mb-8 leading-tight animate-fade-in-up" style={{ color: colors.foreground }}>
              Decentralized Computing
              <span 
                className="block mt-2 bg-clip-text text-transparent animate-gradient-shift"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${colors.red500}, ${colors.red600}, ${colors.red500})`
                }}
              >
                Marketplace
              </span>
            </h1>

            <p 
              className="text-xl md:text-2xl mb-14 max-w-4xl mx-auto leading-relaxed animate-fade-in" 
              style={{ animationDelay: '0.3s', color: colors.grey700 }}
            >
              Rent computing power from a global network of providers. Scale your AI, ML, and data processing workloads with our peer-to-peer computing marketplace.
            </p>

            <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-20 animate-fade-in" style={{ animationDelay: '0.5s' }}>
              <button
                onClick={() => navigate("/dashboard/search")}
                className="group relative px-10 py-5 rounded-2xl font-bold text-lg transition-all duration-500 hover:scale-110 hover:shadow-2xl flex items-center gap-3 overflow-hidden"
                style={{ 
                  background: `linear-gradient(135deg, ${colors.red600}, ${colors.red700})`,
                  color: colors.white,
                  boxShadow: `0 10px 30px ${colors.red300}`
                }}
              >
                <span 
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-gradient-shift"
                  style={{
                    background: `linear-gradient(135deg, ${colors.red500}, ${colors.red600}, ${colors.red700})`
                  }}
                />
                <span className="relative">Get Started</span>
                <ArrowRight className="relative w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
              </button>

              <button 
                className="group px-10 py-5 backdrop-blur-sm border-2 rounded-2xl font-bold text-lg transition-all duration-500 hover:scale-110 hover:shadow-2xl flex items-center gap-3"
                style={{ 
                  background: colors.white90,
                  border: `2px solid ${colors.red600}`,
                  color: colors.red600,
                  boxShadow: `0 4px 15px ${colors.grey200}`
                }}
              >
                <Play className="w-5 h-5 group-hover:scale-110 transition-transform" />
                Watch Demo
              </button>
            </div>

            {/* Trust Indicators with Enhanced Animation */}
            <div className="flex flex-wrap justify-center items-center gap-10 animate-fade-in" style={{ animationDelay: '0.7s', color: colors.grey600 }}>
              {[
                { icon: CheckCircle, text: "Pay Per Use" },
                { icon: CheckCircle, text: "No Vendor Lock-in" },
                { icon: CheckCircle, text: "Global Network" }
              ].map((item, idx) => (
                <div 
                  key={idx}
                  className="group flex items-center gap-3 px-4 py-2 rounded-full transition-all duration-300 cursor-pointer animate-scale-in"
                  style={{ 
                    animationDelay: `${0.8 + idx * 0.1}s`,
                    background: colors.white90,
                    border: `1px solid ${colors.red200}`,
                    boxShadow: `0 2px 10px ${colors.grey100}`,
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  <item.icon 
                    className="w-6 h-6 transition-transform duration-300 group-hover:scale-125" 
                    style={{ color: colors.red500 }} 
                  />
                  <span className="font-medium transition-colors group-hover:text-red-600" style={{ color: 'inherit' }}>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 rounded-full p-1" style={{ border: `2px solid ${colors.red300}` }}>
            <div className="w-1.5 h-3 rounded-full mx-auto animate-pulse" style={{ background: `linear-gradient(135deg, ${colors.red500}, ${colors.red400})` }} />
          </div>
        </div>
      </section>

      {/* Stats Section with Enhanced Grid */}
      <section className="py-24 relative overflow-hidden" id="stats" data-animate style={{ 
        background: `linear-gradient(135deg, ${colors.grey50}, ${colors.white}, ${colors.red50})`
      }}>
        <div className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `url(${globalNetwork})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        
        <div className="max-w-7xl mx-auto px-6 relative">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div 
                key={index} 
                className="group relative"
              >
                <div 
                  className="absolute inset-0 rounded-3xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  style={{
                    background: `linear-gradient(135deg, ${colors.red100}, ${colors.red200})`
                  }}
                />
                <div 
                  className="relative text-center p-8 backdrop-blur-sm rounded-3xl border transition-all duration-500 hover:-translate-y-2 animate-scale-in"
                  style={{
                    background: colors.white90,
                    border: `1px solid ${colors.grey200}`,
                    boxShadow: `0 4px 20px ${colors.grey100}`,
                    animationDelay: `${index * 0.15}s`
                  }}
                >
                  <div 
                    className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-6 group-hover:scale-125 group-hover:rotate-12 transition-all duration-500 shadow-lg"
                    style={{
                      background: `linear-gradient(135deg, ${colors.red500}, ${colors.red600})`
                    }}
                  >
                    <stat.icon className="w-10 h-10" style={{ color: colors.white }} />
                  </div>
                  <div 
                    className="text-5xl font-white mb-3"
                    style={{
                      background: `linear-gradient(135deg, ${colors.grey800}, ${colors.grey600})`,
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent'
                    }}
                  >
                    {stat.value}
                  </div>
                  <div className="mb-2 font-bold text-lg" style={{ color: colors.red600 }}>
                    {stat.label}
                  </div>
                  <div 
                    className="inline-flex items-center gap-1 px-3 py-1 font-bold text-sm rounded-full"
                    style={{
                      background: `linear-gradient(135deg, ${colors.red100}, ${colors.red50})`,
                      color: colors.red700,
                      border: `1px solid ${colors.red200}`
                    }}
                  >
                    <TrendingUp className="w-4 h-4" />
                    {stat.change}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section with 3D Card Effect */}
      <section className="py-32 relative overflow-hidden" id="features" data-animate style={{ 
        background: `linear-gradient(135deg, ${colors.white}, ${colors.grey50})`
      }}>
        <div 
          className="absolute right-0 top-0 w-1/2 h-full opacity-5"
          style={{
            backgroundImage: `url(${serversNetwork})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        <div className="max-w-7xl mx-auto px-6 relative">
          <div className="text-center mb-24 animate-fade-in-up">
            <h2 className="text-5xl md:text-6xl font-black mb-6" style={{ 
              background: `linear-gradient(135deg, ${colors.grey900}, ${colors.red600})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Why Choose APXOS?
            </h2>
            <p className="text-xl md:text-2xl max-w-3xl mx-auto" style={{ color: colors.grey600 }}>
              We provide the most advanced, cost-effective, and reliable decentralized computing platform for modern applications.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            {/* Interactive Feature List */}
            <div className="space-y-6">
              {features.map((feature, index) => (
                <div
                  key={index}
                  className={`group relative p-8 rounded-3xl border cursor-pointer transition-all duration-700 animate-slide-in-left ${
                    activeFeature === index ? "scale-105 shadow-2xl" : "backdrop-blur-sm hover:scale-102"
                  }`}
                  style={{ 
                    animationDelay: `${index * 0.1}s`,
                    background: activeFeature === index 
                      ? `linear-gradient(135deg, ${colors.white}, ${colors.red50})`
                      : colors.white,
                    border: `1px solid ${activeFeature === index ? colors.red300 : colors.grey200}`,
                    boxShadow: activeFeature === index 
                      ? `0 20px 40px ${colors.red100}, 0 0 0 1px ${colors.red200}` 
                      : `0 4px 20px ${colors.grey100}`
                  }}
                  onClick={() => setActiveFeature(index)}
                  onMouseEnter={() => setActiveFeature(index)}
                >
                  <div 
                    className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{
                      background: `linear-gradient(135deg, ${colors.red50}, ${colors.red100})`
                    }}
                  />
                  
                  <div className="relative flex items-start gap-6">
                    <div 
                      className={`p-4 rounded-2xl transition-all duration-500 ${
                        activeFeature === index ? "shadow-lg scale-110" : "group-hover:bg-red-50"
                      }`}
                      style={{
                        background: activeFeature === index 
                          ? `linear-gradient(135deg, ${colors.red500}, ${colors.red600})`
                          : colors.grey100,
                        boxShadow: activeFeature === index ? `0 10px 30px ${colors.red300}` : 'none'
                      }}
                    >
                      <feature.icon 
                        className="w-8 h-8 transition-all duration-300" 
                        style={{ color: activeFeature === index ? colors.white : colors.red600 }} 
                      />
                    </div>
                    
                    <div className="flex-1">
                      <h3 
                        className="text-2xl font-bold mb-3 transition-colors"
                        style={{ 
                          color: activeFeature === index ? colors.red700 : colors.grey800
                        }}
                      >
                        {feature.title}
                      </h3>
                      <p className="leading-relaxed text-lg" style={{ color: colors.grey600 }}>
                        {feature.description}
                      </p>
                    </div>
                    
                    <ChevronRight 
                      className={`w-6 h-6 transition-all duration-500 ${
                        activeFeature === index ? "rotate-90 scale-125" : "group-hover:translate-x-1"
                      }`}
                      style={{ color: activeFeature === index ? colors.red600 : colors.grey400 }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Animated Feature Showcase */}
            <div className="relative animate-slide-in-right">
              <div 
                className="absolute inset-0 rounded-[3rem] blur-3xl animate-pulse-glow"
                style={{
                  background: `linear-gradient(135deg, ${colors.red200}, ${colors.red300})`
                }}
              />
              
              <div 
                className="relative rounded-[3rem] p-12 border shadow-2xl transform transition-all duration-700 hover:scale-105 overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${colors.white}, ${colors.red50}, ${colors.red100})`,
                  border: `1px solid ${colors.grey200}`,
                  boxShadow: `0 25px 50px ${colors.grey200}`
                }}
              >
                <div 
                  className="absolute top-0 right-0 w-64 h-64 rounded-full blur-3xl"
                  style={{
                    background: `linear-gradient(135deg, ${colors.red200}, ${colors.red100})`
                  }}
                />
                <div 
                  className="absolute bottom-0 left-0 w-64 h-64 rounded-full blur-3xl"
                  style={{
                    background: `linear-gradient(135deg, ${colors.red300}, ${colors.red200})`
                  }}
                />
                
                <div className="relative text-center">
                  <div 
                    className="inline-flex items-center justify-center w-32 h-32 rounded-3xl mb-8 animate-float shadow-2xl"
                    style={{
                      background: `linear-gradient(135deg, ${colors.red600}, ${colors.red700})`,
                      boxShadow: `0 20px 40px ${colors.red300}`
                    }}
                  >
                    {React.createElement(features[activeFeature].icon, {
                      className: "w-16 h-16",
                      style: { color: colors.white }
                    })}
                  </div>
                  
                  <h3 className="text-3xl font-black mb-6" style={{ 
                    background: `linear-gradient(135deg, ${colors.red600}, ${colors.red700})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}>
                    {features[activeFeature].title}
                  </h3>
                  
                  <p className="text-xl leading-relaxed" style={{ color: colors.grey600 }}>
                    {features[activeFeature].description}
                  </p>
                  
                  <div className="mt-8 flex justify-center gap-2">
                    {features.map((_, idx) => (
                      <div
                        key={idx}
                        className={`h-1 rounded-full transition-all duration-500 ${
                          idx === activeFeature ? "w-12" : "w-6"
                        }`}
                        style={{
                          background: idx === activeFeature 
                            ? `linear-gradient(135deg, ${colors.red500}, ${colors.red600})`
                            : colors.grey300
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section with Stagger Animation */}
      <section className="py-32 relative overflow-hidden" id="benefits" data-animate style={{ 
        background: `linear-gradient(135deg, ${colors.grey50}, ${colors.red50}, ${colors.white})`
      }}>
        <div 
          className="absolute left-0 top-0 w-full h-full opacity-5"
          style={{
            backgroundImage: `url(${globalNetwork})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />

        <div className="max-w-7xl mx-auto px-6 relative">
          <div className="text-center mb-24 animate-fade-in-up">
            <h2 className="text-5xl md:text-6xl font-black mb-6" style={{ 
              background: `linear-gradient(135deg, ${colors.grey900}, ${colors.red600})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Built for Modern Workloads
            </h2>
            <p className="text-xl md:text-2xl max-w-3xl mx-auto" style={{ color: colors.grey600 }}>
              Whether you're training AI models, processing data, or running simulations, APXOS provides the computing power you need.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="group relative animate-scale-in"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                <div 
                  className="absolute inset-0 rounded-[2rem] blur-2xl opacity-0 group-hover:opacity-100 transition-all duration-700 group-hover:scale-150"
                  style={{
                    background: `linear-gradient(135deg, ${colors.red100}, ${colors.red200})`
                  }}
                />
                
                <div 
                  className="relative h-full p-10 rounded-[2rem] border transition-all duration-700 hover:-translate-y-4 hover:scale-110 hover:shadow-2xl"
                  style={{
                    background: colors.white,
                    border: `1px solid ${colors.grey200}`,
                    boxShadow: `0 4px 20px ${colors.grey100}`
                  }}
                >
                  <div className="text-center">
                    <div className="relative inline-flex items-center justify-center w-20 h-20 mb-8">
                      <div 
                        className="absolute inset-0 rounded-2xl blur-lg transition-all duration-500"
                        style={{ 
                          background: `linear-gradient(135deg, ${colors.red100}, ${colors.red200})`,
                          opacity: 0.6
                        }}
                      />
                      <div 
                        className="relative rounded-2xl p-4 group-hover:scale-125 transition-all duration-500"
                        style={{ 
                          background: `linear-gradient(135deg, ${colors.red50}, ${colors.red100})`,
                          border: `1px solid ${colors.grey200}`
                        }}
                      >
                        <benefit.icon className="w-12 h-12" style={{ 
                          background: `linear-gradient(135deg, ${colors.red500}, ${colors.red600})`,
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent'
                        }} />
                      </div>
                    </div>
                    
                    <h3 
                      className="text-2xl font-bold mb-4 transition-colors duration-300"
                      style={{ 
                        color: colors.grey800,
                        background: activeFeature === index 
                          ? `linear-gradient(135deg, ${colors.red600}, ${colors.red700})`
                          : 'none',
                        WebkitBackgroundClip: activeFeature === index ? 'text' : 'none',
                        WebkitTextFillColor: activeFeature === index ? 'transparent' : 'initial'
                      }}
                    >
                      {benefit.title}
                    </h3>
                    
                    <p className="leading-relaxed text-lg" style={{ color: colors.grey600 }}>
                      {benefit.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section with Card Flip */}
      <section className="py-32" id="testimonials" data-animate style={{ 
        background: `linear-gradient(135deg, ${colors.white}, ${colors.grey50})`
      }}>
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-24 animate-fade-in-up">
            <h2 className="text-5xl md:text-6xl font-black mb-6" style={{ 
              background: `linear-gradient(135deg, ${colors.grey900}, ${colors.red600})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Trusted by Developers Worldwide
            </h2>
            <p className="text-xl md:text-2xl max-w-3xl mx-auto" style={{ color: colors.grey600 }}>
              Join thousands of developers, researchers, and organizations who trust APXOS for their computing needs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="group relative animate-fade-in-up"
                style={{ animationDelay: `${index * 0.2}s` }}
              >
                <div 
                  className="absolute inset-0 rounded-3xl blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700"
                  style={{
                    background: `linear-gradient(135deg, ${colors.red100}, ${colors.red200})`
                  }}
                />
                
                <div 
                  className="relative h-full rounded-3xl p-10 border transition-all duration-700 hover:-translate-y-4 hover:scale-105 hover:shadow-2xl"
                  style={{
                    background: colors.white,
                    border: `1px solid ${colors.grey200}`,
                    boxShadow: `0 4px 20px ${colors.grey100}`
                  }}
                >
                  <div className="flex items-center gap-2 mb-6">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star
                        key={i}
                        className="w-6 h-6 transition-transform duration-300 group-hover:scale-125"
                        style={{ 
                          fill: colors.red400,
                          color: colors.red400,
                          transitionDelay: `${i * 50}ms`
                        }}
                      />
                    ))}
                  </div>
                  
                  <p className="mb-8 text-xl leading-relaxed italic" style={{ color: colors.grey600 }}>
                    "{testimonial.content}"
                  </p>
                  
                  <div className="flex items-center gap-5">
                    <div 
                      className="w-16 h-16 rounded-full flex items-center justify-center group-hover:scale-125 group-hover:rotate-12 transition-all duration-500 shadow-lg"
                      style={{
                        background: `linear-gradient(135deg, ${colors.red500}, ${colors.red600})`
                      }}
                    >
                      <span className="font-black text-2xl" style={{ color: colors.white }}>
                        {testimonial.name.split(" ").map((n) => n[0]).join("")}
                      </span>
                    </div>
                    <div>
                      <div className="font-bold text-lg" style={{ color: colors.grey800 }}>
                        {testimonial.name}
                      </div>
                      <div className="text-sm" style={{ color: colors.grey500 }}>
                        {testimonial.role} at {testimonial.company}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section with Gradient Animation */}
      <section className="py-40 relative overflow-hidden" id="cta" data-animate>
        <div 
          className="absolute inset-0"
          style={{
            background: `linear-gradient(135deg, ${colors.white}, ${colors.red50}, ${colors.white})`
          }}
        />
        
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url(${heroNetwork})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        
        <div className="absolute top-0 left-0 w-full h-full">
          <div 
            className="absolute top-20 left-20 w-96 h-96 rounded-full blur-3xl animate-pulse-glow"
            style={{ 
              background: `linear-gradient(135deg, ${colors.red200}, ${colors.red100})`
            }}
          />
          <div 
            className="absolute bottom-20 right-20 w-96 h-96 rounded-full blur-3xl animate-pulse-glow" 
            style={{ 
              background: `linear-gradient(135deg, ${colors.red300}, ${colors.red200})`,
              animationDelay: '2s'
            }}
          />
        </div>
        
        <div className="max-w-5xl mx-auto px-6 text-center relative animate-fade-in-up">
          <Sparkles className="w-16 h-16 mx-auto mb-8 animate-pulse" style={{ 
            background: `linear-gradient(135deg, ${colors.red500}, ${colors.red600})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }} />
          
          <h2 className="text-5xl md:text-7xl font-black mb-8" style={{ 
            background: `linear-gradient(135deg, ${colors.grey900}, ${colors.red600}, ${colors.red700})`,
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            Ready to Start Computing?
          </h2>
          
          <p className="text-2xl mb-16 leading-relaxed" style={{ color: colors.grey600 }}>
            Join the decentralized computing revolution. Browse available machines and start your first workload in minutes.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-6 justify-center">
            <button
              onClick={() => navigate("/dashboard/search")}
              className="group relative px-12 py-6 rounded-2xl font-bold text-xl transition-all duration-500 hover:scale-110 shadow-2xl overflow-hidden"
              style={{ 
                background: `linear-gradient(135deg, ${colors.red600}, ${colors.red700})`,
                color: colors.white,
                boxShadow: `0 20px 40px ${colors.red300}`
              }}
            >
              <span 
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-gradient-shift"
                style={{
                  background: `linear-gradient(135deg, ${colors.red500}, ${colors.red600}, ${colors.red700})`
                }}
              />
              <span className="relative flex items-center gap-3">
                Get Started
                <ArrowRight className="w-6 h-6 group-hover:translate-x-2 transition-transform" />
              </span>
            </button>
            
            <button 
              className="px-12 py-6 backdrop-blur-sm border-2 rounded-2xl font-bold text-xl transition-all duration-500 hover:scale-110 hover:shadow-2xl"
              style={{ 
                background: colors.white90,
                border: `2px solid ${colors.red600}`,
                color: colors.red600,
                boxShadow: `0 4px 20px ${colors.grey200}`
              }}
            >
              Learn More
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative overflow-hidden" style={{ 
        background: `linear-gradient(135deg, ${colors.grey50}, ${colors.white})`,
        color: colors.grey800
      }}>
        <div className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: `url(${serversNetwork})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        
        <div className="max-w-7xl mx-auto px-6 py-20 relative">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
            <div className="space-y-6">
              <h3 
                className="text-3xl font-black bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${colors.red500}, ${colors.red600})`
                }}
              >
                APXOS
              </h3>
              <p className="opacity-80 leading-relaxed" style={{ color: colors.grey600 }}>
                The world's first decentralized computing marketplace. Connect with a global network of providers and rent computing power on-demand.
              </p>
              <div className="flex gap-4">
                {[Twitter, Github, Linkedin].map((Icon, idx) => (
                  <div 
                    key={idx}
                    className="group p-3 rounded-full transition-all duration-300 cursor-pointer hover:scale-125"
                    style={{ 
                      background: colors.white,
                      border: `1px solid ${colors.grey200}`,
                      boxShadow: `0 4px 15px ${colors.grey100}`
                    }}
                  >
                    <Icon className="w-5 h-5 opacity-80 group-hover:opacity-100 transition-opacity" style={{ color: colors.grey600 }} />
                  </div>
                ))}
              </div>
            </div>

            {[
              { title: "Marketplace", items: ["Browse Machines", "Provider Network", "Real-time Status", "Pricing"] },
              { title: "For Providers", items: ["Become a Provider", "Desktop Agent", "Earnings Dashboard", "Support"] },
              { title: "Support", items: ["Help Center", "Contact", "Status", "Community"] }
            ].map((section, idx) => (
              <div key={idx} className="space-y-6">
                <h4 className="font-bold text-xl" style={{ color: colors.grey800 }}>{section.title}</h4>
                <ul className="space-y-3 opacity-80">
                  {section.items.map((item, i) => (
                    <li 
                      key={i} 
                      className="hover:opacity-100 transition-all cursor-pointer hover:translate-x-2 duration-300"
                      style={{ 
                        color: colors.grey600,
                        background: i % 2 === 0 
                          ? `linear-gradient(135deg, transparent, ${colors.red50})`
                          : `linear-gradient(135deg, transparent, ${colors.red100})`,
                        padding: '0.25rem 0.5rem',
                        borderRadius: '0.375rem'
                      }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div 
            className="border-t pt-10 flex flex-col md:flex-row justify-between items-center opacity-80"
            style={{ borderColor: colors.grey300 }}
          >
            <p className="text-sm mb-4 md:mb-0" style={{ color: colors.grey600 }}>
              © 2024 APXOS. All rights reserved.
            </p>
            <div className="flex gap-8">
              {["Privacy Policy", "Terms of Service", "Cookie Policy"].map((item, idx) => (
                <span 
                  key={idx} 
                  className="text-sm hover:opacity-100 transition-all cursor-pointer"
                  style={{ 
                    color: colors.grey600,
                    background: `linear-gradient(135deg, transparent, ${colors.grey100})`,
                    padding: '0.25rem 0.75rem',
                    borderRadius: '1rem'
                  }}
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default BusinessHomePage;