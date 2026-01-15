import React, { createContext, useContext, useState, ReactNode } from "react";

// Generic modal data interface - can hold any props for any modal
export interface ModalData {
  type:
    | "containerLogs"
    | "registerMachine"
    | "editPricing"
    | "stopRental"
    | "confirmDelete";
  props?: Record<string, any>;
}

interface ModalContextType {
  isModalOpen: boolean;
  currentModal: ModalData | null;
  openModal: (modalData: ModalData) => void;
  closeModal: () => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export const useModal = () => {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error("useModal must be used within a ModalProvider");
  }
  return context;
};

interface ModalProviderProps {
  children: ReactNode;
}

export const ModalProvider: React.FC<ModalProviderProps> = ({ children }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentModal, setCurrentModal] = useState<ModalData | null>(null);

  const openModal = (modalData: ModalData) => {
    setCurrentModal(modalData);
    setIsModalOpen(true);
    // Prevent body scrolling
    document.body.style.overflow = "hidden";
  };

  const closeModal = () => {
    setCurrentModal(null);
    setIsModalOpen(false);
    // Restore body scrolling
    document.body.style.overflow = "unset";
  };

  return (
    <ModalContext.Provider
      value={{
        isModalOpen,
        currentModal,
        openModal,
        closeModal,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
};
