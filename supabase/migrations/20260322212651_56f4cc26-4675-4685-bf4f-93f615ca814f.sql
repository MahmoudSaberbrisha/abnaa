
-- IT Projects table
CREATE TABLE public.it_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_number TEXT NOT NULL DEFAULT ('PRJ-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 999 + 1)::text, 3, '0')),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'تخطيط',
  priority TEXT NOT NULL DEFAULT 'متوسطة',
  category TEXT DEFAULT 'تطوير أنظمة',
  progress INTEGER NOT NULL DEFAULT 0,
  team TEXT,
  project_manager TEXT,
  start_date DATE,
  end_date DATE,
  actual_end_date DATE,
  budget NUMERIC DEFAULT 0,
  spent NUMERIC DEFAULT 0,
  objectives TEXT,
  deliverables TEXT,
  risks TEXT,
  scope TEXT,
  strategic_goal TEXT,
  kpis TEXT,
  proposed_team JSONB,
  phases JSONB,
  technical_review JSONB,
  approval_status TEXT DEFAULT 'بانتظار',
  approved_by TEXT,
  approval_date DATE,
  notes TEXT,
  attachments JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.it_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_projects" ON public.it_projects FOR ALL USING (true) WITH CHECK (true);

-- IT Dev Requests table
CREATE TABLE public.it_dev_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_number TEXT NOT NULL DEFAULT ('DR-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 999 + 1)::text, 3, '0')),
  title TEXT NOT NULL,
  description TEXT,
  requester TEXT NOT NULL,
  department TEXT,
  priority TEXT NOT NULL DEFAULT 'متوسطة',
  status TEXT NOT NULL DEFAULT 'جديد',
  request_type TEXT DEFAULT 'تطوير جديد',
  system_name TEXT,
  business_justification TEXT,
  expected_benefits TEXT,
  technical_requirements TEXT,
  assigned_to TEXT,
  estimated_hours INTEGER,
  actual_hours INTEGER,
  linked_project_id UUID REFERENCES public.it_projects(id),
  review_notes TEXT,
  reviewed_by TEXT,
  review_date DATE,
  notes TEXT,
  attachments JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.it_dev_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_dev_requests" ON public.it_dev_requests FOR ALL USING (true) WITH CHECK (true);

-- Insert test data for projects
INSERT INTO public.it_projects (project_number, name, description, status, priority, category, progress, team, project_manager, start_date, end_date, budget, spent, objectives, scope, strategic_goal) VALUES
('PRJ-2026-001', 'ترقية نظام ERP', 'ترقية نظام تخطيط الموارد المؤسسية إلى الإصدار الأحدث مع تحسين الأداء والتكامل', 'قيد التنفيذ', 'حرجة', 'تطوير أنظمة', 65, 'فريق التطوير', 'أحمد العتيبي', '2026-01-15', '2026-06-30', 150000, 98000, 'تحسين كفاءة العمليات وتقليل الأخطاء البشرية', 'ترقية جميع وحدات النظام مع تدريب المستخدمين', 'التحول الرقمي'),
('PRJ-2026-002', 'بوابة الموظفين الإلكترونية', 'تطوير بوابة خدمات ذاتية شاملة للموظفين تشمل طلبات الإجازات والحضور', 'تخطيط', 'عالية', 'تطوير أنظمة', 10, 'فريق الويب', 'سارة الحربي', '2026-04-01', '2026-09-30', 85000, 8500, 'تمكين الموظفين من إدارة خدماتهم ذاتياً', 'تطوير بوابة متكاملة مع تطبيق جوال', 'تحسين بيئة العمل');

-- Insert test data for dev requests
INSERT INTO public.it_dev_requests (request_number, title, description, requester, department, priority, status, request_type, system_name, business_justification, estimated_hours) VALUES
('DR-2026-001', 'إضافة تقارير متقدمة لنظام الموارد البشرية', 'إضافة لوحة تحكم تحليلية مع تقارير أداء الموظفين وتحليلات الحضور', 'أحمد محمد العتيبي', 'الموارد البشرية', 'عالية', 'قيد المراجعة', 'تطوير جديد', 'نظام الموارد البشرية', 'الحاجة لتقارير تحليلية دقيقة لدعم اتخاذ القرار', 120),
('DR-2026-002', 'تعديل آلية حساب الحضور والانصراف', 'تصحيح آلية احتساب ساعات العمل الإضافية وربطها بنظام الرواتب', 'سارة الحربي', 'الشؤون الإدارية', 'حرجة', 'معتمد', 'تعديل نظام', 'نظام الحضور', 'وجود أخطاء في احتساب الساعات تؤثر على الرواتب', 80);
