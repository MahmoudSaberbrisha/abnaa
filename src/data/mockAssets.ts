// بيانات تجريبية مشتركة لإدارة الأصول الثابتة

export interface AssetSubUnit {
  unitId: string // e.g. "AST-001/1"
  serialNumber: string
  barcode: string
  status: "نشط" | "صيانة" | "معطل" | "مستودع" | "مستبعد"
  condition: "ممتاز" | "جيد جداً" | "جيد" | "مقبول" | "يحتاج صيانة" | "تالف"
  location: string
  user: string
  notes: string
}

export interface Asset {
  id: string
  name: string
  category: string
  subCategory: string
  serialNumber: string
  barcode: string
  location: string
  department: string
  user: string
  purchaseDate: string
  purchaseValue: number
  currentValue: number
  salvageValue: number
  usefulLife: number // بالسنوات
  depreciationMethod: "straight-line" | "declining-balance" | "units-of-production"
  depreciationRate: number
  accumulatedDepreciation: number
  acquisitionType: "شراء" | "تبرع" | "تحويل" | "CIP"
  status: "نشط" | "صيانة" | "معطل" | "مستودع" | "مستبعد"
  condition: "ممتاز" | "جيد جداً" | "جيد" | "مقبول" | "يحتاج صيانة" | "تالف"
  lifecycleStage: "شراء" | "تشغيل" | "صيانة" | "إعادة تقييم" | "استبعاد"
  warrantyExpiry: string
  lastMaintenanceDate: string
  nextMaintenanceDate: string
  manufacturer: string
  model: string
  invoiceNumber: string
  supplier: string
  notes: string
  createdAt: string
  image?: string
  quantity?: number
  subUnits?: AssetSubUnit[]
  branch: string
  costCenter: string
}

export interface CustodyMovement {
  id: string
  type: "تسليم" | "استرجاع" | "نقل" | "صيانة" | "جرد"
  date: string
  fromEmployee?: string
  toEmployee?: string
  fromDepartment?: string
  toDepartment?: string
  fromLocation?: string
  toLocation?: string
  condition: "ممتاز" | "جيد" | "مقبول" | "تالف"
  handedBy: string
  notes?: string
  status: "مكتمل" | "معلق" | "مرفوض"
}

