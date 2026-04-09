// بيانات تجريبية موسّعة لإدارة الأصول الثابتة

export interface AssetCategory {
  id: string
  name: string
  parent: string | null
  code: string
  depreciationMethod: string
  usefulLife: number
  count: number
}

export type AcquisitionPriority = "عاجل" | "عالي" | "متوسط" | "منخفض"

export interface RFQVendorQuote {
  vendorName: string
  unitPrice: number
  quantity: number
  totalPrice: number
  deliveryDays: number
  warranty: string
  rating: number // 1-5
  notes: string
  selected?: boolean
}

export interface AuditEntry {
  action: string
  by: string
  date: string
  details: string
}

export interface AcquisitionRequest {
  id: string
  assetDescription: string
  category: string
  costCenter: string
  estimatedCost: number
  quantity: number
  justification: string
  requestedBy: string
  requestDate: string
  priority: AcquisitionPriority
  status: "مسودة" | "بانتظار الموافقة" | "معتمد" | "مرفوض" | "أمر شراء" | "مستلم"
  approvals: { role: string; name: string; date: string; status: string }[]
  poNumber?: string
  supplier?: string
  rfqQuotes: RFQVendorQuote[]
  poDetails?: {
    poDate: string
    deliveryDate: string
    paymentTerms: string
    totalValue: number
  }
  auditTrail: AuditEntry[]
  attachments?: string[]
}

export interface InspectionChecklistItem {
  item: string
  result: "مطابق" | "غير مطابق" | "غير قابل للفحص"
  notes: string
}

export interface ThreeWayMatchLine {
  item: string
  poQty: number
  poPrice: number
  grnQty: number
  invoiceQty: number
  invoicePrice: number
  variance: number
  matched: boolean
}

export interface ReceivingRecord {
  id: string
  poNumber: string
  assetDescription: string
  supplier: string
  category: string
  receivedDate: string
  inspectedBy: string
  receivedBy: string
  condition: "مطابق" | "مطابق جزئياً" | "غير مطابق"
  status: "قيد الفحص" | "مقبول" | "مرفوض" | "مُفعّل"
  assetCode?: string
  capitalizationDate?: string
  notes: string
  quantity: number
  poValue: number
  invoiceNumber?: string
  invoiceValue?: number
  invoiceDate?: string
  deliveryNoteNumber?: string
  serialNumbers?: string[]
  inspectionChecklist: InspectionChecklistItem[]
  threeWayMatch: ThreeWayMatchLine[]
  matchStatus: "مطابق" | "فرق بسيط" | "فرق جوهري" | "غير مكتمل"
  capitalizationDetails?: {
    assetCode: string
    costCenter: string
    location: string
    depreciationMethod: string
    usefulLife: number
    salvageValue: number
    activatedBy: string
    activatedDate: string
  }
  attachments: string[]
  auditTrail: AuditEntry[]
}

export interface InventoryCampaign {
  id: string
  name: string
  scope: string
  startDate: string
  endDate: string
  assignedTo: string[]
  status: "مخططة" | "قيد التنفيذ" | "مكتملة" | "ملغاة" | "معلقة"
  totalAssets: number
  scanned: number
  matched: number
  moved: number
  missing: number
  unidentified: number
}

export type MovementType = "نقل موقع" | "تغيير عهدة" | "إعادة تصنيف" | "تحسين (CapEx)" | "تجزئة" | "دمج"
export type MovementStatus = "معلق" | "معتمد" | "مرفوض" | "منفذ"

export interface MovementEditRecord {
  date: string
  editedBy: string
  changes: { field: string; oldValue: string; newValue: string }[]
}

export interface AssetMovement {
  id: string
  assetId: string
  assetName: string
  type: MovementType
  fromValue: string
  toValue: string
  requestedBy: string
  requestDate: string
  approvedBy: string
  executedBy?: string
  executedDate?: string
  status: MovementStatus
  priority: "عاجل" | "عالي" | "عادي"
  notes: string
  reason: string
  attachments?: { name: string; url: string; type: string; size: number; uploadedAt: string }[]
  approvalHistory?: { role: string; name: string; date: string; action: string; comment: string }[]
  editHistory?: MovementEditRecord[]
}

export type WarrantyType = "ضمان مصنع" | "عقد صيانة" | "SLA"
export type WarrantyStatus = "ساري" | "منتهي" | "قريب الانتهاء" | "ملغى"

export interface WarrantyContract {
  id: string
  assetId: string
  assetName: string
  type: WarrantyType
  provider: string
  startDate: string
  endDate: string
  coverage: string
  cost: number
  status: WarrantyStatus
  contactInfo: string
  contractNumber?: string
  renewalDate?: string
  autoRenew?: boolean
  slaResponseTime?: string
  slaResolutionTime?: string
  notes?: string
  attachments?: { name: string; url: string; type: string; size: number; uploadedAt: string }[]
  renewalHistory?: { date: string; action: string; by: string; notes: string }[]
}

