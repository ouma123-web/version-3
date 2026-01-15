#include "CorsService.h"
#include <iostream>

void CorsService::initialize() {
    std::cout << "Initializing CORS service..." << std::endl;
    
    // Register pre-routing advice to handle preflight OPTIONS requests
    drogon::app().registerPreRoutingAdvice(handlePreflightRequests);
    
    // Register post-handling advice to add CORS headers to all responses
    drogon::app().registerPostHandlingAdvice(addCorsHeaders);
    
    std::cout << "CORS service initialized successfully!" << std::endl;
}

void CorsService::handlePreflightRequests(const drogon::HttpRequestPtr &req,
                                         drogon::FilterCallback &&stop,
                                         drogon::FilterChainCallback &&pass) {
    if (req->method() == drogon::Options) {
        auto resp = drogon::HttpResponse::newHttpResponse();
        resp->addHeader("Access-Control-Allow-Origin", "*");
        resp->addHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
        resp->addHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
        resp->addHeader("Access-Control-Max-Age", "86400");
        stop(resp);
        return;
    }
    pass();
}

void CorsService::addCorsHeaders(const drogon::HttpRequestPtr &req, 
                                const drogon::HttpResponsePtr &resp) {
    resp->addHeader("Access-Control-Allow-Origin", "*");
    resp->addHeader("Access-Control-Allow-Credentials", "true");
    resp->addHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}
