
CREATE TABLE public.service_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  request_number TEXT NOT NULL,
  request_type TEXT NOT NULL DEFAULT 'طلب خدمة',
  title TEXT NOT NULL,
  description TEXT,
  department TEXT,
  requested_by TEXT NOT NULL,
  requester_phone TEXT,
  priority TEXT DEFAULT 'عادية',
  category TEXT DEFAULT 'خدمات عامة',
  items JSONB DEFAULT '[]'::jsonb,
  quantity INTEGER DEFAULT 1,
  estimated_cost NUMERIC DEFAULT 0,
  delivery_location TEXT,
  needed_date DATE,
  status TEXT NOT NULL DEFAULT 'جديد',
  assigned_to TEXT,
  approved_by TEXT,
  approval_date TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  attachments JSONB DEFAULT '[]'::jsonb,
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public access service_requests" ON public.service_requests
  FOR ALL TO public USING (true) WITH CHECK (true);
