import React from "react";
import { useModal } from "../../contexts/ModalContext";
import ContainerLogsModal from "../modals/ContainerLogsModal";
import EditPricingModal from "../modals/EditPricingModal";
import RegisterMachineModal from "../modals/RegisterMachineModal";
import StopRentalModal from "../modals/StopRentalModal";
import ConfirmDeleteModal from "../modals/ConfirmDeleteModal";

const ModalRenderer: React.FC = () => {
  const { isModalOpen, currentModal, closeModal } = useModal();

  if (!isModalOpen || !currentModal) return null;

  switch (currentModal.type) {
    case "containerLogs":
      return (
        <ContainerLogsModal
          isOpen={isModalOpen}
          rentalId={currentModal.props?.rentalId || ""}
          dockerImage={currentModal.props?.dockerImage || "unknown"}
        />
      );
    case "editPricing":
      return (
        <EditPricingModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onSuccess={currentModal.props?.onSuccess || (() => {})}
          machine={currentModal.props?.machine || null}
        />
      );
    case "registerMachine":
      return (
        <RegisterMachineModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onSuccess={currentModal.props?.onSuccess || (() => {})}
        />
      );
    case "stopRental":
      return (
        <StopRentalModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onConfirm={
            currentModal.props?.onConfirm || (() => Promise.resolve(false))
          }
          rental={currentModal.props?.rental || null}
        />
      );
    case "confirmDelete":
      return (
        <ConfirmDeleteModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onConfirm={
            currentModal.props?.onConfirm ||
            ((machine: any) => Promise.resolve(false))
          }
          machine={currentModal.props?.machine || null}
          isDeleting={currentModal.props?.isDeleting || false}
        />
      );
    default:
      return null;
  }
};

export default ModalRenderer;
