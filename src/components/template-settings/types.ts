export interface WorkflowStep {
  step: number
  action: string
  responsible: string
  sla_hours?: number
  status_label?: string
  requires_approval?: boolean
  notes?: string
}

export interface PrintTemplate {
  id: string
  code: string
  name: string
  category: TemplateCategory
  description: string
  fields: TemplateField[]
  lastUpdated: string
  version: string
  status: "مفعّل" | "مسودة" | "معطّل"
  requiresApproval: boolean
  signatories: string[]
  printSize: "A4" | "A5" | "Letter"
  orientation: "عمودي" | "أفقي"
  language: "عربي" | "إنجليزي" | "ثنائي"
  usageCount: number
  workflowSteps?: WorkflowStep[]
}

export interface TemplateField {
  id: string
  label: string
  type: "text" | "number" | "date" | "select" | "textarea" | "checkbox" | "file"
  required: boolean
  placeholder?: string
  options?: string[] // for select type
  width?: "full" | "half" | "third"
}

export type TemplateCategory = "استلام" | "عهدة" | "جرد" | "استبعاد" | "حركات" | "صيانة" | "تقارير" | "عام"

export const categoryConfig: Record<TemplateCategory, { icon: string; color: string; bgColor: string }> = {
  "استلام": { icon: "PackageCheck", color: "text-emerald-600", bgColor: "bg-emerald-500/10 border-emerald-500/20" },
  "عهدة": { icon: "Users", color: "text-blue-600", bgColor: "bg-blue-500/10 border-blue-500/20" },
  "جرد": { icon: "ClipboardList", color: "text-amber-600", bgColor: "bg-amber-500/10 border-amber-500/20" },
  "استبعاد": { icon: "Trash2", color: "text-rose-600", bgColor: "bg-rose-500/10 border-rose-500/20" },
  "حركات": { icon: "Archive", color: "text-violet-600", bgColor: "bg-violet-500/10 border-violet-500/20" },
  "صيانة": { icon: "FileCheck", color: "text-orange-600", bgColor: "bg-orange-500/10 border-orange-500/20" },
  "تقارير": { icon: "BookOpen", color: "text-sky-600", bgColor: "bg-sky-500/10 border-sky-500/20" },
  "عام": { icon: "FileText", color: "text-muted-foreground", bgColor: "bg-muted border-border/30" },
}

export const statusConfig: Record<string, { color: string }> = {
  "مفعّل": { color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" },
  "مسودة": { color: "bg-amber-500/10 text-amber-600 border-amber-500/20" },
  "معطّل": { color: "bg-muted text-muted-foreground border-border/30" },
}

export const fieldTypeLabels: Record<TemplateField["type"], string> = {
  text: "نص",
  number: "رقم",
  date: "تاريخ",
  select: "قائمة اختيار",
  textarea: "نص طويل",
  checkbox: "صح/خطأ",
  file: "مرفق",
}
