
-- ==========================================
-- المرحلة 1: إنشاء جداول إدارة المرافق (13 جدول)
-- ==========================================

-- 1. سجل المرافق والمباني
CREATE TABLE public.facilities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'إداري',
  location TEXT,
  address TEXT,
  facility_location JSONB,
  gps_coords TEXT,
  area_sqm NUMERIC DEFAULT 0,
  built_up_area NUMERIC DEFAULT 0,
  land_area NUMERIC DEFAULT 0,
  floors INTEGER DEFAULT 1,
  rooms JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'تشغيلي',
  condition TEXT DEFAULT 'جيد',
  construction_year INTEGER,
  manager TEXT,
  contacts JSONB DEFAULT '[]'::jsonb,
  systems TEXT[] DEFAULT '{}',
  documents JSONB DEFAULT '[]'::jsonb,
  last_inspection TEXT,
  next_inspection TEXT,
  occupancy_rate NUMERIC DEFAULT 0,
  monthly_operating_cost NUMERIC DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. بلاغات الأعطال (F-01)
CREATE TABLE public.facility_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_number TEXT,
  title TEXT NOT NULL,
  description TEXT,
  source TEXT DEFAULT 'بلاغ إدارة',
  priority TEXT NOT NULL DEFAULT 'P2',
  status TEXT NOT NULL DEFAULT 'جديد',
  facility TEXT,
  location_detail TEXT,
  category TEXT DEFAULT 'عام',
  reported_by TEXT,
  reporter_department TEXT,
  reporter_phone TEXT,
  reporter_employee_id TEXT,
  reported_at TIMESTAMPTZ DEFAULT now(),
  date_time TIMESTAMPTZ,
  images TEXT[],
  impact TEXT,
  impact_scope TEXT,
  assigned_to TEXT,
  assigned_team TEXT,
  related_wo UUID,
  received_by TEXT,
  received_at TIMESTAMPTZ,
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  workflow_step TEXT DEFAULT 'استقبال',
  estimated_completion_date TIMESTAMPTZ,
  actual_completion_date TIMESTAMPTZ,
  closure_notes TEXT,
  satisfaction_rating INTEGER,
  escalation_level INTEGER DEFAULT 0,
  escalated_at TIMESTAMPTZ,
  escalated_to TEXT,
  escalation_reason TEXT,
  is_escalated BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. أوامر العمل (F-02)
CREATE TABLE public.facility_work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES public.facility_tickets(id),
  title TEXT NOT NULL,
  description TEXT,
  type TEXT DEFAULT 'تصحيحية',
  category TEXT DEFAULT 'عام',
  priority TEXT NOT NULL DEFAULT 'P2',
  status TEXT NOT NULL DEFAULT 'مفتوح',
  facility TEXT,
  location_detail TEXT,
  sla_level TEXT DEFAULT 'عادي',
  sla_response_time INTEGER DEFAULT 24,
  sla_resolution_time INTEGER DEFAULT 72,
  assigned_to TEXT,
  team TEXT,
  estimated_cost NUMERIC DEFAULT 0,
  actual_cost NUMERIC DEFAULT 0,
  materials_used JSONB DEFAULT '[]'::jsonb,
  safety_checks JSONB DEFAULT '[]'::jsonb,
  test_result TEXT,
  before_notes TEXT,
  after_notes TEXT,
  root_cause TEXT,
  corrective_action TEXT,
  is_repeat_failure BOOLEAN DEFAULT false,
  repeat_count INTEGER DEFAULT 0,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. الصيانة الوقائية (F-08)
CREATE TABLE public.preventive_maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_number TEXT,
  title TEXT NOT NULL,
  description TEXT,
  asset TEXT,
  facility TEXT,
  location_detail TEXT,
  category TEXT DEFAULT 'عام',
  priority TEXT DEFAULT 'عادي',
  frequency TEXT DEFAULT 'شهري',
  period TEXT,
  maintenance_type TEXT,
  estimated_duration INTEGER DEFAULT 60,
  checklist JSONB DEFAULT '[]'::jsonb,
  last_executed TIMESTAMPTZ,
  next_due TIMESTAMPTZ,
  assigned_to TEXT,
  responsible_person TEXT,
  status TEXT NOT NULL DEFAULT 'نشط',
  compliance NUMERIC DEFAULT 0,
  completion_percentage NUMERIC DEFAULT 0,
  execution_log JSONB DEFAULT '[]'::jsonb,
  safety_requirements TEXT[] DEFAULT '{}',
  tools_required TEXT[] DEFAULT '{}',
  spare_parts TEXT[] DEFAULT '{}',
  expected_parts TEXT[],
  approvals JSONB DEFAULT '[]'::jsonb,
  workflow_step TEXT DEFAULT 'إعداد',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. مقاولي الصيانة
