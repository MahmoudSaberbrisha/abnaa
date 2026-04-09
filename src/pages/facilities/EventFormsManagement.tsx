// cache-bust
import { useState, useCallback, useMemo } from "react"
import { useEventFormRecords, useAddEventFormRecord, useDeleteEventFormRecord } from "@/hooks/useFacilitiesData"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Star, Calendar, BookOpen, Archive, FileCheck, CheckCircle2, Plus, Search, Eye, Printer,
  FileText, ClipboardCheck, Send, Trash2, Pencil, Clock, Users, MapPin,
  Building2, DollarSign, Package, AlertTriangle, BarChart3, Filter, TrendingUp} from "lucide-react"
import { PrintShareButtons, buildInfoGridHTML, buildTableHTML, buildSignaturesHTML, buildPrintHTML } from "@/components/PrintFormView"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
// ─── Types ───
interface EventRecord {
  id: string
  formCode: string
  title: string
  eventName: string
  eventDate: string
  location: string
  requester: string
  department: string
  status: "جديد" | "قيد المراجعة" | "معتمد" | "مرفوض" | "مكتمل" | "ملغي"
  priority: "عادي" | "مستعجل" | "طارئ"
  createdAt: string
  notes: string
  details: Record<string, string>
}

type FormCode = "EV-01" | "EV-02" | "EV-03" | "EV-04" | "EV-05" | "EV-CHK"

// ─── Form Definitions ───
const formDefs: Record<FormCode, { title: string; icon: React.ElementType; color: string; bg: string; description: string }> = {
  "EV-01": { title: "طلب دعم فعالية/لقاء", icon: Star, color: "text-primary", bg: "bg-primary/10", description: "نموذج تقديم طلب دعم تشغيلي لفعالية أو لقاء" },
  "EV-02": { title: "خطة تشغيل فعالية", icon: Calendar, color: "text-info", bg: "bg-info/10", description: "إعداد خطة التشغيل التفصيلية للفعالية" },
  "EV-03": { title: "سجل حجوزات", icon: BookOpen, color: "text-success", bg: "bg-success/10", description: "إدارة حجوزات القاعات والفنادق والتذاكر والتنقلات" },
  "EV-04": { title: "محضر استلام/تسليم عهد الفعالية", icon: Archive, color: "text-warning", bg: "bg-warning/10", description: "توثيق استلام وتسليم العهد والمعدات المخصصة للفعالية" },
  "EV-05": { title: "تقرير إقفال فعالية", icon: FileCheck, color: "text-destructive", bg: "bg-destructive/10", description: "إقفال الفعالية شاملاً التكلفة الفعلية والتقييم" },
  "EV-CHK": { title: "قائمة تحقق جاهزية موقع الفعالية", icon: CheckCircle2, color: "text-success", bg: "bg-success/10", description: "فحص جاهزية الموقع قبل الفعالية" },
}

