
-- جدول صرف الوجبات على الطلاب
CREATE TABLE public.academy_meal_dispensing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date text NOT NULL DEFAULT to_char(now(), 'YYYY-MM-DD'),
  academy text NOT NULL DEFAULT 'أكاديمية البنين',
  meal_type text DEFAULT 'غداء',
  status text DEFAULT 'قيد التجهيز',
  workflow_step int DEFAULT 0,
  prepared_by text DEFAULT 'فريق التغذية',
  supervised_by text,
  total_students int DEFAULT 0,
  total_dispensed int DEFAULT 0,
  total_remaining int DEFAULT 0,
  coverage_percent int DEFAULT 0,
  notes text,
  classes jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.academy_meal_dispensing ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all access to academy_meal_dispensing" ON public.academy_meal_dispensing FOR ALL USING (true) WITH CHECK (true);

-- بيانات تجريبية
INSERT INTO public.academy_meal_dispensing (date, academy, meal_type, status, workflow_step, supervised_by, total_students, total_dispensed, total_remaining, coverage_percent, notes, classes) VALUES
('2026-03-16', 'أكاديمية البنين', 'غداء', 'مكتمل', 5, 'أحمد السالم', 252, 243, 9, 96, 'تم الصرف بنجاح', '[{"stage":"ابتدائي","className":"أول/أ","totalStudents":28,"dispensed":28,"absent":0,"notes":""},{"stage":"ابتدائي","className":"ثاني/أ","totalStudents":25,"dispensed":24,"absent":1,"notes":"طالب غائب"},{"stage":"متوسط","className":"أول/أ","totalStudents":20,"dispensed":19,"absent":1,"notes":""}]'),
('2026-03-16', 'أكاديمية البنات', 'غداء', 'جاري التوزيع', 2, 'نورة الأحمدي', 200, 170, 30, 85, 'جاري التوزيع على الفصول', '[{"stage":"ابتدائي","className":"أول/أ","totalStudents":30,"dispensed":25,"absent":5,"notes":""},{"stage":"متوسط","className":"أول/أ","totalStudents":22,"dispensed":18,"absent":4,"notes":""}]');
