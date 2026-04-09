// Centralized types, constants, and utility functions for Fixed Assets module
// Replaces direct imports from mockAssets.ts for types/helpers

// ========== TYPES ==========
export interface AssetSubUnit {
  unitId: string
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
  usefulLife: number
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
  downtime?: number
  mttr?: number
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

// ========== CONSTANTS ==========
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

// ========== UTILITY FUNCTIONS ==========
export const formatCurrency = (value: number) => {
  return value.toLocaleString('ar-SA') + ' ريال'
}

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

export const getConditionColor = (condition: string) => {
  switch (condition) {
    case "ممتاز": return "bg-success text-success-foreground"
    case "جيد جداً": return "bg-success/80 text-success-foreground"
    case "جيد": return "bg-info text-info-foreground"
    case "مقبول": return "bg-warning text-warning-foreground"
    case "يحتاج صيانة": return "bg-warning text-warning-foreground"
    case "تالف": return "bg-destructive text-destructive-foreground"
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

// ========== DB → UI MAPPER ==========
// Maps Supabase `assets` row to the legacy Asset interface used by UI components
export function mapDbAssetToUi(row: Record<string, unknown>): Asset {
  return {
    id: (row.asset_number as string) || (row.id as string),
    name: (row.name as string) || "",
    category: (row.category as string) || "",
    subCategory: (row.sub_category as string) || "",
    serialNumber: (row.serial_number as string) || "",
    barcode: (row.barcode as string) || "",
    location: (row.location as string) || "",
    department: (row.department as string) || "",
    user: (row.custodian as string) || "",
    purchaseDate: (row.purchase_date as string) || "",
    purchaseValue: (row.acquisition_cost as number) || 0,
    currentValue: (row.current_value as number) || 0,
    salvageValue: (row.salvage_value as number) || 0,
    usefulLife: (row.useful_life_years as number) || 5,
    depreciationMethod: ((row.depreciation_method as string) || "straight-line") as Asset["depreciationMethod"],
    depreciationRate: (row.useful_life_years as number) ? 100 / (row.useful_life_years as number) : 20,
    accumulatedDepreciation: (row.accumulated_depreciation as number) || 0,
    acquisitionType: ((row.acquisition_source as string) || "شراء") as Asset["acquisitionType"],
    status: ((row.status as string) || "نشط") as Asset["status"],
    condition: ((row.condition as string) || "جيد") as Asset["condition"],
    lifecycleStage: "تشغيل" as Asset["lifecycleStage"],
    warrantyExpiry: (row.warranty_expiry as string) || "",
    lastMaintenanceDate: "",
    nextMaintenanceDate: "",
    manufacturer: (row.manufacturer as string) || "",
    model: (row.model as string) || "",
    invoiceNumber: (row.purchase_order_number as string) || "",
    supplier: (row.supplier as string) || "",
    notes: (row.notes as string) || "",
    createdAt: (row.created_at as string) || "",
    image: (row.image_url as string) || undefined,
    quantity: (row.quantity as number) || 1,
    branch: (row.building as string) || "المقر الرئيسي",
    costCenter: (row.classification_code as string) || "",
  }
}
