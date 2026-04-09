// بيانات تجريبية شاملة لإدارة المرافق والصيانة

// ============ Types ============

export type TicketPriority = "P1" | "P2" | "P3"
export type TicketStatus = "جديد" | "قيد التشخيص" | "محول لأمر عمل" | "محول لمقاول" | "مغلق"
export type WOStatus = "مفتوح" | "قيد التشخيص" | "مُسنَد" | "قيد التنفيذ" | "اختبار تشغيل" | "بانتظار الإقفال" | "مغلق"
export type MaintenanceType = "وقائية" | "تصحيحية" | "طارئة"
export type FaultCategory = "كهرباء" | "تكييف" | "سباكة" | "نجارة" | "عام" | "مصاعد" | "إنذار حريق" | "شبكات"
export type SLALevel = "عادي" | "مستعجل" | "طوارئ"
export type VendorStatus = "نشط" | "معلق" | "منتهي"

export interface FacilityRoom {
  name: string
  floor: number
  type: "مكتب" | "قاعة" | "مستودع" | "مطبخ" | "دورة مياه" | "ممر" | "غرفة فنية" | "أخرى"
  area: number
  capacity?: number
}

export interface FacilityDocument {
  name: string
  type: "رخصة" | "عقد إيجار" | "تأمين" | "شهادة سلامة" | "مخطط" | "أخرى"
  issueDate: string
  expiryDate: string
  status: "ساري" | "منتهي" | "قيد التجديد"
}

export interface FacilityContact {
  name: string
  role: string
  phone: string
  email: string
}

export interface FacilityLocation {
  region: string
  city: string
  neighborhood: string
  street: string
  postalCode?: string
  lat?: number
  lng?: number
}

export interface Facility {
  id: string
  name: string
  type: "إداري" | "تعليمي" | "مستودع" | "فعاليات" | "سكني" | "تجاري" | "صناعي"
  location: string // kept for backward compat / display
  address: string
  facilityLocation?: FacilityLocation
  gpsCoords?: string
  area: number
  builtUpArea: number
  landArea: number
  floors: number
  rooms: FacilityRoom[]
  status: "تشغيلي" | "صيانة" | "متوقف"
  condition: "ممتاز" | "جيد" | "مقبول" | "يحتاج صيانة" | "سيء"
  constructionYear: number
  manager: string
  contacts: FacilityContact[]
  systems: string[]
  documents: FacilityDocument[]
  lastInspection: string
  nextInspection: string
  occupancyRate: number
  monthlyOperatingCost: number
  notes: string
}

export interface Ticket {
  id: string
  formNumber?: string // رقم النموذج F-01
  title: string
  description: string
  source: "بلاغ إدارة" | "تفتيش" | "تنبيه نظام" | "PM مجدول"
  priority: TicketPriority
  status: TicketStatus
  facility: string
  location: string
  category: FaultCategory
  reportedBy: string
  reporterDepartment?: string // إدارة/قسم المبلّغ
  reporterPhone?: string // رقم تواصل المبلّغ
  reporterEmployeeId?: string // رقم الموظف
  reportedAt: string
  dateTime?: string // التاريخ/الوقت المحدد
  images?: string[]
  impact: string
  impactScope?: "محدود" | "متوسط" | "واسع" // نطاق الأثر
  assignedTo?: string
  assignedTeam?: string // الفريق المسؤول
  relatedWO?: string
  // حقول الاعتمادات والتواقيع
  receivedBy?: string // مستقبل البلاغ
  receivedAt?: string
  reviewedBy?: string // المراجع
  reviewedAt?: string
  approvedBy?: string // المعتمد
  approvedAt?: string
  // حقول خريطة التدفق
  workflowStep?: "استقبال" | "تصنيف" | "إصدار أمر عمل" | "تنفيذ" | "فحص وتشغيل" | "إغلاق"
  estimatedCompletionDate?: string
  actualCompletionDate?: string
  closureNotes?: string
  satisfactionRating?: number // تقييم المستفيد 1-5
  // حقول التصعيد
  escalationLevel?: number // 0=عادي, 1=مشرف, 2=مدير, 3=مدير عام
  escalatedAt?: string
  escalatedTo?: string
  escalationReason?: string
  isEscalated?: boolean
}

export interface WorkOrder {
  id: string
  ticketId: string
  title: string
  description: string
  type: MaintenanceType
  category: FaultCategory
  priority: TicketPriority
  status: WOStatus
  facility: string
  location: string
  slaLevel: SLALevel
  slaResponseTime: number // بالساعات
  slaResolutionTime: number // بالساعات
  assignedTo: string
  team: string
  createdAt: string
  startedAt?: string
  completedAt?: string
  closedAt?: string
  estimatedCost: number
  actualCost: number
  materialsUsed: { name: string; qty: number; cost: number }[]
  safetyChecks: { item: string; checked: boolean }[]
  testResult?: string
  beforeNotes?: string
  afterNotes?: string
  rootCause?: string
  correctiveAction?: string
  isRepeatFailure: boolean
  repeatCount: number
}

export type PMCategory = "تكييف وتبريد" | "كهرباء" | "سباكة" | "مصاعد" | "سلامة وإطفاء" | "مولدات" | "نظافة عامة" | "أنظمة ذكية" | "هيكل المبنى"
export type PMPriority = "حرج" | "مهم" | "عادي"

export interface PMChecklistItem {
  item: string
  completed: boolean
  completedBy?: string
  completedAt?: string
  notes?: string
}

export interface PMExecutionLog {
  date: string
  executedBy: string
  duration: number // بالدقائق
  completedItems: number
  totalItems: number
  result: "مكتمل" | "جزئي" | "لم يُنفَّذ"
  notes?: string
  findings?: string
}

export interface PMApproval {
  stage: "إعداد" | "مراجعة" | "اعتماد" | "استلام/إقفال"
  name?: string
  role?: string
  signature?: string
  date?: string
  status: "معلق" | "معتمد" | "مرفوض"
}

export type PMWorkflowStep = "إعداد" | "مراجعة" | "اعتماد" | "تنفيذ" | "إقفال"

export interface PMPlan {
  id: string
  formNumber?: string // رقم النموذج F-08
  title: string
  description: string
  asset: string
  facility: string
  location?: string
  category: PMCategory
  priority: PMPriority
  frequency: "يومي" | "أسبوعي" | "شهري" | "ربع سنوي" | "نصف سنوي" | "سنوي"
  period?: string // الفترة (مثال: فبراير 2026)
  maintenanceType?: string // نوع/شكل الصيانة
  estimatedDuration: number // بالدقائق
  checklist: PMChecklistItem[]
  lastExecuted?: string
  nextDue: string
  assignedTo: string
  responsiblePerson?: string // مسؤول التنفيذ
  status: "نشط" | "متأخر" | "معلق"
  compliance: number // %
  completionPercentage?: number // نسبة الإنجاز الفعلية
  executionLog: PMExecutionLog[]
  safetyRequirements: string[]
  toolsRequired: string[]
  spareParts: string[]
  expectedParts?: string[] // قطع متوقعة
  notes?: string
  approvals?: PMApproval[]
  workflowStep?: PMWorkflowStep
  createdAt: string
}

