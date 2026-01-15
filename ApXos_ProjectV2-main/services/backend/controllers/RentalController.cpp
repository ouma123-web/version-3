#include "RentalController.h"
#include "database/DatabaseManager.h"
#include "utils/ValidationUtils.h"
#include "services/JwtService.h"
#include "services/RentalService.h"
#include "controllers/WebSocketController.h"
#include <drogon/drogon.h>
#include <iostream>
#include <chrono>
#include <iomanip>
#include <sstream>

// ============================================================================
// WEB-PORTAL RENTAL MANAGEMENT METHODS (CONSUMER)
// ============================================================================

void RentalController::createRental(const drogon::HttpRequestPtr& req, 
                                   std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid JSON request"));
            return;
        }
        
        // Validate rental data
        std::map<std::string, std::string> errors;
        if (!validateRentalData(*json, errors)) {
            callback(createValidationErrorResponse(errors));
            return;
        }
        
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string userId = userData->id;
        
        // Extract fields from request
        std::string providerMachineId = (*json)["provider_machine_id"].asString();
        std::string templateId = (*json)["template_id"].asString();
        std::string dockerImage = (*json)["docker_image"].asString();
        
        // Sanitize inputs
        providerMachineId = ValidationUtils::sanitizeInput(providerMachineId);
        templateId = ValidationUtils::sanitizeInput(templateId);
        dockerImage = ValidationUtils::sanitizeInput(dockerImage);
        
        // Validate that machine exists and get provider ID
        auto machineData = DatabaseManager::getInstance().findMachineById(providerMachineId);
        if (!machineData) {
            callback(createErrorResponse("MACHINE_NOT_FOUND", "Machine not found"));
            return;
        }
        
        // Check if machine is available
        if (!machineData->is_available) {
            callback(createErrorResponse("MACHINE_UNAVAILABLE", "Machine is not available for rental"));
            return;
        }
        
        // Validate that template exists
        auto templateData = DatabaseManager::getInstance().findTemplateById(templateId);
        if (!templateData) {
            callback(createErrorResponse("TEMPLATE_NOT_FOUND", "Template not found"));
            return;
        }
        
        // Check if template is active
        if (!templateData->is_active) {
            callback(createErrorResponse("TEMPLATE_INACTIVE", "Template is not active"));
            return;
        }
        
        // Create rental data
        DatabaseManager::RentalData rentalData;
        rentalData.provider_machine_id = providerMachineId;
        rentalData.provider_id = machineData->provider_id;
        rentalData.user_id = userId;
        rentalData.template_id = templateId;
        rentalData.docker_image = dockerImage;
        
        // Create rental in database
        std::string rentalId = DatabaseManager::getInstance().createRental(rentalData);
        
        // Fetch the created rental with machine info
        auto createdRental = DatabaseManager::getInstance().findRentalById(rentalId);
        if (!createdRental) {
            callback(createErrorResponse("INTERNAL_ERROR", "Failed to retrieve created rental"));
            return;
        }
        
        // Set machine as unavailable since it's now rented
        try {
            auto machineToUpdate = DatabaseManager::getInstance().findMachineById(providerMachineId);
            if (machineToUpdate) {
                machineToUpdate->is_available = false;
                if (DatabaseManager::getInstance().updateMachine(*machineToUpdate)) {
                // Broadcast machine availability change with complete machine data
                Json::Value machineData;
                machineData["id"] = machineToUpdate->id;
                machineData["provider_id"] = machineToUpdate->provider_id;
                machineData["provider_username"] = machineToUpdate->provider_username;
                machineData["gpu"] = machineToUpdate->gpu;
                machineData["cpu_type"] = machineToUpdate->cpu_type;
                machineData["cpu_cores"] = machineToUpdate->cpu_cores;
                machineData["uptime"] = machineToUpdate->uptime;
                machineData["location_city"] = machineToUpdate->location_city;
                machineData["location_country"] = machineToUpdate->location_country;
                machineData["location_country_code"] = machineToUpdate->location_country_code;
                machineData["location_district"] = machineToUpdate->location_district;
                machineData["location_timezone"] = machineToUpdate->location_timezone;
                machineData["location_display"] = machineToUpdate->location_display;
                machineData["pricing_hourly"] = machineToUpdate->pricing_hourly;
                machineData["is_available"] = false;
                machineData["last_heartbeat"] = machineToUpdate->last_heartbeat;
                machineData["status_message"] = machineToUpdate->status_message;
                machineData["created_at"] = machineToUpdate->created_at;
                machineData["updated_at"] = createdRental->created_at; // Use rental creation time
                WebSocketController::broadcastMachineUpdated(machineData);
                }
            }
        } catch (const std::exception& e) {
            std::cerr << "Failed to update machine availability: " << e.what() << std::endl;
        }
        
        // Create response data with machine info
        Json::Value rentalResponse = rentalToJsonWithMachineInfo(*createdRental);
        
        // Broadcast rental created event via WebSocket
        try {
            WebSocketController::broadcastRentalCreated(rentalResponse);
        } catch (const std::exception& e) {
            std::cerr << "Failed to broadcast rental created event: " << e.what() << std::endl;
        }
        
        callback(createSuccessResponse("Rental created successfully", rentalResponse));
        
    } catch (const std::exception& e) {
        std::cerr << "Error creating rental: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to create rental"));
    }
}