CREATE TABLE public.facility_vendors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_en TEXT,
  service_scope TEXT[] DEFAULT '{}',
  category TEXT DEFAULT 'صيانة',
  classification TEXT DEFAULT 'ب',
  cr_number TEXT,
  tax_number TEXT,
  city TEXT,
  address TEXT,
  website TEXT,
  contract_start TEXT,
  contract_end TEXT,
  contract_value NUMERIC DEFAULT 0,
  payment_terms TEXT DEFAULT 'شهري',
  sla_response INTEGER DEFAULT 24,
  sla_resolution INTEGER DEFAULT 72,
  status TEXT NOT NULL DEFAULT 'نشط',
  rating NUMERIC DEFAULT 0,
  completed_jobs INTEGER DEFAULT 0,
  avg_response_time NUMERIC DEFAULT 0,
  complaints INTEGER DEFAULT 0,
  contact_person TEXT,
  phone TEXT,
  email TEXT,
  secondary_contact TEXT,
  secondary_phone TEXT,
  secondary_email TEXT,
  documents JSONB DEFAULT '[]'::jsonb,
  bank_info JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. سجلات النظافة
CREATE TABLE public.cleaning_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  facility TEXT,
  zone TEXT,
  floor TEXT,
  shift TEXT DEFAULT 'صباحي',
  inspector TEXT,
  inspection_date DATE DEFAULT CURRENT_DATE,
  checklist JSONB DEFAULT '[]'::jsonb,
  overall_score NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'مكتمل',
  issues TEXT,
  corrective_actions TEXT,
  images TEXT[],
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. فحوصات السلامة
CREATE TABLE public.safety_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inspection_number TEXT,
  facility TEXT,
  area TEXT,
  inspector TEXT,
  inspection_date DATE DEFAULT CURRENT_DATE,
  inspection_type TEXT DEFAULT 'دورية',
  category TEXT DEFAULT 'عام',
  checklist JSONB DEFAULT '[]'::jsonb,
  findings JSONB DEFAULT '[]'::jsonb,
  risk_level TEXT DEFAULT 'منخفض',
  overall_score NUMERIC DEFAULT 0,
  status TEXT DEFAULT 'مكتمل',
  corrective_actions TEXT,
  follow_up_date DATE,
  attachments TEXT[],
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. تدريبات الإخلاء
CREATE TABLE public.evacuation_drills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  drill_number TEXT,
  facility TEXT,
  drill_type TEXT DEFAULT 'حريق',
  drill_date DATE DEFAULT CURRENT_DATE,
  start_time TEXT,
  end_time TEXT,
  evacuation_time_seconds INTEGER,
  participants_count INTEGER DEFAULT 0,
  scenario TEXT,
  assembly_point TEXT,
  coordinator TEXT,
  evaluator TEXT,
  results JSONB DEFAULT '[]'::jsonb,
  issues_found JSONB DEFAULT '[]'::jsonb,
  overall_rating TEXT DEFAULT 'جيد',
  status TEXT DEFAULT 'مخطط',
  recommendations TEXT,
  attachments TEXT[],
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. تقارير الحوادث
CREATE TABLE public.incident_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_number TEXT,
  title TEXT NOT NULL,
  description TEXT,
  facility TEXT,
  location_detail TEXT,
  incident_type TEXT DEFAULT 'حادث عمل',
  severity TEXT DEFAULT 'متوسط',
  incident_date TIMESTAMPTZ DEFAULT now(),
  reported_by TEXT,
  reported_at TIMESTAMPTZ DEFAULT now(),
  injured_persons JSONB DEFAULT '[]'::jsonb,
  property_damage TEXT,
  damage_cost NUMERIC DEFAULT 0,
  root_cause TEXT,
  corrective_actions JSONB DEFAULT '[]'::jsonb,
  preventive_measures TEXT,
  witnesses TEXT[],
  investigation_status TEXT DEFAULT 'قيد التحقيق',
  investigator TEXT,
  status TEXT DEFAULT 'مفتوح',
  attachments TEXT[],
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. تقارير الحراسة
CREATE TABLE public.security_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_number TEXT,
  facility TEXT,
  guard_name TEXT,
  shift TEXT DEFAULT 'صباحي',
  round_date DATE DEFAULT CURRENT_DATE,
  start_time TEXT,
  end_time TEXT,
  checkpoints JSONB DEFAULT '[]'::jsonb,
  observations TEXT,
  incidents_found JSONB DEFAULT '[]'::jsonb,
  status TEXT DEFAULT 'مكتمل',
  weather_conditions TEXT,
  equipment_status TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. عقود الإيجار
