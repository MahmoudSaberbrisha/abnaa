import { useState, useMemo, useCallback, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import {
  Plus, Search, ClipboardList, ShoppingCart, FileCheck, Clock, ArrowLeftRight, Download, Printer,
  CheckCircle, AlertTriangle, Package, CalendarIcon, TrendingDown, BarChart3, Copy,
  GitBranch, Link2, Eye, Users, ArrowRight, Timer, Zap, FileText, Shield
} from "lucide-react"
import { motion } from "framer-motion"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { RequisitionFormDialog } from "@/components/procurement/RequisitionFormDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { buildRequisitionPrintHTML } from "@/utils/procurementPrintTemplates"
import {
  getRequisitionStatusColor, formatCurrency, formatDate,
  type Requisition, type RequisitionPriority, type RequisitionCategory, type RequisitionItem,
  type RFQQuote, type ApprovalStage, type SelectionMinutes
} from "@/utils/procurementHelpers"
import { useInventoryItems } from "@/hooks/useInventoryData"
import { useReorderAlerts, type AutoRequisition } from "@/hooks/useReorderAlerts"
import { usePurchaseRequisitions, usePurchaseOrders } from "@/hooks/useProcurementData"

/* ───────── Placeholder arrays (will be replaced with DB hooks) ───────── */
const mockRFQQuotes: RFQQuote[] = []
const mockSelectionMinutes: SelectionMinutes[] = []

const mockApprovalHistory: Record<string, { stage: ApprovalStage; approver: string; action: string; date: string; comments?: string }[]> = {
  "PR-001": [
    { stage: "معد", approver: "أحمد محمد العتيبي", action: "إنشاء", date: "2024-03-15T09:00:00Z" },
    { stage: "مراجع", approver: "سعد الحربي", action: "موافقة", date: "2024-03-15T14:00:00Z", comments: "الطلب مكتمل ومبرر" },
    { stage: "معتمد", approver: "خالد المدير", action: "موافقة", date: "2024-03-16T09:30:00Z" },
    { stage: "معتمد نهائي", approver: "عبدالرحمن المدير العام", action: "موافقة", date: "2024-03-16T11:00:00Z", comments: "معتمد - المضي بإصدار RFQ" },
  ],
  "PR-002": [
    { stage: "معد", approver: "خالد سعد الغامدي", action: "إنشاء", date: "2024-03-20T10:30:00Z" },
    { stage: "مراجع", approver: "سعد الحربي", action: "بانتظار", date: "2024-03-20T10:30:00Z" },
  ],
  "PR-003": [
    { stage: "معد", approver: "سلطان عبدالله القحطاني", action: "إنشاء", date: "2024-03-10T08:00:00Z" },
    { stage: "مراجع", approver: "سعد الحربي", action: "موافقة", date: "2024-03-10T11:00:00Z" },
    { stage: "معتمد", approver: "خالد المدير", action: "موافقة", date: "2024-03-10T14:00:00Z" },
    { stage: "معتمد نهائي", approver: "عبدالرحمن المدير العام", action: "موافقة", date: "2024-03-11T09:00:00Z" },
  ],
  "PR-005": [
    { stage: "معد", approver: "محمد علي الشهري", action: "إنشاء", date: "2024-03-22T14:00:00Z" },
    { stage: "مراجع", approver: "سعد الحربي", action: "بانتظار", date: "2024-03-22T14:00:00Z" },
  ],
}

const WORKFLOW_STAGES: ApprovalStage[] = ["معد", "مراجع", "معتمد", "معتمد نهائي"]

const reqAiActions: AIQuickAction[] = [
  { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل أنماط طلبات الاحتياج وحدد التكرارات والموسمية والتوصيات" },
  { id: "cost", label: "تقدير التكاليف", icon: TrendingDown, color: "text-success", bgColor: "bg-success/10", prompt: "قدّر التكاليف المتوقعة وحدد فرص التوفير في طلبات الاحتياج" },
  { id: "duplicates", label: "اكتشاف التكرار", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حدد الطلبات المتكررة أو المتشابهة وقدم توصيات لدمجها" },
]

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

/* ───────── Workflow Map Component ───────── */
function WorkflowMap({ currentStage, history }: { currentStage: ApprovalStage; history?: typeof mockApprovalHistory["PR-001"] }) {
  const currentIdx = WORKFLOW_STAGES.indexOf(currentStage)

  return (
    <div className="flex items-center gap-1 w-full py-4">
      {WORKFLOW_STAGES.map((stage, idx) => {
        const historyEntry = history?.find(h => h.stage === stage)
        const isDone = idx <= currentIdx && historyEntry?.action !== "بانتظار"
        const isActive = idx === currentIdx + 1 || (idx === currentIdx && historyEntry?.action === "بانتظار")
        const isPending = idx > currentIdx + 1

        return (
          <div key={stage} className="flex items-center flex-1">
            <div className="flex flex-col items-center flex-1 min-w-0">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: idx * 0.1 }}
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
                  isDone && "bg-success border-success text-success-foreground",
                  isActive && "bg-primary/10 border-primary text-primary animate-pulse",
                  isPending && "bg-muted border-muted-foreground/30 text-muted-foreground",
                  !isDone && !isActive && !isPending && "bg-muted border-muted-foreground/30 text-muted-foreground"
                )}
              >
                {isDone ? <CheckCircle className="h-5 w-5" /> : isActive ? <Clock className="h-5 w-5" /> : idx + 1}
              </motion.div>
              <span className={cn(
                "text-[10px] mt-1.5 text-center font-medium leading-tight",
                isDone && "text-success",
                isActive && "text-primary font-bold",
                isPending && "text-muted-foreground"
              )}>{stage}</span>
              {historyEntry && historyEntry.action !== "بانتظار" && (
                <span className="text-[9px] text-muted-foreground mt-0.5">{historyEntry.approver.split(" ")[0]}</span>
              )}
              {historyEntry && historyEntry.action !== "بانتظار" && (
                <span className="text-[9px] text-muted-foreground">{format(new Date(historyEntry.date), "MM/dd HH:mm")}</span>
              )}
            </div>
            {idx < WORKFLOW_STAGES.length - 1 && (
              <div className={cn(
                "h-0.5 flex-shrink-0 w-8 mx-1 rounded-full transition-all",
                idx < currentIdx ? "bg-success" : idx === currentIdx && !isPending ? "bg-primary/40" : "bg-muted-foreground/20"
              )} />
            )}
          </div>
        )
      })}
    </div>
  )
}

