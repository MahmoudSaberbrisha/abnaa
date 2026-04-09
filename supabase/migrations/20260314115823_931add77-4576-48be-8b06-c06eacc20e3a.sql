
-- 1. Add donor/waqf fields to assets table
ALTER TABLE public.assets 
  ADD COLUMN IF NOT EXISTS acquisition_source text DEFAULT 'شراء',
  ADD COLUMN IF NOT EXISTS donor_name text,
  ADD COLUMN IF NOT EXISTS donor_agreement_number text,
  ADD COLUMN IF NOT EXISTS donor_restrictions text,
  ADD COLUMN IF NOT EXISTS donor_restriction_period text,
  ADD COLUMN IF NOT EXISTS donor_supervising_entity text,
  ADD COLUMN IF NOT EXISTS is_waqf boolean DEFAULT false;

-- 2. Asset Insurance table
CREATE TABLE public.asset_insurance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_id uuid REFERENCES public.assets(id) ON DELETE CASCADE,
  policy_number text NOT NULL,
  provider text NOT NULL,
  insurance_type text NOT NULL DEFAULT 'شامل',
  coverage_amount numeric DEFAULT 0,
  premium_amount numeric DEFAULT 0,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'سارية',
  coverage_details text,
  beneficiary text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.asset_insurance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access asset_insurance" ON public.asset_insurance
  FOR ALL TO public USING (true) WITH CHECK (true);

-- 3. Insurance Claims table
CREATE TABLE public.insurance_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  insurance_id uuid REFERENCES public.asset_insurance(id) ON DELETE CASCADE NOT NULL,
  claim_number text NOT NULL,
  claim_date date NOT NULL DEFAULT CURRENT_DATE,
  incident_date date,
  incident_description text,
  claim_amount numeric DEFAULT 0,
  approved_amount numeric,
  status text NOT NULL DEFAULT 'مقدمة',
  resolution_date date,
  resolution_notes text,
  attachments jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.insurance_claims ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access insurance_claims" ON public.insurance_claims
  FOR ALL TO public USING (true) WITH CHECK (true);

-- 4. CapEx Budget table
CREATE TABLE public.capex_budget_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fiscal_year text NOT NULL,
  budget_code text NOT NULL,
  title text NOT NULL,
  category text DEFAULT 'أخرى',
  department text,
  approved_amount numeric NOT NULL DEFAULT 0,
  consumed_amount numeric NOT NULL DEFAULT 0,
  remaining_amount numeric GENERATED ALWAYS AS (approved_amount - consumed_amount) STORED,
  status text NOT NULL DEFAULT 'معتمد',
  approved_by text,
  approval_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.capex_budget_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access capex_budget_items" ON public.capex_budget_items
  FOR ALL TO public USING (true) WITH CHECK (true);