void RentalController::getRentals(const drogon::HttpRequestPtr& req, 
                                 std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string userId = userData->id;
        
        // Get user's rentals
        auto rentals = DatabaseManager::getInstance().findRentalsByUserId(userId);
        
        // Convert to JSON
        Json::Value rentalsArray(Json::arrayValue);
        for (const auto& rental : rentals) {
            Json::Value rentalJson = rentalToJsonWithMachineInfo(rental);
            rentalsArray.append(rentalJson);
        }
        
        Json::Value responseData;
        responseData["rentals"] = rentalsArray;
        responseData["count"] = static_cast<int>(rentals.size());
        
        callback(createSuccessResponse("Rentals retrieved successfully", responseData));
        
    } catch (const std::exception& e) {
        std::cerr << "Error getting rentals: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to get rentals"));
    }
}

void RentalController::getRentalDetails(const drogon::HttpRequestPtr& req, 
                                       std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                       const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string userId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if user owns this rental
        if (rentalData->user_id != userId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to view this rental"));
            return;
        }
        
        // Convert to JSON
        Json::Value rentalJson = rentalToJson(
            rentalData->id,
            rentalData->provider_machine_id,
            rentalData->provider_id,
            rentalData->user_id,
            rentalData->template_id,
            rentalData->docker_image,
            rentalData->created_at
        );
        
        callback(createSuccessResponse("Rental details retrieved successfully", rentalJson));
        
    } catch (const std::exception& e) {
        std::cerr << "Error getting rental details: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to get rental details"));
    }
}

void RentalController::getRentalJupyterUrl(const drogon::HttpRequestPtr& req,
                                          std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                          const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string userId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if user owns this rental (consumer only)
        if (rentalData->user_id != userId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to access this rental's Jupyter Notebook"));
            return;
        }
        
        // Check if rental is active (must be started and not ended)
        if (rentalData->started_at.empty() || !rentalData->ended_at.empty()) {
            callback(createErrorResponse("RENTAL_NOT_ACTIVE", "This rental is not currently active. Jupyter Notebook is only available for active rentals."));
            return;
        }
        
        // Check if Jupyter token exists
        if (rentalData->jupyter_token.empty()) {
            callback(createErrorResponse("JUPYTER_NOT_READY", "Jupyter Notebook is not ready yet. Please wait for the container to finish setting up."));
            return;
        }
        
        // Check if FRP URL is available (required - no fallback to localhost)
        if (rentalData->frp_url.empty()) {
            callback(createErrorResponse("FRP_NOT_READY", "FRP reverse proxy is not ready yet. Please wait for the desktop agent to set up the connection. This may take a few moments after the container starts."));
            return;
        }
        
        // Return direct FRP URL with Jupyter token
        // FRP URL format stored in database:
        //   Local: http://{rental_id}.localhost:7001
        //   Production: http://{rental_id}.jupyter.apxos.com.tn:7001
        // We append /tree?token={jupyter_token} to go directly to Jupyter's file browser
        // Security: JWT validation is done above - we only return the URL if user is authorized
        std::string jupyterUrl = rentalData->frp_url + "/tree?token=" + rentalData->jupyter_token;
        
        // Return the URL
        Json::Value responseJson;
        responseJson["jupyter_url"] = jupyterUrl;
        responseJson["rental_id"] = id;
        
        callback(createSuccessResponse("Jupyter Notebook URL retrieved successfully", responseJson));
        
    } catch (const std::exception& e) {
        std::cerr << "Error getting Jupyter URL: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to get Jupyter Notebook URL"));
    }
}

