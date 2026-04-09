
-- Event Purchases table for tracking event procurement
CREATE TABLE public.event_purchases (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_number TEXT NOT NULL UNIQUE,
  event_request_id UUID REFERENCES public.event_requests(id) ON DELETE SET NULL,
  event_plan_id UUID REFERENCES public.event_plans(id) ON DELETE SET NULL,
  category TEXT NOT NULL DEFAULT 'مستهلكات',
  description TEXT,
  vendor TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  invoice_number TEXT,
  invoice_date DATE,
  requested_by TEXT,
  approved_by TEXT,
  approval_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'مسودة',
  budget_code TEXT,
  notes TEXT,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.event_purchases ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to CRUD
CREATE POLICY "Authenticated users can view event_purchases"
  ON public.event_purchases FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert event_purchases"
  ON public.event_purchases FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update event_purchases"
  ON public.event_purchases FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete event_purchases"
  ON public.event_purchases FOR DELETE TO authenticated USING (true);
