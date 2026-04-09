import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import {
  ChevronDown, ChevronLeft, ChevronRight, Download, Calendar, Search, Printer,
  TrendingDown, DollarSign, Calculator, BarChart3, AlertTriangle, X, ArrowUpDown, ArrowUp, ArrowDown,
  Building2, Landmark, Lightbulb, TrendingUp} from "lucide-react"
import { type Asset, formatCurrency, categories, branches, costCenters } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  PieChart, Pie, Cell
} from "recharts"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

interface DepYear {
  year: number; opening: number; annual: number; accumulated: number; closing: number; monthly: number
}

function calcSchedule(asset: Asset): DepYear[] {
  const startYear = new Date(asset.purchaseDate).getFullYear()
  const depreciable = asset.purchaseValue - asset.salvageValue
  const schedule: DepYear[] = []
  let acc = 0
  for (let i = 0; i < asset.usefulLife; i++) {
    const opening = asset.purchaseValue - acc
    let annual = 0
    if (asset.depreciationMethod === "straight-line") {
      annual = depreciable / asset.usefulLife
    } else if (asset.depreciationMethod === "declining-balance") {
      annual = opening * (asset.depreciationRate / 100)
      if (opening - annual < asset.salvageValue) annual = opening - asset.salvageValue
    } else {
      annual = depreciable / asset.usefulLife
    }
    annual = Math.max(0, Math.round(annual * 100) / 100)
    acc += annual
    schedule.push({
      year: startYear + i,
      opening: Math.round(opening * 100) / 100,
      annual,
      accumulated: Math.round(acc * 100) / 100,
      closing: Math.round((asset.purchaseValue - acc) * 100) / 100,
      monthly: Math.round((annual / 12) * 100) / 100,
    })
  }
  return schedule
}

const METHODS = [
  { value: "straight-line", label: "القسط الثابت" },
  { value: "declining-balance", label: "القسط المتناقص" },
  { value: "units-of-production", label: "وحدات الإنتاج" },
]
const getMethodLabel = (m: string) => METHODS.find(x => x.value === m)?.label || m
const COLORS = ["hsl(142, 44%, 28%)", "hsl(88, 50%, 53%)", "hsl(45, 85%, 55%)", "hsl(25, 85%, 55%)", "hsl(200, 60%, 50%)"]
const PAGE_SIZES = [10, 25, 50]

type SortKey = "id" | "name" | "purchaseValue" | "annualDep" | "accumulated" | "nbv" | "remaining"

