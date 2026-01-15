#include "ProviderMachine.h"
#include <sstream>
#include <algorithm>
#include <iostream>

ProviderMachine::ProviderMachine(const DatabaseManager::MachineData& data) {
    id_ = data.id;
    provider_id_ = data.provider_id;
    gpu_ = data.gpu;
    cpu_type_ = data.cpu_type;
    cpu_cores_ = data.cpu_cores;
    uptime_ = data.uptime;
    location_city_ = data.location_city;
    location_country_ = data.location_country;
    location_country_code_ = data.location_country_code;
    location_district_ = data.location_district;
    location_timezone_ = data.location_timezone;
    location_display_ = data.location_display;
    pricing_hourly_ = data.pricing_hourly;
    is_available_ = data.is_available;
    last_heartbeat_ = data.last_heartbeat;
    status_message_ = data.status_message;
    created_at_ = data.created_at;
    updated_at_ = data.updated_at;
}

bool ProviderMachine::save() {
    try {
        if (!isValid()) {
            return false;
        }
        
        DatabaseManager::MachineData data = toMachineData();
        std::string generatedId = DatabaseManager::getInstance().createMachine(data);
        
        if (!generatedId.empty()) {
            id_ = generatedId;
            return true;
        }
        
        return false;
    } catch (const std::exception& e) {
        std::cerr << "Failed to save machine: " << e.what() << std::endl;
        return false;
    }
}

bool ProviderMachine::update() {
    try {
        if (!isValid() || id_.empty()) {
            return false;
        }
        
        DatabaseManager::MachineData data = toMachineData();
        return DatabaseManager::getInstance().updateMachine(data);
    } catch (const std::exception& e) {
        std::cerr << "Failed to update machine: " << e.what() << std::endl;
        return false;
    }
}

bool ProviderMachine::remove() {
    try {
        if (id_.empty()) {
            return false;
        }
        
        return DatabaseManager::getInstance().unregisterMachine(id_);
    } catch (const std::exception& e) {
        std::cerr << "Failed to remove machine: " << e.what() << std::endl;
        return false;
    }
}

std::optional<ProviderMachine> ProviderMachine::findById(const std::string& id) {
    auto data = DatabaseManager::getInstance().findMachineById(id);
    if (data.has_value()) {
        return ProviderMachine(data.value());
    }
    return std::nullopt;
}

std::vector<ProviderMachine> ProviderMachine::findByProviderId(const std::string& provider_id) {
    auto dataList = DatabaseManager::getInstance().findMachinesByProviderId(provider_id);
    std::vector<ProviderMachine> machines;
    
    for (const auto& data : dataList) {
        machines.emplace_back(data);
    }
    
    return machines;
}

std::vector<ProviderMachine> ProviderMachine::findAvailableMachines() {
    auto dataList = DatabaseManager::getInstance().findAvailableMachines();
    std::vector<ProviderMachine> machines;
    
    for (const auto& data : dataList) {
        machines.emplace_back(data);
    }
    
    return machines;
}

bool ProviderMachine::isValid() const {
    return !provider_id_.empty() &&
           !gpu_.empty() &&
           !cpu_type_.empty() &&
           cpu_cores_ > 0 &&
           uptime_ >= 0.0 && uptime_ <= 100.0 &&
           !location_city_.empty() &&
           !location_country_.empty() &&
           !location_country_code_.empty() &&
           !location_display_.empty() &&
           pricing_hourly_ > 0.0;
}

std::string ProviderMachine::getValidationErrors() const {
    std::ostringstream errors;
    
    if (provider_id_.empty()) {
        errors << "Provider ID is required. ";
    }
    if (gpu_.empty()) {
        errors << "GPU is required. ";
    }
    if (cpu_type_.empty()) {
        errors << "CPU type is required. ";
    }
    if (cpu_cores_ <= 0) {
        errors << "CPU cores must be greater than 0. ";
    }
    if (uptime_ < 0.0 || uptime_ > 100.0) {
        errors << "Uptime must be between 0 and 100. ";
    }
    if (location_city_.empty()) {
        errors << "Location city is required. ";
    }
    if (location_country_.empty()) {
        errors << "Location country is required. ";
    }
    if (location_country_code_.empty()) {
        errors << "Location country code is required. ";
    }
    if (location_district_.empty()) {
        errors << "Location district is required. ";
    }
    if (location_display_.empty()) {
        errors << "Location display is required. ";
    }
    if (pricing_hourly_ < 0.01) {
        errors << "Pricing hourly must be at least $0.01. ";
    }
    
    return errors.str();
}

DatabaseManager::MachineData ProviderMachine::toMachineData() const {
    DatabaseManager::MachineData data;
    data.id = id_;
    data.provider_id = provider_id_;
    data.gpu = gpu_;
    data.cpu_type = cpu_type_;
    data.cpu_cores = cpu_cores_;
    data.uptime = uptime_;
    data.location_city = location_city_;
    data.location_country = location_country_;
    data.location_country_code = location_country_code_;
    data.location_district = location_district_;
    data.location_timezone = location_timezone_;
    data.location_display = location_display_;
    data.pricing_hourly = pricing_hourly_;
    data.is_available = is_available_;
    data.last_heartbeat = last_heartbeat_;
    data.status_message = status_message_;
    data.created_at = created_at_;
    data.updated_at = updated_at_;
    
    return data;
}
