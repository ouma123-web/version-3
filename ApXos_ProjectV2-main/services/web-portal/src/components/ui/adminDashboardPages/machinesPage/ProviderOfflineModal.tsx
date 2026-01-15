import React from "react";
import { AlertTriangle } from "lucide-react";

interface ProviderOfflineModalProps {
  isOpen: boolean;
  onClose: () => void;
  providerUsername: string;
  machineGpu: string;
}

const ProviderOfflineModal: React.FC<ProviderOfflineModalProps> = ({
  isOpen,
  onClose,
  providerUsername,
  machineGpu,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-center">
            <AlertTriangle className="w-12 h-12 text-orange-500" />
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="text-center space-y-3">
            <h2 className="text-xl font-bold text-foreground">
              Provider Offline
            </h2>
            <p className="text-sm text-muted-foreground">
              Provider must be online to enable machine
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end p-6 border-t border-border bg-muted/30">
          <button
            onClick={onClose}
            className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
            style={{ backgroundColor: "#333333" }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProviderOfflineModal;
