// Centralized types, constants, and utility functions for Inventory module
// Replaces direct imports from mockInventory.ts for types/helpers

// ========== TYPES ==========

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

// ========== HELPER FUNCTIONS ==========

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

// Mock data removed — all data now comes from DB hooks
