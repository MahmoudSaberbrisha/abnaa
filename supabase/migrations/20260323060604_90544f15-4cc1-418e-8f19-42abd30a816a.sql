
CREATE SEQUENCE IF NOT EXISTS it_project_review_seq START 1;

CREATE TABLE public.it_project_reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID REFERENCES public.it_projects(id) ON DELETE CASCADE NOT NULL,
  review_number TEXT NOT NULL DEFAULT ('TR-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('it_project_review_seq'::regclass)::text, 3, '0')),
  project_definition TEXT DEFAULT 'غير مكتمل',
  project_description TEXT DEFAULT 'غير مكتمل',
  project_timeline TEXT DEFAULT 'غير مكتمل',
  technical_opinion TEXT DEFAULT 'الموافقة',
  definition_notes TEXT,
  description_notes TEXT,
  timeline_notes TEXT,
  opinion_notes TEXT,
  reviewer_name TEXT,
  reviewer_title TEXT DEFAULT 'مدير إدارة نظم المعلومات',
  review_date TEXT,
  signature TEXT,
  status TEXT DEFAULT 'قيد المراجعة',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.it_project_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to it_project_reviews" ON public.it_project_reviews FOR ALL USING (true) WITH CHECK (true);
