
INSERT INTO storage.buckets (id, name, public)
VALUES ('it-project-attachments', 'it-project-attachments', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Allow public read it-project-attachments"
ON storage.objects FOR SELECT
USING (bucket_id = 'it-project-attachments');

CREATE POLICY "Allow authenticated upload it-project-attachments"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'it-project-attachments');

CREATE POLICY "Allow authenticated delete it-project-attachments"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'it-project-attachments');
