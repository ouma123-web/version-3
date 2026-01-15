import React from "react";
import LoadingState from "../../../common/LoadingState";

const BillingPageLoading: React.FC = () => {
  return (
    <div className="h-full flex items-center justify-center">
      <LoadingState
        message="Loading Billing Information..."
        size="lg"
        className="py-20"
      />
    </div>
  );
};

export default BillingPageLoading;
