-- Expand security_rounds to support D1 security report fields
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS report_type text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS zone text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS round_time text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS reported_by text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS reporter_phone text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS reporter_department text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS priority text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS severity text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS involved_persons text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS witnesses_text text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS evidence_description text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS immediate_action text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS action_taken text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS police_notified boolean DEFAULT false;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS police_report_number text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS civil_defense_notified boolean DEFAULT false;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS injuries_count integer DEFAULT 0;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS damage_estimate text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS resolution text;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS closed_date date;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS approvals jsonb DEFAULT '[]'::jsonb;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS timeline jsonb DEFAULT '[]'::jsonb;
ALTER TABLE security_rounds ADD COLUMN IF NOT EXISTS evidence_photos text[];

-- Expand incident_reports for D4 form fields
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS incident_time text;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS reporter text;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS injured_person text;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS injury_type text;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS immediate_action text;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS preventive_recommendation text;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS approvals jsonb DEFAULT '[]'::jsonb;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS closed_date date;
ALTER TABLE incident_reports ADD COLUMN IF NOT EXISTS location text;

-- Seed safety_inspections
INSERT INTO safety_inspections (inspection_number, facility, inspector, inspection_date, inspection_type, status, overall_score, checklist, findings) VALUES
('تف-001', 'المبنى الرئيسي', 'م. سلطان الشهري', '2026-02-25', 'دورية', 'مكتمل', 87,
 '[{"category":"مخارج الطوارئ","item":"مخرج الطوارئ الرئيسي - الطابق الأرضي","status":"مطابق"},{"category":"طفايات الحريق","item":"طفاية المطبخ - ط.أ","status":"غير مطابق","notes":"منتهية الصلاحية"},{"category":"إنارة الطوارئ","item":"إنارة طوارئ - السلم","status":"غير مطابق","notes":"لا تعمل"}]'::jsonb,
 '[{"id":"ملا-001","description":"طفاية حريق المطبخ منتهية الصلاحية","severity":"حرج","location":"الطابق الأرضي - المطبخ","status":"قيد المعالجة","assignedTo":"شركة الأمان للحريق","dueDate":"2026-03-01"}]'::jsonb),
('تف-002', 'مبنى الأكاديمية', 'أ. نورة السعيد', '2026-02-20', 'دورية', 'مكتمل', 94,
 '[{"category":"مخارج الطوارئ","item":"مخرج الطوارئ الرئيسي","status":"مطابق"},{"category":"طفايات الحريق","item":"طفاية القاعة الكبرى","status":"مطابق"}]'::jsonb,
 '[]'::jsonb),
('تف-003', 'المبنى الرئيسي', 'م. سلطان الشهري', '2026-03-10', 'دورية', 'مجدول', 0, '[]'::jsonb, '[]'::jsonb);

-- Seed fire_equipment
INSERT INTO fire_equipment (equipment_id, type, location, facility, last_inspection, next_inspection, status, expiry_date) VALUES
('ط ح-001', 'طفاية حريق', 'الممر الرئيسي - ط.أ', 'المبنى الرئيسي', '2026-02-25', '2026-03-25', 'صالح', '2027-06-01'),
('ط ح-002', 'طفاية حريق', 'المطبخ - ط.أ', 'المبنى الرئيسي', '2026-02-25', '2026-03-25', 'منتهي', '2026-01-01'),
('ك د-001', 'كاشف دخان', 'غرفة الخوادم', 'المبنى الرئيسي', '2026-02-01', '2026-03-01', 'صالح', NULL),
('إ ط-001', 'إنارة طوارئ', 'الممر الرئيسي - ط.أ', 'المبنى الرئيسي', '2026-02-25', '2026-03-25', 'صالح', NULL),
('م ط-001', 'مخرج طوارئ', 'الطابق الأرضي - رئيسي', 'المبنى الرئيسي', '2026-02-25', '2026-03-25', 'صالح', NULL);

-- Seed d3_inspections
INSERT INTO d3_inspections (extinguisher_id, location, type, weight, inspection_date, inspector, pressure_gauge, safety_pin, hose, body, label, expiry_date, accessible, signage, result, notes) VALUES
('ط ح-001', 'الممر الرئيسي - ط.أ', 'بودرة جافة', '6 كجم', '2026-02-25', 'م. سلطان الشهري', 'سليم', 'سليم', 'سليم', 'سليم', 'واضح', '2027-06-01', 'نعم', 'موجود', 'مطابق', ''),
('ط ح-002', 'المطبخ - ط.أ', 'CO2', '5 كجم', '2026-02-25', 'م. سلطان الشهري', 'غير سليم', 'سليم', 'سليم', 'سليم', 'غير واضح', '2026-01-01', 'نعم', 'موجود', 'غير مطابق', 'منتهية الصلاحية - مقياس الضغط لا يعمل');

-- Seed daily_inspections
INSERT INTO daily_inspections (ref_number, facility, inspector, date, shift, items, overall_result, signature, remarks) VALUES
('INS-2026-0225-AM', 'المبنى الرئيسي', 'م. سلطان الشهري', '2026-02-25', 'صباحي', '[]'::jsonb, 'مطابق', 'م. سلطان الشهري', ''),
('INS-2026-0226-AM', 'المبنى الرئيسي', 'م. سلطان الشهري', '2026-02-26', 'صباحي', '[]'::jsonb, 'غير مطابق', 'م. سلطان الشهري', 'ملاحظة على إنارة الممر الجانبي');