export interface VendorDocument {
  name: string
  type: "سجل تجاري" | "شهادة ضريبية" | "تأمين" | "رخصة مهنية" | "شهادة سلامة" | "عقد" | "ضمان بنكي" | "أخرى"
  number?: string
  issueDate: string
  expiryDate: string
  status: "ساري" | "منتهي" | "قيد التجديد"
}

export interface VendorBankInfo {
  bankName: string
  iban: string
  accountName: string
}

export interface Vendor {
  id: string
  name: string
  nameEn?: string
  serviceScope: string[]
  category: "صيانة" | "نظافة" | "أمن" | "تقنية" | "لوجستيات" | "استشارات" | "أخرى"
  classification: "أ" | "ب" | "ج" // تصنيف المزود
  crNumber?: string // رقم السجل التجاري
  taxNumber?: string // الرقم الضريبي
  city?: string
  address?: string
  website?: string
  contractStart: string
  contractEnd: string
  contractValue?: number
  paymentTerms?: "شهري" | "ربع سنوي" | "نصف سنوي" | "سنوي" | "حسب الإنجاز"
  slaResponse: number
  slaResolution: number
  status: VendorStatus
  rating: number
  completedJobs: number
  avgResponseTime: number
  complaints: number
  contactPerson: string
  phone: string
  email: string
  secondaryContact?: string
  secondaryPhone?: string
  secondaryEmail?: string
  documents: VendorDocument[]
  bankInfo?: VendorBankInfo
  notes?: string
}

export interface KPI {
  label: string
  value: number
  target: number
  unit: string
  trend: "up" | "down" | "stable"
  trendValue: string
}

// ============ Mock Data ============

export const mockFacilities: Facility[] = [
  {
    id: "FAC-001", name: "المبنى الرئيسي", type: "إداري", location: "الرياض - حي الملقا",
    address: "شارع الأمير محمد بن سلمان، حي الملقا، الرياض 13524",
    gpsCoords: "24.7928°N, 46.6358°E",
    facilityLocation: { region: "منطقة الرياض", city: "الرياض", neighborhood: "حي الملقا", street: "شارع الأمير محمد بن سلمان", postalCode: "13524", lat: 24.7928, lng: 46.6358 },
    area: 2500, builtUpArea: 2200, landArea: 3200, floors: 3, status: "تشغيلي",
    condition: "جيد", constructionYear: 2018,
    manager: "م. عبدالرحمن السالم",
    contacts: [
      { name: "م. عبدالرحمن السالم", role: "مدير المرفق", phone: "0551112233", email: "a.salem@org.sa" },
      { name: "أ. سارة الحربي", role: "مشرفة النظافة", phone: "0554445566", email: "s.harbi@org.sa" },
    ],
    systems: ["تكييف مركزي", "إنذار حريق", "كاميرات مراقبة", "مصاعد", "مولد احتياطي", "BMS"],
    rooms: [
      { name: "الاستقبال", floor: 0, type: "مكتب", area: 80 },
      { name: "القاعة الرئيسية", floor: 0, type: "قاعة", area: 200, capacity: 100 },
      { name: "غرفة الخوادم", floor: 0, type: "غرفة فنية", area: 40 },
      { name: "مكاتب الإدارة", floor: 1, type: "مكتب", area: 500 },
      { name: "قاعة الاجتماعات", floor: 1, type: "قاعة", area: 60, capacity: 20 },
      { name: "المستودع الداخلي", floor: 0, type: "مستودع", area: 120 },
    ],
    documents: [
      { name: "رخصة البناء", type: "رخصة", issueDate: "2018-03-01", expiryDate: "2028-03-01", status: "ساري" },
      { name: "شهادة السلامة", type: "شهادة سلامة", issueDate: "2025-06-01", expiryDate: "2026-06-01", status: "ساري" },
      { name: "وثيقة التأمين", type: "تأمين", issueDate: "2025-01-01", expiryDate: "2026-01-01", status: "قيد التجديد" },
      { name: "عقد الصيانة الشامل", type: "عقد إيجار", issueDate: "2025-01-01", expiryDate: "2026-12-31", status: "ساري" },
    ],
    lastInspection: "2026-02-01", nextInspection: "2026-03-01",
    occupancyRate: 85, monthlyOperatingCost: 45000,
    notes: "المبنى الرئيسي للمنظمة - يضم الإدارة العليا وغرفة الخوادم"
  },
  {
    id: "FAC-002", name: "مبنى الأكاديمية", type: "تعليمي", location: "الرياض - حي النرجس",
    address: "طريق الملك عبدالعزيز، حي النرجس، الرياض 13329",
    facilityLocation: { region: "منطقة الرياض", city: "الرياض", neighborhood: "حي النرجس", street: "طريق الملك عبدالعزيز", postalCode: "13329", lat: 24.8234, lng: 46.6724 },
    area: 4000, builtUpArea: 3600, landArea: 5500, floors: 2, status: "تشغيلي",
    condition: "ممتاز", constructionYear: 2021,
    manager: "م. سعد الغامدي",
    contacts: [
      { name: "م. سعد الغامدي", role: "مدير المرفق", phone: "0552223344", email: "s.ghamdi@org.sa" },
    ],
    systems: ["تكييف سبليت", "إنذار حريق", "كاميرات مراقبة", "نظام صوت", "شبكة ألياف ضوئية"],
    rooms: [
      { name: "قاعة محاضرات 1", floor: 0, type: "قاعة", area: 150, capacity: 60 },
      { name: "قاعة محاضرات 2", floor: 0, type: "قاعة", area: 150, capacity: 60 },
      { name: "القاعة الكبرى", floor: 1, type: "قاعة", area: 300, capacity: 200 },
      { name: "مختبر الحاسب", floor: 1, type: "غرفة فنية", area: 100, capacity: 30 },
      { name: "مكتب الإدارة", floor: 0, type: "مكتب", area: 80 },
    ],
    documents: [
      { name: "رخصة التشغيل", type: "رخصة", issueDate: "2021-09-01", expiryDate: "2031-09-01", status: "ساري" },
      { name: "شهادة الدفاع المدني", type: "شهادة سلامة", issueDate: "2025-08-01", expiryDate: "2026-08-01", status: "ساري" },
    ],
    lastInspection: "2026-01-15", nextInspection: "2026-03-15",
    occupancyRate: 72, monthlyOperatingCost: 62000,
    notes: "مبنى تعليمي حديث مجهز بأحدث التقنيات"
  },
  {
    id: "FAC-003", name: "المستودع المركزي", type: "مستودع", location: "الرياض - المنطقة الصناعية",
    address: "المنطقة الصناعية الثانية، الرياض 14334",
    area: 1200, builtUpArea: 1100, landArea: 2000, floors: 1, status: "تشغيلي",
    condition: "مقبول", constructionYear: 2015,
    manager: "أ. خالد العتيبي",
    contacts: [
      { name: "أ. خالد العتيبي", role: "مدير المستودع", phone: "0553334455", email: "k.otaibi@org.sa" },
    ],
    systems: ["تكييف صحراوي", "إنذار حريق", "كاميرات مراقبة", "نظام رفوف آلي"],
    rooms: [
      { name: "منطقة التخزين A", floor: 0, type: "مستودع", area: 500 },
      { name: "منطقة التخزين B", floor: 0, type: "مستودع", area: 400 },
      { name: "منطقة الاستلام", floor: 0, type: "مستودع", area: 100 },
      { name: "مكتب المشرف", floor: 0, type: "مكتب", area: 30 },
    ],
    documents: [
      { name: "رخصة نشاط تخزين", type: "رخصة", issueDate: "2023-05-01", expiryDate: "2026-05-01", status: "ساري" },
      { name: "تأمين البضائع", type: "تأمين", issueDate: "2025-01-01", expiryDate: "2026-01-01", status: "منتهي" },
    ],
    lastInspection: "2026-02-10", nextInspection: "2026-04-10",
    occupancyRate: 68, monthlyOperatingCost: 18000,
    notes: "يحتاج ترقية نظام التكييف لحماية المخزون الحساس"
  },
  {
    id: "FAC-004", name: "مركز الفعاليات", type: "فعاليات", location: "الرياض - حي الياسمين",
    address: "شارع الأمير تركي، حي الياسمين، الرياض 13456",
    area: 3000, builtUpArea: 2800, landArea: 4000, floors: 1, status: "صيانة",
    condition: "يحتاج صيانة", constructionYear: 2019,
    manager: "أ. فهد المطيري",
    contacts: [
      { name: "أ. فهد المطيري", role: "مدير المرفق", phone: "0556667788", email: "f.mutairi@org.sa" },
      { name: "أ. هند العنزي", role: "منسقة الفعاليات", phone: "0557778899", email: "h.anzi@org.sa" },
    ],
    systems: ["تكييف مركزي", "نظام صوت احترافي", "إضاءة مسرح", "كاميرات مراقبة", "نظام عرض"],
    rooms: [
      { name: "القاعة الكبرى", floor: 0, type: "قاعة", area: 1500, capacity: 500 },
      { name: "قاعة VIP", floor: 0, type: "قاعة", area: 200, capacity: 40 },
      { name: "غرفة التحكم", floor: 0, type: "غرفة فنية", area: 50 },
      { name: "المطبخ التجاري", floor: 0, type: "مطبخ", area: 150 },
    ],
    documents: [
      { name: "رخصة فعاليات", type: "رخصة", issueDate: "2024-01-01", expiryDate: "2026-01-01", status: "منتهي" },
      { name: "شهادة السلامة", type: "شهادة سلامة", issueDate: "2025-04-01", expiryDate: "2026-04-01", status: "ساري" },
    ],
    lastInspection: "2026-01-20", nextInspection: "2026-02-28",
    occupancyRate: 40, monthlyOperatingCost: 55000,
    notes: "تحت الصيانة حالياً - ترميم القاعة الكبرى وتحديث نظام الصوت"
  },
]

