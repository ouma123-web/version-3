import React, { useState, useEffect } from "react";
import { DollarSign, FileText, Monitor } from "lucide-react";
import { Stepper } from "../common/Stepper";
import { useSystemInfo } from "../../hooks/useSystemInfo";
import { useLocation } from "../../hooks/useLocation";
import { useAuth } from "../../contexts/AuthContext";
import { useWebSocket } from "../../contexts/WebSocketContext";
import { useModal } from "../../contexts/ModalContext";
import { useNotification } from "../../contexts/NotificationContext";
import { apiService } from "../../services/api";

interface RegisterMachineModalProps {
  isOpen: boolean;
  onClose?: () => void; // Made optional since we use closeModal from context
  onSuccess: () => void;
}

const RegisterMachineModal: React.FC<RegisterMachineModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { systemInfo } = useSystemInfo();
  const { location } = useLocation();
  const { user } = useAuth();
  const { setCurrentMachineId } = useWebSocket();
  const { closeModal } = useModal();
  const { showSuccess, showError } = useNotification();

  const [currentStep, setCurrentStep] = useState(1);
  const [pricing, setPricing] = useState<string>("");
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setPricing("");
      setIsAvailable(true);
      setTermsAccepted(false);
      setError(null);
    }
  }, [isOpen]);

  const steps = [
    {
      id: 1,
      title: "System Information",
      icon: <Monitor className="w-6 h-6" />,
    },
    {
      id: 2,
      title: "Pricing Setup",
      icon: <DollarSign className="w-6 h-6" />,
    },
    {
      id: 3,
      title: "Terms & Conditions",
      icon: <FileText className="w-6 h-6" />,
    },
  ];

  const handleNext = () => {
    if (currentStep === 2) {
      // Validate pricing for step 2
      const parsedPricing = parseFloat(pricing);
      if (!pricing || isNaN(parsedPricing) || parsedPricing < 0.01) {
        setError("Please enter a valid hourly rate of at least $0.01");
        return;
      }
      setError(null);
    }

    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleRegister = async () => {
    if (!user?.id || !systemInfo || !location.city) {
      setError("Missing required information");
      return;
    }

    if (!pricing || parseFloat(pricing) < 0.01) {
      setError("Please enter a valid hourly rate of at least $0.01");
      return;
    }

    if (!termsAccepted) {
      setError("Please accept the terms and conditions");
      return;
    }

    setIsRegistering(true);
    setError(null);

    try {
      // Get the primary GPU (first dedicated GPU)
      const primaryGpu =
        systemInfo.gpus.find((gpu) => gpu.is_dedicated) || systemInfo.gpus[0];

      // Clean CPU type string - remove cores info since we have cpu_cores field
      const cleanCpuType = systemInfo.cpu.model
        .replace(/\s*\(\d+\s*cores?\)/gi, "")
        .trim();

      // For new machine registration, uptime starts at 0
      // Real uptime percentage would be calculated over time based on actual availability
      const uptime = 0.0; // New registration has no historical uptime data

      const machineData = {
        gpu: primaryGpu?.name || "Unknown GPU",
        cpu_type: cleanCpuType,
        cpu_cores: systemInfo.cpu.cores,
        uptime: uptime,
        location_country: location.country,
        location_country_code: location.country_code,
        location_city: location.city,
        location_district: location.region || "Unknown",
        location_timezone: location.timezone || "UTC",
        location_display: `${location.city}, ${location.country_code}`,
        pricing_hourly: parseFloat(pricing),
        is_available: isAvailable,
        status_message: isAvailable ? "Online" : "Offline",
      };

      const response = await apiService.registerMachine(machineData, user.id);

      // Set the new machine as current if it's available
      if (response.success && response.machine_id && isAvailable) {
        setCurrentMachineId(response.machine_id);
      }

      if (response.success) {
        showSuccess("Machine registered successfully!");
      onSuccess();
      closeModal();
      } else {
        const errorMsg = response.error || "Failed to register machine";
        setError(errorMsg);
        showError("Failed to register machine");
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Failed to register machine";
      setError(errorMsg);
      showError("Failed to register machine");
    } finally {
      setIsRegistering(false);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="text-center py-8">
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                System Specifications Collected
              </h3>
              <p className="text-muted-foreground">
                We've automatically detected your machine specifications
              </p>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Set Your Hourly Rate
              </h3>
              <p className="text-muted-foreground">
                Choose how much you want to charge per hour for your machine
              </p>
            </div>

            <div className="space-y-6">
              <div className="max-w-md mx-auto space-y-4">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <DollarSign className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={pricing}
                    onChange={(e) => {
                      const value = e.target.value;
                      // Allow only numbers and one decimal point
                      if (value === "" || /^\d*\.?\d*$/.test(value)) {
                        setPricing(value);
                      }
                    }}
                    className="block w-full pl-12 pr-4 py-3 text-lg border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    placeholder="0.00"
                  />
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  Minimum rate: $0.01 per hour
                </p>

                {/* Availability Checkbox */}
                <div className="flex items-center justify-center pt-4">
                  <div className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      id="available"
                      checked={isAvailable}
                      onChange={(e) => setIsAvailable(e.target.checked)}
                      className="h-4 w-4 text-primary focus:ring-primary border-border rounded"
                    />
                    <label
                      htmlFor="available"
                      className="text-sm font-medium text-foreground"
                    >
                      Make machine available in marketplace
                    </label>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  {isAvailable
                    ? "Machine will be visible to consumers for rent"
                    : "Machine will be registered but not visible to consumers"}
                </p>
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Terms & Conditions
              </h3>
              <p className="text-muted-foreground">
                Please review and accept our terms of service
              </p>
            </div>

            <div className="bg-card border border-border rounded-lg p-6 max-h-64 overflow-y-auto shadow-sm">
              <div className="space-y-4 text-sm text-foreground">
                <h4 className="font-semibold">
                  Machine Registration Agreement
                </h4>

                <p>
                  By registering your machine, you agree to the following terms:
                </p>

                <ul className="space-y-1 list-disc list-inside">
                  <li>
                    Your machine will be available for rent by consumers when
                    online
                  </li>
                  <li>
                    You are responsible for maintaining your machine's
                    availability
                  </li>
                  <li>
                    Payment will be processed automatically based on actual
                    usage time
                  </li>
                  <li>
                    You can modify your pricing or unregister your machine at
                    any time
                  </li>
                  <li>We take a 10% platform fee from your earnings</li>
                  <li>
                    Your machine must meet minimum performance requirements
                  </li>
                  <li>
                    You are responsible for ensuring your machine is secure and
                    up-to-date
                  </li>
                </ul>

                <p>
                  <strong>Platform Fee:</strong> We charge a 10% fee on all
                  earnings to cover platform costs, payment processing, and
                  ongoing development.
                </p>

                <p>
                  <strong>Availability:</strong> Your machine should maintain at
                  least 90% uptime to remain active on the platform.
                </p>

                <p>
                  <strong>Payment:</strong> Earnings are calculated based on
                  actual usage time and paid out weekly.
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3 justify-start">
              <input
                type="checkbox"
                id="terms"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="h-4 w-4 text-primary focus:ring-primary border-border rounded flex-shrink-0"
              />
              <label htmlFor="terms" className="text-sm text-foreground">
                I agree to the terms and conditions above
              </label>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={closeModal}
      />

      {/* Modal */}
      <div className="relative w-full max-w-3xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <Stepper steps={steps} currentStep={currentStep} />
        </div>

        {/* Main Content */}
        <div className="p-6">
          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Step Content */}
          {renderStepContent()}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 p-6 border-t border-border bg-muted/30">
          {/* Step 1: Close on left, Next on right */}
          {currentStep === 1 && (
            <>
              <button
                onClick={closeModal}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                style={{ backgroundColor: "#333333" }}
              >
                Close
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleNext}
                  className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                  style={{ backgroundColor: "#333333" }}
                >
                  Next
                </button>
              </div>
            </>
          )}

          {/* Step 2: Close on left, Previous/Next on right */}
          {currentStep === 2 && (
            <>
              <button
                onClick={closeModal}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                style={{ backgroundColor: "#333333" }}
              >
                Close
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBack}
                  className="px-6 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-all duration-200 border border-border/60 hover:border-border"
                >
                  Previous
                </button>
                <button
                  onClick={handleNext}
                  disabled={!pricing || parseFloat(pricing) < 0.001}
                  className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: "#333333" }}
                >
                  Next
                </button>
              </div>
            </>
          )}

          {/* Step 3: Close on left, Previous/Register on right */}
          {currentStep === 3 && (
            <>
              <button
                onClick={closeModal}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                style={{ backgroundColor: "#333333" }}
              >
                Close
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBack}
                  className="px-6 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-all duration-200 border border-border/60 hover:border-border"
                >
                  Previous
                </button>
                <button
                  onClick={handleRegister}
                  disabled={!termsAccepted || isRegistering}
                  className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  style={{ backgroundColor: "#333333" }}
                >
                  {isRegistering ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Registering...</span>
                    </>
                  ) : (
                    <span>Register Machine</span>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RegisterMachineModal;
