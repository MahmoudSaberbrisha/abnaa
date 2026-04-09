
-- Add combined energy reading columns to support facility-level monthly aggregation
ALTER TABLE energy_readings
  ADD COLUMN IF NOT EXISTS electricity numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS water numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fuel numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS electricity_cost numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS water_cost numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fuel_cost numeric DEFAULT 0,
  ADD COLUMN IF NOT EXISTS peak_demand numeric,
  ADD COLUMN IF NOT EXISTS power_factor numeric,
  ADD COLUMN IF NOT EXISTS month text;
