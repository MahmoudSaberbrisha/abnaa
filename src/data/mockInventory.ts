// بيانات تجريبية لإدارة المخزون

export type WarehouseStatus = "نشط" | "غير نشط" | "قيد الصيانة"
export type WarehouseType = "مستودع رئيسي" | "مستودع فرعي" | "مخزن مؤقت" | "مستودع خارجي"
export type ItemCategory = "مستلزمات مكتبية" | "مواد صيانة" | "قطع غيار" | "مواد نظافة" | "أجهزة" | "أثاث"
export type StockMovementType = "استلام" | "صرف" | "تحويل" | "إرجاع" | "تسوية"
export type StocktakingStatus = "مخطط" | "قيد التنفيذ" | "مكتمل" | "معلق"
export type ItemCondition = "سليم" | "راكد" | "تالف" | "منتهي الصلاحية"

export interface WarehouseZone {
  id: string
  name: string
  type: "تخزين عام" | "تبريد" | "مواد خطرة" | "تخزين ثقيل" | "مواد حساسة"
  aisles: number
  shelvesPerAisle: number
  capacity: number
  currentLoad: number
  temperature?: string
}

export interface Warehouse {
  id: string
  name: string
  location: string
  manager: string
  managerPhone?: string
  status: WarehouseStatus
  type: WarehouseType
  capacity: number
  utilization: number
  itemCount: number
  shelves: number
  area?: number
  zones: WarehouseZone[]
  operatingHours?: string
  lastInspection?: string
  notes?: string
}

export interface InventoryItem {
  id: string
  name: string
  sku: string
  category: ItemCategory
  unit: string
  currentStock: number
  minLevel: number
  maxLevel: number
  reorderPoint: number
  warehouseId: string
  warehouse: string
  unitCost: number
  lastReceived: string
  lastDispensed: string
  status: "متوفر" | "منخفض" | "نفد" | "فائض"
  condition: ItemCondition
  expiryDate?: string
  isCritical: boolean
  lastStocktakeQty?: number
}

export interface StockMovement {
  id: string
  type: StockMovementType
  itemId: string
  itemName: string
  quantity: number
  fromWarehouse?: string
  toWarehouse?: string
  date: string
  performedBy: string
  reference: string
  department?: string
  notes?: string
  approvedBy?: string
  balanceBefore?: number
  balanceAfter?: number
}

export interface DispensingRequest {
  id: string
  itemId: string
  itemName: string
  quantity: number
  department: string
  requester: string
  approvedBy?: string
  status: "بانتظار" | "معتمد" | "مرفوض" | "مصروف"
  date: string
  notes?: string
  warehouse: string
}

export interface ReturnRequest {
  id: string
  itemId: string
  itemName: string
  quantity: number
  department: string
  returnedBy: string
  reason: string
  condition: "سليم" | "تالف"
  date: string
  warehouse: string
  status: "بانتظار" | "مقبول" | "مرفوض"
}

export interface Stocktaking {
  id: string
  title: string
  warehouse: string
  type: "دوري" | "مفاجئ"
  scheduledDate: string
  completedDate?: string
  status: StocktakingStatus
  supervisor: string
  team: string[]
  itemsCount: number
  discrepancies: number
  adjustmentValue: number
  items?: StocktakingItem[]
}

export interface StocktakingItem {
  itemId: string
  itemName: string
  sku: string
  systemQty: number
  actualQty: number
  difference: number
  rootCause?: string
  notes?: string
  adjusted: boolean
}

