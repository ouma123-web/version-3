#include "DockerHubController.h"
#include "services/DockerHubService.h"
#include <drogon/drogon.h>
#include <iostream>

void DockerHubController::getTemplateInfo(const drogon::HttpRequestPtr& req,
                                         std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                         const std::string& namespace_,
                                         const std::string& repository) {
    try {
        
        // Validate inputs
        if (!isValidNamespace(namespace_)) {
            auto resp = createErrorResponse("INVALID_NAMESPACE", 
                                          "Invalid namespace: " + namespace_);
            callback(resp);
            return;
        }
        
        if (!isValidRepository(repository)) {
            auto resp = createErrorResponse("INVALID_REPOSITORY", 
                                          "Invalid repository: " + repository);
            callback(resp);
            return;
        }
        
        // Fetch template information asynchronously
        DockerHubService::getInstance().getTemplateInfo(namespace_, repository, 
            [this, callback](std::shared_ptr<TemplateInfo> templateInfo) {
                if (!templateInfo) {
                    auto resp = createErrorResponse("FETCH_ERROR", 
                                                  "Failed to fetch template information from Docker Hub");
                    callback(resp);
                    return;
                }
                
                // Return success response with template data
                auto resp = createSuccessResponse("Template information retrieved successfully", 
                                                templateInfo->toJson());
                callback(resp);
            });
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getTemplateInfo: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

drogon::HttpResponsePtr DockerHubController::createSuccessResponse(const std::string& message, 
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

drogon::HttpResponsePtr DockerHubController::createErrorResponse(const std::string& error, 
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

bool DockerHubController::isValidNamespace(const std::string& namespace_) {
    return DockerHubService::isValidNamespace(namespace_);
}

bool DockerHubController::isValidRepository(const std::string& repository) {
    return DockerHubService::isValidRepository(repository);
}