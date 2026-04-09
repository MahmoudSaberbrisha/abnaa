-- Create storage bucket for key card attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('key-card-attachments', 'key-card-attachments', true);

-- Allow public read access
CREATE POLICY "Allow public read key-card-attachments" ON storage.objects FOR SELECT USING (bucket_id = 'key-card-attachments');

-- Allow public insert
CREATE POLICY "Allow public insert key-card-attachments" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'key-card-attachments');

-- Allow public delete
CREATE POLICY "Allow public delete key-card-attachments" ON storage.objects FOR DELETE USING (bucket_id = 'key-card-attachments');

-- Add attachments column to requests and deliveries
ALTER TABLE public.key_card_requests ADD COLUMN IF NOT EXISTS attachments jsonb DEFAULT '[]'::jsonb;
ALTER TABLE public.key_card_deliveries ADD COLUMN IF NOT EXISTS attachments jsonb DEFAULT '[]'::jsonb;
ALTER TABLE public.key_card_returns ADD COLUMN IF NOT EXISTS attachments jsonb DEFAULT '[]'::jsonb;