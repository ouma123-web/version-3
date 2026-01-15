#pragma once

#include <string>
#include <optional>
#include <vector>
#include "database/DatabaseManager.h"

class RentalService {
public:
    // Rental management
    static std::string createRental(const DatabaseManager::RentalData& rentalData);
    static std::optional<DatabaseManager::RentalData> getRentalById(const std::string& id);
    static std::vector<DatabaseManager::RentalData> getRentalsByUserId(const std::string& userId);
    static std::vector<DatabaseManager::RentalData> getRentalsByProviderId(const std::string& providerId);
    static std::vector<DatabaseManager::RentalData> getAllRentals();
    
    // Rental lifecycle management
    static bool startRental(const std::string& rentalId);
    static bool stopRental(const std::string& rentalId);
    static bool deleteRental(const std::string& rentalId);
    
    // Validation
    static bool validateRentalData(const std::string& providerMachineId, 
                                  const std::string& templateId, 
                                  const std::string& dockerImage,
                                  std::string& errorMessage);
    
    // Status calculation
    static std::string calculateRentalStatus(const std::string& startedAt, const std::string& endedAt);

private:
    // Private constructor (static class)
    RentalService() = default;
};
