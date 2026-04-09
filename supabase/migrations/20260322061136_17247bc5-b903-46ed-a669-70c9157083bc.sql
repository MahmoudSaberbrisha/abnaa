
-- IT Preventive Maintenance Plans
CREATE TABLE public.it_maintenance_plans (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_number TEXT NOT NULL DEFAULT ('PM-' || to_char(now(), 'YYYYMMDD') || '-' || substr(gen_random_uuid()::text, 1, 4)),
  title TEXT NOT NULL,
  description TEXT,
  device_category TEXT NOT NULL DEFAULT 'كمبيوتر محمول',
  frequency TEXT NOT NULL DEFAULT 'شهري',
  priority TEXT NOT NULL DEFAULT 'متوسطة',
  status TEXT NOT NULL DEFAULT 'نشطة',
  assigned_to TEXT,
  checklist JSONB DEFAULT '[]'::jsonb,
  next_due_date DATE,
  last_executed DATE,
  estimated_duration_hours NUMERIC DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.it_maintenance_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_maintenance_plans" ON public.it_maintenance_plans FOR ALL USING (true) WITH CHECK (true);

-- IT Maintenance Operations
CREATE TABLE public.it_maintenance_operations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  operation_number TEXT NOT NULL DEFAULT ('MO-' || to_char(now(), 'YYYYMMDD') || '-' || substr(gen_random_uuid()::text, 1, 4)),
  plan_id UUID REFERENCES public.it_maintenance_plans(id) ON DELETE SET NULL,
  ticket_id UUID,
  operation_type TEXT NOT NULL DEFAULT 'وقائية',
  title TEXT NOT NULL,
  description TEXT,
  device_name TEXT,
  device_category TEXT,
  serial_number TEXT,
  priority TEXT NOT NULL DEFAULT 'متوسطة',
  status TEXT NOT NULL DEFAULT 'جديدة',
  assigned_to TEXT,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  diagnosis TEXT,
  solution TEXT,
  parts_used JSONB DEFAULT '[]'::jsonb,
  estimated_cost NUMERIC DEFAULT 0,
  actual_cost NUMERIC DEFAULT 0,
  work_hours NUMERIC DEFAULT 0,
  notes TEXT,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.it_maintenance_operations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_maintenance_operations" ON public.it_maintenance_operations FOR ALL USING (true) WITH CHECK (true);
