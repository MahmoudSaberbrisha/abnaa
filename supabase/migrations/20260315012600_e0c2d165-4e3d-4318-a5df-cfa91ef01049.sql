
-- Add inspection columns to vehicle_licenses
ALTER TABLE public.vehicle_licenses ADD COLUMN IF NOT EXISTS inspection_date TEXT;
ALTER TABLE public.vehicle_licenses ADD COLUMN IF NOT EXISTS inspection_end_date TEXT;
ALTER TABLE public.vehicle_licenses ADD COLUMN IF NOT EXISTS inspection_status TEXT DEFAULT 'لم يتم';
ALTER TABLE public.vehicle_licenses ADD COLUMN IF NOT EXISTS inspection_center TEXT;

-- Renewal tracking log
CREATE TABLE public.vehicle_renewal_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vehicle_name TEXT NOT NULL,
  plate_number TEXT,
  renewal_type TEXT NOT NULL DEFAULT 'استمارة',
  old_end_date TEXT,
  new_end_date TEXT NOT NULL,
  renewal_date TEXT NOT NULL DEFAULT now()::date::text,
  cost NUMERIC DEFAULT 0,
  renewed_by TEXT,
  reference_id TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.vehicle_renewal_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to vehicle_renewal_log" ON public.vehicle_renewal_log FOR ALL USING (true) WITH CHECK (true);

-- Update test data with inspection info
UPDATE public.vehicle_licenses SET inspection_date = '2025-09-15', inspection_end_date = '2026-09-14', inspection_status = 'سارٍ', inspection_center = 'الفحص الدوري - الرياض' WHERE license_number = 'LIC-44556';
UPDATE public.vehicle_licenses SET inspection_date = '2025-02-20', inspection_end_date = '2026-02-19', inspection_status = 'منتهي', inspection_center = 'الفحص الدوري - الرياض' WHERE license_number = 'LIC-77889';

-- Insert renewal log test data
INSERT INTO public.vehicle_renewal_log (vehicle_name, plate_number, renewal_type, old_end_date, new_end_date, renewal_date, cost, renewed_by, notes)
VALUES
('هايلكس - 3456', 'أ ب ج 3456', 'استمارة', '2025-07-31', '2026-07-31', '2025-07-25', 300, 'إدارة النقل', 'تجديد سنوي'),
('كامري - 7890', 'د ه و 7890', 'فحص دوري', '2025-02-19', '2026-02-19', '2025-02-15', 150, 'إدارة النقل', 'فحص دوري سنوي');
