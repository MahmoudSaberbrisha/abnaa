import { useMemo, useState, useCallback, useRef } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Building2, Landmark, Printer, Download, TrendingDown, DollarSign,
  Calculator, BarChart3, AlertTriangle, Filter, FileText, PieChart as PieIcon, Lightbulb, TrendingUp} from "lucide-react"
import { formatCurrency, branches, costCenters, type Asset, mapDbAssetToUi } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { StatCard } from "@/components/StatCard"
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, AreaChart, Area
} from "recharts"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const COLORS = ["hsl(142,44%,28%)", "hsl(88,50%,53%)", "hsl(45,85%,55%)", "hsl(25,85%,55%)", "hsl(200,60%,50%)", "hsl(280,50%,55%)", "hsl(350,60%,55%)"]

function calcAssetDep(a: Asset) {
  const cy = new Date().getFullYear()
  const yUsed = cy - new Date(a.purchaseDate).getFullYear()
  const remaining = Math.max(0, a.usefulLife - yUsed)
  const annual = a.usefulLife > 0 ? (a.purchaseValue - a.salvageValue) / a.usefulLife : 0
  return { yUsed, remaining, annual, nbv: a.currentValue, isFullyDep: remaining <= 0 }
}

interface GroupRow {
  key: string
  label: string
  count: number
  cost: number
  salvage: number
  accDep: number
  nbv: number
  annualDep: number
  fullyDep: number
  depPct: number
  avgAge: number
}

function buildGroup(assets: Asset[], keyFn: (a: Asset) => string, labelFn: (a: Asset) => string): GroupRow[] {
  const map: Record<string, { assets: Asset[] }> = {}
  assets.forEach(a => {
    const k = keyFn(a)
    if (!map[k]) map[k] = { assets: [] }
    map[k].assets.push(a)
  })
  return Object.entries(map).map(([key, { assets: grp }]) => {
    const cost = grp.reduce((s, a) => s + a.purchaseValue, 0)
    const salvage = grp.reduce((s, a) => s + a.salvageValue, 0)
    const accDep = grp.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    const nbv = grp.reduce((s, a) => s + a.currentValue, 0)
    const annualDep = grp.reduce((s, a) => s + calcAssetDep(a).annual, 0)
    const fullyDep = grp.filter(a => calcAssetDep(a).isFullyDep).length
    const avgAge = grp.length > 0 ? grp.reduce((s, a) => s + calcAssetDep(a).yUsed, 0) / grp.length : 0
    return {
      key,
      label: labelFn(grp[0]),
      count: grp.length,
      cost, salvage, accDep, nbv, annualDep, fullyDep,
      depPct: cost > 0 ? (accDep / cost) * 100 : 0,
      avgAge: Math.round(avgAge * 10) / 10,
    }
  }).sort((a, b) => b.cost - a.cost)
}

