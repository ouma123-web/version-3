#include "DatabaseManager.h"
#include <drogon/drogon.h>
#include <iostream>
#include <optional>
#include <json/json.h>

DatabaseManager& DatabaseManager::getInstance() {
    static DatabaseManager instance;
    return instance;
}

void DatabaseManager::initialize() {
    if (initialized_) {
        return;
    }
    
    try {
        std::cout << "Attempting to get database client from Drogon..." << std::endl;
        
        // Initialize database client programmatically as per Drogon best practices
        std::cout << "Initializing database client programmatically..." << std::endl;
        std::string connInfo = "host=postgres port=5432 dbname=apxos_db user=postgres password=admin";
        dbClient_ = drogon::orm::DbClient::newPgClient(connInfo, 1);
        std::cout << "Database client initialized: " << (dbClient_ ? "valid" : "null") << std::endl;
        
        if (!dbClient_) {
            throw std::runtime_error("Failed to get database client - check config.json");
        }
        
        initialized_ = true;
        std::cout << "Database connection initialized successfully" << std::endl;
        
    } catch (const std::exception& e) {
        std::cerr << "Database initialization failed: " << e.what() << std::endl;
        throw;
    }
}

drogon::orm::DbClientPtr DatabaseManager::getClient() {
    if (!initialized_) {
        throw std::runtime_error("Database not initialized");
    }
    return dbClient_;
}

