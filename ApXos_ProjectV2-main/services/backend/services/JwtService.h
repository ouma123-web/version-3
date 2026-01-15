#pragma once

#include <string>
#include <optional>
#include <jwt-cpp/jwt.h>
#include <chrono>

class JwtService {
public:
    // Singleton pattern
    static JwtService& getInstance();
    
    // Initialize JWT service
    void initialize();
    
    // Generate JWT token for user
    std::string generateToken(const std::string& userId, 
                             const std::string& username, 
                             const std::string& email, 
                             const std::string& userType);
    
    // Validate JWT token
    bool validateToken(const std::string& token);
    
    // Get user data from token
    struct UserData {
        std::string id;
        std::string username;
        std::string email;
        std::string user_type;
    };
    std::optional<UserData> getUserFromToken(const std::string& token);
    
    // Get token expiration time
    std::chrono::system_clock::time_point getExpirationTime();
    
    // Get secret key
    std::string getSecretKey() const;

private:
    JwtService() = default;
    ~JwtService() = default;
    JwtService(const JwtService&) = delete;
    JwtService& operator=(const JwtService&) = delete;
    
    std::string secretKey_;
    std::string issuer_;
    int expirationHours_;
    bool initialized_ = false;
    
    // Default values
    static const std::string DEFAULT_SECRET_KEY;
    static const std::string DEFAULT_ISSUER;
    static const int DEFAULT_EXPIRATION_HOURS;
};
