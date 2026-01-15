#include "DockerHubService.h"
#include <drogon/drogon.h>
#include <json/json.h>
#include <algorithm>
#include <stdexcept>
#include <future>
#include <chrono>

const std::string DockerHubService::DOCKER_HUB_BASE_URL = "https://registry.hub.docker.com";
const std::string DockerHubService::DOCKER_HUB_API_VERSION = "/v2";

DockerHubService& DockerHubService::getInstance() {
    static DockerHubService instance;
    return instance;
}

DockerHubService::DockerHubService() {
    // Initialize HTTP client for Docker Hub API
    httpClient_ = drogon::HttpClient::newHttpClient(DOCKER_HUB_BASE_URL);
}

void DockerHubService::getTemplateInfo(const std::string& namespace_, 
                                      const std::string& repository,
                                      std::function<void(std::shared_ptr<TemplateInfo>)> callback) {
    // Validate inputs
    if (!isValidNamespace(namespace_) || !isValidRepository(repository)) {
        LOG_ERROR << "Invalid namespace or repository: " << namespace_ << "/" << repository;
        callback(nullptr);
        return;
    }
    
    // Build image path
    std::string imagePath = namespace_ + "/" + repository;
    LOG_INFO << "Fetching template info for: " << imagePath;
    
    // Fetch repository info first (for validation)
    std::string repoEndpoint = DOCKER_HUB_API_VERSION + "/repositories/" + namespace_ + "/" + repository;
    
    fetchFromDockerHub(repoEndpoint, [this, imagePath, namespace_, repository, callback](std::shared_ptr<Json::Value> repoResponse) {
        // Now fetch tags with pagination (max 50)
        std::string tagsEndpoint = DOCKER_HUB_API_VERSION + "/repositories/" + namespace_ + "/" + repository + "/tags?page_size=50";
        
        fetchFromDockerHub(tagsEndpoint, [this, imagePath, repoResponse, callback](std::shared_ptr<Json::Value> tagsResponse) {
            try {
                if (!tagsResponse || tagsResponse->isNull()) {
                    LOG_ERROR << "Failed to fetch tags from Docker Hub for " << imagePath;
                    callback(nullptr);
                    return;
                }
                
                // Create template info response
                auto templateInfo = std::make_shared<TemplateInfo>();
                templateInfo->imagePath = imagePath;
                templateInfo->availableTags = extractTagInfo(*tagsResponse);
                
                // Extract categories from repository response
                if (repoResponse && !repoResponse->isNull()) {
                    templateInfo->categories = extractCategories(*repoResponse);
                }
                
                LOG_INFO << "Successfully fetched template info for " << imagePath << " with " << templateInfo->availableTags.size() << " tags";
                callback(templateInfo);
                
            } catch (const std::exception& e) {
                LOG_ERROR << "Error processing template info for " << imagePath << ": " << e.what();
                callback(nullptr);
            }
        });
    });
}

bool DockerHubService::isValidDockerImageName(const std::string& imageName) {
    if (imageName.empty()) {
        return false;
    }
    
    // Docker image name format: namespace/repository
    size_t slashPos = imageName.find('/');
    if (slashPos == std::string::npos || slashPos == 0) {
        return false; // Must have namespace/repository format
    }
    
    std::string namespace_ = imageName.substr(0, slashPos);
    std::string repository = imageName.substr(slashPos + 1);
    
    return isValidNamespace(namespace_) && isValidRepository(repository);
}

bool DockerHubService::isValidNamespace(const std::string& namespace_) {
    if (namespace_.empty() || namespace_.length() > 255) {
        return false;
    }
    
    // Check for valid characters (alphanumeric, hyphens, underscores, dots)
    for (char c : namespace_) {
        if (!std::isalnum(c) && c != '-' && c != '_' && c != '.') {
            return false;
        }
    }
    
    return true;
}

bool DockerHubService::isValidRepository(const std::string& repository) {
    if (repository.empty() || repository.length() > 255) {
        return false;
    }
    
    // Check for valid characters (alphanumeric, hyphens, underscores, dots, colons)
    for (char c : repository) {
        if (!std::isalnum(c) && c != '-' && c != '_' && c != '.' && c != ':') {
            return false;
        }
    }
    
    return true;
}

