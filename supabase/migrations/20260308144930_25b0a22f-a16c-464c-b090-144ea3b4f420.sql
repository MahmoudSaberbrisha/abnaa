
-- 1. Audit Logs table
CREATE TABLE public.audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  performed_by TEXT NOT NULL DEFAULT 'system',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert audit_logs" ON public.audit_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read audit_logs" ON public.audit_logs FOR SELECT USING (true);

-- Index for fast lookups
CREATE INDEX idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON public.audit_logs (created_at DESC);

-- 2. Add new fields to inventory_items for EOQ/Safety Stock/MOQ
ALTER TABLE public.inventory_items
  ADD COLUMN IF NOT EXISTS lead_time_days INTEGER DEFAULT 7,
  ADD COLUMN IF NOT EXISTS moq INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS demand_variability NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS costing_method TEXT DEFAULT 'متوسط مرجح',
  ADD COLUMN IF NOT EXISTS preferred_vendor TEXT;