// شجرة التصنيف
export const assetTaxonomy: AssetCategory[] = [
  { id: "CAT-01", name: "أجهزة إلكترونية", parent: null, code: "ELC", depreciationMethod: "قسط ثابت", usefulLife: 5, count: 5 },
  { id: "CAT-01-01", name: "أجهزة كمبيوتر", parent: "CAT-01", code: "ELC-PC", depreciationMethod: "قسط ثابت", usefulLife: 5, count: 2 },
  { id: "CAT-01-02", name: "طابعات", parent: "CAT-01", code: "ELC-PRT", depreciationMethod: "قسط ثابت", usefulLife: 5, count: 1 },
  { id: "CAT-01-03", name: "شاشات", parent: "CAT-01", code: "ELC-MON", depreciationMethod: "قسط ثابت", usefulLife: 5, count: 1 },
  { id: "CAT-01-04", name: "خوادم", parent: "CAT-01", code: "ELC-SRV", depreciationMethod: "قسط ثابت", usefulLife: 5, count: 1 },
  { id: "CAT-01-05", name: "ماسحات ضوئية", parent: "CAT-01", code: "ELC-SCN", depreciationMethod: "قسط ثابت", usefulLife: 5, count: 1 },
  { id: "CAT-02", name: "أثاث مكتبي", parent: null, code: "FRN", depreciationMethod: "قسط ثابت", usefulLife: 10, count: 2 },
  { id: "CAT-02-01", name: "مكاتب", parent: "CAT-02", code: "FRN-DSK", depreciationMethod: "قسط ثابت", usefulLife: 10, count: 1 },
  { id: "CAT-02-02", name: "كراسي", parent: "CAT-02", code: "FRN-CHR", depreciationMethod: "قسط ثابت", usefulLife: 10, count: 1 },
  { id: "CAT-03", name: "مركبات", parent: null, code: "VHC", depreciationMethod: "قسط متناقص", usefulLife: 5, count: 1 },
  { id: "CAT-03-01", name: "سيارات", parent: "CAT-03", code: "VHC-CAR", depreciationMethod: "قسط متناقص", usefulLife: 5, count: 1 },
  { id: "CAT-04", name: "معدات وأدوات", parent: null, code: "EQP", depreciationMethod: "قسط ثابت", usefulLife: 10, count: 1 },
  { id: "CAT-04-01", name: "تكييف", parent: "CAT-04", code: "EQP-AC", depreciationMethod: "قسط ثابت", usefulLife: 10, count: 1 },
  { id: "CAT-04-02", name: "أنظمة أمنية (CCTV)", parent: "CAT-04", code: "EQP-SEC", depreciationMethod: "قسط ثابت", usefulLife: 7, count: 0 },
  { id: "CAT-05", name: "مباني ومرافق", parent: null, code: "BLD", depreciationMethod: "قسط ثابت", usefulLife: 30, count: 0 },
  { id: "CAT-06", name: "أصول قيد التنفيذ (CIP)", parent: null, code: "CIP", depreciationMethod: "—", usefulLife: 0, count: 0 },
]

