
-- Add attachment fields to it_ticket_replies
ALTER TABLE public.it_ticket_replies 
  ADD COLUMN IF NOT EXISTS attachment_url TEXT,
  ADD COLUMN IF NOT EXISTS attachment_name TEXT,
  ADD COLUMN IF NOT EXISTS attachment_type TEXT,
  ADD COLUMN IF NOT EXISTS attachment_size BIGINT;

-- Create storage bucket for IT ticket reply attachments
INSERT INTO storage.buckets (id, name, public) 
VALUES ('it-ticket-attachments', 'it-ticket-attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies
CREATE POLICY "Allow public read on it-ticket-attachments"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'it-ticket-attachments');

CREATE POLICY "Allow public insert on it-ticket-attachments"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'it-ticket-attachments');

CREATE POLICY "Allow public delete on it-ticket-attachments"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'it-ticket-attachments');
