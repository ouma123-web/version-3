#pragma once

#include <string>

/**
 * FrpService - Manages the FRP server (frps) process
 * 
 * This service is responsible for:
 * - Starting the FRP server when the backend starts
 * - Stopping the FRP server when the backend shuts down
 * - Checking if the FRP server is running
 * 
 * The FRP server runs as a separate process in the same Docker container as the backend.
 */
class FrpService {
public:
    // Get singleton instance
    static FrpService& getInstance();
    
    // Start the FRP server process
    // Returns true if started successfully, false otherwise
    bool startFrpServer();
    
    // Stop the FRP server process
    void stopFrpServer();
    
    // Check if FRP server is currently running
    bool isFrpServerRunning();
    
    // Get FRP server process ID (0 if not running)
    pid_t getFrpServerPid() const { return frps_pid_; }

private:
    FrpService() = default;
    ~FrpService() = default;
    FrpService(const FrpService&) = delete;
    FrpService& operator=(const FrpService&) = delete;
    
    // Process ID of the running FRP server (0 if not running)
    pid_t frps_pid_ = 0;
    
    // Path to FRP server binary
    static constexpr const char* FRPS_BINARY = "/usr/local/bin/frps";
    
    // Path to FRP server configuration file
    static constexpr const char* FRPS_CONFIG = "/app/config/frps.toml";
};

