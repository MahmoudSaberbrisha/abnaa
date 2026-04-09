ALTER TABLE it_maintenance_operations
  ADD COLUMN IF NOT EXISTS maintenance_source text DEFAULT 'داخلية',
  ADD COLUMN IF NOT EXISTS maintenance_date date DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS verification_parts jsonb DEFAULT '[]'::jsonb;