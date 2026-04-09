import { useState, useMemo } from "react"
import { format } from "date-fns"
import { ar } from "date-fns/locale"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Progress } from "@/components/ui/progress"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyDispensing } from "@/hooks/useAcademyDispensing"
import {
  UtensilsCrossed, Users, Minus, Plus, RotateCcw, CheckCircle2, AlertTriangle,
  ClipboardCheck, Package, Search, Sparkles, Printer, Eye, Ban, ThumbsUp,
  Send, FileText, Clock, Calendar as CalendarIcon
} from "lucide-react"

// ─── Workflow ───
const dispensingWorkflow = [
  { key: "prepare", label: "تجهيز الوجبات", desc: "تحضير الكميات حسب الأعداد", responsible: "فريق التغذية" },
  { key: "verify", label: "مراجعة الأعداد", desc: "مطابقة الكميات مع الحضور", responsible: "مشرف التغذية" },
  { key: "distribute", label: "التوزيع بالفصول", desc: "توزيع الوجبات على الفصول", responsible: "المشرفون" },
  { key: "count", label: "تسجيل الكميات", desc: "تسجيل المنصرف لكل فصل", responsible: "مشرف الفصل" },
  { key: "compare", label: "مقارنة وحصر", desc: "مقارنة الفعلي بالمنصرف والمتبقي", responsible: "مسؤول التشغيل" },
  { key: "report", label: "إقفال التقرير", desc: "إعداد التقرير النهائي", responsible: "مدير التغذية" },
]

// ─── Types ───
type DispensingRecord = {
  id: string
  dbId?: string
  date: string
  academy: string
  mealType: string
  status: string
  workflowStep: number
  preparedBy: string
  supervisedBy: string
  totalStudents: number
  totalDispensed: number
  totalRemaining: number
  coveragePercent: number
  notes: string
  classes: ClassDispensing[]
  createdAt: string
}

type ClassDispensing = {
  stage: string
  className: string
  totalStudents: number
  dispensed: number
  absent: number
  notes: string
}

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "قيد التجهيز": "bg-slate-100 text-slate-700",
    "قيد المراجعة": "bg-blue-100 text-blue-700",
    "جاري التوزيع": "bg-amber-100 text-amber-700",
    "تسجيل الكميات": "bg-purple-100 text-purple-700",
    "مقارنة وحصر": "bg-orange-100 text-orange-700",
    "مكتمل": "bg-emerald-100 text-emerald-700",
    "ملغي": "bg-rose-100 text-rose-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

const statusByStep = (step: number): string => {
  const map: Record<number, string> = {
    0: "قيد التجهيز", 1: "قيد المراجعة", 2: "جاري التوزيع",
    3: "تسجيل الكميات", 4: "مقارنة وحصر", 5: "مكتمل",
  }
  return map[step] || "قيد التجهيز"
}

// ─── Mock Data ───
const defaultClasses: ClassDispensing[] = [
  { stage: "ابتدائي", className: "أول/أ", totalStudents: 28, dispensed: 28, absent: 0, notes: "" },
  { stage: "ابتدائي", className: "ثاني/أ", totalStudents: 25, dispensed: 24, absent: 1, notes: "طالب غائب" },
  { stage: "ابتدائي", className: "ثالث/أ", totalStudents: 30, dispensed: 30, absent: 0, notes: "" },
  { stage: "ابتدائي", className: "رابع/أ", totalStudents: 22, dispensed: 20, absent: 2, notes: "غياب بعذر" },
  { stage: "ابتدائي", className: "خامس/أ", totalStudents: 26, dispensed: 26, absent: 0, notes: "" },
  { stage: "ابتدائي", className: "سادس/أ", totalStudents: 24, dispensed: 22, absent: 2, notes: "" },
  { stage: "متوسط", className: "أول/أ", totalStudents: 20, dispensed: 19, absent: 1, notes: "" },
  { stage: "متوسط", className: "ثاني/أ", totalStudents: 18, dispensed: 18, absent: 0, notes: "" },
  { stage: "متوسط", className: "ثالث/أ", totalStudents: 22, dispensed: 20, absent: 2, notes: "" },
  { stage: "ثانوي", className: "أول/أ", totalStudents: 15, dispensed: 15, absent: 0, notes: "" },
  { stage: "ثانوي", className: "ثاني/أ", totalStudents: 12, dispensed: 11, absent: 1, notes: "" },
  { stage: "ثانوي", className: "ثالث/أ", totalStudents: 10, dispensed: 10, absent: 0, notes: "" },
]

