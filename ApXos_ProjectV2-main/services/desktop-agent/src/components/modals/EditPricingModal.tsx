import React, { useState, useEffect } from "react";
import { X, DollarSign } from "lucide-react";
import { Machine, apiService } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useModal } from "../../contexts/ModalContext";
import { useNotification } from "../../contexts/NotificationContext";

interface EditPricingModalProps {
  isOpen: boolean;
  onClose?: () => void; // Made optional since we use closeModal from context
  onSuccess: () => void;
  machine: Machine | null;
}

const EditPricingModal: React.FC<EditPricingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  machine,
}) => {
  const [pricing, setPricing] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, token } = useAuth();
  const { closeModal } = useModal();
  const { showSuccess, showError } = useNotification();

  // Reset form when modal opens
  useEffect(() => {
    if (isOpen && machine) {
      setPricing(machine.pricing_hourly.toString());
      setError(null);
    }
  }, [isOpen, machine]);

  const handleUpdate = async () => {
    if (!machine || !user?.id || !token) return;

    const parsedPricing = parseFloat(pricing);
    if (!pricing || isNaN(parsedPricing) || parsedPricing < 0.01) {
      setError("Please enter a valid hourly rate of at least $0.01");
      return;
    }

    setIsUpdating(true);
    setError(null);

    try {
      const response = await apiService.updateMachine(
        machine.id,
        user.id,
        {
          pricing_hourly: parsedPricing,
        },
        token
      );

      if (response.success) {
        showSuccess("Pricing updated successfully!");
        onSuccess();
        closeModal();
      } else {
        setError(response.error || "Failed to update pricing");
        showError("Failed to update pricing");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update pricing");
      showError("Failed to update pricing");
    } finally {
      setIsUpdating(false);
    }
  };

  if (!isOpen || !machine) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6">
          <h2 className="text-xl font-semibold text-foreground">
            Edit Machine Pricing
          </h2>
          <button
            onClick={closeModal}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 pb-6">
          {/* Machine Info */}
          <div className="mb-6 p-4 bg-muted/50 rounded-lg">
            <h3 className="font-medium text-foreground mb-1">{machine.gpu}</h3>
            <p className="text-sm text-muted-foreground">
              {machine.cpu_type} ({machine.cpu_cores} cores)
            </p>
            <p className="text-sm text-muted-foreground">
              {machine.location_city}, {machine.location_country_code}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Pricing Input */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="pricing"
                className="block text-sm font-medium text-foreground mb-2"
              >
                Hourly Rate (USD)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <DollarSign className="h-5 w-5 text-muted-foreground" />
                </div>
                <input
                  id="pricing"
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
              <p className="text-xs text-muted-foreground mt-1">
                Minimum rate: $0.01 per hour
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 mt-6">
            <button
              onClick={closeModal}
              disabled={isUpdating}
              className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdate}
              disabled={isUpdating || !pricing || parseFloat(pricing) < 0.01}
              className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              {isUpdating ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update Pricing</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditPricingModal;
