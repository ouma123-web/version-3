cmake_minimum_required(VERSION 3.16)
project(apxos_backend)

# Set C++20 standard
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Set build type to Release if not specified
if(NOT CMAKE_BUILD_TYPE)
    set(CMAKE_BUILD_TYPE Release)
endif()

# Find required packages
find_package(Drogon REQUIRED)
find_package(OpenSSL REQUIRED)
find_package(PostgreSQL REQUIRED)
find_package(Boost REQUIRED COMPONENTS system filesystem thread chrono atomic date_time)
find_package(PkgConfig REQUIRED)
pkg_check_modules(ARGON2 REQUIRED libargon2)

# Check for Hiredis (required for Redis support)
find_package(PkgConfig REQUIRED)
pkg_check_modules(HIREDIS REQUIRED hiredis)
if(HIREDIS_FOUND)
    add_definitions(-DUSE_REDIS)
    message(STATUS "Redis support enabled")
else()
    message(WARNING "Hiredis not found - Redis support disabled")
endif()

# Include directories
include_directories(${CMAKE_CURRENT_SOURCE_DIR})
include_directories(${DROGON_INCLUDE_DIR})
include_directories(/usr/local/include) # JWT-CPP installs headers here
include_directories(${ARGON2_INCLUDE_DIRS})

# Source files
set(SOURCES
    main.cpp
    models/User.cpp
    models/ProviderMachine.cpp
    models/Template.cpp
    services/AuthService.cpp
    services/MachineService.cpp
    services/JwtService.cpp
    services/CorsService.cpp
    services/Argon2PasswordService.cpp
    services/DockerHubService.cpp
    services/TemplateService.cpp
    services/RedisService.cpp
    services/RentalService.cpp
    services/FrpService.cpp
    controllers/AuthController.cpp
    controllers/AdminController.cpp
    controllers/MachineController.cpp
    controllers/WebSocketController.cpp
    controllers/DockerHubController.cpp
    controllers/TemplateController.cpp
    controllers/RentalController.cpp
    utils/ValidationUtils.cpp
    database/DatabaseManager.cpp
    middleware/AuthMiddleware.cpp
)

# Header files
set(HEADERS
    models/User.h
    models/ProviderMachine.h
    models/Template.h
    services/AuthService.h
    services/MachineService.h
    services/JwtService.h
    services/CorsService.h
    services/Argon2PasswordService.h
    services/DockerHubService.h
    services/TemplateService.h
    services/RedisService.h
    services/RentalService.h
    services/FrpService.h
    controllers/AuthController.h
    controllers/AdminController.h
    controllers/MachineController.h
    controllers/WebSocketController.h
    controllers/DockerHubController.h
    controllers/TemplateController.h
    controllers/RentalController.h
    utils/ValidationUtils.h
    database/DatabaseManager.h
    middleware/AuthMiddleware.h
    config/RedisConfig.h
)

# Create executable
add_executable(${PROJECT_NAME} ${SOURCES} ${HEADERS})

# Link libraries
target_link_libraries(${PROJECT_NAME} PRIVATE
    Drogon::Drogon
    OpenSSL::SSL
    OpenSSL::Crypto
    PostgreSQL::PostgreSQL
    Boost::system
    Boost::filesystem
    Boost::thread
    Boost::chrono
    Boost::atomic
    Boost::date_time
    ${ARGON2_LIBRARIES}
)

# Link Hiredis if available
if(HIREDIS_FOUND)
    target_link_libraries(${PROJECT_NAME} PRIVATE ${HIREDIS_LIBRARIES})
    target_include_directories(${PROJECT_NAME} PRIVATE ${HIREDIS_INCLUDE_DIRS})
endif()

# Compiler flags
target_compile_options(${PROJECT_NAME} PRIVATE
    -Wall
    -Wextra
    -O3
    -DNDEBUG
)

# Compiler definitions
target_compile_definitions(${PROJECT_NAME} PRIVATE
    TRANTOR_USE_EPOLL
    USE_POSTGRES
    USE_JSON
    USE_UUID
    USE_BROTLI
    USE_CARES
    USE_YAML_CPP
)

# Copy config file to build directory
add_custom_command(TARGET ${PROJECT_NAME} POST_BUILD
    COMMAND ${CMAKE_COMMAND} -E copy
    ${CMAKE_SOURCE_DIR}/config/config.json
    $<TARGET_FILE_DIR:${PROJECT_NAME}>/config.json
)

# Install target
install(TARGETS ${PROJECT_NAME} DESTINATION bin)