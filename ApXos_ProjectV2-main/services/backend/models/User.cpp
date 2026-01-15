#include "User.h"
#include <iostream>

User::User(const DatabaseManager::UserData& data) {
    id_ = data.id;
    email_ = data.email;
    username_ = data.username;
    password_ = data.password;
    first_name_ = data.first_name;
    last_name_ = data.last_name;
    user_type_ = data.user_type;
    is_online_ = data.is_online;
    created_at_ = data.created_at;
    updated_at_ = data.updated_at;
}

bool User::save() {
    try {
        DatabaseManager::UserData userData = toUserData();
        return DatabaseManager::getInstance().createUser(userData);
    } catch (const std::exception& e) {
        std::cerr << "Failed to save user: " << e.what() << std::endl;
        return false;
    }
}

bool User::update() {
    try {
        DatabaseManager::UserData userData = toUserData();
        return DatabaseManager::getInstance().updateUser(userData);
    } catch (const std::exception& e) {
        std::cerr << "Failed to update user: " << e.what() << std::endl;
        return false;
    }
}

bool User::remove() {
    try {
        return DatabaseManager::getInstance().deleteUser(id_);
    } catch (const std::exception& e) {
        std::cerr << "Failed to remove user: " << e.what() << std::endl;
        return false;
    }
}

std::optional<User> User::findByEmail(const std::string& email) {
    try {
        auto userData = DatabaseManager::getInstance().findUserByEmail(email);
        if (userData) {
            return User(*userData);
        }
        return std::nullopt;
    } catch (const std::exception& e) {
        std::cerr << "Failed to find user by email: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::optional<User> User::findByUsername(const std::string& username) {
    try {
        auto userData = DatabaseManager::getInstance().findUserByUsername(username);
        if (userData) {
            return User(*userData);
        }
        return std::nullopt;
    } catch (const std::exception& e) {
        std::cerr << "Failed to find user by username: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::optional<User> User::findById(const std::string& id) {
    try {
        auto userData = DatabaseManager::getInstance().findUserById(id);
        if (userData) {
            return User(*userData);
        }
        return std::nullopt;
    } catch (const std::exception& e) {
        std::cerr << "Failed to find user by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

bool User::isValid() const {
    return !email_.empty() && 
           !username_.empty() && 
           !password_.empty() && 
           !first_name_.empty() && 
           !user_type_.empty();
}

std::string User::getValidationErrors() const {
    std::string errors;
    
    if (email_.empty()) {
        errors += "Email is required; ";
    }
    if (username_.empty()) {
        errors += "Username is required; ";
    }
    if (password_.empty()) {
        errors += "Password is required; ";
    }
    if (first_name_.empty()) {
        errors += "First name is required; ";
    }
    if (user_type_.empty()) {
        errors += "User type is required; ";
    }
    
    return errors;
}

DatabaseManager::UserData User::toUserData() const {
    DatabaseManager::UserData data;
    data.id = id_;
    data.email = email_;
    data.username = username_;
    data.password = password_;
    data.first_name = first_name_;
    data.last_name = last_name_;
    data.user_type = user_type_;
    data.is_online = is_online_;
    data.created_at = created_at_;
    data.updated_at = updated_at_;
    return data;
}
