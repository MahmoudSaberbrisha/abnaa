import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import {
  Calculator, Download, Search, ArrowUpDown, ArrowUp, ArrowDown, Printer,
  TrendingDown, DollarSign, AlertTriangle, BarChart3, Eye, ChevronLeft, ChevronRight,
  CalendarDays, X, RefreshCw, Building2, Landmark, Lightbulb, TrendingUp} from "lucide-react"
import { type Asset, formatCurrency, categories, branches, costCenters } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { StatCard } from "@/components/StatCard"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "@/components/ui/sonner"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

type SortKey = "id" | "name" | "purchaseValue" | "currentValue" | "accumulatedDepreciation" | "depPct" | "remaining" | "branch" | "costCenter"
type SortDir = "asc" | "desc"

const METHODS = [
  { value: "straight-line", label: "القسط الثابت" },
  { value: "declining-balance", label: "القسط المتناقص" },
  { value: "units-of-production", label: "وحدات الإنتاج" },
]
const PAGE_SIZES = [10, 25, 50]

function getMethodLabel(m: string) {
  return METHODS.find(x => x.value === m)?.label || m
}

function getCostCenterName(code: string) {
  return costCenters.find(c => c.code === code)?.name || code
}

function calcAssetDep(asset: Asset) {
  const currentYear = new Date().getFullYear()
  const yearsUsed = currentYear - new Date(asset.purchaseDate).getFullYear()
  const remaining = Math.max(0, asset.usefulLife - yearsUsed)
  const depPct = asset.purchaseValue > 0 ? (asset.accumulatedDepreciation / asset.purchaseValue) * 100 : 0
  const annualDep = asset.usefulLife > 0 ? (asset.purchaseValue - asset.salvageValue) / asset.usefulLife : 0
  const monthlyDep = annualDep / 12
  const nbv = asset.currentValue
  const isFullyDepreciated = remaining <= 0
  return { yearsUsed, remaining, depPct, annualDep, monthlyDep, nbv, isFullyDepreciated }
}

