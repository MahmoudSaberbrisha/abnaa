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
import { usePrizesDispensing, useAddPrizeDispensing, useUpdatePrizeDispensing, useDeletePrizeDispensing } from "@/hooks/useAcademyPrizes"
import {
  Package, Plus, Search, Edit, Trash2, Send, Clock, CheckCircle,
  RefreshCw, Gift, Users, ArrowDown, ClipboardList, PackageCheck, Archive, Eye,
  X, Printer, Download, CalendarDays, FileText,
  BarChart3, ShieldAlert, Lightbulb, TrendingUp, PlusCircle, Wand2, Loader2
} from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { supabase } from "@/integrations/supabase/client"

// ─── Types ───
interface DispenseItem {
  id: string
  code: string
  name: string
  quantity: number
  unit_cost: number
}

const dispensingStatuses = ["طلب", "قيد المراجعة", "معتمد", "تم الصرف", "مرفوض"]
const occasions = ["تفوق دراسي", "مسابقة", "تخرج", "مناسبة دينية", "يوم وطني", "نشاط رياضي", "تكريم", "أخرى"]

const statusColor: Record<string, string> = {
  "طلب": "bg-blue-100 text-blue-700",
  "قيد المراجعة": "bg-amber-100 text-amber-700",
  "معتمد": "bg-emerald-100 text-emerald-700",
  "تم الصرف": "bg-primary/10 text-primary",
  "مرفوض": "bg-red-100 text-red-700",
}

const workflowSteps = [
  { key: "طلب", label: "طلب صرف", icon: ClipboardList, color: "bg-blue-500" },
  { key: "اعتماد", label: "اعتماد الطلب", icon: CheckCircle, color: "bg-amber-500" },
  { key: "تسليم", label: "تسليم الهدية", icon: Gift, color: "bg-emerald-500" },
  { key: "تحديث", label: "تحديث المخزون", icon: Archive, color: "bg-primary" },
]

function getStepIndex(status: string) {
  if (status === "طلب") return 0
  if (status === "قيد المراجعة") return 1
  if (status === "معتمد") return 2
  if (status === "تم الصرف") return 3
  if (status === "مرفوض") return -1
  return 0
}

