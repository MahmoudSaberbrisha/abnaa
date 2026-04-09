import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { BarChart3, Package, TrendingDown, AlertTriangle, Download, Printer, Bell, CalendarIcon, Filter, RotateCcw, Gauge, Brain, Layers, RefreshCw, Archive, TrendingUp, ChevronDown, ChevronUp } from "lucide-react"
import { getItemStatusColor, getConditionColor, formatCurrency, type InventoryItem, type StockMovement } from "@/utils/inventoryHelpers"
import { useInventoryItems, useStockMovements, useWarehouses, useStocktakings } from "@/hooks/useInventoryData"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Treemap } from "recharts"
import { motion, AnimatePresence } from "framer-motion"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--accent))", "#8b5cf6", "#06b6d4", "#f97316"]
const ABC_COLORS = { A: "hsl(var(--destructive))", B: "hsl(var(--warning))", C: "hsl(var(--success))" }
const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }
const itemVariants = { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 280, damping: 22 } } }

const periods = [
  { label: "هذا الشهر", value: "thisMonth" },
  { label: "آخر 3 أشهر", value: "last3m" },
  { label: "آخر 6 أشهر", value: "last6m" },
  { label: "السنة الحالية", value: "thisYear" },
]

const aiActions: AIQuickAction[] = [
  { id: "summary", label: "ملخص تنفيذي", icon: BarChart3, color: "text-primary", bgColor: "bg-primary/10", prompt: "أعد ملخصاً تنفيذياً شاملاً لحالة المخزون مع تحليل ABC ومعدل الدوران وأبرز المخاطر والتوصيات" },
  { id: "abc", label: "تحليل ABC", icon: Layers, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل توزيع الأصناف وفق تحليل ABC وقدم توصيات لكل فئة مع استراتيجيات إدارة المخزون المثلى" },
  { id: "optimize", label: "تحسين المخزون", icon: Gauge, color: "text-success", bgColor: "bg-success/10", prompt: "حلل مستويات المخزون وقدم توصيات لتحسين نقاط إعادة الطلب وتقليل الأصناف الراكدة ورفع معدل الدوران" },
  { id: "forecast", label: "توقعات الاستهلاك", icon: TrendingDown, color: "text-warning", bgColor: "bg-warning/10", prompt: "توقع معدلات الاستهلاك القادمة وحدد الأصناف التي قد تنفد مع جدول زمني للمشتريات المقترحة" },
]

// ABC Analysis Logic
function computeABCAnalysis(items: InventoryItem[], movements: StockMovement[]) {
  const itemsWithValue = items.map(i => ({
    ...i,
    totalValue: i.currentStock * i.unitCost,
    annualUsage: movements.filter(m => m.itemId === i.id && m.type === "صرف").reduce((s, m) => s + Math.abs(m.quantity), 0),
  })).map(i => ({
    ...i,
    annualUsageValue: i.annualUsage * i.unitCost,
  }))

  const totalUsageValue = itemsWithValue.reduce((s, i) => s + i.annualUsageValue, 0)
  const sorted = [...itemsWithValue].sort((a, b) => b.annualUsageValue - a.annualUsageValue)

  let cumPct = 0
  return sorted.map(i => {
    const pct = totalUsageValue > 0 ? (i.annualUsageValue / totalUsageValue) * 100 : 0
    cumPct += pct
    const abcClass = cumPct <= 80 ? "A" : cumPct <= 95 ? "B" : "C"
    return { ...i, pct, cumPct, abcClass }
  })
}

// Turnover calculation per item
function computeTurnover(items: InventoryItem[], movements: StockMovement[]) {
  return items.map(i => {
    const dispensed = movements.filter(m => m.itemId === i.id && m.type === "صرف").reduce((s, m) => s + Math.abs(m.quantity), 0)
    const avgStock = i.currentStock > 0 ? i.currentStock : 1
    const turnover = dispensed / avgStock
    const daysOfSupply = dispensed > 0 ? Math.round((i.currentStock / dispensed) * 365) : 999
    return { ...i, dispensed, turnover: Math.round(turnover * 100) / 100, daysOfSupply }
  })
}

export default function InventoryReports() {
  const { items: allItems } = useInventoryItems()
  const { movements: allMovements } = useStockMovements()
  const { warehouses: allWarehouses } = useWarehouses()
  const { stocktakings: allStocktakings } = useStocktakings()
  const [period, setPeriod] = useState("thisYear")
  const [filterWarehouse, setFilterWarehouse] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [abcSort, setAbcSort] = useState<"value" | "name">("value")

  const filteredItems = useMemo(() => allItems.filter(i => {
    const matchWH = filterWarehouse === "all" || i.warehouse === filterWarehouse
    const matchCat = filterCategory === "all" || i.category === filterCategory
    return matchWH && matchCat
  }), [allItems, filterWarehouse, filterCategory])

  const abcData = useMemo(() => computeABCAnalysis(filteredItems, allMovements), [filteredItems, allMovements])
  const turnoverData = useMemo(() => computeTurnover(filteredItems, allMovements), [filteredItems, allMovements])

  const totalValue = filteredItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0)
  const criticalOut = filteredItems.filter(i => i.isCritical && i.status === "نفد").length
  const obsoleteItems = filteredItems.filter(i => i.condition === "راكد" || i.condition === "تالف" || i.condition === "منتهي الصلاحية")
  const obsoleteValue = obsoleteItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0)
  const lowItems = filteredItems.filter(i => i.status === "منخفض")
  const outItems = filteredItems.filter(i => i.status === "نفد")
  const ropItems = filteredItems.filter(i => i.currentStock <= i.reorderPoint && i.reorderPoint > 0)

  const totalDispensed = allMovements.filter(m => m.type === "صرف").reduce((s, m) => s + Math.abs(m.quantity), 0)
  const avgStock = filteredItems.reduce((s, i) => s + i.currentStock, 0)
  const turnoverRate = avgStock > 0 ? (totalDispensed / avgStock * 100).toFixed(1) : "0"

  const abcClassA = abcData.filter(i => i.abcClass === "A")
  const abcClassB = abcData.filter(i => i.abcClass === "B")
  const abcClassC = abcData.filter(i => i.abcClass === "C")

  const abcSummary = [
    { name: "فئة A", count: abcClassA.length, value: abcClassA.reduce((s, i) => s + i.annualUsageValue, 0), pct: abcClassA.length > 0 ? Math.round(abcClassA[abcClassA.length - 1]?.cumPct || 0) : 0, fill: ABC_COLORS.A },
    { name: "فئة B", count: abcClassB.length, value: abcClassB.reduce((s, i) => s + i.annualUsageValue, 0), pct: 0, fill: ABC_COLORS.B },
    { name: "فئة C", count: abcClassC.length, value: abcClassC.reduce((s, i) => s + i.annualUsageValue, 0), pct: 0, fill: ABC_COLORS.C },
  ]

  const categoryData = Object.entries(
    filteredItems.reduce((acc, i) => { acc[i.category] = (acc[i.category] || 0) + i.currentStock * i.unitCost; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))

  const warehouseData = allWarehouses.map(w => {
    const whItems = allItems.filter(i => i.warehouse === w.name)
    return { name: w.name.length > 15 ? w.name.substring(0, 15) + "…" : w.name, utilization: w.utilization, items: whItems.length, value: whItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0) }
  })

  const movementData = [
    { type: "استلام", count: allMovements.filter(m => m.type === "استلام").length },
    { type: "صرف", count: allMovements.filter(m => m.type === "صرف").length },
    { type: "تحويل", count: allMovements.filter(m => m.type === "تحويل").length },
    { type: "إرجاع", count: allMovements.filter(m => m.type === "إرجاع").length },
    { type: "تسوية", count: allMovements.filter(m => m.type === "تسوية").length },
  ]

  const conditionData = [
    { name: "سليم", value: filteredItems.filter(i => i.condition === "سليم").length },
    { name: "راكد", value: filteredItems.filter(i => i.condition === "راكد").length },
    { name: "تالف", value: filteredItems.filter(i => i.condition === "تالف").length },
    { name: "منتهي", value: filteredItems.filter(i => i.condition === "منتهي الصلاحية").length },
  ]

  const statusData = [
    { name: "متوفر", value: filteredItems.filter(i => i.status === "متوفر").length },
    { name: "منخفض", value: filteredItems.filter(i => i.status === "منخفض").length },
    { name: "نفد", value: filteredItems.filter(i => i.status === "نفد").length },
    { name: "فائض", value: filteredItems.filter(i => i.status === "فائض").length },
  ]

  const totalDiscrepancies = allStocktakings.reduce((s, st) => s + st.discrepancies, 0)
  const totalAdjustments = allStocktakings.reduce((s, st) => s + Math.abs(st.adjustmentValue), 0)

  const activeFilters = [filterWarehouse, filterCategory].filter(f => f !== "all").length + (period !== "thisYear" ? 1 : 0)

  // Turnover chart data
  const turnoverChartData = turnoverData
    .filter(i => i.dispensed > 0)
    .sort((a, b) => b.turnover - a.turnover)
    .map(i => ({ name: i.name.length > 12 ? i.name.substring(0, 12) + "…" : i.name, turnover: i.turnover, days: i.daysOfSupply }))

  // ABC Pareto data for chart
  const abcParetoData = abcData.map((i, idx) => ({
    name: i.name.length > 10 ? i.name.substring(0, 10) + "…" : i.name,
    value: i.annualUsageValue,
    cumPct: Math.round(i.cumPct),
    class: i.abcClass,
  }))

  // Obsolete aging
  const obsoleteAging = obsoleteItems.map(i => {
    const lastDate = new Date(i.lastDispensed || i.lastReceived)
    const daysSince = Math.round((Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24))
    return { ...i, daysSince, agingBucket: daysSince > 365 ? "> سنة" : daysSince > 180 ? "6-12 شهر" : daysSince > 90 ? "3-6 أشهر" : "< 3 أشهر" }
  })

  const handleExport = () => {
    const bom = "\uFEFF"
    const data = `تقرير المخزون الشامل مع تحليل ABC\nالفترة,${periods.find(p => p.value === period)?.label}\nالمستودع,${filterWarehouse === "all" ? "الكل" : filterWarehouse}\n\nتحليل ABC\nالرمز,الصنف,الفئة,القيمة السنوية,النسبة التراكمية,التصنيف ABC\n${abcData.map(i => `${i.id},${i.name},${i.category},${i.annualUsageValue},${i.cumPct.toFixed(1)}%,${i.abcClass}`).join("\n")}\n\nمعدل الدوران\nالرمز,الصنف,المصروف,المخزون,معدل الدوران,أيام التغطية\n${turnoverData.map(i => `${i.id},${i.name},${i.dispensed},${i.currentStock},${i.turnover},${i.daysOfSupply}`).join("\n")}\n\nالأصناف الراكدة\nالرمز,الصنف,الكمية,القيمة,الحالة,آخر حركة\n${obsoleteItems.map(i => `${i.id},${i.name},${i.currentStock},${i.currentStock * i.unitCost},${i.condition},${i.lastDispensed}`).join("\n")}`
    const blob = new Blob([bom + data], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "inventory-abc-report.csv"; a.click()
    toast.success("تم تصدير التقرير الشامل مع تحليل ABC")
  }

  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>تقرير المخزون الشامل</title><style>
      body{font-family:'Segoe UI',Arial;padding:25px;color:#1a1a1a;font-size:11.5px}
      .header{text-align:center;margin-bottom:20px;border-bottom:3px solid #4a7c59;padding-bottom:10px}
      .header h1{color:#4a7c59;margin:0 0 4px;font-size:18px}.header p{color:#666;margin:0;font-size:11px}
      .logo{font-size:20px;font-weight:bold;color:#4a7c59;margin-bottom:3px}
      .kpi-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:14px}
      .kpi{border:1px solid #e5e7eb;border-radius:6px;padding:8px;text-align:center}
      .kpi-val{font-size:16px;font-weight:bold;color:#4a7c59}.kpi-label{font-size:9px;color:#666}
      table{width:100%;border-collapse:collapse;margin:8px 0;page-break-inside:auto}
      th,td{border:1px solid #e5e7eb;padding:4px 6px;text-align:right;font-size:10px}
      th{background:#f0f5f1;font-weight:600;color:#4a7c59}
      h3{color:#4a7c59;font-size:13px;margin:14px 0 6px;border-bottom:1px solid #e5e7eb;padding-bottom:4px}
      .abc-badge{display:inline-block;padding:1px 8px;border-radius:10px;font-weight:bold;font-size:10px;color:#fff}
      .abc-a{background:#ef4444}.abc-b{background:#f59e0b}.abc-c{background:#22c55e}
      .summary-box{background:#f8faf9;border:1px solid #d1d5db;border-radius:6px;padding:8px;margin:6px 0}
      @media print{body{padding:12px}.kpi-grid{grid-template-columns:repeat(5,1fr)}}
    </style></head><body>
      <div class="header"><div class="logo">جمعية أبناء</div><h1>تقرير المخزون الشامل مع تحليل ABC</h1>
      <p>التاريخ: ${new Date().toLocaleDateString("ar-SA")} | المستودع: ${filterWarehouse === "all" ? "الكل" : filterWarehouse} | الفئة: ${filterCategory === "all" ? "الكل" : filterCategory}</p></div>
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-val">${formatCurrency(totalValue)}</div><div class="kpi-label">قيمة المخزون</div></div>
        <div class="kpi"><div class="kpi-val">${filteredItems.length}</div><div class="kpi-label">إجمالي الأصناف</div></div>
        <div class="kpi"><div class="kpi-val">${turnoverRate}%</div><div class="kpi-label">معدل الدوران</div></div>
        <div class="kpi"><div class="kpi-val">${lowItems.length + outItems.length}</div><div class="kpi-label">منخفض/نفد</div></div>
        <div class="kpi"><div class="kpi-val">${formatCurrency(obsoleteValue)}</div><div class="kpi-label">قيمة الراكد</div></div>
      </div>
      <h3>تحليل ABC — توزيع الأصناف</h3>
      <div class="summary-box">
        <strong>فئة A:</strong> ${abcClassA.length} صنف (${abcClassA.length > 0 ? "80%" : "0%"} من القيمة) — رقابة مشددة |
        <strong>فئة B:</strong> ${abcClassB.length} صنف (15% من القيمة) — رقابة معتدلة |
        <strong>فئة C:</strong> ${abcClassC.length} صنف (5% من القيمة) — رقابة بسيطة
      </div>
      <table><tr><th>الرمز</th><th>الصنف</th><th>الفئة</th><th>القيمة السنوية</th><th>التراكمي</th><th>ABC</th></tr>
      ${abcData.map(i => `<tr><td>${i.id}</td><td>${i.name}</td><td>${i.category}</td><td>${formatCurrency(i.annualUsageValue)}</td><td>${i.cumPct.toFixed(1)}%</td><td><span class="abc-badge abc-${i.abcClass.toLowerCase()}">${i.abcClass}</span></td></tr>`).join("")}</table>
      <h3>معدل دوران المخزون</h3>
      <table><tr><th>الرمز</th><th>الصنف</th><th>المصروف</th><th>المخزون</th><th>معدل الدوران</th><th>أيام التغطية</th></tr>
      ${turnoverData.sort((a, b) => b.turnover - a.turnover).map(i => `<tr><td>${i.id}</td><td>${i.name}</td><td>${i.dispensed}</td><td>${i.currentStock}</td><td>${i.turnover}</td><td>${i.daysOfSupply > 900 ? "∞" : i.daysOfSupply + " يوم"}</td></tr>`).join("")}</table>
      ${obsoleteItems.length > 0 ? `<h3>الأصناف الراكدة والتالفة (قيمة: ${formatCurrency(obsoleteValue)})</h3>
      <table><tr><th>الرمز</th><th>الصنف</th><th>الكمية</th><th>القيمة</th><th>الحالة</th><th>آخر حركة</th></tr>
      ${obsoleteItems.map(i => `<tr><td>${i.id}</td><td>${i.name}</td><td>${i.currentStock}</td><td>${formatCurrency(i.currentStock * i.unitCost)}</td><td>${i.condition}</td><td>${i.lastDispensed}</td></tr>`).join("")}</table>` : ""}
      ${ropItems.length > 0 ? `<h3>تنبيهات نقطة إعادة الطلب (${ropItems.length} صنف)</h3>
      <table><tr><th>الرمز</th><th>الصنف</th><th>المخزون</th><th>ROP</th><th>العجز</th><th>حرج</th></tr>
      ${ropItems.map(i => `<tr><td>${i.id}</td><td>${i.name}</td><td>${i.currentStock}</td><td>${i.reorderPoint}</td><td>${Math.max(0, i.reorderPoint - i.currentStock)}</td><td>${i.isCritical ? "نعم" : "لا"}</td></tr>`).join("")}</table>` : ""}
      </body></html>`)
    w.document.close(); w.print()
  }

  const buildContext = useCallback(() => {
    const abcSummaryText = `تحليل ABC:\nفئة A: ${abcClassA.length} أصناف (${abcClassA.reduce((s, i) => s + i.annualUsageValue, 0)} ر.س)\nفئة B: ${abcClassB.length} أصناف\nفئة C: ${abcClassC.length} أصناف`
    const turnoverText = turnoverData.filter(i => i.dispensed > 0).sort((a, b) => b.turnover - a.turnover).slice(0, 5).map(i => `${i.name}: معدل ${i.turnover}, تغطية ${i.daysOfSupply} يوم`).join("\n")
    return `قيمة المخزون: ${formatCurrency(totalValue)}\nالأصناف: ${filteredItems.length}\nمنخفض: ${lowItems.length}\nنفد: ${outItems.length}\nمعدل الدوران: ${turnoverRate}%\nقيمة الراكد: ${formatCurrency(obsoleteValue)}\n${abcSummaryText}\nأعلى دوران:\n${turnoverText}`
  }, [totalValue, filteredItems, lowItems, outItems, turnoverRate, obsoleteValue, abcClassA, abcClassB, abcClassC, turnoverData])

  return (
    <Layout title="تقارير المخزون" subtitle="تحليل ABC ومعدل الدوران والأصناف الراكدة مع رسوم بيانية تفاعلية ودعم AI">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>
        {/* Filters */}
        <motion.div variants={itemVariants}>
          <Card className="border-primary/20">
            <CardContent className="pt-4 pb-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-sm font-medium text-primary">
                  <Filter className="h-4 w-4" />
                  <span>الفلاتر</span>
                  {activeFilters > 0 && <Badge className="bg-primary text-primary-foreground h-5 w-5 p-0 text-[10px] flex items-center justify-center rounded-full">{activeFilters}</Badge>}
                </div>
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger className="w-[140px] h-8 text-xs"><CalendarIcon className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                  <SelectContent>{periods.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={filterWarehouse} onValueChange={setFilterWarehouse}>
                  <SelectTrigger className="w-[160px] h-8 text-xs"><SelectValue placeholder="المستودع" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل المستودعات</SelectItem>
                    {allWarehouses.map(w => <SelectItem key={w.id} value={w.name}>{w.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue placeholder="الفئة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الفئات</SelectItem>
                    <SelectItem value="مستلزمات مكتبية">مستلزمات مكتبية</SelectItem>
                    <SelectItem value="مواد صيانة">مواد صيانة</SelectItem>
                    <SelectItem value="قطع غيار">قطع غيار</SelectItem>
                    <SelectItem value="مواد نظافة">مواد نظافة</SelectItem>
                    <SelectItem value="أثاث">أثاث</SelectItem>
                  </SelectContent>
                </Select>
                {activeFilters > 0 && <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setPeriod("thisYear"); setFilterWarehouse("all"); setFilterCategory("all") }}><RotateCcw className="h-3 w-3 ml-1" />إعادة تعيين</Button>}
                <div className="flex-1" />
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleExport}><Download className="h-3 w-3 ml-1" />تصدير CSV</Button>
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handlePrint}><Printer className="h-3 w-3 ml-1" />طباعة A4</Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* KPIs */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
          <StatCard title="قيمة المخزون" value={formatCurrency(totalValue)} icon={Package} variant="blue" />
          <StatCard title="إجمالي الأصناف" value={filteredItems.length} icon={BarChart3} variant="green" />
          <StatCard title="معدل الدوران" value={`${turnoverRate}%`} icon={RefreshCw} variant="green" />
          <StatCard title="منخفض" value={lowItems.length} icon={TrendingDown} variant="yellow" />
          <StatCard title="نفد" value={outItems.length} icon={AlertTriangle} variant="peach" />
          <StatCard title="أصناف راكدة" value={obsoleteItems.length} icon={Archive} variant="yellow" />
          <StatCard title="قيمة الراكد" value={formatCurrency(obsoleteValue)} icon={AlertTriangle} variant="peach" />
        </motion.div>

        <motion.div variants={itemVariants}>
          <Tabs defaultValue="abc">
            <TabsList className="flex-wrap">
              <TabsTrigger value="abc">تحليل ABC</TabsTrigger>
              <TabsTrigger value="turnover">معدل الدوران</TabsTrigger>
              <TabsTrigger value="obsolete">الراكد والتالف ({obsoleteItems.length})</TabsTrigger>
              <TabsTrigger value="critical">الحرجة ({ropItems.length})</TabsTrigger>
              <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
              <TabsTrigger value="stocktaking">فروقات الجرد</TabsTrigger>
              <TabsTrigger value="warehouses">المستودعات</TabsTrigger>
            </TabsList>

            {/* ABC Analysis Tab */}
            <TabsContent value="abc" className="space-y-6 mt-4">
              {/* ABC Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: "فئة A — رقابة مشددة", count: abcClassA.length, value: abcClassA.reduce((s, i) => s + i.annualUsageValue, 0), pctItems: filteredItems.length > 0 ? Math.round(abcClassA.length / filteredItems.length * 100) : 0, pctValue: 80, color: "destructive", desc: "أصناف عالية القيمة تتطلب مراقبة دقيقة ومستمرة" },
                  { label: "فئة B — رقابة معتدلة", count: abcClassB.length, value: abcClassB.reduce((s, i) => s + i.annualUsageValue, 0), pctItems: filteredItems.length > 0 ? Math.round(abcClassB.length / filteredItems.length * 100) : 0, pctValue: 15, color: "warning", desc: "أصناف متوسطة القيمة بمراجعة دورية" },
                  { label: "فئة C — رقابة بسيطة", count: abcClassC.length, value: abcClassC.reduce((s, i) => s + i.annualUsageValue, 0), pctItems: filteredItems.length > 0 ? Math.round(abcClassC.length / filteredItems.length * 100) : 0, pctValue: 5, color: "success", desc: "أصناف منخفضة القيمة بإدارة مبسطة" },
                ].map(c => (
                  <Card key={c.label} className={`border-${c.color}/30`}>
                    <CardContent className="pt-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-sm">{c.label}</h4>
                        <Badge className={`bg-${c.color}/15 text-${c.color}`}>{c.count} صنف</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{c.desc}</p>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>نسبة الأصناف</span>
                          <span className="font-bold">{c.pctItems}%</span>
                        </div>
                        <Progress value={c.pctItems} className="h-2" />
                      </div>
                      <div className="flex justify-between text-xs">
                        <span>القيمة السنوية</span>
                        <span className="font-bold">{formatCurrency(c.value)}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Pareto Chart */}
              <Card>
                <CardHeader><CardTitle className="text-base">مخطط باريتو — تحليل ABC</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={abcParetoData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                      <YAxis yAxisId="left" tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                      <YAxis yAxisId="right" orientation="left" domain={[0, 100]} tickFormatter={v => `${v}%`} />
                      <Tooltip formatter={(v: number, name: string) => name === "cumPct" ? `${v}%` : formatCurrency(v)} />
                      <Bar yAxisId="left" dataKey="value" name="القيمة السنوية" radius={[4, 4, 0, 0]}>
                        {abcParetoData.map((d, i) => <Cell key={i} fill={ABC_COLORS[d.class as keyof typeof ABC_COLORS]} />)}
                      </Bar>
                      <Line yAxisId="right" type="monotone" dataKey="cumPct" name="التراكمي %" stroke="hsl(var(--foreground))" strokeWidth={2} dot={{ r: 3 }} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* ABC Detail Table */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Layers className="h-4 w-4 text-primary" />
                    تفاصيل تصنيف ABC
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">الرمز</TableHead>
                      <TableHead className="text-right">الصنف</TableHead>
                      <TableHead className="text-right">الفئة</TableHead>
                      <TableHead className="text-right">الاستخدام السنوي</TableHead>
                      <TableHead className="text-right">تكلفة الوحدة</TableHead>
                      <TableHead className="text-right">القيمة السنوية</TableHead>
                      <TableHead className="text-right">التراكمي</TableHead>
                      <TableHead className="text-right">ABC</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {abcData.map(i => (
                        <TableRow key={i.id} className={i.abcClass === "A" ? "bg-destructive/5" : ""}>
                          <TableCell className="font-mono text-primary text-xs">{i.id}</TableCell>
                          <TableCell className="font-medium">{i.name}</TableCell>
                          <TableCell><Badge variant="outline">{i.category}</Badge></TableCell>
                          <TableCell>{i.annualUsage} {i.unit}</TableCell>
                          <TableCell>{formatCurrency(i.unitCost)}</TableCell>
                          <TableCell className="font-bold">{formatCurrency(i.annualUsageValue)}</TableCell>
                          <TableCell>{i.cumPct.toFixed(1)}%</TableCell>
                          <TableCell>
                            <Badge className={cn(
                              "font-bold",
                              i.abcClass === "A" ? "bg-destructive/15 text-destructive" :
                              i.abcClass === "B" ? "bg-warning/15 text-warning" :
                              "bg-success/15 text-success"
                            )}>{i.abcClass}</Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Turnover Tab */}
            <TabsContent value="turnover" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <StatCard title="معدل الدوران الإجمالي" value={`${turnoverRate}%`} icon={RefreshCw} variant="primary" />
                <StatCard title="إجمالي المصروف" value={`${totalDispensed} وحدة`} icon={TrendingDown} variant="success" />
                <StatCard title="متوسط أيام التغطية" value={`${turnoverData.filter(i => i.daysOfSupply < 900).length > 0 ? Math.round(turnoverData.filter(i => i.daysOfSupply < 900).reduce((s, i) => s + i.daysOfSupply, 0) / turnoverData.filter(i => i.daysOfSupply < 900).length) : "∞"} يوم`} icon={Gauge} variant="warning" />
              </div>

              <Card>
                <CardHeader><CardTitle className="text-base">معدل دوران المخزون حسب الصنف</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={turnoverChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: number, name: string) => name === "turnover" ? `${v}x` : `${v} يوم`} />
                      <Bar dataKey="turnover" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} name="معدل الدوران" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">تفاصيل معدل الدوران وأيام التغطية</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">الرمز</TableHead>
                      <TableHead className="text-right">الصنف</TableHead>
                      <TableHead className="text-right">المخزون الحالي</TableHead>
                      <TableHead className="text-right">المصروف</TableHead>
                      <TableHead className="text-right">معدل الدوران</TableHead>
                      <TableHead className="text-right">أيام التغطية</TableHead>
                      <TableHead className="text-right">التقييم</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {turnoverData.sort((a, b) => b.turnover - a.turnover).map(i => (
                        <TableRow key={i.id}>
                          <TableCell className="font-mono text-primary text-xs">{i.id}</TableCell>
                          <TableCell className="font-medium">{i.name}</TableCell>
                          <TableCell>{i.currentStock} {i.unit}</TableCell>
                          <TableCell>{i.dispensed}</TableCell>
                          <TableCell className="font-bold">{i.turnover}x</TableCell>
                          <TableCell>{i.daysOfSupply > 900 ? <span className="text-muted-foreground">∞</span> : `${i.daysOfSupply} يوم`}</TableCell>
                          <TableCell>
                            <Badge className={cn(
                              i.turnover === 0 ? "bg-destructive/15 text-destructive" :
                              i.turnover < 0.5 ? "bg-warning/15 text-warning" :
                              "bg-success/15 text-success"
                            )}>
                              {i.turnover === 0 ? "راكد" : i.turnover < 0.5 ? "بطيء" : "نشط"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Obsolete Tab */}
            <TabsContent value="obsolete" className="mt-4 space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard title="إجمالي الراكد/التالف" value={obsoleteItems.length} icon={Archive} variant="rose" />
                <StatCard title="القيمة المجمدة" value={formatCurrency(obsoleteValue)} icon={AlertTriangle} variant="peach" />
                <StatCard title="راكد" value={obsoleteItems.filter(i => i.condition === "راكد").length} icon={Layers} variant="warning" />
                <StatCard title="تالف/منتهي" value={obsoleteItems.filter(i => i.condition !== "راكد").length} icon={TrendingDown} variant="amber" />
              </div>

              {/* Aging Chart */}
              {obsoleteItems.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-base">تقادم الأصناف الراكدة</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={Object.entries(obsoleteAging.reduce((acc, i) => { acc[i.agingBucket] = (acc[i.agingBucket] || 0) + i.currentStock * i.unitCost; return acc }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }))}
                          cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value"
                          label={({ name, value }) => `${name}: ${formatCurrency(value)}`}
                        >
                          {COLORS.map((c, i) => <Cell key={i} fill={c} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardHeader><CardTitle className="text-base">تقرير الأصناف الراكدة والتالفة</CardTitle></CardHeader>
                <CardContent>
                  {obsoleteItems.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">✅ لا توجد أصناف راكدة أو تالفة</p>
                  ) : (
                    <>
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead className="text-right">الرمز</TableHead>
                          <TableHead className="text-right">الصنف</TableHead>
                          <TableHead className="text-right">الفئة</TableHead>
                          <TableHead className="text-right">الكمية</TableHead>
                          <TableHead className="text-right">القيمة</TableHead>
                          <TableHead className="text-right">الحالة</TableHead>
                          <TableHead className="text-right">آخر حركة</TableHead>
                          <TableHead className="text-right">عمر الركود</TableHead>
                          <TableHead className="text-right">الصلاحية</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {obsoleteAging.sort((a, b) => b.daysSince - a.daysSince).map(i => (
                            <TableRow key={i.id}>
                              <TableCell className="font-mono text-primary text-xs">{i.id}</TableCell>
                              <TableCell className="font-medium">{i.name}</TableCell>
                              <TableCell><Badge variant="outline">{i.category}</Badge></TableCell>
                              <TableCell>{i.currentStock} {i.unit}</TableCell>
                              <TableCell className="font-bold text-destructive">{formatCurrency(i.currentStock * i.unitCost)}</TableCell>
                              <TableCell><Badge className={getConditionColor(i.condition)}>{i.condition}</Badge></TableCell>
                              <TableCell className="text-xs">{i.lastDispensed || "—"}</TableCell>
                              <TableCell><Badge variant="outline">{i.daysSince} يوم ({i.agingBucket})</Badge></TableCell>
                              <TableCell className="text-xs">{i.expiryDate ? <span className={new Date(i.expiryDate) < new Date() ? "text-destructive font-bold" : ""}>{i.expiryDate}</span> : "—"}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      <div className="mt-4 p-3 bg-destructive/5 rounded-lg flex items-center justify-between">
                        <span className="text-sm font-medium">إجمالي القيمة المجمدة (راكد + تالف + منتهي)</span>
                        <span className="text-lg font-bold text-destructive">{formatCurrency(obsoleteValue)}</span>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Critical Tab */}
            <TabsContent value="critical" className="mt-4">
              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" />الأصناف الحرجة والمنخفضة (ROP Alert)</CardTitle></CardHeader>
                <CardContent>
                  {ropItems.length === 0 ? (
                    <p className="text-muted-foreground text-center py-8">✅ لا توجد أصناف تحت نقطة إعادة الطلب</p>
                  ) : (
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="text-right">الرمز</TableHead>
                        <TableHead className="text-right">الصنف</TableHead>
                        <TableHead className="text-right">المخزون</TableHead>
                        <TableHead className="text-right">ROP</TableHead>
                        <TableHead className="text-right">العجز</TableHead>
                        <TableHead className="text-right">التكلفة</TableHead>
                        <TableHead className="text-right">المستودع</TableHead>
                        <TableHead className="text-right">حرج</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {ropItems.sort((a, b) => (a.currentStock / a.reorderPoint) - (b.currentStock / b.reorderPoint)).map(i => {
                          const shortage = i.reorderPoint - i.currentStock
                          return (
                            <TableRow key={i.id} className={i.isCritical ? "bg-destructive/5" : ""}>
                              <TableCell className="font-mono text-primary text-xs">{i.id}</TableCell>
                              <TableCell className="font-medium">{i.name}</TableCell>
                              <TableCell className="font-bold text-destructive">{i.currentStock} {i.unit}</TableCell>
                              <TableCell>{i.reorderPoint}</TableCell>
                              <TableCell className="font-bold text-destructive">{shortage > 0 ? `-${shortage}` : "0"}</TableCell>
                              <TableCell>{formatCurrency(i.unitCost)}</TableCell>
                              <TableCell className="text-xs">{i.warehouse}</TableCell>
                              <TableCell>{i.isCritical ? <Badge className="bg-destructive/15 text-destructive">حرج</Badge> : "—"}</TableCell>
                              <TableCell><Badge className={getItemStatusColor(i.status)}>{i.status}</Badge></TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle className="text-base">قيمة المخزون حسب الفئة</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name }) => name}>
                          {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">حركات المخزون حسب النوع</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={movementData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="type" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                          {movementData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle className="text-base">توزيع حالة الأصناف</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                          {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip /><Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader><CardTitle className="text-base">الحالة المادية للأصناف</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={conditionData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                          {conditionData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip /><Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Stocktaking Tab */}
            <TabsContent value="stocktaking" className="mt-4 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <StatCard title="عمليات الجرد" value={allStocktakings.length} icon={BarChart3} variant="primary" />
                <StatCard title="إجمالي الفروقات" value={totalDiscrepancies} icon={AlertTriangle} variant="warning" />
                <StatCard title="قيمة التسويات" value={formatCurrency(totalAdjustments)} icon={TrendingDown} variant="rose" />
              </div>
              {allStocktakings.filter(s => s.items && s.items.length > 0).map(st => (
                <Card key={st.id}>
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm">{st.id} — {st.title}</h4>
                      <div className="flex gap-2"><Badge variant="outline">{st.type}</Badge><Badge className="bg-success/15 text-success">مكتمل</Badge></div>
                    </div>
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="text-right">الصنف</TableHead>
                        <TableHead className="text-right">النظامي</TableHead>
                        <TableHead className="text-right">الفعلي</TableHead>
                        <TableHead className="text-right">الفرق</TableHead>
                        <TableHead className="text-right">السبب الجذري</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {st.items!.filter(i => i.difference !== 0).map((item, i) => (
                          <TableRow key={i}>
                            <TableCell className="font-medium">{item.itemName}</TableCell>
                            <TableCell>{item.systemQty}</TableCell>
                            <TableCell className="font-bold">{item.actualQty}</TableCell>
                            <TableCell className={cn("font-bold", item.difference < 0 ? "text-destructive" : "text-success")}>{item.difference > 0 ? `+${item.difference}` : item.difference}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{item.rootCause || "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            {/* Warehouses Tab */}
            <TabsContent value="warehouses" className="mt-4 space-y-6">
              <Card>
                <CardHeader><CardTitle className="text-base">إشغال المستودعات</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={warehouseData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => `${v}%`} />
                      <Bar dataKey="utilization" radius={[0, 4, 4, 0]}>
                        {warehouseData.map((w, i) => <Cell key={i} fill={w.utilization > 85 ? "hsl(var(--destructive))" : w.utilization > 70 ? "hsl(var(--warning))" : "hsl(var(--success))"} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-base">قيمة المخزون حسب المستودع</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={warehouseData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="القيمة" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>

        <PageAIAnalysisPanel title="تحليلات المخزون الذكية" actions={aiActions} buildContext={buildContext} />
      </motion.div>
    </Layout>
  )
}
