CREATE TABLE IF NOT EXISTS public.it_custody_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID REFERENCES public.it_equipment_requests(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL DEFAULT 'تذكير',
  title TEXT NOT NULL,
  message TEXT,
  severity TEXT DEFAULT 'متوسط',
  due_date DATE,
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.it_custody_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to it_custody_alerts" ON public.it_custody_alerts
  FOR ALL USING (true) WITH CHECK (true);