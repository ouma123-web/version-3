#include "ValidationUtils.h"
#include <algorithm>
#include <cctype>

// Regex patterns
const std::regex ValidationUtils::EMAIL_REGEX(R"([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})");
const std::regex ValidationUtils::USERNAME_REGEX(R"([a-zA-Z0-9_]{3,100})");
const std::regex ValidationUtils::NAME_REGEX(R"([a-zA-Z\s]{1,100})");

// Validation limits
const int ValidationUtils::MIN_PASSWORD_LENGTH = 6;
const int ValidationUtils::MAX_PASSWORD_LENGTH = 255;
const int ValidationUtils::MIN_USERNAME_LENGTH = 3;
const int ValidationUtils::MAX_USERNAME_LENGTH = 100;
const int ValidationUtils::MIN_NAME_LENGTH = 1;
const int ValidationUtils::MAX_NAME_LENGTH = 100;

bool ValidationUtils::validateEmail(const std::string& email) {
    if (email.empty()) {
        return false;
    }
    
    // Check length
    if (email.length() > 255) {
        return false;
    }
    
    // Check regex pattern
    return std::regex_match(email, EMAIL_REGEX);
}

bool ValidationUtils::validatePassword(const std::string& password) {
    if (password.empty()) {
        return false;
    }
    
    // Check length
    if (password.length() < MIN_PASSWORD_LENGTH || password.length() > MAX_PASSWORD_LENGTH) {
        return false;
    }
    
    return true;
}

bool ValidationUtils::validateUsername(const std::string& username) {
    if (username.empty()) {
        return false;
    }
    
    // Check length
    if (username.length() < MIN_USERNAME_LENGTH || username.length() > MAX_USERNAME_LENGTH) {
        return false;
    }
    
    // Check regex pattern (alphanumeric and underscore only)
    return std::regex_match(username, USERNAME_REGEX);
}

bool ValidationUtils::validateName(const std::string& name) {
    if (name.empty()) {
        return false;
    }
    
    // Check length
    if (name.length() < MIN_NAME_LENGTH || name.length() > MAX_NAME_LENGTH) {
        return false;
    }
    
    // Check regex pattern (letters and spaces only)
    return std::regex_match(name, NAME_REGEX);
}

bool ValidationUtils::passwordsMatch(const std::string& password, const std::string& confirmPassword) {
    return password == confirmPassword;
}

std::string ValidationUtils::sanitizeInput(const std::string& input) {
    std::string sanitized = input;
    
    // Remove leading and trailing whitespace
    sanitized.erase(0, sanitized.find_first_not_of(" \t\n\r"));
    sanitized.erase(sanitized.find_last_not_of(" \t\n\r") + 1);
    
    return sanitized;
}

bool ValidationUtils::validateRegistrationData(const std::string& first_name,
                                             const std::string& last_name,
                                             const std::string& username,
                                             const std::string& email,
                                             const std::string& password,
                                             const std::string& confirm_password) {
    // Validate required fields
    if (!validateName(first_name)) {
        return false;
    }
    
    // Last name is optional, but if provided, must be valid
    if (!last_name.empty() && !validateName(last_name)) {
        return false;
    }
    
    if (!validateUsername(username)) {
        return false;
    }
    
    if (!validateEmail(email)) {
        return false;
    }
    
    if (!validatePassword(password)) {
        return false;
    }
    
    if (!passwordsMatch(password, confirm_password)) {
        return false;
    }
    
    return true;
}

bool ValidationUtils::validateLoginData(const std::string& email, const std::string& password) {
    return validateEmail(email) && validatePassword(password);
}