export const mockCustodyMovements: Record<string, CustodyMovement[]> = {
  "AST-001": [
    { id: "MOV-001", type: "تسليم", date: "2023-01-20", toEmployee: "أحمد محمد علي", toDepartment: "تقنية المعلومات", toLocation: "مكتب 101 - الطابق الأول", condition: "ممتاز", handedBy: "خالد العتيبي", notes: "تسليم أولي بعد الشراء", status: "مكتمل" },
    { id: "MOV-002", type: "صيانة", date: "2024-06-10", fromEmployee: "أحمد محمد علي", fromDepartment: "تقنية المعلومات", toLocation: "ورشة الصيانة", condition: "جيد", handedBy: "فهد السالم", notes: "صيانة دورية - تنظيف وتحديث", status: "مكتمل" },
    { id: "MOV-003", type: "استرجاع", date: "2024-06-12", toEmployee: "أحمد محمد علي", toDepartment: "تقنية المعلومات", toLocation: "مكتب 101 - الطابق الأول", condition: "ممتاز", handedBy: "فهد السالم", notes: "إعادة بعد الصيانة", status: "مكتمل" },
    { id: "MOV-004", type: "جرد", date: "2024-12-15", condition: "ممتاز", handedBy: "عبدالله المطيري", notes: "جرد سنوي — مطابق", status: "مكتمل" },
  ],
  "AST-002": [
    { id: "MOV-005", type: "تسليم", date: "2023-03-20", toEmployee: "سارة أحمد", toDepartment: "الموارد البشرية", toLocation: "مكتب 205 - الطابق الثاني", condition: "ممتاز", handedBy: "خالد العتيبي", status: "مكتمل" },
    { id: "MOV-006", type: "نقل", date: "2024-09-01", fromEmployee: "سارة أحمد", fromDepartment: "الموارد البشرية", toEmployee: "نورة العلي", toDepartment: "المالية", toLocation: "مكتب 302 - الطابق الثالث", condition: "جيد", handedBy: "خالد العتيبي", notes: "نقل بسبب انتقال الموظفة", status: "مكتمل" },
  ],
  "AST-003": [
    { id: "MOV-007", type: "تسليم", date: "2022-06-15", toEmployee: "محمد خالد", toDepartment: "الإدارة العامة", toLocation: "القاعة الرئيسية", condition: "ممتاز", handedBy: "عبدالرحمن السعيد", status: "مكتمل" },
    { id: "MOV-008", type: "صيانة", date: "2025-01-10", fromLocation: "القاعة الرئيسية", toLocation: "ورشة الصيانة", condition: "مقبول", handedBy: "فهد السالم", notes: "عطل في الشاشة", status: "مكتمل" },
  ],
  "AST-004": [
    { id: "MOV-009", type: "تسليم", date: "2024-02-01", toEmployee: "فاطمة عبدالله", toDepartment: "خدمات المستفيدين", toLocation: "مكتب الاستقبال", condition: "ممتاز", handedBy: "خالد العتيبي", status: "مكتمل" },
  ],
  "AST-005": [
    { id: "MOV-010", type: "تسليم", date: "2021-11-20", toEmployee: "عبدالرحمن السعيد", toDepartment: "الأمن والسلامة", toLocation: "غرفة المراقبة", condition: "ممتاز", handedBy: "خالد العتيبي", status: "مكتمل" },
    { id: "MOV-011", type: "جرد", date: "2023-12-20", condition: "جيد", handedBy: "عبدالله المطيري", notes: "جرد سنوي — مطابق", status: "مكتمل" },
    { id: "MOV-012", type: "نقل", date: "2024-05-10", fromEmployee: "عبدالرحمن السعيد", fromLocation: "غرفة المراقبة", toEmployee: "ماجد الحربي", toLocation: "غرفة المراقبة الجديدة", condition: "جيد", handedBy: "خالد العتيبي", notes: "نقل بسبب تغيير الموقع", status: "مكتمل" },
  ],
}

export type MaintenanceType = "وقائية" | "علاجية" | "تنبؤية"
export type MaintenanceStatus = "مجدولة" | "قيد التنفيذ" | "مكتملة" | "ملغاة" | "متأخرة"
export type MaintenancePriority = "حرجة" | "عالية" | "متوسطة" | "منخفضة"

export interface MaintenanceRecord {
  id: string
  assetId: string
  assetName: string
  type: MaintenanceType
  description: string
  status: MaintenanceStatus
  priority: MaintenancePriority
  scheduledDate: string
  completedDate?: string
  cost: number
  estimatedCost?: number
  technician: string
  notes: string
  rootCause?: string
  actionTaken?: string
  partsUsed?: { name: string; quantity: number; cost: number }[]
  downtime?: number // hours
  mttr?: number // hours (mean time to repair)
  requestedBy?: string
  approvedBy?: string
  attachments?: { name: string; url: string; type: string; size: number; uploadedAt: string }[]
  aiPrediction?: { riskScore: number; failureProbability: number; recommendedAction: string; estimatedTTF: number }
}

export interface DisposalRecord {
  id: string
  assetId: string
  assetName: string
  assetCategory?: string
  method: "بيع" | "إعدام" | "تبرع" | "إرجاع للمورد"
  reason: string
  requestDate: string
  requestedBy: string
  approvalDate: string
  disposalDate: string
  bookValue: number
  disposalValue: number
  gainLoss: number
  approvedBy: string
  status: "معلق" | "معتمد" | "مكتمل" | "مرفوض"
  priority: "عالية" | "متوسطة" | "منخفضة"
  buyerName?: string
  recipientOrg?: string
  notes?: string
  attachments?: { name: string; url: string; type: string; size: number; uploadedAt: string }[]
}

