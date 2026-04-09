
ALTER TABLE public.it_equipment_requests
  ADD COLUMN IF NOT EXISTS provision_method text DEFAULT null,
  ADD COLUMN IF NOT EXISTS rejection_reason text DEFAULT null,
  ADD COLUMN IF NOT EXISTS technical_review text DEFAULT null,
  ADD COLUMN IF NOT EXISTS technical_reviewer text DEFAULT null,
  ADD COLUMN IF NOT EXISTS technical_review_date timestamptz DEFAULT null,
  ADD COLUMN IF NOT EXISTS approval_notes text DEFAULT null;
