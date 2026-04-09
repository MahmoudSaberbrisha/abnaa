import React, { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ShieldCheck, FileText, Clock, AlertTriangle, Plus, Bell, TrendingUp, DollarSign, Search, FileDown, Printer, Wrench, RefreshCw, Eye, Paperclip } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { getWarrantyStatusColor, type WarrantyContract } from "@/utils/assetExtendedHelpers"
import { useWarranties } from "@/hooks/useAssetsData"
import { formatCurrency } from "@/utils/assetHelpers"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { WarrantyFormDialog } from "@/components/fixed-assets/warranties/WarrantyFormDialog"
import { WarrantyDetailSheet } from "@/components/fixed-assets/warranties/WarrantyDetailSheet"
import { useNotifications } from "@/contexts/NotificationsContext"
import { buildPrintHTML } from "@/components/PrintFormView"

const warrantyAIActions: AIQuickAction[] = [
  { id: "expiry", label: "تحليل الانتهاء", icon: Clock, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل حالة الضمانات والعقود القريبة من الانتهاء وقدم خطة عمل لتجديدها أو استبدالها مع تقدير التكاليف" },
  { id: "coverage", label: "تحليل التغطية", icon: ShieldCheck, color: "text-primary", bgColor: "bg-primary/10", prompt: "قيّم مدى تغطية الضمانات والعقود للأصول الحالية وحدد الأصول غير المغطاة واقترح خطط تغطية مناسبة" },
  { id: "cost", label: "تحسين تكاليف العقود", icon: DollarSign, color: "text-success", bgColor: "bg-success/10", prompt: "حلل تكاليف العقود والضمانات واقترح فرص التوفير عبر التفاوض أو تجميع العقود أو تغيير مزودي الخدمة" },
  { id: "renewal", label: "استراتيجية التجديد", icon: TrendingUp, color: "text-info", bgColor: "bg-info/10", prompt: "اقترح استراتيجية شاملة لتجديد العقود والضمانات مع جدول زمني وأولويات ومقارنة بين خيارات التجديد" },
]

const typeIcons: Record<string, any> = {
  "ضمان مصنع": ShieldCheck,
  "عقد صيانة": Wrench,
  "SLA": FileText,
}

export default function AssetWarranties() {
  const { data: dbWarranties = [] } = useWarranties()
  const [warranties, setWarranties] = useState<WarrantyContract[]>([])
  React.useEffect(() => { if (dbWarranties.length > 0) setWarranties(dbWarranties as any) }, [dbWarranties])
  const [filterType, setFilterType] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  // Dialogs
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editTarget, setEditTarget] = useState<WarrantyContract | null>(null)
  const [selectedWarranty, setSelectedWarranty] = useState<WarrantyContract | null>(null)
  const [showDetail, setShowDetail] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<WarrantyContract | null>(null)

  const { addNotification } = useNotifications()

  const filtered = useMemo(() => {
    return warranties.filter(w => {
      const matchType = filterType === "all" || w.type === filterType
      const matchStatus = filterStatus === "all" || w.status === filterStatus
      const matchTab = activeTab === "all" || w.type === activeTab
      const matchSearch = !searchQuery ||
        w.assetName.includes(searchQuery) ||
        w.id.includes(searchQuery) ||
        w.provider.includes(searchQuery) ||
        (w.contractNumber || "").includes(searchQuery)
      return matchType && matchStatus && matchTab && matchSearch
    })
  }, [warranties, filterType, filterStatus, activeTab, searchQuery])

  const stats = useMemo(() => ({
    total: warranties.length,
    active: warranties.filter(w => w.status === "ساري").length,
    expiringSoon: warranties.filter(w => w.status === "قريب الانتهاء").length,
    expired: warranties.filter(w => w.status === "منتهي").length,
    totalCost: warranties.reduce((s, w) => s + w.cost, 0),
    slaCount: warranties.filter(w => w.type === "SLA").length,
  }), [warranties])

  const types = useMemo(() => [...new Set(warranties.map(w => w.type))], [warranties])

  // Handlers
  const handleAdd = useCallback((data: Omit<WarrantyContract, "id">) => {
    const newId = `WRN-${String(warranties.length + 1).padStart(3, "0")}`
    setWarranties(prev => [{ ...data, id: newId } as WarrantyContract, ...prev])
    addNotification({ title: "عقد/ضمان جديد", message: `تم إضافة ${data.type} للأصل ${data.assetName}`, type: "info", link: "/fixed-assets/warranties" })
  }, [warranties.length, addNotification])

  const handleEdit = useCallback((data: Omit<WarrantyContract, "id">) => {
    if (!editTarget) return
    setWarranties(prev => prev.map(w => w.id === editTarget.id ? { ...editTarget, ...data } : w))
    setEditTarget(null)
    toast.success("تم تحديث العقد/الضمان")
  }, [editTarget])

  const handleDelete = useCallback((w: WarrantyContract) => {
    setWarranties(prev => prev.filter(x => x.id !== w.id))
    setDeleteTarget(null)
    toast.success(`تم حذف ${w.id}`)
  }, [])

  const handleRenew = useCallback((w: WarrantyContract) => {
    const today = new Date()
    const oldEnd = new Date(w.endDate)
    const newEnd = new Date(oldEnd)
    newEnd.setFullYear(newEnd.getFullYear() + 1)
    
    setWarranties(prev => prev.map(x => x.id === w.id ? {
      ...x,
      status: "ساري" as const,
      startDate: today.toISOString().split("T")[0],
      endDate: newEnd.toISOString().split("T")[0],
      renewalHistory: [...(x.renewalHistory || []), {
        date: today.toISOString().split("T")[0],
        action: "تجديد",
        by: "المستخدم الحالي",
        notes: `تجديد لمدة سنة حتى ${newEnd.toISOString().split("T")[0]}`,
      }],
    } : x))
    addNotification({ title: "تم تجديد عقد", message: `تم تجديد ${w.type} - ${w.provider} للأصل ${w.assetName}`, type: "success", link: "/fixed-assets/warranties" })
    toast.success("تم تجديد العقد/الضمان بنجاح")
    setShowDetail(false)
  }, [addNotification])

  const handleCancel = useCallback((w: WarrantyContract) => {
    setWarranties(prev => prev.map(x => x.id === w.id ? {
      ...x,
      status: "ملغى" as const,
      renewalHistory: [...(x.renewalHistory || []), {
        date: new Date().toISOString().split("T")[0],
        action: "إلغاء",
        by: "المستخدم الحالي",
        notes: "تم إلغاء العقد",
      }],
    } : x))
    toast.success("تم إلغاء العقد")
    setShowDetail(false)
  }, [])

  // Export
  const handleExportCsv = useCallback(() => {
    const headers = ["الرقم", "رقم العقد", "الأصل", "النوع", "مزود الخدمة", "البداية", "النهاية", "التغطية", "التكلفة", "الحالة"]
    const rows = filtered.map(w => [w.id, w.contractNumber || "", w.assetName, w.type, w.provider, w.startDate, w.endDate, w.coverage, w.cost, w.status])
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `عقود-ضمانات-${new Date().toISOString().split("T")[0]}.csv`; a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات")
  }, [filtered])

  const handlePrintAll = useCallback(() => {
    const tableRows = filtered.map(w => `
      <tr>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.id}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.assetName}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.type}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.provider}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.startDate}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.endDate}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.cost > 0 ? formatCurrency(w.cost) : "مجاني"}</td>
        <td style="padding:4px;border:1px solid #ddd;font-size:11px">${w.status}</td>
      </tr>
    `).join("")
    const content = `
      <p style="font-size:13px">إجمالي: ${filtered.length} | ساري: ${stats.active} | قريب الانتهاء: ${stats.expiringSoon} | منتهي: ${stats.expired} | التكلفة: ${formatCurrency(stats.totalCost)}</p>
      <table style="width:100%;border-collapse:collapse;margin-top:10px">
        <tr style="background:#f0f0f0;font-weight:bold;font-size:11px">
          <th style="padding:6px;border:1px solid #ddd">الرقم</th><th style="padding:6px;border:1px solid #ddd">الأصل</th>
          <th style="padding:6px;border:1px solid #ddd">النوع</th><th style="padding:6px;border:1px solid #ddd">المزود</th>
          <th style="padding:6px;border:1px solid #ddd">البداية</th><th style="padding:6px;border:1px solid #ddd">النهاية</th>
          <th style="padding:6px;border:1px solid #ddd">التكلفة</th><th style="padding:6px;border:1px solid #ddd">الحالة</th>
        </tr>
        ${tableRows}
      </table>`
    const html = buildPrintHTML("سجل العقود والضمانات", "WRN-RPT", content)
    const win = window.open("", "_blank", "width=1000,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [filtered, stats])

  const buildWarrantyAIContext = useCallback(() => {
    const byType = warranties.reduce((acc, w) => { acc[w.type] = (acc[w.type] || 0) + 1; return acc }, {} as Record<string, number>)
    const byStatus = warranties.reduce((acc, w) => { acc[w.status] = (acc[w.status] || 0) + 1; return acc }, {} as Record<string, number>)
    return JSON.stringify({
      totalWarranties: warranties.length, totalCost: stats.totalCost, byType, byStatus,
      warranties: warranties.map(w => ({
        assetName: w.assetName, type: w.type, provider: w.provider,
        startDate: w.startDate, endDate: w.endDate, coverage: w.coverage,
        cost: w.cost, status: w.status, slaResponseTime: w.slaResponseTime, autoRenew: w.autoRenew,
      })),
    }, null, 2)
  }, [warranties, stats])

  function daysRemaining(endDate: string) {
    return Math.ceil((new Date(endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  }

  return (
    <Layout title="العقود والضمان" subtitle="ضمانات المصنع، عقود الصيانة، واتفاقيات الخدمة (SLA)">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي العقود" value={stats.total} icon={ShieldCheck} variant="blue" />
          <StatCard title="ساري المفعول" value={stats.active} icon={ShieldCheck} variant="green" />
          <StatCard title="قريب الانتهاء" value={stats.expiringSoon} icon={AlertTriangle} variant="yellow" />
          <StatCard title="منتهي" value={stats.expired} icon={Clock} variant="peach" />
          <StatCard title="اتفاقيات SLA" value={stats.slaCount} icon={FileText} variant="blue" />
          <StatCard title="إجمالي التكاليف" value={formatCurrency(stats.totalCost)} icon={DollarSign} variant="green" />
        </div>

        {/* Alert */}
        {stats.expiringSoon > 0 && (
          <Card className="border-warning/40 bg-warning/5">
            <CardContent className="p-4 flex items-center gap-3">
              <Bell className="h-5 w-5 text-warning flex-shrink-0" />
              <p className="text-sm font-medium">⚠️ يوجد {stats.expiringSoon} عقد/ضمان قريب الانتهاء — يرجى مراجعتها واتخاذ الإجراء المناسب</p>
            </CardContent>
          </Card>
        )}

        {/* Type Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="all" className="text-xs">الكل ({warranties.length})</TabsTrigger>
            {types.map(t => {
              const Icon = typeIcons[t] || ShieldCheck
              const count = warranties.filter(w => w.type === t).length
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
            <Input className="pr-9 w-[220px]" placeholder="بحث بالاسم أو المزود..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="ساري">ساري</SelectItem>
              <SelectItem value="قريب الانتهاء">قريب الانتهاء</SelectItem>
              <SelectItem value="منتهي">منتهي</SelectItem>
              <SelectItem value="ملغى">ملغى</SelectItem>
            </SelectContent>
          </Select>
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}><FileDown className="h-4 w-4 ml-1" /> تصدير</Button>
            <Button variant="outline" size="sm" onClick={handlePrintAll}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            <Button onClick={() => setShowAddDialog(true)}><Plus className="h-4 w-4 ml-1" /> إضافة عقد/ضمان</Button>
          </div>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">سجل العقود والضمانات ({filtered.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-[90px]">الرقم</TableHead>
                    <TableHead className="text-right">الأصل</TableHead>
                    <TableHead className="text-right">النوع</TableHead>
                    <TableHead className="text-right">مزود الخدمة</TableHead>
                    <TableHead className="text-right">البداية</TableHead>
                    <TableHead className="text-right">النهاية</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                    <TableHead className="text-right">المتبقي</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right w-[50px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-10">لا توجد عقود مطابقة</TableCell></TableRow>
                  ) : (
                    filtered.map(w => {
                      const Icon = typeIcons[w.type] || ShieldCheck
                      const days = daysRemaining(w.endDate)
                      return (
                        <TableRow key={w.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setSelectedWarranty(w); setShowDetail(true) }}>
                          <TableCell className="font-mono text-primary text-xs">{w.id}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <span className="font-medium text-sm">{w.assetName}</span>
                              {w.attachments && w.attachments.length > 0 && <Paperclip className="h-3 w-3 text-muted-foreground" />}
                            </div>
                            <div className="text-xs text-muted-foreground">{w.assetId}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="gap-1 text-xs"><Icon className="h-3 w-3" /> {w.type}</Badge>
                          </TableCell>
                          <TableCell className="text-sm">{w.provider}</TableCell>
                          <TableCell className="text-xs">{w.startDate}</TableCell>
                          <TableCell className="text-xs">{w.endDate}</TableCell>
                          <TableCell className="font-medium text-sm">{w.cost > 0 ? formatCurrency(w.cost) : "مجاني"}</TableCell>
                          <TableCell>
                            {days > 0 ? (
                              <span className={`text-xs font-medium ${days <= 90 ? "text-warning" : "text-success"}`}>{days} يوم</span>
                            ) : (
                              <span className="text-xs text-destructive font-medium">منتهي</span>
                            )}
                          </TableCell>
                          <TableCell><Badge className={`text-[10px] ${getWarrantyStatusColor(w.status)}`}>{w.status}</Badge></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => { setSelectedWarranty(w); setShowDetail(true) }}
                              onEdit={() => setEditTarget(w)}
                              onDelete={w.status !== "ساري" ? () => setDeleteTarget(w) : undefined}
                              hide={["attachments"]}
                              extraActions={[
                                ...(w.status === "قريب الانتهاء" || w.status === "منتهي" ? [
                                  { label: "تجديد", icon: <RefreshCw className="h-4 w-4 text-success" />, onClick: () => handleRenew(w) },
                                ] : []),
                              ]}
                              printConfig={{
                                title: `${w.type} - ${w.contractNumber || w.id}`,
                                formCode: w.id,
                                getContentHTML: () => `
                                  <table style="width:100%;border-collapse:collapse;font-size:13px">
                                    <tr><td style="padding:6px;border:1px solid #ddd;width:30%;font-weight:bold">الأصل</td><td style="padding:6px;border:1px solid #ddd">${w.assetName} (${w.assetId})</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">النوع</td><td style="padding:6px;border:1px solid #ddd">${w.type}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">المزود</td><td style="padding:6px;border:1px solid #ddd">${w.provider}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الفترة</td><td style="padding:6px;border:1px solid #ddd">${w.startDate} — ${w.endDate}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">التكلفة</td><td style="padding:6px;border:1px solid #ddd">${w.cost > 0 ? formatCurrency(w.cost) : "مجاني"}</td></tr>
                                    <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">الحالة</td><td style="padding:6px;border:1px solid #ddd">${w.status}</td></tr>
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
          title="تحليلات العقود والضمانات الذكية"
          actions={warrantyAIActions}
          buildContext={buildWarrantyAIContext}
        />

        {/* Dialogs */}
        <WarrantyFormDialog
          open={showAddDialog}
          onClose={() => setShowAddDialog(false)}
          onSubmit={handleAdd}
        />
        <WarrantyFormDialog
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          onSubmit={handleEdit}
          editData={editTarget}
          key={editTarget?.id || "new"}
        />
        <WarrantyDetailSheet
          warranty={selectedWarranty}
          open={showDetail}
          onClose={() => { setShowDetail(false); setSelectedWarranty(null) }}
          onEdit={(w) => { setShowDetail(false); setSelectedWarranty(null); setEditTarget(w) }}
          onRenew={handleRenew}
          onCancel={handleCancel}
        />
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={v => !v && setDeleteTarget(null)}
          title="حذف العقد/الضمان"
          description={`هل أنت متأكد من حذف ${deleteTarget?.id}؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        />
      </div>
    </Layout>
  )
}