std::string ValidationUtils::getValidationErrorMessage(const std::string& field, const std::string& value) {
    if (field == "email") {
        if (value.empty()) {
            return "Email is required";
        }
        if (value.length() > 255) {
            return "Email is too long";
        }
        return "Invalid email format";
    }
    
    if (field == "password") {
        if (value.empty()) {
            return "Password is required";
        }
        if (value.length() < MIN_PASSWORD_LENGTH) {
            return "Password must be at least " + std::to_string(MIN_PASSWORD_LENGTH) + " characters";
        }
        if (value.length() > MAX_PASSWORD_LENGTH) {
            return "Password must be no more than " + std::to_string(MAX_PASSWORD_LENGTH) + " characters";
        }
        return "Invalid password";
    }
    
    if (field == "username") {
        if (value.empty()) {
            return "Username is required";
        }
        if (value.length() < MIN_USERNAME_LENGTH) {
            return "Username must be at least " + std::to_string(MIN_USERNAME_LENGTH) + " characters";
        }
        if (value.length() > MAX_USERNAME_LENGTH) {
            return "Username must be no more than " + std::to_string(MAX_USERNAME_LENGTH) + " characters";
        }
        return "Username can only contain letters, numbers, and underscores";
    }
    
    if (field == "first_name" || field == "last_name") {
        if (value.empty() && field == "first_name") {
            return "First name is required";
        }
        if (value.length() < MIN_NAME_LENGTH) {
            return "Name must be at least " + std::to_string(MIN_NAME_LENGTH) + " character";
        }
        if (value.length() > MAX_NAME_LENGTH) {
            return "Name must be no more than " + std::to_string(MAX_NAME_LENGTH) + " characters";
        }
        return "Name can only contain letters and spaces";
    }
    
    return "Invalid " + field;
}

std::map<std::string, std::string> ValidationUtils::validateRegistrationDataDetailed(
    const std::string& first_name,
    const std::string& last_name,
    const std::string& username,
    const std::string& email,
    const std::string& password,
    const std::string& confirm_password) {
    
    std::map<std::string, std::string> errors;
    
    // Validate first name
    if (first_name.empty()) {
        errors["firstName"] = "First name is required";
    } else if (first_name.length() < MIN_NAME_LENGTH) {
        errors["firstName"] = "First name must be at least " + std::to_string(MIN_NAME_LENGTH) + " character";
    } else if (first_name.length() > MAX_NAME_LENGTH) {
        errors["firstName"] = "First name must be no more than " + std::to_string(MAX_NAME_LENGTH) + " characters";
    } else if (!std::regex_match(first_name, NAME_REGEX)) {
        errors["firstName"] = "First name can only contain letters and spaces";
    }
    
    // Validate last name (optional)
    if (!last_name.empty()) {
        if (last_name.length() < MIN_NAME_LENGTH) {
            errors["lastName"] = "Last name must be at least " + std::to_string(MIN_NAME_LENGTH) + " character";
        } else if (last_name.length() > MAX_NAME_LENGTH) {
            errors["lastName"] = "Last name must be no more than " + std::to_string(MAX_NAME_LENGTH) + " characters";
        } else if (!std::regex_match(last_name, NAME_REGEX)) {
            errors["lastName"] = "Last name can only contain letters and spaces";
        }
    }
    
    // Validate username
    if (username.empty()) {
        errors["username"] = "Username is required";
    } else if (username.length() < MIN_USERNAME_LENGTH) {
        errors["username"] = "Username must be at least " + std::to_string(MIN_USERNAME_LENGTH) + " characters";
    } else if (username.length() > MAX_USERNAME_LENGTH) {
        errors["username"] = "Username must be no more than " + std::to_string(MAX_USERNAME_LENGTH) + " characters";
    } else if (!std::regex_match(username, USERNAME_REGEX)) {
        errors["username"] = "Username can only contain letters, numbers, and underscores";
    }
    
    // Validate email
    if (email.empty()) {
        errors["email"] = "Email is required";
    } else if (email.length() > 255) {
        errors["email"] = "Email is too long";
    } else if (!std::regex_match(email, EMAIL_REGEX)) {
        errors["email"] = "Please enter a valid email address";
    }
    
    // Validate password
    if (password.empty()) {
        errors["password"] = "Password is required";
    } else if (password.length() < MIN_PASSWORD_LENGTH) {
        errors["password"] = "Password must be at least " + std::to_string(MIN_PASSWORD_LENGTH) + " characters";
    } else if (password.length() > MAX_PASSWORD_LENGTH) {
        errors["password"] = "Password must be no more than " + std::to_string(MAX_PASSWORD_LENGTH) + " characters";
    }
    
    // Validate confirm password
    if (confirm_password.empty()) {
        errors["confirmPassword"] = "Please confirm your password";
    } else if (password != confirm_password) {
        errors["confirmPassword"] = "Passwords do not match";
    }
    
    return errors;
}