export default function DepreciationSchedulePage() {
  const [filterCategory, setFilterCategory] = useState("")
  const [filterMethod, setFilterMethod] = useState("")
  const [filterBranch, setFilterBranch] = useState("")
  const [filterCostCenter, setFilterCostCenter] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [expandedAsset, setExpandedAsset] = useState<string | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>("id")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedYear, setSelectedYear] = useState<string>("all")

  const currentYear = new Date().getFullYear()

  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])

  const filtered = useMemo(() => {
    let result = [...allAssets]
    if (filterCategory) result = result.filter(a => a.category === filterCategory)
    if (filterMethod) result = result.filter(a => a.depreciationMethod === filterMethod)
    if (filterBranch) result = result.filter(a => a.branch === filterBranch)
    if (filterCostCenter) result = result.filter(a => a.costCenter === filterCostCenter)
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      result = result.filter(a => a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.branch.includes(q))
    }
    return result
  }, [filterCategory, filterMethod, filterBranch, filterCostCenter, searchQuery])

  const sorted = useMemo(() => {
    const arr = [...filtered]
    arr.sort((a, b) => {
      const sa = calcSchedule(a), sb = calcSchedule(b)
      const annA = sa.length > 0 ? sa[0].annual : 0, annB = sb.length > 0 ? sb[0].annual : 0
      const remA = Math.max(0, a.usefulLife - (currentYear - new Date(a.purchaseDate).getFullYear()))
      const remB = Math.max(0, b.usefulLife - (currentYear - new Date(b.purchaseDate).getFullYear()))
      let va: number | string, vb: number | string
      switch (sortKey) {
        case "id": va = a.id; vb = b.id; break
        case "name": va = a.name; vb = b.name; break
        case "purchaseValue": va = a.purchaseValue; vb = b.purchaseValue; break
        case "annualDep": va = annA; vb = annB; break
        case "accumulated": va = a.accumulatedDepreciation; vb = b.accumulatedDepreciation; break
        case "nbv": va = a.currentValue; vb = b.currentValue; break
        case "remaining": va = remA; vb = remB; break
        default: va = a.id; vb = b.id
      }
      if (typeof va === "string") return sortDir === "asc" ? va.localeCompare(vb as string, "ar") : (vb as string).localeCompare(va, "ar")
      return sortDir === "asc" ? (va as number) - (vb as number) : (vb as number) - (va as number)
    })
    return arr
  }, [filtered, sortKey, sortDir, currentYear])

  const totalPages = Math.ceil(sorted.length / pageSize)
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize)

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortKey(key); setSortDir("asc") }
  }
  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="h-3 w-3 text-muted-foreground/50" />
    return sortDir === "asc" ? <ArrowUp className="h-3 w-3 text-primary" /> : <ArrowDown className="h-3 w-3 text-primary" />
  }

  const summaryByYear = useMemo(() => {
    const map: Record<number, { depreciation: number; bookValue: number; cost: number }> = {}
    filtered.forEach(asset => {
      calcSchedule(asset).forEach(row => {
        if (!map[row.year]) map[row.year] = { depreciation: 0, bookValue: 0, cost: 0 }
        map[row.year].depreciation += row.annual
        map[row.year].bookValue += row.closing
        map[row.year].cost += asset.purchaseValue
      })
    })
    return Object.entries(map).map(([y, v]) => ({ year: Number(y), ...v })).sort((a, b) => a.year - b.year)
  }, [filtered])

  const availableYears = summaryByYear.map(s => s.year)

  const stats = useMemo(() => {
    const totalCost = filtered.reduce((s, a) => s + a.purchaseValue, 0)
    const totalNBV = filtered.reduce((s, a) => s + a.currentValue, 0)
    const totalDep = filtered.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    const currentYearDep = summaryByYear.find(s => s.year === currentYear)?.depreciation || 0
    const nextYearDep = summaryByYear.find(s => s.year === currentYear + 1)?.depreciation || 0
    const fullyDep = filtered.filter(a => {
      const rem = a.usefulLife - (currentYear - new Date(a.purchaseDate).getFullYear())
      return rem <= 0
    }).length
    return { totalCost, totalNBV, totalDep, currentYearDep, nextYearDep, fullyDep, count: filtered.length }
  }, [filtered, summaryByYear, currentYear])

  const categoryChart = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(a => {
      const sched = calcSchedule(a)
      const annual = sched.length > 0 ? sched[0].annual : 0
      map[a.category] = (map[a.category] || 0) + annual
    })
    return Object.entries(map).map(([name, value]) => ({ name, value: Math.round(value) }))
  }, [filtered])

  const hasFilters = filterCategory || filterMethod || searchQuery || filterBranch || filterCostCenter
  const clearFilters = () => { setFilterCategory(""); setFilterMethod(""); setSearchQuery(""); setFilterBranch(""); setFilterCostCenter("") }

  const handleExport = useCallback(() => {
    const BOM = "\uFEFF"
    const headers = ["كود الأصل", "اسم الأصل", "التصنيف", "الفرع", "مركز التكلفة", "الطريقة", "السنة", "القيمة الافتتاحية", "الإهلاك السنوي", "الإهلاك الشهري", "مجمع الإهلاك", "القيمة الدفترية"]
    const rows: string[][] = []
    filtered.forEach(asset => {
      const ccName = costCenters.find(c => c.code === asset.costCenter)?.name || asset.costCenter
      calcSchedule(asset).forEach(row => {
        if (selectedYear !== "all" && row.year !== Number(selectedYear)) return
        rows.push([asset.id, asset.name, asset.category, asset.branch, `${asset.costCenter} - ${ccName}`, getMethodLabel(asset.depreciationMethod), String(row.year), String(row.opening), String(row.annual), String(row.monthly), String(row.accumulated), String(row.closing)])
      })
    })
    const csv = BOM + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = "depreciation_schedule.csv"; a.click()
    URL.revokeObjectURL(url)
    toast.success(`تم تصدير ${rows.length} سجل بنجاح`)
  }, [filtered, selectedYear])

  const handlePrint = useCallback(() => {
    const pw = window.open("", "_blank")
    if (!pw) return
    const yearRows = summaryByYear.filter(r => selectedYear === "all" || r.year === Number(selectedYear))
    const summaryHtml = yearRows.map(r => `<tr${r.year === currentYear ? ' style="background:#f0fdf4"' : ''}>
      <td>${r.year}${r.year === currentYear ? ' (الحالية)' : ''}</td>
      <td>${formatCurrency(r.depreciation)}</td><td>${formatCurrency(r.bookValue)}</td>
      <td>${r.year < currentYear ? 'مكتمل' : r.year === currentYear ? 'جاري' : 'مستقبلي'}</td></tr>`).join("")
    
    const detailHtml = filtered.map(asset => {
      const sched = calcSchedule(asset).filter(r => selectedYear === "all" || r.year === Number(selectedYear))
      if (sched.length === 0) return ""
      const rows = sched.map(r => `<tr${r.year === currentYear ? ' style="background:#f0fdf4"' : ''}>
        <td>${r.year}</td><td>${formatCurrency(r.opening)}</td><td>${formatCurrency(r.annual)}</td>
        <td>${formatCurrency(r.monthly)}</td><td>${formatCurrency(r.accumulated)}</td><td>${formatCurrency(r.closing)}</td></tr>`).join("")
      return `<div style="margin-top:16px;page-break-inside:avoid"><h3 style="font-size:13px;margin:0 0 6px">${asset.id} - ${asset.name} | ${asset.branch} | ${asset.costCenter}</h3>
        <table><thead><tr><th>السنة</th><th>القيمة الافتتاحية</th><th>الإهلاك السنوي</th><th>الإهلاك الشهري</th><th>مجمع الإهلاك</th><th>القيمة الدفترية</th></tr></thead><tbody>${rows}</tbody></table></div>`
    }).join("")

    pw.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>الجدولة السنوية للإهلاك</title>
      <style>body{font-family:Tajawal,sans-serif;padding:20px;font-size:12px}table{width:100%;border-collapse:collapse;margin-bottom:12px}th,td{border:1px solid #ddd;padding:5px 8px;text-align:right}th{background:#f5f5f5;font-weight:bold}.header{text-align:center;margin-bottom:20px}h1{font-size:18px;margin:0}h2{font-size:14px;margin:16px 0 8px;color:#333}p{color:#666;font-size:11px;margin:4px 0}@media print{body{padding:10px}}</style>
    </head><body>
      <div class="header"><h1>الجدولة السنوية للإهلاك</h1><p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | عدد الأصول: ${filtered.length}${filterBranch ? ` | الفرع: ${filterBranch}` : ""}${filterCostCenter ? ` | م.التكلفة: ${filterCostCenter}` : ""}</p></div>
      <h2>ملخص الإهلاك السنوي</h2>
      <table><thead><tr><th>السنة</th><th>إجمالي الإهلاك</th><th>القيمة الدفترية</th><th>الحالة</th></tr></thead><tbody>${summaryHtml}</tbody></table>
      <h2>التفصيل لكل أصل</h2>${detailHtml}
    </body></html>`)
    pw.document.close(); pw.print()
  }, [filtered, summaryByYear, selectedYear, currentYear, filterBranch, filterCostCenter])

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات جدول الإهلاك`



  return (
    <Layout title="الجدولة السنوية" subtitle="جدولة الإهلاك السنوية والشهرية لجميع الأصول">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="عدد الأصول" value={stats.count} icon={BarChart3} variant="blue" />
          <StatCard title="إجمالي التكلفة" value={formatCurrency(stats.totalCost)} icon={DollarSign} variant="green" />
          <StatCard title="إهلاك السنة الحالية" value={formatCurrency(stats.currentYearDep)} icon={TrendingDown} variant="yellow" />
          <StatCard title="إهلاك السنة القادمة" value={formatCurrency(stats.nextYearDep)} icon={Calendar} variant="peach" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(stats.totalNBV)} icon={Calculator} variant="primary" />
          <StatCard title="مكتمل الإهلاك" value={`${stats.fullyDep} أصل`} icon={AlertTriangle} variant="warning" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="shadow-elegant lg:col-span-2">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-primary" /> اتجاه الإهلاك والقيمة الدفترية عبر السنوات
              </h3>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={summaryByYear}>
                  <defs>
                    <linearGradient id="depGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="nbvGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(142, 44%, 28%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(142, 44%, 28%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid hsl(var(--border))', direction: 'rtl', fontSize: 12 }} formatter={(v: number) => formatCurrency(v)} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="depreciation" name="الإهلاك السنوي" stroke="hsl(45, 85%, 55%)" fill="url(#depGrad)" strokeWidth={2} />
                  <Area type="monotone" dataKey="bookValue" name="القيمة الدفترية" stroke="hsl(142, 44%, 28%)" fill="url(#nbvGrad)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="shadow-elegant">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> الإهلاك حسب التصنيف
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={categoryChart} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                    {categoryChart.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, direction: 'rtl', fontSize: 11 }} formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {categoryChart.map((c, i) => (
                  <div key={c.name} className="flex items-center gap-2 text-xs">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-muted-foreground flex-1 truncate">{c.name}</span>
                    <span className="font-medium">{formatCurrency(c.value)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو الكود..." value={searchQuery} onChange={e => { setSearchQuery(e.target.value); setPage(1) }} className="pr-10" />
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
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger className="w-[130px]"><SelectValue placeholder="السنة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل السنوات</SelectItem>
                  {availableYears.map(y => <SelectItem key={y} value={String(y)}>{y}{y === currentYear ? " (الحالية)" : ""}</SelectItem>)}
                </SelectContent>
              </Select>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-destructive">
                  <X className="h-4 w-4 ml-1" /> مسح
                </Button>
              )}
              <div className="flex gap-2 mr-auto">
                <Button variant="outline" size="sm" onClick={handleExport}>
                  <Download className="h-4 w-4 ml-1" /> تصدير
                </Button>
                <Button variant="outline" size="sm" onClick={handlePrint}>
                  <Printer className="h-4 w-4 ml-1" /> طباعة
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Annual Summary Table */}
        <Card className="shadow-elegant overflow-hidden">
          <div className="flex items-center gap-2 p-4 border-b border-border/30 bg-muted/20">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Calendar className="h-4 w-4 text-primary" />
            </div>
            <h3 className="text-base font-semibold">ملخص الإهلاك السنوي</h3>
            <Badge variant="outline" className="mr-2">{summaryByYear.length} سنة</Badge>
          </div>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right font-semibold">السنة</TableHead>
                  <TableHead className="text-right font-semibold">إجمالي الإهلاك السنوي</TableHead>
                  <TableHead className="text-right font-semibold">القيمة الدفترية الإجمالية</TableHead>
                  <TableHead className="text-right font-semibold">التغير عن السنة السابقة</TableHead>
                  <TableHead className="text-right font-semibold">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summaryByYear.filter(r => selectedYear === "all" || r.year === Number(selectedYear)).map(row => {
                  const prev = summaryByYear[summaryByYear.indexOf(row) - 1]
                  const change = prev ? ((row.depreciation - prev.depreciation) / prev.depreciation * 100) : 0
                  return (
                    <TableRow key={row.year} className={row.year === currentYear ? "bg-primary/5" : ""}>
                      <TableCell className="font-mono font-semibold">
                        {row.year}
                        {row.year === currentYear && <Badge className="mr-2 text-[10px]" variant="default">الحالية</Badge>}
                      </TableCell>
                      <TableCell className="text-destructive font-medium">{formatCurrency(row.depreciation)}</TableCell>
                      <TableCell className="text-success font-medium">{formatCurrency(row.bookValue)}</TableCell>
                      <TableCell>
                        {prev ? (
                          <span className={`text-xs font-medium ${change >= 0 ? "text-destructive" : "text-success"}`}>
                            {change >= 0 ? "↗" : "↘"} {Math.abs(change).toFixed(1)}%
                          </span>
                        ) : <span className="text-xs text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={row.year < currentYear ? "secondary" : row.year === currentYear ? "default" : "outline"}>
                          {row.year < currentYear ? "مكتمل" : row.year === currentYear ? "جاري" : "مستقبلي"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Per-Asset Schedule */}
        <Card className="shadow-elegant overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border/30 bg-muted/20">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Calculator className="h-4 w-4 text-primary" />
              جدول الإهلاك التفصيلي لكل أصل
            </h3>
            <span className="text-sm text-muted-foreground">{sorted.length} أصل</span>
          </div>
          <CardContent className="p-0">
            <div className="grid grid-cols-8 gap-2 px-4 py-2 bg-muted/20 border-b border-border/20 text-xs font-semibold">
              <button onClick={() => handleSort("id")} className="flex items-center gap-1 hover:text-primary">الكود <SortIcon col="id" /></button>
              <button onClick={() => handleSort("name")} className="flex items-center gap-1 hover:text-primary col-span-2">اسم الأصل <SortIcon col="name" /></button>
              <span>الفرع</span>
              <button onClick={() => handleSort("purchaseValue")} className="flex items-center gap-1 hover:text-primary">التكلفة <SortIcon col="purchaseValue" /></button>
              <button onClick={() => handleSort("annualDep")} className="flex items-center gap-1 hover:text-primary">الإهلاك السنوي <SortIcon col="annualDep" /></button>
              <button onClick={() => handleSort("nbv")} className="flex items-center gap-1 hover:text-primary">القيمة الدفترية <SortIcon col="nbv" /></button>
              <button onClick={() => handleSort("remaining")} className="flex items-center gap-1 hover:text-primary">المتبقي <SortIcon col="remaining" /></button>
            </div>

            <div className="p-3 space-y-2">
              {paginated.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">لا توجد نتائج مطابقة</div>
              ) : paginated.map(asset => {
                const schedule = calcSchedule(asset)
                const filteredSchedule = selectedYear !== "all" ? schedule.filter(r => r.year === Number(selectedYear)) : schedule
                const depPct = asset.purchaseValue > 0 ? (asset.accumulatedDepreciation / asset.purchaseValue) * 100 : 0
                const remaining = Math.max(0, asset.usefulLife - (currentYear - new Date(asset.purchaseDate).getFullYear()))
                const annualDep = schedule.length > 0 ? schedule[0].annual : 0
                const isExpanded = expandedAsset === asset.id

                return (
                  <Collapsible key={asset.id} open={isExpanded} onOpenChange={() => setExpandedAsset(isExpanded ? null : asset.id)}>
                    <CollapsibleTrigger asChild>
                      <div className="grid grid-cols-8 gap-2 items-center p-3 rounded-xl border border-border/40 hover:bg-muted/30 cursor-pointer transition-all duration-200 hover:shadow-sm">
                        <div className="flex items-center gap-2">
                          {isExpanded ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronLeft className="h-4 w-4 text-muted-foreground" />}
                          <span className="font-mono text-primary text-xs font-bold">{asset.id}</span>
                        </div>
                        <div className="col-span-2 flex items-center gap-2">
                          <span className="font-medium text-sm truncate">{asset.name}</span>
                          <Badge variant="outline" className="text-[9px] flex-shrink-0">{getMethodLabel(asset.depreciationMethod)}</Badge>
                        </div>
                        <span className="text-xs truncate">{asset.branch}</span>
                        <span className="text-sm">{formatCurrency(asset.purchaseValue)}</span>
                        <span className="text-sm text-warning">{formatCurrency(annualDep)}</span>
                        <span className="text-sm font-medium text-success">{formatCurrency(asset.currentValue)}</span>
                        <div className="flex items-center gap-2">
                          {remaining > 0
                            ? <span className="text-sm">{remaining} سنة</span>
                            : <Badge variant="destructive" className="text-[10px]">منتهي</Badge>
                          }
                          <Progress value={depPct} className="h-2 w-12" />
                        </div>
                      </div>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="mr-6 mt-1 mb-3 border border-border/30 rounded-xl overflow-hidden">
                        <div className="grid grid-cols-5 gap-4 p-3 bg-muted/20 text-xs">
                          <div>تكلفة الاقتناء: <strong>{formatCurrency(asset.purchaseValue)}</strong></div>
                          <div>القيمة التخريدية: <strong>{formatCurrency(asset.salvageValue)}</strong></div>
                          <div>العمر الإنتاجي: <strong>{asset.usefulLife} سنة</strong></div>
                          <div>الفرع: <strong>{asset.branch}</strong></div>
                          <div>م.التكلفة: <strong>{asset.costCenter}</strong></div>
                        </div>
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-muted/10 text-xs">
                              <TableHead className="text-right py-2">السنة</TableHead>
                              <TableHead className="text-right py-2">القيمة الافتتاحية</TableHead>
                              <TableHead className="text-right py-2">الإهلاك السنوي</TableHead>
                              <TableHead className="text-right py-2">الإهلاك الشهري</TableHead>
                              <TableHead className="text-right py-2">مجمع الإهلاك</TableHead>
                              <TableHead className="text-right py-2">القيمة الدفترية</TableHead>
                              <TableHead className="text-right py-2">الحالة</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredSchedule.map(row => (
                              <TableRow key={row.year} className={row.year === currentYear ? "bg-primary/5 text-xs" : "text-xs"}>
                                <TableCell className="py-2 font-mono font-medium">
                                  {row.year}
                                  {row.year === currentYear && <Badge variant="outline" className="text-[9px] mr-1">الحالية</Badge>}
                                </TableCell>
                                <TableCell className="py-2">{formatCurrency(row.opening)}</TableCell>
                                <TableCell className="py-2 text-destructive font-medium">{formatCurrency(row.annual)}</TableCell>
                                <TableCell className="py-2 text-muted-foreground">{formatCurrency(row.monthly)}</TableCell>
                                <TableCell className="py-2">{formatCurrency(row.accumulated)}</TableCell>
                                <TableCell className="py-2 font-medium text-success">{formatCurrency(row.closing)}</TableCell>
                                <TableCell className="py-2">
                                  <Badge variant={row.year < currentYear ? "secondary" : row.year === currentYear ? "default" : "outline"} className="text-[9px]">
                                    {row.year < currentYear ? "مكتمل" : row.year === currentYear ? "جاري" : "مستقبلي"}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                )
              })}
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
      
        <PageAIAnalysisPanel title="تحليلات جدول الإهلاك" actions={aiActions} buildContext={buildContext} />
</div>
      </Layout>
  )
}
