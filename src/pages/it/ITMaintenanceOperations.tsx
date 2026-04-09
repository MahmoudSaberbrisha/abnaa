import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { MaintenanceCommentsPanel } from "@/components/it/MaintenanceCommentsPanel"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  Wrench, Plus, Search, Eye, Trash2, Edit, Bot, Zap, Shield, CheckCircle,
  Clock, AlertTriangle, DollarSign, Printer, Play, Pause, XCircle, Undo2,
  FileText, User, Calendar, Cpu, Filter, PackageCheck, Settings2, Timer,
  CircleDot, ClipboardList
} from "lucide-react"
import {
  useITMaintenanceOperations, useCreateITMaintenanceOperation,
  useUpdateITMaintenanceOperation, useDeleteITMaintenanceOperation,
  useITMaintenancePlans, type ITMaintenanceOperation
} from "@/hooks/useITMaintenanceData"
import { useITTickets } from "@/hooks/useITTicketsData"
import { supabase } from "@/integrations/supabase/client"

const maintenanceWorkflowStages: WorkflowStage[] = [
  { key: "register", label: "تسجيل العملية", responsible: "مقدم الطلب", icon: ClipboardList, desc: "تسجيل طلب صيانة جديد في النظام" },
  { key: "assign", label: "التعيين والجدولة", responsible: "مسؤول الصيانة", icon: User, desc: "تعيين الفني وجدولة موعد التنفيذ" },
  { key: "start", label: "بدء التنفيذ", responsible: "الفني المسؤول", icon: Play, desc: "بدء تنفيذ عملية الصيانة ميدانياً" },
  { key: "diagnose", label: "التشخيص والإصلاح", responsible: "الفني المسؤول", icon: Cpu, desc: "تشخيص العطل وإجراء الإصلاحات اللازمة" },
  { key: "review", label: "المراجعة والإكمال", responsible: "مسؤول الصيانة", icon: CheckCircle, desc: "مراجعة العمل المنجز والتحقق من الجودة" },
  { key: "close", label: "الإغلاق", responsible: "النظام", icon: FileText, desc: "إغلاق العملية وأرشفة التقرير النهائي" },
]

const priorityConfig: Record<string, { label: string; color: string; icon: string }> = {
  "حرجة": { label: "حرجة", color: "bg-destructive/15 text-destructive", icon: "🔴" },
  "عالية": { label: "عالية", color: "bg-warning/15 text-warning", icon: "🟠" },
  "متوسطة": { label: "متوسطة", color: "bg-info/15 text-info", icon: "🟡" },
  "منخفضة": { label: "منخفضة", color: "bg-muted text-muted-foreground", icon: "🟢" },
}

const statusConfig: Record<string, { label: string; color: string }> = {
  "جديدة": { label: "جديدة", color: "bg-info/15 text-info" },
  "قيد التنفيذ": { label: "قيد التنفيذ", color: "bg-warning/15 text-warning" },
  "مكتملة": { label: "مكتملة", color: "bg-success/15 text-success" },
  "ملغاة": { label: "ملغاة", color: "bg-destructive/15 text-destructive" },
  "معلقة": { label: "معلقة", color: "bg-muted text-muted-foreground" },
}

const categoryOptions = ["كمبيوتر محمول", "كمبيوتر مكتبي", "طابعات", "شاشات", "خوادم", "معدات شبكات", "أجهزة عرض", "أخرى"]
const priorityOptions = ["حرجة", "عالية", "متوسطة", "منخفضة"]
const statusOptions = ["جديدة", "قيد التنفيذ", "مكتملة", "معلقة", "ملغاة"]
const EMPTY_SELECT_VALUE = "__none__"

const emptyForm = {
  operation_type: "وقائية", maintenance_source: "داخلية", maintenance_date: new Date().toISOString().split("T")[0],
  plan_id: "", ticket_id: "", title: "", description: "",
  device_name: "", device_category: "كمبيوتر محمول", serial_number: "", priority: "متوسطة",
  status: "جديدة", assigned_to: "", diagnosis: "", solution: "",
  estimated_cost: "0", actual_cost: "0", work_hours: "0", notes: "",
  parts_used: [] as { name: string; quantity: number; cost: number }[],
  verification_parts: [] as { part: string; checked: boolean }[],
}

