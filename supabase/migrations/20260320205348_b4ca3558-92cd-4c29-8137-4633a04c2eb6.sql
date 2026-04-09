
-- ═══════════════════════════════════════════════════════════════
-- Academy Operations Tables (11 tables)
-- ═══════════════════════════════════════════════════════════════

-- 1. academy_routes
CREATE TABLE public.academy_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_name text NOT NULL,
  academy text NOT NULL DEFAULT '',
  driver text DEFAULT '',
  driver_phone text DEFAULT '',
  vehicle text DEFAULT '',
  vehicle_plate text DEFAULT '',
  pickup_stops jsonb DEFAULT '[]'::jsonb,
  total_students integer DEFAULT 0,
  distance_km numeric DEFAULT 0,
  estimated_duration integer DEFAULT 0,
  start_time text DEFAULT '06:00',
  end_time text DEFAULT '07:00',
  supervisor text DEFAULT '',
  supervisor_phone text DEFAULT '',
  company_name text DEFAULT '',
  contract_number text DEFAULT '',
  price_per_trip numeric DEFAULT 0,
  status text DEFAULT 'نشط',
  is_active boolean DEFAULT true,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_routes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_routes" ON public.academy_routes FOR ALL USING (true) WITH CHECK (true);

-- 2. academy_student_links
CREATE TABLE public.academy_student_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_name text NOT NULL,
  id_number text DEFAULT '',
  education_level text DEFAULT '',
  grade text DEFAULT '',
  classification text DEFAULT '',
  neighborhood text DEFAULT '',
  route_id uuid REFERENCES public.academy_routes(id) ON DELETE SET NULL,
  route_name text DEFAULT '',
  bus_id text DEFAULT '',
  bus_name text DEFAULT '',
  pickup_stop text DEFAULT '',
  parent_phone text DEFAULT '',
  status text DEFAULT 'نشط',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_student_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_student_links" ON public.academy_student_links FOR ALL USING (true) WITH CHECK (true);

-- 3. academy_daily_trips
CREATE TABLE public.academy_daily_trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid REFERENCES public.academy_routes(id) ON DELETE SET NULL,
  route_name text DEFAULT '',
  academy text DEFAULT '',
  driver text DEFAULT '',
  vehicle text DEFAULT '',
  date date NOT NULL DEFAULT CURRENT_DATE,
  trip_type text DEFAULT 'ذهاب',
  period text DEFAULT 'صباحي',
  students_boarded integer DEFAULT 0,
  students_expected integer DEFAULT 0,
  absent_students jsonb DEFAULT '[]'::jsonb,
  departure_time text DEFAULT '',
  arrival_time text DEFAULT '',
  on_time_status text DEFAULT 'في الموعد',
  odometer_start numeric DEFAULT 0,
  odometer_end numeric DEFAULT 0,
  distance_km numeric DEFAULT 0,
  status text DEFAULT 'مكتمل',
  review_status text DEFAULT 'بانتظار المراجعة',
  reviewed_by text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_daily_trips ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_daily_trips" ON public.academy_daily_trips FOR ALL USING (true) WITH CHECK (true);

