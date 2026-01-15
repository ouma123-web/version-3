import React from "react";

interface GlowingCircleProps {
  color: string;
  isPulsing?: boolean;
  className?: string;
}

const GlowingCircle: React.FC<GlowingCircleProps> = ({
  color,
  isPulsing = false,
  className = "",
}) => {
  return (
    <div
      className={`
        w-2 h-2
        rounded-full
        ${isPulsing ? "animate-pulse" : ""}
        ${className}
      `}
      style={{
        backgroundColor: color,
        boxShadow: `0 0 0 2px ${color}20, 0 0 8px ${color}40`,
      }}
    />
  );
};

export default GlowingCircle;