export const getPriorityColor = (p: string) => {
  switch (p) {
    case "عاجل": return "bg-destructive text-destructive-foreground"
    case "عالي": return "bg-warning text-warning-foreground"
    case "متوسط": return "bg-info text-info-foreground"
    case "منخفض": return "bg-muted text-muted-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

// طلبات الاقتناء
export const mockAcquisitions: AcquisitionRequest[] = [
  {
    id: "PR-2025-001",
    assetDescription: "أجهزة لابتوب للموظفين الجدد",
    category: "أجهزة إلكترونية",
    costCenter: "CC-IT-001",
    estimatedCost: 25000,
    quantity: 5,
    justification: "تعيين 5 موظفين جدد في قسم التقنية يحتاجون أجهزة عمل",
    requestedBy: "أحمد محمد علي",
    requestDate: "2025-02-15",
    priority: "عالي",
    status: "بانتظار الموافقة",
    approvals: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-02-16", status: "معتمد" },
      { role: "المالية", name: "نورة السعيد", date: "", status: "بانتظار" },
      { role: "المشتريات", name: "", date: "", status: "بانتظار" },
    ],
    rfqQuotes: [],
    auditTrail: [
      { action: "إنشاء الطلب", by: "أحمد محمد علي", date: "2025-02-15 09:30", details: "تم إنشاء طلب اقتناء جديد" },
      { action: "اعتماد مدير القسم", by: "خالد إبراهيم", date: "2025-02-16 11:00", details: "تمت الموافقة على الطلب" },
    ]
  },
  {
    id: "PR-2025-002",
    assetDescription: "نظام كاميرات مراقبة CCTV للمبنى الجديد",
    category: "معدات وأدوات",
    costCenter: "CC-SEC-001",
    estimatedCost: 45000,
    quantity: 1,
    justification: "تأمين المبنى الجديد بنظام مراقبة متكامل وفق متطلبات الأمن",
    requestedBy: "محمد العتيبي",
    requestDate: "2025-02-10",
    priority: "عاجل",
    status: "معتمد",
    approvals: [
      { role: "مدير القسم", name: "عبدالله القحطاني", date: "2025-02-11", status: "معتمد" },
      { role: "المالية", name: "نورة السعيد", date: "2025-02-12", status: "معتمد" },
      { role: "المشتريات", name: "سارة عبد الله", date: "2025-02-13", status: "معتمد" },
    ],
    poNumber: "PO-2025-015",
    supplier: "شركة الأمن والسلامة",
    rfqQuotes: [
      { vendorName: "شركة الأمن والسلامة", unitPrice: 42000, quantity: 1, totalPrice: 42000, deliveryDays: 14, warranty: "3 سنوات", rating: 5, notes: "المورد المعتمد سابقاً", selected: true },
      { vendorName: "شركة الحماية الذكية", unitPrice: 48000, quantity: 1, totalPrice: 48000, deliveryDays: 21, warranty: "2 سنتان", rating: 3, notes: "سعر أعلى ومدة توريد أطول" },
      { vendorName: "مؤسسة التقنية الأمنية", unitPrice: 39000, quantity: 1, totalPrice: 39000, deliveryDays: 30, warranty: "سنة واحدة", rating: 2, notes: "ضمان قصير ومدة توريد طويلة" },
    ],
    poDetails: { poDate: "2025-02-14", deliveryDate: "2025-02-28", paymentTerms: "30 يوم من الاستلام", totalValue: 42000 },
    auditTrail: [
      { action: "إنشاء الطلب", by: "محمد العتيبي", date: "2025-02-10 08:00", details: "تم إنشاء طلب اقتناء" },
      { action: "اعتماد مدير القسم", by: "عبدالله القحطاني", date: "2025-02-11 10:00", details: "موافقة" },
      { action: "اعتماد المالية", by: "نورة السعيد", date: "2025-02-12 14:00", details: "موافقة - الميزانية متوفرة" },
      { action: "اعتماد المشتريات", by: "سارة عبد الله", date: "2025-02-13 09:30", details: "موافقة - تم إصدار RFQ" },
      { action: "إصدار أمر شراء", by: "سارة عبد الله", date: "2025-02-14 11:00", details: "PO-2025-015 بقيمة 42,000 ر.س" },
    ]
  },
  {
    id: "PR-2025-003",
    assetDescription: "أثاث مكتبي لقاعة التدريب الجديدة",
    category: "أثاث مكتبي",
    costCenter: "CC-HR-002",
    estimatedCost: 18000,
    quantity: 26,
    justification: "تجهيز قاعة التدريب بأثاث مناسب (6 طاولات + 20 كرسي)",
    requestedBy: "فاطمة الزهراني",
    requestDate: "2025-01-25",
    priority: "متوسط",
    status: "أمر شراء",
    approvals: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-01-26", status: "معتمد" },
      { role: "المالية", name: "نورة السعيد", date: "2025-01-27", status: "معتمد" },
      { role: "المشتريات", name: "سارة عبد الله", date: "2025-01-28", status: "معتمد" },
    ],
    poNumber: "PO-2025-010",
    supplier: "شركة الأثاث الحديث",
    rfqQuotes: [
      { vendorName: "شركة الأثاث الحديث", unitPrice: 680, quantity: 26, totalPrice: 17680, deliveryDays: 10, warranty: "5 سنوات", rating: 4, notes: "جودة عالية وتوريد سريع", selected: true },
      { vendorName: "مفروشات الخليج", unitPrice: 720, quantity: 26, totalPrice: 18720, deliveryDays: 7, warranty: "3 سنوات", rating: 4, notes: "توريد أسرع لكن سعر أعلى" },
    ],
    poDetails: { poDate: "2025-01-29", deliveryDate: "2025-02-08", paymentTerms: "50% مقدم و50% عند الاستلام", totalValue: 17680 },
    auditTrail: [
      { action: "إنشاء الطلب", by: "فاطمة الزهراني", date: "2025-01-25 10:00", details: "طلب تجهيز قاعة تدريب" },
      { action: "اعتماد كامل", by: "النظام", date: "2025-01-28 16:00", details: "تمت جميع الموافقات" },
      { action: "إصدار أمر شراء", by: "سارة عبد الله", date: "2025-01-29 09:00", details: "PO-2025-010" },
    ]
  },
  {
    id: "PR-2025-004",
    assetDescription: "سيارة نقل للخدمات اللوجستية",
    category: "مركبات",
    costCenter: "CC-ADM-001",
    estimatedCost: 120000,
    quantity: 1,
    justification: "الحاجة لسيارة نقل إضافية لدعم عمليات النقل المتزايدة",
    requestedBy: "محمد العتيبي",
    requestDate: "2025-02-20",
    priority: "منخفض",
    status: "مسودة",
    approvals: [],
    rfqQuotes: [],
    auditTrail: [
      { action: "إنشاء مسودة", by: "محمد العتيبي", date: "2025-02-20 14:00", details: "تم حفظ الطلب كمسودة" },
    ]
  },
  {
    id: "PR-2025-005",
    assetDescription: "طابعات متعددة الوظائف للأقسام",
    category: "أجهزة إلكترونية",
    costCenter: "CC-IT-001",
    estimatedCost: 12000,
    quantity: 3,
    justification: "استبدال طابعات قديمة متعطلة في 3 أقسام",
    requestedBy: "أحمد محمد علي",
    requestDate: "2025-02-22",
    priority: "متوسط",
    status: "مرفوض",
    approvals: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-02-23", status: "معتمد" },
      { role: "المالية", name: "نورة السعيد", date: "2025-02-24", status: "مرفوض" },
    ],
    rfqQuotes: [],
    auditTrail: [
      { action: "إنشاء الطلب", by: "أحمد محمد علي", date: "2025-02-22 08:30", details: "طلب استبدال طابعات" },
      { action: "رفض المالية", by: "نورة السعيد", date: "2025-02-24 15:00", details: "الميزانية غير كافية - يُرجى إعادة التقديم في الربع القادم" },
    ]
  },
  {
    id: "PR-2025-006",
    assetDescription: "خادم تخزين بيانات للنسخ الاحتياطي",
    category: "أجهزة إلكترونية",
    costCenter: "CC-IT-001",
    estimatedCost: 85000,
    quantity: 1,
    justification: "توسعة مركز البيانات - النسخ الاحتياطي يتجاوز السعة الحالية",
    requestedBy: "أحمد محمد علي",
    requestDate: "2025-01-10",
    priority: "عاجل",
    status: "مستلم",
    approvals: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-01-11", status: "معتمد" },
      { role: "المالية", name: "نورة السعيد", date: "2025-01-12", status: "معتمد" },
      { role: "المشتريات", name: "سارة عبد الله", date: "2025-01-13", status: "معتمد" },
    ],
    poNumber: "PO-2025-003",
    supplier: "شركة التقنية المتحدة",
    rfqQuotes: [
      { vendorName: "شركة التقنية المتحدة", unitPrice: 82000, quantity: 1, totalPrice: 82000, deliveryDays: 14, warranty: "5 سنوات", rating: 5, notes: "مورد معتمد مع دعم فني محلي", selected: true },
      { vendorName: "الشركة العربية للتقنية", unitPrice: 88000, quantity: 1, totalPrice: 88000, deliveryDays: 21, warranty: "3 سنوات", rating: 3, notes: "" },
    ],
    poDetails: { poDate: "2025-01-14", deliveryDate: "2025-01-28", paymentTerms: "30 يوم", totalValue: 82000 },
    auditTrail: [
      { action: "إنشاء الطلب", by: "أحمد محمد علي", date: "2025-01-10 09:00", details: "طلب اقتناء خادم تخزين" },
      { action: "اعتماد كامل", by: "النظام", date: "2025-01-13 16:00", details: "تم اعتماد الطلب" },
      { action: "إصدار أمر شراء", by: "سارة عبد الله", date: "2025-01-14 10:00", details: "PO-2025-003" },
      { action: "استلام", by: "أحمد محمد علي", date: "2025-01-29 11:00", details: "تم الاستلام والفحص - مطابق للمواصفات" },
    ]
  },
]

