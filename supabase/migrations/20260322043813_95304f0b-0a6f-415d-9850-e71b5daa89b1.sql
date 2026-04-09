ALTER TABLE public.it_ticket_ratings
  ADD COLUMN IF NOT EXISTS quality_rating integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS time_rating integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS cooperation_rating integer DEFAULT 0;