#include <drogon/drogon.h>
#include <iostream>
#include <signal.h>
#include "database/DatabaseManager.h"
#include "services/JwtService.h"
#include "services/CorsService.h"
#include "services/DockerHubService.h"
#include "services/RedisService.h"
#include "services/FrpService.h"
#include "controllers/AuthController.h"
#include "controllers/MachineController.h"
#include "controllers/WebSocketController.h"
#include "controllers/DockerHubController.h"
#include "controllers/TemplateController.h"
#include "controllers/AdminController.h"
#include "controllers/RentalController.h"

// Signal handler for clean shutdown
static void signalHandler(int sig) {
    std::cout << "\nReceived signal " << sig << ", shutting down gracefully..." << std::endl;
    FrpService::getInstance().stopFrpServer();
    drogon::app().quit();
}

int main() {
    // Register signal handlers for clean shutdown
    signal(SIGINT, signalHandler);
    signal(SIGTERM, signalHandler);
    
    try {
        // Load configuration file first
        std::cout << "Loading config from: config/config.json" << std::endl;
        drogon::app().loadConfigFile("config/config.json");
        std::cout << "Config file loaded successfully" << std::endl;
        
        // Set server configuration (most settings are in config.json)
        drogon::app()
            .setLogLevel(trantor::Logger::kInfo)
            .setLogPath("./logs/");

        std::cout << "Starting Apxos Backend Server..." << std::endl;
        std::cout << "Server running on http://0.0.0.0:8080" << std::endl;
        std::cout << "Web Portal endpoints (Consumer + Admin):" << std::endl;
        std::cout << "  POST /api/auth/web/register" << std::endl;
        std::cout << "  POST /api/auth/web/login" << std::endl;
        std::cout << "Desktop Agent endpoints (Provider + Admin):" << std::endl;
        std::cout << "  POST /api/auth/agent/register" << std::endl;
        std::cout << "  POST /api/auth/agent/login" << std::endl;
        std::cout << "Machine endpoints:" << std::endl;
        std::cout << "  POST   /api/machine/register                    # Register machine" << std::endl;
        std::cout << "  GET    /api/machine/list                        # List provider's machines" << std::endl;
        std::cout << "  GET    /api/machine/{id}                        # Get machine details" << std::endl;
        std::cout << "  PUT    /api/machine/{id}                        # Update machine" << std::endl;
        std::cout << "  DELETE /api/machine/{id}                        # Unregister machine" << std::endl;
        std::cout << "  POST   /api/machine/{id}/heartbeat              # Send heartbeat" << std::endl;
        std::cout << "  POST   /api/machine/{id}/toggle-availability    # Toggle availability" << std::endl;
        std::cout << "Marketplace endpoints:" << std::endl;
        std::cout << "  GET  /api/machine/marketplace/list              # Browse available machines" << std::endl;
        std::cout << "  GET  /api/machine/marketplace/{id}              # View machine details" << std::endl;
        std::cout << "WebSocket endpoints:" << std::endl;
        std::cout << "  WS   /ws/machines             # Real-time machine updates" << std::endl;
        std::cout << "Template endpoints:" << std::endl;
        std::cout << "  GET  /api/templates/{namespace}/{repository}         # Get template information with available tags" << std::endl;
        std::cout << "Admin template management:" << std::endl;
        std::cout << "  POST   /api/template/create                          # Create template (admin)" << std::endl;
        std::cout << "  GET    /api/template/list                            # List all templates (admin)" << std::endl;
        std::cout << "  GET    /api/template/{id}                            # Get template details (admin)" << std::endl;
        std::cout << "  PUT    /api/template/{id}                            # Update template (admin)" << std::endl;
        std::cout << "  DELETE /api/template/{id}                            # Delete template (admin)" << std::endl;
        std::cout << "  POST   /api/template/{id}/toggle                     # Toggle template status (admin)" << std::endl;
        std::cout << "Consumer template access:" << std::endl;
        std::cout << "  GET    /api/template/active                          # Get active templates (consumers)" << std::endl;
        std::cout << "Admin user management:" << std::endl;
        std::cout << "  GET    /api/admin/users                              # List all users (admin)" << std::endl;
        std::cout << "  POST   /api/admin/users                              # Create user (admin)" << std::endl;
        std::cout << "  PUT    /api/admin/users/{id}                         # Update user (admin)" << std::endl;
        std::cout << "  DELETE /api/admin/users/{id}                         # Delete user (admin)" << std::endl;
        std::cout << "Admin machine management:" << std::endl;
        std::cout << "  GET    /api/admin/machines                           # List all machines (admin)" << std::endl;
        std::cout << "  PUT    /api/admin/machines/{id}/pricing              # Update machine pricing (admin)" << std::endl;
        std::cout << "  DELETE /api/admin/machines/{id}                      # Delete machine (admin)" << std::endl;
        std::cout << "Rental management:" << std::endl;
        std::cout << "  Web-portal (Consumer):" << std::endl;
        std::cout << "    POST   /api/rental/web/rentals                     # Create rental contract" << std::endl;
        std::cout << "    GET    /api/rental/web/rentals                     # List user's rentals" << std::endl;
        std::cout << "    GET    /api/rental/web/rentals/{id}                # Get rental details" << std::endl;
        std::cout << "    DELETE /api/rental/web/rentals/{id}                # Stop rental (cancel/end)" << std::endl;
        std::cout << "  Desktop-agent (Provider):" << std::endl;
        std::cout << "    GET    /api/rental/agent/rentals                   # List provider's rentals" << std::endl;
        std::cout << "    GET    /api/rental/agent/rentals/{id}              # Get rental details" << std::endl;
        std::cout << "    POST   /api/rental/agent/rentals/{id}/start        # Start rental execution" << std::endl;
        std::cout << "    DELETE /api/rental/agent/rentals/{id}/stop         # Stop rental execution" << std::endl;
        std::cout << "    PATCH  /api/rental/agent/rentals/{id}/status       # Update rental status" << std::endl;
        
        // Initialize database connection after app setup but before run
        std::cout << "Initializing database connection..." << std::endl;
        DatabaseManager::getInstance().initialize();
        
        // Test database connection (optional for testing)
        if (!DatabaseManager::getInstance().testConnection()) {
            std::cerr << "Database connection test failed! Continuing without database..." << std::endl;
        } else {
            std::cout << "Database connection successful!" << std::endl;
        }
        
        // Initialize JWT service
        std::cout << "Initializing JWT service..." << std::endl;
        JwtService::getInstance().initialize();
        std::cout << "JWT service initialized!" << std::endl;
        
        // Initialize CORS service
        CorsService::initialize();
        
        // Initialize Docker Hub service
        DockerHubService::getInstance();
        std::cout << "Docker Hub service initialized!" << std::endl;
        
        // Initialize Redis service
        if (RedisService::getInstance().initialize()) {
            std::cout << "Redis service initialized successfully!" << std::endl;
        } else {
            std::cerr << "Warning: Redis service initialization failed" << std::endl;
        }
        
        // Start FRP server
        std::cout << "Starting FRP server..." << std::endl;
        if (FrpService::getInstance().startFrpServer()) {
            std::cout << "FRP server started successfully!" << std::endl;
            std::cout << "  Control port: 7000" << std::endl;
            std::cout << "  HTTP port: 7001" << std::endl;
        } else {
            std::cerr << "Warning: Failed to start FRP server. Jupyter access via FRP will not work." << std::endl;
            std::cerr << "  This is not fatal - backend will continue without FRP functionality." << std::endl;
        }
        
        // Start periodic cleanup timer for dead connections
        std::cout << "Starting periodic cleanup timer..." << std::endl;
        drogon::app().getLoop()->runEvery(30.0, []() {
            ::WebSocketController::cleanupDeadConnections();
        });
        std::cout << "Periodic cleanup timer started (every 30 seconds)" << std::endl;

        // Add health check endpoint
        drogon::app().registerHandler("/health", [](const drogon::HttpRequestPtr& req,
            std::function<void(const drogon::HttpResponsePtr&)>&& callback) {
            auto resp = drogon::HttpResponse::newHttpResponse();
            resp->setStatusCode(drogon::k200OK);
            resp->setBody("OK");
            callback(resp);
        });
        
        // Run the application
        drogon::app().run();
        
        // Cleanup: Stop FRP server before exiting
        std::cout << "Shutting down..." << std::endl;
        FrpService::getInstance().stopFrpServer();
        
    } catch (const std::exception& e) {
        std::cerr << "Failed to start server: " << e.what() << std::endl;
        // Stop FRP server on error
        FrpService::getInstance().stopFrpServer();
        return 1;
    }
    
    return 0;
}