
CREATE TABLE public.maintenance_operation_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  operation_id UUID NOT NULL REFERENCES public.it_maintenance_operations(id) ON DELETE CASCADE,
  comment_type TEXT NOT NULL DEFAULT 'comment',
  content TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT 'النظام',
  is_internal BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.maintenance_operation_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to maintenance operation comments"
  ON public.maintenance_operation_comments
  FOR ALL
  USING (true)
  WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.maintenance_operation_comments;
