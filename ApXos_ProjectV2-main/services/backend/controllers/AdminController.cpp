#include "AdminController.h"
#include "models/User.h"
#include "services/AuthService.h"
#include "services/JwtService.h"
#include "services/RedisService.h"
#include "services/RentalService.h"
#include "utils/ValidationUtils.h"
#include "database/DatabaseManager.h"
#include "controllers/WebSocketController.h"
#include <drogon/drogon.h>
#include <iostream>
#include <chrono>
#include <iomanip>
#include <sstream>

void AdminController::getAllUsers(const drogon::HttpRequestPtr& req, 
                                 std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Get all users from database
        auto users = DatabaseManager::getInstance().getAllUsers();
        
        // Convert to JSON response with database online status (source of truth)
        Json::Value usersArray(Json::arrayValue);
        for (const auto& user : users) {
            // Database is the source of truth for online status
            bool isOnline = user.is_online;
            
            // Log for debugging
            std::cout << "User " << user.id << " (" << user.email << ") online status: " 
                      << (isOnline ? "true" : "false") << " (from database)" << std::endl;
            
            Json::Value userJson = createUserResponse(
                user.id, user.username, user.email, user.user_type,
                user.first_name, user.last_name, user.created_at, isOnline
            );
            usersArray.append(userJson);
        }
        
        auto resp = createSuccessResponse("Users retrieved successfully", usersArray);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Get all users error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::createUser(const drogon::HttpRequestPtr& req, 
                                std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("invalid_request", "Invalid JSON request");
            callback(resp);
            return;
        }
        
        // Extract fields
        std::string first_name = (*json)["first_name"].asString();
        std::string last_name = (*json)["last_name"].asString();
        std::string username = (*json)["username"].asString();
        std::string email = (*json)["email"].asString();
        std::string password = (*json)["password"].asString();
        std::string user_type = (*json)["user_type"].asString();
        
        // Sanitize inputs
        first_name = ValidationUtils::sanitizeInput(first_name);
        last_name = ValidationUtils::sanitizeInput(last_name);
        username = ValidationUtils::sanitizeInput(username);
        email = ValidationUtils::sanitizeInput(email);
        
        // Validate user type
        if (user_type != "consumer" && user_type != "admin" && user_type != "provider") {
            auto resp = createErrorResponse("validation_error", "Invalid user type. Must be 'consumer', 'admin', or 'provider'");
            callback(resp);
            return;
        }
        
        // Validate input with detailed error messages
        auto validationErrors = ValidationUtils::validateRegistrationDataDetailed(first_name, last_name, username, email, password, password);
        if (!validationErrors.empty()) {
            auto resp = createValidationErrorResponse(validationErrors);
            callback(resp);
            return;
        }
        
        // Create user object for AuthService
        User user;
        user.setEmail(email);
        user.setUsername(username);
        user.setPassword(password); // Plain text - AuthService will hash it
        user.setFirstName(first_name);
        user.setLastName(last_name);
        user.setUserType(user_type);
        
        // Use appropriate AuthService method based on user type
        bool success = false;
        std::string message = "";
        
        if (user_type == "consumer") {
            auto authResult = AuthService::registerConsumerWithResult(user);
            success = authResult.success;
            message = authResult.message;
        } else if (user_type == "provider") {
            auto authResult = AuthService::registerProviderWithResult(user);
            success = authResult.success;
            message = authResult.message;
        } else if (user_type == "admin") {
            auto authResult = AuthService::registerAdminWithResult(user);
            success = authResult.success;
            message = authResult.message;
        }
        
        if (!success) {
            // Handle specific database errors with field-specific messages
            std::map<std::string, std::string> fieldErrors;
            if (message == "Email already exists") {
                fieldErrors["email"] = "This email address is already registered";
            } else if (message == "Username already exists") {
                fieldErrors["username"] = "This username is already taken";
            } else {
                // Generic database error
                auto resp = createErrorResponse("database_error", message);
                callback(resp);
                return;
            }
            
            auto resp = createValidationErrorResponse(fieldErrors);
            callback(resp);
            return;
        }
        
        // Get the created user for response
        auto createdUser = User::findByEmail(email);
        if (!createdUser) {
            auto resp = createErrorResponse("database_error", "Failed to retrieve created user");
            callback(resp);
            return;
        }
        
        // Create success response
        Json::Value userResponse = createUserResponse(
            createdUser->getId(), 
            createdUser->getUsername(), 
            createdUser->getEmail(), 
            createdUser->getUserType(),
            createdUser->getFirstName(),
            createdUser->getLastName(),
            "", // We'll get this from database if needed
            createdUser->getIsOnline()
        );
        
        auto resp = createSuccessResponse("User created successfully", userResponse);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Create user error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

drogon::HttpResponsePtr AdminController::createSuccessResponse(const std::string& message, const Json::Value& data) {
    auto resp = drogon::HttpResponse::newHttpResponse();
    resp->setStatusCode(drogon::k200OK);
    resp->setContentTypeCode(drogon::CT_APPLICATION_JSON);
    
    Json::Value response;
    response["success"] = true;
    response["message"] = message;
    if (!data.isNull()) {
        response["data"] = data;
    }
    
    resp->setBody(response.toStyledString());
    return resp;
}

drogon::HttpResponsePtr AdminController::createErrorResponse(const std::string& error, const std::string& message) {
    auto resp = drogon::HttpResponse::newHttpResponse();
    resp->setStatusCode(drogon::k400BadRequest);
    resp->setContentTypeCode(drogon::CT_APPLICATION_JSON);
    
    Json::Value response;
    response["success"] = false;
    response["error"] = error;
    response["message"] = message;
    
    resp->setBody(response.toStyledString());
    return resp;
}

drogon::HttpResponsePtr AdminController::createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors) {
    auto resp = drogon::HttpResponse::newHttpResponse();
    resp->setStatusCode(drogon::k400BadRequest);
    resp->setContentTypeCode(drogon::CT_APPLICATION_JSON);
    
    Json::Value response;
    response["success"] = false;
    response["error"] = "validation_error";
    response["message"] = "Validation failed";
    
    Json::Value fieldErrorsJson;
    for (const auto& [field, error] : fieldErrors) {
        fieldErrorsJson[field] = error;
    }
    response["fieldErrors"] = fieldErrorsJson;
    
    resp->setBody(response.toStyledString());
    return resp;
}

