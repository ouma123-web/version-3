#pragma once

#include <drogon/HttpController.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>
#include <optional>
#include "database/DatabaseManager.h"
#include "services/JwtService.h"

class JupyterProxyController : public drogon::HttpController<JupyterProxyController> {
public:
    METHOD_LIST_BEGIN
        // Proxy all HTTP methods to Jupyter via FRP
        ADD_METHOD_TO(JupyterProxyController::proxyRequest, 
                     "/api/jupyter-proxy/{rental_id}/{path:.*}", 
                     drogon::Get, drogon::Post, drogon::Put, drogon::Delete, 
                     drogon::Patch, drogon::Options);
    METHOD_LIST_END
    
    // Proxy request to Jupyter Notebook via FRP
    void proxyRequest(const drogon::HttpRequestPtr& req,
                     std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                     const std::string& rental_id,
                     const std::string& path);

private:
    // Helper methods
    drogon::HttpResponsePtr createErrorResponse(const std::string& error, 
                                               const std::string& message);
    
    // Extract JWT token from request
    std::string extractJwtToken(const drogon::HttpRequestPtr& req);
    
    // Validate JWT and get user data
    std::optional<JwtService::UserData> validateJwtAndGetUser(const std::string& token);
    
    // Check rental ownership
    bool checkRentalOwnership(const std::string& rental_id, const std::string& user_id);
    
    // Get FRP URL from rental
    std::string getFrpUrl(const std::string& rental_id);
    
    // Construct target URL for FRP
    std::string constructTargetUrl(const std::string& frp_url, 
                                   const std::string& path,
                                   const std::string& query);
};

