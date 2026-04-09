import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Eye, ClipboardList, CheckCircle, AlertTriangle, Plus, Play, Download, Printer,
  Calendar, Pause, Copy, Brain, Search, BarChart3, RefreshCw, Shield, FileText,
  Users, Clock, XCircle, ArrowUpDown, Trash2, ChevronDown, TrendingUp, History, Package
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { getStocktakingStatusColor, type Stocktaking, type StocktakingItem, formatCurrency } from "@/utils/inventoryHelpers"
import { useInventoryItems, useWarehouses, useStocktakings, useStockMovements } from "@/hooks/useInventoryData"
import { useReorderAlerts } from "@/hooks/useReorderAlerts"
import { buildPrintHTML, buildInfoGridHTML, buildTableHTML, buildSignaturesHTML, buildWorkflowHTML, PrintShareButtons } from "@/components/PrintFormView"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }
const itemVariants = { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 280, damping: 22 } } }

/* ─── Types ─── */
interface ApprovalStep { stage: string; approver: string; role: string; status: "معتمد" | "مرفوض" | "بانتظار"; date?: string; notes?: string }
interface OperationLog { id: string; action: string; user: string; date: string; details: string; balanceBefore?: number; balanceAfter?: number }

interface ExtendedStocktaking extends Stocktaking {
  approvals: ApprovalStep[]
  logs: OperationLog[]
  notes?: string
  priority: "عادي" | "عاجل" | "طارئ"
  accuracyPct?: number
  reconciled?: boolean
  reconciledDate?: string
  reconciledBy?: string
}

/* ─── Initial data transform ─── */
const enrichStocktaking = (s: Stocktaking): ExtendedStocktaking => ({
  ...s,
  priority: s.type === "مفاجئ" ? "عاجل" : "عادي",
  approvals: s.status === "مكتمل" ? [
    { stage: "مشرف الجرد", approver: s.supervisor, role: "مشرف المستودع", status: "معتمد", date: s.completedDate },
    { stage: "مدير المستودعات", approver: "فهد الإداري", role: "مدير المستودعات", status: "معتمد", date: s.completedDate },
  ] : [
    { stage: "مشرف الجرد", approver: s.supervisor, role: "مشرف المستودع", status: "بانتظار" },
    { stage: "مدير المستودعات", approver: "", role: "مدير المستودعات", status: "بانتظار" },
  ],
  logs: s.status === "مكتمل" ? [
    { id: `LOG-${s.id}-1`, action: "إنشاء حملة", user: "النظام", date: s.scheduledDate, details: `تم إنشاء حملة جرد ${s.type} للمستودع ${s.warehouse}` },
    { id: `LOG-${s.id}-2`, action: "بدء الجرد", user: s.supervisor, date: s.scheduledDate, details: `بدأ الجرد الفعلي بواسطة فريق من ${s.team.length} أشخاص` },
    { id: `LOG-${s.id}-3`, action: "اعتماد النتائج", user: s.supervisor, date: s.completedDate || "", details: `تم اعتماد النتائج: ${s.discrepancies} فروقات، تسوية ${formatCurrency(s.adjustmentValue)}` },
  ] : [
    { id: `LOG-${s.id}-1`, action: "إنشاء حملة", user: "النظام", date: s.scheduledDate, details: `تم إنشاء حملة جرد ${s.type} للمستودع ${s.warehouse}` },
  ],
  accuracyPct: s.status === "مكتمل" && s.itemsCount > 0
    ? Math.round((1 - s.discrepancies / s.itemsCount) * 100 * 10) / 10
    : undefined,
  reconciled: s.status === "مكتمل",
  reconciledDate: s.completedDate,
  reconciledBy: s.supervisor,
})

