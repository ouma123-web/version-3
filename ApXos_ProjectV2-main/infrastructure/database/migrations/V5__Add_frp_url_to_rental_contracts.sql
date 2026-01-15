-- V5__Add_frp_url_to_rental_contracts.sql
-- Add FRP URL fields to rental_contracts table for Jupyter Notebook remote access
-- PostgreSQL 16.3-alpine with Flyway 10.8.1

-- Add FRP URL fields
ALTER TABLE rental_contracts 
ADD COLUMN frp_url VARCHAR(500) NULL,
ADD COLUMN frp_url_updated_at TIMESTAMP WITH TIME ZONE NULL;

-- Add index for FRP URL lookups (partial index for non-null values)
CREATE INDEX idx_rental_contracts_frp_url ON rental_contracts(frp_url) WHERE frp_url IS NOT NULL;

-- Add check constraint for FRP URL format (optional, basic validation)
ALTER TABLE rental_contracts ADD CONSTRAINT check_frp_url_format 
    CHECK (frp_url IS NULL OR (char_length(frp_url) >= 1 AND char_length(frp_url) <= 500));

-- Add comments
COMMENT ON COLUMN rental_contracts.frp_url IS 'FRP public URL for accessing Jupyter Notebook (e.g., http://{rental_id}.jupyter.yourdomain.com)';
COMMENT ON COLUMN rental_contracts.frp_url_updated_at IS 'When the FRP URL was last updated';

