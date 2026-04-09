import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, PackageCheck, AlertTriangle, CheckCircle, FileCheck, Download, Printer, Plus, Scale, FileWarning, CalendarIcon, TrendingDown, ShieldCheck, BarChart3, XCircle } from "lucide-react"
import { motion } from "framer-motion"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { ReceivingFormDialog } from "@/components/procurement/ReceivingFormDialog"
import { ReceivingDetailDialog } from "@/components/procurement/ReceivingDetailDialog"
import { NCRFormDialog } from "@/components/procurement/NCRFormDialog"
import { Progress } from "@/components/ui/progress"
import { buildGRNPrintHTML } from "@/utils/procurementPrintTemplates"
import { toast } from "sonner"
import { useInventoryItems, useStockMovements } from "@/hooks/useInventoryData"
import {
  getMatchStatusColor, getNCRStatusColor, formatCurrency, formatDate,
  type GoodsReceipt, type NCR, type QualityCheck
} from "@/utils/procurementHelpers"
import { useGoodsReceipts, usePurchaseOrders, useNCRReports } from "@/hooks/useProcurementData"

const recvAiActions: AIQuickAction[] = [
  { id: "discrepancy", label: "تحليل الانحرافات", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل أنماط انحرافات الاستلام وحدد الموردين المتكرر معهم عدم المطابقة" },
  { id: "quality", label: "جودة الموردين", icon: CheckCircle, color: "text-success", bgColor: "bg-success/10", prompt: "قيّم جودة التوريد لكل مورد بناءً على نتائج الفحص والمطابقة" },
  { id: "ncr", label: "أنماط NCR", icon: FileWarning, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل تقارير عدم المطابقة NCR وحدد الأسباب الجذرية والتوصيات" },
]

const SEVERITY_COLORS: Record<string, string> = {
  "منخفضة": "bg-muted text-muted-foreground",
  "متوسطة": "bg-warning/15 text-warning",
  "عالية": "bg-orange-500/15 text-orange-600",
  "حرجة": "bg-destructive/15 text-destructive",
}

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

export default function Receiving() {
  const { items: inventoryItems, updateItem: updateInventoryItem, fetchItems: fetchInventoryItems } = useInventoryItems()
  const { addMovement } = useStockMovements()
  const { data: dbGRNs = [] } = useGoodsReceipts()
  const { data: dbPOs = [] } = usePurchaseOrders()
  const { data: dbNCRs = [] } = useNCRReports()

  const initialReceipts = useMemo(() => dbGRNs.map((g: any) => ({
    id: g.grn_number || g.id, poId: g.po_id || "", vendor: g.vendor || "",
    receivedDate: g.receipt_date || "", receivedBy: g.received_by || "",
    status: g.status || "بانتظار الاستلام", items: (g.items as any[]) || [],
    invoiceNumber: g.invoice_number || "", invoiceAmount: g.invoice_amount || undefined,
    matchStatus: g.match_status || "بانتظار الفاتورة", notes: g.notes || "",
    qualityChecklist: (g.quality_checklist as any[]) || [],
  } as GoodsReceipt)), [dbGRNs])

  const mockPurchaseOrders = useMemo(() => dbPOs.map((o: any) => ({
    id: o.po_number || o.id, vendor: o.vendor || "", items: (o.items as any[]) || [],
    status: o.status || "مسودة", totalAmount: o.total_amount || 0,
    requisitionId: o.pr_id || "", createdAt: o.created_at || "",
    expectedDelivery: o.expected_delivery || "", paymentTerms: o.payment_terms || "",
    approvedBy: o.approved_by || "", category: o.category || "تشغيلي",
  } as any)), [dbPOs])

  const initialNCRs = useMemo(() => dbNCRs.map((n: any) => ({
    id: n.ncr_number || n.id, grnId: n.grn_id || "", poId: n.po_id || "",
    vendor: n.vendor || "", type: n.type || "", severity: n.severity || "متوسطة",
    description: n.description || "", status: n.status || "مفتوح",
    createdAt: n.reported_date || "", items: (n.items as any[]) || [],
  } as NCR)), [dbNCRs])

  const mockThreeWayMatches: any[] = []

  const [receipts, setReceipts] = useState<GoodsReceipt[]>([])
  const [ncrs, setNCRs] = useState<NCR[]>([])
  useMemo(() => { if (initialReceipts.length > 0) setReceipts(initialReceipts) }, [initialReceipts])
  useMemo(() => { if (initialNCRs.length > 0) setNCRs(initialNCRs) }, [initialNCRs])
  const [search, setSearch] = useState("")
  const [filterMatch, setFilterMatch] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()
  const [selectedReceipt, setSelectedReceipt] = useState<GoodsReceipt | null>(null)
  const [showNCRDialog, setShowNCRDialog] = useState<GoodsReceipt | null>(null)
  const [autoFailedChecks, setAutoFailedChecks] = useState<QualityCheck[] | undefined>()
  const [show3WayDialog, setShow3WayDialog] = useState(false)
  const [showNewGRN, setShowNewGRN] = useState(false)
  const [page, setPage] = useState(1)
  const perPage = 10
  const [attachDialog, setAttachDialog] = useState<GoodsReceipt | null>(null)
  const [attachmentsMap, setAttachmentsMap] = useState<Record<string, AttachmentInfo[]>>({})

  const filtered = useMemo(() => receipts.filter(r => {
    const matchSearch = r.id.includes(search) || r.poId.includes(search) || r.vendor.includes(search)
    const matchFilter = filterMatch === "all" || r.matchStatus === filterMatch
    const matchFrom = !dateFrom || (r.receivedDate && new Date(r.receivedDate) >= dateFrom)
    const matchTo = !dateTo || (r.receivedDate && new Date(r.receivedDate) <= dateTo)
    return matchSearch && matchFilter && matchFrom && matchTo
  }), [receipts, search, filterMatch, dateFrom, dateTo])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  const stats = useMemo(() => {
    const total = receipts.length
    const matched = receipts.filter(r => r.matchStatus === "مطابق").length
    const discrepancy = receipts.filter(r => r.matchStatus.includes("فرق")).length
    const pending = receipts.filter(r => r.status === "بانتظار الاستلام").length
    const openNCRs = ncrs.filter(n => n.status !== "مغلق").length
    const allChecks = receipts.flatMap(r => r.qualityChecklist || [])
    const qualityRate = allChecks.length > 0 ? Math.round((allChecks.filter(q => q.passed).length / allChecks.length) * 100) : 100
    return { total, matched, discrepancy, pending, openNCRs, qualityRate }
  }, [receipts, ncrs])

  const buildRecvContext = useCallback((actionId: string) => {
    return `إجمالي الاستلامات: ${receipts.length}\nمطابق: ${stats.matched}\nفروقات: ${stats.discrepancy}\nNCR مفتوحة: ${stats.openNCRs}\nنسبة الجودة: ${stats.qualityRate}%\nالاستلامات:\n${receipts.map(r => `${r.id} - PO:${r.poId} - ${r.vendor} - ${r.matchStatus} - ${r.status}`).join("\n")}\nNCR:\n${ncrs.map(n => `${n.id} - ${n.vendor} - ${n.type} - ${n.severity} - ${n.status}`).join("\n")}`
  }, [receipts, ncrs, stats])

  const handleUpdateReceipt = (updated: GoodsReceipt) => {
    setReceipts(prev => prev.map(r => r.id === updated.id ? updated : r))
    setSelectedReceipt(updated)
  }

  const handleAutoNCR = (receipt: GoodsReceipt, failedChecks: QualityCheck[]) => {
    setAutoFailedChecks(failedChecks)
    setShowNCRDialog(receipt)
  }

  const handleCreateNCR = (ncr: NCR) => {
    setNCRs(prev => [ncr, ...prev])
    setReceipts(prev => prev.map(r => r.id === ncr.grnId ? { ...r, ncrId: ncr.id } : r))
    // Update selected receipt if viewing
    if (selectedReceipt?.id === ncr.grnId) {
      setSelectedReceipt(prev => prev ? { ...prev, ncrId: ncr.id } : null)
    }
    toast.success(`تم إنشاء تقرير عدم المطابقة ${ncr.id}`)
  }

  const handleResolveNCR = (ncrId: string) => {
    setNCRs(prev => prev.map(n => n.id === ncrId ? { ...n, status: "مغلق" as const, resolvedAt: new Date().toISOString(), resolution: "تم المعالجة" } : n))
    toast.success("تم إغلاق NCR بنجاح")
  }

  const handleNewGRN = async (grn: GoodsReceipt) => {
    setReceipts(prev => [grn, ...prev])
    setShowNewGRN(false)

    // Auto-update inventory for received items in good condition
    let updatedCount = 0
    for (const grnItem of grn.items) {
      if (grnItem.condition === "مرفوض" || grnItem.receivedQty <= 0) continue
      // Match by item name (case-insensitive, trimmed)
      const invItem = inventoryItems.find(i => i.name.trim() === grnItem.name.trim())
      if (invItem) {
        const oldStock = invItem.currentStock
        const newStock = oldStock + grnItem.receivedQty
        await updateInventoryItem(invItem.id, {
          currentStock: newStock,
          lastReceived: new Date().toISOString().split("T")[0],
          status: newStock >= invItem.maxLevel ? "فائض" : newStock <= invItem.reorderPoint ? "منخفض" : "متوفر",
        })
        await addMovement({
          type: "استلام", itemId: invItem.id, itemName: invItem.name,
          quantity: grnItem.receivedQty,
          performedBy: grn.receivedBy, date: new Date().toISOString(),
          reference: `${grn.id} / ${grn.poId}`,
          notes: `استلام من أمر شراء ${grn.poId} - مورد: ${grn.vendor}`,
          balanceBefore: oldStock, balanceAfter: newStock,
        }, undefined, invItem.warehouseId || undefined)
        updatedCount++
      }
    }
    await fetchInventoryItems()
    if (updatedCount > 0) {
      toast.success(`تم تحديث أرصدة ${updatedCount} صنف في المخزون تلقائياً`)
    }
  }

  const pendingPOs = mockPurchaseOrders.filter(p => p.status === "صادر" && !receipts.some(r => r.poId === p.id && r.status !== "بانتظار الاستلام"))
  const nextGRNId = `GRN-${String(receipts.length + 1).padStart(3, "0")}`
  const nextNCRId = `NCR-${String(ncrs.length + 1).padStart(3, "0")}`

  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const headers = "رقم الاستلام,رقم PO,المورد,التاريخ,المطابقة,الحالة,NCR\n"
    const rows = filtered.map(r => `${r.id},${r.poId},${r.vendor},${r.receivedDate?.split("T")[0] || ""},${r.matchStatus},${r.status},${r.ncrId || ""}`).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "goods-receipts.csv"; a.click()
  }

  const handlePrintList = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>استلام المواد</title><style>body{font-family:'Segoe UI',Arial;padding:30px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #e5e7eb;padding:8px;text-align:right;font-size:12px}th{background:#f8fafc;font-weight:600}</style></head><body>
      <h1 style="color:#2563eb">سجل استلام المواد</h1>
      <table><tr><th>رقم GRN</th><th>رقم PO</th><th>المورد</th><th>التاريخ</th><th>المطابقة</th><th>الحالة</th><th>NCR</th></tr>
      ${filtered.map(r => `<tr><td>${r.id}</td><td>${r.poId}</td><td>${r.vendor}</td><td>${r.receivedDate?.split("T")[0] || ""}</td><td>${r.matchStatus}</td><td>${r.status}</td><td>${r.ncrId || "—"}</td></tr>`).join("")}
      </table></body></html>`)
    w.document.close(); w.print()
  }

  const getGRNPrintContent = useCallback((grn: GoodsReceipt) => {
    return () => {
      const fullHTML = buildGRNPrintHTML(grn)
      const match = fullHTML.match(/<div class="print-page">([\s\S]*?)<div class="footer">/)
      return match ? match[1] : ""
    }
  }, [])

  return (
    <Layout title="استلام المواد والفحص" subtitle="المطابقة الثلاثية PO ↔ GRN ↔ Invoice مع فحص الجودة التفاعلي وتوليد NCR تلقائي">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>
        {/* KPI Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="إجمالي الاستلامات" value={stats.total} icon={PackageCheck} variant="blue" />
          <StatCard title="مطابق بالكامل" value={stats.matched} icon={CheckCircle} variant="green" />
          <StatCard title="فروقات" value={stats.discrepancy} icon={AlertTriangle} variant="yellow" />
          <StatCard title="بانتظار الاستلام" value={stats.pending} icon={PackageCheck} variant="peach" />
          <StatCard title="NCR مفتوحة" value={stats.openNCRs} icon={FileWarning} variant="peach" />
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span className="text-xs text-muted-foreground">نسبة اجتياز الجودة</span>
            </div>
            <div className="text-2xl font-bold">{stats.qualityRate}%</div>
            <Progress value={stats.qualityRate} className="h-2 mt-2" />
          </Card>
        </motion.div>

        {/* Filters & Actions */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم أو المورد..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9" />
          </div>
          <Select value={filterMatch} onValueChange={v => { setFilterMatch(v); setPage(1) }}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="المطابقة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="مطابق">مطابق</SelectItem>
              <SelectItem value="فرق في الكمية">فرق كمية</SelectItem>
              <SelectItem value="فرق في السعر">فرق سعر</SelectItem>
              <SelectItem value="بانتظار الفاتورة">بانتظار فاتورة</SelectItem>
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
          <Button variant="outline" size="sm" onClick={() => setShow3WayDialog(true)}><Scale className="h-4 w-4 ml-1" />المطابقة الثلاثية</Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
          <Button variant="outline" size="sm" onClick={handlePrintList}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
          <Button onClick={() => setShowNewGRN(true)}><Plus className="h-4 w-4 ml-1" />استلام جديد</Button>
        </motion.div>

        {/* Main Table */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="text-right">رقم GRN</TableHead>
                  <TableHead className="text-right">رقم PO</TableHead>
                  <TableHead className="text-right">المورد</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">المستلم</TableHead>
                  <TableHead className="text-right">الفاتورة</TableHead>
                  <TableHead className="text-right">الجودة</TableHead>
                  <TableHead className="text-right">المطابقة</TableHead>
                  <TableHead className="text-right">NCR</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right w-10">إجراءات</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {paginated.map(r => {
                    const checks = r.qualityChecklist || []
                    const qScore = checks.length > 0 ? Math.round((checks.filter(q => q.passed).length / checks.length) * 100) : -1
                    return (
                      <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelectedReceipt(r)}>
                        <TableCell className="font-mono text-primary font-medium">{r.id}</TableCell>
                        <TableCell className="font-mono text-xs">{r.poId}</TableCell>
                        <TableCell className="font-medium text-sm">{r.vendor}</TableCell>
                        <TableCell className="text-xs">{formatDate(r.receivedDate)}</TableCell>
                        <TableCell className="text-sm">{r.receivedBy || "—"}</TableCell>
                        <TableCell className="font-mono text-xs">{r.invoiceNumber || "—"}</TableCell>
                        <TableCell>
                          {qScore >= 0 ? (
                            <div className="flex items-center gap-1.5">
                              {qScore === 100 ? <CheckCircle className="h-3.5 w-3.5 text-success" /> : <XCircle className="h-3.5 w-3.5 text-warning" />}
                              <span className={`text-xs font-bold ${qScore === 100 ? "text-success" : "text-warning"}`}>{qScore}%</span>
                            </div>
                          ) : "—"}
                        </TableCell>
                        <TableCell><Badge className={getMatchStatusColor(r.matchStatus)}>{r.matchStatus}</Badge></TableCell>
                        <TableCell>{r.ncrId ? <Badge className="bg-destructive/15 text-destructive">{r.ncrId}</Badge> : "—"}</TableCell>
                        <TableCell><Badge variant="outline">{r.status}</Badge></TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setSelectedReceipt(r)}
                            onAttachments={() => setAttachDialog(r)}
                            printConfig={{
                              title: `محضر استلام - ${r.vendor}`,
                              formCode: r.id,
                              getContentHTML: getGRNPrintContent(r),
                            }}
                            extraActions={
                              r.matchStatus !== "مطابق" && !r.ncrId && r.status !== "بانتظار الاستلام"
                                ? [{ label: "إنشاء NCR", icon: <FileWarning className="h-4 w-4" />, onClick: () => { setAutoFailedChecks(undefined); setShowNCRDialog(r) }, destructive: true }]
                                : []
                            }
                            hide={["edit", "delete"]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">صفحة {page} من {totalPages}</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
                    <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>التالي</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* NCR Summary Cards */}
        {ncrs.length > 0 && (
          <motion.div variants={itemVariants}>
            <Card className="border-destructive/20">
              <CardContent className="pt-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2"><FileWarning className="h-5 w-5 text-destructive" />تقارير عدم المطابقة (NCR) — {ncrs.filter(n => n.status !== "مغلق").length} مفتوحة</h3>
                <div className="space-y-3">
                  {ncrs.map(n => (
                    <div key={n.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-primary font-medium">{n.id}</span>
                          <Badge className={getNCRStatusColor(n.status)}>{n.status}</Badge>
                          <Badge variant="outline">{n.type}</Badge>
                          <Badge className={SEVERITY_COLORS[n.severity]}>{n.severity}</Badge>
                          {n.autoGenerated && <Badge className="bg-primary/10 text-primary text-[10px]">تلقائي</Badge>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{formatDate(n.createdAt)}</span>
                          {n.status !== "مغلق" && (
                            <Button size="sm" variant="outline" onClick={() => handleResolveNCR(n.id)}>إغلاق</Button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm">{n.description}</p>
                      <div className="text-xs text-muted-foreground flex flex-wrap gap-3">
                        <span>GRN: {n.grnId}</span>
                        <span>PO: {n.poId}</span>
                        <span>المورد: {n.vendor}</span>
                        {n.correctiveAction && <span>الإجراء: {n.correctiveAction}</span>}
                        {n.assignedTo && <span>المكلف: {n.assignedTo}</span>}
                        {n.deadline && <span>الموعد: {n.deadline}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Detail Dialog */}
        <ReceivingDetailDialog
          receipt={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
          ncrs={ncrs}
          onUpdateReceipt={handleUpdateReceipt}
          onAutoNCR={handleAutoNCR}
        />

        {/* 3-Way Match Overview */}
        <Dialog open={show3WayDialog} onOpenChange={setShow3WayDialog}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><Scale className="h-5 w-5" />ملخص المطابقة الثلاثية (3-Way Match)</DialogTitle></DialogHeader>
            <div className="grid grid-cols-3 gap-3 mb-4">
              <Card className="border-success/30"><CardContent className="p-3 text-center">
                <div className="text-2xl font-bold text-success">{mockThreeWayMatches.filter(m => m.overallStatus === "مطابق").length}</div>
                <div className="text-xs text-muted-foreground">مطابق</div>
              </CardContent></Card>
              <Card className="border-warning/30"><CardContent className="p-3 text-center">
                <div className="text-2xl font-bold text-warning">{mockThreeWayMatches.filter(m => m.overallStatus === "فرق بسيط").length}</div>
                <div className="text-xs text-muted-foreground">فرق بسيط</div>
              </CardContent></Card>
              <Card className="border-destructive/30"><CardContent className="p-3 text-center">
                <div className="text-2xl font-bold text-destructive">{mockThreeWayMatches.filter(m => m.overallStatus === "فرق جوهري").length}</div>
                <div className="text-xs text-muted-foreground">فرق جوهري</div>
              </CardContent></Card>
            </div>
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">PO</TableHead>
                <TableHead className="text-right">GRN</TableHead>
                <TableHead className="text-right">الفاتورة</TableHead>
                <TableHead className="text-right">مبلغ PO</TableHead>
                <TableHead className="text-right">مبلغ GRN</TableHead>
                <TableHead className="text-right">مبلغ الفاتورة</TableHead>
                <TableHead className="text-right">الفرق</TableHead>
                <TableHead className="text-right">الكميات</TableHead>
                <TableHead className="text-right">الأسعار</TableHead>
                <TableHead className="text-right">النتيجة</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {mockThreeWayMatches.map((m, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono text-xs">{m.poId}</TableCell>
                    <TableCell className="font-mono text-xs">{m.grnId}</TableCell>
                    <TableCell className="font-mono text-xs">{m.invoiceNumber}</TableCell>
                    <TableCell>{formatCurrency(m.poAmount)}</TableCell>
                    <TableCell>{formatCurrency(m.grnAmount)}</TableCell>
                    <TableCell>{formatCurrency(m.invoiceAmount)}</TableCell>
                    <TableCell className={m.variance !== 0 ? "text-destructive font-bold" : ""}>{formatCurrency(m.variance)} ({m.variancePercent.toFixed(1)}%)</TableCell>
                    <TableCell>{m.qtyMatch ? <CheckCircle className="h-4 w-4 text-success" /> : <AlertTriangle className="h-4 w-4 text-warning" />}</TableCell>
                    <TableCell>{m.priceMatch ? <CheckCircle className="h-4 w-4 text-success" /> : <AlertTriangle className="h-4 w-4 text-warning" />}</TableCell>
                    <TableCell><Badge className={getMatchStatusColor(m.overallStatus)}>{m.overallStatus}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DialogContent>
        </Dialog>

        {/* NCR Form Dialog */}
        <NCRFormDialog
          receipt={showNCRDialog}
          onClose={() => { setShowNCRDialog(null); setAutoFailedChecks(undefined) }}
          onSubmit={handleCreateNCR}
          nextId={nextNCRId}
          autoFailedChecks={autoFailedChecks}
        />

        {/* New GRN */}
        <ReceivingFormDialog
          open={showNewGRN}
          onOpenChange={setShowNewGRN}
          onSubmit={handleNewGRN}
          nextId={nextGRNId}
          pendingPOs={pendingPOs}
        />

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

        <PageAIAnalysisPanel title="تحليلات الاستلام والجودة" actions={recvAiActions} buildContext={buildRecvContext} />
      </motion.div>
    </Layout>
  )
}