function WorkflowMap({ currentStatus }: { currentStatus: string }) {
  const currentIdx = getStepIndex(currentStatus)
  const isRejected = currentStatus === "مرفوض"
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
                ${isDone ? "bg-emerald-500 text-white" : isActive ? `${step.color} text-white ring-2 ring-offset-2 ring-primary/30` : "bg-muted text-muted-foreground"}
                ${isRejected ? "bg-red-100 text-red-500" : ""}`}>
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

const aiActions: AIQuickAction[] = [
  { id: "comprehensive", label: "تحليل شامل", icon: BarChart3, color: "text-blue-600", bgColor: "bg-blue-100", prompt: "قدّم تحليلاً شاملاً لعمليات صرف الهدايا والجوائز مع تقييم الأداء التشغيلي ومؤشرات الكفاءة وأنماط الصرف" },
  { id: "risks", label: "تقييم المخاطر", icon: ShieldAlert, color: "text-red-600", bgColor: "bg-red-100", prompt: "حدد المخاطر المرتبطة بعمليات الصرف مثل تجاوز الكميات المسموحة وعدم توازن التوزيع بين الأكاديميات والصرف بدون اعتماد" },
  { id: "optimize", label: "توصيات التحسين", icon: Lightbulb, color: "text-amber-600", bgColor: "bg-amber-100", prompt: "قدّم توصيات لتحسين عمليات صرف الهدايا من حيث العدالة في التوزيع وضبط الكميات وتسريع دورة الاعتماد" },
  { id: "forecast", label: "تنبؤ وتخطيط", icon: TrendingUp, color: "text-emerald-600", bgColor: "bg-emerald-100", prompt: "توقّع احتياجات الصرف المستقبلية بناءً على المناسبات القادمة والبيانات التاريخية وقدّم خطة توزيع مقترحة" },
]

const formTabs: FormTabItem[] = [
  { id: "basic", label: "بيانات الطلب", icon: FileText },
  { id: "items", label: "تفاصيل الأصناف", icon: Package },
  { id: "delivery", label: "بيانات التسليم", icon: PackageCheck },
]

const emptyItem: DispenseItem = { id: "", code: "", name: "", quantity: 0, unit_cost: 0 }
const genItemId = () => Math.random().toString(36).slice(2, 9)

const emptyForm = {
  dispensing_number: "", dispensing_date: new Date().toISOString().split("T")[0],
  academy: "", requested_by: "", occasion: "تكريم",
  beneficiaries_count: 0, notes: "", recipient_name: "",
  items: [] as DispenseItem[],
}

export default function PrizesDispensing() {
  const { data: records, isLoading, refetch } = usePrizesDispensing()
  const addRecord = useAddPrizeDispensing()
  const updateRecord = useUpdatePrizeDispensing()
  const deleteRecord = useDeletePrizeDispensing()

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [occasionFilter, setOccasionFilter] = useState("all")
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
        body: { type: "fill_dispensing", context: "أنشئ بيانات طلب صرف هدايا واقعية ومناسبة للأكاديمية" }
      })
      if (error) { toast.error("حدث خطأ أثناء التوليد"); return }
      if (data?.fields) {
        const items = (data.fields.items || []).map((it: any) => ({ ...it, id: genItemId() }))
        setForm(f => ({
          ...f,
          academy: data.fields.academy || f.academy,
          requested_by: data.fields.requested_by || f.requested_by,
          occasion: data.fields.occasion || f.occasion,
          beneficiaries_count: data.fields.beneficiaries_count ?? f.beneficiaries_count,
          recipient_name: data.fields.recipient_name || f.recipient_name,
          notes: data.fields.notes || f.notes,
          items: items.length > 0 ? items : f.items,
        }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      }
    } catch { toast.error("فشل الاتصال بالذكاء الاصطناعي") }
    finally { setAiFilling(false) }
  }

  const hasFilters = search || statusFilter !== "all" || occasionFilter !== "all" || dateFrom || dateTo
  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setOccasionFilter("all"); setDateFrom(""); setDateTo("") }

  const filtered = useMemo(() => {
    if (!records) return []
    return records.filter((r: any) => {
      if (search && !r.dispensing_number?.includes(search) && !r.academy?.includes(search) && !r.requested_by?.includes(search)) return false
      if (statusFilter !== "all" && r.status !== statusFilter) return false
      if (occasionFilter !== "all" && r.occasion !== occasionFilter) return false
      if (dateFrom && r.dispensing_date < dateFrom) return false
      if (dateTo && r.dispensing_date > dateTo) return false
      return true
    })
  }, [records, search, statusFilter, occasionFilter, dateFrom, dateTo])

  const stats = useMemo(() => {
    if (!records) return { total: 0, pending: 0, dispensed: 0, totalBeneficiaries: 0, totalQty: 0 }
    return {
      total: records.length,
      pending: records.filter((r: any) => ["طلب", "قيد المراجعة", "معتمد"].includes(r.status)).length,
      dispensed: records.filter((r: any) => r.status === "تم الصرف").length,
      totalBeneficiaries: records.reduce((s: number, r: any) => s + (r.beneficiaries_count || 0), 0),
      totalQty: records.reduce((s: number, r: any) => s + (r.total_quantity || 0), 0),
    }
  }, [records])

  const generateNumber = () => `DSP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`

  const totalQuantity = form.items.reduce((s, it) => s + it.quantity, 0)
  const totalCost = form.items.reduce((s, it) => s + it.quantity * it.unit_cost, 0)

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ...emptyItem, id: genItemId() }] }))
  const updateItem = (id: string, field: keyof DispenseItem, value: any) =>
    setForm(f => ({ ...f, items: f.items.map(it => it.id === id ? { ...it, [field]: value } : it) }))
  const removeItem = (id: string) => setForm(f => ({ ...f, items: f.items.filter(it => it.id !== id) }))

  const openAdd = () => {
    setEditingId(null)
    setForm({ ...emptyForm, dispensing_number: generateNumber(), items: [{ ...emptyItem, id: genItemId() }] })
    setActiveTab("basic"); setDialogOpen(true)
  }
  const openEdit = (item: any) => {
    setEditingId(item.id)
    const existingItems: DispenseItem[] = Array.isArray(item.items)
      ? item.items.map((it: any) => ({ id: genItemId(), code: it.code || "", name: it.name || "", quantity: it.quantity || 0, unit_cost: it.unit_cost || 0 }))
      : []
    setForm({
      dispensing_number: item.dispensing_number, dispensing_date: item.dispensing_date,
      academy: item.academy || "", requested_by: item.requested_by || "",
      occasion: item.occasion || "تكريم", beneficiaries_count: item.beneficiaries_count || 0,
      notes: item.notes || "", recipient_name: item.dispensed_by || "",
      items: existingItems.length > 0 ? existingItems : [{ ...emptyItem, id: genItemId() }],
    })
    setActiveTab("basic"); setDialogOpen(true)
  }
  const openDetail = (item: any) => { setSelectedRecord(item); setDetailDialog(true) }

  const handleSave = () => {
    if (!form.dispensing_number || !form.academy) { toast.error("رقم الطلب والجهة الطالبة مطلوبان"); return }
    if (form.items.length === 0) { toast.error("يرجى إضافة صنف واحد على الأقل"); return }
    if (form.items.some(it => !it.name.trim())) { toast.error("يرجى تعبئة اسم كل صنف"); return }
    const payload = {
      dispensing_number: form.dispensing_number, dispensing_date: form.dispensing_date,
      academy: form.academy, requested_by: form.requested_by, occasion: form.occasion,
      total_quantity: totalQuantity, beneficiaries_count: form.beneficiaries_count,
      items: form.items.map(it => ({ code: it.code, name: it.name, quantity: it.quantity, unit_cost: it.unit_cost })),
      notes: form.notes, dispensed_by: form.recipient_name || undefined,
    }
    if (editingId) updateRecord.mutate({ id: editingId, ...payload })
    else addRecord.mutate(payload)
    setDialogOpen(false)
  }

  const handleStatusChange = (id: string, newStatus: string) => {
    updateRecord.mutate({
      id, status: newStatus,
      ...(newStatus === "معتمد" ? { approved_by: "المدير", approval_date: new Date().toISOString() } : {}),
    })
  }

  const handlePrint = () => {
    const rows = filtered.map((r: any) => `
      <tr>
        <td>${r.dispensing_number}</td><td>${r.dispensing_date}</td>
        <td>${r.academy}</td><td>${r.occasion || "—"}</td>
        <td style="text-align:center;font-weight:bold">${r.total_quantity}</td>
        <td style="text-align:center">${r.beneficiaries_count}</td>
        <td>${r.requested_by || "—"}</td><td>${r.status}</td>
      </tr>`).join("")
    const html = `<html dir="rtl"><head><meta charset="utf-8"><title>تقرير صرف الهدايا</title>
      <style>body{font-family:Cairo,sans-serif;padding:30px}table{width:100%;border-collapse:collapse;margin-top:20px}
      th,td{border:1px solid #ddd;padding:10px;text-align:right;font-size:13px}
      th{background:#f0f0f0;font-weight:600}h1{font-size:20px;color:#333}
      .meta{display:flex;gap:30px;font-size:13px;color:#666;margin-top:8px}
      </style></head><body><h1>🎁 تقرير عمليات صرف الهدايا</h1>
      <div class="meta"><span>التاريخ: ${new Date().toLocaleDateString("ar-SA")}</span>
      <span>عدد الطلبات: ${filtered.length}</span>
      <span>إجمالي الكميات: ${filtered.reduce((s: number, r: any) => s + (r.total_quantity || 0), 0)}</span>
      <span>إجمالي المستفيدين: ${filtered.reduce((s: number, r: any) => s + (r.beneficiaries_count || 0), 0)}</span></div>
      <table><thead><tr><th>رقم الطلب</th><th>التاريخ</th><th>الجهة</th><th>المناسبة</th>
      <th>الكمية</th><th>المستفيدين</th><th>مقدم الطلب</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`
    const w = window.open("", "_blank")
    w?.document.write(html); w?.document.close(); w?.print()
  }

  const handleExport = () => {
    const header = "رقم الطلب,التاريخ,الجهة الطالبة,المناسبة,الكمية,المستفيدين,مقدم الطلب,الحالة\n"
    const rows = filtered.map((r: any) =>
      `${r.dispensing_number},${r.dispensing_date},${r.academy},${r.occasion || ""},${r.total_quantity},${r.beneficiaries_count},${r.requested_by || ""},${r.status}`
    ).join("\n")
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob)
    a.download = `صرف_الهدايا_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    toast.success("تم تصدير البيانات بنجاح")
  }

  const buildAIContext = (_actionId: string) => {
    const data = records || []
    return `بيانات عمليات الصرف:\n- إجمالي الطلبات: ${data.length}\n- في الانتظار: ${stats.pending}\n- تم الصرف: ${stats.dispensed}\n- إجمالي الكميات المصروفة: ${stats.totalQty}\n- إجمالي المستفيدين: ${stats.totalBeneficiaries}\n- المناسبات: ${[...new Set(data.map((r: any) => r.occasion).filter(Boolean))].join("، ")}\n- الأكاديميات: ${[...new Set(data.map((r: any) => r.academy).filter(Boolean))].join("، ")}\n- آخر عملية: ${data[0]?.dispensing_date || "لا يوجد"}`
  }

  if (isLoading) {
    return (
      <Layout title="صرف الهدايا وتتبع الصرف" subtitle="المسار 5: تتبع الصرف (Traceability) - من صرف؟ لمن صرف؟ متى صرف؟">
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="صرف الهدايا وتتبع الصرف" subtitle="المسار 5: تتبع الصرف (Traceability) - من صرف؟ لمن صرف؟ متى صرف؟">
      <div className="space-y-6">
        {/* Traceability Banner */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="py-3 px-5">
            <div className="flex items-center gap-3 justify-center flex-wrap">
              <Eye className="h-5 w-5 text-primary" />
              <span className="text-sm font-bold text-foreground">تتبع الصرف (Traceability):</span>
              <div className="flex items-center gap-4 text-sm">
                <span className="font-semibold text-primary">من صرف؟</span>
                <span className="text-muted-foreground">•</span>
                <span className="font-semibold text-emerald-600">لمن صرف؟</span>
                <span className="text-muted-foreground">•</span>
                <span className="font-semibold text-destructive">متى صرف؟</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Workflow */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Gift className="h-4 w-4 text-primary" />تدفق العملية</CardTitle>
          </CardHeader>
          <CardContent><WorkflowMap currentStatus={selectedRecord?.status || "طلب"} /></CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={Send} variant="blue" />
          <StatCard title="في الانتظار" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="تم الصرف" value={stats.dispensed} icon={CheckCircle} variant="green" />
          <StatCard title="المستفيدين" value={stats.totalBeneficiaries} icon={Users} variant="peach" />
        </div>

        {/* AI Panel */}
        <PageAIAnalysisPanel actions={aiActions} buildContext={buildAIContext} aiType="analyze" title="تحليلات الصرف الذكية" />

        {/* Toolbar */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-end justify-between">
              <div className="flex gap-3 items-end flex-wrap">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالرقم أو الأكاديمية أو مقدم الطلب..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 w-60 h-9" />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32 h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {dispensingStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={occasionFilter} onValueChange={setOccasionFilter}>
                  <SelectTrigger className="w-36 h-9"><SelectValue placeholder="المناسبة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل المناسبات</SelectItem>
                    {occasions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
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
                <Button size="sm" onClick={openAdd} className="h-9"><Plus className="h-3.5 w-3.5 me-1" />طلب صرف</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Gift className="h-4 w-4 text-primary" />سجل الصرف ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-3 text-right font-medium">رقم الطلب</th>
                    <th className="p-3 text-right font-medium">تاريخ الصرف</th>
                    <th className="p-3 text-right font-medium">الجهة الطالبة</th>
                    <th className="p-3 text-right font-medium">المناسبة</th>
                    <th className="p-3 text-center font-medium">الكمية</th>
                    <th className="p-3 text-center font-medium">المستفيدين</th>
                    <th className="p-3 text-right font-medium">مقدم الطلب</th>
                    <th className="p-3 text-center font-medium">الحالة</th>
                    <th className="p-3 text-center font-medium">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">لا توجد طلبات صرف</td></tr>
                  ) : filtered.map((r: any) => (
                    <tr key={r.id} className={`border-b hover:bg-muted/20 transition-colors cursor-pointer ${selectedRecord?.id === r.id ? "bg-primary/5" : ""}`} onClick={() => setSelectedRecord(r)}>
                      <td className="p-3 font-mono text-xs">{r.dispensing_number}</td>
                      <td className="p-3">{r.dispensing_date}</td>
                      <td className="p-3 font-medium">{r.academy}</td>
                      <td className="p-3">{r.occasion || "—"}</td>
                      <td className="p-3 text-center font-bold">{r.total_quantity}</td>
                      <td className="p-3 text-center">{r.beneficiaries_count}</td>
                      <td className="p-3">{r.requested_by || "—"}</td>
                      <td className="p-3 text-center"><Badge className={`${statusColor[r.status] || ""} border-0 text-[10px]`}>{r.status}</Badge></td>
                      <td className="p-3 text-center">
                        <div className="flex gap-1 justify-center" onClick={e => e.stopPropagation()}>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openDetail(r)}><Eye className="h-3.5 w-3.5" /></Button>
                          {r.status === "طلب" && <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleStatusChange(r.id, "قيد المراجعة")}>إرسال</Button>}
                          {r.status === "قيد المراجعة" && (
                            <>
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-emerald-600" onClick={() => handleStatusChange(r.id, "معتمد")}>اعتماد</Button>
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-red-600" onClick={() => handleStatusChange(r.id, "مرفوض")}>رفض</Button>
                            </>
                          )}
                          {r.status === "معتمد" && <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" onClick={() => handleStatusChange(r.id, "تم الصرف")}>تنفيذ</Button>}
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(r)}><Edit className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={() => { if (confirm("هل أنت متأكد من الحذف؟")) deleteRecord.mutate(r.id) }}><Trash2 className="h-3.5 w-3.5" /></Button>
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
                <span className="text-muted-foreground">إجمالي الكميات: <strong className="text-foreground">{filtered.reduce((s: number, r: any) => s + (r.total_quantity || 0), 0)}</strong></span>
                <span className="text-muted-foreground">إجمالي المستفيدين: <strong className="text-foreground">{filtered.reduce((s: number, r: any) => s + (r.beneficiaries_count || 0), 0)}</strong></span>
                <span className="text-muted-foreground">طلبات معروضة: <strong className="text-foreground">{filtered.length}</strong></span>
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
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center"><Gift className="h-4 w-4 text-primary" /></div>
                  {editingId ? "تعديل طلب صرف" : "طلب صرف جديد"}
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
                    <TooltipContent side="bottom"><p className="text-xs">توليد بيانات صرف نموذجية بالذكاء الاصطناعي</p></TooltipContent>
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
                      <h3 className="text-sm font-semibold text-foreground">بيانات الطلب</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">رقم الطلب</Label>
                        <Input value={form.dispensing_number} readOnly className="bg-muted/30 font-mono" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">تاريخ الصرف</Label>
                        <Input type="date" value={form.dispensing_date} onChange={e => setForm(f => ({ ...f, dispensing_date: e.target.value }))} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الجهة الطالبة *</Label>
                        <Input value={form.academy} onChange={e => setForm(f => ({ ...f, academy: e.target.value }))} placeholder="اسم الأكاديمية" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">مقدم الطلب</Label>
                        <Input value={form.requested_by} onChange={e => setForm(f => ({ ...f, requested_by: e.target.value }))} placeholder="اسم مقدم الطلب" />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "items" && (
                  <div className="border border-border/60 rounded-xl p-4 space-y-4" dir="rtl">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">2</span>
                        <h3 className="text-sm font-semibold text-foreground">تفاصيل الأصناف ({form.items.length} صنف)</h3>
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
                              <th className="p-2.5 text-center font-semibold text-foreground min-w-[70px]">الكمية</th>
                              <th className="p-2.5 text-center font-semibold text-foreground min-w-[90px]">سعر الوحدة</th>
                              <th className="p-2.5 text-center font-semibold text-foreground min-w-[90px]">الإجمالي</th>
                              <th className="p-2.5 text-center w-10"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {form.items.map((item, idx) => (
                              <tr key={item.id} className="border-b last:border-0 hover:bg-muted/20 transition-colors">
                                <td className="p-2 text-center text-muted-foreground text-xs font-bold">{idx + 1}</td>
                                <td className="p-1.5">
                                  <Input value={item.code} onChange={e => updateItem(item.id, "code", e.target.value)} placeholder="GFT-001" className="h-8 text-xs font-mono" />
                                </td>
                                <td className="p-1.5">
                                  <Input value={item.name} onChange={e => updateItem(item.id, "name", e.target.value)} placeholder="اسم الصنف" className="h-8 text-xs" />
                                </td>
                                <td className="p-1.5">
                                  <Input type="number" value={item.quantity || ""} onChange={e => updateItem(item.id, "quantity", +e.target.value)} placeholder="0" className="h-8 text-xs text-center" min={0} />
                                </td>
                                <td className="p-1.5">
                                  <Input type="number" value={item.unit_cost || ""} onChange={e => updateItem(item.id, "unit_cost", +e.target.value)} placeholder="0.00" className="h-8 text-xs text-center" min={0} step={0.01} />
                                </td>
                                <td className="p-2 text-center text-xs font-bold text-primary">
                                  {(item.quantity * item.unit_cost).toLocaleString()} <span className="text-muted-foreground font-normal">ر.س</span>
                                </td>
                                <td className="p-1.5 text-center">
                                  <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => removeItem(item.id)}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-primary/5 border-t-2 border-primary/20">
                              <td colSpan={3} className="p-2.5 text-right font-bold text-sm">الإجمالي ({form.items.length} صنف)</td>
                              <td className="p-2.5 text-center font-bold text-sm">{totalQuantity}</td>
                              <td className="p-2.5 text-center text-muted-foreground text-xs">—</td>
                              <td className="p-2.5 text-center font-bold text-sm text-primary">{totalCost.toLocaleString()} ر.س</td>
                              <td></td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    )}

                    {/* Beneficiaries & distribution rate */}
                    {form.items.length > 0 && (
                      <div className="grid grid-cols-2 gap-4 mt-3">
                        <div className="grid gap-1.5">
                          <Label className="text-sm font-semibold text-foreground">عدد المستفيدين</Label>
                          <Input type="number" value={form.beneficiaries_count || ""} onChange={e => setForm(f => ({ ...f, beneficiaries_count: +e.target.value }))} placeholder="0" />
                        </div>
                        {totalQuantity > 0 && form.beneficiaries_count > 0 && (
                          <div className="flex items-end">
                            <div className="p-2.5 rounded-lg bg-primary/5 border border-primary/20 text-sm w-full text-center">
                              <span className="text-muted-foreground">معدل التوزيع: </span>
                              <strong className="text-primary">{(totalQuantity / form.beneficiaries_count).toFixed(1)} هدية/مستفيد</strong>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "delivery" && (
                  <div className="border border-border/60 rounded-xl p-4 space-y-4" dir="rtl">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">3</span>
                      <h3 className="text-sm font-semibold text-foreground">بيانات التسليم</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المستلم</Label>
                        <Input value={form.recipient_name} onChange={e => setForm(f => ({ ...f, recipient_name: e.target.value }))} placeholder="اسم المستلم" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المناسبة</Label>
                        <Select value={form.occasion} onValueChange={v => setForm(f => ({ ...f, occasion: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{occasions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-2 grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الملاحظات</Label>
                        <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="تفاصيل إضافية..." rows={3} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="shrink-0 border-t pt-4 mt-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={addRecord.isPending || updateRecord.isPending}>
                {addRecord.isPending || updateRecord.isPending ? "جاري الحفظ..." : "حفظ"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── Detail Sheet ─── */}
        <PreviewSheet
          open={detailDialog}
          onOpenChange={setDetailDialog}
          title="تفاصيل طلب الصرف"
          subtitle={selectedRecord?.dispensing_number}
        >
          {selectedRecord && (
            <>
              <WorkflowMap currentStatus={selectedRecord.status} />
              <PreviewGrid>
                <PreviewField label="رقم الطلب" value={<span className="font-mono">{selectedRecord.dispensing_number}</span>} />
                <PreviewField label="التاريخ" value={selectedRecord.dispensing_date} />
                <PreviewField label="الجهة" value={selectedRecord.academy} />
                <PreviewField label="المناسبة" value={selectedRecord.occasion} />
                <PreviewField label="الكمية" value={<span className="text-primary font-bold">{selectedRecord.total_quantity}</span>} />
                <PreviewField label="المستفيدين" value={selectedRecord.beneficiaries_count} />
                <PreviewField label="مقدم الطلب" value={selectedRecord.requested_by} />
                <PreviewField label="الحالة" value={<Badge className={`${statusColor[selectedRecord.status]} border-0 text-[10px]`}>{selectedRecord.status}</Badge>} />
              </PreviewGrid>

              {Array.isArray(selectedRecord.items) && selectedRecord.items.length > 0 && (
                <PreviewSection title={`الأصناف المصروفة (${selectedRecord.items.length})`}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-muted/30 border-b">
                        <th className="p-2 text-right font-semibold">#</th>
                        <th className="p-2 text-right font-semibold">الكود</th>
                        <th className="p-2 text-right font-semibold">الصنف</th>
                        <th className="p-2 text-center font-semibold">الكمية</th>
                        <th className="p-2 text-center font-semibold">السعر</th>
                        <th className="p-2 text-center font-semibold">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedRecord.items.map((it: any, i: number) => (
                        <tr key={i} className="border-b last:border-0">
                          <td className="p-2 text-muted-foreground">{i + 1}</td>
                          <td className="p-2 font-mono">{it.code || "—"}</td>
                          <td className="p-2 font-medium">{it.name}</td>
                          <td className="p-2 text-center font-bold">{it.quantity}</td>
                          <td className="p-2 text-center">{it.unit_cost > 0 ? `${it.unit_cost}` : "—"}</td>
                          <td className="p-2 text-center font-bold text-primary">{it.quantity * (it.unit_cost || 0) > 0 ? `${(it.quantity * it.unit_cost).toLocaleString()}` : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-primary/5 border-t-2 border-primary/20">
                        <td colSpan={3} className="p-2 text-right font-bold">الإجمالي</td>
                        <td className="p-2 text-center font-bold">{selectedRecord.total_quantity}</td>
                        <td className="p-2"></td>
                        <td className="p-2 text-center font-bold text-primary">
                          {selectedRecord.items.reduce((s: number, it: any) => s + (it.quantity || 0) * (it.unit_cost || 0), 0).toLocaleString()} ر.س
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </PreviewSection>
              )}

              {selectedRecord.dispensed_by && <PreviewField label="صُرف بواسطة" value={selectedRecord.dispensed_by} />}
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
