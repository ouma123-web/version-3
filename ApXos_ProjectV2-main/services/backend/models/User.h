#pragma once

#include <string>
#include <optional>
#include "database/DatabaseManager.h"

class User {
public:
    // Constructor
    User() : is_online_(false) {}
    User(const DatabaseManager::UserData& data);
    
    // Getters
    const std::string& getId() const { return id_; }
    const std::string& getEmail() const { return email_; }
    const std::string& getUsername() const { return username_; }
    const std::string& getPassword() const { return password_; }
    const std::string& getFirstName() const { return first_name_; }
    const std::string& getLastName() const { return last_name_; }
    const std::string& getUserType() const { return user_type_; }
    bool getIsOnline() const { return is_online_; }
    const std::string& getCreatedAt() const { return created_at_; }
    const std::string& getUpdatedAt() const { return updated_at_; }
    
    // Setters
    void setEmail(const std::string& email) { email_ = email; }
    void setUsername(const std::string& username) { username_ = username; }
    void setPassword(const std::string& password) { password_ = password; }
    void setFirstName(const std::string& first_name) { first_name_ = first_name; }
    void setLastName(const std::string& last_name) { last_name_ = last_name; }
    void setUserType(const std::string& user_type) { user_type_ = user_type; }
    void setIsOnline(bool is_online) { is_online_ = is_online; }
    
    // Database operations
    bool save();
    bool update();
    bool remove();
    
    // Static factory methods
    static std::optional<User> findByEmail(const std::string& email);
    static std::optional<User> findByUsername(const std::string& username);
    static std::optional<User> findById(const std::string& id);
    
    // Validation
    bool isValid() const;
    std::string getValidationErrors() const;
    
    // Convert to DatabaseManager::UserData
    DatabaseManager::UserData toUserData() const;

private:
    std::string id_;
    std::string email_;
    std::string username_;
    std::string password_;
    std::string first_name_;
    std::string last_name_;
    std::string user_type_;
    bool is_online_;
    std::string created_at_;
    std::string updated_at_;
};
