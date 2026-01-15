#include "WebSocketController.h"
#include "services/RedisService.h"
#include "services/MachineService.h"
#include "models/User.h"
#include "models/ProviderMachine.h"
#include <iostream>
#include <sstream>
#include <iomanip>
#include <chrono>

// Initialize static members
std::map<drogon::WebSocketConnectionPtr, WebSocketController::ConnectionInfo> WebSocketController::connections_;
std::mutex WebSocketController::connectionsMutex_;

void WebSocketController::handleNewConnection(const drogon::HttpRequestPtr& req,
                                            const drogon::WebSocketConnectionPtr& wsConnPtr) {
    // Extract connection parameters
    auto userIdParam = req->getParameter("user_id");
    auto machineIdParam = req->getParameter("machine_id");
    auto userTypeParam = req->getParameter("user_type");
    
    // Determine user type from parameter or default to "consumer"
    std::string userType = userTypeParam.empty() ? "consumer" : userTypeParam;
    
    // Create connection info
    ConnectionInfo info;
    info.userId = userIdParam;
    info.userType = userType;
    info.connectionType = machineIdParam.empty() ? "general" : "machine_specific";
    info.isActive = true;
    info.subscribeToRentals = true; // All connections subscribe to rental updates by default
    
    // Add machine subscription if machine_id is provided
    if (!machineIdParam.empty()) {
        info.subscribedMachines.insert(machineIdParam);
    }
    
    // Add connection to our map
    addConnection(wsConnPtr, info);
    
    std::cout << "WebSocket connected - User: " << userIdParam 
              << ", Type: " << userType 
              << ", Connection: " << info.connectionType << std::endl;
    
    // Update Redis session heartbeat if user is provided
    if (!userIdParam.empty()) {
        if (RedisService::getInstance().updateUserHeartbeat(userIdParam, 120)) {
            std::cout << "Redis session heartbeat updated for user: " << userIdParam << std::endl;
        } else {
            std::cerr << "Failed to update Redis heartbeat for user: " << userIdParam << std::endl;
        }
    }
    
    // Send subscription confirmation
    Json::Value response;
    response["type"] = "subscription_confirmed";
    response["message"] = "Successfully connected to real-time updates";
    response["connection_type"] = info.connectionType;
    response["user_type"] = userType;
    
    Json::StreamWriterBuilder writerBuilder;
    std::string responseStr = Json::writeString(writerBuilder, response);
    wsConnPtr->send(responseStr);
}

void WebSocketController::handleNewMessage(const drogon::WebSocketConnectionPtr& wsConnPtr,
                                         std::string&& message,
                                         const drogon::WebSocketMessageType& type) {
    if (type == drogon::WebSocketMessageType::Text) {
        Json::Value jsonMessage;
        Json::CharReaderBuilder builder;
        std::string errors;
        std::istringstream stream(message);
        
        if (Json::parseFromStream(builder, stream, &jsonMessage, &errors)) {
            std::string action = jsonMessage.get("action", "").asString();
            
            if (action == "subscribe") {
                // Handle subscription requests
                std::string subscribeType = jsonMessage.get("subscribe_type", "").asString();
                std::string targetId = jsonMessage.get("target_id", "").asString();
                
                auto* info = getConnectionInfo(wsConnPtr);
                if (info) {
                    if (subscribeType == "machine" && !targetId.empty()) {
                        info->subscribedMachines.insert(targetId);
                        std::cout << "User " << info->userId << " subscribed to machine " << targetId << std::endl;
                        std::cout << "User " << info->userId << " now subscribed to " << info->subscribedMachines.size() << " machines" << std::endl;
                    }
                }
                
                // Send confirmation
                Json::Value response;
                response["type"] = "subscription_confirmed";
                response["subscribe_type"] = subscribeType;
                response["target_id"] = targetId;
                
                Json::StreamWriterBuilder writerBuilder;
                std::string responseStr = Json::writeString(writerBuilder, response);
                wsConnPtr->send(responseStr);
                
            } else if (action == "unsubscribe") {
                // Handle unsubscription requests
                std::string subscribeType = jsonMessage.get("subscribe_type", "").asString();
                std::string targetId = jsonMessage.get("target_id", "").asString();
                
                auto* info = getConnectionInfo(wsConnPtr);
                if (info) {
                    if (subscribeType == "machine" && !targetId.empty()) {
                        info->subscribedMachines.erase(targetId);
                        std::cout << "User " << info->userId << " unsubscribed from machine " << targetId << std::endl;
                    }
                }
                
            } else if (action == "ping") {
                // Handle ping for heartbeat
                std::string userId = jsonMessage.get("user_id", "").asString();
                if (!userId.empty()) {
                    // Update Redis session heartbeat
                    if (RedisService::getInstance().updateUserHeartbeat(userId, 120)) {
                        std::cout << "WebSocket heartbeat updated for user " << userId << std::endl;
                    }
                }
                
                // Send pong response
                Json::Value pongResponse;
                pongResponse["type"] = "pong";
                pongResponse["timestamp"] = std::time(nullptr);
                
                Json::StreamWriterBuilder writerBuilder;
                std::string pongStr = Json::writeString(writerBuilder, pongResponse);
                wsConnPtr->send(pongStr);
                
            }
        }
    }
}

