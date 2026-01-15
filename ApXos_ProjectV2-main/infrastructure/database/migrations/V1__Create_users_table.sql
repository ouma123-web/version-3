-- V1__Create_users_table.sql
-- Apxos MVP: Create users table for both consumers and providers
-- PostgreSQL 16.3-alpine with Flyway 10.8.1

-- Enable UUID extension for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create user_type enum
CREATE TYPE user_type_enum AS ENUM ('consumer', 'provider', 'admin');

-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    user_type user_type_enum NOT NULL,
    is_online BOOLEAN DEFAULT FALSE,
    credits_amount DECIMAL(10,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create function to normalize email to lowercase for case-insensitive authentication
CREATE OR REPLACE FUNCTION normalize_email()
RETURNS TRIGGER AS $$
BEGIN
    -- Normalize email to lowercase for case-insensitive authentication
    NEW.email = LOWER(NEW.email);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically normalize emails on insert/update
CREATE TRIGGER normalize_email_trigger
    BEFORE INSERT OR UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION normalize_email();

-- Create indexes for performance (case-insensitive email index)
CREATE INDEX idx_users_email_lower ON users(LOWER(email));
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_user_type ON users(user_type);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for user data isolation
CREATE POLICY user_data_isolation ON users
    FOR ALL TO PUBLIC
    USING (true); -- Will be refined with proper authentication context

-- Add check constraints
ALTER TABLE users ADD CONSTRAINT check_email_format 
    CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$');

ALTER TABLE users ADD CONSTRAINT check_username_length 
    CHECK (char_length(username) >= 3 AND char_length(username) <= 50);

ALTER TABLE users ADD CONSTRAINT check_password_length 
    CHECK (char_length(password) >= 50 AND char_length(password) <= 255); -- Argon2id encoded hash length validation (stored passwords are hashed)

ALTER TABLE users ADD CONSTRAINT check_credits_amount_positive 
    CHECK (credits_amount >= 0);

-- Add comments for documentation
COMMENT ON TABLE users IS 'Core users table for consumers, providers, and admins';
COMMENT ON COLUMN users.email IS 'Email address (automatically normalized to lowercase for case-insensitive authentication)';
COMMENT ON COLUMN users.user_type IS 'Distinguishes between consumer, provider, and admin accounts';
COMMENT ON COLUMN users.password IS 'Argon2id encoded password hash (OWASP compliant encoded format)';
COMMENT ON COLUMN users.is_online IS 'Tracks if user is currently logged in (true) or offline (false)';
COMMENT ON COLUMN users.credits_amount IS 'User credits balance for payments and rentals (stored in USD)';
COMMENT ON INDEX idx_users_email_lower IS 'Case-insensitive email index for authentication lookups';
