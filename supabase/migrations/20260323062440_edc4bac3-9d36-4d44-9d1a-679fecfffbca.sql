
-- 1. استشارة الشركات التقنية
CREATE TABLE public.it_project_consultations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  consultation_number TEXT NOT NULL DEFAULT ('CON-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 999 + 1)::text, 3, '0')),
  project_id UUID REFERENCES public.it_projects(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  specialization TEXT,
  consultation_date TEXT,
  consultation_summary TEXT,
  recommendations TEXT,
  estimated_cost NUMERIC DEFAULT 0,
  rating TEXT DEFAULT 'جيد',
  status TEXT DEFAULT 'قيد الاستشارة',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_project_consultations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_project_consultations" ON public.it_project_consultations FOR ALL USING (true) WITH CHECK (true);

-- 2. إعداد المواصفات الفنية
CREATE TABLE public.it_project_specs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  spec_number TEXT NOT NULL DEFAULT ('SPEC-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 999 + 1)::text, 3, '0')),
  project_id UUID REFERENCES public.it_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  functional_requirements TEXT,
  technical_requirements TEXT,
  security_requirements TEXT,
  integration_requirements TEXT,
  performance_criteria TEXT,
  prepared_by TEXT,
  reviewed_by TEXT,
  preparation_date TEXT,
  status TEXT DEFAULT 'مسودة',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_project_specs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_project_specs" ON public.it_project_specs FOR ALL USING (true) WITH CHECK (true);

-- 3. تحليل ودراسة العروض
CREATE TABLE public.it_project_proposal_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  analysis_number TEXT NOT NULL DEFAULT ('ANA-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 999 + 1)::text, 3, '0')),
  project_id UUID REFERENCES public.it_projects(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  technical_score NUMERIC DEFAULT 0,
  financial_score NUMERIC DEFAULT 0,
  total_score NUMERIC DEFAULT 0,
  financial_offer NUMERIC DEFAULT 0,
  delivery_time TEXT,
  warranty_period TEXT,
  strengths TEXT,
  weaknesses TEXT,
  recommendation TEXT DEFAULT 'قيد التقييم',
  analyst_name TEXT,
  analysis_date TEXT,
  status TEXT DEFAULT 'قيد التحليل',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_project_proposal_analysis ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_project_proposal_analysis" ON public.it_project_proposal_analysis FOR ALL USING (true) WITH CHECK (true);

-- 4. التعميد
CREATE TABLE public.it_project_awards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  award_number TEXT NOT NULL DEFAULT ('AWD-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 999 + 1)::text, 3, '0')),
  project_id UUID REFERENCES public.it_projects(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  award_date TEXT,
  contract_value NUMERIC DEFAULT 0,
  contract_duration TEXT,
  scope_of_work TEXT,
  terms_and_conditions TEXT,
  payment_terms TEXT,
  approved_by TEXT,
  approval_date TEXT,
  notification_date TEXT,
  notification_method TEXT,
  company_response TEXT DEFAULT 'بانتظار الرد',
  status TEXT DEFAULT 'قيد التعميد',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.it_project_awards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to it_project_awards" ON public.it_project_awards FOR ALL USING (true) WITH CHECK (true);

-- Test data
INSERT INTO public.it_project_consultations (consultation_number, company_name, contact_person, phone, specialization, consultation_date, consultation_summary, status, rating) VALUES
('CON-2026-001', 'شركة التقنية المتقدمة', 'م. خالد العمري', '0550001234', 'تطوير أنظمة ERP', '2026-03-10', 'تم عرض متطلبات المشروع ومناقشة الحلول التقنية المتاحة', 'مكتمل', 'ممتاز'),
('CON-2026-002', 'مؤسسة البرمجيات الذكية', 'م. سارة الحربي', '0551112233', 'أمن المعلومات', '2026-03-15', 'استشارة حول أفضل ممارسات حماية البيانات والأنظمة', 'قيد الاستشارة', 'جيد');

INSERT INTO public.it_project_specs (spec_number, title, description, functional_requirements, technical_requirements, prepared_by, status) VALUES
('SPEC-2026-001', 'مواصفات نظام إدارة الأصول', 'المواصفات الفنية التفصيلية لنظام إدارة الأصول الثابتة', 'تسجيل الأصول، تتبع الحركة، إدارة الصيانة، التقارير', 'قاعدة بيانات PostgreSQL، واجهة React، API RESTful', 'م. فهد السالم', 'معتمد'),
('SPEC-2026-002', 'مواصفات بوابة الخدمات الإلكترونية', 'المتطلبات الفنية لبوابة تقديم الخدمات الإلكترونية', 'تسجيل دخول موحد، تتبع الطلبات، إشعارات', 'بنية سحابية، SSL، توافق مع الجوال', 'م. نورة القحطاني', 'مسودة');

INSERT INTO public.it_project_proposal_analysis (analysis_number, company_name, technical_score, financial_score, total_score, financial_offer, delivery_time, recommendation, status) VALUES
('ANA-2026-001', 'شركة التقنية المتقدمة', 85, 90, 87.5, 350000, '6 أشهر', 'مرشح', 'مكتمل'),
('ANA-2026-002', 'مؤسسة البرمجيات الذكية', 78, 85, 81.5, 290000, '8 أشهر', 'قيد التقييم', 'قيد التحليل');

INSERT INTO public.it_project_awards (award_number, company_name, award_date, contract_value, contract_duration, scope_of_work, approved_by, status, company_response) VALUES
('AWD-2026-001', 'شركة التقنية المتقدمة', '2026-03-20', 350000, '6 أشهر', 'تطوير وتنفيذ نظام إدارة الأصول الثابتة', 'المدير العام', 'معتمد', 'تم القبول'),
('AWD-2026-002', 'مؤسسة الحلول الرقمية', '2026-03-22', 180000, '4 أشهر', 'تطوير بوابة الخدمات الإلكترونية', 'مدير نظم المعلومات', 'قيد التعميد', 'بانتظار الرد');
