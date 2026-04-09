
CREATE TABLE public.vehicle_accidents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  accident_number TEXT NOT NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  driver_name TEXT,
  accident_date DATE NOT NULL DEFAULT CURRENT_DATE,
  accident_time TIME,
  location TEXT,
  city TEXT,
  description TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'متوسط',
  damages TEXT,
  other_parties TEXT,
  traffic_report_number TEXT,
  has_traffic_report BOOLEAN DEFAULT false,
  photos TEXT[],
  attachments JSONB DEFAULT '[]'::jsonb,
  
  -- Insurance
  insurance_company TEXT,
  claim_number TEXT,
  claim_date DATE,
  claim_status TEXT DEFAULT 'لم يتم',
  compensation_amount NUMERIC DEFAULT 0,
  insurance_notes TEXT,
  
  -- Repair
  repair_workshop TEXT,
  repair_cost NUMERIC DEFAULT 0,
  repair_status TEXT DEFAULT 'لم يبدأ',
  repair_start_date DATE,
  repair_end_date DATE,
  
  -- Status & workflow
  status TEXT NOT NULL DEFAULT 'جديد',
  reported_by TEXT,
  responsible_party TEXT,
  cause_category TEXT,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.vehicle_accidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow authenticated full access on vehicle_accidents"
  ON public.vehicle_accidents
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Insert 2 test records
INSERT INTO public.vehicle_accidents (accident_number, vehicle_name, plate_number, driver_name, accident_date, accident_time, location, city, description, severity, damages, traffic_report_number, has_traffic_report, insurance_company, claim_number, claim_date, claim_status, compensation_amount, repair_workshop, repair_cost, repair_status, status, reported_by, cause_category)
VALUES 
('ACC-0001', 'تويوتا هايلكس 2023', 'أ ب ج 1234', 'محمد العتيبي', '2026-02-15', '14:30', 'طريق الملك فهد - تقاطع العليا', 'الرياض', 'اصطدام خلفي أثناء التوقف المفاجئ للمركبة الأمامية', 'متوسط', 'تلف في الصدام الأمامي وغطاء المحرك', 'TR-2026-4521', true, 'التعاونية للتأمين', 'CLM-2026-0891', '2026-02-17', 'قيد المراجعة', 8500, 'ورشة الأمانة', 12000, 'قيد الإصلاح', 'قيد المعالجة', 'مشرف النقل', 'عدم ترك مسافة أمان'),
('ACC-0002', 'هيونداي H1 2024', 'ه و ز 5678', 'خالد الشمري', '2026-03-01', '09:15', 'موقف الجمعية الرئيسي', 'الرياض', 'خدش جانبي أثناء المناورة في الموقف', 'بسيط', 'خدش في الباب الأيمن الخلفي', null, false, null, null, null, 'لم يتم', 0, null, 800, 'لم يبدأ', 'جديد', 'السائق', 'خطأ في المناورة');
