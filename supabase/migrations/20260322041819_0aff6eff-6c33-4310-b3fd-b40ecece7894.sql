
CREATE TABLE public.it_technician_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.it_support_tickets(id) ON DELETE CASCADE,
  technician_name TEXT NOT NULL,
  diagnosis TEXT,
  solution_description TEXT,
  solution_type TEXT NOT NULL DEFAULT 'internal' CHECK (solution_type IN ('internal', 'external')),
  external_vendor TEXT,
  external_reference TEXT,
  spare_parts JSONB DEFAULT '[]'::jsonb,
  estimated_cost NUMERIC(12,2) DEFAULT 0,
  actual_cost NUMERIC(12,2),
  labor_hours NUMERIC(6,2),
  root_cause TEXT,
  preventive_recommendation TEXT,
  ai_analysis TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(ticket_id)
);

ALTER TABLE public.it_technician_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to it_technician_reports" ON public.it_technician_reports
  FOR ALL USING (true) WITH CHECK (true);