Json::Value AdminController::createUserResponse(const std::string& id, const std::string& username, 
                                               const std::string& email, const std::string& userType,
                                               const std::string& firstName, const std::string& lastName,
                                               const std::string& createdAt, bool isOnline) {
    Json::Value userData;
    userData["id"] = id;
    userData["username"] = username;
    userData["email"] = email;
    userData["user_type"] = userType;
    userData["first_name"] = firstName;
    userData["last_name"] = lastName;
    userData["is_online"] = isOnline;
    if (!createdAt.empty()) {
        userData["created_at"] = createdAt;
    }
    return userData;
}

Json::Value AdminController::createMachineResponse(const DatabaseManager::MachineData& machine) {
    Json::Value machineData;
    machineData["id"] = machine.id;
    machineData["provider_id"] = machine.provider_id;
    machineData["provider_username"] = machine.provider_username;
    machineData["gpu"] = machine.gpu;
    machineData["cpu_type"] = machine.cpu_type;
    machineData["cpu_cores"] = machine.cpu_cores;
    machineData["uptime"] = machine.uptime;
    machineData["location_city"] = machine.location_city;
    machineData["location_country"] = machine.location_country;
    machineData["location_country_code"] = machine.location_country_code;
    machineData["location_district"] = machine.location_district;
    machineData["location_timezone"] = machine.location_timezone;
    machineData["location_display"] = machine.location_display;
    machineData["pricing_hourly"] = machine.pricing_hourly;
    machineData["is_available"] = machine.is_available;
    machineData["last_heartbeat"] = machine.last_heartbeat;
    machineData["status_message"] = machine.status_message;
    machineData["created_at"] = machine.created_at;
    machineData["updated_at"] = machine.updated_at;
    return machineData;
}

