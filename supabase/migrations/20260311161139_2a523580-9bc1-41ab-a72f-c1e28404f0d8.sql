
-- Custody Inventory Campaigns
CREATE TABLE public.custody_inventory_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  campaign_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'جارية',
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.custody_inventory_campaigns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access custody_inventory_campaigns" ON public.custody_inventory_campaigns
  FOR ALL TO public USING (true) WITH CHECK (true);

-- Custody Inventory Items
CREATE TABLE public.custody_inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.custody_inventory_campaigns(id) ON DELETE CASCADE,
  employee_id text NOT NULL,
  employee_name text NOT NULL,
  department text,
  job_title text,
  item_name text NOT NULL,
  item_code text,
  serial_number text,
  category text DEFAULT 'أخرى',
  condition text DEFAULT 'جيد',
  location text,
  quantity integer DEFAULT 1,
  estimated_value numeric DEFAULT 0,
  handover_date date,
  notes text,
  status text NOT NULL DEFAULT 'بانتظار التحقق',
  inventory_date date NOT NULL DEFAULT CURRENT_DATE,
  verified_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.custody_inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access custody_inventory_items" ON public.custody_inventory_items
  FOR ALL TO public USING (true) WITH CHECK (true);
