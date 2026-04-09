
CREATE TABLE public.traffic_violations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  violation_number TEXT NOT NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  driver_name TEXT,
  violation_date TEXT NOT NULL DEFAULT now()::date::text,
  violation_type TEXT NOT NULL DEFAULT 'سرعة',
  violation_source TEXT DEFAULT 'ساهر',
  location TEXT,
  city TEXT,
  amount NUMERIC NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'غير مدفوعة',
  payment_date TEXT,
  paid_by TEXT,
  due_date TEXT,
  responsible_party TEXT DEFAULT 'السائق',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.traffic_violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to traffic_violations" ON public.traffic_violations FOR ALL USING (true) WITH CHECK (true);

INSERT INTO public.traffic_violations (violation_number, vehicle_name, plate_number, driver_name, violation_date, violation_type, violation_source, location, city, amount, payment_status, due_date, responsible_party, notes)
VALUES
('TRF-0001', 'هايلكس - 3456', 'أ ب ج 3456', 'سعد الحربي', '2026-02-15', 'تجاوز السرعة', 'ساهر', 'طريق الملك فهد', 'الرياض', 500, 'غير مدفوعة', '2026-03-15', 'السائق', 'تجاوز السرعة 130 كم'),
('TRF-0002', 'كامري - 7890', 'د ه و 7890', 'خالد العتيبي', '2026-03-01', 'قطع إشارة', 'مرور', 'شارع العليا', 'الرياض', 3000, 'مدفوعة', '2026-04-01', 'الجمعية', 'مخالفة قطع إشارة حمراء');
