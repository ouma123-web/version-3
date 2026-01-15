#include "JwtService.h"
#include <drogon/drogon.h>
#include <iostream>

// Default values
const std::string JwtService::DEFAULT_SECRET_KEY = "apxos_super_secret_jwt_key_2024";
const std::string JwtService::DEFAULT_ISSUER = "apxos";
const int JwtService::DEFAULT_EXPIRATION_HOURS = 24;

JwtService& JwtService::getInstance() {
    static JwtService instance;
    return instance;
}

void JwtService::initialize() {
    if (initialized_) {
        return;
    }
    
    try {
        // Load configuration from Drogon config
        auto config = drogon::app().getCustomConfig();
        
        if (config.isMember("jwt")) {
            const auto& jwtConfig = config["jwt"];
            
            if (jwtConfig.isMember("secret_key")) {
                secretKey_ = jwtConfig["secret_key"].asString();
            } else {
                secretKey_ = DEFAULT_SECRET_KEY;
            }
            
            if (jwtConfig.isMember("issuer")) {
                issuer_ = jwtConfig["issuer"].asString();
            } else {
                issuer_ = DEFAULT_ISSUER;
            }
            
            if (jwtConfig.isMember("expiration_hours")) {
                expirationHours_ = jwtConfig["expiration_hours"].asInt();
            } else {
                expirationHours_ = DEFAULT_EXPIRATION_HOURS;
            }
        } else {
            // Use default values
            secretKey_ = DEFAULT_SECRET_KEY;
            issuer_ = DEFAULT_ISSUER;
            expirationHours_ = DEFAULT_EXPIRATION_HOURS;
        }
        
        initialized_ = true;
        std::cout << "JWT Service initialized successfully" << std::endl;
        std::cout << "Issuer: " << issuer_ << std::endl;
        std::cout << "Expiration: " << expirationHours_ << " hours" << std::endl;
        
    } catch (const std::exception& e) {
        std::cerr << "JWT Service initialization failed: " << e.what() << std::endl;
        throw;
    }
}

std::string JwtService::generateToken(const std::string& userId, 
                                     const std::string& username, 
                                     const std::string& email, 
                                     const std::string& userType) {
    if (!initialized_) {
        throw std::runtime_error("JWT Service not initialized");
    }
    
    try {
        auto now = std::chrono::system_clock::now();
        auto expiration = now + std::chrono::hours(expirationHours_);
        
        auto token = jwt::create()
            .set_issuer(issuer_)
            .set_type("JWT")
            .set_issued_at(now)
            .set_expires_at(expiration)
            .set_payload_claim("user_id", jwt::claim(userId))
            .set_payload_claim("username", jwt::claim(username))
            .set_payload_claim("email", jwt::claim(email))
            .set_payload_claim("user_type", jwt::claim(userType))
            .sign(jwt::algorithm::hs256{secretKey_});
        
        return token;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to generate JWT token: " << e.what() << std::endl;
        throw;
    }
}

bool JwtService::validateToken(const std::string& token) {
    if (!initialized_) {
        return false;
    }
    
    try {
        auto decoded = jwt::decode(token);
        auto verifier = jwt::verify()
            .allow_algorithm(jwt::algorithm::hs256{secretKey_})
            .with_issuer(issuer_);
        
        verifier.verify(decoded);
        return true;
        
    } catch (const std::exception& e) {
        std::cerr << "JWT token validation failed: " << e.what() << std::endl;
        return false;
    }
}

std::optional<JwtService::UserData> JwtService::getUserFromToken(const std::string& token) {
    if (!initialized_) {
        return std::nullopt;
    }
    
    try {
        auto decoded = jwt::decode(token);
        auto verifier = jwt::verify()
            .allow_algorithm(jwt::algorithm::hs256{secretKey_})
            .with_issuer(issuer_);
        
        verifier.verify(decoded);
        
        // Extract user data from token
        UserData userData;
        userData.id = decoded.get_payload_claim("user_id").as_string();
        userData.username = decoded.get_payload_claim("username").as_string();
        userData.email = decoded.get_payload_claim("email").as_string();
        userData.user_type = decoded.get_payload_claim("user_type").as_string();
        
        return userData;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to extract user from JWT token: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::chrono::system_clock::time_point JwtService::getExpirationTime() {
    return std::chrono::system_clock::now() + std::chrono::hours(expirationHours_);
}

std::string JwtService::getSecretKey() const {
    return secretKey_;
}
