#pragma once

#include <drogon/orm/DbClient.h>
#include <memory>
#include <string>
#include <optional>
#include <vector>

class DatabaseManager {
public:
    // Singleton pattern
    static DatabaseManager& getInstance();
    
    // Initialize database connection
    void initialize();
    
    // Get database client
    drogon::orm::DbClientPtr getClient();
    
    // Test database connection
    bool testConnection();
    
    // User operations
    struct UserData {
        std::string id;
        std::string email;
        std::string username;
        std::string password;
        std::string first_name;
        std::string last_name;
        std::string user_type;
        bool is_online;
        std::string created_at;
        std::string updated_at;
        
        // Default constructor to ensure is_online is initialized to false
        UserData() : is_online(false) {}
    };
    
    // Create user
    bool createUser(const UserData& user);
    
    // Update user
    bool updateUser(const UserData& user);
    
    // Delete user
    bool deleteUser(const std::string& userId);
    
    // Find user by email
    std::optional<UserData> findUserByEmail(const std::string& email);
    
    // Find user by username
    std::optional<UserData> findUserByUsername(const std::string& username);
    
    // Find user by ID
    std::optional<UserData> findUserById(const std::string& id);
    
    // Check if email exists
    bool emailExists(const std::string& email);
    
    // Check if username exists
    bool usernameExists(const std::string& username);
    
    // Get all users (admin only)
    std::vector<UserData> getAllUsers();
    
    // Machine operations
    struct MachineData {
        std::string id;
        std::string provider_id;
        std::string provider_username;
        std::string gpu;
        std::string cpu_type;
        int cpu_cores;
        double uptime;
        std::string location_country;
        std::string location_country_code;
        std::string location_city;
        std::string location_district;
        std::string location_timezone;
        std::string location_display;
        double pricing_hourly;
        bool is_available;
        std::string last_heartbeat;
        std::string status_message;
        std::string created_at;
        std::string updated_at;
    };
    
    // Create machine
    std::string createMachine(const MachineData& machine);
    
    // Find machine by ID
    std::optional<MachineData> findMachineById(const std::string& id);
    
    // Find machines by provider ID
    std::vector<MachineData> findMachinesByProviderId(const std::string& provider_id);
    
    // Find available machines for marketplace
    std::vector<MachineData> findAvailableMachines();
    
    // Get all machines (admin only)
    std::vector<MachineData> getAllMachines();
    
    // Update machine
    bool updateMachine(const MachineData& machine);
    
    // Unregister machine (hard delete)
    bool unregisterMachine(const std::string& id);
    
    // Template operations
    struct TemplateData {
        std::string id;
        std::string created_by;
        std::string name;
        std::string description;
        std::string docker_namespace;
        std::string docker_repository;
        std::vector<std::string> categories;
        bool is_active;
        std::string created_at;
        std::string updated_at;
    };
    
    // Create template
    bool createTemplate(const TemplateData& templateData);
    
    // Find template by ID
    std::optional<TemplateData> findTemplateById(const std::string& id);
    
    // Find all templates
    std::vector<TemplateData> findAllTemplates();
    
    // Find templates by created_by (admin)
    std::vector<TemplateData> findTemplatesByCreatedBy(const std::string& created_by);
    
    // Find active templates
    std::vector<TemplateData> findActiveTemplates();
    
    // Update template
    bool updateTemplate(const TemplateData& templateData);
    
    // Delete template
    bool deleteTemplate(const std::string& id);
    
    // Rental operations
    /**
     * Complete rental data structure containing all information needed for display.
     * 
     * This struct combines:
     * - Core rental contract fields from rental_contracts table
     * - Machine information from JOIN with provider_machines table
     * - Display information from JOINs with users and templates tables
     * 
     * Used by rental endpoints to provide complete rental information to the frontend.
     */
    struct RentalData {
        // Core rental contract fields
        std::string id;
        std::string provider_machine_id;
        std::string provider_id;
        std::string user_id;
        std::string template_id;
        std::string docker_image;
        std::string created_at;
        std::string updated_at;
        
        // Rental lifecycle timestamps
        std::string started_at;
        std::string ended_at;
        
        // Jupyter Notebook access (for consumer to access their container)
        std::string jupyter_token;
        std::string frp_url;
        std::string frp_url_updated_at;
        
        // Machine information (from JOIN with provider_machines)
        std::string gpu;
        std::string cpu_type;
        int cpu_cores;
        std::string location_display;
        std::string location_city;
        std::string location_country;
        double pricing_hourly;
        double uptime;
        std::string status_message;
        
        // Display information (from JOINs with users and templates)
        std::string provider_username;
        std::string consumer_username;
        std::string template_name;
    };
    
    // Create rental contract
    std::string createRental(const RentalData& rentalData);
    
    // Find rental by ID
    std::optional<RentalData> findRentalById(const std::string& id);
    
    // Find rentals by user ID
    std::vector<RentalData> findRentalsByUserId(const std::string& user_id);
    
    // Find rentals by provider ID
    std::vector<RentalData> findRentalsByProviderId(const std::string& provider_id);
    
    // Find rentals by machine ID
    std::vector<RentalData> findRentalsByMachineId(const std::string& machine_id);
    
    // Get all rentals (admin only)
    std::vector<RentalData> getAllRentals();
    
    // Delete rental (cancel)
    bool deleteRental(const std::string& id);
    
    // Update rental ended_at timestamp
    bool updateRentalStartedAt(const std::string& id, const std::string& started_at);
    bool updateRentalEndedAt(const std::string& id, const std::string& ended_at);
    
    // Update rental Jupyter token
    bool updateRentalJupyterToken(const std::string& id, const std::string& jupyter_token);
    
    // Update rental FRP URL
    bool updateRentalFrpUrl(const std::string& id, const std::string& frp_url);

private:
    DatabaseManager() = default;
    ~DatabaseManager() = default;
    DatabaseManager(const DatabaseManager&) = delete;
    DatabaseManager& operator=(const DatabaseManager&) = delete;
    
    drogon::orm::DbClientPtr dbClient_;
    bool initialized_ = false;
};
