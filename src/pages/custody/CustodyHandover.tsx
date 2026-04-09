import React, { useState, useMemo, useEffect } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Search, UserCheck, Package, Plus, Eye, Pencil, Trash2, Download, Printer,
  User, Calendar, MapPin, Shield, FileText, ArrowLeft, ArrowRight, Clock,
  Copy, ArrowRightLeft, CheckCircle2, AlertTriangle, BarChart3,
  Filter, X, RefreshCw, Boxes, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { CustodyHandover, getHandoverStatusColor, getConditionColor, formatDate } from "@/utils/custodyHelpers"
import { useCustodyHandovers, useCustodyDefinitions } from "@/hooks/useCustodyData"
import { CustodyHandoverFormDialog } from "@/components/custody/CustodyHandoverFormDialog"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { toast } from "@/components/ui/sonner"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import { supabase } from "@/integrations/supabase/client"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 220 } } }

export default function CustodyHandover_() {
  const { data: dbHandovers = [] } = useCustodyHandovers()
  const { data: custodyDefinitions = [] } = useCustodyDefinitions()
  const [items, setItems] = useState<CustodyHandover[]>([])
  React.useEffect(() => { if (dbHandovers.length > 0) setItems(dbHandovers as any) }, [dbHandovers])
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [deptFilter, setDeptFilter] = useState("all")
  const [conditionFilter, setConditionFilter] = useState("all")
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<CustodyHandover | null>(null)
  const [detailItem, setDetailItem] = useState<CustodyHandover | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState("info")
  const [bulkDeleteIds, setBulkDeleteIds] = useState<string[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const [inventoryItems, setInventoryItems] = useState<any[]>([])
  const perPage = 10

  // Fetch inventory items for linking
  useEffect(() => {
    supabase.from("inventory_items").select("id, name, sku, current_stock").then(({ data }) => {
      if (data) setInventoryItems(data)
    })
  }, [])

  const departments = useMemo(() => [...new Set(items.map(h => h.department))], [items])
  const types = useMemo(() => [...new Set(items.map(h => h.assetType))], [items])

  const filtered = useMemo(() => {
    return items.filter(h => {
      const matchSearch = !search || h.assetName.includes(search) || h.employeeName.includes(search) || h.id.includes(search) || (h.serialNumber || "").includes(search)
      const matchStatus = statusFilter === "all" || h.status === statusFilter
      const matchType = typeFilter === "all" || h.assetType === typeFilter
      const matchDept = deptFilter === "all" || h.department === deptFilter
      const matchCondition = conditionFilter === "all" || h.condition === conditionFilter
      return matchSearch && matchStatus && matchType && matchDept && matchCondition
    })
  }, [items, search, statusFilter, typeFilter, deptFilter, conditionFilter])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paged = filtered.slice((page - 1) * perPage, page * perPage)
  const active = items.filter(h => h.status === "نشط")
  const transferred = items.filter(h => h.status === "محوّل")
  const overdue = active.filter(h => h.expectedReturn && new Date(h.expectedReturn) < new Date())
  const avgDays = active.length ? Math.round(active.reduce((s, h) => s + custodyDays(h), 0) / active.length) : 0
  const hasActiveFilters = statusFilter !== "all" || typeFilter !== "all" || deptFilter !== "all" || conditionFilter !== "all" || search

  const clearFilters = () => { setSearch(""); setStatusFilter("all"); setTypeFilter("all"); setDeptFilter("all"); setConditionFilter("all"); setPage(1) }

  const handleSave = (h: CustodyHandover) => {
    setItems(prev => {
      const exists = prev.find(x => x.id === h.id)
      if (exists) { toast.success("تم تحديث العهدة بنجاح"); return prev.map(x => x.id === h.id ? h : x) }
      toast.success("تم تسليم العهدة بنجاح"); return [...prev, h]
    })
    setEditItem(null)
  }

  const handleDelete = () => {
    if (!deleteId) return
    setItems(prev => prev.filter(x => x.id !== deleteId))
    toast.success("تم حذف سجل العهدة")
    setDeleteId(null)
  }

  const handleBulkDelete = () => {
    setItems(prev => prev.filter(x => !selectedIds.has(x.id)))
    toast.success(`تم حذف ${selectedIds.size} سجل`)
    setSelectedIds(new Set())
  }

  const handleDuplicate = (h: CustodyHandover) => {
    const dup: CustodyHandover = { ...h, id: `CH-${String(Date.now()).slice(-4)}`, handoverDate: new Date().toISOString(), status: "نشط", acknowledgment: false }
    setItems(prev => [...prev, dup])
    toast.success("تم نسخ العهدة")
  }

  const handleMarkLost = (h: CustodyHandover) => {
    setItems(prev => prev.map(x => x.id === h.id ? { ...x, status: "مفقود" as const } : x))
    toast.warning(`تم تعليم "${h.assetName}" كمفقود`)
  }

  const handleMarkDamaged = (h: CustodyHandover) => {
    setItems(prev => prev.map(x => x.id === h.id ? { ...x, status: "تالف" as const, condition: "تالف" as const } : x))
    toast.warning(`تم تعليم "${h.assetName}" كتالف`)
  }

  const handleApprove = (h: CustodyHandover, approver: string) => {
    setItems(prev => prev.map(x => x.id === h.id ? { ...x, approvedBy: approver, approvalDate: new Date().toISOString() } : x))
    toast.success(`تم اعتماد العهدة من ${approver}`)
  }

  const handleAcknowledge = (h: CustodyHandover) => {
    setItems(prev => prev.map(x => x.id === h.id ? { ...x, acknowledgment: true } : x))
    toast.success("تم تسجيل إقرار الاستلام")
  }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === paged.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(paged.map(h => h.id)))
  }

  const exportCSV = () => {
    const headers = "الرقم,الأصل,النوع,الرقم التسلسلي,الموظف,القسم,تاريخ التسليم,الحالة,حالة الأصل,الموقع,المعتمد,إقرار\n"
    const rows = filtered.map(h =>
      `${h.id},${h.assetName},${h.assetType},${h.serialNumber || ""},${h.employeeName},${h.department},${formatDate(h.handoverDate)},${h.status},${h.condition},${h.location || ""},${h.approvedBy || ""},${h.acknowledgment ? "نعم" : "لا"}`
    ).join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `custody_handovers_${new Date().toISOString().split("T")[0]}.csv`
    link.click()
    toast.success(`تم تصدير ${filtered.length} سجل`)
  }

  const printHandover = (h: CustodyHandover) => {
    const matchedDef = custodyDefinitions.find(d => d.category === h.assetType)
    const html = `<html dir="rtl"><head><title>إيصال تسليم عهدة - ${h.id}</title>
    <style>
      body{font-family:'Segoe UI',Arial,sans-serif;padding:30px;max-width:750px;margin:0 auto;color:#1a1a1a}
      h2{color:#1a365d;border-bottom:3px solid #1a365d;padding-bottom:10px;margin-bottom:5px}
      .subtitle{font-size:11px;color:#666;margin-bottom:20px}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 0}
      .field{padding:10px 12px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc}
      .field label{display:block;font-size:9px;color:#94a3b8;margin-bottom:2px;font-weight:600;text-transform:uppercase;letter-spacing:0.5px}
      .field span{font-weight:600;font-size:13px;color:#1e293b}
      .workflow{display:flex;gap:6px;margin:20px 0;justify-content:center;flex-wrap:wrap}
      .step{padding:8px 18px;border-radius:24px;font-size:11px;font-weight:600;border:2px solid #e2e8f0;background:#fff}
      .step.done{background:#dcfce7;color:#166534;border-color:#86efac}
      .step.current{background:#dbeafe;color:#1e40af;border-color:#93c5fd}
      .step.pending{background:#f1f5f9;color:#64748b}
      .policy{margin:16px 0;padding:12px;border:1px solid #bfdbfe;border-radius:8px;background:#eff6ff;font-size:11px}
      .policy h4{margin:0 0 6px;color:#1e40af;font-size:12px}
      .sig{margin-top:50px;display:flex;justify-content:space-between;gap:20px}
      .sig div{text-align:center;flex:1;border-top:2px solid #1e293b;padding-top:10px;font-size:11px;font-weight:600}
      .sig small{display:block;font-weight:400;color:#64748b;margin-top:2px}
      .stamp{text-align:center;margin-top:30px;font-size:9px;color:#94a3b8;border-top:1px dashed #e2e8f0;padding-top:12px}
      .full{grid-column:1/-1}
      @media print{body{padding:20px}}
    </style></head>
    <body>
    <h2>إيصال تسليم عهدة — ${h.id}</h2>
    <p class="subtitle">نظام إدارة العُهد المؤسسية | تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p>
    
    <div class="workflow">
      <div class="step done">✓ إعداد</div>
      <div class="step done">✓ مراجعة</div>
      <div class="step ${h.approvedBy ? "done" : "current"}">${h.approvedBy ? "✓" : "◯"} اعتماد</div>
      <div class="step ${h.status !== "نشط" || h.handedBy ? "done" : "current"}">${h.handedBy ? "✓" : "◯"} تسليم</div>
      <div class="step ${h.acknowledgment ? "done" : "pending"}">${h.acknowledgment ? "✓" : "◯"} إقرار</div>
    </div>
    
    <div class="grid">
      <div class="field"><label>الأصل</label><span>${h.assetName}</span></div>
      <div class="field"><label>نوع العهدة</label><span>${h.assetType}</span></div>
      <div class="field"><label>الرقم التسلسلي</label><span>${h.serialNumber || "—"}</span></div>
      <div class="field"><label>حالة الأصل</label><span>${h.condition}</span></div>
      <div class="field"><label>الموظف المستلم</label><span>${h.employeeName} (${h.employeeId})</span></div>
      <div class="field"><label>القسم</label><span>${h.department}</span></div>
      <div class="field"><label>المسلِّم</label><span>${h.handedBy}</span></div>
      <div class="field"><label>تاريخ التسليم</label><span>${formatDate(h.handoverDate)}</span></div>
      <div class="field"><label>الموقع</label><span>${h.location || "—"}</span></div>
      <div class="field"><label>موعد الإرجاع</label><span>${h.expectedReturn ? formatDate(h.expectedReturn) : "حسب مدة الخدمة"}</span></div>
      <div class="field"><label>المعتمِد</label><span>${h.approvedBy || "بانتظار الاعتماد"}</span></div>
      <div class="field"><label>إقرار الاستلام</label><span>${h.acknowledgment ? "✓ تم التوقيع" : "✗ لم يوقّع"}</span></div>
    </div>
    
    ${matchedDef ? `<div class="policy"><h4>📋 سياسة العهدة المطبقة — ${matchedDef.name}</h4>
      <p>سياسة الإرجاع: ${matchedDef.description} | المدة القصوى: ${matchedDef.max_duration_days}${matchedDef.notes ? ` | دورة الصيانة: ${matchedDef.notes}` : ""}</p></div>` : ""}
    
    ${h.notes ? `<div class="field full" style="margin-top:10px"><label>ملاحظات</label><span>${h.notes}</span></div>` : ""}
    
    <div class="sig">
      <div>توقيع المستلم<small>${h.employeeName}</small></div>
      <div>توقيع المسلِّم<small>${h.handedBy}</small></div>
      <div>اعتماد المدير<small>${h.approvedBy || "—"}</small></div>
    </div>
    
    <p class="stamp">طُبع بتاريخ ${new Date().toLocaleDateString("ar-SA")} — نظام إدارة العُهد المؤسسية — نسخة رسمية | الرقم المرجعي: ${h.id}</p>
    </body></html>`
    const w = window.open("", "_blank")
    w?.document.write(html)
    w?.document.close()
    setTimeout(() => w?.print(), 300)
  }

  const currentIndex = detailItem ? filtered.findIndex(h => h.id === detailItem.id) : -1
  const goNext = () => { if (currentIndex < filtered.length - 1) setDetailItem(filtered[currentIndex + 1]) }
  const goPrev = () => { if (currentIndex > 0) setDetailItem(filtered[currentIndex - 1]) }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل العهد", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لحالة العهد والتوزيع" },
    { id: "tracking", label: "تتبع الحركة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل حركة العهد والتسليم والإرجاع" },
    { id: "alerts", label: "تنبيهات ذكية", icon: AlertTriangle, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "حدد العهد المتأخرة والمشكلات المحتملة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تسليم العهد`



  return (
    <Layout title="تسليم العهد" subtitle="نماذج تسليم العهد للموظفين مع مسار الاعتماد والربط بالمخزون">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
        {/* KPIs */}
        <motion.div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" variants={item}>
          <StatCard title="إجمالي التسليمات" value={items.length} icon={UserCheck} variant="blue" />
          <StatCard title="عهد نشطة" value={active.length} icon={Package} variant="green" />
          <StatCard title="مُرجعة" value={items.filter(h => h.status === "مُرجع").length} icon={UserCheck} variant="yellow" />
          <StatCard title="محوّلة" value={transferred.length} icon={ArrowRightLeft} variant="peach" />
          <StatCard title="متأخرة" value={overdue.length} icon={AlertTriangle} variant="peach" />
          <StatCard title="متوسط المدة" value={`${avgDays} يوم`} icon={BarChart3} variant="blue" />
        </motion.div>

        {/* Toolbar */}
        <motion.div variants={item} className="space-y-2">
          <div className="flex flex-wrap gap-2 items-center justify-between">
            <div className="flex flex-wrap gap-2 items-center flex-1">
              <div className="relative max-w-xs flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم، الرقم، الموظف، أو S/N..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9" />
              </div>
              <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1) }}>
                <SelectTrigger className="w-[120px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="نشط">نشط</SelectItem>
                  <SelectItem value="مُرجع">مُرجع</SelectItem>
                  <SelectItem value="محوّل">محوّل</SelectItem>
                  <SelectItem value="تالف">تالف</SelectItem>
                  <SelectItem value="مفقود">مفقود</SelectItem>
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1) }}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="النوع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأنواع</SelectItem>
                  {types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={deptFilter} onValueChange={v => { setDeptFilter(v); setPage(1) }}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="القسم" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأقسام</SelectItem>
                  {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={conditionFilter} onValueChange={v => { setConditionFilter(v); setPage(1) }}>
                <SelectTrigger className="w-[120px]"><SelectValue placeholder="حالة الأصل" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="ممتاز">ممتاز</SelectItem>
                  <SelectItem value="جيد">جيد</SelectItem>
                  <SelectItem value="مقبول">مقبول</SelectItem>
                  <SelectItem value="تالف">تالف</SelectItem>
                </SelectContent>
              </Select>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1 text-xs h-8">
                  <X className="h-3 w-3" /> مسح الفلاتر
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              {selectedIds.size > 0 && (
                <Button variant="destructive" size="sm" onClick={() => setBulkDeleteIds([...selectedIds])} className="gap-1.5">
                  <Trash2 className="h-3.5 w-3.5" /> حذف ({selectedIds.size})
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5"><Download className="h-3.5 w-3.5" /> تصدير</Button>
              <Button onClick={() => { setEditItem(null); setFormOpen(true) }} className="gap-1.5"><Plus className="h-4 w-4" /> تسليم عهدة</Button>
            </div>
          </div>
          {hasActiveFilters && (
            <p className="text-xs text-muted-foreground flex items-center gap-1"><Filter className="h-3 w-3" /> يُعرض {filtered.length} من {items.length} سجل</p>
          )}
        </motion.div>

        {/* Table */}
        <motion.div variants={item}>
          <Card className="shadow-sm border">
            <CardContent className="pt-4 pb-3">
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="w-[30px]">
                    <input type="checkbox" checked={selectedIds.size === paged.length && paged.length > 0} onChange={toggleSelectAll}
                      className="rounded border-muted-foreground/30" />
                  </TableHead>
                  <TableHead className="text-right">الرقم</TableHead>
                  <TableHead className="text-right">الأصل</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">S/N</TableHead>
                  <TableHead className="text-right">الموظف</TableHead>
                  <TableHead className="text-right">القسم</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">المدة</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">الاعتماد</TableHead>
                  <TableHead className="text-right">إجراءات</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {paged.length === 0 && (
                    <TableRow><TableCell colSpan={12} className="text-center py-12 text-muted-foreground">
                      <Package className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p>لا توجد نتائج</p>
                      {hasActiveFilters && <Button variant="link" size="sm" onClick={clearFilters}>مسح الفلاتر</Button>}
                    </TableCell></TableRow>
                  )}
                  {paged.map((h, i) => {
                    const isOverdue = h.status === "نشط" && h.expectedReturn && new Date(h.expectedReturn) < new Date()
                    return (
                      <motion.tr
                        key={h.id}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.025 }}
                        className={`border-b transition-colors hover:bg-muted/50 cursor-pointer ${isOverdue ? "bg-destructive/5" : ""}`}
                        onClick={() => setDetailItem(h)}
                      >
                        <TableCell onClick={e => e.stopPropagation()}>
                          <input type="checkbox" checked={selectedIds.has(h.id)} onChange={() => toggleSelect(h.id)}
                            className="rounded border-muted-foreground/30" />
                        </TableCell>
                        <TableCell className="font-mono text-primary text-xs">{h.id}</TableCell>
                        <TableCell className="font-medium text-sm max-w-[140px] truncate">
                          <div className="flex items-center gap-1">
                            {h.inventoryItemId && <Boxes className="h-3 w-3 text-primary shrink-0" />}
                            {h.assetName}
                          </div>
                        </TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{h.assetType}</Badge></TableCell>
                        <TableCell className="font-mono text-[10px]">{h.serialNumber || "—"}</TableCell>
                        <TableCell className="text-sm">{h.employeeName}</TableCell>
                        <TableCell className="text-xs">{h.department}</TableCell>
                        <TableCell className="text-xs">{formatDate(h.handoverDate)}</TableCell>
                        <TableCell>
                          {h.status === "نشط" ? (
                            <span className={`text-[10px] ${isOverdue ? "text-destructive font-semibold" : "text-muted-foreground"}`}>
                              {custodyDays(h)} يوم {isOverdue && "⚠"}
                            </span>
                          ) : "—"}
                        </TableCell>
                        <TableCell>
                          <Badge className={`${getHandoverStatusColor(h.status)} text-[10px]`}>{h.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <div className="flex gap-0.5">
                                  {h.approvedBy ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <Clock className="h-3.5 w-3.5 text-warning" />}
                                  {h.acknowledgment ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <Clock className="h-3.5 w-3.5 text-muted-foreground" />}
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="text-xs">{h.approvedBy ? `معتمد: ${h.approvedBy}` : "بانتظار الاعتماد"}</p>
                                <p className="text-xs">{h.acknowledgment ? "إقرار: تم" : "إقرار: بانتظار"}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                            <RowActionsMenu
                              onView={() => setDetailItem(h)}
                              onEdit={() => { setEditItem(h); setFormOpen(true) }}
                              onPrint={() => printHandover(h)}
                              onDelete={() => setDeleteId(h.id)}
                            />
                          </div>
                        </TableCell>
                      </motion.tr>
                    )
                  })}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4 px-1">
                  <span className="text-xs text-muted-foreground">عرض {(page - 1) * perPage + 1}-{Math.min(page * perPage, filtered.length)} من {filtered.length}</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ArrowRight className="h-3.5 w-3.5" /></Button>
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                      <Button key={p} size="sm" variant={p === page ? "default" : "outline"} onClick={() => setPage(p)} className="w-8 h-8">{p}</Button>
                    ))}
                    <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ArrowLeft className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Detail Sheet */}
      <Sheet open={!!detailItem} onOpenChange={() => setDetailItem(null)}>
        <SheetContent side="left" className="w-[520px] overflow-y-auto">
          {detailItem && (
            <>
              <SheetHeader>
                <div className="flex items-center justify-between">
                  <SheetTitle className="text-right flex items-center gap-2">
                    <Package className="h-5 w-5 text-primary" />
                    تفاصيل العهدة — {detailItem.id}
                  </SheetTitle>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" disabled={currentIndex <= 0} onClick={goPrev}><ArrowRight className="h-4 w-4" /></Button>
                    <span className="text-[10px] text-muted-foreground self-center">{currentIndex + 1}/{filtered.length}</span>
                    <Button size="icon" variant="ghost" disabled={currentIndex >= filtered.length - 1} onClick={goNext}><ArrowLeft className="h-4 w-4" /></Button>
                  </div>
                </div>
              </SheetHeader>
              <div className="mt-4">
                 <Tabs value={detailTab} onValueChange={setDetailTab} className="space-y-4">
                   <FormTabs
                     tabs={[
                       { id: "info", label: "المعلومات", icon: FileText },
                       { id: "workflow", label: "مسار العمل", icon: ArrowRightLeft },
                       { id: "policy", label: "السياسة", icon: Shield },
                       { id: "actions", label: "الإجراءات", icon: CheckCircle2 },
                     ]}
                     activeTab={detailTab}
                     onTabChange={setDetailTab}
                   />

                  <TabsContent value="info" className="space-y-3">
                    <div className="flex gap-2 justify-end flex-wrap">
                      <Badge className={getHandoverStatusColor(detailItem.status)}>{detailItem.status}</Badge>
                      <Badge className={getConditionColor(detailItem.condition)}>{detailItem.condition}</Badge>
                      {detailItem.status === "نشط" && <Badge variant="outline" className="text-[10px]">{custodyDays(detailItem)} يوم</Badge>}
                      {detailItem.inventoryItemId && <Badge variant="outline" className="text-[10px] gap-1"><Boxes className="h-3 w-3" /> مرتبط بالمخزون</Badge>}
                    </div>
                    <Separator />
                    <DetailField icon={Package} label="الأصل" value={detailItem.assetName} />
                    <DetailField icon={Package} label="النوع" value={<Badge variant="outline">{detailItem.assetType}</Badge>} />
                    {detailItem.serialNumber && <DetailField icon={Shield} label="الرقم التسلسلي" value={<span className="font-mono">{detailItem.serialNumber}</span>} />}
                    {detailItem.location && <DetailField icon={MapPin} label="الموقع" value={detailItem.location} />}
                    <Separator />
                    <DetailField icon={User} label="الموظف" value={`${detailItem.employeeName} (${detailItem.employeeId})`} />
                    <DetailField icon={MapPin} label="القسم" value={detailItem.department} />
                    <DetailField icon={User} label="المسلِّم" value={detailItem.handedBy} />
                    {detailItem.approvedBy && <DetailField icon={CheckCircle2} label="المعتمِد" value={`${detailItem.approvedBy} — ${detailItem.approvalDate ? formatDate(detailItem.approvalDate) : ""}`} />}
                    <Separator />
                    <DetailField icon={Calendar} label="تاريخ التسليم" value={formatDate(detailItem.handoverDate)} />
                    {detailItem.expectedReturn && (
                      <DetailField icon={Clock} label="الإرجاع المتوقع" value={
                        <span className={new Date(detailItem.expectedReturn) < new Date() ? "text-destructive font-semibold" : ""}>
                          {formatDate(detailItem.expectedReturn)}
                          {new Date(detailItem.expectedReturn) < new Date() && " (متأخر)"}
                        </span>
                      } />
                    )}
                    <DetailField icon={Shield} label="إقرار الاستلام" value={detailItem.acknowledgment ? "✓ تم التوقيع" : "✗ لم يوقّع"} />
                    {detailItem.notes && <><Separator /><DetailField icon={FileText} label="ملاحظات" value={detailItem.notes} /></>}
                  </TabsContent>

                  <TabsContent value="workflow" className="space-y-4">
                    <p className="text-xs text-muted-foreground">مسار اعتماد العهدة — التتبع المرحلي</p>
                    <div className="space-y-2.5">
                      {[
                        { label: "إعداد الطلب", desc: "تم إنشاء طلب تسليم العهدة", done: true, by: "النظام", date: detailItem.handoverDate },
                        { label: "مراجعة البيانات", desc: "التحقق من صحة بيانات الأصل والموظف", done: true, by: detailItem.handedBy, date: detailItem.handoverDate },
                        { label: "اعتماد المدير", desc: "موافقة المدير المسؤول على التسليم", done: !!detailItem.approvedBy, by: detailItem.approvedBy || "بانتظار", date: detailItem.approvalDate },
                        { label: "التسليم الفعلي", desc: "تسليم الأصل للموظف فعلياً", done: !!detailItem.handedBy, by: detailItem.handedBy, date: detailItem.handoverDate },
                        { label: "إقرار الموظف", desc: "توقيع الموظف على إقرار الاستلام", done: detailItem.acknowledgment, by: detailItem.acknowledgment ? detailItem.employeeName : "بانتظار" },
                      ].map((s, i) => (
                        <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border transition-all ${
                          s.done ? "bg-success/5 border-success/20" : i === [true, true, !!detailItem.approvedBy, !!detailItem.handedBy, detailItem.acknowledgment].indexOf(false) ? "bg-primary/5 border-primary/30 ring-1 ring-primary/20" : "bg-muted/30 border-border"
                        }`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            s.done ? "bg-success text-white" : "bg-muted text-muted-foreground"
                          }`}>
                            {s.done ? "✓" : i + 1}
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-semibold">{s.label}</p>
                            <p className="text-[10px] text-muted-foreground">{s.desc}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-[10px] text-muted-foreground">بواسطة: {s.by}</span>
                              {s.date && <span className="text-[10px] text-muted-foreground">{formatDate(s.date)}</span>}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quick approval actions */}
                    {!detailItem.approvedBy && detailItem.status === "نشط" && (
                      <div className="p-3 rounded-lg border border-warning/30 bg-warning/5">
                        <p className="text-xs font-semibold mb-2 flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5 text-warning" /> بانتظار الاعتماد</p>
                        <div className="flex gap-2 flex-wrap">
                          {["فهد الدوسري", "خالد الغامدي", "سلطان القحطاني"].map(name => (
                            <Button key={name} size="sm" variant="outline" className="text-xs h-7" onClick={() => { handleApprove(detailItem, name); setDetailItem({ ...detailItem, approvedBy: name, approvalDate: new Date().toISOString() }) }}>
                              اعتماد: {name}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                    {!detailItem.acknowledgment && detailItem.status === "نشط" && (
                      <Button variant="outline" className="w-full gap-2" onClick={() => { handleAcknowledge(detailItem); setDetailItem({ ...detailItem, acknowledgment: true }) }}>
                        <CheckCircle2 className="h-4 w-4" /> تسجيل إقرار الاستلام
                      </Button>
                    )}
                  </TabsContent>

                  <TabsContent value="policy" className="space-y-3">
                    {(() => {
                      const def = custodyDefinitions.find(d => (d as any).type === detailItem.assetType)
                      if (!def) return <p className="text-sm text-muted-foreground text-center py-8">لا توجد سياسة محددة لهذا النوع</p>
                      return (
                        <div className="space-y-3">
                          <div className="p-3 rounded-lg border bg-primary/5">
                            <p className="text-sm font-semibold text-primary">{def.name}</p>
                            <p className="text-xs text-muted-foreground mt-1">{def.description}</p>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {[
                              { label: "سياسة الإرجاع", value: def.description },
                              { label: "المدة القصوى", value: def.max_duration_days },
                              { label: "يتطلب اعتماد", value: def.requires_approval ? "نعم ✓" : "لا" },
                              { label: "فحص مطلوب", value: def.is_returnable ? "نعم ✓" : "لا" },
                              ...(def.notes ? [{ label: "دورة الصيانة", value: def.notes }] : []),
                              ...(def.notes ? [{ label: "القسم المسؤول", value: def.notes }] : []),
                              ...(def.category ? [{ label: "فئة الإهلاك", value: def.category }] : []),
                              ...((def as any).is_active !== undefined ? [{ label: "تأمين مطلوب", value: "—" }] : []),
                            ].map((f, i) => (
                              <div key={i} className="p-2.5 rounded-lg border bg-muted/20">
                                <p className="text-[10px] text-muted-foreground">{f.label}</p>
                                <p className="text-xs font-medium">{f.value}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })()}
                  </TabsContent>

                  <TabsContent value="actions" className="space-y-2">
                    <Button className="w-full gap-2" variant="outline" onClick={() => { setEditItem(detailItem); setFormOpen(true); setDetailItem(null) }}>
                      <Pencil className="h-4 w-4" /> تعديل البيانات
                    </Button>
                    <Button className="w-full gap-2" variant="outline" onClick={() => printHandover(detailItem)}>
                      <Printer className="h-4 w-4" /> طباعة إيصال التسليم
                    </Button>
                    <Button className="w-full gap-2" variant="outline" onClick={() => handleDuplicate(detailItem)}>
                      <Copy className="h-4 w-4" /> نسخ العهدة
                    </Button>
                    {detailItem.status === "نشط" && (
                      <>
                        <Separator />
                        <Button className="w-full gap-2" variant="outline" onClick={() => { handleMarkLost(detailItem); setDetailItem(null) }}>
                          <AlertTriangle className="h-4 w-4" /> تعليم كمفقود
                        </Button>
                        <Button className="w-full gap-2" variant="outline" onClick={() => { handleMarkDamaged(detailItem); setDetailItem(null) }}>
                          <AlertTriangle className="h-4 w-4" /> تعليم كتالف
                        </Button>
                      </>
                    )}
                    <Separator />
                    <Button className="w-full gap-2" variant="destructive" onClick={() => { setDeleteId(detailItem.id); setDetailItem(null) }}>
                      <Trash2 className="h-4 w-4" /> حذف السجل
                    </Button>
                  </TabsContent>
                </Tabs>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <CustodyHandoverFormDialog open={formOpen} onOpenChange={setFormOpen} onSave={handleSave} editItem={editItem} inventoryItems={inventoryItems} />
      <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف سجل العهدة" description="هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع." onConfirm={handleDelete} />
      <ConfirmDialog open={bulkDeleteIds.length > 0} onOpenChange={() => setBulkDeleteIds([])} title={`حذف ${selectedIds.size} سجل`} description="هل أنت متأكد من حذف السجلات المحددة؟" onConfirm={handleBulkDelete} />
      <CustodyAIPanel context={`إجمالي التسليمات: ${items.length}, نشطة: ${active.length}, محوّلة: ${transferred.length}, متأخرة: ${overdue.length}, متوسط المدة: ${avgDays} يوم, موظفين: ${new Set(items.map(h => h.employeeId)).size}`} />
        <PageAIAnalysisPanel title="تحليلات تسليم العهد" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}

function custodyDays(h: CustodyHandover) {
  return Math.floor((Date.now() - new Date(h.handoverDate).getTime()) / 86400000)
}

function DetailField({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-1.5">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <div className="text-sm font-medium">{value}</div>
      </div>
    </div>
  )
}