// ─── Workflow Steps ───
const workflowSteps: Record<FormCode, { key: string; label: string; role: string }[]> = {
  "EV-01": [
    { key: "إعداد", label: "إعداد الطلب", role: "مقدم الطلب" },
    { key: "مراجعة", label: "مراجعة فنية", role: "مسؤول الفعاليات" },
    { key: "اعتماد", label: "اعتماد إداري", role: "مشرف الوحدة" },
    { key: "تنفيذ", label: "تخصيص الموارد", role: "فريق التشغيل" },
    { key: "إقفال", label: "إقفال", role: "النظام" },
  ],
  "EV-02": [
    { key: "إعداد", label: "إعداد الخطة", role: "مسؤول الفعاليات" },
    { key: "مراجعة", label: "مراجعة", role: "مشرف التشغيل" },
    { key: "اعتماد", label: "اعتماد", role: "مدير الإدارة" },
    { key: "تنفيذ", label: "توزيع المهام", role: "فرق العمل" },
    { key: "إقفال", label: "إقفال", role: "النظام" },
  ],
  "EV-03": [
    { key: "إعداد", label: "إنشاء الحجز", role: "مسؤول الحجوزات" },
    { key: "مراجعة", label: "تأكيد التوفر", role: "مسؤول القاعات" },
    { key: "اعتماد", label: "اعتماد مالي", role: "المحاسب" },
    { key: "تنفيذ", label: "تثبيت الحجز", role: "النظام" },
    { key: "إقفال", label: "إقفال", role: "النظام" },
  ],
  "EV-04": [
    { key: "إعداد", label: "قائمة العهد", role: "أمين العهد" },
    { key: "تسليم", label: "تسليم العهد", role: "المستلم" },
    { key: "تحقق", label: "فحص ومطابقة", role: "مسؤول التشغيل" },
    { key: "استرجاع", label: "استرجاع", role: "أمين العهد" },
    { key: "إقفال", label: "إقفال وأرشفة", role: "النظام" },
  ],
  "EV-05": [
    { key: "إعداد", label: "إعداد التقرير", role: "مسؤول الفعاليات" },
    { key: "مالي", label: "مراجعة مالية", role: "المحاسب" },
    { key: "تقييم", label: "تقييم الأداء", role: "مشرف الوحدة" },
    { key: "اعتماد", label: "اعتماد نهائي", role: "مدير الإدارة" },
    { key: "أرشفة", label: "أرشفة", role: "النظام" },
  ],
  "EV-CHK": [
    { key: "إعداد", label: "بدء الفحص", role: "فني التشغيل" },
    { key: "تنفيذ", label: "تنفيذ الفحص", role: "فريق الفحص" },
    { key: "مراجعة", label: "مراجعة النتائج", role: "مسؤول الفعاليات" },
    { key: "اعتماد", label: "اعتماد الجاهزية", role: "مشرف الوحدة" },
    { key: "إقفال", label: "إقفال", role: "النظام" },
  ],
}

