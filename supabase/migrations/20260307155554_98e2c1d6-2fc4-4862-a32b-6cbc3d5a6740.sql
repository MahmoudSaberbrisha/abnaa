
-- =============================================
-- جداول إدارة المخزون - المرحلة 1
-- =============================================

-- 1. جدول المستودعات
CREATE TABLE public.warehouses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  location text,
  manager text,
  manager_phone text,
  status text NOT NULL DEFAULT 'نشط',
  type text NOT NULL DEFAULT 'مستودع رئيسي',
  capacity integer NOT NULL DEFAULT 0,
  utilization numeric(5,2) DEFAULT 0,
  item_count integer DEFAULT 0,
  shelves integer DEFAULT 0,
  area numeric(10,2),
  operating_hours text,
  last_inspection date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read warehouses" ON public.warehouses FOR SELECT USING (true);
CREATE POLICY "Allow public insert warehouses" ON public.warehouses FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update warehouses" ON public.warehouses FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete warehouses" ON public.warehouses FOR DELETE USING (true);

-- 2. جدول مناطق المستودعات
CREATE TABLE public.warehouse_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'تخزين عام',
  aisles integer DEFAULT 0,
  shelves_per_aisle integer DEFAULT 0,
  capacity integer NOT NULL DEFAULT 0,
  current_load integer DEFAULT 0,
  temperature text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.warehouse_zones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read warehouse_zones" ON public.warehouse_zones FOR SELECT USING (true);
CREATE POLICY "Allow public insert warehouse_zones" ON public.warehouse_zones FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update warehouse_zones" ON public.warehouse_zones FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete warehouse_zones" ON public.warehouse_zones FOR DELETE USING (true);

-- 3. جدول الأصناف
CREATE TABLE public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  sku text UNIQUE NOT NULL,
  category text NOT NULL DEFAULT 'مستلزمات مكتبية',
  unit text NOT NULL DEFAULT 'قطعة',
  current_stock integer NOT NULL DEFAULT 0,
  min_level integer NOT NULL DEFAULT 0,
  max_level integer NOT NULL DEFAULT 0,
  reorder_point integer NOT NULL DEFAULT 0,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  unit_cost numeric(12,2) DEFAULT 0,
  last_received date,
  last_dispensed date,
  status text NOT NULL DEFAULT 'متوفر',
  condition text NOT NULL DEFAULT 'سليم',
  expiry_date date,
  is_critical boolean DEFAULT false,
  last_stocktake_qty integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read inventory_items" ON public.inventory_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert inventory_items" ON public.inventory_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update inventory_items" ON public.inventory_items FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete inventory_items" ON public.inventory_items FOR DELETE USING (true);

-- 4. جدول حركات المخزون
CREATE TABLE public.stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL DEFAULT 'استلام',
  item_id uuid REFERENCES public.inventory_items(id) ON DELETE CASCADE NOT NULL,
  quantity integer NOT NULL,
  from_warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  to_warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  date timestamptz NOT NULL DEFAULT now(),
  performed_by text,
  reference text,
  department text,
  notes text,
  approved_by text,
  balance_before integer,
  balance_after integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read stock_movements" ON public.stock_movements FOR SELECT USING (true);
CREATE POLICY "Allow public insert stock_movements" ON public.stock_movements FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update stock_movements" ON public.stock_movements FOR UPDATE USING (true) WITH CHECK (true);

-- 5. جدول طلبات الصرف
CREATE TABLE public.dispensing_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid REFERENCES public.inventory_items(id) ON DELETE CASCADE NOT NULL,
  quantity integer NOT NULL,
  department text,
  requester text NOT NULL,
  approved_by text,
  status text NOT NULL DEFAULT 'بانتظار',
  date timestamptz NOT NULL DEFAULT now(),
  notes text,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dispensing_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read dispensing_requests" ON public.dispensing_requests FOR SELECT USING (true);
CREATE POLICY "Allow public insert dispensing_requests" ON public.dispensing_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update dispensing_requests" ON public.dispensing_requests FOR UPDATE USING (true) WITH CHECK (true);

-- 6. جدول طلبات الإرجاع
CREATE TABLE public.return_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid REFERENCES public.inventory_items(id) ON DELETE CASCADE NOT NULL,
  quantity integer NOT NULL,
  department text,
  returned_by text NOT NULL,
  reason text,
  condition text NOT NULL DEFAULT 'سليم',
  date timestamptz NOT NULL DEFAULT now(),
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'بانتظار',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read return_requests" ON public.return_requests FOR SELECT USING (true);
CREATE POLICY "Allow public insert return_requests" ON public.return_requests FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update return_requests" ON public.return_requests FOR UPDATE USING (true) WITH CHECK (true);

-- 7. جدول حملات الجرد
CREATE TABLE public.stocktakings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  warehouse_id uuid REFERENCES public.warehouses(id) ON DELETE SET NULL,
  type text NOT NULL DEFAULT 'دوري',
  scheduled_date date NOT NULL,
  completed_date date,
  status text NOT NULL DEFAULT 'مخطط',
  supervisor text,
  team text[] DEFAULT '{}',
  items_count integer DEFAULT 0,
  discrepancies integer DEFAULT 0,
  adjustment_value numeric(12,2) DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.stocktakings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read stocktakings" ON public.stocktakings FOR SELECT USING (true);
CREATE POLICY "Allow public insert stocktakings" ON public.stocktakings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update stocktakings" ON public.stocktakings FOR UPDATE USING (true) WITH CHECK (true);

-- 8. جدول عناصر الجرد
CREATE TABLE public.stocktaking_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stocktaking_id uuid REFERENCES public.stocktakings(id) ON DELETE CASCADE NOT NULL,
  item_id uuid REFERENCES public.inventory_items(id) ON DELETE CASCADE NOT NULL,
  system_qty integer NOT NULL DEFAULT 0,
  actual_qty integer NOT NULL DEFAULT 0,
  difference integer GENERATED ALWAYS AS (actual_qty - system_qty) STORED,
  root_cause text,
  notes text,
  adjusted boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.stocktaking_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read stocktaking_items" ON public.stocktaking_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert stocktaking_items" ON public.stocktaking_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update stocktaking_items" ON public.stocktaking_items FOR UPDATE USING (true) WITH CHECK (true);

-- Enable realtime for key tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.inventory_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.stock_movements;
ALTER PUBLICATION supabase_realtime ADD TABLE public.dispensing_requests;
