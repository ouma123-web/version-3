import React, { useState, useMemo } from "react";
import { CreditTransaction } from "../../../../types/credits.types";
import { formatCurrency } from "../../../../utils/currency";
import { Clock, Plus, Filter, X } from "lucide-react";

interface TopUpHistoryProps {
  transactions: CreditTransaction[];
}

const TopUpHistory: React.FC<TopUpHistoryProps> = ({ transactions }) => {
  const [filters, setFilters] = useState({
    dateFrom: "",
    dateTo: "",
    service: "",
    type: "",
    amountMin: "",
    amountMax: "",
  });
  const [showFilters, setShowFilters] = useState(false);

  // Show only top-up transactions (as per database schema)
  const topUpTransactions = useMemo(() => {
    return transactions
      .filter((transaction) => transaction.transaction_type === "topup")
      .filter((transaction) => {
        // Date filter
        if (filters.dateFrom) {
          const transactionDate = new Date(transaction.created_at);
          const fromDate = new Date(filters.dateFrom);
          if (transactionDate < fromDate) return false;
        }
        if (filters.dateTo) {
          const transactionDate = new Date(transaction.created_at);
          const toDate = new Date(filters.dateTo);
          toDate.setHours(23, 59, 59, 999); // End of day
          if (transactionDate > toDate) return false;
        }

        // Service filter
        if (filters.service && transaction.provider !== filters.service)
          return false;

        // Type filter (for now, all are "Payment" since we only have topups)
        if (filters.type && filters.type !== "payment") return false;

        // Amount filter
        if (
          filters.amountMin &&
          transaction.amount < parseFloat(filters.amountMin)
        )
          return false;
        if (
          filters.amountMax &&
          transaction.amount > parseFloat(filters.amountMax)
        )
          return false;

        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [transactions, filters]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      dateFrom: "",
      dateTo: "",
      service: "",
      type: "",
      amountMin: "",
      amountMax: "",
    });
  };

  const getUniqueProviders = () => {
    return Array.from(new Set(transactions.map((t) => t.provider)));
  };

  const hasActiveFilters = Object.values(filters).some((value) => value !== "");

  return (
    <div>
      {/* Filter Controls */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors border border-border rounded-lg"
          >
            <Filter className="w-4 h-4" />
            Filters
            {hasActiveFilters && (
              <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
                {Object.values(filters).filter((v) => v !== "").length}
              </span>
            )}
          </button>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Clear all
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg border border-border/50">
            {/* Date From */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Date From
              </label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Date To */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Date To
              </label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange("dateTo", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Service */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Service
              </label>
              <select
                value={filters.service}
                onChange={(e) => handleFilterChange("service", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">All Services</option>
                {getUniqueProviders().map((provider) => (
                  <option key={provider} value={provider}>
                    {provider.charAt(0).toUpperCase() + provider.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Type */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Type
              </label>
              <select
                value={filters.type}
                onChange={(e) => handleFilterChange("type", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">All Types</option>
                <option value="payment">Payment</option>
                <option value="charge">Charge</option>
              </select>
            </div>

            {/* Amount Min */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Min Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={filters.amountMin}
                onChange={(e) =>
                  handleFilterChange("amountMin", e.target.value)
                }
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Amount Max */}
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Max Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={filters.amountMax}
                onChange={(e) =>
                  handleFilterChange("amountMax", e.target.value)
                }
                placeholder="1000.00"
                className="w-full px-3 py-2 text-sm border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>
        )}
      </div>

      {/* Results Count */}
      {topUpTransactions.length > 0 && (
        <div className="mb-4 text-sm text-muted-foreground">
          Showing {topUpTransactions.length} transaction
          {topUpTransactions.length !== 1 ? "s" : ""}
          {hasActiveFilters && " (filtered)"}
        </div>
      )}

      {/* Table */}
      {topUpTransactions.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="text-foreground font-medium">
            {hasActiveFilters
              ? "No transactions match your filters"
              : "No top-ups yet"}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {hasActiveFilters
              ? "Try adjusting your filter criteria"
              : "Your top-up history will appear here"}
          </p>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="mt-3 text-sm text-primary hover:text-primary/80 transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/20">
                <th className="px-6 py-4 text-center">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Date
                  </div>
                </th>
                <th className="px-6 py-4 text-center">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Description
                  </div>
                </th>
                <th className="px-6 py-4 text-center">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Amount
                  </div>
                </th>
                <th className="px-6 py-4 text-center">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Status
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/10">
              {topUpTransactions.map((transaction) => (
                <tr
                  key={transaction.id}
                  className="hover:bg-muted/30 transition-colors duration-200"
                >
                  {/* Date */}
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm text-muted-foreground">
                      {formatDate(transaction.created_at)}
                    </span>
                  </td>

                  {/* Description */}
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm text-foreground">
                      {transaction.description || "Credits Top-up"}
                    </span>
                  </td>

                  {/* Amount */}
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-semibold text-green-600">
                      +{formatCurrency(transaction.amount)}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-6 py-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Plus className="w-4 h-4 text-green-600" />
                      <span className="text-sm font-medium text-foreground capitalize">
                        {transaction.status}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TopUpHistory;
