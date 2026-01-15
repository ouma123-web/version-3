#include "AuthService.h"
#include "services/JwtService.h"
#include "database/DatabaseManager.h"
#include "utils/ValidationUtils.h"
#include <iostream>

bool AuthService::registerConsumer(const User& user) {
    try {
        // Validate user type
        if (user.getUserType() != "consumer") {
            return false;
        }
        
        // Validate user data
        if (!user.isValid()) {
            return false;
        }
        
        // Check if email already exists (database handles case-insensitive checking)
        if (checkEmailExists(user.getEmail())) {
            return false;
        }
        
        // Check if username already exists
        if (checkUsernameExists(user.getUsername())) {
            return false;
        }
        
        // Hash the password using Argon2id
        std::string hashedPassword;
        try {
            hashedPassword = Argon2PasswordService::getInstance().hashPassword(user.getPassword());
        } catch (const std::exception& e) {
            std::cerr << "Argon2 hashing failed: " << e.what() << std::endl;
            return false;
        } catch (...) {
            std::cerr << "Argon2 hashing failed with unknown exception" << std::endl;
            return false;
        }
        
        // Create a non-const copy to save with hashed password
        User userCopy = user;
        userCopy.setPassword(hashedPassword);
        return userCopy.save();
        
    } catch (const std::exception& e) {
        std::cerr << "Consumer registration failed: " << e.what() << std::endl;
        return false;
    }
}

std::optional<std::string> AuthService::loginConsumer(const std::string& email, const std::string& password) {
    try {
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            return std::nullopt;
        }
        
        // Find user by email (database handles case-insensitive lookup)
        auto user = User::findByEmail(email);
        if (!user) {
            return std::nullopt;
        }
        
        // Check user type
        if (user->getUserType() != "consumer") {
            return std::nullopt;
        }
        
        // Verify password using Argon2id
        if (!Argon2PasswordService::getInstance().verifyPassword(password, user->getPassword())) {
            return std::nullopt;
        }
        
        // Generate JWT token
        return JwtService::getInstance().generateToken(
            user->getId(), 
            user->getUsername(), 
            user->getEmail(), 
            user->getUserType()
        );
        
    } catch (const std::exception& e) {
        std::cerr << "Consumer login failed: " << e.what() << std::endl;
        return std::nullopt;
    }
}

bool AuthService::registerProvider(const User& user) {
    try {
        // Validate user type
        if (user.getUserType() != "provider") {
            return false;
        }
        
        // Validate user data
        if (!user.isValid()) {
            return false;
        }
        
        // Check if email already exists (database handles case-insensitive checking)
        if (checkEmailExists(user.getEmail())) {
            return false;
        }
        
        // Check if username already exists
        if (checkUsernameExists(user.getUsername())) {
            return false;
        }
        
        // Hash the password using Argon2id
        std::string hashedPassword;
        try {
            hashedPassword = Argon2PasswordService::getInstance().hashPassword(user.getPassword());
        } catch (const std::exception& e) {
            std::cerr << "Argon2 hashing failed for provider: " << e.what() << std::endl;
            return false;
        }
        
        // Create a non-const copy to save with hashed password
        User userCopy = user;
        userCopy.setPassword(hashedPassword);
        return userCopy.save();
        
    } catch (const std::exception& e) {
        std::cerr << "Provider registration failed: " << e.what() << std::endl;
        return false;
    }
}

std::optional<std::string> AuthService::loginProvider(const std::string& email, const std::string& password) {
    try {
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            return std::nullopt;
        }
        
        // Find user by email (database handles case-insensitive lookup)
        auto user = User::findByEmail(email);
        if (!user) {
            return std::nullopt;
        }
        
        // Check user type
        if (user->getUserType() != "provider") {
            return std::nullopt;
        }
        
        // Verify password using Argon2id
        if (!Argon2PasswordService::getInstance().verifyPassword(password, user->getPassword())) {
            return std::nullopt;
        }
        
        // Generate JWT token
        return JwtService::getInstance().generateToken(
            user->getId(), 
            user->getUsername(), 
            user->getEmail(), 
            user->getUserType()
        );
        
    } catch (const std::exception& e) {
        std::cerr << "Provider login failed: " << e.what() << std::endl;
        return std::nullopt;
    }
}

bool AuthService::validateUserType(const std::string& userType) {
    return userType == "consumer" || userType == "provider" || userType == "admin";
}

bool AuthService::checkEmailExists(const std::string& email) {
    try {
        // Database handles case-insensitive email checking
        return DatabaseManager::getInstance().emailExists(email);
    } catch (const std::exception& e) {
        std::cerr << "Failed to check email existence: " << e.what() << std::endl;
        return false;
    }
}

bool AuthService::checkUsernameExists(const std::string& username) {
    try {
        return DatabaseManager::getInstance().usernameExists(username);
    } catch (const std::exception& e) {
        std::cerr << "Failed to check username existence: " << e.what() << std::endl;
        return false;
    }
}

