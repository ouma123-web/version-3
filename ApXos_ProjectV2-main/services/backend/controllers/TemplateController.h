#pragma once

#include <drogon/HttpController.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>
#include <map>
#include "models/Template.h"

class TemplateController : public drogon::HttpController<TemplateController> {
public:
    METHOD_LIST_BEGIN
        // Admin template management endpoints
        ADD_METHOD_TO(TemplateController::createTemplate, "/api/template/create", drogon::Post);
        ADD_METHOD_TO(TemplateController::getAllTemplates, "/api/template/list", drogon::Get);
        ADD_METHOD_TO(TemplateController::getTemplateById, "/api/template/{id}", drogon::Get);
        ADD_METHOD_TO(TemplateController::updateTemplate, "/api/template/{id}", drogon::Put);
        ADD_METHOD_TO(TemplateController::deleteTemplate, "/api/template/{id}", drogon::Delete);
        ADD_METHOD_TO(TemplateController::toggleTemplateStatus, "/api/template/{id}/toggle", drogon::Post);
        
        // Consumer template endpoints (read-only)
        ADD_METHOD_TO(TemplateController::getActiveTemplates, "/api/template/active", drogon::Get);
    METHOD_LIST_END
    
    // Admin template management
    void createTemplate(const drogon::HttpRequestPtr& req, 
                       std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    void getAllTemplates(const drogon::HttpRequestPtr& req, 
                        std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    void getTemplateById(const drogon::HttpRequestPtr& req,
                        std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                        const std::string& id);
    
    void updateTemplate(const drogon::HttpRequestPtr& req,
                       std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                       const std::string& id);
    
    void deleteTemplate(const drogon::HttpRequestPtr& req,
                       std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                       const std::string& id);
    
    void toggleTemplateStatus(const drogon::HttpRequestPtr& req,
                             std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                             const std::string& id);
    
    // Consumer template access
    void getActiveTemplates(const drogon::HttpRequestPtr& req, 
                           std::function<void(const drogon::HttpResponsePtr&)>&& callback);

private:
    // Helper methods
    drogon::HttpResponsePtr createSuccessResponse(const std::string& message, 
                                                 const Json::Value& data = Json::Value());
    drogon::HttpResponsePtr createErrorResponse(const std::string& error, 
                                               const std::string& message,
                                               const Json::Value& details = Json::Value());
    drogon::HttpResponsePtr createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors);
    
    // Authentication helpers
    std::string extractAdminIdFromToken(const drogon::HttpRequestPtr& req);
    bool validateAdminToken(const drogon::HttpRequestPtr& req);
    
    // Template conversion helpers
    Json::Value templateToJson(const Template& templateObj);
    Json::Value templatesToJson(const std::vector<Template>& templates);
};
