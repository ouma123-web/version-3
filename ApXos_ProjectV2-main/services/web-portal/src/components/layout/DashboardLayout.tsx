import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./sidebar/Sidebar";
import ContentArea from "./content/ContentArea";
import ProviderMachineDetailsModal from "../ui/dashboardPages/searchPage/ProviderMachineDetailsModal";
import TemplateSelectionModal from "../ui/dashboardPages/searchPage/TemplateSelectionModal";
import CreateTemplateModal from "../ui/adminDashboardPages/templatesPage/CreateTemplateModal";
import EditTemplateModal from "../ui/adminDashboardPages/templatesPage/EditTemplateModal";
import DeleteTemplateModal from "../ui/adminDashboardPages/templatesPage/DeleteTemplateModal";
import CreateAccountModal from "../ui/adminDashboardPages/accountsPage/CreateAccountModal";
import EditAccountModal from "../ui/adminDashboardPages/accountsPage/EditAccountModal";
import DeleteAccountModal from "../ui/adminDashboardPages/accountsPage/DeleteAccountModal";
import EditMachineModal from "../ui/adminDashboardPages/machinesPage/EditMachineModal";
import DeleteMachineModal from "../ui/adminDashboardPages/machinesPage/DeleteMachineModal";
import ProviderOfflineModal from "../ui/adminDashboardPages/machinesPage/ProviderOfflineModal";
import TopUpModal from "../ui/dashboardPages/billingPage/TopUpModal";
import StopRentalModal from "../ui/dashboardPages/rentalsPage/StopRentalModal";
import { useModal } from "../../contexts/ModalContext";

const DashboardLayout: React.FC = () => {
  const [isSecondaryCollapsed, setIsSecondaryCollapsed] = useState(false);
  const [isPrimaryExpanded, setIsPrimaryExpanded] = useState(false);
  const { isModalOpen, currentModal, closeModal } = useModal();

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar - Fixed position */}
      <Sidebar
        isSecondaryCollapsed={isSecondaryCollapsed}
        setIsSecondaryCollapsed={setIsSecondaryCollapsed}
        isPrimaryExpanded={isPrimaryExpanded}
        setIsPrimaryExpanded={setIsPrimaryExpanded}
      />

      {/* ContentArea - Positioned to avoid Sidebar */}
      <ContentArea
        isSecondaryCollapsed={isSecondaryCollapsed}
        isPrimaryExpanded={isPrimaryExpanded}
      >
        <Outlet />
      </ContentArea>

      {/* Modals - Renders at root level to blur ENTIRE page including sidebars */}
      {isModalOpen && currentModal?.type === "providerMachineDetails" && (
        <ProviderMachineDetailsModal
          isOpen={isModalOpen}
          onClose={closeModal}
          {...(currentModal.props as any)}
        />
      )}

      {isModalOpen &&
        currentModal?.type === "templateSelection" &&
        currentModal.props?.machine && (
          <TemplateSelectionModal
            isOpen={isModalOpen}
            onClose={closeModal}
            onTemplateSelected={(deploymentId) => {
              // TODO: Handle template selection
              console.log("Template selected:", deploymentId);
              closeModal();
            }}
            machine={currentModal.props.machine}
          />
        )}

      {isModalOpen && currentModal?.type === "createTemplate" && (
        <CreateTemplateModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onTemplateCreated={(template) => {
            closeModal();
            // Handle template creation - this will be handled by the parent component
            if (currentModal.props?.onTemplateCreated) {
              currentModal.props.onTemplateCreated(template);
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "editTemplate" && (
        <EditTemplateModal
          isOpen={isModalOpen}
          onClose={closeModal}
          template={currentModal.props?.template || null}
          onTemplateUpdated={(template) => {
            closeModal();
            // Handle template update - this will be handled by the parent component
            if (currentModal.props?.onTemplateUpdated) {
              currentModal.props.onTemplateUpdated(template);
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "deleteTemplate" && (
        <DeleteTemplateModal
          onClose={closeModal}
          template={currentModal.props?.template || null}
          onTemplateDeleted={() => {
            closeModal();
            if (currentModal.props?.onTemplateDeleted) {
              currentModal.props.onTemplateDeleted();
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "createAccount" && (
        <CreateAccountModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onUserCreated={() => {
            closeModal();
            // Handle user creation - this will be handled by the parent component
            if (currentModal.props?.onUserCreated) {
              currentModal.props.onUserCreated();
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "editAccount" && (
        <EditAccountModal
          isOpen={isModalOpen}
          onClose={closeModal}
          user={currentModal.props?.user || null}
          onUserUpdated={() => {
            closeModal();
            // Handle user update - this will be handled by the parent component
            if (currentModal.props?.onUserUpdated) {
              currentModal.props.onUserUpdated();
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "deleteAccount" && (
        <DeleteAccountModal
          onClose={closeModal}
          user={currentModal.props?.user || null}
          onUserDeleted={() => {
            closeModal();
            if (currentModal.props?.onUserDeleted) {
              currentModal.props.onUserDeleted();
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "editMachine" && (
        <EditMachineModal
          onClose={closeModal}
          machine={currentModal.props?.machine || null}
          onMachineUpdated={() => {
            closeModal();
            if (currentModal.props?.onMachineUpdated) {
              currentModal.props.onMachineUpdated();
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "deleteMachine" && (
        <DeleteMachineModal
          onClose={closeModal}
          machine={currentModal.props?.machine || null}
          onMachineDeleted={() => {
            closeModal();
            if (currentModal.props?.onMachineDeleted) {
              currentModal.props.onMachineDeleted();
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "providerOffline" && (
        <ProviderOfflineModal
          isOpen={isModalOpen}
          onClose={closeModal}
          providerUsername={
            currentModal.props?.providerUsername || "Unknown Provider"
          }
          machineGpu={currentModal.props?.machineGpu || "Unknown GPU"}
        />
      )}

      {isModalOpen && currentModal?.type === "topUpCredits" && (
        <TopUpModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onTopUpSuccess={() => {
            closeModal();
            // Handle top-up success - this will be handled by the parent component
            if (currentModal.props?.onTopUpSuccess) {
              currentModal.props.onTopUpSuccess();
            }
          }}
        />
      )}

      {isModalOpen && currentModal?.type === "stopRental" && (
        <StopRentalModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onConfirm={async (rentalId) => {
            // Handle rental stopping - this will be handled by the parent component
            if (currentModal.props?.onConfirm) {
              return await currentModal.props.onConfirm(rentalId);
            }
            return false;
          }}
          rental={currentModal.props?.rental || null}
        />
      )}
    </div>
  );
};

export default DashboardLayout;
