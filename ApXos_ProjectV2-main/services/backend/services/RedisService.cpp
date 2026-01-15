#include "RedisService.h"
#include "../config/RedisConfig.h"
#include <iostream>
#include <sstream>
#include <cstring>

// Static member definitions
std::unique_ptr<RedisService> RedisService::instance_ = nullptr;
std::mutex RedisService::instance_mutex_;

RedisService::RedisService() : redisContext_(nullptr) {
    // Constructor - Redis context will be initialized in initialize()
}

RedisService& RedisService::getInstance() {
    std::lock_guard<std::mutex> lock(instance_mutex_);
    if (!instance_) {
        instance_ = std::unique_ptr<RedisService>(new RedisService());
    }
    return *instance_;
}

bool RedisService::initialize() {
    try {
        // Connect to Redis server with timeout
        struct timeval timeout = { RedisConfig::CONNECTION_TIMEOUT_SECONDS, 0 };
        redisContext_ = redisConnectWithTimeout("redis", 6379, timeout);
        
        if (redisContext_ == nullptr || redisContext_->err) {
            if (redisContext_) {
                std::cerr << "Redis connection error: " << redisContext_->errstr << std::endl;
                redisFree(redisContext_);
                redisContext_ = nullptr;
            } else {
                std::cerr << "Cannot allocate Redis context" << std::endl;
            }
            return false;
        }
        
        // Set keepalive for connection
        redisEnableKeepAlive(redisContext_);
        
        // Test connection with ping
        if (!ping()) {
            std::cerr << "Failed to connect to Redis" << std::endl;
            return false;
        }
        
        std::cout << "Redis service initialized successfully" << std::endl;
        return true;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to initialize Redis service: " << e.what() << std::endl;
        return false;
    }
}