CREATE TABLE public.lease_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_number TEXT,
  facility_name TEXT NOT NULL,
  address TEXT,
  landlord TEXT,
  landlord_contact TEXT,
  lease_type TEXT DEFAULT 'إيجار',
  start_date DATE,
  end_date DATE,
  renewal_date DATE,
  monthly_rent NUMERIC DEFAULT 0,
  annual_rent NUMERIC DEFAULT 0,
  payment_frequency TEXT DEFAULT 'شهري',
  status TEXT DEFAULT 'ساري',
  auto_renew BOOLEAN DEFAULT false,
  area_sqm NUMERIC DEFAULT 0,
  usage TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. الأنظمة الكهروميكانيكية
CREATE TABLE public.mep_systems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  system_code TEXT,
  name TEXT NOT NULL,
  system_type TEXT DEFAULT 'تكييف',
  facility TEXT,
  location_detail TEXT,
  manufacturer TEXT,
  model TEXT,
  serial_number TEXT,
  install_date DATE,
  warranty_end DATE,
  last_maintenance DATE,
  next_maintenance DATE,
  condition TEXT DEFAULT 'جيد',
  status TEXT DEFAULT 'تشغيلي',
  capacity TEXT,
  specifications JSONB,
  maintenance_history JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. سجل الدخول خارج الدوام
CREATE TABLE public.after_hours_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number TEXT,
  employee_name TEXT NOT NULL,
  employee_id TEXT,
  department TEXT,
  facility TEXT,
  purpose TEXT,
  access_date DATE DEFAULT CURRENT_DATE,
  expected_entry TEXT,
  expected_exit TEXT,
  actual_entry TIMESTAMPTZ,
  actual_exit TIMESTAMPTZ,
  companions JSONB DEFAULT '[]'::jsonb,
  equipment JSONB DEFAULT '[]'::jsonb,
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  status TEXT DEFAULT 'مسودة',
  security_guard TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==========================================
-- RLS Policies (جميع الجداول عامة القراءة)
-- ==========================================

ALTER TABLE public.facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facility_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facility_work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preventive_maintenance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.facility_vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cleaning_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_inspections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evacuation_drills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.security_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lease_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mep_systems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.after_hours_access ENABLE ROW LEVEL SECURITY;

-- Read policies
CREATE POLICY "Allow public read facilities" ON public.facilities FOR SELECT USING (true);
CREATE POLICY "Allow public read facility_tickets" ON public.facility_tickets FOR SELECT USING (true);
CREATE POLICY "Allow public read facility_work_orders" ON public.facility_work_orders FOR SELECT USING (true);
CREATE POLICY "Allow public read preventive_maintenance" ON public.preventive_maintenance FOR SELECT USING (true);
CREATE POLICY "Allow public read facility_vendors" ON public.facility_vendors FOR SELECT USING (true);
CREATE POLICY "Allow public read cleaning_records" ON public.cleaning_records FOR SELECT USING (true);
CREATE POLICY "Allow public read safety_inspections" ON public.safety_inspections FOR SELECT USING (true);
CREATE POLICY "Allow public read evacuation_drills" ON public.evacuation_drills FOR SELECT USING (true);
CREATE POLICY "Allow public read incident_reports" ON public.incident_reports FOR SELECT USING (true);
CREATE POLICY "Allow public read security_rounds" ON public.security_rounds FOR SELECT USING (true);
CREATE POLICY "Allow public read lease_contracts" ON public.lease_contracts FOR SELECT USING (true);
CREATE POLICY "Allow public read mep_systems" ON public.mep_systems FOR SELECT USING (true);
CREATE POLICY "Allow public read after_hours_access" ON public.after_hours_access FOR SELECT USING (true);

