#pragma once

#include <string>
#include <optional>
#include "database/DatabaseManager.h"

class Template {
public:
    // Constructor
    Template() = default;
    Template(const DatabaseManager::TemplateData& data);
    
    // Getters
    const std::string& getId() const { return id_; }
    const std::string& getCreatedBy() const { return created_by_; }
    const std::string& getName() const { return name_; }
    const std::string& getDescription() const { return description_; }
    const std::string& getDockerNamespace() const { return docker_namespace_; }
    const std::string& getDockerRepository() const { return docker_repository_; }
    const std::vector<std::string>& getCategories() const { return categories_; }
    bool getIsActive() const { return is_active_; }
    const std::string& getCreatedAt() const { return created_at_; }
    const std::string& getUpdatedAt() const { return updated_at_; }
    
    // Setters
    void setCreatedBy(const std::string& created_by) { created_by_ = created_by; }
    void setName(const std::string& name) { name_ = name; }
    void setDescription(const std::string& description) { description_ = description; }
    void setDockerNamespace(const std::string& docker_namespace) { docker_namespace_ = docker_namespace; }
    void setDockerRepository(const std::string& docker_repository) { docker_repository_ = docker_repository; }
    void setCategories(const std::vector<std::string>& categories) { categories_ = categories; }
    void setIsActive(bool is_active) { is_active_ = is_active; }
    
    // Database operations
    bool save();
    bool update();
    bool remove();
    
    // Static factory methods
    static std::optional<Template> findById(const std::string& id);
    static std::vector<Template> findAll();
    static std::vector<Template> findByCreatedBy(const std::string& created_by);
    static std::vector<Template> findActive();
    
    // Validation
    bool isValid() const;
    std::string getValidationErrors() const;
    
    // Convert to DatabaseManager::TemplateData
    DatabaseManager::TemplateData toTemplateData() const;

private:
    std::string id_;
    std::string created_by_;
    std::string name_;
    std::string description_;
    std::string docker_namespace_;
    std::string docker_repository_;
    std::vector<std::string> categories_;
    bool is_active_;
    std::string created_at_;
    std::string updated_at_;
};