/* ─── AI Actions ─── */
const aiActions: AIQuickAction[] = [
  { id: "discrepancy", label: "تحليل الفروقات", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل فروقات الجرد المتكررة وحدد الأسباب الجذرية واقترح إجراءات تصحيحية ووقائية بناءً على البيانات التالية" },
  { id: "schedule", label: "جدولة مثالية", icon: Calendar, color: "text-primary", bgColor: "bg-primary/10", prompt: "اقترح جدول جرد مثالي بناءً على قيمة المخزون وتكرار الفروقات وتصنيف ABC للأصناف الحرجة" },
  { id: "accuracy", label: "تحسين الدقة", icon: TrendingUp, color: "text-success", bgColor: "bg-success/10", prompt: "احسب نسبة دقة المخزون الإجمالية وقارنها بالمعايير العالمية (>95%) واقترح خطة تحسين مع KPIs قابلة للقياس" },
  { id: "reconciliation", label: "تحليل التسويات", icon: RefreshCw, color: "text-accent-foreground", bgColor: "bg-accent/10", prompt: "حلل أنماط التسويات المخزنية وحدد المناطق والأصناف الأكثر تكراراً للفروقات واقترح إجراءات وقائية" },
  { id: "audit", label: "تدقيق العمليات", icon: Shield, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "راجع سجلات عمليات الجرد وتحقق من الامتثال للسياسات وحدد أي ثغرات إجرائية أو مخاطر رقابية" },
]

const priorityColor: Record<string, string> = {
  "عادي": "bg-muted text-muted-foreground",
  "عاجل": "bg-warning/15 text-warning border-warning/30",
  "طارئ": "bg-destructive/15 text-destructive border-destructive/30",
}

const now = () => new Date().toISOString().split("T")[0]
const nowFull = () => new Date().toLocaleString("ar-SA")

/* ═══════════════════════════════ COMPONENT ═══════════════════════════════ */
export default function StocktakingPage() {
  const { items, updateItem, fetchItems } = useInventoryItems()
  const { warehouses: allWarehouses } = useWarehouses()
  const { stocktakings: rawStocktakings, updateStocktaking } = useStocktakings()
  const { addMovement } = useStockMovements()
  const { checkMultipleItems } = useReorderAlerts()
  const enrichedStocktakings = useMemo(() => rawStocktakings.map(enrichStocktaking), [rawStocktakings])
  const [stocktakings, setStocktakings] = useState<ExtendedStocktaking[]>([])
  useMemo(() => { if (enrichedStocktakings.length > 0 && stocktakings.length === 0) setStocktakings(enrichedStocktakings) }, [enrichedStocktakings])
  const [selected, setSelected] = useState<ExtendedStocktaking | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [showCount, setShowCount] = useState<ExtendedStocktaking | null>(null)
  const [countItems, setCountItems] = useState<StocktakingItem[]>([])
  const [showReconciliation, setShowReconciliation] = useState<ExtendedStocktaking | null>(null)
  const [showLogs, setShowLogs] = useState<ExtendedStocktaking | null>(null)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [filterWarehouse, setFilterWarehouse] = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [sortCol, setSortCol] = useState<string>("scheduledDate")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [detailTab, setDetailTab] = useState("info")

  /* ─── Filtering ─── */
  const filtered = useMemo(() => {
    let list = stocktakings.filter(s => {
      const matchSearch = s.title.includes(search) || s.id.includes(search) || s.warehouse.includes(search) || s.supervisor.includes(search)
      const matchStatus = filterStatus === "all" || s.status === filterStatus
      const matchType = filterType === "all" || s.type === filterType
      const matchWH = filterWarehouse === "all" || s.warehouse === filterWarehouse
      const matchPriority = filterPriority === "all" || s.priority === filterPriority
      const matchDateFrom = !dateFrom || s.scheduledDate >= dateFrom
      const matchDateTo = !dateTo || s.scheduledDate <= dateTo
      return matchSearch && matchStatus && matchType && matchWH && matchPriority && matchDateFrom && matchDateTo
    })
    // Tab filter
    if (activeTab === "periodic") list = list.filter(s => s.type === "دوري")
    else if (activeTab === "surprise") list = list.filter(s => s.type === "مفاجئ")
    else if (activeTab === "inprogress") list = list.filter(s => s.status === "قيد التنفيذ" || s.status === "معلق")
    else if (activeTab === "completed") list = list.filter(s => s.status === "مكتمل")
    else if (activeTab === "discrepancies") list = list.filter(s => s.discrepancies > 0)

    // Sort
    list.sort((a, b) => {
      let va: any, vb: any
      if (sortCol === "scheduledDate") { va = a.scheduledDate; vb = b.scheduledDate }
      else if (sortCol === "discrepancies") { va = a.discrepancies; vb = b.discrepancies }
      else if (sortCol === "adjustmentValue") { va = Math.abs(a.adjustmentValue); vb = Math.abs(b.adjustmentValue) }
      else if (sortCol === "itemsCount") { va = a.itemsCount; vb = b.itemsCount }
      else if (sortCol === "accuracy") { va = a.accuracyPct ?? 0; vb = b.accuracyPct ?? 0 }
      else { va = a.id; vb = b.id }
      if (va < vb) return sortDir === "asc" ? -1 : 1
      if (va > vb) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return list
  }, [stocktakings, search, filterStatus, filterType, filterWarehouse, filterPriority, dateFrom, dateTo, activeTab, sortCol, sortDir])

  /* ─── Stats ─── */
  const stats = useMemo(() => {
    const total = stocktakings.length
    const completed = stocktakings.filter(s => s.status === "مكتمل").length
    const inProgress = stocktakings.filter(s => s.status === "قيد التنفيذ").length
    const planned = stocktakings.filter(s => s.status === "مخطط").length
    const suspended = stocktakings.filter(s => s.status === "معلق").length
    const discrepancies = stocktakings.reduce((s, st) => s + st.discrepancies, 0)
    const adjustments = stocktakings.reduce((s, st) => s + Math.abs(st.adjustmentValue), 0)
    const completedSTs = stocktakings.filter(s => s.status === "مكتمل")
    const totalItems = completedSTs.reduce((s, st) => s + st.itemsCount, 0)
    const totalDisc = completedSTs.reduce((s, st) => s + st.discrepancies, 0)
    const accuracy = totalItems > 0 ? Math.round((1 - totalDisc / totalItems) * 100 * 10) / 10 : 0
    const reconciled = stocktakings.filter(s => s.reconciled).length
    return { total, completed, inProgress, planned, suspended, discrepancies, adjustments, accuracy, reconciled }
  }, [stocktakings])

  /* ─── Helpers ─── */
  const addLog = (stId: string, action: string, user: string, details: string, balanceBefore?: number, balanceAfter?: number) => {
    const log: OperationLog = { id: `LOG-${Date.now()}`, action, user, date: nowFull(), details, balanceBefore, balanceAfter }
    setStocktakings(prev => prev.map(s => s.id === stId ? { ...s, logs: [...s.logs, log] } : s))
    return log
  }

  const handleSort = (col: string) => {
    if (sortCol === col) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortCol(col); setSortDir("desc") }
  }

  const SortIcon = ({ col }: { col: string }) => (
    <ArrowUpDown className={cn("h-3 w-3 inline mr-1 cursor-pointer", sortCol === col && "text-primary")} onClick={() => handleSort(col)} />
  )

  /* ─── CRUD ─── */
  const handleNewStocktaking = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const warehouse = fd.get("warehouse") as string
    const type = fd.get("type") as "دوري" | "مفاجئ"
    const priority = fd.get("priority") as "عادي" | "عاجل" | "طارئ"
    const whItems = items.filter(i => i.warehouse === warehouse)
    const newId = `STK-${String(stocktakings.length + 1).padStart(3, "0")}`
    const supervisor = fd.get("supervisor") as string
    const newST: ExtendedStocktaking = {
      id: newId,
      title: fd.get("title") as string,
      warehouse,
      type,
      scheduledDate: fd.get("scheduledDate") as string,
      status: "مخطط",
      supervisor,
      team: (fd.get("team") as string).split("،").map(t => t.trim()).filter(Boolean),
      itemsCount: whItems.length,
      discrepancies: 0,
      adjustmentValue: 0,
      priority,
      notes: fd.get("notes") as string || undefined,
      approvals: [
        { stage: "مشرف الجرد", approver: supervisor, role: "مشرف المستودع", status: "بانتظار" },
        { stage: "مدير المستودعات", approver: "", role: "مدير المستودعات", status: "بانتظار" },
      ],
      logs: [{ id: `LOG-${Date.now()}`, action: "إنشاء حملة", user: "النظام", date: nowFull(), details: `تم إنشاء حملة جرد ${type} (${priority}) للمستودع ${warehouse} بإشراف ${supervisor}` }],
    }
    setStocktakings(prev => [newST, ...prev])
    setShowNew(false)
    toast.success(`تم إنشاء حملة الجرد ${newId}`)
  }

  const handleStartStocktaking = (st: ExtendedStocktaking) => {
    const whItems = items.filter(i => i.warehouse === st.warehouse)
    const countData: StocktakingItem[] = whItems.map(i => ({
      itemId: i.id, itemName: i.name, sku: i.sku,
      systemQty: i.currentStock, actualQty: i.currentStock,
      difference: 0, adjusted: false,
    }))
    setCountItems(countData)
    setStocktakings(prev => prev.map(s => s.id === st.id ? { ...s, status: "قيد التنفيذ" as const } : s))
    addLog(st.id, "بدء الجرد", st.supervisor, `بدأ الجرد الميداني بفريق من ${st.team.length} أشخاص`)
    setShowCount({ ...st, status: "قيد التنفيذ" })
    toast.info(`تم بدء الجرد: ${st.title}`)
  }

  const handleSuspend = (st: ExtendedStocktaking) => {
    setStocktakings(prev => prev.map(s => s.id === st.id ? { ...s, status: "معلق" as const } : s))
    addLog(st.id, "تعليق الجرد", st.supervisor, "تم تعليق الحملة مؤقتاً")
    toast.warning(`تم تعليق الجرد ${st.id}`)
  }

  const handleResume = (st: ExtendedStocktaking) => {
    handleStartStocktaking({ ...st, status: "قيد التنفيذ" as const })
  }

  const handleDuplicate = (st: ExtendedStocktaking) => {
    const dup: ExtendedStocktaking = {
      ...st,
      id: `STK-${String(stocktakings.length + 1).padStart(3, "0")}`,
      title: `نسخة: ${st.title}`,
      status: "مخطط",
      scheduledDate: now(),
      completedDate: undefined,
      discrepancies: 0,
      adjustmentValue: 0,
      items: undefined,
      accuracyPct: undefined,
      reconciled: false,
      reconciledDate: undefined,
      reconciledBy: undefined,
      approvals: [
        { stage: "مشرف الجرد", approver: st.supervisor, role: "مشرف المستودع", status: "بانتظار" },
        { stage: "مدير المستودعات", approver: "", role: "مدير المستودعات", status: "بانتظار" },
      ],
      logs: [{ id: `LOG-${Date.now()}`, action: "نسخ حملة", user: "النظام", date: nowFull(), details: `تم نسخ الحملة من ${st.id}` }],
    }
    setStocktakings(prev => [dup, ...prev])
    toast.success(`تم نسخ الحملة كـ ${dup.id}`)
  }

  const handleDelete = (ids: string[]) => {
    const deletable = ids.filter(id => {
      const s = stocktakings.find(st => st.id === id)
      return s && s.status !== "قيد التنفيذ"
    })
    if (!deletable.length) { toast.error("لا يمكن حذف حملات قيد التنفيذ"); return }
    setStocktakings(prev => prev.filter(s => !deletable.includes(s.id)))
    setSelectedIds(new Set())
    toast.success(`تم حذف ${deletable.length} حملة`)
  }

  /* ─── Counting ─── */
  const handleUpdateCount = (idx: number, actualQty: number) => {
    setCountItems(prev => prev.map((item, i) => i === idx ? { ...item, actualQty, difference: actualQty - item.systemQty } : item))
  }

  const handleUpdateRootCause = (idx: number, rootCause: string) => {
    setCountItems(prev => prev.map((item, i) => i === idx ? { ...item, rootCause } : item))
  }

  /* ─── Complete + Auto Adjustment ─── */
  const handleCompleteStocktaking = async () => {
    if (!showCount) return
    const discrepancies = countItems.filter(i => i.difference !== 0).length
    const adjustmentValue = countItems.reduce((s, i) => {
      const item = items.find(inv => inv.id === i.itemId)
      return s + i.difference * (item?.unitCost || 0)
    }, 0)
    const accuracyPct = countItems.length > 0 ? Math.round((1 - discrepancies / countItems.length) * 100 * 10) / 10 : 100
    const finalItems = countItems.map(i => ({ ...i, adjusted: i.difference !== 0 }))

    // Auto-adjust inventory balances in DB
    for (const ci of finalItems) {
      if (ci.difference !== 0) {
        const item = items.find(i => i.id === ci.itemId)
        if (item) {
          const oldStock = item.currentStock
          const newStock = ci.actualQty
          await updateItem(item.id, {
            currentStock: newStock,
            lastStocktakeQty: newStock,
            status: newStock <= 0 ? "نفد" : newStock <= item.reorderPoint ? "منخفض" : newStock >= item.maxLevel ? "فائض" : "متوفر",
          })
          // Record stock movement for adjustment
          await addMovement({
            type: "تسوية", itemId: item.id, itemName: item.name,
            quantity: Math.abs(ci.difference),
            performedBy: showCount.supervisor, date: new Date().toISOString(),
            reference: showCount.id, notes: ci.rootCause || undefined,
            balanceBefore: oldStock, balanceAfter: newStock,
          }, item.warehouseId || undefined)
          addLog(showCount.id, "تسوية مخزنية", showCount.supervisor, `${ci.itemName}: ${oldStock} → ${newStock} (فرق: ${ci.difference > 0 ? "+" : ""}${ci.difference})`, oldStock, newStock)
        }
      }
    }

    // Check reorder alerts for all adjusted items
    const reorderChecks = finalItems
      .filter(ci => ci.difference !== 0)
      .map(ci => {
        const item = items.find(i => i.id === ci.itemId)
        return item ? { item, newStock: ci.actualQty } : null
      })
      .filter(Boolean) as { item: any; newStock: number }[]
    checkMultipleItems(reorderChecks)

    // Update stocktaking record in DB
    await updateStocktaking(showCount.id, {
      status: "مكتمل",
      completedDate: now(),
      discrepancies,
      adjustmentValue,
      itemsCount: countItems.length,
    })

    await fetchItems()

    setStocktakings(prev => prev.map(s => s.id === showCount.id ? {
      ...s,
      status: "مكتمل" as const,
      completedDate: now(),
      discrepancies,
      adjustmentValue,
      accuracyPct,
      items: finalItems,
      reconciled: true,
      reconciledDate: now(),
      reconciledBy: s.supervisor,
      approvals: s.approvals.map((a, i) => i === 0 ? { ...a, status: "معتمد" as const, date: now(), approver: s.supervisor } : a),
    } : s))
    addLog(showCount.id, "اعتماد النتائج", showCount.supervisor, `تم اعتماد نتائج الجرد: ${discrepancies} فروقات، دقة ${accuracyPct}%، تسوية ${formatCurrency(adjustmentValue)}`)
    setShowCount(null)
    setCountItems([])
    toast.success(`تم اعتماد نتائج الجرد: ${discrepancies} فروقات، دقة ${accuracyPct}%، تسوية ${formatCurrency(adjustmentValue)}`)
  }

  /* ─── Approval ─── */
  const handleApprove = (stId: string, stageIdx: number) => {
    setStocktakings(prev => prev.map(s => {
      if (s.id !== stId) return s
      const approvals = s.approvals.map((a, i) => i === stageIdx ? { ...a, status: "معتمد" as const, date: now(), approver: a.approver || "مدير المستودعات" } : a)
      return { ...s, approvals }
    }))
    addLog(stId, "اعتماد مرحلة", "مدير المستودعات", `تم اعتماد المرحلة ${stageIdx + 1}`)
    toast.success("تم الاعتماد بنجاح")
  }

  const handleReject = (stId: string, stageIdx: number) => {
    setStocktakings(prev => prev.map(s => {
      if (s.id !== stId) return s
      const approvals = s.approvals.map((a, i) => i === stageIdx ? { ...a, status: "مرفوض" as const, date: now() } : a)
      return { ...s, approvals }
    }))
    addLog(stId, "رفض مرحلة", "مدير المستودعات", `تم رفض المرحلة ${stageIdx + 1}`)
    toast.error("تم الرفض")
  }

  /* ─── Export ─── */
  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const headers = "رقم الجرد,العنوان,المستودع,النوع,الأولوية,التاريخ,الإنجاز,المشرف,الأصناف,الفروقات,قيمة التسوية,الدقة%,الحالة,تسوية\n"
    const rows = filtered.map(s =>
      `${s.id},${s.title},${s.warehouse},${s.type},${s.priority},${s.scheduledDate},${s.completedDate || "—"},${s.supervisor},${s.itemsCount},${s.discrepancies},${s.adjustmentValue},${s.accuracyPct ?? "—"},${s.status},${s.reconciled ? "نعم" : "لا"}`
    ).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `stocktaking-${now()}.csv`; a.click()
    toast.success("تم تصدير CSV")
  }

  /* ─── Professional Print ─── */
  const getPrintContent = useCallback(() => {
    const statsHtml = buildInfoGridHTML([
      { label: "إجمالي الحملات", value: String(stats.total) },
      { label: "مكتملة", value: String(stats.completed) },
      { label: "قيد التنفيذ", value: String(stats.inProgress) },
      { label: "الفروقات", value: String(stats.discrepancies) },
      { label: "قيمة التسويات", value: formatCurrency(stats.adjustments) },
      { label: "دقة المخزون", value: `${stats.accuracy}%` },
      { label: "حملات مسوّاة", value: String(stats.reconciled) },
      { label: "تاريخ التقرير", value: now() },
    ])
    const tableHtml = buildTableHTML(
      ["الرقم", "العنوان", "المستودع", "النوع", "الأولوية", "التاريخ", "المشرف", "الأصناف", "الفروقات", "التسوية", "الدقة%", "الحالة"],
      filtered.map(s => [s.id, s.title, s.warehouse, s.type, s.priority, s.scheduledDate, s.supervisor, String(s.itemsCount), String(s.discrepancies), formatCurrency(s.adjustmentValue), s.accuracyPct != null ? `${s.accuracyPct}%` : "—", s.status])
    )
    return `<div class="section"><h3 class="section-title">ملخص عمليات الجرد</h3>${statsHtml}</div><div class="section"><h3 class="section-title">سجل حملات الجرد</h3>${tableHtml}</div>${buildSignaturesHTML(["مشرف الجرد", "مدير المستودعات", "المراجع الداخلي", "المدير المالي"])}`
  }, [filtered, stats])

  const getDetailPrintContent = useCallback((st: ExtendedStocktaking) => {
    const infoHtml = buildInfoGridHTML([
      { label: "رقم الجرد", value: st.id },
      { label: "العنوان", value: st.title },
      { label: "المستودع", value: st.warehouse },
      { label: "النوع", value: st.type },
      { label: "الأولوية", value: st.priority },
      { label: "المشرف", value: st.supervisor },
      { label: "الفريق", value: st.team.join("، ") },
      { label: "تاريخ التنفيذ", value: st.scheduledDate },
      { label: "تاريخ الإنجاز", value: st.completedDate || "—" },
      { label: "الفروقات", value: String(st.discrepancies) },
      { label: "قيمة التسوية", value: formatCurrency(st.adjustmentValue) },
      { label: "الدقة", value: st.accuracyPct != null ? `${st.accuracyPct}%` : "—" },
    ])
    const workflowHtml = buildWorkflowHTML([
      { label: "إنشاء", status: "done" },
      { label: "تنفيذ الجرد", status: st.status === "مخطط" ? "pending" : "done" },
      { label: "اعتماد النتائج", status: st.status === "مكتمل" ? "done" : "pending" },
      { label: "تسوية المخزون", status: st.reconciled ? "done" : "pending" },
    ])
    let itemsHtml = ""
    if (st.items?.length) {
      itemsHtml = `<div class="section"><h3 class="section-title">نتائج الجرد التفصيلية</h3>${buildTableHTML(
        ["الصنف", "SKU", "النظامي", "الفعلي", "الفرق", "السبب الجذري", "تسوية"],
        st.items.map(i => [
          i.itemName, i.sku, String(i.systemQty), String(i.actualQty),
          `<span class="${i.difference < 0 ? "badge badge-red" : i.difference > 0 ? "badge badge-green" : ""}">${i.difference > 0 ? "+" : ""}${i.difference}</span>`,
          i.rootCause || "—", i.adjusted ? "✓" : "—"
        ])
      )}</div>`
    }
    const approvalHtml = `<div class="section"><h3 class="section-title">مسار الاعتماد</h3>${buildTableHTML(
      ["المرحلة", "المعتمد", "الصفة", "التاريخ", "الحالة"],
      st.approvals.map(a => [a.stage, a.approver || "—", a.role, a.date || "—", `<span class="badge ${a.status === "معتمد" ? "badge-green" : a.status === "مرفوض" ? "badge-red" : "badge-gray"}">${a.status}</span>`])
    )}</div>`
    return `${infoHtml}${workflowHtml}${itemsHtml}${approvalHtml}${buildSignaturesHTML(["مشرف الجرد", "أمين المستودع", "مدير المستودعات", "المدير المالي"])}`
  }, [])

  const getReconciliationPrintContent = useCallback((st: ExtendedStocktaking) => {
    if (!st.items?.length) return "<p>لا توجد بيانات تسوية</p>"
    const discItems = st.items.filter(i => i.difference !== 0)
    const matchedItems = st.items.filter(i => i.difference === 0)
    const summaryHtml = buildInfoGridHTML([
      { label: "رقم الجرد", value: st.id },
      { label: "المستودع", value: st.warehouse },
      { label: "إجمالي الأصناف", value: String(st.items.length) },
      { label: "أصناف مطابقة", value: String(matchedItems.length) },
      { label: "أصناف بفروقات", value: String(discItems.length) },
      { label: "نسبة الدقة", value: `${st.accuracyPct}%` },
      { label: "قيمة التسوية", value: formatCurrency(st.adjustmentValue) },
      { label: "تاريخ التسوية", value: st.reconciledDate || "—" },
    ])
    const discTable = discItems.length > 0 ? `<div class="section"><h3 class="section-title">الأصناف ذات الفروقات (${discItems.length})</h3>${buildTableHTML(
      ["الصنف", "SKU", "النظامي", "الفعلي", "الفرق", "القيمة", "السبب", "تسوية"],
      discItems.map(i => {
        const inv = items.find(x => x.id === i.itemId)
        const val = i.difference * (inv?.unitCost || 0)
        return [i.itemName, i.sku, String(i.systemQty), String(i.actualQty), `${i.difference > 0 ? "+" : ""}${i.difference}`, formatCurrency(val), i.rootCause || "—", i.adjusted ? "✓" : "—"]
      })
    )}</div>` : ""
    return `<div class="section"><h3 class="section-title">تقرير المطابقة والتسوية</h3>${summaryHtml}</div>${discTable}${buildSignaturesHTML(["مشرف الجرد", "أمين المستودع", "مدير المستودعات", "المراجع الداخلي"])}`
  }, [items])

  const clearFilters = () => { setSearch(""); setFilterStatus("all"); setFilterType("all"); setFilterWarehouse("all"); setFilterPriority("all"); setDateFrom(""); setDateTo("") }
  const hasFilters = search || filterStatus !== "all" || filterType !== "all" || filterWarehouse !== "all" || filterPriority !== "all" || dateFrom || dateTo

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(filtered.map(s => s.id)))
  }

  const buildContext = useCallback(() => {
    const completedSTs = stocktakings.filter(s => s.status === "مكتمل")
    const itemDetails = completedSTs.flatMap(s => s.items || [])
    const discItems = itemDetails.filter(i => i.difference !== 0)
    const rootCauses = discItems.map(i => i.rootCause).filter(Boolean)
    return `
عمليات الجرد: ${stocktakings.length} حملة
مكتمل: ${stats.completed} | قيد التنفيذ: ${stats.inProgress} | مخطط: ${stats.planned}
إجمالي الفروقات: ${stats.discrepancies} صنف
قيمة التسويات: ${formatCurrency(stats.adjustments)}
دقة المخزون الإجمالية: ${stats.accuracy}%
حملات مسوّاة: ${stats.reconciled}

تفاصيل الحملات:
${stocktakings.map(s => `${s.id} ${s.title}: ${s.status}, نوع: ${s.type}, أولوية: ${s.priority}, فروقات: ${s.discrepancies}, تسوية: ${formatCurrency(s.adjustmentValue)}, دقة: ${s.accuracyPct ?? "—"}%`).join("\n")}

الأسباب الجذرية المتكررة: ${rootCauses.length > 0 ? [...new Set(rootCauses)].join("، ") : "لا توجد"}
أصناف بفروقات: ${discItems.map(i => `${i.itemName} (فرق: ${i.difference})`).join("، ") || "لا توجد"}

المستودعات: ${allWarehouses.map(w => w.name).join("، ")}
`
  }, [stocktakings, stats])

  return (
    <Layout title="الجرد والتسويات" subtitle="حملات جرد دورية ومفاجئة مع تسوية فروقات تلقائية ومسارات اعتماد وتقارير مطابقة">
      <motion.div className="space-y-5" initial="hidden" animate="visible" variants={containerVariants}>

        {/* KPI Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="حملات الجرد" value={stats.total} icon={ClipboardList} variant="blue" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle} variant="green" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={Play} variant="yellow" />
          <StatCard title="مخططة" value={stats.planned} icon={Calendar} variant="blue" />
          <StatCard title="فروقات" value={stats.discrepancies} icon={AlertTriangle} variant="yellow" />
          <StatCard title="قيمة التسويات" value={formatCurrency(stats.adjustments)} icon={RefreshCw} variant="peach" />
          <StatCard title="دقة المخزون" value={`${stats.accuracy}%`} icon={BarChart3} variant={stats.accuracy >= 95 ? "green" : "peach"} />
          <StatCard title="مسوّاة" value={stats.reconciled} icon={Shield} variant="green" />
        </motion.div>

        {/* Tabs + Filters */}
        <motion.div variants={itemVariants}>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-3">
              <TabsTrigger value="all">الكل ({stocktakings.length})</TabsTrigger>
              <TabsTrigger value="periodic">دوري ({stocktakings.filter(s => s.type === "دوري").length})</TabsTrigger>
              <TabsTrigger value="surprise">مفاجئ ({stocktakings.filter(s => s.type === "مفاجئ").length})</TabsTrigger>
              <TabsTrigger value="inprogress">نشط ({stocktakings.filter(s => s.status === "قيد التنفيذ" || s.status === "معلق").length})</TabsTrigger>
              <TabsTrigger value="completed">مكتمل ({stocktakings.filter(s => s.status === "مكتمل").length})</TabsTrigger>
              <TabsTrigger value="discrepancies">فروقات ({stocktakings.filter(s => s.discrepancies > 0).length})</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[120px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الحالات</SelectItem>
                <SelectItem value="مخطط">مخطط</SelectItem>
                <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                <SelectItem value="مكتمل">مكتمل</SelectItem>
                <SelectItem value="معلق">معلق</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[100px]"><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="دوري">دوري</SelectItem>
                <SelectItem value="مفاجئ">مفاجئ</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterWarehouse} onValueChange={setFilterWarehouse}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="المستودع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المستودعات</SelectItem>
                {allWarehouses.map(w => <SelectItem key={w.id} value={w.name}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-[110px]"><SelectValue placeholder="الأولوية" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="عادي">عادي</SelectItem>
                <SelectItem value="عاجل">عاجل</SelectItem>
                <SelectItem value="طارئ">طارئ</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-[130px] h-8" />
            <span className="text-muted-foreground text-xs">إلى</span>
            <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-[130px] h-8" />
            {hasFilters && <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">مسح الفلاتر</Button>}
            <div className="flex-1" />
            {selectedIds.size > 0 && (
              <Button variant="destructive" size="sm" onClick={() => handleDelete(Array.from(selectedIds))}><Trash2 className="h-4 w-4 ml-1" />حذف ({selectedIds.size})</Button>
            )}
            <PrintShareButtons title="تقرير عمليات الجرد" formCode="INV-STK" getPrintContent={getPrintContent} />
            <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            <Button onClick={() => setShowNew(true)}><Plus className="h-4 w-4 ml-1" />حملة جرد جديدة</Button>
          </div>
        </motion.div>

        {/* Table */}
        <motion.div variants={itemVariants}>
          <Card><CardContent className="pt-4">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="w-[30px]"><Checkbox checked={selectedIds.size === filtered.length && filtered.length > 0} onCheckedChange={toggleSelectAll} /></TableHead>
                <TableHead className="text-right">الرقم</TableHead>
                <TableHead className="text-right">العنوان</TableHead>
                <TableHead className="text-right">المستودع</TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">الأولوية</TableHead>
                <TableHead className="text-right"><SortIcon col="scheduledDate" />التاريخ</TableHead>
                <TableHead className="text-right">المشرف</TableHead>
                <TableHead className="text-right"><SortIcon col="itemsCount" />الأصناف</TableHead>
                <TableHead className="text-right"><SortIcon col="discrepancies" />الفروقات</TableHead>
                <TableHead className="text-right"><SortIcon col="adjustmentValue" />التسوية</TableHead>
                <TableHead className="text-right"><SortIcon col="accuracy" />الدقة</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">إجراء</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.map(s => (
                  <TableRow key={s.id} className={cn("cursor-pointer", selectedIds.has(s.id) && "bg-primary/5")} onClick={() => { setSelected(s); setDetailTab("info") }}>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Checkbox checked={selectedIds.has(s.id)} onCheckedChange={c => { const n = new Set(selectedIds); c ? n.add(s.id) : n.delete(s.id); setSelectedIds(n) }} />
                    </TableCell>
                    <TableCell className="font-mono text-primary font-medium text-xs">{s.id}</TableCell>
                    <TableCell className="font-medium text-sm max-w-[180px] truncate">{s.title}</TableCell>
                    <TableCell className="text-xs">{s.warehouse}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{s.type}</Badge></TableCell>
                    <TableCell><Badge className={cn("text-[10px]", priorityColor[s.priority])}>{s.priority}</Badge></TableCell>
                    <TableCell className="text-xs">{s.scheduledDate}</TableCell>
                    <TableCell className="text-xs">{s.supervisor}</TableCell>
                    <TableCell>{s.itemsCount}</TableCell>
                    <TableCell className={cn(s.discrepancies > 0 && "text-warning font-bold")}>{s.discrepancies}</TableCell>
                    <TableCell className={cn("text-xs", s.adjustmentValue < 0 && "text-destructive font-bold")}>{formatCurrency(s.adjustmentValue)}</TableCell>
                    <TableCell className={cn("text-xs font-medium", s.accuracyPct != null && (s.accuracyPct >= 95 ? "text-success" : s.accuracyPct >= 90 ? "text-warning" : "text-destructive"))}>{s.accuracyPct != null ? `${s.accuracyPct}%` : "—"}</TableCell>
                    <TableCell><Badge className={cn("text-[10px]", getStocktakingStatusColor(s.status))}>{s.status}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-0.5" onClick={e => e.stopPropagation()}>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => { setSelected(s); setDetailTab("info") }}><Eye className="h-3.5 w-3.5" /></Button>
                        {s.status === "مخطط" && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleStartStocktaking(s)}><Play className="h-3.5 w-3.5" /></Button>}
                        {s.status === "قيد التنفيذ" && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleSuspend(s)}><Pause className="h-3.5 w-3.5" /></Button>}
                        {s.status === "معلق" && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleResume(s)}><Play className="h-3.5 w-3.5" /></Button>}
                        {s.status === "مكتمل" && <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setShowReconciliation(s)}><FileText className="h-3.5 w-3.5" /></Button>}
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDuplicate(s)}><Copy className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setShowLogs(s)}><History className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && <TableRow><TableCell colSpan={14} className="text-center py-8 text-muted-foreground">لا توجد نتائج</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        </motion.div>

        {/* ═══ Detail Dialog ═══ */}
        <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto">
            {selected && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-primary">{selected.id}</span>
                    <span>{selected.title}</span>
                    <Badge className={getStocktakingStatusColor(selected.status)}>{selected.status}</Badge>
                    <Badge className={priorityColor[selected.priority]}>{selected.priority}</Badge>
                    {selected.reconciled && <Badge className="bg-success/15 text-success text-[10px]">مسوّاة ✓</Badge>}
                  </DialogTitle>
                </DialogHeader>

                <Tabs value={detailTab} onValueChange={setDetailTab}>
                  <FormTabs
                    tabs={[
                      { id: "info", label: "البيانات الأساسية", icon: FileText },
                      { id: "items", label: `نتائج الجرد (${selected.items?.length || 0})`, icon: Package },
                      { id: "approvals", label: "الاعتمادات", icon: CheckCircle },
                      { id: "logs", label: `سجل العمليات (${selected.logs.length})`, icon: History },
                    ]}
                    activeTab={detailTab}
                    onTabChange={setDetailTab}
                  />

                  <TabsContent value="info" className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                      <div><span className="text-muted-foreground text-xs">المستودع:</span><p className="font-medium">{selected.warehouse}</p></div>
                      <div><span className="text-muted-foreground text-xs">النوع:</span><p><Badge variant="outline">{selected.type}</Badge></p></div>
                      <div><span className="text-muted-foreground text-xs">الأولوية:</span><p><Badge className={priorityColor[selected.priority]}>{selected.priority}</Badge></p></div>
                      <div><span className="text-muted-foreground text-xs">المشرف:</span><p className="font-medium">{selected.supervisor}</p></div>
                      <div><span className="text-muted-foreground text-xs">الفريق:</span><p>{selected.team.join("، ") || "—"}</p></div>
                      <div><span className="text-muted-foreground text-xs">تاريخ التنفيذ:</span><p>{selected.scheduledDate}</p></div>
                      <div><span className="text-muted-foreground text-xs">تاريخ الإنجاز:</span><p>{selected.completedDate || "—"}</p></div>
                      <div><span className="text-muted-foreground text-xs">عدد الأصناف:</span><p className="font-bold">{selected.itemsCount}</p></div>
                      <div><span className="text-muted-foreground text-xs">الفروقات:</span><p className="font-bold text-warning">{selected.discrepancies}</p></div>
                      <div><span className="text-muted-foreground text-xs">قيمة التسوية:</span><p className="font-bold">{formatCurrency(selected.adjustmentValue)}</p></div>
                      <div><span className="text-muted-foreground text-xs">الدقة:</span><p className={cn("font-bold", selected.accuracyPct != null && (selected.accuracyPct >= 95 ? "text-success" : "text-warning"))}>{selected.accuracyPct != null ? `${selected.accuracyPct}%` : "—"}</p></div>
                      <div><span className="text-muted-foreground text-xs">تسوية:</span><p>{selected.reconciled ? <Badge className="bg-success/15 text-success">مسوّاة ✓</Badge> : "—"}</p></div>
                    </div>
                    {selected.notes && <div className="p-3 bg-muted/30 rounded text-sm"><span className="text-muted-foreground">ملاحظات:</span> {selected.notes}</div>}
                    <div className="flex gap-2">
                      <PrintShareButtons title={`تقرير جرد: ${selected.title}`} formCode={selected.id} getPrintContent={() => getDetailPrintContent(selected)} />
                      {selected.status === "مكتمل" && (
                        <Button variant="outline" size="sm" onClick={() => setShowReconciliation(selected)}><FileText className="h-4 w-4 ml-1" />تقرير المطابقة</Button>
                      )}
                    </div>
                  </TabsContent>

                  <TabsContent value="items">
                    {selected.items && selected.items.length > 0 ? (
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead className="text-right">#</TableHead>
                          <TableHead className="text-right">الصنف</TableHead>
                          <TableHead className="text-right">SKU</TableHead>
                          <TableHead className="text-right">النظامي</TableHead>
                          <TableHead className="text-right">الفعلي</TableHead>
                          <TableHead className="text-right">الفرق</TableHead>
                          <TableHead className="text-right">القيمة</TableHead>
                          <TableHead className="text-right">السبب الجذري</TableHead>
                          <TableHead className="text-right">تسوية</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {selected.items.map((item, i) => {
                            const inv = items.find(x => x.id === item.itemId)
                            const val = item.difference * (inv?.unitCost || 0)
                            return (
                              <TableRow key={i} className={cn(item.difference !== 0 && "bg-warning/5")}>
                                <TableCell className="text-xs text-muted-foreground">{i + 1}</TableCell>
                                <TableCell className="font-medium text-sm">{item.itemName}</TableCell>
                                <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                                <TableCell>{item.systemQty}</TableCell>
                                <TableCell className={cn(item.difference !== 0 && "font-bold text-warning")}>{item.actualQty}</TableCell>
                                <TableCell className={cn("font-bold", item.difference < 0 ? "text-destructive" : item.difference > 0 ? "text-success" : "")}>{item.difference > 0 ? `+${item.difference}` : item.difference}</TableCell>
                                <TableCell className={cn("text-xs", val < 0 ? "text-destructive" : val > 0 ? "text-success" : "")}>{formatCurrency(val)}</TableCell>
                                <TableCell className="text-xs text-muted-foreground max-w-[150px] truncate">{item.rootCause || "—"}</TableCell>
                                <TableCell>{item.adjusted ? <CheckCircle className="h-4 w-4 text-success" /> : "—"}</TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    ) : <p className="text-center text-muted-foreground py-6">لا توجد نتائج جرد تفصيلية بعد</p>}
                  </TabsContent>

                  <TabsContent value="approvals" className="space-y-3">
                    {selected.approvals.map((a, i) => (
                      <div key={i} className={cn("p-3 rounded-lg border flex items-center justify-between", a.status === "معتمد" ? "border-success/30 bg-success/5" : a.status === "مرفوض" ? "border-destructive/30 bg-destructive/5" : "border-muted")}>
                        <div>
                          <p className="font-medium text-sm">{a.stage}</p>
                          <p className="text-xs text-muted-foreground">{a.role} — {a.approver || "لم يُحدد"}</p>
                          {a.date && <p className="text-xs text-muted-foreground mt-1">{a.date}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={cn(a.status === "معتمد" ? "bg-success/15 text-success" : a.status === "مرفوض" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground")}>{a.status}</Badge>
                          {a.status === "بانتظار" && selected.status === "مكتمل" && (i === 0 || selected.approvals[i - 1]?.status === "معتمد") && (
                            <div className="flex gap-1">
                              <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleApprove(selected.id, i)}><CheckCircle className="h-3 w-3 ml-1" />اعتماد</Button>
                              <Button size="sm" variant="outline" className="h-7 text-xs text-destructive" onClick={() => handleReject(selected.id, i)}><XCircle className="h-3 w-3 ml-1" />رفض</Button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </TabsContent>

                  <TabsContent value="logs">
                    <div className="space-y-2 max-h-[400px] overflow-y-auto">
                      {selected.logs.map(log => (
                        <div key={log.id} className="flex items-start gap-3 p-2 rounded border border-muted/50 text-sm">
                          <div className="w-2 h-2 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{log.action}</span>
                              <span className="text-xs text-muted-foreground">— {log.user}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">{log.details}</p>
                            {log.balanceBefore != null && <p className="text-xs mt-0.5"><span className="text-muted-foreground">الرصيد:</span> {log.balanceBefore} → {log.balanceAfter}</p>}
                          </div>
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap">{log.date}</span>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* ═══ New Stocktaking ═══ */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>إنشاء حملة جرد جديدة</DialogTitle></DialogHeader>
            <form onSubmit={handleNewStocktaking} className="space-y-3">
              <div className="space-y-1"><Label>عنوان الحملة</Label><Input name="title" required placeholder="مثال: جرد ربع سنوي - المستودع الرئيسي" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>المستودع</Label>
                  <Select name="warehouse" required>
                    <SelectTrigger><SelectValue placeholder="اختر المستودع..." /></SelectTrigger>
                    <SelectContent>
                      {allWarehouses.filter(w => w.status === "نشط").map(w => <SelectItem key={w.id} value={w.name}>{w.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>النوع</Label>
                  <Select name="type" defaultValue="دوري">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="دوري">دوري</SelectItem>
                      <SelectItem value="مفاجئ">مفاجئ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label>الأولوية</Label>
                  <Select name="priority" defaultValue="عادي">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="عادي">عادي</SelectItem>
                      <SelectItem value="عاجل">عاجل</SelectItem>
                      <SelectItem value="طارئ">طارئ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label>تاريخ التنفيذ</Label><Input name="scheduledDate" type="date" required defaultValue={now()} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label>المشرف</Label><Input name="supervisor" required /></div>
                <div className="space-y-1"><Label>فريق الجرد</Label><Input name="team" placeholder="أحمد، سعد" /></div>
              </div>
              <div className="space-y-1"><Label>ملاحظات</Label><Textarea name="notes" placeholder="ملاحظات إضافية..." rows={2} /></div>
              <Button type="submit" className="w-full">إنشاء الحملة</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ═══ Counting Dialog ═══ */}
        <Dialog open={!!showCount} onOpenChange={() => setShowCount(null)}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            {showCount && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    تنفيذ الجرد — {showCount.title}
                    <Badge className={priorityColor[showCount.priority]}>{showCount.priority}</Badge>
                  </DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-4 gap-3 text-sm mb-3">
                  <div className="p-2 bg-muted/30 rounded text-center"><span className="text-xs text-muted-foreground block">الأصناف</span><strong>{countItems.length}</strong></div>
                  <div className="p-2 bg-warning/10 rounded text-center"><span className="text-xs text-muted-foreground block">فروقات</span><strong className="text-warning">{countItems.filter(i => i.difference !== 0).length}</strong></div>
                  <div className="p-2 bg-success/10 rounded text-center"><span className="text-xs text-muted-foreground block">مطابق</span><strong className="text-success">{countItems.filter(i => i.difference === 0).length}</strong></div>
                  <div className="p-2 bg-primary/10 rounded text-center">
                    <span className="text-xs text-muted-foreground block">قيمة التسوية</span>
                    <strong>{formatCurrency(countItems.reduce((s, i) => { const it = items.find(inv => inv.id === i.itemId); return s + i.difference * (it?.unitCost || 0) }, 0))}</strong>
                  </div>
                </div>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-right">#</TableHead>
                    <TableHead className="text-right">الصنف</TableHead>
                    <TableHead className="text-right">SKU</TableHead>
                    <TableHead className="text-right">النظامي</TableHead>
                    <TableHead className="text-right w-[100px]">الفعلي</TableHead>
                    <TableHead className="text-right">الفرق</TableHead>
                    <TableHead className="text-right">القيمة</TableHead>
                    <TableHead className="text-right w-[180px]">السبب الجذري</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {countItems.map((item, idx) => {
                      const inv = items.find(i => i.id === item.itemId)
                      const val = item.difference * (inv?.unitCost || 0)
                      return (
                        <TableRow key={item.itemId} className={cn(item.difference !== 0 && "bg-warning/5")}>
                          <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                          <TableCell className="text-sm">{item.itemName}</TableCell>
                          <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                          <TableCell>{item.systemQty}</TableCell>
                          <TableCell><Input type="number" min={0} value={item.actualQty} onChange={e => handleUpdateCount(idx, Number(e.target.value))} className="h-8 w-20" /></TableCell>
                          <TableCell className={cn("font-bold", item.difference < 0 ? "text-destructive" : item.difference > 0 ? "text-success" : "")}>{item.difference > 0 ? `+${item.difference}` : item.difference}</TableCell>
                          <TableCell className={cn("text-xs", val < 0 ? "text-destructive" : val > 0 ? "text-success" : "")}>{formatCurrency(val)}</TableCell>
                          <TableCell>{item.difference !== 0 && <Input placeholder="السبب..." value={item.rootCause || ""} onChange={e => handleUpdateRootCause(idx, e.target.value)} className="h-8 text-xs" />}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                <div className="flex items-center justify-between mt-3 p-3 bg-muted/30 rounded">
                  <p className="text-sm text-muted-foreground">
                    سيتم تعديل أرصدة <strong className="text-foreground">{countItems.filter(i => i.difference !== 0).length}</strong> صنف تلقائياً عند الاعتماد
                  </p>
                  <Button onClick={handleCompleteStocktaking}><CheckCircle className="h-4 w-4 ml-1" />اعتماد وتسوية تلقائية</Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* ═══ Reconciliation Report Dialog ═══ */}
        <Dialog open={!!showReconciliation} onOpenChange={() => setShowReconciliation(null)}>
          <DialogContent className="max-w-4xl max-h-[88vh] overflow-y-auto">
            {showReconciliation && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    تقرير المطابقة والتسوية — {showReconciliation.id}
                  </DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="p-3 bg-muted/30 rounded text-center"><span className="text-xs text-muted-foreground block">إجمالي الأصناف</span><strong>{showReconciliation.items?.length || 0}</strong></div>
                  <div className="p-3 bg-success/10 rounded text-center"><span className="text-xs text-muted-foreground block">مطابق</span><strong className="text-success">{showReconciliation.items?.filter(i => i.difference === 0).length || 0}</strong></div>
                  <div className="p-3 bg-warning/10 rounded text-center"><span className="text-xs text-muted-foreground block">فروقات</span><strong className="text-warning">{showReconciliation.discrepancies}</strong></div>
                  <div className="p-3 bg-primary/10 rounded text-center"><span className="text-xs text-muted-foreground block">الدقة</span><strong className={cn(showReconciliation.accuracyPct != null && (showReconciliation.accuracyPct >= 95 ? "text-success" : "text-warning"))}>{showReconciliation.accuracyPct}%</strong></div>
                </div>
                {showReconciliation.items && showReconciliation.items.length > 0 && (
                  <>
                    <h4 className="font-bold text-sm mt-3">الأصناف ذات الفروقات:</h4>
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="text-right">الصنف</TableHead>
                        <TableHead className="text-right">SKU</TableHead>
                        <TableHead className="text-right">النظامي</TableHead>
                        <TableHead className="text-right">الفعلي</TableHead>
                        <TableHead className="text-right">الفرق</TableHead>
                        <TableHead className="text-right">القيمة</TableHead>
                        <TableHead className="text-right">السبب</TableHead>
                        <TableHead className="text-right">تسوية</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {showReconciliation.items.filter(i => i.difference !== 0).map((item, i) => {
                          const inv = items.find(x => x.id === item.itemId)
                          const val = item.difference * (inv?.unitCost || 0)
                          return (
                            <TableRow key={i} className="bg-warning/5">
                              <TableCell className="font-medium text-sm">{item.itemName}</TableCell>
                              <TableCell className="font-mono text-xs">{item.sku}</TableCell>
                              <TableCell>{item.systemQty}</TableCell>
                              <TableCell className="font-bold">{item.actualQty}</TableCell>
                              <TableCell className={cn("font-bold", item.difference < 0 ? "text-destructive" : "text-success")}>{item.difference > 0 ? "+" : ""}{item.difference}</TableCell>
                              <TableCell className={cn("text-xs", val < 0 ? "text-destructive" : "text-success")}>{formatCurrency(val)}</TableCell>
                              <TableCell className="text-xs">{item.rootCause || "—"}</TableCell>
                              <TableCell>{item.adjusted ? <CheckCircle className="h-4 w-4 text-success" /> : "—"}</TableCell>
                            </TableRow>
                          )
                        })}
                        {showReconciliation.items.filter(i => i.difference !== 0).length === 0 && (
                          <TableRow><TableCell colSpan={8} className="text-center py-4 text-success">✓ جميع الأصناف مطابقة — لا توجد فروقات</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded">
                      <div className="text-sm">
                        <span className="text-muted-foreground">قيمة التسوية الإجمالية:</span> <strong>{formatCurrency(showReconciliation.adjustmentValue)}</strong>
                        <span className="text-muted-foreground mr-4">بواسطة:</span> <strong>{showReconciliation.reconciledBy}</strong>
                        <span className="text-muted-foreground mr-4">التاريخ:</span> <strong>{showReconciliation.reconciledDate}</strong>
                      </div>
                      <PrintShareButtons title={`تقرير مطابقة: ${showReconciliation.title}`} formCode={`REC-${showReconciliation.id}`} getPrintContent={() => getReconciliationPrintContent(showReconciliation)} />
                    </div>
                  </>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* ═══ Logs Dialog ═══ */}
        <Dialog open={!!showLogs} onOpenChange={() => setShowLogs(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            {showLogs && (
              <>
                <DialogHeader><DialogTitle className="flex items-center gap-2"><History className="h-5 w-5" />سجل عمليات — {showLogs.id}</DialogTitle></DialogHeader>
                <div className="space-y-2">
                  {showLogs.logs.map(log => (
                    <div key={log.id} className="flex items-start gap-3 p-3 rounded border border-muted/50">
                      <div className="w-2.5 h-2.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="outline" className="text-[10px]">{log.action}</Badge>
                          <span className="text-xs text-muted-foreground">{log.user}</span>
                        </div>
                        <p className="text-sm mt-1">{log.details}</p>
                        {log.balanceBefore != null && (
                          <p className="text-xs text-muted-foreground mt-1">الرصيد: <span className="font-medium">{log.balanceBefore}</span> → <span className="font-medium">{log.balanceAfter}</span></p>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">{log.date}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* AI Panel */}
        <PageAIAnalysisPanel title="تحليلات الجرد الذكية" actions={aiActions} buildContext={buildContext} />
      </motion.div>
    </Layout>
  )
}
