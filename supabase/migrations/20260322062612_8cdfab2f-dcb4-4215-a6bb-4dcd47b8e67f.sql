
ALTER TABLE public.it_maintenance_plans 
ADD COLUMN IF NOT EXISTS department text DEFAULT null,
ADD COLUMN IF NOT EXISTS location text DEFAULT null,
ADD COLUMN IF NOT EXISTS year text DEFAULT null,
ADD COLUMN IF NOT EXISTS devices jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS monthly_schedule jsonb DEFAULT '{}'::jsonb;