/* ───────── Linked PO Card ───────── */
function LinkedPOCard({ requisitionId, purchaseOrders }: { requisitionId: string; purchaseOrders: any[] }) {
  const linkedPOs = purchaseOrders.filter(po => po.requisitionId === requisitionId)
  if (linkedPOs.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Link2 className="h-10 w-10 mx-auto mb-2 opacity-30" />
        <p className="text-sm">لا يوجد أمر شراء مرتبط بهذا الطلب</p>
        <p className="text-xs mt-1">سيتم إنشاء أمر الشراء بعد اعتماد الطلب واختيار المورد</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {linkedPOs.map(po => {
        const isDelivered = po.status === "مستلم بالكامل"
        const isPartial = po.status === "مستلم جزئياً"
        const deliveryPct = isDelivered ? 100 : isPartial ? 65 : po.status === "صادر" ? 20 : 0

        return (
          <Card key={po.id} className="border-primary/20">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-primary" />
                  <span className="font-mono font-bold text-primary">{po.id}</span>
                  <Badge className={cn(
                    po.status === "مستلم بالكامل" && "bg-success/15 text-success",
                    po.status === "مستلم جزئياً" && "bg-warning/15 text-warning",
                    po.status === "صادر" && "bg-info/15 text-info",
                    po.status === "ملغي" && "bg-destructive/15 text-destructive",
                    po.status === "مسودة" && "bg-muted text-muted-foreground"
                  )}>{po.status}</Badge>
                  {po.otdStatus && (
                    <Badge variant="outline" className={cn(
                      po.otdStatus === "في الموعد" && "border-success/50 text-success",
                      po.otdStatus === "مبكر" && "border-info/50 text-info",
                      po.otdStatus === "متأخر" && "border-destructive/50 text-destructive",
                    )}>{po.otdStatus}</Badge>
                  )}
                </div>
                <span className="font-bold text-sm">{formatCurrency(po.totalAmount)}</span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div><span className="text-muted-foreground">المورد:</span> <span className="font-medium">{po.vendor}</span></div>
                <div><span className="text-muted-foreground">شروط الدفع:</span> {po.paymentTerms}</div>
                <div><span className="text-muted-foreground">المعتمد:</span> {po.approvedBy}</div>
              </div>

              {/* Delivery Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">تقدم التسليم</span>
                  <span className="font-medium">{deliveryPct}%</span>
                </div>
                <Progress value={deliveryPct} className="h-2" />
                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>إنشاء: {formatDate(po.createdAt)}</span>
                  <span>التسليم المتوقع: {formatDate(po.expectedDelivery)}</span>
                  {po.actualDelivery && <span className="text-success">تسليم فعلي: {formatDate(po.actualDelivery)}</span>}
                </div>
              </div>

              {/* Items summary */}
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-right text-xs py-1.5">الصنف</TableHead>
                      <TableHead className="text-right text-xs py-1.5">الكمية</TableHead>
                      <TableHead className="text-right text-xs py-1.5">سعر الوحدة</TableHead>
                      <TableHead className="text-right text-xs py-1.5">الإجمالي</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {po.items.map((item, i) => (
                      <TableRow key={i}>
                        <TableCell className="text-xs py-1.5">{item.name}</TableCell>
                        <TableCell className="text-xs py-1.5">{item.quantity} {item.unit}</TableCell>
                        <TableCell className="text-xs py-1.5">{formatCurrency(item.unitPrice)}</TableCell>
                        <TableCell className="text-xs py-1.5 font-medium">{formatCurrency(item.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

/* ───────── Approval History Timeline ───────── */
function ApprovalTimeline({ history }: { history: typeof mockApprovalHistory["PR-001"] }) {
  return (
    <div className="space-y-0 relative">
      <div className="absolute right-[19px] top-4 bottom-4 w-0.5 bg-muted-foreground/15" />
      {history.map((entry, idx) => (
        <div key={idx} className="flex items-start gap-3 py-3 relative">
          <div className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 z-10 border-2",
            entry.action === "موافقة" || entry.action === "إنشاء" ? "bg-success/10 border-success text-success" :
            entry.action === "رفض" ? "bg-destructive/10 border-destructive text-destructive" :
            entry.action === "إعادة" ? "bg-warning/10 border-warning text-warning" :
            "bg-muted border-muted-foreground/30 text-muted-foreground"
          )}>
            {entry.action === "موافقة" || entry.action === "إنشاء" ? <CheckCircle className="h-4 w-4" /> :
             entry.action === "بانتظار" ? <Clock className="h-4 w-4" /> :
             <AlertTriangle className="h-4 w-4" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-sm">{entry.approver}</span>
              <Badge variant="outline" className="text-[10px]">{entry.stage}</Badge>
              <Badge className={cn(
                "text-[10px]",
                entry.action === "موافقة" || entry.action === "إنشاء" ? "bg-success/15 text-success" :
                entry.action === "بانتظار" ? "bg-warning/15 text-warning" :
                "bg-destructive/15 text-destructive"
              )}>{entry.action}</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(entry.date), "yyyy/MM/dd - HH:mm")}</p>
            {entry.comments && (
              <p className="text-xs mt-1 bg-muted/50 rounded p-2 border">{entry.comments}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ═══════════════════════════════════════════ */
export default function Requisitions() {
  const { data: dbReqs } = usePurchaseRequisitions()
  const { data: dbPOs } = usePurchaseOrders()
  const { items: inventoryItemsData = [] } = useInventoryItems()
  const [requisitions, setRequisitions] = useState<Requisition[]>([])

  // Map DB PRs to UI Requisition type
  useEffect(() => {
    if (dbReqs) {
      setRequisitions(dbReqs.map((r: any) => ({
        id: r.pr_number || r.id?.substring(0, 8),
        title: r.title || r.description || "",
        department: r.department || "",
        requester: r.requested_by || "",
        items: [],
        priority: (r.priority || "عادي") as RequisitionPriority,
        status: (r.status || "مسودة") as any,
        category: (r.category || "تشغيلي") as RequisitionCategory,
        justification: r.justification || "",
        createdAt: r.created_at || "",
        approvalStage: "معد" as ApprovalStage,
        totalEstimate: r.estimated_total || 0,
        stockAvailable: false,
      })))
    }
  }, [dbReqs])

  // Map DB POs for linked PO lookup
  const livePurchaseOrders = useMemo(() => (dbPOs || []).map((po: any) => ({
    id: po.po_number || po.id,
    requisitionId: po.pr_id || "",
    vendor: po.vendor_name || "",
    status: po.status || "",
    totalAmount: po.total_amount || 0,
    items: [],
  })), [dbPOs])
  const { autoRequisitions } = useReorderAlerts()
  const [importedAutoIds, setImportedAutoIds] = useState<Set<string>>(new Set())

  // Auto-import reorder requisitions
  useEffect(() => {
    const newAutos = autoRequisitions.filter(ar => !importedAutoIds.has(ar.id))
    if (newAutos.length === 0) return
    const converted: Requisition[] = newAutos.map(ar => ({
      id: ar.id,
      title: ar.title,
      department: "إدارة المستودعات",
      requester: "النظام (تلقائي)",
      items: [{
        name: ar.itemName,
        quantity: ar.suggestedQty,
        unit: ar.unit,
        estimatedPrice: ar.unitCost * ar.suggestedQty,
        specifications: `SKU: ${ar.itemSku} | الرصيد الحالي: ${ar.currentStock} | نقطة الطلب: ${ar.reorderPoint}`,
      }],
      priority: ar.currentStock <= 0 ? "عاجل" as const : "عادي" as const,
      status: "مسودة" as const,
      category: "تشغيلي" as const,
      justification: `طلب إعادة طلب تلقائي - الرصيد (${ar.currentStock}) وصل لنقطة إعادة الطلب (${ar.reorderPoint})`,
      createdAt: ar.createdAt,
      approvalStage: "معد" as const,
      totalEstimate: ar.unitCost * ar.suggestedQty,
      stockAvailable: false,
    }))
    setRequisitions(prev => [...converted, ...prev])
    setImportedAutoIds(prev => {
      const next = new Set(prev)
      newAutos.forEach(a => next.add(a.id))
      return next
    })
  }, [autoRequisitions, importedAutoIds])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [selectedReq, setSelectedReq] = useState<Requisition | null>(null)
  const [editReq, setEditReq] = useState<Requisition | null>(null)
  const [deleteReq, setDeleteReq] = useState<Requisition | null>(null)
  const [showRFQDialog, setShowRFQDialog] = useState<string | null>(null)
  const [convertReq, setConvertReq] = useState<Requisition | null>(null)
  const [page, setPage] = useState(1)
  const perPage = 10
  const [attachDialog, setAttachDialog] = useState<Requisition | null>(null)
  const [attachmentsMap, setAttachmentsMap] = useState<Record<string, AttachmentInfo[]>>({})

  const nextId = `PR-${String(requisitions.length + 1).padStart(3, "0")}`

  const filtered = useMemo(() => requisitions.filter(r => {
    const matchSearch = r.title.includes(search) || r.id.includes(search) || r.department.includes(search)
    const matchStatus = filterStatus === "all" || r.status === filterStatus
    const matchCat = filterCategory === "all" || r.category === filterCategory
    const matchFrom = !dateFrom || new Date(r.createdAt) >= dateFrom
    const matchTo = !dateTo || new Date(r.createdAt) <= dateTo
    return matchSearch && matchStatus && matchCat && matchFrom && matchTo
  }), [requisitions, search, filterStatus, filterCategory, dateFrom, dateTo])

  const stats = useMemo(() => {
    const total = requisitions.length
    const pending = requisitions.filter(r => r.status === "بانتظار المراجعة").length
    const approved = requisitions.filter(r => r.status === "معتمد" || r.status === "محول لأمر شراء").length
    const drafts = requisitions.filter(r => r.status === "مسودة").length
    const rejected = requisitions.filter(r => r.status === "مرفوض").length
    const converted = requisitions.filter(r => r.status === "محول لأمر شراء").length
    const totalValue = requisitions.reduce((sum, r) => sum + r.totalEstimate, 0)
    const avgCycleHours = 36 // mock
    const conversionRate = total > 0 ? Math.round((converted / total) * 100) : 0
    return { total, pending, approved, drafts, rejected, converted, totalValue, avgCycleHours, conversionRate }
  }, [requisitions])

  const buildReqContext = useCallback((actionId: string) => {
    return `إجمالي الطلبات: ${stats.total}\nبانتظار المراجعة: ${stats.pending}\nمعتمدة: ${stats.approved}\nالقيمة التقديرية: ${formatCurrency(stats.totalValue)}\nالطلبات:\n${requisitions.slice(0, 10).map(r => `${r.id} - ${r.title} - ${r.department} - ${r.category} - ${r.priority} - ${formatCurrency(r.totalEstimate)} - ${r.status}`).join("\n")}`
  }, [requisitions, stats])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  const handleNewRequisition = (data: Omit<Requisition, "id">) => {
    const newReq: Requisition = { id: nextId, ...data }
    setRequisitions(prev => [newReq, ...prev])
    setShowNewDialog(false)
  }

  const handleEditSubmit = (data: Omit<Requisition, "id">) => {
    if (!editReq) return
    setRequisitions(prev => prev.map(r => r.id === editReq.id ? { ...editReq, ...data } : r))
    setEditReq(null)
  }

  const handleDelete = () => {
    if (!deleteReq) return
    setRequisitions(prev => prev.filter(r => r.id !== deleteReq.id))
    setDeleteReq(null)
  }

  const handleCopy = (req: Requisition) => {
    const copy: Requisition = {
      ...req,
      id: `PR-${String(requisitions.length + 1).padStart(3, "0")}`,
      status: "مسودة",
      approvalStage: "معد",
      createdAt: new Date().toISOString(),
      title: `نسخة - ${req.title}`,
    }
    setRequisitions(prev => [copy, ...prev])
  }

  const handleSubmitForReview = (req: Requisition) => {
    setRequisitions(prev => prev.map(r => r.id === req.id ? { ...r, status: "بانتظار المراجعة" as const, approvalStage: "مراجع" as const } : r))
    setSelectedReq(null)
  }

  const handleConvertToPO = () => {
    if (!convertReq) return
    setRequisitions(prev => prev.map(r => r.id === convertReq.id ? { ...r, status: "محول لأمر شراء" as const } : r))
    setConvertReq(null)
  }

  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const headers = "رقم الطلب,العنوان,القسم,الفئة,الأولوية,القيمة,الحالة,التاريخ\n"
    const rows = filtered.map(r => `${r.id},${r.title},${r.department},${r.category},${r.priority},${r.totalEstimate},${r.status},${r.createdAt.split("T")[0]}`).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = "requisitions.csv"; a.click()
    URL.revokeObjectURL(url)
  }

  const handlePrintList = () => {
    const printWindow = window.open("", "_blank")
    if (!printWindow) return
    printWindow.document.write(`<html dir="rtl"><head><title>طلبات الاحتياجات</title><style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:8px;text-align:right}th{background:#f5f5f5}</style></head><body>
      <h1>طلبات الاحتياجات</h1><table><tr><th>الرقم</th><th>العنوان</th><th>القسم</th><th>الفئة</th><th>الأولوية</th><th>القيمة</th><th>الحالة</th></tr>
      ${filtered.map(r => `<tr><td>${r.id}</td><td>${r.title}</td><td>${r.department}</td><td>${r.category}</td><td>${r.priority}</td><td>${r.totalEstimate}</td><td>${r.status}</td></tr>`).join("")}
      </table></body></html>`)
    printWindow.document.close(); printWindow.print()
  }

  const getReqPrintContent = useCallback((r: Requisition) => {
    return () => {
      const fullHTML = buildRequisitionPrintHTML(r)
      const match = fullHTML.match(/<div class="print-page">([\s\S]*?)<div class="footer">/)
      return match ? match[1] : ""
    }
  }, [])

  return (
    <Layout title="طلبات الاحتياجات" subtitle="إنشاء ومتابعة طلبات الشراء مع مسار اعتماد بصري وربط أوامر الشراء">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>

        {/* ─── Enhanced KPI Row ─── */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={ClipboardList} variant="blue" />
          <StatCard title="بانتظار المراجعة" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="طلبات معتمدة" value={stats.approved} icon={FileCheck} variant="green" />
          <StatCard title="القيمة التقديرية" value={formatCurrency(stats.totalValue)} icon={ShoppingCart} variant="peach" />
          <Card className="p-3 flex flex-col items-center justify-center gap-1">
            <div className="flex items-center gap-1.5">
              <Timer className="h-4 w-4 text-info" />
              <span className="text-xs text-muted-foreground">متوسط دورة الاعتماد</span>
            </div>
            <span className="text-xl font-bold">{stats.avgCycleHours} <span className="text-xs font-normal text-muted-foreground">ساعة</span></span>
          </Card>
          <Card className="p-3 flex flex-col items-center justify-center gap-1">
            <div className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-primary" />
              <span className="text-xs text-muted-foreground">نسبة التحويل لـ PO</span>
            </div>
            <span className="text-xl font-bold">{stats.conversionRate}%</span>
            <Progress value={stats.conversionRate} className="h-1.5 w-full" />
          </Card>
        </motion.div>

        {/* ─── Filters ─── */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالعنوان أو الرقم أو القسم..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9" />
          </div>
          <Select value={filterStatus} onValueChange={v => { setFilterStatus(v); setPage(1) }}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="مسودة">مسودة</SelectItem>
              <SelectItem value="بانتظار المراجعة">بانتظار المراجعة</SelectItem>
              <SelectItem value="معتمد">معتمد</SelectItem>
              <SelectItem value="مرفوض">مرفوض</SelectItem>
              <SelectItem value="محول لأمر شراء">محول لأمر شراء</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCategory} onValueChange={v => { setFilterCategory(v); setPage(1) }}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الفئة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الفئات</SelectItem>
              <SelectItem value="تشغيلي">تشغيلي</SelectItem>
              <SelectItem value="أصل رأسمالي">أصل رأسمالي</SelectItem>
            </SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(!dateFrom && "text-muted-foreground")}><CalendarIcon className="h-4 w-4 ml-1" />{dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من"}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" /></PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(!dateTo && "text-muted-foreground")}><CalendarIcon className="h-4 w-4 ml-1" />{dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى"}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" /></PopoverContent>
          </Popover>
          <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
          <Button variant="outline" size="sm" onClick={handlePrintList}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
          <Button onClick={() => setShowNewDialog(true)}><Plus className="h-4 w-4 ml-1" /> طلب جديد</Button>
        </motion.div>

        {/* ─── Table ─── */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الرقم</TableHead>
                    <TableHead className="text-right">العنوان</TableHead>
                    <TableHead className="text-right">القسم</TableHead>
                    <TableHead className="text-right">الفئة</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">القيمة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">مرحلة الاعتماد</TableHead>
                    <TableHead className="text-right">أمر شراء</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right w-10">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map(r => {
                    const linkedPO = livePurchaseOrders.find(po => po.requisitionId === r.id)
                    return (
                      <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelectedReq(r)}>
                        <TableCell className="font-mono text-primary font-medium">{r.id}</TableCell>
                        <TableCell className="font-medium text-sm max-w-[200px] truncate">{r.title}</TableCell>
                        <TableCell className="text-sm">{r.department}</TableCell>
                        <TableCell><Badge variant="outline" className={r.category === "أصل رأسمالي" ? "border-primary/50 text-primary" : ""}>{r.category}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className={r.priority === "عاجل" ? "border-destructive/50 text-destructive" : ""}>{r.priority}</Badge></TableCell>
                        <TableCell className="font-medium">{formatCurrency(r.totalEstimate)}</TableCell>
                        <TableCell><Badge className={getRequisitionStatusColor(r.status)}>{r.status}</Badge></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {WORKFLOW_STAGES.map((stage, idx) => {
                              const stageIdx = WORKFLOW_STAGES.indexOf(r.approvalStage)
                              const isDone = idx <= stageIdx && r.status !== "مسودة"
                              return <div key={stage} className={cn("w-2 h-2 rounded-full", isDone ? "bg-success" : "bg-muted-foreground/20")} title={stage} />
                            })}
                          </div>
                        </TableCell>
                        <TableCell>
                          {linkedPO ? (
                            <Badge variant="outline" className="border-primary/50 text-primary font-mono text-[10px]">
                              <Link2 className="h-3 w-3 ml-1" />{linkedPO.id}
                            </Badge>
                          ) : <span className="text-muted-foreground text-xs">—</span>}
                        </TableCell>
                        <TableCell className="text-xs">{formatDate(r.createdAt)}</TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setSelectedReq(r)}
                            onEdit={r.status === "مسودة" ? () => setEditReq(r) : undefined}
                            onDelete={r.status === "مسودة" ? () => setDeleteReq(r) : undefined}
                            onAttachments={() => setAttachDialog(r)}
                            printConfig={{
                              title: `طلب احتياج - ${r.title}`,
                              formCode: r.id,
                              getContentHTML: getReqPrintContent(r),
                            }}
                            extraActions={[
                              { label: "نسخ الطلب", icon: <Copy className="h-4 w-4" />, onClick: () => handleCopy(r) },
                              ...(r.status === "مسودة" ? [{ label: "إرسال للمراجعة", icon: <ArrowRight className="h-4 w-4" />, onClick: () => handleSubmitForReview(r) }] : []),
                              ...(r.status === "معتمد" ? [{ label: "تحويل لأمر شراء", icon: <ArrowLeftRight className="h-4 w-4" />, onClick: () => setConvertReq(r) }] : []),
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {paginated.length === 0 && <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">لا توجد طلبات مطابقة</TableCell></TableRow>}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">صفحة {page} من {totalPages} ({filtered.length} سجل)</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
                    <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>التالي</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* ═══ New Requisition Dialog ═══ */}
        <RequisitionFormDialog open={showNewDialog} onOpenChange={setShowNewDialog} onSubmit={handleNewRequisition} nextId={nextId} />

        {/* ═══ View Detail Dialog — Enhanced ═══ */}
        <Dialog open={!!selectedReq} onOpenChange={() => setSelectedReq(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-0">
            {selectedReq && (() => {
              const history = mockApprovalHistory[selectedReq.id] || [{ stage: selectedReq.approvalStage, approver: selectedReq.requester, action: "إنشاء", date: selectedReq.createdAt }]
              const quotes = mockRFQQuotes.filter(q => q.requisitionId === selectedReq.id)
              const sm = mockSelectionMinutes.find(s => s.requisitionId === selectedReq.id)
              const linkedPOs = livePurchaseOrders.filter(po => po.requisitionId === selectedReq.id)

              return (
                <>
                  {/* ── Header with gradient ── */}
                  <div className="bg-gradient-to-l from-primary/10 via-primary/5 to-transparent border-b px-6 py-4">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-3 flex-wrap">
                        <span className="font-mono text-primary text-lg">{selectedReq.id}</span>
                        <Badge className={getRequisitionStatusColor(selectedReq.status)}>{selectedReq.status}</Badge>
                        <Badge variant="outline" className={selectedReq.category === "أصل رأسمالي" ? "border-primary/50 text-primary" : ""}>{selectedReq.category}</Badge>
                        <Badge variant="outline" className={selectedReq.priority === "عاجل" ? "border-destructive/50 text-destructive" : ""}>{selectedReq.priority}</Badge>
                        {linkedPOs.length > 0 && (
                          <Badge variant="outline" className="border-info/50 text-info font-mono">
                            <Link2 className="h-3 w-3 ml-1" />{linkedPOs[0].id}
                          </Badge>
                        )}
                      </DialogTitle>
                    </DialogHeader>
                    <h3 className="font-bold text-base mt-2">{selectedReq.title}</h3>

                    {/* ── Visual Workflow Map ── */}
                    <WorkflowMap currentStage={selectedReq.approvalStage} history={history} />
                  </div>

                  <div className="px-6 py-4">
                    <Tabs defaultValue="details">
                      <FormTabs
                        tabs={[
                          { id: "details", label: "البيانات", icon: FileText },
                          { id: "items", label: "الأصناف", icon: Package, badge: selectedReq.items.length },
                          { id: "workflow", label: "مسار الاعتماد", icon: GitBranch },
                          { id: "rfq", label: "عروض الأسعار", icon: Users, badge: quotes.length > 0 ? quotes.length : undefined },
                          { id: "po", label: "أمر الشراء", icon: ShoppingCart, badge: linkedPOs.length > 0 ? linkedPOs.length : undefined },
                        ]}
                        activeTab={"details"}
                        onTabChange={() => {}}
                      />

                      {/* Tab: Details */}
                      <TabsContent value="details" className="space-y-4 mt-4">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">القسم</span>
                            <p className="font-medium">{selectedReq.department}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">مقدم الطلب</span>
                            <p className="font-medium">{selectedReq.requester}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">تاريخ الإنشاء</span>
                            <p className="font-medium">{formatDate(selectedReq.createdAt)}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">القيمة التقديرية</span>
                            <p className="font-bold text-lg">{formatCurrency(selectedReq.totalEstimate)}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">توفر المخزون</span>
                            <p>{selectedReq.stockAvailable ? <Badge className="bg-success/15 text-success">متوفر جزئياً</Badge> : <Badge className="bg-muted text-muted-foreground">غير متوفر</Badge>}</p>
                          </div>
                          <div className="space-y-1">
                            <span className="text-xs text-muted-foreground">مرحلة الاعتماد</span>
                            <Badge variant="outline">{selectedReq.approvalStage}</Badge>
                          </div>
                        </div>
                        <Separator />
                        <div className="space-y-2">
                          <span className="text-xs text-muted-foreground font-semibold">المبرر</span>
                          <p className="text-sm bg-muted/30 p-3 rounded-lg border">{selectedReq.justification}</p>
                        </div>
                        {selectedReq.specifications && (
                          <div className="space-y-2">
                            <span className="text-xs text-muted-foreground font-semibold">المواصفات الفنية</span>
                            <p className="text-sm bg-muted/30 p-3 rounded-lg border">{selectedReq.specifications}</p>
                          </div>
                        )}
                      </TabsContent>

                      {/* Tab: Items */}
                      <TabsContent value="items" className="mt-4">
                        <Table>
                          <TableHeader><TableRow>
                            <TableHead className="text-right">#</TableHead>
                            <TableHead className="text-right">الصنف</TableHead>
                            <TableHead className="text-right">الكمية</TableHead>
                            <TableHead className="text-right">الوحدة</TableHead>
                            <TableHead className="text-right">السعر التقديري</TableHead>
                            <TableHead className="text-right">الإجمالي</TableHead>
                            <TableHead className="text-right">المخزون</TableHead>
                          </TableRow></TableHeader>
                          <TableBody>
                            {selectedReq.items.map((item, i) => {
                              const inv = inventoryItemsData.find(inv => inv.name.includes(item.name) || item.name.includes(inv.name))
                              return (
                                <TableRow key={i}>
                                  <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                                  <TableCell className="font-medium">{item.name}</TableCell>
                                  <TableCell>{item.quantity}</TableCell>
                                  <TableCell>{item.unit}</TableCell>
                                  <TableCell>{formatCurrency(item.estimatedPrice)}</TableCell>
                                  <TableCell className="font-bold">{formatCurrency(item.quantity * item.estimatedPrice)}</TableCell>
                                  <TableCell>{inv ? <span className={inv.currentStock >= item.quantity ? "text-success" : "text-destructive"}>{inv.currentStock} {inv.unit}</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                        <div className="flex items-center justify-between mt-3 pt-3 border-t">
                          <span className="text-sm text-muted-foreground">{selectedReq.items.length} صنف</span>
                          <span className="font-bold text-lg">الإجمالي: {formatCurrency(selectedReq.totalEstimate)}</span>
                        </div>
                      </TabsContent>

                      {/* Tab: Workflow (Approval History) */}
                      <TabsContent value="workflow" className="mt-4 space-y-4">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                          <Shield className="h-4 w-4 text-primary" />
                          سجل مسار الاعتماد
                        </div>
                        <ApprovalTimeline history={history} />

                        {/* SLA Info */}
                        {(() => {
                          const createdDate = new Date(selectedReq.createdAt)
                          const lastApproval = history.filter(h => h.action !== "بانتظار").slice(-1)[0]
                          const hoursElapsed = lastApproval ? Math.round((new Date(lastApproval.date).getTime() - createdDate.getTime()) / 3600000) : Math.round((Date.now() - createdDate.getTime()) / 3600000)
                          const slaBenchmark = 48
                          const isOverdue = hoursElapsed > slaBenchmark && selectedReq.status !== "معتمد" && selectedReq.status !== "محول لأمر شراء"

                          return (
                            <Card className={cn("border", isOverdue ? "border-destructive/30 bg-destructive/5" : "border-success/30 bg-success/5")}>
                              <CardContent className="p-3 flex items-center gap-3">
                                <Timer className={cn("h-5 w-5", isOverdue ? "text-destructive" : "text-success")} />
                                <div>
                                  <p className="text-sm font-medium">
                                    {selectedReq.status === "معتمد" || selectedReq.status === "محول لأمر شراء"
                                      ? `تم الاعتماد خلال ${hoursElapsed} ساعة`
                                      : `مضى ${hoursElapsed} ساعة منذ الإنشاء`
                                    }
                                  </p>
                                  <p className="text-xs text-muted-foreground">معيار SLA: {slaBenchmark} ساعة</p>
                                </div>
                                <div className="flex-1">
                                  <Progress value={Math.min((hoursElapsed / slaBenchmark) * 100, 100)} className="h-2" />
                                </div>
                              </CardContent>
                            </Card>
                          )
                        })()}
                      </TabsContent>

                      {/* Tab: RFQ Quotes */}
                      <TabsContent value="rfq" className="mt-4">
                        {quotes.length === 0 ? (
                          <p className="text-muted-foreground text-center py-8">لا توجد عروض أسعار مرتبطة بهذا الطلب</p>
                        ) : (
                          <div className="space-y-4">
                            <h4 className="font-bold text-sm">مقارنة العروض ({quotes.length} عروض)</h4>
                            <Table>
                              <TableHeader><TableRow>
                                <TableHead className="text-right">المورد</TableHead>
                                <TableHead className="text-right">المبلغ</TableHead>
                                <TableHead className="text-right">مدة التوريد</TableHead>
                                <TableHead className="text-right">شروط الدفع</TableHead>
                                <TableHead className="text-right">التقييم</TableHead>
                                <TableHead className="text-right">الحالة</TableHead>
                              </TableRow></TableHeader>
                              <TableBody>
                                {quotes.map(q => (
                                  <TableRow key={q.id} className={q.selected ? "bg-success/5" : ""}>
                                    <TableCell className="font-medium">{q.vendor}</TableCell>
                                    <TableCell className="font-bold">{formatCurrency(q.totalAmount)}</TableCell>
                                    <TableCell>{q.deliveryDays} يوم</TableCell>
                                    <TableCell>{q.paymentTerms}</TableCell>
                                    <TableCell>{"⭐".repeat(Math.round(q.rating))}</TableCell>
                                    <TableCell>{q.selected ? <Badge className="bg-success/15 text-success">مختار</Badge> : <Badge variant="outline">غير مختار</Badge>}</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                            {/* Cost Saving */}
                            {(() => {
                              const maxQuote = Math.max(...quotes.map(q => q.totalAmount))
                              const selectedQuote = quotes.find(q => q.selected)
                              if (!selectedQuote) return null
                              const saving = maxQuote - selectedQuote.totalAmount
                              const savingPct = Math.round((saving / maxQuote) * 100)
                              return saving > 0 ? (
                                <Card className="border-success/30 bg-success/5">
                                  <CardContent className="p-3 flex items-center gap-2 text-sm">
                                    <TrendingDown className="h-4 w-4 text-success" />
                                    <span>وفورات الاختيار: <strong className="text-success">{formatCurrency(saving)}</strong> ({savingPct}% أقل من أعلى عرض)</span>
                                  </CardContent>
                                </Card>
                              ) : null
                            })()}
                            {sm && (
                              <Card className="border-success/30 bg-success/5">
                                <CardContent className="p-4 space-y-2">
                                  <h5 className="font-bold text-sm flex items-center gap-2"><FileCheck className="h-4 w-4 text-success" />محضر اختيار المورد</h5>
                                  <div className="text-sm grid grid-cols-2 gap-2">
                                    <div><span className="text-muted-foreground">المورد المختار:</span> {sm.selectedVendor}</div>
                                    <div><span className="text-muted-foreground">تاريخ القرار:</span> {sm.date}</div>
                                    <div className="col-span-2"><span className="text-muted-foreground">المبرر:</span> {sm.justification}</div>
                                    <div className="col-span-2"><span className="text-muted-foreground">اللجنة:</span> {sm.committee.join("، ")}</div>
                                  </div>
                                </CardContent>
                              </Card>
                            )}
                          </div>
                        )}
                      </TabsContent>

                      {/* Tab: Linked PO */}
                      <TabsContent value="po" className="mt-4">
                        <LinkedPOCard requisitionId={selectedReq.id} purchaseOrders={livePurchaseOrders} />
                      </TabsContent>
                    </Tabs>
                  </div>

                  {/* ── Footer Actions ── */}
                  <div className="border-t px-6 py-3 flex items-center gap-2 flex-wrap bg-muted/20">
                    {selectedReq.status === "مسودة" && (
                      <Button onClick={() => handleSubmitForReview(selectedReq)} size="sm">
                        <ArrowRight className="h-4 w-4 ml-1" />إرسال للمراجعة
                      </Button>
                    )}
                    {selectedReq.status === "معتمد" && (
                      <>
                        <Button onClick={() => setConvertReq(selectedReq)} size="sm" className="bg-primary">
                          <ArrowLeftRight className="h-4 w-4 ml-1" />تحويل لأمر شراء
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setShowRFQDialog(selectedReq.id)}>
                          <Package className="h-4 w-4 ml-1" />عروض الأسعار
                        </Button>
                      </>
                    )}
                    {selectedReq.status === "مسودة" && (
                      <Button variant="outline" size="sm" onClick={() => { setSelectedReq(null); setEditReq(selectedReq) }}>
                        <Eye className="h-4 w-4 ml-1" />تعديل الطلب
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => handleCopy(selectedReq)}>
                      <Copy className="h-4 w-4 ml-1" />نسخ الطلب
                    </Button>
                  </div>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <RequisitionFormDialog open={!!editReq} onOpenChange={() => setEditReq(null)} onSubmit={handleEditSubmit} editData={editReq} nextId={editReq?.id || ""} />

        {/* Convert to PO Dialog */}
        <Dialog open={!!convertReq} onOpenChange={() => setConvertReq(null)}>
          <DialogContent>
            {convertReq && (
              <>
                <DialogHeader><DialogTitle>تحويل الطلب {convertReq.id} لأمر شراء</DialogTitle></DialogHeader>
                <div className="space-y-3 text-sm">
                  <p>سيتم تحويل الطلب <strong>{convertReq.title}</strong> إلى أمر شراء جديد.</p>
                  <div className="border rounded p-3 space-y-2 bg-muted/50">
                    <div><span className="text-muted-foreground">القيمة:</span> <strong>{formatCurrency(convertReq.totalEstimate)}</strong></div>
                    <div><span className="text-muted-foreground">الفئة:</span> {convertReq.category}</div>
                    <div><span className="text-muted-foreground">الأصناف:</span> {convertReq.items.length} صنف</div>
                  </div>
                  {mockRFQQuotes.filter(q => q.requisitionId === convertReq.id && q.selected).length === 0 && (
                    <Card className="border-warning/30 bg-warning/5"><CardContent className="p-3 text-sm"><AlertTriangle className="h-4 w-4 text-warning inline ml-1" />لم يتم تحديد مورد من عروض الأسعار بعد</CardContent></Card>
                  )}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setConvertReq(null)}>إلغاء</Button>
                  <Button onClick={handleConvertToPO}><ArrowLeftRight className="h-4 w-4 ml-1" />تأكيد التحويل</Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <ConfirmDialog open={!!deleteReq} onOpenChange={() => setDeleteReq(null)} title="حذف الطلب" description={`هل أنت متأكد من حذف الطلب ${deleteReq?.id}؟ لا يمكن التراجع عن هذا الإجراء.`} onConfirm={handleDelete} confirmText="حذف" variant="danger" />

        {/* Attachments Dialog */}
        {attachDialog && (
          <AttachmentDialog
            open={!!attachDialog}
            onOpenChange={() => setAttachDialog(null)}
            recordId={attachDialog.id}
            recordLabel={attachDialog.title}
            attachments={attachmentsMap[attachDialog.id] || []}
            onAttachmentsChange={(atts) => setAttachmentsMap(prev => ({ ...prev, [attachDialog.id]: atts }))}
          />
        )}

        <PageAIAnalysisPanel title="تحليلات طلبات الاحتياج" actions={reqAiActions} buildContext={buildReqContext} />
      </motion.div>
    </Layout>
  )
}
