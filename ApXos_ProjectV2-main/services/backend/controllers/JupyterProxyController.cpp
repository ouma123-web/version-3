#include "JupyterProxyController.h"
#include "database/DatabaseManager.h"
#include "services/JwtService.h"
#include <drogon/drogon.h>
#include <iostream>
#include <sstream>
#include <algorithm>
#include <cctype>
#include <optional>
#include <vector>

void JupyterProxyController::proxyRequest(
    const drogon::HttpRequestPtr& req,
    std::function<void(const drogon::HttpResponsePtr&)>&& callback,
    const std::string& rental_id,
    const std::string& path) {
    
    try {
        // 0. Validate rental_id format (UUID v4)
        // UUID format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
        // where x is hexadecimal and y is one of 8, 9, a, b
        if (rental_id.empty() || rental_id.length() != 36) {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid rental ID format: must be 36 characters"));
            return;
        }
        // Check UUID format: 8-4-4-4-12 hex digits separated by hyphens
        std::string uuid_lower = rental_id;
        std::transform(uuid_lower.begin(), uuid_lower.end(), uuid_lower.begin(), ::tolower);
        if (uuid_lower.find_first_not_of("0123456789abcdef-") != std::string::npos ||
            uuid_lower[8] != '-' || uuid_lower[13] != '-' || 
            uuid_lower[18] != '-' || uuid_lower[23] != '-') {
            callback(createErrorResponse("INVALID_REQUEST", "Invalid rental ID format: must be a valid UUID"));
            return;
        }
        
        // 1. Extract and validate JWT token
        std::string token = extractJwtToken(req);
        if (token.empty()) {
            callback(createErrorResponse("UNAUTHORIZED", "Missing JWT token. Please provide token in Authorization header or query parameter."));
            return;
        }
        
        auto userData = validateJwtAndGetUser(token);
        if (!userData) {
            callback(createErrorResponse("UNAUTHORIZED", "Invalid or expired JWT token"));
            return;
        }
        
        // 2. Check rental ownership and status
        if (!checkRentalOwnership(rental_id, userData->id)) {
            // Get rental details to provide more specific error message
            auto rentalData = DatabaseManager::getInstance().findRentalById(rental_id);
            if (!rentalData) {
                callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
                return;
            }
            
            // Check specific failure reason
            if (rentalData->user_id != userData->id) {
                callback(createErrorResponse("FORBIDDEN", "You don't have permission to access this rental's Jupyter Notebook"));
            } else if (rentalData->started_at.empty() || !rentalData->ended_at.empty()) {
                // Rental is not active (pending, cancelled, or completed)
                callback(createErrorResponse("RENTAL_NOT_ACTIVE", "This rental is not currently active. Jupyter Notebook is only available for active rentals."));
            } else if (rentalData->jupyter_token.empty()) {
                callback(createErrorResponse("JUPYTER_NOT_READY", "Jupyter Notebook is not ready yet. Please wait for the container to finish setting up."));
            } else {
                callback(createErrorResponse("FORBIDDEN", "You don't have permission to access this rental's Jupyter Notebook"));
            }
            return;
        }
        
        // 3. Get rental data for FRP URL and Jupyter token
        auto rentalData = DatabaseManager::getInstance().findRentalById(rental_id);
        if (!rentalData) {
            callback(createErrorResponse("RENTAL_NOT_FOUND", "Rental not found"));
            return;
        }
        
        std::string frp_url = rentalData->frp_url;
        if (frp_url.empty()) {
            callback(createErrorResponse("SERVICE_UNAVAILABLE", "Jupyter service is not ready yet. FRP URL not available."));
            return;
        }
        
        // 4. Filter query parameters - remove jwt_token (only needed for proxy validation)
        // Keep token and all other parameters for Jupyter
        // If token is missing, get it from rental data
        std::string original_query = req->query();
        std::string filtered_query = "";
        bool has_token = false;
        
        if (!original_query.empty()) {
            std::istringstream query_stream(original_query);
            std::string param;
            bool first = true;
            
            while (std::getline(query_stream, param, '&')) {
                // Skip jwt_token parameter (it's only for proxy authentication)
                if (param.find("jwt_token=") == 0) {
                    continue;
                }
                
                // Check if token parameter exists
                if (param.find("token=") == 0) {
                    has_token = true;
                }
                
                if (!first) {
                    filtered_query += "&";
                }
                filtered_query += param;
                first = false;
            }
        }
        
        // If token is missing, add it from rental data
        if (!has_token && !rentalData->jupyter_token.empty()) {
            if (!filtered_query.empty()) {
                filtered_query += "&";
            }
            filtered_query += "token=" + rentalData->jupyter_token;
        }
        
        // 5. Create HTTP client for FRP server
        // FRP server runs on localhost:7001
        // But we need to construct the full URL with subdomain
        // Format: http://{rental_id}.jupyter.yourdomain.com:7001/{path}
        // However, since FRP uses subdomain routing, we need to set the Host header
        
        // Extract host from frp_url (e.g., "http://abc123.jupyter.yourdomain.com:7001")
        // Or construct it: http://{rental_id}.jupyter.yourdomain.com:7001
        std::string frp_host;
        if (frp_url.find("://") != std::string::npos) {
            size_t start = frp_url.find("://") + 3;
            size_t end = frp_url.find("/", start);
            if (end == std::string::npos) {
                end = frp_url.length();
            }
            frp_host = frp_url.substr(start, end - start);
        } else {
            frp_host = frp_url;
        }
        
        // Remove port from host for Host header (FRP handles port internally)
        // For customDomains, FRP expects the Host header to match exactly (without port)
        std::string host_header = frp_host;
        size_t colon_pos = host_header.find(":");
        if (colon_pos != std::string::npos) {
            host_header = host_header.substr(0, colon_pos);
        }
        
        // Debug logging
        std::cout << "[JUPYTER_PROXY] Proxying request for rental: " << rental_id << std::endl;
        std::cout << "[JUPYTER_PROXY] FRP URL from DB: " << frp_url << std::endl;
        std::cout << "[JUPYTER_PROXY] Extracted FRP host: " << frp_host << std::endl;
        std::cout << "[JUPYTER_PROXY] Host header for FRP: " << host_header << std::endl;
        std::cout << "[JUPYTER_PROXY] Path: " << path << std::endl;
        
        // Use localhost:7001 as the actual connection target (FRP server)
        std::string frp_server_url = "http://localhost:7001";
        
        // 6. Create proxy request
        auto proxy_req = drogon::HttpRequest::newHttpRequest();
        proxy_req->setMethod(req->method());
        
        // Construct path with filtered query (jwt_token removed)
        std::string full_path = "/" + path;
        if (!filtered_query.empty()) {
            full_path += "?" + filtered_query;
        }
        proxy_req->setPath(full_path);
        
        // Copy headers (except Host, which we set to FRP subdomain)
        // Also handle Accept-Encoding carefully to avoid compression issues
        for (const auto& header : req->headers()) {
            std::string header_name = header.first;
            std::string header_value = header.second;
            
            // Convert to lowercase for comparison
            std::string lower_name = header_name;
            std::transform(lower_name.begin(), lower_name.end(), lower_name.begin(), ::tolower);
            
            // Skip headers that should be set by us or that cause issues
            if (lower_name != "host" && 
                lower_name != "connection" && 
                lower_name != "upgrade" &&
                lower_name != "accept-encoding") {  // Don't forward - let Drogon handle compression
                proxy_req->addHeader(header_name, header_value);
            }
        }
        
        // Explicitly set Accept-Encoding to identity (no compression) to avoid issues
        // This ensures FRP returns uncompressed content that we can safely proxy
        proxy_req->addHeader("Accept-Encoding", "identity");
        
        // Set Host header to FRP subdomain (required for FRP routing)
        // For customDomains, this must match exactly what the FRP client registered
        proxy_req->addHeader("Host", host_header);
        std::cout << "[JUPYTER_PROXY] Forwarding to FRP: " << frp_server_url << full_path << " with Host: " << host_header << std::endl;
        
        // Copy request body
        if (req->body().length() > 0) {
            proxy_req->setBody(std::string(req->body()));
        }
        
        // Set content type if present
        if (!req->getHeader("Content-Type").empty()) {
            proxy_req->addHeader("Content-Type", req->getHeader("Content-Type"));
        }
        
        // 7. Send request to FRP server
        // Note: Drogon handles timeouts at the application level via config.json
        // The default timeout should be sufficient for Jupyter requests
        auto client = drogon::HttpClient::newHttpClient(frp_server_url);
        
        // Capture rental_id for URL rewriting in the lambda
        std::string captured_rental_id = rental_id;
        
        client->sendRequest(proxy_req, [callback, captured_rental_id](drogon::ReqResult result, const drogon::HttpResponsePtr& resp) {
            if (result != drogon::ReqResult::Ok || !resp) {
                std::string error_msg;
                if (result == drogon::ReqResult::Timeout) {
                    error_msg = "Request to Jupyter Notebook timed out. The service may be slow or unavailable.";
                } else if (result == drogon::ReqResult::NetworkFailure) {
                    error_msg = "Network error connecting to Jupyter Notebook. Please try again.";
                } else {
                    error_msg = "Failed to proxy request to Jupyter Notebook. Service may be unavailable.";
                }
                std::cerr << "[JUPYTER_PROXY] FRP proxy error: " << static_cast<int>(result) << " - " << error_msg << std::endl;
                auto error_resp = drogon::HttpResponse::newHttpResponse();
                error_resp->setStatusCode(drogon::k502BadGateway);
                error_resp->setBody(error_msg);
                callback(error_resp);
                return;
            }
            
            // 8. Create response with same status and headers
            auto http_resp = drogon::HttpResponse::newHttpResponse();
            http_resp->setStatusCode(resp->statusCode());
            
            // Copy response body first (Drogon may have already decompressed it)
            std::string body = std::string(resp->body());
            
            // Proxy path prefix for rewriting URLs
            std::string proxy_prefix = "/api/jupyter-proxy/" + captured_rental_id;
            
            // Copy all response headers (preserve Content-Type, Server, etc.)
            // IMPORTANT: Don't copy Content-Encoding if Drogon has already decompressed
            // Don't copy Content-Length (we'll recalculate it)
            // Don't copy Transfer-Encoding (Drogon handles this)
            // Rewrite Location header for redirects
            for (const auto& header : resp->headers()) {
                std::string header_name = header.first;
                std::string header_value = header.second;
                
                // Convert to lowercase for comparison
                std::string lower_name = header_name;
                std::transform(lower_name.begin(), lower_name.end(), lower_name.begin(), ::tolower);
                
                // Skip headers that should be handled by Drogon or that cause issues
                if (lower_name == "connection" || 
                    lower_name == "transfer-encoding" ||
                    lower_name == "content-encoding" ||  // Drogon may have decompressed
                    lower_name == "content-length") {   // We'll recalculate this
                    continue;
                }
                
                // Rewrite Location header for redirects (302, 301, etc.)
                if (lower_name == "location") {
                    // If it's a relative URL, prepend the proxy path
                    if (header_value.find("http://") != 0 && header_value.find("https://") != 0) {
                        // Relative URL - rewrite it
                        if (header_value[0] == '/') {
                            // Absolute path - prepend proxy prefix
                            header_value = proxy_prefix + header_value;
                        } else {
                            // Relative path - prepend proxy prefix with slash
                            header_value = proxy_prefix + "/" + header_value;
                        }
                    }
                    // If it's an absolute URL pointing to the same domain, we might need to rewrite it too
                    // But for now, we'll leave absolute URLs as-is
                }
                
                http_resp->addHeader(header_name, header_value);
            }
            
            // Rewrite static asset paths in HTML body if Content-Type is text/html
            std::string content_type = resp->getHeader("Content-Type");
            std::transform(content_type.begin(), content_type.end(), content_type.begin(), ::tolower);
            if (content_type.find("text/html") != std::string::npos) {
                // Rewrite absolute paths starting with /static, /custom, /terminals, /files
                // NOTE: We exclude /api/ because it would match /api/jupyter-proxy/... and cause double-rewriting
                // Jupyter's API endpoints are handled differently - they're already under the proxy path
                std::vector<std::string> paths_to_rewrite = {"/static/", "/custom/", "/terminals/", "/files/"};
                for (const auto& path_prefix : paths_to_rewrite) {
                    // Double quotes - only rewrite if path doesn't already contain proxy prefix
                    std::string search = "\"" + path_prefix;
                    std::string replace = "\"" + proxy_prefix + path_prefix;
                    size_t pos = 0;
                    while ((pos = body.find(search, pos)) != std::string::npos) {
                        // Check if this path already contains the proxy prefix (avoid double-rewriting)
                        size_t check_pos = pos + 1; // Skip the quote
                        if (check_pos + proxy_prefix.length() <= body.length() && 
                            body.substr(check_pos, proxy_prefix.length()) != proxy_prefix) {
                            // Path doesn't have proxy prefix yet - rewrite it
                            body.replace(pos, search.length(), replace);
                            pos += replace.length();
                        } else {
                            // Path already has proxy prefix - skip it
                            pos += search.length();
                        }
                    }
                    
                    // Single quotes - only rewrite if path doesn't already contain proxy prefix
                    search = "'" + path_prefix;
                    replace = "'" + proxy_prefix + path_prefix;
                    pos = 0;
                    while ((pos = body.find(search, pos)) != std::string::npos) {
                        // Check if this path already contains the proxy prefix
                        size_t check_pos = pos + 1; // Skip the quote
                        if (check_pos + proxy_prefix.length() <= body.length() && 
                            body.substr(check_pos, proxy_prefix.length()) != proxy_prefix) {
                            // Path doesn't have proxy prefix yet - rewrite it
                            body.replace(pos, search.length(), replace);
                            pos += replace.length();
                        } else {
                            // Path already has proxy prefix - skip it
                            pos += search.length();
                        }
                    }
                }
            }
            
            // Set response body (this will automatically set Content-Length correctly)
            http_resp->setBody(body);
            
            callback(http_resp);
        });
        
    } catch (const std::exception& e) {
        std::cerr << "[JUPYTER_PROXY] Error in Jupyter proxy for rental " << rental_id << ": " << e.what() << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", 
            std::string("Failed to proxy request to Jupyter Notebook: ") + e.what()));
    } catch (...) {
        std::cerr << "[JUPYTER_PROXY] Unknown error in Jupyter proxy for rental " << rental_id << std::endl;
        callback(createErrorResponse("INTERNAL_ERROR", "An unexpected error occurred while proxying the request"));
    }
}

