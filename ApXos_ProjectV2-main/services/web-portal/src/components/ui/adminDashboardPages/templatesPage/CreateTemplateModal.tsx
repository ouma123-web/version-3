import React, { useState, useEffect } from "react";
import { ScrollText, Settings } from "lucide-react";
import {
  BackendTemplate,
  DockerTagInfo,
  CreateTemplateFormData,
} from "../../../../types/template.types";
import { Stepper as TemplateStepper } from "../../../common/TemplateStepper";
import TemplateConfiguration from "./TemplateConfiguration";
import { useAuth } from "../../../../contexts/AuthContext";
import { useNotification } from "../../../../contexts/NotificationContext";
import { apiService } from "../../../../services/api";

interface CreateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateCreated: (template: BackendTemplate) => void;
}

const CreateTemplateModal: React.FC<CreateTemplateModalProps> = ({
  isOpen,
  onClose,
  onTemplateCreated,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<CreateTemplateFormData>({
    name: "",
    description: "",
    dockerImagePath: "",
  });
  const [selectedTag, setSelectedTag] = useState<DockerTagInfo | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [isConfigurationLoading, setIsConfigurationLoading] = useState(false);
  const [hasConfigurationError, setHasConfigurationError] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const { token } = useAuth();
  const { showSuccess, showError } = useNotification();

  // Reset modal state when opened
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(1);
      setFormData({
        name: "",
        description: "",
        dockerImagePath: "",
      });
      setSelectedTag(null);
      setSelectedCategories([]);
      setFieldErrors({});
      setIsConfigurationLoading(false);
      setHasConfigurationError(false);
      setIsCreating(false);
      setCreateError(null);
    }
  }, [isOpen]);

  // Stepper steps configuration
  const steps = [
    {
      id: 1,
      title: "Choose Image",
      icon: <ScrollText className="w-6 h-6" />,
    },
    {
      id: 2,
      title: "Configure Template",
      icon: <Settings className="w-6 h-6" />,
    },
  ];

  // Convert single word to library/ format
  const convertImagePath = (imagePath: string): string => {
    if (!imagePath.includes("/")) {
      return "library/" + imagePath;
    }
    return imagePath;
  };

  const validateStep1 = (): boolean => {
    const errors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      errors.name = "Template name is required";
    }

    if (!formData.description.trim()) {
      errors.description = "Template description is required";
    } else if (formData.description.trim().length < 3) {
      errors.description = "Template description must be at least 3 characters";
    }

    // Validate Docker Image Path format: allow both single words and namespace/repository
    const dockerImagePathPattern =
      /^[a-zA-Z0-9][a-zA-Z0-9_.-]*(?:\/[a-zA-Z0-9][a-zA-Z0-9_.-]*)?$/;
    if (!formData.dockerImagePath.trim()) {
      errors.dockerImagePath = "Docker Image Path is required";
    } else if (!dockerImagePathPattern.test(formData.dockerImagePath.trim())) {
      errors.dockerImagePath = "Syntax: ubuntu or namespace/repository";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const isStep1Valid = (): boolean => {
    return (
      formData.name.trim() !== "" &&
      formData.description.trim().length >= 3 &&
      formData.dockerImagePath.trim() !== "" &&
      /^[a-zA-Z0-9][a-zA-Z0-9_.-]*(?:\/[a-zA-Z0-9][a-zA-Z0-9_.-]*)?$/.test(
        formData.dockerImagePath.trim()
      )
    );
  };

  const handleInputChange = (
    field: keyof CreateTemplateFormData,
    value: string
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));

    // Clear field error when user starts typing
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleNext = async () => {
    if (currentStep === 1) {
      if (validateStep1()) {
        setCurrentStep(2);
      }
    } else if (currentStep === 2) {
      // Create the template via API
      if (!token) {
        setCreateError("Authentication required");
        return;
      }

      try {
        setIsCreating(true);
        setCreateError(null);

        // Parse docker image path - convert single words to library/ format
        const convertedPath = convertImagePath(formData.dockerImagePath.trim());
        const [docker_namespace, docker_repository] = convertedPath.split("/");

        const response = await apiService.createTemplate(
          {
            name: formData.name.trim(),
            description: formData.description.trim(),
            docker_namespace,
            docker_repository,
            categories: selectedCategories,
          },
          token
        );

        if (response.success && response.data) {
          showSuccess("Template created successfully!");
          onTemplateCreated(response.data);
          onClose();
        } else {
          setCreateError(response.message || "Failed to create template");
          showError("Failed to create template");
        }
      } catch (err) {
        setCreateError("Failed to create template");
        showError("Failed to create template");
        console.error("Error creating template:", err);
      } finally {
        setIsCreating(false);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleTagSelect = (tag: DockerTagInfo, categories: string[]) => {
    setSelectedTag(tag);
    setSelectedCategories(categories);
  };

  const handleLoadingChange = (isLoading: boolean) => {
    setIsConfigurationLoading(isLoading);
  };

  const handleErrorChange = (hasError: boolean) => {
    setHasConfigurationError(hasError);
  };

  const handleCategoriesChange = (categories: string[]) => {
    setSelectedCategories(categories);
  };

  const handleClose = () => {
    // Reset form when closing
    setCurrentStep(1);
    setFormData({
      name: "",
      description: "",
      dockerImagePath: "",
    });
    setSelectedTag(null);
    setFieldErrors({});
    setIsConfigurationLoading(false);
    setHasConfigurationError(false);
    setIsCreating(false);
    setCreateError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-3xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-border">
          <TemplateStepper steps={steps} currentStep={currentStep} />
        </div>

        {/* Main Content */}
        <div className="p-6">
          {/* Error Display */}
          {createError && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-red-500 text-sm">{createError}</p>
            </div>
          )}

          {currentStep === 1 && (
            <div className="space-y-6">
              {/* Template Name */}
              <div>
                <label className="block text-sm font-medium text-white mb-2 text-left">
                  Template Name <span className="text-blue-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="Enter template name"
                  className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 ${
                    fieldErrors.name
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500 focus:border-blue-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-red-500">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              {/* Template Description */}
              <div>
                <label className="block text-sm font-medium text-white mb-2 text-left">
                  Template Description <span className="text-blue-400">*</span>
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    handleInputChange("description", e.target.value)
                  }
                  placeholder="Enter template description"
                  rows={3}
                  className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 resize-none ${
                    fieldErrors.description
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500 focus:border-blue-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                />
                {fieldErrors.description && (
                  <p className="mt-1 text-xs text-red-500">
                    {fieldErrors.description}
                  </p>
                )}
              </div>

              {/* Docker Image Path */}
              <div>
                <label className="block text-sm font-medium text-white mb-2 text-left">
                  Docker Image <span className="text-blue-400">*</span>
                </label>
                <input
                  type="text"
                  value={formData.dockerImagePath}
                  onChange={(e) =>
                    handleInputChange("dockerImagePath", e.target.value)
                  }
                  placeholder="Enter docker image"
                  className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-lg shadow-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-white transition-all duration-200 ${
                    fieldErrors.dockerImagePath
                      ? "border-red-500 focus:ring-red-500 focus:border-red-500"
                      : "border-gray-600 hover:border-gray-500 focus:border-blue-500"
                  }`}
                  style={{ backgroundColor: "#212121", borderWidth: "1px" }}
                />
                {fieldErrors.dockerImagePath && (
                  <p className="mt-1 text-xs text-red-500">
                    {fieldErrors.dockerImagePath}
                  </p>
                )}
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <TemplateConfiguration
              dockerImagePath={formData.dockerImagePath}
              onBack={handleBack}
              onNext={handleTagSelect}
              onLoadingChange={handleLoadingChange}
              onErrorChange={handleErrorChange}
              onCategoriesChange={handleCategoriesChange}
            />
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 p-6 border-t border-border bg-muted/30">
          {/* Step 1: Close on left, Next on right */}
          {currentStep === 1 && (
            <>
              <button
                onClick={handleClose}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                style={{ backgroundColor: "#333333" }}
              >
                Close
              </button>
              <button
                onClick={handleNext}
                disabled={!isStep1Valid()}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: "#333333" }}
              >
                Next
              </button>
            </>
          )}

          {/* Step 2: Close on left, Back/Create on right */}
          {currentStep === 2 && (
            <>
              <button
                onClick={handleClose}
                className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200"
                style={{ backgroundColor: "#333333" }}
              >
                Close
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBack}
                  className="px-6 py-2 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-md transition-all duration-200 border border-border/60 hover:border-border"
                >
                  Previous
                </button>
                <button
                  onClick={handleNext}
                  disabled={
                    isConfigurationLoading ||
                    hasConfigurationError ||
                    isCreating
                  }
                  className="px-6 py-2 text-sm font-medium text-white rounded-md hover:opacity-80 transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  style={{ backgroundColor: "#333333" }}
                >
                  {isCreating && (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  )}
                  {isCreating ? "Creating..." : "Create Template"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateTemplateModal;