export const mockTickets: Ticket[] = [
  {
    id: "TKT-001", title: "تسريب مياه في دورة المياه - الطابق الثاني",
    description: "تسريب واضح من أنبوب المياه الرئيسي في دورة المياه الشمالية",
    source: "بلاغ إدارة", priority: "P1", status: "محول لأمر عمل",
    facility: "المبنى الرئيسي", location: "الطابق الثاني - دورة المياه الشمالية",
    category: "سباكة", reportedBy: "أحمد الفهد", reportedAt: "2026-02-25T08:30:00",
    impact: "تأثير على استخدام دورة المياه + خطر انزلاق", relatedWO: "WO-001"
  },
  {
    id: "TKT-002", title: "عطل في وحدة التكييف - القاعة الكبرى",
    description: "وحدة التكييف المركزية لا تعمل - درجة الحرارة مرتفعة",
    source: "تنبيه نظام", priority: "P1", status: "محول لأمر عمل",
    facility: "مبنى الأكاديمية", location: "القاعة الكبرى",
    category: "تكييف", reportedBy: "نظام BMS", reportedAt: "2026-02-25T10:15:00",
    impact: "توقف القاعة عن العمل - فعالية مجدولة غداً", relatedWO: "WO-002"
  },
  {
    id: "TKT-003", title: "إضاءة الممر الرئيسي لا تعمل",
    description: "3 وحدات إضاءة LED في الممر الرئيسي للطابق الأول متوقفة",
    source: "تفتيش", priority: "P2", status: "محول لأمر عمل",
    facility: "المبنى الرئيسي", location: "الطابق الأول - الممر الرئيسي",
    category: "كهرباء", reportedBy: "م. عبدالرحمن", reportedAt: "2026-02-24T14:00:00",
    impact: "ضعف الإضاءة - مخاطر سلامة محدودة", relatedWO: "WO-003"
  },
  {
    id: "TKT-004", title: "باب المكتب 205 لا يُغلق بشكل صحيح",
    description: "مفصل الباب يحتاج تعديل - الباب لا يُقفل",
    source: "بلاغ إدارة", priority: "P3", status: "جديد",
    facility: "المبنى الرئيسي", location: "مكتب 205 - الطابق الثاني",
    category: "نجارة", reportedBy: "نورة السعيد", reportedAt: "2026-02-26T09:00:00",
    impact: "أثر محدود - عدم إمكانية قفل المكتب"
  },
  {
    id: "TKT-005", title: "تنبيه من كاشف دخان - غرفة الخوادم",
    description: "تنبيه متكرر من كاشف الدخان رقم SD-12 في غرفة الخوادم",
    source: "تنبيه نظام", priority: "P1", status: "محول لأمر عمل",
    facility: "المبنى الرئيسي", location: "الطابق الأرضي - غرفة الخوادم",
    category: "إنذار حريق", reportedBy: "نظام الإنذار", reportedAt: "2026-02-26T07:45:00",
    impact: "خطر محتمل - يتطلب فحص فوري", relatedWO: "WO-004"
  },
  {
    id: "TKT-006", title: "صيانة دورية للمكيفات - فبراير",
    description: "موعد الصيانة الوقائية الشهرية لوحدات التكييف",
    source: "PM مجدول", priority: "P3", status: "محول لأمر عمل",
    facility: "المبنى الرئيسي", location: "جميع الطوابق",
    category: "تكييف", reportedBy: "نظام PM", reportedAt: "2026-02-20T08:00:00",
    impact: "صيانة وقائية مجدولة", relatedWO: "WO-005"
  },
  {
    id: "TKT-007", title: "انسداد مجرى الصرف - المطبخ",
    description: "انسداد جزئي في مجرى الصرف الصحي في مطبخ الطابق الأرضي",
    source: "بلاغ إدارة", priority: "P2", status: "قيد التشخيص",
    facility: "مبنى الأكاديمية", location: "الطابق الأرضي - المطبخ",
    category: "سباكة", reportedBy: "عائشة المالكي", reportedAt: "2026-02-26T11:30:00",
    impact: "تراجع في تصريف المياه - يتفاقم مع الوقت"
  },
  {
    id: "TKT-008", title: "المصعد رقم 2 يصدر أصوات غير طبيعية",
    description: "أصوات احتكاك واهتزاز في المصعد عند التحرك بين الطوابق",
    source: "بلاغ إدارة", priority: "P1", status: "محول لمقاول",
    facility: "المبنى الرئيسي", location: "المصعد رقم 2",
    category: "مصاعد", reportedBy: "سامي القحطاني", reportedAt: "2026-02-25T16:00:00",
    impact: "خطر سلامة - تم إيقاف المصعد احتياطياً"
  },
]

