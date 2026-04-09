
CREATE TABLE public.vehicle_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  movement_number text NOT NULL,
  vehicle text NOT NULL,
  plate_number text,
  driver text NOT NULL,
  driver_phone text,
  departure_date date NOT NULL DEFAULT CURRENT_DATE,
  departure_time time,
  return_date date,
  return_time time,
  destination text NOT NULL,
  pickup_location text DEFAULT 'المقر الرئيسي',
  purpose text,
  route_description text,
  mileage_start numeric DEFAULT 0,
  mileage_end numeric DEFAULT 0,
  fuel_level_start text,
  fuel_level_end text,
  passengers_count integer DEFAULT 0,
  passengers_names jsonb DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'في الطريق',
  gps_tracking jsonb DEFAULT '[]'::jsonb,
  last_known_lat numeric,
  last_known_lng numeric,
  last_gps_update timestamptz,
  speed numeric DEFAULT 0,
  estimated_arrival timestamptz,
  actual_arrival timestamptz,
  duration_minutes integer,
  distance_km numeric,
  checkpoints jsonb DEFAULT '[]'::jsonb,
  alerts jsonb DEFAULT '[]'::jsonb,
  attachments jsonb DEFAULT '[]'::jsonb,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.vehicle_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access vehicle_movements" ON public.vehicle_movements FOR ALL TO public USING (true) WITH CHECK (true);
ALTER PUBLICATION supabase_realtime ADD TABLE public.vehicle_movements;
