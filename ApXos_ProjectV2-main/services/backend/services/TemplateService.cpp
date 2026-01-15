#include "TemplateService.h"
#include "models/User.h"
#include "services/DockerHubService.h"
#include "utils/ValidationUtils.h"
#include <iostream>
#include <sstream>

TemplateService::TemplateResult TemplateService::createTemplate(const std::string& admin_id,
                                                              const std::string& name,
                                                              const std::string& description,
                                                              const std::string& docker_namespace,
                                                              const std::string& docker_repository,
                                                              const std::vector<std::string>& categories) {
    try {
        // Validate admin exists and is admin
        auto admin = User::findById(admin_id);
        if (!admin) {
            return {false, "Admin not found", std::nullopt};
        }
        
        if (admin->getUserType() != "admin") {
            return {false, "User is not an admin", std::nullopt};
        }
        
        // Validate template data
        if (!validateTemplateData(name, description, docker_namespace, docker_repository)) {
            return {false, getValidationErrors(name, description, docker_namespace, docker_repository), std::nullopt};
        }
        
        // Use provided categories (no need to fetch from Docker Hub)
        std::cout << "DEBUG: Using " << categories.size() << " provided categories for " << docker_namespace << "/" << docker_repository << std::endl;
        for (const auto& category : categories) {
            std::cout << "  - " << category << std::endl;
        }
        
        // Create template
        Template templateObj;
        templateObj.setCreatedBy(admin_id);
        templateObj.setName(name);
        templateObj.setDescription(description);
        templateObj.setDockerNamespace(docker_namespace);
        templateObj.setDockerRepository(docker_repository);
        templateObj.setCategories(categories);
        templateObj.setIsActive(true);
        
        if (templateObj.save()) {
            return {true, "Template created successfully", templateObj};
        } else {
            return {false, "Failed to save template to database", std::nullopt};
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error creating template: " << e.what() << std::endl;
        return {false, "Internal server error", std::nullopt};
    }
}

std::vector<Template> TemplateService::getAllTemplates() {
    try {
        return Template::findAll();
    } catch (const std::exception& e) {
        std::cerr << "Error getting all templates: " << e.what() << std::endl;
        return {};
    }
}

std::optional<Template> TemplateService::getTemplateById(const std::string& id) {
    try {
        return Template::findById(id);
    } catch (const std::exception& e) {
        std::cerr << "Error getting template by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::vector<Template> TemplateService::getTemplatesByAdmin(const std::string& admin_id) {
    try {
        return Template::findByCreatedBy(admin_id);
    } catch (const std::exception& e) {
        std::cerr << "Error getting templates by admin: " << e.what() << std::endl;
        return {};
    }
}

std::vector<Template> TemplateService::getActiveTemplates() {
    try {
        return Template::findActive();
    } catch (const std::exception& e) {
        std::cerr << "Error getting active templates: " << e.what() << std::endl;
        return {};
    }
}

TemplateService::TemplateResult TemplateService::updateTemplate(const std::string& admin_id,
                                                              const std::string& template_id,
                                                              const std::string& name,
                                                              const std::string& description,
                                                              const std::string& docker_namespace,
                                                              const std::string& docker_repository,
                                                              bool is_active,
                                                              const std::vector<std::string>& categories) {
    try {
        // Validate admin exists and is admin
        auto admin = User::findById(admin_id);
        if (!admin) {
            return {false, "Admin not found", std::nullopt};
        }
        
        if (admin->getUserType() != "admin") {
            return {false, "User is not an admin", std::nullopt};
        }
        
        // Check if template exists
        auto templateObj = Template::findById(template_id);
        if (!templateObj) {
            return {false, "Template not found", std::nullopt};
        }
        
        // Validate template data
        if (!validateTemplateData(name, description, docker_namespace, docker_repository)) {
            return {false, getValidationErrors(name, description, docker_namespace, docker_repository), std::nullopt};
        }
        
        // Update template
        templateObj->setName(name);
        templateObj->setDescription(description);
        templateObj->setDockerNamespace(docker_namespace);
        templateObj->setDockerRepository(docker_repository);
        templateObj->setIsActive(is_active);
        templateObj->setCategories(categories);
        
        if (templateObj->update()) {
            return {true, "Template updated successfully", *templateObj};
        } else {
            return {false, "Failed to update template in database", std::nullopt};
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error updating template: " << e.what() << std::endl;
        return {false, "Internal server error", std::nullopt};
    }
}

TemplateService::TemplateResult TemplateService::deleteTemplate(const std::string& admin_id, const std::string& template_id) {
    try {
        // Validate admin exists and is admin
        auto admin = User::findById(admin_id);
        if (!admin) {
            return {false, "Admin not found", std::nullopt};
        }
        
        if (admin->getUserType() != "admin") {
            return {false, "User is not an admin", std::nullopt};
        }
        
        // Check if template exists
        auto templateObj = Template::findById(template_id);
        if (!templateObj) {
            return {false, "Template not found", std::nullopt};
        }
        
        // Delete template
        if (templateObj->remove()) {
            return {true, "Template deleted successfully", std::nullopt};
        } else {
            return {false, "Failed to delete template from database", std::nullopt};
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error deleting template: " << e.what() << std::endl;
        return {false, "Internal server error", std::nullopt};
    }
}

TemplateService::TemplateResult TemplateService::toggleTemplateStatus(const std::string& admin_id, const std::string& template_id) {
    try {
        // Validate admin exists and is admin
        auto admin = User::findById(admin_id);
        if (!admin) {
            return {false, "Admin not found", std::nullopt};
        }
        
        if (admin->getUserType() != "admin") {
            return {false, "User is not an admin", std::nullopt};
        }
        
        // Check if template exists
        auto templateObj = Template::findById(template_id);
        if (!templateObj) {
            return {false, "Template not found", std::nullopt};
        }
        
        // Toggle status
        templateObj->setIsActive(!templateObj->getIsActive());
        
        if (templateObj->update()) {
            std::string status = templateObj->getIsActive() ? "activated" : "deactivated";
            return {true, "Template " + status + " successfully", *templateObj};
        } else {
            return {false, "Failed to update template status in database", std::nullopt};
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error toggling template status: " << e.what() << std::endl;
        return {false, "Internal server error", std::nullopt};
    }
}

bool TemplateService::validateTemplateData(const std::string& name,
                                         const std::string& description,
                                         const std::string& docker_namespace,
                                         const std::string& docker_repository) {
    // Check required fields
    if (name.empty() || description.empty() || docker_namespace.empty() || docker_repository.empty()) {
        return false;
    }
    
    // Validate name length
    if (name.length() < 3 || name.length() > 255) {
        return false;
    }
    
    // Validate description length
    if (description.length() < 10 || description.length() > 2000) {
        return false;
    }
    
    // Validate Docker namespace format
    if (!DockerHubService::isValidNamespace(docker_namespace)) {
        return false;
    }
    
    // Validate Docker repository format
    if (!DockerHubService::isValidRepository(docker_repository)) {
        return false;
    }
    
    return true;
}

std::string TemplateService::getValidationErrors(const std::string& name,
                                                const std::string& description,
                                                const std::string& docker_namespace,
                                                const std::string& docker_repository) {
    std::ostringstream errors;
    
    if (name.empty()) {
        errors << "Name is required. ";
    } else if (name.length() < 3 || name.length() > 255) {
        errors << "Name must be between 3 and 255 characters. ";
    }
    
    if (description.empty()) {
        errors << "Description is required. ";
    } else if (description.length() < 10 || description.length() > 2000) {
        errors << "Description must be between 10 and 2000 characters. ";
    }
    
    if (docker_namespace.empty()) {
        errors << "Docker namespace is required. ";
    } else if (!DockerHubService::isValidNamespace(docker_namespace)) {
        errors << "Invalid Docker namespace format. ";
    }
    
    if (docker_repository.empty()) {
        errors << "Docker repository is required. ";
    } else if (!DockerHubService::isValidRepository(docker_repository)) {
        errors << "Invalid Docker repository format. ";
    }
    
    return errors.str();
}

bool TemplateService::isAdmin(const std::string& user_id) {
    try {
        auto user = User::findById(user_id);
        return user && user->getUserType() == "admin";
    } catch (const std::exception& e) {
        std::cerr << "Error checking admin status: " << e.what() << std::endl;
        return false;
    }
}

bool TemplateService::isTemplateOwner(const std::string& admin_id, const std::string& template_id) {
    try {
        auto templateObj = Template::findById(template_id);
        return templateObj && templateObj->getCreatedBy() == admin_id;
    } catch (const std::exception& e) {
        std::cerr << "Error checking template ownership: " << e.what() << std::endl;
        return false;
    }
}
