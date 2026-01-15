#pragma once

#include <drogon/HttpController.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>
#include <map>
#include "database/DatabaseManager.h"
#include "services/RentalService.h"

class RentalController : public drogon::HttpController<RentalController> {
public:
    METHOD_LIST_BEGIN
        // Web-portal rental management endpoints (Consumer)
        ADD_METHOD_TO(RentalController::createRental, "/api/rental/web/rentals", drogon::Post);
        ADD_METHOD_TO(RentalController::getRentals, "/api/rental/web/rentals", drogon::Get);
        ADD_METHOD_TO(RentalController::getRentalDetails, "/api/rental/web/rentals/{id}", drogon::Get);
        ADD_METHOD_TO(RentalController::getRentalJupyterUrl, "/api/rental/web/rentals/{id}/jupyter-url", drogon::Get);
        ADD_METHOD_TO(RentalController::stopRental, "/api/rental/web/rentals/{id}", drogon::Delete);
        
        // Desktop-agent rental management endpoints (Provider)
        ADD_METHOD_TO(RentalController::getProviderRentals, "/api/rental/agent/rentals", drogon::Get);
        ADD_METHOD_TO(RentalController::getProviderRentalDetails, "/api/rental/agent/rentals/{id}", drogon::Get);
        ADD_METHOD_TO(RentalController::startRentalExecution, "/api/rental/agent/rentals/{id}/start", drogon::Post);
        ADD_METHOD_TO(RentalController::stopRentalExecution, "/api/rental/agent/rentals/{id}/stop", drogon::Delete);
        ADD_METHOD_TO(RentalController::updateRentalStatus, "/api/rental/agent/rentals/{id}/status", drogon::Patch);
        ADD_METHOD_TO(RentalController::updateRentalJupyterToken, "/api/rental/agent/rentals/{id}/jupyter-token", drogon::Post);
        ADD_METHOD_TO(RentalController::updateRentalFrpUrl, "/api/rental/agent/rentals/{id}/frp-url", drogon::Post);
        ADD_METHOD_TO(RentalController::updateRentalProgress, "/api/rental/agent/rentals/{id}/progress", drogon::Post);
    METHOD_LIST_END
    
    // Create new rental contract
    void createRental(const drogon::HttpRequestPtr& req, 
                     std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Get user's rentals
    void getRentals(const drogon::HttpRequestPtr& req, 
                   std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Get specific rental details
    void getRentalDetails(const drogon::HttpRequestPtr& req,
                         std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                         const std::string& id);
    
    // Get Jupyter Notebook URL for consumer (retrieves stored token and constructs URL)
    void getRentalJupyterUrl(const drogon::HttpRequestPtr& req,
                            std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                            const std::string& id);
    
    // Stop rental (cancel pending or end active)
    void stopRental(const drogon::HttpRequestPtr& req, 
                   std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                   const std::string& id);
    
    // Desktop-agent rental management methods
    // Get provider's rentals
    void getProviderRentals(const drogon::HttpRequestPtr& req, 
                           std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Get specific rental details for provider
    void getProviderRentalDetails(const drogon::HttpRequestPtr& req, 
                                 std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                 const std::string& id);
    
    // Start rental execution (create container)
    void startRentalExecution(const drogon::HttpRequestPtr& req, 
                             std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                             const std::string& id);
    
    // Stop rental execution (stop container)
    void stopRentalExecution(const drogon::HttpRequestPtr& req, 
                            std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                            const std::string& id);
    
    // Update rental status
    void updateRentalStatus(const drogon::HttpRequestPtr& req, 
                           std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                           const std::string& id);
    
    // Update rental Jupyter token (called by desktop-agent after container setup)
    void updateRentalJupyterToken(const drogon::HttpRequestPtr& req, 
                                  std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                  const std::string& id);
    
    // Update rental FRP URL (called by desktop-agent after FRP client starts)
    void updateRentalFrpUrl(const drogon::HttpRequestPtr& req, 
                            std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                            const std::string& id);
    
    // Update rental container setup progress (called by desktop-agent during container setup)
    void updateRentalProgress(const drogon::HttpRequestPtr& req, 
                              std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                              const std::string& id);

private:
    // Helper methods
    drogon::HttpResponsePtr createSuccessResponse(const std::string& message, 
                                                 const Json::Value& data = Json::Value());
    drogon::HttpResponsePtr createErrorResponse(const std::string& error, 
                                               const std::string& message,
                                               const Json::Value& details = Json::Value());
    drogon::HttpResponsePtr createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors);
    
    // Validation methods
    bool validateRentalData(const Json::Value& data, std::map<std::string, std::string>& errors);
    
    // JSON conversion methods
    Json::Value rentalToJson(const std::string& id, 
                            const std::string& provider_machine_id,
                            const std::string& provider_id,
                            const std::string& user_id,
                            const std::string& template_id,
                            const std::string& docker_image,
                            const std::string& created_at);
    
    Json::Value rentalToJsonWithMachineInfo(const DatabaseManager::RentalData& rental);
    
    // Status calculation methods
    std::string calculateRentalStatus(const std::string& started_at, const std::string& ended_at);
};