std::map<std::string, std::string> ValidationUtils::validateUserUpdateDataDetailed(
    const std::string& first_name,
    const std::string& last_name,
    const std::string& username,
    const std::string& email,
    const std::string& password) {
    
    std::map<std::string, std::string> errors;
    
    // Validate first name
    if (first_name.empty()) {
        errors["first_name"] = "First name is required";
    } else if (first_name.length() < MIN_NAME_LENGTH) {
        errors["first_name"] = "First name must be at least " + std::to_string(MIN_NAME_LENGTH) + " character";
    } else if (first_name.length() > MAX_NAME_LENGTH) {
        errors["first_name"] = "First name must be no more than " + std::to_string(MAX_NAME_LENGTH) + " characters";
    } else if (!std::regex_match(first_name, NAME_REGEX)) {
        errors["first_name"] = "First name can only contain letters and spaces";
    }
    
    // Validate last name
    if (last_name.empty()) {
        errors["last_name"] = "Last name is required";
    } else if (last_name.length() < MIN_NAME_LENGTH) {
        errors["last_name"] = "Last name must be at least " + std::to_string(MIN_NAME_LENGTH) + " character";
    } else if (last_name.length() > MAX_NAME_LENGTH) {
        errors["last_name"] = "Last name must be no more than " + std::to_string(MAX_NAME_LENGTH) + " characters";
    } else if (!std::regex_match(last_name, NAME_REGEX)) {
        errors["last_name"] = "Last name can only contain letters and spaces";
    }
    
    // Validate username
    if (username.empty()) {
        errors["username"] = "Username is required";
    } else if (username.length() < MIN_USERNAME_LENGTH) {
        errors["username"] = "Username must be at least " + std::to_string(MIN_USERNAME_LENGTH) + " characters";
    } else if (username.length() > MAX_USERNAME_LENGTH) {
        errors["username"] = "Username must be no more than " + std::to_string(MAX_USERNAME_LENGTH) + " characters";
    } else if (!std::regex_match(username, USERNAME_REGEX)) {
        errors["username"] = "Username can only contain letters, numbers, and underscores";
    }
    
    // Validate email
    if (email.empty()) {
        errors["email"] = "Email is required";
    } else if (email.length() > 255) {
        errors["email"] = "Email is too long";
    } else if (!std::regex_match(email, EMAIL_REGEX)) {
        errors["email"] = "Please enter a valid email address";
    }
    
    // Validate password (only if provided)
    if (!password.empty()) {
        if (password.length() < MIN_PASSWORD_LENGTH) {
            errors["password"] = "Password must be at least " + std::to_string(MIN_PASSWORD_LENGTH) + " characters";
        } else if (password.length() > MAX_PASSWORD_LENGTH) {
            errors["password"] = "Password must be no more than " + std::to_string(MAX_PASSWORD_LENGTH) + " characters";
        }
    }
    
    return errors;
}

bool ValidationUtils::isValidUUID(const std::string& uuid) {
    if (uuid.empty()) {
        return false;
    }
    
    // UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    // where x is any hexadecimal digit and y is one of 8, 9, A, or B
    std::regex uuidRegex(R"([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})");
    
    return std::regex_match(uuid, uuidRegex);
}