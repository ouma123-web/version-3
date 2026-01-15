#pragma once

#include <string>
#include <regex>
#include <map>

class ValidationUtils {
public:
    // Email validation
    static bool validateEmail(const std::string& email);
    
    // Password validation
    static bool validatePassword(const std::string& password);
    
    // Username validation
    static bool validateUsername(const std::string& username);
    
    // Name validation (first name, last name)
    static bool validateName(const std::string& name);
    
    // Check if passwords match
    static bool passwordsMatch(const std::string& password, const std::string& confirmPassword);
    
    // Sanitize input string
    static std::string sanitizeInput(const std::string& input);
    
    // Validate registration data
    static bool validateRegistrationData(const std::string& first_name,
                                       const std::string& last_name,
                                       const std::string& username,
                                       const std::string& email,
                                       const std::string& password,
                                       const std::string& confirm_password);
    
    // Validate login data
    static bool validateLoginData(const std::string& email, const std::string& password);
    
    // Get validation error message
    static std::string getValidationErrorMessage(const std::string& field, const std::string& value);
    
    // New method for detailed validation with field-specific errors
    static std::map<std::string, std::string> validateRegistrationDataDetailed(
        const std::string& first_name,
        const std::string& last_name,
        const std::string& username,
        const std::string& email,
        const std::string& password,
        const std::string& confirm_password);
    
    // Validate user update data (password optional)
    static std::map<std::string, std::string> validateUserUpdateDataDetailed(
        const std::string& first_name,
        const std::string& last_name,
        const std::string& username,
        const std::string& email,
        const std::string& password);
    
    // UUID validation
    static bool isValidUUID(const std::string& uuid);

private:
    // Regex patterns
    static const std::regex EMAIL_REGEX;
    static const std::regex USERNAME_REGEX;
    static const std::regex NAME_REGEX;
    
    // Validation limits
    static const int MIN_PASSWORD_LENGTH;
    static const int MAX_PASSWORD_LENGTH;
    static const int MIN_USERNAME_LENGTH;
    static const int MAX_USERNAME_LENGTH;
    static const int MIN_NAME_LENGTH;
    static const int MAX_NAME_LENGTH;
};
