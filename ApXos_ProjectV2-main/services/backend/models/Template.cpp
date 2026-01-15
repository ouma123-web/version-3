#include "Template.h"
#include "database/DatabaseManager.h"
#include "services/DockerHubService.h"
#include <iostream>
#include <sstream>

Template::Template(const DatabaseManager::TemplateData& data) {
    id_ = data.id;
    created_by_ = data.created_by;
    name_ = data.name;
    description_ = data.description;
    docker_namespace_ = data.docker_namespace;
    docker_repository_ = data.docker_repository;
    categories_ = data.categories;
    is_active_ = data.is_active;
    created_at_ = data.created_at;
    updated_at_ = data.updated_at;
}

bool Template::save() {
    try {
        if (!isValid()) {
            return false;
        }
        
        DatabaseManager::TemplateData data = toTemplateData();
        return DatabaseManager::getInstance().createTemplate(data);
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to save template: " << e.what() << std::endl;
        return false;
    }
}

bool Template::update() {
    try {
        if (!isValid() || id_.empty()) {
            return false;
        }
        
        DatabaseManager::TemplateData data = toTemplateData();
        return DatabaseManager::getInstance().updateTemplate(data);
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update template: " << e.what() << std::endl;
        return false;
    }
}

bool Template::remove() {
    try {
        if (id_.empty()) {
            return false;
        }
        
        return DatabaseManager::getInstance().deleteTemplate(id_);
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to remove template: " << e.what() << std::endl;
        return false;
    }
}

std::optional<Template> Template::findById(const std::string& id) {
    try {
        auto data = DatabaseManager::getInstance().findTemplateById(id);
        if (data) {
            return Template(*data);
        }
        return std::nullopt;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find template by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::vector<Template> Template::findAll() {
    try {
        auto dataList = DatabaseManager::getInstance().findAllTemplates();
        std::vector<Template> templates;
        templates.reserve(dataList.size());
        
        for (const auto& data : dataList) {
            templates.emplace_back(data);
        }
        
        return templates;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find all templates: " << e.what() << std::endl;
        return {};
    }
}

std::vector<Template> Template::findByCreatedBy(const std::string& created_by) {
    try {
        auto dataList = DatabaseManager::getInstance().findTemplatesByCreatedBy(created_by);
        std::vector<Template> templates;
        templates.reserve(dataList.size());
        
        for (const auto& data : dataList) {
            templates.emplace_back(data);
        }
        
        return templates;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find templates by created_by: " << e.what() << std::endl;
        return {};
    }
}

std::vector<Template> Template::findActive() {
    try {
        auto dataList = DatabaseManager::getInstance().findActiveTemplates();
        std::vector<Template> templates;
        templates.reserve(dataList.size());
        
        for (const auto& data : dataList) {
            templates.emplace_back(data);
        }
        
        return templates;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find active templates: " << e.what() << std::endl;
        return {};
    }
}

bool Template::isValid() const {
    // Check required fields
    if (created_by_.empty() || name_.empty() || description_.empty() || 
        docker_namespace_.empty() || docker_repository_.empty()) {
        return false;
    }
    
    // Validate name length
    if (name_.length() < 3 || name_.length() > 255) {
        return false;
    }
    
    // Validate description length
    if (description_.length() < 10 || description_.length() > 2000) {
        return false;
    }
    
    // Validate Docker namespace format
    if (!DockerHubService::isValidNamespace(docker_namespace_)) {
        return false;
    }
    
    // Validate Docker repository format
    if (!DockerHubService::isValidRepository(docker_repository_)) {
        return false;
    }
    
    return true;
}

std::string Template::getValidationErrors() const {
    std::ostringstream errors;
    
    if (created_by_.empty()) {
        errors << "Created by is required. ";
    }
    
    if (name_.empty()) {
        errors << "Name is required. ";
    } else if (name_.length() < 3 || name_.length() > 255) {
        errors << "Name must be between 3 and 255 characters. ";
    }
    
    if (description_.empty()) {
        errors << "Description is required. ";
    } else if (description_.length() < 10 || description_.length() > 2000) {
        errors << "Description must be between 10 and 2000 characters. ";
    }
    
    if (docker_namespace_.empty()) {
        errors << "Docker namespace is required. ";
    } else if (!DockerHubService::isValidNamespace(docker_namespace_)) {
        errors << "Invalid Docker namespace format. ";
    }
    
    if (docker_repository_.empty()) {
        errors << "Docker repository is required. ";
    } else if (!DockerHubService::isValidRepository(docker_repository_)) {
        errors << "Invalid Docker repository format. ";
    }
    
    return errors.str();
}

DatabaseManager::TemplateData Template::toTemplateData() const {
    DatabaseManager::TemplateData data;
    data.id = id_;
    data.created_by = created_by_;
    data.name = name_;
    data.description = description_;
    data.docker_namespace = docker_namespace_;
    data.docker_repository = docker_repository_;
    data.categories = categories_;
    data.is_active = is_active_;
    data.created_at = created_at_;
    data.updated_at = updated_at_;
    return data;
}
