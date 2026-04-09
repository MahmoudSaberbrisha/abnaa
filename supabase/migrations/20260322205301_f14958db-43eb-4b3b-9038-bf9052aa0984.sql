
-- IT Inventory Campaigns (حملات الجرد التقني)
CREATE TABLE public.it_inventory_campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_number TEXT NOT NULL DEFAULT ('INV-' || to_char(now(), 'YYYYMMDD') || '-' || substring(gen_random_uuid()::text, 1, 4)),
  name TEXT NOT NULL,
  description TEXT,
  campaign_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_date DATE,
  end_date DATE,
  scope TEXT DEFAULT 'شامل',
  department TEXT,
  location TEXT,
  assigned_to TEXT,
  status TEXT NOT NULL DEFAULT 'مسودة',
  total_items INTEGER DEFAULT 0,
  matched_items INTEGER DEFAULT 0,
  mismatched_items INTEGER DEFAULT 0,
  missing_items INTEGER DEFAULT 0,
  surplus_items INTEGER DEFAULT 0,
  match_percentage NUMERIC(5,2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- IT Inventory Items (عناصر الجرد التقني)
CREATE TABLE public.it_inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id UUID NOT NULL REFERENCES public.it_inventory_campaigns(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  device_category TEXT,
  serial_number TEXT,
  asset_number TEXT,
  barcode TEXT,
  expected_location TEXT,
  actual_location TEXT,
  expected_status TEXT,
  actual_status TEXT,
  expected_custodian TEXT,
  actual_custodian TEXT,
  condition TEXT DEFAULT 'جيدة',
  match_status TEXT DEFAULT 'غير محدد',
  discrepancy_type TEXT,
  discrepancy_notes TEXT,
  verified_by TEXT,
  verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.it_inventory_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.it_inventory_items ENABLE ROW LEVEL SECURITY;

-- Public access policies (operational data)
CREATE POLICY "Allow all on it_inventory_campaigns" ON public.it_inventory_campaigns FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on it_inventory_items" ON public.it_inventory_items FOR ALL USING (true) WITH CHECK (true);

-- Seed data: 2 campaigns
INSERT INTO public.it_inventory_campaigns (name, description, campaign_date, start_date, end_date, scope, department, location, assigned_to, status, total_items, matched_items, mismatched_items, missing_items, surplus_items, match_percentage, notes)
VALUES
  ('جرد الربع الأول 2026', 'جرد شامل لجميع الأجهزة التقنية في المقر الرئيسي', '2026-01-15', '2026-01-15', '2026-01-20', 'شامل', 'تقنية المعلومات', 'المقر الرئيسي', 'أحمد العتيبي', 'مكتملة', 45, 40, 3, 2, 0, 88.89, 'تم رصد نقص في جهازين محمولين'),
  ('جرد المعامل - مارس 2026', 'جرد أجهزة المعامل والمختبرات', '2026-03-10', '2026-03-10', NULL, 'جزئي', 'تقنية المعلومات', 'معمل الحاسب', 'خالد المالكي', 'قيد التنفيذ', 20, 12, 1, 0, 1, 60.00, NULL);

-- Get campaign IDs for items
DO $$
DECLARE
  c1_id UUID;
  c2_id UUID;
BEGIN
  SELECT id INTO c1_id FROM public.it_inventory_campaigns WHERE name = 'جرد الربع الأول 2026';
  SELECT id INTO c2_id FROM public.it_inventory_campaigns WHERE name = 'جرد المعامل - مارس 2026';

  INSERT INTO public.it_inventory_items (campaign_id, device_name, device_category, serial_number, asset_number, expected_location, actual_location, expected_status, actual_status, expected_custodian, actual_custodian, condition, match_status, discrepancy_type, verified_by, verified_at)
  VALUES
    (c1_id, 'لابتوب Dell Latitude 5540', 'كمبيوتر محمول', 'SN-DL5540-001', 'IT-2025-001', 'مكتب 101', 'مكتب 101', 'نشط', 'نشط', 'محمد أحمد', 'محمد أحمد', 'جيدة', 'مطابق', NULL, 'أحمد العتيبي', now()),
    (c1_id, 'طابعة HP LaserJet Pro', 'طابعات', 'SN-HP-LJ-002', 'IT-2025-015', 'غرفة الطباعة', 'مكتب 203', 'نشط', 'نشط', 'إدارة الطباعة', 'قسم المالية', 'جيدة', 'غير مطابق', 'اختلاف الموقع', 'أحمد العتيبي', now()),
    (c2_id, 'كمبيوتر مكتبي HP ProDesk', 'كمبيوتر مكتبي', 'SN-HP-PD-010', 'IT-2025-030', 'معمل الحاسب - محطة 5', 'معمل الحاسب - محطة 5', 'نشط', 'نشط', 'المعمل', 'المعمل', 'جيدة', 'مطابق', NULL, 'خالد المالكي', now()),
    (c2_id, 'جهاز عرض Epson EB-X51', 'أجهزة عرض', 'SN-EP-X51-003', 'IT-2025-042', 'قاعة التدريب', NULL, 'نشط', NULL, 'المعمل', NULL, NULL, 'غير محدد', NULL, NULL, NULL);
END $$;