// بيانات تجريبية
export const mockWarehouses: Warehouse[] = [
  { id: "WH-001", name: "المستودع الرئيسي", location: "المبنى الرئيسي - الطابق السفلي", manager: "عبدالرحمن الزهراني", managerPhone: "0501234567", status: "نشط", type: "مستودع رئيسي", capacity: 1000, utilization: 72, itemCount: 156, shelves: 24, area: 450, operatingHours: "07:00 - 16:00", lastInspection: "2024-03-15", zones: [
    { id: "Z1-001", name: "منطقة A - مكتبيات", type: "تخزين عام", aisles: 4, shelvesPerAisle: 3, capacity: 400, currentLoad: 310 },
    { id: "Z1-002", name: "منطقة B - إلكترونيات", type: "مواد حساسة", aisles: 2, shelvesPerAisle: 4, capacity: 300, currentLoad: 200, temperature: "18-22°C" },
    { id: "Z1-003", name: "منطقة C - متنوع", type: "تخزين عام", aisles: 3, shelvesPerAisle: 2, capacity: 300, currentLoad: 210 },
  ]},
  { id: "WH-002", name: "مستودع الصيانة", location: "مبنى الخدمات - الدور الأرضي", manager: "سلطان القحطاني", managerPhone: "0509876543", status: "نشط", type: "مستودع فرعي", capacity: 500, utilization: 58, itemCount: 89, shelves: 12, area: 280, operatingHours: "08:00 - 17:00", lastInspection: "2024-03-10", zones: [
    { id: "Z2-001", name: "منطقة الصيانة العامة", type: "تخزين عام", aisles: 3, shelvesPerAisle: 2, capacity: 250, currentLoad: 150 },
    { id: "Z2-002", name: "منطقة المواد الخطرة", type: "مواد خطرة", aisles: 1, shelvesPerAisle: 2, capacity: 100, currentLoad: 45, temperature: "15-20°C" },
    { id: "Z2-003", name: "منطقة القطع الثقيلة", type: "تخزين ثقيل", aisles: 2, shelvesPerAisle: 2, capacity: 150, currentLoad: 95 },
  ]},
  { id: "WH-003", name: "مستودع النظافة", location: "المبنى الملحق", manager: "محمد الشهري", managerPhone: "0551112233", status: "نشط", type: "مستودع فرعي", capacity: 300, utilization: 45, itemCount: 42, shelves: 8, area: 120, operatingHours: "07:30 - 15:30", lastInspection: "2024-03-20", zones: [
    { id: "Z3-001", name: "مواد التنظيف", type: "تخزين عام", aisles: 2, shelvesPerAisle: 2, capacity: 180, currentLoad: 80 },
    { id: "Z3-002", name: "مواد التعقيم", type: "مواد حساسة", aisles: 1, shelvesPerAisle: 4, capacity: 120, currentLoad: 55, temperature: "20-25°C" },
  ]},
  { id: "WH-004", name: "مستودع الأثاث", location: "المبنى الجديد - الطابق الأرضي", manager: "فهد الدوسري", managerPhone: "0554443322", status: "قيد الصيانة", type: "مستودع رئيسي", capacity: 800, utilization: 30, itemCount: 35, shelves: 16, area: 600, operatingHours: "08:00 - 16:00", lastInspection: "2024-02-28", notes: "صيانة نظام التهوية", zones: [
    { id: "Z4-001", name: "أثاث مكتبي", type: "تخزين ثقيل", aisles: 4, shelvesPerAisle: 2, capacity: 500, currentLoad: 150 },
    { id: "Z4-002", name: "أثاث خفيف", type: "تخزين عام", aisles: 3, shelvesPerAisle: 2, capacity: 300, currentLoad: 90 },
  ]},
]

