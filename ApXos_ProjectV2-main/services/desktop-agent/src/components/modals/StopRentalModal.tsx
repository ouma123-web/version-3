import React, { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { RentalWithDetails } from "../../../../types/rental.types";
import { useModal } from "../../contexts/ModalContext";

interface StopRentalModalProps {
  isOpen: boolean;
  onClose?: () => void; // Made optional since we use closeModal from context
  onConfirm: (rentalId: string) => Promise<boolean>;
  rental: RentalWithDetails | null;
}

const StopRentalModal: React.FC<StopRentalModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  rental,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const { closeModal } = useModal();

  if (!isOpen || !rental) return null;

  const isPending = rental.status === "pending";
  const isActive = rental.status === "active";

  const actionText = "Stop";
  const actionDescription = isPending
    ? "This will cancel the pending rental before it starts. You haven't started earning from this rental yet."
    : "This will stop the active rental immediately. You will not receive earnings from this rental.";

  const handleConfirm = async () => {
    // Close modal immediately - the stopping indicator will show in the rental card
    closeModal();
    
    // Start the stop operation in the background
    setIsLoading(true);
    try {
      await onConfirm(rental.id);
    } catch (error) {
      console.error("Error stopping rental:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={closeModal}
      />
      <div className="relative w-full max-w-md bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex flex-col items-center justify-center space-y-3">
            <AlertTriangle className="w-12 h-12 text-orange-500" />
            <h2 className="text-xl font-bold text-foreground">Stop Rental</h2>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
          <div className="w-full">
            <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="text-sm text-red-800 dark:text-red-200">
                <p>{actionDescription}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-border bg-muted/30">
          <button
            onClick={closeModal}
            disabled={isLoading}
            className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: "#333333" }}
          >
            Close
          </button>
          <button
            onClick={handleConfirm}
            disabled={isLoading}
            className="px-6 py-2 text-sm font-medium text-white rounded-md hover:bg-red-600 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            style={{ backgroundColor: "#ef4444" }} // red-500
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <span>Stop Rental</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StopRentalModal;