AuthService::AuthResult AuthService::registerConsumerWithResult(const User& user) {
    AuthResult result;
    
    try {
        // Validate user type
        if (user.getUserType() != "consumer") {
            result.success = false;
            result.message = "Invalid user type for consumer registration";
            return result;
        }
        
        // Validate user data
        if (!user.isValid()) {
            result.success = false;
            result.message = "Invalid user data: " + user.getValidationErrors();
            return result;
        }
        
        // Check if email already exists
        if (checkEmailExists(user.getEmail())) {
            result.success = false;
            result.message = "Email already exists";
            return result;
        }
        
        // Check if username already exists
        if (checkUsernameExists(user.getUsername())) {
            result.success = false;
            result.message = "Username already exists";
            return result;
        }
        
        // Hash the password using Argon2id
        std::string hashedPassword = Argon2PasswordService::getInstance().hashPassword(user.getPassword());
        
        // Create a non-const copy to save with hashed password
        User userCopy = user;
        userCopy.setPassword(hashedPassword);
        if (!userCopy.save()) {
            result.success = false;
            result.message = "Failed to save user to database";
            return result;
        }
        
        // Get the created user
        auto createdUser = User::findByEmail(user.getEmail());
        if (!createdUser) {
            result.success = false;
            result.message = "Failed to retrieve created user";
            return result;
        }
        
        result.success = true;
        result.message = "Consumer registration successful";
        result.user = *createdUser;
        
    } catch (const std::exception& e) {
        result.success = false;
        result.message = "Registration failed: " + std::string(e.what());
    }
    
    return result;
}

AuthService::AuthResult AuthService::loginConsumerWithResult(const std::string& email, const std::string& password) {
    AuthResult result;
    
    try {
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            result.success = false;
            result.message = "Invalid email or password format";
            return result;
        }
        
        // Find user by email
        auto user = User::findByEmail(email);
        if (!user) {
            result.success = false;
            result.message = "Invalid credentials";
            return result;
        }
        
        // Check user type
        if (user->getUserType() != "consumer") {
            result.success = false;
            result.message = "Access denied: Consumer endpoint for consumer accounts only";
            return result;
        }
        
        // Verify password using Argon2id
        if (!Argon2PasswordService::getInstance().verifyPassword(password, user->getPassword())) {
            result.success = false;
            result.message = "Invalid credentials";
            return result;
        }
        
        // Generate JWT token
        std::string token = JwtService::getInstance().generateToken(
            user->getId(), 
            user->getUsername(), 
            user->getEmail(), 
            user->getUserType()
        );
        
        result.success = true;
        result.message = "Consumer login successful";
        result.token = token;
        result.user = *user;
        
    } catch (const std::exception& e) {
        result.success = false;
        result.message = "Login failed: " + std::string(e.what());
    }
    
    return result;
}

AuthService::AuthResult AuthService::registerProviderWithResult(const User& user) {
    AuthResult result;
    
    try {
        // Validate user type
        if (user.getUserType() != "provider") {
            result.success = false;
            result.message = "Invalid user type for provider registration";
            return result;
        }
        
        // Validate user data
        if (!user.isValid()) {
            result.success = false;
            result.message = "Invalid user data: " + user.getValidationErrors();
            return result;
        }
        
        // Check if email already exists
        if (checkEmailExists(user.getEmail())) {
            result.success = false;
            result.message = "Email already exists";
            return result;
        }
        
        // Check if username already exists
        if (checkUsernameExists(user.getUsername())) {
            result.success = false;
            result.message = "Username already exists";
            return result;
        }
        
        // Hash the password using Argon2id
        std::string hashedPassword = Argon2PasswordService::getInstance().hashPassword(user.getPassword());
        
        // Create a non-const copy to save with hashed password
        User userCopy = user;
        userCopy.setPassword(hashedPassword);
        if (!userCopy.save()) {
            result.success = false;
            result.message = "Failed to save provider to database";
            return result;
        }
        
        // Get the created user
        auto createdUser = User::findByEmail(user.getEmail());
        if (!createdUser) {
            result.success = false;
            result.message = "Failed to retrieve created provider";
            return result;
        }
        
        result.success = true;
        result.message = "Provider registration successful";
        result.user = *createdUser;
        
    } catch (const std::exception& e) {
        result.success = false;
        result.message = "Provider registration failed: " + std::string(e.what());
    }
    
    return result;
}

bool AuthService::registerAdmin(const User& user) {
    try {
        // Validate user type
        if (user.getUserType() != "admin") {
            return false;
        }
        
        // Validate user data
        if (!user.isValid()) {
            return false;
        }
        
        // Check if email already exists (database handles case-insensitive checking)
        if (checkEmailExists(user.getEmail())) {
            return false;
        }
        
        // Check if username already exists
        if (checkUsernameExists(user.getUsername())) {
            return false;
        }
        
        // Hash the password using Argon2id
        std::string hashedPassword;
        try {
            hashedPassword = Argon2PasswordService::getInstance().hashPassword(user.getPassword());
        } catch (const std::exception& e) {
            std::cerr << "Argon2 hashing failed for admin: " << e.what() << std::endl;
            return false;
        }
        
        // Create a non-const copy to save with hashed password
        User userCopy = user;
        userCopy.setPassword(hashedPassword);
        return userCopy.save();
        
    } catch (const std::exception& e) {
        std::cerr << "Admin registration failed: " << e.what() << std::endl;
        return false;
    }
}

