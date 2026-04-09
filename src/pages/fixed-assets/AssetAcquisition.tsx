import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ShoppingCart, Plus, FileText, Eye, CheckCircle, Clock, XCircle, AlertTriangle, Pencil, Trash2, Printer, Paperclip, Copy, Download, Search, Filter, X, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { toast } from "@/components/ui/sonner"
import { getAcquisitionStatusColor, getPriorityColor, type AcquisitionRequest } from "@/utils/assetExtendedHelpers"
import { StatCard } from "@/components/StatCard"
import AcquisitionFormDialog from "@/components/fixed-assets/AcquisitionFormDialog"
import AcquisitionDetailSheet from "@/components/fixed-assets/AcquisitionDetailSheet"

import { ConfirmDialog } from "@/components/ConfirmDialog"
import { buildPrintHTML, buildInfoGridHTML, buildWorkflowHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import { exportAcquisitionsCsv } from "@/utils/exportAcquisitionCsv"
import { useAcquisitions } from "@/hooks/useAssetsData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

function mapDbAcquisitionToUi(row: Record<string, any>): AcquisitionRequest {
  return {
    id: row.request_number || row.id?.substring(0, 8),
    assetDescription: row.title || row.description || "",
    category: row.category || "أجهزة إلكترونية",
    costCenter: "CC-IT-001",
    quantity: row.quantity || 1,
    estimatedCost: row.estimated_cost || 0,
    priority: (row.priority || "متوسط") as any,
    status: (row.status || "مسودة") as any,
    requestedBy: row.requested_by || row.created_by || "",
    requestDate: row.requested_date || row.created_at?.split("T")[0] || "",
    justification: row.notes || row.description || "",
    approvals: [],
    auditTrail: [{ action: "إنشاء", by: row.created_by || "", date: row.created_at || "", details: "تم إنشاء الطلب" }],
    rfqQuotes: [],
    poNumber: undefined,
    supplier: row.vendor || undefined,
  }
}

type TabKey = "الكل" | "مسودة" | "بانتظار الموافقة" | "معتمد" | "أمر شراء" | "مستلم" | "مرفوض"

export default function AssetAcquisition() {
  const { data: dbAcquisitions } = useAcquisitions()
  const [data, setData] = useState<AcquisitionRequest[]>([])

  useEffect(() => {
    if (dbAcquisitions) setData(dbAcquisitions.map(r => mapDbAcquisitionToUi(r)))
  }, [dbAcquisitions])
  const [activeTab, setActiveTab] = useState<TabKey>("الكل")
  const [formOpen, setFormOpen] = useState(false)
  const [editReq, setEditReq] = useState<AcquisitionRequest | null>(null)
  const [selected, setSelected] = useState<AcquisitionRequest | null>(null)
  const [deleteReq, setDeleteReq] = useState<AcquisitionRequest | null>(null)

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("")
  const [filterCategory, setFilterCategory] = useState("الكل")
  const [filterPriority, setFilterPriority] = useState("الكل")
  const [filterRequester, setFilterRequester] = useState("الكل")
  const [showFilters, setShowFilters] = useState(false)

  const categories = useMemo(() => ["الكل", ...new Set(data.map(d => d.category))], [data])
  const requesters = useMemo(() => ["الكل", ...new Set(data.map(d => d.requestedBy))], [data])

  const stats = useMemo(() => ({
    total: data.length,
    pending: data.filter(a => a.status === "بانتظار الموافقة").length,
    approved: data.filter(a => a.status === "معتمد" || a.status === "أمر شراء" || a.status === "مستلم").length,
    totalValue: data.reduce((s, a) => s + a.estimatedCost, 0),
    rejected: data.filter(a => a.status === "مرفوض").length,
  }), [data])

  const filtered = useMemo(() => {
    let result = activeTab === "الكل" ? data : data.filter(a => a.status === activeTab)
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      result = result.filter(a =>
        a.assetDescription.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.justification.toLowerCase().includes(q)
      )
    }
    if (filterCategory !== "الكل") result = result.filter(a => a.category === filterCategory)
    if (filterPriority !== "الكل") result = result.filter(a => a.priority === filterPriority)
    if (filterRequester !== "الكل") result = result.filter(a => a.requestedBy === filterRequester)
    return result
  }, [data, activeTab, searchQuery, filterCategory, filterPriority, filterRequester])

  const tabCounts: Record<TabKey, number> = useMemo(() => ({
    "الكل": data.length,
    "مسودة": data.filter(a => a.status === "مسودة").length,
    "بانتظار الموافقة": data.filter(a => a.status === "بانتظار الموافقة").length,
    "معتمد": data.filter(a => a.status === "معتمد").length,
    "أمر شراء": data.filter(a => a.status === "أمر شراء").length,
    "مستلم": data.filter(a => a.status === "مستلم").length,
    "مرفوض": data.filter(a => a.status === "مرفوض").length,
  }), [data])

  const handleNewRequest = (req: AcquisitionRequest) => {
    setData(prev => [req, ...prev])
  }

  const handleEditSubmit = (req: AcquisitionRequest) => {
    setData(prev => prev.map(a => a.id === req.id ? req : a))
    setEditReq(null)
  }

  const handleStatusChange = (id: string, newStatus: AcquisitionRequest["status"]) => {
    setData(prev => prev.map(a => {
      if (a.id !== id) return a
      const now = new Date()
      const updated = { ...a, status: newStatus }
      updated.auditTrail = [...a.auditTrail, {
        action: `تغيير الحالة إلى ${newStatus}`,
        by: "المستخدم الحالي",
        date: now.toLocaleString("ar-SA"),
        details: `تم تغيير حالة الطلب من "${a.status}" إلى "${newStatus}"`
      }]
      return updated
    }))
    setSelected(prev => prev?.id === id ? { ...prev, status: newStatus } : prev)
  }

  const handleDelete = (id: string) => {
    setData(prev => prev.filter(a => a.id !== id))
    setDeleteReq(null)
    toast.success("تم حذف الطلب بنجاح")
  }

  const handleDuplicate = (req: AcquisitionRequest) => {
    const newId = `PR-${new Date().getFullYear()}-${String(data.length + 1).padStart(3, "0")}`
    const dup: AcquisitionRequest = {
      ...req,
      id: newId,
      status: "مسودة",
      requestDate: new Date().toISOString().split("T")[0],
      approvals: [],
      auditTrail: [{ action: "نسخ الطلب", by: "المستخدم الحالي", date: new Date().toLocaleString("ar-SA"), details: `تم نسخ الطلب من ${req.id}` }],
    }
    setData(prev => [dup, ...prev])
    toast.success(`تم نسخ الطلب كـ ${newId}`)
  }

  const handleRFQUpdate = (id: string, quotes: any[]) => {
    setData(prev => prev.map(a => {
      if (a.id !== id) return a
      return {
        ...a,
        rfqQuotes: quotes,
        auditTrail: [...a.auditTrail, {
          action: "إضافة عروض أسعار",
          by: "المستخدم الحالي",
          date: new Date().toLocaleString("ar-SA"),
          details: `تم إضافة ${quotes.length} عرض أسعار`
        }]
      }
    }))
    setSelected(prev => prev?.id === id ? { ...prev, rfqQuotes: quotes } : prev)
  }

  const clearFilters = () => {
    setSearchQuery("")
    setFilterCategory("الكل")
    setFilterPriority("الكل")
    setFilterRequester("الكل")
  }

  const hasActiveFilters = searchQuery || filterCategory !== "الكل" || filterPriority !== "الكل" || filterRequester !== "الكل"

  const buildAcquisitionContent = (req: AcquisitionRequest) => {
    const steps = ["مسودة", "بانتظار الموافقة", "معتمد", "أمر شراء", "مستلم"]
    const currentIdx = steps.indexOf(req.status)
    const workflowSteps = steps.map((s, i) => ({
      label: s,
      status: (i < currentIdx ? "done" : i === currentIdx ? "current" : "pending") as "done" | "current" | "pending"
    }))
    return buildInfoGridHTML([
      { label: "رقم الطلب", value: req.id },
      { label: "وصف الأصل", value: req.assetDescription },
      { label: "التصنيف", value: req.category },
      { label: "الأولوية", value: req.priority },
      { label: "الكمية", value: String(req.quantity) },
      { label: "التكلفة المقدرة", value: `${req.estimatedCost.toLocaleString("ar-SA")} ر.س` },
      { label: "مقدم الطلب", value: req.requestedBy },
      { label: "تاريخ الطلب", value: req.requestDate },
      { label: "الحالة", value: req.status },
    ]) +
    `<div class="section"><h3 class="section-title">المبرر والتفاصيل</h3><p style="font-size:12px;line-height:2;background:#f8fafc;padding:12px;border-radius:8px">${req.justification}</p></div>` +
    buildWorkflowHTML(workflowSteps) +
    buildSignaturesHTML(["مقدم الطلب", "مدير القسم", "مدير المالية", "المدير العام"])
  }

  const handlePrint = (req: AcquisitionRequest) => {
    const html = buildPrintHTML(`طلب اقتناء أصل — ${req.id}`, req.id, buildAcquisitionContent(req))
    const win = window.open("", "_blank", "width=900,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }

  const handleExportPDF = async (req: AcquisitionRequest) => {
    toast.info("جارٍ تجهيز ملف PDF...")
    const html = buildPrintHTML(`طلب اقتناء أصل — ${req.id}`, req.id, buildAcquisitionContent(req))
    const container = document.createElement("div")
    container.innerHTML = html.replace(/<!DOCTYPE.*?<body[^>]*>/s, "").replace(/<\/body>.*$/s, "")
    container.style.position = "absolute"
    container.style.left = "-9999px"
    container.style.width = "210mm"
    container.style.direction = "rtl"
    container.style.fontFamily = "Cairo, sans-serif"
    document.body.appendChild(container)
    try {
      const html2pdf = (await import("html2pdf.js")).default
      await html2pdf().set({
        margin: [10, 10, 10, 10],
        filename: `${req.id}-طلب-اقتناء.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, letterRendering: true },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      }).from(container).save()
      toast.success("تم تصدير الملف بنجاح")
    } catch {
      toast.error("فشل تصدير PDF")
    } finally {
      document.body.removeChild(container)
    }
  }

  const tabs: TabKey[] = ["الكل", "مسودة", "بانتظار الموافقة", "معتمد", "أمر شراء", "مستلم", "مرفوض"]

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات اقتناء الأصول`



  return (
    <Layout title="اقتناء الأصول" subtitle="إدارة طلبات الشراء والاعتماد (PR → RFQ → PO)">
      <div className="space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={ShoppingCart} variant="blue" />
          <StatCard title="بانتظار الموافقة" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="معتمدة / قيد التنفيذ" value={stats.approved} icon={CheckCircle} variant="green" />
          <StatCard title="مرفوضة" value={stats.rejected} icon={XCircle} variant="peach" />
          <StatCard title="إجمالي التكلفة المقدرة" value={`${stats.totalValue.toLocaleString("ar-SA")} ر.س`} icon={FileText} variant="primary" />
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="بحث بالوصف أو رقم الطلب..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pr-9"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="h-4 w-4 ml-1" />
            فلاتر
            {hasActiveFilters && <Badge variant="secondary" className="mr-1 h-4 px-1 text-[10px]">!</Badge>}
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4 ml-1" /> مسح الفلاتر
            </Button>
          )}
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={() => exportAcquisitionsCsv(filtered)}>
              <Download className="h-4 w-4 ml-1" /> تصدير CSV
            </Button>
            <Button onClick={() => { setEditReq(null); setFormOpen(true) }}>
              <Plus className="h-4 w-4 ml-1" /> طلب اقتناء جديد
            </Button>
          </div>
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <Card className="border-dashed">
            <CardContent className="pt-4 pb-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">التصنيف</label>
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">الأولوية</label>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["الكل", "عاجل", "عالي", "متوسط", "منخفض"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">مقدم الطلب</label>
                  <Select value={filterRequester} onValueChange={setFilterRequester}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>{requesters.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pipeline Tabs + Table */}
        <Card className="shadow-elegant">
          <CardContent className="pt-6">
            <Tabs value={activeTab} onValueChange={v => setActiveTab(v as TabKey)}>
              <TabsList dir="rtl" className="w-full grid grid-flow-col auto-cols-max justify-start h-auto gap-1 bg-transparent p-0 mb-4 overflow-x-auto">
                {tabs.map(tab => (
                  <TabsTrigger key={tab} value={tab} className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-full px-4 py-1.5 text-xs border whitespace-nowrap">
                    {tab} <Badge variant="secondary" className="mr-1 text-[10px] px-1.5 py-0 h-4 min-w-[18px]">{tabCounts[tab]}</Badge>
                  </TabsTrigger>
                ))}
              </TabsList>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الطلب</TableHead>
                      <TableHead className="text-right">وصف الأصل</TableHead>
                      <TableHead className="text-right">التصنيف</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">الكمية</TableHead>
                      <TableHead className="text-right">التكلفة المقدرة</TableHead>
                      <TableHead className="text-right">مقدم الطلب</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراء</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="text-center py-12 text-muted-foreground">
                          <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-40" />
                          {hasActiveFilters ? "لا توجد نتائج تطابق معايير البحث" : "لا توجد طلبات في هذه المرحلة"}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filtered.map(req => (
                        <TableRow key={req.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelected(req)}>
                          <TableCell className="font-mono text-primary font-medium">{req.id}</TableCell>
                          <TableCell className="font-medium max-w-[200px] truncate">{req.assetDescription}</TableCell>
                          <TableCell><Badge variant="outline">{req.category}</Badge></TableCell>
                          <TableCell><Badge className={getPriorityColor(req.priority)}>{req.priority}</Badge></TableCell>
                          <TableCell className="text-center">{req.quantity}</TableCell>
                          <TableCell className="font-mono">{req.estimatedCost.toLocaleString("ar-SA")} ر.س</TableCell>
                          <TableCell className="text-sm">{req.requestedBy}</TableCell>
                          <TableCell className="text-sm">{req.requestDate}</TableCell>
                          <TableCell><Badge className={getAcquisitionStatusColor(req.status)}>{req.status}</Badge></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => setSelected(req)}
                              onEdit={(req.status === "مسودة" || req.status === "مرفوض") ? () => setEditReq(req) : undefined}
                              onDelete={req.status === "مسودة" ? () => setDeleteReq(req) : undefined}
                              onAttachments={() => setSelected(req)}
                              onPrint={() => handlePrint(req)}
                              extraActions={[
                                { label: "نسخ الطلب", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => handleDuplicate(req) },
                                { label: "تصدير PDF", icon: <Download className="h-3.5 w-3.5" />, onClick: () => handleExportPDF(req) },
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>

              {filtered.length > 0 && (
                <div className="text-xs text-muted-foreground mt-3 text-center">
                  عرض {filtered.length} من {data.length} طلب
                </div>
              )}
            </Tabs>
          </CardContent>
        </Card>

        {/* Form Dialog — New or Edit */}
        <AcquisitionFormDialog
          open={formOpen || !!editReq}
          onOpenChange={v => { if (!v) { setFormOpen(false); setEditReq(null) } }}
          onSubmit={editReq ? handleEditSubmit : handleNewRequest}
          editData={editReq}
        />

        {/* Detail Sheet */}
        <AcquisitionDetailSheet
          request={selected}
          open={!!selected}
          onOpenChange={() => setSelected(null)}
          onStatusChange={handleStatusChange}
          onRFQUpdate={handleRFQUpdate}
        />

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteReq}
          onOpenChange={() => setDeleteReq(null)}
          title="حذف طلب الاقتناء"
          description={`هل أنت متأكد من حذف الطلب "${deleteReq?.id}" — ${deleteReq?.assetDescription}؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={() => deleteReq && handleDelete(deleteReq.id)}
        />

        <PageAIAnalysisPanel title="تحليلات اقتناء الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