export const mockInventoryItems: InventoryItem[] = [
  { id: "ITM-001", name: "ورق طباعة A4", sku: "PAP-A4-80", category: "مستلزمات مكتبية", unit: "رزمة", currentStock: 250, minLevel: 50, maxLevel: 500, reorderPoint: 100, warehouseId: "WH-001", warehouse: "المستودع الرئيسي", unitCost: 22, lastReceived: "2024-03-23", lastDispensed: "2024-03-25", status: "متوفر", condition: "سليم", isCritical: false, lastStocktakeQty: 248 },
  { id: "ITM-002", name: "حبر طابعة HP 05A", sku: "INK-HP05A", category: "مستلزمات مكتبية", unit: "خرطوشة", currentStock: 8, minLevel: 5, maxLevel: 30, reorderPoint: 10, warehouseId: "WH-001", warehouse: "المستودع الرئيسي", unitCost: 310, lastReceived: "2024-03-23", lastDispensed: "2024-03-20", status: "منخفض", condition: "سليم", isCritical: true, lastStocktakeQty: 8 },
  { id: "ITM-003", name: "دهان داخلي أبيض", sku: "PNT-INT-W", category: "مواد صيانة", unit: "جالون", currentStock: 15, minLevel: 5, maxLevel: 40, reorderPoint: 10, warehouseId: "WH-002", warehouse: "مستودع الصيانة", unitCost: 110, lastReceived: "2024-03-18", lastDispensed: "2024-03-22", status: "متوفر", condition: "سليم", isCritical: false, lastStocktakeQty: 15 },
  { id: "ITM-004", name: "فلتر تكييف 20×20", sku: "FLT-AC-20", category: "قطع غيار", unit: "فلتر", currentStock: 3, minLevel: 10, maxLevel: 50, reorderPoint: 15, warehouseId: "WH-002", warehouse: "مستودع الصيانة", unitCost: 85, lastReceived: "2024-02-15", lastDispensed: "2024-03-10", status: "نفد", condition: "سليم", isCritical: true, lastStocktakeQty: 5 },
  { id: "ITM-005", name: "معقم أيدي 500مل", sku: "CLN-SAN-500", category: "مواد نظافة", unit: "عبوة", currentStock: 120, minLevel: 30, maxLevel: 200, reorderPoint: 50, warehouseId: "WH-003", warehouse: "مستودع النظافة", unitCost: 25, lastReceived: "2024-03-20", lastDispensed: "2024-03-24", status: "متوفر", condition: "سليم", expiryDate: "2025-06-15", isCritical: false, lastStocktakeQty: 118 },
  { id: "ITM-006", name: "منظف أرضيات", sku: "CLN-FLR-5L", category: "مواد نظافة", unit: "جالون", currentStock: 18, minLevel: 10, maxLevel: 50, reorderPoint: 15, warehouseId: "WH-003", warehouse: "مستودع النظافة", unitCost: 45, lastReceived: "2024-03-15", lastDispensed: "2024-03-22", status: "متوفر", condition: "سليم", isCritical: false, lastStocktakeQty: 18 },
  { id: "ITM-007", name: "كابل شبكة Cat6", sku: "CBL-CAT6", category: "قطع غيار", unit: "متر", currentStock: 200, minLevel: 50, maxLevel: 500, reorderPoint: 100, warehouseId: "WH-002", warehouse: "مستودع الصيانة", unitCost: 8, lastReceived: "2024-03-10", lastDispensed: "2024-03-18", status: "متوفر", condition: "سليم", isCritical: false, lastStocktakeQty: 200 },
  { id: "ITM-008", name: "مكتب موظف قياسي", sku: "FRN-DSK-STD", category: "أثاث", unit: "مكتب", currentStock: 5, minLevel: 2, maxLevel: 20, reorderPoint: 5, warehouseId: "WH-004", warehouse: "مستودع الأثاث", unitCost: 2500, lastReceived: "2024-01-15", lastDispensed: "2024-03-01", status: "منخفض", condition: "سليم", isCritical: false, lastStocktakeQty: 5 },
  { id: "ITM-009", name: "حبر طابعة قديم", sku: "INK-OLD-01", category: "مستلزمات مكتبية", unit: "خرطوشة", currentStock: 12, minLevel: 0, maxLevel: 20, reorderPoint: 0, warehouseId: "WH-001", warehouse: "المستودع الرئيسي", unitCost: 280, lastReceived: "2023-06-10", lastDispensed: "2023-09-15", status: "فائض", condition: "راكد", isCritical: false, lastStocktakeQty: 12 },
  { id: "ITM-010", name: "معقم منتهي", sku: "CLN-EXP-01", category: "مواد نظافة", unit: "عبوة", currentStock: 25, minLevel: 0, maxLevel: 50, reorderPoint: 0, warehouseId: "WH-003", warehouse: "مستودع النظافة", unitCost: 20, lastReceived: "2023-01-10", lastDispensed: "2023-08-01", status: "فائض", condition: "منتهي الصلاحية", expiryDate: "2024-01-01", isCritical: false, lastStocktakeQty: 25 },
  { id: "ITM-011", name: "لمبات LED تالفة", sku: "LMP-DMG-01", category: "قطع غيار", unit: "لمبة", currentStock: 8, minLevel: 0, maxLevel: 30, reorderPoint: 0, warehouseId: "WH-002", warehouse: "مستودع الصيانة", unitCost: 35, lastReceived: "2023-11-01", lastDispensed: "2024-01-15", status: "فائض", condition: "تالف", isCritical: false, lastStocktakeQty: 8 },
]