export const mockWorkOrders: WorkOrder[] = [
  {
    id: "WO-001", ticketId: "TKT-001", title: "إصلاح تسريب مياه - الطابق الثاني",
    description: "إصلاح تسريب أنبوب المياه الرئيسي في دورة المياه الشمالية",
    type: "تصحيحية", category: "سباكة", priority: "P1", status: "قيد التنفيذ",
    facility: "المبنى الرئيسي", location: "الطابق الثاني - دورة المياه",
    slaLevel: "مستعجل", slaResponseTime: 2, slaResolutionTime: 8,
    assignedTo: "حسن السباك", team: "فريق السباكة",
    createdAt: "2026-02-25T08:45:00", startedAt: "2026-02-25T09:30:00",
    estimatedCost: 500, actualCost: 350,
    materialsUsed: [{ name: "أنبوب PVC 2 بوصة", qty: 2, cost: 80 }, { name: "وصلات وأكواع", qty: 5, cost: 50 }],
    safetyChecks: [
      { item: "قطع مصدر المياه", checked: true },
      { item: "ارتداء معدات PPE", checked: true },
      { item: "وضع لافتات تحذيرية", checked: true },
    ],
    beforeNotes: "تسريب نشط - تم وضع دلو لتجميع المياه",
    isRepeatFailure: false, repeatCount: 0
  },
  {
    id: "WO-002", ticketId: "TKT-002", title: "إصلاح عطل تكييف مركزي - القاعة الكبرى",
    description: "فحص وإصلاح وحدة التكييف المركزية AHU-03",
    type: "تصحيحية", category: "تكييف", priority: "P1", status: "مُسنَد",
    facility: "مبنى الأكاديمية", location: "القاعة الكبرى",
    slaLevel: "طوارئ", slaResponseTime: 1, slaResolutionTime: 4,
    assignedTo: "شركة التبريد الحديث", team: "مقاول خارجي",
    createdAt: "2026-02-25T10:30:00",
    estimatedCost: 3000, actualCost: 0,
    materialsUsed: [],
    safetyChecks: [
      { item: "فصل التيار الكهربائي", checked: false },
      { item: "ارتداء معدات PPE", checked: false },
    ],
    isRepeatFailure: false, repeatCount: 0
  },
  {
    id: "WO-003", ticketId: "TKT-003", title: "استبدال إضاءة LED - الممر الرئيسي",
    description: "استبدال 3 وحدات إضاءة LED معطلة في الممر الرئيسي",
    type: "تصحيحية", category: "كهرباء", priority: "P2", status: "مغلق",
    facility: "المبنى الرئيسي", location: "الطابق الأول - الممر الرئيسي",
    slaLevel: "عادي", slaResponseTime: 4, slaResolutionTime: 24,
    assignedTo: "ماجد الكهربائي", team: "فريق الكهرباء",
    createdAt: "2026-02-24T14:30:00", startedAt: "2026-02-24T16:00:00",
    completedAt: "2026-02-24T17:30:00", closedAt: "2026-02-24T18:00:00",
    estimatedCost: 300, actualCost: 280,
    materialsUsed: [{ name: "وحدة LED 60×60", qty: 3, cost: 240 }],
    safetyChecks: [
      { item: "فصل التيار الكهربائي", checked: true },
      { item: "استخدام سلم آمن", checked: true },
      { item: "ارتداء قفازات عازلة", checked: true },
    ],
    testResult: "تم اختبار الإضاءة بنجاح - جميع الوحدات تعمل",
    afterNotes: "تم الاستبدال بنجاح",
    isRepeatFailure: false, repeatCount: 0
  },
  {
    id: "WO-004", ticketId: "TKT-005", title: "فحص طوارئ - كاشف دخان غرفة الخوادم",
    description: "فحص فوري لكاشف الدخان SD-12 والتحقق من عدم وجود خطر حريق",
    type: "طارئة", category: "إنذار حريق", priority: "P1", status: "اختبار تشغيل",
    facility: "المبنى الرئيسي", location: "غرفة الخوادم",
    slaLevel: "طوارئ", slaResponseTime: 0.5, slaResolutionTime: 2,
    assignedTo: "فريق السلامة", team: "فريق السلامة",
    createdAt: "2026-02-26T07:50:00", startedAt: "2026-02-26T08:00:00",
    completedAt: "2026-02-26T09:30:00",
    estimatedCost: 200, actualCost: 150,
    materialsUsed: [{ name: "كاشف دخان بديل", qty: 1, cost: 120 }],
    safetyChecks: [
      { item: "إخلاء المنطقة المحيطة", checked: true },
      { item: "فحص بصري للحريق", checked: true },
      { item: "إبلاغ فريق الطوارئ", checked: true },
    ],
    testResult: "الكاشف كان معيباً - تم الاستبدال واختبار التشغيل",
    rootCause: "تقادم الجهاز - تجاوز العمر الافتراضي",
    correctiveAction: "إضافة جميع الكواشف القديمة لخطة الاستبدال الوقائي",
    isRepeatFailure: false, repeatCount: 0
  },
  {
    id: "WO-005", ticketId: "TKT-006", title: "صيانة وقائية شهرية - تكييف المبنى الرئيسي",
    description: "تنظيف فلاتر + فحص غاز + فحص كهربائي لجميع وحدات التكييف",
    type: "وقائية", category: "تكييف", priority: "P3", status: "قيد التنفيذ",
    facility: "المبنى الرئيسي", location: "جميع الطوابق",
    slaLevel: "عادي", slaResponseTime: 24, slaResolutionTime: 72,
    assignedTo: "شركة التبريد الحديث", team: "مقاول خارجي",
    createdAt: "2026-02-20T08:00:00", startedAt: "2026-02-25T08:00:00",
    estimatedCost: 2500, actualCost: 1800,
    materialsUsed: [
      { name: "فلاتر تكييف", qty: 12, cost: 600 },
      { name: "غاز تبريد R410A", qty: 2, cost: 400 },
    ],
    safetyChecks: [
      { item: "فصل الكهرباء قبل الصيانة", checked: true },
      { item: "ارتداء معدات PPE", checked: true },
    ],
    isRepeatFailure: false, repeatCount: 0
  },
  {
    id: "WO-006", ticketId: "", title: "عطل متكرر في مفتاح إضاءة المستودع",
    description: "المفتاح الرئيسي للإضاءة في المستودع يعطل للمرة الثالثة خلال 3 أشهر",
    type: "تصحيحية", category: "كهرباء", priority: "P2", status: "بانتظار الإقفال",
    facility: "المستودع المركزي", location: "مدخل المستودع",
    slaLevel: "عادي", slaResponseTime: 4, slaResolutionTime: 24,
    assignedTo: "ماجد الكهربائي", team: "فريق الكهرباء",
    createdAt: "2026-02-22T10:00:00", startedAt: "2026-02-22T12:00:00",
    completedAt: "2026-02-22T14:00:00",
    estimatedCost: 400, actualCost: 350,
    materialsUsed: [{ name: "مفتاح صناعي HD", qty: 1, cost: 250 }],
    safetyChecks: [
      { item: "فصل التيار", checked: true },
      { item: "قفازات عازلة", checked: true },
    ],
    testResult: "يعمل بشكل سليم",
    rootCause: "استخدام مفتاح غير مناسب للحمل الكهربائي العالي",
    correctiveAction: "تم تركيب مفتاح صناعي يتحمل الحمل + إضافة مفصل حماية",
    isRepeatFailure: true, repeatCount: 3
  },
]

