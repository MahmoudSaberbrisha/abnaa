import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { StatCard } from "@/components/StatCard"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { PreviewSheet, PreviewField, PreviewGrid, PreviewSection } from "@/components/ui/preview-sheet"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/sonner"
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { usePrizesAudit, useAddPrizeAudit, useUpdatePrizeAudit, useDeletePrizeAudit } from "@/hooks/useAcademyPrizes"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { supabase } from "@/integrations/supabase/client"
import {
  ClipboardCheck, Plus, Search, Edit, RefreshCw, CheckCircle, AlertTriangle,
  BarChart3, Scale, CalendarClock, ShieldAlert, Calendar, Eye, Trash2,
  X, Printer, Download, CalendarDays, FileText, Package, PlusCircle,
  ArrowDown, Archive, Lightbulb, TrendingUp, Wand2, Loader2
} from "lucide-react"

// ─── Types ───
interface AuditItem {
  id: string
  code: string
  name: string
  system_qty: number
  actual_qty: number
}

const auditStatuses = ["مخطط", "جاري", "مكتمل", "معتمد"]
const auditTypes = [
  { value: "دوري", label: "دوري", desc: "شهري", icon: CalendarClock },
  { value: "مفاجئ", label: "مفاجئ", desc: "رقابي", icon: ShieldAlert },
  { value: "سنوي", label: "سنوي", desc: "مالي", icon: Calendar },
]

const statusColor: Record<string, string> = {
  "مخطط": "bg-blue-100 text-blue-700",
  "جاري": "bg-amber-100 text-amber-700",
  "مكتمل": "bg-emerald-100 text-emerald-700",
  "معتمد": "bg-primary/10 text-primary",
}

const workflowSteps = [
  { key: "تخطيط", label: "تخطيط الجرد", icon: ClipboardCheck, color: "bg-blue-500" },
  { key: "تنفيذ", label: "تنفيذ العد", icon: Package, color: "bg-amber-500" },
  { key: "تحقق", label: "التحقق والمطابقة", icon: Scale, color: "bg-emerald-500" },
  { key: "اعتماد", label: "الاعتماد النهائي", icon: Archive, color: "bg-primary" },
]

function getStepIndex(status: string) {
  if (status === "مخطط") return 0
  if (status === "جاري") return 1
  if (status === "مكتمل") return 2
  if (status === "معتمد") return 3
  return 0
}

