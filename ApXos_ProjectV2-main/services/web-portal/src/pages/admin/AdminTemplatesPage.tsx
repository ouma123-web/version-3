import React, { useState, useEffect, useCallback, useMemo } from "react";
import { Plus } from "lucide-react";
import { BackendTemplate } from "../../types/template.types";
import TemplateCard from "../../components/ui/adminDashboardPages/templatesPage/TemplateCard";
import { useModal } from "../../contexts/ModalContext";
import { useAuth } from "../../contexts/AuthContext";
import { useTemplate } from "../../contexts/TemplateContext";
import { useNotification } from "../../contexts/NotificationContext";
import { apiService } from "../../services/api";

const AdminTemplatesPage: React.FC = () => {
  const [templates, setTemplates] = useState<BackendTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { openModal } = useModal();
  const { token } = useAuth();
  const { filters } = useTemplate();
  const { showSuccess, showError } = useNotification();

  // Function to load templates from backend
  const loadTemplates = useCallback(async () => {
    if (!token) {
      setError("Authentication required");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await apiService.getAllTemplates(token);

      if (response.success && response.data) {
        setTemplates(response.data);
      } else {
        setError(response.message || "Failed to load templates");
      }
    } catch (err) {
      setError("Failed to load templates");
      console.error("Error loading templates:", err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  // Load templates from backend
  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  // Filter and sort templates
  const filteredTemplates = useMemo(() => {
    let filtered = [...templates];

    // Search filter
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(
        (template) =>
          template.name.toLowerCase().includes(searchLower) ||
          template.description.toLowerCase().includes(searchLower) ||
          template.docker_repository.toLowerCase().includes(searchLower)
      );
    }

    // Status filter
    if (filters.status !== "all") {
      filtered = filtered.filter((template) => {
        if (filters.status === "active") return template.is_active;
        if (filters.status === "inactive") return !template.is_active;
        return true;
      });
    }

    // Sort templates
    filtered.sort((a, b) => {
      let aValue: any, bValue: any;

      switch (filters.sortBy) {
        case "name-asc":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        case "name-desc":
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
        case "status":
          aValue = a.is_active ? 1 : 0;
          bValue = b.is_active ? 1 : 0;
          return bValue - aValue; // Active first
        case "oldest":
          aValue = new Date(a.created_at).getTime();
          bValue = new Date(b.created_at).getTime();
          return aValue - bValue;
        case "newest":
        default:
          aValue = new Date(a.created_at).getTime();
          bValue = new Date(b.created_at).getTime();
          return bValue - aValue;
      }
    });

    return filtered;
  }, [templates, filters]);

  const handleCreateTemplate = async () => {
    // Refresh templates from backend after creation
    await loadTemplates();
  };

  const handleEditTemplate = (template: BackendTemplate) => {
    openModal({
      type: "editTemplate",
      props: {
        template: template,
        onTemplateUpdated: handleTemplateUpdated,
      },
    });
  };

  const handleTemplateUpdated = async () => {
    // Refresh templates from backend after update
    await loadTemplates();
  };

  const handleToggleTemplate = async (template: BackendTemplate) => {
    if (!token) {
      setError("Authentication required");
      return;
    }

    try {
      const response = await apiService.toggleTemplateStatus(
        template.id,
        token
      );

      if (response.success && response.data) {
        // Update only the specific template in the state
        setTemplates((prev) =>
          prev.map((t) => (t.id === template.id ? response.data : t))
        );
        const isActive = response.data.is_active;
        showSuccess(isActive ? "Template activated!" : "Template deactivated!");
      } else {
        setError(response.message || "Failed to toggle template status");
        showError("Failed to toggle template");
      }
    } catch (err) {
      setError("Failed to toggle template status");
      showError("Failed to toggle template");
      console.error("Error toggling template status:", err);
    }
  };

  const handleDeleteTemplate = (template: BackendTemplate) => {
    openModal({
      type: "deleteTemplate",
      props: {
        template: template,
        onTemplateDeleted: loadTemplates,
      },
    });
  };

  const handleOpenCreateModal = () => {
    openModal({
      type: "createTemplate",
      props: {
        onTemplateCreated: handleCreateTemplate,
      },
    });
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading templates...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <p className="text-red-500 mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-accent text-accent-foreground rounded-lg hover:bg-accent/90 transition-colors duration-200"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-end">
        <button
          onClick={handleOpenCreateModal}
          className="flex items-center space-x-2 px-4 py-2 text-white rounded-lg hover:opacity-80 transition-opacity"
          style={{ backgroundColor: "#333333" }}
        >
          <Plus className="w-4 h-4" />
          <span>Create Template</span>
        </button>
      </div>

      {/* Spacer */}
      <div className="h-4"></div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTemplates.map((template) => (
          <TemplateCard
            key={template.id}
            template={template}
            onEdit={handleEditTemplate}
            onDelete={handleDeleteTemplate}
            onToggleActive={handleToggleTemplate}
          />
        ))}
      </div>
    </div>
  );
};

export default AdminTemplatesPage;