export const mockAssets: Asset[] = [
  {
    id: "AST-001",
    name: "كمبيوتر مكتبي Dell OptiPlex 7090",
    category: "أجهزة إلكترونية",
    subCategory: "أجهزة كمبيوتر",
    serialNumber: "DL001234567",
    barcode: "4901234567890",
    location: "مكتب 101 - الطابق الأول",
    department: "تقنية المعلومات",
    user: "أحمد محمد علي",
    purchaseDate: "2023-01-15",
    purchaseValue: 3500,
    currentValue: 2800,
    salvageValue: 350,
    usefulLife: 5,
    depreciationMethod: "straight-line",
    depreciationRate: 20,
    accumulatedDepreciation: 700,
    status: "نشط",
    condition: "ممتاز",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2026-01-15",
    lastMaintenanceDate: "2024-06-10",
    nextMaintenanceDate: "2025-06-10",
    manufacturer: "Dell",
    model: "OptiPlex 7090",
    invoiceNumber: "INV-2023-001",
    supplier: "شركة التقنية المتحدة",
    acquisitionType: "شراء",
    notes: "جهاز رئيسي لقسم تقنية المعلومات",
    createdAt: "2023-01-16",
    branch: "المقر الرئيسي",
    costCenter: "CC-IT-001",
    quantity: 3,
    subUnits: [
      {
        unitId: "AST-001/1",
        serialNumber: "DL001234567-A",
        barcode: "4901234567890-1",
        status: "نشط",
        condition: "ممتاز",
        location: "مكتب 101 - الطابق الأول",
        user: "أحمد محمد علي",
        notes: ""
      },
      {
        unitId: "AST-001/2",
        serialNumber: "DL001234567-B",
        barcode: "4901234567890-2",
        status: "نشط",
        condition: "جيد",
        location: "مكتب 102 - الطابق الأول",
        user: "سارة عبد الله",
        notes: ""
      },
      {
        unitId: "AST-001/3",
        serialNumber: "DL001234567-C",
        barcode: "4901234567890-3",
        status: "صيانة",
        condition: "يحتاج صيانة",
        location: "مكتب 103 - الطابق الأول",
        user: "خالد إبراهيم",
        notes: "بحاجة لاستبدال الذاكرة"
      }
    ]
  },
  {
    id: "AST-002",
    name: "طابعة HP LaserJet Pro M428",
    category: "أجهزة إلكترونية",
    subCategory: "طابعات",
    serialNumber: "HP002345678",
    barcode: "4901234567891",
    location: "مكتب 102 - الطابق الأول",
    department: "الشؤون الإدارية",
    user: "سارة عبد الله",
    purchaseDate: "2023-03-10",
    purchaseValue: 1200,
    currentValue: 960,
    salvageValue: 120,
    usefulLife: 5,
    depreciationMethod: "straight-line",
    depreciationRate: 20,
    accumulatedDepreciation: 240,
    status: "نشط",
    condition: "جيد",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2025-03-10",
    lastMaintenanceDate: "2024-09-15",
    nextMaintenanceDate: "2025-03-15",
    manufacturer: "HP",
    model: "LaserJet Pro M428",
    invoiceNumber: "INV-2023-015",
    supplier: "مكتبة جرير",
    acquisitionType: "شراء",
    notes: "",
    createdAt: "2023-03-11",
    branch: "المقر الرئيسي",
    costCenter: "CC-ADM-001",
  },
  {
    id: "AST-003",
    name: "مكتب خشبي تنفيذي مع أدراج",
    category: "أثاث مكتبي",
    subCategory: "مكاتب",
    serialNumber: "FK003456789",
    barcode: "4901234567892",
    location: "مكتب 103 - الطابق الأول",
    department: "الموارد البشرية",
    user: "خالد إبراهيم",
    purchaseDate: "2022-12-20",
    purchaseValue: 2800,
    currentValue: 2240,
    salvageValue: 280,
    usefulLife: 10,
    depreciationMethod: "straight-line",
    depreciationRate: 10,
    accumulatedDepreciation: 560,
    status: "نشط",
    condition: "ممتاز",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2027-12-20",
    lastMaintenanceDate: "",
    nextMaintenanceDate: "",
    manufacturer: "Ikea",
    model: "MALM Executive",
    invoiceNumber: "INV-2022-089",
    supplier: "شركة الأثاث الحديث",
    acquisitionType: "شراء",
    notes: "مكتب تنفيذي فاخر",
    createdAt: "2022-12-21",
    branch: "فرع جدة",
    costCenter: "CC-HR-001",
  },
  {
    id: "AST-004",
    name: "شاشة سامسونج 27 بوصة 4K",
    category: "أجهزة إلكترونية",
    subCategory: "شاشات",
    serialNumber: "SM004567890",
    barcode: "4901234567893",
    location: "مكتب 104 - الطابق الأول",
    department: "التصميم",
    user: "فاطمة الزهراني",
    purchaseDate: "2023-06-08",
    purchaseValue: 1800,
    currentValue: 1440,
    salvageValue: 180,
    usefulLife: 5,
    depreciationMethod: "straight-line",
    depreciationRate: 20,
    accumulatedDepreciation: 360,
    status: "صيانة",
    condition: "يحتاج صيانة",
    lifecycleStage: "صيانة",
    warrantyExpiry: "2025-06-08",
    lastMaintenanceDate: "2024-11-01",
    nextMaintenanceDate: "2025-02-01",
    manufacturer: "Samsung",
    model: "U28E590D",
    invoiceNumber: "INV-2023-042",
    supplier: "مكتبة جرير",
    acquisitionType: "تبرع",
    notes: "بحاجة لاستبدال كابل الشاشة",
    createdAt: "2023-06-09",
    branch: "فرع جدة",
    costCenter: "CC-DES-001",
  },
  {
    id: "AST-005",
    name: "سيارة تويوتا كامري 2023",
    category: "مركبات",
    subCategory: "سيارات",
    serialNumber: "VN005678901",
    barcode: "4901234567894",
    location: "موقف المركبات",
    department: "الشؤون الإدارية",
    user: "محمد العتيبي",
    purchaseDate: "2023-02-01",
    purchaseValue: 95000,
    currentValue: 76000,
    salvageValue: 19000,
    usefulLife: 5,
    depreciationMethod: "declining-balance",
    depreciationRate: 25,
    accumulatedDepreciation: 19000,
    status: "نشط",
    condition: "جيد جداً",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2026-02-01",
    lastMaintenanceDate: "2024-12-01",
    nextMaintenanceDate: "2025-06-01",
    manufacturer: "Toyota",
    model: "Camry 2023",
    invoiceNumber: "INV-2023-005",
    supplier: "عبداللطيف جميل",
    acquisitionType: "شراء",
    notes: "سيارة خدمة رسمية",
    createdAt: "2023-02-02",
    branch: "المقر الرئيسي",
    costCenter: "CC-ADM-001",
  },
  {
    id: "AST-006",
    name: "مكيف سبليت LG 24000 وحدة",
    category: "معدات وأدوات",
    subCategory: "تكييف",
    serialNumber: "LG006789012",
    barcode: "4901234567895",
    location: "قاعة الاجتماعات - الطابق الثاني",
    department: "الشؤون الإدارية",
    user: "إدارة المبنى",
    purchaseDate: "2022-06-15",
    purchaseValue: 4500,
    currentValue: 2700,
    salvageValue: 450,
    usefulLife: 10,
    depreciationMethod: "straight-line",
    depreciationRate: 10,
    accumulatedDepreciation: 1800,
    status: "نشط",
    condition: "جيد",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2025-06-15",
    lastMaintenanceDate: "2024-10-20",
    nextMaintenanceDate: "2025-04-20",
    manufacturer: "LG",
    model: "S4-Q24K22ME",
    invoiceNumber: "INV-2022-033",
    supplier: "شركة التبريد الحديث",
    acquisitionType: "شراء",
    notes: "",
    createdAt: "2022-06-16",
    branch: "فرع الدمام",
    costCenter: "CC-ADM-002",
  },
  {
    id: "AST-007",
    name: "لابتوب Lenovo ThinkPad X1 Carbon",
    category: "أجهزة إلكترونية",
    subCategory: "أجهزة كمبيوتر",
    serialNumber: "LN007890123",
    barcode: "4901234567896",
    location: "مكتب 201 - الطابق الثاني",
    department: "الشؤون المالية",
    user: "نورة السعيد",
    purchaseDate: "2024-01-20",
    purchaseValue: 5200,
    currentValue: 4680,
    salvageValue: 520,
    usefulLife: 5,
    depreciationMethod: "straight-line",
    depreciationRate: 20,
    accumulatedDepreciation: 520,
    status: "نشط",
    condition: "ممتاز",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2027-01-20",
    lastMaintenanceDate: "",
    nextMaintenanceDate: "2025-07-20",
    manufacturer: "Lenovo",
    model: "ThinkPad X1 Carbon Gen 11",
    invoiceNumber: "INV-2024-003",
    supplier: "شركة التقنية المتحدة",
    acquisitionType: "شراء",
    notes: "جهاز محمول للمحاسبة",
    createdAt: "2024-01-21",
    branch: "المقر الرئيسي",
    costCenter: "CC-FIN-001",
  },
  {
    id: "AST-008",
    name: "كرسي مكتبي دوار هيرمان ميلر",
    category: "أثاث مكتبي",
    subCategory: "كراسي",
    serialNumber: "HM008901234",
    barcode: "4901234567897",
    location: "مكتب 105 - الطابق الأول",
    department: "الإدارة العامة",
    user: "عبدالله القحطاني",
    purchaseDate: "2023-08-10",
    purchaseValue: 3200,
    currentValue: 2880,
    salvageValue: 320,
    usefulLife: 10,
    depreciationMethod: "straight-line",
    depreciationRate: 10,
    accumulatedDepreciation: 320,
    status: "نشط",
    condition: "ممتاز",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2035-08-10",
    lastMaintenanceDate: "",
    nextMaintenanceDate: "",
    manufacturer: "Herman Miller",
    model: "Aeron",
    invoiceNumber: "INV-2023-056",
    supplier: "شركة الأثاث الحديث",
    acquisitionType: "تحويل",
    notes: "",
    createdAt: "2023-08-11",
    branch: "المقر الرئيسي",
    costCenter: "CC-MGT-001",
  },
  {
    id: "AST-009",
    name: "ماسحة ضوئية Epson DS-870",
    category: "أجهزة إلكترونية",
    subCategory: "ماسحات ضوئية",
    serialNumber: "EP009012345",
    barcode: "4901234567898",
    location: "غرفة الأرشيف",
    department: "الشؤون الإدارية",
    user: "مريم الحربي",
    purchaseDate: "2023-04-05",
    purchaseValue: 2200,
    currentValue: 1760,
    salvageValue: 220,
    usefulLife: 5,
    depreciationMethod: "straight-line",
    depreciationRate: 20,
    accumulatedDepreciation: 440,
    status: "معطل",
    condition: "تالف",
    lifecycleStage: "استبعاد",
    warrantyExpiry: "2025-04-05",
    lastMaintenanceDate: "2024-08-15",
    nextMaintenanceDate: "",
    manufacturer: "Epson",
    model: "DS-870",
    invoiceNumber: "INV-2023-028",
    supplier: "مكتبة جرير",
    acquisitionType: "شراء",
    notes: "تالفة - مرشحة للاستبعاد",
    createdAt: "2023-04-06",
    branch: "فرع الدمام",
    costCenter: "CC-ADM-002",
  },
  {
    id: "AST-010",
    name: "خادم Dell PowerEdge R740",
    category: "أجهزة إلكترونية",
    subCategory: "خوادم",
    serialNumber: "DL010123456",
    barcode: "4901234567899",
    location: "غرفة الخوادم",
    department: "تقنية المعلومات",
    user: "فريق تقنية المعلومات",
    purchaseDate: "2022-09-01",
    purchaseValue: 45000,
    currentValue: 27000,
    salvageValue: 4500,
    usefulLife: 5,
    depreciationMethod: "straight-line",
    depreciationRate: 20,
    accumulatedDepreciation: 18000,
    status: "نشط",
    condition: "جيد جداً",
    lifecycleStage: "تشغيل",
    warrantyExpiry: "2025-09-01",
    lastMaintenanceDate: "2024-12-15",
    nextMaintenanceDate: "2025-03-15",
    manufacturer: "Dell",
    model: "PowerEdge R740",
    invoiceNumber: "INV-2022-067",
    supplier: "شركة التقنية المتحدة",
    acquisitionType: "CIP",
    notes: "خادم رئيسي للنظام",
    createdAt: "2022-09-02",
    branch: "مستودع الرياض",
    costCenter: "CC-IT-001",
  }
]