// سجلات الاستلام
export const mockReceivings: ReceivingRecord[] = [
  {
    id: "RCV-001",
    poNumber: "PO-2025-010",
    assetDescription: "أثاث مكتبي لقاعة التدريب (طاولات ×6، كراسي ×20)",
    supplier: "شركة الأثاث الحديث",
    category: "أثاث مكتبي",
    receivedDate: "2025-02-20",
    inspectedBy: "مريم الحربي",
    receivedBy: "عبدالرحمن السالم",
    condition: "مطابق",
    status: "مُفعّل",
    assetCode: "AST-020",
    capitalizationDate: "2025-02-22",
    notes: "جميع القطع مطابقة للمواصفات",
    quantity: 26,
    poValue: 17680,
    invoiceNumber: "INV-2025-0087",
    invoiceValue: 17680,
    invoiceDate: "2025-02-19",
    deliveryNoteNumber: "DN-2025-041",
    serialNumbers: [],
    inspectionChecklist: [
      { item: "الكمية مطابقة لأمر الشراء", result: "مطابق", notes: "" },
      { item: "المواصفات الفنية مطابقة", result: "مطابق", notes: "" },
      { item: "الحالة الخارجية سليمة", result: "مطابق", notes: "" },
      { item: "التغليف والنقل آمن", result: "مطابق", notes: "" },
      { item: "المستندات والشهادات مرفقة", result: "مطابق", notes: "شهادة الضمان مرفقة" },
    ],
    threeWayMatch: [
      { item: "طاولات تدريب", poQty: 6, poPrice: 980, grnQty: 6, invoiceQty: 6, invoicePrice: 980, variance: 0, matched: true },
      { item: "كراسي مكتبية", poQty: 20, poPrice: 590, grnQty: 20, invoiceQty: 20, invoicePrice: 590, variance: 0, matched: true },
    ],
    matchStatus: "مطابق",
    capitalizationDetails: {
      assetCode: "AST-020",
      costCenter: "CC-HR-002",
      location: "قاعة التدريب - الطابق الثاني",
      depreciationMethod: "قسط ثابت",
      usefulLife: 10,
      salvageValue: 1768,
      activatedBy: "نورة السعيد",
      activatedDate: "2025-02-22",
    },
    attachments: ["محضر_استلام_RCV001.pdf", "صور_الأثاث.zip"],
    auditTrail: [
      { action: "إنشاء محضر استلام", by: "عبدالرحمن السالم", date: "2025-02-20 09:30", details: "تم إنشاء محضر استلام للأثاث" },
      { action: "إتمام الفحص", by: "مريم الحربي", date: "2025-02-20 14:00", details: "الفحص مطابق للمواصفات" },
      { action: "مطابقة ثلاثية", by: "النظام", date: "2025-02-21 10:00", details: "PO ↔ GRN ↔ Invoice — مطابق 100%" },
      { action: "تفعيل الأصل", by: "نورة السعيد", date: "2025-02-22 11:30", details: "تم الرسملة بكود AST-020" },
    ],
  },
  {
    id: "RCV-002",
    poNumber: "PO-2025-015",
    assetDescription: "نظام كاميرات مراقبة CCTV (16 كاميرا + NVR)",
    supplier: "شركة الأمن والسلامة",
    category: "معدات وأدوات",
    receivedDate: "2025-02-25",
    inspectedBy: "أحمد محمد علي",
    receivedBy: "محمد العتيبي",
    condition: "مطابق جزئياً",
    status: "قيد الفحص",
    notes: "كاميرا واحدة بها خدش بسيط - بانتظار رأي المورد",
    quantity: 1,
    poValue: 42000,
    invoiceNumber: "INV-2025-0102",
    invoiceValue: 42000,
    invoiceDate: "2025-02-24",
    deliveryNoteNumber: "DN-2025-055",
    serialNumbers: ["CAM-SN-001", "CAM-SN-002", "NVR-SN-001"],
    inspectionChecklist: [
      { item: "الكمية مطابقة لأمر الشراء", result: "مطابق", notes: "16 كاميرا + 1 NVR" },
      { item: "المواصفات الفنية مطابقة", result: "مطابق", notes: "" },
      { item: "الحالة الخارجية سليمة", result: "غير مطابق", notes: "كاميرا #7 بها خدش على العدسة الأمامية" },
      { item: "التغليف والنقل آمن", result: "مطابق", notes: "" },
      { item: "التشغيل التجريبي", result: "مطابق", notes: "جميع الكاميرات تعمل" },
      { item: "المستندات والشهادات مرفقة", result: "مطابق", notes: "" },
    ],
    threeWayMatch: [
      { item: "نظام CCTV متكامل", poQty: 1, poPrice: 42000, grnQty: 1, invoiceQty: 1, invoicePrice: 42000, variance: 0, matched: true },
    ],
    matchStatus: "مطابق",
    attachments: ["صور_الخدش.jpg"],
    auditTrail: [
      { action: "إنشاء محضر استلام", by: "محمد العتيبي", date: "2025-02-25 10:00", details: "استلام نظام CCTV" },
      { action: "ملاحظة فحص", by: "أحمد محمد علي", date: "2025-02-25 15:00", details: "خدش في كاميرا #7 - تم إبلاغ المورد" },
    ],
  },
  {
    id: "RCV-003",
    poNumber: "PO-2024-089",
    assetDescription: "خادم تخزين HPE ProLiant DL380",
    supplier: "شركة التقنية المتحدة",
    category: "أجهزة إلكترونية",
    receivedDate: "2025-01-15",
    inspectedBy: "أحمد محمد علي",
    receivedBy: "أحمد محمد علي",
    condition: "مطابق",
    status: "مُفعّل",
    assetCode: "AST-019",
    capitalizationDate: "2025-01-18",
    notes: "تم التثبيت في غرفة الخوادم",
    quantity: 1,
    poValue: 82000,
    invoiceNumber: "INV-2025-0015",
    invoiceValue: 82000,
    invoiceDate: "2025-01-14",
    deliveryNoteNumber: "DN-2025-008",
    serialNumbers: ["HPE-SN-DL380-2025-001"],
    inspectionChecklist: [
      { item: "الكمية مطابقة لأمر الشراء", result: "مطابق", notes: "" },
      { item: "المواصفات الفنية مطابقة", result: "مطابق", notes: "RAM 128GB, Storage 8TB" },
      { item: "الحالة الخارجية سليمة", result: "مطابق", notes: "" },
      { item: "التشغيل التجريبي", result: "مطابق", notes: "POST OK, iLO configured" },
      { item: "المستندات والشهادات مرفقة", result: "مطابق", notes: "ضمان 5 سنوات" },
    ],
    threeWayMatch: [
      { item: "خادم HPE DL380", poQty: 1, poPrice: 82000, grnQty: 1, invoiceQty: 1, invoicePrice: 82000, variance: 0, matched: true },
    ],
    matchStatus: "مطابق",
    capitalizationDetails: {
      assetCode: "AST-019",
      costCenter: "CC-IT-001",
      location: "غرفة الخوادم - الطابق الأرضي",
      depreciationMethod: "قسط ثابت",
      usefulLife: 5,
      salvageValue: 8200,
      activatedBy: "أحمد محمد علي",
      activatedDate: "2025-01-18",
    },
    attachments: ["محضر_فحص_فني.pdf", "شهادة_ضمان_HPE.pdf"],
    auditTrail: [
      { action: "إنشاء محضر استلام", by: "أحمد محمد علي", date: "2025-01-15 09:00", details: "استلام خادم HPE" },
      { action: "إتمام الفحص الفني", by: "أحمد محمد علي", date: "2025-01-16 14:00", details: "فحص كامل — مطابق" },
      { action: "مطابقة ثلاثية", by: "النظام", date: "2025-01-17 08:00", details: "مطابقة 100%" },
      { action: "تفعيل الأصل", by: "أحمد محمد علي", date: "2025-01-18 10:00", details: "رسملة بكود AST-019" },
    ],
  },
]

