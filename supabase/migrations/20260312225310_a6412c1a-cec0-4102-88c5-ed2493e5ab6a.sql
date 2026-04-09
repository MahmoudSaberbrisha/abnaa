
-- ============================================================
-- تطبيع قاعدة بيانات إدارة الزوار - 7 جداول مترابطة
-- ============================================================

-- 1. إعادة هيكلة جدول الزوار (بيانات أساسية فقط)
-- نحتفظ بالجدول الحالي ونزيل الأعمدة التي ستنقل لجداول أخرى
-- لكن أولاً ننشئ الجداول الجديدة

-- 2. جدول الزيارات (visits) - كل زيارة منفصلة
CREATE TABLE IF NOT EXISTS public.visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id uuid NOT NULL REFERENCES public.visitors(id) ON DELETE CASCADE,
  visit_number text NOT NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  visit_time text,
  purpose text NOT NULL,
  host_name text NOT NULL,
  host_department text,
  host_phone text,
  facility text NOT NULL DEFAULT 'المبنى الرئيسي',
  companion_count integer DEFAULT 0,
  companion_details jsonb DEFAULT '[]'::jsonb,
  vehicle_plate text,
  badge_number text,
  arrival_time time,
  departure_time time,
  visit_start_time text,
  visit_end_time text,
  status text NOT NULL DEFAULT 'مسجل',
  needs_tour boolean DEFAULT false,
  visit_sections jsonb DEFAULT '[]'::jsonb,
  escort_employee text,
  escort_department text,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access visits" ON public.visits FOR ALL TO public USING (true) WITH CHECK (true);

-- 3. جدول الجولات التعريفية (tours)
CREATE TABLE IF NOT EXISTS public.tours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
  tour_number text NOT NULL,
  tour_date date NOT NULL DEFAULT CURRENT_DATE,
  start_time text,
  duration_minutes integer DEFAULT 30,
  escort_employee text,
  responsible_department text DEFAULT 'العلاقات العامة',
  sections_to_visit jsonb DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'مجدولة',
  qr_code text,
  enable_reminder boolean DEFAULT true,
  reminder_sent boolean DEFAULT false,
  confirmation_sent boolean DEFAULT false,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access tours" ON public.tours FOR ALL TO public USING (true) WITH CHECK (true);

-- 4. جدول تتبع مراحل الجولة (tour_progress)
CREATE TABLE IF NOT EXISTS public.tour_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tour_id uuid NOT NULL REFERENCES public.tours(id) ON DELETE CASCADE,
  step_id text NOT NULL,
  step_label text NOT NULL,
  step_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'بانتظار',
  completed_at timestamptz,
  skipped boolean DEFAULT false,
  skip_reason text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tour_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access tour_progress" ON public.tour_progress FOR ALL TO public USING (true) WITH CHECK (true);

-- 5. جدول نتائج الزيارة (visit_results)
CREATE TABLE IF NOT EXISTS public.visit_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
  visit_result text NOT NULL,
  interest_level text DEFAULT 'متوسط',
  wants_donation boolean DEFAULT false,
  wants_partnership boolean DEFAULT false,
  wants_volunteer boolean DEFAULT false,
  donation_amount numeric,
  partnership_type text,
  follow_up_date date,
  follow_up_notes text,
  closure_notes text,
  closed_by text,
  closed_at timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.visit_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access visit_results" ON public.visit_results FOR ALL TO public USING (true) WITH CHECK (true);

-- 6. جدول تقييم الزائر (visit_feedback) - يحل محل visit_evaluations
CREATE TABLE IF NOT EXISTS public.visit_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
  feedback_number text NOT NULL,
  overall_rating integer DEFAULT 0,
  reception_rating integer DEFAULT 0,
  organization_rating integer DEFAULT 0,
  presentation_rating integer DEFAULT 0,
  programs_rating integer DEFAULT 0,
  team_rating integer DEFAULT 0,
  best_aspect text,
  suggestions text,
  status text NOT NULL DEFAULT 'بانتظار',
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.visit_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access visit_feedback" ON public.visit_feedback FOR ALL TO public USING (true) WITH CHECK (true);

-- 7. جدول التواصل مع الزوار (visitor_interactions)
CREATE TABLE IF NOT EXISTS public.visitor_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id uuid NOT NULL REFERENCES public.visitors(id) ON DELETE CASCADE,
  visit_id uuid REFERENCES public.visits(id) ON DELETE SET NULL,
  interaction_type text NOT NULL DEFAULT 'ملاحظة',
  channel text DEFAULT 'شخصي',
  subject text,
  content text,
  performed_by text,
  interaction_date timestamptz NOT NULL DEFAULT now(),
  follow_up_required boolean DEFAULT false,
  follow_up_date date,
  follow_up_status text DEFAULT 'بانتظار',
  attachments jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.visitor_interactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access visitor_interactions" ON public.visitor_interactions FOR ALL TO public USING (true) WITH CHECK (true);

-- إضافة فهارس للأداء
CREATE INDEX IF NOT EXISTS idx_visits_visitor_id ON public.visits(visitor_id);
CREATE INDEX IF NOT EXISTS idx_visits_visit_date ON public.visits(visit_date);
CREATE INDEX IF NOT EXISTS idx_visits_status ON public.visits(status);
CREATE INDEX IF NOT EXISTS idx_tours_visit_id ON public.tours(visit_id);
CREATE INDEX IF NOT EXISTS idx_tour_progress_tour_id ON public.tour_progress(tour_id);
CREATE INDEX IF NOT EXISTS idx_visit_results_visit_id ON public.visit_results(visit_id);
CREATE INDEX IF NOT EXISTS idx_visit_feedback_visit_id ON public.visit_feedback(visit_id);
CREATE INDEX IF NOT EXISTS idx_visitor_interactions_visitor_id ON public.visitor_interactions(visitor_id);
CREATE INDEX IF NOT EXISTS idx_visitor_interactions_visit_id ON public.visitor_interactions(visit_id);
