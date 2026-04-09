import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Download, FileText, AlertTriangle, Building2, Landmark } from "lucide-react"
import { Asset, formatCurrency, branches, costCenters } from "@/utils/assetHelpers"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart as RPieChart, Pie, Cell
} from "recharts"

const COLORS = ["hsl(142, 44%, 28%)", "hsl(88, 50%, 53%)", "hsl(45, 85%, 55%)", "hsl(33, 80%, 50%)", "hsl(142, 35%, 45%)", "hsl(200, 60%, 50%)"]

interface Props { assets: Asset[] }

export function BookValueReport({ assets }: Props) {
  const currentYear = new Date().getFullYear()
  const [filterBranch, setFilterBranch] = useState("all")
  const [filterCostCenter, setFilterCostCenter] = useState("all")
  const [viewMode, setViewMode] = useState<"category" | "branch" | "costCenter">("category")

  const filtered = useMemo(() => {
    let result = [...assets]
    if (filterBranch !== "all") result = result.filter(a => a.branch === filterBranch)
    if (filterCostCenter !== "all") result = result.filter(a => a.costCenter === filterCostCenter)
    return result
  }, [assets, filterBranch, filterCostCenter])

  const reportData = useMemo(() => {
    const map: Record<string, { count: number; cost: number; accDep: number; nbv: number; salvage: number }> = {}
    filtered.forEach(a => {
      const key = viewMode === "category" ? a.category : viewMode === "branch" ? a.branch : `${a.costCenter} - ${costCenters.find(c => c.code === a.costCenter)?.name || a.costCenter}`
      if (!map[key]) map[key] = { count: 0, cost: 0, accDep: 0, nbv: 0, salvage: 0 }
      map[key].count++
      map[key].cost += a.purchaseValue
      map[key].accDep += a.accumulatedDepreciation
      map[key].nbv += a.currentValue
      map[key].salvage += a.salvageValue
    })
    return Object.entries(map).map(([label, v]) => ({
      label, ...v,
      depPercent: v.cost > 0 ? (v.accDep / v.cost) * 100 : 0,
    }))
  }, [filtered, viewMode])

  const totals = useMemo(() => ({
    count: filtered.length,
    cost: filtered.reduce((s, a) => s + a.purchaseValue, 0),
    accDep: filtered.reduce((s, a) => s + a.accumulatedDepreciation, 0),
    nbv: filtered.reduce((s, a) => s + a.currentValue, 0),
    salvage: filtered.reduce((s, a) => s + a.salvageValue, 0),
  }), [filtered])

  const fullyDepreciated = filtered.filter(a => {
    const years = currentYear - new Date(a.purchaseDate).getFullYear()
    return years >= a.usefulLife
  })

  const nearExpiry = filtered.filter(a => {
    const years = currentYear - new Date(a.purchaseDate).getFullYear()
    const remaining = a.usefulLife - years
    return remaining > 0 && remaining <= 1
  })

  const pieData = reportData.map(r => ({ name: r.label, value: r.nbv }))

  const viewModeLabel = viewMode === "category" ? "التصنيف" : viewMode === "branch" ? "الفرع" : "مركز التكلفة"

  const handleExport = () => {
    const BOM = "\uFEFF"
    const headers = [viewModeLabel, "العدد", "تكلفة الاقتناء", "مجمع الإهلاك", "القيمة الدفترية", "القيمة المتبقية", "نسبة الإهلاك %"]
    const rows = reportData.map(r => [r.label, String(r.count), String(r.cost), String(r.accDep), String(r.nbv), String(r.salvage), r.depPercent.toFixed(1)])
    rows.push(["الإجمالي", String(totals.count), String(totals.cost), String(totals.accDep), String(totals.nbv), String(totals.salvage), (totals.cost > 0 ? (totals.accDep / totals.cost * 100) : 0).toFixed(1)])
    const csv = BOM + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `book_value_report_${currentYear}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-4">
      {/* Alerts */}
      {(fullyDepreciated.length > 0 || nearExpiry.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fullyDepreciated.length > 0 && (
            <Card className="border-destructive/30 bg-destructive/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="text-sm font-medium text-destructive">{fullyDepreciated.length} أصل مكتمل الإهلاك</p>
                  <p className="text-xs text-muted-foreground">تحتاج مراجعة لإعادة تقييم أو استبعاد</p>
                </div>
              </CardContent>
            </Card>
          )}
          {nearExpiry.length > 0 && (
            <Card className="border-warning/30 bg-warning/5">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                </div>
                <div>
                  <p className="text-sm font-medium text-warning">{nearExpiry.length} أصل يقترب من نهاية العمر الإنتاجي</p>
                  <p className="text-xs text-muted-foreground">متبقي أقل من سنة واحدة</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Filters */}
      <Card className="shadow-elegant">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Select value={viewMode} onValueChange={(v: "category" | "branch" | "costCenter") => setViewMode(v)}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="عرض حسب" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="category">حسب التصنيف</SelectItem>
                <SelectItem value="branch">حسب الفرع</SelectItem>
                <SelectItem value="costCenter">حسب مركز التكلفة</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterBranch} onValueChange={setFilterBranch}>
              <SelectTrigger className="w-[160px]">
                <Building2 className="h-3.5 w-3.5 ml-1 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الفروع</SelectItem>
                {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterCostCenter} onValueChange={setFilterCostCenter}>
              <SelectTrigger className="w-[200px]">
                <Landmark className="h-3.5 w-3.5 ml-1 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المراكز</SelectItem>
                {costCenters.map(c => <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {(filterBranch !== "all" || filterCostCenter !== "all") && (
              <Badge variant="secondary" className="cursor-pointer" onClick={() => { setFilterBranch("all"); setFilterCostCenter("all") }}>
                مسح الفلاتر ✕
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Table */}
        <Card className="lg:col-span-2 shadow-elegant overflow-hidden">
          <CardHeader className="border-b border-border/30 bg-muted/20">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                تقرير القيمة الدفترية — {viewModeLabel} — {currentYear}
              </CardTitle>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-4 w-4 ml-1" /> تصدير
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right font-semibold">{viewModeLabel}</TableHead>
                  <TableHead className="text-right font-semibold">العدد</TableHead>
                  <TableHead className="text-right font-semibold">تكلفة الاقتناء</TableHead>
                  <TableHead className="text-right font-semibold">مجمع الإهلاك</TableHead>
                  <TableHead className="text-right font-semibold">القيمة الدفترية</TableHead>
                  <TableHead className="text-right font-semibold">نسبة الإهلاك</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reportData.map((r, i) => (
                  <TableRow key={r.label}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        {r.label}
                      </div>
                    </TableCell>
                    <TableCell>{r.count}</TableCell>
                    <TableCell>{formatCurrency(r.cost)}</TableCell>
                    <TableCell className="text-destructive">{formatCurrency(r.accDep)}</TableCell>
                    <TableCell className="font-medium text-success">{formatCurrency(r.nbv)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={r.depPercent} className="h-2 w-16" />
                        <span className="text-xs">{r.depPercent.toFixed(0)}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                <TableRow className="bg-muted/20 font-bold border-t-2">
                  <TableCell>الإجمالي</TableCell>
                  <TableCell>{totals.count}</TableCell>
                  <TableCell>{formatCurrency(totals.cost)}</TableCell>
                  <TableCell className="text-destructive">{formatCurrency(totals.accDep)}</TableCell>
                  <TableCell className="text-success">{formatCurrency(totals.nbv)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{totals.cost > 0 ? (totals.accDep / totals.cost * 100).toFixed(0) : 0}%</Badge>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pie */}
        <Card className="shadow-elegant overflow-hidden">
          <CardHeader className="border-b border-border/30 bg-muted/20">
            <CardTitle className="text-base">توزيع القيمة الدفترية</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <ResponsiveContainer width="100%" height={240}>
              <RPieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', direction: 'rtl' }} />
              </RPieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-2">
              {pieData.map((item, i) => (
                <div key={item.name} className="flex items-center gap-2 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-muted-foreground flex-1 truncate">{item.name}</span>
                  <span className="font-semibold">{formatCurrency(item.value)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Comparison Chart */}
      <Card className="shadow-elegant overflow-hidden">
        <CardHeader className="border-b border-border/30 bg-muted/20">
          <CardTitle className="text-base">مقارنة تكلفة الاقتناء والقيمة الدفترية حسب {viewModeLabel}</CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={reportData.map(r => ({ name: r.label, cost: r.cost, nbv: r.nbv, accDep: r.accDep }))} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
              <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} />
              <YAxis fontSize={12} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: '12px', border: '1px solid hsl(var(--border))', direction: 'rtl' }} />
              <Legend wrapperStyle={{ direction: 'rtl', paddingTop: '12px' }} iconType="circle" iconSize={10} />
              <Bar dataKey="cost" name="تكلفة الاقتناء" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              <Bar dataKey="nbv" name="القيمة الدفترية" fill="hsl(142, 44%, 28%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="accDep" name="مجمع الإهلاك" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
