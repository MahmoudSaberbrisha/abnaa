
-- 1. vendor_returns
CREATE TABLE public.vendor_returns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rma_number text UNIQUE NOT NULL,
  po_number text,
  vendor text NOT NULL,
  item_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric NOT NULL DEFAULT 0,
  total_value numeric NOT NULL DEFAULT 0,
  return_type text NOT NULL DEFAULT 'استبدال',
  status text NOT NULL DEFAULT 'قيد المعالجة',
  reason text,
  resolution text,
  notes text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_returns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to vendor_returns" ON public.vendor_returns FOR ALL USING (true) WITH CHECK (true);

-- 2. asset_revaluations
CREATE TABLE public.asset_revaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid REFERENCES public.assets(id) ON DELETE CASCADE,
  asset_name text NOT NULL,
  asset_number text,
  category text,
  revaluation_date date NOT NULL DEFAULT CURRENT_DATE,
  previous_value numeric NOT NULL DEFAULT 0,
  new_value numeric NOT NULL DEFAULT 0,
  difference numeric NOT NULL DEFAULT 0,
  method text NOT NULL,
  appraiser text,
  reason text,
  status text NOT NULL DEFAULT 'معلق',
  notes text,
  approved_by text,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.asset_revaluations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to asset_revaluations" ON public.asset_revaluations FOR ALL USING (true) WITH CHECK (true);

-- 3. it_support_tickets
CREATE TABLE public.it_support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'عام',
  priority text NOT NULL DEFAULT 'متوسط',
  status text NOT NULL DEFAULT 'جديد',
  assignee text,
  department text,
  requester text,
  requester_phone text,
  sla_hours integer DEFAULT 24,
  response_time numeric,
  resolution_time numeric,
  resolved_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.it_support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_support_tickets" ON public.it_support_tickets FOR ALL USING (true) WITH CHECK (true);

-- 4. energy_readings
CREATE TABLE public.energy_readings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  building text NOT NULL,
  meter_type text NOT NULL DEFAULT 'كهرباء',
  reading_date date NOT NULL DEFAULT CURRENT_DATE,
  reading_value numeric NOT NULL DEFAULT 0,
  previous_reading numeric DEFAULT 0,
  consumption numeric DEFAULT 0,
  cost numeric DEFAULT 0,
  unit text DEFAULT 'kWh',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.energy_readings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to energy_readings" ON public.energy_readings FOR ALL USING (true) WITH CHECK (true);

-- 5. energy_initiatives
CREATE TABLE public.energy_initiatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text DEFAULT 'توفير طاقة',
  status text NOT NULL DEFAULT 'مقترح',
  estimated_savings numeric DEFAULT 0,
  actual_savings numeric DEFAULT 0,
  investment_cost numeric DEFAULT 0,
  start_date date,
  end_date date,
  responsible text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.energy_initiatives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to energy_initiatives" ON public.energy_initiatives FOR ALL USING (true) WITH CHECK (true);

-- 6. satisfaction_surveys
CREATE TABLE public.satisfaction_surveys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_number text UNIQUE NOT NULL,
  title text NOT NULL,
  department text,
  category text DEFAULT 'عام',
  status text NOT NULL DEFAULT 'نشط',
  total_responses integer DEFAULT 0,
  average_rating numeric DEFAULT 0,
  start_date date DEFAULT CURRENT_DATE,
  end_date date,
  questions jsonb DEFAULT '[]'::jsonb,
  results jsonb DEFAULT '{}'::jsonb,
  notes text,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.satisfaction_surveys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to satisfaction_surveys" ON public.satisfaction_surveys FOR ALL USING (true) WITH CHECK (true);

-- 7. vendor_scorecards
CREATE TABLE public.vendor_scorecards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_name text NOT NULL,
  evaluation_period text NOT NULL,
  quality_score numeric DEFAULT 0,
  delivery_score numeric DEFAULT 0,
  price_score numeric DEFAULT 0,
  communication_score numeric DEFAULT 0,
  overall_score numeric DEFAULT 0,
  recommendation text,
  evaluated_by text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_scorecards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to vendor_scorecards" ON public.vendor_scorecards FOR ALL USING (true) WITH CHECK (true);
