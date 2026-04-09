
ALTER TABLE public.visit_feedback 
  ADD COLUMN IF NOT EXISTS best_aspect_choice text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS interest_areas jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS support_likelihood text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS nps_score integer DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS facility_rating integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS communication_rating integer DEFAULT 0;
