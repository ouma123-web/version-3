#include "FrpService.h"
#include <cstdlib>
#include <fstream>
#include <sstream>
#include <unistd.h>
#include <signal.h>
#include <sys/wait.h>
#include <sys/types.h>
#include <sys/stat.h>
#include <iostream>
#include <cstring>
#include <cerrno>

FrpService& FrpService::getInstance() {
    static FrpService instance;
    return instance;
}

bool FrpService::startFrpServer() {
    if (frps_pid_ > 0) {
        // Check if process is still running
        if (waitpid(frps_pid_, NULL, WNOHANG) == 0) {
            // Process is still running
            std::cout << "FRP server is already running with PID: " << frps_pid_ << std::endl;
            return true;
        } else {
            // Process has exited, reset PID
            frps_pid_ = 0;
        }
    }
    
    // Check if frps binary exists
    if (access(FRPS_BINARY, X_OK) != 0) {
        std::cerr << "FRP server binary not found or not executable at: " << FRPS_BINARY << std::endl;
        return false;
    }
    
    // Check if config file exists
    if (access(FRPS_CONFIG, R_OK) != 0) {
        std::cerr << "FRP config file not found or not readable at: " << FRPS_CONFIG << std::endl;
        return false;
    }
    
    std::cout << "Starting FRP server..." << std::endl;
    std::cout << "  Binary: " << FRPS_BINARY << std::endl;
    std::cout << "  Config: " << FRPS_CONFIG << std::endl;
    
    // Fork and start frps
    pid_t pid = fork();
    if (pid == 0) {
        // Child process: exec frps
        // Redirect stdout and stderr to log file
        std::string log_file = "/app/logs/frps.log";
        // Ensure log directory exists
        std::string log_dir = "/app/logs";
        if (access(log_dir.c_str(), F_OK) != 0) {
            // Directory doesn't exist, try to create it (non-fatal)
            // Use mkdir system call instead of system() to avoid warning
            if (mkdir(log_dir.c_str(), 0755) != 0 && errno != EEXIST) {
                // Log warning but continue (non-fatal)
                std::cerr << "Warning: Could not create log directory: " << log_dir << std::endl;
            }
        }
        FILE* log_fp = fopen(log_file.c_str(), "a");
        if (log_fp) {
            dup2(fileno(log_fp), STDOUT_FILENO);
            dup2(fileno(log_fp), STDERR_FILENO);
            fclose(log_fp);
        } else {
            // Log to stderr if file open fails (non-fatal)
            std::cerr << "Warning: Could not open FRP log file: " << log_file << std::endl;
        }
        
        // Execute frps
        execl(FRPS_BINARY, "frps", "-c", FRPS_CONFIG, (char*)NULL);
        
        // Should not reach here
        std::cerr << "Failed to execute FRP server: " << strerror(errno) << std::endl;
        exit(1);
    } else if (pid > 0) {
        // Parent process: store PID
        frps_pid_ = pid;
        std::cout << "FRP server started with PID: " << frps_pid_ << std::endl;
        
        // Wait a moment to check if process started successfully
        sleep(1);
        if (waitpid(pid, NULL, WNOHANG) != 0) {
            // Process already exited (failed to start)
            std::cerr << "FRP server process exited immediately (failed to start)" << std::endl;
            frps_pid_ = 0;
            return false;
        }
        
        std::cout << "FRP server started successfully!" << std::endl;
        return true;
    } else {
        // Fork failed
        std::cerr << "Failed to fork FRP server process: " << strerror(errno) << std::endl;
        return false;
    }
}

void FrpService::stopFrpServer() {
    if (frps_pid_ > 0) {
        std::cout << "Stopping FRP server (PID: " << frps_pid_ << ")..." << std::endl;
        
        // Send SIGTERM for graceful shutdown
        if (kill(frps_pid_, SIGTERM) == 0) {
            // Wait for process to exit (with timeout)
            int status;
            int wait_count = 0;
            const int max_wait = 10; // 10 seconds timeout
            
            while (wait_count < max_wait) {
                pid_t result = waitpid(frps_pid_, &status, WNOHANG);
                if (result == frps_pid_) {
                    // Process exited
                    break;
                } else if (result == 0) {
                    // Process still running, wait a bit
                    sleep(1);
                    wait_count++;
                } else {
                    // Error or process already exited
                    break;
                }
            }
            
            // If still running after timeout, force kill
            if (waitpid(frps_pid_, NULL, WNOHANG) == 0) {
                std::cout << "FRP server did not exit gracefully, sending SIGKILL..." << std::endl;
                kill(frps_pid_, SIGKILL);
                waitpid(frps_pid_, NULL, 0);
            }
            
            std::cout << "FRP server stopped" << std::endl;
        } else {
            std::cerr << "Failed to send SIGTERM to FRP server: " << strerror(errno) << std::endl;
        }
        
        frps_pid_ = 0;
    }
}

bool FrpService::isFrpServerRunning() {
    if (frps_pid_ > 0) {
        // Check if process is still running
        if (waitpid(frps_pid_, NULL, WNOHANG) == 0) {
            return true; // Process is running
        } else {
            // Process has exited
            frps_pid_ = 0;
            return false;
        }
    }
    return false;
}

