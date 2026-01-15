#pragma once

#include <drogon/WebSocketController.h>
#include <drogon/HttpRequest.h>
#include <drogon/WebSocketConnection.h>
#include <memory>
#include <set>
#include <map>
#include <mutex>
#include <json/json.h>

class WebSocketController : public drogon::WebSocketController<WebSocketController> {
public:
    WS_PATH_LIST_BEGIN
        WS_PATH_ADD("/ws/machines");
    WS_PATH_LIST_END

    void handleNewConnection(const drogon::HttpRequestPtr& req,
                           const drogon::WebSocketConnectionPtr& wsConnPtr) override;

    void handleNewMessage(const drogon::WebSocketConnectionPtr& wsConnPtr,
                         std::string&& message,
                         const drogon::WebSocketMessageType& type) override;
    

    void handleConnectionClosed(const drogon::WebSocketConnectionPtr& wsConnPtr) override;

    // Smart message routing methods
    static void broadcastMachineRegistered(const Json::Value& machineData);
    static void broadcastMachineUnregistered(const std::string& machineId);
    static void broadcastMachineUpdated(const Json::Value& machineData);
    static void broadcastUserStatusChanged(const std::string& userId, bool isOnline);
    
    // Rental event broadcasting methods
    static void broadcastRentalCreated(const Json::Value& rentalData);
    static void broadcastRentalStarted(const Json::Value& rentalData);
    static void broadcastRentalStopped(const Json::Value& rentalData);
    static void broadcastRentalUpdated(const Json::Value& rentalData);
    static void broadcastRentalProgress(const std::string& userId, const Json::Value& progressData);
    
    
    // Utility methods
    static bool isUserOnline(const std::string& userId);
    static void checkAndHandleUserDisconnection(const std::string& userId);
    static void cleanupDeadConnections();

private:
    // Connection information structure
    struct ConnectionInfo {
        std::string userId;
        std::string userType; // "provider", "consumer", "admin"
        std::set<std::string> subscribedMachines; // Machines this user cares about
        std::string connectionType; // "general", "machine_specific"
        bool isActive;
        bool subscribeToRentals; // Whether this connection wants rental updates
    };
    
    // Single connection map with all information
    static std::map<drogon::WebSocketConnectionPtr, ConnectionInfo> connections_;
    static std::mutex connectionsMutex_;
    
    // Smart message routing
    static void broadcastToAll(const Json::Value& message);
    static void broadcastToUser(const std::string& userId, const Json::Value& message);
    static void broadcastToMachineSubscribers(const std::string& machineId, const Json::Value& message);
    static void broadcastToAdmins(const Json::Value& message);
    static void broadcastToUserType(const std::string& userType, const Json::Value& message);
    
    // Machine availability management
    static void setMachineUnavailable(const std::string& machineId);
    static void setMachinesUnavailableForProvider(const std::string& providerId);
    
    // Connection management
    static void addConnection(const drogon::WebSocketConnectionPtr& wsConnPtr, const ConnectionInfo& info);
    static void removeConnection(const drogon::WebSocketConnectionPtr& wsConnPtr);
    static ConnectionInfo* getConnectionInfo(const drogon::WebSocketConnectionPtr& wsConnPtr);
};
