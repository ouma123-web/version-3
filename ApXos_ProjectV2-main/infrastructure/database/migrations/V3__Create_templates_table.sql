-- V3__Create_templates_table.sql
-- Apxos MVP: Create templates table for admin-managed templates
-- PostgreSQL 16.3-alpine with Flyway 10.8.1

CREATE TABLE templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Step 1 data (admin input)
    name VARCHAR(255) NOT NULL,                    -- Template Name
    description TEXT NOT NULL,                     -- Template Description
    docker_namespace VARCHAR(255) NOT NULL,        -- Docker namespace (e.g., "pytorch")
    docker_repository VARCHAR(255) NOT NULL,       -- Docker repository (e.g., "pytorch")
    categories JSONB DEFAULT '[]'::jsonb,          -- Docker Hub categories for this template
    
    -- Template status
    is_active BOOLEAN DEFAULT true,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_templates_created_by ON templates(created_by);
CREATE INDEX idx_templates_docker_namespace ON templates(docker_namespace);
CREATE INDEX idx_templates_docker_repository ON templates(docker_repository);
CREATE INDEX idx_templates_categories ON templates USING GIN (categories);
CREATE INDEX idx_templates_is_active ON templates(is_active) WHERE is_active = true;
CREATE INDEX idx_templates_created_at ON templates(created_at);

-- Add updated_at trigger
CREATE TRIGGER update_templates_updated_at
    BEFORE UPDATE ON templates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE templates ENABLE ROW LEVEL SECURITY;

-- Create RLS policy (only admins can manage templates)
CREATE POLICY templates_admin_only ON templates
    FOR ALL TO PUBLIC
    USING (true); -- Will be refined with proper authentication context

-- Add check constraints
ALTER TABLE templates ADD CONSTRAINT check_name_length 
    CHECK (char_length(name) >= 3 AND char_length(name) <= 255);
ALTER TABLE templates ADD CONSTRAINT check_description_length 
    CHECK (char_length(description) >= 10 AND char_length(description) <= 2000);
ALTER TABLE templates ADD CONSTRAINT check_docker_namespace_length 
    CHECK (char_length(docker_namespace) >= 1 AND char_length(docker_namespace) <= 255);
ALTER TABLE templates ADD CONSTRAINT check_docker_repository_length 
    CHECK (char_length(docker_repository) >= 1 AND char_length(docker_repository) <= 255);
ALTER TABLE templates ADD CONSTRAINT check_docker_namespace_format 
    CHECK (docker_namespace ~ '^[a-zA-Z0-9._-]+$');
ALTER TABLE templates ADD CONSTRAINT check_docker_repository_format 
    CHECK (docker_repository ~ '^[a-zA-Z0-9._:-]+$');

-- Add comments
COMMENT ON TABLE templates IS 'Admin-managed templates with Docker image references';
COMMENT ON COLUMN templates.created_by IS 'Admin user who created this template';
COMMENT ON COLUMN templates.name IS 'Template name (admin input)';
COMMENT ON COLUMN templates.description IS 'Template description (admin input)';
COMMENT ON COLUMN templates.docker_namespace IS 'Docker namespace (e.g., "pytorch")';
COMMENT ON COLUMN templates.docker_repository IS 'Docker repository (e.g., "pytorch")';
COMMENT ON COLUMN templates.categories IS 'Docker Hub categories for this template (e.g., ["Languages & frameworks", "Machine learning & AI"])';
COMMENT ON COLUMN templates.is_active IS 'Whether template is available for consumers to use';
