
-- 1. Branches table
CREATE TABLE public.setting_branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text NOT NULL,
  city text NOT NULL,
  address text DEFAULT '',
  manager text DEFAULT '',
  phone text DEFAULT '',
  email text DEFAULT '',
  fax text DEFAULT '',
  postal_code text DEFAULT '',
  latitude text DEFAULT '',
  longitude text DEFAULT '',
  type text NOT NULL DEFAULT 'فرع',
  status text NOT NULL DEFAULT 'نشط',
  employee_count integer DEFAULT 0,
  asset_count integer DEFAULT 0,
  opening_date text DEFAULT '',
  working_hours text DEFAULT '08:00 - 16:00',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.setting_branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated read" ON public.setting_branches FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin/manager write" ON public.setting_branches FOR ALL TO authenticated USING (public.is_admin_or_manager(auth.uid()));

-- 2. Locations table
CREATE TABLE public.setting_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  branch text DEFAULT '',
  floor text DEFAULT '',
  room text DEFAULT '',
  type text NOT NULL DEFAULT 'مكتب',
  capacity integer DEFAULT 0,
  asset_count integer DEFAULT 0,
  status text NOT NULL DEFAULT 'نشط',
  responsible_person text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.setting_locations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated read" ON public.setting_locations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin/manager write" ON public.setting_locations FOR ALL TO authenticated USING (public.is_admin_or_manager(auth.uid()));

-- 3. Vendors table
CREATE TABLE public.setting_vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text DEFAULT '',
  phone text DEFAULT '',
  email text DEFAULT '',
  address text DEFAULT '',
  city text DEFAULT '',
  rating numeric(3,2) DEFAULT 0,
  status text NOT NULL DEFAULT 'نشط',
  qualification_status text DEFAULT 'جديد',
  specialization text DEFAULT '',
  tax_number text DEFAULT '',
  cr_number text DEFAULT '',
  contact_person text DEFAULT '',
  contact_phone text DEFAULT '',
  bank_name text DEFAULT '',
  iban text DEFAULT '',
  contract_start text DEFAULT '',
  contract_end text DEFAULT '',
  payment_terms text DEFAULT '30 يوم',
  notes text DEFAULT '',
  total_orders integer DEFAULT 0,
  total_amount numeric(15,2) DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.setting_vendors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated read" ON public.setting_vendors FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin/manager write" ON public.setting_vendors FOR ALL TO authenticated USING (public.is_admin_or_manager(auth.uid()));

-- 4. Vendor evaluations table
CREATE TABLE public.setting_vendor_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.setting_vendors(id) ON DELETE CASCADE,
  date text NOT NULL,
  quality_score numeric(3,2) DEFAULT 0,
  delivery_score numeric(3,2) DEFAULT 0,
  price_score numeric(3,2) DEFAULT 0,
  communication_score numeric(3,2) DEFAULT 0,
  overall_score numeric(3,2) DEFAULT 0,
  evaluator text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.setting_vendor_evaluations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated read" ON public.setting_vendor_evaluations FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin/manager write" ON public.setting_vendor_evaluations FOR ALL TO authenticated USING (public.is_admin_or_manager(auth.uid()));

-- 5. Fleet definitions table (key-value style)
CREATE TABLE public.fleet_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  name text NOT NULL,
  name_en text DEFAULT '',
  code text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  notes text DEFAULT '',
  priority text DEFAULT 'medium',
  sort_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.fleet_definitions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow authenticated read" ON public.fleet_definitions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Allow admin/manager write" ON public.fleet_definitions FOR ALL TO authenticated USING (public.is_admin_or_manager(auth.uid()));
