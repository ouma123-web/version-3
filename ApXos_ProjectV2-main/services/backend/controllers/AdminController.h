#pragma once

#include <drogon/HttpController.h>
#include <drogon/HttpRequest.h>
#include <drogon/HttpResponse.h>
#include <functional>
#include <string>
#include <map>
#include "models/User.h" // Include User model for UserData
#include "database/DatabaseManager.h" // Include DatabaseManager for MachineData
#include "services/RentalService.h" // Include RentalService for rental operations

class AdminController : public drogon::HttpController<AdminController> {
public:
    METHOD_LIST_BEGIN
        // Admin user management endpoints
        ADD_METHOD_TO(AdminController::getAllUsers, "/api/admin/users", drogon::Get);
        ADD_METHOD_TO(AdminController::createUser, "/api/admin/users", drogon::Post);
        ADD_METHOD_TO(AdminController::updateUser, "/api/admin/users/{id}", drogon::Put);
        ADD_METHOD_TO(AdminController::deleteUser, "/api/admin/users/{id}", drogon::Delete);
        
        // Admin machine management endpoints
        ADD_METHOD_TO(AdminController::getAllMachines, "/api/admin/machines", drogon::Get);
        ADD_METHOD_TO(AdminController::updateMachinePricing, "/api/admin/machines/{id}/pricing", drogon::Put);
        ADD_METHOD_TO(AdminController::toggleMachineAvailability, "/api/admin/machines/{id}/toggle-availability", drogon::Post);
        ADD_METHOD_TO(AdminController::deleteMachine, "/api/admin/machines/{id}", drogon::Delete);
        ADD_METHOD_TO(AdminController::checkProviderOnlineStatus, "/api/admin/providers/{id}/online-status", drogon::Get);
        
        // Admin rental management endpoints
        ADD_METHOD_TO(AdminController::getAllRentals, "/api/admin/rentals", drogon::Get);
        ADD_METHOD_TO(AdminController::stopRental, "/api/admin/rentals/{id}", drogon::Delete);
    METHOD_LIST_END
    
    // Get all users (admin only)
    void getAllUsers(const drogon::HttpRequestPtr& req, 
                    std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Create user (admin only)
    void createUser(const drogon::HttpRequestPtr& req, 
                   std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Update user (admin only)
    void updateUser(const drogon::HttpRequestPtr& req, 
                   std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                   const std::string& id);
    
    // Delete user (admin only)
    void deleteUser(const drogon::HttpRequestPtr& req, 
                   std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                   const std::string& id);
    
    // Get all machines (admin only)
    void getAllMachines(const drogon::HttpRequestPtr& req, 
                       std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Update machine pricing (admin only)
    void updateMachinePricing(const drogon::HttpRequestPtr& req, 
                             std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                             const std::string& id);
    
    // Toggle machine availability (admin only)
    void toggleMachineAvailability(const drogon::HttpRequestPtr& req, 
                                  std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                  const std::string& id);
    
    // Delete machine (admin only)
    void deleteMachine(const drogon::HttpRequestPtr& req, 
                      std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                      const std::string& id);
    
    // Check provider online status (admin only)
    void checkProviderOnlineStatus(const drogon::HttpRequestPtr& req, 
                                  std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                                  const std::string& id);
    
    // Get all rentals (admin only)
    void getAllRentals(const drogon::HttpRequestPtr& req, 
                      std::function<void(const drogon::HttpResponsePtr&)>&& callback);
    
    // Stop any rental (admin only)
    void stopRental(const drogon::HttpRequestPtr& req, 
                   std::function<void(const drogon::HttpResponsePtr&)>&& callback,
                   const std::string& id);
    
private:
    // Helper methods
    drogon::HttpResponsePtr createSuccessResponse(const std::string& message, const Json::Value& data = Json::Value());
    drogon::HttpResponsePtr createErrorResponse(const std::string& error, const std::string& message);
    drogon::HttpResponsePtr createValidationErrorResponse(const std::map<std::string, std::string>& fieldErrors);
    Json::Value createUserResponse(const std::string& id, const std::string& username, 
                                  const std::string& email, const std::string& userType,
                                  const std::string& firstName, const std::string& lastName,
                                  const std::string& createdAt, bool isOnline);
    Json::Value createMachineResponse(const DatabaseManager::MachineData& machine);
    Json::Value createRentalResponse(const DatabaseManager::RentalData& rental);
};
