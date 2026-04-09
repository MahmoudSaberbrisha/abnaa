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
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { usePrizesReceipts, useAddPrizeReceipt, useUpdatePrizeReceipt, useDeletePrizeReceipt } from "@/hooks/useAcademyPrizes"
import {
  Package, Plus, Search, Edit, Trash2, PackageCheck, Clock, CheckCircle,
  RefreshCw, ArrowDownToLine, Truck, ClipboardCheck, Archive,
  X, Printer, Download, Eye, FileText,
  BarChart3, ShieldAlert, Lightbulb, TrendingUp, ArrowDown, CalendarDays,
  PlusCircle, Wand2, Loader2
} from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { supabase } from "@/integrations/supabase/client"

interface ReceiptItem {
  id: string
  code: string
  name: string
  quantity: number
  unit_cost: number
}

const sources = ["شراء", "تبرع", "هدية", "نقل داخلي", "أخرى"]
const receiptStatuses = ["مسودة", "قيد المراجعة", "معتمد", "مرفوض"]

const statusColor: Record<string, string> = {
  "مسودة": "bg-muted text-muted-foreground",
  "قيد المراجعة": "bg-amber-100 text-amber-700",
  "معتمد": "bg-emerald-100 text-emerald-700",
  "مرفوض": "bg-red-100 text-red-700",
}

const workflowSteps = [
  { key: "توريد", label: "توريد الهدايا", icon: Truck, color: "bg-blue-500" },
  { key: "فحص", label: "فحص الكمية", icon: ClipboardCheck, color: "bg-amber-500" },
  { key: "تسجيل", label: "تسجيل الاستلام", icon: PackageCheck, color: "bg-emerald-500" },
  { key: "إدخال", label: "إدخال المخزون", icon: Archive, color: "bg-primary" },
]

