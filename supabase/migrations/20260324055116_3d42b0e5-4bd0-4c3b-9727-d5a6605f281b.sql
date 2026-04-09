
-- Knowledge Base table
CREATE TABLE public.it_knowledge_base (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article_number TEXT NOT NULL DEFAULT ('KB-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random()*9999+1)::text, 4, '0')),
  title TEXT NOT NULL,
  content TEXT,
  category TEXT NOT NULL DEFAULT 'عام',
  tags TEXT[] DEFAULT '{}',
  related_ticket_id UUID REFERENCES public.it_support_tickets(id) ON DELETE SET NULL,
  author TEXT,
  status TEXT NOT NULL DEFAULT 'منشورة',
  views_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  solution_summary TEXT,
  device_category TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.it_knowledge_base ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_knowledge_base" ON public.it_knowledge_base FOR ALL USING (true) WITH CHECK (true);

-- Change Management table
CREATE TABLE public.it_change_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  change_number TEXT NOT NULL DEFAULT ('CHG-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random()*9999+1)::text, 4, '0')),
  title TEXT NOT NULL,
  description TEXT,
  change_type TEXT NOT NULL DEFAULT 'عادي',
  category TEXT NOT NULL DEFAULT 'بنية تحتية',
  priority TEXT NOT NULL DEFAULT 'متوسطة',
  risk_level TEXT NOT NULL DEFAULT 'منخفض',
  status TEXT NOT NULL DEFAULT 'مسودة',
  requester TEXT,
  department TEXT,
  assigned_to TEXT,
  approver TEXT,
  approval_date TIMESTAMP WITH TIME ZONE,
  planned_start TIMESTAMP WITH TIME ZONE,
  planned_end TIMESTAMP WITH TIME ZONE,
  actual_start TIMESTAMP WITH TIME ZONE,
  actual_end TIMESTAMP WITH TIME ZONE,
  impact_analysis TEXT,
  rollback_plan TEXT,
  affected_systems TEXT[],
  testing_notes TEXT,
  implementation_notes TEXT,
  post_review TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.it_change_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_change_requests" ON public.it_change_requests FOR ALL USING (true) WITH CHECK (true);
