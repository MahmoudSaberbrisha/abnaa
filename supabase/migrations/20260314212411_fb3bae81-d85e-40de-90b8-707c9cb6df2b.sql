
-- شرائح الوقود
CREATE TABLE public.fuel_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  card_number text NOT NULL UNIQUE,
  fuel_company text NOT NULL DEFAULT 'أرامكو',
  vehicle text NOT NULL,
  plate_number text,
  driver text NOT NULL,
  monthly_limit numeric NOT NULL DEFAULT 0,
  current_balance numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'نشطة',
  activation_date date DEFAULT CURRENT_DATE,
  expiry_date date,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fuel_cards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access fuel_cards" ON public.fuel_cards FOR ALL TO public USING (true) WITH CHECK (true);

-- طلبات شحن الشرائح
CREATE TABLE public.fuel_recharges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recharge_number text NOT NULL,
  fuel_company text NOT NULL,
  recharge_date date NOT NULL DEFAULT CURRENT_DATE,
  amount numeric NOT NULL DEFAULT 0,
  cards_count integer NOT NULL DEFAULT 1,
  card_ids jsonb DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'جديد',
  requested_by text,
  approved_by text,
  approved_at timestamptz,
  executed_by text,
  executed_at timestamptz,
  invoice_number text,
  notes text,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fuel_recharges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access fuel_recharges" ON public.fuel_recharges FOR ALL TO public USING (true) WITH CHECK (true);

-- تعبئة الوقود
CREATE TABLE public.fuel_fillings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  filling_number text NOT NULL,
  card_id uuid REFERENCES public.fuel_cards(id) ON DELETE SET NULL,
  vehicle text NOT NULL,
  plate_number text,
  driver text NOT NULL,
  filling_date date NOT NULL DEFAULT CURRENT_DATE,
  filling_time time,
  fuel_type text DEFAULT 'بنزين 91',
  quantity_liters numeric NOT NULL DEFAULT 0,
  unit_price numeric DEFAULT 0,
  total_cost numeric NOT NULL DEFAULT 0,
  odometer_reading numeric DEFAULT 0,
  station_name text,
  station_location text,
  linked_movement_id uuid REFERENCES public.vehicle_movements(id) ON DELETE SET NULL,
  efficiency_km_per_liter numeric,
  notes text,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fuel_fillings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access fuel_fillings" ON public.fuel_fillings FOR ALL TO public USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.fuel_cards;
ALTER PUBLICATION supabase_realtime ADD TABLE public.fuel_recharges;
ALTER PUBLICATION supabase_realtime ADD TABLE public.fuel_fillings;