void DockerHubService::fetchFromDockerHub(const std::string& endpoint, 
                                         std::function<void(std::shared_ptr<Json::Value>)> callback) {
    try {
        // Create HTTP request
        auto req = drogon::HttpRequest::newHttpRequest();
        req->setMethod(drogon::Get);
        req->setPath(endpoint);
        req->addHeader("Accept", "application/json");
        req->addHeader("User-Agent", "Apxos-Backend/1.0");
        
        LOG_INFO << "Making Docker Hub API request to: " << DOCKER_HUB_BASE_URL << endpoint;
        
        // Send async request
        httpClient_->sendRequest(req, [callback](drogon::ReqResult result, const drogon::HttpResponsePtr& resp) {
            try {
                if (result != drogon::ReqResult::Ok) {
                    LOG_ERROR << "Docker Hub API request failed with result: " << static_cast<int>(result);
                    callback(nullptr);
                    return;
                }
                
                if (resp->statusCode() != 200) {
                    LOG_ERROR << "Docker Hub API error: " << resp->statusCode() << " - " << resp->body();
                    callback(nullptr);
                    return;
                }
                
                // Parse JSON response
                auto json = std::make_shared<Json::Value>();
                Json::Reader reader;
                std::string bodyStr(resp->body());
                
                if (!reader.parse(bodyStr, *json)) {
                    LOG_ERROR << "Failed to parse Docker Hub API response: " << reader.getFormattedErrorMessages();
                    callback(nullptr);
                    return;
                }
                
                LOG_INFO << "Successfully fetched Docker Hub API response";
                callback(json);
                
            } catch (const std::exception& e) {
                LOG_ERROR << "Error processing Docker Hub API response: " << e.what();
                callback(nullptr);
            }
        });
        
    } catch (const std::exception& e) {
        LOG_ERROR << "Error making Docker Hub API request: " << e.what();
        callback(nullptr);
    }
}

std::vector<TagInfo> DockerHubService::extractTagInfo(const Json::Value& tagsResponse) {
    std::vector<TagInfo> tagInfos;
    
    if (tagsResponse.isMember("results") && tagsResponse["results"].isArray()) {
        const auto& results = tagsResponse["results"];
        for (const auto& tagJson : results) {
            if (tagJson.isMember("name") && tagJson["name"].isString()) {
                TagInfo tagInfo;
                tagInfo.name = tagJson["name"].asString();
                
                // Extract last_updated
                if (tagJson.isMember("last_updated") && tagJson["last_updated"].isString()) {
                    tagInfo.lastUpdated = tagJson["last_updated"].asString();
                } else {
                    tagInfo.lastUpdated = "";
                }
                
                // Extract image size from images array (first image)
                if (tagJson.isMember("images") && tagJson["images"].isArray() && 
                    tagJson["images"].size() > 0) {
                    const auto& firstImage = tagJson["images"][0];
                    if (firstImage.isMember("size") && firstImage["size"].isInt64()) {
                        tagInfo.imageSize = firstImage["size"].asInt64();
                    } else {
                        tagInfo.imageSize = 0;
                    }
                } else {
                    tagInfo.imageSize = 0;
                }
                
                tagInfos.push_back(tagInfo);
            }
        }
    }
    
    return tagInfos;
}

std::vector<std::string> DockerHubService::extractCategories(const Json::Value& repoResponse) {
    std::vector<std::string> categories;
    
    if (repoResponse.isMember("categories") && repoResponse["categories"].isArray()) {
        for (const auto& category : repoResponse["categories"]) {
            if (category.isMember("name") && category["name"].isString()) {
                std::string categoryName = category["name"].asString();
                categories.push_back(categoryName);
            }
        }
    }
    
    return categories;
}

Json::Value TagInfo::toJson() const {
    Json::Value json;
    json["name"] = name;
    json["lastUpdated"] = lastUpdated;
    json["imageSize"] = static_cast<Json::Int64>(imageSize);
    return json;
}

Json::Value TemplateInfo::toJson() const {
    Json::Value json;
    json["imagePath"] = imagePath;
    
    Json::Value tagsArray(Json::arrayValue);
    for (const auto& tag : availableTags) {
        tagsArray.append(tag.toJson());
    }
    json["availableTags"] = tagsArray;
    
    // Add categories
    Json::Value categoriesArray(Json::arrayValue);
    for (const auto& category : categories) {
        categoriesArray.append(category);
    }
    json["categories"] = categoriesArray;
    
    
    return json;
}

std::shared_ptr<TemplateInfo> DockerHubService::getTemplateInfoSync(const std::string& namespace_, 
                                                                   const std::string& repository) {
    // Use a promise to make the async call synchronous
    std::promise<std::shared_ptr<TemplateInfo>> promise;
    std::future<std::shared_ptr<TemplateInfo>> future = promise.get_future();
    
    getTemplateInfo(namespace_, repository, [&promise](std::shared_ptr<TemplateInfo> templateInfo) {
        promise.set_value(templateInfo);
    });
    
    // Wait for the result (with timeout)
    auto status = future.wait_for(std::chrono::seconds(10));
    if (status == std::future_status::timeout) {
        LOG_ERROR << "Timeout waiting for Docker Hub response for " << namespace_ << "/" << repository;
        return nullptr;
    }
    
    return future.get();
}