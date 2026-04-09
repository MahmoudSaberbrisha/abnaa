import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Search, ShoppingBag, FileCheck, Truck, DollarSign, Plus, Download, Printer, Clock,
  CheckCircle, CalendarIcon, BarChart3, AlertTriangle, TrendingDown, XCircle, Eye,
  User, Building2, Package, FileText, ChevronLeft, ChevronRight, ArrowLeft,
  Timer, Copy, ExternalLink, Layers, ArrowRight, MapPin, Activity, Gauge, Box, CircleDot, ClipboardCheck
} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { format, differenceInDays } from "date-fns"
import { motion } from "framer-motion"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PurchaseOrderFormDialog } from "@/components/procurement/PurchaseOrderFormDialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { buildPurchaseOrderPrintHTML } from "@/utils/procurementPrintTemplates"
import { toast } from "sonner"
import { useNavigate } from "react-router-dom"
import {
  getPOStatusColor, getMatchStatusColor, formatCurrency, formatDate,
  type PurchaseOrder, type POItem, type RequisitionCategory
} from "@/utils/procurementHelpers"
import { usePurchaseOrders, usePurchaseRequisitions, useGoodsReceipts } from "@/hooks/useProcurementData"

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

const poAiActions: AIQuickAction[] = [
  { id: "otd", label: "تحليل OTD", icon: Truck, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل أداء التسليم في الموعد OTD وحدد الموردين المتأخرين" },
  { id: "delay", label: "توقعات التأخير", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "توقع أوامر الشراء المحتملة التأخير وقدم توصيات" },
  { id: "fulfillment", label: "تحليل الاستيفاء", icon: Package, color: "text-info", bgColor: "bg-info/10", prompt: "حلل معدلات استيفاء أوامر الشراء ونسب الاستلام الجزئي والكامل" },
  { id: "payment", label: "تحسين الدفع", icon: TrendingDown, color: "text-success", bgColor: "bg-success/10", prompt: "حلل شروط الدفع الحالية وقدم توصيات لتحسينها" },
]

const otdBadge = (status?: string) => {
  if (!status) return null
  const cls = status === "متأخر" ? "bg-destructive/15 text-destructive border-destructive/30" : status === "مبكر" ? "bg-success/15 text-success border-success/30" : "bg-primary/15 text-primary border-primary/30"
  return <Badge className={cls}>{status}</Badge>
}

// Inline OTD visual indicator
function OTDIndicator({ po }: { po: PurchaseOrder }) {
  if (!po.expectedDelivery) return <span className="text-muted-foreground text-xs">—</span>
  const now = Date.now()
  const created = new Date(po.createdAt).getTime()
  const expected = new Date(po.expectedDelivery).getTime()
  const actual = po.actualDelivery ? new Date(po.actualDelivery).getTime() : now
  const totalDuration = expected - created
  const elapsed = actual - created
  const pct = totalDuration > 0 ? Math.min(Math.round((elapsed / totalDuration) * 100), 150) : 0
  const daysRemaining = Math.round((expected - (po.actualDelivery ? actual : now)) / 86400000)
  const isLate = po.otdStatus === "متأخر" || (!po.actualDelivery && daysRemaining < 0)
  const isOnTime = po.otdStatus === "في الموعد" || po.otdStatus === "مبكر"

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="space-y-1 min-w-[100px]">
            <div className="flex items-center gap-1.5">
              {isLate ? (
                <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
              ) : isOnTime ? (
                <div className="w-2 h-2 rounded-full bg-success" />
              ) : (
                <div className="w-2 h-2 rounded-full bg-warning" />
              )}
              <span className={cn("text-[10px] font-medium", isLate ? "text-destructive" : isOnTime ? "text-success" : "text-warning")}>
                {po.otdStatus || (daysRemaining > 0 ? `${daysRemaining}d` : `${Math.abs(daysRemaining)}d-`)}
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className={cn("h-1.5 rounded-full transition-all", isLate ? "bg-destructive" : pct > 80 ? "bg-warning" : "bg-success")}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="text-xs">
          <p>المتوقع: {formatDate(po.expectedDelivery)}</p>
          {po.actualDelivery && <p>الفعلي: {formatDate(po.actualDelivery)}</p>}
          <p>{daysRemaining > 0 ? `متبقي ${daysRemaining} يوم` : `متأخر ${Math.abs(daysRemaining)} يوم`}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Fulfillment indicator showing received vs ordered
function FulfillmentBadge({ po, goodsReceipts = [] }: { po: PurchaseOrder; goodsReceipts?: any[] }) {
  const grns = goodsReceipts.filter(g => g.poId === po.id)
  if (grns.length === 0) {
    if (po.status === "ملغي") return <Badge variant="outline" className="text-[10px] text-muted-foreground">ملغي</Badge>
    return <Badge variant="outline" className="text-[10px] text-warning">بانتظار</Badge>
  }
  const totalOrdered = po.items.reduce((s, i) => s + i.quantity, 0)
  const totalReceived = grns.reduce((s, g) => s + (g.items?.reduce((ss, it) => ss + it.receivedQty, 0) || 0), 0)
  const pct = totalOrdered > 0 ? Math.round((totalReceived / totalOrdered) * 100) : 0
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-1.5">
            <div className="w-8 bg-muted rounded-full h-1.5 overflow-hidden">
              <div className={cn("h-1.5 rounded-full", pct >= 100 ? "bg-success" : pct > 0 ? "bg-warning" : "bg-muted-foreground")} style={{ width: `${Math.min(pct, 100)}%` }} />
            </div>
            <span className={cn("text-[10px] font-bold", pct >= 100 ? "text-success" : "text-warning")}>{pct}%</span>
          </div>
        </TooltipTrigger>
        <TooltipContent className="text-xs">
          <p>مستلم {totalReceived} من {totalOrdered} وحدة</p>
          <p>{grns.length} محضر استلام</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Supply chain tracker (visual pipeline)
function SupplyPipeline({ po, requisitions = [], goodsReceipts = [], threeWayMatches = [] }: { po: PurchaseOrder; requisitions?: any[]; goodsReceipts?: any[]; threeWayMatches?: any[] }) {
  const req = requisitions.find((r: any) => r.id === po.requisitionId)
  const grns = goodsReceipts.filter((g: any) => g.poId === po.id)
  const matches = threeWayMatches.filter((m: any) => m.poId === po.id)

  const stages = [
    { label: "طلب احتياج", code: po.requisitionId, done: !!req, icon: FileText, active: false },
    { label: "أمر شراء", code: po.id, done: true, icon: ShoppingBag, active: po.status === "صادر" || po.status === "مسودة" },
    { label: "استلام", code: grns.length > 0 ? `${grns.length} GRN` : "—", done: grns.length > 0, icon: Package, active: po.status === "مستلم جزئياً" },
    { label: "مطابقة", code: matches.length > 0 ? `${matches.filter(m => m.overallStatus === "مطابق").length}/${matches.length}` : "—", done: matches.some(m => m.overallStatus === "مطابق"), icon: CheckCircle, active: false },
    { label: "مكتمل", code: po.status === "مستلم بالكامل" ? "✓" : "—", done: po.status === "مستلم بالكامل", icon: CircleDot, active: false },
  ]

  return (
    <div className="flex items-center gap-1 w-full overflow-x-auto py-3">
      {stages.map((s, i) => (
        <div key={i} className="flex items-center">
          <div className={cn(
            "flex flex-col items-center gap-1 min-w-[80px]",
          )}>
            <div className={cn(
              "w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all",
              s.done ? "bg-success/15 border-success text-success" :
              s.active ? "bg-primary/15 border-primary text-primary animate-pulse" :
              "bg-muted border-muted-foreground/30 text-muted-foreground"
            )}>
              <s.icon className="h-4 w-4" />
            </div>
            <span className={cn("text-[10px] font-medium", s.done ? "text-success" : s.active ? "text-primary" : "text-muted-foreground")}>{s.label}</span>
            <span className="text-[9px] font-mono text-muted-foreground">{s.code}</span>
          </div>
          {i < stages.length - 1 && (
            <div className={cn("w-6 h-0.5 mx-0.5 mt-[-20px]", s.done ? "bg-success" : "bg-muted-foreground/20")} />
          )}
        </div>
      ))}
    </div>
  )
}

// GRN Detail card with quality/NCR info
function GRNDetailCard({ grn, onNavigate }: { grn: any; onNavigate: () => void }) {
  const totalOrdered = grn.items?.reduce((s, i) => s + i.orderedQty, 0) || 0
  const totalReceived = grn.items?.reduce((s, i) => s + i.receivedQty, 0) || 0
  const fulfillment = totalOrdered > 0 ? Math.round((totalReceived / totalOrdered) * 100) : 0
  const hasIssues = grn.items?.some(i => i.condition !== "جيد") || grn.ncrId

  return (
    <Card className={cn("border-muted hover:shadow-md transition-all", hasIssues && "border-warning/40")}>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            <span className="font-mono text-primary font-bold cursor-pointer hover:underline" onClick={onNavigate}>{grn.id}</span>
          </div>
          <div className="flex gap-2">
            <Badge className={getMatchStatusColor(grn.matchStatus)}>{grn.matchStatus}</Badge>
            <Badge className={grn.status === "مستلم بالكامل" ? "bg-success/15 text-success" : grn.status === "مرفوض" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning"}>{grn.status}</Badge>
          </div>
        </div>

        {/* Fulfillment bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-muted-foreground">نسبة الاستيفاء</span>
            <span className={cn("font-bold", fulfillment >= 100 ? "text-success" : "text-warning")}>{fulfillment}%</span>
          </div>
          <Progress value={fulfillment} className={cn("h-2", fulfillment >= 100 ? "[&>div]:bg-success" : "[&>div]:bg-warning")} />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div><span className="text-muted-foreground">تاريخ الاستلام:</span> <span className="font-medium">{formatDate(grn.receivedDate)}</span></div>
          <div><span className="text-muted-foreground">المستلم:</span> {grn.receivedBy || "—"}</div>
          <div><span className="text-muted-foreground">الفاتورة:</span> {grn.invoiceNumber || "—"}</div>
          <div><span className="text-muted-foreground">قيمة الفاتورة:</span> {grn.invoiceAmount ? formatCurrency(grn.invoiceAmount) : "—"}</div>
        </div>

        {/* Items with visual qty comparison */}
        {grn.items && grn.items.length > 0 && (
          <div className="space-y-2">
            {grn.items.map((it, i) => {
              const qtyPct = it.orderedQty > 0 ? Math.round((it.receivedQty / it.orderedQty) * 100) : 0
              const hasShortage = it.receivedQty < it.orderedQty
              return (
                <div key={i} className="flex items-center gap-3 text-xs border rounded-lg p-2">
                  <span className="font-medium flex-1">{it.name}</span>
                  <div className="flex items-center gap-2 min-w-[140px]">
                    <span className="text-muted-foreground">{it.receivedQty}/{it.orderedQty}</span>
                    <div className="w-16 bg-muted rounded-full h-1.5">
                      <div className={cn("h-1.5 rounded-full", qtyPct >= 100 ? "bg-success" : "bg-warning")} style={{ width: `${Math.min(qtyPct, 100)}%` }} />
                    </div>
                    {hasShortage && <AlertTriangle className="h-3 w-3 text-warning" />}
                  </div>
                  <Badge variant="outline" className={cn("text-[10px]", it.condition === "جيد" ? "text-success border-success/30" : "text-destructive border-destructive/30")}>
                    {it.condition}
                  </Badge>
                </div>
              )
            })}
          </div>
        )}

        <div className="flex items-center justify-between">
          {grn.ncrId && <Badge variant="outline" className="text-destructive border-destructive/30"><AlertTriangle className="h-3 w-3 ml-1" />NCR: {grn.ncrId}</Badge>}
          <Button size="sm" variant="ghost" className="text-xs mr-auto" onClick={onNavigate}>
            <ExternalLink className="h-3 w-3 ml-1" />عرض التفاصيل الكاملة
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default function PurchaseOrders() {
  const navigate = useNavigate()
  const { data: dbPOs = [] } = usePurchaseOrders()
  const { data: dbReqs = [] } = usePurchaseRequisitions()
  const { data: dbGRNs = [] } = useGoodsReceipts()

  const initialPOs = useMemo(() => dbPOs.map((o: any) => ({
    id: o.po_number || o.id, requisitionId: o.pr_id || "", vendor: o.vendor || "",
    items: (o.items as any[]) || [], status: o.status || "مسودة", totalAmount: o.total_amount || 0,
    createdAt: o.created_at || "", expectedDelivery: o.expected_delivery || "",
    actualDelivery: o.actual_delivery || undefined, paymentTerms: o.payment_terms || "",
    approvedBy: o.approved_by || "", category: o.category || "تشغيلي", otdStatus: o.otd_status || undefined,
  } as PurchaseOrder)), [dbPOs])

  const mockRequisitions = useMemo(() => dbReqs.map((r: any) => ({
    id: r.pr_number || r.id, title: r.title || "", department: r.department || "",
    requester: r.requester || "", priority: r.priority || "عادي", status: r.status || "مسودة",
    category: r.category || "تشغيلي", justification: r.justification || "", createdAt: r.created_at || "",
    approvalStage: r.approval_stage || "معد", totalEstimate: r.total_estimate || 0, items: (r.items as any[]) || [],
  })), [dbReqs])

  const mockGoodsReceipts = useMemo(() => dbGRNs.map((g: any) => ({
    id: g.grn_number || g.id, poId: g.po_id || "", vendor: g.vendor || "",
    receivedDate: g.receipt_date || "", receivedBy: g.received_by || "",
    status: g.status || "بانتظار الاستلام", items: (g.items as any[]) || [],
    invoiceNumber: g.invoice_number || "", matchStatus: g.match_status || "بانتظار الفاتورة",
  } as any)), [dbGRNs])

  const mockThreeWayMatches: any[] = []

  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  useMemo(() => { if (initialPOs.length > 0) setOrders(initialPOs) }, [initialPOs])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterOTD, setFilterOTD] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null)
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [editPO, setEditPO] = useState<PurchaseOrder | null>(null)
  const [cancelPO, setCancelPO] = useState<PurchaseOrder | null>(null)
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()
  const [page, setPage] = useState(1)
  const perPage = 10
  const [attachDialog, setAttachDialog] = useState<PurchaseOrder | null>(null)
  const [attachmentsMap, setAttachmentsMap] = useState<Record<string, AttachmentInfo[]>>({})
  const [viewMode, setViewMode] = useState<"table" | "cards">("table")

  const filtered = useMemo(() => orders.filter(o => {
    const matchSearch = o.id.includes(search) || o.vendor.includes(search) || o.requisitionId.includes(search)
    const matchStatus = filterStatus === "all" || o.status === filterStatus
    const matchOTD = filterOTD === "all" || o.otdStatus === filterOTD
    const matchCat = filterCategory === "all" || o.category === filterCategory
    const matchFrom = !dateFrom || new Date(o.createdAt) >= dateFrom
    const matchTo = !dateTo || new Date(o.createdAt) <= dateTo
    return matchSearch && matchStatus && matchOTD && matchCat && matchFrom && matchTo
  }), [orders, search, filterStatus, filterOTD, filterCategory, dateFrom, dateTo])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  const stats = useMemo(() => {
    const otdOrders = orders.filter(o => o.otdStatus)
    const onTimeOrders = otdOrders.filter(o => o.otdStatus === "في الموعد" || o.otdStatus === "مبكر")
    const lateOrders = otdOrders.filter(o => o.otdStatus === "متأخر")
    const cycleData = orders.filter(o => o.actualDelivery).map(o =>
      Math.round((new Date(o.actualDelivery!).getTime() - new Date(o.createdAt).getTime()) / 86400000)
    )
    const avgCycle = cycleData.length ? Math.round(cycleData.reduce((a, b) => a + b, 0) / cycleData.length) : 0
    // Fulfillment rate
    const fulfilledPOs = orders.filter(o => o.status === "مستلم بالكامل" || o.status === "مستلم جزئياً")
    const totalGRNs = mockGoodsReceipts.filter(g => orders.some(o => o.id === g.poId)).length
    return {
      total: orders.length,
      active: orders.filter(o => o.status === "صادر").length,
      totalValue: orders.reduce((s, o) => s + o.totalAmount, 0),
      received: orders.filter(o => o.status === "مستلم بالكامل").length,
      partial: orders.filter(o => o.status === "مستلم جزئياً").length,
      draft: orders.filter(o => o.status === "مسودة").length,
      cancelled: orders.filter(o => o.status === "ملغي").length,
      otdRate: otdOrders.length ? Math.round(onTimeOrders.length / otdOrders.length * 100) : 0,
      lateCount: lateOrders.length,
      avgCycle,
      fulfillmentRate: orders.length > 0 ? Math.round(fulfilledPOs.length / orders.filter(o => o.status !== "مسودة" && o.status !== "ملغي").length * 100) : 0,
      totalGRNs,
    }
  }, [orders])

  const buildPOContext = useCallback((actionId: string) => {
    return `إجمالي الأوامر: ${orders.length}\nنشطة: ${stats.active}\nالقيمة: ${formatCurrency(stats.totalValue)}\nOTD: ${stats.otdRate}%\nمتأخرة: ${stats.lateCount}\nCycle Time: ${stats.avgCycle} يوم\nمعدل الاستيفاء: ${stats.fulfillmentRate}%\nمحاضر الاستلام: ${stats.totalGRNs}\nالأوامر:\n${orders.map(o => `${o.id} - ${o.vendor} - ${formatCurrency(o.totalAmount)} - ${o.status} - OTD: ${o.otdStatus || "N/A"} - GRNs: ${mockGoodsReceipts.filter(g => g.poId === o.id).length}`).join("\n")}`
  }, [orders, stats])

  const handleNewPO = (data: Omit<PurchaseOrder, "id">) => {
    const newPO: PurchaseOrder = { id: `PO-${String(orders.length + 1).padStart(3, "0")}`, ...data }
    setOrders(prev => [newPO, ...prev])
    setShowNewDialog(false)
    toast.success(`تم إنشاء أمر الشراء ${newPO.id}`)
  }

  const handleEditPO = (data: Omit<PurchaseOrder, "id">) => {
    if (!editPO) return
    setOrders(prev => prev.map(o => o.id === editPO.id ? { ...o, ...data } : o))
    setEditPO(null)
    toast.success("تم حفظ التعديلات")
  }

  const handleIssuePO = (po: PurchaseOrder) => {
    setOrders(prev => prev.map(o => o.id === po.id ? { ...o, status: "صادر" as const, approvedBy: "سعد محمد الحربي" } : o))
    setSelectedPO(null)
    toast.success(`تم إصدار أمر الشراء ${po.id}`)
  }

  const handleCancelPO = () => {
    if (!cancelPO) return
    setOrders(prev => prev.map(o => o.id === cancelPO.id ? { ...o, status: "ملغي" as const } : o))
    setCancelPO(null)
    toast.error(`تم إلغاء أمر الشراء ${cancelPO.id}`)
  }

  const handleDuplicatePO = (po: PurchaseOrder) => {
    const dup: PurchaseOrder = {
      ...po,
      id: `PO-${String(orders.length + 1).padStart(3, "0")}`,
      status: "مسودة",
      createdAt: new Date().toISOString(),
      actualDelivery: undefined,
      otdStatus: undefined,
      approvedBy: "",
    }
    setOrders(prev => [dup, ...prev])
    toast.success(`تم نسخ أمر الشراء → ${dup.id}`)
  }

  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const headers = "رقم أمر الشراء,رقم الطلب,المورد,الفئة,القيمة,الحالة,التسليم المتوقع,التسليم الفعلي,OTD,شروط الدفع,محاضر الاستلام\n"
    const rows = filtered.map(o => {
      const grnCount = mockGoodsReceipts.filter(g => g.poId === o.id).length
      return `${o.id},${o.requisitionId},${o.vendor},${o.category},${o.totalAmount},${o.status},${o.expectedDelivery?.split("T")[0] || ""},${o.actualDelivery?.split("T")[0] || ""},${o.otdStatus || ""},${o.paymentTerms},${grnCount}`
    }).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "purchase-orders.csv"; a.click()
    toast.success("تم تصدير CSV")
  }

  const handlePrintList = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>أوامر الشراء</title><style>
      body{font-family:'Segoe UI',Arial;padding:30px;color:#1a1a1a}
      .header{text-align:center;margin-bottom:25px;border-bottom:3px solid #4a7c59;padding-bottom:12px}
      .header h1{color:#4a7c59;margin:0 0 5px;font-size:20px} .header p{color:#666;margin:0;font-size:12px}
      .logo{font-size:22px;font-weight:bold;color:#4a7c59;margin-bottom:4px}
      .stats{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:16px}
      .stat{border:1px solid #e5e7eb;border-radius:6px;padding:8px;text-align:center}
      .stat-val{font-size:18px;font-weight:bold;color:#4a7c59} .stat-label{font-size:10px;color:#666}
      table{width:100%;border-collapse:collapse;margin:12px 0}
      th,td{border:1px solid #e5e7eb;padding:6px 8px;text-align:right;font-size:11px}
      th{background:#f0f5f1;font-weight:600;color:#4a7c59}
      .badge{display:inline-block;padding:2px 6px;border-radius:4px;font-size:10px}
      .bg-success{background:#dcfce7;color:#166534} .bg-warning{background:#fef3c7;color:#92400e} .bg-danger{background:#fee2e2;color:#991b1b} .bg-muted{background:#f3f4f6;color:#6b7280} .bg-primary{background:#e0f2e9;color:#2d5a3f}
      @media print{body{padding:15px}}
    </style></head><body>
      <div class="header">
        <div class="logo">جمعية أبناء</div>
        <h1>سجل أوامر الشراء مع تتبع التوريد</h1>
        <p>التاريخ: ${new Date().toLocaleDateString("ar-SA")} | عدد السجلات: ${filtered.length}</p>
      </div>
      <div class="stats">
        <div class="stat"><div class="stat-val">${stats.total}</div><div class="stat-label">إجمالي</div></div>
        <div class="stat"><div class="stat-val">${stats.active}</div><div class="stat-label">نشطة</div></div>
        <div class="stat"><div class="stat-val">${stats.received}</div><div class="stat-label">مستلم</div></div>
        <div class="stat"><div class="stat-val">${formatCurrency(stats.totalValue)}</div><div class="stat-label">القيمة</div></div>
        <div class="stat"><div class="stat-val">${stats.otdRate}%</div><div class="stat-label">OTD</div></div>
        <div class="stat"><div class="stat-val">${stats.fulfillmentRate}%</div><div class="stat-label">الاستيفاء</div></div>
      </div>
      <table><tr><th>#</th><th>رقم PO</th><th>رقم الطلب</th><th>المورد</th><th>القيمة</th><th>الحالة</th><th>المتوقع</th><th>الفعلي</th><th>OTD</th><th>GRNs</th></tr>
      ${filtered.map((o, i) => {
        const statusCls = o.status === "مستلم بالكامل" ? "bg-success" : o.status === "صادر" ? "bg-primary" : o.status === "مستلم جزئياً" ? "bg-warning" : o.status === "ملغي" ? "bg-danger" : "bg-muted"
        const otdCls = o.otdStatus === "متأخر" ? "bg-danger" : o.otdStatus ? "bg-success" : "bg-muted"
        const grnCount = mockGoodsReceipts.filter(g => g.poId === o.id).length
        return `<tr><td>${i + 1}</td><td>${o.id}</td><td>${o.requisitionId}</td><td>${o.vendor}</td><td>${formatCurrency(o.totalAmount)}</td><td><span class="badge ${statusCls}">${o.status}</span></td><td>${formatDate(o.expectedDelivery)}</td><td>${o.actualDelivery ? formatDate(o.actualDelivery) : "—"}</td><td><span class="badge ${otdCls}">${o.otdStatus || "—"}</span></td><td>${grnCount}</td></tr>`
      }).join("")}
      </table></body></html>`)
    w.document.close(); w.print()
  }

  const getPOPrintContent = useCallback((po: PurchaseOrder) => {
    return () => {
      const fullHTML = buildPurchaseOrderPrintHTML(po)
      const match = fullHTML.match(/<div class="print-page">([\s\S]*?)<div class="footer">/)
      return match ? match[1] : ""
    }
  }, [])

  const clearFilters = () => { setSearch(""); setFilterStatus("all"); setFilterOTD("all"); setFilterCategory("all"); setDateFrom(undefined); setDateTo(undefined); setPage(1) }
  const hasFilters = search || filterStatus !== "all" || filterOTD !== "all" || filterCategory !== "all" || dateFrom || dateTo

  const getDeliveryTimeline = (po: PurchaseOrder) => {
    const created = new Date(po.createdAt).getTime()
    const expected = new Date(po.expectedDelivery).getTime()
    const actual = po.actualDelivery ? new Date(po.actualDelivery).getTime() : Date.now()
    const totalRange = expected - created
    const elapsed = actual - created
    const pct = totalRange > 0 ? Math.min(Math.round((elapsed / totalRange) * 100), 150) : 0
    const daysRemaining = Math.round((expected - Date.now()) / 86400000)
    return { pct: Math.min(pct, 100), overPct: Math.max(pct - 100, 0), daysRemaining }
  }

  return (
    <Layout title="أوامر الشراء" subtitle="إنشاء ومتابعة أوامر الشراء مع تتبع التوريد وربط محاضر الاستلام">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>
        {/* KPIs */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          <StatCard title="إجمالي الأوامر" value={stats.total} icon={ShoppingBag} variant="blue" />
          <StatCard title="أوامر نشطة" value={stats.active} icon={Truck} variant="yellow" />
          <StatCard title="مستلم بالكامل" value={stats.received} icon={FileCheck} variant="green" />
          <StatCard title="إجمالي القيمة" value={formatCurrency(stats.totalValue)} icon={DollarSign} variant="peach" />
          <StatCard title="نسبة OTD" value={`${stats.otdRate}%`} icon={Clock} variant={stats.otdRate >= 80 ? "green" : "yellow"}
            trend={{ value: stats.otdRate >= 80 ? "ممتاز" : "تحسين", isPositive: stats.otdRate >= 80 }} />
          <StatCard title="معدل الاستيفاء" value={`${stats.fulfillmentRate}%`} icon={Package} variant="green"
            subStats={[{ label: "محاضر استلام", value: stats.totalGRNs }]} />
          <StatCard title="Cycle Time" value={`${stats.avgCycle} يوم`} icon={Timer} variant="blue" />
        </motion.div>

        {/* Late Orders Alert */}
        {stats.lateCount > 0 && (
          <motion.div variants={itemVariants}>
            <Card className="border-destructive/30 bg-destructive/5">
              <CardContent className="pt-4">
                <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive animate-pulse" />
                  أوامر متأخرة عن الموعد ({stats.lateCount})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {orders.filter(o => o.otdStatus === "متأخر").map(o => {
                    const daysLate = o.actualDelivery ? differenceInDays(new Date(o.actualDelivery), new Date(o.expectedDelivery)) : differenceInDays(new Date(), new Date(o.expectedDelivery))
                    return (
                      <Badge key={o.id} variant="outline" className="border-destructive/50 text-destructive cursor-pointer hover:bg-destructive/10 transition-colors"
                        onClick={() => setSelectedPO(o)}>
                        {o.id} — {o.vendor} (متأخر {Math.abs(daysLate)} يوم)
                      </Badge>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Filters */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم أو المورد أو رقم الطلب..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9" />
          </div>
          <Select value={filterStatus} onValueChange={v => { setFilterStatus(v); setPage(1) }}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="مسودة">مسودة ({stats.draft})</SelectItem>
              <SelectItem value="صادر">صادر ({stats.active})</SelectItem>
              <SelectItem value="مستلم جزئياً">مستلم جزئياً ({stats.partial})</SelectItem>
              <SelectItem value="مستلم بالكامل">مستلم بالكامل ({stats.received})</SelectItem>
              <SelectItem value="ملغي">ملغي ({stats.cancelled})</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterOTD} onValueChange={v => { setFilterOTD(v); setPage(1) }}>
            <SelectTrigger className="w-[120px]"><SelectValue placeholder="OTD" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل OTD</SelectItem>
              <SelectItem value="مبكر">مبكر</SelectItem>
              <SelectItem value="في الموعد">في الموعد</SelectItem>
              <SelectItem value="متأخر">متأخر</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterCategory} onValueChange={v => { setFilterCategory(v); setPage(1) }}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="الفئة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الفئات</SelectItem>
              <SelectItem value="تشغيلي">تشغيلي</SelectItem>
              <SelectItem value="أصل رأسمالي">رأسمالي</SelectItem>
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
          {hasFilters && <Button variant="ghost" size="sm" onClick={clearFilters}>مسح الفلاتر</Button>}
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={handlePrintList}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
            <Button onClick={() => setShowNewDialog(true)}><Plus className="h-4 w-4 ml-1" />أمر شراء جديد</Button>
          </div>
        </motion.div>

        {/* Table */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-lg flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  سجل أوامر الشراء
                  <Badge variant="secondary">{filtered.length} سجل</Badge>
                </h3>
              </div>
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="text-right">رقم PO</TableHead>
                  <TableHead className="text-right">رقم الطلب</TableHead>
                  <TableHead className="text-right">المورد</TableHead>
                  <TableHead className="text-right">القيمة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">تتبع التسليم</TableHead>
                  <TableHead className="text-right">الاستيفاء</TableHead>
                  <TableHead className="text-right">GRNs</TableHead>
                  <TableHead className="text-right">الدفع</TableHead>
                  <TableHead className="text-right w-10">إجراءات</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {paginated.map(o => {
                    const grnCount = mockGoodsReceipts.filter(g => g.poId === o.id).length
                    return (
                      <TableRow key={o.id} className="hover:bg-muted/50">
                        <TableCell className="font-mono text-primary font-bold cursor-pointer hover:underline" onClick={() => setSelectedPO(o)}>{o.id}</TableCell>
                        <TableCell className="font-mono text-xs cursor-pointer hover:underline text-muted-foreground" onClick={() => navigate("/procurement/requisitions")}>{o.requisitionId}</TableCell>
                        <TableCell className="font-medium text-sm max-w-[150px] truncate">{o.vendor}</TableCell>
                        <TableCell className="font-bold text-sm">{formatCurrency(o.totalAmount)}</TableCell>
                        <TableCell><Badge className={cn("text-[10px]", getPOStatusColor(o.status))}>{o.status}</Badge></TableCell>
                        <TableCell><OTDIndicator po={o} /></TableCell>
                        <TableCell><FulfillmentBadge po={o} /></TableCell>
                        <TableCell>
                          {grnCount > 0 ? (
                            <Badge variant="outline" className="text-[10px] cursor-pointer hover:bg-primary/10 transition-colors"
                              onClick={() => setSelectedPO(o)}>
                              <Package className="h-3 w-3 ml-0.5" />{grnCount}
                            </Badge>
                          ) : <span className="text-muted-foreground text-[10px]">—</span>}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[80px] truncate">{o.paymentTerms}</TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setSelectedPO(o)}
                            onEdit={o.status === "مسودة" ? () => setEditPO(o) : undefined}
                            onDelete={(o.status === "مسودة" || o.status === "صادر") ? () => setCancelPO(o) : undefined}
                            onAttachments={() => setAttachDialog(o)}
                            printConfig={{
                              title: `أمر شراء - ${o.vendor}`,
                              formCode: o.id,
                              getContentHTML: getPOPrintContent(o),
                            }}
                            extraActions={[
                              { label: "نسخ أمر الشراء", icon: <Copy className="h-4 w-4" />, onClick: () => handleDuplicatePO(o) },
                              ...(o.status === "صادر" ? [{ label: "عرض الاستلام", icon: <Package className="h-4 w-4" />, onClick: () => navigate("/procurement/receiving") }] : []),
                              ...(o.status === "مسودة" || o.status === "صادر" ? [{ label: "إلغاء الأمر", icon: <XCircle className="h-4 w-4" />, onClick: () => setCancelPO(o), destructive: true }] : []),
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {paginated.length === 0 && <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد أوامر شراء مطابقة</TableCell></TableRow>}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">صفحة {page} من {totalPages} ({filtered.length} سجل)</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronRight className="h-4 w-4" /></Button>
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                      <Button key={p} size="sm" variant={page === p ? "default" : "outline"} onClick={() => setPage(p)}>{p}</Button>
                    ))}
                    <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronLeft className="h-4 w-4" /></Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* View PO Detail — Enhanced with Supply Tracking */}
        <Dialog open={!!selectedPO} onOpenChange={() => setSelectedPO(null)}>
          <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
            {selectedPO && (() => {
              const req = mockRequisitions.find(r => r.id === selectedPO.requisitionId)
              const grns = mockGoodsReceipts.filter(g => g.poId === selectedPO.id)
              const matches = mockThreeWayMatches.filter(m => m.poId === selectedPO.id)
              const timeline = getDeliveryTimeline(selectedPO)
              const totalOrdered = selectedPO.items.reduce((s, i) => s + i.quantity, 0)
              const totalReceived = grns.reduce((s, g) => s + (g.items?.reduce((ss, it) => ss + it.receivedQty, 0) || 0), 0)
              const overallFulfillment = totalOrdered > 0 ? Math.round((totalReceived / totalOrdered) * 100) : 0

              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 flex-wrap">
                      <ShoppingBag className="h-5 w-5 text-primary" />
                      <span className="font-mono text-primary text-lg">{selectedPO.id}</span>
                      <Badge className={getPOStatusColor(selectedPO.status)}>{selectedPO.status}</Badge>
                      {otdBadge(selectedPO.otdStatus)}
                      <Badge variant="outline" className={selectedPO.category === "أصل رأسمالي" ? "border-primary/50 text-primary" : ""}>{selectedPO.category}</Badge>
                    </DialogTitle>
                  </DialogHeader>

                  {/* Supply Chain Pipeline */}
                  <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="pt-3 pb-2">
                      <p className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1"><Activity className="h-3 w-3" />مسار سلسلة التوريد</p>
                      <SupplyPipeline po={selectedPO} />
                    </CardContent>
                  </Card>

                  <Tabs defaultValue="details">
                    <FormTabs
                      tabs={[
                        { id: "details", label: "بيانات الأمر", icon: FileCheck },
                        { id: "items", label: `الأصناف (${selectedPO.items.length})`, icon: Package },
                        { id: "delivery", label: "التسليم وOTD", icon: Truck },
                        { id: "receiving", label: `محاضر الاستلام (${grns.length})`, icon: ClipboardCheck },
                        { id: "matching", label: `المطابقة (${matches.length})`, icon: CheckCircle },
                      ]}
                      activeTab={"details"}
                      onTabChange={() => {}}
                    />

                    <TabsContent value="details" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                        <div className="flex items-start gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div><p className="text-muted-foreground text-xs">المورد</p><p className="font-medium">{selectedPO.vendor}</p></div>
                        </div>
                        <div className="flex items-start gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <p className="text-muted-foreground text-xs">رقم الطلب</p>
                            <p className="font-mono text-primary cursor-pointer hover:underline" onClick={() => { setSelectedPO(null); navigate("/procurement/requisitions") }}>{selectedPO.requisitionId}</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2">
                          <User className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div><p className="text-muted-foreground text-xs">المعتمد</p><p className="font-medium">{selectedPO.approvedBy || "—"}</p></div>
                        </div>
                        <div className="flex items-start gap-2">
                          <DollarSign className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div><p className="text-muted-foreground text-xs">شروط الدفع</p><p className="font-medium">{selectedPO.paymentTerms}</p></div>
                        </div>
                        <div className="flex items-start gap-2">
                          <Truck className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div><p className="text-muted-foreground text-xs">شروط التوريد</p><p className="font-medium">{selectedPO.deliveryTerms || "—"}</p></div>
                        </div>
                        <div className="flex items-start gap-2">
                          <CalendarIcon className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div><p className="text-muted-foreground text-xs">تاريخ الإنشاء</p><p className="font-medium">{formatDate(selectedPO.createdAt)}</p></div>
                        </div>
                      </div>

                      {req && (
                        <>
                          <Separator />
                          <div className="bg-muted/30 rounded-lg p-3">
                            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1"><ExternalLink className="h-3 w-3" />ملخص طلب الاحتياج المرتبط</p>
                            <div className="grid grid-cols-3 gap-3 text-xs">
                              <div><span className="text-muted-foreground">العنوان:</span> <span className="font-medium">{req.title}</span></div>
                              <div><span className="text-muted-foreground">القسم:</span> {req.department}</div>
                              <div><span className="text-muted-foreground">القيمة التقديرية:</span> <span className="font-bold">{formatCurrency(req.totalEstimate)}</span></div>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Summary Cards */}
                      <div className="grid grid-cols-3 gap-3">
                        <Card className="bg-primary/5 border-primary/20">
                          <CardContent className="p-3 text-center">
                            <p className="text-xs text-muted-foreground">قيمة الأمر</p>
                            <p className="text-xl font-bold text-primary">{formatCurrency(selectedPO.totalAmount)}</p>
                          </CardContent>
                        </Card>
                        <Card className={cn("border-muted", overallFulfillment >= 100 ? "bg-success/5 border-success/20" : "bg-warning/5 border-warning/20")}>
                          <CardContent className="p-3 text-center">
                            <p className="text-xs text-muted-foreground">نسبة الاستيفاء</p>
                            <p className={cn("text-xl font-bold", overallFulfillment >= 100 ? "text-success" : "text-warning")}>{overallFulfillment}%</p>
                          </CardContent>
                        </Card>
                        <Card className="bg-muted/30">
                          <CardContent className="p-3 text-center">
                            <p className="text-xs text-muted-foreground">محاضر الاستلام</p>
                            <p className="text-xl font-bold">{grns.length}</p>
                          </CardContent>
                        </Card>
                      </div>

                      <div className="flex gap-2 flex-wrap">
                        <Button size="sm" variant="outline" onClick={() => { setSelectedPO(null); navigate("/procurement/requisitions") }}>
                          <FileText className="h-3.5 w-3.5 ml-1" />عرض طلب الاحتياج
                        </Button>
                        {grns.length > 0 && (
                          <Button size="sm" variant="outline" onClick={() => { setSelectedPO(null); navigate("/procurement/receiving") }}>
                            <Package className="h-3.5 w-3.5 ml-1" />عرض محاضر الاستلام ({grns.length})
                          </Button>
                        )}
                      </div>
                    </TabsContent>

                    <TabsContent value="items" className="mt-4">
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead className="text-right">#</TableHead>
                          <TableHead className="text-right">الصنف</TableHead>
                          <TableHead className="text-right">الكمية</TableHead>
                          <TableHead className="text-right">مستلم</TableHead>
                          <TableHead className="text-right">الاستيفاء</TableHead>
                          <TableHead className="text-right">الوحدة</TableHead>
                          <TableHead className="text-right">سعر الوحدة</TableHead>
                          <TableHead className="text-right">الإجمالي</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {selectedPO.items.map((item, i) => {
                            const received = grns.reduce((s, g) => s + (g.items?.find(it => it.name === item.name)?.receivedQty || 0), 0)
                            const itemFulfill = item.quantity > 0 ? Math.round((received / item.quantity) * 100) : 0
                            return (
                              <TableRow key={i}>
                                <TableCell className="font-mono text-xs text-muted-foreground">{i + 1}</TableCell>
                                <TableCell className="font-medium">{item.name}</TableCell>
                                <TableCell>{item.quantity}</TableCell>
                                <TableCell className={cn("font-medium", received < item.quantity ? "text-warning" : "text-success")}>{received}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1.5">
                                    <div className="w-12 bg-muted rounded-full h-1.5">
                                      <div className={cn("h-1.5 rounded-full", itemFulfill >= 100 ? "bg-success" : "bg-warning")} style={{ width: `${Math.min(itemFulfill, 100)}%` }} />
                                    </div>
                                    <span className="text-[10px] font-medium">{itemFulfill}%</span>
                                  </div>
                                </TableCell>
                                <TableCell>{item.unit}</TableCell>
                                <TableCell>{formatCurrency(item.unitPrice)}</TableCell>
                                <TableCell className="font-bold">{formatCurrency(item.total)}</TableCell>
                              </TableRow>
                            )
                          })}
                          <TableRow className="bg-muted/30 font-bold">
                            <TableCell colSpan={7} className="text-left">الإجمالي الكلي</TableCell>
                            <TableCell className="text-primary text-lg">{formatCurrency(selectedPO.totalAmount)}</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TabsContent>

                    <TabsContent value="delivery" className="mt-4 space-y-4">
                      <Card className="border-muted">
                        <CardContent className="pt-4 space-y-4">
                          <h4 className="font-bold text-sm flex items-center gap-2"><Timer className="h-4 w-4 text-primary" />مخطط التسليم الزمني</h4>

                          {/* Visual Timeline */}
                          <div className="relative">
                            <div className="flex items-center justify-between mb-6">
                              {[
                                { label: "الإنشاء", date: formatDate(selectedPO.createdAt), icon: FileText, done: true },
                                { label: "الإصدار", date: selectedPO.approvedBy ? "تم" : "—", icon: CheckCircle, done: !!selectedPO.approvedBy },
                                { label: "التسليم المتوقع", date: formatDate(selectedPO.expectedDelivery), icon: CalendarIcon, done: !!selectedPO.actualDelivery },
                                { label: "التسليم الفعلي", date: selectedPO.actualDelivery ? formatDate(selectedPO.actualDelivery) : "لم يتم", icon: Truck, done: !!selectedPO.actualDelivery },
                              ].map((step, i, arr) => (
                                <div key={i} className="flex flex-col items-center gap-1 relative flex-1">
                                  <div className={cn("w-8 h-8 rounded-full flex items-center justify-center border-2",
                                    step.done ? "bg-success/15 border-success text-success" : "bg-muted border-muted-foreground/30 text-muted-foreground"
                                  )}>
                                    <step.icon className="h-3.5 w-3.5" />
                                  </div>
                                  <span className="text-[10px] font-medium">{step.label}</span>
                                  <span className="text-[9px] text-muted-foreground">{step.date}</span>
                                  {i < arr.length - 1 && (
                                    <div className={cn("absolute top-4 right-[-50%] w-full h-0.5", step.done ? "bg-success" : "bg-muted-foreground/20")} style={{ right: '-50%', width: '100%', zIndex: 0 }} />
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <Progress
                              value={timeline.pct}
                              className={cn("h-3", timeline.overPct > 0 ? "[&>div]:bg-destructive" : "[&>div]:bg-primary")}
                            />
                            <div className="flex justify-between text-[10px]">
                              <span className="text-muted-foreground">{timeline.pct}% من الزمن المتوقع</span>
                              {timeline.daysRemaining > 0
                                ? <span className="text-success">متبقي {timeline.daysRemaining} يوم</span>
                                : <span className="text-destructive">متأخر {Math.abs(timeline.daysRemaining)} يوم</span>
                              }
                            </div>
                          </div>

                          {selectedPO.otdStatus && (
                            <div className={cn("flex items-center justify-between p-3 rounded-lg",
                              selectedPO.otdStatus === "متأخر" ? "bg-destructive/10" : selectedPO.otdStatus === "مبكر" ? "bg-success/10" : "bg-primary/10"
                            )}>
                              <span className="text-sm font-medium">حالة التسليم في الموعد (OTD)</span>
                              {otdBadge(selectedPO.otdStatus)}
                            </div>
                          )}

                          {/* Fulfillment Summary */}
                          <div className="border rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">نسبة الاستيفاء الكلية</span>
                              <span className={cn("text-lg font-bold", overallFulfillment >= 100 ? "text-success" : "text-warning")}>{overallFulfillment}%</span>
                            </div>
                            <Progress value={overallFulfillment} className={cn("h-2.5", overallFulfillment >= 100 ? "[&>div]:bg-success" : "[&>div]:bg-warning")} />
                            <p className="text-[10px] text-muted-foreground">مستلم {totalReceived} من {totalOrdered} وحدة عبر {grns.length} محضر استلام</p>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* Receiving Tab - Enhanced GRN Details */}
                    <TabsContent value="receiving" className="mt-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm flex items-center gap-2"><Package className="h-4 w-4 text-primary" />محاضر الاستلام المرتبطة ({grns.length})</h4>
                        {grns.length > 0 && (
                          <Button size="sm" variant="outline" onClick={() => { setSelectedPO(null); navigate("/procurement/receiving") }}>
                            <ExternalLink className="h-3 w-3 ml-1" />عرض الكل في صفحة الاستلام
                          </Button>
                        )}
                      </div>
                      {grns.length === 0 ? (
                        <Card className="border-dashed">
                          <CardContent className="py-8 text-center">
                            <Package className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                            <p className="text-muted-foreground text-sm">لا توجد محاضر استلام مرتبطة بهذا الأمر</p>
                            <p className="text-[10px] text-muted-foreground mt-1">سيتم الربط تلقائياً عند إنشاء محضر استلام لهذا الأمر</p>
                          </CardContent>
                        </Card>
                      ) : grns.map(g => (
                        <GRNDetailCard key={g.id} grn={g} onNavigate={() => { setSelectedPO(null); navigate("/procurement/receiving") }} />
                      ))}
                    </TabsContent>

                    <TabsContent value="matching" className="mt-4 space-y-4">
                      <h4 className="font-bold text-sm flex items-center gap-2"><Layers className="h-4 w-4 text-primary" />المطابقة الثلاثية (3-Way Match)</h4>
                      {matches.length === 0 ? (
                        <Card className="border-dashed">
                          <CardContent className="py-8 text-center">
                            <Layers className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
                            <p className="text-muted-foreground text-sm">لا توجد عمليات مطابقة ثلاثية لهذا الأمر</p>
                          </CardContent>
                        </Card>
                      ) : matches.map(m => (
                        <Card key={m.poId + m.grnId} className={cn("border-muted", m.overallStatus === "مطابق" ? "border-success/30" : m.overallStatus === "فرق جوهري" ? "border-destructive/30" : "border-warning/30")}>
                          <CardContent className="p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm">PO: {m.poId} ↔ GRN: {m.grnId}</span>
                              <Badge className={getMatchStatusColor(m.overallStatus)}>{m.overallStatus}</Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                              <div className="text-center p-2 rounded-lg bg-primary/5 border">
                                <p className="text-[10px] text-muted-foreground">أمر الشراء</p>
                                <p className="font-bold text-sm">{formatCurrency(m.poAmount)}</p>
                              </div>
                              <div className="text-center p-2 rounded-lg bg-warning/5 border">
                                <p className="text-[10px] text-muted-foreground">محضر الاستلام</p>
                                <p className="font-bold text-sm">{formatCurrency(m.grnAmount)}</p>
                              </div>
                              <div className="text-center p-2 rounded-lg bg-success/5 border">
                                <p className="text-[10px] text-muted-foreground">الفاتورة</p>
                                <p className="font-bold text-sm">{formatCurrency(m.invoiceAmount)}</p>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div className="flex items-center gap-2">
                                {m.qtyMatch ? <CheckCircle className="h-3.5 w-3.5 text-success" /> : <XCircle className="h-3.5 w-3.5 text-destructive" />}
                                <span>مطابقة الكمية</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {m.priceMatch ? <CheckCircle className="h-3.5 w-3.5 text-success" /> : <XCircle className="h-3.5 w-3.5 text-destructive" />}
                                <span>مطابقة السعر</span>
                              </div>
                            </div>
                            {m.variance !== 0 && (
                              <div className={cn("text-xs p-2 rounded", m.variance < 0 ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning")}>
                                الانحراف: {formatCurrency(Math.abs(m.variance))} ({m.variancePercent.toFixed(1)}%)
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </TabsContent>
                  </Tabs>

                  <DialogFooter className="mt-4 gap-2 flex-wrap">
                    {selectedPO.status === "مسودة" && (
                      <>
                        <Button variant="outline" onClick={() => { setSelectedPO(null); setEditPO(selectedPO) }}>تعديل</Button>
                        <Button onClick={() => handleIssuePO(selectedPO)}><CheckCircle className="h-4 w-4 ml-1" />إصدار أمر الشراء</Button>
                      </>
                    )}
                    <Button variant="outline" onClick={() => handleDuplicatePO(selectedPO)}><Copy className="h-4 w-4 ml-1" />نسخ</Button>
                    {(selectedPO.status === "مسودة" || selectedPO.status === "صادر") && (
                      <Button variant="destructive" onClick={() => { setSelectedPO(null); setCancelPO(selectedPO) }}><XCircle className="h-4 w-4 ml-1" />إلغاء</Button>
                    )}
                  </DialogFooter>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        <PurchaseOrderFormDialog open={showNewDialog} onOpenChange={setShowNewDialog} onSubmit={handleNewPO} />
        {editPO && <PurchaseOrderFormDialog open={!!editPO} onOpenChange={() => setEditPO(null)} onSubmit={handleEditPO} editPO={editPO} />}
        <ConfirmDialog open={!!cancelPO} onOpenChange={() => setCancelPO(null)} title="إلغاء أمر الشراء" description={`هل أنت متأكد من إلغاء أمر الشراء ${cancelPO?.id}؟ لا يمكن التراجع عن هذا الإجراء.`} onConfirm={handleCancelPO} confirmText="إلغاء الأمر" variant="danger" />

        {attachDialog && (
          <AttachmentDialog
            open={!!attachDialog}
            onOpenChange={() => setAttachDialog(null)}
            recordId={attachDialog.id}
            recordLabel={`${attachDialog.id} - ${attachDialog.vendor}`}
            attachments={attachmentsMap[attachDialog.id] || []}
            onAttachmentsChange={(atts) => setAttachmentsMap(prev => ({ ...prev, [attachDialog!.id]: atts }))}
          />
        )}

        <PageAIAnalysisPanel title="تحليلات أوامر الشراء" actions={poAiActions} buildContext={buildPOContext} />
      </motion.div>
    </Layout>
  )
}