void WebSocketController::handleConnectionClosed(const drogon::WebSocketConnectionPtr& wsConnPtr) {
    auto* info = getConnectionInfo(wsConnPtr);
    if (info) {
        std::cout << "WebSocket disconnected - User: " << info->userId 
                  << ", Type: " << info->userType << std::endl;
        
        // Store user info before removing connection
        std::string userId = info->userId;
        std::string userType = info->userType;
        std::string connectionType = info->connectionType;
        std::set<std::string> subscribedMachines = info->subscribedMachines;
        
        // Remove connection from map first
        removeConnection(wsConnPtr);
        
        // Handle machine unavailability for provider disconnections
        if (userType == "provider" && !userId.empty()) {
            // Check if this provider has ANY remaining active connections
            bool hasActiveConnections = false;
            {
                std::lock_guard<std::mutex> lock(connectionsMutex_);
                for (const auto& [conn, connInfo] : connections_) {
                    if (connInfo.userId == userId && connInfo.userType == "provider" && connInfo.isActive) {
                        hasActiveConnections = true;
                        break;
                    }
                }
            }
            
            if (!hasActiveConnections) {
                // No active connections remaining - set ALL machines unavailable
                std::cout << "No active connections for provider " << userId << ", setting all machines unavailable" << std::endl;
                setMachinesUnavailableForProvider(userId);
            } else {
                // Still has active connections - only set specific machines unavailable
                std::cout << "Provider " << userId << " still has active connections, setting specific machines unavailable" << std::endl;
                for (const auto& machineId : subscribedMachines) {
                    setMachineUnavailable(machineId);
                }
            }
        }
        
        // Handle machine unavailability if this was a machine-specific connection
        if (connectionType == "machine_specific" && !subscribedMachines.empty()) {
            for (const auto& machineId : subscribedMachines) {
                setMachineUnavailable(machineId);
            }
        }
        
        // Handle user disconnection for ALL users (online/offline status)
        if (!userId.empty()) {
            checkAndHandleUserDisconnection(userId);
        }
    }
}

void WebSocketController::broadcastMachineRegistered(const Json::Value& machineData) {
    Json::Value message;
    message["type"] = "machine_registered";
    message["data"] = machineData;
    message["target"] = "all";
    
    // Broadcast to all consumers, admins, and providers
    broadcastToUserType("consumer", message);
    broadcastToUserType("provider", message);
    broadcastToAdmins(message);
}

