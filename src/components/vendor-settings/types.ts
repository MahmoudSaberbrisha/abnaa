export const documentCategories = [
  "سجل تجاري",
  "شهادة ضريبية",
  "عقد",
  "شهادة آيزو",
  "شهادة زكاة",
  "تأمينات اجتماعية",
  "رخصة بلدية",
  "أخرى",
] as const

export type DocumentCategory = typeof documentCategories[number]

export interface VendorDocument {
  id: string
  name: string
  sizeKb: number
  type: string
  uploadedAt: string
  category: DocumentCategory
}

export const qualificationStatuses = [
  "جديد",
  "مراجعة وثائق",
  "تقييم أولي",
  "معتمد",
  "مرفوض",
] as const

export type QualificationStatus = typeof qualificationStatuses[number]

export interface Vendor {
  id: string
  name: string
  type: string
  phone: string
  email: string
  address: string
  city: string
  rating: number
  status: "نشط" | "معلق" | "غير نشط"
  qualificationStatus: QualificationStatus
  specialization: string
  taxNumber: string
  crNumber: string
  contactPerson: string
  contactPhone: string
  bankName: string
  iban: string
  contractStart: string
  contractEnd: string
  paymentTerms: string
  notes: string
  documents?: VendorDocument[]
  createdAt: string
  totalOrders: number
  totalAmount: number
  evaluations: VendorEvaluation[]
}

export interface VendorEvaluation {
  id: string
  date: string
  qualityScore: number
  deliveryScore: number
  priceScore: number
  communicationScore: number
  overallScore: number
  evaluator: string
  notes: string
}

export type VendorFormData = Omit<Vendor, "id" | "createdAt" | "totalOrders" | "totalAmount" | "evaluations" | "rating">

export const qualificationStatusColors: Record<string, string> = {
  "جديد": "bg-muted text-muted-foreground",
  "مراجعة وثائق": "bg-primary/10 text-primary border-primary/20",
  "تقييم أولي": "bg-warning/10 text-warning border-warning/20",
  "معتمد": "bg-success/10 text-success border-success/20",
  "مرفوض": "bg-destructive/10 text-destructive border-destructive/20",
}

export const emptyVendorForm: VendorFormData = {
  name: "",
  type: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  status: "نشط",
  qualificationStatus: "جديد",
  specialization: "",
  taxNumber: "",
  crNumber: "",
  contactPerson: "",
  contactPhone: "",
  bankName: "",
  iban: "",
  contractStart: "",
  contractEnd: "",
  paymentTerms: "30 يوم",
  notes: "",
  documents: [],
}

export const vendorTypes = [
  "مورد أجهزة",
  "مورد أثاث",
  "مورد سيارات",
  "مورد تكييف",
  "مورد أجهزة وقرطاسية",
  "مقاول صيانة",
  "مزود خدمات تقنية",
  "مزود خدمات نظافة",
  "مورد مواد بناء",
  "أخرى",
]

export const paymentTermsOptions = [
  "فوري",
  "15 يوم",
  "30 يوم",
  "45 يوم",
  "60 يوم",
  "90 يوم",
]

export const cities = [
  "الرياض", "جدة", "مكة المكرمة", "المدينة المنورة",
  "الدمام", "الخبر", "الظهران", "أبها", "تبوك",
  "بريدة", "حائل", "الطائف", "نجران", "جازان",
]

export const statusColors: Record<string, string> = {
  "نشط": "bg-success/10 text-success border-success/20",
  "معلق": "bg-warning/10 text-warning border-warning/20",
  "غير نشط": "bg-muted text-muted-foreground",
}
