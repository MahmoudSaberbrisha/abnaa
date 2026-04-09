
CREATE SEQUENCE IF NOT EXISTS it_project_approval_seq START 1;

CREATE TABLE public.it_project_approvals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.it_projects(id) ON DELETE CASCADE NOT NULL,
  approval_number TEXT NOT NULL DEFAULT ('PA-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('it_project_approval_seq'::regclass)::text, 3, '0')),
  decision TEXT NOT NULL DEFAULT 'قيد الاعتماد',
  rejection_reasons TEXT,
  directives TEXT,
  approver_name TEXT,
  approver_title TEXT,
  approval_date TEXT,
  signature TEXT,
  notes TEXT,
  status TEXT DEFAULT 'قيد الاعتماد',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.it_project_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to it_project_approvals" ON public.it_project_approvals FOR ALL USING (true) WITH CHECK (true);