void WebSocketController::broadcastMachineUnregistered(const std::string& machineId) {
    Json::Value message;
    message["type"] = "machine_unregistered";
    message["data"]["machine_id"] = machineId;
    message["target"] = "all";
    
    // Broadcast to all consumers, admins, and providers
    broadcastToUserType("consumer", message);
    broadcastToUserType("provider", message);
    broadcastToAdmins(message);
}

void WebSocketController::broadcastMachineUpdated(const Json::Value& machineData) {
    Json::Value message;
    message["type"] = "machine_updated";
    message["data"] = machineData;
    message["target"] = "all";
    
    // Get machine ID for targeted broadcasting
    std::string machineId = machineData.get("id", "").asString();
    
    if (!machineId.empty()) {
        // Broadcast to machine subscribers (providers who own this machine)
        broadcastToMachineSubscribers(machineId, message);
    }
    
    // Also broadcast to all consumers and admins for marketplace updates
    broadcastToUserType("consumer", message);
    broadcastToAdmins(message);
}

void WebSocketController::broadcastUserStatusChanged(const std::string& userId, bool isOnline) {
    Json::Value message;
    message["type"] = "user_status_changed";
    message["data"]["user_id"] = userId;
    message["data"]["is_online"] = isOnline;
    message["target"] = "all";
    
    // Broadcast to all connected clients
    broadcastToAll(message);
}

bool WebSocketController::isUserOnline(const std::string& userId) {
    return RedisService::getInstance().isUserOnline(userId);
}

void WebSocketController::checkAndHandleUserDisconnection(const std::string& userId) {
    // Validate userId first
    if (userId.empty() || userId.length() > 100) {
        std::cout << "Invalid userId format, skipping disconnection check: " << userId << std::endl;
        return;
    }
    
    // Check if user has any remaining active WebSocket connections
    bool hasActiveConnections = false;
    {
        std::lock_guard<std::mutex> lock(connectionsMutex_);
        for (const auto& pair : connections_) {
            if (pair.second.userId == userId && pair.second.isActive) {
                hasActiveConnections = true;
                break;
            }
        }
    }
    
    // If no active connections, mark user as offline immediately
    if (!hasActiveConnections) {
        std::cout << "No active connections for user " << userId << ", marking as offline immediately" << std::endl;
        
        // 1. Remove Redis session first
        bool redisRemoved = RedisService::getInstance().removeUserSession(userId);
        if (redisRemoved) {
            std::cout << "Redis session removed for user " << userId << " (immediate disconnect)" << std::endl;
        } else {
            std::cerr << "Failed to remove Redis session for user: " << userId << std::endl;
        }
        
        // 2. Update database (source of truth)
        bool dbUpdated = false;
        try {
            auto user = User::findById(userId);
            if (user) {
                user->setIsOnline(false);
                dbUpdated = user->update();
                if (dbUpdated) {
                    std::cout << "Database updated: user " << userId << " marked as offline" << std::endl;
                } else {
                    std::cerr << "Failed to update database for user: " << userId << std::endl;
                }
            } else {
                std::cout << "User not found in database: " << userId << std::endl;
            }
        } catch (const std::exception& e) {
            std::cerr << "Error updating user status in database: " << e.what() << std::endl;
        }
        
        // 3. Broadcast status change only if database was updated successfully
        if (dbUpdated) {
            broadcastUserStatusChanged(userId, false);
            std::cout << "Broadcasted user offline status for: " << userId << std::endl;
        } else {
            std::cerr << "Skipping broadcast due to database update failure for user: " << userId << std::endl;
        }
    } else {
        std::cout << "User " << userId << " still has active connections, keeping online status" << std::endl;
    }
}

void WebSocketController::broadcastToAll(const Json::Value& message) {
    Json::StreamWriterBuilder writerBuilder;
    std::string messageStr = Json::writeString(writerBuilder, message);
    
    // Create a copy of connections to avoid holding lock during send
    std::map<drogon::WebSocketConnectionPtr, ConnectionInfo> connectionsCopy;
    {
        std::lock_guard<std::mutex> lock(connectionsMutex_);
        connectionsCopy = connections_;
    }
    
    // Send messages without holding the lock
    for (auto it = connectionsCopy.begin(); it != connectionsCopy.end(); ++it) {
        try {
            if (it->second.isActive && it->first->connected()) {
                it->first->send(messageStr);
            }
        } catch (...) {
            // Connection is dead, will be cleaned up later
        }
    }
}

