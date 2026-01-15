import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";

const RegisterPage: React.FC = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState(""); // Added error state

  const { register } = useAuth();
  const navigate = useNavigate();

  // Helper function to render field error
  const renderFieldError = (fieldName: string) => {
    if (fieldErrors[fieldName]) {
      return (
        <div className="mt-2 flex items-start space-x-2">
          <AlertCircle className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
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
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    // Clear general error
    if (error) {
      setError("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setFieldErrors({});
    setError("");

    try {
      // Normalize email to lowercase for case-insensitive authentication
      const normalizedEmail = formData.email.toLowerCase();

      const result = await register({
        first_name: formData.firstName,
        last_name: formData.lastName,
        username: formData.username,
        email: normalizedEmail,
        password: formData.password,
        confirm_password: formData.confirmPassword,
      });

      if (result.success) {
        // Redirect to login page on successful registration
        navigate("/login");
      } else {
        if (result.fieldErrors) {
          // If passwords don't match, show error on both password fields
          const enhancedFieldErrors = { ...result.fieldErrors };
          if (result.fieldErrors.confirmPassword === "Passwords do not match") {
            enhancedFieldErrors.password = "Passwords do not match";
          }
          setFieldErrors(enhancedFieldErrors);
        }
        // Set general error if no field-specific errors
        if (!result.fieldErrors && result.message) {
          setError(result.message);
        }
      }
    } catch (err) {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="h-screen w-screen flex items-center justify-center"
      style={{
        background: "linear-gradient(150deg, rgba(58, 84, 180, 1) 0%, rgba(203, 210, 235, 1) 31%, rgba(255, 255, 255, 1) 69%,rgba(253, 29, 29, 1) 100%)",
      }}
    >
      {/* Outer Container with Black Outline */}
      <div className="flex flex-col lg:flex-row overflow-hidden w-4/5 h-4/5 mx-auto my-auto rounded-2xl outline outline-1 outline-white shadow-2xl bg-gray-100">
        {/* Left Side - Animated Background - Hidden on mobile/tablet */}
        <div className="hidden lg:flex lg:w-1/2 relative">
          {/* Falcon Logo Background */}
          <div className="absolute inset-0 flex items-center justify-center p-4">
           <img
             src="/assets/logo-redsys.png"
             alt="Logo"
             className="w-40 md:w-56 lg:w-72 xl:w-80 object-contain" // Increased from w-32 h-32
           />
        </div>
        </div>

        {/* Right Side - Registration Form - Full width on mobile, half on desktop */}
        <div className="w-full lg:w-1/2 flex items-center justify-center h-full overflow-y-auto relative bg-white">
          {/* Registration Card */}
          <div className="w-full max-w-md px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8 relative">
            {/* Header */}
            <div className="text-center mb-6 sm:mb-8">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
                Create your account
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                Sign up to get started with Apxos
              </p>
            </div>

            {/* Registration Form */}
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
              {/* Name Fields */}
              <div className="grid grid-cols-2 gap-4">
                {/* First Name */}
                <div>
                  <label
                    htmlFor="firstName"
                    className="block text-sm font-medium text-gray-900 mb-2 text-left"
                  >
                    First Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="firstName"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    autoComplete="off"
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm text-gray-900 transition-all duration-200 ${
                      fieldErrors.firstName
                        ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                        : "border-gray-300 hover:border-gray-400"
                    }`}
                    placeholder="First name"
                  />
                  {renderFieldError("firstName")}
                </div>

                {/* Last Name */}
                <div>
                  <label
                    htmlFor="lastName"
                    className="block text-sm font-medium text-gray-900 mb-2 text-left"
                  >
                    Last Name
                  </label>
                  <input
                    type="text"
                    id="lastName"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    autoComplete="off"
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm text-gray-900 transition-all duration-200 ${
                      fieldErrors.lastName 
                        ? "border-red-500 focus:ring-red-500 focus:border-red-500" 
                        : "border-gray-300 hover:border-gray-400"
                    }`}
                    placeholder="Last name"
                  />
                  {renderFieldError("lastName")}
                </div>
              </div>

              {/* Username */}
              <div>
                <label
                  htmlFor="username"
                  className="block text-sm font-medium text-gray-900 mb-2 text-left"
                >
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  autoComplete="off"
                  className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm text-gray-900 transition-all duration-200 ${
                    fieldErrors.username 
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500" 
                      : "border-gray-300 hover:border-gray-400"
                  }`}
                  placeholder="Username"
                />
                {renderFieldError("username")}
              </div>

              {/* Email */}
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
                  autoComplete="off"
                  className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm text-gray-900 transition-all duration-200 ${
                    fieldErrors.email 
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500" 
                      : "border-gray-300 hover:border-gray-400"
                  }`}
                  placeholder="Email"
                />
                {renderFieldError("email")}
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-900 mb-2 text-left"
                >
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm text-gray-900 transition-all duration-200 ${
                      fieldErrors.password 
                        ? "border-red-500 focus:ring-red-500 focus:border-red-500" 
                        : "border-gray-300 hover:border-gray-400"
                    }`}
                    placeholder="Password"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {renderFieldError("password")}
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-gray-900 mb-2 text-left"
                >
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 pr-10 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm text-gray-900 transition-all duration-200 ${
                      fieldErrors.confirmPassword
                        ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                        : "border-gray-300 hover:border-gray-400"
                    }`}
                    placeholder="Confirm password"
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors duration-200"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={20} />
                    ) : (
                      <Eye size={20} />
                    )}
                  </button>
                </div>
                {renderFieldError("confirmPassword")}
              </div>

              {/* Terms and Conditions */}
              <div className="flex items-start space-x-2">
                <input
                  id="terms"
                  name="terms"
                  type="checkbox"
                  required
                  className="h-4 w-4 text-red-600 focus:ring-red-500 border-gray-300 rounded mt-0.5"
                />
                <label
                  htmlFor="terms"
                  className="block text-sm text-gray-600 leading-relaxed"
                >
                  I agree to the{" "}
                  <button
                    type="button"
                    tabIndex={-1}
                    className="font-medium text-red-600 hover:text-red-700 transition-colors duration-200"
                  >
                    Terms of Service
                  </button>{" "}
                  and{" "}
                  <button
                    type="button"
                    tabIndex={-1}
                    className="font-medium text-red-600 hover:text-red-700 transition-colors duration-200"
                  >
                    Privacy Policy
                  </button>
                </label>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-500/30 rounded-lg p-4 flex items-start space-x-3">
                  <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-600">{error}</p>
                    <p className="text-xs text-red-500/80 mt-1">
                      Please check your information and try again.
                    </p>
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center items-center py-2.5 sm:py-3 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 focus:ring-offset-white active:bg-red-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Creating account...
                  </>
                ) : (
                  "Create account"
                )}
              </button>
            </form>

            {/* Sign In Link */}
            <div className="mt-4 sm:mt-6 text-center">
              <p className="text-sm sm:text-base text-gray-600">
                Already have an account?{" "}
                <Link
                  to="/login"
                  tabIndex={-1}
                  className="font-medium text-red-600 hover:text-red-700 transition-colors duration-200"
                >
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;