void RentalController::stopRental(const drogon::HttpRequestPtr& req, 
                                 std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                 const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string userId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if user owns this rental
        if (rentalData->user_id != userId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to stop this rental"));
            return;
        }
        
        // Use RentalService to stop the rental
        bool success = RentalService::stopRental(id);
        if (!success) {
            callback(createErrorResponse("UPDATE_FAILED", "Failed to stop rental"));
            return;
        }
        
        callback(createSuccessResponse("Rental stopped successfully"));
        
    } catch (const std::exception& e) {
        std::cerr << "Error stopping rental: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to stop rental"));
    }
}

// ============================================================================
// HELPER METHODS
// ============================================================================
drogon::HttpResponsePtr RentalController::createSuccessResponse(const std::string& message, 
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

drogon::HttpResponsePtr RentalController::createErrorResponse(const std::string& error, 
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

drogon::HttpResponsePtr RentalController::createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors) {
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

bool RentalController::validateRentalData(const Json::Value& data, std::map<std::string, std::string>& errors) {
    bool isValid = true;
    
    // Validate provider_machine_id
    if (!data.isMember("provider_machine_id") || data["provider_machine_id"].isNull() || 
        data["provider_machine_id"].asString().empty()) {
        errors["provider_machine_id"] = "Provider machine ID is required";
        isValid = false;
    }
    
    // Validate template_id
    if (!data.isMember("template_id") || data["template_id"].isNull() || 
        data["template_id"].asString().empty()) {
        errors["template_id"] = "Template ID is required";
        isValid = false;
    }
    
    // Validate docker_image
    if (!data.isMember("docker_image") || data["docker_image"].isNull() || 
        data["docker_image"].asString().empty()) {
        errors["docker_image"] = "Docker image is required";
        isValid = false;
    } else {
        // Validate docker image format (namespace/repository:tag)
        std::string dockerImage = data["docker_image"].asString();
        if (dockerImage.find(':') == std::string::npos) {
            errors["docker_image"] = "Docker image must include tag (e.g., pytorch/pytorch:latest)";
            isValid = false;
        }
    }
    
    return isValid;
}

Json::Value RentalController::rentalToJson(const std::string& id, 
                                          const std::string& provider_machine_id,
                                          const std::string& provider_id,
                                          const std::string& user_id,
                                          const std::string& template_id,
                                          const std::string& docker_image,
                                          const std::string& created_at) {
    Json::Value rental;
    rental["id"] = id;
    rental["provider_machine_id"] = provider_machine_id;
    rental["provider_id"] = provider_id;
    rental["user_id"] = user_id;
    rental["template_id"] = template_id;
    rental["docker_image"] = docker_image;
    rental["created_at"] = created_at;
    return rental;
}

/**
 * Converts RentalData to JSON with complete machine and display information.
 * 
 * This function serializes a RentalData struct into a JSON response that includes:
 * - Core rental contract fields (id, provider_machine_id, etc.)
 * - Machine information from JOIN with provider_machines table
 * - Display information from JOINs with users and templates tables
 * 
 * @param rental The RentalData struct containing all rental information
 * @return Json::Value containing the complete rental information for API response
 */
Json::Value RentalController::rentalToJsonWithMachineInfo(const DatabaseManager::RentalData& rental) {
    Json::Value rentalJson;
    
        // Core rental contract fields
        rentalJson["id"] = rental.id;
        rentalJson["provider_machine_id"] = rental.provider_machine_id;
        rentalJson["provider_id"] = rental.provider_id;
        rentalJson["user_id"] = rental.user_id;
        rentalJson["template_id"] = rental.template_id;
        rentalJson["docker_image"] = rental.docker_image;
        rentalJson["created_at"] = rental.created_at;
        rentalJson["updated_at"] = rental.updated_at;
        
        // Rental lifecycle timestamps
        rentalJson["started_at"] = rental.started_at.empty() ? Json::Value::null : rental.started_at;
        rentalJson["ended_at"] = rental.ended_at.empty() ? Json::Value::null : rental.ended_at;
    
    // Machine information (from JOIN with provider_machines)
    rentalJson["gpu"] = rental.gpu;
    rentalJson["cpu_type"] = rental.cpu_type;
    rentalJson["cpu_cores"] = rental.cpu_cores;
    rentalJson["location_display"] = rental.location_display;
    rentalJson["location_city"] = rental.location_city;
    rentalJson["location_country"] = rental.location_country;
    rentalJson["pricing_hourly"] = rental.pricing_hourly;
    rentalJson["uptime"] = rental.uptime;
    rentalJson["status_message"] = rental.status_message;
    
    // Display information (from JOINs with users and templates)
    rentalJson["provider_username"] = rental.provider_username;
    rentalJson["template_name"] = rental.template_name;
    
    // Calculate rental status based on timestamps
    std::string status = calculateRentalStatus(rental.started_at, rental.ended_at);
    rentalJson["status"] = status;
    
    return rentalJson;
}

/**
 * Calculates rental status based on timestamps following business logic:
 * - PENDING: created_at set, started_at null, ended_at null
 * - ACTIVE: created_at set, started_at set, ended_at null  
 * - CANCELLED: created_at set, started_at null, ended_at set
 * - COMPLETED: created_at set, started_at set, ended_at set
 * 
 * @param started_at The timestamp when rental execution started (can be empty)
 * @param ended_at The timestamp when rental execution ended (can be empty)
 * @return std::string The calculated status: "pending", "active", "cancelled", or "completed"
 */
std::string RentalController::calculateRentalStatus(const std::string& started_at, const std::string& ended_at) {
    // If ended_at is set, check if it was cancelled or completed
    if (!ended_at.empty()) {
        if (started_at.empty()) {
            return "cancelled";  // Cancelled before starting
        } else {
            return "completed";  // Completed after starting
        }
    }
    
    // If started_at is set but ended_at is not, rental is active
    if (!started_at.empty()) {
        return "active";
    }
    
    // If neither started_at nor ended_at is set, rental is pending
    return "pending";
}

// ============================================================================
// DESKTOP-AGENT RENTAL MANAGEMENT METHODS
// ============================================================================

void RentalController::getProviderRentals(const drogon::HttpRequestPtr& req, 
                                         std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string providerId = userData->id;
        
        // Get provider's rentals
        auto rentals = DatabaseManager::getInstance().findRentalsByProviderId(providerId);
        
        // Convert to JSON
        Json::Value rentalsArray(Json::arrayValue);
        for (const auto& rental : rentals) {
            Json::Value rentalJson = rentalToJsonWithMachineInfo(rental);
            rentalsArray.append(rentalJson);
        }
        
        Json::Value responseData;
        responseData["rentals"] = rentalsArray;
        responseData["count"] = static_cast<int>(rentals.size());
        
        callback(createSuccessResponse("Provider rentals retrieved successfully", responseData));
        
    } catch (const std::exception& e) {
        std::cerr << "Error getting provider rentals: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to get provider rentals"));
    }
}

