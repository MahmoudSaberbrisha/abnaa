import React, { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { PackageCheck, ClipboardCheck, AlertTriangle, CheckCircle, Plus, Search, Filter, X, Download, ArrowLeftRight, ArrowUpDown, ArrowUp, ArrowDown, Trash2, FileDown, Copy as CopyIcon, Paperclip, DollarSign, Lightbulb, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { getReceivingStatusColor, type ReceivingRecord } from "@/utils/assetExtendedHelpers"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import ReceivingFormDialog from "@/components/fixed-assets/ReceivingFormDialog"
import ReceivingDetailSheet from "@/components/fixed-assets/ReceivingDetailSheet"
import { buildPrintHTML, buildInfoGridHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const PAGE_SIZE = 10

type SortKey = "id" | "poNumber" | "assetDescription" | "supplier" | "poValue" | "receivedDate" | "status"
type SortDir = "asc" | "desc"

export default function AssetReceiving() {
  const [data, setData] = useState<ReceivingRecord[]>([])
  // Note: AssetReceiving data comes from asset_receivings or similar - for now empty until populated
  const [formOpen, setFormOpen] = useState(false)
  const [editRecord, setEditRecord] = useState<ReceivingRecord | null>(null)
  const [selected, setSelected] = useState<ReceivingRecord | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [filterStatus, setFilterStatus] = useState("الكل")
  const [filterCondition, setFilterCondition] = useState("الكل")
  const [showFilters, setShowFilters] = useState(false)

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)

  // Sorting
  const [sortKey, setSortKey] = useState<SortKey>("receivedDate")
  const [sortDir, setSortDir] = useState<SortDir>("desc")

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<ReceivingRecord | null>(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)

  // Attachments
  const [attachTarget, setAttachTarget] = useState<ReceivingRecord | null>(null)
  const [recordAttachments, setRecordAttachments] = useState<Record<string, AttachmentInfo[]>>({})

  const stats = useMemo(() => ({
    total: data.length,
    inspecting: data.filter(r => r.status === "قيد الفحص").length,
    accepted: data.filter(r => r.status === "مقبول").length,
    activated: data.filter(r => r.status === "مُفعّل").length,
    totalValue: data.reduce((s, r) => s + r.poValue, 0),
  }), [data])

  const filtered = useMemo(() => {
    let result = [...data]
    if (searchQuery) {
      const q = searchQuery.toLowerCase()
      result = result.filter(r =>
        r.assetDescription.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.poNumber.toLowerCase().includes(q) ||
        r.supplier.toLowerCase().includes(q)
      )
    }
    if (filterStatus !== "الكل") result = result.filter(r => r.status === filterStatus)
    if (filterCondition !== "الكل") result = result.filter(r => r.condition === filterCondition)

    // Sort
    result.sort((a, b) => {
      let av: any = a[sortKey]
      let bv: any = b[sortKey]
      if (typeof av === "number" && typeof bv === "number") return sortDir === "asc" ? av - bv : bv - av
      av = String(av || ""); bv = String(bv || "")
      return sortDir === "asc" ? av.localeCompare(bv, "ar") : bv.localeCompare(av, "ar")
    })

    return result
  }, [data, searchQuery, filterStatus, filterCondition, sortKey, sortDir])

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, currentPage])

  // Reset page when filters change
  useMemo(() => { setCurrentPage(1) }, [searchQuery, filterStatus, filterCondition])

  const hasActiveFilters = searchQuery || filterStatus !== "الكل" || filterCondition !== "الكل"

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 opacity-40" />
    return sortDir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
  }

  // Bulk
  const allPageSelected = paginatedData.length > 0 && paginatedData.every(r => selectedIds.has(r.id))
  const toggleAll = () => {
    if (allPageSelected) {
      setSelectedIds(prev => { const s = new Set(prev); paginatedData.forEach(r => s.delete(r.id)); return s })
    } else {
      setSelectedIds(prev => { const s = new Set(prev); paginatedData.forEach(r => s.add(r.id)); return s })
    }
  }
  const toggleOne = (id: string) => {
    setSelectedIds(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s })
  }

  // CRUD
  const handleNewRecord = (rec: ReceivingRecord) => {
    if (editRecord) {
      setData(prev => prev.map(r => r.id === rec.id ? rec : r))
      setSelected(prev => prev?.id === rec.id ? rec : prev)
    } else {
      setData(prev => [rec, ...prev])
    }
    setEditRecord(null)
  }

  const handleDelete = (rec: ReceivingRecord) => {
    setData(prev => prev.filter(r => r.id !== rec.id))
    setSelectedIds(prev => { const s = new Set(prev); s.delete(rec.id); return s })
    if (selected?.id === rec.id) setSelected(null)
    toast.success(`تم حذف المحضر ${rec.id}`)
  }

  const handleBulkDelete = () => {
    setData(prev => prev.filter(r => !selectedIds.has(r.id)))
    if (selected && selectedIds.has(selected.id)) setSelected(null)
    toast.success(`تم حذف ${selectedIds.size} سجل`)
    setSelectedIds(new Set())
  }

  const handleClone = (rec: ReceivingRecord) => {
    const newId = `RCV-${String(Math.floor(Math.random() * 900) + 100)}`
    const clone: ReceivingRecord = {
      ...rec,
      id: newId,
      status: "قيد الفحص",
      assetCode: undefined,
      capitalizationDate: undefined,
      capitalizationDetails: undefined,
      auditTrail: [{ action: "نسخ محضر", by: "المستخدم الحالي", date: new Date().toLocaleString("ar-SA"), details: `تم نسخ المحضر من ${rec.id}` }]
    }
    setData(prev => [clone, ...prev])
    toast.success(`تم نسخ المحضر إلى ${newId}`)
  }

  const handleEdit = (rec: ReceivingRecord) => {
    setEditRecord(rec)
    setFormOpen(true)
  }

  const handleStatusChange = (id: string, newStatus: ReceivingRecord["status"]) => {
    setData(prev => prev.map(r => {
      if (r.id !== id) return r
      const now = new Date()
      return {
        ...r,
        status: newStatus,
        auditTrail: [...r.auditTrail, {
          action: `تغيير الحالة إلى ${newStatus}`,
          by: "المستخدم الحالي",
          date: now.toLocaleString("ar-SA"),
          details: `تم تغيير حالة السجل من "${r.status}" إلى "${newStatus}"`
        }]
      }
    }))
    setSelected(prev => prev?.id === id ? { ...prev, status: newStatus } : prev)
  }

  const handleCapitalize = (id: string, details: ReceivingRecord["capitalizationDetails"]) => {
    setData(prev => prev.map(r => {
      if (r.id !== id) return r
      const now = new Date()
      return {
        ...r,
        status: "مُفعّل" as const,
        assetCode: details?.assetCode,
        capitalizationDate: details?.activatedDate,
        capitalizationDetails: details,
        auditTrail: [...r.auditTrail, {
          action: "تفعيل الأصل (Capitalization)",
          by: "المستخدم الحالي",
          date: now.toLocaleString("ar-SA"),
          details: `تم رسملة الأصل بكود ${details?.assetCode}`
        }]
      }
    }))
    setSelected(prev => {
      if (prev?.id !== id) return prev
      return { ...prev, status: "مُفعّل", capitalizationDetails: details, assetCode: details?.assetCode, capitalizationDate: details?.activatedDate }
    })
  }

  const getConditionColor = (c: string) =>
    c === "مطابق" ? "bg-success text-success-foreground" :
    c === "مطابق جزئياً" ? "bg-warning text-warning-foreground" :
    "bg-destructive text-destructive-foreground"

  const getMatchColor = (s: string) =>
    s === "مطابق" ? "bg-success text-success-foreground" :
    s === "فرق بسيط" ? "bg-warning text-warning-foreground" :
    s === "فرق جوهري" ? "bg-destructive text-destructive-foreground" :
    "bg-muted text-muted-foreground"

  const handleExportCsv = () => {
    const rows = (selectedIds.size > 0 ? data.filter(r => selectedIds.has(r.id)) : filtered)
    const headers = ["رقم السجل", "أمر الشراء", "الوصف", "المورد", "الكمية", "قيمة PO", "تاريخ الاستلام", "المفتش", "المطابقة", "حالة المطابقة", "كود الأصل", "الحالة"]
    const csvRows = rows.map(r => [
      r.id, r.poNumber, r.assetDescription, r.supplier, String(r.quantity),
      String(r.poValue), r.receivedDate, r.inspectedBy, r.condition, r.matchStatus,
      r.assetCode || "", r.status
    ])
    const BOM = "\uFEFF"
    const csv = BOM + [headers.join(","), ...csvRows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "receiving-records.csv"; a.click()
    URL.revokeObjectURL(url)
    toast.success(`تم تصدير ${rows.length} سجل`)
  }

  const getPrintContent = useCallback((rec: ReceivingRecord) => {
    const checklistHTML = rec.inspectionChecklist.map(c =>
      `<tr><td style="padding:4px 8px;border:1px solid #e2e8f0">${c.item}</td><td style="padding:4px 8px;border:1px solid #e2e8f0;text-align:center;color:${c.result === "مطابق" ? "#16a34a" : c.result === "غير مطابق" ? "#dc2626" : "#9ca3af"}">${c.result}</td><td style="padding:4px 8px;border:1px solid #e2e8f0;font-size:10px">${c.notes}</td></tr>`
    ).join("")

    return buildInfoGridHTML([
      { label: "رقم السجل", value: rec.id },
      { label: "أمر الشراء", value: rec.poNumber },
      { label: "الوصف", value: rec.assetDescription },
      { label: "المورد", value: rec.supplier },
      { label: "الكمية", value: String(rec.quantity) },
      { label: "قيمة أمر الشراء", value: `${rec.poValue.toLocaleString("ar-SA")} ر.س` },
      { label: "تاريخ الاستلام", value: rec.receivedDate },
      { label: "المستلم", value: rec.receivedBy },
      { label: "المفتش", value: rec.inspectedBy },
      { label: "نتيجة الفحص", value: rec.condition },
      { label: "حالة المطابقة", value: rec.matchStatus },
      { label: "الحالة", value: rec.status },
    ]) +
    `<div class="section"><h3 class="section-title">قائمة الفحص والمعاينة</h3>
    <table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr style="background:#f1f5f9"><th style="padding:4px 8px;border:1px solid #e2e8f0;text-align:right">البند</th><th style="padding:4px 8px;border:1px solid #e2e8f0">النتيجة</th><th style="padding:4px 8px;border:1px solid #e2e8f0;text-align:right">ملاحظات</th></tr></thead><tbody>${checklistHTML}</tbody></table></div>` +
    buildSignaturesHTML(["المستلم", "المفتش", "أمين المستودع", "مدير المالية"])
  }, [])

  const handleBulkStatusChange = (newStatus: ReceivingRecord["status"]) => {
    const now = new Date()
    setData(prev => prev.map(r => {
      if (!selectedIds.has(r.id)) return r
      return {
        ...r,
        status: newStatus,
        auditTrail: [...r.auditTrail, {
          action: `تغيير جماعي إلى ${newStatus}`,
          by: "المستخدم الحالي",
          date: now.toLocaleString("ar-SA"),
          details: `تغيير جماعي للحالة`
        }]
      }
    }))
    toast.success(`تم تغيير حالة ${selectedIds.size} سجل إلى "${newStatus}"`)
    setSelectedIds(new Set())
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات استلام الأصول`



  return (
    <Layout title="الاستلام والتسجيل" subtitle="محضر استلام/فحص + مطابقة ثلاثية + تفعيل الأصل (Capitalization)">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="إجمالي الاستلامات" value={stats.total} icon={PackageCheck} variant="blue" />
          <StatCard title="قيد الفحص" value={stats.inspecting} icon={ClipboardCheck} variant="yellow" />
          <StatCard title="مقبول" value={stats.accepted} icon={AlertTriangle} variant="peach" />
          <StatCard title="مُفعّل (رُسمل)" value={stats.activated} icon={CheckCircle} variant="green" />
          <StatCard title="إجمالي القيمة" value={`${stats.totalValue.toLocaleString("ar-SA")} ر.س`} icon={ArrowLeftRight} variant="primary" />
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالوصف أو رقم PO أو المورد..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pr-9" />
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
            <Filter className="h-4 w-4 ml-1" /> فلاتر
            {hasActiveFilters && <Badge variant="secondary" className="mr-1 h-4 px-1 text-[10px]">!</Badge>}
          </Button>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={() => { setSearchQuery(""); setFilterStatus("الكل"); setFilterCondition("الكل") }}>
              <X className="h-4 w-4 ml-1" /> مسح
            </Button>
          )}
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4 ml-1" /> تصدير CSV {selectedIds.size > 0 && `(${selectedIds.size})`}
            </Button>
            <Button onClick={() => { setEditRecord(null); setFormOpen(true) }}>
              <Plus className="h-4 w-4 ml-1" /> محضر استلام جديد
            </Button>
          </div>
        </div>

        {/* Bulk Actions */}
        {selectedIds.size > 0 && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="py-3 flex items-center gap-3 flex-wrap">
              <span className="text-sm font-medium">تم تحديد {selectedIds.size} سجل</span>
              <Button variant="outline" size="sm" onClick={() => handleBulkStatusChange("مقبول")}>
                <CheckCircle className="h-3.5 w-3.5 ml-1" /> قبول
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleBulkStatusChange("مرفوض")}>
                <X className="h-3.5 w-3.5 ml-1" /> رفض
              </Button>
              <Button variant="outline" size="sm" className="text-destructive" onClick={() => setBulkDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5 ml-1" /> حذف
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
                إلغاء التحديد
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        {showFilters && (
          <Card className="border-dashed">
            <CardContent className="pt-4 pb-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">الحالة</label>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["الكل", "قيد الفحص", "مقبول", "مرفوض", "مُفعّل"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">نتيجة الفحص</label>
                  <Select value={filterCondition} onValueChange={setFilterCondition}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["الكل", "مطابق", "مطابق جزئياً", "غير مطابق"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Table */}
        <Card className="shadow-elegant">
          <CardHeader><CardTitle className="text-base">سجل الاستلام والتسجيل</CardTitle></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox checked={allPageSelected} onCheckedChange={toggleAll} />
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("id")}>
                      <span className="flex items-center gap-1">رقم السجل <SortIcon col="id" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("poNumber")}>
                      <span className="flex items-center gap-1">أمر الشراء <SortIcon col="poNumber" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("assetDescription")}>
                      <span className="flex items-center gap-1">الوصف <SortIcon col="assetDescription" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("supplier")}>
                      <span className="flex items-center gap-1">المورد <SortIcon col="supplier" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("poValue")}>
                      <span className="flex items-center gap-1">قيمة PO <SortIcon col="poValue" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("receivedDate")}>
                      <span className="flex items-center gap-1">تاريخ الاستلام <SortIcon col="receivedDate" /></span>
                    </TableHead>
                    <TableHead className="text-right">الفحص</TableHead>
                    <TableHead className="text-right">المطابقة</TableHead>
                    <TableHead className="text-right">كود الأصل</TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("status")}>
                      <span className="flex items-center gap-1">الحالة <SortIcon col="status" /></span>
                    </TableHead>
                    <TableHead className="text-right">مرفقات</TableHead>
                    <TableHead className="text-right">إجراء</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={13} className="text-center py-12 text-muted-foreground">
                        <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        <p>{hasActiveFilters ? "لا توجد نتائج تطابق معايير البحث" : "لا توجد سجلات استلام بعد"}</p>
                        {!hasActiveFilters && (
                          <Button variant="outline" size="sm" className="mt-3" onClick={() => { setEditRecord(null); setFormOpen(true) }}>
                            <Plus className="h-4 w-4 ml-1" /> إنشاء أول محضر استلام
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedData.map(r => (
                      <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelected(r)}>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <Checkbox checked={selectedIds.has(r.id)} onCheckedChange={() => toggleOne(r.id)} />
                        </TableCell>
                        <TableCell className="font-mono text-primary font-medium">{r.id}</TableCell>
                        <TableCell className="font-mono text-xs">{r.poNumber}</TableCell>
                        <TableCell className="font-medium max-w-[180px] truncate">{r.assetDescription}</TableCell>
                        <TableCell className="text-sm">{r.supplier}</TableCell>
                        <TableCell className="font-mono text-xs">{r.poValue.toLocaleString("ar-SA")} ر.س</TableCell>
                        <TableCell className="text-sm">{r.receivedDate}</TableCell>
                        <TableCell><Badge className={getConditionColor(r.condition)}>{r.condition}</Badge></TableCell>
                        <TableCell><Badge className={getMatchColor(r.matchStatus)}>{r.matchStatus}</Badge></TableCell>
                        <TableCell className="font-mono text-xs">{r.assetCode || "—"}</TableCell>
                        <TableCell><Badge className={getReceivingStatusColor(r.status)}>{r.status}</Badge></TableCell>
                        <TableCell className="text-center">
                          {(recordAttachments[r.id]?.length || 0) > 0 ? (
                            <Badge variant="outline" className="text-xs"><Paperclip className="h-3 w-3 ml-1" />{recordAttachments[r.id].length}</Badge>
                          ) : <span className="text-muted-foreground text-xs">—</span>}
                        </TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setSelected(r)}
                            onEdit={() => handleEdit(r)}
                            onDelete={() => setDeleteTarget(r)}
                            onAttachments={() => setAttachTarget(r)}
                            printConfig={{
                              title: `محضر استلام — ${r.id}`,
                              formCode: r.id,
                              getContentHTML: () => getPrintContent(r),
                            }}
                            extraActions={[
                              { label: "نسخ المحضر", icon: <CopyIcon className="h-4 w-4" />, onClick: () => handleClone(r) },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {filtered.length > 0 && (
              <div className="flex items-center justify-between mt-4">
                <span className="text-xs text-muted-foreground">
                  عرض {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} من {filtered.length} سجل
                </span>
                {totalPages > 1 && (
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                        />
                      </PaginationItem>
                      {Array.from({ length: totalPages }, (_, i) => i + 1)
                        .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                        .map((p, idx, arr) => (
                          <PaginationItem key={p}>
                            {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-1 text-muted-foreground">…</span>}
                            <PaginationLink
                              isActive={p === currentPage}
                              onClick={() => setCurrentPage(p)}
                              className="cursor-pointer"
                            >
                              {p}
                            </PaginationLink>
                          </PaginationItem>
                        ))}
                      <PaginationItem>
                        <PaginationNext
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 3-Way Match Visual */}
        <Card className="shadow-elegant">
          <CardHeader><CardTitle className="text-base">عملية المطابقة الثلاثية (3-Way Match)</CardTitle></CardHeader>
          <CardContent>
            <div className="flex items-center justify-center gap-4 py-6 flex-wrap">
              {[
                { label: "أمر الشراء (PO)", desc: "الكميات والمواصفات والأسعار المعتمدة", color: "border-info/40 bg-info/5" },
                { label: "إشعار الاستلام (GRN)", desc: "الكميات المستلمة فعلياً ونتائج الفحص", color: "border-success/40 bg-success/5" },
                { label: "فاتورة المورد (Invoice)", desc: "المبالغ المفوترة والكميات المطالب بها", color: "border-warning/40 bg-warning/5" },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className={`p-4 border rounded-xl text-center min-w-[160px] ${item.color}`}>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                  </div>
                  {i < 2 && <div className="text-2xl text-muted-foreground">⇄</div>}
                </div>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground">عند تطابق الوثائق الثلاث يتم اعتماد الدفعة ← قبول الاستلام ← تفعيل الأصل (Capitalization) ← التسجيل في سجل الأصول</p>
          </CardContent>
        </Card>

        {/* Form Dialog */}
        <ReceivingFormDialog
          open={formOpen}
          onOpenChange={(v) => { setFormOpen(v); if (!v) setEditRecord(null) }}
          onSubmit={handleNewRecord}
          editData={editRecord}
        />

        {/* Detail Sheet */}
        <ReceivingDetailSheet
          record={selected}
          open={!!selected}
          onOpenChange={() => setSelected(null)}
          onStatusChange={handleStatusChange}
          onCapitalize={handleCapitalize}
          onEdit={(rec) => handleEdit(rec)}
          onDelete={(rec) => setDeleteTarget(rec)}
          onPrint={(rec) => {
            const html = buildPrintHTML(`محضر استلام — ${rec.id}`, rec.id, getPrintContent(rec))
            const win = window.open("", "_blank", "width=900,height=700")
            if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
            win.document.write(html)
            win.document.close()
            setTimeout(() => win.print(), 500)
          }}
          attachments={selected ? (recordAttachments[selected.id] || []) : []}
          onAttachmentsChange={(atts) => {
            if (selected) setRecordAttachments(prev => ({ ...prev, [selected.id]: atts }))
          }}
        />

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title="حذف محضر الاستلام"
          description={`هل أنت متأكد من حذف المحضر "${deleteTarget?.id}" — ${deleteTarget?.assetDescription}؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={() => { if (deleteTarget) handleDelete(deleteTarget); setDeleteTarget(null) }}
          confirmText="حذف"
          variant="danger"
        />

        {/* Bulk Delete Confirm */}
        <ConfirmDialog
          open={bulkDeleteOpen}
          onOpenChange={() => setBulkDeleteOpen(false)}
          title="حذف جماعي"
          description={`هل أنت متأكد من حذف ${selectedIds.size} سجل؟ لا يمكن التراجع.`}
          onConfirm={() => { handleBulkDelete(); setBulkDeleteOpen(false) }}
          confirmText="حذف الكل"
          variant="danger"
        />

        {/* Attachment Dialog */}
        <AttachmentDialog
          open={!!attachTarget}
          onOpenChange={() => setAttachTarget(null)}
          recordId={attachTarget?.id || ""}
          recordLabel={attachTarget?.assetDescription}
          attachments={attachTarget ? (recordAttachments[attachTarget.id] || []) : []}
          onAttachmentsChange={(atts) => {
            if (attachTarget) setRecordAttachments(prev => ({ ...prev, [attachTarget.id]: atts }))
          }}
        />

        <PageAIAnalysisPanel title="تحليلات استلام الأصول" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
