import { useState, useMemo, useCallback, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Wrench, ShieldCheck, Brain, Plus, Calendar, DollarSign, AlertTriangle, TrendingUp, Clock, Search, FileDown, Printer, CheckCircle2, PlayCircle, XCircle, Paperclip } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { getMaintenanceStatusColor, getPriorityColor, formatCurrency, type MaintenanceRecord } from "@/utils/assetHelpers"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { MaintenanceFormDialog } from "@/components/fixed-assets/maintenance/MaintenanceFormDialog"
import { MaintenanceDetailSheet } from "@/components/fixed-assets/maintenance/MaintenanceDetailSheet"
import { TypeDistributionChart, MonthlyCostTrendChart, MTTRComparisonChart } from "@/components/fixed-assets/maintenance/MaintenanceCharts"
import { useNotifications } from "@/contexts/NotificationsContext"
import { buildPrintHTML } from "@/components/PrintFormView"
import { useMaintenanceRecords } from "@/hooks/useAssetsData"

function mapDbMaintenanceToUi(row: Record<string, any>): MaintenanceRecord {
  return {
    id: row.id?.substring(0, 8) || row.id,
    assetId: row.asset_id || "",
    assetName: row.title || "",
    type: (row.type === "preventive" ? "وقائية" : row.type === "corrective" ? "علاجية" : row.type === "predictive" ? "تنبؤية" : row.type || "علاجية") as any,
    description: row.description || "",
    status: (row.status === "completed" ? "مكتملة" : row.status === "in_progress" ? "قيد التنفيذ" : row.status === "scheduled" ? "مجدولة" : row.status === "cancelled" ? "ملغاة" : row.status || "مجدولة") as any,
    priority: (row.priority === "critical" ? "حرجة" : row.priority === "high" ? "عالية" : row.priority === "medium" ? "متوسطة" : row.priority === "low" ? "منخفضة" : row.priority || "متوسطة") as any,
    scheduledDate: row.scheduled_date || "",
    completedDate: row.completed_date || undefined,
    cost: row.cost || 0,
    estimatedCost: row.cost || 0,
    technician: row.performed_by || "",
    notes: row.notes || "",
  }
}

