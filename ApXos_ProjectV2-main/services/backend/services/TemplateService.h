#pragma once

#include <string>
#include <optional>
#include <vector>
#include "models/Template.h"

class TemplateService {
public:
    // Template creation result structure
    struct TemplateResult {
        bool success;
        std::string message;
        std::optional<Template> templateData;
    };
    
    // Create template (admin only)
    static TemplateResult createTemplate(const std::string& admin_id, 
                                        const std::string& name,
                                        const std::string& description,
                                        const std::string& docker_namespace,
                                        const std::string& docker_repository,
                                        const std::vector<std::string>& categories);
    
    // Get all templates (admin only)
    static std::vector<Template> getAllTemplates();
    
    // Get template by ID (admin only)
    static std::optional<Template> getTemplateById(const std::string& id);
    
    // Get templates by admin (admin only)
    static std::vector<Template> getTemplatesByAdmin(const std::string& admin_id);
    
    // Get active templates (for consumers)
    static std::vector<Template> getActiveTemplates();
    
    // Update template (admin only, must be owner)
    static TemplateResult updateTemplate(const std::string& admin_id,
                                        const std::string& template_id,
                                        const std::string& name,
                                        const std::string& description,
                                        const std::string& docker_namespace,
                                        const std::string& docker_repository,
                                        bool is_active,
                                        const std::vector<std::string>& categories);
    
    // Delete template (admin only, must be owner)
    static TemplateResult deleteTemplate(const std::string& admin_id, const std::string& template_id);
    
    // Toggle template active status (admin only, must be owner)
    static TemplateResult toggleTemplateStatus(const std::string& admin_id, const std::string& template_id);
    
    // Validation methods
    static bool validateTemplateData(const std::string& name,
                                   const std::string& description,
                                   const std::string& docker_namespace,
                                   const std::string& docker_repository);
    
    static std::string getValidationErrors(const std::string& name,
                                          const std::string& description,
                                          const std::string& docker_namespace,
                                          const std::string& docker_repository);
    
    // Authorization methods
    static bool isAdmin(const std::string& user_id);
    static bool isTemplateOwner(const std::string& admin_id, const std::string& template_id);

private:
    // Private constructor (static class)
    TemplateService() = default;
};
