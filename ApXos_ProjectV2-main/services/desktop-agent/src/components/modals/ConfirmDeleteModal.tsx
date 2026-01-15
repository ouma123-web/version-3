import React, { useState } from "react";
import { X, AlertTriangle, Trash2 } from "lucide-react";
import { Machine } from "../../services/api";
import { useModal } from "../../contexts/ModalContext";

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  onClose?: () => void; // Made optional since we use closeModal from context
  onConfirm: (machine: Machine) => Promise<boolean>;
  machine: Machine | null;
  isDeleting?: boolean;
}

const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
  isOpen,
  onConfirm,
  machine,
  isDeleting = false,
}) => {
  const { closeModal } = useModal();
  const [isDeletingLocal, setIsDeletingLocal] = useState(false);

  if (!isOpen || !machine) return null;

  const handleConfirm = async () => {
    if (!machine) return;

    setIsDeletingLocal(true);
    try {
      const success = await onConfirm(machine);
      if (success) {
        closeModal();
      }
    } catch (error) {
      console.error("Error deleting machine:", error);
    } finally {
      setIsDeletingLocal(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-xl border border-border w-full max-w-md shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-destructive/10 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">
              Delete Machine
            </h2>
          </div>
          <button
            onClick={closeModal}
            disabled={isDeleting}
            className="p-2 hover:bg-muted rounded-lg transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 pb-6">
          {/* Machine Info */}
          <div className="mb-6 p-4 bg-muted/50 rounded-lg">
            <h3 className="font-medium text-foreground mb-1">{machine.gpu}</h3>
            <p className="text-sm text-muted-foreground">
              {machine.cpu_type} ({machine.cpu_cores} cores)
            </p>
            <p className="text-sm text-muted-foreground">
              {machine.location_city}, {machine.location_country_code}
            </p>
            <p className="text-sm text-muted-foreground">
              Current pricing: ${machine.pricing_hourly}/hr
            </p>
          </div>

          {/* Warning Message */}
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-destructive mb-1">
                  This action cannot be undone
                </h4>
                <p className="text-sm text-destructive/80">
                  This will permanently delete the machine from the marketplace
                  and remove all associated data. Any active deployments will be
                  terminated.
                </p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3">
            <button
              onClick={closeModal}
              disabled={isDeletingLocal}
              className="px-4 py-2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isDeletingLocal}
              className="px-6 py-2 bg-destructive text-destructive-foreground rounded-lg hover:bg-destructive/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
            >
              {isDeletingLocal ? (
                <>
                  <div className="w-4 h-4 border-2 border-destructive-foreground border-t-transparent rounded-full animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Machine</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDeleteModal;
