#pragma once

#include <string>
#include <vector>
#include <memory>
#include <functional>
#include <drogon/drogon.h>

// Tag information structure
struct TagInfo {
    std::string name;                // "2.8.0-cuda12.9-cudnn9-runtime"
    std::string lastUpdated;        // "2025-08-06T22:08:28.74535Z"
    long long imageSize;            // 4796535825 (bytes)
    
    // Convert to JSON for API response
    Json::Value toJson() const;
};

// Simple response structure for template info
struct TemplateInfo {
    std::string imagePath;           // "pytorch/pytorch"
    std::vector<TagInfo> availableTags;  // TagInfo objects with name, lastUpdated, imageSize
    std::vector<std::string> categories;  // Repository categories like ["Languages & frameworks", "Machine learning & AI"]
    
    // Convert to JSON for API response
    Json::Value toJson() const;
};

class DockerHubService {
public:
    // Singleton pattern
    static DockerHubService& getInstance();
    
    // Main method - get template information
    void getTemplateInfo(const std::string& namespace_, 
                        const std::string& repository,
                        std::function<void(std::shared_ptr<TemplateInfo>)> callback);
    
    // Synchronous method - get template information (blocks until complete)
    std::shared_ptr<TemplateInfo> getTemplateInfoSync(const std::string& namespace_, 
                                                     const std::string& repository);
    
    // Image name validation
    static bool isValidDockerImageName(const std::string& imageName);
    static bool isValidNamespace(const std::string& namespace_);
    static bool isValidRepository(const std::string& repository);

private:
    DockerHubService();
    ~DockerHubService() = default;
    DockerHubService(const DockerHubService&) = delete;
    DockerHubService& operator=(const DockerHubService&) = delete;
    
    // HTTP client for Docker Hub API
    std::shared_ptr<drogon::HttpClient> httpClient_;
    
    // Docker Hub API endpoints
    static const std::string DOCKER_HUB_BASE_URL;
    static const std::string DOCKER_HUB_API_VERSION;
    
    // Helper methods
    void fetchFromDockerHub(const std::string& endpoint, 
                           std::function<void(std::shared_ptr<Json::Value>)> callback);
    std::vector<TagInfo> extractTagInfo(const Json::Value& tagsResponse);
    std::vector<std::string> extractCategories(const Json::Value& repoResponse);
};