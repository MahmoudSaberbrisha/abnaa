
CREATE TABLE public.transport_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number text NOT NULL,
  title text NOT NULL,
  requester_name text NOT NULL,
  requester_department text,
  requester_phone text,
  request_date date NOT NULL DEFAULT CURRENT_DATE,
  trip_date date NOT NULL,
  trip_time time,
  return_date date,
  return_time time,
  destination text,
  pickup_location text,
  purpose text,
  passengers_count integer DEFAULT 1,
  passengers_names jsonb DEFAULT '[]'::jsonb,
  vehicle_type text DEFAULT 'سيارة',
  assigned_vehicle text,
  assigned_driver text,
  priority text DEFAULT 'عادية',
  status text NOT NULL DEFAULT 'طلب جديد',
  workflow_stage text NOT NULL DEFAULT 'طلب مركبة',
  reviewer_name text,
  reviewer_notes text,
  reviewed_at timestamptz,
  approved_by text,
  approval_notes text,
  approved_at timestamptz,
  scheduled_by text,
  scheduled_at timestamptz,
  trip_started_at timestamptz,
  trip_ended_at timestamptz,
  mileage_start numeric,
  mileage_end numeric,
  actual_return_date date,
  closure_notes text,
  closed_by text,
  closed_at timestamptz,
  rating integer,
  feedback text,
  attachments jsonb DEFAULT '[]'::jsonb,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.transport_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access transport_requests" ON public.transport_requests FOR ALL TO public USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.transport_requests;
