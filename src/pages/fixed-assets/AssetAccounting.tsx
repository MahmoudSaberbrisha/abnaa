import { useMemo, useCallback, useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Calculator, TrendingDown, DollarSign, BarChart3, AlertTriangle, TrendingUp,
  Building2, Landmark, Filter
} from "lucide-react"
import { formatCurrency, branches, costCenters, mapDbAssetToUi } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { useNavigate } from "react-router-dom"
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell
} from "recharts"

const COLORS = ["hsl(142, 44%, 28%)", "hsl(88, 50%, 53%)", "hsl(45, 85%, 55%)", "hsl(25, 85%, 55%)", "hsl(200, 60%, 50%)"]

const depreciationAIActions: AIQuickAction[] = [
  { id: "analysis", label: "تحليل الإهلاك", icon: Calculator, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل بيانات الإهلاك الحالية وقدم ملخصاً تنفيذياً عن حالة الإهلاك والقيمة الدفترية والمخاطر المالية" },
  { id: "optimization", label: "تحسين طرق الإهلاك", icon: TrendingUp, color: "text-success", bgColor: "bg-success/10", prompt: "قيّم طرق الإهلاك المستخدمة واقترح تحسينات أو تغييرات لتحقيق أفضل معالجة محاسبية وفق المعايير الدولية IFRS/IAS 16" },
  { id: "impairment", label: "مخاطر اضمحلال القيمة", icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حدد الأصول المعرضة لاضمحلال القيمة (Impairment) بناءً على العمر والحالة والقيمة الدفترية وقدم توصيات وفق IAS 36" },
  { id: "forecast", label: "تنبؤات الإهلاك", icon: TrendingDown, color: "text-warning", bgColor: "bg-warning/10", prompt: "قدم تنبؤات بقيمة الإهلاك للسنوات القادمة وأثرها على القوائم المالية مع توصيات للتخطيط المالي" },
]

const quickLinks = [
  { title: "جدول الإهلاك", icon: Calculator, url: "/fixed-assets/accounting/depreciation-table", color: "bg-primary/10 text-primary" },
  { title: "الجدولة السنوية", icon: BarChart3, url: "/fixed-assets/accounting/schedule", color: "bg-success/10 text-success" },
  { title: "القيود المحاسبية", icon: DollarSign, url: "/fixed-assets/accounting/journal", color: "bg-warning/10 text-warning" },
  { title: "القيمة الدفترية", icon: TrendingUp, url: "/fixed-assets/accounting/book-value", color: "bg-blue-500/10 text-blue-600" },
  { title: "اختبار الاضمحلال", icon: AlertTriangle, url: "/fixed-assets/accounting/impairment", color: "bg-destructive/10 text-destructive" },
  { title: "طرق الإهلاك", icon: BarChart3, url: "/fixed-assets/accounting/methods", color: "bg-purple-500/10 text-purple-600" },
  { title: "تقارير مجمّعة", icon: BarChart3, url: "/fixed-assets/accounting/consolidated", color: "bg-emerald-500/10 text-emerald-600" },
]

export default function AssetAccounting() {
  const navigate = useNavigate()
  const [filterBranch, setFilterBranch] = useState("")
  const [filterCostCenter, setFilterCostCenter] = useState("")
  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])

  const filtered = useMemo(() => {
    let result = [...allAssets]
    if (filterBranch) result = result.filter(a => a.branch === filterBranch)
    if (filterCostCenter) result = result.filter(a => a.costCenter === filterCostCenter)
    return result
  }, [filterBranch, filterCostCenter, allAssets])

  const stats = useMemo(() => {
    const currentYear = new Date().getFullYear()
    const totalPurchase = filtered.reduce((s, a) => s + a.purchaseValue, 0)
    const totalCurrent = filtered.reduce((s, a) => s + a.currentValue, 0)
    const totalDepreciation = filtered.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    const totalSalvage = filtered.reduce((s, a) => s + a.salvageValue, 0)
    const fullyDepreciated = filtered.filter(a => {
      const years = currentYear - new Date(a.purchaseDate).getFullYear()
      return years >= a.usefulLife
    }).length
    const annualDep = filtered.reduce((s, a) => {
      return s + (a.usefulLife > 0 ? (a.purchaseValue - a.salvageValue) / a.usefulLife : 0)
    }, 0)
    return { totalPurchase, totalCurrent, totalDepreciation, totalSalvage, fullyDepreciated, annualDep, count: filtered.length }
  }, [filtered])

  const depPercent = stats.totalPurchase > 0 ? (stats.totalDepreciation / stats.totalPurchase) * 100 : 0

  // Branch breakdown
  const branchBreakdown = useMemo(() => {
    const map: Record<string, { count: number; cost: number; nbv: number; dep: number }> = {}
    filtered.forEach(a => {
      if (!map[a.branch]) map[a.branch] = { count: 0, cost: 0, nbv: 0, dep: 0 }
      map[a.branch].count++
      map[a.branch].cost += a.purchaseValue
      map[a.branch].nbv += a.currentValue
      map[a.branch].dep += a.accumulatedDepreciation
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v, depPct: v.cost > 0 ? (v.dep / v.cost) * 100 : 0 }))
  }, [filtered])

  // Cost center breakdown
  const costCenterBreakdown = useMemo(() => {
    const map: Record<string, { count: number; cost: number; nbv: number; dep: number; label: string }> = {}
    filtered.forEach(a => {
      const cc = costCenters.find(c => c.code === a.costCenter)
      if (!map[a.costCenter]) map[a.costCenter] = { count: 0, cost: 0, nbv: 0, dep: 0, label: cc?.name || a.costCenter }
      map[a.costCenter].count++
      map[a.costCenter].cost += a.purchaseValue
      map[a.costCenter].nbv += a.currentValue
      map[a.costCenter].dep += a.accumulatedDepreciation
    })
    return Object.entries(map).map(([code, v]) => ({ code, ...v, depPct: v.cost > 0 ? (v.dep / v.cost) * 100 : 0 }))
  }, [filtered])

  const buildDepreciationAIContext = useCallback(() => {
    const byMethod = {
      straightLine: filtered.filter(a => a.depreciationMethod === "straight-line").length,
      decliningBalance: filtered.filter(a => a.depreciationMethod === "declining-balance").length,
      unitsOfProduction: filtered.filter(a => a.depreciationMethod === "units-of-production").length,
    }
    return JSON.stringify({
      totalAssets: filtered.length,
      totalPurchaseValue: stats.totalPurchase,
      totalCurrentValue: stats.totalCurrent,
      totalDepreciation: stats.totalDepreciation,
      depreciationPercentage: depPercent.toFixed(1) + "%",
      methodDistribution: byMethod,
      fullyDepreciated: stats.fullyDepreciated,
      branchBreakdown,
      costCenterBreakdown,
    }, null, 2)
  }, [stats, depPercent, filtered, branchBreakdown, costCenterBreakdown])

  const hasFilters = filterBranch || filterCostCenter

  return (
    <Layout title="المحاسبة والإهلاكات" subtitle="حساب الإهلاك وتقارير القيمة الدفترية وفق IAS 16 / IFRS">
      <div className="space-y-6">

        {/* Filters */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Filter className="h-4 w-4" /> الفلاتر:
              </div>
              <Select value={filterBranch || "all"} onValueChange={v => setFilterBranch(v === "all" ? "" : v)}>
                <SelectTrigger className="w-[180px]">
                  <Building2 className="h-4 w-4 ml-1 text-muted-foreground" />
                  <SelectValue placeholder="الفرع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفروع</SelectItem>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCostCenter || "all"} onValueChange={v => setFilterCostCenter(v === "all" ? "" : v)}>
                <SelectTrigger className="w-[220px]">
                  <Landmark className="h-4 w-4 ml-1 text-muted-foreground" />
                  <SelectValue placeholder="مركز التكلفة" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل مراكز التكلفة</SelectItem>
                  {costCenters.map(c => <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {hasFilters && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => { setFilterBranch(""); setFilterCostCenter("") }}>
                  مسح الفلاتر ✕
                </Badge>
              )}
              {hasFilters && (
                <Badge variant="outline" className="mr-auto">
                  {filtered.length} أصل من أصل {allAssets.length}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
          <StatCard title="عدد الأصول" value={stats.count} icon={BarChart3} variant="blue" />
          <StatCard title="إجمالي قيمة الشراء" value={formatCurrency(stats.totalPurchase)} icon={DollarSign} variant="green" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(stats.totalCurrent)} icon={Calculator} variant="primary" />
          <StatCard title="مجمع الإهلاك" value={formatCurrency(stats.totalDepreciation)} icon={TrendingDown} variant="yellow" />
          <StatCard title="الإهلاك السنوي" value={formatCurrency(stats.annualDep)} icon={TrendingDown} variant="peach" />
          <StatCard title="القيمة التخريدية" value={formatCurrency(stats.totalSalvage)} icon={BarChart3} variant="blue" />
          <StatCard title="مكتمل الإهلاك" value={`${stats.fullyDepreciated} أصل`} icon={AlertTriangle} variant="warning" />
        </div>

        {/* نسبة الإهلاك */}
        <Card className="shadow-elegant">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">نسبة الإهلاك الإجمالية</span>
              <span className="text-sm font-bold text-primary">{depPercent.toFixed(1)}%</span>
            </div>
            <Progress value={depPercent} className="h-3" />
            <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
              <span>القيمة المستهلكة: {formatCurrency(stats.totalDepreciation)}</span>
              <span>القيمة المتبقية: {formatCurrency(stats.totalCurrent)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Branch & Cost Center Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Branch Chart */}
          <Card className="shadow-elegant">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-primary" /> توزيع القيمة الدفترية حسب الفرع
              </h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={branchBreakdown} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                  <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid hsl(var(--border))', direction: 'rtl', fontSize: 11 }} formatter={(v: number) => formatCurrency(v)} />
                  <Legend wrapperStyle={{ direction: 'rtl', fontSize: 11 }} iconType="circle" iconSize={8} />
                  <Bar dataKey="cost" name="تكلفة الاقتناء" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="nbv" name="القيمة الدفترية" fill="hsl(142, 44%, 28%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="dep" name="مجمع الإهلاك" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Cost Center Pie */}
          <Card className="shadow-elegant">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <Landmark className="h-4 w-4 text-primary" /> القيمة الدفترية حسب مركز التكلفة
              </h3>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={costCenterBreakdown.map(c => ({ name: c.label, value: c.nbv }))} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                    {costCenterBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, direction: 'rtl', fontSize: 11 }} formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {costCenterBreakdown.map((c, i) => (
                  <div key={c.code} className="flex items-center gap-2 text-xs">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-muted-foreground flex-1 truncate">{c.label}</span>
                    <span className="font-medium">{formatCurrency(c.nbv)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Branch Summary Table */}
        <Card className="shadow-elegant overflow-hidden">
          <div className="flex items-center gap-2 p-4 border-b border-border/30 bg-muted/20">
            <Building2 className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold">ملخص الإهلاك حسب الفرع</h3>
          </div>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right font-semibold">الفرع</TableHead>
                  <TableHead className="text-right font-semibold">عدد الأصول</TableHead>
                  <TableHead className="text-right font-semibold">تكلفة الاقتناء</TableHead>
                  <TableHead className="text-right font-semibold">مجمع الإهلاك</TableHead>
                  <TableHead className="text-right font-semibold">القيمة الدفترية</TableHead>
                  <TableHead className="text-right font-semibold">نسبة الإهلاك</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {branchBreakdown.map(b => (
                  <TableRow key={b.name} className="hover:bg-muted/20">
                    <TableCell className="font-medium">{b.name}</TableCell>
                    <TableCell>{b.count}</TableCell>
                    <TableCell>{formatCurrency(b.cost)}</TableCell>
                    <TableCell className="text-destructive">{formatCurrency(b.dep)}</TableCell>
                    <TableCell className="text-success font-medium">{formatCurrency(b.nbv)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={b.depPct} className="h-2 w-16" />
                        <span className="text-xs">{b.depPct.toFixed(0)}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-bold border-t-2">
                  <TableCell>الإجمالي</TableCell>
                  <TableCell>{stats.count}</TableCell>
                  <TableCell>{formatCurrency(stats.totalPurchase)}</TableCell>
                  <TableCell className="text-destructive">{formatCurrency(stats.totalDepreciation)}</TableCell>
                  <TableCell className="text-success">{formatCurrency(stats.totalCurrent)}</TableCell>
                  <TableCell><Badge variant="outline">{depPercent.toFixed(0)}%</Badge></TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Cost Center Summary Table */}
        <Card className="shadow-elegant overflow-hidden">
          <div className="flex items-center gap-2 p-4 border-b border-border/30 bg-muted/20">
            <Landmark className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold">ملخص الإهلاك حسب مركز التكلفة</h3>
          </div>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right font-semibold">الكود</TableHead>
                  <TableHead className="text-right font-semibold">مركز التكلفة</TableHead>
                  <TableHead className="text-right font-semibold">عدد الأصول</TableHead>
                  <TableHead className="text-right font-semibold">تكلفة الاقتناء</TableHead>
                  <TableHead className="text-right font-semibold">مجمع الإهلاك</TableHead>
                  <TableHead className="text-right font-semibold">القيمة الدفترية</TableHead>
                  <TableHead className="text-right font-semibold">نسبة الإهلاك</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {costCenterBreakdown.map(c => (
                  <TableRow key={c.code} className="hover:bg-muted/20">
                    <TableCell className="font-mono text-primary text-xs">{c.code}</TableCell>
                    <TableCell className="font-medium">{c.label}</TableCell>
                    <TableCell>{c.count}</TableCell>
                    <TableCell>{formatCurrency(c.cost)}</TableCell>
                    <TableCell className="text-destructive">{formatCurrency(c.dep)}</TableCell>
                    <TableCell className="text-success font-medium">{formatCurrency(c.nbv)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={c.depPct} className="h-2 w-16" />
                        <span className="text-xs">{c.depPct.toFixed(0)}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
          {quickLinks.map(link => (
            <Card
              key={link.url}
              className="shadow-elegant cursor-pointer hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5"
              onClick={() => navigate(link.url)}
            >
              <CardContent className="p-4 flex flex-col items-center gap-3 text-center">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${link.color}`}>
                  <link.icon className="h-6 w-6" />
                </div>
                <span className="text-sm font-medium">{link.title}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        <PageAIAnalysisPanel
          title="تحليلات الإهلاك الذكية"
          actions={depreciationAIActions}
          buildContext={buildDepreciationAIContext}
        />
      </div>
    </Layout>
  )
}
