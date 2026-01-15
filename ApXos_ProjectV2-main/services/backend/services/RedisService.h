#pragma once

#include <hiredis/hiredis.h>
#include <string>
#include <memory>
#include <mutex>
#include <functional>
#include <vector>

class RedisService {
private:
    static std::unique_ptr<RedisService> instance_;
    static std::mutex instance_mutex_;
    
    redisContext* redisContext_;
    std::mutex redisMutex_;
    
    RedisService();
    
public:
    // Singleton pattern
    static RedisService& getInstance();
    
    // Initialize Redis connection
    bool initialize();
    
    // Session management
    bool setUserSession(const std::string& userId, const std::string& sessionId, 
                       const std::string& clientType, int ttlSeconds = 3600);
    bool updateUserHeartbeat(const std::string& userId, int ttlSeconds = 3600);
    bool removeUserSession(const std::string& userId);
    bool isUserOnline(const std::string& userId);
    std::string getUserSessionId(const std::string& userId);
    std::string getUserClientType(const std::string& userId);
    
    // Batch operations
    std::vector<std::string> getAllOnlineUsers();
    bool setMultipleUsersOffline(const std::vector<std::string>& userIds);
    
    // Utility methods
    bool ping();
    void printRedisInfo();
    
    // Async operations
    void setUserSessionAsync(const std::string& userId, const std::string& sessionId,
                           const std::string& clientType, int ttlSeconds,
                           std::function<void(bool)> callback);
    void isUserOnlineAsync(const std::string& userId, 
                          std::function<void(bool)> callback);
    void removeUserSessionAsync(const std::string& userId,
                               std::function<void(bool)> callback);
};
