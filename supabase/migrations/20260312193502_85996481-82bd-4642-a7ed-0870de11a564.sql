
CREATE TABLE public.meeting_approval_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  approval_id UUID NOT NULL,
  meeting_id UUID NOT NULL REFERENCES public.meetings(id) ON DELETE CASCADE,
  attendee_name TEXT NOT NULL,
  attendee_phone TEXT,
  status TEXT NOT NULL,
  comments TEXT,
  signature_data TEXT,
  responded_at TIMESTAMPTZ,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.meeting_approval_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access meeting_approval_history"
  ON public.meeting_approval_history
  FOR ALL
  TO public
  USING (true)
  WITH CHECK (true);
