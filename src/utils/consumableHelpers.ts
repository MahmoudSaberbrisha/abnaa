// Centralized types, constants, and utility functions for Consumables module
// Replaces direct imports from mockConsumables.ts for types/helpers

// ========== TYPES ==========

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

// ========== HELPER FUNCTIONS ==========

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

export const generateConsumableId = () => `CSM-${String(Math.floor(Math.random() * 900) + 100).padStart(3, '0')}`
export const generateDispenseId = () => `DSP-${String(Math.floor(Math.random() * 900) + 100).padStart(3, '0')}`

// Mock data removed — all data now comes from DB hooks
