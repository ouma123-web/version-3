#include "AuthController.h"
#include "models/User.h"
#include "services/AuthService.h"
#include "services/JwtService.h"
#include "services/RedisService.h"
#include "utils/ValidationUtils.h"
#include "database/DatabaseManager.h"
#include "WebSocketController.h"
#include <drogon/drogon.h>
#include <iostream>
#include <random>
#include <sstream>

// Helper function to generate session ID
std::string generateSessionId() {
    std::random_device rd;
    std::mt19937 gen(rd());
    std::uniform_int_distribution<> dis(0, 15);
    
    std::stringstream ss;
    ss << "session_";
    for (int i = 0; i < 32; i++) {
        ss << std::hex << dis(gen);
    }
    return ss.str();
}

void AuthController::webRegister(const drogon::HttpRequestPtr& req, 
                                std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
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
        std::string confirm_password = (*json)["confirm_password"].asString();
        
        // Sanitize inputs
        first_name = ValidationUtils::sanitizeInput(first_name);
        last_name = ValidationUtils::sanitizeInput(last_name);
        username = ValidationUtils::sanitizeInput(username);
        email = ValidationUtils::sanitizeInput(email);
        
        // Validate input with detailed error messages
        auto validationErrors = ValidationUtils::validateRegistrationDataDetailed(first_name, last_name, username, email, password, confirm_password);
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
        user.setUserType("consumer"); // Force consumer type for web portal
        
        // Use AuthService to register consumer (handles Argon2 hashing)
        auto authResult = AuthService::registerConsumerWithResult(user);
        if (!authResult.success) {
            // Handle specific database errors with field-specific messages
            std::map<std::string, std::string> fieldErrors;
            if (authResult.message == "Email already exists") {
                fieldErrors["email"] = "This email address is already registered";
            } else if (authResult.message == "Username already exists") {
                fieldErrors["username"] = "This username is already taken";
            } else {
                // Generic database error
                auto resp = createErrorResponse("database_error", authResult.message);
                callback(resp);
                return;
            }
            
            auto resp = createValidationErrorResponse(fieldErrors);
            callback(resp);
            return;
        }
        
        // Create success response using the user from auth result
        if (authResult.user) {
            Json::Value userData = createUserResponse(authResult.user->getId(), 
                                                    authResult.user->getUsername(), 
                                                    authResult.user->getEmail(), 
                                                    authResult.user->getUserType());
            
            auto resp = createSuccessResponse("Account created successfully", userData);
            callback(resp);
        } else {
            auto resp = createErrorResponse("database_error", "Failed to retrieve created user");
            callback(resp);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Web registration error: " << e.what() << std::endl;
        auto resp = createErrorResponse("server_error", "Internal server error");
        callback(resp);
    }
}

