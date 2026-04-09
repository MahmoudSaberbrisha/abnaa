
-- جدول فواتير الخدمات (كهرباء، مياه، اتصالات، إنترنت، إلخ)
CREATE TABLE public.service_bills (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bill_number TEXT NOT NULL,
  service_type TEXT NOT NULL DEFAULT 'كهرباء',
  provider TEXT NOT NULL DEFAULT '',
  account_number TEXT,
  facility TEXT NOT NULL DEFAULT '',
  bill_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE,
  billing_period_start DATE,
  billing_period_end DATE,
  amount NUMERIC NOT NULL DEFAULT 0,
  vat_amount NUMERIC NOT NULL DEFAULT 0,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  previous_reading NUMERIC,
  current_reading NUMERIC,
  consumption NUMERIC,
  consumption_unit TEXT DEFAULT 'كيلوواط/ساعة',
  status TEXT NOT NULL DEFAULT 'جديدة',
  payment_date DATE,
  payment_method TEXT,
  payment_reference TEXT,
  notes TEXT,
  attachments JSONB DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.service_bills ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Authenticated users can view service bills"
  ON public.service_bills FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create service bills"
  ON public.service_bills FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update service bills"
  ON public.service_bills FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete service bills"
  ON public.service_bills FOR DELETE TO authenticated USING (true);

-- جدول طلبات سداد الخدمات
CREATE TABLE public.service_payment_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_number TEXT NOT NULL,
  bill_id UUID REFERENCES public.service_bills(id) ON DELETE CASCADE NOT NULL,
  requested_by TEXT NOT NULL DEFAULT '',
  department TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  priority TEXT DEFAULT 'عادي',
  status TEXT NOT NULL DEFAULT 'معلق',
  approved_by TEXT,
  approval_date DATE,
  rejection_reason TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.service_payment_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view payment requests"
  ON public.service_payment_requests FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can create payment requests"
  ON public.service_payment_requests FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Authenticated users can update payment requests"
  ON public.service_payment_requests FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete payment requests"
  ON public.service_payment_requests FOR DELETE TO authenticated USING (true);