-- 4. academy_attendance
CREATE TABLE public.academy_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid REFERENCES public.academy_daily_trips(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  student_name text NOT NULL,
  id_number text DEFAULT '',
  route_id uuid REFERENCES public.academy_routes(id) ON DELETE SET NULL,
  route_name text DEFAULT '',
  classification text DEFAULT '',
  bus_status text DEFAULT 'حاضر',
  bus_time text,
  bus_driver text DEFAULT '',
  bus_notes text DEFAULT '',
  arrival_status text DEFAULT 'مُسلَّم',
  arrival_time text,
  supervisor text DEFAULT '',
  received_by text DEFAULT '',
  arrival_notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_attendance" ON public.academy_attendance FOR ALL USING (true) WITH CHECK (true);

-- 5. academy_transport_invoices
CREATE TABLE public.academy_transport_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL DEFAULT '',
  company_name text DEFAULT '',
  period_from date,
  period_to date,
  total_trips integer DEFAULT 0,
  total_students integer DEFAULT 0,
  unit_price numeric DEFAULT 0,
  total_amount numeric DEFAULT 0,
  vat_amount numeric DEFAULT 0,
  grand_total numeric DEFAULT 0,
  status text DEFAULT 'إعداد',
  submission_date date,
  approval_date date,
  payment_date date,
  routes text[] DEFAULT '{}',
  notes text DEFAULT '',
  claim_status text DEFAULT 'معلق',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_transport_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_transport_invoices" ON public.academy_transport_invoices FOR ALL USING (true) WITH CHECK (true);

-- 6. academy_transport_tickets
CREATE TABLE public.academy_transport_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL DEFAULT '',
  title text NOT NULL,
  description text DEFAULT '',
  category text DEFAULT 'نقل',
  priority text DEFAULT 'متوسط',
  status text DEFAULT 'جديد',
  academy text DEFAULT '',
  route_name text DEFAULT '',
  reporter text DEFAULT '',
  assignee text DEFAULT '',
  sla_hours integer DEFAULT 24,
  response_time text,
  resolution_time text,
  escalation_level integer DEFAULT 0,
  corrective_action text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_transport_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_transport_tickets" ON public.academy_transport_tickets FOR ALL USING (true) WITH CHECK (true);

-- 7. academy_meal_needs
CREATE TABLE public.academy_meal_needs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number text NOT NULL DEFAULT '',
  date date NOT NULL DEFAULT CURRENT_DATE,
  academy text NOT NULL DEFAULT '',
  meal_type text DEFAULT 'غداء',
  meal_description text DEFAULT '',
  students_count integer DEFAULT 0,
  reserve_percent numeric DEFAULT 5,
  total_quantity integer DEFAULT 0,
  supplier text DEFAULT '',
  status text DEFAULT 'تقدير الاحتياج',
  requested_by text DEFAULT '',
  approved_by text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_meal_needs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_meal_needs" ON public.academy_meal_needs FOR ALL USING (true) WITH CHECK (true);

-- 8. academy_meal_deliveries
CREATE TABLE public.academy_meal_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL DEFAULT CURRENT_DATE,
  academy text NOT NULL DEFAULT '',
  supplier text DEFAULT '',
  meal_type text DEFAULT 'غداء',
  expected_qty integer DEFAULT 0,
  received_qty integer DEFAULT 0,
  delivery_time text DEFAULT '',
  expected_time text DEFAULT '',
  temperature text DEFAULT '',
  quality_check text DEFAULT 'مطابق',
  packaging text DEFAULT 'جيد',
  haccp_compliant boolean DEFAULT true,
  inspector text DEFAULT '',
  received_by text DEFAULT '',
  status text DEFAULT 'مُستلم',
  items text DEFAULT '',
  notes text DEFAULT '',
  workflow_stage text DEFAULT 'receive',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_meal_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_meal_deliveries" ON public.academy_meal_deliveries FOR ALL USING (true) WITH CHECK (true);

-- 9. academy_meal_invoices
CREATE TABLE public.academy_meal_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL DEFAULT '',
  supplier text DEFAULT '',
  period_from date,
  period_to date,
  total_days integer DEFAULT 0,
  total_meals integer DEFAULT 0,
  unit_price numeric DEFAULT 0,
  total_amount numeric DEFAULT 0,
  vat_amount numeric DEFAULT 0,
  grand_total numeric DEFAULT 0,
  status text DEFAULT 'مسودة',
  submission_date date,
  approval_date date,
  academies text[] DEFAULT '{}',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_meal_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_meal_invoices" ON public.academy_meal_invoices FOR ALL USING (true) WITH CHECK (true);

-- 10. academy_meal_tickets
CREATE TABLE public.academy_meal_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number text NOT NULL DEFAULT '',
  title text NOT NULL,
  description text DEFAULT '',
  category text DEFAULT 'جودة',
  ticket_type text DEFAULT 'شكوى',
  priority text DEFAULT 'متوسط',
  status text DEFAULT 'بلاغ',
  academy text DEFAULT '',
  supplier text DEFAULT '',
  meal_date date,
  reporter text DEFAULT '',
  assignee text DEFAULT '',
  sla_hours integer DEFAULT 4,
  response_time text,
  resolution_time text,
  corrective_action text DEFAULT '',
  escalation_level integer DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_meal_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_meal_tickets" ON public.academy_meal_tickets FOR ALL USING (true) WITH CHECK (true);

-- 11. academy_visitors
CREATE TABLE public.academy_visitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL DEFAULT CURRENT_DATE,
  visitor_name text NOT NULL,
  id_number text DEFAULT '',
  phone text DEFAULT '',
  organization text DEFAULT '',
  purpose text DEFAULT '',
  academy text DEFAULT '',
  host_name text DEFAULT '',
  host_title text DEFAULT '',
  entry_time text DEFAULT '',
  exit_time text DEFAULT '',
  vehicle_plate text DEFAULT '',
  status text DEFAULT 'بانتظار الاعتماد',
  badge_number text DEFAULT '',
  approval_stage text DEFAULT 'طلب',
  approved_by text DEFAULT '',
  notes text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.academy_visitors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_visitors" ON public.academy_visitors FOR ALL USING (true) WITH CHECK (true);
