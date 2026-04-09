// cache-bust
import { useState, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { toast } from "@/components/ui/sonner"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { StatCard } from "@/components/StatCard"
import {
  FileText, Plus, Pencil, Eye, Printer, Download, Copy, Trash2,
  ClipboardList, FileCheck, PackageCheck, Archive, Users, Search,
  CheckCircle2, XCircle, Clock, Layers, FileSignature, Stamp,
  LayoutTemplate, Settings, Hash, Calendar, Shield,
  ChevronLeft, ArrowUpDown, Tag, BookOpen, Sparkles, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { TemplateFormDialog } from "@/components/template-settings/TemplateFormDialog"
import { TemplateAIPanel } from "@/components/template-settings/TemplateAIPanel"
import { PrintTemplate, TemplateCategory, TemplateField, WorkflowStep } from "@/components/template-settings/types"
import { ConfirmDialog } from "@/components/ConfirmDialog"
// ─── Icon Maps ───
const categoryIcons: Record<TemplateCategory, any> = {
  "استلام": PackageCheck, "عهدة": Users, "جرد": ClipboardList, "استبعاد": Trash2,
  "حركات": Archive, "صيانة": FileCheck, "تقارير": BookOpen, "عام": FileText,
}
const categoryColors: Record<TemplateCategory, { color: string; bg: string }> = {
  "استلام": { color: "text-emerald-600", bg: "bg-emerald-500/10 border-emerald-500/20" },
  "عهدة": { color: "text-blue-600", bg: "bg-blue-500/10 border-blue-500/20" },
  "جرد": { color: "text-amber-600", bg: "bg-amber-500/10 border-amber-500/20" },
  "استبعاد": { color: "text-rose-600", bg: "bg-rose-500/10 border-rose-500/20" },
  "حركات": { color: "text-violet-600", bg: "bg-violet-500/10 border-violet-500/20" },
  "صيانة": { color: "text-orange-600", bg: "bg-orange-500/10 border-orange-500/20" },
  "تقارير": { color: "text-sky-600", bg: "bg-sky-500/10 border-sky-500/20" },
  "عام": { color: "text-muted-foreground", bg: "bg-muted border-border/30" },
}
const statusIcons: Record<string, { color: string; icon: any }> = {
  "مفعّل": { color: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20", icon: CheckCircle2 },
  "مسودة": { color: "bg-amber-500/10 text-amber-600 border-amber-500/20", icon: Clock },
  "معطّل": { color: "bg-muted text-muted-foreground border-border/30", icon: XCircle },
}

// ─── Convert legacy string[] fields to TemplateField[] ───
const toTemplateFields = (fields: string[] | TemplateField[]): TemplateField[] => {
  if (fields.length === 0) return []
  if (typeof fields[0] === "string") {


    return (fields as string[]).map((label, i) => ({
      id: crypto.randomUUID(), label, type: "text" as const, required: i < 3, width: "half" as const,
    }))
  }
  return fields as TemplateField[]
}

// ─── Initial Data ───
const initialTemplates: PrintTemplate[] = [
  {
    id: "TPL-001", code: "F-AST-01", name: "محضر استلام أصل ثابت جديد", category: "استلام",
    description: "نموذج استلام وفحص الأصل الجديد من المورد مع قائمة التحقق الشاملة وتوثيق الحالة الفنية والفئة والموقع",
    fields: toTemplateFields(["اسم الأصل", "كود الأصل", "الفئة", "المورد", "رقم أمر الشراء", "تاريخ الاستلام", "الموقع", "مسؤول الاستلام", "حالة الفحص", "الملحقات والإكسسوارات", "الرقم التسلسلي", "الضمان", "صور التوثيق", "ملاحظات"]),
    lastUpdated: "2025-02-28", version: "4.0", status: "مفعّل", requiresApproval: true,
    signatories: ["المستلم", "مسؤول المستودع", "مدير الأصول", "المدير المالي"],
    printSize: "A4", orientation: "عمودي", language: "ثنائي", usageCount: 347,
    workflowSteps: [
      { step: 1, action: "استلام من المورد", responsible: "سلسلة الإمداد" },
      { step: 2, action: "فحص وتحقق", responsible: "لجنة الفحص" },
      { step: 3, action: "تكويد وترميز", responsible: "إدارة الأصول" },
      { step: 4, action: "تسجيل في النظام", responsible: "المحاسبة" },
      { step: 5, action: "اعتماد نهائي", responsible: "المدير المالي" },
    ]
  },
  {
    id: "TPL-002", code: "F-AST-02", name: "سجل صرف أصل ثابت للموظف/عهدة", category: "عهدة",
    description: "نموذج تسليم أصل لموظف أو قسم مع التوقيعات اللازمة وإقرار المسؤولية وتوثيق حالة الأصل والملحقات",
    fields: toTemplateFields(["رقم الأصل", "وصف الأصل", "الفئة", "المستلم", "رقم الموظف", "الجهة/القسم", "الموقع", "تاريخ التسليم", "حالة الأصل عند التسليم", "الملحقات والإكسسوارات", "إقرار المسؤولية", "ملاحظات"]),
    lastUpdated: "2025-02-20", version: "3.0", status: "مفعّل", requiresApproval: true,
    signatories: ["المسلّم", "المستلم", "مدير القسم", "مدير الأصول"],
    printSize: "A4", orientation: "عمودي", language: "عربي", usageCount: 512,
    workflowSteps: [
      { step: 1, action: "تغيير بطاقة العهدة", responsible: "إدارة الأصول" },
      { step: 2, action: "تجهيز وتسليم", responsible: "سلسلة الإمداد" },
      { step: 3, action: "استلام وتوقيع", responsible: "الموظف" },
      { step: 4, action: "تحديث السجلات", responsible: "سلسلة الإمداد" },
      { step: 5, action: "مراجعة واعتماد", responsible: "المشرف" },
    ]
  },
  {
    id: "TPL-003", code: "F-AST-03", name: "سجل جرد الأصول الثابتة", category: "جرد",
    description: "نموذج تسجيل نتائج الجرد الدوري مع فروقات المطابقة وتقييم حالة الأصول وقيمها",
    fields: toTemplateFields(["رقم حملة الجرد", "فترة الجرد", "الموقع", "كود الأصل", "اسم الأصل", "القيمة الدفترية", "الحالة الفعلية", "موجود/غير موجود", "المسؤول", "الفروقات", "صور التوثيق", "التوصيات", "ملاحظات"]),
    lastUpdated: "2025-01-15", version: "4.0", status: "مفعّل", requiresApproval: true,
    signatories: ["رئيس لجنة الجرد", "عضو اللجنة", "مدير الأصول", "المدير المالي"],
    printSize: "A4", orientation: "أفقي", language: "ثنائي", usageCount: 156,
    workflowSteps: [
      { step: 1, action: "تشكيل لجنة الجرد", responsible: "الإدارة العليا" },
      { step: 2, action: "استلام قوائم الأصول", responsible: "لجنة الجرد" },
      { step: 3, action: "مطابقة ميدانية", responsible: "لجنة الجرد" },
      { step: 4, action: "تسوية الفروقات", responsible: "المحاسبة" },
      { step: 5, action: "إقفال واعتماد", responsible: "المدير المالي" },
    ]
  },
  {
    id: "TPL-004", code: "F-AST-04", name: "محضر نقل أصل بين المواقع", category: "حركات",
    description: "نموذج نقل أصل بين المواقع أو الأقسام مع تتبع سلسلة الحركة وتوثيق الحالة",
    fields: toTemplateFields(["رقم الأصل", "وصف الأصل", "الموقع الحالي (من)", "الموقع الجديد (إلى)", "المستلم الحالي (من)", "المستلم الجديد (إلى)", "سبب النقل", "تاريخ النقل", "حالة الأصل", "ملاحظات"]),
    lastUpdated: "2025-02-01", version: "3.0", status: "مفعّل", requiresApproval: true,
    signatories: ["مدير القسم المصدر", "مدير القسم المستقبل", "مدير الأصول"],
    printSize: "A4", orientation: "عمودي", language: "عربي", usageCount: 234,
    workflowSteps: [
      { step: 1, action: "طلب نقل", responsible: "مدير القسم" },
      { step: 2, action: "تحقق من الأصل", responsible: "إدارة الأصول" },
      { step: 3, action: "لجنة/مستندات", responsible: "لجنة الحركات" },
      { step: 4, action: "تحديث السجل", responsible: "المحاسبة" },
      { step: 5, action: "اعتماد نهائي", responsible: "المدير المالي" },
    ]
  },
  {
    id: "TPL-005", code: "F-AST-05", name: "محضر إحلال/تبديل أصل", category: "صيانة",
    description: "نموذج إحلال أو تبديل أصل قائم بآخر جديد مع توثيق المعاينة والتكلفة التقديرية وقرار اللجنة",
    fields: toTemplateFields(["رقم الأصل الحالي", "وصف الأصل الحالي", "سبب الإحلال", "نتيجة المعاينة الفنية", "نوع الإجراء (إصلاح/استبدال)", "الأصل البديل المقترح", "التكلفة التقديرية", "المرفقات (تقارير فنية)", "توصيات اللجنة", "ملاحظات"]),
    lastUpdated: "2025-03-01", version: "1.0", status: "مفعّل", requiresApproval: true,
    signatories: ["الفني المعاين", "رئيس اللجنة", "مدير الأصول", "المدير المالي", "المدير العام"],
    printSize: "A4", orientation: "عمودي", language: "ثنائي", usageCount: 42,
    workflowSteps: [
      { step: 1, action: "تقييم فني", responsible: "الفني/اللجنة" },
      { step: 2, action: "تقدير التكلفة", responsible: "المشتريات" },
      { step: 3, action: "اعتماد الإحلال", responsible: "المدير المالي" },
      { step: 4, action: "تنفيذ الإحلال", responsible: "سلسلة الإمداد" },
      { step: 5, action: "تحديث السجلات", responsible: "المحاسبة" },
    ]
  },
  {
    id: "TPL-006", code: "F-AST-06", name: "محضر شطب/استبعاد أصل", category: "استبعاد",
    description: "نموذج شطب أو استبعاد أصل مع أسباب وقرارات اللجنة والأثر المالي وطريقة التخلص",
    fields: toTemplateFields(["رقم الأصل", "وصف الأصل", "سبب الاستبعاد", "التقييم الفني", "القيمة الدفترية", "قيمة البيع/الخردة", "طريقة الشطب (إتلاف/بيع/تبرع)", "محضر تقييم اللجنة", "قرار اللجنة", "طريقة التخلص", "ملاحظات"]),
    lastUpdated: "2025-01-10", version: "3.5", status: "مفعّل", requiresApproval: true,
    signatories: ["مدير الأصول", "رئيس اللجنة", "المدير المالي", "المدير العام"],
    printSize: "A4", orientation: "عمودي", language: "ثنائي", usageCount: 78,
    workflowSteps: [
      { step: 1, action: "لجنة تقييم", responsible: "لجنة الشطب" },
      { step: 2, action: "مراجعة مالية", responsible: "المدير المالي" },
      { step: 3, action: "اعتماد الإدارة العليا", responsible: "المدير العام" },
      { step: 4, action: "تنفيذ الشطب", responsible: "سلسلة الإمداد" },
      { step: 5, action: "تحديث السجل المالي", responsible: "المحاسبة" },
    ]
  },
  {
    id: "TPL-007", code: "F-AST-07", name: "سجل تكويد وتصنيف الأصول", category: "عام",
    description: "نموذج توثيق تكويد وتصنيف الأصول وفق السياسة المعتمدة مع تحديد الفئة ونمط الترميز والخصائص",
    fields: toTemplateFields(["الفئة الرئيسية", "كود الفئة", "الفئة الفرعية", "نمط الترميز", "الخصائص المطلوبة", "الرقم التسلسلي", "الموقع الافتراضي", "مركز التكلفة", "ملاحظات"]),
    lastUpdated: "2025-03-01", version: "1.0", status: "مفعّل", requiresApproval: true,
    signatories: ["مسؤول التكويد", "المشرف", "مدير الأصول"],
    printSize: "A4", orientation: "عمودي", language: "ثنائي", usageCount: 185,
    workflowSteps: [
      { step: 1, action: "توثيق الخصائص", responsible: "مسؤول التكويد" },
      { step: 2, action: "مراجعة المشرف", responsible: "المشرف" },
      { step: 3, action: "اعتماد الإدارة/المالية", responsible: "المدير المالي" },
      { step: 4, action: "تطبيق الكود", responsible: "إدارة الأصول" },
      { step: 5, action: "تحديث مستمر", responsible: "النظام" },
    ]
  },
  {
    id: "TPL-008", code: "F-AST-08", name: "محضر إرجاع عهدة", category: "عهدة",
    description: "نموذج إرجاع الأصل من الموظف مع تقييم الحالة ومقارنتها بحالة التسليم",
    fields: toTemplateFields(["اسم الأصل", "الكود", "المرجع", "حالة الأصل عند الإرجاع", "مقارنة الحالة", "ملاحظات الفحص"]),
    lastUpdated: "2025-02-20", version: "2.1", status: "مفعّل", requiresApproval: true,
    signatories: ["المرجع", "مسؤول الأصول", "مدير القسم"],
    printSize: "A4", orientation: "عمودي", language: "عربي", usageCount: 289,
  },
  {
    id: "TPL-009", code: "F-AST-09", name: "بطاقة أصل (Asset Card)", category: "عام",
    description: "بطاقة تعريفية شاملة للأصل تتضمن جميع البيانات الأساسية والمالية والتشغيلية",
    fields: toTemplateFields(["الكود", "الاسم", "الفئة", "المورد", "تاريخ الاقتناء", "التكلفة", "الإهلاك المتراكم", "صافي القيمة", "الموقع", "العهدة", "QR Code"]),
    lastUpdated: "2025-02-25", version: "5.1", status: "مفعّل", requiresApproval: false,
    signatories: [], printSize: "A5", orientation: "أفقي", language: "ثنائي", usageCount: 1024,
  },
  {
    id: "TPL-010", code: "F-AST-10", name: "طلب صيانة أصل", category: "صيانة",
    description: "نموذج طلب صيانة تصحيحية أو وقائية لأصل مع تقدير التكلفة والأولوية",
    fields: toTemplateFields(["اسم الأصل", "الكود", "نوع الصيانة", "وصف العطل", "الأولوية", "المورد المقترح", "التكلفة التقديرية"]),
    lastUpdated: "2025-02-10", version: "2.0", status: "مسودة", requiresApproval: true,
    signatories: ["طالب الصيانة", "مدير الأصول", "مدير الصيانة"],
    printSize: "A4", orientation: "عمودي", language: "عربي", usageCount: 45,
  },
  {
    id: "TPL-011", code: "F-AST-11", name: "تقرير إهلاك شهري", category: "تقارير",
    description: "تقرير شامل لمصروفات الإهلاك الشهرية مصنف حسب الفئة والموقع ومركز التكلفة",
    fields: toTemplateFields(["الشهر", "الفئة", "عدد الأصول", "تكلفة الإهلاك", "المجموع التراكمي", "صافي القيمة", "مركز التكلفة"]),
    lastUpdated: "2025-02-28", version: "1.5", status: "مفعّل", requiresApproval: false,
    signatories: ["المحاسب", "المدير المالي"],
    printSize: "A4", orientation: "أفقي", language: "ثنائي", usageCount: 198,
  },
  {
    id: "TPL-012", code: "F-AST-12", name: "ملصق تعريف الأصل", category: "عام",
    description: "ملصق صغير يُلصق على الأصل يحتوي على الكود والباركود وبيانات أساسية",
    fields: toTemplateFields(["الكود", "الاسم المختصر", "الفئة", "الموقع", "QR Code", "Barcode"]),
    lastUpdated: "2025-02-15", version: "2.0", status: "مفعّل", requiresApproval: false,
    signatories: [], printSize: "A5", orientation: "أفقي", language: "ثنائي", usageCount: 2150,
  },
]

// ─── Download Helper ───
function downloadTemplate(tpl: PrintTemplate) {
  const fieldsHtml = tpl.fields.map((f, i) => {
    const width = f.width === "full" ? "100%" : f.width === "third" ? "33%" : "50%"
    return `<div style="display:inline-block;width:${width};padding:8px;box-sizing:border-box;vertical-align:top;">
      <label style="font-size:12px;font-weight:bold;display:block;margin-bottom:4px;">${f.label}${f.required ? ' <span style="color:red;">*</span>' : ''}</label>
      <div style="border:1px solid #ccc;border-radius:4px;padding:8px;min-height:${f.type === 'textarea' ? '60px' : '32px'};background:#fafafa;"></div>
    </div>`
  }).join("")

  const sigHtml = tpl.signatories.length > 0
    ? `<div style="margin-top:40px;display:flex;justify-content:space-around;padding-top:20px;border-top:2px solid #333;">
      ${tpl.signatories.map(s => `<div style="text-align:center;width:${100 / tpl.signatories.length}%;">
        <div style="border-bottom:1px dashed #999;margin-bottom:8px;padding-bottom:40px;"></div>
        <p style="font-weight:bold;font-size:13px;">${s}</p>
        <p style="font-size:10px;color:#999;">التوقيع / الختم</p>
      </div>`).join("")}
    </div>` : ""

  const html = `<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>${tpl.name}</title>
  <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;max-width:900px;margin:auto;}
  @media print{body{padding:20px;}}</style></head><body>
  <div style="text-align:center;margin-bottom:30px;padding-bottom:15px;border-bottom:3px double #333;">
    <h1 style="margin:0;font-size:22px;">${tpl.name}</h1>
    <p style="color:#666;font-size:12px;margin:5px 0;">${tpl.code} | الإصدار ${tpl.version} | ${tpl.printSize} - ${tpl.orientation}</p>
    <p style="color:#888;font-size:11px;">${tpl.description}</p>
  </div>
  <div style="margin-bottom:20px;">${fieldsHtml}</div>
  ${sigHtml}
  <div style="margin-top:30px;text-align:center;font-size:10px;color:#aaa;border-top:1px solid #eee;padding-top:10px;">
    تم التوليد بتاريخ ${new Date().toLocaleDateString("ar-SA")} | ${tpl.code}
  </div></body></html>`

  const blob = new Blob([html], { type: "text/html;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${tpl.code}-${tpl.name}.html`
  a.click()
  URL.revokeObjectURL(url)
  toast.success("تم تحميل القالب بنجاح")
}

function printTemplate(tpl: PrintTemplate) {
  const win = window.open("", "_blank")


  if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }

  const fieldsHtml = tpl.fields.map(f => {
    const width = f.width === "full" ? "100%" : f.width === "third" ? "33%" : "50%"
    return `<div style="display:inline-block;width:${width};padding:6px;box-sizing:border-box;vertical-align:top;">
      <label style="font-size:11px;font-weight:bold;">${f.label}${f.required ? ' *' : ''}</label>
      <div style="border-bottom:1px solid #333;margin-top:4px;padding-bottom:${f.type === 'textarea' ? '40px' : '18px'};"></div>
    </div>`
  }).join("")

  const sigHtml = tpl.signatories.map(s =>
    `<div style="text-align:center;flex:1;"><div style="border-bottom:1px dashed #666;padding-bottom:50px;margin-bottom:6px;"></div><b style="font-size:12px;">${s}</b></div>`
  ).join("")

  win.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8"><title>${tpl.name}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;} @page{size:${tpl.printSize} ${tpl.orientation === "أفقي" ? "landscape" : "portrait"};}</style></head><body>
    <h2 style="text-align:center;margin-bottom:5px;">${tpl.name}</h2>
    <p style="text-align:center;font-size:11px;color:#666;">${tpl.code} | v${tpl.version}</p>
    <hr/><div>${fieldsHtml}</div>
    ${tpl.signatories.length > 0 ? `<div style="display:flex;gap:20px;margin-top:40px;padding-top:15px;border-top:2px solid #333;">${sigHtml}</div>` : ""}
    <script>window.onload=()=>window.print()</script></body></html>`)
  win.document.close()
}

// ═══════════════════════════════════════════════════
export default function TemplateSettings() {
  const [templates, setTemplates] = useState<PrintTemplate[]>(initialTemplates)
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards")
  
  // Preview
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewTemplate, setPreviewTemplate] = useState<PrintTemplate | null>(null)
  
  // Form dialog
  const [formOpen, setFormOpen] = useState(false)
  const [editTemplate, setEditTemplate] = useState<PrintTemplate | null>(null)
  
  // AI panel
  const [aiOpen, setAiOpen] = useState(false)
  const [aiContext, setAiContext] = useState("")

  // Delete confirm
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const categories: (TemplateCategory | "all")[] = ["all", "استلام", "عهدة", "جرد", "استبعاد", "حركات", "صيانة", "تقارير", "عام"]

  const filtered = templates.filter(t => {
    const matchCat = selectedCategory === "all" || t.category === selectedCategory
    const matchSearch = !searchQuery || t.name.includes(searchQuery) || t.code.includes(searchQuery) || t.description.includes(searchQuery)
    return matchCat && matchSearch
  })

  const totalUsage = templates.reduce((sum, t) => sum + t.usageCount, 0)

  const handlePreview = (tpl: PrintTemplate) => { setPreviewTemplate(tpl); setPreviewOpen(true) }
  const handleAdd = () => { setEditTemplate(null); setFormOpen(true) }
  const handleEdit = (tpl: PrintTemplate) => { setEditTemplate(tpl); setFormOpen(true) }
  const handleDelete = (id: string) => { setDeleteId(id); setDeleteOpen(true) }
  const confirmDelete = () => {
    if (deleteId) {
      setTemplates(prev => prev.filter(t => t.id !== deleteId))
      toast.success("تم حذف القالب بنجاح")
      setDeleteOpen(false)
      setDeleteId(null)
    }
  }
  const handleCopy = (tpl: PrintTemplate) => {
    const copy: PrintTemplate = {
      ...tpl,
      id: `TPL-${String(Date.now()).slice(-4)}`,
      code: `${tpl.code}-نسخة`,
      name: `${tpl.name} (نسخة)`,
      status: "مسودة",
      usageCount: 0,
      lastUpdated: new Date().toISOString().split("T")[0],
      fields: tpl.fields.map(f => ({ ...f, id: crypto.randomUUID() })),
    }
    setTemplates(prev => [copy, ...prev])
    toast.success("تم نسخ القالب بنجاح")
  }

  const handleSave = (tpl: PrintTemplate) => {
    setTemplates(prev => {
      const exists = prev.find(t => t.id === tpl.id)
      if (exists) return prev.map(t => t.id === tpl.id ? tpl : t)
      return [tpl, ...prev]
    })
  }

  const handleAISuggest = (ctx: string) => { setAiContext(ctx); setAiOpen(true) }
  const handleAIApply = (result: any) => {
    if (result.fields || result.name) {
      const current = editTemplate || { ...initialTemplates[0] }
      setEditTemplate({
        ...current,
        ...(result.name && { name: result.name }),
        ...(result.code && { code: result.code }),
        ...(result.description && { description: result.description }),
        ...(result.fields && { fields: result.fields }),
        ...(result.signatories && { signatories: result.signatories }),
      } as PrintTemplate)
      setFormOpen(true)
    }
  }

  return (
    <Layout title="قوالب النماذج والطباعة" subtitle="تصميم وإدارة قوالب المحاضر والنماذج الرسمية للأصول الثابتة">
      <div className="space-y-6" dir="rtl">

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard title="إجمالي القوالب" value={templates.length} icon={LayoutTemplate} variant="blue" />
          <StatCard title="قوالب مفعّلة" value={templates.filter(t => t.status === "مفعّل").length} icon={FileCheck} variant="green" />
          <StatCard title="تحتاج موافقة" value={templates.filter(t => t.requiresApproval).length} icon={Shield} variant="yellow" />
          <StatCard title="إجمالي الاستخدام" value={totalUsage.toLocaleString("ar-SA")} icon={Printer} variant="peach" />
        </div>

        {/* Toolbar */}
        <div className="grid grid-cols-[1fr_auto] items-center gap-4">
          <div className="grid grid-flow-col auto-cols-max items-center gap-3">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالاسم أو الكود..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-9 w-64" />
            </div>
            <Separator orientation="vertical" className="h-8" />
            <div className="grid grid-flow-col auto-cols-max gap-1">
              <Button variant={viewMode === "cards" ? "default" : "outline"} size="sm" onClick={() => setViewMode("cards")} className="text-xs gap-1">
                <Layers className="h-3.5 w-3.5" /> بطاقات
              </Button>
              <Button variant={viewMode === "table" ? "default" : "outline"} size="sm" onClick={() => setViewMode("table")} className="text-xs gap-1">
                <ArrowUpDown className="h-3.5 w-3.5" /> جدول
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setAiContext("general"); setAiOpen(true) }} className="gap-1">
              <Sparkles className="h-4 w-4 text-amber-500" /> مساعد ذكي
            </Button>
            <Button onClick={handleAdd}>
              <Plus className="h-4 w-4 ml-1" /> إضافة قالب
            </Button>
          </div>
        </div>

        {/* Category Tabs */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} dir="rtl">
          <TabsList className="grid grid-flow-col auto-cols-max gap-1 h-auto p-1 bg-muted/50">
            {categories.map(cat => {
              const count = cat === "all" ? templates.length : templates.filter(t => t.category === cat).length
              const CatIcon = cat !== "all" ? categoryIcons[cat] : LayoutTemplate
              return (
                <TabsTrigger key={cat} value={cat} className="text-xs gap-1.5 px-3 py-2 data-[state=active]:shadow-sm">
                  <CatIcon className="h-3.5 w-3.5" />
                  {cat === "all" ? "الكل" : cat}
                  <Badge variant="secondary" className="text-[9px] h-4 px-1.5 min-w-[18px]">{count}</Badge>
                </TabsTrigger>
              )
            })}
          </TabsList>
          {categories.map(cat => (
            <TabsContent key={cat} value={cat} className="mt-4">
              {viewMode === "cards" ? (
                <CardsView templates={filtered} onPreview={handlePreview} onEdit={handleEdit} onDelete={handleDelete} onCopy={handleCopy} onDownload={downloadTemplate} onPrint={printTemplate} />
              ) : (
                <TableViewComp templates={filtered} onPreview={handlePreview} onEdit={handleEdit} onDelete={handleDelete} onDownload={downloadTemplate} />
              )}
            </TabsContent>
          ))}
        </Tabs>

        {/* Best Practices */}
        <Card className="border-primary/20 bg-primary/5" dir="rtl">
          <CardContent className="p-4">
            <div className="grid grid-cols-[auto_1fr] items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 grid place-items-center">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground mb-2">أفضل الممارسات لإدارة القوالب</h4>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-muted-foreground">
                  {["استخدام الترقيم الموحد (F-AST-XX) مع التحكم بالإصدارات", "تفعيل التوقيعات الإلكترونية لتسريع دورة الاعتماد", "توفير النماذج بصيغة ثنائية اللغة للتوافق الدولي", "مراجعة وتحديث القوالب دورياً لضمان الامتثال"].map(tip => (
                    <li key={tip} className="grid grid-cols-[auto_1fr] items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-1.5 shrink-0" />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Dialogs */}
        <PreviewDialog open={previewOpen} onOpenChange={setPreviewOpen} template={previewTemplate} onDownload={downloadTemplate} onPrint={printTemplate} />
        <TemplateFormDialog open={formOpen} onOpenChange={setFormOpen} template={editTemplate} onSave={handleSave} onAISuggest={handleAISuggest} />
        <TemplateAIPanel open={aiOpen} onOpenChange={setAiOpen} context={aiContext} onApply={handleAIApply} />
        <ConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="حذف القالب"
          description="هل أنت متأكد من حذف هذا القالب؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          variant="danger"
          onConfirm={confirmDelete}
        />
      </div>
      </Layout>
  )
}

// ═══════════════════════════════════════════════════
// Cards View
// ═══════════════════════════════════════════════════
function CardsView({ templates, onPreview, onEdit, onDelete, onCopy, onDownload, onPrint }: {
  templates: PrintTemplate[]; onPreview: (t: PrintTemplate) => void; onEdit: (t: PrintTemplate) => void
  onDelete: (id: string) => void; onCopy: (t: PrintTemplate) => void; onDownload: (t: PrintTemplate) => void; onPrint: (t: PrintTemplate) => void
}) {
  if (templates.length === 0) {
    return <Card className="py-12"><CardContent className="text-center text-muted-foreground"><FileText className="h-12 w-12 mx-auto mb-3 opacity-30" /><p className="text-sm">لا توجد قوالب مطابقة</p></CardContent></Card>
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {templates.map(tpl => {
        const CatIcon = categoryIcons[tpl.category]
        const catCol = categoryColors[tpl.category]
        const stCfg = statusIcons[tpl.status]
        const StIcon = stCfg.icon
        return (
          <Card key={tpl.id} className="hover:shadow-lg transition-all duration-200 group" dir="rtl">
            <CardHeader className="pb-3">
              <div className="grid grid-cols-[1fr_auto] items-start gap-3">
                <div className="grid grid-cols-[auto_1fr] items-start gap-3">
                  <div className={`w-11 h-11 rounded-xl grid place-items-center border shrink-0 ${catCol.bg}`}>
                    <CatIcon className={`h-5 w-5 ${catCol.color}`} />
                  </div>
                  <div className="min-w-0">
                    <CardTitle className="text-sm leading-snug">{tpl.name}</CardTitle>
                    <div className="grid grid-flow-col auto-cols-max items-center gap-2 mt-1.5">
                      <Badge variant="outline" className="font-mono text-[10px] bg-muted/50">{tpl.code}</Badge>
                      <Badge variant="outline" className={`text-[10px] ${catCol.bg} ${catCol.color}`}>{tpl.category}</Badge>
                      <Badge variant="outline" className="text-[10px] gap-0.5"><Tag className="h-2.5 w-2.5" /> v{tpl.version}</Badge>
                    </div>
                  </div>
                </div>
                <Badge variant="outline" className={`${stCfg.color} gap-1`}><StIcon className="h-3 w-3" />{tpl.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-0">
              <p className="text-xs text-muted-foreground leading-relaxed">{tpl.description}</p>
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-muted-foreground">الحقول ({tpl.fields.length}):</span>
                <div className="flex flex-wrap gap-1">
                  {tpl.fields.map(f => <Badge key={f.id} variant="secondary" className="text-[10px] font-normal">{f.label}</Badge>)}
                </div>
              </div>
              {tpl.signatories.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1"><FileSignature className="h-3 w-3" /> التوقيعات:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {tpl.signatories.map((s, i) => <Badge key={i} variant="outline" className="text-[10px] bg-primary/5 border-primary/15 gap-1"><Stamp className="h-2.5 w-2.5" />{i+1}. {s}</Badge>)}
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {[{ l: "الحجم", v: tpl.printSize }, { l: "الاتجاه", v: tpl.orientation }, { l: "اللغة", v: tpl.language }].map(m => (
                  <div key={m.l} className="text-center p-1.5 rounded-lg bg-muted/30"><p className="text-[10px] text-muted-foreground">{m.l}</p><p className="text-xs font-semibold">{m.v}</p></div>
                ))}
              </div>
              <Separator />
              <div className="grid grid-cols-[1fr_auto] items-center">
                <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{tpl.lastUpdated}</span>
                  <span className="flex items-center gap-1"><Printer className="h-3 w-3" />{tpl.usageCount.toLocaleString("ar-SA")} استخدام</span>
                </div>
                <div className="flex gap-0.5">
                  {[
                    { icon: Eye, tip: "معاينة", fn: () => onPreview(tpl), cls: "view" },
                    { icon: Pencil, tip: "تعديل", fn: () => onEdit(tpl), cls: "edit" },
                    { icon: Copy, tip: "نسخ", fn: () => onCopy(tpl), cls: "start" },
                    { icon: Download, tip: "تحميل", fn: () => onDownload(tpl), cls: "end" },
                    { icon: Printer, tip: "طباعة", fn: () => onPrint(tpl), cls: "print" },
                    { icon: Trash2, tip: "حذف", fn: () => onDelete(tpl.id), cls: "delete" },
                  ].map(({ icon: Icon, tip, fn, cls }) => (
                    <button key={tip} className={`action-icon ${cls}`} title={tip} onClick={fn}>
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// ═══════════════════════════════════════════════════
// Table View
// ═══════════════════════════════════════════════════
function TableViewComp({ templates, onPreview, onEdit, onDelete, onDownload }: {
  templates: PrintTemplate[]; onPreview: (t: PrintTemplate) => void; onEdit: (t: PrintTemplate) => void
  onDelete: (id: string) => void; onDownload: (t: PrintTemplate) => void
}) {
  return (
    <Card><CardContent className="p-0">
      <Table dir="rtl">
        <TableHeader><TableRow>
          {["الكود", "اسم القالب", "التصنيف", "الحالة", "الإصدار", "الحجم", "اللغة", "التوقيعات", "الاستخدام", "آخر تحديث", ""].map(h => (
            <TableHead key={h} className="text-right">{h}</TableHead>
          ))}
        </TableRow></TableHeader>
        <TableBody>
          {templates.map(tpl => {
            const catCol = categoryColors[tpl.category]
            const stCfg = statusIcons[tpl.status]
            const StIcon = stCfg.icon
            return (
              <TableRow key={tpl.id} className="hover:bg-muted/30">
                <TableCell className="font-mono text-xs">{tpl.code}</TableCell>
                <TableCell className="font-medium text-sm">{tpl.name}</TableCell>
                <TableCell><Badge variant="outline" className={`text-[10px] ${catCol.bg} ${catCol.color}`}>{tpl.category}</Badge></TableCell>
                <TableCell><Badge variant="outline" className={`text-[10px] gap-1 ${stCfg.color}`}><StIcon className="h-2.5 w-2.5" />{tpl.status}</Badge></TableCell>
                <TableCell><Badge variant="secondary" className="text-[10px]">v{tpl.version}</Badge></TableCell>
                <TableCell className="text-xs">{tpl.printSize} - {tpl.orientation}</TableCell>
                <TableCell className="text-xs">{tpl.language}</TableCell>
                <TableCell className="text-xs">{tpl.signatories.length > 0 ? `${tpl.signatories.length} توقيعات` : "—"}</TableCell>
                <TableCell className="text-xs font-mono">{tpl.usageCount.toLocaleString("ar-SA")}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{tpl.lastUpdated}</TableCell>
                <TableCell>
                  <RowActionsMenu
                    onView={() => onPreview(tpl)}
                    onEdit={() => onEdit(tpl)}
                    onDelete={() => onDelete(tpl.id)}
                    extraActions={[
                      { label: "تحميل", icon: <Download className="h-3.5 w-3.5" />, onClick: () => onDownload(tpl) }
                    ]}
                    hide={["attachments", "print"]}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </CardContent></Card>
  )
}

// ═══════════════════════════════════════════════════
// Preview Dialog
// ═══════════════════════════════════════════════════
function PreviewDialog({ open, onOpenChange, template, onDownload, onPrint }: {
  open: boolean; onOpenChange: (o: boolean) => void; template: PrintTemplate | null
  onDownload: (t: PrintTemplate) => void; onPrint: (t: PrintTemplate) => void
}) {
  if (!template) return null
  const CatIcon = categoryIcons[template.category]
  const catCol = categoryColors[template.category]
  const stCfg = statusIcons[template.status]
  const StIcon = stCfg.icon

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CatIcon className={`h-5 w-5 ${catCol.color}`} />
            معاينة: {template.name}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-5 mt-2">
          <div className="grid grid-cols-[1fr_auto] items-start gap-4 p-4 rounded-xl bg-muted/30 border border-border/30">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono text-xs">{template.code}</Badge>
                <Badge variant="outline" className={`text-[10px] ${catCol.bg} ${catCol.color}`}>{template.category}</Badge>
                <Badge variant="outline" className="text-[10px] gap-0.5"><Tag className="h-2.5 w-2.5" />v{template.version}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{template.description}</p>
            </div>
            <Badge variant="outline" className={`${stCfg.color} gap-1`}><StIcon className="h-3 w-3" />{template.status}</Badge>
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2"><Settings className="h-4 w-4 text-primary" /> إعدادات الطباعة</h4>
            <div className="grid grid-cols-3 gap-3">
              {[{ l: "حجم الورق", v: template.printSize }, { l: "الاتجاه", v: template.orientation }, { l: "اللغة", v: template.language }].map(m => (
                <div key={m.l} className="p-3 rounded-lg bg-muted/20 border border-border/20 text-center">
                  <p className="text-[10px] text-muted-foreground mb-1">{m.l}</p>
                  <p className="text-sm font-bold">{m.v}</p>
                </div>
              ))}
            </div>
          </div>
          <Separator />
          <div>
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2"><Hash className="h-4 w-4 text-primary" /> حقول النموذج ({template.fields.length})</h4>
            <div className="grid grid-cols-2 gap-2">
              {template.fields.map((f, i) => (
                <div key={f.id} className="grid grid-cols-[auto_1fr] items-center gap-2 p-2 rounded-lg bg-muted/20 border border-border/20">
                  <Badge variant="outline" className="text-[9px] h-5 w-5 rounded-full grid place-items-center p-0">{i+1}</Badge>
                  <span className="text-xs">{f.label} <span className="text-muted-foreground">({fieldTypeLabels[f.type] || f.type})</span></span>
                </div>
              ))}
            </div>
          </div>
          {template.signatories.length > 0 && (<><Separator /><div>
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2"><FileSignature className="h-4 w-4 text-primary" /> مسار التوقيعات</h4>
            <div className="flex flex-wrap justify-center items-center gap-2 p-3 rounded-xl bg-muted/20 border border-border/20">
              {template.signatories.map((s, i) => (
                <div key={s} className="contents">
                  <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 gap-1 px-3 py-1.5">
                    <Stamp className="h-3 w-3" /><span className="text-xs font-semibold">{s}</span><span className="text-[9px] opacity-60">{i+1}</span>
                  </Badge>
                  {i < template.signatories.length - 1 && <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
                </div>
              ))}
            </div>
          </div></>)}
          {template.workflowSteps && template.workflowSteps.length > 0 && (<><Separator /><div>
            <h4 className="text-sm font-semibold mb-3 flex items-center gap-2"><Archive className="h-4 w-4 text-primary" /> خريطة التدفق</h4>
            <div className="flex flex-wrap justify-center items-center gap-2 p-3 rounded-xl bg-muted/20 border border-border/20">
              {template.workflowSteps.map((ws, i) => (
                <div key={ws.step} className="contents">
                  <div className="flex flex-col items-center gap-0.5 px-3 py-2 rounded-lg bg-primary/5 border border-primary/15">
                    <Badge variant="outline" className="text-[9px] h-5 w-5 rounded-full grid place-items-center p-0 bg-primary/10 border-primary/20 text-primary">{ws.step}</Badge>
                    <span className="text-xs font-semibold text-foreground">{ws.action}</span>
                    <span className="text-[10px] text-muted-foreground">{ws.responsible}</span>
                  </div>
                  {i < template.workflowSteps!.length - 1 && <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
                </div>
              ))}
            </div>
          </div></>)}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-muted/20 border border-border/20">
              <p className="text-[10px] text-muted-foreground">عدد مرات الاستخدام</p>
              <p className="text-lg font-bold">{template.usageCount.toLocaleString("ar-SA")}</p>
            </div>
            <div className="p-3 rounded-lg bg-muted/20 border border-border/20">
              <p className="text-[10px] text-muted-foreground">آخر تحديث</p>
              <p className="text-lg font-bold">{template.lastUpdated}</p>
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إغلاق</Button>
          <Button variant="outline" className="gap-1" onClick={() => onDownload(template)}><Download className="h-4 w-4" /> تحميل</Button>
          <Button className="gap-1" onClick={() => onPrint(template)}><Printer className="h-4 w-4" /> طباعة</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const fieldTypeLabels: Record<string, string> = {
  text: "نص", number: "رقم", date: "تاريخ", select: "قائمة", textarea: "نص طويل", checkbox: "صح/خطأ", file: "مرفق",
}
