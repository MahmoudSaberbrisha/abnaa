
ALTER TABLE public.it_knowledge_base ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'::jsonb;

INSERT INTO storage.buckets (id, name, public) VALUES ('it-kb-attachments', 'it-kb-attachments', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Allow public read on it-kb-attachments" ON storage.objects FOR SELECT USING (bucket_id = 'it-kb-attachments');
CREATE POLICY "Allow public insert on it-kb-attachments" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'it-kb-attachments');
CREATE POLICY "Allow public delete on it-kb-attachments" ON storage.objects FOR DELETE USING (bucket_id = 'it-kb-attachments');
