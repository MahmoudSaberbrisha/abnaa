// Types and helpers for Facilities Management — extracted from mockFacilities

// ============ Types ============

export type TicketPriority = "P1" | "P2" | "P3"
export type TicketStatus = "جديد" | "قيد التشخيص" | "محول لأمر عمل" | "محول لمقاول" | "مغلق"
export type WOStatus = "مفتوح" | "قيد التشخيص" | "مُسنَد" | "قيد التنفيذ" | "اختبار تشغيل" | "بانتظار الإقفال" | "مغلق"
export type MaintenanceType = "وقائية" | "تصحيحية" | "طارئة"
export type FaultCategory = "كهرباء" | "تكييف" | "سباكة" | "نجارة" | "عام" | "مصاعد" | "إنذار حريق" | "شبكات"
export type SLALevel = "عادي" | "مستعجل" | "طوارئ"
export type VendorStatus = "نشط" | "معلق" | "منتهي"

export interface FacilityRoom {
  name: string
  floor: number
  type: "مكتب" | "قاعة" | "مستودع" | "مطبخ" | "دورة مياه" | "ممر" | "غرفة فنية" | "أخرى"
  area: number
  capacity?: number
}

export interface FacilityDocument {
  name: string
  type: "رخصة" | "عقد إيجار" | "تأمين" | "شهادة سلامة" | "مخطط" | "أخرى"
  issueDate: string
  expiryDate: string
  status: "ساري" | "منتهي" | "قيد التجديد"
}

export interface FacilityContact {
  name: string
  role: string
  phone: string
  email: string
}

export interface FacilityLocation {
  region: string
  city: string
  neighborhood: string
  street: string
  postalCode?: string
  lat?: number
  lng?: number
}

export interface Facility {
  id: string
  name: string
  type: "إداري" | "تعليمي" | "مستودع" | "فعاليات" | "سكني" | "تجاري" | "صناعي"
  location: string
  address: string
  facilityLocation?: FacilityLocation
  gpsCoords?: string
  area: number
  builtUpArea: number
  landArea: number
  floors: number
  rooms: FacilityRoom[]
  status: "تشغيلي" | "صيانة" | "متوقف"
  condition: "ممتاز" | "جيد" | "مقبول" | "يحتاج صيانة" | "سيء"
  constructionYear: number
  manager: string
  contacts: FacilityContact[]
  systems: string[]
  documents: FacilityDocument[]
  lastInspection: string
  nextInspection: string
  occupancyRate: number
  monthlyOperatingCost: number
  notes: string
}

export interface Ticket {
  id: string
  formNumber?: string
  title: string
  description: string
  source: "بلاغ إدارة" | "تفتيش" | "تنبيه نظام" | "PM مجدول"
  priority: TicketPriority
  status: TicketStatus
  facility: string
  location: string
  category: FaultCategory
  reportedBy: string
  reporterDepartment?: string
  reporterPhone?: string
  reporterEmployeeId?: string
  reportedAt: string
  dateTime?: string
  images?: string[]
  impact: string
  impactScope?: "محدود" | "متوسط" | "واسع"
  assignedTo?: string
  assignedTeam?: string
  relatedWO?: string
  receivedBy?: string
  receivedAt?: string
  reviewedBy?: string
  reviewedAt?: string
  approvedBy?: string
  approvedAt?: string
  workflowStep?: "استقبال" | "تصنيف" | "إصدار أمر عمل" | "تنفيذ" | "فحص وتشغيل" | "إغلاق"
  estimatedCompletionDate?: string
  actualCompletionDate?: string
  closureNotes?: string
  satisfactionRating?: number
  escalationLevel?: number
  escalatedAt?: string
  escalatedTo?: string
  escalationReason?: string
  isEscalated?: boolean
  notes?: string
}

export interface WorkOrder {
  id: string
  ticketId: string
  title: string
  description: string
  type: MaintenanceType
  category: FaultCategory
  priority: TicketPriority
  status: WOStatus
  facility: string
  location: string
  slaLevel: SLALevel
  slaResponseTime: number
  slaResolutionTime: number
  assignedTo: string
  team: string
  createdAt: string
  startedAt?: string
  completedAt?: string
  closedAt?: string
  estimatedCost: number
  actualCost: number
  materialsUsed: { name: string; qty: number; cost: number }[]
  safetyChecks: { item: string; checked: boolean }[]
  testResult?: string
  beforeNotes?: string
  afterNotes?: string
  rootCause?: string
  correctiveAction?: string
  isRepeatFailure: boolean
  repeatCount: number
}

export type PMCategory = "تكييف وتبريد" | "كهرباء" | "سباكة" | "مصاعد" | "سلامة وإطفاء" | "مولدات" | "نظافة عامة" | "أنظمة ذكية" | "هيكل المبنى"
export type PMPriority = "حرج" | "مهم" | "عادي"

export interface PMChecklistItem {
  item: string
  completed: boolean
  completedBy?: string
  completedAt?: string
  notes?: string
}

