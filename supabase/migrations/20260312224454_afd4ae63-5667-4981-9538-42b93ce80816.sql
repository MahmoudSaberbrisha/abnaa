
ALTER TABLE public.visitors ADD COLUMN IF NOT EXISTS visit_time text;
ALTER TABLE public.visitors ADD COLUMN IF NOT EXISTS companion_details jsonb DEFAULT '[]'::jsonb;
