#pragma once

#include <drogon/HttpController.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>
#include <map>

class AuthController : public drogon::HttpController<AuthController> {
public:
    METHOD_LIST_BEGIN
        // Web Portal endpoints (Consumer + Admin)
        ADD_METHOD_TO(AuthController::webRegister, "/api/auth/web/register", drogon::Post);
        ADD_METHOD_TO(AuthController::webLogin, "/api/auth/web/login", drogon::Post);
        ADD_METHOD_TO(AuthController::webLogout, "/api/auth/web/logout", drogon::Post);
        
        // Desktop Agent endpoints (Provider + Admin)
        ADD_METHOD_TO(AuthController::agentRegister, "/api/auth/agent/register", drogon::Post);
        ADD_METHOD_TO(AuthController::agentLogin, "/api/auth/agent/login", drogon::Post);
        ADD_METHOD_TO(AuthController::agentLogout, "/api/auth/agent/logout", drogon::Post);
    METHOD_LIST_END
    
    // Web Portal registration (Consumer only)
    void webRegister(const drogon::HttpRequestPtr& req, 
                    std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Web Portal login (Consumer + Admin)
    void webLogin(const drogon::HttpRequestPtr& req, 
                 std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Web Portal logout (Consumer + Admin)
    void webLogout(const drogon::HttpRequestPtr& req, 
                  std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Desktop Agent registration (Provider only)
    void agentRegister(const drogon::HttpRequestPtr& req, 
                      std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Desktop Agent login (Provider + Admin)
    void agentLogin(const drogon::HttpRequestPtr& req, 
                   std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Desktop Agent logout (Provider + Admin)
    void agentLogout(const drogon::HttpRequestPtr& req, 
                    std::function<void(const drogon::HttpResponsePtr&)>&& callback);

private:
    // Helper methods
    drogon::HttpResponsePtr createSuccessResponse(const std::string& message, 
                                                 const Json::Value& data = Json::Value());
    drogon::HttpResponsePtr createErrorResponse(const std::string& error, 
                                               const std::string& message,
                                               const Json::Value& details = Json::Value());
    drogon::HttpResponsePtr createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors);
    Json::Value createUserResponse(const std::string& id, 
                                  const std::string& username, 
                                  const std::string& email, 
                                  const std::string& user_type);
};