export default function DepreciationTablePage() {
  const [filterCategory, setFilterCategory] = useState("")
  const [filterMethod, setFilterMethod] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterBranch, setFilterBranch] = useState("")
  const [filterCostCenter, setFilterCostCenter] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("id")
  const [sortDir, setSortDir] = useState<SortDir>("asc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [detailAsset, setDetailAsset] = useState<Asset | null>(null)

  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])

  const filtered = useMemo(() => {
    let result = [...allAssets]
    if (filterCategory) result = result.filter(a => a.category === filterCategory)
    if (filterMethod) result = result.filter(a => a.depreciationMethod === filterMethod)
    if (filterBranch) result = result.filter(a => a.branch === filterBranch)
    if (filterCostCenter) result = result.filter(a => a.costCenter === filterCostCenter)
    if (filterStatus) {
      if (filterStatus === "fully") result = result.filter(a => calcAssetDep(a).isFullyDepreciated)
      else if (filterStatus === "active") result = result.filter(a => !calcAssetDep(a).isFullyDepreciated)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter(a => a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.category.includes(q) || a.branch.includes(q) || a.costCenter.toLowerCase().includes(q))
    }
    return result
  }, [filterCategory, filterMethod, filterStatus, filterBranch, filterCostCenter, searchQuery])

  const sorted = useMemo(() => {
    const arr = [...filtered]
    arr.sort((a, b) => {
      const da = calcAssetDep(a), db = calcAssetDep(b)
      let va: number | string, vb: number | string
      switch (sortKey) {
        case "id": va = a.id; vb = b.id; break
        case "name": va = a.name; vb = b.name; break
        case "purchaseValue": va = a.purchaseValue; vb = b.purchaseValue; break
        case "currentValue": va = a.currentValue; vb = b.currentValue; break
        case "accumulatedDepreciation": va = a.accumulatedDepreciation; vb = b.accumulatedDepreciation; break
        case "depPct": va = da.depPct; vb = db.depPct; break
        case "remaining": va = da.remaining; vb = db.remaining; break
        case "branch": va = a.branch; vb = b.branch; break
        case "costCenter": va = a.costCenter; vb = b.costCenter; break
        default: va = a.id; vb = b.id
      }
      if (typeof va === "string") return sortDir === "asc" ? va.localeCompare(vb as string, "ar") : (vb as string).localeCompare(va, "ar")
      return sortDir === "asc" ? (va as number) - (vb as number) : (vb as number) - (va as number)
    })
    return arr
  }, [filtered, sortKey, sortDir])

  const totalPages = Math.ceil(sorted.length / pageSize)
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize)

  const stats = useMemo(() => {
    const totalPurchase = filtered.reduce((s, a) => s + a.purchaseValue, 0)
    const totalNBV = filtered.reduce((s, a) => s + a.currentValue, 0)
    const totalDep = filtered.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    const fullyDep = filtered.filter(a => calcAssetDep(a).isFullyDepreciated).length
    const totalAnnual = filtered.reduce((s, a) => s + calcAssetDep(a).annualDep, 0)
    const depPct = totalPurchase > 0 ? (totalDep / totalPurchase) * 100 : 0
    return { totalPurchase, totalNBV, totalDep, fullyDep, totalAnnual, depPct, count: filtered.length }
  }, [filtered])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 text-muted-foreground/50" />
    return sortDir === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
  }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next })
  }
  const toggleAll = () => {
    if (selectedIds.size === paginated.length) setSelectedIds(new Set())
    else setSelectedIds(new Set(paginated.map(a => a.id)))
  }

  const clearFilters = () => {
    setFilterCategory(""); setFilterMethod(""); setFilterStatus(""); setFilterBranch(""); setFilterCostCenter(""); setSearchQuery("")
  }
  const hasFilters = filterCategory || filterMethod || filterStatus || searchQuery || filterBranch || filterCostCenter

  const handleExport = useCallback((assets: Asset[]) => {
    const BOM = "\uFEFF"
    const headers = ["الكود", "اسم الأصل", "التصنيف", "الفرع", "مركز التكلفة", "تكلفة الاقتناء", "القيمة التخريدية", "العمر الإنتاجي", "طريقة الإهلاك", "الإهلاك السنوي", "مجمع الإهلاك", "القيمة الدفترية", "نسبة الإهلاك", "العمر المتبقي", "الحالة"]
    const rows = assets.map(a => {
      const d = calcAssetDep(a)
      return [a.id, a.name, a.category, a.branch, `${a.costCenter} - ${getCostCenterName(a.costCenter)}`, String(a.purchaseValue), String(a.salvageValue), `${a.usefulLife} سنة`, getMethodLabel(a.depreciationMethod), Math.round(d.annualDep).toString(), String(a.accumulatedDepreciation), String(a.currentValue), `${d.depPct.toFixed(1)}%`, d.remaining > 0 ? `${d.remaining} سنة` : "منتهي", a.status]
    })
    const csv = BOM + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = "depreciation_table.csv"; link.click()
    URL.revokeObjectURL(url)
    toast.success(`تم تصدير ${assets.length} سجل بنجاح`)
  }, [])

  const handlePrint = useCallback(() => {
    const printWindow = window.open("", "_blank")
    if (!printWindow) return
    const rows = filtered.map(a => {
      const d = calcAssetDep(a)
      return `<tr>
        <td>${a.id}</td><td>${a.name}</td><td>${a.category}</td><td>${a.branch}</td>
        <td>${a.costCenter}</td><td>${formatCurrency(a.purchaseValue)}</td><td>${formatCurrency(d.annualDep)}</td>
        <td>${formatCurrency(a.accumulatedDepreciation)}</td><td>${formatCurrency(a.currentValue)}</td>
        <td>${d.depPct.toFixed(1)}%</td><td>${getMethodLabel(a.depreciationMethod)}</td>
        <td>${d.remaining > 0 ? `${d.remaining} سنة` : "منتهي"}</td>
      </tr>`
    }).join("")
    printWindow.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>جدول الإهلاك</title>
      <style>body{font-family:Tajawal,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #ccc;padding:5px 7px;text-align:right}th{background:#f5f5f5;font-weight:bold}.header{text-align:center;margin-bottom:20px}h1{font-size:18px;margin:0}p{color:#666;font-size:12px;margin:4px 0}@media print{body{padding:10px}}</style>
    </head><body>
      <div class="header"><h1>جدول الإهلاك التفصيلي</h1><p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p><p>عدد الأصول: ${filtered.length}${filterBranch ? ` | الفرع: ${filterBranch}` : ""}${filterCostCenter ? ` | مركز التكلفة: ${filterCostCenter}` : ""}</p></div>
      <table><thead><tr><th>الكود</th><th>اسم الأصل</th><th>التصنيف</th><th>الفرع</th><th>م.التكلفة</th><th>تكلفة الاقتناء</th><th>الإهلاك السنوي</th><th>مجمع الإهلاك</th><th>القيمة الدفترية</th><th>نسبة الإهلاك</th><th>الطريقة</th><th>العمر المتبقي</th></tr></thead><tbody>${rows}</tbody></table>
    </body></html>`)
    printWindow.document.close()
    printWindow.print()
  }, [filtered, filterBranch, filterCostCenter])

  const handleBulkExport = () => {
    const selected = allAssets.filter(a => selectedIds.has(a.id))
    if (selected.length === 0) { toast.error("لم يتم تحديد أي أصول"); return }
    handleExport(selected)
    setSelectedIds(new Set())
  }

  const detailData = detailAsset ? calcAssetDep(detailAsset) : null

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات جدول الإهلاك`



  return (
    <Layout title="جدول الإهلاك" subtitle="جدول الإهلاك التفصيلي لجميع الأصول وفق IAS 16">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="عدد الأصول" value={stats.count} icon={BarChart3} variant="blue" />
          <StatCard title="تكلفة الاقتناء" value={formatCurrency(stats.totalPurchase)} icon={DollarSign} variant="green" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(stats.totalNBV)} icon={Calculator} variant="primary" />
          <StatCard title="مجمع الإهلاك" value={formatCurrency(stats.totalDep)} icon={TrendingDown} variant="yellow" />
          <StatCard title="الإهلاك السنوي" value={formatCurrency(stats.totalAnnual)} icon={CalendarDays} variant="peach" />
          <StatCard title="مكتمل الإهلاك" value={`${stats.fullyDep} أصل`} icon={AlertTriangle} variant="warning" />
        </div>

        {/* Progress */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">نسبة الإهلاك الإجمالية</span>
              <span className="text-sm font-bold text-primary">{stats.depPct.toFixed(1)}%</span>
            </div>
            <Progress value={stats.depPct} className="h-3" />
            <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
              <span>المستهلك: {formatCurrency(stats.totalDep)}</span>
              <span>المتبقي: {formatCurrency(stats.totalNBV)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو الكود أو الفرع..." value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setPage(1) }} className="pr-10" />
              </div>
              <Select value={filterBranch || "all"} onValueChange={v => { setFilterBranch(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[160px]">
                  <Building2 className="h-3.5 w-3.5 ml-1 text-muted-foreground" />
                  <SelectValue placeholder="الفرع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفروع</SelectItem>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCostCenter || "all"} onValueChange={v => { setFilterCostCenter(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[200px]">
                  <Landmark className="h-3.5 w-3.5 ml-1 text-muted-foreground" />
                  <SelectValue placeholder="مركز التكلفة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل المراكز</SelectItem>
                  {costCenters.map(c => <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCategory || "all"} onValueChange={v => { setFilterCategory(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل التصنيفات</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterMethod || "all"} onValueChange={v => { setFilterMethod(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="طريقة الإهلاك" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الطرق</SelectItem>
                  {METHODS.map(m => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterStatus || "all"} onValueChange={v => { setFilterStatus(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="حالة الإهلاك" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="active">جاري الإهلاك</SelectItem>
                  <SelectItem value="fully">مكتمل الإهلاك</SelectItem>
                </SelectContent>
              </Select>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-destructive">
                  <X className="h-4 w-4 ml-1" /> مسح الفلاتر
                </Button>
              )}
              <div className="flex gap-2 mr-auto">
                {selectedIds.size > 0 && (
                  <Button variant="outline" size="sm" onClick={handleBulkExport}>
                    <Download className="h-4 w-4 ml-1" /> تصدير المحدد ({selectedIds.size})
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => handleExport(filtered)}>
                  <Download className="h-4 w-4 ml-1" /> تصدير الكل
                </Button>
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4 ml-1" /> طباعة
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="shadow-elegant overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="w-10 text-center">
                      <Checkbox checked={paginated.length > 0 && selectedIds.size === paginated.length} onCheckedChange={toggleAll} />
                    </TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("id")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">الكود <SortIcon col="id" /></button></TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("name")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">اسم الأصل <SortIcon col="name" /></button></TableHead>
                    <TableHead className="text-right font-semibold">التصنيف</TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("branch")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">الفرع <SortIcon col="branch" /></button></TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("costCenter")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">م.التكلفة <SortIcon col="costCenter" /></button></TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("purchaseValue")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">تكلفة الاقتناء <SortIcon col="purchaseValue" /></button></TableHead>
                    <TableHead className="text-right font-semibold">الإهلاك السنوي</TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("accumulatedDepreciation")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">مجمع الإهلاك <SortIcon col="accumulatedDepreciation" /></button></TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("currentValue")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">القيمة الدفترية <SortIcon col="currentValue" /></button></TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("depPct")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">نسبة الإهلاك <SortIcon col="depPct" /></button></TableHead>
                    <TableHead className="text-right font-semibold">الطريقة</TableHead>
                    <TableHead className="text-right"><button onClick={() => handleSort("remaining")} className="flex items-center gap-1 font-semibold hover:text-primary transition-colors">المتبقي <SortIcon col="remaining" /></button></TableHead>
                    <TableHead className="text-center font-semibold">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.length === 0 ? (
                    <TableRow><TableCell colSpan={14} className="text-center py-12 text-muted-foreground">لا توجد نتائج مطابقة</TableCell></TableRow>
                  ) : paginated.map(asset => {
                    const d = calcAssetDep(asset)
                    return (
                      <TableRow key={asset.id} className={`hover:bg-muted/30 transition-colors ${d.isFullyDepreciated ? "bg-destructive/5" : ""}`}>
                        <TableCell className="text-center"><Checkbox checked={selectedIds.has(asset.id)} onCheckedChange={() => toggleSelect(asset.id)} /></TableCell>
                        <TableCell className="font-mono text-primary text-xs font-bold">{asset.id}</TableCell>
                        <TableCell className="font-medium text-sm max-w-[180px] truncate">{asset.name}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{asset.category}</Badge></TableCell>
                        <TableCell className="text-xs">{asset.branch}</TableCell>
                        <TableCell className="text-xs font-mono">{asset.costCenter}</TableCell>
                        <TableCell className="text-sm font-medium">{formatCurrency(asset.purchaseValue)}</TableCell>
                        <TableCell className="text-sm text-warning">{formatCurrency(d.annualDep)}</TableCell>
                        <TableCell className="text-sm text-destructive font-medium">{formatCurrency(asset.accumulatedDepreciation)}</TableCell>
                        <TableCell className="text-sm text-success font-bold">{formatCurrency(d.nbv)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={d.depPct} className="h-2 w-14" />
                            <span className="text-xs font-medium">{d.depPct.toFixed(0)}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={asset.depreciationMethod === "straight-line" ? "default" : asset.depreciationMethod === "declining-balance" ? "secondary" : "outline"} className="text-[10px]">
                            {getMethodLabel(asset.depreciationMethod)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {d.isFullyDepreciated
                            ? <Badge variant="destructive" className="text-[10px]">منتهي</Badge>
                            : <span className="text-sm">{d.remaining} سنة</span>
                          }
                        </TableCell>
                        <TableCell className="text-center">
                          <RowActionsMenu
                            onView={() => setDetailAsset(asset)}
                            hide={["edit", "delete", "attachments", "print"]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between p-4 border-t border-border/30 bg-muted/10">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>عرض {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, sorted.length)} من {sorted.length}</span>
                <Select value={String(pageSize)} onValueChange={v => { setPageSize(Number(v)); setPage(1) }}>
                  <SelectTrigger className="w-[80px] h-8"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZES.map(s => <SelectItem key={s} value={String(s)}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                  const p = page <= 3 ? i + 1 : page + i - 2
                  if (p < 1 || p > totalPages) return null
                  return <Button key={p} variant={p === page ? "default" : "outline"} size="icon" className="h-8 w-8 text-xs" onClick={() => setPage(p)}>{p}</Button>
                })}
                <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
              <div className="bg-muted/30 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">القسط الثابت</p>
                <p className="text-lg font-bold">{filtered.filter(a => a.depreciationMethod === "straight-line").length}</p>
              </div>
              <div className="bg-muted/30 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">القسط المتناقص</p>
                <p className="text-lg font-bold">{filtered.filter(a => a.depreciationMethod === "declining-balance").length}</p>
              </div>
              <div className="bg-muted/30 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">عدد الفروع</p>
                <p className="text-lg font-bold">{new Set(filtered.map(a => a.branch)).size}</p>
              </div>
              <div className="bg-muted/30 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">عدد مراكز التكلفة</p>
                <p className="text-lg font-bold">{new Set(filtered.map(a => a.costCenter)).size}</p>
              </div>
              <div className="bg-muted/30 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">متوسط نسبة الإهلاك</p>
                <p className="text-lg font-bold text-primary">{filtered.length > 0 ? (filtered.reduce((s, a) => s + calcAssetDep(a).depPct, 0) / filtered.length).toFixed(1) : 0}%</p>
              </div>
              <div className="bg-muted/30 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">الإهلاك الشهري</p>
                <p className="text-lg font-bold text-warning">{formatCurrency(filtered.reduce((s, a) => s + calcAssetDep(a).monthlyDep, 0))}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!detailAsset} onOpenChange={open => !open && setDetailAsset(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
          {detailAsset && detailData && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-primary" />
                  بطاقة إهلاك الأصل - {detailAsset.id}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-5 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <InfoRow label="اسم الأصل" value={detailAsset.name} />
                  <InfoRow label="التصنيف" value={detailAsset.category} />
                  <InfoRow label="الفرع" value={detailAsset.branch} />
                  <InfoRow label="مركز التكلفة" value={`${detailAsset.costCenter} - ${getCostCenterName(detailAsset.costCenter)}`} />
                  <InfoRow label="الموقع" value={detailAsset.location} />
                  <InfoRow label="المستخدم" value={detailAsset.user} />
                  <InfoRow label="تاريخ الشراء" value={new Date(detailAsset.purchaseDate).toLocaleDateString("ar-SA")} />
                  <InfoRow label="المورد" value={detailAsset.supplier} />
                </div>

                <Separator />

                <h4 className="text-sm font-bold flex items-center gap-2"><DollarSign className="h-4 w-4 text-success" /> البيانات المالية</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <FinCard label="تكلفة الاقتناء" value={formatCurrency(detailAsset.purchaseValue)} color="text-foreground" />
                  <FinCard label="القيمة التخريدية" value={formatCurrency(detailAsset.salvageValue)} color="text-muted-foreground" />
                  <FinCard label="القيمة القابلة للإهلاك" value={formatCurrency(detailAsset.purchaseValue - detailAsset.salvageValue)} color="text-primary" />
                  <FinCard label="الإهلاك السنوي" value={formatCurrency(detailData.annualDep)} color="text-warning" />
                  <FinCard label="الإهلاك الشهري" value={formatCurrency(detailData.monthlyDep)} color="text-warning" />
                  <FinCard label="مجمع الإهلاك" value={formatCurrency(detailAsset.accumulatedDepreciation)} color="text-destructive" />
                </div>

                <Separator />

                <h4 className="text-sm font-bold flex items-center gap-2"><TrendingDown className="h-4 w-4 text-destructive" /> القيمة الدفترية الصافية</h4>
                <div className="bg-muted/20 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl font-black text-success">{formatCurrency(detailData.nbv)}</span>
                    <Badge variant={detailData.isFullyDepreciated ? "destructive" : "default"}>
                      {detailData.isFullyDepreciated ? "مكتمل الإهلاك" : "جاري الإهلاك"}
                    </Badge>
                  </div>
                  <Progress value={detailData.depPct} className="h-3 mb-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>نسبة الإهلاك: {detailData.depPct.toFixed(1)}%</span>
                    <span>العمر المتبقي: {detailData.remaining > 0 ? `${detailData.remaining} سنة` : "منتهي"}</span>
                  </div>
                </div>

                <Separator />

                <h4 className="text-sm font-bold flex items-center gap-2"><RefreshCw className="h-4 w-4 text-primary" /> طريقة الإهلاك</h4>
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow label="الطريقة" value={getMethodLabel(detailAsset.depreciationMethod)} />
                  <InfoRow label="معدل الإهلاك" value={`${detailAsset.depreciationRate}%`} />
                  <InfoRow label="العمر الإنتاجي" value={`${detailAsset.usefulLife} سنة`} />
                  <InfoRow label="سنوات الاستخدام" value={`${detailData.yearsUsed} سنة`} />
                </div>

                <Separator />
                <h4 className="text-sm font-bold flex items-center gap-2"><CalendarDays className="h-4 w-4 text-primary" /> جدول الإهلاك السنوي</h4>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="text-right text-xs font-semibold">السنة</TableHead>
                        <TableHead className="text-right text-xs font-semibold">القيمة أول المدة</TableHead>
                        <TableHead className="text-right text-xs font-semibold">الإهلاك</TableHead>
                        <TableHead className="text-right text-xs font-semibold">مجمع الإهلاك</TableHead>
                        <TableHead className="text-right text-xs font-semibold">القيمة الدفترية</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Array.from({ length: detailAsset.usefulLife }, (_, i) => {
                        const year = new Date(detailAsset.purchaseDate).getFullYear() + i
                        const accDep = Math.min(detailData.annualDep * (i + 1), detailAsset.purchaseValue - detailAsset.salvageValue)
                        const openValue = detailAsset.purchaseValue - detailData.annualDep * i
                        const closeValue = Math.max(detailAsset.purchaseValue - accDep, detailAsset.salvageValue)
                        const currentYear = new Date().getFullYear()
                        const isCurrent = year === currentYear
                        return (
                          <TableRow key={year} className={isCurrent ? "bg-primary/5 font-medium" : ""}>
                            <TableCell className="text-xs">
                              {year} {isCurrent && <Badge variant="outline" className="text-[9px] mr-1">الحالية</Badge>}
                            </TableCell>
                            <TableCell className="text-xs">{formatCurrency(Math.max(openValue, detailAsset.salvageValue))}</TableCell>
                            <TableCell className="text-xs text-warning">{formatCurrency(detailData.annualDep)}</TableCell>
                            <TableCell className="text-xs text-destructive">{formatCurrency(accDep)}</TableCell>
                            <TableCell className="text-xs text-success font-medium">{formatCurrency(closeValue)}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
        <PageAIAnalysisPanel title="تحليلات جدول الإهلاك" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-muted/20 rounded-lg p-3">
      <p className="text-[11px] text-muted-foreground mb-0.5">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  )
}

function FinCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-muted/30 rounded-xl p-3 text-center">
      <p className="text-[11px] text-muted-foreground mb-1">{label}</p>
      <p className={`text-base font-bold ${color}`}>{value}</p>
    </div>
  )
}
