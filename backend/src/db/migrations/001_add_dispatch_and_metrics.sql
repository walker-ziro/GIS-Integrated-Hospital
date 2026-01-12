-- Create dispatches table for tracking ambulance assignments
CREATE TABLE IF NOT EXISTS dispatches (
    id SERIAL PRIMARY KEY,
    hospital_id INTEGER NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
    ambulance_id INTEGER NOT NULL REFERENCES ambulances(id) ON DELETE CASCADE,
    dispatch_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    arrival_time TIMESTAMP,
    status VARCHAR(50) DEFAULT 'dispatched',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_dispatches_hospital ON dispatches(hospital_id);
CREATE INDEX IF NOT EXISTS idx_dispatches_ambulance ON dispatches(ambulance_id);
CREATE INDEX IF NOT EXISTS idx_dispatches_status ON dispatches(status);
CREATE INDEX IF NOT EXISTS idx_dispatches_dispatch_time ON dispatches(dispatch_time);

-- Create performance metrics table
CREATE TABLE IF NOT EXISTS performance_metrics (
    id SERIAL PRIMARY KEY,
    endpoint VARCHAR(255) NOT NULL,
    query_type VARCHAR(100),
    execution_time_ms INTEGER,
    cache_hit BOOLEAN DEFAULT false,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index for metrics queries
CREATE INDEX IF NOT EXISTS idx_metrics_timestamp ON performance_metrics(timestamp);
CREATE INDEX IF NOT EXISTS idx_metrics_endpoint ON performance_metrics(endpoint);

-- Trigger for dispatches
DROP TRIGGER IF EXISTS update_dispatches_modtime ON dispatches;
CREATE TRIGGER update_dispatches_modtime
    BEFORE UPDATE ON dispatches
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();
