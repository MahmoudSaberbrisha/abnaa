
CREATE TABLE public.it_equipment (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  equipment_number TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  name_en TEXT,
  category TEXT NOT NULL DEFAULT 'حاسب مكتبي',
  brand TEXT,
  model TEXT,
  serial_number TEXT,
  barcode TEXT,
  status TEXT NOT NULL DEFAULT 'نشط',
  condition TEXT DEFAULT 'جيد',
  location TEXT,
  building TEXT,
  floor TEXT,
  room TEXT,
  department TEXT,
  assignee TEXT,
  assignee_id TEXT,
  purchase_date TEXT,
  purchase_cost NUMERIC,
  supplier TEXT,
  warranty_start TEXT,
  warranty_end TEXT,
  ip_address TEXT,
  mac_address TEXT,
  os TEXT,
  specs JSONB,
  notes TEXT,
  image_url TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.it_equipment ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to it_equipment"
  ON public.it_equipment FOR ALL
  USING (true)
  WITH CHECK (true);
