-- V4__Create_rental_contracts_table.sql
-- Apxos MVP: Create rental contracts table for machine rentals
-- PostgreSQL 16.3-alpine with Flyway 10.8.1

CREATE TABLE rental_contracts (
    -- Primary identification
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Resource being rented (the actual machine)
    provider_machine_id UUID NOT NULL REFERENCES provider_machines(id) ON DELETE CASCADE,
    
    -- Who owns the machine being rented (for earnings, notifications)
    provider_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Who is renting the machine (the consumer)
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Which template was selected (for compliance, audit)
    template_id UUID NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    
    -- Exact Docker image to execute (what actually gets run)
    docker_image VARCHAR(500) NOT NULL,
    
    -- Audit timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- Rental lifecycle timestamps
    started_at TIMESTAMP WITH TIME ZONE NULL,
    ended_at TIMESTAMP WITH TIME ZONE NULL,
    
    -- Jupyter Notebook access (for consumer to access their container)
    jupyter_token VARCHAR(200) NULL,
    jupyter_token_updated_at TIMESTAMP WITH TIME ZONE NULL
);

-- Create indexes for performance
CREATE INDEX idx_rental_contracts_provider_machine_id ON rental_contracts(provider_machine_id);
CREATE INDEX idx_rental_contracts_provider_id ON rental_contracts(provider_id);
CREATE INDEX idx_rental_contracts_user_id ON rental_contracts(user_id);
CREATE INDEX idx_rental_contracts_template_id ON rental_contracts(template_id);
CREATE INDEX idx_rental_contracts_created_at ON rental_contracts(created_at);
CREATE INDEX idx_rental_contracts_docker_image ON rental_contracts(docker_image);
CREATE INDEX idx_rental_contracts_started_at ON rental_contracts(started_at);
CREATE INDEX idx_rental_contracts_ended_at ON rental_contracts(ended_at);
CREATE INDEX idx_rental_contracts_jupyter_token ON rental_contracts(jupyter_token) WHERE jupyter_token IS NOT NULL;

-- Create composite indexes for common queries
CREATE INDEX idx_rental_contracts_user_created ON rental_contracts(user_id, created_at DESC);
CREATE INDEX idx_rental_contracts_provider_created ON rental_contracts(provider_id, created_at DESC);
CREATE INDEX idx_rental_contracts_machine_created ON rental_contracts(provider_machine_id, created_at DESC);

-- Add updated_at trigger
CREATE TRIGGER update_rental_contracts_updated_at
    BEFORE UPDATE ON rental_contracts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Note: Row Level Security is disabled for this table
-- Access control is handled at the application level via JWT authentication

-- Add check constraints
ALTER TABLE rental_contracts ADD CONSTRAINT check_docker_image_length 
    CHECK (char_length(docker_image) >= 1 AND char_length(docker_image) <= 512);
ALTER TABLE rental_contracts ADD CONSTRAINT check_docker_image_format 
    CHECK (docker_image ~ '^[a-zA-Z0-9._/-]+:[a-zA-Z0-9._:-]+$');
ALTER TABLE rental_contracts ADD CONSTRAINT check_rental_timeline 
    CHECK (ended_at IS NULL OR started_at IS NULL OR ended_at >= started_at);

-- Add comments
COMMENT ON TABLE rental_contracts IS 'Rental contracts between consumers and providers for machine rentals';
COMMENT ON COLUMN rental_contracts.id IS 'Unique rental contract identifier';
COMMENT ON COLUMN rental_contracts.provider_machine_id IS 'The specific machine being rented';
COMMENT ON COLUMN rental_contracts.provider_id IS 'The provider who owns the machine (gets paid)';
COMMENT ON COLUMN rental_contracts.user_id IS 'The consumer who is renting the machine (pays)';
COMMENT ON COLUMN rental_contracts.template_id IS 'The approved template that was selected';
COMMENT ON COLUMN rental_contracts.docker_image IS 'Exact Docker image to execute (e.g., pytorch/pytorch:2.8.0-cuda12.9-cudnn9-runtime)';
COMMENT ON COLUMN rental_contracts.created_at IS 'When the rental contract was created';
COMMENT ON COLUMN rental_contracts.updated_at IS 'When the rental contract was last updated';
COMMENT ON COLUMN rental_contracts.started_at IS 'When the rental service actually started (desktop agent confirmed container running)';
COMMENT ON COLUMN rental_contracts.ended_at IS 'When the rental service ended (container stopped, cancelled, or completed)';
COMMENT ON COLUMN rental_contracts.jupyter_token IS 'Jupyter Notebook authentication token (extracted from container logs during setup, used by consumer to access their container)';
COMMENT ON COLUMN rental_contracts.jupyter_token_updated_at IS 'When the Jupyter token was last extracted/updated';
