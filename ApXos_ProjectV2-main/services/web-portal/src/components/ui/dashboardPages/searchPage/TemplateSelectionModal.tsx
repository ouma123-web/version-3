import React, { useState, useEffect } from "react";
import { ScrollText, Settings, Loader2 } from "lucide-react";
import {
  ConsumerTemplate,
  DockerTagInfo,
  BackendTemplate,
} from "../../../../types/template.types";
import { ProviderMachine } from "../../../../types/provider-machine.types";
import { Stepper } from "../../../common/TemplateStepper";
import TemplateConfiguration from "./TemplateConfiguration";
import TemplateCard from "./TemplateCard";
import { apiService } from "../../../../services/api";
import { useRental } from "../../../../contexts/RentalContext";

interface TemplateSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateSelected?: (contractId: string) => void;
  machine: ProviderMachine;
}

const TemplateSelectionModal: React.FC<TemplateSelectionModalProps> = ({
  isOpen,
  onClose,
  onTemplateSelected,
  machine,
}) => {
  const { createRental } = useRental();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedTemplate, setSelectedTemplate] =
    useState<ConsumerTemplate | null>(null);
  const [selectedTag, setSelectedTag] = useState<DockerTagInfo | null>(null);
  const [templates, setTemplates] = useState<ConsumerTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setSelectedTemplate(null);
      setSelectedTag(null);
      setError(null);
    }
  }, [isOpen]);

  // Fetch active templates from database
  useEffect(() => {
    const fetchTemplates = async () => {
      if (!isOpen) return;

      setIsLoading(true);
      setError(null);

      try {
        const response = await apiService.getActiveTemplates();
        if (response.success && response.data) {
          // Convert BackendTemplate to ConsumerTemplate
          const consumerTemplates: ConsumerTemplate[] = response.data.map(
            (template: BackendTemplate) => ({
              id: template.id,
              name: template.name,
              description: template.description,
              dockerImage: template.docker_image,
              categories: template.categories || [],
            })
          );
          setTemplates(consumerTemplates);
        } else {
          setError("Failed to load templates");
        }
      } catch (err) {
        console.error("Error fetching templates:", err);
        setError("Failed to load templates");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTemplates();
  }, [isOpen]);

  // Safety check - don't render if machine is not provided
  if (!machine) {
    return null;
  }

  // Stepper steps configuration
  const steps = [
    {
      id: 1,
      title: "Select Template",
      icon: <ScrollText className="w-6 h-6" />,
    },
    {
      id: 2,
      title: "Configure Template",
      icon: <Settings className="w-6 h-6" />,
    },
  ];

  const handleTemplateSelect = (template: ConsumerTemplate) => {
    setSelectedTemplate(template);
    setCurrentStep(2);
  };

  const handleTagSelect = (tag: DockerTagInfo) => {
    setSelectedTag(tag);
  };

  const handleNext = async () => {
    if (selectedTemplate && selectedTag) {
      try {
        setIsLoading(true);
        setError(null);

        // Create rental request
        const rentalRequest = {
          provider_machine_id: machine.id,
          template_id: selectedTemplate.id,
          docker_image: `${selectedTemplate.dockerImage.split(":")[0]}:${
            selectedTag.name
          }`,
        };

        // Create rental using the rental context
        const success = await createRental(rentalRequest);

        if (success) {
          // Notify parent component
          if (onTemplateSelected) {
            onTemplateSelected("rental-created");
          }

          // Close modal
          onClose();
        } else {
          setError("Failed to create rental. Please try again.");
        }
      } catch (err) {
        console.error("Error creating rental:", err);
        setError("Failed to create rental. Please try again.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal - Responsive and always fits viewport */}
      <div className="relative w-full max-w-6xl max-h-[90vh] bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <Stepper steps={steps} currentStep={currentStep} />
        </div>

        {/* Main Content - Scrollable mainSection */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Error Display */}
          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {currentStep === 1 && (
            <div>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
                    <p className="text-muted-foreground">
                      Loading templates...
                    </p>
                  </div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <p className="text-red-400 mb-4">{error}</p>
                    <button
                      onClick={() => window.location.reload()}
                      className="px-4 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                      style={{ backgroundColor: "#333333" }}
                    >
                      Retry
                    </button>
                  </div>
                </div>
              ) : templates.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <p className="text-muted-foreground">
                      No templates available
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Template Grid - Always 3 columns, 2 rows visible (6 templates) */}
                  <div className="grid grid-cols-3 gap-4">
                    {templates.map((template) => (
                      <TemplateCard
                        key={template.id}
                        template={template}
                        onSelect={handleTemplateSelect}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 2 && selectedTemplate && (
            <TemplateConfiguration
              template={selectedTemplate}
              onBack={() => setCurrentStep(1)}
              onTagSelect={handleTagSelect}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 p-6 border-t border-border bg-muted/30">
          {/* Step 1: Close button on right */}
          {currentStep === 1 && (
            <div className="w-full flex justify-end">
              <button
                onClick={onClose}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                style={{ backgroundColor: "#333333" }}
              >
                Close
              </button>
            </div>
          )}

          {/* Step 2: Close on left, Back/Next on right */}
          {currentStep === 2 && (
            <>
              <button
                onClick={onClose}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                style={{ backgroundColor: "#333333" }}
              >
                Close
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="px-6 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-all duration-200 border border-border/60 hover:border-border"
                >
                  Previous
                </button>
                <button
                  onClick={handleNext}
                  disabled={!selectedTag}
                  className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  style={{ backgroundColor: "#333333" }}
                >
                  Deploy
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TemplateSelectionModal;
