// بيانات تجريبية لإدارة المستهلكات - Enhanced

export type ConsumableCategory = "مواد نظافة" | "مستلزمات مكتبية" | "مواد غذائية" | "مواد طبية" | "وقود وطاقة"
export type DispenseRequestStatus = "جديد" | "قيد المراجعة" | "معتمد" | "مصروف" | "مرفوض"
export type AlertLevel = "عادي" | "تحذير" | "حرج"

export interface Consumable {
  id: string
  name: string
  category: ConsumableCategory
  unit: string
  monthlyRate: number
  currentStock: number
  reorderLevel: number
  maxStock: number
  unitCost: number
  lastRefill: string
  supplier: string
  location: string
  barcode: string
  expiryDate?: string
  batchNumber?: string
  notes?: string
}

export interface DispenseRequest {
  id: string
  consumableId: string
  consumableName: string
  department: string
  requester: string
  quantity: number
  unit: string
  status: DispenseRequestStatus
  requestDate: string
  approvedBy?: string
  approvedDate?: string
  dispensedDate?: string
  justification: string
  priority: "عادي" | "عاجل" | "طارئ"
}

export interface ConsumptionRecord {
  month: string
  category: ConsumableCategory
  planned: number
  actual: number
  variance: number
}

export interface ReorderAlert {
  id: string
  consumableId: string
  consumableName: string
  currentStock: number
  reorderLevel: number
  maxStock: number
  daysUntilStockout: number
  alertLevel: AlertLevel
  suggestedOrderQty: number
  estimatedCost: number
  supplier: string
  leadTimeDays: number
}

export const CONSUMABLE_CATEGORIES: ConsumableCategory[] = ["مواد نظافة", "مستلزمات مكتبية", "مواد غذائية", "مواد طبية", "وقود وطاقة"]

export const mockConsumables: Consumable[] = [
  { id: "CSM-001", name: "معقم أيدي 500مل", category: "مواد نظافة", unit: "عبوة", monthlyRate: 80, currentStock: 120, reorderLevel: 50, maxStock: 300, unitCost: 25, lastRefill: "2024-03-20", supplier: "شركة النظافة المتكاملة", location: "المستودع الرئيسي - رف A3", barcode: "6281000001001", expiryDate: "2025-06-15" },
  { id: "CSM-002", name: "منظف أرضيات 5 لتر", category: "مواد نظافة", unit: "جالون", monthlyRate: 25, currentStock: 18, reorderLevel: 15, maxStock: 80, unitCost: 45, lastRefill: "2024-03-15", supplier: "شركة النظافة المتكاملة", location: "المستودع الرئيسي - رف A4", barcode: "6281000001002", expiryDate: "2025-12-01" },
  { id: "CSM-003", name: "ورق طباعة A4", category: "مستلزمات مكتبية", unit: "رزمة", monthlyRate: 60, currentStock: 250, reorderLevel: 100, maxStock: 500, unitCost: 22, lastRefill: "2024-03-23", supplier: "مؤسسة الإمداد للتوريدات", location: "مستودع القرطاسية - رف B1", barcode: "6281000001003" },
  { id: "CSM-004", name: "قهوة عربية", category: "مواد غذائية", unit: "كيلو", monthlyRate: 15, currentStock: 8, reorderLevel: 10, maxStock: 50, unitCost: 120, lastRefill: "2024-03-10", supplier: "مؤسسة الضيافة", location: "مستودع الضيافة", barcode: "6281000001004", expiryDate: "2024-09-30", batchNumber: "B2024-Q1-004" },
  { id: "CSM-005", name: "أكواب ورقية", category: "مواد غذائية", unit: "كرتون (1000)", monthlyRate: 4, currentStock: 6, reorderLevel: 3, maxStock: 20, unitCost: 85, lastRefill: "2024-03-01", supplier: "مؤسسة الضيافة", location: "مستودع الضيافة", barcode: "6281000001005" },
  { id: "CSM-006", name: "مناشف ورقية", category: "مواد نظافة", unit: "رول", monthlyRate: 100, currentStock: 45, reorderLevel: 60, maxStock: 400, unitCost: 12, lastRefill: "2024-03-18", supplier: "شركة النظافة المتكاملة", location: "المستودع الرئيسي - رف A5", barcode: "6281000001006" },
  { id: "CSM-007", name: "أكياس نفايات كبيرة", category: "مواد نظافة", unit: "كيس", monthlyRate: 200, currentStock: 350, reorderLevel: 150, maxStock: 800, unitCost: 3, lastRefill: "2024-03-20", supplier: "شركة النظافة المتكاملة", location: "المستودع الرئيسي - رف A6", barcode: "6281000001007" },
  { id: "CSM-008", name: "حبر طابعة HP", category: "مستلزمات مكتبية", unit: "خرطوشة", monthlyRate: 5, currentStock: 8, reorderLevel: 5, maxStock: 25, unitCost: 310, lastRefill: "2024-03-23", supplier: "شركة التقنية المتقدمة", location: "مستودع IT", barcode: "6281000001008" },
  { id: "CSM-009", name: "قفازات طبية (M)", category: "مواد طبية", unit: "علبة (100)", monthlyRate: 12, currentStock: 30, reorderLevel: 15, maxStock: 100, unitCost: 35, lastRefill: "2024-03-22", supplier: "شركة المستلزمات الطبية", location: "المستودع الطبي", barcode: "6281000001009", expiryDate: "2026-01-01" },
  { id: "CSM-010", name: "كمامات N95", category: "مواد طبية", unit: "علبة (20)", monthlyRate: 8, currentStock: 5, reorderLevel: 10, maxStock: 60, unitCost: 65, lastRefill: "2024-02-28", supplier: "شركة المستلزمات الطبية", location: "المستودع الطبي", barcode: "6281000001010", expiryDate: "2025-08-01" },
]

