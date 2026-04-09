
-- Add new columns to visitors table for enhanced visitor management
ALTER TABLE public.visitors 
  ADD COLUMN IF NOT EXISTS visitor_type text DEFAULT 'زائر تعريفي',
  ADD COLUMN IF NOT EXISTS job_title text,
  ADD COLUMN IF NOT EXISTS visit_result text,
  ADD COLUMN IF NOT EXISTS interest_level text,
  ADD COLUMN IF NOT EXISTS wants_donation boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS wants_partnership boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS wants_volunteer boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS companion_count integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS needs_tour boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS visit_sections jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS business_card_url text,
  ADD COLUMN IF NOT EXISTS escort_employee text,
  ADD COLUMN IF NOT EXISTS escort_department text,
  ADD COLUMN IF NOT EXISTS visit_start_time text,
  ADD COLUMN IF NOT EXISTS visit_end_time text,
  ADD COLUMN IF NOT EXISTS closure_notes text,
  ADD COLUMN IF NOT EXISTS is_vip boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS host_phone text,
  ADD COLUMN IF NOT EXISTS id_type text DEFAULT 'هوية وطنية';

-- Create visit_schedules table for tour scheduling
CREATE TABLE IF NOT EXISTS public.visit_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id uuid REFERENCES public.visitors(id) ON DELETE CASCADE,
  schedule_number text NOT NULL,
  tour_date date NOT NULL DEFAULT CURRENT_DATE,
  start_time text,
  duration_minutes integer DEFAULT 30,
  escort_employee text,
  responsible_department text DEFAULT 'العلاقات العامة',
  visitor_count integer DEFAULT 1,
  sections_to_visit jsonb DEFAULT '[]'::jsonb,
  enable_reminder boolean DEFAULT true,
  reminder_sent boolean DEFAULT false,
  confirmation_sent boolean DEFAULT false,
  qr_code text,
  status text NOT NULL DEFAULT 'مجدولة',
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.visit_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access visit_schedules" ON public.visit_schedules FOR ALL TO public USING (true) WITH CHECK (true);

-- Create visit_evaluations table
CREATE TABLE IF NOT EXISTS public.visit_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id uuid REFERENCES public.visitors(id) ON DELETE CASCADE,
  evaluation_number text NOT NULL,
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

ALTER TABLE public.visit_evaluations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public access visit_evaluations" ON public.visit_evaluations FOR ALL TO public USING (true) WITH CHECK (true);
