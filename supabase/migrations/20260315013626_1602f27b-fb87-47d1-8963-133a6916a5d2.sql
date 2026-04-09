
-- 1. Add movement_id to traffic_violations for trip linkage
ALTER TABLE public.traffic_violations 
  ADD COLUMN IF NOT EXISTS movement_id uuid REFERENCES public.vehicle_movements(id);

-- 2. Add accident_id to vehicle_work_orders for accident→maintenance linkage
ALTER TABLE public.vehicle_work_orders 
  ADD COLUMN IF NOT EXISTS accident_id uuid REFERENCES public.vehicle_accidents(id);

-- 3. Add linked_work_order_id and linked_maintenance_report_id to vehicle_accidents
ALTER TABLE public.vehicle_accidents 
  ADD COLUMN IF NOT EXISTS linked_work_order_id uuid REFERENCES public.vehicle_work_orders(id),
  ADD COLUMN IF NOT EXISTS linked_maintenance_report_id uuid REFERENCES public.vehicle_maintenance_reports(id);
