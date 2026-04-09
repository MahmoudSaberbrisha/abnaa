// Centralized types, constants, and utility functions for Procurement module
// Replaces direct imports from mockProcurement.ts for types/helpers

// ========== TYPES ==========
export type RequisitionStatus = "مسودة" | "بانتظار المراجعة" | "معتمد" | "مرفوض" | "محول لأمر شراء"
export type RequisitionPriority = "عاجل" | "عادي" | "منخفض"
export type RequisitionCategory = "تشغيلي" | "أصل رأسمالي"
export type POStatus = "مسودة" | "صادر" | "مستلم جزئياً" | "مستلم بالكامل" | "ملغي"
export type ContractStatus = "نشط" | "منتهي" | "قيد التجديد" | "ملغي"
export type ReceivingStatus = "بانتظار الاستلام" | "مستلم جزئياً" | "مستلم بالكامل" | "مرفوض"
export type ApprovalStage = "معد" | "مراجع" | "معتمد" | "معتمد نهائي"
export type NCRStatus = "مفتوح" | "قيد المعالجة" | "مغلق"
export type NCRSeverity = "منخفضة" | "متوسطة" | "عالية" | "حرجة"
export type NCRCorrectiveAction = "إعادة توريد" | "خصم من الفاتورة" | "استبدال" | "رفض كامل" | "قبول بتحفظ" | "أخرى"
export type ContractType = "عقد توريد سنوي" | "عقد صيانة" | "عقد توريد تقنية" | "عقد خدمات نظافة" | "عقد استشارات" | "عقد تشغيل" | "عقد إيجار" | "أخرى"

export interface RequisitionItem {
  name: string
  quantity: number
  unit: string
  estimatedPrice: number
  specifications?: string
}

export interface Requisition {
  id: string
  title: string
  department: string
  requester: string
  items: RequisitionItem[]
  priority: RequisitionPriority
  status: RequisitionStatus
  category: RequisitionCategory
  justification: string
  createdAt: string
  approvalStage: ApprovalStage
  totalEstimate: number
  stockAvailable?: boolean
  attachments?: string[]
  specifications?: string
}

export interface RFQQuoteItem {
  name: string
  quantity: number
  unit: string
  unitPrice: number
  total: number
}

export interface RFQQuote {
  id: string
  requisitionId: string
  vendor: string
  items: RFQQuoteItem[]
  totalAmount: number
  deliveryDays: number
  paymentTerms: string
  validUntil: string
  submittedAt: string
  selected: boolean
  rating: number
  notes?: string
}

export interface SelectionMinutes {
  id: string
  requisitionId: string
  date: string
  committee: string[]
  selectedVendor: string
  justification: string
  quotes: string[]
  approvedBy: string
}

export interface POItem {
  name: string
  quantity: number
  unit: string
  unitPrice: number
  total: number
}

export interface PurchaseOrder {
  id: string
  requisitionId: string
  vendor: string
  items: POItem[]
  status: POStatus
  totalAmount: number
  createdAt: string
  expectedDelivery: string
  actualDelivery?: string
  paymentTerms: string
  approvedBy: string
  deliveryTerms?: string
  category: RequisitionCategory
  otdStatus?: "في الموعد" | "متأخر" | "مبكر"
}

export interface PaymentMilestone {
  id: string
  description: string
  percentage: number
  amount: number
  dueDate: string
  status: "بانتظار" | "مستحق" | "مدفوع" | "متأخر"
  paidDate?: string
  invoiceNumber?: string
}

export interface PenaltyClause {
  id: string
  condition: string
  penaltyType: "نسبة" | "مبلغ ثابت"
  value: number
  maxCap?: number
  applied: boolean
  appliedAmount?: number
  notes?: string
}

export interface ContractRenewalRecord {
  id: string
  renewalDate: string
  previousEndDate: string
  newEndDate: string
  previousValue: number
  newValue: number
  approvedBy: string
  notes?: string
}

export interface VendorContract {
  id: string
  vendor: string
  type: ContractType
  startDate: string
  endDate: string
  value: number
  status: ContractStatus
  rating: number
  contactPerson: string
  phone: string
  email?: string
  scope: string
  paymentSchedule: PaymentMilestone[]
  penalties: PenaltyClause[]
  guaranteeAmount: number
  guaranteeType: "ضمان بنكي" | "شيك مصدق" | "كفالة ائتمانية" | "بدون ضمان"
  guaranteeExpiry?: string
  linkedPOs: string[]
  renewalHistory: ContractRenewalRecord[]
  paymentTerms?: string
  autoRenew?: boolean
  terminationClause?: string
}