std::string JupyterProxyController::extractJwtToken(const drogon::HttpRequestPtr& req) {
    // Try Authorization header first
    std::string authHeader = req->getHeader("Authorization");
    if (!authHeader.empty() && authHeader.substr(0, 7) == "Bearer ") {
        return authHeader.substr(7);
    }
    
    // Fallback to query parameters (try both jwt_token and token for compatibility)
    std::string token = req->getParameter("jwt_token");
    if (token.empty()) {
        token = req->getParameter("token");
    }
    if (!token.empty()) {
        return token;
    }
    
    return "";
}

std::optional<JwtService::UserData> JupyterProxyController::validateJwtAndGetUser(const std::string& token) {
    return JwtService::getInstance().getUserFromToken(token);
}

bool JupyterProxyController::checkRentalOwnership(const std::string& rental_id, const std::string& user_id) {
    auto rentalData = DatabaseManager::getInstance().findRentalById(rental_id);
    if (!rentalData) {
        return false;
    }
    
    // Check if user owns this rental (consumer only - user_id must match)
    if (rentalData->user_id != user_id) {
        return false;
    }
    
    // Check if rental is active (only allow access to active rentals)
    // Calculate status: active = started_at set, ended_at null
    bool isActive = !rentalData->started_at.empty() && rentalData->ended_at.empty();
    if (!isActive) {
        std::cerr << "Rental " << rental_id << " is not active (started_at: " 
                  << (rentalData->started_at.empty() ? "empty" : rentalData->started_at)
                  << ", ended_at: " 
                  << (rentalData->ended_at.empty() ? "empty" : rentalData->ended_at) << ")" << std::endl;
        return false;
    }
    
    // Check if Jupyter token exists (rental must be ready)
    if (rentalData->jupyter_token.empty()) {
        std::cerr << "Rental " << rental_id << " does not have Jupyter token yet" << std::endl;
        return false;
    }
    
    return true;
}