export const mockMaintenanceRecords: MaintenanceRecord[] = [
  {
    id: "MNT-001",
    assetId: "AST-001",
    assetName: "كمبيوتر مكتبي Dell OptiPlex 7090",
    type: "وقائية",
    description: "فحص دوري وتنظيف وتحديث البرامج",
    status: "مكتملة",
    priority: "منخفضة",
    scheduledDate: "2024-06-10",
    completedDate: "2024-06-10",
    cost: 150,
    estimatedCost: 200,
    technician: "محمد التقني",
    notes: "تم التحديث بنجاح",
    actionTaken: "تنظيف داخلي، تحديث نظام التشغيل، فحص الأقراص",
    downtime: 2,
    mttr: 2,
    requestedBy: "إدارة تقنية المعلومات",
  },
  {
    id: "MNT-002",
    assetId: "AST-004",
    assetName: "شاشة سامسونج 27 بوصة 4K",
    type: "علاجية",
    description: "استبدال كابل الشاشة التالف",
    status: "قيد التنفيذ",
    priority: "عالية",
    scheduledDate: "2025-02-01",
    cost: 200,
    estimatedCost: 250,
    technician: "أحمد الفني",
    notes: "في انتظار وصول القطعة",
    rootCause: "تلف الكابل بسبب الثني المتكرر",
    partsUsed: [{ name: "كابل HDMI 2.1", quantity: 1, cost: 120 }],
    downtime: 8,
    requestedBy: "أحمد المالكي",
  },
  {
    id: "MNT-003",
    assetId: "AST-005",
    assetName: "سيارة تويوتا كامري 2023",
    type: "وقائية",
    description: "صيانة دورية - تغيير زيت وفلاتر",
    status: "مجدولة",
    priority: "متوسطة",
    scheduledDate: "2025-06-01",
    cost: 800,
    estimatedCost: 800,
    technician: "ورشة عبداللطيف جميل",
    notes: "",
    requestedBy: "إدارة النقل",
  },
  {
    id: "MNT-004",
    assetId: "AST-006",
    assetName: "مكيف سبليت LG 24000 وحدة",
    type: "وقائية",
    description: "تنظيف وغسيل الفلاتر وفحص الغاز",
    status: "مجدولة",
    priority: "متوسطة",
    scheduledDate: "2025-04-20",
    cost: 350,
    estimatedCost: 400,
    technician: "شركة التبريد الحديث",
    notes: "",
    requestedBy: "إدارة المرافق",
  },
  {
    id: "MNT-005",
    assetId: "AST-010",
    assetName: "خادم Dell PowerEdge R740",
    type: "تنبؤية",
    description: "فحص تنبؤي للأقراص الصلبة - توقع عطل محتمل",
    status: "مجدولة",
    priority: "حرجة",
    scheduledDate: "2025-03-15",
    cost: 5000,
    estimatedCost: 5000,
    technician: "فريق Dell للدعم",
    notes: "تم التنبؤ بعطل محتمل بناءً على تحليل AI",
    requestedBy: "النظام الذكي",
    aiPrediction: {
      riskScore: 85,
      failureProbability: 72,
      recommendedAction: "استبدال وقائي للأقراص الصلبة قبل حدوث فشل كامل",
      estimatedTTF: 45,
    },
  },
  {
    id: "MNT-006",
    assetId: "AST-002",
    assetName: "طابعة HP LaserJet Pro M428",
    type: "علاجية",
    description: "إصلاح وحدة الطباعة على الوجهين - انحشار ورق متكرر",
    status: "مكتملة",
    priority: "عالية",
    scheduledDate: "2025-01-20",
    completedDate: "2025-01-22",
    cost: 450,
    estimatedCost: 600,
    technician: "مركز HP المعتمد",
    notes: "تم الإصلاح بنجاح",
    rootCause: "تلف بكرات السحب بسبب الاستخدام المكثف",
    actionTaken: "استبدال بكرات السحب وتنظيف مسار الورق",
    partsUsed: [
      { name: "بكرات سحب HP أصلية", quantity: 2, cost: 180 },
      { name: "وحدة فصل الورق", quantity: 1, cost: 95 },
    ],
    downtime: 48,
    mttr: 6,
    requestedBy: "سارة الشهري",
  },
  {
    id: "MNT-007",
    assetId: "AST-003",
    assetName: "شاشة Samsung 27 بوصة",
    type: "تنبؤية",
    description: "مؤشرات تدهور في الإضاءة الخلفية",
    status: "مجدولة",
    priority: "متوسطة",
    scheduledDate: "2025-04-01",
    cost: 0,
    estimatedCost: 300,
    technician: "الشركة المتحدة للتقنية",
    notes: "تم رصد انخفاض تدريجي في سطوع الشاشة",
    requestedBy: "النظام الذكي",
    aiPrediction: {
      riskScore: 62,
      failureProbability: 48,
      recommendedAction: "مراقبة مستوى السطوع وجدولة استبدال الإضاءة الخلفية خلال 3 أشهر",
      estimatedTTF: 90,
    },
  },
  {
    id: "MNT-008",
    assetId: "AST-008",
    assetName: "مكتب تنفيذي",
    type: "علاجية",
    description: "إصلاح آلية رفع المكتب الكهربائية",
    status: "متأخرة",
    priority: "منخفضة",
    scheduledDate: "2025-02-15",
    cost: 0,
    estimatedCost: 500,
    technician: "ورشة الأثاث المتحدة",
    notes: "بانتظار موافقة الشراء على القطعة البديلة",
    rootCause: "تلف المحرك الكهربائي لآلية الرفع",
    requestedBy: "خالد العتيبي",
  },
]

