#pragma once

#include <string>
#include <optional>
#include <vector>
#include "database/DatabaseManager.h"

class ProviderMachine {
public:
    // Constructor
    ProviderMachine() = default;
    ProviderMachine(const DatabaseManager::MachineData& data);
    
    // Getters
    const std::string& getId() const { return id_; }
    const std::string& getProviderId() const { return provider_id_; }
    const std::string& getGpu() const { return gpu_; }
    const std::string& getCpuType() const { return cpu_type_; }
    int getCpuCores() const { return cpu_cores_; }
    double getUptime() const { return uptime_; }
    const std::string& getLocationCity() const { return location_city_; }
    const std::string& getLocationCountry() const { return location_country_; }
    const std::string& getLocationCountryCode() const { return location_country_code_; }
    const std::string& getLocationDistrict() const { return location_district_; }
    const std::string& getLocationTimezone() const { return location_timezone_; }
    const std::string& getLocationDisplay() const { return location_display_; }
    double getPricingHourly() const { return pricing_hourly_; }
    bool getIsAvailable() const { return is_available_; }
    const std::string& getLastHeartbeat() const { return last_heartbeat_; }
    const std::string& getStatusMessage() const { return status_message_; }
    const std::string& getCreatedAt() const { return created_at_; }
    const std::string& getUpdatedAt() const { return updated_at_; }
    
    // Setters
    void setProviderId(const std::string& provider_id) { provider_id_ = provider_id; }
    void setGpu(const std::string& gpu) { gpu_ = gpu; }
    void setCpuType(const std::string& cpu_type) { cpu_type_ = cpu_type; }
    void setCpuCores(int cpu_cores) { cpu_cores_ = cpu_cores; }
    void setUptime(double uptime) { uptime_ = uptime; }
    void setLocationCity(const std::string& location_city) { location_city_ = location_city; }
    void setLocationCountry(const std::string& location_country) { location_country_ = location_country; }
    void setLocationCountryCode(const std::string& location_country_code) { location_country_code_ = location_country_code; }
    void setLocationDistrict(const std::string& location_district) { location_district_ = location_district; }
    void setLocationTimezone(const std::string& location_timezone) { location_timezone_ = location_timezone; }
    void setLocationDisplay(const std::string& location_display) { location_display_ = location_display; }
    void setPricingHourly(double pricing_hourly) { pricing_hourly_ = pricing_hourly; }
    void setIsAvailable(bool is_available) { is_available_ = is_available; }
    void setLastHeartbeat(const std::string& last_heartbeat) { last_heartbeat_ = last_heartbeat; }
    void setStatusMessage(const std::string& status_message) { status_message_ = status_message; }
    
    // Database operations
    bool save();
    bool update();
    bool remove();
    
    // Static factory methods
    static std::optional<ProviderMachine> findById(const std::string& id);
    static std::vector<ProviderMachine> findByProviderId(const std::string& provider_id);
    static std::vector<ProviderMachine> findAvailableMachines();
    
    // Validation
    bool isValid() const;
    std::string getValidationErrors() const;
    
    // Convert to DatabaseManager::MachineData
    DatabaseManager::MachineData toMachineData() const;

private:
    std::string id_;
    std::string provider_id_;
    std::string gpu_;
    std::string cpu_type_;
    int cpu_cores_;
    double uptime_;
    std::string location_city_;
    std::string location_country_;
    std::string location_country_code_;
    std::string location_district_;
    std::string location_timezone_;
    std::string location_display_;
    double pricing_hourly_;
    bool is_available_;
    std::string last_heartbeat_;
    std::string status_message_;
    std::string created_at_;
    std::string updated_at_;
};
