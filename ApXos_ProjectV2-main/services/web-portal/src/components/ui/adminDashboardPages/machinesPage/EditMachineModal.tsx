import React, { useState } from "react";
import { DollarSign } from "lucide-react";
import { ProviderMachine } from "../../../../types/provider-machine.types";
import { apiService } from "../../../../services/api";
import { useAuth } from "../../../../contexts/AuthContext";
import { useNotification } from "../../../../contexts/NotificationContext";

interface EditMachineModalProps {
  machine: ProviderMachine;
  onMachineUpdated: () => void;
  onClose: () => void;
}

const EditMachineModal: React.FC<EditMachineModalProps> = ({
  machine,
  onMachineUpdated,
  onClose,
}) => {
  const { token } = useAuth();
  const { showSuccess, showError } = useNotification();
  const [pricing, setPricing] = useState(machine.pricing_hourly.toString());
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePricingChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPricing(value);

    // Clear error when user starts typing a valid value
    if (error) {
      const pricingValue = parseFloat(value);
      if (!isNaN(pricingValue) && pricingValue >= 0.01) {
        setError(null);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!token) {
      setError("Authentication required");
      return;
    }

    const pricingValue = parseFloat(pricing);
    if (isNaN(pricingValue) || pricingValue < 0.01) {
      setError("Please enter a valid hourly rate of at least $0.01");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await apiService.updateMachinePricing(
        machine.id,
        pricingValue,
        token
      );

      if (response.success) {
        showSuccess("Machine pricing updated!");
        onMachineUpdated();
        onClose();
      } else {
        setError(response.message || "Failed to update machine pricing");
        showError("Failed to update pricing");
      }
    } catch (error) {
      setError("An unexpected error occurred");
      showError("Failed to update pricing");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground text-center">
            Edit Machine Pricing
          </h2>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-white mb-2 text-left">
                Hourly Pricing (USD) <span className="text-blue-400">*</span>
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="number"
                  id="pricing"
                  step="0.01"
                  min="0.01"
                  value={pricing}
                  onChange={handlePricingChange}
                  className="w-full pl-10 pr-3 py-2.5 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 border-gray-600 hover:border-gray-500"
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                  placeholder="0.01"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            {error && (
              <div className="p-4 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg">
                {error}
              </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 p-6 border-t border-border bg-muted/30">
          <button
            onClick={onClose}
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
            {isLoading ? "Updating..." : "Update Pricing"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditMachineModal;
