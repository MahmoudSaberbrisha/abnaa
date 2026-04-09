-- جدول طلبات الفعاليات
CREATE TABLE IF NOT EXISTS public.event_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number text NOT NULL,
  title text NOT NULL,
  event_type text NOT NULL DEFAULT 'لقاء',
  description text,
  objective text,
  target_audience text,
  expected_attendees integer DEFAULT 10,
  event_date date NOT NULL,
  start_time time,
  end_time time,
  duration_days integer DEFAULT 1,
  venue_type text DEFAULT 'داخلي',
  preferred_venue text,
  requires_transportation boolean DEFAULT false,
  requires_hospitality boolean DEFAULT false,
  requires_accommodation boolean DEFAULT false,
  requires_equipment boolean DEFAULT false,
  special_requirements text,
  estimated_budget numeric DEFAULT 0,
  department text,
  requested_by text NOT NULL,
  requester_phone text,
  requester_email text,
  status text NOT NULL DEFAULT 'مسودة',
  priority text DEFAULT 'عادية',
  approval_status text DEFAULT 'بانتظار',
  approved_by text,
  approval_date timestamptz,
  rejection_reason text,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- جدول خطط تشغيل الفعاليات (Run Sheet)
CREATE TABLE IF NOT EXISTS public.event_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_number text NOT NULL,
  event_request_id uuid REFERENCES public.event_requests(id) ON DELETE CASCADE,
  title text NOT NULL,
  event_date date NOT NULL,
  venue text,
  venue_address text,
  coordinator_name text,
  coordinator_phone text,
  
  -- الجدول الزمني (Run Sheet items as JSONB)
  schedule jsonb DEFAULT '[]'::jsonb,
  
  -- فريق العمل
  team_members jsonb DEFAULT '[]'::jsonb,
  
  -- الموارد والمعدات
  resources jsonb DEFAULT '[]'::jsonb,
  
  -- تقدير التكاليف
  cost_items jsonb DEFAULT '[]'::jsonb,
  estimated_total numeric DEFAULT 0,
  approved_budget numeric DEFAULT 0,
  
  -- المخاطر والخطط البديلة
  risks jsonb DEFAULT '[]'::jsonb,
  contingency_plans text,
  
  status text NOT NULL DEFAULT 'مسودة',
  approval_status text DEFAULT 'بانتظار',
  approved_by text,
  approval_date timestamptz,
  
  notes text,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- جدول حجوزات الفعاليات (قاعات/فنادق/تذاكر/نقل)
CREATE TABLE IF NOT EXISTS public.event_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_number text NOT NULL,
  event_request_id uuid REFERENCES public.event_requests(id) ON DELETE SET NULL,
  event_plan_id uuid REFERENCES public.event_plans(id) ON DELETE SET NULL,
  
  booking_type text NOT NULL, -- قاعة، فندق، تذاكر_طيران، تذاكر_قطار، نقل، أخرى
  
  -- تفاصيل الحجز
  item_name text NOT NULL,
  provider_vendor text,
  provider_contact text,
  
  -- للقاعات
  room_id uuid REFERENCES public.meeting_rooms(id) ON DELETE SET NULL,
  
  -- التواريخ والأوقات
  booking_date date NOT NULL,
  check_in_date date,
  check_out_date date,
  start_time time,
  end_time time,
  
  -- الكمية والتكلفة
  quantity integer DEFAULT 1,
  unit_cost numeric DEFAULT 0,
  total_cost numeric DEFAULT 0,
  currency text DEFAULT 'SAR',
  
  -- للنقل
  pickup_location text,
  dropoff_location text,
  vehicle_type text,
  passengers integer,
  
  -- للفنادق
  room_type text,
  meal_plan text,
  guests jsonb DEFAULT '[]'::jsonb,
  
  confirmation_number text,
  payment_status text DEFAULT 'غير مدفوع',
  payment_method text,
  invoice_number text,
  
  status text NOT NULL DEFAULT 'مبدئي',
  notes text,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- جدول العمليات الميدانية
