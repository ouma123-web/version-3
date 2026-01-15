import React, { createContext, useContext, useState, ReactNode } from "react";

interface AccountsFilterState {
  searchTerm: string;
  userType: string;
  dateRange: string;
  sortBy: string;
  viewMode: string;
  onlineStatus: string;
}

interface AccountsContextType {
  filters: AccountsFilterState;
  setFilters: React.Dispatch<React.SetStateAction<AccountsFilterState>>;
  clearFilters: () => void;
}

const AccountsContext = createContext<AccountsContextType | undefined>(
  undefined
);

export const useAccounts = () => {
  const context = useContext(AccountsContext);
  if (context === undefined) {
    throw new Error("useAccounts must be used within an AccountsProvider");
  }
  return context;
};

interface AccountsProviderProps {
  children: ReactNode;
}

export const AccountsProvider: React.FC<AccountsProviderProps> = ({
  children,
}) => {
  const [filters, setFilters] = useState<AccountsFilterState>({
    searchTerm: "",
    userType: "all",
    dateRange: "all",
    sortBy: "newest",
    viewMode: "table",
    onlineStatus: "all",
  });

  const clearFilters = () => {
    setFilters({
      searchTerm: "",
      userType: "all",
      dateRange: "all",
      sortBy: "newest",
      viewMode: "table",
      onlineStatus: "all",
    });
  };

  return (
    <AccountsContext.Provider value={{ filters, setFilters, clearFilters }}>
      {children}
    </AccountsContext.Provider>
  );
};