const maintenanceAIActions: AIQuickAction[] = [
  { id: "analysis", label: "تحليل الصيانة", icon: Wrench, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل بيانات الصيانة وقدم ملخصاً تنفيذياً عن الأداء والتكاليف ومؤشرات MTTR وMTBF واقترح تحسينات" },
  { id: "predictive", label: "تنبؤات الأعطال", icon: Brain, color: "text-info", bgColor: "bg-info/10", prompt: "بناءً على بيانات الصيانة الحالية، تنبأ بالأصول الأكثر عرضة للعطل القادم وحدد أولويات الصيانة الوقائية مع تقدير درجات المخاطر" },
  { id: "cost", label: "تحسين التكاليف", icon: DollarSign, color: "text-success", bgColor: "bg-success/10", prompt: "حلل تكاليف الصيانة الفعلية مقابل التقديرية وحدد الفرص لتقليل التكاليف واقترح خطط صيانة وقائية فعالة" },
  { id: "schedule", label: "تحسين الجدولة", icon: Clock, color: "text-warning", bgColor: "bg-warning/10", prompt: "راجع جدولة الصيانة الحالية واقترح تحسينات لتقليل التداخلات وتعظيم استخدام الموارد وتقليل أوقات التوقف" },
]

const typeIcons: Record<string, any> = { "وقائية": ShieldCheck, "علاجية": Wrench, "تنبؤية": Brain }

export default function AssetMaintenance() {
  const { data: dbRecords } = useMaintenanceRecords()
  const [records, setRecords] = useState<MaintenanceRecord[]>([])

  useEffect(() => {
    if (dbRecords) setRecords(dbRecords.map(r => mapDbMaintenanceToUi(r)))
  }, [dbRecords])
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editTarget, setEditTarget] = useState<MaintenanceRecord | null>(null)
  const [selectedRecord, setSelectedRecord] = useState<MaintenanceRecord | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<MaintenanceRecord | null>(null)

  const { addNotification } = useNotifications()

  const filtered = useMemo(() => {
    return records.filter(r => {
      const matchStatus = filterStatus === "all" || r.status === filterStatus
      const matchTab = activeTab === "all" || r.type === activeTab
      const matchSearch = !searchQuery ||
        r.assetName.includes(searchQuery) || r.id.includes(searchQuery) ||
        r.technician.includes(searchQuery) || r.description.includes(searchQuery)
      return matchStatus && matchTab && matchSearch
    })
  }, [records, filterStatus, activeTab, searchQuery])

  const stats = useMemo(() => {
    const totalCost = records.reduce((s, r) => s + r.cost, 0)
    const estCost = records.reduce((s, r) => s + (r.estimatedCost || 0), 0)
    const completed = records.filter(r => r.status === "مكتملة")
    const avgMttr = completed.filter(r => r.mttr).reduce((s, r) => s + (r.mttr || 0), 0) / (completed.filter(r => r.mttr).length || 1)
    return {
      total: records.length,
      scheduled: records.filter(r => r.status === "مجدولة").length,
      inProgress: records.filter(r => r.status === "قيد التنفيذ").length,
      completed: completed.length,
      overdue: records.filter(r => r.status === "متأخرة").length,
      totalCost,
      estCost,
      avgMttr: Math.round(avgMttr * 10) / 10,
      preventive: records.filter(r => r.type === "وقائية").length,
      corrective: records.filter(r => r.type === "علاجية").length,
      predictive: records.filter(r => r.type === "تنبؤية").length,
    }
  }, [records])

  const types = useMemo(() => [...new Set(records.map(r => r.type))], [records])

  // Handlers
  const handleAdd = useCallback((data: Omit<MaintenanceRecord, "id">) => {
    const newId = `MNT-${String(records.length + 1).padStart(3, "0")}`
    setRecords(prev => [{ ...data, id: newId } as MaintenanceRecord, ...prev])
    addNotification({ title: "طلب صيانة جديد", message: `تم إنشاء طلب صيانة ${data.type} للأصل ${data.assetName}`, type: "info", link: "/fixed-assets/maintenance" })
  }, [records.length, addNotification])

  const handleEdit = useCallback((data: Omit<MaintenanceRecord, "id">) => {
    if (!editTarget) return
    setRecords(prev => prev.map(r => r.id === editTarget.id ? { ...editTarget, ...data } : r))
    setEditTarget(null)
  }, [editTarget])

  const handleDelete = useCallback((r: MaintenanceRecord) => {
    setRecords(prev => prev.filter(x => x.id !== r.id))
    setDeleteTarget(null)
    toast.success(`تم حذف ${r.id}`)
  }, [])

  const handleStart = useCallback((r: MaintenanceRecord) => {
    setRecords(prev => prev.map(x => x.id === r.id ? { ...x, status: "قيد التنفيذ" as const } : x))
    addNotification({ title: "بدء تنفيذ صيانة", message: `تم بدء تنفيذ ${r.type} للأصل ${r.assetName}`, type: "info", link: "/fixed-assets/maintenance" })
    toast.success("تم بدء تنفيذ الصيانة")
  }, [addNotification])

  const handleComplete = useCallback((r: MaintenanceRecord) => {
    const today = new Date().toISOString().split("T")[0]
    setRecords(prev => prev.map(x => x.id === r.id ? { ...x, status: "مكتملة" as const, completedDate: today, cost: x.estimatedCost || x.cost } : x))
    addNotification({ title: "إتمام صيانة", message: `تم إتمام ${r.type} للأصل ${r.assetName} بنجاح`, type: "success", link: "/fixed-assets/maintenance" })
    toast.success("تم إتمام الصيانة بنجاح")
  }, [addNotification])

  const handleCancel = useCallback((r: MaintenanceRecord) => {
    setRecords(prev => prev.map(x => x.id === r.id ? { ...x, status: "ملغاة" as const } : x))
    toast.success("تم إلغاء طلب الصيانة")
  }, [])

  // Export
  const handleExportCsv = useCallback(() => {
    const headers = ["الرقم", "الأصل", "النوع", "الوصف", "الأولوية", "التاريخ", "الفني", "التكلفة التقديرية", "التكلفة الفعلية", "الحالة"]
    const rows = filtered.map(r => [r.id, r.assetName, r.type, r.description, r.priority, r.scheduledDate, r.technician, r.estimatedCost || 0, r.cost, r.status])
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `صيانة-أصول-${new Date().toISOString().split("T")[0]}.csv`; a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات")
  }, [filtered])

  const handlePrintAll = useCallback(() => {
    const tableRows = filtered.map(r => `
      <tr>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${r.id}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${r.assetName}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${r.type}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${r.priority}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${r.scheduledDate}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${r.technician}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${formatCurrency(r.cost)}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${r.status}</td>
      </tr>`).join("")
    const content = `
      <p style="font-size:13px">إجمالي: ${filtered.length} | مجدولة: ${stats.scheduled} | قيد التنفيذ: ${stats.inProgress} | مكتملة: ${stats.completed} | التكاليف: ${formatCurrency(stats.totalCost)}</p>
      <table style="width:100%;border-collapse:collapse;margin-top:10px">
        <tr style="background:#f0f0f0;font-weight:bold;font-size:11px">
          <th style="padding:6px;border:1px solid #ddd">الرقم</th><th style="padding:6px;border:1px solid #ddd">الأصل</th>
          <th style="padding:6px;border:1px solid #ddd">النوع</th><th style="padding:6px;border:1px solid #ddd">الأولوية</th>
          <th style="padding:6px;border:1px solid #ddd">التاريخ</th><th style="padding:6px;border:1px solid #ddd">الفني</th>
          <th style="padding:6px;border:1px solid #ddd">التكلفة</th><th style="padding:6px;border:1px solid #ddd">الحالة</th>
        </tr>${tableRows}</table>`
    const html = buildPrintHTML("سجل صيانة الأصول", "MNT-RPT", content)
    const win = window.open("", "_blank", "width=1000,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [filtered, stats])

  const buildMaintenanceAIContext = useCallback(() => {
    const byType = records.reduce((acc, r) => { acc[r.type] = (acc[r.type] || 0) + 1; return acc }, {} as Record<string, number>)
    const byStatus = records.reduce((acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc }, {} as Record<string, number>)
    return JSON.stringify({
      totalRecords: records.length, totalCost: stats.totalCost, avgMTTR: stats.avgMttr,
      byType, byStatus,
      records: records.map(r => ({
        assetName: r.assetName, type: r.type, description: r.description,
        priority: r.priority, status: r.status, cost: r.cost, estimatedCost: r.estimatedCost,
        scheduledDate: r.scheduledDate, technician: r.technician, downtime: r.downtime, mttr: r.mttr,
        aiPrediction: r.aiPrediction,
      })),
    }, null, 2)
  }, [records, stats])

  return (
    <Layout title="إدارة الصيانة" subtitle="صيانة وقائية – علاجية – تنبؤية بالذكاء الاصطناعي">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={Wrench} variant="blue" />
          <StatCard title="مجدولة" value={stats.scheduled} icon={Calendar} variant="yellow" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={PlayCircle} variant="peach" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle2} variant="green" />
          <StatCard title="متأخرة" value={stats.overdue} icon={AlertTriangle} variant="peach" />
          <StatCard title="متوسط MTTR" value={`${stats.avgMttr} ساعة`} icon={Clock} variant="blue" />
          <StatCard title="إجمالي التكاليف" value={formatCurrency(stats.totalCost)} icon={DollarSign} variant="green" />
        </div>

        {/* Overdue Alert */}
        {stats.overdue > 0 && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm font-medium">⚠️ يوجد {stats.overdue} طلب صيانة متأخر عن الموعد المجدول — يرجى المتابعة الفورية</p>
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TypeDistributionChart records={records} />
          <MonthlyCostTrendChart records={records} />
          <MTTRComparisonChart records={records} />
        </div>

        {/* Type Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="all" className="text-xs">الكل ({records.length})</TabsTrigger>
            {types.map(t => {
              const Icon = typeIcons[t] || Wrench
              const count = records.filter(r => r.type === t).length
              return (
                <TabsTrigger key={t} value={t} className="text-xs gap-1"><Icon className="h-3 w-3" /> {t} ({count})</TabsTrigger>
              )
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
              <SelectItem value="مجدولة">مجدولة</SelectItem>
              <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
              <SelectItem value="مكتملة">مكتملة</SelectItem>
              <SelectItem value="متأخرة">متأخرة</SelectItem>
              <SelectItem value="ملغاة">ملغاة</SelectItem>
            </SelectContent>
          </Select>
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}><FileDown className="h-4 w-4 ml-1" /> تصدير</Button>
            <Button variant="outline" size="sm" onClick={handlePrintAll}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            <Button onClick={() => setShowAddDialog(true)}><Plus className="h-4 w-4 ml-1" /> طلب صيانة جديد</Button>
          </div>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">سجل الصيانة ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-[90px]">الرقم</TableHead>
                    <TableHead className="text-right">الأصل</TableHead>
                    <TableHead className="text-right">النوع</TableHead>
                    <TableHead className="text-right">الوصف</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">الفني</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right w-[50px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-10">لا توجد سجلات مطابقة</TableCell></TableRow>
                  ) : (
                    filtered.map(r => {
                      const Icon = typeIcons[r.type] || Wrench
                      return (
                        <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedRecord(r); setShowDetail(true) }}>
                          <TableCell className="font-mono text-primary text-xs">{r.id}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <span className="font-medium text-sm">{r.assetName}</span>
                              {r.aiPrediction && <Brain className="h-3 w-3 text-primary" />}
                              {r.attachments && r.attachments.length > 0 && <Paperclip className="h-3 w-3 text-muted-foreground" />}
                            </div>
                            <div className="text-xs text-muted-foreground">{r.assetId}</div>
                          </TableCell>
                          <TableCell><Badge variant="outline" className="gap-1 text-xs"><Icon className="h-3 w-3" /> {r.type}</Badge></TableCell>
                          <TableCell className="text-xs max-w-[180px] truncate">{r.description}</TableCell>
                          <TableCell><Badge className={`text-[10px] ${getPriorityColor(r.priority)}`}>{r.priority}</Badge></TableCell>
                          <TableCell className="text-xs">{r.scheduledDate}</TableCell>
                          <TableCell className="text-xs">{r.technician}</TableCell>
                          <TableCell className="font-medium text-sm">{r.cost > 0 ? formatCurrency(r.cost) : formatCurrency(r.estimatedCost || 0)}</TableCell>
                          <TableCell><Badge className={`text-[10px] ${getMaintenanceStatusColor(r.status)}`}>{r.status}</Badge></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => { setSelectedRecord(r); setShowDetail(true) }}
                              onEdit={r.status !== "مكتملة" && r.status !== "ملغاة" ? () => setEditTarget(r) : undefined}
                              onDelete={r.status === "مجدولة" || r.status === "ملغاة" ? () => setDeleteTarget(r) : undefined}
                              hide={["attachments"]}
                              extraActions={[
                                ...(r.status === "مجدولة" || r.status === "متأخرة" ? [
                                  { label: "بدء التنفيذ", icon: <PlayCircle className="h-4 w-4 text-primary" />, onClick: () => handleStart(r) },
                                ] : []),
                                ...(r.status === "قيد التنفيذ" ? [
                                  { label: "إتمام الصيانة", icon: <CheckCircle2 className="h-4 w-4 text-success" />, onClick: () => handleComplete(r) },
                                ] : []),
                                ...(r.status === "مجدولة" || r.status === "متأخرة" ? [
                                  { label: "إلغاء", icon: <XCircle className="h-4 w-4 text-destructive" />, onClick: () => handleCancel(r), destructive: true },
                                ] : []),
                              ]}
                              printConfig={{
                                title: `طلب صيانة ${r.id}`,
                                formCode: r.id,
                                getContentHTML: () => `
                                  <table style="width:100%;border-collapse:collapse;font-size:13px">
                                    <tr><td style="padding:6px;border:1px solid #ddd;width:30%;font-weight:bold">الأصل</td><td style="padding:6px;border:1px solid #ddd">${r.assetName}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">النوع</td><td style="padding:6px;border:1px solid #ddd">${r.type}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الوصف</td><td style="padding:6px;border:1px solid #ddd">${r.description}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الأولوية</td><td style="padding:6px;border:1px solid #ddd">${r.priority}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التاريخ</td><td style="padding:6px;border:1px solid #ddd">${r.scheduledDate}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الفني</td><td style="padding:6px;border:1px solid #ddd">${r.technician}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التكلفة</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(r.cost)}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الحالة</td><td style="padding:6px;border:1px solid #ddd">${r.status}</td></tr>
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
          title="تحليلات الصيانة الذكية"
          actions={maintenanceAIActions}
          buildContext={buildMaintenanceAIContext}
        />

        {/* Dialogs */}
        <MaintenanceFormDialog open={showAddDialog} onClose={() => setShowAddDialog(false)} onSubmit={handleAdd} />
        <MaintenanceFormDialog open={!!editTarget} onClose={() => setEditTarget(null)} onSubmit={handleEdit} editData={editTarget} key={editTarget?.id || "new"} />
        <MaintenanceDetailSheet
          record={selectedRecord}
          open={showDetail}
          onClose={() => { setShowDetail(false); setSelectedRecord(null) }}
          onEdit={(r) => { setShowDetail(false); setSelectedRecord(null); setEditTarget(r) }}
          onStart={handleStart}
          onComplete={handleComplete}
          onCancel={handleCancel}
        />
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={v => !v && setDeleteTarget(null)}
          title="حذف طلب الصيانة"
          description={`هل أنت متأكد من حذف ${deleteTarget?.id}؟ لا يمكن التراجع.`}
          onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        />
      </div>
    </Layout>
  )
}
