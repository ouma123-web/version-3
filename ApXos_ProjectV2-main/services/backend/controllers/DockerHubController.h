#pragma once

#include <drogon/HttpController.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>

class DockerHubController : public drogon::HttpController<DockerHubController> {
public:
    METHOD_LIST_BEGIN
        // Main template endpoint - returns comprehensive template information
        ADD_METHOD_TO(DockerHubController::getTemplateInfo, "/api/templates/{namespace}/{repository}", drogon::Get);
    METHOD_LIST_END
    
    // Main template endpoint - returns comprehensive template information
    void getTemplateInfo(const drogon::HttpRequestPtr& req,
                        std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                        const std::string& namespace_,
                        const std::string& repository);

private:
    // Helper methods (following existing controller patterns)
    drogon::HttpResponsePtr createSuccessResponse(const std::string& message, 
                                                 const Json::Value& data = Json::Value());
    drogon::HttpResponsePtr createErrorResponse(const std::string& error, 
                                               const std::string& message,
                                               const Json::Value& details = Json::Value());
    
    // Validation methods
    bool isValidNamespace(const std::string& namespace_);
    bool isValidRepository(const std::string& repository);
};