void RentalController::getProviderRentalDetails(const drogon::HttpRequestPtr& req, 
                                               std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                               const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string providerId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if provider owns this rental
        if (rentalData->provider_id != providerId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to view this rental"));
            return;
        }
        
        // Convert to JSON with complete machine info
        Json::Value rentalJson = rentalToJsonWithMachineInfo(*rentalData);
        
        callback(createSuccessResponse("Provider rental details retrieved successfully", rentalJson));
        
    } catch (const std::exception& e) {
        std::cerr << "Error getting provider rental details: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to get provider rental details"));
    }
}

void RentalController::startRentalExecution(const drogon::HttpRequestPtr& req, 
                                           std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                           const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string providerId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if provider owns this rental
        if (rentalData->provider_id != providerId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to start this rental"));
            return;
        }
        
        // Check if rental is in pending status
        if (!rentalData->started_at.empty()) {
            callback(createErrorResponse("INVALID_STATUS", "Rental is already started"));
            return;
        }
        
        if (!rentalData->ended_at.empty()) {
            callback(createErrorResponse("INVALID_STATUS", "Rental has already ended"));
            return;
        }
        
        // Update rental with started_at timestamp
        auto now = std::chrono::system_clock::now();
        auto time_t = std::chrono::system_clock::to_time_t(now);
        auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(
            now.time_since_epoch()) % 1000;
        
        std::stringstream ss;
        ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%S");
        ss << '.' << std::setfill('0') << std::setw(3) << ms.count() << 'Z';
        std::string started_at = ss.str();
        
        // Update rental in database
        if (!DatabaseManager::getInstance().updateRentalStartedAt(id, started_at)) {
            callback(createErrorResponse("INTERNAL_ERROR", "Failed to start rental"));
            return;
        }
        
        // Fetch updated rental with machine info
        auto updatedRental = DatabaseManager::getInstance().findRentalById(id);
        if (!updatedRental) {
            callback(createErrorResponse("INTERNAL_ERROR", "Failed to retrieve updated rental"));
            return;
        }
        
        // Create response data with machine info
        Json::Value rentalJson = rentalToJsonWithMachineInfo(*updatedRental);
        
        // Broadcast rental started event via WebSocket
        try {
            WebSocketController::broadcastRentalStarted(rentalJson);
        } catch (const std::exception& e) {
            std::cerr << "Failed to broadcast rental started event: " << e.what() << std::endl;
        }
        
        callback(createSuccessResponse("Rental started successfully", rentalJson));
        
    } catch (const std::exception& e) {
        std::cerr << "Error starting rental: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to start rental"));
    }
}

