import React, { useState } from "react";
import { TopUpModalProps } from "../../../../types/credits.types";
import { formatCurrency } from "../../../../utils/currency";
import { Euro, X, CreditCard, CheckCircle } from "lucide-react";

const TopUpModal: React.FC<TopUpModalProps> = ({
  isOpen,
  onClose,
  onTopUpSuccess,
}) => {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const predefinedAmounts = [5, 10, 25, 50];

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount("");
    setErrors({});
  };

  const handleCustomAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCustomAmount(value);
    setSelectedAmount(null);
    setErrors({});
  };

  const handleSubmit = async () => {
    const amount = selectedAmount || parseFloat(customAmount);

    if (!amount || amount <= 0) {
      setErrors({ amount: "Please select an amount" });
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      // TODO: Implement actual Stripe integration
      // For now, simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      onTopUpSuccess();
      onClose();
      resetForm();
    } catch (error) {
      setErrors({ general: "Payment failed. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedAmount(null);
    setCustomAmount("");
    setErrors({});
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
      resetForm();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-md bg-white border border-blue-200 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-blue-100 bg-blue-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
              <Euro className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-blue-900">
                Top Up Credits
              </h2>
              <p className="text-sm text-blue-700">
                Add credits to your account
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="p-2 text-blue-700 hover:text-blue-900 hover:bg-blue-100 rounded-lg transition-colors duration-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Content */}
        <div className="p-6 space-y-6">
          {/* General Error Message */}
          {errors.general && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-700">{errors.general}</p>
            </div>
          )}

          {/* Select Amount Section */}
          <div>
            <h3 className="text-lg font-semibold text-blue-900 mb-4">
              Select Amount
            </h3>

            {/* Predefined Amounts */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {predefinedAmounts.map((amount) => (
                <button
                  key={amount}
                  onClick={() => handleAmountSelect(amount)}
                  className={`p-4 border rounded-lg text-center transition-colors ${
                    selectedAmount === amount
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-blue-200 bg-white text-blue-900 hover:border-blue-400 hover:bg-blue-50"
                  }`}
                  disabled={isLoading}
                >
                  <div className="font-semibold">€{amount}</div>
                </button>
              ))}
            </div>

            {/* Other Amount */}
            <div>
              <label className="block text-sm font-medium text-blue-900 mb-2">
                Other Amount
              </label>
              <div className="relative">
                <Euro className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-blue-600" />
                <input
                  type="number"
                  value={customAmount}
                  onChange={handleCustomAmountChange}
                  placeholder="Enter custom amount"
                  className="w-full pl-10 pr-3 py-2.5 border border-blue-300 rounded-lg bg-white text-blue-900 placeholder-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  min="1"
                  max="10000"
                  disabled={isLoading}
                />
              </div>
              {errors.amount && (
                <p className="mt-2 text-sm text-red-700">{errors.amount}</p>
              )}
            </div>
          </div>

          {/* Payment Options Section */}
          <div>
            <h3 className="text-lg font-semibold text-blue-900 mb-4">
              Payment Options
            </h3>

            <div className="border border-blue-300 rounded-lg p-4 bg-blue-50">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="font-medium text-blue-900">Stripe</p>
                  <p className="text-sm text-blue-700">
                    Secure payment processing
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 p-6 border-t border-blue-100 bg-blue-50">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-6 py-2 text-sm font-medium text-blue-700 bg-white border border-blue-300 rounded-lg hover:bg-blue-100 hover:border-blue-400"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading || (!selectedAmount && !customAmount)}
            className="px-6 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            {isLoading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            )}
            {isLoading ? "Processing..." : "Top Up Credits"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TopUpModal;
