import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
import Beams from "../../components/ui/authPages/Beams";
import { useAuth } from "../../contexts/AuthContext";

const LoginPage: React.FC = () => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);

  const { login, user } = useAuth();
  const navigate = useNavigate();

  // Helper function to render field error
  const renderFieldError = (fieldName: string) => {
    if (fieldErrors[fieldName]) {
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
          <p className="text-sm text-red-400">{fieldErrors[fieldName]}</p>
        </div>
      );
    }
    return null;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
    // Clear errors when user starts typing
    if (error) setError("");
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setFieldErrors({});

    try {
      // Normalize email to lowercase for case-insensitive authentication
      const normalizedEmail = formData.email.toLowerCase();

      const result = await login(normalizedEmail, formData.password);

      if (result.success) {
        // Get the user from the auth context after successful login
        const currentUser = JSON.parse(
          localStorage.getItem("apxos_user") || "{}"
        );

        // Redirect both admin and consumer to search page
        navigate("/Home");
      } else {
        // Always show generic error message for security (prevents user enumeration)
        setError("Invalid username or password");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
  <div
  className="h-screen w-screen flex items-center justify-center"
  style={{
    background: "linear-gradient(150deg, rgba(58, 84, 180, 1) 0%, rgba(203, 210, 235, 1) 31%, rgba(255, 255, 255, 1) 69%,rgba(253, 29, 29, 1) 100%)",
  }}>
    {/* Outer Container with Black Outline */}
    <div className="flex flex-col lg:flex-row overflow-hidden w-4/5 h-4/5 mx-auto my-auto rounded-2xl outline outline-1 outline-white shadow-2xl bg-gray-100">
      {/* Left Side - Animated Background - Hidden on mobile/tablet */}
      <div className="hidden lg:flex lg:w-1/2 relative">
        {/* Falcon Logo Background */}
        <div className="hidden lg:flex lg:w-1/2 relative h-screen">
          <img
           src="/assets/logo-redsys.png"
           alt="Logo"
          className="absolute top-40 left-1/2 right-1/2 transform"
         />
       </div>
      </div>

      {/* Right Side - Login Form - Full width on mobile, half on desktop */}
      <div className="w-full lg:w-1/2 flex items-center justify-center h-full overflow-y-auto relative bg-white">
        {/* Login Card */}
        <div className="w-full max-w-md px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 relative">
          {/* Header */}
          <div className="text-center mb-6 sm:mb-8">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
              Welcome back
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Sign in to your account to continue
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-gray-900 mb-2 text-left"
              >
                Email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm text-gray-900 border-gray-300"
                placeholder="Email"
              />
              {renderFieldError("email")}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-2">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-900 text-left"
                >
                  Password <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  className="text-xs sm:text-sm font-medium text-red-500 hover:text-red-600"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm text-gray-900 border-gray-300"
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {renderFieldError("password")}
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-500/30 rounded-lg p-4 flex items-start space-x-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-600">{error}</p>
                  <p className="text-xs text-red-500/80 mt-1">
                    Please check your credentials and try again.
                  </p>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center py-2.5 sm:py-3 px-4 rounded-lg text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:ring-2 focus:ring-red-500 disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          {/* Sign Up Link */}
          <div className="mt-4 sm:mt-6 text-center">
            <p className="text-sm sm:text-base text-gray-600">
              Don't have an account?{" "}
              <Link
                to="/register"
                className="font-medium text-red-600 hover:text-red-700"
              >
                Sign up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
);


};

export default LoginPage;