function WorkflowMap({ currentStatus }: { currentStatus: string }) {
  const currentIdx = getStepIndex(currentStatus)
  return (
    <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
      {workflowSteps.map((step, i) => {
        const Icon = step.icon
        const isDone = currentIdx > i
        const isActive = currentIdx === i
        return (
          <div key={step.key} className="flex items-center gap-1 flex-1 min-w-[90px]">
            <div className="flex flex-col items-center flex-1">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all
                ${isDone ? "bg-emerald-500 text-white" : isActive ? `${step.color} text-white ring-2 ring-offset-2 ring-primary/30` : "bg-muted text-muted-foreground"}`}>
                {isDone ? <CheckCircle className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>
              <span className={`text-[10px] mt-1.5 text-center leading-tight ${isActive ? "font-bold text-primary" : "text-muted-foreground"}`}>{step.label}</span>
            </div>
            {i < workflowSteps.length - 1 && <ArrowDown className="h-3.5 w-3.5 text-muted-foreground/40 rotate-[-90deg] shrink-0 -mt-4" />}
          </div>
        )
      })}
    </div>
  )
}

// ─── AI Actions ───
const aiActions: AIQuickAction[] = [
  { id: "comprehensive", label: "تحليل شامل", icon: BarChart3, color: "text-blue-600", bgColor: "bg-blue-100", prompt: "قدّم تحليلاً شاملاً لعمليات جرد الهدايا والجوائز مع تقييم دقة المخزون ونسب التطابق والفروقات" },
  { id: "risks", label: "تقييم المخاطر", icon: ShieldAlert, color: "text-red-600", bgColor: "bg-red-100", prompt: "حدد المخاطر المرتبطة بفروقات الجرد مثل الفاقد والعجز وعدم انتظام الجرد الدوري وضعف الرقابة" },
  { id: "optimize", label: "توصيات التحسين", icon: Lightbulb, color: "text-amber-600", bgColor: "bg-amber-100", prompt: "قدّم توصيات لتحسين عمليات الجرد وتقليل الفروقات وتعزيز الرقابة على المخزون" },
  { id: "forecast", label: "تنبؤ وتخطيط", icon: TrendingUp, color: "text-emerald-600", bgColor: "bg-emerald-100", prompt: "قدّم خطة جرد مقترحة للفترة القادمة بناءً على تاريخ الفروقات وأنماط الاستهلاك" },
]

const formTabs: FormTabItem[] = [
  { id: "basic", label: "بيانات الجرد", icon: FileText },
  { id: "items", label: "أصناف الجرد", icon: Package },
  { id: "notes", label: "الملاحظات", icon: ClipboardCheck },
]

const emptyItem: AuditItem = { id: "", code: "", name: "", system_qty: 0, actual_qty: 0 }
const genItemId = () => Math.random().toString(36).slice(2, 9)

const emptyForm = {
  audit_number: "", audit_date: new Date().toISOString().split("T")[0],
  academy: "", auditor: "", audit_type: "دوري", notes: "",
  items: [] as AuditItem[],
}

export default function PrizesAudit() {
  const { data: audits, isLoading, refetch } = usePrizesAudit()
  const addAudit = useAddPrizeAudit()
  const updateAudit = useUpdatePrizeAudit()
  const deleteAudit = useDeletePrizeAudit()

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [detailDialog, setDetailDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [activeTab, setActiveTab] = useState("basic")
  const [selectedRecord, setSelectedRecord] = useState<any>(null)
  const [aiFilling, setAiFilling] = useState(false)

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const { data, error } = await supabase.functions.invoke("prizes-ai", {
        body: { type: "fill_audit", context: "أنشئ بيانات جرد هدايا وجوائز واقعية ومناسبة للأكاديمية" }
      })
      if (error) { toast.error("حدث خطأ أثناء التوليد"); return }
      if (data?.fields) {
        const items = (data.fields.items || []).map((it: any) => ({ ...it, id: genItemId() }))
        setForm(f => ({
          ...f,
          academy: data.fields.academy || f.academy,
          auditor: data.fields.auditor || f.auditor,
          audit_type: data.fields.audit_type || f.audit_type,
          notes: data.fields.notes || f.notes,
          items: items.length > 0 ? items : f.items,
        }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      }
    } catch { toast.error("فشل الاتصال بالذكاء الاصطناعي") }
    finally { setAiFilling(false) }
  }

  const hasFilters = search || statusFilter !== "all" || typeFilter !== "all" || dateFrom || dateTo
  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setTypeFilter("all"); setDateFrom(""); setDateTo("") }

  const filtered = useMemo(() => {
    if (!audits) return []
    return audits.filter((a: any) => {
      if (search && !a.audit_number?.includes(search) && !a.academy?.includes(search) && !a.auditor?.includes(search)) return false
      if (statusFilter !== "all" && a.status !== statusFilter) return false
      if (typeFilter !== "all" && a.audit_type !== typeFilter) return false
      if (dateFrom && a.audit_date < dateFrom) return false
      if (dateTo && a.audit_date > dateTo) return false
      return true
    })
  }, [audits, search, statusFilter, typeFilter, dateFrom, dateTo])

  const stats = useMemo(() => {
    if (!audits) return { total: 0, completed: 0, hasVariance: 0, totalVariance: 0 }
    return {
      total: audits.length,
      completed: audits.filter((a: any) => a.status === "مكتمل" || a.status === "معتمد").length,
      hasVariance: audits.filter((a: any) => (a.variance || 0) !== 0).length,
      totalVariance: audits.reduce((s: number, a: any) => s + Math.abs(a.variance || 0), 0),
    }
  }, [audits])

  const generateNumber = () => `AUD-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`

  // Items helpers
  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ...emptyItem, id: genItemId() }] }))
  const updateItem = (id: string, field: keyof AuditItem, value: any) =>
    setForm(f => ({ ...f, items: f.items.map(it => it.id === id ? { ...it, [field]: value } : it) }))
  const removeItem = (id: string) => setForm(f => ({ ...f, items: f.items.filter(it => it.id !== id) }))

  const totalSystem = form.items.reduce((s, it) => s + it.system_qty, 0)
  const totalActual = form.items.reduce((s, it) => s + it.actual_qty, 0)
  const totalVariance = totalActual - totalSystem

  const openAdd = () => {
    setEditingId(null)
    setForm({ ...emptyForm, audit_number: generateNumber(), items: [{ ...emptyItem, id: genItemId() }] })
    setActiveTab("basic"); setDialogOpen(true)
  }
  const openEdit = (item: any) => {
    setEditingId(item.id)
    const existingItems: AuditItem[] = Array.isArray(item.items)
      ? item.items.map((it: any) => ({ id: genItemId(), code: it.code || "", name: it.name || "", system_qty: it.system_qty || 0, actual_qty: it.actual_qty || 0 }))
      : []
    setForm({
      audit_number: item.audit_number, audit_date: item.audit_date, academy: item.academy || "",
      auditor: item.auditor || "", audit_type: item.audit_type || "دوري", notes: item.notes || "",
      items: existingItems.length > 0 ? existingItems : [{ ...emptyItem, id: genItemId() }],
    })
    setActiveTab("basic"); setDialogOpen(true)
  }
  const openDetail = (item: any) => { setSelectedRecord(item); setDetailDialog(true) }

  const handleSave = () => {
    if (!form.audit_number) { toast.error("رقم الجرد مطلوب"); return }
    if (form.items.length === 0) { toast.error("يرجى إضافة صنف واحد على الأقل"); return }
    if (form.items.some(it => !it.name.trim())) { toast.error("يرجى تعبئة اسم كل صنف"); return }
    const payload = {
      audit_number: form.audit_number, audit_date: form.audit_date,
      academy: form.academy, auditor: form.auditor, audit_type: form.audit_type,
      total_system_qty: totalSystem, total_actual_qty: totalActual, variance: totalVariance,
      items: form.items.map(it => ({ code: it.code, name: it.name, system_qty: it.system_qty, actual_qty: it.actual_qty })),
      notes: form.notes,
    }
    if (editingId) updateAudit.mutate({ id: editingId, ...payload })
    else addAudit.mutate(payload)
    setDialogOpen(false)
  }

  const handleStatusChange = (id: string, newStatus: string) => {
    updateAudit.mutate({
      id, status: newStatus,
      ...(newStatus === "معتمد" ? { approved_by: "المدير", approval_date: new Date().toISOString() } : {}),
    })
  }

  const handlePrint = () => {
    const rows = filtered.map((a: any) => `
      <tr>
        <td>${a.audit_number}</td><td>${a.audit_date}</td><td>${a.academy || "مركزي"}</td>
        <td>${a.audit_type}</td><td style="text-align:center;color:#3b82f6;font-weight:bold">${a.total_system_qty}</td>
        <td style="text-align:center;color:#16a34a;font-weight:bold">${a.total_actual_qty}</td>
        <td style="text-align:center;font-weight:bold;color:${(a.variance || 0) < 0 ? '#dc2626' : (a.variance || 0) > 0 ? '#d97706' : '#16a34a'}">${a.variance || 0}</td>
        <td>${a.status}</td>
      </tr>`).join("")
    const html = `<html dir="rtl"><head><meta charset="utf-8"><title>تقرير جرد الهدايا</title>
      <style>body{font-family:Cairo,sans-serif;padding:30px}table{width:100%;border-collapse:collapse;margin-top:20px}
      th,td{border:1px solid #ddd;padding:10px;text-align:right;font-size:13px}
      th{background:#f0f0f0;font-weight:600}h1{font-size:20px;color:#333}
      .meta{display:flex;gap:30px;font-size:13px;color:#666;margin-top:8px}
      </style></head><body><h1>📋 تقرير جرد الهدايا والجوائز</h1>
      <div class="meta"><span>التاريخ: ${new Date().toLocaleDateString("ar-SA")}</span>
      <span>عدد العمليات: ${filtered.length}</span>
      <span>إجمالي الفروقات: ${filtered.reduce((s: number, a: any) => s + Math.abs(a.variance || 0), 0)}</span></div>
      <table><thead><tr><th>رقم الجرد</th><th>التاريخ</th><th>الأكاديمية</th><th>النوع</th>
      <th>النظام</th><th>الفعلي</th><th>الفرق</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`
    const w = window.open("", "_blank")
    w?.document.write(html); w?.document.close(); w?.print()
  }

  const handleExport = () => {
    const header = "رقم الجرد,التاريخ,الأكاديمية,النوع,النظام,الفعلي,الفرق,الحالة\n"
    const rows = filtered.map((a: any) =>
      `${a.audit_number},${a.audit_date},${a.academy || "مركزي"},${a.audit_type},${a.total_system_qty},${a.total_actual_qty},${a.variance || 0},${a.status}`
    ).join("\n")
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob)
    a.download = `جرد_الهدايا_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    toast.success("تم تصدير البيانات بنجاح")
  }

  const buildAIContext = (_actionId: string) => {
    const data = audits || []
    return `بيانات عمليات الجرد:\n- إجمالي العمليات: ${data.length}\n- مكتملة: ${stats.completed}\n- بها فروقات: ${stats.hasVariance}\n- إجمالي الفروقات: ${stats.totalVariance}\n- أنواع الجرد: ${[...new Set(data.map((a: any) => a.audit_type))].join("، ")}\n- الأكاديميات: ${[...new Set(data.map((a: any) => a.academy).filter(Boolean))].join("، ") || "مركزي"}\n- آخر جرد: ${data[0]?.audit_date || "لا يوجد"}`
  }

  if (isLoading) {
    return (
      <Layout title="الجرد (Inventory Audit)" subtitle="المسار 4: التأكد من تطابق النظام مع الواقع">
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="الجرد (Inventory Audit)" subtitle="المسار 4: التأكد من تطابق النظام مع الواقع">
      <div className="space-y-6">

        {/* Audit Types Reference */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {auditTypes.map(t => {
            const Icon = t.icon
            const count = audits?.filter((a: any) => a.audit_type === t.value).length || 0
            return (
              <Card key={t.value} className="border-primary/20">
                <CardContent className="py-4 px-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-foreground">{t.label}</p>
                        <p className="text-xs text-muted-foreground">{t.desc}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-xs">{count} عملية</Badge>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Audit Model Formula */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="py-3 px-5">
            <div className="flex items-center gap-3 justify-center flex-wrap">
              <Scale className="h-5 w-5 text-primary" />
              <span className="text-sm font-bold text-foreground">نموذج الجرد:</span>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="text-foreground">الصنف</span>
                <span className="text-muted-foreground">→</span>
                <span className="text-primary">النظام</span>
                <span className="text-muted-foreground">→</span>
                <span className="text-emerald-600">الفعلي</span>
                <span className="text-muted-foreground">→</span>
                <span className="text-destructive">الفرق = الفعلي − النظام</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Workflow */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-primary" />تدفق العملية</CardTitle>
          </CardHeader>
          <CardContent><WorkflowMap currentStatus={selectedRecord?.status || "مخطط"} /></CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="عمليات الجرد" value={stats.total} icon={ClipboardCheck} variant="blue" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle} variant="green" />
          <StatCard title="بها فروقات" value={stats.hasVariance} icon={AlertTriangle} variant="peach" />
          <StatCard title="إجمالي الفروقات" value={stats.totalVariance} icon={BarChart3} variant="yellow" />
        </div>

        {/* AI Panel */}
        <PageAIAnalysisPanel actions={aiActions} buildContext={buildAIContext} aiType="analyze" title="تحليلات الجرد الذكية" />

        {/* Toolbar */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-end justify-between">
              <div className="flex gap-3 items-end flex-wrap">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالرقم أو الأكاديمية أو المدقق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 w-56 h-9" />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32 h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {auditStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-32 h-9"><SelectValue placeholder="النوع" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأنواع</SelectItem>
                    {auditTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="flex gap-2 items-center">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-36 h-9" />
                  <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-36 h-9" />
                </div>
                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-xs gap-1"><X className="h-3.5 w-3.5" /> مسح</Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handlePrint} className="h-9"><Printer className="h-3.5 w-3.5 me-1" />طباعة</Button>
                <Button variant="outline" size="sm" onClick={handleExport} className="h-9"><Download className="h-3.5 w-3.5 me-1" />تصدير</Button>
                <Button variant="outline" size="sm" onClick={() => refetch()} className="h-9"><RefreshCw className="h-3.5 w-3.5 me-1" />تحديث</Button>
                <Button size="sm" onClick={openAdd} className="h-9"><Plus className="h-3.5 w-3.5 me-1" />جرد جديد</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-primary" />سجل الجرد ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-3 text-right font-medium">رقم الجرد</th>
                    <th className="p-3 text-right font-medium">التاريخ</th>
                    <th className="p-3 text-right font-medium">الأكاديمية</th>
                    <th className="p-3 text-right font-medium">النوع</th>
                    <th className="p-3 text-right font-medium">المدقق</th>
                    <th className="p-3 text-center font-medium text-primary">النظام</th>
                    <th className="p-3 text-center font-medium text-emerald-600">الفعلي</th>
                    <th className="p-3 text-center font-medium text-destructive">الفرق</th>
                    <th className="p-3 text-center font-medium">الحالة</th>
                    <th className="p-3 text-center font-medium">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={10} className="p-8 text-center text-muted-foreground">لا توجد عمليات جرد</td></tr>
                  ) : filtered.map((a: any) => (
                    <tr key={a.id} className={`border-b hover:bg-muted/20 transition-colors cursor-pointer ${selectedRecord?.id === a.id ? "bg-primary/5" : ""}`} onClick={() => setSelectedRecord(a)}>
                      <td className="p-3 font-mono text-xs">{a.audit_number}</td>
                      <td className="p-3">{a.audit_date}</td>
                      <td className="p-3">{a.academy || "مركزي"}</td>
                      <td className="p-3"><Badge variant="outline" className="text-[10px]">{a.audit_type}</Badge></td>
                      <td className="p-3">{a.auditor || "—"}</td>
                      <td className="p-3 text-center font-semibold text-primary">{a.total_system_qty}</td>
                      <td className="p-3 text-center font-semibold text-emerald-600">{a.total_actual_qty}</td>
                      <td className={`p-3 text-center font-bold ${(a.variance || 0) < 0 ? "text-destructive" : (a.variance || 0) > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                        {a.variance || 0}
                      </td>
                      <td className="p-3 text-center">
                        <Badge className={`${statusColor[a.status] || ""} border-0 text-[10px]`}>{a.status}</Badge>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex gap-1 justify-center" onClick={e => e.stopPropagation()}>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openDetail(a)}><Eye className="h-3.5 w-3.5" /></Button>
                          {a.status === "مخطط" && <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleStatusChange(a.id, "جاري")}>بدء</Button>}
                          {a.status === "جاري" && <Button variant="ghost" size="sm" className="h-7 text-xs text-emerald-600" onClick={() => handleStatusChange(a.id, "مكتمل")}>إنهاء</Button>}
                          {a.status === "مكتمل" && <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" onClick={() => handleStatusChange(a.id, "معتمد")}>اعتماد</Button>}
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(a)}><Edit className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={() => { if (confirm("هل أنت متأكد من الحذف؟")) deleteAudit.mutate(a.id) }}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Summary Bar */}
        {filtered.length > 0 && (
          <Card className="bg-muted/30">
            <CardContent className="p-3">
              <div className="flex flex-wrap gap-6 justify-center text-sm">
                <span className="text-muted-foreground">إجمالي النظام: <strong className="text-primary">{filtered.reduce((s: number, a: any) => s + (a.total_system_qty || 0), 0)}</strong></span>
                <span className="text-muted-foreground">إجمالي الفعلي: <strong className="text-emerald-600">{filtered.reduce((s: number, a: any) => s + (a.total_actual_qty || 0), 0)}</strong></span>
                <span className="text-muted-foreground">إجمالي الفروقات: <strong className="text-destructive">{filtered.reduce((s: number, a: any) => s + (a.variance || 0), 0)}</strong></span>
                <span className="text-muted-foreground">عمليات معروضة: <strong className="text-foreground">{filtered.length}</strong></span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ─── Add/Edit Dialog ─── */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0">
            <div className="px-6 pt-6 pb-4 border-b bg-gradient-to-l from-primary/10 via-primary/5 to-transparent" dir="rtl">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"><ClipboardCheck className="h-4 w-4 text-primary" /></div>
                  {editingId ? "تعديل سجل جرد" : "إنشاء جرد جديد"}
                </DialogTitle>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button type="button" size="sm" onClick={handleAIFill} disabled={aiFilling}
                        className="h-8 gap-1.5 rounded-lg text-xs font-bold"
                        style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 38%))', color: 'white', border: '1px solid hsl(82 60% 65% / 0.3)' }}>
                        {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                        ملء ذكي
                        <Badge variant="outline" className="text-[9px] bg-white/20 text-white border-white/30 px-1 py-0">AI</Badge>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom"><p className="text-xs">توليد بيانات جرد نموذجية بالذكاء الاصطناعي</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            <div className="px-6 pt-4" dir="rtl">
              <FormTabs tabs={formTabs.map(t => t.id === "items" ? { ...t, badge: form.items.length } : t)} activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            <div className="flex-1 overflow-y-auto -mx-6 px-6">
              <div className="space-y-5 pb-4">
                {activeTab === "basic" && (
                  <div className="border border-border/60 rounded-xl p-4 space-y-4" dir="rtl">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">1</span>
                      <h3 className="text-sm font-semibold text-foreground">بيانات الجرد</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">رقم الجرد</Label>
                        <Input value={form.audit_number} readOnly className="bg-muted/30 font-mono" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">تاريخ الجرد</Label>
                        <Input type="date" value={form.audit_date} onChange={e => setForm(f => ({ ...f, audit_date: e.target.value }))} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الأكاديمية</Label>
                        <Input value={form.academy} onChange={e => setForm(f => ({ ...f, academy: e.target.value }))} placeholder="اتركه فارغاً للمركزي" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المدقق</Label>
                        <Input value={form.auditor} onChange={e => setForm(f => ({ ...f, auditor: e.target.value }))} placeholder="اسم المدقق" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">نوع الجرد</Label>
                        <Select value={form.audit_type} onValueChange={v => setForm(f => ({ ...f, audit_type: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {auditTypes.map(t => <SelectItem key={t.value} value={t.value}>{t.label} ({t.desc})</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "items" && (
                  <div className="border border-border/60 rounded-xl p-4 space-y-4" dir="rtl">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">2</span>
                        <h3 className="text-sm font-semibold text-foreground">أصناف الجرد ({form.items.length} صنف)</h3>
                      </div>
                      <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={addItem}>
                        <PlusCircle className="h-3.5 w-3.5" /> إضافة صنف
                      </Button>
                    </div>

                    {form.items.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">لم يتم إضافة أصناف بعد</p>
                        <Button type="button" variant="outline" size="sm" className="mt-3 gap-1" onClick={addItem}>
                          <PlusCircle className="h-3.5 w-3.5" /> إضافة أول صنف
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-border/40">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-muted/40 border-b">
                              <th className="p-2.5 text-right font-semibold text-foreground w-8">#</th>
                              <th className="p-2.5 text-right font-semibold text-foreground min-w-[90px]">كود الصنف</th>
                              <th className="p-2.5 text-right font-semibold text-foreground min-w-[140px]">اسم الصنف *</th>
                              <th className="p-2.5 text-center font-semibold text-primary min-w-[80px]">الكمية النظامية</th>
                              <th className="p-2.5 text-center font-semibold text-emerald-600 min-w-[80px]">الكمية الفعلية</th>
                              <th className="p-2.5 text-center font-semibold text-destructive min-w-[70px]">الفرق</th>
                              <th className="p-2.5 text-center w-10"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {form.items.map((item, idx) => {
                              const diff = item.actual_qty - item.system_qty
                              return (
                                <tr key={item.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                                  <td className="p-2 text-center text-muted-foreground text-xs font-bold">{idx + 1}</td>
                                  <td className="p-1.5">
                                    <Input value={item.code} onChange={e => updateItem(item.id, "code", e.target.value)} placeholder="GFT-001" className="h-8 text-xs font-mono" />
                                  </td>
                                  <td className="p-1.5">
                                    <Input value={item.name} onChange={e => updateItem(item.id, "name", e.target.value)} placeholder="اسم الصنف" className="h-8 text-xs" />
                                  </td>
                                  <td className="p-1.5">
                                    <Input type="number" value={item.system_qty || ""} onChange={e => updateItem(item.id, "system_qty", +e.target.value)} placeholder="0" className="h-8 text-xs text-center" min={0} />
                                  </td>
                                  <td className="p-1.5">
                                    <Input type="number" value={item.actual_qty || ""} onChange={e => updateItem(item.id, "actual_qty", +e.target.value)} placeholder="0" className="h-8 text-xs text-center" min={0} />
                                  </td>
                                  <td className={`p-2 text-center text-xs font-bold ${diff < 0 ? "text-destructive" : diff > 0 ? "text-amber-600" : "text-emerald-600"}`}>
                                    {diff}
                                  </td>
                                  <td className="p-1.5 text-center">
                                    <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => removeItem(item.id)}>
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                          <tfoot>
                            <tr className="bg-primary/5 border-t-2 border-primary/20">
                              <td colSpan={3} className="p-2.5 text-right font-bold text-sm">الإجمالي ({form.items.length} صنف)</td>
                              <td className="p-2.5 text-center font-bold text-sm text-primary">{totalSystem}</td>
                              <td className="p-2.5 text-center font-bold text-sm text-emerald-600">{totalActual}</td>
                              <td className={`p-2.5 text-center font-bold text-sm ${totalVariance < 0 ? "text-destructive" : totalVariance > 0 ? "text-amber-600" : "text-emerald-600"}`}>{totalVariance}</td>
                              <td></td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}

                    {/* Match rate */}
                    {form.items.length > 0 && totalSystem > 0 && (
                      <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-sm text-center">
                        <span className="text-muted-foreground">نسبة التطابق: </span>
                        <strong className={totalVariance === 0 ? "text-emerald-600" : "text-destructive"}>
                          {Math.max(0, ((1 - Math.abs(totalVariance) / totalSystem) * 100)).toFixed(1)}%
                        </strong>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "notes" && (
                  <div className="border border-border/60 rounded-xl p-4 space-y-4" dir="rtl">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">3</span>
                      <h3 className="text-sm font-semibold text-foreground">الملاحظات والتوصيات</h3>
                    </div>
                    <div className="grid gap-1.5">
                      <Label className="text-sm font-semibold text-foreground">ملاحظات الجرد</Label>
                      <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="أي ملاحظات أو توصيات..." rows={5} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="shrink-0 border-t pt-4 mt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={addAudit.isPending || updateAudit.isPending}>
                {addAudit.isPending || updateAudit.isPending ? "جاري الحفظ..." : "حفظ"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── Detail Sheet ─── */}
        <PreviewSheet
          open={detailDialog}
          onOpenChange={setDetailDialog}
          title="تفاصيل عملية الجرد"
          subtitle={selectedRecord?.audit_number}
        >
          {selectedRecord && (
            <>
              <WorkflowMap currentStatus={selectedRecord.status} />
              <PreviewGrid>
                <PreviewField label="رقم الجرد" value={<span className="font-mono">{selectedRecord.audit_number}</span>} />
                <PreviewField label="التاريخ" value={selectedRecord.audit_date} />
                <PreviewField label="الأكاديمية" value={selectedRecord.academy || "مركزي"} />
                <PreviewField label="النوع" value={<Badge variant="outline" className="text-[10px]">{selectedRecord.audit_type}</Badge>} />
                <PreviewField label="المدقق" value={selectedRecord.auditor} />
                <PreviewField label="الحالة" value={<Badge className={`${statusColor[selectedRecord.status]} border-0 text-[10px]`}>{selectedRecord.status}</Badge>} />
                <PreviewField label="النظام" value={<span className="text-primary font-bold">{selectedRecord.total_system_qty}</span>} />
                <PreviewField label="الفعلي" value={<span className="text-emerald-600 font-bold">{selectedRecord.total_actual_qty}</span>} />
              </PreviewGrid>

              {/* Variance highlight */}
              <div className={`p-3 rounded-xl border text-center font-bold ${(selectedRecord.variance || 0) === 0 ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-red-50 border-red-200 text-destructive"}`}>
                الفرق: {selectedRecord.variance || 0} {(selectedRecord.variance || 0) === 0 ? "✓ مطابق" : "⚠ فروقات"}
              </div>

              {Array.isArray(selectedRecord.items) && selectedRecord.items.length > 0 && (
                <PreviewSection title={`أصناف الجرد (${selectedRecord.items.length})`}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-muted/30 border-b">
                        <th className="p-2 text-right font-semibold">#</th>
                        <th className="p-2 text-right font-semibold">الكود</th>
                        <th className="p-2 text-right font-semibold">الصنف</th>
                        <th className="p-2 text-center font-semibold text-primary">النظام</th>
                        <th className="p-2 text-center font-semibold text-emerald-600">الفعلي</th>
                        <th className="p-2 text-center font-semibold text-destructive">الفرق</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedRecord.items.map((it: any, i: number) => {
                        const d = (it.actual_qty || 0) - (it.system_qty || 0)
                        return (
                          <tr key={i} className="border-b last:border-0">
                            <td className="p-2 text-muted-foreground">{i + 1}</td>
                            <td className="p-2 font-mono">{it.code || "—"}</td>
                            <td className="p-2 font-medium">{it.name}</td>
                            <td className="p-2 text-center font-bold text-primary">{it.system_qty}</td>
                            <td className="p-2 text-center font-bold text-emerald-600">{it.actual_qty}</td>
                            <td className={`p-2 text-center font-bold ${d < 0 ? "text-destructive" : d > 0 ? "text-amber-600" : "text-emerald-600"}`}>{d}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-primary/5 border-t-2 border-primary/20">
                        <td colSpan={3} className="p-2 text-right font-bold">الإجمالي</td>
                        <td className="p-2 text-center font-bold text-primary">{selectedRecord.total_system_qty}</td>
                        <td className="p-2 text-center font-bold text-emerald-600">{selectedRecord.total_actual_qty}</td>
                        <td className={`p-2 text-center font-bold ${(selectedRecord.variance || 0) < 0 ? "text-destructive" : (selectedRecord.variance || 0) > 0 ? "text-amber-600" : "text-emerald-600"}`}>{selectedRecord.variance || 0}</td>
                      </tr>
                    </tfoot>
                  </table>
                </PreviewSection>
              )}

              {selectedRecord.approved_by && (
                <PreviewField label="معتمد بواسطة" value={<>{selectedRecord.approved_by}{selectedRecord.approval_date && <span className="text-muted-foreground mr-3 text-xs">بتاريخ {new Date(selectedRecord.approval_date).toLocaleDateString("ar-SA")}</span>}</>} />
              )}
              {selectedRecord.notes && <PreviewField label="ملاحظات" value={selectedRecord.notes} />}
            </>
          )}
        </PreviewSheet>
      </div>
    </Layout>
  )
}
