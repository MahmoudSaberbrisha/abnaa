
-- Create vehicles table
CREATE TABLE public.vehicles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  plate_number TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  year INTEGER NOT NULL DEFAULT extract(year from now()),
  color TEXT DEFAULT '',
  type TEXT DEFAULT 'سيدان',
  vin TEXT DEFAULT '',
  registration_expiry TEXT DEFAULT '',
  insurance_expiry TEXT DEFAULT '',
  insurance_company TEXT DEFAULT '',
  insurance_type TEXT DEFAULT 'شامل',
  status TEXT NOT NULL DEFAULT 'جاهزة',
  assigned_driver TEXT DEFAULT '',
  driver_phone TEXT DEFAULT '',
  mileage INTEGER DEFAULT 0,
  fuel_type TEXT DEFAULT 'بنزين 91',
  location TEXT DEFAULT '',
  department TEXT DEFAULT '',
  classification TEXT DEFAULT '',
  purchase_date TEXT DEFAULT '',
  purchase_cost NUMERIC DEFAULT 0,
  notes TEXT DEFAULT '',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create drivers table
CREATE TABLE public.drivers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  id_number TEXT NOT NULL,
  phone TEXT DEFAULT '',
  department TEXT DEFAULT '',
  job_title TEXT DEFAULT '',
  employee_number TEXT DEFAULT '',
  nationality TEXT DEFAULT 'سعودي',
  blood_type TEXT DEFAULT '',
  license_number TEXT DEFAULT '',
  license_type TEXT DEFAULT 'خصوصي',
  license_issue_date TEXT DEFAULT '',
  license_expiry TEXT DEFAULT '',
  assigned_vehicle TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'نشط',
  join_date TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;

-- RLS policies for vehicles
CREATE POLICY "Authenticated users can view vehicles" ON public.vehicles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert vehicles" ON public.vehicles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update vehicles" ON public.vehicles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admins can delete vehicles" ON public.vehicles FOR DELETE TO authenticated USING (public.is_admin_or_manager(auth.uid()));

-- RLS policies for drivers
CREATE POLICY "Authenticated users can view drivers" ON public.drivers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated users can insert drivers" ON public.drivers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated users can update drivers" ON public.drivers FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Admins can delete drivers" ON public.drivers FOR DELETE TO authenticated USING (public.is_admin_or_manager(auth.uid()));

-- Add optional vehicle_id columns to existing tables for gradual migration
ALTER TABLE public.vehicle_maintenance_reports ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.fuel_fillings ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.traffic_violations ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.vehicle_work_orders ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.vehicle_accidents ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.vehicle_movements ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.vehicle_inspections ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.vehicle_insurance ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.vehicle_licenses ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);
ALTER TABLE public.vehicle_maintenance_history ADD COLUMN IF NOT EXISTS vehicle_id UUID REFERENCES public.vehicles(id);

-- Add driver_id to relevant tables
ALTER TABLE public.vehicles ADD COLUMN IF NOT EXISTS driver_id UUID REFERENCES public.drivers(id);
ALTER TABLE public.vehicle_movements ADD COLUMN IF NOT EXISTS driver_id UUID REFERENCES public.drivers(id);
ALTER TABLE public.traffic_violations ADD COLUMN IF NOT EXISTS driver_id UUID REFERENCES public.drivers(id);
ALTER TABLE public.vehicle_accidents ADD COLUMN IF NOT EXISTS driver_id UUID REFERENCES public.drivers(id);