void WebSocketController::broadcastToUser(const std::string& userId, const Json::Value& message) {
    Json::StreamWriterBuilder writerBuilder;
    std::string messageStr = Json::writeString(writerBuilder, message);
    
    // Create a copy of connections to avoid holding lock during send
    std::map<drogon::WebSocketConnectionPtr, ConnectionInfo> connectionsCopy;
    {
        std::lock_guard<std::mutex> lock(connectionsMutex_);
        connectionsCopy = connections_;
    }
    
    // Send messages without holding the lock
    for (auto it = connectionsCopy.begin(); it != connectionsCopy.end(); ++it) {
        try {
            if (it->second.userId == userId && it->second.isActive && it->first->connected()) {
                it->first->send(messageStr);
            }
        } catch (...) {
            // Connection is dead, will be cleaned up later
        }
    }
}

void WebSocketController::broadcastToMachineSubscribers(const std::string& machineId, const Json::Value& message) {
    Json::StreamWriterBuilder writerBuilder;
    std::string messageStr = Json::writeString(writerBuilder, message);
    
    // Create a copy of connections to avoid holding lock during send
    std::map<drogon::WebSocketConnectionPtr, ConnectionInfo> connectionsCopy;
    {
        std::lock_guard<std::mutex> lock(connectionsMutex_);
        connectionsCopy = connections_;
    }
    
    // Send messages without holding the lock
    for (auto it = connectionsCopy.begin(); it != connectionsCopy.end(); ++it) {
        try {
            if (it->second.isActive && it->first->connected() && 
                it->second.subscribedMachines.find(machineId) != it->second.subscribedMachines.end()) {
                it->first->send(messageStr);
            }
        } catch (...) {
            // Connection is dead, will be cleaned up later
        }
    }
}

void WebSocketController::broadcastToAdmins(const Json::Value& message) {
    broadcastToUserType("admin", message);
}

void WebSocketController::broadcastToUserType(const std::string& userType, const Json::Value& message) {
    Json::StreamWriterBuilder writerBuilder;
    std::string messageStr = Json::writeString(writerBuilder, message);
    
    // Create a copy of connections to avoid holding lock during send
    std::map<drogon::WebSocketConnectionPtr, ConnectionInfo> connectionsCopy;
    {
        std::lock_guard<std::mutex> lock(connectionsMutex_);
        connectionsCopy = connections_;
    }
    
    // Send messages without holding the lock
    for (auto it = connectionsCopy.begin(); it != connectionsCopy.end(); ++it) {
        try {
            if (it->second.userType == userType && it->second.isActive && it->first->connected()) {
                it->first->send(messageStr);
            }
        } catch (...) {
            // Connection is dead, will be cleaned up later
        }
    }
}

void WebSocketController::setMachineUnavailable(const std::string& machineId) {
    try {
        // Get machine from database
        auto machine = ProviderMachine::findById(machineId);
        if (!machine) {
            std::cout << "Machine not found: " << machineId << std::endl;
            return;
        }
        
        // Check if machine is currently available
        if (machine->getIsAvailable()) {
            std::cout << "Setting machine unavailable due to disconnect: " << machineId << std::endl;
            
            // Update machine availability
            machine->setIsAvailable(false);
            machine->setStatusMessage("Provider disconnected");
            
            // Update machine in database
            if (MachineService::updateMachine(*machine)) {
                std::cout << "Successfully updated machine in database: " << machineId << std::endl;
                
                // Broadcast the availability change
                Json::Value machineData;
                machineData["id"] = machineId;
                machineData["is_available"] = false;
                machineData["status_message"] = "Provider disconnected";
                
                // Add timestamp
                auto now = std::chrono::system_clock::now();
                auto time_t = std::chrono::system_clock::to_time_t(now);
                std::stringstream ss;
                ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%SZ");
                machineData["updated_at"] = ss.str();
                
                std::cout << "Broadcasting machine availability change..." << std::endl;
                broadcastMachineUpdated(machineData);
                std::cout << "Broadcast completed" << std::endl;
            } else {
                std::cerr << "Failed to update machine availability for: " << machineId << std::endl;
            }
        } else {
            std::cout << "Machine is already unavailable, skipping update" << std::endl;
        }
    } catch (const std::exception& e) {
        std::cerr << "Error setting machine unavailable: " << e.what() << std::endl;
    }
}