export const mockDisposals: DisposalRecord[] = [
  {
    id: "DSP-001",
    assetId: "AST-009",
    assetName: "ماسحة ضوئية Epson DS-870",
    assetCategory: "أجهزة إلكترونية",
    method: "إعدام",
    reason: "تلف كامل - غير قابلة للإصلاح",
    requestDate: "2025-01-10",
    requestedBy: "أحمد الشمري",
    approvalDate: "2025-01-15",
    disposalDate: "2025-02-01",
    bookValue: 1760,
    disposalValue: 0,
    gainLoss: -1760,
    approvedBy: "عبدالله القحطاني",
    status: "معتمد",
    priority: "عالية",
    notes: "الجهاز تعرض لخلل كهربائي ولا يمكن إصلاحه"
  },
  {
    id: "DSP-002",
    assetId: "AST-011",
    assetName: "طابعة Canon قديمة",
    assetCategory: "أجهزة إلكترونية",
    method: "بيع",
    reason: "انتهاء العمر الافتراضي - لا تزال تعمل",
    requestDate: "2024-11-15",
    requestedBy: "سارة العتيبي",
    approvalDate: "2024-11-20",
    disposalDate: "2024-12-15",
    bookValue: 200,
    disposalValue: 350,
    gainLoss: 150,
    approvedBy: "عبدالله القحطاني",
    status: "مكتمل",
    priority: "منخفضة",
    buyerName: "مؤسسة النور للتجارة",
    notes: "تم البيع بمزاد داخلي"
  },
  {
    id: "DSP-003",
    assetId: "AST-012",
    assetName: "أثاث مكتبي قديم (10 قطع)",
    assetCategory: "أثاث مكتبي",
    method: "تبرع",
    reason: "استبدال بأثاث جديد",
    requestDate: "2025-01-05",
    requestedBy: "محمد الحربي",
    approvalDate: "2025-01-10",
    disposalDate: "",
    bookValue: 500,
    disposalValue: 0,
    gainLoss: -500,
    approvedBy: "المدير العام",
    status: "معلق",
    priority: "متوسطة",
    recipientOrg: "جمعية البر الخيرية",
    notes: "بانتظار تنسيق النقل مع الجمعية"
  },
  {
    id: "DSP-004",
    assetId: "AST-005",
    assetName: "مكيف سبليت Samsung",
    assetCategory: "أنظمة تكييف",
    method: "إرجاع للمورد",
    reason: "عيب تصنيعي خلال فترة الضمان",
    requestDate: "2025-02-10",
    requestedBy: "فهد المالكي",
    approvalDate: "",
    disposalDate: "",
    bookValue: 4200,
    disposalValue: 4200,
    gainLoss: 0,
    approvedBy: "",
    status: "معلق",
    priority: "عالية",
    notes: "تواصل مع المورد جارٍ"
  },
  {
    id: "DSP-005",
    assetId: "AST-015",
    assetName: "شاشة عرض تفاعلية",
    assetCategory: "أجهزة عرض",
    method: "بيع",
    reason: "ترقية لموديل أحدث",
    requestDate: "2024-10-01",
    requestedBy: "نورة السبيعي",
    approvalDate: "2024-10-05",
    disposalDate: "2024-10-20",
    bookValue: 3000,
    disposalValue: 2200,
    gainLoss: -800,
    approvedBy: "عبدالله القحطاني",
    status: "مكتمل",
    priority: "متوسطة",
    buyerName: "شركة الأفق التقنية"
  },
  {
    id: "DSP-006",
    assetId: "AST-020",
    assetName: "خادم شبكة HP ProLiant",
    assetCategory: "أجهزة إلكترونية",
    method: "إعدام",
    reason: "أقراص تالفة وقطع غير متوفرة",
    requestDate: "2025-01-20",
    requestedBy: "خالد العنزي",
    approvalDate: "2025-01-25",
    disposalDate: "",
    bookValue: 8500,
    disposalValue: 0,
    gainLoss: -8500,
    approvedBy: "المدير العام",
    status: "معتمد",
    priority: "عالية",
    notes: "يجب مسح البيانات الحساسة قبل الإعدام"
  }
]