-- Seed security_rounds (D1 reports)
INSERT INTO security_rounds (round_number, facility, guard_name, round_date, status, report_type, category, title, description, location, zone, round_time, reported_by, reporter_phone, reporter_department, priority, severity, involved_persons, evidence_description, immediate_action, action_taken, police_notified, civil_defense_notified, injuries_count, resolution, closed_date, approvals, timeline) VALUES
('D1-001', 'المبنى الرئيسي', 'محمد العتيبي', '2026-02-22', 'مغلق', 'دخول غير مصرح', 'أمني', 'محاولة دخول لمنطقة محظورة', 'رصدت كاميرات المراقبة شخصاً يحاول الدخول لغرفة الخوادم بدون تصريح', 'الطابق الأول - غرفة الخوادم', 'المنطقة الحساسة أ', '23:45', 'محمد العتيبي', '0551234567', 'الأمن والحراسة', 'عاجل', 'متوسط', 'شخص مجهول', 'تسجيل كاميرات المراقبة - كاميرا رقم 7', 'تأمين المنطقة فوراً', 'تم إبلاغ المدير الأمني فوراً وتأمين المنطقة', false, false, 0, 'تبين أنه موظف نظافة جديد لم يتم تعريفه بالمناطق المحظورة', '2026-02-23',
 '[{"stage":"المراجعة","approver":"أحمد الشمري","date":"2026-02-22","status":"معتمد"},{"stage":"الإغلاق","approver":"المدير العام","date":"2026-02-23","status":"معتمد"}]'::jsonb,
 '[{"date":"2026-02-22 23:45","action":"تسجيل البلاغ","by":"محمد العتيبي"},{"date":"2026-02-23 14:00","action":"إغلاق البلاغ","by":"المدير العام"}]'::jsonb),
('D1-002', 'المبنى الرئيسي', 'سعيد الدوسري', '2026-02-26', 'قيد التحقيق', 'تخريب', 'أمني', 'تخريب كاميرا مراقبة في المواقف', 'تم اكتشاف تلف متعمد لكاميرا المراقبة رقم 12', 'موقف السيارات الخارجي', 'المنطقة الخارجية', '06:00', 'سعيد الدوسري', '0559876543', 'الأمن والحراسة', 'مهم', 'متوسط', NULL, 'صور الكاميرا التالفة', 'تركيب كاميرا بديلة مؤقتة', 'تم تركيب كاميرا بديلة مؤقتة', true, false, 0, NULL, NULL,
 '[{"stage":"المراجعة","approver":"أحمد الشمري","date":"2026-02-26","status":"معتمد"}]'::jsonb,
 '[{"date":"2026-02-26 06:00","action":"اكتشاف التخريب","by":"سعيد الدوسري"}]'::jsonb);

-- Seed incident_reports (D4)
INSERT INTO incident_reports (report_number, title, description, facility, location, incident_type, severity, incident_date, incident_time, reporter, injured_person, injury_type, witnesses, immediate_action, root_cause, corrective_actions, preventive_recommendation, approvals, status, closed_date) VALUES
('INC-2026-001', 'إصابة عامل صيانة', 'أصيب عامل الصيانة بجرح في اليد أثناء استبدال فلتر التكييف بسبب عدم ارتداء قفازات الحماية', 'المبنى الرئيسي', 'الطابق الثاني - غرفة التكييف', 'إصابة', 'متوسط', '2026-02-20', '10:30', 'م. سلطان الشهري', 'فهد العمري', 'جرح في اليد', '{"أحمد الفهد"}', 'إسعافات أولية + نقل للمستشفى', 'عدم ارتداء معدات الوقاية الشخصية', '["تعميم إلزامي بارتداء القفازات"]'::jsonb, 'تنفيذ برنامج تدريبي شهري على السلامة المهنية',
 '[{"stage":"إبلاغ","name":"م. سلطان الشهري","role":"المبلّغ","date":"2026-02-20","signed":true},{"stage":"اعتماد وإقفال","name":"م. سعد","role":"المشرف","date":"2026-02-25","signed":true}]'::jsonb,
 'اعتماد وإقفال', '2026-02-25'),
('INC-2026-002', 'مخالفة تخزين مواد كيميائية', 'تم اكتشاف مواد تنظيف كيميائية مخزنة بدون تهوية مناسبة', 'مبنى الأكاديمية', 'المستودع الفرعي', 'مخالفة سلامة', 'حرج', '2026-02-25', '14:00', 'أ. نورة السعيد', NULL, NULL, '{"م. عبدالله"}', 'نقل المواد فوراً لمكان مناسب', NULL, NULL, NULL,
 '[{"stage":"إبلاغ","name":"أ. نورة السعيد","role":"المبلّغة","date":"2026-02-25","signed":true}]'::jsonb,
 'إجراءات فورية', NULL),
('INC-2026-003', 'انزلاق زائر', 'انزلق أحد الزوار في الممر الرئيسي بسبب أرضية مبللة بدون لافتة تحذيرية', 'المبنى الرئيسي', 'الممر الرئيسي - الطابق الأرضي', 'حادث', 'بسيط', '2026-02-27', '09:15', 'حارس الأمن', NULL, NULL, '{"موظف الاستقبال"}', 'وضع لافتات تحذير + تجفيف الأرضية', NULL, NULL, NULL,
 '[{"stage":"إبلاغ","name":"حارس الأمن","role":"المبلّغ","date":"2026-02-27","signed":true}]'::jsonb,
 'تسجيل وتقييد أولي', NULL);