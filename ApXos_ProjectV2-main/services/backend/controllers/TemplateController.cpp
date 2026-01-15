#include "TemplateController.h"
#include "services/TemplateService.h"
#include "services/JwtService.h"
#include "utils/ValidationUtils.h"
#include <drogon/drogon.h>
#include <iostream>

void TemplateController::createTemplate(const drogon::HttpRequestPtr& req, 
                                       std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Validate admin token
        if (!validateAdminToken(req)) {
            auto resp = createErrorResponse("UNAUTHORIZED", "Admin authentication required");
            callback(resp);
            return;
        }
        
        // Extract admin ID from token
        std::string admin_id = extractAdminIdFromToken(req);
        if (admin_id.empty()) {
            auto resp = createErrorResponse("INVALID_TOKEN", "Invalid admin token");
            callback(resp);
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("INVALID_REQUEST", "Invalid JSON request");
            callback(resp);
            return;
        }
        
        // Extract fields
        std::string name = (*json)["name"].asString();
        std::string description = (*json)["description"].asString();
        std::string docker_namespace = (*json)["docker_namespace"].asString();
        std::string docker_repository = (*json)["docker_repository"].asString();
        
        // Extract categories (optional)
        std::vector<std::string> categories;
        if (json->isMember("categories") && (*json)["categories"].isArray()) {
            const auto& categoriesArray = (*json)["categories"];
            for (const auto& category : categoriesArray) {
                if (category.isString()) {
                    categories.push_back(category.asString());
                }
            }
        }
        
        // Sanitize inputs
        name = ValidationUtils::sanitizeInput(name);
        description = ValidationUtils::sanitizeInput(description);
        docker_namespace = ValidationUtils::sanitizeInput(docker_namespace);
        docker_repository = ValidationUtils::sanitizeInput(docker_repository);
        
        // Create template
        auto result = TemplateService::createTemplate(admin_id, name, description, docker_namespace, docker_repository, categories);
        
        if (result.success) {
            auto resp = createSuccessResponse(result.message, templateToJson(*result.templateData));
            callback(resp);
        } else {
            auto resp = createErrorResponse("CREATION_FAILED", result.message);
            callback(resp);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in createTemplate: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void TemplateController::getAllTemplates(const drogon::HttpRequestPtr& req, 
                                        std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Validate admin token
        if (!validateAdminToken(req)) {
            auto resp = createErrorResponse("UNAUTHORIZED", "Admin authentication required");
            callback(resp);
            return;
        }
        
        // Get all templates
        auto templates = TemplateService::getAllTemplates();
        auto resp = createSuccessResponse("Templates retrieved successfully", templatesToJson(templates));
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getAllTemplates: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void TemplateController::getTemplateById(const drogon::HttpRequestPtr& req,
                                        std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                        const std::string& id) {
    try {
        // Validate admin token
        if (!validateAdminToken(req)) {
            auto resp = createErrorResponse("UNAUTHORIZED", "Admin authentication required");
            callback(resp);
            return;
        }
        
        // Get template by ID
        auto templateObj = TemplateService::getTemplateById(id);
        if (templateObj) {
            auto resp = createSuccessResponse("Template retrieved successfully", templateToJson(*templateObj));
            callback(resp);
        } else {
            auto resp = createErrorResponse("NOT_FOUND", "Template not found");
            callback(resp);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getTemplateById: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void TemplateController::updateTemplate(const drogon::HttpRequestPtr& req,
                                       std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                       const std::string& id) {
    try {
        // Validate admin token
        if (!validateAdminToken(req)) {
            auto resp = createErrorResponse("UNAUTHORIZED", "Admin authentication required");
            callback(resp);
            return;
        }
        
        // Extract admin ID from token
        std::string admin_id = extractAdminIdFromToken(req);
        if (admin_id.empty()) {
            auto resp = createErrorResponse("INVALID_TOKEN", "Invalid admin token");
            callback(resp);
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("INVALID_REQUEST", "Invalid JSON request");
            callback(resp);
            return;
        }
        
        // Extract fields
        std::string name = (*json)["name"].asString();
        std::string description = (*json)["description"].asString();
        std::string docker_namespace = (*json)["docker_namespace"].asString();
        std::string docker_repository = (*json)["docker_repository"].asString();
        bool is_active = (*json).get("is_active", true).asBool();
        
        // Extract categories (optional)
        std::vector<std::string> categories;
        if (json->isMember("categories") && (*json)["categories"].isArray()) {
            const auto& categoriesArray = (*json)["categories"];
            for (const auto& category : categoriesArray) {
                if (category.isString()) {
                    categories.push_back(category.asString());
                }
            }
        }
        
        // Sanitize inputs
        name = ValidationUtils::sanitizeInput(name);
        description = ValidationUtils::sanitizeInput(description);
        docker_namespace = ValidationUtils::sanitizeInput(docker_namespace);
        docker_repository = ValidationUtils::sanitizeInput(docker_repository);
        
        // Update template
        auto result = TemplateService::updateTemplate(admin_id, id, name, description, docker_namespace, docker_repository, is_active, categories);
        
        if (result.success) {
            auto resp = createSuccessResponse(result.message, templateToJson(*result.templateData));
            callback(resp);
        } else {
            auto resp = createErrorResponse("UPDATE_FAILED", result.message);
            callback(resp);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in updateTemplate: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void TemplateController::deleteTemplate(const drogon::HttpRequestPtr& req,
                                       std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                       const std::string& id) {
    try {
        // Validate admin token
        if (!validateAdminToken(req)) {
            auto resp = createErrorResponse("UNAUTHORIZED", "Admin authentication required");
            callback(resp);
            return;
        }
        
        // Extract admin ID from token
        std::string admin_id = extractAdminIdFromToken(req);
        if (admin_id.empty()) {
            auto resp = createErrorResponse("INVALID_TOKEN", "Invalid admin token");
            callback(resp);
            return;
        }
        
        // Delete template
        auto result = TemplateService::deleteTemplate(admin_id, id);
        
        if (result.success) {
            auto resp = createSuccessResponse(result.message);
            callback(resp);
        } else {
            auto resp = createErrorResponse("DELETE_FAILED", result.message);
            callback(resp);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in deleteTemplate: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void TemplateController::toggleTemplateStatus(const drogon::HttpRequestPtr& req,
                                             std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                             const std::string& id) {
    try {
        // Validate admin token
        if (!validateAdminToken(req)) {
            auto resp = createErrorResponse("UNAUTHORIZED", "Admin authentication required");
            callback(resp);
            return;
        }
        
        // Extract admin ID from token
        std::string admin_id = extractAdminIdFromToken(req);
        if (admin_id.empty()) {
            auto resp = createErrorResponse("INVALID_TOKEN", "Invalid admin token");
            callback(resp);
            return;
        }
        
        // Toggle template status
        auto result = TemplateService::toggleTemplateStatus(admin_id, id);
        
        if (result.success) {
            auto resp = createSuccessResponse(result.message, templateToJson(*result.templateData));
            callback(resp);
        } else {
            auto resp = createErrorResponse("TOGGLE_FAILED", result.message);
            callback(resp);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in toggleTemplateStatus: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void TemplateController::getActiveTemplates(const drogon::HttpRequestPtr& req, 
                                           std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get active templates (no authentication required for consumers)
        auto templates = TemplateService::getActiveTemplates();
        auto resp = createSuccessResponse("Active templates retrieved successfully", templatesToJson(templates));
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getActiveTemplates: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

// Helper methods
drogon::HttpResponsePtr TemplateController::createSuccessResponse(const std::string& message, 
                                                                 const Json::Value& data) {
    Json::Value response;
    response["success"] = true;
    response["message"] = message;
    if (!data.isNull()) {
        response["data"] = data;
    }
    
    auto resp = drogon::HttpResponse::newHttpJsonResponse(response);
    resp->setStatusCode(drogon::k200OK);
    return resp;
}

drogon::HttpResponsePtr TemplateController::createErrorResponse(const std::string& error, 
                                                               const std::string& message,
                                                               const Json::Value& details) {
    Json::Value response;
    response["success"] = false;
    response["error"] = error;
    response["message"] = message;
    if (!details.isNull()) {
        response["details"] = details;
    }
    
    auto resp = drogon::HttpResponse::newHttpJsonResponse(response);
    resp->setStatusCode(drogon::k400BadRequest);
    return resp;
}

drogon::HttpResponsePtr TemplateController::createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors) {
    Json::Value response;
    response["success"] = false;
    response["error"] = "VALIDATION_ERROR";
    response["message"] = "Validation failed";
    
    Json::Value details(Json::objectValue);
    for (const auto& error : fieldErrors) {
        details[error.first] = error.second;
    }
    response["details"] = details;
    
    auto resp = drogon::HttpResponse::newHttpJsonResponse(response);
    resp->setStatusCode(drogon::k400BadRequest);
    return resp;
}

std::string TemplateController::extractAdminIdFromToken(const drogon::HttpRequestPtr& req) {
    try {
        auto authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            return "";
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (userData && userData->user_type == "admin") {
            return userData->id;
        }
        
        return "";
        
    } catch (const std::exception& e) {
        std::cerr << "Error extracting admin ID from token: " << e.what() << std::endl;
        return "";
    }
}

bool TemplateController::validateAdminToken(const drogon::HttpRequestPtr& req) {
    try {
        auto authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            return false;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        return userData && userData->user_type == "admin";
        
    } catch (const std::exception& e) {
        std::cerr << "Error validating admin token: " << e.what() << std::endl;
        return false;
    }
}

Json::Value TemplateController::templateToJson(const Template& templateObj) {
    Json::Value json;
    json["id"] = templateObj.getId();
    json["created_by"] = templateObj.getCreatedBy();
    json["name"] = templateObj.getName();
    json["description"] = templateObj.getDescription();
    json["docker_namespace"] = templateObj.getDockerNamespace();
    json["docker_repository"] = templateObj.getDockerRepository();
    json["docker_image"] = templateObj.getDockerNamespace() + "/" + templateObj.getDockerRepository();
    json["is_active"] = templateObj.getIsActive();
    json["created_at"] = templateObj.getCreatedAt();
    json["updated_at"] = templateObj.getUpdatedAt();
    
    // Add categories array
    Json::Value categoriesArray(Json::arrayValue);
    for (const auto& category : templateObj.getCategories()) {
        categoriesArray.append(category);
    }
    json["categories"] = categoriesArray;
    
    return json;
}

Json::Value TemplateController::templatesToJson(const std::vector<Template>& templates) {
    Json::Value json(Json::arrayValue);
    for (const auto& templateObj : templates) {
        json.append(templateToJson(templateObj));
    }
    return json;
}
