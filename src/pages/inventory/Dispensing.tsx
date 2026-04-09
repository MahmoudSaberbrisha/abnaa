import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import {
  Plus, Search, ArrowUp, ArrowDown, RotateCcw, AlertTriangle, CheckCircle, XCircle,
  Download, Printer, Calendar, Eye, Brain, Package, ClipboardList, FileText,
  Clock, ShieldCheck, History, Trash2, Copy, Edit, UserCheck, Ban, TrendingDown
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import {
  type DispensingRequest, type ReturnRequest, formatCurrency
} from "@/utils/inventoryHelpers"
import { useInventoryItems, useDispensingRequests, useReturnRequests, useStockMovements } from "@/hooks/useInventoryData"
import { useReorderAlerts } from "@/hooks/useReorderAlerts"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }
const itemVariants = { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

// ─── Approval Workflow Types ───
interface ApprovalStep {
  role: string
  name: string
  status: "pending" | "approved" | "rejected"
  date?: string
  notes?: string
}

interface OperationLog {
  id: string
  refId: string
  action: string
  performedBy: string
  date: string
  details: string
  balanceBefore?: number
  balanceAfter?: number
}

// ─── Extended types with workflow ───
interface ExtDispensingRequest extends DispensingRequest {
  approvalSteps: ApprovalStep[]
  operationLogs: OperationLog[]
  priority: "عادي" | "عاجل" | "طارئ"
}

interface ExtReturnRequest extends ReturnRequest {
  approvalSteps: ApprovalStep[]
  operationLogs: OperationLog[]
  inspectionNotes?: string
}

// ─── Enrichment functions ───
const enrichDispensing = (d: DispensingRequest): ExtDispensingRequest => ({
  ...d,
  priority: d.notes?.includes("عاجل") ? "عاجل" as const : "عادي" as const,
  approvalSteps: d.status === "مصروف" ? [
    { role: "مدير القسم", name: "أحمد المدير", status: "approved" as const, date: d.date.split("T")[0], notes: "موافق" },
    { role: "مسؤول المستودع", name: d.approvedBy || "مسؤول المستودع", status: "approved" as const, date: d.date.split("T")[0] },
  ] : d.status === "مرفوض" ? [
    { role: "مدير القسم", name: "أحمد المدير", status: "approved" as const, date: d.date.split("T")[0] },
    { role: "مسؤول المستودع", name: "مسؤول المستودع", status: "rejected" as const, date: d.date.split("T")[0], notes: d.notes || "الكمية غير متوفرة" },
  ] : [
    { role: "مدير القسم", name: "", status: "pending" as const },
    { role: "مسؤول المستودع", name: "", status: "pending" as const },
  ],
  operationLogs: d.status === "مصروف" ? [
    { id: `LOG-${d.id}-1`, refId: d.id, action: "إنشاء أمر صرف", performedBy: d.requester, date: d.date, details: `إنشاء أمر صرف ${d.quantity} ${d.itemName}` },
    { id: `LOG-${d.id}-2`, refId: d.id, action: "اعتماد مدير القسم", performedBy: "أحمد المدير", date: d.date, details: "تمت الموافقة" },
    { id: `LOG-${d.id}-3`, refId: d.id, action: "صرف من المستودع", performedBy: d.approvedBy || "مسؤول المستودع", date: d.date, details: `صرف ${d.quantity} وحدة`, balanceBefore: 270, balanceAfter: 250 },
  ] : [
    { id: `LOG-${d.id}-1`, refId: d.id, action: "إنشاء أمر صرف", performedBy: d.requester, date: d.date, details: `إنشاء أمر صرف ${d.quantity} ${d.itemName}` },
  ],
})

const enrichReturn = (r: ReturnRequest): ExtReturnRequest => ({
  ...r,
  approvalSteps: r.status === "مقبول" ? [
    { role: "مسؤول المستودع", name: "عبدالرحمن الزهراني", status: "approved" as const, date: r.date },
    { role: "مراقب الجودة", name: "سعد الجودة", status: "approved" as const, date: r.date, notes: "الحالة المادية سليمة" },
  ] : [
    { role: "مسؤول المستودع", name: "", status: "pending" as const },
    { role: "مراقب الجودة", name: "", status: "pending" as const },
  ],
  operationLogs: [
    { id: `LOG-${r.id}-1`, refId: r.id, action: "تقديم طلب إرجاع", performedBy: r.returnedBy, date: r.date, details: `إرجاع ${r.quantity} ${r.itemName} - ${r.reason}` },
  ],
})

const aiActions: AIQuickAction[] = [
  { id: "consumption", label: "تحليل أنماط الاستهلاك", icon: TrendingDown, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل أنماط الاستهلاك حسب الأقسام والأصناف واقترح تحسينات لتقليل الهدر وتحسين كفاءة الصرف" },
  { id: "returns", label: "تحليل الإرجاعات", icon: RotateCcw, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل أسباب الإرجاعات المتكررة وقدم توصيات لتحسين عمليات الصرف وتقليل الإرجاعات" },
  { id: "forecast", label: "توقعات الصرف", icon: Package, color: "text-success", bgColor: "bg-success/10", prompt: "توقع احتياجات الصرف القادمة بناءً على الأنماط التاريخية" },
  { id: "approval", label: "تحليل مسارات الاعتماد", icon: ShieldCheck, color: "text-accent-foreground", bgColor: "bg-accent/50", prompt: "حلل كفاءة مسارات الاعتماد وحدد الاختناقات والتأخيرات واقترح تحسينات" },
  { id: "anomaly", label: "كشف الانحرافات", icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "اكتشف أنماط الصرف غير الطبيعية والانحرافات عن المعدل الطبيعي لكل قسم" },
]

const getDispStatusColor = (s: string) => {
  const m: Record<string, string> = { "مصروف": "bg-success/15 text-success border-success/30", "مرفوض": "bg-destructive/15 text-destructive border-destructive/30", "معتمد": "bg-primary/15 text-primary border-primary/30", "بانتظار": "bg-warning/15 text-warning border-warning/30", "مسودة": "bg-muted text-muted-foreground" }
  return m[s] || "bg-muted text-muted-foreground"
}
const getRetStatusColor = (s: string) => {
  const m: Record<string, string> = { "مقبول": "bg-success/15 text-success border-success/30", "مرفوض": "bg-destructive/15 text-destructive border-destructive/30", "بانتظار": "bg-warning/15 text-warning border-warning/30" }
  return m[s] || "bg-muted text-muted-foreground"
}
const getPriorityColor = (p: string) => {
  const m: Record<string, string> = { "عادي": "bg-muted text-muted-foreground", "عاجل": "bg-warning/15 text-warning border-warning/30", "طارئ": "bg-destructive/15 text-destructive border-destructive/30" }
  return m[p] || "bg-muted text-muted-foreground"
}

export default function Dispensing() {
  const { items, loading: itemsLoading, updateItem, fetchItems } = useInventoryItems()
  const { requests: rawDispensing, addRequest: addDispRequest, updateRequestStatus } = useDispensingRequests()
  const { returns: rawReturns, addReturn: addRetRequest, updateReturnStatus } = useReturnRequests()
  const { addMovement } = useStockMovements()
  const { checkReorderPoint } = useReorderAlerts()
  const dispensingEnriched = useMemo(() => rawDispensing.map(enrichDispensing), [rawDispensing])
  const returnsEnriched = useMemo(() => rawReturns.map(enrichReturn), [rawReturns])
  const [dispensingReqs, setDispensingReqs] = useState<ExtDispensingRequest[]>([])
  const [returnReqs, setReturnReqs] = useState<ExtReturnRequest[]>([])
  
  // Sync from hooks
  useMemo(() => { if (dispensingEnriched.length > 0 && dispensingReqs.length === 0) setDispensingReqs(dispensingEnriched) }, [dispensingEnriched])
  useMemo(() => { if (returnsEnriched.length > 0 && returnReqs.length === 0) setReturnReqs(returnsEnriched) }, [returnsEnriched])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterDept, setFilterDept] = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [showNewDispense, setShowNewDispense] = useState(false)
  const [showNewReturn, setShowNewReturn] = useState(false)
  const [selectedDisp, setSelectedDisp] = useState<ExtDispensingRequest | null>(null)
  const [selectedRet, setSelectedRet] = useState<ExtReturnRequest | null>(null)
  const [detailTab, setDetailTab] = useState("info")
  const [tab, setTab] = useState("dispensing")
  const [selectedRows, setSelectedRows] = useState<string[]>([])
  const [showLogs, setShowLogs] = useState(false)
  const [editDisp, setEditDisp] = useState<ExtDispensingRequest | null>(null)
  // New dispense form states
  const [newDispItemId, setNewDispItemId] = useState("")
  const [newDispQty, setNewDispQty] = useState("")

  const departments = [...new Set([...dispensingReqs.map(d => d.department), ...returnReqs.map(r => r.department)])]

  const filteredDispensing = useMemo(() => dispensingReqs.filter(d => {
    const matchSearch = d.itemName.includes(search) || d.id.includes(search) || d.department.includes(search) || d.requester.includes(search)
    const matchStatus = filterStatus === "all" || d.status === filterStatus
    const matchDept = filterDept === "all" || d.department === filterDept
    const matchPriority = filterPriority === "all" || d.priority === filterPriority
    const matchDateFrom = !dateFrom || d.date.split("T")[0] >= dateFrom
    const matchDateTo = !dateTo || d.date.split("T")[0] <= dateTo
    return matchSearch && matchStatus && matchDept && matchPriority && matchDateFrom && matchDateTo
  }), [dispensingReqs, search, filterStatus, filterDept, filterPriority, dateFrom, dateTo])

  const filteredReturns = useMemo(() => returnReqs.filter(r => {
    const matchSearch = r.itemName.includes(search) || r.id.includes(search) || r.department.includes(search)
    const matchStatus = filterStatus === "all" || r.status === filterStatus
    const matchDept = filterDept === "all" || r.department === filterDept
    const matchDateFrom = !dateFrom || r.date.split("T")[0] >= dateFrom
    const matchDateTo = !dateTo || r.date.split("T")[0] <= dateTo
    return matchSearch && matchStatus && matchDept && matchDateFrom && matchDateTo
  }), [returnReqs, search, filterStatus, filterDept, dateFrom, dateTo])

  const stats = useMemo(() => {
    const dispensed = dispensingReqs.filter(d => d.status === "مصروف").length
    const pending = dispensingReqs.filter(d => d.status === "بانتظار").length
    const returned = returnReqs.filter(r => r.status === "مقبول").length
    const rejected = dispensingReqs.filter(d => d.status === "مرفوض").length
    const urgent = dispensingReqs.filter(d => d.priority !== "عادي" && d.status === "بانتظار").length
    const totalDispValue = dispensingReqs.filter(d => d.status === "مصروف").reduce((s, d) => { const it = items.find(i => i.id === d.itemId); return s + d.quantity * (it?.unitCost || 0) }, 0)
    const totalRetValue = returnReqs.filter(r => r.status === "مقبول").reduce((s, r) => { const it = items.find(i => i.id === r.itemId); return s + r.quantity * (it?.unitCost || 0) }, 0)
    const pendingRetCount = returnReqs.filter(r => r.status === "بانتظار").length
    return { dispensed, pending, returned, rejected, urgent, totalDispValue, totalRetValue, pendingRetCount }
  }, [dispensingReqs, returnReqs, items])

  const allLogs = useMemo(() => {
    const dLogs = dispensingReqs.flatMap(d => d.operationLogs)
    const rLogs = returnReqs.flatMap(r => r.operationLogs)
    return [...dLogs, ...rLogs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [dispensingReqs, returnReqs])

  // ─── Real-time balance info for new dispense form ───
  const selectedItemForDispense = useMemo(() => items.find(i => i.id === newDispItemId), [items, newDispItemId])
  const qtyNum = Number(newDispQty) || 0
  const balanceAfterDispense = selectedItemForDispense ? selectedItemForDispense.currentStock - qtyNum : 0
  const isOverstock = selectedItemForDispense ? qtyNum > selectedItemForDispense.currentStock : false
  const isNearROP = selectedItemForDispense ? balanceAfterDispense <= selectedItemForDispense.reorderPoint && balanceAfterDispense > 0 : false

  // ─── CRUD ───
  const handleNewDispense = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const itemId = newDispItemId
    const item = items.find(i => i.id === itemId)
    if (!item) { toast.error("يرجى اختيار صنف"); return }
    const qty = qtyNum
    if (qty <= 0) { toast.error("الكمية يجب أن تكون أكبر من صفر"); return }
    if (qty > item.currentStock) { toast.error(`الكمية المطلوبة (${qty}) تتجاوز المتاح (${item.currentStock})`); return }
    const priority = (fd.get("priority") as string) || "عادي"
    // Save to DB
    const warehouseId = item.warehouseId || undefined
    await addDispRequest({
      itemId, itemName: item.name, quantity: qty,
      department: fd.get("department") as string,
      requester: fd.get("requester") as string,
      status: "بانتظار", date: new Date().toISOString(),
      warehouse: item.warehouse, notes: fd.get("notes") as string,
    }, warehouseId)
    setShowNewDispense(false)
    setNewDispItemId("")
    setNewDispQty("")
    toast.success(`تم إنشاء أمر الصرف وإرساله للاعتماد`)
  }

  const handleApproveStep = async (req: ExtDispensingRequest, stepIdx: number) => {
    const item = items.find(i => i.id === req.itemId)
    if (!item) return
    const updated = { ...req, approvalSteps: req.approvalSteps.map((s, i) => i === stepIdx ? { ...s, status: "approved" as const, name: s.role === "مدير القسم" ? "أحمد المدير" : "مسؤول المستودع", date: new Date().toISOString().split("T")[0] } : s) }
    const log: OperationLog = { id: `LOG-${Date.now()}`, refId: req.id, action: `اعتماد ${req.approvalSteps[stepIdx].role}`, performedBy: req.approvalSteps[stepIdx].role, date: new Date().toISOString(), details: `تمت الموافقة على أمر الصرف` }
    updated.operationLogs = [...updated.operationLogs, log]
    const allApproved = updated.approvalSteps.every(s => s.status === "approved")
    if (allApproved) {
      if (item.currentStock < req.quantity) { toast.error("الرصيد غير كافٍ للصرف"); return }
      updated.status = "مصروف" as any
      updated.approvedBy = "مسؤول المستودع"
      const newBalance = item.currentStock - req.quantity
      const dispLog: OperationLog = { id: `LOG-${Date.now() + 1}`, refId: req.id, action: "صرف من المستودع", performedBy: "مسؤول المستودع", date: new Date().toISOString(), details: `صرف ${req.quantity} وحدة`, balanceBefore: item.currentStock, balanceAfter: newBalance }
      updated.operationLogs = [...updated.operationLogs, dispLog]
      // Update stock in DB
      await updateItem(item.id, {
        currentStock: newBalance,
        lastDispensed: new Date().toISOString().split("T")[0],
        status: newBalance <= 0 ? "نفد" : newBalance <= item.reorderPoint ? "منخفض" : "متوفر",
      })
      // Record stock movement
      await addMovement({
        type: "صرف", itemId: item.id, itemName: item.name, quantity: req.quantity,
        performedBy: "مسؤول المستودع", date: new Date().toISOString(),
        department: req.department, reference: req.id,
        balanceBefore: item.currentStock, balanceAfter: newBalance,
      }, item.warehouseId || undefined)
      // Update request status in DB
      await updateRequestStatus(req.id, "مصروف", "مسؤول المستودع")
      await fetchItems()
      toast.success(`تم صرف ${req.quantity} من ${req.itemName} بنجاح`)
      // Check reorder point
      checkReorderPoint(item, newBalance)
    } else {
      toast.success(`تم اعتماد المرحلة: ${req.approvalSteps[stepIdx].role}`)
    }
    setDispensingReqs(prev => prev.map(d => d.id === req.id ? updated : d))
    if (selectedDisp?.id === req.id) setSelectedDisp(updated)
  }

  const handleRejectStep = (req: ExtDispensingRequest, stepIdx: number) => {
    const updated = {
      ...req,
      status: "مرفوض" as any,
      approvalSteps: req.approvalSteps.map((s, i) => i === stepIdx ? { ...s, status: "rejected" as const, name: s.role, date: new Date().toISOString().split("T")[0], notes: "مرفوض" } : s),
      operationLogs: [...req.operationLogs, { id: `LOG-${Date.now()}`, refId: req.id, action: `رفض ${req.approvalSteps[stepIdx].role}`, performedBy: req.approvalSteps[stepIdx].role, date: new Date().toISOString(), details: "تم رفض أمر الصرف" }],
    }
    setDispensingReqs(prev => prev.map(d => d.id === req.id ? updated : d))
    if (selectedDisp?.id === req.id) setSelectedDisp(updated as ExtDispensingRequest)
    toast.error(`تم رفض أمر الصرف ${req.id}`)
  }

  const handleDeleteDispense = (id: string) => {
    setDispensingReqs(prev => prev.filter(d => d.id !== id))
    toast.success("تم حذف أمر الصرف")
  }

  const handleDuplicateDispense = (d: ExtDispensingRequest) => {
    const dup: ExtDispensingRequest = {
      ...d,
      id: `DSP-${String(dispensingReqs.length + 1).padStart(3, "0")}`,
      status: "بانتظار",
      approvedBy: undefined,
      date: new Date().toISOString(),
      priority: "عادي",
      approvalSteps: [
        { role: "مدير القسم", name: "", status: "pending" },
        { role: "مسؤول المستودع", name: "", status: "pending" },
      ],
      operationLogs: [{ id: `LOG-${Date.now()}`, refId: "", action: "نسخ أمر صرف", performedBy: "النظام", date: new Date().toISOString(), details: `نسخ من ${d.id}` }],
    }
    dup.operationLogs[0].refId = dup.id
    setDispensingReqs(prev => [dup, ...prev])
    toast.success(`تم نسخ أمر الصرف كـ ${dup.id}`)
  }

  const handleNewReturn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const itemId = fd.get("itemId") as string
    const item = items.find(i => i.id === itemId)
    if (!item) return
    // Save to DB
    await addRetRequest({
      itemId, itemName: item.name, quantity: Number(fd.get("quantity")),
      department: fd.get("department") as string,
      returnedBy: fd.get("returnedBy") as string,
      reason: fd.get("reason") as string,
      condition: fd.get("condition") as "سليم" | "تالف",
      date: new Date().toISOString().split("T")[0],
      warehouse: item.warehouse, status: "بانتظار",
    }, item.warehouseId || undefined)
    setShowNewReturn(false)
    toast.success(`تم تقديم طلب الإرجاع`)
  }

  const handleApproveReturn = async (ret: ExtReturnRequest, stepIdx: number) => {
    const updated = { ...ret, approvalSteps: ret.approvalSteps.map((s, i) => i === stepIdx ? { ...s, status: "approved" as const, name: s.role, date: new Date().toISOString().split("T")[0] } : s) }
    const log: OperationLog = { id: `LOG-${Date.now()}`, refId: ret.id, action: `اعتماد ${ret.approvalSteps[stepIdx].role}`, performedBy: ret.approvalSteps[stepIdx].role, date: new Date().toISOString(), details: "تمت الموافقة" }
    updated.operationLogs = [...updated.operationLogs, log]
    const allApproved = updated.approvalSteps.every(s => s.status === "approved")
    if (allApproved) {
      updated.status = "مقبول" as any
      const item = items.find(i => i.id === ret.itemId)
      if (ret.condition === "سليم" && item) {
        const newBalance = item.currentStock + ret.quantity
        updated.operationLogs = [...updated.operationLogs, { id: `LOG-${Date.now() + 1}`, refId: ret.id, action: "تحديث المخزون", performedBy: "النظام", date: new Date().toISOString(), details: `إضافة ${ret.quantity} وحدة للمخزون (حالة سليمة)`, balanceBefore: item.currentStock, balanceAfter: newBalance }]
        // Update stock in DB
        await updateItem(item.id, {
          currentStock: newBalance,
          status: newBalance >= item.maxLevel ? "فائض" : newBalance <= item.reorderPoint ? "منخفض" : "متوفر",
        })
        // Record stock movement
        await addMovement({
          type: "إرجاع", itemId: item.id, itemName: item.name, quantity: ret.quantity,
          performedBy: "النظام", date: new Date().toISOString(),
          department: ret.department, reference: ret.id,
          balanceBefore: item.currentStock, balanceAfter: newBalance,
        }, undefined, item.warehouseId || undefined)
        await fetchItems()
      }
      // Update return status in DB
      await updateReturnStatus(ret.id, "مقبول")
      toast.success(`تم قبول الإرجاع ${ret.id}${ret.condition === "سليم" ? " وتحديث المخزون" : " (تالف - لم يُحدث المخزون)"}`)
    } else {
      toast.success(`تم اعتماد المرحلة: ${ret.approvalSteps[stepIdx].role}`)
    }
    setReturnReqs(prev => prev.map(r => r.id === ret.id ? updated : r))
    if (selectedRet?.id === ret.id) setSelectedRet(updated)
  }

  const handleRejectReturn = (ret: ExtReturnRequest, stepIdx: number) => {
    const updated = {
      ...ret,
      status: "مرفوض" as any,
      approvalSteps: ret.approvalSteps.map((s, i) => i === stepIdx ? { ...s, status: "rejected" as const, name: s.role, date: new Date().toISOString().split("T")[0] } : s),
      operationLogs: [...ret.operationLogs, { id: `LOG-${Date.now()}`, refId: ret.id, action: `رفض ${ret.approvalSteps[stepIdx].role}`, performedBy: ret.approvalSteps[stepIdx].role, date: new Date().toISOString(), details: "تم رفض طلب الإرجاع" }],
    }
    setReturnReqs(prev => prev.map(r => r.id === ret.id ? updated : r))
    if (selectedRet?.id === ret.id) setSelectedRet(updated as ExtReturnRequest)
    toast.error(`تم رفض الإرجاع ${ret.id}`)
  }

  // ─── Bulk & Export ───
  const toggleRow = (id: string) => setSelectedRows(prev => prev.includes(id) ? prev.filter(r => r !== id) : [...prev, id])
  const toggleAllRows = () => {
    const current = tab === "dispensing" ? filteredDispensing.map(d => d.id) : filteredReturns.map(r => r.id)
    setSelectedRows(prev => prev.length === current.length ? [] : current)
  }
  const handleBulkDelete = () => {
    if (tab === "dispensing") {
      setDispensingReqs(prev => prev.filter(d => !selectedRows.includes(d.id)))
    } else {
      setReturnReqs(prev => prev.filter(r => !selectedRows.includes(r.id)))
    }
    toast.success(`تم حذف ${selectedRows.length} سجل`)
    setSelectedRows([])
  }

  const handleExportCSV = () => {
    const bom = "\uFEFF"
    if (tab === "dispensing") {
      const h = "الرقم,الصنف,الكمية,القسم,الطالب,المعتمد,الأولوية,الحالة,التاريخ\n"
      const rows = filteredDispensing.map(d => `${d.id},${d.itemName},${d.quantity},${d.department},${d.requester},${d.approvedBy || "—"},${d.priority},${d.status},${d.date.split("T")[0]}`).join("\n")
      const blob = new Blob([bom + h + rows], { type: "text/csv;charset=utf-8;" })
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "dispensing_requests.csv"; a.click()
    } else {
      const h = "الرقم,الصنف,الكمية,القسم,المرجع,السبب,الحالة المادية,حالة الطلب,التاريخ\n"
      const rows = filteredReturns.map(r => `${r.id},${r.itemName},${r.quantity},${r.department},${r.returnedBy},${r.reason},${r.condition},${r.status},${r.date}`).join("\n")
      const blob = new Blob([bom + h + rows], { type: "text/csv;charset=utf-8;" })
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "returns.csv"; a.click()
    }
    toast.success("تم تصدير CSV")
  }

  // ─── Print ───
  const handlePrintRegistry = () => {
    const title = tab === "dispensing" ? "سجل أوامر الصرف" : "سجل الإرجاعات"
    const data = tab === "dispensing" ? filteredDispensing : filteredReturns
    const headers = tab === "dispensing"
      ? "<th>الرقم</th><th>الصنف</th><th>الكمية</th><th>القسم</th><th>الطالب</th><th>الأولوية</th><th>الحالة</th><th>التاريخ</th>"
      : "<th>الرقم</th><th>الصنف</th><th>الكمية</th><th>القسم</th><th>السبب</th><th>المادية</th><th>الحالة</th><th>التاريخ</th>"
    const rows = tab === "dispensing"
      ? (data as ExtDispensingRequest[]).map(d => `<tr><td>${d.id}</td><td>${d.itemName}</td><td>${d.quantity}</td><td>${d.department}</td><td>${d.requester}</td><td>${d.priority}</td><td>${d.status}</td><td>${d.date.split("T")[0]}</td></tr>`).join("")
      : (data as ExtReturnRequest[]).map(r => `<tr><td>${r.id}</td><td>${r.itemName}</td><td>${r.quantity}</td><td>${r.department}</td><td>${r.reason}</td><td>${r.condition}</td><td>${r.status}</td><td>${r.date}</td></tr>`).join("")
    const html = `<html dir="rtl"><head><title>${title}</title><style>@page{size:A4;margin:15mm}body{font-family:'Segoe UI',Tahoma,sans-serif;padding:0;margin:0;font-size:11px;color:#1a1a1a}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #ccc;padding:5px 8px;text-align:right}th{background:#f0f4f8;font-weight:600;font-size:10px}.header{text-align:center;border-bottom:2px solid #2563eb;padding-bottom:12px;margin-bottom:10px}.header h2{margin:4px 0;color:#1e40af;font-size:16px}.meta{display:flex;justify-content:space-between;font-size:10px;color:#666;margin-bottom:8px}.footer{text-align:center;margin-top:20px;font-size:9px;color:#999;border-top:1px solid #eee;padding-top:8px}.sig{display:flex;justify-content:space-around;margin-top:30px;font-size:10px}.sig div{text-align:center;min-width:120px}.sig div span{display:block;border-top:1px solid #333;margin-top:40px;padding-top:4px}</style></head><body><div class="header"><h2>جمعية أبناء</h2><h3>${title}</h3></div><div class="meta"><span>عدد السجلات: ${data.length}</span><span>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</span></div><table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table><div class="sig"><div>المعد<span>التوقيع</span></div><div>المراجع<span>التوقيع</span></div><div>المعتمد<span>التوقيع</span></div></div><div class="footer">هذا المستند صادر من نظام إدارة المخزون - جمعية أبناء</div></body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const handlePrintSlip = (type: "dispense" | "return", data: ExtDispensingRequest | ExtReturnRequest) => {
    const item = items.find(i => i.id === data.itemId)
    const isDispense = type === "dispense"
    const d = data as ExtDispensingRequest
    const r = data as ExtReturnRequest
    const title = isDispense ? "إذن صرف مواد" : "إشعار إرجاع مواد"
    const approvalRows = data.approvalSteps.map(s => `<tr><td>${s.role}</td><td>${s.name || "—"}</td><td style="color:${s.status === "approved" ? "#16a34a" : s.status === "rejected" ? "#dc2626" : "#ca8a04"}">${s.status === "approved" ? "✓ معتمد" : s.status === "rejected" ? "✗ مرفوض" : "⏳ بانتظار"}</td><td>${s.date || "—"}</td><td></td></tr>`).join("")
    const html = `<html dir="rtl"><head><title>${title} - ${data.id}</title><style>@page{size:A4;margin:15mm}body{font-family:'Segoe UI',Tahoma,sans-serif;padding:0;margin:0;font-size:11.5px;color:#1a1a1a}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:5px 8px;text-align:right}th{background:#f0f4f8;font-weight:600;font-size:10.5px}.header{text-align:center;border-bottom:2px solid #2563eb;padding-bottom:10px;margin-bottom:12px}.header h2{margin:4px 0;color:#1e40af;font-size:15px}.header h3{margin:2px 0;font-size:13px}.ref{display:flex;justify-content:space-between;background:#f8fafc;padding:8px 12px;border-radius:6px;margin-bottom:10px;font-size:11px}.section{margin:12px 0 6px;font-weight:700;font-size:12px;color:#1e40af;border-bottom:1px solid #e2e8f0;padding-bottom:3px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px}.grid div{padding:4px 0}.grid .label{color:#666;font-size:10px}.grid .val{font-weight:600}.footer{text-align:center;margin-top:20px;font-size:9px;color:#999;border-top:1px solid #eee;padding-top:6px}.alert{background:#fef3c7;border:1px solid #f59e0b;border-radius:4px;padding:6px 10px;margin:8px 0;font-size:10px;color:#92400e}</style></head><body>
    <div class="header"><h2>جمعية أبناء</h2><h3>${title}</h3></div>
    <div class="ref"><span>رقم الإذن: <strong>${data.id}</strong></span><span>التاريخ: ${data.date.split("T")[0]}</span>${isDispense ? `<span>الأولوية: <strong>${d.priority}</strong></span>` : ""}<span>الحالة: <strong>${data.status}</strong></span></div>
    <div class="section">بيانات ${isDispense ? "الصرف" : "الإرجاع"}</div>
    <div class="grid">
      <div><span class="label">الصنف:</span> <span class="val">${data.itemName}</span></div>
      <div><span class="label">الكمية:</span> <span class="val">${data.quantity} ${item?.unit || ""}</span></div>
      <div><span class="label">المستودع:</span> <span class="val">${data.warehouse}</span></div>
      <div><span class="label">القسم:</span> <span class="val">${data.department}</span></div>
      ${isDispense ? `<div><span class="label">الطالب:</span> <span class="val">${d.requester}</span></div>` : `<div><span class="label">المرجع:</span> <span class="val">${r.returnedBy}</span></div>`}
      ${!isDispense ? `<div><span class="label">سبب الإرجاع:</span> <span class="val">${r.reason}</span></div><div><span class="label">الحالة المادية:</span> <span class="val">${r.condition}</span></div>` : ""}
      ${item ? `<div><span class="label">سعر الوحدة:</span> <span class="val">${formatCurrency(item.unitCost)}</span></div><div><span class="label">القيمة الإجمالية:</span> <span class="val">${formatCurrency(data.quantity * item.unitCost)}</span></div>` : ""}
    </div>
    ${item ? `<div class="alert">الرصيد الحالي: <strong>${item.currentStock} ${item.unit}</strong> | نقطة إعادة الطلب: <strong>${item.reorderPoint}</strong> | الحد الأدنى: <strong>${item.minLevel}</strong></div>` : ""}
    ${(data as any).notes || (data as ExtReturnRequest).inspectionNotes ? `<div style="margin:8px 0"><span class="label">ملاحظات:</span> ${(data as any).notes || (data as ExtReturnRequest).inspectionNotes}</div>` : ""}
    <div class="section">مسار الاعتماد</div>
    <table><thead><tr><th>المرحلة</th><th>المسؤول</th><th>القرار</th><th>التاريخ</th><th>التوقيع</th></tr></thead><tbody>${approvalRows}</tbody></table>
    <div class="footer">هذا المستند صادر من نظام إدارة المخزون - جمعية أبناء | طُبع بتاريخ ${new Date().toLocaleDateString("ar-SA")}</div>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const clearFilters = () => { setSearch(""); setFilterStatus("all"); setFilterDept("all"); setFilterPriority("all"); setDateFrom(""); setDateTo("") }
  const hasFilters = search || filterStatus !== "all" || filterDept !== "all" || filterPriority !== "all" || dateFrom || dateTo

  const buildContext = useCallback(() => {
    const deptBreakdown = departments.map(dept => {
      const dCount = dispensingReqs.filter(d => d.department === dept && d.status === "مصروف").length
      const rCount = returnReqs.filter(r => r.department === dept && r.status === "مقبول").length
      return `${dept}: صرف=${dCount}, إرجاع=${rCount}`
    }).join(" | ")
    return `أوامر الصرف: ${dispensingReqs.length} (مصروف: ${stats.dispensed}, بانتظار: ${stats.pending}, عاجل: ${stats.urgent})\nالإرجاعات: ${returnReqs.length} (مقبول: ${stats.returned}, بانتظار: ${stats.pendingRetCount})\nقيمة المصروفات: ${formatCurrency(stats.totalDispValue)} | قيمة الإرجاعات: ${formatCurrency(stats.totalRetValue)}\nتوزيع الأقسام: ${deptBreakdown}\nالتفاصيل:\n${dispensingReqs.map(d => `${d.id}: ${d.itemName}×${d.quantity} → ${d.department} [${d.status}] أولوية:${d.priority}`).join("\n")}\nإرجاعات:\n${returnReqs.map(r => `${r.id}: ${r.itemName}×${r.quantity} من ${r.department} [${r.status}] حالة:${r.condition}`).join("\n")}`
  }, [dispensingReqs, returnReqs, stats, departments])

  // ─── Approval Workflow Component ───
  const ApprovalTimeline = ({ steps, onApprove, onReject }: { steps: ApprovalStep[], onApprove?: (idx: number) => void, onReject?: (idx: number) => void }) => {
    const currentStep = steps.findIndex(s => s.status === "pending")
    return (
      <div className="space-y-3">
        {steps.map((step, idx) => {
          const isActive = idx === currentStep
          const isDone = step.status === "approved"
          const isRejected = step.status === "rejected"
          return (
            <div key={idx} className={cn("flex items-start gap-3 p-3 rounded-lg border transition-all", isDone && "bg-success/5 border-success/30", isRejected && "bg-destructive/5 border-destructive/30", isActive && "bg-warning/5 border-warning/30 ring-1 ring-warning/40", !isDone && !isRejected && !isActive && "bg-muted/30 border-border/50 opacity-60")}>
              <div className={cn("w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold", isDone && "bg-success text-success-foreground", isRejected && "bg-destructive text-destructive-foreground", isActive && "bg-warning text-warning-foreground animate-pulse", !isDone && !isRejected && !isActive && "bg-muted text-muted-foreground")}>
                {isDone ? <CheckCircle className="h-4 w-4" /> : isRejected ? <XCircle className="h-4 w-4" /> : idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm">{step.role}</span>
                  {isDone && <Badge className="bg-success/15 text-success text-[10px] h-5">معتمد</Badge>}
                  {isRejected && <Badge className="bg-destructive/15 text-destructive text-[10px] h-5">مرفوض</Badge>}
                  {isActive && <Badge className="bg-warning/15 text-warning text-[10px] h-5">بانتظار</Badge>}
                </div>
                {step.name && <p className="text-xs text-muted-foreground mt-0.5">{step.name} {step.date && `• ${step.date}`}</p>}
                {step.notes && <p className="text-xs mt-1 text-muted-foreground italic">{step.notes}</p>}
                {isActive && onApprove && onReject && (
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" className="h-7 text-xs" onClick={() => onApprove(idx)}><CheckCircle className="h-3 w-3 ml-1" />اعتماد</Button>
                    <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => onReject(idx)}><XCircle className="h-3 w-3 ml-1" />رفض</Button>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <Layout title="الصرف والإرجاع" subtitle="مسارات اعتماد متدرجة • تحقق لحظي من الأرصدة • سجل عمليات مفصل">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>

        {/* ─── KPI Cards ─── */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="تم صرفها" value={stats.dispensed} icon={CheckCircle} variant="green" />
          <StatCard title="بانتظار الاعتماد" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="طلبات عاجلة" value={stats.urgent} icon={AlertTriangle} variant="peach" />
          <StatCard title="مرفوضة" value={stats.rejected} icon={XCircle} variant="peach" />
          <StatCard title="إرجاعات مقبولة" value={stats.returned} icon={RotateCcw} variant="green" />
          <StatCard title="إرجاعات معلقة" value={stats.pendingRetCount} icon={Clock} variant="yellow" />
          <StatCard title="قيمة المصروفات" value={formatCurrency(stats.totalDispValue)} icon={ArrowDown} variant="blue" />
          <StatCard title="قيمة الإرجاعات" value={formatCurrency(stats.totalRetValue)} icon={ArrowUp} variant="green" />
        </motion.div>

        {/* ─── Filters ─── */}
        <motion.div variants={itemVariants} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالصنف أو الرقم أو القسم أو الطالب..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[130px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الحالات</SelectItem>
                {tab === "dispensing" ? <>
                  <SelectItem value="بانتظار">بانتظار</SelectItem>
                  <SelectItem value="مصروف">مصروف</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </> : <>
                  <SelectItem value="بانتظار">بانتظار</SelectItem>
                  <SelectItem value="مقبول">مقبول</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </>}
              </SelectContent>
            </Select>
            <Select value={filterDept} onValueChange={setFilterDept}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="القسم" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأقسام</SelectItem>
                {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            {tab === "dispensing" && (
              <Select value={filterPriority} onValueChange={setFilterPriority}>
                <SelectTrigger className="w-[120px]"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأولويات</SelectItem>
                  <SelectItem value="عادي">عادي</SelectItem>
                  <SelectItem value="عاجل">عاجل</SelectItem>
                  <SelectItem value="طارئ">طارئ</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-[140px] h-9" />
              <span className="text-muted-foreground text-xs">إلى</span>
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-[140px] h-9" />
            </div>
            {hasFilters && <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">مسح الفلاتر</Button>}
            <div className="flex-1" />
            {selectedRows.length > 0 && <Button variant="destructive" size="sm" onClick={handleBulkDelete}><Trash2 className="h-4 w-4 ml-1" />حذف ({selectedRows.length})</Button>}
            <Button variant="outline" size="sm" onClick={() => setShowLogs(true)}><History className="h-4 w-4 ml-1" />سجل العمليات</Button>
            <Button variant="outline" size="sm" onClick={handlePrintRegistry}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
            <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            <Button onClick={() => { setShowNewDispense(true); setNewDispItemId(""); setNewDispQty("") }}><Plus className="h-4 w-4 ml-1" />أمر صرف</Button>
            <Button variant="outline" onClick={() => setShowNewReturn(true)}><RotateCcw className="h-4 w-4 ml-1" />إرجاع</Button>
          </div>
        </motion.div>

        {/* ─── Main Tabs ─── */}
        <motion.div variants={itemVariants}>
          <Tabs value={tab} onValueChange={v => { setTab(v); setFilterStatus("all"); setSelectedRows([]) }}>
            <TabsList>
              <TabsTrigger value="dispensing">أوامر الصرف ({filteredDispensing.length})</TabsTrigger>
              <TabsTrigger value="returns">الإرجاعات ({filteredReturns.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="dispensing" className="mt-4">
              <Card><CardContent className="pt-4 overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="w-10"><Checkbox checked={selectedRows.length === filteredDispensing.length && filteredDispensing.length > 0} onCheckedChange={toggleAllRows} /></TableHead>
                    <TableHead className="text-right">الرقم</TableHead>
                    <TableHead className="text-right">الصنف</TableHead>
                    <TableHead className="text-right">الكمية</TableHead>
                    <TableHead className="text-right">القسم</TableHead>
                    <TableHead className="text-right">الطالب</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">مسار الاعتماد</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {filteredDispensing.map(d => {
                      const approvedCount = d.approvalSteps.filter(s => s.status === "approved").length
                      const totalSteps = d.approvalSteps.length
                      return (
                        <TableRow key={d.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedDisp(d); setDetailTab("info") }}>
                          <TableCell onClick={e => e.stopPropagation()}><Checkbox checked={selectedRows.includes(d.id)} onCheckedChange={() => toggleRow(d.id)} /></TableCell>
                          <TableCell className="font-mono text-primary text-xs">{d.id}</TableCell>
                          <TableCell className="font-medium text-sm">{d.itemName}</TableCell>
                          <TableCell className="font-bold">{d.quantity}</TableCell>
                          <TableCell className="text-sm">{d.department}</TableCell>
                          <TableCell className="text-sm">{d.requester}</TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", getPriorityColor(d.priority))}>{d.priority}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Progress value={(approvedCount / totalSteps) * 100} className="h-1.5 w-16" />
                              <span className="text-[10px] text-muted-foreground">{approvedCount}/{totalSteps}</span>
                            </div>
                          </TableCell>
                          <TableCell><Badge className={cn("text-[10px]", getDispStatusColor(d.status))}>{d.status}</Badge></TableCell>
                          <TableCell className="text-xs text-muted-foreground">{d.date.split("T")[0]}</TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => { setSelectedDisp(d); setDetailTab("info") }}><Eye className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handleDuplicateDispense(d)}><Copy className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handlePrintSlip("dispense", d)}><Printer className="h-3.5 w-3.5" /></Button>
                              {d.status === "بانتظار" && <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={() => handleDeleteDispense(d.id)}><Trash2 className="h-3.5 w-3.5" /></Button>}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {filteredDispensing.length === 0 && <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">لا توجد نتائج</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent></Card>
            </TabsContent>

            <TabsContent value="returns" className="mt-4">
              <Card><CardContent className="pt-4 overflow-x-auto">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="w-10"><Checkbox checked={selectedRows.length === filteredReturns.length && filteredReturns.length > 0} onCheckedChange={toggleAllRows} /></TableHead>
                    <TableHead className="text-right">الرقم</TableHead>
                    <TableHead className="text-right">الصنف</TableHead>
                    <TableHead className="text-right">الكمية</TableHead>
                    <TableHead className="text-right">القسم</TableHead>
                    <TableHead className="text-right">المرجع</TableHead>
                    <TableHead className="text-right">السبب</TableHead>
                    <TableHead className="text-right">المادية</TableHead>
                    <TableHead className="text-right">مسار الاعتماد</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {filteredReturns.map(r => {
                      const approvedCount = r.approvalSteps.filter(s => s.status === "approved").length
                      return (
                        <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedRet(r); setDetailTab("info") }}>
                          <TableCell onClick={e => e.stopPropagation()}><Checkbox checked={selectedRows.includes(r.id)} onCheckedChange={() => toggleRow(r.id)} /></TableCell>
                          <TableCell className="font-mono text-primary text-xs">{r.id}</TableCell>
                          <TableCell className="font-medium text-sm">{r.itemName}</TableCell>
                          <TableCell className="font-bold">{r.quantity}</TableCell>
                          <TableCell className="text-sm">{r.department}</TableCell>
                          <TableCell className="text-sm">{r.returnedBy}</TableCell>
                          <TableCell className="text-sm max-w-[120px] truncate">{r.reason}</TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.condition === "تالف" && "border-destructive/50 text-destructive")}>{r.condition}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Progress value={(approvedCount / r.approvalSteps.length) * 100} className="h-1.5 w-16" />
                              <span className="text-[10px] text-muted-foreground">{approvedCount}/{r.approvalSteps.length}</span>
                            </div>
                          </TableCell>
                          <TableCell><Badge className={cn("text-[10px]", getRetStatusColor(r.status))}>{r.status}</Badge></TableCell>
                          <TableCell className="text-xs text-muted-foreground">{r.date}</TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex gap-1">
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => { setSelectedRet(r); setDetailTab("info") }}><Eye className="h-3.5 w-3.5" /></Button>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => handlePrintSlip("return", r)}><Printer className="h-3.5 w-3.5" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {filteredReturns.length === 0 && <TableRow><TableCell colSpan={12} className="text-center py-8 text-muted-foreground">لا توجد نتائج</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent></Card>
            </TabsContent>
          </Tabs>
        </motion.div>

        {/* ─── Dispensing Detail Dialog ─── */}
        <Dialog open={!!selectedDisp} onOpenChange={() => setSelectedDisp(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            {selectedDisp && (() => {
              const item = items.find(i => i.id === selectedDisp.itemId)
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-primary">{selectedDisp.id}</span>
                      <Badge className={getDispStatusColor(selectedDisp.status)}>{selectedDisp.status}</Badge>
                      <Badge variant="outline" className={getPriorityColor(selectedDisp.priority)}>{selectedDisp.priority}</Badge>
                      <div className="flex-1" />
                      <Button variant="outline" size="sm" onClick={() => handlePrintSlip("dispense", selectedDisp)}><Printer className="h-3.5 w-3.5 ml-1" />طباعة الإذن</Button>
                    </DialogTitle>
                  </DialogHeader>
                  <Tabs value={detailTab} onValueChange={setDetailTab}>
                    <FormTabs
                      tabs={[
                        { id: "info", label: "البيانات", icon: FileText },
                        { id: "approval", label: "مسار الاعتماد", icon: ShieldCheck },
                        { id: "stock", label: "الرصيد", icon: Package },
                        { id: "logs", label: "السجل", icon: History },
                      ]}
                      activeTab={detailTab}
                      onTabChange={setDetailTab}
                    />

                    <TabsContent value="info" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">الصنف</span><p className="font-semibold">{selectedDisp.itemName}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">الكمية</span><p className="font-bold text-lg">{selectedDisp.quantity} <span className="text-xs font-normal text-muted-foreground">{item?.unit}</span></p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">القسم المستفيد</span><p className="font-medium">{selectedDisp.department}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">الطالب</span><p className="font-medium">{selectedDisp.requester}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">المستودع</span><p>{selectedDisp.warehouse}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">التاريخ</span><p>{selectedDisp.date.split("T")[0]}</p></div>
                        {item && <div className="space-y-1"><span className="text-muted-foreground text-xs">سعر الوحدة</span><p className="font-medium">{formatCurrency(item.unitCost)}</p></div>}
                        {item && <div className="space-y-1"><span className="text-muted-foreground text-xs">القيمة الإجمالية</span><p className="font-bold text-primary">{formatCurrency(selectedDisp.quantity * item.unitCost)}</p></div>}
                      </div>
                      {selectedDisp.notes && <div className="p-3 bg-muted/50 rounded-lg text-sm"><span className="text-muted-foreground">ملاحظات:</span> {selectedDisp.notes}</div>}
                    </TabsContent>

                    <TabsContent value="approval" className="mt-4">
                      <ApprovalTimeline
                        steps={selectedDisp.approvalSteps}
                        onApprove={selectedDisp.status === "بانتظار" ? (idx) => handleApproveStep(selectedDisp, idx) : undefined}
                        onReject={selectedDisp.status === "بانتظار" ? (idx) => handleRejectStep(selectedDisp, idx) : undefined}
                      />
                    </TabsContent>

                    <TabsContent value="stock" className="mt-4 space-y-4">
                      {item ? (
                        <>
                          <div className="grid grid-cols-2 gap-4">
                            <Card><CardContent className="pt-4 text-center">
                              <p className="text-xs text-muted-foreground mb-1">الرصيد الحالي</p>
                              <p className={cn("text-2xl font-bold", item.currentStock <= item.minLevel ? "text-destructive" : item.currentStock <= item.reorderPoint ? "text-warning" : "text-success")}>{item.currentStock}</p>
                              <p className="text-xs text-muted-foreground">{item.unit}</p>
                            </CardContent></Card>
                            <Card><CardContent className="pt-4 text-center">
                              <p className="text-xs text-muted-foreground mb-1">نقطة إعادة الطلب</p>
                              <p className="text-2xl font-bold text-primary">{item.reorderPoint}</p>
                              <p className="text-xs text-muted-foreground">{item.unit}</p>
                            </CardContent></Card>
                          </div>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between"><span className="text-muted-foreground">الحد الأدنى</span><span className="font-medium">{item.minLevel}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">الحد الأقصى</span><span className="font-medium">{item.maxLevel}</span></div>
                            <div className="flex justify-between"><span className="text-muted-foreground">نسبة الامتلاء</span><span className="font-medium">{Math.round((item.currentStock / item.maxLevel) * 100)}%</span></div>
                            <Progress value={(item.currentStock / item.maxLevel) * 100} className="h-2" />
                          </div>
                          {item.currentStock <= item.reorderPoint && (
                            <div className="p-3 bg-warning/10 border border-warning/30 rounded-lg text-sm flex items-center gap-2">
                              <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
                              <span>الرصيد أقل من نقطة إعادة الطلب! يُنصح بطلب تزويد فوري.</span>
                            </div>
                          )}
                        </>
                      ) : <p className="text-muted-foreground text-center py-6">الصنف غير موجود</p>}
                    </TabsContent>

                    <TabsContent value="logs" className="mt-4">
                      <div className="space-y-2">
                        {selectedDisp.operationLogs.map(log => (
                          <div key={log.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg border border-border/50 text-sm">
                            <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold">{log.action}</span>
                                <span className="text-xs text-muted-foreground">• {log.performedBy}</span>
                                <span className="text-xs text-muted-foreground mr-auto">{new Date(log.date).toLocaleDateString("ar-SA")}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>
                              {log.balanceBefore !== undefined && (
                                <p className="text-xs mt-1"><span className="text-muted-foreground">الرصيد:</span> {log.balanceBefore} → <span className="font-bold">{log.balanceAfter}</span></p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* ─── Return Detail Dialog ─── */}
        <Dialog open={!!selectedRet} onOpenChange={() => setSelectedRet(null)}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            {selectedRet && (() => {
              const item = items.find(i => i.id === selectedRet.itemId)
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-primary">{selectedRet.id}</span>
                      <Badge className={getRetStatusColor(selectedRet.status)}>{selectedRet.status}</Badge>
                      <Badge variant="outline" className={cn(selectedRet.condition === "تالف" && "border-destructive/50 text-destructive")}>{selectedRet.condition}</Badge>
                      <div className="flex-1" />
                      <Button variant="outline" size="sm" onClick={() => handlePrintSlip("return", selectedRet)}><Printer className="h-3.5 w-3.5 ml-1" />طباعة الإشعار</Button>
                    </DialogTitle>
                  </DialogHeader>
                  <Tabs value={detailTab} onValueChange={setDetailTab}>
                    <FormTabs
                      tabs={[
                        { id: "info", label: "البيانات", icon: FileText },
                        { id: "approval", label: "مسار الاعتماد", icon: ShieldCheck },
                        { id: "logs", label: "السجل", icon: History },
                      ]}
                      activeTab={detailTab}
                      onTabChange={setDetailTab}
                    />

                    <TabsContent value="info" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">الصنف</span><p className="font-semibold">{selectedRet.itemName}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">الكمية</span><p className="font-bold text-lg">{selectedRet.quantity} <span className="text-xs font-normal text-muted-foreground">{item?.unit}</span></p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">القسم</span><p>{selectedRet.department}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">المرجع</span><p>{selectedRet.returnedBy}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">المستودع</span><p>{selectedRet.warehouse}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">التاريخ</span><p>{selectedRet.date}</p></div>
                        {item && <div className="space-y-1"><span className="text-muted-foreground text-xs">القيمة</span><p className="font-bold text-primary">{formatCurrency(selectedRet.quantity * item.unitCost)}</p></div>}
                      </div>
                      <div className="p-3 bg-muted/50 rounded-lg text-sm"><span className="text-muted-foreground">سبب الإرجاع:</span> {selectedRet.reason}</div>
                      {selectedRet.inspectionNotes && <div className="p-3 bg-muted/50 rounded-lg text-sm"><span className="text-muted-foreground">ملاحظات الفحص:</span> {selectedRet.inspectionNotes}</div>}
                    </TabsContent>

                    <TabsContent value="approval" className="mt-4">
                      <ApprovalTimeline
                        steps={selectedRet.approvalSteps}
                        onApprove={selectedRet.status === "بانتظار" ? (idx) => handleApproveReturn(selectedRet, idx) : undefined}
                        onReject={selectedRet.status === "بانتظار" ? (idx) => handleRejectReturn(selectedRet, idx) : undefined}
                      />
                    </TabsContent>

                    <TabsContent value="logs" className="mt-4">
                      <div className="space-y-2">
                        {selectedRet.operationLogs.map(log => (
                          <div key={log.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg border border-border/50 text-sm">
                            <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                            <div className="flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold">{log.action}</span>
                                <span className="text-xs text-muted-foreground">• {log.performedBy}</span>
                                <span className="text-xs text-muted-foreground mr-auto">{new Date(log.date).toLocaleDateString("ar-SA")}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>
                              {log.balanceBefore !== undefined && (
                                <p className="text-xs mt-1"><span className="text-muted-foreground">الرصيد:</span> {log.balanceBefore} → <span className="font-bold">{log.balanceAfter}</span></p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* ─── New Dispensing Dialog ─── */}
        <Dialog open={showNewDispense} onOpenChange={setShowNewDispense}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>أمر صرف جديد</DialogTitle></DialogHeader>
            <form onSubmit={handleNewDispense} className="space-y-4">
              <div className="space-y-2">
                <Label>الصنف</Label>
                <Select value={newDispItemId} onValueChange={v => { setNewDispItemId(v); setNewDispQty("") }}>
                  <SelectTrigger><SelectValue placeholder="اختر الصنف..." /></SelectTrigger>
                  <SelectContent>
                    {items.filter(i => i.currentStock > 0).map(i => (
                      <SelectItem key={i.id} value={i.id}>{i.name} (المتاح: {i.currentStock} {i.unit})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Real-time balance panel */}
              {selectedItemForDispense && (
                <div className={cn("p-3 rounded-lg border text-sm space-y-2", isOverstock ? "bg-destructive/5 border-destructive/30" : isNearROP ? "bg-warning/5 border-warning/30" : "bg-success/5 border-success/30")}>
                  <div className="flex justify-between"><span className="text-muted-foreground">الرصيد الحالي:</span><span className="font-bold">{selectedItemForDispense.currentStock} {selectedItemForDispense.unit}</span></div>
                  {qtyNum > 0 && <>
                    <div className="flex justify-between"><span className="text-muted-foreground">الكمية المطلوبة:</span><span className="font-bold">{qtyNum}</span></div>
                    <Separator />
                    <div className="flex justify-between"><span className="text-muted-foreground">الرصيد بعد الصرف:</span><span className={cn("font-bold", isOverstock ? "text-destructive" : isNearROP ? "text-warning" : "text-success")}>{balanceAfterDispense}</span></div>
                    <Progress value={Math.max(0, (balanceAfterDispense / selectedItemForDispense.maxLevel) * 100)} className="h-1.5" />
                  </>}
                  {isOverstock && <div className="flex items-center gap-1 text-destructive text-xs"><AlertTriangle className="h-3 w-3" />الكمية تتجاوز المتاح!</div>}
                  {isNearROP && !isOverstock && <div className="flex items-center gap-1 text-warning text-xs"><AlertTriangle className="h-3 w-3" />تحذير: الرصيد سيصبح أقل من نقطة إعادة الطلب ({selectedItemForDispense.reorderPoint})</div>}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>الكمية</Label><Input value={newDispQty} onChange={e => setNewDispQty(e.target.value)} type="number" min={1} max={selectedItemForDispense?.currentStock} required /></div>
                <div className="space-y-2"><Label>الأولوية</Label>
                  <Select name="priority" defaultValue="عادي">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="عادي">عادي</SelectItem>
                      <SelectItem value="عاجل">عاجل</SelectItem>
                      <SelectItem value="طارئ">طارئ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>القسم المستفيد</Label><Input name="department" required /></div>
                <div className="space-y-2"><Label>اسم الطالب</Label><Input name="requester" required /></div>
              </div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" /></div>
              <div className="p-2 bg-muted/50 rounded text-xs text-muted-foreground flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" />سيمر الطلب بمسار اعتماد: مدير القسم ← مسؤول المستودع</div>
              <Button type="submit" className="w-full" disabled={isOverstock || !newDispItemId}>إنشاء أمر الصرف</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ─── New Return Dialog ─── */}
        <Dialog open={showNewReturn} onOpenChange={setShowNewReturn}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>طلب إرجاع مواد</DialogTitle></DialogHeader>
            <form onSubmit={handleNewReturn} className="space-y-4">
              <div className="space-y-2">
                <Label>الصنف</Label>
                <Select name="itemId" required>
                  <SelectTrigger><SelectValue placeholder="اختر الصنف..." /></SelectTrigger>
                  <SelectContent>
                    {items.map(i => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>الكمية</Label><Input name="quantity" type="number" min={1} required /></div>
                <div className="space-y-2"><Label>القسم</Label><Input name="department" required /></div>
              </div>
              <div className="space-y-2"><Label>اسم المرجع</Label><Input name="returnedBy" required /></div>
              <div className="space-y-2"><Label>سبب الإرجاع</Label><Textarea name="reason" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>حالة المواد</Label>
                  <Select name="condition" defaultValue="سليم">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="سليم">سليم</SelectItem>
                      <SelectItem value="تالف">تالف</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>ملاحظات الفحص</Label><Input name="inspectionNotes" /></div>
              </div>
              <div className="p-2 bg-muted/50 rounded text-xs text-muted-foreground flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" />سيمر الطلب بمسار: مسؤول المستودع ← مراقب الجودة</div>
              <Button type="submit" className="w-full">تقديم طلب الإرجاع</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ─── Operation Logs Dialog ─── */}
        <Dialog open={showLogs} onOpenChange={setShowLogs}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><History className="h-5 w-5" />سجل العمليات الشامل</DialogTitle></DialogHeader>
            <div className="space-y-2">
              {allLogs.slice(0, 50).map(log => (
                <div key={log.id} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg border border-border/50 text-sm">
                  <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="text-[10px] h-5">{log.refId}</Badge>
                      <span className="font-semibold">{log.action}</span>
                      <span className="text-xs text-muted-foreground">• {log.performedBy}</span>
                      <span className="text-xs text-muted-foreground mr-auto">{new Date(log.date).toLocaleDateString("ar-SA")}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>
                    {log.balanceBefore !== undefined && (
                      <p className="text-xs mt-1"><span className="text-muted-foreground">الرصيد:</span> {log.balanceBefore} → <span className="font-bold">{log.balanceAfter}</span></p>
                    )}
                  </div>
                </div>
              ))}
              {allLogs.length === 0 && <p className="text-center py-8 text-muted-foreground">لا توجد عمليات مسجلة</p>}
            </div>
          </DialogContent>
        </Dialog>

        {/* ─── AI Panel ─── */}
        <PageAIAnalysisPanel title="تحليلات الصرف والإرجاع الذكية" actions={aiActions} buildContext={buildContext} />
      </motion.div>
    </Layout>
  )
}
