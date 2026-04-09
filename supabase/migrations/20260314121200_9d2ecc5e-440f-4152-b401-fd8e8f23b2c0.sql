ALTER TABLE public.service_bills
  ADD COLUMN IF NOT EXISTS subscriber_name text,
  ADD COLUMN IF NOT EXISTS meter_number text,
  ADD COLUMN IF NOT EXISTS cost_center text,
  ADD COLUMN IF NOT EXISTS alert_date date,
  ADD COLUMN IF NOT EXISTS accounting_account_number text,
  ADD COLUMN IF NOT EXISTS accounting_account_name text,
  ADD COLUMN IF NOT EXISTS subscription_status text DEFAULT 'نشط';