export const mockDispenseRequests: DispenseRequest[] = [
  { id: "DSP-001", consumableId: "CSM-003", consumableName: "ورق طباعة A4", department: "الشؤون الإدارية", requester: "أحمد العتيبي", quantity: 20, unit: "رزمة", status: "مصروف", requestDate: "2024-03-25T09:00:00Z", approvedBy: "سلطان القحطاني", approvedDate: "2024-03-25T10:00:00Z", dispensedDate: "2024-03-25T11:00:00Z", justification: "احتياج شهري للطباعة", priority: "عادي" },
  { id: "DSP-002", consumableId: "CSM-001", consumableName: "معقم أيدي 500مل", department: "الخدمات المساندة", requester: "محمد الشهري", quantity: 30, unit: "عبوة", status: "مصروف", requestDate: "2024-03-24T08:00:00Z", approvedBy: "عبدالرحمن الزهراني", approvedDate: "2024-03-24T09:00:00Z", dispensedDate: "2024-03-24T10:30:00Z", justification: "إعادة تعبئة نقاط التعقيم", priority: "عاجل" },
  { id: "DSP-003", consumableId: "CSM-004", consumableName: "قهوة عربية", department: "الضيافة", requester: "يوسف المالكي", quantity: 5, unit: "كيلو", status: "معتمد", requestDate: "2024-03-26T07:00:00Z", approvedBy: "سلطان القحطاني", justification: "ضيافة الاجتماعات الأسبوعية", priority: "عادي" },
  { id: "DSP-004", consumableId: "CSM-006", consumableName: "مناشف ورقية", department: "إدارة المرافق", requester: "خالد الغامدي", quantity: 50, unit: "رول", status: "جديد", requestDate: "2024-03-27T10:00:00Z", justification: "تغطية دورات المياه للأسبوع القادم", priority: "عاجل" },
  { id: "DSP-005", consumableId: "CSM-008", consumableName: "حبر طابعة HP", department: "تقنية المعلومات", requester: "فهد الدوسري", quantity: 3, unit: "خرطوشة", status: "مرفوض", requestDate: "2024-03-23T11:00:00Z", justification: "استبدال أحبار فارغة", priority: "عادي" },
  { id: "DSP-006", consumableId: "CSM-010", consumableName: "كمامات N95", department: "السلامة", requester: "عمر الحربي", quantity: 10, unit: "علبة (20)", status: "جديد", requestDate: "2024-03-28T08:30:00Z", justification: "تجهيز لفريق الصيانة", priority: "طارئ" },
]