CREATE TABLE IF NOT EXISTS public.event_operations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_number text NOT NULL,
  event_request_id uuid REFERENCES public.event_requests(id) ON DELETE CASCADE,
  event_plan_id uuid REFERENCES public.event_plans(id) ON DELETE SET NULL,
  
  operation_type text NOT NULL, -- تجهيز_قاعة، نقل_معدات، استقبال، تنسيق، إغلاق
  title text NOT NULL,
  description text,
  
  -- التوقيت
  scheduled_date date NOT NULL,
  scheduled_time time,
  actual_start_time timestamptz,
  actual_end_time timestamptz,
  
  -- الموقع
  location text,
  
  -- المسؤولون
  assigned_to text,
  team_members jsonb DEFAULT '[]'::jsonb,
  
  -- المعدات والمواد
  equipment_list jsonb DEFAULT '[]'::jsonb,
  materials_list jsonb DEFAULT '[]'::jsonb,
  
  -- الحالة
  status text NOT NULL DEFAULT 'مجدولة',
  progress_percentage integer DEFAULT 0,
  
  -- الملاحظات والمشاكل
  notes text,
  issues jsonb DEFAULT '[]'::jsonb,
  
  checklist jsonb DEFAULT '[]'::jsonb,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- جدول التقييم والإقفال
CREATE TABLE IF NOT EXISTS public.event_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evaluation_number text NOT NULL,
  event_request_id uuid REFERENCES public.event_requests(id) ON DELETE CASCADE,
  event_plan_id uuid REFERENCES public.event_plans(id) ON DELETE SET NULL,
  
  -- التكاليف الفعلية
  actual_costs jsonb DEFAULT '[]'::jsonb,
  total_actual_cost numeric DEFAULT 0,
  budget_variance numeric DEFAULT 0,
  variance_percentage numeric DEFAULT 0,
  variance_reasons text,
  
  -- الحضور
  actual_attendees integer,
  attendees_variance integer,
  
  -- تقييم الفعالية
  overall_rating integer, -- 1-5
  objective_achieved boolean,
  objective_achievement_notes text,
  
  -- تقييم الموردين
  vendor_evaluations jsonb DEFAULT '[]'::jsonb,
  
  -- استطلاع رضا الحضور
  attendee_satisfaction_score numeric,
  feedback_summary text,
  
  -- الدروس المستفادة
  lessons_learned jsonb DEFAULT '[]'::jsonb,
  improvement_suggestions jsonb DEFAULT '[]'::jsonb,
  
  -- التوصيات
  recommendations text,
  
  -- الوثائق النهائية
  final_report_url text,
  photo_gallery jsonb DEFAULT '[]'::jsonb,
  
  status text NOT NULL DEFAULT 'مسودة',
  submitted_by text,
  submitted_at timestamptz,
  reviewed_by text,
  reviewed_at timestamptz,
  
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- جدول المراسلات والتنسيق
CREATE TABLE IF NOT EXISTS public.event_correspondence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_number text NOT NULL,
  event_request_id uuid REFERENCES public.event_requests(id) ON DELETE CASCADE,
  
  correspondence_type text NOT NULL, -- مراسلة_داخلية، مراسلة_خارجية، طلب_عروض، تأكيد_حجز، شكر
  subject text NOT NULL,
  recipient_type text, -- إدارة، مورد، ضيف، جهة_حكومية
  recipient_name text,
  recipient_organization text,
  recipient_email text,
  recipient_phone text,
  
  content text,
  
  -- للمراسلات الصادرة
  sent_date timestamptz,
  sent_by text,
  
  -- للمراسلات الواردة
  received_date timestamptz,
  received_from text,
  
  status text NOT NULL DEFAULT 'مسودة',
  requires_response boolean DEFAULT false,
  response_deadline date,
  response_received boolean DEFAULT false,
  response_date timestamptz,
  
  attachments jsonb DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.event_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_correspondence ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Allow public access event_requests" ON public.event_requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access event_plans" ON public.event_plans FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access event_bookings" ON public.event_bookings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access event_operations" ON public.event_operations FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access event_evaluations" ON public.event_evaluations FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access event_correspondence" ON public.event_correspondence FOR ALL USING (true) WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_plans;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_bookings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_operations;