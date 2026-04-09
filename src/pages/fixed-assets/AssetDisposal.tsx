import { useState, useMemo, useCallback, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Trash2, DollarSign, TrendingDown, TrendingUp, Plus, FileText, AlertTriangle, Scale, Search, FileDown, Printer, CheckCircle2, XCircle, ShoppingCart, Heart, RotateCcw, Paperclip } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { formatCurrency, type DisposalRecord } from "@/utils/assetHelpers"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { DisposalFormDialog } from "@/components/fixed-assets/disposal/DisposalFormDialog"
import { DisposalDetailSheet } from "@/components/fixed-assets/disposal/DisposalDetailSheet"
import { useNotifications } from "@/contexts/NotificationsContext"
import { buildPrintHTML } from "@/components/PrintFormView"
import { MethodDistributionChart, MonthlyFinancialImpactChart, BookVsDisposalValueChart } from "@/components/fixed-assets/disposal/DisposalCharts"
import { useDisposals } from "@/hooks/useAssetsData"

function mapDbDisposalToUi(row: Record<string, any>): DisposalRecord {
  return {
    id: row.id?.substring(0, 8) || row.id,
    assetId: row.asset_id || "",
    assetName: row.notes || row.asset_id || "",
    method: (row.disposal_type || "بيع") as any,
    reason: row.reason || "",
    requestDate: row.created_at?.split("T")[0] || "",
    requestedBy: row.created_by || "",
    approvalDate: row.approval_date || "",
    disposalDate: row.disposal_date || "",
    bookValue: row.book_value || 0,
    disposalValue: row.disposal_value || 0,
    gainLoss: row.gain_loss || 0,
    approvedBy: row.approved_by || "",
    status: (row.approval_status || "معلق") as any,
    priority: "متوسطة",
    buyerName: row.buyer || undefined,
    notes: row.notes || undefined,
  }
}

