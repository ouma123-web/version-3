#pragma once

#include <string>
#include <optional>
#include "models/User.h"
#include "services/Argon2PasswordService.h"

class AuthService {
public:
    // Consumer authentication methods
    static bool registerConsumer(const User& user);
    static std::optional<std::string> loginConsumer(const std::string& email, const std::string& password);
    
    // Provider authentication methods
    static bool registerProvider(const User& user);
    static std::optional<std::string> loginProvider(const std::string& email, const std::string& password);
    
    // Admin authentication methods
    static bool registerAdmin(const User& user);
    static std::optional<std::string> loginAdmin(const std::string& email, const std::string& password);
    
    // Shared utility methods
    static bool validateUserType(const std::string& userType);
    static bool checkEmailExists(const std::string& email);
    static bool checkUsernameExists(const std::string& username);
    
    // Authentication result structure
    struct AuthResult {
        bool success;
        std::string message;
        std::optional<std::string> token;
        std::optional<User> user;
    };
    
    // Enhanced authentication methods with detailed results
    static AuthResult registerConsumerWithResult(const User& user);
    static AuthResult loginConsumerWithResult(const std::string& email, const std::string& password);
    static AuthResult registerProviderWithResult(const User& user);
    static AuthResult loginProviderWithResult(const std::string& email, const std::string& password);
    static AuthResult registerAdminWithResult(const User& user);
    static AuthResult loginAdminWithResult(const std::string& email, const std::string& password);

private:
    // Private constructor (static class)
    AuthService() = default;
};