// ─── Form-specific Fields ───
const formFields: Record<FormCode, { label: string; key: string; type: "text" | "date" | "select" | "textarea" | "number"; options?: string[] }[]> = {
  "EV-01": [
    { label: "اسم الفعالية/اللقاء", key: "eventName", type: "text" },
    { label: "نوع الفعالية", key: "eventType", type: "select", options: ["مؤتمر", "ورشة عمل", "ملتقى", "حفل", "لقاء", "ندوة", "معرض", "أخرى"] },
    { label: "تاريخ البداية", key: "startDate", type: "date" },
    { label: "تاريخ النهاية", key: "endDate", type: "date" },
    { label: "الموقع/القاعة", key: "location", type: "text" },
    { label: "العدد المتوقع للحضور", key: "attendees", type: "number" },
    { label: "الجهة الطالبة", key: "requestDept", type: "text" },
    { label: "مقدم الطلب", key: "requester", type: "text" },
    { label: "المتطلبات التشغيلية", key: "requirements", type: "textarea" },
    { label: "ملاحظات إضافية", key: "notes", type: "textarea" },
  ],
  "EV-02": [
    { label: "اسم الفعالية", key: "eventName", type: "text" },
    { label: "رقم طلب الدعم المرتبط", key: "linkedRequest", type: "text" },
    { label: "تاريخ التشغيل", key: "operationDate", type: "date" },
    { label: "وقت البدء", key: "startTime", type: "text" },
    { label: "وقت الانتهاء", key: "endTime", type: "text" },
    { label: "الموقع", key: "location", type: "text" },
    { label: "فريق التشغيل", key: "operationTeam", type: "textarea" },
    { label: "قائمة المعدات المطلوبة", key: "equipment", type: "textarea" },
    { label: "متطلبات الضيافة", key: "hospitality", type: "textarea" },
    { label: "خطة الطوارئ", key: "emergencyPlan", type: "textarea" },
  ],
  "EV-03": [
    { label: "اسم الفعالية", key: "eventName", type: "text" },
    { label: "نوع الحجز", key: "bookingType", type: "select", options: ["قاعة اجتماعات", "قاعة مؤتمرات", "فندق", "تذاكر سفر", "تنقلات محلية", "أخرى"] },
    { label: "تاريخ الحجز", key: "bookingDate", type: "date" },
    { label: "تاريخ البداية", key: "startDate", type: "date" },
    { label: "تاريخ النهاية", key: "endDate", type: "date" },
    { label: "المورد/الجهة", key: "vendor", type: "text" },
    { label: "التكلفة المتوقعة", key: "estimatedCost", type: "number" },
    { label: "عدد المستفيدين", key: "beneficiaries", type: "number" },
    { label: "رقم التأكيد", key: "confirmationNo", type: "text" },
    { label: "ملاحظات", key: "notes", type: "textarea" },
  ],
  "EV-04": [
    { label: "اسم الفعالية", key: "eventName", type: "text" },
    { label: "نوع العملية", key: "operationType", type: "select", options: ["استلام", "تسليم", "استرجاع"] },
    { label: "تاريخ العملية", key: "operationDate", type: "date" },
    { label: "المسلّم", key: "deliveredBy", type: "text" },
    { label: "المستلم", key: "receivedBy", type: "text" },
    { label: "قائمة العهد/المعدات", key: "itemsList", type: "textarea" },
    { label: "حالة العناصر", key: "itemsCondition", type: "select", options: ["جديد", "جيد", "مقبول", "يحتاج صيانة", "تالف"] },
    { label: "ملاحظات الفحص", key: "inspectionNotes", type: "textarea" },
  ],
  "EV-05": [
    { label: "اسم الفعالية", key: "eventName", type: "text" },
    { label: "تاريخ الفعالية", key: "eventDate", type: "date" },
    { label: "عدد الحضور الفعلي", key: "actualAttendees", type: "number" },
    { label: "التكلفة المقدرة", key: "estimatedCost", type: "number" },
    { label: "التكلفة الفعلية", key: "actualCost", type: "number" },
    { label: "نسبة الرضا (%)", key: "satisfactionRate", type: "number" },
    { label: "أبرز النجاحات", key: "successes", type: "textarea" },
    { label: "التحديات", key: "challenges", type: "textarea" },
    { label: "الدروس المستفادة", key: "lessonsLearned", type: "textarea" },
    { label: "التوصيات", key: "recommendations", type: "textarea" },
  ],
  "EV-CHK": [
    { label: "اسم الفعالية", key: "eventName", type: "text" },
    { label: "موقع الفعالية", key: "location", type: "text" },
    { label: "تاريخ الفحص", key: "inspectionDate", type: "date" },
    { label: "اسم الفاحص", key: "inspector", type: "text" },
    { label: "ملاحظات عامة", key: "notes", type: "textarea" },
  ],
}

// ─── Checklist for EV-CHK ───
const siteChecklistItems = [
  "التأكد من نظافة الموقع وجاهزيته",
  "فحص أنظمة الإضاءة والتكييف",
  "التحقق من توفر مخارج الطوارئ وعلاماتها",
  "فحص أنظمة الصوت والعرض",
  "التأكد من جاهزية شبكة الإنترنت",
  "التحقق من توفر الكراسي والطاولات",
  "فحص معدات السلامة (طفايات، إسعافات)",
  "التأكد من توفر مواقف السيارات",
  "التحقق من جاهزية منطقة الاستقبال",
  "فحص دورات المياه ونظافتها",
  "التأكد من توفر اللافتات الإرشادية",
  "التحقق من جاهزية منطقة الضيافة",
]

// Data is now loaded from database via useEventFormRecords hook