const disposalAIActions: AIQuickAction[] = [
  { id: "analysis", label: "تحليل الاستبعاد", icon: Trash2, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل بيانات استبعاد الأصول وقدم ملخصاً تنفيذياً عن الاتجاهات والأثر المالي واقترح تحسينات لسياسة الاستبعاد" },
  { id: "valuation", label: "تقييم القيمة العادلة", icon: DollarSign, color: "text-success", bgColor: "bg-success/10", prompt: "قيّم القيم العادلة للأصول المعلقة واقترح أفضل طريقة استبعاد (بيع، تبرع، إعدام) لكل أصل بناءً على حالته وقيمته السوقية" },
  { id: "risk", label: "تحليل المخاطر", icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حدد المخاطر المالية والتشغيلية والقانونية المرتبطة بعمليات الاستبعاد وقدم توصيات للتخفيف منها" },
  { id: "compliance", label: "الامتثال المحاسبي", icon: Scale, color: "text-info", bgColor: "bg-info/10", prompt: "راجع عمليات الاستبعاد من حيث الامتثال لمعايير المحاسبة الدولية (IFRS 5, IAS 16) وقدم توصيات للتحسين" },
]

const getStatusColor = (s: string) => {
  switch (s) {
    case "مكتمل": return "bg-success text-success-foreground"
    case "معتمد": return "bg-info text-info-foreground"
    case "معلق": return "bg-warning text-warning-foreground"
    case "مرفوض": return "bg-destructive text-destructive-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

const getMethodColor = (m: string) => {
  switch (m) {
    case "بيع": return "bg-success text-success-foreground"
    case "إعدام": return "bg-destructive text-destructive-foreground"
    case "تبرع": return "bg-info text-info-foreground"
    case "إرجاع للمورد": return "bg-warning text-warning-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

const getPriorityColor = (p: string) => {
  switch (p) {
    case "عالية": return "bg-destructive text-destructive-foreground"
    case "متوسطة": return "bg-warning text-warning-foreground"
    case "منخفضة": return "bg-success text-success-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

const methodIcons: Record<string, any> = { "بيع": ShoppingCart, "إعدام": Trash2, "تبرع": Heart, "إرجاع للمورد": RotateCcw }

export default function AssetDisposal() {
  const { data: dbDisposals } = useDisposals()
  const [disposals, setDisposals] = useState<DisposalRecord[]>([])

  useEffect(() => {
    if (dbDisposals) setDisposals(dbDisposals.map(r => mapDbDisposalToUi(r)))
  }, [dbDisposals])
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editTarget, setEditTarget] = useState<DisposalRecord | null>(null)
  const [selectedRecord, setSelectedRecord] = useState<DisposalRecord | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<DisposalRecord | null>(null)

  const { addNotification } = useNotifications()

  const filtered = useMemo(() => {
    return disposals.filter(d => {
      const matchStatus = filterStatus === "all" || d.status === filterStatus
      const matchTab = activeTab === "all" || d.method === activeTab
      const matchSearch = !searchQuery ||
        d.assetName.includes(searchQuery) || d.id.includes(searchQuery) ||
        d.reason.includes(searchQuery) || d.assetId.includes(searchQuery)
      return matchStatus && matchTab && matchSearch
    })
  }, [disposals, filterStatus, activeTab, searchQuery])

  const stats = useMemo(() => {
    const totalBookValue = disposals.reduce((s, d) => s + d.bookValue, 0)
    const totalDisposalValue = disposals.reduce((s, d) => s + d.disposalValue, 0)
    const totalGainLoss = disposals.reduce((s, d) => s + d.gainLoss, 0)
    return {
      total: disposals.length,
      pending: disposals.filter(d => d.status === "معلق").length,
      approved: disposals.filter(d => d.status === "معتمد").length,
      completed: disposals.filter(d => d.status === "مكتمل").length,
      totalBookValue,
      totalDisposalValue,
      totalGainLoss,
    }
  }, [disposals])

  const methods = useMemo(() => [...new Set(disposals.map(d => d.method))], [disposals])

  // Handlers
  const handleAdd = useCallback((data: Omit<DisposalRecord, "id">) => {
    const newId = `DSP-${String(disposals.length + 1).padStart(3, "0")}`
    const newRecord: DisposalRecord = { ...data, id: newId }
    setDisposals(prev => [newRecord, ...prev])
    addNotification({ title: "طلب استبعاد جديد", message: `تم تقديم طلب ${newId} — ${data.assetName}`, type: "info" })
    toast.success(`تم تقديم طلب الاستبعاد ${newId}`)
  }, [disposals.length, addNotification])

  const handleEdit = useCallback((data: Omit<DisposalRecord, "id">) => {
    if (!editTarget) return
    setDisposals(prev => prev.map(d => d.id === editTarget.id ? { ...d, ...data } : d))
    toast.success(`تم تحديث ${editTarget.id}`)
    setEditTarget(null)
  }, [editTarget])

  const handleApprove = useCallback((r: DisposalRecord) => {
    const today = new Date().toISOString().split("T")[0]
    setDisposals(prev => prev.map(d => d.id === r.id ? { ...d, status: "معتمد" as const, approvalDate: today, approvedBy: "عبدالله القحطاني" } : d))
    addNotification({ title: "اعتماد استبعاد", message: `تم اعتماد طلب ${r.id}`, type: "success" })
    toast.success(`تم اعتماد طلب ${r.id}`)
    setShowDetail(false)
    setSelectedRecord(null)
  }, [addNotification])

  const handleReject = useCallback((r: DisposalRecord) => {
    setDisposals(prev => prev.map(d => d.id === r.id ? { ...d, status: "مرفوض" as const } : d))
    addNotification({ title: "رفض استبعاد", message: `تم رفض طلب ${r.id}`, type: "warning" })
    toast.info(`تم رفض طلب ${r.id}`)
    setShowDetail(false)
    setSelectedRecord(null)
  }, [addNotification])

  const handleComplete = useCallback((r: DisposalRecord) => {
    const today = new Date().toISOString().split("T")[0]
    setDisposals(prev => prev.map(d => d.id === r.id ? { ...d, status: "مكتمل" as const, disposalDate: today } : d))
    addNotification({ title: "تنفيذ استبعاد", message: `تم تنفيذ استبعاد ${r.assetName}`, type: "success" })
    toast.success(`تم تنفيذ استبعاد ${r.id}`)
    setShowDetail(false)
    setSelectedRecord(null)
  }, [addNotification])

  const handleDelete = useCallback((r: DisposalRecord) => {
    setDisposals(prev => prev.filter(d => d.id !== r.id))
    toast.success(`تم حذف ${r.id}`)
    setDeleteTarget(null)
  }, [])

  const handleExportCsv = useCallback(() => {
    const headers = ["رقم الطلب", "الأصل", "رقم الأصل", "الطريقة", "السبب", "الأولوية", "القيمة الدفترية", "قيمة الاستبعاد", "الربح/الخسارة", "الحالة", "مقدم الطلب", "تاريخ الطلب"]
    const rows = filtered.map(d => [d.id, d.assetName, d.assetId, d.method, d.reason, d.priority, d.bookValue, d.disposalValue, d.gainLoss, d.status, d.requestedBy, d.requestDate])
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `سجل_الاستبعاد_${new Date().toISOString().split("T")[0]}.csv`
    link.click()
    toast.success("تم تصدير البيانات")
  }, [filtered])

  const handlePrintAll = useCallback(() => {
    const tableRows = filtered.map(d => `
      <tr style="font-size:11px">
        <td style="padding:5px;border:1px solid #ddd">${d.id}</td>
        <td style="padding:5px;border:1px solid #ddd">${d.assetName}</td>
        <td style="padding:5px;border:1px solid #ddd">${d.method}</td>
        <td style="padding:5px;border:1px solid #ddd">${d.priority}</td>
        <td style="padding:5px;border:1px solid #ddd">${formatCurrency(d.bookValue)}</td>
        <td style="padding:5px;border:1px solid #ddd">${formatCurrency(d.disposalValue)}</td>
        <td style="padding:5px;border:1px solid #ddd;color:${d.gainLoss >= 0 ? 'green' : 'red'}">${d.gainLoss >= 0 ? '+' : ''}${formatCurrency(d.gainLoss)}</td>
        <td style="padding:5px;border:1px solid #ddd">${d.status}</td>
      </tr>`).join("")
    const content = `
      <p style="font-size:12px">إجمالي الطلبات: ${stats.total} | معلقة: ${stats.pending} | القيمة الدفترية: ${formatCurrency(stats.totalBookValue)} | الربح/الخسارة: ${formatCurrency(stats.totalGainLoss)}</p>
      <table style="width:100%;border-collapse:collapse;margin-top:10px">
        <tr style="background:#f0f0f0;font-weight:bold;font-size:11px">
          <th style="padding:6px;border:1px solid #ddd">الرقم</th><th style="padding:6px;border:1px solid #ddd">الأصل</th>
          <th style="padding:6px;border:1px solid #ddd">الطريقة</th><th style="padding:6px;border:1px solid #ddd">الأولوية</th>
          <th style="padding:6px;border:1px solid #ddd">القيمة الدفترية</th><th style="padding:6px;border:1px solid #ddd">قيمة الاستبعاد</th>
          <th style="padding:6px;border:1px solid #ddd">الربح/الخسارة</th><th style="padding:6px;border:1px solid #ddd">الحالة</th>
        </tr>${tableRows}</table>`
    const html = buildPrintHTML("سجل استبعاد الأصول", "DSP-RPT", content)
    const win = window.open("", "_blank", "width=1000,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [filtered, stats])

  const buildDisposalAIContext = useCallback(() => {
    const byMethod = disposals.reduce((acc, d) => { acc[d.method] = (acc[d.method] || 0) + 1; return acc }, {} as Record<string, number>)
    const byStatus = disposals.reduce((acc, d) => { acc[d.status] = (acc[d.status] || 0) + 1; return acc }, {} as Record<string, number>)
    return JSON.stringify({
      totalDisposals: disposals.length, totalBookValue: stats.totalBookValue, totalGainLoss: stats.totalGainLoss,
      byMethod, byStatus,
      records: disposals.map(d => ({
        asset: d.assetName, method: d.method, reason: d.reason, priority: d.priority,
        bookValue: d.bookValue, disposalValue: d.disposalValue, gainLoss: d.gainLoss, status: d.status,
      })),
    }, null, 2)
  }, [disposals, stats])

  return (
    <Layout title="استبعاد الأصول" subtitle="بيع وإعدام وتبرع بالأصول المستبعدة">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={Trash2} variant="blue" />
          <StatCard title="معلقة" value={stats.pending} icon={FileText} variant="yellow" />
          <StatCard title="معتمدة" value={stats.approved} icon={CheckCircle2} variant="peach" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle2} variant="green" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(stats.totalBookValue)} icon={DollarSign} variant="blue" />
          <StatCard title="قيمة الاستبعاد" value={formatCurrency(stats.totalDisposalValue)} icon={DollarSign} variant="peach" />
          <StatCard title="الربح/الخسارة" value={formatCurrency(stats.totalGainLoss)} icon={stats.totalGainLoss >= 0 ? TrendingUp : TrendingDown} variant={stats.totalGainLoss >= 0 ? "green" : "yellow"} />
        </div>

        {/* Pending alert */}
        {stats.pending > 0 && (
          <Card className="border-warning/40 bg-warning/5">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0" />
              <p className="text-sm font-medium">يوجد {stats.pending} طلب استبعاد بانتظار الاعتماد</p>
            </CardContent>
          </Card>
        )}


        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <MethodDistributionChart disposals={disposals} />
          <MonthlyFinancialImpactChart disposals={disposals} />
          <BookVsDisposalValueChart disposals={disposals} />
        </div>

        {/* Method Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="all" className="text-xs">الكل ({disposals.length})</TabsTrigger>
            {methods.map(m => {
              const Icon = methodIcons[m] || Trash2
              const count = disposals.filter(d => d.method === m).length
              return <TabsTrigger key={m} value={m} className="text-xs gap-1"><Icon className="h-3 w-3" /> {m} ({count})</TabsTrigger>
            })}
          </TabsList>
        </Tabs>

        {/* Filters & Actions */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pr-9 w-[220px]" placeholder="بحث..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="معلق">معلق</SelectItem>
              <SelectItem value="معتمد">معتمد</SelectItem>
              <SelectItem value="مكتمل">مكتمل</SelectItem>
              <SelectItem value="مرفوض">مرفوض</SelectItem>
            </SelectContent>
          </Select>
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}><FileDown className="h-4 w-4 ml-1" /> تصدير</Button>
            <Button variant="outline" size="sm" onClick={handlePrintAll}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            <Button onClick={() => setShowAddDialog(true)}><Plus className="h-4 w-4 ml-1" /> طلب استبعاد جديد</Button>
          </div>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">سجل الاستبعاد ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-[90px]">الرقم</TableHead>
                    <TableHead className="text-right">الأصل</TableHead>
                    <TableHead className="text-right">الطريقة</TableHead>
                    <TableHead className="text-right">السبب</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">القيمة الدفترية</TableHead>
                    <TableHead className="text-right">قيمة الاستبعاد</TableHead>
                    <TableHead className="text-right">الربح/الخسارة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right w-[50px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-10">لا توجد سجلات مطابقة</TableCell></TableRow>
                  ) : (
                    filtered.map(d => {
                      const Icon = methodIcons[d.method] || Trash2
                      return (
                        <TableRow key={d.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedRecord(d); setShowDetail(true) }}>
                          <TableCell className="font-mono text-primary text-xs">{d.id}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <span className="font-medium text-sm">{d.assetName}</span>
                              {d.attachments && d.attachments.length > 0 && <Paperclip className="h-3 w-3 text-muted-foreground" />}
                            </div>
                            <div className="text-xs text-muted-foreground">{d.assetId}</div>
                          </TableCell>
                          <TableCell><Badge variant="outline" className="gap-1 text-xs"><Icon className="h-3 w-3" /> {d.method}</Badge></TableCell>
                          <TableCell className="text-xs max-w-[180px] truncate">{d.reason}</TableCell>
                          <TableCell><Badge className={`text-[10px] ${getPriorityColor(d.priority)}`}>{d.priority}</Badge></TableCell>
                          <TableCell className="text-sm">{formatCurrency(d.bookValue)}</TableCell>
                          <TableCell className="text-sm">{formatCurrency(d.disposalValue)}</TableCell>
                          <TableCell className={`font-medium text-sm ${d.gainLoss >= 0 ? "text-success" : "text-destructive"}`}>
                            {d.gainLoss >= 0 ? "+" : ""}{formatCurrency(d.gainLoss)}
                          </TableCell>
                          <TableCell><Badge className={`text-[10px] ${getStatusColor(d.status)}`}>{d.status}</Badge></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => { setSelectedRecord(d); setShowDetail(true) }}
                              onEdit={d.status === "معلق" ? () => setEditTarget(d) : undefined}
                              onDelete={d.status === "معلق" || d.status === "مرفوض" ? () => setDeleteTarget(d) : undefined}
                              hide={["attachments"]}
                              extraActions={[
                                ...(d.status === "معلق" ? [
                                  { label: "اعتماد", icon: <CheckCircle2 className="h-4 w-4 text-success" />, onClick: () => handleApprove(d) },
                                  { label: "رفض", icon: <XCircle className="h-4 w-4 text-destructive" />, onClick: () => handleReject(d), destructive: true },
                                ] : []),
                                ...(d.status === "معتمد" ? [
                                  { label: "تنفيذ الاستبعاد", icon: <CheckCircle2 className="h-4 w-4 text-success" />, onClick: () => handleComplete(d) },
                                ] : []),
                              ]}
                              printConfig={{
                                title: `طلب استبعاد ${d.id}`,
                                formCode: d.id,
                                getContentHTML: () => `
                                  <table style="width:100%;border-collapse:collapse;font-size:13px">
                                    <tr><td style="padding:6px;border:1px solid #ddd;width:30%;font-weight:bold">الأصل</td><td style="padding:6px;border:1px solid #ddd">${d.assetName} (${d.assetId})</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الطريقة</td><td style="padding:6px;border:1px solid #ddd">${d.method}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">السبب</td><td style="padding:6px;border:1px solid #ddd">${d.reason}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">القيمة الدفترية</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(d.bookValue)}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">قيمة الاستبعاد</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(d.disposalValue)}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الربح/الخسارة</td><td style="padding:6px;border:1px solid #ddd">${d.gainLoss >= 0 ? '+' : ''}${formatCurrency(d.gainLoss)}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الحالة</td><td style="padding:6px;border:1px solid #ddd">${d.status}</td></tr>
                                  </table>`,
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* AI Panel */}
        <PageAIAnalysisPanel
          title="تحليلات الاستبعاد الذكية"
          actions={disposalAIActions}
          buildContext={buildDisposalAIContext}
        />

        {/* Dialogs */}
        <DisposalFormDialog open={showAddDialog} onClose={() => setShowAddDialog(false)} onSubmit={handleAdd} />
        <DisposalFormDialog open={!!editTarget} onClose={() => setEditTarget(null)} onSubmit={handleEdit} editData={editTarget} key={editTarget?.id || "new"} />
        <DisposalDetailSheet
          record={selectedRecord}
          open={showDetail}
          onClose={() => { setShowDetail(false); setSelectedRecord(null) }}
          onEdit={(r) => { setShowDetail(false); setSelectedRecord(null); setEditTarget(r) }}
          onApprove={handleApprove}
          onReject={handleReject}
          onComplete={handleComplete}
        />
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={v => !v && setDeleteTarget(null)}
          title="حذف طلب الاستبعاد"
          description={`هل أنت متأكد من حذف ${deleteTarget?.id}؟ لا يمكن التراجع.`}
          onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        />
      </div>
    </Layout>
  )
}
