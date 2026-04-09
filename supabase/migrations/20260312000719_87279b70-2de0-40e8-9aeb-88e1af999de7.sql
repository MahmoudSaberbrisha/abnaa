
CREATE TABLE public.meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  unit text NOT NULL,
  meeting_type text NOT NULL DEFAULT 'اجتماع دوري',
  subject text NOT NULL,
  location text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  time_from time,
  time_to time,
  agenda text,
  opening_notes text,
  closing_notes text,
  decisions jsonb DEFAULT '[]'::jsonb,
  attendees jsonb DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'مسودة',
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.meetings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access meetings" ON public.meetings FOR ALL TO public USING (true) WITH CHECK (true);