// حملات الجرد
export const mockInventoryCampaigns: InventoryCampaign[] = [
  {
    id: "INV-C-001",
    name: "الجرد السنوي 2025",
    scope: "جميع المواقع والفئات",
    startDate: "2025-03-01",
    endDate: "2025-03-15",
    assignedTo: ["لجنة الجرد - فريق أ", "لجنة الجرد - فريق ب"],
    status: "مخططة",
    totalAssets: 10,
    scanned: 0,
    matched: 0,
    moved: 0,
    missing: 0,
    unidentified: 0,
  },
  {
    id: "INV-C-002",
    name: "جرد أجهزة تقنية المعلومات Q4-2024",
    scope: "أجهزة إلكترونية - جميع المواقع",
    startDate: "2024-12-01",
    endDate: "2024-12-10",
    assignedTo: ["فريق تقنية المعلومات"],
    status: "مكتملة",
    totalAssets: 6,
    scanned: 6,
    matched: 5,
    moved: 1,
    missing: 0,
    unidentified: 0,
  },
  {
    id: "INV-C-003",
    name: "جرد أثاث الطابق الأول",
    scope: "أثاث مكتبي - الطابق الأول",
    startDate: "2025-01-15",
    endDate: "2025-01-20",
    assignedTo: ["لجنة الجرد - فريق أ"],
    status: "مكتملة",
    totalAssets: 2,
    scanned: 2,
    matched: 2,
    moved: 0,
    missing: 0,
    unidentified: 0,
  },
]