export const mockPMPlans: PMPlan[] = [
  {
    id: "خ و-001", formNumber: "F-08-001", title: "صيانة شهرية - نظام التكييف المركزي",
    description: "فحص شامل لنظام التكييف المركزي شاملاً الوحدات الداخلية والخارجية والتمديدات",
    asset: "نظام التكييف المركزي", facility: "المبنى الرئيسي", location: "جميع الطوابق",
    category: "تكييف وتبريد", priority: "مهم", frequency: "شهري", estimatedDuration: 120,
    period: "فبراير 2026", maintenanceType: "صيانة دورية شاملة",
    responsiblePerson: "م. فيصل الحارثي",
    completionPercentage: 50,
    expectedParts: ["فلاتر هواء بديلة", "حزام مروحة احتياطي"],
    workflowStep: "تنفيذ",
    approvals: [
      { stage: "إعداد", name: "م. عبدالرحمن السالم", role: "مدير المرفق", date: "2026-02-20", status: "معتمد" },
      { stage: "مراجعة", name: "م. سعد الغامدي", role: "مالك المبنى", date: "2026-02-21", status: "معتمد" },
      { stage: "اعتماد", name: "أ. فهد المطيري", role: "مشرف الوحدة", date: "2026-02-22", status: "معتمد" },
      { stage: "استلام/إقفال", status: "معلق" },
    ],
    checklist: [
      { item: "تنظيف فلاتر الهواء وتبديل التالف", completed: true, completedBy: "م. فيصل", completedAt: "2026-02-25T09:00:00" },
      { item: "فحص مستوى غاز التبريد والضغط", completed: true, completedBy: "م. فيصل", completedAt: "2026-02-25T09:30:00" },
      { item: "فحص التوصيلات الكهربائية والقواطع", completed: true, completedBy: "م. فيصل", completedAt: "2026-02-25T10:00:00" },
      { item: "تنظيف المكثف الخارجي بالماء المضغوط", completed: false },
      { item: "فحص مضخات المياه المبردة", completed: false },
      { item: "فحص الحزام والمحرك للمراوح", completed: false },
      { item: "قياس درجة حرارة الهواء الداخل والخارج", completed: false },
      { item: "فحص نظام التصريف والتكثيف", completed: true, completedBy: "م. فيصل", completedAt: "2026-02-25T10:30:00" },
    ],
    lastExecuted: "2026-01-25", nextDue: "2026-02-25",
    assignedTo: "شركة التبريد الحديث", status: "نشط", compliance: 92,
    executionLog: [
      { date: "2026-01-25", executedBy: "م. فيصل الحارثي", duration: 110, completedItems: 8, totalItems: 8, result: "مكتمل", notes: "تم تبديل فلتر واحد تالف" },
      { date: "2025-12-25", executedBy: "م. فيصل الحارثي", duration: 95, completedItems: 7, totalItems: 8, result: "جزئي", notes: "لم يتوفر غاز التبريد - تم الطلب", findings: "انخفاض طفيف في ضغط الغاز" },
      { date: "2025-11-25", executedBy: "م. أحمد", duration: 120, completedItems: 8, totalItems: 8, result: "مكتمل" },
    ],
    safetyRequirements: ["ارتداء قفازات العزل", "التأكد من فصل التيار الكهربائي", "استخدام نظارات واقية عند التنظيف بالماء"],
    toolsRequired: ["مقياس ضغط الغاز", "مقياس حرارة رقمي", "مضخة ماء ضغط عالي", "مفكات كهربائية"],
    spareParts: ["فلاتر هواء بديلة", "حزام مروحة احتياطي", "مادة تنظيف المكثف"],
    createdAt: "2025-01-01"
  },
  {
    id: "خ و-002", formNumber: "F-08-002", title: "فحص أسبوعي - المصاعد",
    description: "فحص روتيني أسبوعي لضمان سلامة تشغيل المصاعد",
    asset: "المصاعد (2 وحدة)", facility: "المبنى الرئيسي", location: "جميع الطوابق",
    category: "مصاعد", priority: "حرج", frequency: "أسبوعي", estimatedDuration: 45,
    period: "أسبوع 4 - فبراير 2026", maintenanceType: "فحص روتيني",
    responsiblePerson: "م. ناصر العمري",
    completionPercentage: 100,
    workflowStep: "إقفال",
    approvals: [
      { stage: "إعداد", name: "م. عبدالرحمن السالم", role: "مدير المرفق", date: "2026-02-19", status: "معتمد" },
      { stage: "مراجعة", name: "أ. خالد العتيبي", role: "مالك المبنى", date: "2026-02-19", status: "معتمد" },
      { stage: "اعتماد", name: "أ. فهد المطيري", role: "مشرف الوحدة", date: "2026-02-20", status: "معتمد" },
      { stage: "استلام/إقفال", name: "م. عبدالرحمن السالم", role: "مدير المرفق", date: "2026-02-20", status: "معتمد" },
    ],
    checklist: [
      { item: "فحص حركة الأبواب والحساسات", completed: true, completedBy: "م. ناصر", completedAt: "2026-02-20T08:00:00" },
      { item: "اختبار أزرار الطوارئ والإنذار", completed: true, completedBy: "م. ناصر", completedAt: "2026-02-20T08:15:00" },
      { item: "فحص الإضاءة الداخلية والمؤشرات", completed: true, completedBy: "م. ناصر", completedAt: "2026-02-20T08:25:00" },
      { item: "اختبار نظام الاتصال الداخلي", completed: true, completedBy: "م. ناصر", completedAt: "2026-02-20T08:35:00" },
      { item: "فحص التسوية عند كل طابق", completed: true, completedBy: "م. ناصر", completedAt: "2026-02-20T08:45:00" },
      { item: "التأكد من عمل مفتاح الطوارئ اليدوي", completed: true, completedBy: "م. ناصر", completedAt: "2026-02-20T09:00:00" },
    ],
    lastExecuted: "2026-02-20", nextDue: "2026-02-27",
    assignedTo: "شركة المصاعد المتحدة", status: "نشط", compliance: 98,
    executionLog: [
      { date: "2026-02-20", executedBy: "م. ناصر العمري", duration: 40, completedItems: 6, totalItems: 6, result: "مكتمل" },
      { date: "2026-02-13", executedBy: "م. ناصر العمري", duration: 45, completedItems: 6, totalItems: 6, result: "مكتمل" },
      { date: "2026-02-06", executedBy: "م. ناصر العمري", duration: 50, completedItems: 5, totalItems: 6, result: "جزئي", findings: "حساس باب المصعد 2 يحتاج ضبط" },
    ],
    safetyRequirements: ["عدم العمل على المصعد أثناء التشغيل", "استخدام مفتاح الإيقاف الطارئ", "ارتداء خوذة السلامة في بيت المصعد"],
    toolsRequired: ["مفتاح فتح الأبواب اليدوي", "جهاز قياس التسوية", "أدوات فحص كهربائية"],
    spareParts: ["لمبات مؤشرات بديلة", "حساس أبواب احتياطي"],
    createdAt: "2025-01-01"
  },
  {
    id: "خ و-003", formNumber: "F-08-003", title: "فحص شهري - نظام الإنذار والإطفاء",
    description: "اختبار شامل لمنظومة إنذار وإطفاء الحريق وفق متطلبات الدفاع المدني",
    asset: "نظام إنذار الحريق والإطفاء", facility: "المبنى الرئيسي", location: "جميع الطوابق",
    category: "سلامة وإطفاء", priority: "حرج", frequency: "شهري", estimatedDuration: 90,
    period: "مارس 2026", maintenanceType: "اختبار وفحص سلامة",
    responsiblePerson: "م. سلطان الشهري",
    completionPercentage: 86,
    workflowStep: "مراجعة",
    approvals: [
      { stage: "إعداد", name: "م. عبدالرحمن السالم", role: "مدير المرفق", date: "2026-02-28", status: "معتمد" },
      { stage: "مراجعة", status: "معلق" },
      { stage: "اعتماد", status: "معلق" },
      { stage: "استلام/إقفال", status: "معلق" },
    ],
    checklist: [
      { item: "اختبار كواشف الدخان (عينة 25%)", completed: true, completedBy: "م. سلطان", completedAt: "2026-02-01T08:00:00" },
      { item: "فحص طفايات الحريق وتاريخ الصلاحية", completed: true, completedBy: "م. سلطان", completedAt: "2026-02-01T08:30:00" },
      { item: "اختبار نظام الرش التلقائي (ضغط المياه)", completed: false },
      { item: "فحص لوحة التحكم المركزية والتنبيهات", completed: true, completedBy: "م. سلطان", completedAt: "2026-02-01T09:30:00" },
      { item: "مراجعة سجل التنبيهات خلال الشهر", completed: true, completedBy: "م. سلطان", completedAt: "2026-02-01T10:00:00" },
      { item: "فحص إضاءة مخارج الطوارئ", completed: true, completedBy: "م. سلطان", completedAt: "2026-02-01T10:15:00" },
      { item: "اختبار صافرات الإنذار", completed: true, completedBy: "م. سلطان", completedAt: "2026-02-01T10:30:00" },
    ],
    lastExecuted: "2026-02-01", nextDue: "2026-03-01",
    assignedTo: "شركة الأمان للحريق", status: "نشط", compliance: 85,
    executionLog: [
      { date: "2026-02-01", executedBy: "م. سلطان الشهري", duration: 85, completedItems: 6, totalItems: 7, result: "جزئي", findings: "ضغط مياه الرش أقل من المطلوب - يلزم فحص المضخة" },
      { date: "2026-01-01", executedBy: "م. سلطان الشهري", duration: 90, completedItems: 7, totalItems: 7, result: "مكتمل" },
    ],
    safetyRequirements: ["إبلاغ إدارة المبنى قبل الاختبار", "تجهيز فريق الإخلاء", "التنسيق مع الدفاع المدني للاختبارات الكبرى"],
    toolsRequired: ["جهاز اختبار كواشف الدخان", "مقياس ضغط المياه", "جهاز فحص بطاريات"],
    spareParts: ["بطاريات لوحة التحكم", "كواشف دخان بديلة", "لمبات إضاءة طوارئ"],
    createdAt: "2025-01-01"
  },
  {
    id: "خ و-004", title: "صيانة ربع سنوية - المولد الاحتياطي",
    description: "فحص شامل وتشغيل تجريبي للمولد الكهربائي الاحتياطي ونظام التحويل",
    asset: "المولد الكهربائي 500 كيلو فولت أمبير", facility: "المبنى الرئيسي",
    category: "كهرباء", priority: "حرج", frequency: "ربع سنوي", estimatedDuration: 150,
    checklist: [
      { item: "تشغيل تجريبي لمدة 30 دقيقة تحت حمل", completed: false },
      { item: "فحص مستوى الوقود والتزود", completed: false },
      { item: "فحص مستوى زيت المحرك واللزوجة", completed: false },
      { item: "فحص بطارية التشغيل والشاحن", completed: false },
      { item: "اختبار نظام التحويل التلقائي", completed: false },
      { item: "فحص نظام التبريد وخراطيم المياه", completed: false },
      { item: "فحص عادم المحرك والعزل الحراري", completed: false },
      { item: "قراءة عداد ساعات التشغيل", completed: false },
    ],
    lastExecuted: "2025-12-15", nextDue: "2026-03-15",
    assignedTo: "م. عبدالرحمن السالم", status: "نشط", compliance: 100,
    executionLog: [
      { date: "2025-12-15", executedBy: "م. عبدالرحمن السالم", duration: 140, completedItems: 8, totalItems: 8, result: "مكتمل", notes: "تم تغيير زيت المحرك - عداد الساعات: 1250" },
      { date: "2025-09-15", executedBy: "م. عبدالرحمن السالم", duration: 155, completedItems: 8, totalItems: 8, result: "مكتمل" },
    ],
    safetyRequirements: ["ارتداء واقي السمع", "التأكد من التهوية الكافية", "إبعاد المواد القابلة للاشتعال", "وجود طفاية حريق قريبة"],
    toolsRequired: ["جهاز قياس الجهد والتيار", "مقياس لزوجة الزيت", "جهاز فحص بطاريات", "عدة صيانة ميكانيكية"],
    spareParts: ["فلتر زيت", "فلتر وقود", "فلتر هواء", "سير مروحة", "بطارية تشغيل"],
    createdAt: "2025-01-01"
  },
  {
    id: "خ و-005", title: "صيانة شهرية - تكييف الأكاديمية",
    description: "صيانة دورية لوحدات التكييف المنفصلة في مبنى الأكاديمية",
    asset: "وحدات تكييف منفصلة (15 وحدة)", facility: "مبنى الأكاديمية",
    category: "تكييف وتبريد", priority: "مهم", frequency: "شهري", estimatedDuration: 180,
    checklist: [
      { item: "تنظيف فلاتر جميع الوحدات", completed: false },
      { item: "فحص كفاءة التبريد لكل وحدة", completed: false },
      { item: "تنظيف الوحدات الخارجية", completed: false },
      { item: "فحص تصريف المكثفات", completed: false },
      { item: "فحص أجهزة التحكم والثرموستات", completed: false },
    ],
    lastExecuted: "2026-01-20", nextDue: "2026-02-20",
    assignedTo: "شركة التبريد الحديث", status: "متأخر", compliance: 75,
    executionLog: [
      { date: "2026-01-20", executedBy: "م. أحمد", duration: 170, completedItems: 5, totalItems: 5, result: "مكتمل" },
      { date: "2025-12-20", executedBy: "م. فيصل", duration: 160, completedItems: 4, totalItems: 5, result: "جزئي", findings: "وحدة القاعة الكبرى تحتاج شحن غاز" },
    ],
    safetyRequirements: ["فصل التيار قبل الصيانة", "استخدام سلم آمن للوحدات المرتفعة"],
    toolsRequired: ["مقياس ضغط", "مقياس حرارة", "أدوات تنظيف"],
    spareParts: ["فلاتر هواء بديلة"],
    notes: "تأخر بسبب عدم توفر الفني المختص",
    createdAt: "2025-01-01"
  },
  {
    id: "خ و-006", title: "فحص يومي - النظافة والسلامة العامة",
    description: "جولة فحص يومية لمرافق المبنى الرئيسي تشمل النظافة والسلامة",
    asset: "المبنى الرئيسي - عام", facility: "المبنى الرئيسي",
    category: "نظافة عامة", priority: "عادي", frequency: "يومي", estimatedDuration: 30,
    checklist: [
      { item: "فحص نظافة المداخل والممرات", completed: true, completedBy: "أ. سارة", completedAt: "2026-02-27T07:00:00" },
      { item: "فحص دورات المياه والمستلزمات", completed: true, completedBy: "أ. سارة", completedAt: "2026-02-27T07:15:00" },
      { item: "التأكد من إغلاق الأبواب والنوافذ", completed: true, completedBy: "أ. سارة", completedAt: "2026-02-27T07:20:00" },
      { item: "فحص سلال المهملات وإفراغها", completed: true, completedBy: "أ. سارة", completedAt: "2026-02-27T07:25:00" },
      { item: "التأكد من عمل إضاءة الطوارئ", completed: false },
    ],
    lastExecuted: "2026-02-27", nextDue: "2026-02-28",
    assignedTo: "أ. سارة الحربي", status: "نشط", compliance: 95,
    executionLog: [
      { date: "2026-02-27", executedBy: "أ. سارة الحربي", duration: 25, completedItems: 4, totalItems: 5, result: "جزئي" },
      { date: "2026-02-26", executedBy: "أ. سارة الحربي", duration: 28, completedItems: 5, totalItems: 5, result: "مكتمل" },
    ],
    safetyRequirements: ["ارتداء قفازات النظافة"],
    toolsRequired: ["قائمة الفحص اليومية المطبوعة"],
    spareParts: [],
    createdAt: "2025-06-01"
  },
  {
    id: "خ و-007", title: "فحص نصف سنوي - هيكل المبنى",
    description: "فحص شامل لهيكل المبنى والأسطح والواجهات والعزل",
    asset: "هيكل المبنى الرئيسي", facility: "المبنى الرئيسي",
    category: "هيكل المبنى", priority: "مهم", frequency: "نصف سنوي", estimatedDuration: 240,
    checklist: [
      { item: "فحص الشروخ في الجدران والأعمدة", completed: false },
      { item: "فحص تسربات الأسطح والعزل المائي", completed: false },
      { item: "فحص الواجهات الخارجية والدهانات", completed: false },
      { item: "فحص الأرضيات والبلاط", completed: false },
      { item: "فحص النوافذ والأبواب الخارجية", completed: false },
      { item: "فحص مواقف السيارات والأرصفة", completed: false },
    ],
    lastExecuted: "2025-09-01", nextDue: "2026-03-01",
    assignedTo: "م. عبدالرحمن السالم", status: "نشط", compliance: 100,
    executionLog: [
      { date: "2025-09-01", executedBy: "م. عبدالرحمن السالم", duration: 230, completedItems: 6, totalItems: 6, result: "مكتمل", findings: "شرخ بسيط في جدار الطابق الثاني - تم توثيقه للمتابعة" },
    ],
    safetyRequirements: ["استخدام حزام الأمان على الأسطح", "ارتداء خوذة السلامة", "عدم العمل في الأجواء الممطرة"],
    toolsRequired: ["كاميرا حرارية", "مقياس رطوبة", "شريط قياس", "سلم تلسكوبي"],
    spareParts: [],
    createdAt: "2025-01-01"
  },
]