void RentalController::stopRentalExecution(const drogon::HttpRequestPtr& req, 
                                          std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                          const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string providerId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if provider owns this rental
        if (rentalData->provider_id != providerId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to stop this rental"));
            return;
        }
        
        // Use RentalService to stop the rental
        bool success = RentalService::stopRental(id);
        if (!success) {
            callback(createErrorResponse("UPDATE_FAILED", "Failed to stop rental"));
            return;
        }
        
        callback(createSuccessResponse("Rental stopped successfully"));
        
    } catch (const std::exception& e) {
        std::cerr << "Error stopping rental: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to stop rental"));
    }
}

void RentalController::updateRentalStatus(const drogon::HttpRequestPtr& req, 
                                         std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                         const std::string& id) {
    // TODO: Implement updateRentalStatus logic
    callback(createErrorResponse("NOT_IMPLEMENTED", "updateRentalStatus not implemented yet"));
}

void RentalController::updateRentalJupyterToken(const drogon::HttpRequestPtr& req, 
                                                std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                                const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string providerId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if provider owns this rental
        if (rentalData->provider_id != providerId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to update this rental"));
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid JSON request"));
            return;
        }
        
        // Validate jupyter_token field
        if (!json->isMember("jupyter_token") || (*json)["jupyter_token"].isNull() || 
            (*json)["jupyter_token"].asString().empty()) {
            callback(createErrorResponse("VALIDATION_ERROR", "jupyter_token is required"));
            return;
        }
        
        std::string jupyterToken = (*json)["jupyter_token"].asString();
        
        // Sanitize input
        jupyterToken = ValidationUtils::sanitizeInput(jupyterToken);
        
        // Validate token length (max 200 chars as per database schema)
        if (jupyterToken.length() > 200) {
            callback(createErrorResponse("VALIDATION_ERROR", "jupyter_token exceeds maximum length of 200 characters"));
            return;
        }
        
        // Validate token is not empty after sanitization
        if (jupyterToken.empty()) {
            callback(createErrorResponse("VALIDATION_ERROR", "jupyter_token cannot be empty"));
            return;
        }
        
        // Update rental Jupyter token in database
        if (!DatabaseManager::getInstance().updateRentalJupyterToken(id, jupyterToken)) {
            callback(createErrorResponse("INTERNAL_ERROR", "Failed to update Jupyter token"));
            return;
        }
        
        callback(createSuccessResponse("Jupyter token updated successfully"));
        
    } catch (const std::exception& e) {
        std::cerr << "Error updating Jupyter token: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to update Jupyter token"));
    }
}