// سجل الحركات
export const mockMovements: AssetMovement[] = [
  {
    id: "MOV-001", assetId: "AST-001", assetName: "كمبيوتر مكتبي Dell OptiPlex 7090",
    type: "نقل موقع", fromValue: "مكتب 101 - الطابق الأول", toValue: "مكتب 205 - الطابق الثاني",
    requestedBy: "أحمد محمد علي", requestDate: "2025-02-10", approvedBy: "خالد إبراهيم",
    executedBy: "فني الدعم", executedDate: "2025-02-12",
    status: "منفذ", priority: "عادي", reason: "إعادة ترتيب المكاتب", notes: "نقل بسبب إعادة ترتيب المكاتب",
    approvalHistory: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-02-11", action: "اعتماد", comment: "موافق" },
    ],
  },
  {
    id: "MOV-002", assetId: "AST-007", assetName: "لابتوب Lenovo ThinkPad X1 Carbon",
    type: "تغيير عهدة", fromValue: "نورة السعيد", toValue: "فيصل الدوسري",
    requestedBy: "نورة السعيد", requestDate: "2025-02-18", approvedBy: "",
    status: "معلق", priority: "عالي", reason: "انتقال الموظفة لقسم آخر", notes: "انتقال الموظفة لقسم آخر",
  },
  {
    id: "MOV-003", assetId: "AST-006", assetName: "مكيف سبليت LG 24000 وحدة",
    type: "تحسين (CapEx)", fromValue: "القيمة الأصلية: 4,500 ريال", toValue: "قيمة التحسين: 1,200 ريال (استبدال ضاغط)",
    requestedBy: "إدارة المبنى", requestDate: "2025-01-20", approvedBy: "عبدالله القحطاني",
    executedBy: "إدارة الصيانة", executedDate: "2025-01-25",
    status: "منفذ", priority: "عاجل", reason: "رسملة تحسين - استبدال ضاغط أعلى كفاءة", notes: "رسملة تحسين - استبدال ضاغط أعلى كفاءة",
    approvalHistory: [
      { role: "مدير الصيانة", name: "عبدالله القحطاني", date: "2025-01-21", action: "اعتماد", comment: "التحسين ضروري" },
      { role: "المدير المالي", name: "سارة المالكي", date: "2025-01-22", action: "اعتماد", comment: "مطابق للميزانية" },
    ],
  },
  {
    id: "MOV-004", assetId: "AST-005", assetName: "سيارة تويوتا كامري 2023",
    type: "إعادة تصنيف", fromValue: "مركبات → سيارات خدمة", toValue: "مركبات → سيارات إدارية",
    requestedBy: "محمد العتيبي", requestDate: "2025-02-05", approvedBy: "المدير العام",
    status: "معتمد", priority: "عادي", reason: "تغيير تصنيف السيارة من خدمة إلى إدارية", notes: "تغيير تصنيف السيارة من خدمة إلى إدارية",
    approvalHistory: [
      { role: "المدير العام", name: "المدير العام", date: "2025-02-06", action: "اعتماد", comment: "موافق" },
    ],
  },
  {
    id: "MOV-005", assetId: "AST-003", assetName: "مكتب تنفيذي خشبي فاخر",
    type: "تجزئة", fromValue: "مكتب تنفيذي كامل (طاولة + أدراج + ملحقات)", toValue: "3 وحدات منفصلة: طاولة، أدراج، وحدة ملحقات",
    requestedBy: "سارة المالكي", requestDate: "2025-03-01", approvedBy: "",
    status: "معلق", priority: "عادي", reason: "إعادة توزيع مكونات المكتب على عدة مواقع", notes: "تجزئة لتوزيع المكونات",
  },
  {
    id: "MOV-006", assetId: "AST-002", assetName: "طابعة HP LaserJet Pro M428",
    type: "نقل موقع", fromValue: "غرفة الطابعات - الطابق الأول", toValue: "غرفة الطابعات - الطابق الثالث",
    requestedBy: "فيصل الدوسري", requestDate: "2025-02-25", approvedBy: "خالد إبراهيم",
    status: "معتمد", priority: "عالي", reason: "توفير طابعة مشتركة للطابق الثالث", notes: "نقل لتغطية الطابق الثالث",
    approvalHistory: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-02-26", action: "اعتماد", comment: "الطابق الثالث بحاجة لطابعة" },
    ],
  },
  {
    id: "MOV-007", assetId: "AST-010", assetName: "خادم Dell PowerEdge R740",
    type: "تحسين (CapEx)", fromValue: "ذاكرة 64GB - تخزين 2TB", toValue: "ذاكرة 128GB - تخزين 4TB (ترقية)",
    requestedBy: "قسم تقنية المعلومات", requestDate: "2025-03-02", approvedBy: "",
    status: "معلق", priority: "عاجل", reason: "ترقية الخادم لتلبية متطلبات الأداء المتزايدة", notes: "ترقية ذاكرة وتخزين",
  },
  {
    id: "MOV-008", assetId: "AST-004", assetName: "كرسي مكتبي دوار",
    type: "تغيير عهدة", fromValue: "خالد إبراهيم", toValue: "مستودع الأصول",
    requestedBy: "خالد إبراهيم", requestDate: "2025-01-15", approvedBy: "أحمد محمد علي",
    executedBy: "أحمد محمد علي", executedDate: "2025-01-16",
    status: "منفذ", priority: "عادي", reason: "استقالة الموظف وإرجاع العهدة", notes: "إرجاع عهدة",
    approvalHistory: [
      { role: "مدير الموارد البشرية", name: "أحمد محمد علي", date: "2025-01-15", action: "اعتماد", comment: "إخلاء طرف" },
    ],
  },
  {
    id: "MOV-009", assetId: "AST-008", assetName: "شاشة Samsung 27 بوصة 4K",
    type: "دمج", fromValue: "شاشتان Samsung 27 بوصة (AST-008, AST-009)", toValue: "وحدة عرض مزدوجة متكاملة",
    requestedBy: "قسم التصميم", requestDate: "2025-02-20", approvedBy: "خالد إبراهيم",
    status: "معتمد", priority: "عادي", reason: "دمج الشاشتين في وحدة واحدة لمحطة التصميم", notes: "دمج لمحطة عمل التصميم",
    approvalHistory: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-02-21", action: "اعتماد", comment: "يحسن الإنتاجية" },
    ],
  },
  {
    id: "MOV-010", assetId: "AST-011", assetName: "ماسح ضوئي Fujitsu fi-7160",
    type: "نقل موقع", fromValue: "مكتب الاستقبال", toValue: "قسم الأرشيف",
    requestedBy: "منى الحربي", requestDate: "2025-01-28", approvedBy: "خالد إبراهيم",
    executedBy: "فني الدعم", executedDate: "2025-01-30",
    status: "منفذ", priority: "عادي", reason: "الأرشيف بحاجة أكبر للماسح", notes: "نقل للأرشيف",
    approvalHistory: [
      { role: "مدير القسم", name: "خالد إبراهيم", date: "2025-01-29", action: "اعتماد", comment: "مناسب" },
    ],
  },
  {
    id: "MOV-011", assetId: "AST-001", assetName: "كمبيوتر مكتبي Dell OptiPlex 7090",
    type: "إعادة تصنيف", fromValue: "أجهزة إلكترونية → أجهزة كمبيوتر", toValue: "أجهزة إلكترونية → محطات عمل",
    requestedBy: "قسم تقنية المعلومات", requestDate: "2025-03-03", approvedBy: "",
    status: "مرفوض", priority: "عادي", reason: "تحديث التصنيف ليعكس الاستخدام الفعلي", notes: "مرفوض - التصنيف الحالي كافٍ",
    approvalHistory: [
      { role: "مدير الأصول", name: "سارة المالكي", date: "2025-03-04", action: "رفض", comment: "التصنيف الحالي صحيح ومناسب" },
    ],
  },
]