-- Write policies (authenticated users)
CREATE POLICY "Allow auth insert facilities" ON public.facilities FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update facilities" ON public.facilities FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete facilities" ON public.facilities FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert facility_tickets" ON public.facility_tickets FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update facility_tickets" ON public.facility_tickets FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete facility_tickets" ON public.facility_tickets FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert facility_work_orders" ON public.facility_work_orders FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update facility_work_orders" ON public.facility_work_orders FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete facility_work_orders" ON public.facility_work_orders FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert preventive_maintenance" ON public.preventive_maintenance FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update preventive_maintenance" ON public.preventive_maintenance FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete preventive_maintenance" ON public.preventive_maintenance FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert facility_vendors" ON public.facility_vendors FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update facility_vendors" ON public.facility_vendors FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete facility_vendors" ON public.facility_vendors FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert cleaning_records" ON public.cleaning_records FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update cleaning_records" ON public.cleaning_records FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete cleaning_records" ON public.cleaning_records FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert safety_inspections" ON public.safety_inspections FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update safety_inspections" ON public.safety_inspections FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete safety_inspections" ON public.safety_inspections FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert evacuation_drills" ON public.evacuation_drills FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update evacuation_drills" ON public.evacuation_drills FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete evacuation_drills" ON public.evacuation_drills FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert incident_reports" ON public.incident_reports FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update incident_reports" ON public.incident_reports FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete incident_reports" ON public.incident_reports FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert security_rounds" ON public.security_rounds FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update security_rounds" ON public.security_rounds FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete security_rounds" ON public.security_rounds FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert lease_contracts" ON public.lease_contracts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update lease_contracts" ON public.lease_contracts FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete lease_contracts" ON public.lease_contracts FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert mep_systems" ON public.mep_systems FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update mep_systems" ON public.mep_systems FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete mep_systems" ON public.mep_systems FOR DELETE TO authenticated USING (true);

CREATE POLICY "Allow auth insert after_hours_access" ON public.after_hours_access FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Allow auth update after_hours_access" ON public.after_hours_access FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Allow auth delete after_hours_access" ON public.after_hours_access FOR DELETE TO authenticated USING (true);

-- Allow anon insert for non-authenticated testing
CREATE POLICY "Allow anon insert facilities" ON public.facilities FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update facilities" ON public.facilities FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete facilities" ON public.facilities FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert facility_tickets" ON public.facility_tickets FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update facility_tickets" ON public.facility_tickets FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete facility_tickets" ON public.facility_tickets FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert facility_work_orders" ON public.facility_work_orders FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update facility_work_orders" ON public.facility_work_orders FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete facility_work_orders" ON public.facility_work_orders FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert preventive_maintenance" ON public.preventive_maintenance FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update preventive_maintenance" ON public.preventive_maintenance FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete preventive_maintenance" ON public.preventive_maintenance FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert facility_vendors" ON public.facility_vendors FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update facility_vendors" ON public.facility_vendors FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete facility_vendors" ON public.facility_vendors FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert cleaning_records" ON public.cleaning_records FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update cleaning_records" ON public.cleaning_records FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete cleaning_records" ON public.cleaning_records FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert safety_inspections" ON public.safety_inspections FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update safety_inspections" ON public.safety_inspections FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete safety_inspections" ON public.safety_inspections FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert evacuation_drills" ON public.evacuation_drills FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update evacuation_drills" ON public.evacuation_drills FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete evacuation_drills" ON public.evacuation_drills FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert incident_reports" ON public.incident_reports FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update incident_reports" ON public.incident_reports FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete incident_reports" ON public.incident_reports FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert security_rounds" ON public.security_rounds FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update security_rounds" ON public.security_rounds FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete security_rounds" ON public.security_rounds FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert lease_contracts" ON public.lease_contracts FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update lease_contracts" ON public.lease_contracts FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete lease_contracts" ON public.lease_contracts FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert mep_systems" ON public.mep_systems FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update mep_systems" ON public.mep_systems FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete mep_systems" ON public.mep_systems FOR DELETE TO anon USING (true);

CREATE POLICY "Allow anon insert after_hours_access" ON public.after_hours_access FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow anon update after_hours_access" ON public.after_hours_access FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow anon delete after_hours_access" ON public.after_hours_access FOR DELETE TO anon USING (true);
