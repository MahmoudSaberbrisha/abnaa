
-- Add workflow_stage to it_projects
ALTER TABLE public.it_projects ADD COLUMN IF NOT EXISTS workflow_stage text DEFAULT 'طلب_مشروع';

-- Create RFQ table for project quotation requests
CREATE TABLE IF NOT EXISTS public.it_project_rfqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.it_projects(id) ON DELETE CASCADE NOT NULL,
  rfq_number text NOT NULL DEFAULT ('RFQ-' || to_char(now(), 'YYYYMMDD') || '-' || substr(gen_random_uuid()::text, 1, 4)),
  company_name text NOT NULL,
  contact_person text,
  email text,
  phone text,
  sent_date date DEFAULT CURRENT_DATE,
  deadline date,
  status text DEFAULT 'مرسل',
  technical_specs text,
  financial_offer numeric DEFAULT 0,
  technical_score numeric DEFAULT 0,
  notes text,
  attachments jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create project handover records (محضر تسليم)
CREATE TABLE IF NOT EXISTS public.it_project_handovers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.it_projects(id) ON DELETE CASCADE NOT NULL,
  handover_number text NOT NULL DEFAULT ('HD-' || to_char(now(), 'YYYYMMDD') || '-' || substr(gen_random_uuid()::text, 1, 4)),
  handover_date date DEFAULT CURRENT_DATE,
  handover_type text DEFAULT 'تسليم',
  authority_name text,
  authority_title text,
  department text,
  items jsonb DEFAULT '[]'::jsonb,
  execution_duration text,
  team_signatures jsonb DEFAULT '[]'::jsonb,
  tech_officer text,
  it_manager text,
  training_location text,
  training_duration text,
  status text DEFAULT 'مسودة',
  notes text,
  attachments jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create project follow-up records (متابعة التنفيذ)
CREATE TABLE IF NOT EXISTS public.it_project_followups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid REFERENCES public.it_projects(id) ON DELETE CASCADE NOT NULL,
  followup_number text NOT NULL DEFAULT ('FU-' || to_char(now(), 'YYYYMMDD') || '-' || substr(gen_random_uuid()::text, 1, 4)),
  followup_date date DEFAULT CURRENT_DATE,
  milestone text,
  completion_percent integer DEFAULT 0,
  status text DEFAULT 'جارٍ',
  issues text,
  actions_taken text,
  next_steps text,
  responsible text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Disable RLS for now (public data)
ALTER TABLE public.it_project_rfqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.it_project_handovers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.it_project_followups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for it_project_rfqs" ON public.it_project_rfqs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for it_project_handovers" ON public.it_project_handovers FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for it_project_followups" ON public.it_project_followups FOR ALL USING (true) WITH CHECK (true);