std::optional<std::string> AuthService::loginAdmin(const std::string& email, const std::string& password) {
    try {
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            return std::nullopt;
        }
        
        // Find user by email (database handles case-insensitive lookup)
        auto user = User::findByEmail(email);
        if (!user) {
            return std::nullopt;
        }
        
        // Check user type
        if (user->getUserType() != "admin") {
            return std::nullopt;
        }
        
        // Verify password using Argon2id
        if (!Argon2PasswordService::getInstance().verifyPassword(password, user->getPassword())) {
            return std::nullopt;
        }
        
        // Generate JWT token
        return JwtService::getInstance().generateToken(
            user->getId(), 
            user->getUsername(), 
            user->getEmail(), 
            user->getUserType()
        );
        
    } catch (const std::exception& e) {
        std::cerr << "Admin login failed: " << e.what() << std::endl;
        return std::nullopt;
    }
}

AuthService::AuthResult AuthService::registerAdminWithResult(const User& user) {
    AuthResult result;
    
    try {
        // Validate user type
        if (user.getUserType() != "admin") {
            result.success = false;
            result.message = "Invalid user type for admin registration";
            return result;
        }
        
        // Validate user data
        if (!user.isValid()) {
            result.success = false;
            result.message = "Invalid user data: " + user.getValidationErrors();
            return result;
        }
        
        // Check if email already exists
        if (checkEmailExists(user.getEmail())) {
            result.success = false;
            result.message = "Email already exists";
            return result;
        }
        
        // Check if username already exists
        if (checkUsernameExists(user.getUsername())) {
            result.success = false;
            result.message = "Username already exists";
            return result;
        }
        
        // Hash the password using Argon2id
        std::string hashedPassword = Argon2PasswordService::getInstance().hashPassword(user.getPassword());
        
        // Create a non-const copy to save with hashed password
        User userCopy = user;
        userCopy.setPassword(hashedPassword);
        if (!userCopy.save()) {
            result.success = false;
            result.message = "Failed to save admin to database";
            return result;
        }
        
        // Get the created user
        auto createdUser = User::findByEmail(user.getEmail());
        if (!createdUser) {
            result.success = false;
            result.message = "Failed to retrieve created admin";
            return result;
        }
        
        result.success = true;
        result.message = "Admin registration successful";
        result.user = *createdUser;
        
    } catch (const std::exception& e) {
        result.success = false;
        result.message = "Admin registration failed: " + std::string(e.what());
    }
    
    return result;
}

AuthService::AuthResult AuthService::loginAdminWithResult(const std::string& email, const std::string& password) {
    AuthResult result;
    
    try {
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            result.success = false;
            result.message = "Invalid email or password format";
            return result;
        }
        
        // Find user by email
        auto user = User::findByEmail(email);
        if (!user) {
            result.success = false;
            result.message = "Invalid credentials";
            return result;
        }
        
        // Check user type
        if (user->getUserType() != "admin") {
            result.success = false;
            result.message = "Access denied: Admin endpoint for admin accounts only";
            return result;
        }
        
        // Verify password using Argon2id
        if (!Argon2PasswordService::getInstance().verifyPassword(password, user->getPassword())) {
            result.success = false;
            result.message = "Invalid credentials";
            return result;
        }
        
        // Generate JWT token
        std::string token = JwtService::getInstance().generateToken(
            user->getId(), 
            user->getUsername(), 
            user->getEmail(), 
            user->getUserType()
        );
        
        result.success = true;
        result.message = "Admin login successful";
        result.token = token;
        result.user = *user;
        
    } catch (const std::exception& e) {
        result.success = false;
        result.message = "Admin login failed: " + std::string(e.what());
    }
    
    return result;
}

AuthService::AuthResult AuthService::loginProviderWithResult(const std::string& email, const std::string& password) {
    AuthResult result;
    
    try {
        // Validate input
        if (!ValidationUtils::validateLoginData(email, password)) {
            result.success = false;
            result.message = "Invalid email or password format";
            return result;
        }
        
        // Find user by email
        auto user = User::findByEmail(email);
        if (!user) {
            result.success = false;
            result.message = "Invalid credentials";
            return result;
        }
        
        // Check user type
        if (user->getUserType() != "provider") {
            result.success = false;
            result.message = "Access denied: Provider endpoint for provider accounts only";
            return result;
        }
        
        // Verify password using Argon2id
        if (!Argon2PasswordService::getInstance().verifyPassword(password, user->getPassword())) {
            result.success = false;
            result.message = "Invalid credentials";
            return result;
        }
        
        // Generate JWT token
        std::string token = JwtService::getInstance().generateToken(
            user->getId(), 
            user->getUsername(), 
            user->getEmail(), 
            user->getUserType()
        );
        
        result.success = true;
        result.message = "Provider login successful";
        result.token = token;
        result.user = *user;
        
    } catch (const std::exception& e) {
        result.success = false;
        result.message = "Provider login failed: " + std::string(e.what());
    }
    
    return result;
}
