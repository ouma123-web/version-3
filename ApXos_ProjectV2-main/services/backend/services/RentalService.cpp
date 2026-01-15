#include "RentalService.h"
#include "database/DatabaseManager.h"
#include "utils/ValidationUtils.h"
#include "controllers/WebSocketController.h"
#include <drogon/drogon.h>
#include <iostream>
#include <chrono>
#include <iomanip>
#include <sstream>

std::string RentalService::createRental(const DatabaseManager::RentalData& rentalData) {
    try {
        return DatabaseManager::getInstance().createRental(rentalData);
    } catch (const std::exception& e) {
        std::cerr << "Failed to create rental: " << e.what() << std::endl;
        throw;
    }
}

std::optional<DatabaseManager::RentalData> RentalService::getRentalById(const std::string& id) {
    try {
        return DatabaseManager::getInstance().findRentalById(id);
    } catch (const std::exception& e) {
        std::cerr << "Failed to get rental by ID: " << e.what() << std::endl;
        return std::nullopt;
    }
}

std::vector<DatabaseManager::RentalData> RentalService::getRentalsByUserId(const std::string& userId) {
    try {
        return DatabaseManager::getInstance().findRentalsByUserId(userId);
    } catch (const std::exception& e) {
        std::cerr << "Failed to get rentals by user ID: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::RentalData> RentalService::getRentalsByProviderId(const std::string& providerId) {
    try {
        return DatabaseManager::getInstance().findRentalsByProviderId(providerId);
    } catch (const std::exception& e) {
        std::cerr << "Failed to get rentals by provider ID: " << e.what() << std::endl;
        return {};
    }
}

std::vector<DatabaseManager::RentalData> RentalService::getAllRentals() {
    try {
        return DatabaseManager::getInstance().getAllRentals();
    } catch (const std::exception& e) {
        std::cerr << "Failed to get all rentals: " << e.what() << std::endl;
        return {};
    }
}

bool RentalService::startRental(const std::string& rentalId) {
    try {
        // Get current timestamp
        auto now = std::chrono::system_clock::now();
        auto time_t = std::chrono::system_clock::to_time_t(now);
        auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(now.time_since_epoch()) % 1000;
        
        std::stringstream ss;
        ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%S");
        ss << '.' << std::setfill('0') << std::setw(3) << ms.count() << 'Z';
        std::string started_at = ss.str();
        
        return DatabaseManager::getInstance().updateRentalStartedAt(rentalId, started_at);
    } catch (const std::exception& e) {
        std::cerr << "Failed to start rental: " << e.what() << std::endl;
        return false;
    }
}

bool RentalService::stopRental(const std::string& rentalId) {
    try {
        // Get rental data first
        auto rentalData = DatabaseManager::getInstance().findRentalById(rentalId);
        if (!rentalData) {
            return false;
        }
        
        // Check if rental is already ended
        if (!rentalData->ended_at.empty()) {
            return false;
        }
        
        // Get current timestamp
        auto now = std::chrono::system_clock::now();
        auto time_t = std::chrono::system_clock::to_time_t(now);
        auto ms = std::chrono::duration_cast<std::chrono::milliseconds>(now.time_since_epoch()) % 1000;
        
        std::stringstream ss;
        ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%S");
        ss << '.' << std::setfill('0') << std::setw(3) << ms.count() << "Z";
        std::string ended_at = ss.str();
        
        // Update rental with ended_at timestamp
        bool success = DatabaseManager::getInstance().updateRentalEndedAt(rentalId, ended_at);
        if (!success) {
            return false;
        }
        
        // NOTE: Machine availability is NOT updated here automatically
        // The desktop-agent will update machine availability after container cleanup is complete
        // This ensures the machine only becomes available when:
        // 1. Container cleanup is finished
        // 2. Desktop-agent is still online (making the update call)
        
        // Broadcast rental stopped event
        try {
            auto updatedRental = DatabaseManager::getInstance().findRentalById(rentalId);
            if (updatedRental) {
                // Convert to JSON for WebSocket broadcast
                Json::Value rentalJson;
                rentalJson["id"] = updatedRental->id;
                rentalJson["provider_machine_id"] = updatedRental->provider_machine_id;
                rentalJson["provider_id"] = updatedRental->provider_id;
                rentalJson["user_id"] = updatedRental->user_id;
                rentalJson["template_id"] = updatedRental->template_id;
                rentalJson["docker_image"] = updatedRental->docker_image;
                rentalJson["created_at"] = updatedRental->created_at;
                rentalJson["updated_at"] = updatedRental->updated_at;
                rentalJson["started_at"] = updatedRental->started_at.empty() ? Json::Value::null : updatedRental->started_at;
                rentalJson["ended_at"] = updatedRental->ended_at.empty() ? Json::Value::null : updatedRental->ended_at;
                rentalJson["gpu"] = updatedRental->gpu;
                rentalJson["cpu_type"] = updatedRental->cpu_type;
                rentalJson["cpu_cores"] = updatedRental->cpu_cores;
                rentalJson["location_display"] = updatedRental->location_display;
                rentalJson["location_city"] = updatedRental->location_city;
                rentalJson["location_country"] = updatedRental->location_country;
                rentalJson["pricing_hourly"] = updatedRental->pricing_hourly;
                rentalJson["uptime"] = updatedRental->uptime;
                rentalJson["status_message"] = updatedRental->status_message;
                rentalJson["provider_username"] = updatedRental->provider_username;
                rentalJson["consumer_username"] = updatedRental->consumer_username;
                rentalJson["template_name"] = updatedRental->template_name;
                rentalJson["status"] = calculateRentalStatus(updatedRental->started_at, updatedRental->ended_at);
                
                WebSocketController::broadcastRentalStopped(rentalJson);
            }
        } catch (const std::exception& e) {
            std::cerr << "Failed to broadcast rental stopped event: " << e.what() << std::endl;
        }
        
        return true;
    } catch (const std::exception& e) {
        std::cerr << "Failed to stop rental: " << e.what() << std::endl;
        return false;
    }
}

bool RentalService::deleteRental(const std::string& id) {
    try {
        return DatabaseManager::getInstance().deleteRental(id);
    } catch (const std::exception& e) {
        std::cerr << "Failed to delete rental: " << e.what() << std::endl;
        return false;
    }
}

bool RentalService::validateRentalData(const std::string& providerMachineId, 
                                      const std::string& templateId, 
                                      const std::string& dockerImage,
                                      std::string& errorMessage) {
    // Validate provider_machine_id
    if (providerMachineId.empty()) {
        errorMessage = "Provider machine ID is required";
        return false;
    }
    
    // Validate template_id
    if (templateId.empty()) {
        errorMessage = "Template ID is required";
        return false;
    }
    
    // Validate docker_image
    if (dockerImage.empty()) {
        errorMessage = "Docker image is required";
        return false;
    }
    
    // Validate docker image format (namespace/repository:tag)
    if (dockerImage.find(':') == std::string::npos) {
        errorMessage = "Docker image must include tag (e.g., pytorch/pytorch:latest)";
        return false;
    }
    
    // Validate that machine exists and is available
    auto machineData = DatabaseManager::getInstance().findMachineById(providerMachineId);
    if (!machineData) {
        errorMessage = "Machine not found";
        return false;
    }
    
    if (!machineData->is_available) {
        errorMessage = "Machine is not available for rental";
        return false;
    }
    
    // Validate that template exists and is active
    auto templateData = DatabaseManager::getInstance().findTemplateById(templateId);
    if (!templateData) {
        errorMessage = "Template not found";
        return false;
    }
    
    if (!templateData->is_active) {
        errorMessage = "Template is not active";
        return false;
    }
    
    return true;
}

std::string RentalService::calculateRentalStatus(const std::string& startedAt, const std::string& endedAt) {
    // If ended_at is set, check if it was cancelled or completed
    if (!endedAt.empty()) {
        if (startedAt.empty()) {
            return "cancelled";  // Cancelled before starting
        } else {
            return "completed";  // Completed after starting
        }
    }
    
    // If started_at is set but ended_at is not, rental is active
    if (!startedAt.empty()) {
        return "active";
    }
    
    // If neither started_at nor ended_at is set, rental is pending
    return "pending";
}