export const mockVendors: Vendor[] = [
  {
    id: "VND-001", name: "شركة التبريد الحديث", nameEn: "Modern Cooling Co.", serviceScope: ["تكييف", "تبريد"],
    category: "صيانة", classification: "أ", crNumber: "1010234567", taxNumber: "300123456700003",
    city: "الرياض", address: "حي الملقا، شارع التخصصي", website: "www.cooling-co.sa",
    contractStart: "2025-01-01", contractEnd: "2026-12-31", contractValue: 480000, paymentTerms: "شهري",
    slaResponse: 4, slaResolution: 24, status: "نشط",
    rating: 4.2, completedJobs: 45, avgResponseTime: 3.5, complaints: 2,
    contactPerson: "م. فيصل الحارثي", phone: "0551234567", email: "info@cooling-co.sa",
    secondaryContact: "أ. خالد العتيبي", secondaryPhone: "0559991234", secondaryEmail: "khalid@cooling-co.sa",
    documents: [
      { name: "السجل التجاري", type: "سجل تجاري", number: "1010234567", issueDate: "2020-01-15", expiryDate: "2027-01-15", status: "ساري" },
      { name: "شهادة ضريبة القيمة المضافة", type: "شهادة ضريبية", number: "300123456700003", issueDate: "2024-01-01", expiryDate: "2026-12-31", status: "ساري" },
      { name: "وثيقة التأمين", type: "تأمين", issueDate: "2025-01-01", expiryDate: "2026-01-01", status: "قيد التجديد" },
      { name: "عقد الصيانة", type: "عقد", issueDate: "2025-01-01", expiryDate: "2026-12-31", status: "ساري" },
    ],
    bankInfo: { bankName: "البنك الأهلي", iban: "SA0310000001234567890123", accountName: "شركة التبريد الحديث" },
    notes: "مزود رئيسي لخدمات التكييف والتبريد — أداء ممتاز"
  },
  {
    id: "VND-002", name: "شركة المصاعد المتحدة", nameEn: "United Elevators Co.", serviceScope: ["مصاعد", "سلالم كهربائية"],
    category: "صيانة", classification: "أ", crNumber: "1010345678", taxNumber: "300234567800003",
    city: "الرياض", address: "حي العليا، طريق الملك فهد",
    contractStart: "2025-06-01", contractEnd: "2027-05-31", contractValue: 360000, paymentTerms: "ربع سنوي",
    slaResponse: 2, slaResolution: 12, status: "نشط",
    rating: 4.5, completedJobs: 28, avgResponseTime: 1.8, complaints: 0,
    contactPerson: "م. ناصر العمري", phone: "0559876543", email: "service@elevators-sa.com",
    documents: [
      { name: "السجل التجاري", type: "سجل تجاري", number: "1010345678", issueDate: "2019-05-10", expiryDate: "2026-05-10", status: "ساري" },
      { name: "شهادة السلامة", type: "شهادة سلامة", issueDate: "2025-06-01", expiryDate: "2026-06-01", status: "ساري" },
    ],
    bankInfo: { bankName: "بنك الراجحي", iban: "SA0380000001234567890456", accountName: "شركة المصاعد المتحدة" },
  },
  {
    id: "VND-003", name: "مؤسسة الإتقان للسباكة", serviceScope: ["سباكة", "صرف صحي"],
    category: "صيانة", classification: "ب", crNumber: "1010456789",
    city: "الرياض", address: "حي النسيم، شارع الصناعية",
    contractStart: "2025-03-01", contractEnd: "2026-02-28", contractValue: 180000, paymentTerms: "شهري",
    slaResponse: 3, slaResolution: 8, status: "نشط",
    rating: 3.8, completedJobs: 32, avgResponseTime: 2.5, complaints: 3,
    contactPerson: "أ. عبدالعزيز السبيعي", phone: "0553456789", email: "itqan@plumbing.sa",
    documents: [
      { name: "السجل التجاري", type: "سجل تجاري", number: "1010456789", issueDate: "2021-03-01", expiryDate: "2026-03-01", status: "قيد التجديد" },
      { name: "رخصة مهنية", type: "رخصة مهنية", issueDate: "2024-06-15", expiryDate: "2026-06-15", status: "ساري" },
    ],
    notes: "يحتاج متابعة لتحسين جودة الخدمة"
  },
  {
    id: "VND-004", name: "شركة الأمان للحريق", nameEn: "Amaan Fire Safety", serviceScope: ["إنذار حريق", "إطفاء", "سلامة"],
    category: "أمن", classification: "أ", crNumber: "1010567890", taxNumber: "300456789000003",
    city: "الرياض", address: "حي الصحافة، شارع العروبة", website: "www.amaan.sa",
    contractStart: "2025-01-01", contractEnd: "2026-12-31", contractValue: 250000, paymentTerms: "نصف سنوي",
    slaResponse: 1, slaResolution: 4, status: "نشط",
    rating: 4.8, completedJobs: 15, avgResponseTime: 0.8, complaints: 0,
    contactPerson: "م. سلطان الشهري", phone: "0557654321", email: "safety@amaan.sa",
    secondaryContact: "م. ماجد الدوسري", secondaryPhone: "0556543210",
    documents: [
      { name: "السجل التجاري", type: "سجل تجاري", number: "1010567890", issueDate: "2018-08-20", expiryDate: "2028-08-20", status: "ساري" },
      { name: "شهادة ضريبية", type: "شهادة ضريبية", number: "300456789000003", issueDate: "2025-01-01", expiryDate: "2026-12-31", status: "ساري" },
      { name: "شهادة الدفاع المدني", type: "شهادة سلامة", issueDate: "2025-03-01", expiryDate: "2026-03-01", status: "ساري" },
      { name: "ضمان بنكي", type: "ضمان بنكي", issueDate: "2025-01-01", expiryDate: "2026-12-31", status: "ساري" },
    ],
    bankInfo: { bankName: "بنك الرياض", iban: "SA0320000001234567890789", accountName: "شركة الأمان للحريق" },
  },
]

