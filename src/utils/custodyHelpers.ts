// Centralized types, constants, and utility functions for Custody module
// Replaces direct imports from mockCustodyDetails.ts for types/helpers

// ========== TYPES ==========

export type CustodyType = "أصل ثابت" | "جهاز إلكتروني" | "مفتاح/بطاقة" | "أدوات" | "أثاث" | "مركبة"
export type HandoverStatus = "نشط" | "مُرجع" | "تالف" | "مفقود" | "محوّل"
export type ReturnCondition = "ممتاز" | "جيد" | "مقبول" | "تالف"
export type CustodyAlertType = "انتهاء مدة" | "صيانة مستحقة" | "عهدة متأخرة" | "تفتيش مطلوب" | "ضمان قارب على الانتهاء"
export type TransferReason = "نقل إداري" | "ترقية" | "إعارة مؤقتة" | "إحلال" | "إعادة توزيع"

export interface CustodyDefinition {
  id: string
  type: CustodyType
  name: string
  description: string
  returnPolicy: string
  maxDuration: string
  requiresApproval: boolean
  inspectionRequired: boolean
  depreciationCategory?: string
  insuranceRequired?: boolean
  maintenanceCycle?: string
  responsibleDept?: string
}

export interface CustodyHandover {
  id: string
  assetId: string
  assetName: string
  assetType: CustodyType
  employeeId: string
  employeeName: string
  department: string
  handoverDate: string
  expectedReturn?: string
  status: HandoverStatus
  handedBy: string
  serialNumber?: string
  condition: ReturnCondition
  acknowledgment: boolean
  notes?: string
  inventoryItemId?: string
  location?: string
  approvedBy?: string
  approvalDate?: string
}

export interface CustodyReturn {
  id: string
  handoverId: string
  assetId: string
  assetName: string
  employeeName: string
  returnDate: string
  receivedBy: string
  conditionBefore: ReturnCondition
  conditionAfter: ReturnCondition
  damageNotes?: string
  inspected: boolean
  inspectedBy?: string
}

export interface CustodyTransfer {
  id: string
  handoverId: string
  assetId: string
  assetName: string
  fromEmployeeId: string
  fromEmployeeName: string
  fromDepartment: string
  toEmployeeId: string
  toEmployeeName: string
  toDepartment: string
  transferDate: string
  reason: TransferReason
  approvedBy: string
  condition: ReturnCondition
  notes?: string
}

export interface EmployeeCustodyCard {
  employeeId: string
  employeeName: string
  department: string
  jobTitle: string
  totalItems: number
  activeItems: number
  returnedItems: number
  items: CustodyHandover[]
}

export interface CustodyAlert {
  id: string
  type: CustodyAlertType
  handoverId: string
  assetName: string
  employeeName: string
  message: string
  dueDate: string
  severity: "عالي" | "متوسط" | "منخفض"
  acknowledged: boolean
  escalated?: boolean
  escalatedTo?: string
  actionTaken?: string
}

// ========== HELPER FUNCTIONS ==========

export const getHandoverStatusColor = (status: HandoverStatus) => {
  const map: Record<HandoverStatus, string> = {
    "نشط": "bg-success/15 text-success border-success/30",
    "مُرجع": "bg-primary/15 text-primary border-primary/30",
    "تالف": "bg-destructive/15 text-destructive border-destructive/30",
    "مفقود": "bg-destructive/15 text-destructive border-destructive/30",
    "محوّل": "bg-warning/15 text-warning border-warning/30",
  }
  return map[status]
}

export const getConditionColor = (condition: ReturnCondition) => {
  const map: Record<ReturnCondition, string> = {
    "ممتاز": "bg-success/15 text-success border-success/30",
    "جيد": "bg-primary/15 text-primary border-primary/30",
    "مقبول": "bg-warning/15 text-warning border-warning/30",
    "تالف": "bg-destructive/15 text-destructive border-destructive/30",
  }
  return map[condition]
}

export const getAlertSeverityColor = (severity: string) => {
  const map: Record<string, string> = {
    "عالي": "bg-destructive/15 text-destructive border-destructive/30",
    "متوسط": "bg-warning/15 text-warning border-warning/30",
    "منخفض": "bg-muted text-muted-foreground",
  }
  return map[severity] || "bg-muted text-muted-foreground"
}

export const formatDate = (date: string) => {
  if (!date) return "—"
  return new Intl.DateTimeFormat("ar-SA", { year: "numeric", month: "short", day: "numeric" }).format(new Date(date))
}

// Mock data removed — all data now comes from DB hooks