function getStepIndex(status: string) {
  if (status === "مسودة") return 0
  if (status === "قيد المراجعة") return 1
  if (status === "معتمد") return 2
  if (status === "مرفوض") return -1
  return 3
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
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center transition-all
                ${isDone ? "bg-emerald-500 text-white" : isActive ? `${step.color} text-white ring-2 ring-offset-2 ring-primary/30` : "bg-muted text-muted-foreground"}
                ${isRejected ? "bg-red-100 text-red-500" : ""}
              `}>
                {isDone ? <CheckCircle className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              </div>
              <span className={`text-[10px] mt-1.5 text-center leading-tight ${isActive ? "font-bold text-primary" : "text-muted-foreground"}`}>
                {step.label}
              </span>
            </div>
            {i < workflowSteps.length - 1 && (
              <ArrowDown className="h-3.5 w-3.5 text-muted-foreground/40 rotate-[-90deg] shrink-0 -mt-4" />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ─── AI Actions ───
const aiActions: AIQuickAction[] = [
  { id: "comprehensive", label: "تحليل شامل", icon: BarChart3, color: "text-blue-600", bgColor: "bg-blue-100", prompt: "قدّم تحليلاً شاملاً لعمليات استلام الهدايا والجوائز مع تقييم الأداء التشغيلي ومؤشرات الكفاءة" },
  { id: "risks", label: "تقييم المخاطر", icon: ShieldAlert, color: "text-red-600", bgColor: "bg-red-100", prompt: "حدد المخاطر المرتبطة بعمليات الاستلام مثل التأخيرات والفروقات في الكميات والموردين غير الموثوقين" },
  { id: "optimize", label: "توصيات التحسين", icon: Lightbulb, color: "text-amber-600", bgColor: "bg-amber-100", prompt: "قدّم توصيات لتحسين عمليات استلام الهدايا من حيث السرعة والدقة وخفض التكاليف" },
  { id: "forecast", label: "تنبؤ وتخطيط", icon: TrendingUp, color: "text-emerald-600", bgColor: "bg-emerald-100", prompt: "توقّع احتياجات الاستلام المستقبلية وقدّم خطة توريد مقترحة بناءً على البيانات التاريخية" },
]

const formTabsDef: FormTabItem[] = [
  { id: "basic", label: "بيانات العملية", icon: FileText },
  { id: "items", label: "تفاصيل الهدايا", icon: Package },
  { id: "delivery", label: "بيانات الاستلام", icon: PackageCheck },
]

const emptyForm = {
  receipt_number: "", receipt_date: new Date().toISOString().split("T")[0], supplier: "",
  source: "شراء", received_by: "", academy: "",
  items: [] as ReceiptItem[], notes: "",
}

const emptyItem: ReceiptItem = { id: "", code: "", name: "", quantity: 0, unit_cost: 0 }
const genItemId = () => Math.random().toString(36).slice(2, 9)

export default function PrizesReceiving() {
  const { data: receipts, isLoading, refetch } = usePrizesReceipts()
  const addReceipt = useAddPrizeReceipt()
  const updateReceipt = useUpdatePrizeReceipt()
  const deleteReceipt = useDeletePrizeReceipt()

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [sourceFilter, setSourceFilter] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [detailDialog, setDetailDialog] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [activeTab, setActiveTab] = useState("basic")
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null)
  const [aiFilling, setAiFilling] = useState(false)

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const { data, error } = await supabase.functions.invoke("prizes-ai", {
        body: { type: "fill_receipt", context: "أنشئ بيانات عملية استلام هدايا واقعية ومناسبة للأكاديمية" }
      })
      if (error) { toast.error("حدث خطأ أثناء التوليد"); return }
      if (data?.fields) {
        const items = (data.fields.items || []).map((it: any) => ({ ...it, id: genItemId() }))
        setForm(f => ({
          ...f,
          supplier: data.fields.supplier || f.supplier,
          source: data.fields.source || f.source,
          received_by: data.fields.received_by || f.received_by,
          academy: data.fields.academy || f.academy,
          notes: data.fields.notes || f.notes,
          items: items.length > 0 ? items : f.items,
        }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      }
    } catch { toast.error("فشل الاتصال بالذكاء الاصطناعي") }
    finally { setAiFilling(false) }
  }

  const hasFilters = search || statusFilter !== "all" || sourceFilter !== "all" || dateFrom || dateTo
  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setSourceFilter("all"); setDateFrom(""); setDateTo("") }

  const filtered = useMemo(() => {
    if (!receipts) return []
    return receipts.filter((r: any) => {
      if (search && !r.receipt_number?.includes(search) && !r.supplier?.includes(search) && !r.received_by?.includes(search)) return false
      if (statusFilter !== "all" && r.status !== statusFilter) return false
      if (sourceFilter !== "all" && r.source !== sourceFilter) return false
      if (dateFrom && r.receipt_date < dateFrom) return false
      if (dateTo && r.receipt_date > dateTo) return false
      return true
    })
  }, [receipts, search, statusFilter, sourceFilter, dateFrom, dateTo])

  const stats = useMemo(() => {
    if (!receipts) return { total: 0, pending: 0, approved: 0, totalQty: 0, totalCost: 0 }
    return {
      total: receipts.length,
      pending: receipts.filter((r: any) => r.status === "قيد المراجعة" || r.status === "مسودة").length,
      approved: receipts.filter((r: any) => r.status === "معتمد").length,
      totalQty: receipts.reduce((s: number, r: any) => s + (r.total_quantity || 0), 0),
      totalCost: receipts.reduce((s: number, r: any) => s + (r.total_cost || 0), 0),
    }
  }, [receipts])

  const generateNumber = () => `RCV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`

  const openAdd = () => { setEditingId(null); setForm({ ...emptyForm, receipt_number: generateNumber(), items: [{ ...emptyItem, id: genItemId() }] }); setActiveTab("basic"); setDialogOpen(true) }
  const openEdit = (item: any) => {
    setEditingId(item.id)
    const existingItems: ReceiptItem[] = Array.isArray(item.items)
      ? item.items.map((it: any) => ({ id: genItemId(), code: it.code || "", name: it.name || "", quantity: it.quantity || 0, unit_cost: it.unit_cost || 0 }))
      : []
    setForm({
      receipt_number: item.receipt_number, receipt_date: item.receipt_date, supplier: item.supplier || "",
      source: item.source || "شراء", received_by: item.received_by || "", academy: item.academy || "",
      items: existingItems, notes: item.notes || "",
    })
    setActiveTab("basic"); setDialogOpen(true)
  }

  const openDetail = (item: any) => { setSelectedReceipt(item); setDetailDialog(true) }

  const totalQuantity = form.items.reduce((s, it) => s + it.quantity, 0)
  const totalCost = form.items.reduce((s, it) => s + it.quantity * it.unit_cost, 0)

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { ...emptyItem, id: genItemId() }] }))
  const updateItem = (id: string, field: keyof ReceiptItem, value: any) =>
    setForm(f => ({ ...f, items: f.items.map(it => it.id === id ? { ...it, [field]: value } : it) }))
  const removeItem = (id: string) => setForm(f => ({ ...f, items: f.items.filter(it => it.id !== id) }))

  const handleSave = () => {
    if (!form.receipt_number) { toast.error("رقم العملية مطلوب"); return }
    if (!form.supplier) { toast.error("المورد مطلوب"); return }
    if (form.items.length === 0) { toast.error("يرجى إضافة صنف واحد على الأقل"); return }
    if (form.items.some(it => !it.name.trim())) { toast.error("يرجى تعبئة اسم كل صنف"); return }
    const payload = {
      receipt_number: form.receipt_number, receipt_date: form.receipt_date,
      supplier: form.supplier, source: form.source, received_by: form.received_by,
      academy: form.academy,
      items: form.items.map(it => ({ code: it.code, name: it.name, quantity: it.quantity, unit_cost: it.unit_cost })),
      total_quantity: totalQuantity,
      total_cost: totalCost,
      notes: form.notes,
    }
    if (editingId) {
      updateReceipt.mutate({ id: editingId, ...payload })
    } else {
      addReceipt.mutate(payload)
    }
    setDialogOpen(false)
  }

  const handleStatusChange = (id: string, newStatus: string) => {
    updateReceipt.mutate({
      id, status: newStatus,
      ...(newStatus === "معتمد" ? { approved_by: "المدير", approval_date: new Date().toISOString() } : {}),
    })
  }

  const handlePrint = () => {
    const rows = filtered.map((r: any) => `
      <tr>
        <td>${r.receipt_number}</td><td>${r.receipt_date}</td>
        <td>${r.supplier || "—"}</td><td>${r.source}</td>
        <td style="text-align:center;font-weight:bold">${r.total_quantity}</td>
        <td>${r.received_by || "—"}</td><td>${r.status}</td>
      </tr>`).join("")
    const html = `<html dir="rtl"><head><meta charset="utf-8"><title>تقرير استلام الهدايا</title>
      <style>body{font-family:Cairo,sans-serif;padding:30px}table{width:100%;border-collapse:collapse;margin-top:20px}
      th,td{border:1px solid #ddd;padding:10px;text-align:right;font-size:13px}
      th{background:#f0f0f0;font-weight:600}h1{font-size:20px;color:#333}
      .meta{display:flex;gap:30px;font-size:13px;color:#666;margin-top:8px}
      </style></head><body><h1>📦 تقرير عمليات استلام الهدايا</h1>
      <div class="meta"><span>التاريخ: ${new Date().toLocaleDateString("ar-SA")}</span>
      <span>عدد العمليات: ${filtered.length}</span>
      <span>إجمالي الكميات: ${stats.totalQty}</span></div>
      <table><thead><tr><th>رقم العملية</th><th>التاريخ</th><th>المورد</th><th>المصدر</th>
      <th>الكمية</th><th>المستلم</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table>
      </body></html>`
    const w = window.open("", "_blank")
    w?.document.write(html); w?.document.close(); w?.print()
  }

  const handleExport = () => {
    const header = "رقم العملية,التاريخ,المورد,المصدر,الكمية,التكلفة,المستلم,الحالة\n"
    const rows = filtered.map((r: any) =>
      `${r.receipt_number},${r.receipt_date},${r.supplier || ""},${r.source},${r.total_quantity},${r.total_cost || 0},${r.received_by || ""},${r.status}`
    ).join("\n")
    const blob = new Blob(["\uFEFF" + header + rows], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob)
    a.download = `استلام_الهدايا_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    toast.success("تم تصدير البيانات بنجاح")
  }

  const buildAIContext = (actionId: string) => {
    const data = receipts || []
    return `بيانات عمليات الاستلام:\n- إجمالي العمليات: ${data.length}\n- في الانتظار: ${stats.pending}\n- معتمدة: ${stats.approved}\n- إجمالي الكميات: ${stats.totalQty}\n- إجمالي التكلفة: ${stats.totalCost} ريال\n- المصادر: ${[...new Set(data.map((r: any) => r.source))].join("، ")}\n- الموردون: ${[...new Set(data.map((r: any) => r.supplier).filter(Boolean))].join("، ")}\n- آخر عملية: ${data[0]?.receipt_date || "لا يوجد"}`
  }

  if (isLoading) {
    return (
      <Layout title="استلام الهدايا" subtitle="تسجيل أي كميات تدخل المخزون">
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="استلام الهدايا" subtitle="تسجيل أي كميات تدخل المخزون">
      <div className="space-y-6">
        {/* Workflow Map */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-primary" />
              تدفق العملية
            </CardTitle>
          </CardHeader>
          <CardContent>
            <WorkflowMap currentStatus={selectedReceipt?.status || "مسودة"} />
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي عمليات الاستلام" value={stats.total} icon={ArrowDownToLine} variant="blue" />
          <StatCard title="في الانتظار" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="معتمدة" value={stats.approved} icon={CheckCircle} variant="green" />
          <StatCard title="إجمالي الكميات المستلمة" value={stats.totalQty} icon={Package} variant="peach" />
        </div>

        {/* AI Panel */}
        <PageAIAnalysisPanel actions={aiActions} buildContext={buildAIContext} aiType="analyze" title="تحليلات الاستلام الذكية" />

        {/* Toolbar */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-end justify-between">
              <div className="flex gap-3 items-end flex-wrap">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالرقم أو المورد أو المستلم..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 w-56 h-9" />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32 h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {receiptStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={sourceFilter} onValueChange={setSourceFilter}>
                  <SelectTrigger className="w-32 h-9"><SelectValue placeholder="المصدر" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل المصادر</SelectItem>
                    {sources.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="flex gap-2 items-center">
                  <CalendarDays className="h-4 w-4 text-muted-foreground" />
                  <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-36 h-9" placeholder="من" />
                  <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-36 h-9" placeholder="إلى" />
                </div>
                {hasFilters && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 text-xs gap-1">
                    <X className="h-3.5 w-3.5" /> مسح الفلاتر
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handlePrint} className="h-9"><Printer className="h-3.5 w-3.5 me-1" />طباعة</Button>
                <Button variant="outline" size="sm" onClick={handleExport} className="h-9"><Download className="h-3.5 w-3.5 me-1" />تصدير</Button>
                <Button variant="outline" size="sm" onClick={() => refetch()} className="h-9"><RefreshCw className="h-3.5 w-3.5 me-1" />تحديث</Button>
                <Button size="sm" onClick={openAdd} className="h-9"><Plus className="h-3.5 w-3.5 me-1" />تسجيل استلام</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><PackageCheck className="h-4 w-4 text-primary" />سجل الاستلام ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-3 text-right font-medium">رقم العملية</th>
                    <th className="p-3 text-right font-medium">تاريخ الاستلام</th>
                    <th className="p-3 text-right font-medium">المورد</th>
                    <th className="p-3 text-right font-medium">المصدر</th>
                    <th className="p-3 text-center font-medium">الكمية</th>
                    <th className="p-3 text-center font-medium">التكلفة</th>
                    <th className="p-3 text-right font-medium">المستلم</th>
                    <th className="p-3 text-center font-medium">الحالة</th>
                    <th className="p-3 text-center font-medium">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={9} className="p-8 text-center text-muted-foreground">لا توجد عمليات استلام مسجلة</td></tr>
                  ) : filtered.map((r: any) => (
                    <tr
                      key={r.id}
                      className={`border-b hover:bg-muted/20 transition-colors cursor-pointer ${selectedReceipt?.id === r.id ? "bg-primary/5" : ""}`}
                      onClick={() => setSelectedReceipt(r)}
                    >
                      <td className="p-3 font-mono text-xs">{r.receipt_number}</td>
                      <td className="p-3">{r.receipt_date}</td>
                      <td className="p-3 font-medium">{r.supplier || "—"}</td>
                      <td className="p-3">{r.source}</td>
                      <td className="p-3 text-center font-bold">{r.total_quantity}</td>
                      <td className="p-3 text-center">{r.total_cost ? `${r.total_cost.toLocaleString()} ر.س` : "—"}</td>
                      <td className="p-3">{r.received_by || "—"}</td>
                      <td className="p-3 text-center">
                        <Badge className={`${statusColor[r.status] || ""} border-0 text-[10px]`}>{r.status}</Badge>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex gap-1 justify-center" onClick={e => e.stopPropagation()}>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openDetail(r)}><Eye className="h-3.5 w-3.5" /></Button>
                          {r.status === "مسودة" && (
                            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleStatusChange(r.id, "قيد المراجعة")}>إرسال</Button>
                          )}
                          {r.status === "قيد المراجعة" && (
                            <>
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-emerald-600" onClick={() => handleStatusChange(r.id, "معتمد")}>اعتماد</Button>
                              <Button variant="ghost" size="sm" className="h-7 text-xs text-red-600" onClick={() => handleStatusChange(r.id, "مرفوض")}>رفض</Button>
                            </>
                          )}
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(r)}><Edit className="h-3.5 w-3.5" /></Button>
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={() => { if (confirm("هل أنت متأكد من الحذف؟")) deleteReceipt.mutate(r.id) }}><Trash2 className="h-3.5 w-3.5" /></Button>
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
                <span className="text-muted-foreground">إجمالي التكلفة: <strong className="text-foreground">{filtered.reduce((s: number, r: any) => s + (r.total_cost || 0), 0).toLocaleString()} ر.س</strong></span>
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
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <PackageCheck className="h-4 w-4 text-primary" />
                  </div>
                  {editingId ? "تعديل عملية استلام" : "تسجيل استلام جديد"}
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
                    <TooltipContent side="bottom"><p className="text-xs">توليد بيانات استلام نموذجية بالذكاء الاصطناعي</p></TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            <div className="px-6 pt-4" dir="rtl">
              <FormTabs tabs={formTabsDef.map(t => t.id === "items" ? { ...t, badge: form.items.length } : t)} activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            <div className="flex-1 overflow-y-auto -mx-6 px-6">
              <div className="space-y-5 pb-4">
                {activeTab === "basic" && (
                  <div className="border border-border/60 rounded-xl p-4 space-y-4" dir="rtl">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">1</span>
                      <h3 className="text-sm font-semibold text-foreground">بيانات العملية</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">رقم العملية</Label>
                        <Input value={form.receipt_number} readOnly className="bg-muted/30 font-mono" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">تاريخ الاستلام</Label>
                        <Input type="date" value={form.receipt_date} onChange={e => setForm(f => ({ ...f, receipt_date: e.target.value }))} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المورد (الجهة) *</Label>
                        <Input value={form.supplier} onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} placeholder="اسم الجهة أو المورد" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">مصدر التوريد</Label>
                        <Select value={form.source} onValueChange={v => setForm(f => ({ ...f, source: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{sources.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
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
                                  <Input
                                    value={item.code}
                                    onChange={e => updateItem(item.id, "code", e.target.value)}
                                    placeholder="GFT-001"
                                    className="h-8 text-xs font-mono"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <Input
                                    value={item.name}
                                    onChange={e => updateItem(item.id, "name", e.target.value)}
                                    placeholder="اسم الصنف"
                                    className="h-8 text-xs"
                                  />
                                </td>
                                <td className="p-1.5">
                                  <Input
                                    type="number"
                                    value={item.quantity || ""}
                                    onChange={e => updateItem(item.id, "quantity", +e.target.value)}
                                    placeholder="0"
                                    className="h-8 text-xs text-center"
                                    min={0}
                                  />
                                </td>
                                <td className="p-1.5">
                                  <Input
                                    type="number"
                                    value={item.unit_cost || ""}
                                    onChange={e => updateItem(item.id, "unit_cost", +e.target.value)}
                                    placeholder="0.00"
                                    className="h-8 text-xs text-center"
                                    min={0}
                                    step={0.01}
                                  />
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
                  </div>
                )}

                {activeTab === "delivery" && (
                  <div className="border border-border/60 rounded-xl p-4 space-y-4" dir="rtl">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-primary text-white text-xs flex items-center justify-center font-bold">3</span>
                      <h3 className="text-sm font-semibold text-foreground">بيانات الاستلام</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المستلم (الموظف)</Label>
                        <Input value={form.received_by} onChange={e => setForm(f => ({ ...f, received_by: e.target.value }))} placeholder="اسم الموظف المستلم" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الأكاديمية / الفرع</Label>
                        <Input value={form.academy} onChange={e => setForm(f => ({ ...f, academy: e.target.value }))} placeholder="اختياري" />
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
              <Button onClick={handleSave} disabled={addReceipt.isPending || updateReceipt.isPending}>
                {addReceipt.isPending || updateReceipt.isPending ? "جاري الحفظ..." : "حفظ"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── Detail Sheet ─── */}
        <PreviewSheet
          open={detailDialog}
          onOpenChange={setDetailDialog}
          title="تفاصيل عملية الاستلام"
          subtitle={selectedReceipt?.receipt_number}
        >
          {selectedReceipt && (
            <>
              <WorkflowMap currentStatus={selectedReceipt.status} />
              <PreviewGrid>
                <PreviewField label="رقم العملية" value={<span className="font-mono">{selectedReceipt.receipt_number}</span>} />
                <PreviewField label="التاريخ" value={selectedReceipt.receipt_date} />
                <PreviewField label="المورد" value={selectedReceipt.supplier} />
                <PreviewField label="المصدر" value={selectedReceipt.source} />
                <PreviewField label="الكمية" value={<span className="text-primary font-bold">{selectedReceipt.total_quantity}</span>} />
                <PreviewField label="التكلفة" value={selectedReceipt.total_cost ? `${selectedReceipt.total_cost.toLocaleString()} ر.س` : "—"} />
                <PreviewField label="المستلم" value={selectedReceipt.received_by} />
                <PreviewField label="الحالة" value={<Badge className={`${statusColor[selectedReceipt.status]} border-0 text-[10px]`}>{selectedReceipt.status}</Badge>} />
              </PreviewGrid>
              {Array.isArray(selectedReceipt.items) && selectedReceipt.items.length > 0 && (
                <PreviewSection title={`الأصناف المستلمة (${selectedReceipt.items.length})`}>
                  <table className="w-full text-xs" dir="rtl">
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
                      {selectedReceipt.items.map((it: any, i: number) => (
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
                        <td className="p-2 text-center font-bold">{selectedReceipt.total_quantity}</td>
                        <td className="p-2"></td>
                        <td className="p-2 text-center font-bold text-primary">{selectedReceipt.total_cost ? `${selectedReceipt.total_cost.toLocaleString()} ر.س` : "—"}</td>
                      </tr>
                    </tfoot>
                  </table>
                </PreviewSection>
              )}
              {selectedReceipt.notes && <PreviewField label="ملاحظات" value={selectedReceipt.notes} />}
              {selectedReceipt.approved_by && (
                <PreviewField label="معتمد بواسطة" value={<>{selectedReceipt.approved_by}{selectedReceipt.approval_date && <span className="text-muted-foreground mr-3 text-xs">بتاريخ {new Date(selectedReceipt.approval_date).toLocaleDateString("ar-SA")}</span>}</>} />
              )}
            </>
          )}
        </PreviewSheet>
      </div>
    </Layout>
  )
}