const initRecords = (): DispensingRecord[] => {
  const classes1 = defaultClasses.map(c => ({ ...c }))
  const t1 = classes1.reduce((s, c) => s + c.totalStudents, 0)
  const d1 = classes1.reduce((s, c) => s + c.dispensed, 0)
  const classes2 = defaultClasses.map(c => ({ ...c, dispensed: Math.floor(c.totalStudents * 0.85), absent: Math.ceil(c.totalStudents * 0.15) }))
  const t2 = classes2.reduce((s, c) => s + c.totalStudents, 0)
  const d2 = classes2.reduce((s, c) => s + c.dispensed, 0)
  return [
    {
      id: "MD-001", date: "2026-03-16", academy: "أكاديمية البنين", mealType: "غداء",
      status: "مكتمل", workflowStep: 5, preparedBy: "فريق التغذية", supervisedBy: "أحمد السالم",
      totalStudents: t1, totalDispensed: d1, totalRemaining: t1 - d1,
      coveragePercent: Math.round((d1 / t1) * 100),
      notes: "تم الصرف بنجاح - لا توجد ملاحظات", classes: classes1,
      createdAt: "2026-03-16T07:00:00",
    },
    {
      id: "MD-002", date: "2026-03-16", academy: "أكاديمية البنات", mealType: "غداء",
      status: "جاري التوزيع", workflowStep: 2, preparedBy: "فريق التغذية", supervisedBy: "نورة الأحمدي",
      totalStudents: t2, totalDispensed: d2, totalRemaining: t2 - d2,
      coveragePercent: Math.round((d2 / t2) * 100),
      notes: "جاري التوزيع على الفصول", classes: classes2,
      createdAt: "2026-03-16T07:30:00",
    },
  ]
}

