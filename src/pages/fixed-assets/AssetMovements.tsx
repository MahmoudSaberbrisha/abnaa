import React, { useState, useMemo, useCallback } from "react"
import { useNotifications } from "@/contexts/NotificationsContext"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowUpDown, Plus, MapPin, Users, RefreshCw, Scissors, Merge, TrendingUp, AlertTriangle, BarChart3, Search, FileDown, Printer, CheckCircle2, XCircle, PlayCircle, Clock, Eye, Edit2, Paperclip } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { getMovementStatusColor, type AssetMovement, type MovementType, type MovementStatus, type MovementEditRecord } from "@/utils/assetExtendedHelpers"
import { useMovements } from "@/hooks/useAssetsData"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { MovementRequestDialog } from "@/components/fixed-assets/movements/MovementRequestDialog"
import { MovementDetailSheet } from "@/components/fixed-assets/movements/MovementDetailSheet"
import { EditMovementDialog } from "@/components/fixed-assets/movements/EditMovementDialog"
import { buildPrintHTML } from "@/components/PrintFormView"

const movementsAIActions: AIQuickAction[] = [
  { id: "patterns", label: "تحليل أنماط الحركات", icon: BarChart3, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل أنماط حركات الأصول (نقل، تغيير عهدة، إعادة تصنيف) وحدد الأنماط المتكررة والاتجاهات وقدم توصيات لتحسين إدارة الحركات" },
  { id: "bottlenecks", label: "اختناقات الاعتماد", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حدد الاختناقات في عملية اعتماد الحركات والطلبات المعلقة لفترات طويلة واقترح حلولاً لتسريع الاعتمادات" },
  { id: "optimization", label: "تحسين توزيع الأصول", icon: TrendingUp, color: "text-success", bgColor: "bg-success/10", prompt: "بناءً على بيانات الحركات، اقترح تحسينات لتوزيع الأصول بين المواقع والإدارات لتحقيق أفضل استخدام" },
]

const movementTypeIcons: Record<string, any> = {
  "نقل موقع": MapPin, "تغيير عهدة": Users, "إعادة تصنيف": RefreshCw,
  "تحسين (CapEx)": ArrowUpDown, "تجزئة": Scissors, "دمج": Merge,
}

const priorityColors: Record<string, string> = {
  "عاجل": "bg-destructive text-destructive-foreground",
  "عالي": "bg-warning text-warning-foreground",
  "عادي": "bg-muted text-muted-foreground",
}

export default function AssetMovements() {
  const { addNotification } = useNotifications()
  const { data: dbMovements = [] } = useMovements()
  const [movements, setMovements] = useState<AssetMovement[]>([])
  React.useEffect(() => { if (dbMovements.length > 0) setMovements(dbMovements as any) }, [dbMovements])
  const [filterType, setFilterType] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  // Dialogs
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedMovement, setSelectedMovement] = useState<AssetMovement | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AssetMovement | null>(null)
  const [editTarget, setEditTarget] = useState<AssetMovement | null>(null)

  // Filters
  const filtered = useMemo(() => {
    return movements.filter(m => {
      const matchType = filterType === "all" || m.type === filterType
      const matchStatus = filterStatus === "all" || m.status === filterStatus
      const matchTab = activeTab === "all" || m.type === activeTab
      const matchSearch = !searchQuery ||
        m.assetName.includes(searchQuery) ||
        m.id.includes(searchQuery) ||
        m.assetId.includes(searchQuery) ||
        m.requestedBy.includes(searchQuery)
      return matchType && matchStatus && matchTab && matchSearch
    })
  }, [movements, filterType, filterStatus, activeTab, searchQuery])

  // Stats
  const stats = useMemo(() => ({
    total: movements.length,
    pending: movements.filter(m => m.status === "معلق").length,
    approved: movements.filter(m => m.status === "معتمد").length,
    executed: movements.filter(m => m.status === "منفذ").length,
    rejected: movements.filter(m => m.status === "مرفوض").length,
    transfers: movements.filter(m => m.type === "نقل موقع").length,
    custody: movements.filter(m => m.type === "تغيير عهدة").length,
  }), [movements])

  const types = useMemo(() => [...new Set(movements.map(m => m.type))], [movements])

  // Handlers
  const handleAddMovement = useCallback((data: Omit<AssetMovement, "id">) => {
    const newId = `MOV-${String(movements.length + 1).padStart(3, "0")}`
    setMovements(prev => [{ ...data, id: newId } as AssetMovement, ...prev])
    addNotification({
      title: "طلب حركة جديد",
      message: `تم إنشاء طلب حركة ${data.type} للأصل ${data.assetName} (${newId})`,
      type: "info",
      link: "/fixed-assets/movements",
    })
  }, [movements.length, addNotification])

  const handleApprove = useCallback((id: string, comment: string) => {
    setMovements(prev => prev.map(m =>
      m.id === id ? {
        ...m,
        status: "معتمد" as MovementStatus,
        approvedBy: "المستخدم الحالي",
        approvalHistory: [...(m.approvalHistory || []), {
          role: "المعتمد", name: "المستخدم الحالي",
          date: new Date().toISOString().split("T")[0],
          action: "اعتماد", comment: comment || "تم الاعتماد",
        }],
      } : m
    ))
    addNotification({
      title: "تم اعتماد حركة",
      message: `تم اعتماد الحركة ${id} — ${movements.find(m => m.id === id)?.assetName || ""}`,
      type: "success",
      link: "/fixed-assets/movements",
    })
    toast.success("تم اعتماد الحركة بنجاح")
  }, [addNotification, movements])

  const handleReject = useCallback((id: string, comment: string) => {
    setMovements(prev => prev.map(m =>
      m.id === id ? {
        ...m,
        status: "مرفوض" as MovementStatus,
        approvalHistory: [...(m.approvalHistory || []), {
          role: "المعتمد", name: "المستخدم الحالي",
          date: new Date().toISOString().split("T")[0],
          action: "رفض", comment: comment || "تم الرفض",
        }],
      } : m
    ))
    addNotification({
      title: "تم رفض حركة",
      message: `تم رفض الحركة ${id} — ${movements.find(m => m.id === id)?.assetName || ""}`,
      type: "error",
      link: "/fixed-assets/movements",
    })
    toast.error("تم رفض الحركة")
  }, [addNotification, movements])

  const handleExecute = useCallback((id: string) => {
    setMovements(prev => prev.map(m =>
      m.id === id ? {
        ...m,
        status: "منفذ" as MovementStatus,
        executedBy: "المستخدم الحالي",
        executedDate: new Date().toISOString().split("T")[0],
      } : m
    ))
    addNotification({
      title: "تم تنفيذ حركة",
      message: `تم تنفيذ الحركة ${id} — ${movements.find(m => m.id === id)?.assetName || ""} بنجاح`,
      type: "success",
      link: "/fixed-assets/movements",
    })
    toast.success("تم تنفيذ الحركة بنجاح")
  }, [addNotification, movements])

  const handleDelete = useCallback((m: AssetMovement) => {
    setMovements(prev => prev.filter(x => x.id !== m.id))
    setDeleteTarget(null)
    toast.success(`تم حذف الحركة ${m.id}`)
  }, [])

  const handleEditSave = useCallback((id: string, updates: Partial<AssetMovement>, editRecord: MovementEditRecord) => {
    setMovements(prev => prev.map(m =>
      m.id === id ? {
        ...m,
        ...updates,
        editHistory: [...(m.editHistory || []), editRecord],
      } : m
    ))
  }, [])

  // Export
  const handleExportCsv = useCallback(() => {
    const headers = ["رقم الحركة", "كود الأصل", "الأصل", "النوع", "من", "إلى", "الأولوية", "مقدم الطلب", "التاريخ", "المعتمد", "الحالة"]
    const rows = filtered.map(m => [m.id, m.assetId, m.assetName, m.type, m.fromValue, m.toValue, m.priority, m.requestedBy, m.requestDate, m.approvedBy || "—", m.status])
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `حركات-الأصول-${new Date().toISOString().split("T")[0]}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }, [filtered])

  const handlePrintAll = useCallback(() => {
    const tableRows = filtered.map(m => `
      <tr>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.id}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.assetName}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.type}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.fromValue}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.toValue}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.requestedBy}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.requestDate}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${m.status}</td>
      </tr>
    `).join("")
    const content = `
      <p style="font-size:13px">إجمالي: ${filtered.length} حركة | معلق: ${stats.pending} | معتمد: ${stats.approved} | منفذ: ${stats.executed}</p>
      <table style="width:100%;border-collapse:collapse;margin-top:10px">
        <tr style="background:#f0f0f0;font-weight:bold;font-size:11px">
          <th style="padding:6px;border:1px solid #ddd">الرقم</th>
          <th style="padding:6px;border:1px solid #ddd">الأصل</th>
          <th style="padding:6px;border:1px solid #ddd">النوع</th>
          <th style="padding:6px;border:1px solid #ddd">من</th>
          <th style="padding:6px;border:1px solid #ddd">إلى</th>
          <th style="padding:6px;border:1px solid #ddd">مقدم الطلب</th>
          <th style="padding:6px;border:1px solid #ddd">التاريخ</th>
          <th style="padding:6px;border:1px solid #ddd">الحالة</th>
        </tr>
        ${tableRows}
      </table>
    `
    const html = buildPrintHTML("سجل حركات الأصول", "MOV-RPT", content)
    const win = window.open("", "_blank", "width=1000,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [filtered, stats])

  const buildMovementsAIContext = useCallback(() => {
    const byType = movements.reduce((acc, m) => { acc[m.type] = (acc[m.type] || 0) + 1; return acc }, {} as Record<string, number>)
    const byStatus = movements.reduce((acc, m) => { acc[m.status] = (acc[m.status] || 0) + 1; return acc }, {} as Record<string, number>)
    return JSON.stringify({ totalMovements: movements.length, byType, byStatus,
      movements: movements.map(m => ({ type: m.type, assetName: m.assetName, from: m.fromValue, to: m.toValue, status: m.status, requestDate: m.requestDate, requestedBy: m.requestedBy, priority: m.priority })),
    }, null, 2)
  }, [movements])

  return (
    <Layout title="الحركات والتغييرات" subtitle="نقل، تغيير عهدة، إعادة تصنيف، تحسينات، تجزئة/دمج">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الحركات" value={stats.total} icon={ArrowUpDown} variant="blue" />
          <StatCard title="بانتظار الاعتماد" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="معتمدة" value={stats.approved} icon={CheckCircle2} variant="peach" />
          <StatCard title="منفذة" value={stats.executed} icon={PlayCircle} variant="green" />
          <StatCard title="نقل مواقع" value={stats.transfers} icon={MapPin} variant="blue" />
          <StatCard title="تغيير عهدة" value={stats.custody} icon={Users} variant="peach" />
        </div>

        {/* Type Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="all" className="text-xs">الكل ({movements.length})</TabsTrigger>
            {types.map(t => {
              const Icon = movementTypeIcons[t] || ArrowUpDown
              const count = movements.filter(m => m.type === t).length
              return (
                <TabsTrigger key={t} value={t} className="text-xs gap-1">
                  <Icon className="h-3 w-3" /> {t} ({count})
                </TabsTrigger>
              )
            })}
          </TabsList>
        </Tabs>

        {/* Filters & Actions */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pr-9 w-[220px]"
              placeholder="بحث بالاسم أو الرقم..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="معلق">معلق</SelectItem>
              <SelectItem value="معتمد">معتمد</SelectItem>
              <SelectItem value="منفذ">منفذ</SelectItem>
              <SelectItem value="مرفوض">مرفوض</SelectItem>
            </SelectContent>
          </Select>
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <FileDown className="h-4 w-4 ml-1" /> تصدير
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrintAll}>
              <Printer className="h-4 w-4 ml-1" /> طباعة
            </Button>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="h-4 w-4 ml-1" /> طلب حركة جديد
            </Button>
          </div>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">سجل الحركات ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-[90px]">رقم الحركة</TableHead>
                    <TableHead className="text-right">الأصل</TableHead>
                    <TableHead className="text-right">نوع الحركة</TableHead>
                    <TableHead className="text-right">من</TableHead>
                    <TableHead className="text-right">إلى</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">مقدم الطلب</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right w-[50px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center text-muted-foreground py-10">
                        لا توجد حركات مطابقة للفلاتر
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map(m => {
                      const Icon = movementTypeIcons[m.type] || ArrowUpDown
                      return (
                        <TableRow key={m.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedMovement(m); setShowDetail(true) }}>
                          <TableCell className="font-mono text-primary text-xs">{m.id}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <span className="font-medium text-sm">{m.assetName}</span>
                              {m.attachments && m.attachments.length > 0 && (
                                <Paperclip className="h-3 w-3 text-muted-foreground" />
                              )}
                            </div>
                            <div className="text-xs text-muted-foreground">{m.assetId}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="gap-1 text-xs">
                              <Icon className="h-3 w-3" /> {m.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs max-w-[130px] truncate">{m.fromValue}</TableCell>
                          <TableCell className="text-xs max-w-[130px] truncate">{m.toValue}</TableCell>
                          <TableCell>
                            <Badge className={`text-[10px] ${priorityColors[m.priority]}`}>{m.priority}</Badge>
                          </TableCell>
                          <TableCell className="text-xs">{m.requestedBy}</TableCell>
                          <TableCell className="text-xs">{m.requestDate}</TableCell>
                          <TableCell><Badge className={`text-[10px] ${getMovementStatusColor(m.status)}`}>{m.status}</Badge></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => { setSelectedMovement(m); setShowDetail(true) }}
                              onEdit={m.status === "معلق" ? () => setEditTarget(m) : undefined}
                              onDelete={m.status === "معلق" ? () => setDeleteTarget(m) : undefined}
                              hide={["attachments"]}
                              extraActions={[
                                ...(m.status === "معلق" ? [
                                  { label: "اعتماد", icon: <CheckCircle2 className="h-4 w-4 text-success" />, onClick: () => handleApprove(m.id, "") },
                                  { label: "رفض", icon: <XCircle className="h-4 w-4 text-destructive" />, onClick: () => handleReject(m.id, ""), destructive: true },
                                ] : []),
                                ...(m.status === "معتمد" ? [
                                  { label: "تنفيذ الحركة", icon: <PlayCircle className="h-4 w-4 text-primary" />, onClick: () => handleExecute(m.id) },
                                ] : []),
                              ]}
                              printConfig={{
                                title: `حركة ${m.id} - ${m.type}`,
                                formCode: m.id,
                                getContentHTML: () => `
                                  <table style="width:100%;border-collapse:collapse;font-size:13px">
                                    <tr><td style="padding:6px;border:1px solid #ddd;width:30%;font-weight:bold">الأصل</td><td style="padding:6px;border:1px solid #ddd">${m.assetName} (${m.assetId})</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">النوع</td><td style="padding:6px;border:1px solid #ddd">${m.type}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">من</td><td style="padding:6px;border:1px solid #ddd">${m.fromValue}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">إلى</td><td style="padding:6px;border:1px solid #ddd">${m.toValue}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">مقدم الطلب</td><td style="padding:6px;border:1px solid #ddd">${m.requestedBy}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التاريخ</td><td style="padding:6px;border:1px solid #ddd">${m.requestDate}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الحالة</td><td style="padding:6px;border:1px solid #ddd">${m.status}</td></tr>
                                  </table>
                                `,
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
          title="تحليلات الحركات الذكية"
          actions={movementsAIActions}
          buildContext={buildMovementsAIContext}
        />

        {/* Dialogs */}
        <MovementRequestDialog open={showAddDialog} onClose={() => setShowAddDialog(false)} onSubmit={handleAddMovement} />
        <MovementDetailSheet
          movement={selectedMovement}
          open={showDetail}
          onClose={() => { setShowDetail(false); setSelectedMovement(null) }}
          onApprove={handleApprove}
          onReject={handleReject}
          onExecute={handleExecute}
          onEdit={(m) => { setShowDetail(false); setSelectedMovement(null); setEditTarget(m) }}
        />
        <EditMovementDialog
          movement={editTarget}
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSave={handleEditSave}
        />
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={(v) => !v && setDeleteTarget(null)}
          title="حذف الحركة"
          description={`هل أنت متأكد من حذف الحركة ${deleteTarget?.id}؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        />
      </div>
    </Layout>
  )
}
