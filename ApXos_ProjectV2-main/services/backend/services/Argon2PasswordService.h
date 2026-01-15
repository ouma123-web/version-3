#ifndef APXOS_ARGON2PASSWORDSERVICE_H
#define APXOS_ARGON2PASSWORDSERVICE_H

#include <string>
#include <memory>

/**
 * Argon2PasswordService - OWASP compliant password hashing service
 * 
 * Implements Argon2id with OWASP recommended parameters:
 * - Memory: 19 MiB (19,456 KiB)
 * - Iterations: 2
 * - Parallelism: 1
 * - Salt: 16 bytes (cryptographically secure)
 * 
 * Uses libargon2 for C++ implementation
 */
class Argon2PasswordService {
public:
    // Singleton pattern
    static Argon2PasswordService& getInstance();
    
    // Disable copy constructor and assignment operator
    Argon2PasswordService(const Argon2PasswordService&) = delete;
    Argon2PasswordService& operator=(const Argon2PasswordService&) = delete;
    
    /**
     * Hash a password using Argon2id with OWASP parameters
     * @param password Plain text password
     * @return Argon2id hash string (includes algorithm, version, parameters, salt, and hash)
     */
    std::string hashPassword(const std::string& password);
    
    /**
     * Verify a password against an Argon2id hash
     * @param password Plain text password to verify
     * @param hash Stored Argon2id hash string
     * @return true if password matches, false otherwise
     */
    bool verifyPassword(const std::string& password, const std::string& hash);
    
    /**
     * Check if a hash string is a valid Argon2id hash
     * @param hash Hash string to validate
     * @return true if valid Argon2id hash format
     */
    bool isValidHash(const std::string& hash);

private:
    Argon2PasswordService() = default;
    ~Argon2PasswordService() = default;
    
    // OWASP recommended parameters
    static constexpr uint32_t MEMORY_COST = 19456;  // 19 MiB in KiB
    static constexpr uint32_t TIME_COST = 2;        // 2 iterations
    static constexpr uint32_t PARALLELISM = 1;      // 1 thread
    static constexpr uint32_t SALT_LENGTH = 16;     // 16 bytes
    static constexpr uint32_t HASH_LENGTH = 32;     // 32 bytes output
    
    /**
     * Generate cryptographically secure random salt
     * @param salt Buffer to store the salt
     * @param length Salt length in bytes
     */
    void generateSalt(uint8_t* salt, uint32_t length);
};

#endif //APXOS_ARGON2PASSWORDSERVICE_H