bool RedisService::setUserSession(const std::string& userId, const std::string& sessionId,
                                 const std::string& clientType, int ttlSeconds) {
    try {
        if (!redisContext_) {
            std::cerr << "Redis context not initialized" << std::endl;
            return false;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        // Use configured TTL instead of parameter
        int sessionTtl = RedisConfig::SESSION_TTL_SECONDS;
        
        std::cout << "Creating Redis session for user " << userId << " with TTL " << sessionTtl << " seconds" << std::endl;
        
        // Set session data with TTL using Hiredis
        redisReply* reply1 = (redisReply*)redisCommand(redisContext_, 
            "SETEX session:%s %d %s", userId.c_str(), sessionTtl, sessionId.c_str());
        redisReply* reply2 = (redisReply*)redisCommand(redisContext_, 
            "SETEX user:%s:status %d online", userId.c_str(), sessionTtl);
        redisReply* reply3 = (redisReply*)redisCommand(redisContext_, 
            "SETEX user:%s:client_type %d %s", userId.c_str(), sessionTtl, clientType.c_str());
        
        bool success = (reply1 && reply1->type == REDIS_REPLY_STATUS && strcmp(reply1->str, "OK") == 0) &&
                      (reply2 && reply2->type == REDIS_REPLY_STATUS && strcmp(reply2->str, "OK") == 0) &&
                      (reply3 && reply3->type == REDIS_REPLY_STATUS && strcmp(reply3->str, "OK") == 0);
        
        if (success) {
            std::cout << "Redis session created successfully for user " << userId << std::endl;
        } else {
            std::cerr << "Failed to create Redis session for user " << userId << std::endl;
        }
        
        if (reply1) freeReplyObject(reply1);
        if (reply2) freeReplyObject(reply2);
        if (reply3) freeReplyObject(reply3);
        
        return success;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to set user session: " << e.what() << std::endl;
        return false;
    }
}

bool RedisService::updateUserHeartbeat(const std::string& userId, int ttlSeconds) {
    try {
        if (!redisContext_) {
            return false;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        // Use configured heartbeat TTL
        int heartbeatTtl = RedisConfig::HEARTBEAT_TTL_SECONDS;
        
        // Check if session exists first
        redisReply* checkReply = (redisReply*)redisCommand(redisContext_, "EXISTS session:%s", userId.c_str());
        bool sessionExists = (checkReply && checkReply->type == REDIS_REPLY_INTEGER && checkReply->integer == 1);
        if (checkReply) freeReplyObject(checkReply);
        
        if (!sessionExists) {
            std::cout << "No existing session found for user " << userId << " during heartbeat" << std::endl;
            return false;
        }
        
        // Update TTL for existing keys
        redisReply* reply1 = (redisReply*)redisCommand(redisContext_, 
            "EXPIRE session:%s %d", userId.c_str(), heartbeatTtl);
        redisReply* reply2 = (redisReply*)redisCommand(redisContext_, 
            "EXPIRE user:%s:status %d", userId.c_str(), heartbeatTtl);
        redisReply* reply3 = (redisReply*)redisCommand(redisContext_, 
            "EXPIRE user:%s:client_type %d", userId.c_str(), heartbeatTtl);
        
        bool success = (reply1 && reply1->type == REDIS_REPLY_INTEGER && reply1->integer == 1) &&
                      (reply2 && reply2->type == REDIS_REPLY_INTEGER && reply2->integer == 1) &&
                      (reply3 && reply3->type == REDIS_REPLY_INTEGER && reply3->integer == 1);
        
        if (success) {
            std::cout << "Heartbeat updated for user " << userId << " (TTL: " << heartbeatTtl << "s)" << std::endl;
        } else {
            std::cerr << "Failed to update heartbeat for user " << userId << std::endl;
        }
        
        if (reply1) freeReplyObject(reply1);
        if (reply2) freeReplyObject(reply2);
        if (reply3) freeReplyObject(reply3);
        
        return success;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to update user heartbeat: " << e.what() << std::endl;
        return false;
    }
}

bool RedisService::removeUserSession(const std::string& userId) {
    try {
        if (!redisContext_) {
            return false;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        // Remove all user-related keys
        redisReply* reply1 = (redisReply*)redisCommand(redisContext_, "DEL session:%s", userId.c_str());
        redisReply* reply2 = (redisReply*)redisCommand(redisContext_, "DEL user:%s:status", userId.c_str());
        redisReply* reply3 = (redisReply*)redisCommand(redisContext_, "DEL user:%s:client_type", userId.c_str());
        
        bool success = (reply1 && reply1->type == REDIS_REPLY_INTEGER) &&
                      (reply2 && reply2->type == REDIS_REPLY_INTEGER) &&
                      (reply3 && reply3->type == REDIS_REPLY_INTEGER);
        
        if (reply1) freeReplyObject(reply1);
        if (reply2) freeReplyObject(reply2);
        if (reply3) freeReplyObject(reply3);
        
        return success;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to remove user session: " << e.what() << std::endl;
        return false;
    }
}

bool RedisService::isUserOnline(const std::string& userId) {
    try {
        if (!redisContext_) {
            return false;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        redisReply* reply = (redisReply*)redisCommand(redisContext_, "EXISTS session:%s", userId.c_str());
        bool exists = (reply && reply->type == REDIS_REPLY_INTEGER && reply->integer == 1);
        
        if (reply) freeReplyObject(reply);
        return exists;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to check user online status: " << e.what() << std::endl;
        return false;
    }
}

std::string RedisService::getUserSessionId(const std::string& userId) {
    try {
        if (!redisContext_) {
            return "";
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        redisReply* reply = (redisReply*)redisCommand(redisContext_, "GET session:%s", userId.c_str());
        std::string sessionId = "";
        
        if (reply && reply->type == REDIS_REPLY_STRING) {
            sessionId = std::string(reply->str);
        }
        
        if (reply) freeReplyObject(reply);
        return sessionId;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get user session ID: " << e.what() << std::endl;
        return "";
    }
}

std::string RedisService::getUserClientType(const std::string& userId) {
    try {
        if (!redisContext_) {
            return "";
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        redisReply* reply = (redisReply*)redisCommand(redisContext_, "GET user:%s:client_type", userId.c_str());
        std::string clientType = "";
        
        if (reply && reply->type == REDIS_REPLY_STRING) {
            clientType = std::string(reply->str);
        }
        
        if (reply) freeReplyObject(reply);
        return clientType;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get user client type: " << e.what() << std::endl;
        return "";
    }
}

std::vector<std::string> RedisService::getAllOnlineUsers() {
    std::vector<std::string> onlineUsers;
    try {
        if (!redisContext_) {
            return onlineUsers;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        redisReply* reply = (redisReply*)redisCommand(redisContext_, "KEYS session:*");
        if (reply && reply->type == REDIS_REPLY_ARRAY) {
            for (size_t i = 0; i < reply->elements; i++) {
                if (reply->element[i]->type == REDIS_REPLY_STRING) {
                    std::string key = std::string(reply->element[i]->str);
                    if (key.substr(0, 8) == "session:") {
                        onlineUsers.push_back(key.substr(8)); // Remove "session:" prefix
                    }
                }
            }
        }
        
        if (reply) freeReplyObject(reply);
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get all online users: " << e.what() << std::endl;
    }
    
    return onlineUsers;
}

bool RedisService::setMultipleUsersOffline(const std::vector<std::string>& userIds) {
    try {
        if (!redisContext_) {
            return false;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        for (const auto& userId : userIds) {
            removeUserSession(userId);
        }
        
        return true;
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to set multiple users offline: " << e.what() << std::endl;
        return false;
    }
}

bool RedisService::ping() {
    try {
        if (!redisContext_) {
            return false;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        redisReply* reply = (redisReply*)redisCommand(redisContext_, "PING");
        bool success = (reply && reply->type == REDIS_REPLY_STATUS && strcmp(reply->str, "PONG") == 0);
        
        if (reply) freeReplyObject(reply);
        return success;
        
    } catch (const std::exception& e) {
        std::cerr << "Redis ping failed: " << e.what() << std::endl;
        return false;
    }
}

void RedisService::printRedisInfo() {
    try {
        if (!redisContext_) {
            std::cout << "Redis context not initialized" << std::endl;
            return;
        }
        
        std::lock_guard<std::mutex> lock(redisMutex_);
        
        redisReply* reply = (redisReply*)redisCommand(redisContext_, "INFO server");
        if (reply && reply->type == REDIS_REPLY_STRING) {
            std::cout << "Redis Server Info:" << std::endl;
            std::cout << reply->str << std::endl;
        }
        
        if (reply) freeReplyObject(reply);
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to get Redis info: " << e.what() << std::endl;
    }
}

// Async operations (simplified - just call sync versions for now)
void RedisService::setUserSessionAsync(const std::string& userId, const std::string& sessionId,
                                      const std::string& clientType, int ttlSeconds,
                                      std::function<void(bool)> callback) {
    bool success = setUserSession(userId, sessionId, clientType, ttlSeconds);
    callback(success);
}

void RedisService::isUserOnlineAsync(const std::string& userId, 
                                   std::function<void(bool)> callback) {
    bool online = isUserOnline(userId);
    callback(online);
}

void RedisService::removeUserSessionAsync(const std::string& userId,
                                        std::function<void(bool)> callback) {
    bool success = removeUserSession(userId);
    callback(success);
}