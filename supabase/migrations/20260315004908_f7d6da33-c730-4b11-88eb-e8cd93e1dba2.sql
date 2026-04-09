
-- Periodic Maintenance Plans (F-VM-01): schedule templates per vehicle
CREATE TABLE public.periodic_maintenance_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_number TEXT NOT NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  maintenance_type TEXT NOT NULL DEFAULT 'تغيير زيت',
  schedule_type TEXT NOT NULL DEFAULT 'كيلومترات',
  interval_km INTEGER,
  interval_months INTEGER,
  interval_hours INTEGER,
  last_service_date TEXT,
  last_service_km INTEGER,
  next_service_date TEXT,
  next_service_km INTEGER,
  standard_items JSONB DEFAULT '[]'::jsonb,
  estimated_cost NUMERIC DEFAULT 0,
  priority TEXT DEFAULT 'عادي',
  status TEXT NOT NULL DEFAULT 'نشط',
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.periodic_maintenance_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth users can view pm plans" ON public.periodic_maintenance_plans FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert pm plans" ON public.periodic_maintenance_plans FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update pm plans" ON public.periodic_maintenance_plans FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth users can delete pm plans" ON public.periodic_maintenance_plans FOR DELETE TO authenticated USING (true);

-- Periodic Maintenance Executions (F-VM-04): actual service records
CREATE TABLE public.periodic_maintenance_executions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  execution_number TEXT NOT NULL,
  plan_id UUID REFERENCES public.periodic_maintenance_plans(id) ON DELETE SET NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  maintenance_type TEXT NOT NULL,
  service_date TEXT NOT NULL DEFAULT to_char(now(), 'YYYY-MM-DD'),
  odometer_reading INTEGER,
  workshop TEXT,
  technician TEXT,
  items_performed JSONB DEFAULT '[]'::jsonb,
  parts_used JSONB DEFAULT '[]'::jsonb,
  subtotal NUMERIC DEFAULT 0,
  vat_amount NUMERIC DEFAULT 0,
  grand_total NUMERIC DEFAULT 0,
  invoice_number TEXT,
  next_service_date TEXT,
  next_service_km INTEGER,
  quality_rating INTEGER,
  status TEXT NOT NULL DEFAULT 'مكتمل',
  notes TEXT,
  attachments JSONB,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.periodic_maintenance_executions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Auth users can view pm executions" ON public.periodic_maintenance_executions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Auth users can insert pm executions" ON public.periodic_maintenance_executions FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Auth users can update pm executions" ON public.periodic_maintenance_executions FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth users can delete pm executions" ON public.periodic_maintenance_executions FOR DELETE TO authenticated USING (true);
