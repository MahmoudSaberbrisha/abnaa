
CREATE TABLE public.it_equipment_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_number TEXT NOT NULL DEFAULT ('ER-' || to_char(now(), 'YYYY') || '-' || lpad(floor(random() * 10000)::text, 3, '0')),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'حاسب مكتبي',
  quantity INTEGER DEFAULT 1,
  priority TEXT DEFAULT 'متوسطة',
  status TEXT DEFAULT 'جديد',
  requester TEXT,
  department TEXT,
  justification TEXT,
  estimated_cost NUMERIC,
  approved_cost NUMERIC,
  vendor TEXT,
  delivery_date TEXT,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  assigned_to TEXT,
  notes TEXT,
  attachments JSONB DEFAULT '[]'::jsonb,
  specs JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.it_equipment_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to it_equipment_requests" ON public.it_equipment_requests
  FOR ALL USING (true) WITH CHECK (true);

-- Seed data
INSERT INTO public.it_equipment_requests (title, description, category, quantity, priority, status, requester, department, justification, estimated_cost, vendor)
VALUES
  ('طلب حواسيب محمولة للمطورين', 'توفير 3 أجهزة حاسب محمول عالية الأداء لفريق التطوير', 'حاسب محمول', 3, 'عالية', 'جديد', 'أحمد محمد العمري', 'تقنية المعلومات', 'تحديث أجهزة الفريق التي تجاوز عمرها 4 سنوات', 22500, 'شركة الحاسبات السعودية'),
  ('طلب طابعة شبكية للمالية', 'توفير طابعة ليزر شبكية ملونة لقسم المالية', 'طابعة', 1, 'متوسطة', 'معتمد', 'سارة أحمد الشهري', 'المالية', 'الطابعة الحالية معطلة ولا يمكن إصلاحها', 3500, 'مؤسسة التقنية المتقدمة');
