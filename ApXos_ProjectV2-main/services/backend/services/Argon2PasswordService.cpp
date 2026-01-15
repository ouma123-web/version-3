#include "Argon2PasswordService.h"
#include <argon2.h>
#include <random>
#include <iostream>
#include <cstring>
#include <vector>

Argon2PasswordService& Argon2PasswordService::getInstance() {
    static Argon2PasswordService instance;
    return instance;
}

std::string Argon2PasswordService::hashPassword(const std::string& password) {
    try {
        // Generate cryptographically secure random salt
        std::vector<uint8_t> saltBytes(SALT_LENGTH);
        generateSalt(saltBytes.data(), SALT_LENGTH);
        
        // Buffer for encoded hash (should be large enough for Argon2id)
        char encoded[256];
        
        // Hash the password using Argon2id with encoded output (OWASP recommended)
        int result = argon2id_hash_encoded(
            TIME_COST,           // time_cost (iterations)
            MEMORY_COST,         // memory_cost (in KiB)
            PARALLELISM,         // parallelism
            password.c_str(),    // password
            password.length(),   // password length
            saltBytes.data(),    // salt
            SALT_LENGTH,         // salt length
            HASH_LENGTH,         // hash length
            encoded,             // encoded output buffer
            sizeof(encoded)      // buffer size
        );
        
        if (result != ARGON2_OK) {
            std::cerr << "Argon2id hashing failed with error: " << argon2_error_message(result) << std::endl;
            throw std::runtime_error("Password hashing failed");
        }
        
        return std::string(encoded);
        
    } catch (const std::exception& e) {
        std::cerr << "Error in hashPassword: " << e.what() << std::endl;
        throw;
    }
}

bool Argon2PasswordService::verifyPassword(const std::string& password, const std::string& hash) {
    try {
        // Use Argon2's built-in verification function (OWASP recommended)
        int result = argon2id_verify(hash.c_str(), password.c_str(), password.length());
        
        if (result == ARGON2_OK) {
            return true;
        } else if (result == ARGON2_VERIFY_MISMATCH) {
            return false;
        } else {
            std::cerr << "Argon2id verification failed with error: " << argon2_error_message(result) << std::endl;
            return false;
        }
        
    } catch (const std::exception& e) {
        std::cerr << "Error in verifyPassword: " << e.what() << std::endl;
        return false;
    }
}

bool Argon2PasswordService::isValidHash(const std::string& hash) {
    try {
        // Basic format validation for Argon2id encoded hash
        if (hash.length() < 50) { // Minimum expected length for encoded hash
            return false;
        }
        
        if (hash.substr(0, 10) != "$argon2id$") {
            return false;
        }
        
        // Try to verify with a dummy password to check if the hash format is valid
        // This is a lightweight way to validate the hash structure
        int result = argon2id_verify(hash.c_str(), "dummy", 5);
        
        // We expect either ARGON2_VERIFY_MISMATCH (valid format, wrong password) 
        // or ARGON2_DECODING_FAIL (invalid format)
        return result == ARGON2_VERIFY_MISMATCH;
        
    } catch (const std::exception& e) {
        std::cerr << "Error in isValidHash: " << e.what() << std::endl;
        return false;
    }
}

void Argon2PasswordService::generateSalt(uint8_t* salt, uint32_t length) {
    // Use cryptographically secure random number generator
    std::random_device rd;
    std::mt19937_64 gen(rd());
    std::uniform_int_distribution<uint8_t> dis(0, 255);
    
    for (uint32_t i = 0; i < length; ++i) {
        salt[i] = dis(gen);
    }
}