// العقود والضمان
export const mockWarranties: WarrantyContract[] = [
  {
    id: "WRN-001",
    assetId: "AST-001",
    assetName: "كمبيوتر مكتبي Dell OptiPlex 7090",
    type: "ضمان مصنع",
    provider: "Dell",
    startDate: "2023-01-15",
    endDate: "2026-01-15",
    coverage: "شامل - قطع غيار وعمالة",
    cost: 0,
    status: "ساري",
    contactInfo: "1-800-DELL | support@dell.com",
    contractNumber: "DL-2023-78451",
    autoRenew: false,
    notes: "يشمل الاستبدال الفوري في حالة العطل الكامل",
    renewalHistory: [],
  },
  {
    id: "WRN-002",
    assetId: "AST-005",
    assetName: "سيارة تويوتا كامري 2023",
    type: "ضمان مصنع",
    provider: "عبداللطيف جميل - تويوتا",
    startDate: "2023-02-01",
    endDate: "2026-02-01",
    coverage: "ضمان شامل 3 سنوات أو 100,000 كم",
    cost: 0,
    status: "ساري",
    contactInfo: "920-000-123",
    contractNumber: "TOY-2023-9920",
    autoRenew: false,
    notes: "الضمان لا يشمل أعمال الصيانة الدورية",
    renewalHistory: [],
  },
  {
    id: "WRN-003",
    assetId: "AST-010",
    assetName: "خادم Dell PowerEdge R740",
    type: "عقد صيانة",
    provider: "Dell ProSupport",
    startDate: "2023-09-01",
    endDate: "2025-09-01",
    coverage: "دعم 24/7 مع وقت استجابة 4 ساعات",
    cost: 8500,
    status: "قريب الانتهاء",
    contactInfo: "prosupport@dell.com | 1-800-DELL",
    contractNumber: "PS-2023-44201",
    renewalDate: "2025-08-01",
    autoRenew: true,
    slaResponseTime: "4 ساعات",
    slaResolutionTime: "24 ساعة",
    notes: "يشمل قطع الغيار والعمالة على مدار الساعة",
    renewalHistory: [
      { date: "2023-09-01", action: "إنشاء", by: "إدارة تقنية المعلومات", notes: "عقد جديد لمدة سنتين" },
    ],
  },
  {
    id: "WRN-004",
    assetId: "AST-006",
    assetName: "مكيف سبليت LG 24000 وحدة",
    type: "عقد صيانة",
    provider: "شركة التبريد الحديث",
    startDate: "2024-01-01",
    endDate: "2024-12-31",
    coverage: "صيانة دورية كل 6 أشهر + طوارئ",
    cost: 2400,
    status: "منتهي",
    contactInfo: "050-1234567",
    contractNumber: "CLG-2024-110",
    autoRenew: false,
    renewalHistory: [
      { date: "2024-01-01", action: "إنشاء", by: "إدارة المرافق", notes: "عقد سنوي" },
      { date: "2024-12-31", action: "انتهاء", by: "النظام", notes: "انتهت صلاحية العقد بدون تجديد" },
    ],
  },
  {
    id: "WRN-005",
    assetId: "AST-002",
    assetName: "طابعة HP LaserJet Pro M428",
    type: "ضمان مصنع",
    provider: "HP",
    startDate: "2023-03-10",
    endDate: "2025-03-10",
    coverage: "ضمان محدود - عيوب التصنيع",
    cost: 0,
    status: "قريب الانتهاء",
    contactInfo: "hp.com/support",
    contractNumber: "HP-2023-55120",
    autoRenew: false,
    renewalHistory: [],
  },
  {
    id: "WRN-006",
    assetId: "AST-003",
    assetName: "شاشة Samsung 27 بوصة",
    type: "SLA",
    provider: "الشركة المتحدة للتقنية",
    startDate: "2024-06-01",
    endDate: "2025-06-01",
    coverage: "دعم فني عن بعد + استبدال خلال 48 ساعة",
    cost: 3200,
    status: "ساري",
    contactInfo: "support@united-tech.sa | 920-111-222",
    contractNumber: "SLA-2024-0078",
    slaResponseTime: "2 ساعات",
    slaResolutionTime: "48 ساعة",
    autoRenew: true,
    renewalDate: "2025-05-01",
    notes: "يشمل بديل مؤقت أثناء الإصلاح",
    renewalHistory: [
      { date: "2024-06-01", action: "إنشاء", by: "إدارة المشتريات", notes: "اتفاقية SLA جديدة" },
    ],
  },
  {
    id: "WRN-007",
    assetId: "AST-008",
    assetName: "نظام كاميرات المراقبة Hikvision",
    type: "عقد صيانة",
    provider: "مؤسسة الأمان التقني",
    startDate: "2024-03-01",
    endDate: "2026-03-01",
    coverage: "صيانة وقائية ربع سنوية + دعم طوارئ",
    cost: 12000,
    status: "ساري",
    contactInfo: "055-9876543 | security@alaman.sa",
    contractNumber: "SEC-2024-0034",
    slaResponseTime: "1 ساعة",
    slaResolutionTime: "4 ساعات",
    autoRenew: true,
    renewalDate: "2026-02-01",
    notes: "أولوية قصوى - يشمل الصيانة في العطل الرسمية",
    renewalHistory: [
      { date: "2024-03-01", action: "إنشاء", by: "إدارة الأمن", notes: "عقد لمدة سنتين" },
    ],
  },
]