Json::Value AdminController::createRentalResponse(const DatabaseManager::RentalData& rental) {
    Json::Value rentalData;
    
    // Core rental contract fields
    rentalData["id"] = rental.id;
    rentalData["provider_machine_id"] = rental.provider_machine_id;
    rentalData["provider_id"] = rental.provider_id;
    rentalData["user_id"] = rental.user_id;
    rentalData["template_id"] = rental.template_id;
    rentalData["docker_image"] = rental.docker_image;
    rentalData["created_at"] = rental.created_at;
    rentalData["updated_at"] = rental.updated_at;
    
    // Rental lifecycle timestamps
    rentalData["started_at"] = rental.started_at.empty() ? Json::Value::null : rental.started_at;
    rentalData["ended_at"] = rental.ended_at.empty() ? Json::Value::null : rental.ended_at;
    
    // Machine information
    rentalData["gpu"] = rental.gpu;
    rentalData["cpu_type"] = rental.cpu_type;
    rentalData["cpu_cores"] = rental.cpu_cores;
    rentalData["location_display"] = rental.location_display;
    rentalData["location_city"] = rental.location_city;
    rentalData["location_country"] = rental.location_country;
    rentalData["pricing_hourly"] = rental.pricing_hourly;
    rentalData["uptime"] = rental.uptime;
    rentalData["status_message"] = rental.status_message;
    
    // Display information
    rentalData["provider_username"] = rental.provider_username;
    rentalData["consumer_username"] = rental.consumer_username;
    rentalData["template_name"] = rental.template_name;
    
    // Calculate status based on timestamps using RentalService
    std::string status = RentalService::calculateRentalStatus(rental.started_at, rental.ended_at);
    rentalData["status"] = status;
    
    // Calculate duration in hours
    double durationHours = 0.0;
    if (!rental.started_at.empty()) {
        try {
            // Parse started_at timestamp
            std::tm tm = {};
            std::istringstream ss(rental.started_at);
            ss >> std::get_time(&tm, "%Y-%m-%d %H:%M:%S");
            auto rentalStartTime = std::chrono::system_clock::from_time_t(std::mktime(&tm));
            
            auto endTime = rental.ended_at.empty() ? 
                std::chrono::system_clock::now() : 
                [&]() {
                    std::tm endTm = {};
                    std::istringstream endSs(rental.ended_at);
                    endSs >> std::get_time(&endTm, "%Y-%m-%d %H:%M:%S");
                    return std::chrono::system_clock::from_time_t(std::mktime(&endTm));
                }();
            
            auto duration = std::chrono::duration_cast<std::chrono::seconds>(endTime - rentalStartTime);
            durationHours = duration.count() / 3600.0;
        } catch (const std::exception& e) {
            std::cerr << "Error calculating duration: " << e.what() << std::endl;
        }
    }
    rentalData["duration_hours"] = durationHours;
    
    // Calculate total cost
    double totalCost = durationHours * rental.pricing_hourly;
    rentalData["cost"] = totalCost;
    
    return rentalData;
}

