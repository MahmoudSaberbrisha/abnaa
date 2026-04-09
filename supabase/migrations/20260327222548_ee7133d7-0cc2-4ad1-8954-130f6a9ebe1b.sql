
-- Fire Equipment table
CREATE TABLE public.fire_equipment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id text,
  type text NOT NULL DEFAULT 'طفاية حريق',
  location text,
  facility text,
  last_inspection date,
  next_inspection date,
  status text DEFAULT 'صالح',
  expiry_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fire_equipment ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all fire_equipment" ON public.fire_equipment FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all fire_equipment" ON public.fire_equipment FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Daily Inspections table
CREATE TABLE public.daily_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_number text,
  facility text,
  inspector text,
  date date DEFAULT CURRENT_DATE,
  shift text DEFAULT 'صباحي',
  items jsonb DEFAULT '[]',
  overall_result text DEFAULT 'مطابق',
  signature text,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.daily_inspections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all daily_inspections" ON public.daily_inspections FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all daily_inspections" ON public.daily_inspections FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- D3 Fire Extinguisher Inspections
CREATE TABLE public.d3_inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  extinguisher_id text,
  location text,
  type text,
  weight text,
  inspection_date date DEFAULT CURRENT_DATE,
  inspector text,
  pressure_gauge text DEFAULT 'سليم',
  safety_pin text DEFAULT 'سليم',
  hose text DEFAULT 'سليم',
  body text DEFAULT 'سليم',
  label text DEFAULT 'واضح',
  expiry_date date,
  accessible text DEFAULT 'نعم',
  signage text DEFAULT 'موجود',
  result text DEFAULT 'مطابق',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.d3_inspections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all d3_inspections" ON public.d3_inspections FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all d3_inspections" ON public.d3_inspections FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vendor SLA Contracts
CREATE TABLE public.vendor_sla_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES facility_vendors(id) ON DELETE CASCADE,
  response_time numeric DEFAULT 4,
  resolution_time numeric DEFAULT 24,
  availability_target numeric DEFAULT 95,
  quality_target numeric DEFAULT 90,
  penalty_clause text,
  review_frequency text DEFAULT 'شهري',
  last_review date,
  next_review date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_sla_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all vendor_sla_contracts" ON public.vendor_sla_contracts FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all vendor_sla_contracts" ON public.vendor_sla_contracts FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vendor Evaluations
CREATE TABLE public.vendor_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES facility_vendors(id) ON DELETE CASCADE,
  vendor_name text,
  period text,
  evaluator text,
  date date DEFAULT CURRENT_DATE,
  scores jsonb DEFAULT '[]',
  overall_score numeric DEFAULT 0,
  recommendation text DEFAULT 'استمرار',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_evaluations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all vendor_evaluations" ON public.vendor_evaluations FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all vendor_evaluations" ON public.vendor_evaluations FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vendor Escalations
CREATE TABLE public.vendor_escalations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES facility_vendors(id) ON DELETE CASCADE,
  vendor_name text,
  type text,
  description text,
  severity text DEFAULT 'تحذير',
  escalation_level integer DEFAULT 1,
  date date DEFAULT CURRENT_DATE,
  status text DEFAULT 'مفتوح',
  resolution text,
  escalation_history jsonb DEFAULT '[]',
  deadline date,
  penalty text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_escalations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all vendor_escalations" ON public.vendor_escalations FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all vendor_escalations" ON public.vendor_escalations FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vendor Work Permits
CREATE TABLE public.vendor_work_permits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES facility_vendors(id) ON DELETE CASCADE,
  vendor_name text,
  scope text,
  location text,
  facility text,
  risks jsonb DEFAULT '[]',
  precautions jsonb DEFAULT '[]',
  start_date date,
  end_date date,
  workers integer DEFAULT 1,
  supervisor text,
  approved_by text,
  approved_at timestamptz,
  status text DEFAULT 'مسودة',
  safety_check_completed boolean DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_work_permits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all vendor_work_permits" ON public.vendor_work_permits FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all vendor_work_permits" ON public.vendor_work_permits FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vendor Safety Checklists
CREATE TABLE public.vendor_safety_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES facility_vendors(id) ON DELETE CASCADE,
  vendor_name text,
  work_permit_id uuid REFERENCES vendor_work_permits(id) ON DELETE SET NULL,
  date date DEFAULT CURRENT_DATE,
  inspector text,
  items jsonb DEFAULT '[]',
  overall_result text DEFAULT 'مطابق',
  corrective_actions text,
  follow_up_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_safety_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all vendor_safety_checklists" ON public.vendor_safety_checklists FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all vendor_safety_checklists" ON public.vendor_safety_checklists FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vendor Contracts (facility-specific)
CREATE TABLE public.vendor_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES facility_vendors(id) ON DELETE CASCADE,
  vendor_name text,
  title text,
  type text DEFAULT 'صيانة',
  value numeric DEFAULT 0,
  start_date date,
  end_date date,
  status text DEFAULT 'نشط',
  payment_terms text,
  auto_renew boolean DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all vendor_contracts" ON public.vendor_contracts FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all vendor_contracts" ON public.vendor_contracts FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Vendor Invoices (facility-specific)
CREATE TABLE public.vendor_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid REFERENCES facility_vendors(id) ON DELETE CASCADE,
  vendor_name text,
  contract_id uuid REFERENCES vendor_contracts(id) ON DELETE SET NULL,
  invoice_number text,
  description text,
  amount numeric DEFAULT 0,
  tax_amount numeric DEFAULT 0,
  total_amount numeric DEFAULT 0,
  issue_date date DEFAULT CURRENT_DATE,
  due_date date,
  status text DEFAULT 'مسودة',
  payment_date date,
  payment_method text,
  payment_ref text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendor_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all vendor_invoices" ON public.vendor_invoices FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all vendor_invoices" ON public.vendor_invoices FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Event Form Records (general form for all event forms)
CREATE TABLE public.event_form_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  form_code text NOT NULL,
  title text NOT NULL,
  event_name text,
  event_date date,
  location text,
  requester text,
  department text,
  status text DEFAULT 'جديد',
  priority text DEFAULT 'عادي',
  notes text,
  details jsonb DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.event_form_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all event_form_records" ON public.event_form_records FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all event_form_records" ON public.event_form_records FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Facility Audit Trail
CREATE TABLE public.facility_audit_trail (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp timestamptz NOT NULL DEFAULT now(),
  module text NOT NULL,
  action text NOT NULL,
  entity_id text,
  entity_name text,
  performed_by text,
  performed_by_role text,
  approved_by text,
  ip_address text,
  old_value jsonb,
  new_value jsonb,
  notes text,
  session_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.facility_audit_trail ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow anon all facility_audit_trail" ON public.facility_audit_trail FOR ALL TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow auth all facility_audit_trail" ON public.facility_audit_trail FOR ALL TO authenticated USING (true) WITH CHECK (true);
