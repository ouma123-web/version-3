import React from "react";
import Spinner from "./Spinner";

interface LoadingStateProps {
  message?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const LoadingState: React.FC<LoadingStateProps> = ({
  message = "Loading...",
  size = "md",
  className = "",
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-12 ${className}`}
    >
      <Spinner size={size} className="mb-4" />
      <p className="text-muted-foreground text-sm font-medium">{message}</p>
    </div>
  );
};

export default LoadingState;