void WebSocketController::setMachinesUnavailableForProvider(const std::string& providerId) {
    try {
        // Get all machines belonging to this provider
        auto machines = ProviderMachine::findByProviderId(providerId);
        
        std::cout << "Setting all machines unavailable for provider: " << providerId << std::endl;
        
        for (auto& machine : machines) {
            // Only update machines that are currently available
            if (machine.getIsAvailable()) {
                std::cout << "Setting machine unavailable due to provider disconnect: " << machine.getId() << std::endl;
                
                // Update machine availability
                machine.setIsAvailable(false);
                machine.setStatusMessage("Provider disconnected");
                
                // Update machine in database
                if (MachineService::updateMachine(machine)) {
                    std::cout << "Successfully updated machine in database: " << machine.getId() << std::endl;
                    
                    // Broadcast the availability change
                    Json::Value machineData;
                    machineData["id"] = machine.getId();
                    machineData["is_available"] = false;
                    machineData["status_message"] = "Provider disconnected";
                    
                    // Add timestamp
                    auto now = std::chrono::system_clock::now();
                    auto time_t = std::chrono::system_clock::to_time_t(now);
                    std::stringstream ss;
                    ss << std::put_time(std::gmtime(&time_t), "%Y-%m-%dT%H:%M:%SZ");
                    machineData["updated_at"] = ss.str();
                    
                    std::cout << "Broadcasting machine availability change for: " << machine.getId() << std::endl;
                    broadcastMachineUpdated(machineData);
                } else {
                    std::cerr << "Failed to update machine availability for: " << machine.getId() << std::endl;
                }
            }
        }
        
        std::cout << "Completed setting machines unavailable for provider: " << providerId << std::endl;
    } catch (const std::exception& e) {
        std::cerr << "Error setting machines unavailable for provider: " << e.what() << std::endl;
    }
}

void WebSocketController::addConnection(const drogon::WebSocketConnectionPtr& wsConnPtr, const ConnectionInfo& info) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    connections_[wsConnPtr] = info;
}

void WebSocketController::removeConnection(const drogon::WebSocketConnectionPtr& wsConnPtr) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    connections_.erase(wsConnPtr);
}

WebSocketController::ConnectionInfo* WebSocketController::getConnectionInfo(const drogon::WebSocketConnectionPtr& wsConnPtr) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    auto it = connections_.find(wsConnPtr);
    return (it != connections_.end()) ? &it->second : nullptr;
}

void WebSocketController::cleanupDeadConnections() {
    std::vector<std::string> disconnectedUsers;
    
    {
        std::lock_guard<std::mutex> lock(connectionsMutex_);
        
        for (auto it = connections_.begin(); it != connections_.end();) {
            try {
                if (!it->second.isActive || !it->first->connected()) {
                    std::cout << "Cleaning up dead connection for user: " << it->second.userId << std::endl;
                    disconnectedUsers.push_back(it->second.userId);
                    it = connections_.erase(it);
                } else {
                    ++it;
                }
            } catch (...) {
                if (it != connections_.end()) {
                    disconnectedUsers.push_back(it->second.userId);
                    it = connections_.erase(it);
                }
            }
        }
    }
    
    // Handle disconnection for users whose connections were cleaned up
    for (const auto& userId : disconnectedUsers) {
        if (!userId.empty()) {
            checkAndHandleUserDisconnection(userId);
        }
    }
}

