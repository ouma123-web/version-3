#pragma once

#include <drogon/drogon.h>

class CorsService {
public:
    static void initialize();
    
private:
    static void handlePreflightRequests(const drogon::HttpRequestPtr &req,
                                       drogon::FilterCallback &&stop,
                                       drogon::FilterChainCallback &&pass);
    
    static void addCorsHeaders(const drogon::HttpRequestPtr &req, 
                              const drogon::HttpResponsePtr &resp);
};
