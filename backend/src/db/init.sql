-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Create hospitals table
CREATE TABLE IF NOT EXISTS hospitals (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address VARCHAR(500),
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    capacity INTEGER DEFAULT 100,
    emergency_services BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create ambulances table
CREATE TABLE IF NOT EXISTS ambulances (
    id SERIAL PRIMARY KEY,
    unit_number VARCHAR(50) NOT NULL UNIQUE,
    status VARCHAR(50) DEFAULT 'available',
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create spatial indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_hospitals_location ON hospitals USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_ambulances_location ON ambulances USING GIST(location);

-- Create index on ambulance status for filtering available units
CREATE INDEX IF NOT EXISTS idx_ambulances_status ON ambulances(status);

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for hospitals
DROP TRIGGER IF EXISTS update_hospitals_modtime ON hospitals;
CREATE TRIGGER update_hospitals_modtime
    BEFORE UPDATE ON hospitals
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- Function to update ambulance last_updated timestamp
CREATE OR REPLACE FUNCTION update_ambulance_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_updated = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for ambulances
DROP TRIGGER IF EXISTS update_ambulance_timestamp ON ambulances;
CREATE TRIGGER update_ambulance_timestamp
    BEFORE UPDATE ON ambulances
    FOR EACH ROW
    EXECUTE FUNCTION update_ambulance_timestamp();