bool DatabaseManager::testConnection() {
    try {
        if (!dbClient_) {
            std::cerr << "Database client is null" << std::endl;
            return false;
        }
        
        // For testing purposes, just check if client is valid
        // The actual connection will be tested when needed
        std::cout << "Database client is valid, skipping connection test for now" << std::endl;
        return true;
        
    } catch (const std::exception& e) {
        std::cerr << "Database connection test failed: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::createUser(const UserData& user) {
    try {
        auto trans = dbClient_->newTransaction();
        
        auto result = trans->execSqlSync(
            "INSERT INTO users (email, username, password, first_name, last_name, user_type, is_online) "
            "VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id",
            user.email, user.username, user.password, user.first_name, user.last_name, user.user_type, user.is_online
        );
        
        return !result.empty();
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to create user: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::updateUser(const UserData& user) {
    try {
        auto trans = dbClient_->newTransaction();
        
        auto result = trans->execSqlSync(
            "UPDATE users SET email = $1, username = $2, password = $3, first_name = $4, last_name = $5, user_type = $6, is_online = $7, updated_at = CURRENT_TIMESTAMP "
            "WHERE id = $8",
            user.email, user.username, user.password, user.first_name, user.last_name, user.user_type, user.is_online, user.id
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update user: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::deleteUser(const std::string& userId) {
    try {
        auto trans = dbClient_->newTransaction();
        
        auto result = trans->execSqlSync(
            "DELETE FROM users WHERE id = $1",
            userId
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to delete user: " << e.what() << std::endl;
        return false;
    }
}

std::optional<DatabaseManager::UserData> DatabaseManager::findUserByEmail(const std::string& email) {
    try {
        // Database trigger automatically normalizes emails to lowercase
        auto result = dbClient_->execSqlSync(
            "SELECT id, email, username, password, first_name, last_name, user_type, is_online, created_at, updated_at "
            "FROM users WHERE LOWER(email) = LOWER($1)",
            email
        );
        
        if (result.empty()) {
            return std::nullopt;
        }
        
        const auto& row = result[0];
        UserData user;
        user.id = row["id"].as<std::string>();
        user.email = row["email"].as<std::string>();
        user.username = row["username"].as<std::string>();
        user.password = row["password"].as<std::string>();
        user.first_name = row["first_name"].as<std::string>();
        user.last_name = row["last_name"].isNull() ? "" : row["last_name"].as<std::string>();
        user.user_type = row["user_type"].as<std::string>();
        user.is_online = row["is_online"].as<bool>();
        user.created_at = row["created_at"].as<std::string>();
        user.updated_at = row["updated_at"].as<std::string>();
        
        return user;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find user by email: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::optional<DatabaseManager::UserData> DatabaseManager::findUserByUsername(const std::string& username) {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT id, email, username, password, first_name, last_name, user_type, is_online, created_at, updated_at "
            "FROM users WHERE username = $1",
            username
        );
        
        if (result.empty()) {
            return std::nullopt;
        }
        
        const auto& row = result[0];
        UserData user;
        user.id = row["id"].as<std::string>();
        user.email = row["email"].as<std::string>();
        user.username = row["username"].as<std::string>();
        user.password = row["password"].as<std::string>();
        user.first_name = row["first_name"].as<std::string>();
        user.last_name = row["last_name"].isNull() ? "" : row["last_name"].as<std::string>();
        user.user_type = row["user_type"].as<std::string>();
        user.is_online = row["is_online"].as<bool>();
        user.created_at = row["created_at"].as<std::string>();
        user.updated_at = row["updated_at"].as<std::string>();
        
        return user;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find user by username: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::optional<DatabaseManager::UserData> DatabaseManager::findUserById(const std::string& id) {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT id, email, username, password, first_name, last_name, user_type, is_online, created_at, updated_at "
            "FROM users WHERE id = $1",
            id
        );
        
        if (result.empty()) {
            return std::nullopt;
        }
        
        const auto& row = result[0];
        UserData user;
        user.id = row["id"].as<std::string>();
        user.email = row["email"].as<std::string>();
        user.username = row["username"].as<std::string>();
        user.password = row["password"].as<std::string>();
        user.first_name = row["first_name"].as<std::string>();
        user.last_name = row["last_name"].isNull() ? "" : row["last_name"].as<std::string>();
        user.user_type = row["user_type"].as<std::string>();
        user.is_online = row["is_online"].as<bool>();
        user.created_at = row["created_at"].as<std::string>();
        user.updated_at = row["updated_at"].as<std::string>();
        
        return user;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find user by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

bool DatabaseManager::emailExists(const std::string& email) {
    try {
        // Database trigger automatically normalizes emails to lowercase
        auto result = dbClient_->execSqlSync(
            "SELECT COUNT(*) as count FROM users WHERE LOWER(email) = LOWER($1)",
            email
        );
        
        return result[0]["count"].as<int>() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to check email existence: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::usernameExists(const std::string& username) {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT COUNT(*) as count FROM users WHERE username = $1",
            username
        );
        
        return result[0]["count"].as<int>() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to check username existence: " << e.what() << std::endl;
        return false;
    }
}

std::vector<DatabaseManager::UserData> DatabaseManager::getAllUsers() {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT id, email, username, first_name, last_name, user_type, is_online, created_at, updated_at "
            "FROM users ORDER BY created_at DESC"
        );
        
        std::vector<UserData> users;
        for (const auto& row : result) {
            UserData user;
            user.id = row["id"].as<std::string>();
            user.email = row["email"].as<std::string>();
            user.username = row["username"].as<std::string>();
            user.first_name = row["first_name"].as<std::string>();
            user.last_name = row["last_name"].as<std::string>();
            user.user_type = row["user_type"].as<std::string>();
            user.is_online = row["is_online"].as<bool>();
            user.created_at = row["created_at"].as<std::string>();
            user.updated_at = row["updated_at"].as<std::string>();
            // Don't include password for security
            users.push_back(user);
        }
        
        return users;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get all users: " << e.what() << std::endl;
        return {};
    }
}

// Machine operations
std::string DatabaseManager::createMachine(const MachineData& machine) {
    try {
        auto trans = dbClient_->newTransaction();
        
        auto result = trans->execSqlSync(
            "INSERT INTO provider_machines (provider_id, gpu, cpu_type, cpu_cores, uptime, "
            "location_country, location_country_code, location_city, location_district, location_timezone, location_display, "
            "pricing_hourly, is_available, last_heartbeat, status_message) "
            "VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) RETURNING id",
            machine.provider_id, machine.gpu, machine.cpu_type, machine.cpu_cores, 
            machine.uptime, machine.location_country, machine.location_country_code, machine.location_city, 
            machine.location_district, machine.location_timezone, machine.location_display, machine.pricing_hourly,
            machine.is_available, machine.last_heartbeat, machine.status_message
        );
        
        if (!result.empty()) {
            return result[0]["id"].as<std::string>();
        }
        
        return "";
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to create machine: " << e.what() << std::endl;
        return "";
    }
}

std::optional<DatabaseManager::MachineData> DatabaseManager::findMachineById(const std::string& id) {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT id, provider_id, gpu, cpu_type, cpu_cores, uptime, "
            "location_country, location_country_code, location_city, location_district, location_timezone, location_display, "
            "pricing_hourly, is_available, last_heartbeat, status_message, created_at, updated_at "
            "FROM provider_machines WHERE id = $1",
            id
        );
        
        if (result.empty()) {
            return std::nullopt;
        }
        
        const auto& row = result[0];
        MachineData machine;
        machine.id = row["id"].as<std::string>();
        machine.provider_id = row["provider_id"].as<std::string>();
        machine.gpu = row["gpu"].as<std::string>();
        machine.cpu_type = row["cpu_type"].as<std::string>();
        machine.cpu_cores = row["cpu_cores"].as<int>();
        machine.uptime = row["uptime"].as<double>();
        machine.location_country = row["location_country"].as<std::string>();
        machine.location_country_code = row["location_country_code"].as<std::string>();
        machine.location_city = row["location_city"].as<std::string>();
        machine.location_district = row["location_district"].as<std::string>();
        machine.location_timezone = row["location_timezone"].as<std::string>();
        machine.location_display = row["location_display"].as<std::string>();
        machine.pricing_hourly = row["pricing_hourly"].as<double>();
        machine.is_available = row["is_available"].as<bool>();
        machine.last_heartbeat = row["last_heartbeat"].isNull() ? "" : row["last_heartbeat"].as<std::string>();
        machine.status_message = row["status_message"].isNull() ? "" : row["status_message"].as<std::string>();
        machine.created_at = row["created_at"].as<std::string>();
        machine.updated_at = row["updated_at"].as<std::string>();
        
        return machine;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find machine by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::vector<DatabaseManager::MachineData> DatabaseManager::findMachinesByProviderId(const std::string& provider_id) {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT id, provider_id, gpu, cpu_type, cpu_cores, uptime, "
            "location_country, location_country_code, location_city, location_district, location_timezone, location_display, "
            "pricing_hourly, is_available, last_heartbeat, status_message, created_at, updated_at "
            "FROM provider_machines WHERE provider_id = $1 "
            "ORDER BY created_at DESC",
            provider_id
        );
        
        std::vector<MachineData> machines;
        for (const auto& row : result) {
            MachineData machine;
            machine.id = row["id"].as<std::string>();
            machine.provider_id = row["provider_id"].as<std::string>();
            machine.gpu = row["gpu"].as<std::string>();
            machine.cpu_type = row["cpu_type"].as<std::string>();
            machine.cpu_cores = row["cpu_cores"].as<int>();
            machine.uptime = row["uptime"].as<double>();
            machine.location_city = row["location_city"].as<std::string>();
            machine.location_country = row["location_country"].as<std::string>();
            machine.location_country_code = row["location_country_code"].as<std::string>();
            machine.location_district = row["location_district"].as<std::string>();
            machine.location_timezone = row["location_timezone"].as<std::string>();
            machine.location_display = row["location_display"].as<std::string>();
            machine.pricing_hourly = row["pricing_hourly"].as<double>();
            machine.is_available = row["is_available"].as<bool>();
            machine.last_heartbeat = row["last_heartbeat"].isNull() ? "" : row["last_heartbeat"].as<std::string>();
            machine.status_message = row["status_message"].isNull() ? "" : row["status_message"].as<std::string>();
            machine.created_at = row["created_at"].as<std::string>();
            machine.updated_at = row["updated_at"].as<std::string>();
            
            machines.push_back(machine);
        }
        
        return machines;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find machines by provider ID: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::MachineData> DatabaseManager::findAvailableMachines() {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT pm.id, pm.provider_id, pm.gpu, pm.cpu_type, pm.cpu_cores, pm.uptime, "
            "pm.location_city, pm.location_country, pm.location_country_code, pm.location_district, pm.location_timezone, pm.location_display, "
            "pm.pricing_hourly, pm.is_available, pm.last_heartbeat, pm.status_message, pm.created_at, pm.updated_at, "
            "u.username as provider_username "
            "FROM provider_machines pm "
            "JOIN users u ON pm.provider_id = u.id "
            "WHERE pm.is_available = true "
            "ORDER BY pm.created_at DESC"
        );
        
        std::vector<MachineData> machines;
        for (const auto& row : result) {
            MachineData machine;
            machine.id = row["id"].as<std::string>();
            machine.provider_id = row["provider_id"].as<std::string>();
            machine.gpu = row["gpu"].as<std::string>();
            machine.cpu_type = row["cpu_type"].as<std::string>();
            machine.cpu_cores = row["cpu_cores"].as<int>();
            machine.uptime = row["uptime"].as<double>();
            machine.location_city = row["location_city"].as<std::string>();
            machine.location_country = row["location_country"].as<std::string>();
            machine.location_country_code = row["location_country_code"].as<std::string>();
            machine.location_district = row["location_district"].as<std::string>();
            machine.location_timezone = row["location_timezone"].as<std::string>();
            machine.location_display = row["location_display"].as<std::string>();
            machine.pricing_hourly = row["pricing_hourly"].as<double>();
            machine.is_available = row["is_available"].as<bool>();
            machine.last_heartbeat = row["last_heartbeat"].isNull() ? "" : row["last_heartbeat"].as<std::string>();
            machine.status_message = row["status_message"].isNull() ? "" : row["status_message"].as<std::string>();
            machine.created_at = row["created_at"].as<std::string>();
            machine.updated_at = row["updated_at"].as<std::string>();
            
            machines.push_back(machine);
        }
        
        return machines;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find available machines: " << e.what() << std::endl;
        return {};
    }
}

bool DatabaseManager::updateMachine(const MachineData& machine) {
    try {
        auto trans = dbClient_->newTransaction();
        
        auto result = trans->execSqlSync(
            "UPDATE provider_machines SET "
            "gpu = $2, cpu_type = $3, cpu_cores = $4, uptime = $5, "
            "location_country = $6, location_country_code = $7, location_city = $8, "
            "location_district = $9, location_timezone = $10, location_display = $11, "
            "pricing_hourly = $12, is_available = $13, last_heartbeat = $14, status_message = $15, updated_at = CURRENT_TIMESTAMP "
            "WHERE id = $1",
            machine.id, machine.gpu, machine.cpu_type, machine.cpu_cores,
            machine.uptime, machine.location_country, machine.location_country_code, machine.location_city,
            machine.location_district, machine.location_timezone, machine.location_display, machine.pricing_hourly,
            machine.is_available, machine.last_heartbeat, machine.status_message
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update machine: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::unregisterMachine(const std::string& id) {
    try {
        auto trans = dbClient_->newTransaction();
        
        auto result = trans->execSqlSync(
            "DELETE FROM provider_machines WHERE id = $1",
            id
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to delete machine: " << e.what() << std::endl;
        return false;
    }
}

std::vector<DatabaseManager::MachineData> DatabaseManager::getAllMachines() {
    try {
        auto result = dbClient_->execSqlSync(
            "SELECT pm.id, pm.provider_id, pm.gpu, pm.cpu_type, pm.cpu_cores, pm.uptime, "
            "pm.location_city, pm.location_country, pm.location_country_code, pm.location_district, "
            "pm.location_timezone, pm.location_display, pm.pricing_hourly, pm.is_available, "
            "pm.last_heartbeat, pm.status_message, pm.created_at, pm.updated_at, "
            "u.username as provider_username "
            "FROM provider_machines pm "
            "LEFT JOIN users u ON pm.provider_id = u.id "
            "ORDER BY pm.created_at DESC"
        );
        
        std::vector<MachineData> machines;
        for (const auto& row : result) {
            MachineData machine;
            machine.id = row["id"].as<std::string>();
            machine.provider_id = row["provider_id"].as<std::string>();
            machine.provider_username = row["provider_username"].isNull() ? "Unknown" : row["provider_username"].as<std::string>();
            machine.gpu = row["gpu"].as<std::string>();
            machine.cpu_type = row["cpu_type"].as<std::string>();
            machine.cpu_cores = row["cpu_cores"].as<int>();
            machine.uptime = row["uptime"].as<double>();
            machine.location_city = row["location_city"].as<std::string>();
            machine.location_country = row["location_country"].as<std::string>();
            machine.location_country_code = row["location_country_code"].as<std::string>();
            machine.location_district = row["location_district"].as<std::string>();
            machine.location_timezone = row["location_timezone"].as<std::string>();
            machine.location_display = row["location_display"].as<std::string>();
            machine.pricing_hourly = row["pricing_hourly"].as<double>();
            machine.is_available = row["is_available"].as<bool>();
            machine.last_heartbeat = row["last_heartbeat"].isNull() ? "" : row["last_heartbeat"].as<std::string>();
            machine.status_message = row["status_message"].isNull() ? "" : row["status_message"].as<std::string>();
            machine.created_at = row["created_at"].as<std::string>();
            machine.updated_at = row["updated_at"].as<std::string>();
            
            machines.push_back(machine);
        }
        
        return machines;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get all machines: " << e.what() << std::endl;
        return {};
    }
}

// Template operations
bool DatabaseManager::createTemplate(const TemplateData& templateData) {
    try {
        auto client = getClient();
        if (!client) {
            return false;
        }
        
        // Convert categories vector to JSON array
        Json::Value categoriesJson(Json::arrayValue);
        for (const auto& category : templateData.categories) {
            categoriesJson.append(category);
        }
        
        // Convert to compact JSON string
        Json::StreamWriterBuilder builder;
        builder["indentation"] = "";  // No indentation for compact output
        std::string categoriesJsonString = Json::writeString(builder, categoriesJson);
        
        auto result = client->execSqlSync(
            "INSERT INTO templates (created_by, name, description, docker_namespace, docker_repository, categories, is_active) "
            "VALUES ($1, $2, $3, $4, $5, $6, $7)",
            templateData.created_by, templateData.name, templateData.description,
            templateData.docker_namespace, templateData.docker_repository, 
            categoriesJsonString, templateData.is_active
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to create template: " << e.what() << std::endl;
        return false;
    }
}

std::optional<DatabaseManager::TemplateData> DatabaseManager::findTemplateById(const std::string& id) {
    try {
        auto client = getClient();
        if (!client) {
            return std::nullopt;
        }
        
        auto result = client->execSqlSync(
            "SELECT id, created_by, name, description, docker_namespace, docker_repository, categories, is_active, created_at, updated_at "
            "FROM templates WHERE id = $1",
            id
        );
        
        if (result.size() == 0) {
            return std::nullopt;
        }
        
        auto row = result[0];
        TemplateData data;
        data.id = row["id"].as<std::string>();
        data.created_by = row["created_by"].as<std::string>();
        data.name = row["name"].as<std::string>();
        data.description = row["description"].as<std::string>();
        data.docker_namespace = row["docker_namespace"].as<std::string>();
        data.docker_repository = row["docker_repository"].as<std::string>();
        data.is_active = row["is_active"].as<bool>();
        data.created_at = row["created_at"].as<std::string>();
        data.updated_at = row["updated_at"].as<std::string>();
        
        // Parse categories from JSON
        if (!row["categories"].isNull()) {
            Json::Value categoriesJson;
            Json::Reader reader;
            if (reader.parse(row["categories"].as<std::string>(), categoriesJson) && categoriesJson.isArray()) {
                for (const auto& category : categoriesJson) {
                    if (category.isString()) {
                        data.categories.push_back(category.asString());
                    }
                }
            }
        }
        
        return data;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find template by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::vector<DatabaseManager::TemplateData> DatabaseManager::findAllTemplates() {
    try {
        auto client = getClient();
        if (!client) {
            return {};
        }
        
        auto result = client->execSqlSync(
            "SELECT id, created_by, name, description, docker_namespace, docker_repository, categories, is_active, created_at, updated_at "
            "FROM templates ORDER BY created_at DESC"
        );
        
        std::vector<TemplateData> templates;
        templates.reserve(result.size());
        
        for (const auto& row : result) {
            TemplateData data;
            data.id = row["id"].as<std::string>();
            data.created_by = row["created_by"].as<std::string>();
            data.name = row["name"].as<std::string>();
            data.description = row["description"].as<std::string>();
            data.docker_namespace = row["docker_namespace"].as<std::string>();
            data.docker_repository = row["docker_repository"].as<std::string>();
            data.is_active = row["is_active"].as<bool>();
            data.created_at = row["created_at"].as<std::string>();
            data.updated_at = row["updated_at"].as<std::string>();
            
            // Parse categories from JSON
            if (!row["categories"].isNull()) {
                Json::Value categoriesJson;
                Json::Reader reader;
                if (reader.parse(row["categories"].as<std::string>(), categoriesJson) && categoriesJson.isArray()) {
                    for (const auto& category : categoriesJson) {
                        if (category.isString()) {
                            data.categories.push_back(category.asString());
                        }
                    }
                }
            }
            
            templates.push_back(data);
        }
        
        return templates;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find all templates: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::TemplateData> DatabaseManager::findTemplatesByCreatedBy(const std::string& created_by) {
    try {
        auto client = getClient();
        if (!client) {
            return {};
        }
        
        auto result = client->execSqlSync(
            "SELECT id, created_by, name, description, docker_namespace, docker_repository, categories, is_active, created_at, updated_at "
            "FROM templates WHERE created_by = $1 ORDER BY created_at DESC",
            created_by
        );
        
        std::vector<TemplateData> templates;
        templates.reserve(result.size());
        
        for (const auto& row : result) {
            TemplateData data;
            data.id = row["id"].as<std::string>();
            data.created_by = row["created_by"].as<std::string>();
            data.name = row["name"].as<std::string>();
            data.description = row["description"].as<std::string>();
            data.docker_namespace = row["docker_namespace"].as<std::string>();
            data.docker_repository = row["docker_repository"].as<std::string>();
            data.is_active = row["is_active"].as<bool>();
            data.created_at = row["created_at"].as<std::string>();
            data.updated_at = row["updated_at"].as<std::string>();
            
            // Parse categories from JSON
            if (!row["categories"].isNull()) {
                Json::Value categoriesJson;
                Json::Reader reader;
                if (reader.parse(row["categories"].as<std::string>(), categoriesJson) && categoriesJson.isArray()) {
                    for (const auto& category : categoriesJson) {
                        if (category.isString()) {
                            data.categories.push_back(category.asString());
                        }
                    }
                }
            }
            
            templates.push_back(data);
        }
        
        return templates;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find templates by created_by: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::TemplateData> DatabaseManager::findActiveTemplates() {
    try {
        auto client = getClient();
        if (!client) {
            return {};
        }
        
        auto result = client->execSqlSync(
            "SELECT id, created_by, name, description, docker_namespace, docker_repository, categories, is_active, created_at, updated_at "
            "FROM templates WHERE is_active = true ORDER BY created_at DESC"
        );
        
        std::vector<TemplateData> templates;
        templates.reserve(result.size());
        
        for (const auto& row : result) {
            TemplateData data;
            data.id = row["id"].as<std::string>();
            data.created_by = row["created_by"].as<std::string>();
            data.name = row["name"].as<std::string>();
            data.description = row["description"].as<std::string>();
            data.docker_namespace = row["docker_namespace"].as<std::string>();
            data.docker_repository = row["docker_repository"].as<std::string>();
            data.is_active = row["is_active"].as<bool>();
            data.created_at = row["created_at"].as<std::string>();
            data.updated_at = row["updated_at"].as<std::string>();
            
            // Parse categories from JSON
            if (!row["categories"].isNull()) {
                Json::Value categoriesJson;
                Json::Reader reader;
                if (reader.parse(row["categories"].as<std::string>(), categoriesJson) && categoriesJson.isArray()) {
                    for (const auto& category : categoriesJson) {
                        if (category.isString()) {
                            data.categories.push_back(category.asString());
                        }
                    }
                }
            }
            
            templates.push_back(data);
        }
        
        return templates;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find active templates: " << e.what() << std::endl;
        return {};
    }
}

bool DatabaseManager::updateTemplate(const TemplateData& templateData) {
    try {
        auto client = getClient();
        if (!client) {
            return false;
        }
        
        // Convert categories vector to JSON array
        Json::Value categoriesJson(Json::arrayValue);
        for (const auto& category : templateData.categories) {
            categoriesJson.append(category);
        }
        
        // Convert to compact JSON string
        Json::StreamWriterBuilder builder;
        builder["indentation"] = "";  // No indentation for compact output
        std::string categoriesJsonString = Json::writeString(builder, categoriesJson);
        
        auto result = client->execSqlSync(
            "UPDATE templates SET name = $2, description = $3, docker_namespace = $4, docker_repository = $5, is_active = $6, categories = $7, updated_at = CURRENT_TIMESTAMP "
            "WHERE id = $1",
            templateData.id, templateData.name, templateData.description, templateData.docker_namespace, 
            templateData.docker_repository, templateData.is_active, categoriesJsonString
        );
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update template: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::deleteTemplate(const std::string& id) {
    try {
        auto client = getClient();
        if (!client) {
            return false;
        }
        
        auto result = client->execSqlSync(
            "DELETE FROM templates WHERE id = $1",
            id
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to delete template: " << e.what() << std::endl;
        return false;
    }
}

// Rental operations
std::string DatabaseManager::createRental(const RentalData& rentalData) {
    try {
        auto client = getClient();
        if (!client) {
            throw std::runtime_error("Database client not available");
        }
        
        auto result = client->execSqlSync(
            "INSERT INTO rental_contracts (provider_machine_id, provider_id, user_id, template_id, docker_image) "
            "VALUES ($1, $2, $3, $4, $5) RETURNING id",
            rentalData.provider_machine_id,
            rentalData.provider_id,
            rentalData.user_id,
            rentalData.template_id,
            rentalData.docker_image
        );
        
        if (result.size() > 0) {
            return result[0]["id"].as<std::string>();
        }
        
        throw std::runtime_error("Failed to create rental - no ID returned");
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to create rental: " << e.what() << std::endl;
        throw;
    }
}

std::optional<DatabaseManager::RentalData> DatabaseManager::findRentalById(const std::string& id) {
    try {
        auto client = getClient();
        if (!client) {
            return std::nullopt;
        }
        
        // Query to get specific rental with complete information
        auto result = client->execSqlSync(
            "SELECT "
            // Core rental contract fields
            "    rc.id, "
            "    rc.provider_machine_id, "
            "    rc.provider_id, "
            "    rc.user_id, "
            "    rc.template_id, "
            "    rc.docker_image, "
            "    rc.created_at, "
            "    rc.updated_at, "
            // Rental lifecycle timestamps
            "    rc.started_at, "
            "    rc.ended_at, "
            // Jupyter Notebook access
            "    rc.jupyter_token, "
            "    rc.frp_url, "
            "    rc.frp_url_updated_at, "
            // Machine information
            "    pm.gpu, "
            "    pm.cpu_type, "
            "    pm.cpu_cores, "
            "    pm.location_display, "
            "    pm.location_city, "
            "    pm.location_country, "
            "    pm.pricing_hourly, "
            "    pm.uptime, "
            "    pm.status_message, "
            // Display information
            "    u.username as provider_username, "
            "    u2.username as consumer_username, "
            "    t.name as template_name "
            "FROM rental_contracts rc "
            "JOIN provider_machines pm ON rc.provider_machine_id = pm.id "
            "JOIN users u ON rc.provider_id = u.id "
            "JOIN users u2 ON rc.user_id = u2.id "
            "JOIN templates t ON rc.template_id = t.id "
            "WHERE rc.id = $1",
            id
        );
        
        if (result.size() > 0) {
            const auto& row = result[0];
            RentalData rental;
            
            // Core rental contract fields
            rental.id = row["id"].as<std::string>();
            rental.provider_machine_id = row["provider_machine_id"].as<std::string>();
            rental.provider_id = row["provider_id"].as<std::string>();
            rental.user_id = row["user_id"].as<std::string>();
            rental.template_id = row["template_id"].as<std::string>();
            rental.docker_image = row["docker_image"].as<std::string>();
            rental.created_at = row["created_at"].as<std::string>();
            rental.updated_at = row["updated_at"].as<std::string>();
            
            // Rental lifecycle timestamps
            rental.started_at = row["started_at"].isNull() ? "" : row["started_at"].as<std::string>();
            rental.ended_at = row["ended_at"].isNull() ? "" : row["ended_at"].as<std::string>();
            
            // Jupyter Notebook access
            rental.jupyter_token = row["jupyter_token"].isNull() ? "" : row["jupyter_token"].as<std::string>();
            rental.frp_url = row["frp_url"].isNull() ? "" : row["frp_url"].as<std::string>();
            rental.frp_url_updated_at = row["frp_url_updated_at"].isNull() ? "" : row["frp_url_updated_at"].as<std::string>();
            
            // Machine information (from JOIN with provider_machines)
            rental.gpu = row["gpu"].as<std::string>();
            rental.cpu_type = row["cpu_type"].as<std::string>();
            rental.cpu_cores = row["cpu_cores"].as<int>();
            rental.location_display = row["location_display"].as<std::string>();
            rental.location_city = row["location_city"].as<std::string>();
            rental.location_country = row["location_country"].as<std::string>();
            rental.pricing_hourly = row["pricing_hourly"].as<double>();
            rental.uptime = row["uptime"].as<double>();
            rental.status_message = row["status_message"].as<std::string>();
            
            // Display information (from JOINs with users and templates)
            rental.provider_username = row["provider_username"].as<std::string>();
            rental.consumer_username = row["consumer_username"].as<std::string>();
            rental.template_name = row["template_name"].as<std::string>();
            
            return rental;
        }
        
        return std::nullopt;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find rental by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::vector<DatabaseManager::RentalData> DatabaseManager::findRentalsByUserId(const std::string& user_id) {
    try {
        auto client = getClient();
        if (!client) {
            return {};
        }
        
        // Query to get user's rentals with complete information
        auto result = client->execSqlSync(
            "SELECT "
            // Core rental contract fields
            "    rc.id, "
            "    rc.provider_machine_id, "
            "    rc.provider_id, "
            "    rc.user_id, "
            "    rc.template_id, "
            "    rc.docker_image, "
            "    rc.created_at, "
            "    rc.updated_at, "
            // Rental lifecycle timestamps
            "    rc.started_at, "
            "    rc.ended_at, "
            // Jupyter Notebook access
            "    rc.jupyter_token, "
            "    rc.frp_url, "
            "    rc.frp_url_updated_at, "
            // Machine information
            "    pm.gpu, "
            "    pm.cpu_type, "
            "    pm.cpu_cores, "
            "    pm.location_display, "
            "    pm.location_city, "
            "    pm.location_country, "
            "    pm.pricing_hourly, "
            "    pm.uptime, "
            "    pm.status_message, "
            // Display information
            "    u.username as provider_username, "
            "    u2.username as consumer_username, "
            "    t.name as template_name "
            "FROM rental_contracts rc "
            "JOIN provider_machines pm ON rc.provider_machine_id = pm.id "
            "JOIN users u ON rc.provider_id = u.id "
            "JOIN users u2 ON rc.user_id = u2.id "
            "JOIN templates t ON rc.template_id = t.id "
            "WHERE rc.user_id = $1 "
            "ORDER BY rc.created_at DESC",
            user_id
        );
        
        std::vector<RentalData> rentals;
        for (const auto& row : result) {
            RentalData rental;
            
            // Core rental contract fields
            rental.id = row["id"].as<std::string>();
            rental.provider_machine_id = row["provider_machine_id"].as<std::string>();
            rental.provider_id = row["provider_id"].as<std::string>();
            rental.user_id = row["user_id"].as<std::string>();
            rental.template_id = row["template_id"].as<std::string>();
            rental.docker_image = row["docker_image"].as<std::string>();
            rental.created_at = row["created_at"].as<std::string>();
            rental.updated_at = row["updated_at"].as<std::string>();
            
            // Rental lifecycle timestamps
            rental.started_at = row["started_at"].isNull() ? "" : row["started_at"].as<std::string>();
            rental.ended_at = row["ended_at"].isNull() ? "" : row["ended_at"].as<std::string>();
            
            // Jupyter Notebook access
            rental.jupyter_token = row["jupyter_token"].isNull() ? "" : row["jupyter_token"].as<std::string>();
            rental.frp_url = row["frp_url"].isNull() ? "" : row["frp_url"].as<std::string>();
            rental.frp_url_updated_at = row["frp_url_updated_at"].isNull() ? "" : row["frp_url_updated_at"].as<std::string>();
            
            // Machine information (from JOIN with provider_machines)
            rental.gpu = row["gpu"].as<std::string>();
            rental.cpu_type = row["cpu_type"].as<std::string>();
            rental.cpu_cores = row["cpu_cores"].as<int>();
            rental.location_display = row["location_display"].as<std::string>();
            rental.location_city = row["location_city"].as<std::string>();
            rental.location_country = row["location_country"].as<std::string>();
            rental.pricing_hourly = row["pricing_hourly"].as<double>();
            rental.uptime = row["uptime"].as<double>();
            rental.status_message = row["status_message"].as<std::string>();
            
            // Display information (from JOINs with users and templates)
            rental.provider_username = row["provider_username"].as<std::string>();
            rental.consumer_username = row["consumer_username"].as<std::string>();
            rental.template_name = row["template_name"].as<std::string>();
            
            rentals.push_back(rental);
        }
        
        return rentals;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find rentals by user ID: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::RentalData> DatabaseManager::findRentalsByProviderId(const std::string& provider_id) {
    try {
        auto client = getClient();
        if (!client) {
            return {};
        }
        
        // Query to get provider's rentals with complete information
        auto result = client->execSqlSync(
            "SELECT "
            // Core rental contract fields
            "    rc.id, "
            "    rc.provider_machine_id, "
            "    rc.provider_id, "
            "    rc.user_id, "
            "    rc.template_id, "
            "    rc.docker_image, "
            "    rc.created_at, "
            "    rc.updated_at, "
            // Rental lifecycle timestamps
            "    rc.started_at, "
            "    rc.ended_at, "
            // Jupyter Notebook access
            "    rc.jupyter_token, "
            "    rc.frp_url, "
            "    rc.frp_url_updated_at, "
            // Machine information
            "    pm.gpu, "
            "    pm.cpu_type, "
            "    pm.cpu_cores, "
            "    pm.location_display, "
            "    pm.location_city, "
            "    pm.location_country, "
            "    pm.pricing_hourly, "
            "    pm.uptime, "
            "    pm.status_message, "
            // Display information
            "    u.username as provider_username, "
            "    u2.username as consumer_username, "
            "    t.name as template_name "
            "FROM rental_contracts rc "
            "JOIN provider_machines pm ON rc.provider_machine_id = pm.id "
            "JOIN users u ON rc.provider_id = u.id "
            "JOIN users u2 ON rc.user_id = u2.id "
            "JOIN templates t ON rc.template_id = t.id "
            "WHERE rc.provider_id = $1 "
            "ORDER BY rc.created_at DESC",
            provider_id
        );
        
        std::vector<RentalData> rentals;
        for (const auto& row : result) {
            RentalData rental;
            
            // Core rental contract fields
            rental.id = row["id"].as<std::string>();
            rental.provider_machine_id = row["provider_machine_id"].as<std::string>();
            rental.provider_id = row["provider_id"].as<std::string>();
            rental.user_id = row["user_id"].as<std::string>();
            rental.template_id = row["template_id"].as<std::string>();
            rental.docker_image = row["docker_image"].as<std::string>();
            rental.created_at = row["created_at"].as<std::string>();
            rental.updated_at = row["updated_at"].as<std::string>();
            
            // Rental lifecycle timestamps
            rental.started_at = row["started_at"].isNull() ? "" : row["started_at"].as<std::string>();
            rental.ended_at = row["ended_at"].isNull() ? "" : row["ended_at"].as<std::string>();
            
            // Jupyter Notebook access
            rental.jupyter_token = row["jupyter_token"].isNull() ? "" : row["jupyter_token"].as<std::string>();
            rental.frp_url = row["frp_url"].isNull() ? "" : row["frp_url"].as<std::string>();
            rental.frp_url_updated_at = row["frp_url_updated_at"].isNull() ? "" : row["frp_url_updated_at"].as<std::string>();
            
            // Machine information (from JOIN with provider_machines)
            rental.gpu = row["gpu"].as<std::string>();
            rental.cpu_type = row["cpu_type"].as<std::string>();
            rental.cpu_cores = row["cpu_cores"].as<int>();
            rental.location_display = row["location_display"].as<std::string>();
            rental.location_city = row["location_city"].as<std::string>();
            rental.location_country = row["location_country"].as<std::string>();
            rental.pricing_hourly = row["pricing_hourly"].as<double>();
            rental.uptime = row["uptime"].as<double>();
            rental.status_message = row["status_message"].as<std::string>();
            
            // Display information (from JOINs with users and templates)
            rental.provider_username = row["provider_username"].as<std::string>();
            rental.consumer_username = row["consumer_username"].as<std::string>();
            rental.template_name = row["template_name"].as<std::string>();
            
            rentals.push_back(rental);
        }
        
        return rentals;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find rentals by provider ID: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::RentalData> DatabaseManager::getAllRentals() {
    try {
        auto client = getClient();
        if (!client) {
            return {};
        }
        
        // Query to get all rentals with complete information
        auto result = client->execSqlSync(
            "SELECT "
            // Core rental contract fields
            "    rc.id, "
            "    rc.provider_machine_id, "
            "    rc.provider_id, "
            "    rc.user_id, "
            "    rc.template_id, "
            "    rc.docker_image, "
            "    rc.created_at, "
            "    rc.updated_at, "
            // Rental lifecycle timestamps
            "    rc.started_at, "
            "    rc.ended_at, "
            // Jupyter Notebook access
            "    rc.jupyter_token, "
            "    rc.frp_url, "
            "    rc.frp_url_updated_at, "
            // Machine information
            "    pm.gpu, "
            "    pm.cpu_type, "
            "    pm.cpu_cores, "
            "    pm.location_display, "
            "    pm.location_city, "
            "    pm.location_country, "
            "    pm.pricing_hourly, "
            "    pm.uptime, "
            "    pm.status_message, "
            // Display information
            "    u.username as provider_username, "
            "    u2.username as consumer_username, "
            "    t.name as template_name "
            "FROM rental_contracts rc "
            "JOIN provider_machines pm ON rc.provider_machine_id = pm.id "
            "JOIN users u ON rc.provider_id = u.id "
            "JOIN users u2 ON rc.user_id = u2.id "
            "JOIN templates t ON rc.template_id = t.id "
            "ORDER BY rc.created_at DESC"
        );
        
        std::vector<RentalData> rentals;
        for (const auto& row : result) {
            RentalData rental;
            
            // Core rental contract fields
            rental.id = row["id"].as<std::string>();
            rental.provider_machine_id = row["provider_machine_id"].as<std::string>();
            rental.provider_id = row["provider_id"].as<std::string>();
            rental.user_id = row["user_id"].as<std::string>();
            rental.template_id = row["template_id"].as<std::string>();
            rental.docker_image = row["docker_image"].as<std::string>();
            rental.created_at = row["created_at"].as<std::string>();
            rental.updated_at = row["updated_at"].as<std::string>();
            
            // Rental lifecycle timestamps
            rental.started_at = row["started_at"].isNull() ? "" : row["started_at"].as<std::string>();
            rental.ended_at = row["ended_at"].isNull() ? "" : row["ended_at"].as<std::string>();
            
            // Jupyter Notebook access
            rental.jupyter_token = row["jupyter_token"].isNull() ? "" : row["jupyter_token"].as<std::string>();
            rental.frp_url = row["frp_url"].isNull() ? "" : row["frp_url"].as<std::string>();
            rental.frp_url_updated_at = row["frp_url_updated_at"].isNull() ? "" : row["frp_url_updated_at"].as<std::string>();
            
            // Machine information (from JOIN with provider_machines)
            rental.gpu = row["gpu"].as<std::string>();
            rental.cpu_type = row["cpu_type"].as<std::string>();
            rental.cpu_cores = row["cpu_cores"].as<int>();
            rental.location_display = row["location_display"].as<std::string>();
            rental.location_city = row["location_city"].as<std::string>();
            rental.location_country = row["location_country"].as<std::string>();
            rental.pricing_hourly = row["pricing_hourly"].as<double>();
            rental.uptime = row["uptime"].as<double>();
            rental.status_message = row["status_message"].as<std::string>();
            
            // Display information (from JOINs with users and templates)
            rental.provider_username = row["provider_username"].as<std::string>();
            rental.consumer_username = row["consumer_username"].as<std::string>();
            rental.template_name = row["template_name"].as<std::string>();
            
            rentals.push_back(rental);
        }
        
        return rentals;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get all rentals: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::RentalData> DatabaseManager::findRentalsByMachineId(const std::string& machine_id) {
    try {
        auto client = getClient();
        if (!client) {
            return {};
        }
        
        auto result = client->execSqlSync(
            "SELECT id, provider_machine_id, provider_id, user_id, template_id, docker_image, created_at, updated_at "
            "FROM rental_contracts WHERE provider_machine_id = $1 ORDER BY created_at DESC",
            machine_id
        );
        
        std::vector<RentalData> rentals;
        for (const auto& row : result) {
            RentalData rental;
            rental.id = row["id"].as<std::string>();
            rental.provider_machine_id = row["provider_machine_id"].as<std::string>();
            rental.provider_id = row["provider_id"].as<std::string>();
            rental.user_id = row["user_id"].as<std::string>();
            rental.template_id = row["template_id"].as<std::string>();
            rental.docker_image = row["docker_image"].as<std::string>();
            rental.created_at = row["created_at"].as<std::string>();
            rental.updated_at = row["updated_at"].as<std::string>();
            rentals.push_back(rental);
        }
        
        return rentals;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to find rentals by machine ID: " << e.what() << std::endl;
        return {};
    }
}

bool DatabaseManager::deleteRental(const std::string& id) {
    try {
        auto client = getClient();
        if (!client) {
            return false;
        }
        
        auto result = client->execSqlSync(
            "DELETE FROM rental_contracts WHERE id = $1",
            id
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to delete rental: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::updateRentalStartedAt(const std::string& id, const std::string& started_at) {
    try {
        auto client = getClient();
        if (!client) {
            std::cerr << "Database client not available" << std::endl;
            return false;
        }
        
        auto result = client->execSqlSync(
            "UPDATE rental_contracts SET started_at = $1, updated_at = NOW() WHERE id = $2",
            started_at,
            id
        );
        
        return true;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update rental started_at: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::updateRentalEndedAt(const std::string& id, const std::string& ended_at) {
    try {
        auto client = getClient();
        if (!client) {
            return false;
        }
        
        auto result = client->execSqlSync(
            "UPDATE rental_contracts SET ended_at = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            ended_at,
            id
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update rental ended_at: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::updateRentalJupyterToken(const std::string& id, const std::string& jupyter_token) {
    try {
        auto client = getClient();
        if (!client) {
            std::cerr << "Database client not available" << std::endl;
            return false;
        }
        
        auto result = client->execSqlSync(
            "UPDATE rental_contracts SET jupyter_token = $1, jupyter_token_updated_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            jupyter_token,
            id
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update rental jupyter_token: " << e.what() << std::endl;
        return false;
    }
}

bool DatabaseManager::updateRentalFrpUrl(const std::string& id, const std::string& frp_url) {
    try {
        auto client = getClient();
        if (!client) {
            std::cerr << "Database client not available" << std::endl;
            return false;
        }
        
        auto result = client->execSqlSync(
            "UPDATE rental_contracts SET frp_url = $1, frp_url_updated_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            frp_url,
            id
        );
        
        return result.affectedRows() > 0;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update rental frp_url: " << e.what() << std::endl;
        return false;
    }
}

