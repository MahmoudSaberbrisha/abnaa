CREATE TABLE IF NOT EXISTS cleaning_complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facility text,
  location text,
  description text,
  reported_by text,
  reported_at timestamptz DEFAULT now(),
  severity text DEFAULT 'عادي',
  status text DEFAULT 'جديد',
  assigned_to text,
  resolved_at timestamptz,
  resolution text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE cleaning_complaints ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all on cleaning_complaints" ON cleaning_complaints FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS waste_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  facility text,
  date text,
  type text,
  quantity numeric DEFAULT 0,
  unit text DEFAULT 'كجم',
  disposal_method text,
  contractor text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE waste_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all on waste_records" ON waste_records FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS daily_cleaning_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_number text,
  facility text,
  area text,
  date text,
  shift text DEFAULT 'صباحي',
  supervisor text,
  workers jsonb DEFAULT '[]',
  items jsonb DEFAULT '[]',
  overall_status text DEFAULT 'مكتمل',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE daily_cleaning_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all on daily_cleaning_records" ON daily_cleaning_records FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE IF NOT EXISTS hospitality_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_number text,
  facility text,
  area text,
  date text,
  inspector text,
  cleaning_items jsonb DEFAULT '[]',
  hospitality_items jsonb DEFAULT '[]',
  overall_score numeric DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);
ALTER TABLE hospitality_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all on hospitality_checks" ON hospitality_checks FOR ALL USING (true) WITH CHECK (true);