export const mockKPIs: KPI[] = [
  { label: "الالتزام بالصيانة الوقائية", value: 87, target: 95, unit: "%", trend: "up", trendValue: "+3%" },
  { label: "متوسط وقت الإصلاح", value: 4.2, target: 3, unit: "ساعة", trend: "down", trendValue: "-0.5 س" },
  { label: "الالتزام باتفاقية مستوى الخدمة", value: 91, target: 95, unit: "%", trend: "stable", trendValue: "0%" },
  { label: "جاهزية الأنظمة الحرجة", value: 98.5, target: 99, unit: "%", trend: "up", trendValue: "+0.5%" },
  { label: "معدل تكرار الأعطال", value: 8, target: 5, unit: "%", trend: "down", trendValue: "-2%" },
  { label: "أوامر العمل المتراكمة", value: 12, target: 5, unit: "أمر", trend: "up", trendValue: "+3" },
  { label: "نسبة الإصلاح من المرة الأولى", value: 78, target: 85, unit: "%", trend: "up", trendValue: "+5%" },
]

// ============ Helpers ============

export const getTicketStatusColor = (status: TicketStatus) => {
  const map: Record<TicketStatus, string> = {
    "جديد": "bg-info text-info-foreground",
    "قيد التشخيص": "bg-warning text-warning-foreground",
    "محول لأمر عمل": "bg-primary text-primary-foreground",
    "محول لمقاول": "bg-secondary text-secondary-foreground",
    "مغلق": "bg-muted text-muted-foreground",
  }
  return map[status] || "bg-muted text-muted-foreground"
}