export const mockStockMovements: StockMovement[] = [
  { id: "MOV-001", type: "استلام", itemId: "ITM-001", itemName: "ورق طباعة A4", quantity: 100, toWarehouse: "المستودع الرئيسي", date: "2024-03-23T10:00:00Z", performedBy: "عبدالرحمن الزهراني", reference: "GRN-001", notes: "استلام من PO-001", balanceBefore: 170, balanceAfter: 270 },
  { id: "MOV-002", type: "صرف", itemId: "ITM-001", itemName: "ورق طباعة A4", quantity: 20, fromWarehouse: "المستودع الرئيسي", date: "2024-03-25T09:00:00Z", performedBy: "عبدالرحمن الزهراني", reference: "DSP-001", department: "الشؤون الإدارية", approvedBy: "سلطان الدوسري", balanceBefore: 270, balanceAfter: 250 },
  { id: "MOV-003", type: "تحويل", itemId: "ITM-003", itemName: "دهان داخلي أبيض", quantity: 5, fromWarehouse: "مستودع الصيانة", toWarehouse: "المستودع الرئيسي", date: "2024-03-22T11:00:00Z", performedBy: "سلطان القحطاني", reference: "TRF-001", balanceBefore: 20, balanceAfter: 15 },
  { id: "MOV-004", type: "صرف", itemId: "ITM-005", itemName: "معقم أيدي 500مل", quantity: 30, fromWarehouse: "مستودع النظافة", date: "2024-03-24T08:00:00Z", performedBy: "محمد الشهري", reference: "DSP-002", department: "الخدمات المساندة", approvedBy: "أحمد الخدمات", balanceBefore: 150, balanceAfter: 120 },
  { id: "MOV-005", type: "إرجاع", itemId: "ITM-008", itemName: "مكتب موظف قياسي", quantity: 2, toWarehouse: "مستودع الأثاث", date: "2024-03-20T14:00:00Z", performedBy: "فهد الدوسري", reference: "RET-001", notes: "إرجاع من مكاتب تم إعادة ترتيبها", balanceBefore: 3, balanceAfter: 5 },
  { id: "MOV-006", type: "تسوية", itemId: "ITM-004", itemName: "فلتر تكييف 20×20", quantity: -2, fromWarehouse: "مستودع الصيانة", date: "2024-03-28T16:00:00Z", performedBy: "سلطان القحطاني", reference: "STK-003", notes: "تسوية جرد - نقص فعلي", balanceBefore: 5, balanceAfter: 3 },
]

export const mockDispensingRequests: DispensingRequest[] = [
  { id: "DSP-001", itemId: "ITM-001", itemName: "ورق طباعة A4", quantity: 20, department: "الشؤون الإدارية", requester: "أحمد العتيبي", approvedBy: "سلطان الدوسري", status: "مصروف", date: "2024-03-25T09:00:00Z", warehouse: "المستودع الرئيسي" },
  { id: "DSP-002", itemId: "ITM-005", itemName: "معقم أيدي 500مل", quantity: 30, department: "الخدمات المساندة", requester: "محمد الشهري", approvedBy: "أحمد الخدمات", status: "مصروف", date: "2024-03-24T08:00:00Z", warehouse: "مستودع النظافة" },
  { id: "DSP-003", itemId: "ITM-002", itemName: "حبر طابعة HP 05A", quantity: 3, department: "تقنية المعلومات", requester: "خالد الغامدي", status: "بانتظار", date: "2024-03-26T10:00:00Z", warehouse: "المستودع الرئيسي", notes: "مطلوب عاجل لطابعات الطابق الثاني" },
  { id: "DSP-004", itemId: "ITM-004", itemName: "فلتر تكييف 20×20", quantity: 5, department: "إدارة المرافق", requester: "سلطان القحطاني", status: "مرفوض", date: "2024-03-25T11:00:00Z", warehouse: "مستودع الصيانة", notes: "الكمية المطلوبة غير متوفرة - المخزون 3 فقط" },
]

export const mockReturnRequests: ReturnRequest[] = [
  { id: "RET-001", itemId: "ITM-008", itemName: "مكتب موظف قياسي", quantity: 2, department: "الشؤون الإدارية", returnedBy: "فهد الدوسري", reason: "إعادة ترتيب المكاتب", condition: "سليم", date: "2024-03-20", warehouse: "مستودع الأثاث", status: "مقبول" },
  { id: "RET-002", itemId: "ITM-007", itemName: "كابل شبكة Cat6", quantity: 50, department: "تقنية المعلومات", returnedBy: "خالد الغامدي", reason: "فائض من مشروع التوصيلات", condition: "سليم", date: "2024-03-22", warehouse: "مستودع الصيانة", status: "بانتظار" },
]