export default function MealDispensing() {
  const { records: dbRecords, createRecord, updateRecord } = useAcademyDispensing()

  const records: DispensingRecord[] = useMemo(() => dbRecords.map((r, idx) => {
    const classes = Array.isArray(r.classes) ? (r.classes as unknown as ClassDispensing[]) : defaultClasses
    return {
      id: `MD-${String(idx + 1).padStart(3, "0")}`,
      dbId: r.id,
      date: r.date,
      academy: r.academy,
      mealType: r.meal_type || "غداء",
      status: r.status || "قيد التجهيز",
      workflowStep: r.workflow_step || 0,
      preparedBy: r.prepared_by || "فريق التغذية",
      supervisedBy: r.supervised_by || "",
      totalStudents: r.total_students || 0,
      totalDispensed: r.total_dispensed || 0,
      totalRemaining: r.total_remaining || 0,
      coveragePercent: r.coverage_percent || 0,
      notes: r.notes || "",
      classes,
      createdAt: r.created_at,
    }
  }), [dbRecords])
  const [selected, setSelected] = useState<DispensingRecord | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [activeTab, setActiveTab] = useState("records")
  const [filterStage, setFilterStage] = useState("all")

  // Filters
  const [search, setSearch] = useState("")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterMealType, setFilterMealType] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined)
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined)

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // New form
  const [newForm, setNewForm] = useState({
    academy: "أكاديمية البنين",
    mealType: "غداء",
    date: new Date().toISOString().split("T")[0],
    supervisedBy: "",
    notes: "",
  })
  const [newClasses, setNewClasses] = useState<ClassDispensing[]>(
    defaultClasses.map(c => ({ ...c, dispensed: 0, absent: 0, notes: "" }))
  )

  // ─── Stats ───
  const stats = useMemo(() => {
    const total = records.length
    const completed = records.filter(r => r.status === "مكتمل").length
    const inProgress = records.filter(r => r.status !== "مكتمل" && r.status !== "ملغي").length
    const allStudents = records.reduce((s, r) => s + r.totalStudents, 0)
    const allDispensed = records.reduce((s, r) => s + r.totalDispensed, 0)
    const avgCoverage = total > 0 ? Math.round(records.reduce((s, r) => s + r.coveragePercent, 0) / total) : 0
    return { total, completed, inProgress, allStudents, allDispensed, avgCoverage }
  }, [records])

  // ─── Filter ───
  const filtered = useMemo(() => records.filter(r => {
    if (search && !r.id.includes(search) && !r.academy.includes(search) && !r.supervisedBy.includes(search)) return false
    if (filterAcademy !== "all" && r.academy !== filterAcademy) return false
    if (filterStatus !== "all" && r.status !== filterStatus) return false
    if (filterMealType !== "all" && r.mealType !== filterMealType) return false
    if (dateFrom && new Date(r.date) < dateFrom) return false
    if (dateTo && new Date(r.date) > dateTo) return false
    return true
  }), [records, search, filterAcademy, filterStatus, filterMealType, dateFrom, dateTo])

  const resetFilters = () => {
    setSearch(""); setFilterAcademy("all"); setFilterStatus("all")
    setFilterMealType("all"); setDateFrom(undefined); setDateTo(undefined)
  }

  // ─── Actions ───
  const advanceWorkflow = (rec: DispensingRecord) => {
    if (rec.workflowStep >= 5) return
    const nextStep = rec.workflowStep + 1
    if (rec.dbId) {
      updateRecord.mutate({ id: rec.dbId, workflow_step: nextStep, status: statusByStep(nextStep) })
    }
    toast.success(`تم تقدم ${rec.id} إلى مرحلة: ${statusByStep(nextStep)}`)
    if (selected?.id === rec.id) setSelected(prev => prev ? { ...prev, workflowStep: nextStep, status: statusByStep(nextStep) } : null)
  }

  const cancelRecord = (rec: DispensingRecord) => {
    if (rec.dbId) {
      updateRecord.mutate({ id: rec.dbId, status: "ملغي", workflow_step: -1 })
    }
    toast.success(`تم إلغاء عملية الصرف ${rec.id}`)
  }

  const updateClassDispensed = (recId: string, classIdx: number, delta: number) => {
    const rec = records.find(r => r.id === recId)
    if (!rec || !rec.dbId) return
    const classes = rec.classes.map((c, i) => {
      if (i !== classIdx) return c
      const newVal = Math.max(0, Math.min(c.totalStudents, c.dispensed + delta))
      return { ...c, dispensed: newVal }
    })
    const totalDispensed = classes.reduce((s, c) => s + c.dispensed, 0)
    const totalRemaining = rec.totalStudents - totalDispensed
    const coveragePercent = rec.totalStudents > 0 ? Math.round((totalDispensed / rec.totalStudents) * 100) : 0
    updateRecord.mutate({
      id: rec.dbId,
      classes: classes as any,
      total_dispensed: totalDispensed,
      total_remaining: totalRemaining,
      coverage_percent: coveragePercent,
    })
  }

  const handleCreate = () => {
    if (!newForm.supervisedBy) { toast.error("يرجى تعبئة اسم المشرف"); return }
    const totalS = newClasses.reduce((s, c) => s + c.totalStudents, 0)
    const totalD = newClasses.reduce((s, c) => s + c.dispensed, 0)
    createRecord.mutate({
      date: newForm.date,
      academy: newForm.academy,
      meal_type: newForm.mealType,
      status: "قيد التجهيز",
      workflow_step: 0,
      prepared_by: "فريق التغذية",
      supervised_by: newForm.supervisedBy,
      total_students: totalS,
      total_dispensed: totalD,
      total_remaining: totalS - totalD,
      coverage_percent: totalS > 0 ? Math.round((totalD / totalS) * 100) : 0,
      notes: newForm.notes,
      classes: newClasses as any,
    })
    setShowNew(false)
    setNewForm({ academy: "أكاديمية البنين", mealType: "غداء", date: new Date().toISOString().split("T")[0], supervisedBy: "", notes: "" })
    setNewClasses(defaultClasses.map(c => ({ ...c, dispensed: 0, absent: 0, notes: "" })))
  }

  // ─── AI ───
  const handleAI = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-meals-ai", {
        body: {
          type: "dispensing_analysis",
          context: {
            records: records.map(r => ({
              id: r.id, date: r.date, academy: r.academy, status: r.status,
              totalStudents: r.totalStudents, totalDispensed: r.totalDispensed,
              totalRemaining: r.totalRemaining, coveragePercent: r.coveragePercent,
              classes: r.classes.map(c => ({
                stage: c.stage, className: c.className,
                total: c.totalStudents, dispensed: c.dispensed, absent: c.absent
              }))
            })),
            stats
          }
        }
      })
      if (error) { toast.error("حدث خطأ في التحليل"); setAiResult("فشل في التحليل"); return }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل في الاتصال") }
    finally { setAiLoading(false) }
  }

  // ─── Print ───
  const handlePrint = (rec: DispensingRecord) => {
    const classRows = rec.classes.map((c, i) => {
      const rem = c.totalStudents - c.dispensed
      const pct = Math.round((c.dispensed / c.totalStudents) * 100)
      return `<tr><td>${i + 1}</td><td>${c.stage}</td><td>${c.className}</td><td>${c.totalStudents}</td><td class="pass">${c.dispensed}</td><td>${c.absent}</td><td class="${rem > 0 ? 'fail' : 'pass'}">${rem}</td><td>${pct}%</td></tr>`
    }).join("")
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير صرف الوجبات - ${rec.id}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:15px}
    th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:13px}
    th{background:#f0f9f0;font-weight:bold;color:#1a5632}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:22px;font-weight:bold;color:#1a5632}
    .form-code{background:#f0f9f0;padding:4px 12px;border-radius:4px;font-size:12px;color:#1a5632}
    .pass{color:#059669;font-weight:bold} .fail{color:#dc2626;font-weight:bold}
    .summary{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:15px 0}
    .summary-item{border:1px solid #ddd;padding:10px;border-radius:6px}
    .summary-label{font-size:11px;color:#666} .summary-value{font-weight:bold;color:#1a5632;font-size:16px}
    @media print{body{padding:15px}}</style></head>
    <body>
    <div class="header"><span class="logo">جمعية أبناء الخيرية</span><span class="form-code">AC-ML-03</span></div>
    <h1>تقرير صرف الوجبات - ${rec.id}</h1>
    <div class="summary">
      <div class="summary-item"><div class="summary-label">الأكاديمية</div><div class="summary-value">${rec.academy}</div></div>
      <div class="summary-item"><div class="summary-label">التاريخ</div><div class="summary-value">${rec.date}</div></div>
      <div class="summary-item"><div class="summary-label">نوع الوجبة</div><div class="summary-value">${rec.mealType}</div></div>
      <div class="summary-item"><div class="summary-label">المشرف</div><div class="summary-value">${rec.supervisedBy}</div></div>
      <div class="summary-item"><div class="summary-label">إجمالي الطلاب</div><div class="summary-value">${rec.totalStudents}</div></div>
      <div class="summary-item"><div class="summary-label">تم الصرف</div><div class="summary-value pass">${rec.totalDispensed}</div></div>
      <div class="summary-item"><div class="summary-label">المتبقي</div><div class="summary-value ${rec.totalRemaining > 0 ? 'fail' : 'pass'}">${rec.totalRemaining}</div></div>
      <div class="summary-item"><div class="summary-label">نسبة التغطية</div><div class="summary-value">${rec.coveragePercent}%</div></div>
    </div>
    <h3 style="color:#1a5632">تفاصيل الصرف حسب الفصول</h3>
    <table><tr><th>م</th><th>المرحلة</th><th>الصف</th><th>الطلاب</th><th>المنصرف</th><th>الغياب</th><th>المتبقي</th><th>النسبة</th></tr>${classRows}</table>
    ${rec.notes ? `<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:12px;margin-top:15px"><strong>ملاحظات:</strong> ${rec.notes}</div>` : ""}
    <div style="margin-top:30px"><table><tr><th>الإعداد</th><th>المراجعة</th><th>الاعتماد</th></tr>
    <tr><td style="height:50px">________</td><td>________</td><td>________</td></tr></table></div>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  // ─── Selected details data ───
  const selectedStages = selected ? ["ابتدائي", "متوسط", "ثانوي"].filter(s => selected.classes.some(c => c.stage === s)) : []
  const filteredClasses = selected
    ? (filterStage === "all" ? selected.classes : selected.classes.filter(c => c.stage === filterStage))
    : []

  return (
    <Layout title="صرف الوجبات على الطلاب" subtitle="متابعة توزيع الوجبات حسب المرحلة والصف الدراسي">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق صرف الوجبات (AC-ML-03)" stages={dispensingWorkflow} />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="إجمالي السجلات" value={stats.total} icon={FileText} variant="sky" subtitle="عمليات صرف" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle2} variant="emerald" subtitle="تم الإنجاز" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={Clock} variant="amber" subtitle="جاري العمل" />
          <StatCard title="متوسط التغطية" value={`${stats.avgCoverage}%`} icon={ClipboardCheck} variant="green" subtitle="نسبة الصرف" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="grid grid-cols-2 gap-2 bg-transparent h-auto p-0">
            {[
              { v: "records", label: "سجلات الصرف", icon: FileText, count: filtered.length },
              { v: "analytics", label: "الإحصائيات والتحليل", icon: Sparkles, count: null },
            ].map(t => (
              <TabsTrigger key={t.v} value={t.v} className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm border rounded-lg px-3 py-2.5 flex items-center gap-2 transition-all hover:scale-[1.02]">
                <t.icon className="h-4 w-4" />
                <span className="text-sm font-medium">{t.label}</span>
                {t.count !== null && <Badge variant="secondary" className="text-xs px-1.5 min-w-[20px]">{t.count}</Badge>}
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Records Tab */}
          <TabsContent value="records" className="space-y-4">
            {/* Toolbar */}
            <Card className="shadow-sm">
              <CardContent className="py-3 px-4 space-y-3">
                <div className="flex flex-wrap items-center gap-3" dir="rtl">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="absolute right-2.5 top-2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالرقم أو الأكاديمية أو المشرف..." value={search} onChange={e => setSearch(e.target.value)} className="h-9 pr-8 text-xs" />
                  </div>
                  <Select value={filterAcademy} onValueChange={setFilterAcademy}>
                    <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الأكاديميات</SelectItem>
                      <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                      <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[140px] h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الحالات</SelectItem>
                      <SelectItem value="قيد التجهيز">قيد التجهيز</SelectItem>
                      <SelectItem value="قيد المراجعة">قيد المراجعة</SelectItem>
                      <SelectItem value="جاري التوزيع">جاري التوزيع</SelectItem>
                      <SelectItem value="تسجيل الكميات">تسجيل الكميات</SelectItem>
                      <SelectItem value="مقارنة وحصر">مقارنة وحصر</SelectItem>
                      <SelectItem value="مكتمل">مكتمل</SelectItem>
                      <SelectItem value="ملغي">ملغي</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filterMealType} onValueChange={setFilterMealType}>
                    <SelectTrigger className="w-[120px] h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الوجبات</SelectItem>
                      <SelectItem value="فطور">فطور</SelectItem>
                      <SelectItem value="غداء">غداء</SelectItem>
                      <SelectItem value="عشاء">عشاء</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-wrap items-center gap-3" dir="rtl">
                  {/* Date From */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-[150px] h-9 text-xs justify-start gap-1.5", !dateFrom && "text-muted-foreground")}>
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {dateFrom ? format(dateFrom, "yyyy-MM-dd") : "من تاريخ"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} locale={ar} initialFocus className={cn("p-3 pointer-events-auto")} />
                    </PopoverContent>
                  </Popover>
                  {/* Date To */}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-[150px] h-9 text-xs justify-start gap-1.5", !dateTo && "text-muted-foreground")}>
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {dateTo ? format(dateTo, "yyyy-MM-dd") : "إلى تاريخ"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={dateTo} onSelect={setDateTo} locale={ar} initialFocus className={cn("p-3 pointer-events-auto")} />
                    </PopoverContent>
                  </Popover>
                  <Button size="sm" variant="outline" className="gap-1" onClick={resetFilters}>
                    <RotateCcw className="h-3.5 w-3.5" /> إعادة
                  </Button>
                  <div className="flex-1" />
                  <Button size="sm" className="gap-1 bg-primary hover:bg-primary/90" onClick={() => setShowNew(true)}>
                    <Package className="h-3.5 w-3.5" /> صرف جديد
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Table */}
            <Card>
              <CardContent className="p-0">
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-xs">الرقم</TableHead>
                        <TableHead className="text-xs">التاريخ</TableHead>
                        <TableHead className="text-xs">الأكاديمية</TableHead>
                        <TableHead className="text-xs">الوجبة</TableHead>
                        <TableHead className="text-xs text-center">الطلاب</TableHead>
                        <TableHead className="text-xs text-center">المنصرف</TableHead>
                        <TableHead className="text-xs text-center">المتبقي</TableHead>
                        <TableHead className="text-xs text-center">التغطية</TableHead>
                        <TableHead className="text-xs">الحالة</TableHead>
                        <TableHead className="text-xs text-center">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.length === 0 ? (
                        <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">لا توجد سجلات</TableCell></TableRow>
                      ) : filtered.map(rec => (
                        <TableRow key={rec.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelected(rec)}>
                          <TableCell className="font-mono text-xs font-bold text-primary">{rec.id}</TableCell>
                          <TableCell className="text-xs">{rec.date}</TableCell>
                          <TableCell className="text-xs">{rec.academy}</TableCell>
                          <TableCell className="text-xs">{rec.mealType}</TableCell>
                          <TableCell className="text-center font-mono text-xs">{rec.totalStudents}</TableCell>
                          <TableCell className="text-center font-mono text-xs text-emerald-600 font-bold">{rec.totalDispensed}</TableCell>
                          <TableCell className="text-center font-mono text-xs">
                            <Badge variant="outline" className={rec.totalRemaining > 0 ? "text-amber-600 border-amber-300" : "text-emerald-600 border-emerald-300"}>
                              {rec.totalRemaining}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center gap-1.5 justify-center">
                              <Progress value={rec.coveragePercent} className="h-1.5 w-10" />
                              <span className="text-[10px] font-mono">{rec.coveragePercent}%</span>
                            </div>
                          </TableCell>
                          <TableCell><Badge className={statusColor(rec.status)}>{rec.status}</Badge></TableCell>
                          <TableCell className="text-center" onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => setSelected(rec)}
                              onPrint={() => handlePrint(rec)}
                              onDelete={rec.status !== "مكتمل" ? () => cancelRecord(rec) : undefined}
                              extraActions={rec.status !== "مكتمل" && rec.status !== "ملغي" ? [
                                { label: "تقدم للمرحلة التالية", icon: <Send className="h-3.5 w-3.5" />, onClick: () => advanceWorkflow(rec) }
                              ] : undefined}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <StatCard title="إجمالي الطلاب" value={stats.allStudents} icon={Users} variant="sky" subtitle="مسجلون" unit="طالب" />
              <StatCard title="إجمالي المنصرف" value={stats.allDispensed} icon={Package} variant="emerald" subtitle="وجبات" unit="وجبة" />
              <StatCard title="متوسط التغطية" value={`${stats.avgCoverage}%`} icon={ClipboardCheck} variant="green" subtitle="نسبة الصرف" />
            </div>

            {/* Per-stage summary */}
            {["ابتدائي", "متوسط", "ثانوي"].map(stage => {
              const allClasses = records.flatMap(r => r.classes.filter(c => c.stage === stage))
              const stageTotal = allClasses.reduce((s, c) => s + c.totalStudents, 0)
              const stageDisp = allClasses.reduce((s, c) => s + c.dispensed, 0)
              const stageAbs = allClasses.reduce((s, c) => s + c.absent, 0)
              const stagePct = stageTotal > 0 ? Math.round((stageDisp / stageTotal) * 100) : 0
              return (
                <Card key={stage}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> {stage}</CardTitle>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>الطلاب: <strong className="text-foreground">{stageTotal}</strong></span>
                        <span>المنصرف: <strong className="text-emerald-600">{stageDisp}</strong></span>
                        <span>الغياب: <strong className="text-amber-600">{stageAbs}</strong></span>
                        <Badge className={stagePct >= 95 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}>{stagePct}%</Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent><Progress value={stagePct} className="h-2" /></CardContent>
                </Card>
              )
            })}

            <Button variant="outline" className="w-full gap-2" onClick={handleAI} disabled={aiLoading}>
              <Sparkles className="h-4 w-4" /> {aiLoading ? "جاري التحليل..." : "تحليل ذكي لبيانات الصرف"}
            </Button>
          </TabsContent>
        </Tabs>

        {/* ─── Detail Sheet ─── */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-full sm:w-[600px] overflow-y-auto" dir="rtl">
            {selected && (
              <div className="space-y-4 pt-4">
                <SheetHeader>
                  <SheetTitle className="flex items-center gap-2 text-primary">
                    <Package className="h-5 w-5" /> {selected.id} — {selected.academy}
                  </SheetTitle>
                </SheetHeader>

                {/* Workflow progress */}
                <div className="flex items-center gap-1 overflow-x-auto pb-2">
                  {dispensingWorkflow.map((step, idx) => (
                    <div key={step.key} className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded text-[10px] whitespace-nowrap border",
                      idx < selected.workflowStep ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                      idx === selected.workflowStep ? "bg-primary/10 border-primary text-primary font-bold" :
                      "bg-muted/50 border-border text-muted-foreground"
                    )}>
                      {idx < selected.workflowStep ? <CheckCircle2 className="h-3 w-3" /> : <span className="text-[9px]">{idx + 1}</span>}
                      {step.label}
                    </div>
                  ))}
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ["التاريخ", selected.date], ["الوجبة", selected.mealType],
                    ["المشرف", selected.supervisedBy], ["الحالة", selected.status],
                    ["الطلاب", selected.totalStudents.toString()], ["المنصرف", selected.totalDispensed.toString()],
                    ["المتبقي", selected.totalRemaining.toString()], ["التغطية", `${selected.coveragePercent}%`],
                  ].map(([label, value]) => (
                    <div key={label} className="border rounded-lg px-3 py-2">
                      <div className="text-[10px] text-muted-foreground">{label}</div>
                      <div className="font-bold text-sm">{value}</div>
                    </div>
                  ))}
                </div>

                {/* Progress */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">نسبة الإنجاز</span>
                    <span className="font-bold font-mono">{selected.coveragePercent}%</span>
                  </div>
                  <Progress value={selected.coveragePercent} className="h-2.5" />
                </div>

                {/* Stage filter */}
                <Tabs value={filterStage} onValueChange={setFilterStage} dir="rtl">
                  <TabsList className="grid grid-cols-4" dir="rtl">
                    <TabsTrigger value="ثانوي" className="text-xs">ثانوي</TabsTrigger>
                    <TabsTrigger value="متوسط" className="text-xs">متوسط</TabsTrigger>
                    <TabsTrigger value="ابتدائي" className="text-xs">ابتدائي</TabsTrigger>
                    <TabsTrigger value="all" className="text-xs">الكل</TabsTrigger>
                  </TabsList>
                </Tabs>

                {/* Class table */}
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-[10px]">المرحلة</TableHead>
                        <TableHead className="text-[10px]">الصف</TableHead>
                        <TableHead className="text-[10px] text-center">الطلاب</TableHead>
                        <TableHead className="text-[10px] text-center">المنصرف</TableHead>
                        <TableHead className="text-[10px] text-center">الغياب</TableHead>
                        <TableHead className="text-[10px] text-center">المتبقي</TableHead>
                        <TableHead className="text-[10px] text-center">%</TableHead>
                        {selected.status !== "مكتمل" && selected.status !== "ملغي" && <TableHead className="text-[10px] text-center">تعديل</TableHead>}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredClasses.map((c, idx) => {
                        const rem = c.totalStudents - c.dispensed
                        const pct = Math.round((c.dispensed / c.totalStudents) * 100)
                        const globalIdx = selected.classes.indexOf(c)
                        return (
                          <TableRow key={`${c.stage}-${c.className}`}>
                            <TableCell className="text-[11px]">{c.stage}</TableCell>
                            <TableCell className="text-[11px] font-medium">{c.className}</TableCell>
                            <TableCell className="text-center font-mono text-[11px]">{c.totalStudents}</TableCell>
                            <TableCell className="text-center font-mono text-[11px] text-emerald-600 font-bold">{c.dispensed}</TableCell>
                            <TableCell className="text-center font-mono text-[11px] text-amber-600">{c.absent}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className={cn("text-[10px]", rem > 0 ? "text-amber-600 border-amber-300" : "text-emerald-600 border-emerald-300")}>{rem}</Badge>
                            </TableCell>
                            <TableCell className="text-center text-[10px] font-mono">{pct}%</TableCell>
                            {selected.status !== "مكتمل" && selected.status !== "ملغي" && (
                              <TableCell className="text-center">
                                <div className="flex items-center gap-0.5 justify-center">
                                  <Button size="icon" variant="ghost" className="h-5 w-5" disabled={c.dispensed <= 0}
                                    onClick={() => updateClassDispensed(selected.id, globalIdx, -1)}>
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <Button size="icon" variant="ghost" className="h-5 w-5" disabled={c.dispensed >= c.totalStudents}
                                    onClick={() => updateClassDispensed(selected.id, globalIdx, 1)}>
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                </div>
                              </TableCell>
                            )}
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>

                {selected.notes && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs">
                    <strong>ملاحظات:</strong> {selected.notes}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-2 pt-2">
                  {selected.status !== "مكتمل" && selected.status !== "ملغي" && (
                    <>
                      <Button size="sm" className="gap-1 flex-1" onClick={() => advanceWorkflow(selected)}>
                        <Send className="h-3.5 w-3.5" /> المرحلة التالية
                      </Button>
                      <Button size="sm" variant="destructive" className="gap-1" onClick={() => { cancelRecord(selected); setSelected(null) }}>
                        <Ban className="h-3.5 w-3.5" /> إلغاء
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => handlePrint(selected)}>
                    <Printer className="h-3.5 w-3.5" /> طباعة
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── New Dialog ─── */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-3xl max-h-[90vh]" dir="rtl">
            <DialogHeader>
              <DialogTitle className="dialog-header-brand">
                <Package className="h-5 w-5" /> إنشاء سجل صرف وجبات جديد
              </DialogTitle>
            </DialogHeader>
            <div className="overflow-y-auto max-h-[calc(90vh-160px)] space-y-4 px-1">
              {/* Basic info */}
              <div className="form-container green">
                <h3 className="section-title"><span className="section-number">1</span> بيانات الصرف</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">التاريخ *</Label>
                    <Input type="date" value={newForm.date} onChange={e => setNewForm(p => ({ ...p, date: e.target.value }))} className="h-9 text-xs" />
                  </div>
                  <div>
                    <Label className="text-xs">الأكاديمية *</Label>
                    <Select value={newForm.academy} onValueChange={v => setNewForm(p => ({ ...p, academy: v }))}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                        <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">نوع الوجبة *</Label>
                    <Select value={newForm.mealType} onValueChange={v => setNewForm(p => ({ ...p, mealType: v }))}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="فطور">فطور</SelectItem>
                        <SelectItem value="غداء">غداء</SelectItem>
                        <SelectItem value="عشاء">عشاء</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">المشرف المسؤول *</Label>
                    <Input value={newForm.supervisedBy} onChange={e => setNewForm(p => ({ ...p, supervisedBy: e.target.value }))} placeholder="اسم المشرف" className="h-9 text-xs" />
                  </div>
                </div>
              </div>

              {/* Classes */}
              <div className="form-container gold">
                <h3 className="section-title"><span className="section-number">2</span> توزيع الوجبات على الفصول</h3>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-[10px]">المرحلة</TableHead>
                        <TableHead className="text-[10px]">الصف</TableHead>
                        <TableHead className="text-[10px] text-center">الطلاب</TableHead>
                        <TableHead className="text-[10px] text-center">المنصرف</TableHead>
                        <TableHead className="text-[10px] text-center">الغياب</TableHead>
                        <TableHead className="text-[10px] text-center">تعديل</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {newClasses.map((c, idx) => (
                        <TableRow key={`${c.stage}-${c.className}`}>
                          <TableCell className="text-[11px]">{c.stage}</TableCell>
                          <TableCell className="text-[11px] font-medium">{c.className}</TableCell>
                          <TableCell className="text-center font-mono text-[11px]">{c.totalStudents}</TableCell>
                          <TableCell className="text-center font-mono text-[11px] text-emerald-600 font-bold">{c.dispensed}</TableCell>
                          <TableCell className="text-center">
                            <Input type="number" min={0} max={c.totalStudents} value={c.absent}
                              onChange={e => setNewClasses(prev => prev.map((cc, i) => i === idx ? { ...cc, absent: Number(e.target.value) || 0 } : cc))}
                              className="h-7 w-14 text-center text-xs mx-auto" />
                          </TableCell>
                          <TableCell className="text-center">
                            <div className="flex items-center gap-0.5 justify-center">
                              <Button size="icon" variant="ghost" className="h-5 w-5" disabled={c.dispensed <= 0}
                                onClick={() => setNewClasses(prev => prev.map((cc, i) => i === idx ? { ...cc, dispensed: Math.max(0, cc.dispensed - 1) } : cc))}>
                                <Minus className="h-3 w-3" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-5 w-5" disabled={c.dispensed >= c.totalStudents}
                                onClick={() => setNewClasses(prev => prev.map((cc, i) => i === idx ? { ...cc, dispensed: Math.min(cc.totalStudents, cc.dispensed + 1) } : cc))}>
                                <Plus className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="flex items-center justify-between text-xs mt-2 text-muted-foreground">
                  <span>إجمالي الطلاب: <strong className="text-foreground">{newClasses.reduce((s, c) => s + c.totalStudents, 0)}</strong></span>
                  <span>المنصرف: <strong className="text-emerald-600">{newClasses.reduce((s, c) => s + c.dispensed, 0)}</strong></span>
                  <span>المتبقي: <strong className="text-amber-600">{newClasses.reduce((s, c) => s + (c.totalStudents - c.dispensed), 0)}</strong></span>
                </div>
              </div>

              {/* Notes */}
              <div>
                <Label className="text-xs">ملاحظات</Label>
                <Textarea value={newForm.notes} onChange={e => setNewForm(p => ({ ...p, notes: e.target.value }))} placeholder="أي ملاحظات إضافية..." rows={2} className="text-xs" />
              </div>
            </div>
            <DialogFooter className="gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowNew(false)}>إلغاء</Button>
              <Button className="gap-1" onClick={handleCreate}>
                <CheckCircle2 className="h-4 w-4" /> حفظ سجل الصرف
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* AI Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} result={aiResult} loading={aiLoading} title="تحليل ذكي — صرف الوجبات" />
      </div>
    </Layout>
  )
}
