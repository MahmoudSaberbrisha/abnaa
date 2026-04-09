// Centralized types, constants, and utility functions for Asset Extended module
// Replaces direct imports from mockAssetExtended.ts for types/helpers

// ========== TYPES ==========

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
  rating: number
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

// ========== HELPER FUNCTIONS ==========

export const getPriorityColor = (p: string) => {
  switch (p) {
    case "عاجل": return "bg-destructive text-destructive-foreground"
    case "عالي": return "bg-warning text-warning-foreground"
    case "متوسط": return "bg-info text-info-foreground"
    case "منخفض": return "bg-muted text-muted-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getAcquisitionStatusColor = (status: string) => {
  switch (status) {
    case "مسودة": return "bg-muted text-muted-foreground"
    case "بانتظار الموافقة": return "bg-warning/15 text-warning border-warning/30"
    case "معتمد": return "bg-success/15 text-success border-success/30"
    case "مرفوض": return "bg-destructive/15 text-destructive border-destructive/30"
    case "أمر شراء": return "bg-primary/15 text-primary border-primary/30"
    case "مستلم": return "bg-info/15 text-info border-info/30"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getReceivingStatusColor = (status: string) => {
  switch (status) {
    case "قيد الفحص": return "bg-warning text-warning-foreground"
    case "مقبول": return "bg-success text-success-foreground"
    case "مرفوض": return "bg-destructive text-destructive-foreground"
    case "مُفعّل": return "bg-primary text-primary-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getMovementStatusColor = (status: string) => {
  switch (status) {
    case "معلق": return "bg-warning text-warning-foreground"
    case "معتمد": return "bg-success text-success-foreground"
    case "مرفوض": return "bg-destructive text-destructive-foreground"
    case "منفذ": return "bg-primary text-primary-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getWarrantyStatusColor = (status: string) => {
  switch (status) {
    case "ساري": return "bg-success text-success-foreground"
    case "منتهي": return "bg-muted text-muted-foreground"
    case "قريب الانتهاء": return "bg-warning text-warning-foreground"
    case "ملغى": return "bg-destructive text-destructive-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getCampaignStatusColor = (status: string) => {
  switch (status) {
    case "مخططة": return "bg-info text-info-foreground"
    case "قيد التنفيذ": return "bg-warning text-warning-foreground"
    case "مكتملة": return "bg-success text-success-foreground"
    case "ملغاة": return "bg-destructive text-destructive-foreground"
    case "معلقة": return "bg-muted text-muted-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

// Static reference data (taxonomy is configuration, not operational data)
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
