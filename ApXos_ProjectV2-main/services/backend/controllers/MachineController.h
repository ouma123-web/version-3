#pragma once

#include <drogon/HttpController.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>
#include <map>
#include "models/ProviderMachine.h"

class MachineController : public drogon::HttpController<MachineController> {
public:
    METHOD_LIST_BEGIN
        // Machine management (for desktop agent)
        ADD_METHOD_TO(MachineController::registerMachine, "/api/machine/register", drogon::Post);
        ADD_METHOD_TO(MachineController::getMachines, "/api/machine/list", drogon::Get);
        ADD_METHOD_TO(MachineController::getMachineDetails, "/api/machine/{id}", drogon::Get);
        ADD_METHOD_TO(MachineController::updateMachine, "/api/machine/{id}", drogon::Put);
        ADD_METHOD_TO(MachineController::unregisterMachine, "/api/machine/{id}", drogon::Delete);
        
        // Machine status & health
        ADD_METHOD_TO(MachineController::sendHeartbeat, "/api/machine/{id}/heartbeat", drogon::Post);
        ADD_METHOD_TO(MachineController::toggleAvailability, "/api/machine/{id}/toggle-availability", drogon::Post);
        
        // Marketplace endpoints (for web portal)
        ADD_METHOD_TO(MachineController::getAvailableMachines, "/api/machine/marketplace/list", drogon::Get);
        ADD_METHOD_TO(MachineController::getMarketplaceMachineDetails, "/api/machine/marketplace/{id}", drogon::Get);
    METHOD_LIST_END
    
    // Machine management (for desktop agent)
    void registerMachine(const drogon::HttpRequestPtr& req, 
                        std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    void getMachines(const drogon::HttpRequestPtr& req, 
                    std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    void getMachineDetails(const drogon::HttpRequestPtr& req, 
                          std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                          const std::string& id);
    
    void updateMachine(const drogon::HttpRequestPtr& req, 
                      std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                      const std::string& id);
    
    void unregisterMachine(const drogon::HttpRequestPtr& req, 
                          std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                          const std::string& id);
    
    // Machine status & health
    void sendHeartbeat(const drogon::HttpRequestPtr& req, 
                      std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                      const std::string& id);
    
    void toggleAvailability(const drogon::HttpRequestPtr& req, 
                           std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                           const std::string& id);
    
    // Marketplace (for web portal)
    void getAvailableMachines(const drogon::HttpRequestPtr& req, 
                             std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    void getMarketplaceMachineDetails(const drogon::HttpRequestPtr& req, 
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
    bool validateMachineData(const Json::Value& data, std::map<std::string, std::string>& errors);
    bool validatePricingUpdate(const Json::Value& data, std::map<std::string, std::string>& errors);
    
    // JSON conversion methods
    Json::Value machineToJson(const ProviderMachine& machine);
    Json::Value machineToMarketplaceJson(const ProviderMachine& machine, const std::string& providerUsername);
};