void AdminController::updateUser(const drogon::HttpRequestPtr& req, 
                                std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Use the id parameter from the path
        std::string userId = id;
        
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("invalid_request", "Invalid JSON request");
            callback(resp);
            return;
        }
        
        // Extract fields
        std::string first_name = (*json)["first_name"].asString();
        std::string last_name = (*json)["last_name"].asString();
        std::string username = (*json)["username"].asString();
        std::string email = (*json)["email"].asString();
        std::string password = (*json)["password"].asString();
        std::string user_type = (*json)["user_type"].asString();
        
        // Sanitize inputs
        first_name = ValidationUtils::sanitizeInput(first_name);
        last_name = ValidationUtils::sanitizeInput(last_name);
        username = ValidationUtils::sanitizeInput(username);
        email = ValidationUtils::sanitizeInput(email);
        
        // Validate user type
        if (user_type != "consumer" && user_type != "admin" && user_type != "provider") {
            auto resp = createErrorResponse("validation_error", "Invalid user type. Must be 'consumer', 'admin', or 'provider'");
            callback(resp);
            return;
        }
        
        // Find the user to update
        auto existingUser = User::findById(userId);
        if (!existingUser) {
            auto resp = createErrorResponse("not_found", "User not found");
            callback(resp);
            return;
        }
        
        // Validate input with detailed error messages (password optional for updates)
        auto validationErrors = ValidationUtils::validateUserUpdateDataDetailed(first_name, last_name, username, email, password);
        if (!validationErrors.empty()) {
            auto resp = createValidationErrorResponse(validationErrors);
            callback(resp);
            return;
        }
        
        // Check if email already exists (excluding current user)
        if (email != existingUser->getEmail() && AuthService::checkEmailExists(email)) {
            std::map<std::string, std::string> fieldErrors;
            fieldErrors["email"] = "This email address is already registered";
            auto resp = createValidationErrorResponse(fieldErrors);
            callback(resp);
            return;
        }
        
        // Check if username already exists (excluding current user)
        if (username != existingUser->getUsername() && AuthService::checkUsernameExists(username)) {
            std::map<std::string, std::string> fieldErrors;
            fieldErrors["username"] = "This username is already taken";
            auto resp = createValidationErrorResponse(fieldErrors);
            callback(resp);
            return;
        }
        
        // Update user object
        existingUser->setFirstName(first_name);
        existingUser->setLastName(last_name);
        existingUser->setUsername(username);
        existingUser->setEmail(email);
        existingUser->setUserType(user_type);
        
        // Update password only if provided
        if (!password.empty()) {
            std::string hashedPassword = Argon2PasswordService::getInstance().hashPassword(password);
            existingUser->setPassword(hashedPassword);
        }
        
        // Update user
        if (!existingUser->update()) {
            auto resp = createErrorResponse("database_error", "Failed to update user");
            callback(resp);
            return;
        }
        
        // Create success response
        Json::Value userResponse = createUserResponse(
            existingUser->getId(), 
            existingUser->getUsername(), 
            existingUser->getEmail(), 
            existingUser->getUserType(),
            existingUser->getFirstName(),
            existingUser->getLastName(),
            "", // We'll get this from database if needed
            existingUser->getIsOnline()
        );
        
        auto resp = createSuccessResponse("User updated successfully", userResponse);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Update user error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::deleteUser(const drogon::HttpRequestPtr& req, 
                                std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Use the id parameter from the path
        std::string userId = id;
        
        // Find the user to delete
        auto existingUser = User::findById(userId);
        if (!existingUser) {
            auto resp = createErrorResponse("not_found", "User not found");
            callback(resp);
            return;
        }
        
        // Prevent admin from deleting themselves
        if (existingUser->getId() == userData->id) {
            auto resp = createErrorResponse("forbidden", "Cannot delete your own account");
            callback(resp);
            return;
        }
        
        // Delete the user
        if (!existingUser->remove()) {
            auto resp = createErrorResponse("database_error", "Failed to delete user");
            callback(resp);
            return;
        }
        
        auto resp = createSuccessResponse("User deleted successfully");
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Delete user error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::getAllMachines(const drogon::HttpRequestPtr& req, 
                                   std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Get all machines from database with provider info
        auto machines = DatabaseManager::getInstance().getAllMachines();
        
        // Convert to JSON response
        Json::Value machinesArray(Json::arrayValue);
        for (const auto& machine : machines) {
            Json::Value machineJson = createMachineResponse(machine);
            machinesArray.append(machineJson);
        }
        
        auto resp = createSuccessResponse("Machines retrieved successfully", machinesArray);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Get all machines error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::updateMachinePricing(const drogon::HttpRequestPtr& req, 
                                         std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                         const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Parse request body
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("bad_request", "Invalid JSON in request body");
            callback(resp);
            return;
        }
        
        // Extract pricing from request
        if (!json->isMember("pricing_hourly") || !(*json)["pricing_hourly"].isNumeric()) {
            auto resp = createErrorResponse("validation_error", "pricing_hourly is required and must be a number");
            callback(resp);
            return;
        }
        
        double newPricing = (*json)["pricing_hourly"].asDouble();
        if (newPricing < 0.01) {
            auto resp = createErrorResponse("validation_error", "pricing_hourly must be at least $0.01");
            callback(resp);
            return;
        }
        
        // Find the machine
        auto existingMachine = DatabaseManager::getInstance().findMachineById(id);
        if (!existingMachine) {
            auto resp = createErrorResponse("not_found", "Machine not found");
            callback(resp);
            return;
        }
        
        // Update only the pricing
        existingMachine->pricing_hourly = newPricing;
        
        // Update the machine in database
        if (!DatabaseManager::getInstance().updateMachine(*existingMachine)) {
            auto resp = createErrorResponse("database_error", "Failed to update machine pricing");
            callback(resp);
            return;
        }
        
        // Broadcast the machine update to WebSocket clients
        Json::Value machineData;
        machineData["id"] = existingMachine->id;
        machineData["provider_id"] = existingMachine->provider_id;
        machineData["pricing_hourly"] = existingMachine->pricing_hourly;
        machineData["is_available"] = existingMachine->is_available;
        machineData["status_message"] = existingMachine->status_message;
        machineData["updated_at"] = existingMachine->updated_at;
        
        WebSocketController::broadcastMachineUpdated(machineData);
        
        auto resp = createSuccessResponse("Machine pricing updated successfully");
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Update machine pricing error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::toggleMachineAvailability(const drogon::HttpRequestPtr& req, 
                                               std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                               const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Parse request body
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("bad_request", "Invalid JSON in request body");
            callback(resp);
            return;
        }
        
        // Extract provider_id from request
        if (!json->isMember("provider_id") || !(*json)["provider_id"].isString()) {
            auto resp = createErrorResponse("validation_error", "provider_id is required and must be a string");
            callback(resp);
            return;
        }
        
        std::string providerId = (*json)["provider_id"].asString();
        
        // Find the machine
        auto existingMachine = DatabaseManager::getInstance().findMachineById(id);
        if (!existingMachine) {
            auto resp = createErrorResponse("not_found", "Machine not found");
            callback(resp);
            return;
        }
        
        // Verify the machine belongs to the specified provider
        if (existingMachine->provider_id != providerId) {
            auto resp = createErrorResponse("forbidden", "Machine does not belong to the specified provider");
            callback(resp);
            return;
        }
        
        // Toggle the availability
        existingMachine->is_available = !existingMachine->is_available;
        
        // Update status message based on new availability
        if (existingMachine->is_available) {
            existingMachine->status_message = "Available";
        } else {
            existingMachine->status_message = "Disabled by admin";
        }
        
        // Update the machine in database
        if (!DatabaseManager::getInstance().updateMachine(*existingMachine)) {
            auto resp = createErrorResponse("database_error", "Failed to toggle machine availability");
            callback(resp);
            return;
        }
        
        // Broadcast the change via WebSocket
        // Get provider username for the broadcast
        std::string providerUsername = "Unknown Provider";
        auto provider = User::findById(providerId);
        if (provider) {
            providerUsername = provider->getUsername();
        }
        
        // Create machine data for WebSocket broadcast
        Json::Value machineData;
        machineData["id"] = existingMachine->id;
        machineData["provider_id"] = existingMachine->provider_id;
        machineData["provider_username"] = providerUsername;
        machineData["gpu"] = existingMachine->gpu;
        machineData["cpu_type"] = existingMachine->cpu_type;
        machineData["cpu_cores"] = existingMachine->cpu_cores;
        machineData["uptime"] = existingMachine->uptime;
        machineData["location_city"] = existingMachine->location_city;
        machineData["location_country"] = existingMachine->location_country;
        machineData["location_country_code"] = existingMachine->location_country_code;
        machineData["location_district"] = existingMachine->location_district;
        machineData["location_timezone"] = existingMachine->location_timezone;
        machineData["location_display"] = existingMachine->location_display;
        machineData["pricing_hourly"] = existingMachine->pricing_hourly;
        machineData["is_available"] = existingMachine->is_available;
        machineData["last_heartbeat"] = existingMachine->last_heartbeat;
        machineData["status_message"] = existingMachine->status_message;
        machineData["created_at"] = existingMachine->created_at;
        machineData["updated_at"] = existingMachine->updated_at;
        
        // Broadcast the machine update
        WebSocketController::broadcastMachineUpdated(machineData);
        
        auto resp = createSuccessResponse("Machine availability toggled successfully");
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Toggle machine availability error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::deleteMachine(const drogon::HttpRequestPtr& req, 
                                  std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                  const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Use the id parameter from the path
        std::string machineId = id;
        
        // Find the machine to delete
        auto existingMachine = DatabaseManager::getInstance().findMachineById(machineId);
        if (!existingMachine) {
            auto resp = createErrorResponse("not_found", "Machine not found");
            callback(resp);
            return;
        }
        
        // Delete the machine
        if (!DatabaseManager::getInstance().unregisterMachine(machineId)) {
            auto resp = createErrorResponse("database_error", "Failed to delete machine");
            callback(resp);
            return;
        }
        
        // Broadcast machine unregistration to all WebSocket clients
        WebSocketController::broadcastMachineUnregistered(machineId);
        
        auto resp = createSuccessResponse("Machine deleted successfully");
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Delete machine error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::checkProviderOnlineStatus(const drogon::HttpRequestPtr& req, 
                                              std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                              const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Find the provider user
        auto provider = User::findById(id);
        if (!provider) {
            auto resp = createErrorResponse("not_found", "Provider not found");
            callback(resp);
            return;
        }
        
        // Check if provider is online using database (source of truth)
        bool isOnline = provider->getIsOnline();
        
        // Create response
        Json::Value responseData;
        responseData["provider_id"] = id;
        responseData["provider_username"] = provider->getUsername();
        responseData["is_online"] = isOnline;
        
        auto resp = createSuccessResponse("Provider status retrieved successfully", responseData);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Check provider online status error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::getAllRentals(const drogon::HttpRequestPtr& req, 
                                   std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        
        // Verify token and get user data
        auto userData = JwtService::getInstance().getUserFromToken(token);
        if (!userData) {
            auto resp = createErrorResponse("UNAUTHORIZED", "Invalid or expired token");
            callback(resp);
            return;
        }
        
        // Check if user is admin
        if (userData->user_type != "admin") {
            auto resp = createErrorResponse("forbidden", "Admin access required");
            callback(resp);
            return;
        }
        
        // Get all rentals from database using service
        auto rentals = RentalService::getAllRentals();
        
        // Convert to JSON response
        Json::Value rentalArray(Json::arrayValue);
        for (const auto& rental : rentals) {
            rentalArray.append(createRentalResponse(rental));
        }
        
        auto resp = createSuccessResponse("Rentals retrieved successfully", rentalArray);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Get all rentals error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}

void AdminController::stopRental(const drogon::HttpRequestPtr& req, 
                                std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                const std::string& id) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("UNAUTHORIZED", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData || userData->user_type != "admin") {
            auto resp = createErrorResponse("FORBIDDEN", "Admin access required");
            callback(resp);
            return;
        }
        
        // Use RentalService to stop the rental
        bool success = RentalService::stopRental(id);
        if (!success) {
            auto resp = createErrorResponse("UPDATE_FAILED", "Failed to stop rental");
            callback(resp);
            return;
        }
        
        auto resp = createSuccessResponse("Rental stopped successfully by admin");
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Admin stop rental error: " << e.what() << std::endl;
        auto resp = createErrorResponse("INTERNAL_ERROR", "Internal server error");
        callback(resp);
    }
}
