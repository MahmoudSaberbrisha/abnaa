
-- Replies/Comments on tickets
CREATE TABLE public.it_ticket_replies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.it_support_tickets(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  sender_role TEXT DEFAULT 'فني',
  message TEXT NOT NULL,
  is_internal BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Attachments on tickets
CREATE TABLE public.it_ticket_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.it_support_tickets(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT,
  file_type TEXT,
  file_size INTEGER,
  uploaded_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Ticket ratings/evaluations
CREATE TABLE public.it_ticket_ratings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.it_support_tickets(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  feedback TEXT,
  rated_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(ticket_id)
);

-- Add closure fields to tickets
ALTER TABLE public.it_support_tickets 
  ADD COLUMN IF NOT EXISTS closure_reason TEXT,
  ADD COLUMN IF NOT EXISTS closure_notes TEXT,
  ADD COLUMN IF NOT EXISTS closed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS closed_by TEXT;

-- Disable RLS for now (public tables)
ALTER TABLE public.it_ticket_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.it_ticket_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.it_ticket_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all for it_ticket_replies" ON public.it_ticket_replies FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for it_ticket_attachments" ON public.it_ticket_attachments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all for it_ticket_ratings" ON public.it_ticket_ratings FOR ALL USING (true) WITH CHECK (true);
