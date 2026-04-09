
CREATE TABLE public.spare_parts_invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number TEXT NOT NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  vendor TEXT NOT NULL,
  invoice_date TEXT NOT NULL DEFAULT to_char(now(), 'YYYY-MM-DD'),
  work_order_id UUID,
  parts JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC NOT NULL DEFAULT 0,
  vat_amount NUMERIC NOT NULL DEFAULT 0,
  grand_total NUMERIC NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'بانتظار السداد',
  payment_date TEXT,
  payment_method TEXT,
  approved_by TEXT,
  notes TEXT,
  attachments JSONB,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.spare_parts_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view spare parts invoices"
  ON public.spare_parts_invoices FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can insert spare parts invoices"
  ON public.spare_parts_invoices FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update spare parts invoices"
  ON public.spare_parts_invoices FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete spare parts invoices"
  ON public.spare_parts_invoices FOR DELETE TO authenticated USING (true);
