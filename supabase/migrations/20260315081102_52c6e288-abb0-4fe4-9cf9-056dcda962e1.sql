
-- Create storage bucket for accident attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('accident-attachments', 'accident-attachments', true);

-- Allow authenticated users to upload
CREATE POLICY "Authenticated users can upload accident attachments"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'accident-attachments');

-- Allow authenticated users to read
CREATE POLICY "Authenticated users can read accident attachments"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'accident-attachments');

-- Allow authenticated users to delete their uploads
CREATE POLICY "Authenticated users can delete accident attachments"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'accident-attachments');