// Helper colors
export const getAcquisitionStatusColor = (status: string) => {
  switch (status) {
    case "مسودة": return "bg-muted text-muted-foreground"
    case "بانتظار الموافقة": return "bg-warning text-warning-foreground"
    case "معتمد": return "bg-success text-success-foreground"
    case "مرفوض": return "bg-destructive text-destructive-foreground"
    case "أمر شراء": return "bg-info text-info-foreground"
    case "مستلم": return "bg-success text-success-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getReceivingStatusColor = (status: string) => {
  switch (status) {
    case "قيد الفحص": return "bg-warning text-warning-foreground"
    case "مقبول": return "bg-info text-info-foreground"
    case "مرفوض": return "bg-destructive text-destructive-foreground"
    case "مُفعّل": return "bg-success text-success-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getMovementStatusColor = (status: string) => {
  switch (status) {
    case "معلق": return "bg-warning text-warning-foreground"
    case "معتمد": return "bg-info text-info-foreground"
    case "مرفوض": return "bg-destructive text-destructive-foreground"
    case "منفذ": return "bg-success text-success-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getWarrantyStatusColor = (status: string) => {
  switch (status) {
    case "ساري": return "bg-success text-success-foreground"
    case "قريب الانتهاء": return "bg-warning text-warning-foreground"
    case "منتهي": return "bg-destructive text-destructive-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getCampaignStatusColor = (status: string) => {
  switch (status) {
    case "مخططة": return "bg-info text-info-foreground"
    case "قيد التنفيذ": return "bg-warning text-warning-foreground"
    case "مكتملة": return "bg-success text-success-foreground"
    case "ملغاة": return "bg-muted text-muted-foreground"
    case "معلقة": return "bg-orange-100 text-orange-700"
    default: return "bg-muted text-muted-foreground"
  }
}
