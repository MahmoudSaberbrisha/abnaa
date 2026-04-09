
-- Consumables tables
CREATE TABLE public.consumables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'مستلزمات مكتبية',
  unit TEXT NOT NULL DEFAULT 'قطعة',
  monthly_rate NUMERIC DEFAULT 0,
  current_stock NUMERIC DEFAULT 0,
  reorder_level NUMERIC DEFAULT 0,
  max_stock NUMERIC DEFAULT 0,
  unit_cost NUMERIC DEFAULT 0,
  last_refill TEXT,
  supplier TEXT,
  location TEXT,
  barcode TEXT,
  expiry_date TEXT,
  batch_number TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.consumable_dispense_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number TEXT NOT NULL UNIQUE,
  consumable_id UUID REFERENCES public.consumables(id) ON DELETE CASCADE,
  consumable_name TEXT NOT NULL,
  department TEXT,
  requester TEXT NOT NULL,
  quantity NUMERIC NOT NULL DEFAULT 1,
  unit TEXT DEFAULT 'قطعة',
  status TEXT NOT NULL DEFAULT 'جديد',
  request_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_by TEXT,
  approved_date TIMESTAMPTZ,
  dispensed_date TIMESTAMPTZ,
  justification TEXT,
  priority TEXT DEFAULT 'عادي',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.consumable_consumption_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  month TEXT NOT NULL,
  category TEXT NOT NULL,
  planned NUMERIC DEFAULT 0,
  actual NUMERIC DEFAULT 0,
  variance NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.consumable_reorder_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  consumable_id UUID REFERENCES public.consumables(id) ON DELETE CASCADE,
  consumable_name TEXT NOT NULL,
  current_stock NUMERIC DEFAULT 0,
  reorder_level NUMERIC DEFAULT 0,
  max_stock NUMERIC DEFAULT 0,
  days_until_stockout NUMERIC DEFAULT 0,
  alert_level TEXT DEFAULT 'عادي',
  suggested_order_qty NUMERIC DEFAULT 0,
  estimated_cost NUMERIC DEFAULT 0,
  supplier TEXT,
  lead_time_days NUMERIC DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Custody transfers table
CREATE TABLE public.custody_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transfer_number TEXT NOT NULL UNIQUE,
  handover_id UUID REFERENCES public.custody_handovers(id) ON DELETE CASCADE NOT NULL,
  asset_id TEXT,
  asset_name TEXT NOT NULL,
  from_employee_id TEXT NOT NULL,
  from_employee_name TEXT NOT NULL,
  from_department TEXT,
  to_employee_id TEXT NOT NULL,
  to_employee_name TEXT NOT NULL,
  to_department TEXT,
  transfer_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  reason TEXT,
  approved_by TEXT,
  condition TEXT DEFAULT 'جيد',
  notes TEXT,
  status TEXT DEFAULT 'معلق',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.consumables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumable_dispense_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumable_consumption_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consumable_reorder_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custody_transfers ENABLE ROW LEVEL SECURITY;

-- RLS Policies (allow all for authenticated users)
CREATE POLICY "Authenticated users can manage consumables" ON public.consumables FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can manage dispense requests" ON public.consumable_dispense_requests FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can manage consumption records" ON public.consumable_consumption_records FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can manage reorder alerts" ON public.consumable_reorder_alerts FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users can manage custody transfers" ON public.custody_transfers FOR ALL TO authenticated USING (true) WITH CHECK (true);