export interface PMExecutionLog {
  date: string
  executedBy: string
  duration: number
  completedItems: number
  totalItems: number
  result: "مكتمل" | "جزئي" | "لم يُنفَّذ"
  notes?: string
  findings?: string
}

export interface PMApproval {
  stage: "إعداد" | "مراجعة" | "اعتماد" | "استلام/إقفال"
  name?: string
  role?: string
  signature?: string
  date?: string
  status: "معلق" | "معتمد" | "مرفوض"
}

export type PMWorkflowStep = "إعداد" | "مراجعة" | "اعتماد" | "تنفيذ" | "إقفال"

export interface PMPlan {
  id: string
  formNumber?: string
  title: string
  description: string
  asset: string
  facility: string
  location?: string
  category: PMCategory
  priority: PMPriority
  frequency: "يومي" | "أسبوعي" | "شهري" | "ربع سنوي" | "نصف سنوي" | "سنوي"
  period?: string
  maintenanceType?: string
  estimatedDuration: number
  checklist: PMChecklistItem[]
  lastExecuted?: string
  nextDue: string
  assignedTo: string
  responsiblePerson?: string
  status: "نشط" | "متأخر" | "معلق"
  compliance: number
  completionPercentage?: number
  executionLog: PMExecutionLog[]
  safetyRequirements: string[]
  toolsRequired: string[]
  spareParts: string[]
  expectedParts?: string[]
  notes?: string
  approvals?: PMApproval[]
  workflowStep?: PMWorkflowStep
  createdAt: string
}

export interface VendorDocument {
  name: string
  type: "سجل تجاري" | "شهادة ضريبية" | "تأمين" | "رخصة مهنية" | "شهادة سلامة" | "عقد" | "ضمان بنكي" | "أخرى"
  number?: string
  issueDate: string
  expiryDate: string
  status: "ساري" | "منتهي" | "قيد التجديد"
}

export interface VendorBankInfo {
  bankName: string
  iban: string
  accountName: string
}

export interface Vendor {
  id: string
  name: string
  nameEn?: string
  serviceScope: string[]
  category: "صيانة" | "نظافة" | "أمن" | "تقنية" | "لوجستيات" | "استشارات" | "أخرى"
  classification: "أ" | "ب" | "ج"
  crNumber?: string
  taxNumber?: string
  city?: string
  address?: string
  website?: string
  contractStart: string
  contractEnd: string
  contractValue?: number
  paymentTerms?: "شهري" | "ربع سنوي" | "نصف سنوي" | "سنوي" | "حسب الإنجاز"
  slaResponse: number
  slaResolution: number
  status: VendorStatus
  rating: number
  completedJobs: number
  avgResponseTime: number
  complaints: number
  contactPerson: string
  phone: string
  email: string
  secondaryContact?: string
  secondaryPhone?: string
  secondaryEmail?: string
  documents: VendorDocument[]
  bankInfo?: VendorBankInfo
  notes?: string
}

export interface KPI {
  label: string
  value: number
  target: number
  unit: string
  trend: "up" | "down" | "stable"
  trendValue: string
}

// ============ Helpers ============

export const getTicketStatusColor = (status: TicketStatus) => {
  const map: Record<TicketStatus, string> = {
    "جديد": "bg-info text-info-foreground",
    "قيد التشخيص": "bg-warning text-warning-foreground",
    "محول لأمر عمل": "bg-primary text-primary-foreground",
    "محول لمقاول": "bg-secondary text-secondary-foreground",
    "مغلق": "bg-muted text-muted-foreground",
  }
  return map[status] || "bg-muted text-muted-foreground"
}

export const getWOStatusColor = (status: WOStatus) => {
  const map: Record<WOStatus, string> = {
    "مفتوح": "bg-info text-info-foreground",
    "قيد التشخيص": "bg-warning text-warning-foreground",
    "مُسنَد": "bg-accent text-accent-foreground",
    "قيد التنفيذ": "bg-primary text-primary-foreground",
    "اختبار تشغيل": "bg-secondary text-secondary-foreground",
    "بانتظار الإقفال": "bg-warning text-warning-foreground",
    "مغلق": "bg-muted text-muted-foreground",
  }
  return map[status] || "bg-muted text-muted-foreground"
}

export const getPriorityBadge = (p: TicketPriority) => {
  const map: Record<TicketPriority, string> = {
    "P1": "bg-destructive text-destructive-foreground",
    "P2": "bg-warning text-warning-foreground",
    "P3": "bg-success text-success-foreground",
  }
  return map[p]
}

export const getPriorityLabel = (p: TicketPriority) => {
  const map: Record<TicketPriority, string> = {
    "P1": "عاجل",
    "P2": "متوسط",
    "P3": "عادي",
  }
  return map[p]
}

export const formatDate = (d: string) => {
  if (!d) return "—"
  return new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric" })
}

export const formatDateTime = (d: string) => {
  if (!d) return "—"
  return new Date(d).toLocaleDateString("ar-SA", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

export const formatCurrencySAR = (v: number) => v.toLocaleString("ar-SA") + " ريال"
