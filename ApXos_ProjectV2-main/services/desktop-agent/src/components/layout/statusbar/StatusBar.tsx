import React from "react";
import DockerStatus from "./items/DockerStatus";

export const StatusBar: React.FC = () => {
  return (
    <div className="fixed bottom-0 left-0 right-0 h-8 bg-background border-t border-border flex items-center justify-end text-xs text-muted-foreground px-4 flex-shrink-0 z-10">
      {/* Docker status on the right */}
      <DockerStatus />
    </div>
  );
};