export interface ReceiptItem {
  name: string
  orderedQty: number
  receivedQty: number
  unit: string
  condition: "جيد" | "تالف" | "مرفوض"
  unitPrice?: number
  invoiceUnitPrice?: number
}

export interface QualityCheck {
  item: string
  passed: boolean
  notes?: string
}

export interface GoodsReceipt {
  id: string
  poId: string
  vendor: string
  receivedDate: string
  receivedBy: string
  status: ReceivingStatus
  items: ReceiptItem[]
  invoiceNumber?: string
  invoiceAmount?: number
  matchStatus: "مطابق" | "فرق في الكمية" | "فرق في السعر" | "بانتظار الفاتورة"
  notes?: string
  qualityChecklist?: QualityCheck[]
  ncrId?: string
}

export interface NCRItem {
  name: string
  orderedQty: number
  receivedQty: number
  issue: string
}

export interface NCR {
  id: string
  grnId: string
  poId: string
  vendor: string
  type: "فرق كمية" | "فرق سعر" | "تالف" | "غير مطابق للمواصفات"
  severity: NCRSeverity
  description: string
  status: NCRStatus
  createdAt: string
  resolvedAt?: string
  resolution?: string
  correctiveAction?: NCRCorrectiveAction
  assignedTo?: string
  deadline?: string
  items: NCRItem[]
  autoGenerated?: boolean
}

export interface ApprovalRecord {
  id: string
  requisitionId: string
  stage: ApprovalStage
  approver: string
  action: "موافقة" | "رفض" | "إعادة" | "بانتظار"
  date: string
  comments?: string
  amountLimit?: number
}

export interface ThreeWayMatch {
  poId: string
  grnId: string
  invoiceNumber: string
  poAmount: number
  grnAmount: number
  invoiceAmount: number
  qtyMatch: boolean
  priceMatch: boolean
  overallStatus: "مطابق" | "فرق بسيط" | "فرق جوهري"
  variance: number
  variancePercent: number
}

// ========== UTILITY FUNCTIONS ==========
export const formatCurrency = (value: number) => {
  return value.toLocaleString('ar-SA') + ' ريال'
}

export const formatDate = (dateStr: string) => {
  if (!dateStr) return "—"
  return new Date(dateStr).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })
}

export const getRequisitionStatusColor = (status: string) => {
  switch (status) {
    case "مسودة": return "bg-muted text-muted-foreground"
    case "بانتظار المراجعة": return "bg-warning/15 text-warning border-warning/30"
    case "معتمد": return "bg-success/15 text-success border-success/30"
    case "مرفوض": return "bg-destructive/15 text-destructive border-destructive/30"
    case "محول لأمر شراء": return "bg-primary/15 text-primary border-primary/30"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getPOStatusColor = (status: string) => {
  switch (status) {
    case "مسودة": return "bg-muted text-muted-foreground"
    case "صادر": return "bg-info/15 text-info border-info/30"
    case "مستلم جزئياً": return "bg-warning/15 text-warning border-warning/30"
    case "مستلم بالكامل": return "bg-success/15 text-success border-success/30"
    case "ملغي": return "bg-destructive/15 text-destructive border-destructive/30"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getMatchStatusColor = (status: string) => {
  switch (status) {
    case "مطابق": return "bg-success/15 text-success border-success/30"
    case "فرق بسيط": return "bg-warning/15 text-warning border-warning/30"
    case "فرق جوهري": return "bg-destructive/15 text-destructive border-destructive/30"
    case "بانتظار الفاتورة": return "bg-muted text-muted-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getNCRStatusColor = (status: string) => {
  switch (status) {
    case "مفتوح": return "bg-destructive/15 text-destructive border-destructive/30"
    case "قيد المعالجة": return "bg-warning/15 text-warning border-warning/30"
    case "مغلق": return "bg-success/15 text-success border-success/30"
    default: return "bg-muted text-muted-foreground"
  }
}

export const getContractStatusColor = (status: string) => {
  switch (status) {
    case "نشط": return "bg-success/15 text-success border-success/30"
    case "منتهي": return "bg-muted text-muted-foreground"
    case "قيد التجديد": return "bg-warning/15 text-warning border-warning/30"
    case "ملغي": return "bg-destructive/15 text-destructive border-destructive/30"
    default: return "bg-muted text-muted-foreground"
  }
}