// Helper functions
export const getStatusColor = (status: string) => {
  switch (status) {
    case "نشط": return "bg-success text-success-foreground"
    case "صيانة": return "bg-warning text-warning-foreground"
    case "معطل": return "bg-destructive text-destructive-foreground"
    case "مستودع": return "bg-info text-info-foreground"
    case "مستبعد": return "bg-muted text-muted-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getMaintenanceStatusColor = (status: string) => {
  switch (status) {
    case "مكتملة": return "bg-success text-success-foreground"
    case "قيد التنفيذ": return "bg-warning text-warning-foreground"
    case "مجدولة": return "bg-info text-info-foreground"
    case "ملغاة": return "bg-muted text-muted-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "عالية": return "bg-destructive text-destructive-foreground"
    case "متوسطة": return "bg-warning text-warning-foreground"
    case "منخفضة": return "bg-success text-success-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getLifecycleColor = (stage: string) => {
  switch (stage) {
    case "شراء": return "bg-info text-info-foreground"
    case "تشغيل": return "bg-success text-success-foreground"
    case "صيانة": return "bg-warning text-warning-foreground"
    case "إعادة تقييم": return "bg-accent text-accent-foreground"
    case "استبعاد": return "bg-destructive text-destructive-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const formatCurrency = (value: number) => {
  return value.toLocaleString('ar-SA') + ' ريال'
}

export const categories = [
  "أجهزة إلكترونية", "أثاث مكتبي", "مركبات", "معدات وأدوات"
]

export const departments = [
  "تقنية المعلومات", "الشؤون الإدارية", "الموارد البشرية", 
  "الشؤون المالية", "التصميم", "الإدارة العامة"
]

export const branches = [
  "المقر الرئيسي", "فرع جدة", "فرع الدمام", "مستودع الرياض", "فرع أبها"
]

export const costCenters = [
  { code: "CC-IT-001", name: "تقنية المعلومات" },
  { code: "CC-ADM-001", name: "الشؤون الإدارية - الرياض" },
  { code: "CC-ADM-002", name: "الشؤون الإدارية - الدمام" },
  { code: "CC-HR-001", name: "الموارد البشرية" },
  { code: "CC-FIN-001", name: "الشؤون المالية" },
  { code: "CC-DES-001", name: "التصميم والإبداع" },
  { code: "CC-MGT-001", name: "الإدارة العامة" },
]

export const locations = [
  "مكتب 101 - الطابق الأول", "مكتب 102 - الطابق الأول",
  "مكتب 103 - الطابق الأول", "مكتب 104 - الطابق الأول",
  "مكتب 105 - الطابق الأول", "مكتب 201 - الطابق الثاني",
  "قاعة الاجتماعات - الطابق الثاني", "غرفة الأرشيف",
  "غرفة الخوادم", "موقف المركبات", "المستودع"
]