void AuthController::webLogin(const drogon::HttpRequestPtr& req, 
                             std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("invalid_request", "Invalid JSON request");
            callback(resp);
            return;
        }
        
        // Extract fields
        std::string email = (*json)["email"].asString();
        std::string password = (*json)["password"].asString();
        
        // Sanitize inputs
        email = ValidationUtils::sanitizeInput(email);
        
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        // Get user first to check user type
        auto user = User::findByEmail(email);
        if (!user) {
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        // Try login based on user type (consumer or admin)
        std::optional<std::string> token;
        if (user->getUserType() == "consumer") {
            token = AuthService::loginConsumer(email, password);
        } else if (user->getUserType() == "admin") {
            token = AuthService::loginAdmin(email, password);
        } else {
            // User type not allowed for web portal
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        if (!token) {
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        // Set user as online in database
        user->setIsOnline(true);
        user->update();
        
        // Create Redis session for real-time tracking
        std::string sessionId = generateSessionId();
        std::string userId = user->getId();
        std::string clientType = "web";
        int sessionTtl = 1800; // 30 minutes (industry standard)
        
        if (RedisService::getInstance().setUserSession(userId, sessionId, clientType, sessionTtl)) {
            std::cout << "Redis session created for user " << userId << " (web)" << std::endl;
        } else {
            std::cerr << "Failed to create Redis session for user " << userId << std::endl;
        }
        
        // Broadcast user status change to all WebSocket clients
        WebSocketController::broadcastUserStatusChanged(userId, true);
        
        // Create success response
        Json::Value userData = createUserResponse(user->getId(), 
                                                user->getUsername(), 
                                                user->getEmail(), 
                                                user->getUserType());
        
        Json::Value responseData;
        responseData["user"] = userData;
        responseData["token"] = *token;
        responseData["session_id"] = sessionId; // Include session ID for WebSocket connection
        
        auto resp = createSuccessResponse("Login successful", responseData);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Web login error: " << e.what() << std::endl;
        auto resp = createErrorResponse("server_error", "Internal server error");
        callback(resp);
    }
}

void AuthController::webLogout(const drogon::HttpRequestPtr& req, 
                             std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("unauthorized", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            auto resp = createErrorResponse("unauthorized", "Invalid token");
            callback(resp);
            return;
        }
        
        // Set user as offline in database
        auto user = User::findById(userData->id);
        if (user) {
            user->setIsOnline(false);
            user->update();
        }
        
        // Remove Redis session
        std::string userId = userData->id;
        if (RedisService::getInstance().removeUserSession(userId)) {
            std::cout << "Redis session removed for user " << userId << " (web)" << std::endl;
        } else {
            std::cerr << "Failed to remove Redis session for user " << userId << std::endl;
        }
        
        // Broadcast user status change to all WebSocket clients
        WebSocketController::broadcastUserStatusChanged(userId, false);
        
        auto resp = createSuccessResponse("Logout successful");
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Web logout error: " << e.what() << std::endl;
        auto resp = createErrorResponse("server_error", "Internal server error");
        callback(resp);
    }
}

void AuthController::agentRegister(const drogon::HttpRequestPtr& req, 
                                  std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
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
        std::string confirm_password = (*json)["confirm_password"].asString();
        
        // Sanitize inputs
        first_name = ValidationUtils::sanitizeInput(first_name);
        last_name = ValidationUtils::sanitizeInput(last_name);
        username = ValidationUtils::sanitizeInput(username);
        email = ValidationUtils::sanitizeInput(email);
        
        // Validate input with detailed error messages
        auto validationErrors = ValidationUtils::validateRegistrationDataDetailed(first_name, last_name, username, email, password, confirm_password);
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
        user.setUserType("provider"); // Force provider type for desktop agent
        
        // Use AuthService to register provider (handles Argon2 hashing)
        auto authResult = AuthService::registerProviderWithResult(user);
        if (!authResult.success) {
            // Handle specific database errors with field-specific messages
            std::map<std::string, std::string> fieldErrors;
            if (authResult.message == "Email already exists") {
                fieldErrors["email"] = "This email address is already registered";
            } else if (authResult.message == "Username already exists") {
                fieldErrors["username"] = "This username is already taken";
            } else {
                // Generic database error
                auto resp = createErrorResponse("database_error", authResult.message);
                callback(resp);
                return;
            }
            
            auto resp = createValidationErrorResponse(fieldErrors);
            callback(resp);
            return;
        }
        
        // Create success response using the user from auth result
        if (authResult.user) {
            Json::Value userData = createUserResponse(authResult.user->getId(), 
                                                    authResult.user->getUsername(), 
                                                    authResult.user->getEmail(), 
                                                    authResult.user->getUserType());
            
            auto resp = createSuccessResponse("Account created successfully", userData);
            callback(resp);
        } else {
            auto resp = createErrorResponse("database_error", "Failed to retrieve created user");
            callback(resp);
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Agent registration error: " << e.what() << std::endl;
        auto resp = createErrorResponse("server_error", "Internal server error");
        callback(resp);
    }
}

