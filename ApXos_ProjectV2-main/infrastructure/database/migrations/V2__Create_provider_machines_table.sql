-- V2__Create_provider_machines_table.sql
-- Apxos MVP: Create provider machines table for marketplace
-- PostgreSQL 16.3-alpine with Flyway 10.8.1

CREATE TABLE provider_machines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Core hardware information (auto-detected, read-only)
    gpu VARCHAR(255) NOT NULL,                    -- GPU model (e.g., "RTX 4090")
    cpu_type VARCHAR(255) NOT NULL,               -- CPU type (e.g., "Intel Core i5-12450H")
    cpu_cores INTEGER NOT NULL,                   -- CPU cores count (e.g., 12)
    uptime DECIMAL(5,2) DEFAULT 0.00,             -- Uptime percentage (0-100)
    
    -- Location information (auto-detected from IP geolocation)
    location_country VARCHAR(100) NOT NULL,       -- Country name (e.g., "Tunisia")
    location_country_code VARCHAR(2) NOT NULL,    -- Country code (e.g., "TN")
    location_city VARCHAR(100) NOT NULL,          -- Actual city/metropolitan area (e.g., "Tunis")
    location_district VARCHAR(100),               -- Administrative district/delegation (e.g., "Aryanah")
    location_timezone VARCHAR(50),                -- Timezone (e.g., "Africa/Tunis")
    location_display VARCHAR(150) NOT NULL,       -- Display format (e.g., "Tunis, TN")
    
    -- Pricing (user-editable)
    pricing_hourly DECIMAL(10,2) NOT NULL,        -- Hourly rate in USD
    
    -- Machine availability
    is_available BOOLEAN DEFAULT true,            -- Can be rented (appears in marketplace)
    last_heartbeat TIMESTAMP WITH TIME ZONE,      -- Last system heartbeat
    status_message TEXT,                          -- Status message (e.g., "Online", "Maintenance")
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_provider_machines_provider_id ON provider_machines(provider_id);
CREATE INDEX idx_provider_machines_available ON provider_machines(is_available) WHERE is_available = true;
CREATE INDEX idx_provider_machines_created_at ON provider_machines(created_at);
CREATE INDEX idx_provider_machines_location_country ON provider_machines(location_country);
CREATE INDEX idx_provider_machines_location_country_code ON provider_machines(location_country_code);
CREATE INDEX idx_provider_machines_location_city ON provider_machines(location_city);
CREATE INDEX idx_provider_machines_gpu ON provider_machines(gpu);
CREATE INDEX idx_provider_machines_cpu_type ON provider_machines(cpu_type);
CREATE INDEX idx_provider_machines_cpu_cores ON provider_machines(cpu_cores);
CREATE INDEX idx_provider_machines_pricing ON provider_machines(pricing_hourly);
CREATE INDEX idx_provider_machines_uptime ON provider_machines(uptime);
CREATE INDEX idx_provider_machines_last_heartbeat ON provider_machines(last_heartbeat);

-- Add constraints
ALTER TABLE provider_machines ADD CONSTRAINT check_pricing_positive
    CHECK (pricing_hourly > 0);
ALTER TABLE provider_machines ADD CONSTRAINT check_uptime_range
    CHECK (uptime >= 0 AND uptime <= 100);
ALTER TABLE provider_machines ADD CONSTRAINT check_country_code_format
    CHECK (location_country_code ~ '^[A-Z]{2}$');


-- Add updated_at trigger
CREATE TRIGGER update_provider_machines_updated_at
    BEFORE UPDATE ON provider_machines
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE provider_machines ENABLE ROW LEVEL SECURITY;

-- Create RLS policy
CREATE POLICY provider_machines_isolation ON provider_machines
    FOR ALL TO PUBLIC
    USING (true); -- Will be refined with proper authentication context

-- Add comments
COMMENT ON TABLE provider_machines IS 'Provider machines available for rent in the marketplace with essential hardware and location data';
COMMENT ON COLUMN provider_machines.gpu IS 'GPU model name (auto-detected, formatted)';
COMMENT ON COLUMN provider_machines.cpu_type IS 'CPU type name (auto-detected, formatted)';
COMMENT ON COLUMN provider_machines.cpu_cores IS 'Number of CPU cores (auto-detected)';
COMMENT ON COLUMN provider_machines.uptime IS 'Machine uptime percentage 0-100 (auto-calculated)';
COMMENT ON COLUMN provider_machines.location_display IS 'Display format: "City, Country Code" (e.g., "Tunis, TN")';
COMMENT ON COLUMN provider_machines.location_country IS 'Country name from IP geolocation';
COMMENT ON COLUMN provider_machines.location_country_code IS 'ISO 3166-1 alpha-2 country code';
COMMENT ON COLUMN provider_machines.location_city IS 'Actual city/metropolitan area from IP geolocation (e.g., "Tunis")';
COMMENT ON COLUMN provider_machines.location_district IS 'Administrative district/delegation from IP geolocation (e.g., "Aryanah")';
COMMENT ON COLUMN provider_machines.location_timezone IS 'Timezone from IP geolocation';
COMMENT ON COLUMN provider_machines.pricing_hourly IS 'Hourly rental rate in USD (user-editable)';
COMMENT ON COLUMN provider_machines.is_available IS 'Machine can be rented (appears in marketplace)';
COMMENT ON COLUMN provider_machines.last_heartbeat IS 'Last system heartbeat timestamp';
COMMENT ON COLUMN provider_machines.status_message IS 'Current machine status message (e.g., "Online", "Maintenance")';
