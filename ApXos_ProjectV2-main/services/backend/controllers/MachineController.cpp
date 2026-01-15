#include "MachineController.h"
#include "models/ProviderMachine.h"
#include "services/MachineService.h"
#include "models/User.h"
#include "database/DatabaseManager.h"
#include "services/JwtService.h"
#include "utils/ValidationUtils.h"
#include "controllers/WebSocketController.h"
#include <drogon/drogon.h>
#include <iostream>
#include <sstream>
#include <iomanip>
#include <chrono>

void MachineController::registerMachine(const drogon::HttpRequestPtr& req, 
                                       std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid JSON in request body"));
            return;
        }
        
        // Validate machine data
        std::map<std::string, std::string> errors;
        if (!validateMachineData(*json, errors)) {
            callback(createValidationErrorResponse(errors));
            return;
        }
        
        // Extract provider ID from JWT token (for now, we'll get it from request header)
        // In a real implementation, you'd extract this from the JWT token
        std::string providerId = req->getHeader("X-Provider-ID");
        if (providerId.empty()) {
            callback(createErrorResponse("UNAUTHORIZED", "Provider ID not found in request"));
            return;
        }
        
        // Create machine object
        ProviderMachine machine;
        machine.setProviderId(providerId);
        machine.setGpu((*json)["gpu"].asString());
        machine.setCpuType((*json)["cpu_type"].asString());
        machine.setCpuCores((*json)["cpu_cores"].asInt());
        machine.setUptime((*json)["uptime"].asDouble());
        machine.setLocationCity((*json)["location_city"].asString());
        machine.setLocationCountry((*json)["location_country"].asString());
        machine.setLocationCountryCode((*json)["location_country_code"].asString());
        machine.setLocationDistrict((*json)["location_district"].asString());
        machine.setLocationTimezone((*json)["location_timezone"].asString());
        machine.setLocationDisplay((*json)["location_display"].asString());
        machine.setPricingHourly((*json)["pricing_hourly"].asDouble());
        
        // Set availability (default to true if not specified)
        if (json->isMember("is_available")) {
            machine.setIsAvailable((*json)["is_available"].asBool());
        } else {
            machine.setIsAvailable(true); // Default to available
        }
        
        // Set optional fields with defaults
        if (json->isMember("status_message")) {
            machine.setStatusMessage((*json)["status_message"].asString());
        } else {
            machine.setStatusMessage("Online");
        }
        
        // Set initial heartbeat timestamp
        auto now = std::chrono::system_clock::now();
        auto time_t = std::chrono::system_clock::to_time_t(now);
        std::stringstream ss;
        ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%SZ");
        machine.setLastHeartbeat(ss.str());
        
        // Register machine using MachineService
        if (MachineService::registerMachine(machine)) {
            Json::Value data;
            data["machine_id"] = machine.getId();
            
            // Get provider username for WebSocket broadcast
            std::string providerUsername = "Unknown Provider";
            try {
                // Get provider username from database
                auto provider = User::findById(machine.getProviderId());
                if (provider.has_value()) {
                    providerUsername = provider->getUsername();
                }
            } catch (const std::exception& e) {
                std::cerr << "Failed to get provider username: " << e.what() << std::endl;
            }
            
            // Broadcast machine registration to all WebSocket clients only if machine is available
            if (machine.getIsAvailable()) {
                Json::Value machineData = machineToMarketplaceJson(machine, providerUsername);
                WebSocketController::broadcastMachineRegistered(machineData);
            }
            
            callback(createSuccessResponse("Machine registered successfully", data));
        } else {
            callback(createErrorResponse("REGISTRATION_FAILED", "Failed to register machine"));
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in registerMachine: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

void MachineController::getMachines(const drogon::HttpRequestPtr& req, 
                                  std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Extract provider ID from JWT token (for now, we'll get it from request header)
        std::string providerId = req->getHeader("X-Provider-ID");
        if (providerId.empty()) {
            callback(createErrorResponse("UNAUTHORIZED", "Provider ID not found in request"));
            return;
        }
        
        // Get machines for this provider using MachineService
        auto machines = MachineService::getMachinesByProviderId(providerId);
        
        Json::Value machinesArray(Json::arrayValue);
        for (const auto& machine : machines) {
            machinesArray.append(machineToJson(machine));
        }
        
        Json::Value responseData;
        responseData["machines"] = machinesArray;
        responseData["count"] = static_cast<int>(machines.size());
        
        callback(createSuccessResponse("Machines retrieved successfully", responseData));
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getMachines: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

void MachineController::unregisterMachine(const drogon::HttpRequestPtr& req, 
                                        std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                        const std::string& id) {
    try {
        // Machine ID is now passed as a function parameter
        std::string machineId = id;
        
        // Extract provider ID from JWT token (for now, we'll get it from request header)
        std::string providerId = req->getHeader("X-Provider-ID");
        if (providerId.empty()) {
            callback(createErrorResponse("UNAUTHORIZED", "Provider ID not found in request"));
            return;
        }
        
        // Verify machine belongs to provider before deleting
        auto machine = MachineService::getMachineById(machineId);
        if (!machine.has_value()) {
            callback(createErrorResponse("NOT_FOUND", "Machine not found"));
            return;
        }
        
        if (machine.value().getProviderId() != providerId) {
            callback(createErrorResponse("FORBIDDEN", "Machine does not belong to this provider"));
            return;
        }
        
        // Unregister machine using MachineService
        if (MachineService::unregisterMachine(machineId)) {
            // Broadcast machine unregistration to all WebSocket clients
            WebSocketController::broadcastMachineUnregistered(machineId);
            
            callback(createSuccessResponse("Machine unregistered successfully"));
        } else {
            callback(createErrorResponse("DELETE_FAILED", "Failed to unregister machine"));
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in unregisterMachine: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

void MachineController::getAvailableMachines(const drogon::HttpRequestPtr& /* req */, 
                                            std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get all available machines for marketplace using MachineService
        auto marketplaceMachines = MachineService::getAvailableMachinesForMarketplace();
        
        Json::Value machinesArray(Json::arrayValue);
        for (const auto& marketplaceMachine : marketplaceMachines) {
            machinesArray.append(machineToMarketplaceJson(marketplaceMachine.machine, marketplaceMachine.provider_username));
        }
        
        Json::Value responseData;
        responseData["machines"] = machinesArray;
        responseData["count"] = static_cast<int>(marketplaceMachines.size());
        
        callback(createSuccessResponse("Available machines retrieved successfully", responseData));
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getAvailableMachines: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

void MachineController::getMachineDetails(const drogon::HttpRequestPtr& req, 
                                        std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                        const std::string& id) {
    try {
        // Machine ID is now passed as a function parameter
        std::string machineId = id;
        
        // Extract provider ID from request header
        std::string providerId = req->getHeader("X-Provider-ID");
        if (providerId.empty()) {
            callback(createErrorResponse("UNAUTHORIZED", "Provider ID not found in request"));
            return;
        }
        
        // Get machine from database using MachineService
        auto machine = MachineService::getMachineById(machineId);
        if (!machine.has_value()) {
            callback(createErrorResponse("NOT_FOUND", "Machine not found"));
            return;
        }
        
        // Verify machine belongs to provider
        if (machine.value().getProviderId() != providerId) {
            callback(createErrorResponse("FORBIDDEN", "Machine does not belong to this provider"));
            return;
        }
        
        // Return machine details for provider
        callback(createSuccessResponse("Machine details retrieved successfully", 
                                     machineToJson(machine.value())));
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getMachineDetails: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

void MachineController::updateMachine(const drogon::HttpRequestPtr& req, 
                                     std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                     const std::string& id) {
    try {
        // Machine ID is now passed as a function parameter
        std::string machineId = id;
        
        // Extract provider ID from request header
        std::string providerId = req->getHeader("X-Provider-ID");
        if (providerId.empty()) {
            callback(createErrorResponse("UNAUTHORIZED", "Provider ID not found in request"));
            return;
        }
        
        // Verify machine belongs to provider
        auto machine = MachineService::getMachineById(machineId);
        if (!machine.has_value()) {
            callback(createErrorResponse("NOT_FOUND", "Machine not found"));
            return;
        }
        
        if (machine.value().getProviderId() != providerId) {
            callback(createErrorResponse("FORBIDDEN", "Machine does not belong to this provider"));
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid JSON in request body"));
            return;
        }
        
        // Update machine with new data
        ProviderMachine updatedMachine = machine.value();
        
        // Update pricing
        if (json->isMember("pricing_hourly")) {
            updatedMachine.setPricingHourly((*json)["pricing_hourly"].asDouble());
        }
        
        // Update availability
        if (json->isMember("is_available")) {
            updatedMachine.setIsAvailable((*json)["is_available"].asBool());
        }
        
        // Update status message
        if (json->isMember("status_message")) {
            updatedMachine.setStatusMessage((*json)["status_message"].asString());
        }
        
        // Update uptime
        if (json->isMember("uptime")) {
            updatedMachine.setUptime((*json)["uptime"].asDouble());
        }
        
        // Update location fields (if needed)
        if (json->isMember("location_city")) {
            updatedMachine.setLocationCity((*json)["location_city"].asString());
        }
        if (json->isMember("location_country")) {
            updatedMachine.setLocationCountry((*json)["location_country"].asString());
        }
        if (json->isMember("location_country_code")) {
            updatedMachine.setLocationCountryCode((*json)["location_country_code"].asString());
        }
        if (json->isMember("location_district")) {
            updatedMachine.setLocationDistrict((*json)["location_district"].asString());
        }
        if (json->isMember("location_timezone")) {
            updatedMachine.setLocationTimezone((*json)["location_timezone"].asString());
        }
        if (json->isMember("location_display")) {
            updatedMachine.setLocationDisplay((*json)["location_display"].asString());
        }
        
        // Update machine using MachineService
        if (MachineService::updateMachine(updatedMachine)) {
            // Always broadcast machine updates to WebSocket clients
            std::string providerUsername = "Unknown Provider";
            try {
                auto provider = User::findById(updatedMachine.getProviderId());
                if (provider.has_value()) {
                    providerUsername = provider->getUsername();
                }
            } catch (const std::exception& e) {
                std::cerr << "Failed to get provider username: " << e.what() << std::endl;
            }
            
            // Broadcast machine update to WebSocket clients
            Json::Value machineData = machineToMarketplaceJson(updatedMachine, providerUsername);
            WebSocketController::broadcastMachineUpdated(machineData);
            
            callback(createSuccessResponse("Machine updated successfully", machineToJson(updatedMachine)));
        } else {
            callback(createErrorResponse("UPDATE_FAILED", "Failed to update machine"));
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in updateMachine: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

void MachineController::sendHeartbeat(const drogon::HttpRequestPtr& req, 
                                     std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                     const std::string& id) {
    try {
        // Machine ID is now passed as a function parameter
        std::string machineId = id;
        
        // Extract provider ID from request header
        std::string providerId = req->getHeader("X-Provider-ID");
        if (providerId.empty()) {
            callback(createErrorResponse("UNAUTHORIZED", "Provider ID not found in request"));
            return;
        }
        
        // Verify machine belongs to provider
        auto machine = MachineService::getMachineById(machineId);
        if (!machine.has_value()) {
            callback(createErrorResponse("NOT_FOUND", "Machine not found"));
            return;
        }
        
        if (machine.value().getProviderId() != providerId) {
            callback(createErrorResponse("FORBIDDEN", "Machine does not belong to this provider"));
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid JSON in request body"));
            return;
        }
        
        // Update machine with heartbeat data
        ProviderMachine updatedMachine = machine.value();
        
        if (json->isMember("uptime")) {
            updatedMachine.setUptime((*json)["uptime"].asDouble());
        }
        if (json->isMember("status_message")) {
            updatedMachine.setStatusMessage((*json)["status_message"].asString());
        }
        
        // Set last heartbeat timestamp
        auto now = std::chrono::system_clock::now();
        auto time_t = std::chrono::system_clock::to_time_t(now);
        std::stringstream ss;
        ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%SZ");
        updatedMachine.setLastHeartbeat(ss.str());
        
        // Update machine using MachineService
        if (MachineService::updateMachine(updatedMachine)) {
            Json::Value response;
            response["message"] = "Heartbeat received";
            response["last_heartbeat"] = updatedMachine.getLastHeartbeat();
            callback(createSuccessResponse("Heartbeat received successfully", response));
        } else {
            callback(createErrorResponse("HEARTBEAT_FAILED", "Failed to update heartbeat"));
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in sendHeartbeat: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}


void MachineController::toggleAvailability(const drogon::HttpRequestPtr& req, 
                                          std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                          const std::string& id) {
    try {
        // Machine ID is now passed as a function parameter
        std::string machineId = id;
        
        // Check if this is an admin request (with Authorization header)
        std::string authHeader = req->getHeader("Authorization");
        bool isAdminRequest = false;
        std::string providerId;
        
        if (!authHeader.empty() && authHeader.substr(0, 7) == "Bearer ") {
            // This is an admin request with JWT token
            std::string token = authHeader.substr(7);
            auto userData = JwtService::getInstance().getUserFromToken(token);
            
            if (userData && userData->user_type == "admin") {
                isAdminRequest = true;
                // For admin requests, get provider_id from request body
                auto json = req->getJsonObject();
                if (json && json->isMember("provider_id")) {
                    providerId = (*json)["provider_id"].asString();
                } else {
                    callback(createErrorResponse("UNAUTHORIZED", "Provider ID required in request body for admin requests"));
                    return;
                }
            }
        }
        
        if (!isAdminRequest) {
            // This is a provider request - extract provider ID from request header
            providerId = req->getHeader("X-Provider-ID");
            if (providerId.empty()) {
                callback(createErrorResponse("UNAUTHORIZED", "Provider ID not found in request"));
                return;
            }
        }
        
        // Verify machine belongs to provider
        auto machine = MachineService::getMachineById(machineId);
        if (!machine.has_value()) {
            callback(createErrorResponse("NOT_FOUND", "Machine not found"));
            return;
        }
        
        if (machine.value().getProviderId() != providerId) {
            callback(createErrorResponse("FORBIDDEN", "Machine does not belong to this provider"));
            return;
        }
        
        // Toggle availability
        ProviderMachine updatedMachine = machine.value();
        bool newAvailability = !updatedMachine.getIsAvailable();
        updatedMachine.setIsAvailable(newAvailability);
        
        // Set appropriate status message
        if (newAvailability) {
            updatedMachine.setStatusMessage("Online and available");
        } else {
            updatedMachine.setStatusMessage("Temporarily unavailable");
        }
        
        // Update machine using MachineService
        if (MachineService::updateMachine(updatedMachine)) {
            Json::Value response;
            response["is_available"] = newAvailability;
            response["status_message"] = updatedMachine.getStatusMessage();
            response["action"] = newAvailability ? "made_available" : "made_unavailable";
            
            // Get current timestamp
            auto now = std::chrono::system_clock::now();
            auto time_t = std::chrono::system_clock::to_time_t(now);
            std::stringstream ss;
            ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%SZ");
            response["updated_at"] = ss.str();
            
            std::string message = newAvailability ? 
                "Machine is now available in marketplace" : 
                "Machine is now unavailable in marketplace";
            
            // Broadcast availability change to WebSocket clients
            // Always send full machine data for proper updates
            std::string providerUsername = "Unknown Provider";
            try {
                auto provider = User::findById(updatedMachine.getProviderId());
                if (provider.has_value()) {
                    providerUsername = provider->getUsername();
                }
            } catch (const std::exception& e) {
                std::cerr << "Failed to get provider username: " << e.what() << std::endl;
            }
            
            Json::Value machineData = machineToMarketplaceJson(updatedMachine, providerUsername);
            WebSocketController::broadcastMachineUpdated(machineData);
            
            callback(createSuccessResponse(message, response));
        } else {
            callback(createErrorResponse("UPDATE_FAILED", "Failed to toggle availability"));
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in toggleAvailability: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

void MachineController::getMarketplaceMachineDetails(const drogon::HttpRequestPtr& req, 
                                                    std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                                    const std::string& id) {
    try {
        // Machine ID is now passed as a function parameter
        std::string machineId = id;
        
        // Get machine from database using MachineService
        auto machine = MachineService::getMachineById(machineId);
        if (!machine.has_value()) {
            callback(createErrorResponse("NOT_FOUND", "Machine not found"));
            return;
        }
        
        // Check if machine is available for marketplace
        if (!machine.value().getIsAvailable()) {
            callback(createErrorResponse("NOT_AVAILABLE", "Machine is not available for rent"));
            return;
        }
        
        // Get provider username
        auto provider = DatabaseManager::getInstance().findUserById(machine.value().getProviderId());
        std::string providerUsername = provider.has_value() ? provider.value().username : "Unknown";
        
        // Return machine details for marketplace
        callback(createSuccessResponse("Machine details retrieved successfully", 
                                     machineToMarketplaceJson(machine.value(), providerUsername)));
        
    } catch (const std::exception& e) {
        std::cerr << "Error in getMarketplaceMachineDetails: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Internal server error"));
    }
}

// Helper methods
drogon::HttpResponsePtr MachineController::createSuccessResponse(const std::string& message, 
                                                               const Json::Value& data) {
    Json::Value response;
    response["success"] = true;
    response["message"] = message;
    if (!data.isNull()) {
        response["data"] = data;
    }
    return drogon::HttpResponse::newHttpJsonResponse(response);
}

drogon::HttpResponsePtr MachineController::createErrorResponse(const std::string& error, 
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

drogon::HttpResponsePtr MachineController::createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors) {
    Json::Value response;
    response["success"] = false;
    response["error"] = "VALIDATION_ERROR";
    response["message"] = "Validation failed";
    
    Json::Value fieldErrorsJson;
    for (const auto& error : fieldErrors) {
        fieldErrorsJson[error.first] = error.second;
    }
    response["fieldErrors"] = fieldErrorsJson;
    
    auto resp = drogon::HttpResponse::newHttpJsonResponse(response);
    resp->setStatusCode(drogon::k400BadRequest);
    return resp;
}

// Validation methods
bool MachineController::validateMachineData(const Json::Value& data, std::map<std::string, std::string>& errors) {
    bool isValid = true;
    
    // Required fields validation
    if (!data.isMember("gpu") || data["gpu"].asString().empty()) {
        errors["gpu"] = "GPU is required";
        isValid = false;
    }
    
    if (!data.isMember("cpu_type") || data["cpu_type"].asString().empty()) {
        errors["cpu_type"] = "CPU type is required";
        isValid = false;
    }
    
    if (!data.isMember("cpu_cores") || !data["cpu_cores"].isInt() || data["cpu_cores"].asInt() <= 0) {
        errors["cpu_cores"] = "CPU cores must be a positive integer";
        isValid = false;
    }
    
    if (!data.isMember("uptime") || !data["uptime"].isNumeric() || 
        data["uptime"].asDouble() < 0 || data["uptime"].asDouble() > 100) {
        errors["uptime"] = "Uptime must be between 0 and 100";
        isValid = false;
    }
    
    if (!data.isMember("location_city") || data["location_city"].asString().empty()) {
        errors["location_city"] = "Location city is required";
        isValid = false;
    }
    
    if (!data.isMember("location_country") || data["location_country"].asString().empty()) {
        errors["location_country"] = "Location country is required";
        isValid = false;
    }
    
    if (!data.isMember("location_country_code") || data["location_country_code"].asString().empty()) {
        errors["location_country_code"] = "Location country code is required";
        isValid = false;
    }
    
    if (!data.isMember("location_district") || data["location_district"].asString().empty()) {
        errors["location_district"] = "Location district is required";
        isValid = false;
    }
    
    if (!data.isMember("location_display") || data["location_display"].asString().empty()) {
        errors["location_display"] = "Location display is required";
        isValid = false;
    }
    
    if (!data.isMember("pricing_hourly") || !data["pricing_hourly"].isNumeric() || 
        data["pricing_hourly"].asDouble() < 0.01) {
        errors["pricing_hourly"] = "Pricing must be at least $0.01";
        isValid = false;
    }
    
    return isValid;
}

// JSON conversion methods
Json::Value MachineController::machineToJson(const ProviderMachine& machine) {
    Json::Value json;
    json["id"] = machine.getId();
    json["provider_id"] = machine.getProviderId();
    json["gpu"] = machine.getGpu();
    json["cpu_type"] = machine.getCpuType();
    json["cpu_cores"] = machine.getCpuCores();
    json["uptime"] = machine.getUptime();
    json["location_city"] = machine.getLocationCity();
    json["location_country"] = machine.getLocationCountry();
    json["location_country_code"] = machine.getLocationCountryCode();
    json["location_district"] = machine.getLocationDistrict();
    json["location_timezone"] = machine.getLocationTimezone();
    json["location_display"] = machine.getLocationDisplay();
    json["pricing_hourly"] = machine.getPricingHourly();
    json["is_available"] = machine.getIsAvailable();
    json["last_heartbeat"] = machine.getLastHeartbeat();
    json["status_message"] = machine.getStatusMessage();
    json["created_at"] = machine.getCreatedAt();
    json["updated_at"] = machine.getUpdatedAt();
    
    return json;
}

Json::Value MachineController::machineToMarketplaceJson(const ProviderMachine& machine, const std::string& providerUsername) {
    Json::Value json;
    json["id"] = machine.getId();
    json["provider_id"] = machine.getProviderId();
    json["provider_username"] = providerUsername;
    json["gpu"] = machine.getGpu();
    json["cpu_type"] = machine.getCpuType();
    json["cpu_cores"] = machine.getCpuCores();
    json["uptime"] = machine.getUptime();
    json["location_city"] = machine.getLocationCity();
    json["location_country"] = machine.getLocationCountry();
    json["location_country_code"] = machine.getLocationCountryCode();
    json["location_district"] = machine.getLocationDistrict();
    json["location_timezone"] = machine.getLocationTimezone();
    json["location_display"] = machine.getLocationDisplay();
    json["pricing_hourly"] = machine.getPricingHourly();
    json["is_available"] = machine.getIsAvailable();
    json["last_heartbeat"] = machine.getLastHeartbeat();
    json["status_message"] = machine.getStatusMessage();
    json["created_at"] = machine.getCreatedAt();
    json["updated_at"] = machine.getUpdatedAt();
    
    return json;
}