export const mockStocktakings: Stocktaking[] = [
  {
    id: "STK-001", title: "جرد ربع سنوي - المستودع الرئيسي", warehouse: "المستودع الرئيسي", type: "دوري",
    scheduledDate: "2024-03-30", completedDate: "2024-03-31", status: "مكتمل",
    supervisor: "عبدالرحمن الزهراني", team: ["أحمد المخزون", "سعد الجرد"],
    itemsCount: 156, discrepancies: 3, adjustmentValue: -1250,
    items: [
      { itemId: "ITM-001", itemName: "ورق طباعة A4", sku: "PAP-A4-80", systemQty: 252, actualQty: 248, difference: -4, rootCause: "صرف غير موثق", adjusted: true },
      { itemId: "ITM-002", itemName: "حبر طابعة HP 05A", sku: "INK-HP05A", systemQty: 10, actualQty: 8, difference: -2, rootCause: "فقد أثناء النقل", adjusted: true },
      { itemId: "ITM-009", itemName: "حبر طابعة قديم", sku: "INK-OLD-01", systemQty: 12, actualQty: 12, difference: 0, adjusted: false },
    ]
  },
  {
    id: "STK-002", title: "جرد شهري - مستودع النظافة", warehouse: "مستودع النظافة", type: "دوري",
    scheduledDate: "2024-04-01", status: "مخطط",
    supervisor: "محمد الشهري", team: ["علي النظافة"],
    itemsCount: 42, discrepancies: 0, adjustmentValue: 0
  },
  {
    id: "STK-003", title: "جرد طارئ - مستودع الصيانة", warehouse: "مستودع الصيانة", type: "مفاجئ",
    scheduledDate: "2024-03-28", completedDate: "2024-03-28", status: "مكتمل",
    supervisor: "سلطان القحطاني", team: ["ماجد الصيانة", "فهد الجرد"],
    itemsCount: 89, discrepancies: 5, adjustmentValue: -3800,
    items: [
      { itemId: "ITM-004", itemName: "فلتر تكييف 20×20", sku: "FLT-AC-20", systemQty: 5, actualQty: 3, difference: -2, rootCause: "صرف بدون توثيق لصيانة طارئة", adjusted: true },
      { itemId: "ITM-011", itemName: "لمبات LED تالفة", sku: "LMP-DMG-01", systemQty: 10, actualQty: 8, difference: -2, rootCause: "تلف أثناء التخزين", adjusted: true },
      { itemId: "ITM-007", itemName: "كابل شبكة Cat6", sku: "CBL-CAT6", systemQty: 205, actualQty: 200, difference: -5, rootCause: "قص أطوال غير محسوبة", adjusted: true },
    ]
  },
]

export const getItemStatusColor = (status: string) => {
  const map: Record<string, string> = {
    "متوفر": "bg-success/15 text-success border-success/30",
    "منخفض": "bg-warning/15 text-warning border-warning/30",
    "نفد": "bg-destructive/15 text-destructive border-destructive/30",
    "فائض": "bg-primary/15 text-primary border-primary/30",
  }
  return map[status] || "bg-muted text-muted-foreground"
}

export const getConditionColor = (condition: ItemCondition) => {
  const map: Record<ItemCondition, string> = {
    "سليم": "bg-success/15 text-success border-success/30",
    "راكد": "bg-warning/15 text-warning border-warning/30",
    "تالف": "bg-destructive/15 text-destructive border-destructive/30",
    "منتهي الصلاحية": "bg-destructive/15 text-destructive border-destructive/30",
  }
  return map[condition]
}

export const getWarehouseStatusColor = (status: WarehouseStatus) => {
  const map: Record<WarehouseStatus, string> = {
    "نشط": "bg-success/15 text-success border-success/30",
    "غير نشط": "bg-muted text-muted-foreground",
    "قيد الصيانة": "bg-warning/15 text-warning border-warning/30",
  }
  return map[status]
}

export const getStocktakingStatusColor = (status: StocktakingStatus) => {
  const map: Record<StocktakingStatus, string> = {
    "مخطط": "bg-primary/15 text-primary border-primary/30",
    "قيد التنفيذ": "bg-warning/15 text-warning border-warning/30",
    "مكتمل": "bg-success/15 text-success border-success/30",
    "معلق": "bg-muted text-muted-foreground",
  }
  return map[status]
}

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR", maximumFractionDigits: 0 }).format(amount)
