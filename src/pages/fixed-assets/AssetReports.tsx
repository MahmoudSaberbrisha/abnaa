import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { BarChart3, Download, FileText, PieChart, TrendingDown, DollarSign, Search, Printer, Filter, Calendar, Building2, Brain } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { formatCurrency, categories, departments, branches, type Asset, mapDbAssetToUi } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { buildPrintHTML } from "@/components/PrintFormView"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RPieChart, Pie, Cell, Legend, LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts"

const COLORS = ["hsl(142, 44%, 28%)", "hsl(88, 50%, 53%)", "hsl(45, 85%, 55%)", "hsl(33, 80%, 50%)", "hsl(199, 89%, 48%)", "hsl(142, 35%, 45%)"]

const reportAIActions: AIQuickAction[] = [
  { id: "summary", label: "ملخص تنفيذي", icon: FileText, color: "text-primary", bgColor: "bg-primary/10", prompt: "أنشئ ملخصاً تنفيذياً شاملاً لمحفظة الأصول يتضمن القيمة الدفترية الإجمالية، نسب الإهلاك، توزيع الأصول، والتوصيات الاستراتيجية" },
  { id: "depreciation", label: "تحليل الإهلاك", icon: TrendingDown, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل اتجاهات الإهلاك وحدد الأصول التي اقتربت من نهاية عمرها الإنتاجي واقترح خطة إحلال مرحلية" },
  { id: "utilization", label: "كفاءة الاستخدام", icon: BarChart3, color: "text-info", bgColor: "bg-info/10", prompt: "حلل كفاءة استخدام الأصول حسب الأقسام وحدد الأصول منخفضة الاستخدام واقترح إعادة توزيع أو استبعاد" },
  { id: "forecast", label: "توقعات مالية", icon: DollarSign, color: "text-success", bgColor: "bg-success/10", prompt: "قدم توقعات مالية لمحفظة الأصول للسنوات الثلاث القادمة تشمل الإهلاك المتوقع واحتياجات الإحلال والميزانية المطلوبة" },
]

export default function AssetReports() {
  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])
  const [activeTab, setActiveTab] = useState("book-value")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterDepartment, setFilterDepartment] = useState("all")
  const [filterBranch, setFilterBranch] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  // Filtered assets
  const filtered = useMemo(() => {
    return allAssets.filter(a => {
      if (filterCategory !== "all" && a.category !== filterCategory) return false
      if (filterDepartment !== "all" && a.department !== filterDepartment) return false
      if (filterBranch !== "all" && a.branch !== filterBranch) return false
      if (filterStatus !== "all" && a.status !== filterStatus) return false
      if (searchQuery && !a.name.includes(searchQuery) && !a.id.includes(searchQuery)) return false
      if (dateFrom && a.purchaseDate < dateFrom) return false
      if (dateTo && a.purchaseDate > dateTo) return false
      return true
    })
  }, [filterCategory, filterDepartment, filterBranch, filterStatus, searchQuery, dateFrom, dateTo])

  // Stats
  const stats = useMemo(() => {
    const totalPurchase = filtered.reduce((s, a) => s + a.purchaseValue, 0)
    const totalCurrent = filtered.reduce((s, a) => s + a.currentValue, 0)
    const totalDepreciation = filtered.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    const avgDepRate = filtered.length ? filtered.reduce((s, a) => s + a.depreciationRate, 0) / filtered.length : 0
    const depPercent = totalPurchase > 0 ? (totalDepreciation / totalPurchase) * 100 : 0
    return { totalPurchase, totalCurrent, totalDepreciation, avgDepRate, depPercent, count: filtered.length }
  }, [filtered])

  // Chart data
  const byCategoryValue = useMemo(() => {
    const map: Record<string, { purchase: number; current: number; dep: number; count: number }> = {}
    filtered.forEach(a => {
      if (!map[a.category]) map[a.category] = { purchase: 0, current: 0, dep: 0, count: 0 }
      map[a.category].purchase += a.purchaseValue
      map[a.category].current += a.currentValue
      map[a.category].dep += a.accumulatedDepreciation
      map[a.category].count++
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.current - a.current)
  }, [filtered])

  const byDeptValue = useMemo(() => {
    const map: Record<string, { count: number; current: number; purchase: number }> = {}
    filtered.forEach(a => {
      if (!map[a.department]) map[a.department] = { count: 0, current: 0, purchase: 0 }
      map[a.department].count++
      map[a.department].current += a.currentValue
      map[a.department].purchase += a.purchaseValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.current - a.current)
  }, [filtered])

  const byStatusCount = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(a => { map[a.status] = (map[a.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const byCondition = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(a => { map[a.condition] = (map[a.condition] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const depByYear = useMemo(() => {
    const map: Record<string, { purchase: number; current: number; dep: number }> = {}
    filtered.forEach(a => {
      const year = a.purchaseDate.split("-")[0]
      if (!map[year]) map[year] = { purchase: 0, current: 0, dep: 0 }
      map[year].purchase += a.purchaseValue
      map[year].current += a.currentValue
      map[year].dep += a.accumulatedDepreciation
    })
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([name, v]) => ({ name, ...v }))
  }, [filtered])

  const depRateDistribution = useMemo(() => {
    const ranges = [
      { label: "0-5%", min: 0, max: 5, count: 0 },
      { label: "5-10%", min: 5, max: 10, count: 0 },
      { label: "10-15%", min: 10, max: 15, count: 0 },
      { label: "15-20%", min: 15, max: 20, count: 0 },
      { label: "20%+", min: 20, max: 100, count: 0 },
    ]
    filtered.forEach(a => {
      const r = ranges.find(r => a.depreciationRate >= r.min && a.depreciationRate < r.max)
      if (r) r.count++
    })
    return ranges.map(r => ({ name: r.label, عدد: r.count }))
  }, [filtered])

  const topDepreciated = useMemo(() => {
    return [...filtered]
      .filter(a => a.status !== "مستبعد")
      .map(a => ({
        ...a,
        depPercent: a.purchaseValue > 0 ? (a.accumulatedDepreciation / a.purchaseValue) * 100 : 0,
        remainingLife: Math.max(0, a.usefulLife - ((new Date().getTime() - new Date(a.purchaseDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))),
      }))
      .sort((a, b) => b.depPercent - a.depPercent)
      .slice(0, 15)
  }, [filtered])

  const radarData = useMemo(() => {
    return byDeptValue.map(d => ({
      department: d.name.length > 10 ? d.name.slice(0, 9) + '…' : d.name,
      عدد: d.count,
      قيمة: Math.round(d.current / 1000),
    }))
  }, [byDeptValue])

  // Export
  const handleExportCsv = useCallback((title: string, headers: string[], rows: (string | number)[][]) => {
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `${title}_${new Date().toISOString().split("T")[0]}.csv`
    link.click()
    toast.success("تم تصدير التقرير")
  }, [])

  const exportBookValue = useCallback(() => {
    handleExportCsv("القيمة_الدفترية",
      ["رقم الأصل", "الاسم", "الفئة", "القسم", "قيمة الشراء", "القيمة الحالية", "الإهلاك المتراكم", "نسبة الإهلاك"],
      filtered.map(a => [a.id, a.name, a.category, a.department, a.purchaseValue, a.currentValue, a.accumulatedDepreciation, `${a.depreciationRate}%`])
    )
  }, [filtered, handleExportCsv])

  const exportDepreciation = useCallback(() => {
    handleExportCsv("الإهلاك",
      ["رقم الأصل", "الاسم", "طريقة الإهلاك", "نسبة الإهلاك", "العمر الإنتاجي", "الإهلاك المتراكم", "القيمة المتبقية"],
      filtered.map(a => [a.id, a.name, a.depreciationMethod, `${a.depreciationRate}%`, `${a.usefulLife} سنة`, a.accumulatedDepreciation, a.currentValue])
    )
  }, [filtered, handleExportCsv])

  const handlePrint = useCallback((title: string, contentHTML: string) => {
    const filterInfo = [
      filterCategory !== "all" ? `الفئة: ${filterCategory}` : null,
      filterDepartment !== "all" ? `القسم: ${filterDepartment}` : null,
      filterBranch !== "all" ? `الفرع: ${filterBranch}` : null,
      filterStatus !== "all" ? `الحالة: ${filterStatus}` : null,
      dateFrom ? `من: ${dateFrom}` : null,
      dateTo ? `إلى: ${dateTo}` : null,
    ].filter(Boolean).join(" | ")

    const content = `
      ${filterInfo ? `<p style="font-size:11px;color:#666;margin-bottom:10px">الفلاتر: ${filterInfo}</p>` : ''}
      <p style="font-size:12px;margin-bottom:10px">عدد الأصول: ${stats.count} | إجمالي قيمة الشراء: ${formatCurrency(stats.totalPurchase)} | القيمة الدفترية: ${formatCurrency(stats.totalCurrent)} | الإهلاك المتراكم: ${formatCurrency(stats.totalDepreciation)}</p>
      ${contentHTML}`
    const html = buildPrintHTML(title, "RPT", content)
    const win = window.open("", "_blank", "width=1100,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [stats, filterCategory, filterDepartment, filterBranch, filterStatus, dateFrom, dateTo])

  const printBookValue = useCallback(() => {
    const rows = filtered.map(a => `<tr style="font-size:11px">
      <td style="padding:4px;border:1px solid #ddd">${a.id}</td>
      <td style="padding:4px;border:1px solid #ddd">${a.name}</td>
      <td style="padding:4px;border:1px solid #ddd">${a.category}</td>
      <td style="padding:4px;border:1px solid #ddd">${formatCurrency(a.purchaseValue)}</td>
      <td style="padding:4px;border:1px solid #ddd">${formatCurrency(a.currentValue)}</td>
      <td style="padding:4px;border:1px solid #ddd">${formatCurrency(a.accumulatedDepreciation)}</td>
      <td style="padding:4px;border:1px solid #ddd">${a.depreciationRate}%</td>
    </tr>`).join("")
    handlePrint("تقرير القيمة الدفترية", `<table style="width:100%;border-collapse:collapse">
      <tr style="background:#f0f0f0;font-weight:bold;font-size:11px">
        <th style="padding:5px;border:1px solid #ddd">الرقم</th><th style="padding:5px;border:1px solid #ddd">الاسم</th>
        <th style="padding:5px;border:1px solid #ddd">الفئة</th><th style="padding:5px;border:1px solid #ddd">قيمة الشراء</th>
        <th style="padding:5px;border:1px solid #ddd">القيمة الحالية</th><th style="padding:5px;border:1px solid #ddd">الإهلاك</th>
        <th style="padding:5px;border:1px solid #ddd">النسبة</th>
      </tr>${rows}</table>`)
  }, [filtered, handlePrint])

  const buildAIContext = useCallback(() => {
    return JSON.stringify({
      totalAssets: stats.count, totalPurchase: stats.totalPurchase, totalCurrent: stats.totalCurrent,
      totalDepreciation: stats.totalDepreciation, avgDepRate: stats.avgDepRate, depPercent: stats.depPercent,
      byCategory: byCategoryValue, byDepartment: byDeptValue, byStatus: byStatusCount,
      topDepreciated: topDepreciated.slice(0, 5).map(a => ({ name: a.name, depPercent: a.depPercent.toFixed(1), remainingLife: a.remainingLife.toFixed(1) })),
      filters: { category: filterCategory, department: filterDepartment, branch: filterBranch, status: filterStatus },
    }, null, 2)
  }, [stats, byCategoryValue, byDeptValue, byStatusCount, topDepreciated, filterCategory, filterDepartment, filterBranch, filterStatus])

  const resetFilters = () => {
    setFilterCategory("all"); setFilterDepartment("all"); setFilterBranch("all")
    setFilterStatus("all"); setSearchQuery(""); setDateFrom(""); setDateTo("")
  }

  const hasFilters = filterCategory !== "all" || filterDepartment !== "all" || filterBranch !== "all" || filterStatus !== "all" || searchQuery || dateFrom || dateTo

  return (
    <Layout title="تقارير الأصول" subtitle="القيمة الدفترية – الاستخدام – نسب الإهلاك">
      <div className="space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="عدد الأصول" value={stats.count} icon={BarChart3} variant="blue" />
          <StatCard title="قيمة الشراء" value={formatCurrency(stats.totalPurchase)} icon={DollarSign} variant="green" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(stats.totalCurrent)} icon={FileText} variant="yellow" />
          <StatCard title="الإهلاك المتراكم" value={formatCurrency(stats.totalDepreciation)} icon={TrendingDown} variant="peach" />
          <StatCard title="نسبة الإهلاك" value={`${stats.depPercent.toFixed(1)}%`} icon={TrendingDown} variant="blue" />
          <StatCard title="متوسط معدل الإهلاك" value={`${stats.avgDepRate.toFixed(1)}%`} icon={PieChart} variant="green" />
        </div>

        {/* Filters */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">الفلاتر</span>
              {hasFilters && <Button variant="ghost" size="sm" className="text-xs h-6" onClick={resetFilters}>إعادة تعيين</Button>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
              <div className="relative">
                <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input className="pr-8 h-9 text-xs" placeholder="بحث..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الفئة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفئات</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="القسم" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأقسام</SelectItem>
                  {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterBranch} onValueChange={setFilterBranch}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الفرع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفروع</SelectItem>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="نشط">نشط</SelectItem>
                  <SelectItem value="صيانة">صيانة</SelectItem>
                  <SelectItem value="معطل">معطل</SelectItem>
                  <SelectItem value="مستودع">مستودع</SelectItem>
                  <SelectItem value="مستبعد">مستبعد</SelectItem>
                </SelectContent>
              </Select>
              <Input type="date" className="h-9 text-xs" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="من تاريخ" />
              <Input type="date" className="h-9 text-xs" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="إلى تاريخ" />
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex flex-wrap h-auto gap-1 p-1">
            <TabsTrigger value="book-value" className="text-xs gap-1"><DollarSign className="h-3 w-3" /> القيمة الدفترية</TabsTrigger>
            <TabsTrigger value="depreciation" className="text-xs gap-1"><TrendingDown className="h-3 w-3" /> الإهلاك</TabsTrigger>
            <TabsTrigger value="utilization" className="text-xs gap-1"><BarChart3 className="h-3 w-3" /> الاستخدام</TabsTrigger>
          </TabsList>

          {/* Book Value Tab */}
          <TabsContent value="book-value" className="space-y-6 mt-4">
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={exportBookValue}><Download className="h-4 w-4 ml-1" /> تصدير CSV</Button>
              <Button variant="outline" size="sm" onClick={printBookValue}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Cost vs NBV by category */}
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-base">التكلفة مقابل القيمة الدفترية حسب الفئة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={byCategoryValue} barSize={20}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} />
                      <YAxis fontSize={10} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
                      <Bar dataKey="purchase" name="قيمة الشراء" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="current" name="القيمة الدفترية" fill="hsl(142, 44%, 28%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* NBV distribution pie */}
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-base">توزيع القيمة الدفترية</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="100%" height={250}>
                      <RPieChart>
                        <Pie data={byCategoryValue} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="current" strokeWidth={2} stroke="hsl(var(--background))">
                          {byCategoryValue.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => [formatCurrency(v), 'القيمة الدفترية']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                      </RPieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2 min-w-[110px]">
                      {byCategoryValue.map((item, i) => (
                        <div key={item.name} className="flex items-center gap-2 text-xs">
                          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                          <span className="text-muted-foreground">{item.name}</span>
                          <span className="mr-auto font-semibold">{item.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Book value table */}
            <Card className="shadow-elegant">
              <CardHeader className="pb-2"><CardTitle className="text-base">تفاصيل القيمة الدفترية ({filtered.length})</CardTitle></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right w-[80px]">الرقم</TableHead>
                        <TableHead className="text-right">الأصل</TableHead>
                        <TableHead className="text-right">الفئة</TableHead>
                        <TableHead className="text-right">القسم</TableHead>
                        <TableHead className="text-right">قيمة الشراء</TableHead>
                        <TableHead className="text-right">القيمة الحالية</TableHead>
                        <TableHead className="text-right">الإهلاك</TableHead>
                        <TableHead className="text-right">النسبة</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.slice(0, 20).map(a => {
                        const pct = a.purchaseValue > 0 ? (a.accumulatedDepreciation / a.purchaseValue) * 100 : 0
                        return (
                          <TableRow key={a.id}>
                            <TableCell className="font-mono text-primary text-xs">{a.id}</TableCell>
                            <TableCell className="font-medium text-sm">{a.name}</TableCell>
                            <TableCell className="text-xs">{a.category}</TableCell>
                            <TableCell className="text-xs">{a.department}</TableCell>
                            <TableCell className="text-sm">{formatCurrency(a.purchaseValue)}</TableCell>
                            <TableCell className="text-sm font-medium">{formatCurrency(a.currentValue)}</TableCell>
                            <TableCell className="text-sm text-destructive">{formatCurrency(a.accumulatedDepreciation)}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5">
                                <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                                  <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: pct > 80 ? 'hsl(0, 72%, 51%)' : pct > 50 ? 'hsl(45, 85%, 55%)' : 'hsl(142, 44%, 28%)' }} />
                                </div>
                                <span className="text-[10px] text-muted-foreground">{pct.toFixed(0)}%</span>
                              </div>
                            </TableCell>
                            <TableCell><Badge className={`text-[10px] ${a.status === 'نشط' ? 'bg-success text-success-foreground' : a.status === 'معطل' ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-muted-foreground'}`}>{a.status}</Badge></TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                  {filtered.length > 20 && <p className="text-xs text-muted-foreground text-center mt-2">يتم عرض أول 20 سجل — استخدم التصدير لعرض الكل</p>}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Depreciation Tab */}
          <TabsContent value="depreciation" className="space-y-6 mt-4">
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={exportDepreciation}><Download className="h-4 w-4 ml-1" /> تصدير CSV</Button>
              <Button variant="outline" size="sm" onClick={() => handlePrint("تقرير الإهلاك", `<p style="font-size:12px">إجمالي الإهلاك المتراكم: ${formatCurrency(stats.totalDepreciation)} | نسبة الإهلاك: ${stats.depPercent.toFixed(1)}%</p>`)}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Depreciation trend by year */}
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-base">اتجاه الإهلاك حسب سنة الشراء</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={depByYear}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="name" fontSize={11} tickLine={false} />
                      <YAxis fontSize={10} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
                      <Line type="monotone" dataKey="purchase" name="قيمة الشراء" stroke="hsl(199, 89%, 48%)" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="current" name="القيمة الدفترية" stroke="hsl(142, 44%, 28%)" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="dep" name="الإهلاك المتراكم" stroke="hsl(0, 72%, 51%)" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 5" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Depreciation rate distribution */}
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-base">توزيع معدلات الإهلاك</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={depRateDistribution} barSize={30}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="name" fontSize={11} tickLine={false} />
                      <YAxis fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                      <Bar dataKey="عدد" fill="hsl(88, 50%, 53%)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Top depreciated assets */}
            <Card className="shadow-elegant">
              <CardHeader className="pb-2"><CardTitle className="text-base">الأصول الأعلى إهلاكاً</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {topDepreciated.slice(0, 10).map((a, i) => (
                    <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-lg border hover:bg-muted/30 transition-colors">
                      <span className="text-xs text-muted-foreground w-5 text-center font-bold">{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{a.name}</p>
                        <p className="text-xs text-muted-foreground">{a.category} | {a.department}</p>
                      </div>
                      <div className="w-24">
                        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(a.depPercent, 100)}%`, backgroundColor: a.depPercent > 80 ? 'hsl(0, 72%, 51%)' : a.depPercent > 50 ? 'hsl(45, 85%, 55%)' : 'hsl(142, 44%, 28%)' }} />
                        </div>
                        <p className="text-[10px] text-muted-foreground text-center mt-0.5">{a.depPercent.toFixed(0)}% مهلك</p>
                      </div>
                      <div className="text-left flex-shrink-0 min-w-[90px]">
                        <p className="text-xs font-medium">{formatCurrency(a.currentValue)}</p>
                        <p className="text-[10px] text-muted-foreground">{a.remainingLife.toFixed(1)} سنة متبقية</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Utilization Tab */}
          <TabsContent value="utilization" className="space-y-6 mt-4">
            <div className="flex gap-2 justify-end">
              <Button variant="outline" size="sm" onClick={() => handleExportCsv("الاستخدام",
                ["القسم", "عدد الأصول", "قيمة الشراء", "القيمة الحالية"],
                byDeptValue.map(d => [d.name, d.count, d.purchase, d.current])
              )}><Download className="h-4 w-4 ml-1" /> تصدير CSV</Button>
              <Button variant="outline" size="sm" onClick={() => handlePrint("تقرير الاستخدام", `<p>عدد الأقسام: ${byDeptValue.length}</p>`)}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Status distribution */}
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-base">توزيع الحالة التشغيلية</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="100%" height={250}>
                      <RPieChart>
                        <Pie data={byStatusCount} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                          {byStatusCount.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => [v, 'عدد']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                      </RPieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2 min-w-[100px]">
                      {byStatusCount.map((item, i) => (
                        <div key={item.name} className="flex items-center gap-2 text-xs">
                          <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                          <span className="text-muted-foreground">{item.name}</span>
                          <span className="mr-auto font-bold">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Condition distribution */}
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-base">الحالة الفنية للأصول</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={byCondition} barSize={24}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} />
                      <YAxis fontSize={11} tickLine={false} />
                      <Tooltip contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                      <Bar dataKey="value" name="عدد الأصول" radius={[6, 6, 0, 0]}>
                        {byCondition.map((d, i) => {
                          const color = d.name === "تالف" ? "hsl(0, 72%, 51%)" : d.name === "يحتاج صيانة" ? "hsl(45, 85%, 55%)" : "hsl(142, 44%, 28%)"
                          return <Cell key={i} fill={color} />
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Department assets */}
            <Card className="shadow-elegant">
              <CardHeader className="pb-2"><CardTitle className="text-base">الأصول حسب القسم</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={byDeptValue} layout="vertical" barSize={16}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} horizontal={false} />
                    <XAxis type="number" fontSize={10} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="name" width={110} fontSize={11} tickLine={false} />
                    <Tooltip formatter={(v: number, name: string) => [name === "current" ? formatCurrency(v) : v, name === "current" ? "القيمة الدفترية" : "العدد"]} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
                    <Bar dataKey="current" name="القيمة الدفترية" fill="hsl(142, 44%, 28%)" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Radar */}
            {radarData.length > 2 && (
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-base">مقارنة الأقسام (عدد vs قيمة)</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="department" fontSize={10} />
                      <PolarRadiusAxis fontSize={9} />
                      <Radar name="عدد الأصول" dataKey="عدد" stroke="hsl(142, 44%, 28%)" fill="hsl(142, 44%, 28%)" fillOpacity={0.3} />
                      <Radar name="القيمة (ألف)" dataKey="قيمة" stroke="hsl(199, 89%, 48%)" fill="hsl(199, 89%, 48%)" fillOpacity={0.3} />
                      <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
                      <Tooltip contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* AI Panel */}
        <PageAIAnalysisPanel
          title="تحليلات التقارير الذكية"
          actions={reportAIActions}
          buildContext={buildAIContext}
        />
      </div>
    </Layout>
  )
}
