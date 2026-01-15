import React from "react";
import { DollarSign, Plus } from "lucide-react";
import { formatCurrency } from "../../../../utils/currency";

interface CreditsBalanceCardProps {
  balance: number;
  onTopUp: () => void;
}

const CreditsBalanceCard: React.FC<CreditsBalanceCardProps> = ({
  balance,
  onTopUp,
}) => {
  return (
    <div className="bg-card border border-border/60 rounded-xl hover:border-accent hover:shadow-md transition-colors duration-200 p-6">
      <div className="flex items-center justify-between">
        {/* Left side - Balance info */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">
                Credits Balance
              </h3>
              <p className="text-sm text-gray-400">
                Available for GPU deployments
              </p>
            </div>
          </div>
          <div className="text-3xl font-bold text-white">
            {formatCurrency(balance)}
          </div>
        </div>

        {/* Right side - Top up button */}
        <div className="flex-shrink-0">
          <button
            onClick={onTopUp}
            className="flex items-center gap-2 px-6 py-3 text-sm font-medium text-white rounded-lg hover:opacity-80 transition-opacity duration-200"
            style={{ backgroundColor: "#333333" }}
          >
            <Plus className="w-4 h-4" />
            Top Up
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreditsBalanceCard;
