
-- Key card requests table
CREATE TABLE public.key_card_requests (
  id TEXT PRIMARY KEY,
  form_number TEXT NOT NULL DEFAULT 'A1',
  type TEXT NOT NULL DEFAULT 'مفتاح',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  subject TEXT NOT NULL,
  details TEXT,
  requester_name TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  administration TEXT,
  department TEXT,
  facility TEXT,
  location TEXT,
  reason TEXT,
  items JSONB,
  status TEXT NOT NULL DEFAULT 'إعداد',
  approvals JSONB NOT NULL DEFAULT '[]'::jsonb,
  key_number TEXT,
  delivered_date DATE,
  delivered_by TEXT,
  commitments JSONB NOT NULL DEFAULT '[]'::jsonb,
  commitment_accepted BOOLEAN DEFAULT false,
  usage_classification TEXT NOT NULL DEFAULT 'دائم',
  temp_duration_days INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Key card deliveries table
CREATE TABLE public.key_card_deliveries (
  id TEXT PRIMARY KEY,
  linked_request_id TEXT,
  type TEXT NOT NULL DEFAULT 'مفتاح',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  recipient_name TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  administration TEXT,
  department TEXT,
  job_title TEXT,
  phone TEXT,
  facility TEXT,
  location TEXT,
  key_number TEXT,
  key_count INTEGER DEFAULT 1,
  usage_reason TEXT,
  usage_classification TEXT NOT NULL DEFAULT 'دائم',
  temp_duration_days INTEGER,
  start_date TEXT,
  end_date TEXT,
  special_conditions TEXT,
  conditions JSONB NOT NULL DEFAULT '[]'::jsonb,
  condition_notes TEXT,
  delivered_by TEXT,
  commitment_accepted BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'إعداد',
  approvals JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  items JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Key card returns table
CREATE TABLE public.key_card_returns (
  id TEXT PRIMARY KEY,
  original_request_id TEXT,
  employee_name TEXT NOT NULL,
  employee_id TEXT NOT NULL,
  department TEXT,
  return_type TEXT NOT NULL DEFAULT 'مفتاح',
  number_of_items INTEGER DEFAULT 1,
  return_reason TEXT,
  return_date DATE NOT NULL DEFAULT CURRENT_DATE,
  custodian TEXT,
  supervisor_approval TEXT,
  status TEXT NOT NULL DEFAULT 'طلب استرجاع',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS policies (public access for now since no auth)
ALTER TABLE public.key_card_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.key_card_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.key_card_returns ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access to key_card_requests" ON public.key_card_requests FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to key_card_deliveries" ON public.key_card_deliveries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public access to key_card_returns" ON public.key_card_returns FOR ALL USING (true) WITH CHECK (true);