export default function ITMaintenanceOperations() {
  const { data: operations = [], isLoading } = useITMaintenanceOperations()
  const { data: plans = [] } = useITMaintenancePlans()
  const { data: tickets = [] } = useITTickets()
  const createOp = useCreateITMaintenanceOperation()
  const updateOp = useUpdateITMaintenanceOperation()
  const deleteOp = useDeleteITMaintenanceOperation()

  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState("الكل")
  const [filterStatus, setFilterStatus] = useState("الكل")
  const [filterPriority, setFilterPriority] = useState("الكل")
  const [filterCategory, setFilterCategory] = useState("الكل")
  const [showForm, setShowForm] = useState(false)
  const [editOp, setEditOp] = useState<ITMaintenanceOperation | null>(null)
  const [detailOp, setDetailOp] = useState<ITMaintenanceOperation | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const [form, setForm] = useState(emptyForm)
  const [newPartName, setNewPartName] = useState("")
  const [newPartQty, setNewPartQty] = useState("1")
  const [newPartCost, setNewPartCost] = useState("0")

  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [formTab, setFormTab] = useState("basic")

  const stats = useMemo(() => {
    const total = operations.length
    const preventive = operations.filter(o => o.operationType === "وقائية").length
    const emergency = operations.filter(o => o.operationType === "طارئة").length
    const inProgress = operations.filter(o => o.status === "قيد التنفيذ").length
    const completed = operations.filter(o => o.status === "مكتملة").length
    const totalCost = operations.reduce((s, o) => s + (o.actualCost || 0), 0)
    const avgWorkHours = total > 0 ? (operations.reduce((s, o) => s + (o.workHours || 0), 0) / total).toFixed(1) : "0"
    const pending = operations.filter(o => o.status === "جديدة").length
    return { total, preventive, emergency, inProgress, completed, totalCost, avgWorkHours, pending }
  }, [operations])

  const filtered = useMemo(() => {
    return operations.filter(o => {
      const matchSearch = !search ||
        o.title.includes(search) || o.operationNumber.includes(search) ||
        (o.deviceName || "").includes(search) || (o.assignedTo || "").includes(search)
      const matchType = filterType === "الكل" || o.operationType === filterType
      const matchStatus = filterStatus === "الكل" || o.status === filterStatus
      const matchPriority = filterPriority === "الكل" || o.priority === filterPriority
      const matchCategory = filterCategory === "الكل" || o.deviceCategory === filterCategory
      return matchSearch && matchType && matchStatus && matchPriority && matchCategory
    })
  }, [operations, search, filterType, filterStatus, filterPriority, filterCategory])

  const resetForm = () => {
    setForm(emptyForm)
    setEditOp(null)
  }

  const openNewForm = () => { resetForm(); setShowForm(true) }

  const openEdit = (op: ITMaintenanceOperation) => {
    setEditOp(op)
    setForm({
      operation_type: op.operationType, maintenance_source: op.maintenanceSource || "داخلية",
      maintenance_date: op.maintenanceDate || new Date().toISOString().split("T")[0],
      plan_id: op.planId || "", ticket_id: op.ticketId || "",
      title: op.title, description: op.description || "", device_name: op.deviceName || "",
      device_category: op.deviceCategory || "كمبيوتر محمول", serial_number: op.serialNumber || "",
      priority: op.priority, status: op.status, assigned_to: op.assignedTo || "",
      diagnosis: op.diagnosis || "", solution: op.solution || "",
      estimated_cost: String(op.estimatedCost), actual_cost: String(op.actualCost),
      work_hours: String(op.workHours), notes: op.notes || "", parts_used: op.partsUsed || [],
      verification_parts: op.verificationParts || [],
    })
    setShowForm(true)
  }

  const handleSubmit = async () => {
    if (!form.title) return toast.error("يرجى إدخال عنوان العملية")
    const payload: Record<string, unknown> = {
      operation_type: form.operation_type, maintenance_source: form.maintenance_source,
      maintenance_date: form.maintenance_date || null,
      title: form.title, description: form.description || null,
      device_name: form.device_name || null, device_category: form.device_category || null,
      serial_number: form.serial_number || null, priority: form.priority, status: form.status,
      assigned_to: form.assigned_to || null, diagnosis: form.diagnosis || null,
      solution: form.solution || null, estimated_cost: parseFloat(form.estimated_cost) || 0,
      actual_cost: parseFloat(form.actual_cost) || 0, work_hours: parseFloat(form.work_hours) || 0,
      notes: form.notes || null, parts_used: form.parts_used, verification_parts: form.verification_parts,
      plan_id: form.plan_id || null, ticket_id: form.ticket_id || null,
      updated_at: new Date().toISOString(),
    }
    if (form.status === "قيد التنفيذ" && !editOp?.startedAt) {
      payload.started_at = new Date().toISOString()
    }
    if (form.status === "مكتملة" && !editOp?.completedAt) {
      payload.completed_at = new Date().toISOString()
    }
    if (editOp) {
      await updateOp.mutateAsync({ id: editOp.id, ...payload })
    } else {
      const result = await createOp.mutateAsync(payload)
      if (result?.id) {
        await supabase.from("maintenance_operation_comments").insert({
          operation_id: result.id,
          comment_type: "created",
          content: `تم إنشاء عملية صيانة جديدة: ${form.title}`,
          author: "النظام",
          is_internal: false,
        })
      }
    }
    setShowForm(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    await deleteOp.mutateAsync(id)
    setDeleteId(null)
  }

  const handleStatusChange = async (op: ITMaintenanceOperation, newStatus: string) => {
    const updates: Record<string, unknown> = { status: newStatus, updated_at: new Date().toISOString() }
    if (newStatus === "قيد التنفيذ" && !op.startedAt) updates.started_at = new Date().toISOString()
    if (newStatus === "مكتملة") updates.completed_at = new Date().toISOString()
    await updateOp.mutateAsync({ id: op.id, ...updates })

    // Auto-log event
    const eventType = newStatus === "قيد التنفيذ" && op.status === "معلقة" ? "resumed"
      : newStatus === "قيد التنفيذ" ? "started"
      : newStatus === "مكتملة" ? "completed"
      : newStatus === "معلقة" ? "suspended"
      : "status_change"
    const content = `تم تغيير الحالة من "${op.status}" إلى "${newStatus}"`
    await supabase.from("maintenance_operation_comments").insert({
      operation_id: op.id,
      comment_type: eventType,
      content,
      author: "النظام",
      is_internal: false,
      metadata: { from: op.status, to: newStatus },
    })
  }

  const handlePrintCard = (op: ITMaintenanceOperation) => {
    const partsCost = op.partsUsed.reduce((s, p) => s + (p.cost * p.quantity), 0)
    const partsRows = op.partsUsed.map((p, i) =>
      `<tr><td style="padding:6px;text-align:center">${i + 1}</td><td style="padding:6px">${p.name}</td><td style="padding:6px;text-align:center">${p.quantity}</td><td style="padding:6px;text-align:center">${p.cost} ر.س</td><td style="padding:6px;text-align:center">${p.cost * p.quantity} ر.س</td></tr>`
    ).join("")
    const html = `<div style="font-family:Arial,sans-serif;max-width:800px;margin:auto;padding:20px">
      <div style="text-align:center;border-bottom:3px solid #1a7f37;padding-bottom:10px;margin-bottom:15px">
        <h2 style="margin:0;color:#1a7f37">تقرير عملية الصيانة</h2>
        <p style="margin:3px 0;color:#666;font-size:12px">${op.operationNumber} | ${op.operationType === "طارئة" ? "⚡ صيانة طارئة" : "🛡️ صيانة وقائية"}</p>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px" border="1" cellpadding="6">
        <tr style="background:#f0f7f0"><td style="font-weight:bold;width:25%">العنوان</td><td>${op.title}</td><td style="font-weight:bold;width:20%">الأولوية</td><td style="width:20%">${op.priority}</td></tr>
        <tr><td style="font-weight:bold">الجهاز</td><td>${op.deviceName || "-"}</td><td style="font-weight:bold">الرقم التسلسلي</td><td>${op.serialNumber || "-"}</td></tr>
        <tr style="background:#f0f7f0"><td style="font-weight:bold">التصنيف</td><td>${op.deviceCategory || "-"}</td><td style="font-weight:bold">المسؤول</td><td>${op.assignedTo || "-"}</td></tr>
        <tr><td style="font-weight:bold">الحالة</td><td>${op.status}</td><td style="font-weight:bold">ساعات العمل</td><td>${op.workHours} ساعة</td></tr>
        <tr style="background:#f0f7f0"><td style="font-weight:bold">التكلفة التقديرية</td><td>${op.estimatedCost.toLocaleString()} ر.س</td><td style="font-weight:bold">التكلفة الفعلية</td><td>${op.actualCost.toLocaleString()} ر.س</td></tr>
      </table>
      ${op.diagnosis ? `<div style="margin-top:12px;padding:8px;background:#e8f4fd;border-right:3px solid #0284c7;border-radius:4px"><strong>التشخيص:</strong><br/>${op.diagnosis}</div>` : ""}
      ${op.solution ? `<div style="margin-top:8px;padding:8px;background:#ecfdf5;border-right:3px solid #059669;border-radius:4px"><strong>الحل المنفذ:</strong><br/>${op.solution}</div>` : ""}
      ${op.partsUsed.length > 0 ? `<h4 style="margin-top:12px;color:#1a7f37">قطع الغيار المستخدمة</h4>
      <table style="width:100%;border-collapse:collapse;font-size:12px" border="1"><thead><tr style="background:#f0f7f0"><th style="padding:6px">م</th><th style="padding:6px">القطعة</th><th style="padding:6px">الكمية</th><th style="padding:6px">سعر الوحدة</th><th style="padding:6px">الإجمالي</th></tr></thead><tbody>${partsRows}</tbody>
      <tfoot><tr style="background:#f0f7f0;font-weight:bold"><td colspan="4" style="padding:6px;text-align:left">إجمالي قطع الغيار</td><td style="padding:6px;text-align:center">${partsCost.toLocaleString()} ر.س</td></tr></tfoot></table>` : ""}
      ${op.notes ? `<div style="margin-top:8px;padding:8px;background:#fffbeb;border-right:3px solid #d97706;border-radius:4px"><strong>ملاحظات:</strong> ${op.notes}</div>` : ""}
      <p style="text-align:center;margin-top:20px;color:#999;font-size:10px">تم الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p>
    </div>`
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) return
    win.document.write(`<html dir="rtl"><head><title>عملية صيانة ${op.operationNumber}</title></head><body>${html}</body></html>`)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }

  // AI Analysis with streaming
  const handleAIAnalysis = async () => {
    setAiLoading(true)
    setShowAiSheet(true)
    setAiResult("")
    try {
      const summary = operations.slice(0, 20).map(o =>
        `- ${o.operationNumber} | ${o.title} | النوع: ${o.operationType} | الجهاز: ${o.deviceName || "غير محدد"} (${o.deviceCategory || "-"}) | الأولوية: ${o.priority} | الحالة: ${o.status} | المسؤول: ${o.assignedTo || "-"} | التشخيص: ${o.diagnosis || "غير متاح"} | الحل: ${o.solution || "-"} | التكلفة: ${o.actualCost} ر.س | ساعات: ${o.workHours}`
      ).join("\n")

      const statsCtx = `\n\nإحصائيات: إجمالي ${stats.total} عملية | وقائية: ${stats.preventive} | طارئة: ${stats.emergency} | مكتملة: ${stats.completed} | قيد التنفيذ: ${stats.inProgress} | التكلفة الإجمالية: ${stats.totalCost} ر.س | متوسط ساعات العمل: ${stats.avgWorkHours}`

      const resp = await supabase.functions.invoke("it-maintenance-ai", {
        body: { type: "operations-analysis", context: summary + statsCtx }
      })
      if (resp.error) throw resp.error
      setAiResult(resp.data?.result || "لا توجد نتائج")
    } catch {
      setAiResult("حدث خطأ في التحليل. يرجى المحاولة لاحقاً.")
    } finally {
      setAiLoading(false)
    }
  }

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { "الكل": operations.length }
    statusOptions.forEach(s => { counts[s] = operations.filter(o => o.status === s).length })
    return counts
  }, [operations])

  return (
    <Layout title="عمليات الصيانة التقنية">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", direction: "rtl" }}>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10">
              <Wrench className="h-6 w-6 text-info" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">عمليات الصيانة</h1>
              <p className="text-sm text-muted-foreground">إدارة عمليات الصيانة الوقائية والطارئة للأجهزة التقنية</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleAIAnalysis} disabled={aiLoading} className="gap-2">
              <Bot className="h-4 w-4" /> تحليل ذكي
            </Button>
            <Button onClick={openNewForm} className="gap-2">
              <Plus className="h-4 w-4" /> عملية جديدة
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="إجمالي العمليات" value={stats.total} icon={Wrench} variant="blue" />
          <StatCard title="جديدة" value={stats.pending} icon={CircleDot} variant="info" />
          <StatCard title="وقائية" value={stats.preventive} icon={Shield} variant="emerald" />
          <StatCard title="طارئة" value={stats.emergency} icon={Zap} variant="rose" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={Clock} variant="warning" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle} variant="success" />
          <StatCard title="متوسط الساعات" value={stats.avgWorkHours} icon={Timer} variant="violet" unit="ساعة" />
          <StatCard title="التكلفة الفعلية" value={stats.totalCost.toLocaleString()} icon={DollarSign} variant="amber" unit="ر.س" />
        </div>

        {/* Filters Row */}
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "12px", alignItems: "center", direction: "rtl" }}>
              {/* Status Tabs */}
              <Tabs value={filterStatus} onValueChange={setFilterStatus}>
                <TabsList style={{ display: "grid", gridTemplateColumns: `repeat(${statusOptions.length + 1}, 1fr)`, direction: "rtl" }} className="w-full">
                  <TabsTrigger value="الكل" className="gap-1 text-xs">
                    الكل <Badge variant="secondary" className="text-[10px] px-1.5 py-0 mr-1">{tabCounts["الكل"]}</Badge>
                  </TabsTrigger>
                  {statusOptions.map(s => (
                    <TabsTrigger key={s} value={s} className="gap-1 text-xs">
                      {s} {(tabCounts[s] || 0) > 0 && <Badge variant="secondary" className="text-[10px] px-1.5 py-0 mr-1">{tabCounts[s]}</Badge>}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              {/* Search */}
              <div className="relative w-64">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث..." className="pr-10 h-9" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
            </div>

            {/* Advanced Filters */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", direction: "rtl", marginTop: "12px" }}>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="نوع العملية" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="الكل">كل الأنواع</SelectItem>
                  <SelectItem value="وقائية">🛡️ وقائية</SelectItem>
                  <SelectItem value="طارئة">⚡ طارئة</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="الأولوية" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="الكل">كل الأولويات</SelectItem>
                  {priorityOptions.map(p => <SelectItem key={p} value={p}>{priorityConfig[p]?.icon} {p}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="تصنيف الجهاز" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="الكل">كل التصنيفات</SelectItem>
                  {categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Data Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <Wrench className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p>لا توجد عمليات صيانة</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم العملية</TableHead>
                      <TableHead>النوع</TableHead>
                      <TableHead>العنوان</TableHead>
                      <TableHead>الجهاز</TableHead>
                      <TableHead>الأولوية</TableHead>
                      <TableHead>الحالة</TableHead>
                      <TableHead>المسؤول</TableHead>
                      <TableHead>التكلفة</TableHead>
                      <TableHead>ساعات</TableHead>
                      <TableHead>إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(op => (
                      <TableRow key={op.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetailOp(op)}>
                        <TableCell className="font-mono text-xs text-muted-foreground">{op.operationNumber}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={op.operationType === "طارئة" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}>
                            {op.operationType === "طارئة" ? "⚡" : "🛡️"} {op.operationType}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium max-w-[200px] truncate">{op.title}</TableCell>
                        <TableCell className="text-sm">{op.deviceName || "-"}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={priorityConfig[op.priority]?.color}>
                            {priorityConfig[op.priority]?.icon} {op.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={statusConfig[op.status]?.color}>
                            {statusConfig[op.status]?.label || op.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{op.assignedTo || "-"}</TableCell>
                        <TableCell className="text-sm font-medium">
                          {op.actualCost > 0 ? `${op.actualCost.toLocaleString()} ر.س` : "-"}
                        </TableCell>
                        <TableCell className="text-sm">{op.workHours > 0 ? `${op.workHours} س` : "-"}</TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setDetailOp(op)}
                            onEdit={() => openEdit(op)}
                            onDelete={() => setDeleteId(op.id)}
                            onPrint={() => handlePrintCard(op)}
                            extraActions={[
                              ...(op.status === "جديدة" ? [{ label: "بدء التنفيذ", icon: <Play className="h-4 w-4 text-primary" />, onClick: () => handleStatusChange(op, "قيد التنفيذ") }] : []),
                              ...(op.status === "قيد التنفيذ" ? [{ label: "إكمال العملية", icon: <CheckCircle className="h-4 w-4 text-success" />, onClick: () => handleStatusChange(op, "مكتملة") }] : []),
                              ...(op.status === "قيد التنفيذ" ? [{ label: "تعليق", icon: <Pause className="h-4 w-4 text-warning" />, onClick: () => handleStatusChange(op, "معلقة") }] : []),
                              ...(op.status === "معلقة" ? [{ label: "استئناف", icon: <Play className="h-4 w-4 text-primary" />, onClick: () => handleStatusChange(op, "قيد التنفيذ") }] : []),
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Add/Edit Dialog — 2 Tabs */}
        <Dialog open={showForm} onOpenChange={v => { if (!v) { setShowForm(false); resetForm(); setFormTab("basic") } }}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-3xl max-h-[85vh] p-0 gap-0 flex flex-col overflow-hidden" dir="rtl">
            <DialogHeader className="p-5 pb-3 bg-gradient-to-l from-info/10 via-primary/5 to-transparent border-b shrink-0">
              <DialogTitle className="text-lg font-bold flex items-center gap-2">
                <Wrench className="h-5 w-5 text-info" />
                {editOp ? "تعديل عملية الصيانة" : "عملية صيانة جديدة"}
              </DialogTitle>
            </DialogHeader>

            {/* Tabs Header */}
            <div className="px-5 pt-3 shrink-0">
              <FormTabs
                tabs={[
                  { id: "basic", label: "البيانات الأساسية والجهاز", icon: Settings2 },
                  { id: "technical", label: "التشخيص والتكاليف", icon: Cpu },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
              />
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4" style={{ direction: "rtl", scrollbarGutter: "stable" }}>
              {/* ====== TAB 1: البيانات الأساسية والجهاز ====== */}
              {formTab === "basic" && (
                <>
                  <div className="section-title"><span className="section-number">1</span> بيانات العملية</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <Label>نوع العملية *</Label>
                      <Select value={form.operation_type} onValueChange={v => setForm(f => ({ ...f, operation_type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="وقائية">🛡️ وقائية (حسب الخطة)</SelectItem>
                          <SelectItem value="طارئة">⚡ طارئة</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>الأولوية</Label>
                      <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {priorityOptions.map(p => <SelectItem key={p} value={p}>{priorityConfig[p]?.icon} {p}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <Label>نوع الصيانة</Label>
                      <Select value={form.maintenance_source} onValueChange={v => setForm(f => ({ ...f, maintenance_source: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="داخلية">🏠 صيانة داخلية</SelectItem>
                          <SelectItem value="خارجية">🏢 صيانة خارجية</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>تاريخ الصيانة</Label>
                      <Input type="date" value={form.maintenance_date} onChange={e => setForm(f => ({ ...f, maintenance_date: e.target.value }))} />
                    </div>
                  </div>

                  {form.operation_type === "وقائية" && plans.length > 0 && (
                    <div>
                      <Label>ربط بخطة صيانة</Label>
                      <Select
                        value={form.plan_id || EMPTY_SELECT_VALUE}
                        onValueChange={v => setForm(f => ({ ...f, plan_id: v === EMPTY_SELECT_VALUE ? "" : v }))}
                      >
                        <SelectTrigger><SelectValue placeholder="اختر الخطة (اختياري)" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={EMPTY_SELECT_VALUE}>بدون خطة</SelectItem>
                          {plans.map(p => <SelectItem key={p.id} value={p.id}>{p.planNumber} - {p.title}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {form.operation_type === "طارئة" && tickets.length > 0 && (
                    <div>
                      <Label>ربط بتذكرة دعم فني</Label>
                      <Select
                        value={form.ticket_id || EMPTY_SELECT_VALUE}
                        onValueChange={v => setForm(f => ({ ...f, ticket_id: v === EMPTY_SELECT_VALUE ? "" : v }))}
                      >
                        <SelectTrigger><SelectValue placeholder="اختر التذكرة (اختياري)" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={EMPTY_SELECT_VALUE}>بدون تذكرة</SelectItem>
                          {tickets.map(t => <SelectItem key={t.id} value={t.id}>{t.ticketNumber} - {t.title}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div>
                    <Label>عنوان العملية *</Label>
                    <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="وصف مختصر لعملية الصيانة" />
                  </div>
                  <div>
                    <Label>الوصف</Label>
                    <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
                  </div>

                  <div className="section-title"><span className="section-number">2</span> بيانات الجهاز</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
                    <div>
                      <Label>اسم الجهاز</Label>
                      <Input value={form.device_name} onChange={e => setForm(f => ({ ...f, device_name: e.target.value }))} />
                    </div>
                    <div>
                      <Label>التصنيف</Label>
                      <Select value={form.device_category} onValueChange={v => setForm(f => ({ ...f, device_category: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>الرقم التسلسلي</Label>
                      <Input value={form.serial_number} onChange={e => setForm(f => ({ ...f, serial_number: e.target.value }))} />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <Label>المسؤول</Label>
                      <Input value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} />
                    </div>
                    <div>
                      <Label>الحالة</Label>
                      <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </>
              )}

              {/* ====== TAB 2: التشخيص والتكاليف ====== */}
              {formTab === "technical" && (
                <>
                  <div className="section-title"><span className="section-number">1</span> التشخيص والحل</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <Label>التشخيص</Label>
                      <Textarea value={form.diagnosis} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} rows={3} placeholder="وصف المشكلة والأعراض الملاحظة..." />
                    </div>
                    <div>
                      <Label>الحل المنفذ</Label>
                      <Textarea value={form.solution} onChange={e => setForm(f => ({ ...f, solution: e.target.value }))} rows={3} placeholder="الإجراءات المتخذة لحل المشكلة..." />
                    </div>
                  </div>

                  <div className="section-title"><span className="section-number">2</span> التكاليف وساعات العمل</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
                    <div>
                      <Label>التكلفة التقديرية (ر.س)</Label>
                      <Input type="number" value={form.estimated_cost} onChange={e => setForm(f => ({ ...f, estimated_cost: e.target.value }))} min="0" />
                    </div>
                    <div>
                      <Label>التكلفة الفعلية (ر.س)</Label>
                      <Input type="number" value={form.actual_cost} onChange={e => setForm(f => ({ ...f, actual_cost: e.target.value }))} min="0" />
                    </div>
                    <div>
                      <Label>ساعات العمل</Label>
                      <Input type="number" value={form.work_hours} onChange={e => setForm(f => ({ ...f, work_hours: e.target.value }))} min="0" step="0.5" />
                    </div>
                  </div>

                  <div className="section-title"><span className="section-number">3</span> قطع الغيار</div>
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-2">
                    {form.parts_used.length > 0 && form.parts_used.map((p, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm p-2 rounded-md bg-background border border-border/50">
                        <PackageCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="flex-1">{p.name}</span>
                        <span className="text-muted-foreground">×{p.quantity}</span>
                        <span className="font-medium">{p.cost} ر.س</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setForm(f => ({ ...f, parts_used: f.parts_used.filter((_, j) => j !== i) }))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    {form.parts_used.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-2">لا توجد قطع غيار مضافة</p>
                    )}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 100px auto", gap: "8px", alignItems: "end" }}>
                      <div>
                        <Label className="text-xs">اسم القطعة</Label>
                        <Input className="h-8 text-sm" placeholder="اسم القطعة" value={newPartName} onChange={e => setNewPartName(e.target.value)} />
                      </div>
                      <div>
                        <Label className="text-xs">العدد</Label>
                        <Input className="h-8 text-sm" type="number" placeholder="1" value={newPartQty} onChange={e => setNewPartQty(e.target.value)} />
                      </div>
                      <div>
                        <Label className="text-xs">التكلفة</Label>
                        <Input className="h-8 text-sm" type="number" placeholder="0" value={newPartCost} onChange={e => setNewPartCost(e.target.value)} />
                      </div>
                      <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => {
                        if (newPartName.trim()) {
                          setForm(f => ({ ...f, parts_used: [...f.parts_used, { name: newPartName.trim(), quantity: parseInt(newPartQty) || 1, cost: parseFloat(newPartCost) || 0 }] }))
                          setNewPartName(""); setNewPartQty("1"); setNewPartCost("0")
                        }
                      }}><Plus className="h-4 w-4" /></Button>
                    </div>
                    {form.parts_used.length > 0 && (
                      <div className="flex justify-between pt-2 border-t border-border/30 text-sm font-bold px-2">
                        <span>إجمالي قطع الغيار</span>
                        <span>{form.parts_used.reduce((s, p) => s + p.cost * p.quantity, 0).toLocaleString()} ر.س</span>
                      </div>
                    )}
                  </div>

                  <div className="section-title"><span className="section-number">4</span> أجزاء التحقق</div>
                  <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-2">
                    {form.verification_parts.length > 0 && form.verification_parts.map((vp, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm p-2 rounded-md bg-background border border-border/50">
                        <input
                          type="checkbox"
                          checked={vp.checked}
                          onChange={e => setForm(f => ({
                            ...f,
                            verification_parts: f.verification_parts.map((v, j) => j === i ? { ...v, checked: e.target.checked } : v)
                          }))}
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                        <span className={cn("flex-1", vp.checked && "line-through text-muted-foreground")}>{vp.part}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setForm(f => ({ ...f, verification_parts: f.verification_parts.filter((_, j) => j !== i) }))}>
                          <Trash2 className="h-3 w-3 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    {form.verification_parts.length === 0 && (
                      <p className="text-xs text-muted-foreground text-center py-2">لا توجد أجزاء تحقق مضافة</p>
                    )}
                    <div className="flex gap-2">
                      <Input
                        className="flex-1 h-8 text-sm"
                        placeholder="أضف جزء تحقق (مثال: فحص المروحة، تنظيف الفلاتر...)"
                        onKeyDown={e => {
                          if (e.key === "Enter" && (e.target as HTMLInputElement).value.trim()) {
                            const val = (e.target as HTMLInputElement).value.trim()
                            setForm(f => ({ ...f, verification_parts: [...f.verification_parts, { part: val, checked: false }] }));
                            (e.target as HTMLInputElement).value = ""
                          }
                        }}
                      />
                      <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => {
                        const input = document.getElementById("vp-input") as HTMLInputElement
                        if (input?.value.trim()) {
                          setForm(f => ({ ...f, verification_parts: [...f.verification_parts, { part: input.value.trim(), checked: false }] }))
                          input.value = ""
                        }
                      }}>
                        <Plus className="h-3.5 w-3.5" /> إضافة
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label>ملاحظات</Label>
                    <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="أي ملاحظات إضافية..." />
                  </div>
                </>
              )}
            </div>

            <DialogFooter className="p-4 border-t shrink-0" dir="rtl">
              <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: "8px", width: "100%", direction: "rtl" }}>
                <Button className="gap-2" onClick={handleSubmit} disabled={createOp.isPending || updateOp.isPending}>
                  {(createOp.isPending || updateOp.isPending) ? <Clock className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                  {editOp ? "حفظ التعديلات" : "إنشاء العملية"}
                </Button>
                {formTab === "basic" ? (
                  <Button variant="outline" className="gap-1.5" onClick={() => setFormTab("technical")}>
                    التالي <Cpu className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button variant="outline" className="gap-1.5" onClick={() => setFormTab("basic")}>
                    <Settings2 className="h-3.5 w-3.5" /> السابق
                  </Button>
                )}
                <Button variant="ghost" onClick={() => { setShowForm(false); resetForm(); setFormTab("basic") }}>إلغاء</Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detailOp} onOpenChange={v => { if (!v) setDetailOp(null) }}>
          <SheetContent side="left" className="w-[550px] overflow-y-auto" dir="rtl">
            <SheetHeader className="pr-8">
              <SheetTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-info" /> تفاصيل عملية الصيانة
              </SheetTitle>
            </SheetHeader>
            {detailOp && (
              <div className="mt-4 space-y-4">
                {/* Header card */}
                <div className="p-4 rounded-lg bg-gradient-to-l from-info/5 via-muted/30 to-transparent border border-border/50">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-mono text-xs text-muted-foreground">{detailOp.operationNumber}</span>
                    <Badge variant="outline" className={detailOp.operationType === "طارئة" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}>
                      {detailOp.operationType === "طارئة" ? "⚡" : "🛡️"} {detailOp.operationType}
                    </Badge>
                    <Badge variant="outline" className={detailOp.maintenanceSource === "خارجية" ? "bg-amber-500/15 text-amber-600" : "bg-primary/10 text-primary"}>
                      {detailOp.maintenanceSource === "خارجية" ? "🏢" : "🏠"} {detailOp.maintenanceSource}
                    </Badge>
                    <Badge variant="outline" className={priorityConfig[detailOp.priority]?.color}>
                      {priorityConfig[detailOp.priority]?.icon} {detailOp.priority}
                    </Badge>
                    <Badge variant="outline" className={statusConfig[detailOp.status]?.color}>
                      {detailOp.status}
                    </Badge>
                  </div>
                  <p className="font-bold text-lg">{detailOp.title}</p>
                  {detailOp.description && <p className="text-sm text-muted-foreground mt-1">{detailOp.description}</p>}
                </div>

                {/* Info grid */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }} className="text-sm">
                  <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                    <span className="text-muted-foreground text-xs">الجهاز</span>
                    <p className="font-medium">{detailOp.deviceName || "-"}</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                    <span className="text-muted-foreground text-xs">التصنيف</span>
                    <p className="font-medium">{detailOp.deviceCategory || "-"}</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                    <span className="text-muted-foreground text-xs">الرقم التسلسلي</span>
                    <p className="font-medium font-mono">{detailOp.serialNumber || "-"}</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                    <span className="text-muted-foreground text-xs">المسؤول</span>
                    <p className="font-medium">{detailOp.assignedTo || "-"}</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                    <span className="text-muted-foreground text-xs">تاريخ الصيانة</span>
                    <p className="font-medium">{detailOp.maintenanceDate ? new Date(detailOp.maintenanceDate).toLocaleDateString("ar-SA") : "-"}</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                    <span className="text-muted-foreground text-xs">ساعات العمل</span>
                    <p className="font-medium">{detailOp.workHours} ساعة</p>
                  </div>
                  <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                    <span className="text-muted-foreground text-xs">التكلفة الفعلية</span>
                    <p className="font-medium">{detailOp.actualCost.toLocaleString()} ر.س</p>
                  </div>
                  {detailOp.startedAt && (
                    <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                      <span className="text-muted-foreground text-xs">تاريخ البدء</span>
                      <p className="font-medium">{new Date(detailOp.startedAt).toLocaleDateString("ar-SA")}</p>
                    </div>
                  )}
                  {detailOp.completedAt && (
                    <div className="p-2.5 rounded-md bg-muted/20 border border-border/30">
                      <span className="text-muted-foreground text-xs">تاريخ الإكمال</span>
                      <p className="font-medium">{new Date(detailOp.completedAt).toLocaleDateString("ar-SA")}</p>
                    </div>
                  )}
                </div>

                {/* Diagnosis */}
                {detailOp.diagnosis && (
                  <div className="p-3 rounded-lg bg-info/5 border border-info/20">
                    <p className="font-medium text-sm mb-1 flex items-center gap-2">
                      <Search className="h-3.5 w-3.5 text-info" /> التشخيص
                    </p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{detailOp.diagnosis}</p>
                  </div>
                )}

                {/* Solution */}
                {detailOp.solution && (
                  <div className="p-3 rounded-lg bg-success/5 border border-success/20">
                    <p className="font-medium text-sm mb-1 flex items-center gap-2">
                      <CheckCircle className="h-3.5 w-3.5 text-success" /> الحل المنفذ
                    </p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{detailOp.solution}</p>
                  </div>
                )}

                {/* Parts used */}
                {detailOp.partsUsed.length > 0 && (
                  <div className="p-3 rounded-lg bg-muted/20 border border-border/50">
                    <p className="font-medium text-sm mb-2 flex items-center gap-2">
                      <PackageCheck className="h-3.5 w-3.5 text-primary" /> قطع الغيار المستخدمة
                    </p>
                    <div className="space-y-1.5">
                      {detailOp.partsUsed.map((p, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm p-2 rounded bg-background border border-border/30">
                          <span className="flex-1">{p.name}</span>
                          <span className="text-muted-foreground">×{p.quantity}</span>
                          <span className="font-medium">{(p.cost * p.quantity).toLocaleString()} ر.س</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-2 border-t border-border/30 text-sm font-bold">
                        <span>إجمالي قطع الغيار</span>
                        <span>{detailOp.partsUsed.reduce((s, p) => s + p.cost * p.quantity, 0).toLocaleString()} ر.س</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Notes */}
                {detailOp.notes && (
                  <div className="p-3 rounded-lg bg-warning/5 border border-warning/20">
                    <p className="font-medium text-sm mb-1">ملاحظات</p>
                    <p className="text-sm text-muted-foreground">{detailOp.notes}</p>
                  </div>
                )}

                {/* Verification Parts */}
                {detailOp.verificationParts.length > 0 && (
                  <div className="p-3 rounded-lg bg-muted/20 border border-border/50">
                    <p className="font-medium text-sm mb-2 flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-info" /> أجزاء التحقق
                    </p>
                    <div className="space-y-1">
                      {detailOp.verificationParts.map((vp, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm">
                          {vp.checked ? <CheckCircle className="h-3.5 w-3.5 text-success shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                          <span className={cn(vp.checked && "line-through text-muted-foreground")}>{vp.part}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 text-xs text-muted-foreground">
                      تم التحقق: {detailOp.verificationParts.filter(v => v.checked).length} / {detailOp.verificationParts.length}
                    </div>
                  </div>
                )}

                {/* Comments & Event Log */}
                <MaintenanceCommentsPanel operationId={detailOp.id} />

                {/* Actions */}
                <div className="space-y-2 pt-2 border-t border-border/50">
                  {detailOp.status === "جديدة" && (
                    <Button size="sm" className="gap-2 w-full" onClick={() => { handleStatusChange(detailOp, "قيد التنفيذ"); setDetailOp(null) }}>
                      <Play className="h-4 w-4" /> بدء التنفيذ
                    </Button>
                  )}
                  {detailOp.status === "قيد التنفيذ" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <Button size="sm" className="gap-2 bg-success hover:bg-success/90" onClick={() => { handleStatusChange(detailOp, "مكتملة"); setDetailOp(null) }}>
                        <CheckCircle className="h-4 w-4" /> إكمال
                      </Button>
                      <Button size="sm" variant="outline" className="gap-2 text-warning" onClick={() => { handleStatusChange(detailOp, "معلقة"); setDetailOp(null) }}>
                        <Pause className="h-4 w-4" /> تعليق
                      </Button>
                    </div>
                  )}
                  {detailOp.status === "معلقة" && (
                    <Button size="sm" className="gap-2 w-full" onClick={() => { handleStatusChange(detailOp, "قيد التنفيذ"); setDetailOp(null) }}>
                      <Play className="h-4 w-4" /> استئناف التنفيذ
                    </Button>
                  )}

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => { openEdit(detailOp); setDetailOp(null) }}>
                      <Edit className="h-4 w-4" /> تعديل
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => handlePrintCard(detailOp)}>
                      <Printer className="h-4 w-4" /> طباعة
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2 text-destructive hover:text-destructive" onClick={() => { setDeleteId(detailOp.id); setDetailOp(null) }}>
                      <Trash2 className="h-4 w-4" /> حذف
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={v => { if (!v) setDeleteId(null) }}
          title="حذف عملية الصيانة"
          description="هل أنت متأكد من حذف هذه العملية؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          onConfirm={() => deleteId && handleDelete(deleteId)}
          variant="danger"
        />

        {/* AI Analysis Sheet */}
        <AIResultSheet
          open={showAiSheet}
          onOpenChange={setShowAiSheet}
          title="التحليل الذكي لعمليات الصيانة"
          subtitle="تحليل شامل للأداء والأنماط والتوصيات وفق معايير ITIL"
          result={aiResult}
          loading={aiLoading}
          loadingContext="جاري تحليل بيانات عمليات الصيانة..."
        />

        <WorkflowMapButton
          title="خريطة تدفق العمل — دورة حياة عملية الصيانة"
          stages={maintenanceWorkflowStages}
        />
      </div>
    </Layout>
  )
}