// Rental event broadcasting methods
void WebSocketController::broadcastRentalCreated(const Json::Value& rentalData) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    
    Json::Value message;
    message["type"] = "rental_created";
    message["data"] = rentalData;
    message["timestamp"] = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()).count();
    
    std::string messageStr = message.toStyledString();
    
    for (auto& [conn, info] : connections_) {
        if (info.isActive && info.subscribeToRentals && conn->connected()) {
            try {
                conn->send(messageStr);
                std::cout << "Broadcasted rental_created to user: " << info.userId << std::endl;
            } catch (const std::exception& e) {
                std::cerr << "Failed to send rental_created to user " << info.userId << ": " << e.what() << std::endl;
            }
        }
    }
}

void WebSocketController::broadcastRentalStarted(const Json::Value& rentalData) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    
    Json::Value message;
    message["type"] = "rental_started";
    message["data"] = rentalData;
    message["timestamp"] = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()).count();
    
    std::string messageStr = message.toStyledString();
    
    for (auto& [conn, info] : connections_) {
        if (info.isActive && info.subscribeToRentals && conn->connected()) {
            try {
                conn->send(messageStr);
                std::cout << "Broadcasted rental_started to user: " << info.userId << std::endl;
            } catch (const std::exception& e) {
                std::cerr << "Failed to send rental_started to user " << info.userId << ": " << e.what() << std::endl;
            }
        }
    }
}

void WebSocketController::broadcastRentalStopped(const Json::Value& rentalData) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    
    Json::Value message;
    message["type"] = "rental_stopped";
    message["data"] = rentalData;
    message["timestamp"] = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()).count();
    
    std::string messageStr = message.toStyledString();
    
    for (auto& [conn, info] : connections_) {
        if (info.isActive && info.subscribeToRentals && conn->connected()) {
            try {
                conn->send(messageStr);
                std::cout << "Broadcasted rental_stopped to user: " << info.userId << std::endl;
            } catch (const std::exception& e) {
                std::cerr << "Failed to send rental_stopped to user " << info.userId << ": " << e.what() << std::endl;
            }
        }
    }
}

void WebSocketController::broadcastRentalUpdated(const Json::Value& rentalData) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    
    Json::Value message;
    message["type"] = "rental_updated";
    message["data"] = rentalData;
    message["timestamp"] = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()).count();
    
    std::string messageStr = message.toStyledString();
    
    for (auto& [conn, info] : connections_) {
        if (info.isActive && info.subscribeToRentals && conn->connected()) {
            try {
                conn->send(messageStr);
                std::cout << "Broadcasted rental_updated to user: " << info.userId << std::endl;
            } catch (const std::exception& e) {
                std::cerr << "Failed to send rental_updated to user " << info.userId << ": " << e.what() << std::endl;
            }
        }
    }
}

void WebSocketController::broadcastRentalProgress(const std::string& userId, const Json::Value& progressData) {
    std::lock_guard<std::mutex> lock(connectionsMutex_);
    
    Json::Value message;
    message["type"] = "rental_progress";
    message["data"] = progressData;
    message["timestamp"] = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::system_clock::now().time_since_epoch()).count();
    
    std::string messageStr = message.toStyledString();
    
    // Send progress update to the specific user (consumer who created the rental)
    for (auto& [conn, info] : connections_) {
        if (info.userId == userId && info.isActive && info.subscribeToRentals && conn->connected()) {
            try {
                conn->send(messageStr);
                std::cout << "Broadcasted rental_progress to user: " << userId << std::endl;
            } catch (const std::exception& e) {
                std::cerr << "Failed to send rental_progress to user " << userId << ": " << e.what() << std::endl;
            }
        }
    }
}