// ─── Workflow Visual ───
function WorkflowMap({ steps, currentStep }: { steps: { key: string; label: string; role: string }[]; currentStep: string }) {
  const currentIdx = steps.findIndex(s => s.key === currentStep)




  return (
    <div className="w-full overflow-x-auto py-3">
      <div className="flex items-center gap-1 min-w-max justify-center">
        {steps.map((step, i) => {
          const isDone = i < currentIdx
          const isCurrent = i === currentIdx
          return (
            <div key={step.key} className="flex items-center gap-1">
              <div className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 rounded-lg border-2 transition-all min-w-[90px]",
                isDone ? "bg-success/10 border-success text-success" :
                isCurrent ? "bg-primary/10 border-primary text-primary ring-2 ring-primary/30" :
                "bg-muted border-border text-muted-foreground"
              )}>
                <span className="text-xs font-bold">{isDone ? "✓" : isCurrent ? "●" : "○"} {step.label}</span>
                <span className="text-[10px] opacity-75">{step.role}</span>
              </div>
              {i < steps.length - 1 && <span className="text-muted-foreground text-lg">←</span>}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Status Badge ───
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    "جديد": "bg-info/10 text-info border-info/30",
    "قيد المراجعة": "bg-warning/10 text-warning border-warning/30",
    "معتمد": "bg-success/10 text-success border-success/30",
    "مرفوض": "bg-destructive/10 text-destructive border-destructive/30",
    "مكتمل": "bg-primary/10 text-primary border-primary/30",
    "ملغي": "bg-muted text-muted-foreground border-border",
  }
  return <Badge variant="outline" className={cn("text-xs", map[status] || "")}>{status}</Badge>
}

export default function EventFormsManagement() {
  const { data: dbRecords = [] } = useEventFormRecords()
  const addMutation = useAddEventFormRecord()
  const deleteMutation = useDeleteEventFormRecord()

  const records: EventRecord[] = useMemo(() => dbRecords.map((r: any) => ({
    id: r.id,
    formCode: r.form_code || "EV-01",
    title: r.title || "",
    eventName: r.event_name || "",
    eventDate: r.event_date || "",
    location: r.location || "",
    requester: r.requester || "",
    department: r.department || "",
    status: r.status || "جديد",
    priority: r.priority || "عادي",
    createdAt: r.created_at?.split("T")[0] || "",
    notes: r.notes || "",
    details: (r.details as Record<string, string>) || {},
  })), [dbRecords])

  const [activeTab, setActiveTab] = useState<FormCode | "all">("all")
  const [showForm, setShowForm] = useState(false)
  const [selectedFormCode, setSelectedFormCode] = useState<FormCode>("EV-01")
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [viewRecord, setViewRecord] = useState<EventRecord | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [checklist, setChecklist] = useState<boolean[]>(siteChecklistItems.map(() => false))

  const filteredRecords = useMemo(() => {
    let list = records
    if (activeTab !== "all") list = list.filter(r => r.formCode === activeTab)
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      list = list.filter(r => r.eventName.toLowerCase().includes(q) || r.id.toLowerCase().includes(q) || r.requester.toLowerCase().includes(q))
    }
    return list
  }, [records, activeTab, searchQuery])

  const stats = useMemo(() => ({
    total: records.length,
    pending: records.filter(r => r.status === "جديد" || r.status === "قيد المراجعة").length,
    approved: records.filter(r => r.status === "معتمد").length,
    completed: records.filter(r => r.status === "مكتمل").length,
  }), [records])

  const handleFieldChange = useCallback((key: string, value: string) => {
    setFormData(prev => ({ ...prev, [key]: value }))
  }, [])

  const handleSubmit = useCallback(() => {
    addMutation.mutate({
      form_code: selectedFormCode,
      title: formDefs[selectedFormCode].title,
      event_name: formData.eventName || "فعالية جديدة",
      event_date: formData.startDate || formData.eventDate || formData.operationDate || formData.bookingDate || formData.inspectionDate || new Date().toISOString().split("T")[0],
      location: formData.location || "—",
      requester: formData.requester || formData.inspector || "—",
      department: formData.requestDept || "إدارة الفعاليات",
      status: "جديد",
      priority: "عادي",
      notes: formData.notes || "",
      details: { ...formData },
    } as any)
    setShowForm(false)
    setFormData({})
    setChecklist(siteChecklistItems.map(() => false))
  }, [selectedFormCode, formData, addMutation])

  const handleDelete = useCallback((id: string) => {
    deleteMutation.mutate(id)
  }, [deleteMutation])

  const getPrintContent = useCallback((record: EventRecord) => {
    const def = formDefs[record.formCode as FormCode]
    const infoItems = [
      { label: "رقم النموذج", value: record.id },
      { label: "نوع النموذج", value: record.formCode },
      { label: "الفعالية", value: record.eventName },
      { label: "التاريخ", value: record.eventDate },
      { label: "الموقع", value: record.location },
      { label: "مقدم الطلب", value: record.requester },
      { label: "القسم", value: record.department },
      { label: "الحالة", value: record.status },
      { label: "الأولوية", value: record.priority },
      { label: "تاريخ الإنشاء", value: record.createdAt },
    ]
    let html = buildInfoGridHTML(infoItems)

    // Details table
    const detailEntries = Object.entries(record.details).filter(([, v]) => v)
    if (detailEntries.length > 0) {
      const fields = formFields[record.formCode as FormCode] || []
      const rows = detailEntries.map(([k, v]) => {
        const field = fields.find(f => f.key === k)
        return [field?.label || k, v]
      })
      html += `<div class="section"><h3 class="section-title">تفاصيل النموذج</h3>${buildTableHTML(["البيان", "القيمة"], rows)}</div>`
    }

    if (record.notes) {
      html += `<div class="section"><h3 class="section-title">ملاحظات</h3><p style="font-size:11.5px;padding:6px 0">${record.notes}</p></div>`
    }

    html += buildSignaturesHTML(["مقدم الطلب", "مسؤول الفعاليات", "مشرف الوحدة", "المدير المعتمد"])
    return html
  }, [])

  const getNewFormPrintContent = useCallback(() => {
    const fields = formFields[selectedFormCode]
    const infoItems = fields
      .filter(f => f.type !== "textarea")
      .map(f => ({ label: f.label, value: formData[f.key] || "—" }))
    let html = buildInfoGridHTML(infoItems)

    const textAreas = fields.filter(f => f.type === "textarea")
    textAreas.forEach(f => {
      if (formData[f.key]) {
        html += `<div class="section"><h3 class="section-title">${f.label}</h3><p style="font-size:11.5px;padding:6px 0">${formData[f.key]}</p></div>`
      }
    })

    if (selectedFormCode === "EV-CHK") {
      const rows = siteChecklistItems.map((item, i) => [String(i + 1), item, checklist[i] ? "✓ مكتمل" : "○ لم يتم"])
      html += `<div class="section"><h3 class="section-title">قائمة التحقق</h3>${buildTableHTML(["#", "البند", "الحالة"], rows)}</div>`
    }

    html += buildSignaturesHTML(["مقدم الطلب", "مسؤول الفعاليات", "مشرف الوحدة", "المدير المعتمد"])
    return html
  }, [selectedFormCode, formData, checklist])

  return (
    <Layout title="إدارة نماذج الفعاليات" subtitle="نماذج EV-01 إلى EV-05 + قائمة تحقق جاهزية الموقع">
      <div className="p-4 md:p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Calendar className="h-7 w-7 text-primary" />
              إدارة نماذج الفعاليات
            </h1>
            <p className="text-muted-foreground text-sm mt-1">نماذج EV-01 إلى EV-05 + قائمة تحقق جاهزية الموقع</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => { setShowForm(true); setSelectedFormCode("EV-01"); setFormData({}) }}>
              <Plus className="h-4 w-4 ml-1" /> نموذج جديد
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي النماذج" value={stats.total} icon={FileText} variant="primary" />
          <StatCard title="قيد المعالجة" value={stats.pending} icon={Clock} variant="warning" />
          <StatCard title="معتمد" value={stats.approved} icon={CheckCircle2} variant="success" />
          <StatCard title="مكتمل" value={stats.completed} icon={Archive} variant="info" />
        </div>

        {/* Tabs & Content */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
            <TabsList className="flex-wrap h-auto gap-1">
              <TabsTrigger value="all" className="text-xs">الكل</TabsTrigger>
              {(Object.keys(formDefs) as FormCode[]).map(code => (
                <TabsTrigger key={code} value={code} className="text-xs">{code}</TabsTrigger>
              ))}
            </TabsList>
            <div className="relative w-full md:w-64">
              <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="بحث..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-9"
              />
            </div>
          </div>

          {/* Form Cards Grid */}
          {activeTab === "all" && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {(Object.entries(formDefs) as [FormCode, typeof formDefs[FormCode]][]).map(([code, def]) => {
                const Icon = def.icon
                const count = records.filter(r => r.formCode === code).length
                return (
                  <motion.div key={code} whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
                    <Card className="cursor-pointer hover:shadow-md transition-shadow border-border" onClick={() => { setSelectedFormCode(code); setShowForm(true); setFormData({}) }}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <div className={cn("p-2.5 rounded-lg", def.bg)}>
                            <Icon className={cn("h-5 w-5", def.color)} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="text-[10px] font-bold">{code}</Badge>
                              <span className="text-xs text-muted-foreground">{count} سجل</span>
                            </div>
                            <h3 className="font-semibold text-sm text-foreground truncate">{def.title}</h3>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{def.description}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          )}

          {/* Records Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">
                {activeTab === "all" ? "جميع سجلات الفعاليات" : `سجلات ${formDefs[activeTab as FormCode]?.title}`}
                <Badge variant="secondary" className="mr-2 text-xs">{filteredRecords.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">النموذج</TableHead>
                      <TableHead className="text-right">الفعالية</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">الموقع</TableHead>
                      <TableHead className="text-right">مقدم الطلب</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRecords.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                          لا توجد سجلات
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredRecords.map(record => (
                        <TableRow key={record.id} className="hover:bg-muted/50">
                          <TableCell className="font-mono text-xs">{record.id}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px]">{record.formCode}</Badge>
                          </TableCell>
                          <TableCell className="font-medium text-sm">{record.eventName}</TableCell>
                          <TableCell className="text-xs">{record.eventDate}</TableCell>
                          <TableCell className="text-xs">{record.location}</TableCell>
                          <TableCell className="text-xs">{record.requester}</TableCell>
                          <TableCell><StatusBadge status={record.status} /></TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setViewRecord(record)}
                              onDelete={() => handleDelete(record.id)}
                              printConfig={{
                                title: formDefs[record.formCode as FormCode]?.title || "",
                                formCode: record.formCode,
                                getContentHTML: () => getPrintContent(record),
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </Tabs>

        {/* ─── New Form Dialog ─── */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg">
                {(() => { const Icon = formDefs[selectedFormCode].icon; return <Icon className={cn("h-5 w-5", formDefs[selectedFormCode].color)} /> })()}
                {formDefs[selectedFormCode].title}
                <Badge variant="outline" className="text-xs mr-2">{selectedFormCode}</Badge>
              </DialogTitle>
              <DialogDescription>{formDefs[selectedFormCode].description}</DialogDescription>
            </DialogHeader>

            {/* Form Code Selector */}
            <div className="mb-4">
              <Label className="text-xs text-muted-foreground mb-1 block">اختر نوع النموذج</Label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(formDefs) as FormCode[]).map(code => (
                  <Button
                    key={code}
                    size="sm"
                    variant={selectedFormCode === code ? "default" : "outline"}
                    className="text-xs"
                    onClick={() => { setSelectedFormCode(code); setFormData({}) }}
                  >
                    {code}
                  </Button>
                ))}
              </div>
            </div>

            {/* Workflow Map */}
            <Card className="mb-4 bg-muted/30">
              <CardContent className="p-3">
                <p className="text-xs text-muted-foreground mb-2 font-semibold">خريطة التدفق</p>
                <WorkflowMap steps={workflowSteps[selectedFormCode]} currentStep="إعداد" />
              </CardContent>
            </Card>

            {/* Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formFields[selectedFormCode].map(field => (
                <div key={field.key} className={field.type === "textarea" ? "md:col-span-2" : ""}>
                  <Label className="text-sm mb-1 block">{field.label}</Label>
                  {field.type === "text" || field.type === "number" ? (
                    <Input
                      type={field.type}
                      value={formData[field.key] || ""}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                      placeholder={field.label}
                    />
                  ) : field.type === "date" ? (
                    <Input
                      type="date"
                      value={formData[field.key] || ""}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    />
                  ) : field.type === "select" ? (
                    <Select value={formData[field.key] || ""} onValueChange={(v) => handleFieldChange(field.key, v)}>
                      <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                      <SelectContent>
                        {field.options?.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Textarea
                      value={formData[field.key] || ""}
                      onChange={(e) => handleFieldChange(field.key, e.target.value)}
                      placeholder={field.label}
                      rows={3}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Site Checklist for EV-CHK */}
            {selectedFormCode === "EV-CHK" && (
              <Card className="mt-4 border-success/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-success flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" /> قائمة تحقق الجاهزية ({checklist.filter(Boolean).length}/{siteChecklistItems.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {siteChecklistItems.map((item, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                      <Checkbox
                        checked={checklist[i]}
                        onCheckedChange={(v) => {
                          const next = [...checklist]
                          next[i] = !!v
                          setChecklist(next)
                        }}
                      />
                      <span className={cn("text-sm", checklist[i] && "line-through text-muted-foreground")}>{item}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
              <PrintShareButtons
                title={formDefs[selectedFormCode].title}
                formCode={selectedFormCode}
                getPrintContent={getNewFormPrintContent}
              />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
                <Button onClick={handleSubmit}>
                  <Send className="h-4 w-4 ml-1" /> حفظ وإرسال
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* ─── View Record Dialog ─── */}
        <Dialog open={!!viewRecord} onOpenChange={() => setViewRecord(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {viewRecord && (() => {
              const def = formDefs[viewRecord.formCode as FormCode]
              const Icon = def?.icon || FileText
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <Icon className={cn("h-5 w-5", def?.color)} />
                      {viewRecord.eventName}
                      <Badge variant="outline" className="text-xs">{viewRecord.formCode}</Badge>
                      <StatusBadge status={viewRecord.status} />
                    </DialogTitle>
                    <DialogDescription>{viewRecord.id} — {viewRecord.title}</DialogDescription>
                  </DialogHeader>

                  {/* Workflow */}
                  <Card className="bg-muted/30">
                    <CardContent className="p-3">
                      <WorkflowMap
                        steps={workflowSteps[viewRecord.formCode as FormCode] || []}
                        currentStep={viewRecord.status === "مكتمل" ? "إقفال" : viewRecord.status === "معتمد" ? "تنفيذ" : viewRecord.status === "قيد المراجعة" ? "مراجعة" : "إعداد"}
                      />
                    </CardContent>
                  </Card>

                  {/* Info Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-4">
                    {[
                      { label: "الفعالية", value: viewRecord.eventName, icon: Star },
                      { label: "التاريخ", value: viewRecord.eventDate, icon: Calendar },
                      { label: "الموقع", value: viewRecord.location, icon: MapPin },
                      { label: "مقدم الطلب", value: viewRecord.requester, icon: Users },
                      { label: "القسم", value: viewRecord.department, icon: Building2 },
                      { label: "الأولوية", value: viewRecord.priority, icon: AlertTriangle },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                        <item.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div>
                          <p className="text-[10px] text-muted-foreground">{item.label}</p>
                          <p className="text-sm font-semibold">{item.value}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Details */}
                  {Object.keys(viewRecord.details).length > 0 && (
                    <Card className="mt-4">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm">تفاصيل النموذج</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {Object.entries(viewRecord.details).filter(([, v]) => v).map(([key, val]) => {
                            const field = formFields[viewRecord.formCode as FormCode]?.find(f => f.key === key)
                            return (
                              <div key={key} className="p-2 rounded bg-muted/30">
                                <p className="text-[10px] text-muted-foreground">{field?.label || key}</p>
                                <p className="text-sm">{val}</p>
                              </div>
                            )
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Print */}
                  <div className="flex justify-end mt-4 pt-3 border-t border-border">
                    <PrintShareButtons
                      title={def?.title || viewRecord.title}
                      formCode={viewRecord.formCode}
                      getPrintContent={() => getPrintContent(viewRecord)}
                    />
                  </div>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>
      </div>
      </Layout>
  )
}