void AuthController::agentLogin(const drogon::HttpRequestPtr& req, 
                               std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Parse JSON request
        auto json = req->getJsonObject();
        if (!json) {
            auto resp = createErrorResponse("invalid_request", "Invalid JSON request");
            callback(resp);
            return;
        }
        
        // Extract fields
        std::string email = (*json)["email"].asString();
        std::string password = (*json)["password"].asString();
        
        // Sanitize inputs
        email = ValidationUtils::sanitizeInput(email);
        
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        // Get user first to check user type
        auto user = User::findByEmail(email);
        if (!user) {
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        // Try login based on user type (provider or admin)
        std::optional<std::string> token;
        if (user->getUserType() == "provider") {
            token = AuthService::loginProvider(email, password);
        } else if (user->getUserType() == "admin") {
            token = AuthService::loginAdmin(email, password);
        } else {
            // User type not allowed for desktop agent
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        if (!token) {
            auto resp = createErrorResponse("auth_error", "Invalid username or password");
            callback(resp);
            return;
        }
        
        // Set user as online in database
        user->setIsOnline(true);
        user->update();
        
        // Create Redis session for real-time tracking
        std::string sessionId = generateSessionId();
        std::string userId = user->getId();
        std::string clientType = "desktop";
        int sessionTtl = 1800; // 30 minutes (industry standard)
        
        if (RedisService::getInstance().setUserSession(userId, sessionId, clientType, sessionTtl)) {
            std::cout << "Redis session created for user " << userId << " (desktop)" << std::endl;
        } else {
            std::cerr << "Failed to create Redis session for user " << userId << std::endl;
        }
        
        // Broadcast user status change to all WebSocket clients
        WebSocketController::broadcastUserStatusChanged(userId, true);
        
        // Create success response
        Json::Value userData = createUserResponse(user->getId(), 
                                                user->getUsername(), 
                                                user->getEmail(), 
                                                user->getUserType());
        
        Json::Value responseData;
        responseData["user"] = userData;
        responseData["token"] = *token;
        responseData["session_id"] = sessionId; // Include session ID for WebSocket connection
        
        auto resp = createSuccessResponse("Login successful", responseData);
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Agent login error: " << e.what() << std::endl;
        auto resp = createErrorResponse("server_error", "Internal server error");
        callback(resp);
    }
}

void AuthController::agentLogout(const drogon::HttpRequestPtr& req, 
                               std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
    try {
        // Get token from Authorization header
        std::string authHeader = req->getHeader("Authorization");
        if (authHeader.empty() || authHeader.substr(0, 7) != "Bearer ") {
            auto resp = createErrorResponse("unauthorized", "Missing or invalid authorization header");
            callback(resp);
            return;
        }
        
        std::string token = authHeader.substr(7);
        auto userData = JwtService::getInstance().getUserFromToken(token);
        
        if (!userData) {
            auto resp = createErrorResponse("unauthorized", "Invalid token");
            callback(resp);
            return;
        }
        
        // Set user as offline in database
        auto user = User::findById(userData->id);
        if (user) {
            user->setIsOnline(false);
            user->update();
        }
        
        // Remove Redis session
        std::string userId = userData->id;
        if (RedisService::getInstance().removeUserSession(userId)) {
            std::cout << "Redis session removed for user " << userId << " (desktop)" << std::endl;
        } else {
            std::cerr << "Failed to remove Redis session for user " << userId << std::endl;
        }
        
        // Broadcast user status change to all WebSocket clients
        WebSocketController::broadcastUserStatusChanged(userId, false);
        
        auto resp = createSuccessResponse("Logout successful");
        callback(resp);
        
    } catch (const std::exception& e) {
        std::cerr << "Agent logout error: " << e.what() << std::endl;
        auto resp = createErrorResponse("server_error", "Internal server error");
        callback(resp);
    }
}

drogon::HttpResponsePtr AuthController::createSuccessResponse(const std::string& message, 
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

drogon::HttpResponsePtr AuthController::createErrorResponse(const std::string& error, 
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

Json::Value AuthController::createUserResponse(const std::string& id, 
                                             const std::string& username, 
                                             const std::string& email, 
                                             const std::string& user_type) {
    Json::Value user;
    user["id"] = id;
    user["username"] = username;
    user["email"] = email;
    user["user_type"] = user_type;
    return user;
}

drogon::HttpResponsePtr AuthController::createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors) {
    Json::Value response;
    response["success"] = false;
    response["error"] = "validation_error";
    response["message"] = "Please correct the errors below";
    
    // Create field-specific errors object
    Json::Value fieldErrorsJson;
    for (const auto& error : fieldErrors) {
        fieldErrorsJson[error.first] = error.second;
    }
    response["fieldErrors"] = fieldErrorsJson;
    
    auto resp = drogon::HttpResponse::newHttpJsonResponse(response);
    resp->setStatusCode(drogon::k400BadRequest);
    return resp;
}
