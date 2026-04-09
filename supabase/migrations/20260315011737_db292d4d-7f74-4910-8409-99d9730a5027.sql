
CREATE TABLE public.vehicle_insurance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  policy_number TEXT NOT NULL,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  insurance_company TEXT NOT NULL,
  insurance_type TEXT NOT NULL DEFAULT 'شامل',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  cost NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'سارية',
  coverage_details TEXT,
  contact_info TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.vehicle_licenses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  license_number TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'سارية',
  license_type TEXT DEFAULT 'استمارة',
  fees NUMERIC DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.vehicle_insurance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_licenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access to vehicle_insurance" ON public.vehicle_insurance FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access to vehicle_licenses" ON public.vehicle_licenses FOR ALL USING (true) WITH CHECK (true);

INSERT INTO public.vehicle_insurance (policy_number, vehicle_name, plate_number, insurance_company, insurance_type, start_date, end_date, cost, status, notes)
VALUES
('INS-2026-001', 'هايلكس - 3456', 'أ ب ج 3456', 'التعاونية للتأمين', 'شامل', '2026-01-01', '2026-12-31', 4500, 'سارية', 'تأمين شامل سنوي'),
('INS-2026-002', 'كامري - 7890', 'د ه و 7890', 'الراجحي تكافل', 'ضد الغير', '2025-06-15', '2026-06-14', 1800, 'سارية', 'تأمين ضد الغير');

INSERT INTO public.vehicle_licenses (vehicle_name, plate_number, license_number, issue_date, end_date, status, fees, notes)
VALUES
('هايلكس - 3456', 'أ ب ج 3456', 'LIC-44556', '2025-08-01', '2026-07-31', 'سارية', 300, 'استمارة سارية'),
('كامري - 7890', 'د ه و 7890', 'LIC-77889', '2025-03-10', '2026-03-09', 'سارية', 300, 'قريبة الانتهاء');