void RentalController::updateRentalFrpUrl(const drogon::HttpRequestPtr& req, 
                                         std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                         const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string providerId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if provider owns this rental
        if (rentalData->provider_id != providerId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to update this rental"));
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid JSON request"));
            return;
        }
        
        // Validate frp_url field
        if (!json->isMember("frp_url") || (*json)["frp_url"].isNull() || 
            (*json)["frp_url"].asString().empty()) {
            callback(createErrorResponse("VALIDATION_ERROR", "frp_url is required"));
            return;
        }
        
        std::string frpUrl = (*json)["frp_url"].asString();
        
        // Sanitize input
        frpUrl = ValidationUtils::sanitizeInput(frpUrl);
        
        // Validate URL length (max 500 chars as per database schema)
        if (frpUrl.length() > 500) {
            callback(createErrorResponse("VALIDATION_ERROR", "frp_url exceeds maximum length of 500 characters"));
            return;
        }
        
        // Validate URL format (basic check - should start with http:// or https://)
        if (frpUrl.find("http://") != 0 && frpUrl.find("https://") != 0) {
            callback(createErrorResponse("VALIDATION_ERROR", "frp_url must start with http:// or https://"));
            return;
        }
        
        // Update FRP URL in database
        if (!DatabaseManager::getInstance().updateRentalFrpUrl(id, frpUrl)) {
            callback(createErrorResponse("INTERNAL_ERROR", "Failed to update FRP URL"));
            return;
        }
        
        callback(createSuccessResponse("FRP URL updated successfully"));
        
    } catch (const std::exception& e) {
        std::cerr << "Error updating FRP URL: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to update FRP URL"));
    }
}

void RentalController::updateRentalProgress(const drogon::HttpRequestPtr& req, 
                                            std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                            const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            callback(createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header"));
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired token"));
            return;
        }
        
        std::string providerId = userData->id;
        
        // Get rental details
        auto rentalData = DatabaseManager::getInstance().findRentalById(id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        // Check if provider owns this rental
        if (rentalData->provider_id != providerId) {
            callback(createErrorResponse("FORBIDDEN", "You don't have permission to update this rental"));
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid JSON request"));
            return;
        }
        
        // Validate required fields
        if (!json->isMember("stage") || (*json)["stage"].isNull() || 
            (*json)["stage"].asString().empty()) {
            callback(createErrorResponse("VALIDATION_ERROR", "stage is required"));
            return;
        }
        
        if (!json->isMember("message") || (*json)["message"].isNull() || 
            (*json)["message"].asString().empty()) {
            callback(createErrorResponse("VALIDATION_ERROR", "message is required"));
            return;
        }
        
        std::string stage = (*json)["stage"].asString();
        std::string message = (*json)["message"].asString();
        double progress = json->isMember("progress") && !(*json)["progress"].isNull() 
            ? (*json)["progress"].asDouble() 
            : -1.0;
        
        // Sanitize inputs
        stage = ValidationUtils::sanitizeInput(stage);
        message = ValidationUtils::sanitizeInput(message);
        
        // Create progress update message for WebSocket
        Json::Value progressData;
        progressData["rental_id"] = id;
        progressData["stage"] = stage;
        progressData["message"] = message;
        if (progress >= 0.0) {
            progressData["progress"] = progress;
        }
        progressData["timestamp"] = std::chrono::duration_cast<std::chrono::milliseconds>(
            std::chrono::system_clock::now().time_since_epoch()).count();
        
        // Broadcast progress update to the consumer (user who created the rental)
        try {
            WebSocketController::broadcastRentalProgress(rentalData->user_id, progressData);
        } catch (const std::exception& e) {
            std::cerr << "Failed to broadcast rental progress: " << e.what() << std::endl;
            // Don't fail the request if WebSocket broadcast fails
        }
        
        callback(createSuccessResponse("Progress update sent successfully"));
        
    } catch (const std::exception& e) {
        std::cerr << "Error updating rental progress: " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "Failed to update rental progress"));
    }
}