export const mockConsumptionRecords: ConsumptionRecord[] = [
  { month: "يناير", category: "مواد نظافة", planned: 5000, actual: 4800, variance: -4 },
  { month: "فبراير", category: "مواد نظافة", planned: 5000, actual: 5200, variance: 4 },
  { month: "مارس", category: "مواد نظافة", planned: 5000, actual: 4600, variance: -8 },
  { month: "يناير", category: "مستلزمات مكتبية", planned: 8000, actual: 7500, variance: -6.25 },
  { month: "فبراير", category: "مستلزمات مكتبية", planned: 8000, actual: 9200, variance: 15 },
  { month: "مارس", category: "مستلزمات مكتبية", planned: 8000, actual: 8100, variance: 1.25 },
  { month: "يناير", category: "مواد غذائية", planned: 3000, actual: 3200, variance: 6.67 },
  { month: "فبراير", category: "مواد غذائية", planned: 3000, actual: 2800, variance: -6.67 },
  { month: "مارس", category: "مواد غذائية", planned: 3000, actual: 3500, variance: 16.67 },
]

export const mockReorderAlerts: ReorderAlert[] = [
  { id: "ALR-001", consumableId: "CSM-004", consumableName: "قهوة عربية", currentStock: 8, reorderLevel: 10, maxStock: 50, daysUntilStockout: 16, alertLevel: "تحذير", suggestedOrderQty: 30, estimatedCost: 3600, supplier: "مؤسسة الضيافة", leadTimeDays: 5 },
  { id: "ALR-002", consumableId: "CSM-006", consumableName: "مناشف ورقية", currentStock: 45, reorderLevel: 60, maxStock: 400, daysUntilStockout: 13, alertLevel: "حرج", suggestedOrderQty: 200, estimatedCost: 2400, supplier: "شركة النظافة المتكاملة", leadTimeDays: 3 },
  { id: "ALR-003", consumableId: "CSM-002", consumableName: "منظف أرضيات 5 لتر", currentStock: 18, reorderLevel: 15, maxStock: 80, daysUntilStockout: 21, alertLevel: "عادي", suggestedOrderQty: 50, estimatedCost: 2250, supplier: "شركة النظافة المتكاملة", leadTimeDays: 3 },
  { id: "ALR-004", consumableId: "CSM-010", consumableName: "كمامات N95", currentStock: 5, reorderLevel: 10, maxStock: 60, daysUntilStockout: 8, alertLevel: "حرج", suggestedOrderQty: 40, estimatedCost: 2600, supplier: "شركة المستلزمات الطبية", leadTimeDays: 7 },
]

export const getDispenseStatusColor = (status: DispenseRequestStatus) => {
  const map: Record<DispenseRequestStatus, string> = {
    "جديد": "bg-primary/15 text-primary border-primary/30",
    "قيد المراجعة": "bg-amber-500/15 text-amber-600 border-amber-500/30",
    "معتمد": "bg-warning/15 text-warning border-warning/30",
    "مصروف": "bg-success/15 text-success border-success/30",
    "مرفوض": "bg-destructive/15 text-destructive border-destructive/30",
  }
  return map[status]
}

export const getAlertLevelColor = (level: AlertLevel) => {
  const map: Record<AlertLevel, string> = {
    "عادي": "bg-success/15 text-success border-success/30",
    "تحذير": "bg-warning/15 text-warning border-warning/30",
    "حرج": "bg-destructive/15 text-destructive border-destructive/30",
  }
  return map[level]
}

export const getPriorityColor = (priority: string) => {
  const map: Record<string, string> = {
    "عادي": "bg-muted text-muted-foreground",
    "عاجل": "bg-warning/15 text-warning border-warning/30",
    "طارئ": "bg-destructive/15 text-destructive border-destructive/30",
  }
  return map[priority] || map["عادي"]
}

export const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR", maximumFractionDigits: 0 }).format(amount)

export const generateConsumableId = () => `CSM-${String(mockConsumables.length + Math.floor(Math.random() * 100) + 1).padStart(3, '0')}`
export const generateDispenseId = () => `DSP-${String(mockDispenseRequests.length + Math.floor(Math.random() * 100) + 1).padStart(3, '0')}`
