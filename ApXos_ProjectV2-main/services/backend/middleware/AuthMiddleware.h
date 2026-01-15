#pragma once

#include <drogon/HttpFilter.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>

class AuthMiddleware : public drogon::HttpFilter<AuthMiddleware> {
public:
    AuthMiddleware() = default;
    
    virtual void doFilter(const drogon::HttpRequestPtr& req,
                         drogon::FilterCallback&& fcb,
                         drogon::FilterChainCallback&& fccb) override;

private:
    // Extract token from Authorization header
    std::string extractToken(const drogon::HttpRequestPtr& req);
    
    // Validate token and get user info
    bool validateToken(const std::string& token, std::string& userId, std::string& userType);
    
    // Create unauthorized response
    drogon::HttpResponsePtr createUnauthorizedResponse(const std::string& message = "Unauthorized");
};