function exportCsv(rows: GroupRow[], title: string) {
  const BOM = "\uFEFF"
  const headers = ["المجموعة", "عدد الأصول", "تكلفة الاقتناء", "القيمة التخريدية", "مجمع الإهلاك", "القيمة الدفترية", "الإهلاك السنوي", "مكتمل الإهلاك", "نسبة الإهلاك%", "متوسط العمر"]
  const csv = [headers.join(","), ...rows.map(r =>
    [r.label, r.count, r.cost, r.salvage, r.accDep, r.nbv, Math.round(r.annualDep), r.fullyDep, r.depPct.toFixed(1), r.avgAge].join(",")
  )].join("\n")
  const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${title}_${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function handlePrint(title: string) {
  const content = document.getElementById("consolidated-report-print")
  if (!content) return
  const win = window.open("", "_blank")
  if (!win) return
  win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 24px; font-size: 11px; color: #1a1a1a; direction: rtl; }
      .header { text-align: center; margin-bottom: 16px; border-bottom: 2px solid #1B6B3A; padding-bottom: 12px; }
      .header h1 { font-size: 18px; color: #1B6B3A; margin-bottom: 4px; }
      .header p { font-size: 11px; color: #666; }
      .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 16px; }
      .stat { border: 1px solid #e0e0e0; border-radius: 6px; padding: 8px; text-align: center; }
      .stat .val { font-size: 14px; font-weight: bold; color: #1B6B3A; }
      .stat .lbl { font-size: 9px; color: #888; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
      th { background: #f0f7f0; font-weight: 600; padding: 6px 8px; border: 1px solid #d0d0d0; font-size: 10px; }
      td { padding: 5px 8px; border: 1px solid #e0e0e0; font-size: 10px; }
      tr:nth-child(even) { background: #fafafa; }
      .total-row { background: #f0f7f0 !important; font-weight: bold; }
      .footer { text-align: center; margin-top: 16px; font-size: 9px; color: #999; border-top: 1px solid #e0e0e0; padding-top: 8px; }
      @media print { body { padding: 12px; } }
    </style></head><body>
    <div class="header">
      <h1>جمعية أبناء</h1>
      <p>${title} - ${new Date().toLocaleDateString("ar-SA")}</p>
    </div>
    ${content.innerHTML}
    <div class="footer">تم التوليد بواسطة نظام إدارة الأصول - ${new Date().toLocaleString("ar-SA")}</div>
  </body></html>`)
  win.document.close()
  setTimeout(() => { win.print(); win.close() }, 400)
}

export default function ConsolidatedReportPage() {
  const [tab, setTab] = useState("branch")
  const [filterBranch, setFilterBranch] = useState("")
  const [filterCC, setFilterCC] = useState("")
  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])

  const filtered = useMemo(() => {
    let r = [...allAssets]
    if (filterBranch) r = r.filter(a => a.branch === filterBranch)
    if (filterCC) r = r.filter(a => a.costCenter === filterCC)
    return r
  }, [filterBranch, filterCC, allAssets])

  const totals = useMemo(() => {
    const cost = filtered.reduce((s, a) => s + a.purchaseValue, 0)
    const nbv = filtered.reduce((s, a) => s + a.currentValue, 0)
    const dep = filtered.reduce((s, a) => s + a.accumulatedDepreciation, 0)
    const annual = filtered.reduce((s, a) => s + calcAssetDep(a).annual, 0)
    const fullyDep = filtered.filter(a => calcAssetDep(a).isFullyDep).length
    return { count: filtered.length, cost, nbv, dep, annual, fullyDep, depPct: cost > 0 ? (dep / cost) * 100 : 0 }
  }, [filtered])

  const branchRows = useMemo(() => buildGroup(filtered, a => a.branch, a => a.branch), [filtered])
  const ccRows = useMemo(() => buildGroup(filtered, a => a.costCenter, a => {
    const cc = costCenters.find(c => c.code === a.costCenter)
    return cc ? `${cc.code} - ${cc.name}` : a.costCenter
  }), [filtered])

  const activeRows = tab === "branch" ? branchRows : ccRows
  const activeTitle = tab === "branch" ? "تقرير مجمّع حسب الفرع" : "تقرير مجمّع حسب مركز التكلفة"

  // Yearly forecast data
  const forecastData = useMemo(() => {
    const cy = new Date().getFullYear()
    const years: { year: number; dep: number; nbv: number }[] = []
    for (let y = cy; y <= cy + 5; y++) {
      let totalDep = 0, totalNbv = 0
      filtered.forEach(a => {
        const start = new Date(a.purchaseDate).getFullYear()
        const elapsed = y - start
        const annDep = a.usefulLife > 0 ? (a.purchaseValue - a.salvageValue) / a.usefulLife : 0
        const accDep = Math.min(elapsed * annDep, a.purchaseValue - a.salvageValue)
        totalDep += Math.max(0, accDep)
        totalNbv += Math.max(a.salvageValue, a.purchaseValue - Math.max(0, accDep))
      })
      years.push({ year: y, dep: Math.round(totalDep), nbv: Math.round(totalNbv) })
    }
    return years
  }, [filtered])

  const hasFilters = filterBranch || filterCC

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للأصول الثابتة مع مؤشرات الأداء" },
    { id: "valuation", label: "تقييم مالي", icon: DollarSign, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل القيم المالية والإهلاك وقدم توصيات" },
    { id: "optimization", label: "توصيات تحسين", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين إدارة الأصول" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات التقرير الموحد`



  return (
    <Layout title="التقارير المالية المجمّعة" subtitle="ملخص شامل للإهلاك والقيمة الدفترية حسب الفروع ومراكز التكلفة">
      <div className="space-y-6">

        {/* Filters */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Filter className="h-4 w-4" /> الفلاتر:
              </div>
              <Select value={filterBranch || "all"} onValueChange={v => setFilterBranch(v === "all" ? "" : v)}>
                <SelectTrigger className="w-[180px]"><Building2 className="h-4 w-4 ml-1 text-muted-foreground" /><SelectValue placeholder="الفرع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفروع</SelectItem>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCC || "all"} onValueChange={v => setFilterCC(v === "all" ? "" : v)}>
                <SelectTrigger className="w-[220px]"><Landmark className="h-4 w-4 ml-1 text-muted-foreground" /><SelectValue placeholder="مركز التكلفة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل مراكز التكلفة</SelectItem>
                  {costCenters.map(c => <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {hasFilters && (
                <Badge variant="secondary" className="cursor-pointer" onClick={() => { setFilterBranch(""); setFilterCC("") }}>مسح الفلاتر ✕</Badge>
              )}
              <div className="mr-auto flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => exportCsv(activeRows, activeTitle)}>
                  <Download className="h-4 w-4 ml-1" /> تصدير CSV
                </Button>
                <Button size="sm" variant="outline" onClick={() => handlePrint(activeTitle)}>
                  <Printer className="h-4 w-4 ml-1" /> طباعة
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
          <StatCard title="عدد الأصول" value={totals.count} icon={BarChart3} variant="blue" />
          <StatCard title="تكلفة الاقتناء" value={formatCurrency(totals.cost)} icon={DollarSign} variant="green" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(totals.nbv)} icon={Calculator} variant="primary" />
          <StatCard title="مجمع الإهلاك" value={formatCurrency(totals.dep)} icon={TrendingDown} variant="yellow" />
          <StatCard title="الإهلاك السنوي" value={formatCurrency(totals.annual)} icon={TrendingDown} variant="peach" />
          <StatCard title="مكتمل الإهلاك" value={`${totals.fullyDep} أصل`} icon={AlertTriangle} variant="warning" />
          <StatCard title="نسبة الإهلاك" value={`${totals.depPct.toFixed(1)}%`} icon={BarChart3} variant="blue" />
        </div>

        {/* Overall depreciation bar */}
        <Card className="shadow-elegant">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">نسبة الإهلاك الإجمالية للمحفظة</span>
              <span className="text-sm font-bold text-primary">{totals.depPct.toFixed(1)}%</span>
            </div>
            <Progress value={totals.depPct} className="h-3" />
            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
              <span>المستهلك: {formatCurrency(totals.dep)}</span>
              <span>المتبقي: {formatCurrency(totals.nbv)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Comparison Bar */}
          <Card className="shadow-elegant">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> مقارنة {tab === "branch" ? "الفروع" : "مراكز التكلفة"}
              </h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={activeRows} barSize={22}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                  <XAxis dataKey="label" fontSize={10} tickLine={false} axisLine={false} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid hsl(var(--border))', direction: 'rtl', fontSize: 11 }} formatter={(v: number) => formatCurrency(v)} />
                  <Legend wrapperStyle={{ direction: 'rtl', fontSize: 11 }} iconType="circle" iconSize={8} />
                  <Bar dataKey="cost" name="التكلفة" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="nbv" name="القيمة الدفترية" fill="hsl(142,44%,28%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="accDep" name="مجمع الإهلاك" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Distribution Pie */}
          <Card className="shadow-elegant">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <PieIcon className="h-4 w-4 text-primary" /> توزيع القيمة الدفترية
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={activeRows.map(r => ({ name: r.label, value: r.nbv }))} cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                    {activeRows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, direction: 'rtl', fontSize: 11 }} formatter={(v: number) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1 mt-2">
                {activeRows.map((r, i) => (
                  <div key={r.key} className="flex items-center gap-2 text-xs">
                    <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-muted-foreground flex-1 truncate">{r.label}</span>
                    <span className="font-medium">{formatCurrency(r.nbv)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Forecast Chart */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-primary" /> توقعات الإهلاك والقيمة الدفترية (5 سنوات)
            </h3>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={forecastData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                <XAxis dataKey="year" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                <Tooltip contentStyle={{ borderRadius: 12, direction: 'rtl', fontSize: 11 }} formatter={(v: number) => formatCurrency(v)} />
                <Legend wrapperStyle={{ direction: 'rtl', fontSize: 11 }} iconType="circle" />
                <Area type="monotone" dataKey="nbv" name="القيمة الدفترية" stroke="hsl(142,44%,28%)" fill="hsl(142,44%,28%)" fillOpacity={0.15} strokeWidth={2} />
                <Area type="monotone" dataKey="dep" name="مجمع الإهلاك" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive))" fillOpacity={0.1} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Tabs: Branch / Cost Center */}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-2 w-[320px]">
            <TabsTrigger value="branch" className="flex items-center gap-1"><Building2 className="h-4 w-4" /> حسب الفرع</TabsTrigger>
            <TabsTrigger value="costcenter" className="flex items-center gap-1"><Landmark className="h-4 w-4" /> حسب م. التكلفة</TabsTrigger>
          </TabsList>

          <TabsContent value="branch">
            <ReportTable rows={branchRows} totals={totals} showCode={false} />
          </TabsContent>
          <TabsContent value="costcenter">
            <ReportTable rows={ccRows} totals={totals} showCode={true} />
          </TabsContent>
        </Tabs>

        {/* Hidden print content */}
        <div id="consolidated-report-print" className="hidden">
          <PrintContent rows={activeRows} totals={totals} title={activeTitle} tab={tab} />
        </div>
      
        <PageAIAnalysisPanel title="تحليلات التقرير الموحد" actions={aiActions} buildContext={buildContext} />
</div>
      </Layout>
  )
}

function ReportTable({ rows, totals, showCode }: { rows: GroupRow[]; totals: any; showCode: boolean }) {
  return (
    <Card className="shadow-elegant overflow-hidden mt-4">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              {showCode && <TableHead className="text-right font-semibold w-[80px]">الكود</TableHead>}
              <TableHead className="text-right font-semibold">المجموعة</TableHead>
              <TableHead className="text-right font-semibold">عدد الأصول</TableHead>
              <TableHead className="text-right font-semibold">تكلفة الاقتناء</TableHead>
              <TableHead className="text-right font-semibold">القيمة التخريدية</TableHead>
              <TableHead className="text-right font-semibold">مجمع الإهلاك</TableHead>
              <TableHead className="text-right font-semibold">القيمة الدفترية</TableHead>
              <TableHead className="text-right font-semibold">الإهلاك السنوي</TableHead>
              <TableHead className="text-right font-semibold">مكتمل</TableHead>
              <TableHead className="text-right font-semibold">متوسط العمر</TableHead>
              <TableHead className="text-right font-semibold">نسبة الإهلاك</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(r => (
              <TableRow key={r.key} className="hover:bg-muted/20">
                {showCode && <TableCell className="font-mono text-primary text-xs">{r.key}</TableCell>}
                <TableCell className="font-medium">{r.label}</TableCell>
                <TableCell>{r.count}</TableCell>
                <TableCell>{formatCurrency(r.cost)}</TableCell>
                <TableCell className="text-muted-foreground">{formatCurrency(r.salvage)}</TableCell>
                <TableCell className="text-destructive">{formatCurrency(r.accDep)}</TableCell>
                <TableCell className="text-success font-medium">{formatCurrency(r.nbv)}</TableCell>
                <TableCell>{formatCurrency(Math.round(r.annualDep))}</TableCell>
                <TableCell>
                  {r.fullyDep > 0 ? <Badge variant="destructive" className="text-[10px]">{r.fullyDep}</Badge> : <span className="text-muted-foreground">0</span>}
                </TableCell>
                <TableCell>{r.avgAge} سنة</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Progress value={r.depPct} className="h-2 w-16" />
                    <span className="text-xs font-medium">{r.depPct.toFixed(0)}%</span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="bg-muted/20 font-bold border-t-2">
              {showCode && <TableCell />}
              <TableCell>الإجمالي</TableCell>
              <TableCell>{totals.count}</TableCell>
              <TableCell>{formatCurrency(totals.cost)}</TableCell>
              <TableCell className="text-muted-foreground">—</TableCell>
              <TableCell className="text-destructive">{formatCurrency(totals.dep)}</TableCell>
              <TableCell className="text-success">{formatCurrency(totals.nbv)}</TableCell>
              <TableCell>{formatCurrency(Math.round(totals.annual))}</TableCell>
              <TableCell><Badge variant="outline">{totals.fullyDep}</Badge></TableCell>
              <TableCell>—</TableCell>
              <TableCell><Badge variant="outline">{totals.depPct.toFixed(0)}%</Badge></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function PrintContent({ rows, totals, title, tab }: { rows: GroupRow[]; totals: any; title: string; tab: string }) {
  return (
    <div>
      <div className="stats">
        <div className="stat"><div className="val">{totals.count}</div><div className="lbl">عدد الأصول</div></div>
        <div className="stat"><div className="val">{formatCurrency(totals.cost)}</div><div className="lbl">تكلفة الاقتناء</div></div>
        <div className="stat"><div className="val">{formatCurrency(totals.nbv)}</div><div className="lbl">القيمة الدفترية</div></div>
        <div className="stat"><div className="val">{totals.depPct.toFixed(1)}%</div><div className="lbl">نسبة الإهلاك</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>المجموعة</th><th>عدد الأصول</th><th>تكلفة الاقتناء</th><th>مجمع الإهلاك</th>
            <th>القيمة الدفترية</th><th>الإهلاك السنوي</th><th>مكتمل</th><th>نسبة الإهلاك</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.key}>
              <td>{r.label}</td><td>{r.count}</td><td>{formatCurrency(r.cost)}</td>
              <td>{formatCurrency(r.accDep)}</td><td>{formatCurrency(r.nbv)}</td>
              <td>{formatCurrency(Math.round(r.annualDep))}</td><td>{r.fullyDep}</td><td>{r.depPct.toFixed(1)}%</td>
            </tr>
          ))}
          <tr className="total-row">
            <td>الإجمالي</td><td>{totals.count}</td><td>{formatCurrency(totals.cost)}</td>
            <td>{formatCurrency(totals.dep)}</td><td>{formatCurrency(totals.nbv)}</td>
            <td>{formatCurrency(Math.round(totals.annual))}</td><td>{totals.fullyDep}</td><td>{totals.depPct.toFixed(1)}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  )
}
