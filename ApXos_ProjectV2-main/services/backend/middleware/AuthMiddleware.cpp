#include "AuthMiddleware.h"
#include "services/JwtService.h"
#include <drogon/drogon.h>
#include <iostream>

void AuthMiddleware::doFilter(const drogon::HttpRequestPtr& req,
                             drogon::FilterCallback&& fcb,
                             drogon::FilterChainCallback&& fccb) {
    try {
        // Extract token from Authorization header
        std::string token = extractToken(req);
        
        if (token.empty()) {
            auto resp = createUnauthorizedResponse("Missing authorization token");
            fcb(resp);
            return;
        }
        
        // Validate token
        std::string userId, userType;
        if (!validateToken(token, userId, userType)) {
            auto resp = createUnauthorizedResponse("Invalid or expired token");
            fcb(resp);
            return;
        }
        
        // Add user info to request attributes for use in controllers
        req->setParameter("user_id", userId);
        req->setParameter("user_type", userType);
        req->setParameter("jwt_token", token);
        
        // Continue to next filter/controller
        fccb();
        
    } catch (const std::exception& e) {
        std::cerr << "Auth middleware error: " << e.what() << std::endl;
        auto resp = createUnauthorizedResponse("Authentication error");
        fcb(resp);
    }
}

std::string AuthMiddleware::extractToken(const drogon::HttpRequestPtr& req) {
    // Check Authorization header
    auto authHeader = req->getHeader("Authorization");
    if (authHeader.empty()) {
        return "";
    }
    
    // Check for Bearer token format
    const std::string bearerPrefix = "Bearer ";
    if (authHeader.length() > bearerPrefix.length() && 
        authHeader.substr(0, bearerPrefix.length()) == bearerPrefix) {
        return authHeader.substr(bearerPrefix.length());
    }
    
    return "";
}

bool AuthMiddleware::validateToken(const std::string& token, std::string& userId, std::string& userType) {
    try {
        // Validate token using JWT service
        if (!JwtService::getInstance().validateToken(token)) {
            return false;
        }
        
        // Get user data from token
        auto userData = JwtService::getInstance().getUserFromToken(token);
        if (!userData) {
            return false;
        }
        
        userId = userData->id;
        userType = userData->user_type;
        
        return true;
        
    } catch (const std::exception& e) {
        std::cerr << "Token validation error: " << e.what() << std::endl;
        return false;
    }
}

drogon::HttpResponsePtr AuthMiddleware::createUnauthorizedResponse(const std::string& message) {
    Json::Value response;
    response["success"] = false;
    response["error"] = "unauthorized";
    response["message"] = message;
    
    auto resp = drogon::HttpResponse::newHttpJsonResponse(response);
    resp->setStatusCode(drogon::k401Unauthorized);
    return resp;
}
