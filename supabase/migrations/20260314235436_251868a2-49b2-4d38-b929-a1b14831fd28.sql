
-- 1. Vehicle Maintenance Reports (بلاغات الصيانة)
CREATE TABLE public.vehicle_maintenance_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_number TEXT NOT NULL UNIQUE,
  vehicle_id TEXT,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  driver TEXT,
  report_date DATE NOT NULL DEFAULT CURRENT_DATE,
  issue_type TEXT NOT NULL DEFAULT 'ميكانيكية',
  issue_description TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'متوسط',
  source TEXT DEFAULT 'السائق',
  status TEXT NOT NULL DEFAULT 'جديد',
  attachments JSONB,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Vehicle Inspections (فحص المركبة)
CREATE TABLE public.vehicle_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_number TEXT NOT NULL UNIQUE,
  report_id UUID REFERENCES public.vehicle_maintenance_reports(id) ON DELETE SET NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  inspector TEXT NOT NULL,
  inspection_date DATE NOT NULL DEFAULT CURRENT_DATE,
  fault_type TEXT,
  fault_description TEXT,
  required_parts TEXT,
  recommendation TEXT DEFAULT 'صيانة',
  estimated_cost NUMERIC DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'قيد الفحص',
  attachments JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Maintenance Work Orders (أوامر عمل الصيانة)
CREATE TABLE public.vehicle_work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_number TEXT NOT NULL UNIQUE,
  report_id UUID REFERENCES public.vehicle_maintenance_reports(id) ON DELETE SET NULL,
  inspection_id UUID REFERENCES public.vehicle_inspections(id) ON DELETE SET NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  maintenance_type TEXT NOT NULL DEFAULT 'تصحيحية',
  workshop TEXT,
  workshop_type TEXT DEFAULT 'خارجية',
  assigned_technician TEXT,
  start_date DATE,
  expected_end_date DATE,
  actual_end_date DATE,
  estimated_cost NUMERIC DEFAULT 0,
  actual_cost NUMERIC DEFAULT 0,
  progress INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'صادر',
  approved_by TEXT,
  approval_date DATE,
  work_performed TEXT,
  parts_used JSONB,
  closure_result TEXT,
  closure_notes TEXT,
  attachments JSONB,
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Vehicle Maintenance History (سجل صيانة المركبة)
CREATE TABLE public.vehicle_maintenance_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  maintenance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  maintenance_type TEXT NOT NULL,
  description TEXT,
  workshop TEXT,
  cost NUMERIC DEFAULT 0,
  parts_replaced TEXT,
  odometer_reading INTEGER,
  work_order_id UUID REFERENCES public.vehicle_work_orders(id) ON DELETE SET NULL,
  next_maintenance_date DATE,
  next_maintenance_km INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.vehicle_maintenance_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_maintenance_history ENABLE ROW LEVEL SECURITY;

-- Public read/write policies (authenticated)
CREATE POLICY "Allow all for authenticated" ON public.vehicle_maintenance_reports FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.vehicle_inspections FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.vehicle_work_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.vehicle_maintenance_history FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.vehicle_maintenance_reports;
ALTER PUBLICATION supabase_realtime ADD TABLE public.vehicle_work_orders;
