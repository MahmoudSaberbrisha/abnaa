
CREATE TABLE public.meeting_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  attendee_name text NOT NULL,
  attendee_phone text,
  token text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'بانتظار',
  comments text,
  responded_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.meeting_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read meeting_approvals" ON public.meeting_approvals
  FOR SELECT TO public USING (true);

CREATE POLICY "Allow public insert meeting_approvals" ON public.meeting_approvals
  FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Allow public update meeting_approvals" ON public.meeting_approvals
  FOR UPDATE TO public USING (true) WITH CHECK (true);
