
-- جدول مخزون الجوائز والهدايا (المركزي)
CREATE TABLE public.academy_prizes_inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_code TEXT NOT NULL,
  item_name TEXT NOT NULL,
  category TEXT DEFAULT 'جوائز',
  description TEXT,
  unit TEXT DEFAULT 'قطعة',
  total_quantity INTEGER DEFAULT 0,
  min_quantity INTEGER DEFAULT 0,
  max_quantity INTEGER DEFAULT 0,
  unit_cost NUMERIC(12,2) DEFAULT 0,
  supplier TEXT,
  storage_location TEXT,
  image_url TEXT,
  status TEXT DEFAULT 'نشط',
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- جدول استلام الجوائز (الوارد)
CREATE TABLE public.academy_prizes_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number TEXT NOT NULL,
  receipt_date DATE DEFAULT CURRENT_DATE,
  supplier TEXT,
  source TEXT DEFAULT 'شراء',
  received_by TEXT,
  academy TEXT,
  status TEXT DEFAULT 'مسودة',
  approved_by TEXT,
  approval_date TIMESTAMPTZ,
  items JSONB DEFAULT '[]'::jsonb,
  total_quantity INTEGER DEFAULT 0,
  total_cost NUMERIC(12,2) DEFAULT 0,
  notes TEXT,
  attachments JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- جدول صرف الجوائز (التوزيع)
CREATE TABLE public.academy_prizes_dispensing (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dispensing_number TEXT NOT NULL,
  dispensing_date DATE DEFAULT CURRENT_DATE,
  academy TEXT NOT NULL,
  requested_by TEXT,
  approved_by TEXT,
  approval_date TIMESTAMPTZ,
  dispensed_by TEXT,
  occasion TEXT,
  status TEXT DEFAULT 'طلب',
  items JSONB DEFAULT '[]'::jsonb,
  total_quantity INTEGER DEFAULT 0,
  beneficiaries_count INTEGER DEFAULT 0,
  notes TEXT,
  attachments JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- جدول الجرد (المطابقة)
CREATE TABLE public.academy_prizes_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_number TEXT NOT NULL,
  audit_date DATE DEFAULT CURRENT_DATE,
  academy TEXT,
  auditor TEXT,
  audit_type TEXT DEFAULT 'دوري',
  status TEXT DEFAULT 'مخطط',
  items JSONB DEFAULT '[]'::jsonb,
  total_system_qty INTEGER DEFAULT 0,
  total_actual_qty INTEGER DEFAULT 0,
  variance INTEGER DEFAULT 0,
  approved_by TEXT,
  approval_date TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS
ALTER TABLE public.academy_prizes_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_prizes_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_prizes_dispensing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academy_prizes_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for authenticated" ON public.academy_prizes_inventory FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.academy_prizes_receipts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.academy_prizes_dispensing FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for authenticated" ON public.academy_prizes_audit FOR ALL TO authenticated USING (true) WITH CHECK (true);
