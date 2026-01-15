import React from "react";
import LoadingState from "../../../common/LoadingState";

const SearchPageLoading: React.FC = () => {
  return (
    <div className="h-full flex items-center justify-center">
      <LoadingState
        message="Fetching Available Machines..."
        size="lg"
        className="py-20"
      />
    </div>
  );
};

export default SearchPageLoading;
