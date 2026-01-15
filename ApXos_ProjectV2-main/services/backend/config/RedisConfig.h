#pragma once

namespace RedisConfig {
    // Session TTL - Industry standard: 15-30 minutes for web sessions
    constexpr int SESSION_TTL_SECONDS = 1800; // 30 minutes
    
    // Heartbeat TTL - Should be longer than heartbeat interval to allow for network delays
    constexpr int HEARTBEAT_TTL_SECONDS = 120; // 2 minutes
    
    // Connection timeout
    constexpr int CONNECTION_TIMEOUT_SECONDS = 5;
    
    // Max retry attempts
    constexpr int MAX_RETRY_ATTEMPTS = 3;
    
    // Retry delay (milliseconds)
    constexpr int RETRY_DELAY_MS = 1000;
}
