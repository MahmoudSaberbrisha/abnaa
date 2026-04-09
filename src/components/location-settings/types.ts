export interface AssetLocation {
  id: string
  code: string
  name: string
  branch: string
  floor: string
  room: string
  type: LocationType
  capacity: number
  assetCount: number
  status: "نشط" | "غير نشط" | "صيانة"
  responsiblePerson: string
}

export type LocationType = "مكتب" | "مستودع" | "قاعة" | "غرفة خدمية" | "موقف" | "مختبر" | "ورشة" | "أخرى"

export const locationTypes: LocationType[] = [
  "مكتب", "مستودع", "قاعة", "غرفة خدمية", "موقف", "مختبر", "ورشة", "أخرى"
]

export const locationTypeColors: Record<string, string> = {
  "مكتب": "bg-blue-500/10 text-blue-600 border-blue-200",
  "مستودع": "bg-amber-500/10 text-amber-600 border-amber-200",
  "قاعة": "bg-emerald-500/10 text-emerald-600 border-emerald-200",
  "غرفة خدمية": "bg-purple-500/10 text-purple-600 border-purple-200",
  "موقف": "bg-slate-500/10 text-slate-600 border-slate-200",
  "مختبر": "bg-cyan-500/10 text-cyan-600 border-cyan-200",
  "ورشة": "bg-orange-500/10 text-orange-600 border-orange-200",
  "أخرى": "bg-muted text-muted-foreground",
}

export const statusColors: Record<string, string> = {
  "نشط": "bg-success/10 text-success border-success/20",
  "غير نشط": "bg-muted text-muted-foreground",
  "صيانة": "bg-amber-500/10 text-amber-600 border-amber-200",
}

export type LocationFormData = Omit<AssetLocation, "id" | "assetCount">

export const emptyLocationForm: LocationFormData = {
  code: "",
  name: "",
  branch: "",
  floor: "",
  room: "",
  type: "مكتب",
  capacity: 0,
  status: "نشط",
  responsiblePerson: "",
}

export const branches = [
  "المقر الرئيسي", "فرع جدة", "فرع الدمام", "فرع المدينة المنورة"
]


export const floors = [
  "الطابق الأرضي", "الطابق الأول", "الطابق الثاني", "الطابق الثالث", "السطح", "البدروم"
]
