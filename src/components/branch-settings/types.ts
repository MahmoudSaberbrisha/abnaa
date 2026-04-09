import { FacilityLocation } from "@/utils/facilitiesHelpers"

export interface BranchDocument {
  id: string
  name: string
  size: number
  type: string
  category: BranchDocCategory
  expiryDate?: string
  addedAt: string
  file?: File
}

export type BranchDocCategory = 
  | "سجل تجاري"
  | "رخصة بلدية"
  | "شهادة الدفاع المدني"
  | "عقد إيجار"
  | "تأمين"
  | "شهادة زكاة"
  | "أخرى"

export const branchDocCategories: BranchDocCategory[] = [
  "سجل تجاري",
  "رخصة بلدية",
  "شهادة الدفاع المدني",
  "عقد إيجار",
  "تأمين",
  "شهادة زكاة",
  "أخرى",
]

export interface Branch {
  id: string
  name: string
  code: string
  city: string
  address: string
  manager: string
  phone: string
  email: string
  fax: string
  postalCode: string
  latitude: string
  longitude: string
  type: BranchType
  status: "نشط" | "غير نشط"
  employeeCount: number
  assetCount: number
  openingDate: string
  workingHours: string
  notes: string
  createdAt: string
  facilityLocation?: FacilityLocation
  documents: BranchDocument[]
}

export type BranchType = "مقر رئيسي" | "فرع" | "مستودع" | "موقع مشروع"

export const branchTypes: BranchType[] = ["مقر رئيسي", "فرع", "مستودع", "موقع مشروع"]

export type BranchFormData = Omit<Branch, "id" | "createdAt" | "assetCount">

export const emptyBranchForm: BranchFormData = {
  name: "",
  code: "",
  city: "",
  address: "",
  manager: "",
  phone: "",
  email: "",
  fax: "",
  postalCode: "",
  latitude: "",
  longitude: "",
  type: "فرع",
  status: "نشط",
  employeeCount: 0,
  openingDate: "",
  workingHours: "08:00 - 16:00",
  notes: "",
  facilityLocation: {
    region: "",
    city: "",
    neighborhood: "",
    street: "",
    postalCode: "",
    lat: undefined,
    lng: undefined,
  },
  documents: [],
}

export const cities = [
  "الرياض", "جدة", "مكة المكرمة", "المدينة المنورة",
  "الدمام", "الخبر", "الظهران", "أبها", "تبوك",
  "بريدة", "حائل", "الطائف", "نجران", "جازان",
]

export const statusColors: Record<string, string> = {
  "نشط": "bg-success/10 text-success border-success/20",
  "غير نشط": "bg-muted text-muted-foreground",
}

export const branchTypeColors: Record<string, string> = {
  "مقر رئيسي": "bg-primary/10 text-primary border-primary/20",
  "فرع": "bg-blue-500/10 text-blue-600 border-blue-200",
  "مستودع": "bg-amber-500/10 text-amber-600 border-amber-200",
  "موقع مشروع": "bg-purple-500/10 text-purple-600 border-purple-200",
}