export const getWOStatusColor = (status: WOStatus) => {
  const map: Record<WOStatus, string> = {
    "مفتوح": "bg-info text-info-foreground",
    "قيد التشخيص": "bg-warning text-warning-foreground",
    "مُسنَد": "bg-accent text-accent-foreground",
    "قيد التنفيذ": "bg-primary text-primary-foreground",
    "اختبار تشغيل": "bg-secondary text-secondary-foreground",
    "بانتظار الإقفال": "bg-warning text-warning-foreground",
    "مغلق": "bg-muted text-muted-foreground",
  }
  return map[status] || "bg-muted text-muted-foreground"
}

export const getPriorityBadge = (p: TicketPriority) => {
  const map: Record<TicketPriority, string> = {
    "P1": "bg-destructive text-destructive-foreground",
    "P2": "bg-warning text-warning-foreground",
    "P3": "bg-success text-success-foreground",
  }
  return map[p]
}

export const getPriorityLabel = (p: TicketPriority) => {
  const map: Record<TicketPriority, string> = {
    "P1": "عاجل",
    "P2": "متوسط",
    "P3": "عادي",
  }
  return map[p]
}

export const formatDate = (d: string) => {
  if (!d) return "—"
  return new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" })
}

export const formatDateTime = (d: string) => {
  if (!d) return "—"
  return new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

export const formatCurrencySAR = (v: number) => v.toLocaleString("ar-SA") + " ريال"
