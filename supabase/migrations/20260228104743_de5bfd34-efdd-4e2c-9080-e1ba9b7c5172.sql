
CREATE TABLE public.app_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  form_order JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Allow public read/write since no auth system yet
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read" ON public.app_settings FOR SELECT TO anon USING (true);
CREATE POLICY "Allow public update" ON public.app_settings FOR UPDATE TO anon USING (true) WITH CHECK (true);
CREATE POLICY "Allow public insert" ON public.app_settings FOR INSERT TO anon WITH CHECK (true);

-- Insert default row
INSERT INTO public.app_settings (id, form_order) VALUES ('default', '[]'::jsonb);