std::string JupyterProxyController::getFrpUrl(const std::string& rental_id) {
    auto rentalData = DatabaseManager::getInstance().findRentalById(rental_id);
    if (!rentalData) {
        return "";
    }
    
    return rentalData->frp_url;
}

std::string JupyterProxyController::constructTargetUrl(const std::string& frp_url, 
                                                       const std::string& path,
                                                       const std::string& query) {
    std::string target = frp_url;
    
    // Ensure frp_url ends with /
    if (!target.empty() && target.back() != '/') {
        target += "/";
    }
    
    // Add path (remove leading / if present)
    std::string clean_path = path;
    if (!clean_path.empty() && clean_path[0] == '/') {
        clean_path = clean_path.substr(1);
    }
    target += clean_path;
    
    // Add query string
    if (!query.empty()) {
        target += "?" + query;
    }
    
    return target;
}

drogon::HttpResponsePtr JupyterProxyController::createErrorResponse(const std::string& error, 
                                                                    const std::string& message) {
    Json::Value response;
    response["success"] = false;
    response["error"] = error;
    response["message"] = message;
    
    auto resp = drogon::HttpResponse::newHttpJsonResponse(response);
    
    // Set appropriate status code based on error
    // Set appropriate status code based on error type
    if (error == "UNAUTHORIZED") {
        resp->setStatusCode(drogon::k401Unauthorized);
    } else if (error == "FORBIDDEN") {
        resp->setStatusCode(drogon::k403Forbidden);
    } else if (error == "SERVICE_UNAVAILABLE" || error == "RENTAL_NOT_ACTIVE" || 
               error == "JUPYTER_NOT_READY" || error == "FRP_NOT_READY") {
        resp->setStatusCode(drogon::k503ServiceUnavailable);
    } else if (error == "RENTAL_NOT_FOUND" || error == "INVALID_REQUEST") {
        resp->setStatusCode(drogon::k400BadRequest);
    } else {
        resp->setStatusCode(drogon::k500InternalServerError);
    }
    
    return resp;
}

