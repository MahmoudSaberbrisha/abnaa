import { useState, useMemo, useEffect, useCallback } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Package, TrendingUp, AlertTriangle, DollarSign, BarChart3, Clock,
  ShieldCheck, Layers, ArrowDown, ArrowUp, RefreshCw, Calendar,
  Download, Warehouse, Eye, Filter, Activity, Zap, Target, Lightbulb} from "lucide-react"
import { useInventoryItems, useStockMovements, useWarehouses } from "@/hooks/useInventoryData"
import { useExpiryAlerts } from "@/hooks/useExpiryAlerts"
import { useAuditLog, type AuditLogEntry } from "@/hooks/useAuditLog"
import { InventoryAIPanel } from "@/components/inventory/InventoryAIPanel"
import { toast } from "@/components/ui/sonner"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area
} from "recharts"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const COLORS = [
  "hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--success))",
  "hsl(var(--destructive))", "hsl(var(--accent))", "hsl(var(--secondary))"
]

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }
const item = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

type TimePeriod = "7" | "30" | "90" | "365"

export default function InventoryDashboard() {
  const { items, loading: itemsLoading } = useInventoryItems()
  const { movements, loading: movLoading } = useStockMovements()
  const { warehouses } = useWarehouses()
  const { alerts: expiryAlerts, criticalCount, warningCount, expiredCount } = useExpiryAlerts(items)
  const { fetchLogs } = useAuditLog()
  const [recentLogs, setRecentLogs] = useState<AuditLogEntry[]>([])
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("30")
  const [warehouseFilter, setWarehouseFilter] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("overview")

  useEffect(() => {
    fetchLogs({ entityType: "inventory_item", limit: 20 }).then(setRecentLogs)
  }, [fetchLogs])

  // Apply filters
  const filteredItems = useMemo(() => {
    if (warehouseFilter === "all") return items
    return items.filter(i => i.warehouseId === warehouseFilter)
  }, [items, warehouseFilter])

  const filteredMovements = useMemo(() => {
    const days = parseInt(timePeriod)
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - days)
    let filtered = movements.filter(m => new Date(m.date) >= cutoff)
    if (warehouseFilter !== "all") {
      filtered = filtered.filter(m => m.fromWarehouse === warehouses.find(w => w.id === warehouseFilter)?.name || m.toWarehouse === warehouses.find(w => w.id === warehouseFilter)?.name)
    }
    return filtered
  }, [movements, timePeriod, warehouseFilter, warehouses])

  // === KPIs ===
  const totalItems = filteredItems.length
  const totalValue = useMemo(() => filteredItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0), [filteredItems])
  const lowStockItems = filteredItems.filter(i => i.currentStock <= i.reorderPoint && i.currentStock > 0)
  const outOfStock = filteredItems.filter(i => i.currentStock === 0)
  const criticalItems = filteredItems.filter(i => i.isCritical)
  const totalUnits = filteredItems.reduce((s, i) => s + i.currentStock, 0)

  // Turnover Rate
  const totalDispensed = useMemo(() =>
    filteredMovements.filter(m => m.type === "صرف").reduce((s, m) => s + m.quantity, 0), [filteredMovements])
  const totalReceived = useMemo(() =>
    filteredMovements.filter(m => m.type === "استلام").reduce((s, m) => s + m.quantity, 0), [filteredMovements])
  const avgStock = totalItems > 0 ? filteredItems.reduce((s, i) => s + i.currentStock, 0) / totalItems : 1
  const turnoverRate = avgStock > 0 ? (totalDispensed / avgStock).toFixed(1) : "0"

  // Days of Supply
  const dailyConsumption = totalDispensed / Math.max(parseInt(timePeriod), 1)
  const daysOfSupply = dailyConsumption > 0 ? Math.round(totalUnits / dailyConsumption) : 999

  // Stock Health Score (0-100)
  const healthScore = useMemo(() => {
    if (totalItems === 0) return 100
    const normal = filteredItems.filter(i => i.currentStock > i.reorderPoint).length
    return Math.round((normal / totalItems) * 100)
  }, [filteredItems, totalItems])

  // Fill Rate
  const fillRate = totalItems > 0 ? Math.round(((totalItems - outOfStock.length) / totalItems) * 100) : 100

  // Category distribution
  const categoryData = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {}
    filteredItems.forEach(i => {
      if (!map[i.category]) map[i.category] = { count: 0, value: 0 }
      map[i.category].count++
      map[i.category].value += i.currentStock * i.unitCost
    })
    return Object.entries(map).map(([name, d]) => ({ name, count: d.count, value: Math.round(d.value) }))
  }, [filteredItems])

  // Status distribution
  const statusData = useMemo(() => {
    const map: Record<string, number> = {}
    filteredItems.forEach(i => { map[i.status] = (map[i.status] || 0) + 1 })
    return Object.entries(map).map(([name, count]) => ({ name, count }))
  }, [filteredItems])

  // Movement trend
  const movementTrend = useMemo(() => {
    const days = Math.min(parseInt(timePeriod), 30)
    const result: Record<string, { in: number; out: number; transfer: number }> = {}
    const now = new Date()
    for (let d = days - 1; d >= 0; d--) {
      const date = new Date(now)
      date.setDate(date.getDate() - d)
      result[date.toISOString().split("T")[0]] = { in: 0, out: 0, transfer: 0 }
    }
    filteredMovements.forEach(m => {
      const day = m.date?.split("T")[0]
      if (result[day]) {
        if (m.type === "استلام") result[day].in += m.quantity
        else if (m.type === "صرف") result[day].out += m.quantity
        else if (m.type === "تحويل") result[day].transfer += m.quantity
      }
    })
    return Object.entries(result).map(([date, v]) => ({
      date: date.slice(5),
      استلام: v.in,
      صرف: v.out,
      تحويل: v.transfer,
    }))
  }, [filteredMovements, timePeriod])

  // Warehouse utilization
  const whUtilization = useMemo(() =>
    warehouses.map(w => ({
      name: w.name,
      نسبة: w.utilization,
      capacity: w.capacity,
      items: w.itemCount,
    })), [warehouses])

  // ABC Classification
  const abcData = useMemo(() => {
    const sorted = [...filteredItems]
      .map(i => ({ ...i, annualValue: i.currentStock * i.unitCost }))
      .sort((a, b) => b.annualValue - a.annualValue)
    const total = sorted.reduce((s, i) => s + i.annualValue, 0)
    let cumulative = 0
    return sorted.map(i => {
      cumulative += i.annualValue
      const pct = total > 0 ? (cumulative / total) * 100 : 0
      return {
        name: i.name,
        value: i.annualValue,
        class: pct <= 80 ? "A" : pct <= 95 ? "B" : "C",
      }
    })
  }, [filteredItems])

  const abcSummary = useMemo(() => {
    const a = abcData.filter(i => i.class === "A").length
    const b = abcData.filter(i => i.class === "B").length
    const c = abcData.filter(i => i.class === "C").length
    return [
      { name: "A - حرج", count: a, color: "hsl(var(--destructive))" },
      { name: "B - متوسط", count: b, color: "hsl(var(--warning))" },
      { name: "C - منخفض", count: c, color: "hsl(var(--success))" },
    ]
  }, [abcData])

  // Slow moving items
  const slowMovingItems = useMemo(() => {
    return filteredItems
      .filter(i => i.currentStock > 0 && !i.lastDispensed)
      .sort((a, b) => (b.currentStock * b.unitCost) - (a.currentStock * a.unitCost))
      .slice(0, 10)
  }, [filteredItems])

  // Export dashboard
  const exportDashboard = useCallback(() => {
    const headers = "الصنف,SKU,التصنيف,الرصيد,نقطة الطلب,الحد الأدنى,الحد الأقصى,التكلفة,القيمة,الحالة,حرج\n"
    const rows = filteredItems.map(i =>
      `${i.name},${i.sku},${i.category},${i.currentStock},${i.reorderPoint},${i.minLevel},${i.maxLevel},${i.unitCost},${i.currentStock * i.unitCost},${i.status},${i.isCritical ? "نعم" : "لا"}`
    ).join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `inventory_dashboard_${new Date().toISOString().split("T")[0]}.csv`
    link.click()
    toast.success("تم تصدير بيانات لوحة التحكم")
  }, [filteredItems])

  const loading = itemsLoading || movLoading

  const contextForAI = `بيانات المخزون: إجمالي أصناف=${totalItems}, قيمة=${(totalValue/1000).toFixed(0)}K ر.س, مخزون منخفض=${lowStockItems.length}, نفاد تام=${outOfStock.length}, معدل دوران=${turnoverRate}, أيام تغطية=${daysOfSupply}, نسبة التوفر=${fillRate}%, صحة المخزون=${healthScore}%, حرجة=${criticalItems.length}, استلام=${totalReceived}, صرف=${totalDispensed}, مستودعات=${warehouses.length}, تنبيهات صلاحية: منتهية=${expiredCount} حرجة=${criticalCount} تحذير=${warningCount}`

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل المخزون", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لحالة المخزون" },
    { id: "stock", label: "تحليل المخزون", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل مستويات المخزون والحركة" },
    { id: "forecast", label: "تنبؤات الطلب", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "تنبأ باحتياجات المخزون المستقبلية" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات لوحة المخزون`



  return (
    <Layout title="لوحة تحكم المخزون" subtitle="مؤشرات الأداء الرئيسية والتحليلات المتقدمة">
      <motion.div className="space-y-6" variants={container} initial="hidden" animate="visible">
        {/* Filters Bar */}
        <motion.div variants={item}>
          <Card className="shadow-sm">
            <CardContent className="py-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">الفلاتر:</span>
                </div>
                <Select value={timePeriod} onValueChange={v => setTimePeriod(v as TimePeriod)}>
                  <SelectTrigger className="w-[150px] h-8 text-xs">
                    <Calendar className="h-3.5 w-3.5 ml-1" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7">آخر 7 أيام</SelectItem>
                    <SelectItem value="30">آخر 30 يوم</SelectItem>
                    <SelectItem value="90">آخر 3 أشهر</SelectItem>
                    <SelectItem value="365">آخر سنة</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={warehouseFilter} onValueChange={setWarehouseFilter}>
                  <SelectTrigger className="w-[170px] h-8 text-xs">
                    <Warehouse className="h-3.5 w-3.5 ml-1" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع المستودعات</SelectItem>
                    {warehouses.map(w => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="mr-auto flex gap-2">
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={exportDashboard}>
                    <Download className="h-3.5 w-3.5" /> تصدير
                  </Button>
                  <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => window.location.reload()}>
                    <RefreshCw className="h-3.5 w-3.5" /> تحديث
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* KPI Cards - Row 1: Primary */}
        <motion.div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3" variants={item}>
          {[
            { label: "إجمالي الأصناف", value: totalItems, icon: Package, bg: "from-primary/10 to-primary/5", iconBg: "bg-primary/15", iconColor: "text-primary" },
            { label: "قيمة المخزون", value: `${(totalValue / 1000).toFixed(0)}K`, icon: DollarSign, bg: "from-success/10 to-success/5", iconBg: "bg-success/15", iconColor: "text-success" },
            { label: "مخزون منخفض", value: lowStockItems.length, icon: ArrowDown, bg: "from-warning/10 to-warning/5", iconBg: "bg-warning/15", iconColor: "text-warning" },
            { label: "نفاد تام", value: outOfStock.length, icon: AlertTriangle, bg: "from-destructive/10 to-destructive/5", iconBg: "bg-destructive/15", iconColor: "text-destructive" },
            { label: "معدل الدوران", value: turnoverRate, icon: RefreshCw, bg: "from-accent/10 to-accent/5", iconBg: "bg-accent/15", iconColor: "text-accent-foreground" },
            { label: "أيام التغطية", value: daysOfSupply > 365 ? "∞" : daysOfSupply, icon: Calendar, bg: "from-secondary/10 to-secondary/5", iconBg: "bg-secondary/15", iconColor: "text-secondary-foreground" },
            { label: "نسبة التوفر", value: `${fillRate}%`, icon: Target, bg: "from-primary/10 to-primary/5", iconBg: "bg-primary/15", iconColor: "text-primary" },
            { label: "صحة المخزون", value: `${healthScore}%`, icon: Activity, bg: healthScore >= 80 ? "from-success/10 to-success/5" : healthScore >= 50 ? "from-warning/10 to-warning/5" : "from-destructive/10 to-destructive/5", iconBg: healthScore >= 80 ? "bg-success/15" : healthScore >= 50 ? "bg-warning/15" : "bg-destructive/15", iconColor: healthScore >= 80 ? "text-success" : healthScore >= 50 ? "text-warning" : "text-destructive" },
          ].map((kpi, i) => (
            <motion.div key={i} whileHover={{ scale: 1.03, y: -2 }} transition={{ type: "spring" as const, stiffness: 300 }}>
              <Card className={`shadow-sm rounded-xl bg-gradient-to-br ${kpi.bg} border-0`}>
                <CardContent className="p-3 text-center">
                  <div className={`h-8 w-8 mx-auto mb-1.5 rounded-lg ${kpi.iconBg} flex items-center justify-center`}>
                    <kpi.icon className={`h-4 w-4 ${kpi.iconColor}`} />
                  </div>
                  <p className="text-xl font-bold">{loading ? "..." : kpi.value}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{kpi.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>

        {/* Movement Summary Bar */}
        <motion.div variants={item}>
          <Card className="shadow-sm">
            <CardContent className="py-3">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <ArrowDown className="h-4 w-4 text-success" />
                    <span className="text-sm">استلام: <strong className="text-success">{totalReceived}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ArrowUp className="h-4 w-4 text-destructive" />
                    <span className="text-sm">صرف: <strong className="text-destructive">{totalDispensed}</strong></span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-primary" />
                    <span className="text-sm">صافي: <strong className={totalReceived - totalDispensed >= 0 ? "text-success" : "text-destructive"}>{totalReceived - totalDispensed}</strong></span>
                  </div>
                </div>
                <Badge variant="outline" className="text-xs">
                  الفترة: آخر {timePeriod} يوم
                </Badge>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Alerts Banner */}
        {(criticalCount > 0 || expiredCount > 0 || lowStockItems.length > 5) && (
          <motion.div variants={item}>
            <Card className="border-destructive/30 bg-destructive/5 rounded-xl">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                  <span className="font-semibold text-destructive">تنبيهات عاجلة:</span>
                  {expiredCount > 0 && <Badge variant="destructive">{expiredCount} منتهي الصلاحية</Badge>}
                  {criticalCount > 0 && <Badge variant="outline" className="border-destructive text-destructive">{criticalCount} صلاحية خلال 30 يوم</Badge>}
                  {warningCount > 0 && <Badge variant="outline" className="border-warning text-warning">{warningCount} صلاحية خلال 60 يوم</Badge>}
                  {outOfStock.length > 0 && <Badge variant="destructive">{outOfStock.length} نفاد تام</Badge>}
                  {lowStockItems.length > 0 && <Badge variant="outline" className="border-warning text-warning">{lowStockItems.length} مخزون منخفض</Badge>}
                  <Button variant="link" size="sm" onClick={() => window.location.href = "/inventory/items"}>
                    عرض التفاصيل →
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Tabs */}
        <motion.div variants={item}>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="w-full justify-start">
              <TabsTrigger value="overview" className="gap-1"><BarChart3 className="h-3.5 w-3.5" /> نظرة عامة</TabsTrigger>
              <TabsTrigger value="analysis" className="gap-1"><Zap className="h-3.5 w-3.5" /> تحليلات متقدمة</TabsTrigger>
              <TabsTrigger value="alerts" className="gap-1"><AlertTriangle className="h-3.5 w-3.5" /> التنبيهات</TabsTrigger>
              <TabsTrigger value="audit" className="gap-1"><Clock className="h-3.5 w-3.5" /> سجل العمليات</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-primary" /> حركة المخزون
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={movementTrend}>
                        <defs>
                          <linearGradient id="gradIn" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gradOut" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend />
                        <Area type="monotone" dataKey="استلام" stroke="hsl(var(--success))" fill="url(#gradIn)" strokeWidth={2} />
                        <Area type="monotone" dataKey="صرف" stroke="hsl(var(--destructive))" fill="url(#gradOut)" strokeWidth={2} />
                        <Area type="monotone" dataKey="تحويل" stroke="hsl(var(--primary))" fill="transparent" strokeWidth={1.5} strokeDasharray="4 4" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Layers className="h-4 w-4 text-secondary-foreground" /> التوزيع حسب التصنيف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" outerRadius={90} innerRadius={45}
                          dataKey="count" label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}>
                          {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number, name: string) => [v, name === "count" ? "عدد" : "قيمة"]} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-primary" /> حالة الأصناف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={statusData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Warehouse className="h-4 w-4 text-warning" /> نسبة إشغال المستودعات
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {whUtilization.map((w, i) => (
                        <div key={i}>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="font-medium">{w.name}</span>
                            <span className="text-muted-foreground">{w.نسبة}% ({w.items} صنف)</span>
                          </div>
                          <Progress value={w.نسبة} className="h-2.5" />
                        </div>
                      ))}
                      {whUtilization.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">لا توجد مستودعات</p>}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Advanced Analysis Tab */}
            <TabsContent value="analysis" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* ABC Classification */}
                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Target className="h-4 w-4 text-primary" /> تصنيف ABC (Pareto)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={abcSummary} cx="50%" cy="50%" outerRadius={70} innerRadius={35} dataKey="count"
                          label={({ name, count }) => `${name}: ${count}`}>
                          {abcSummary.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-1.5 mt-3">
                      {abcSummary.map((s, i) => (
                        <div key={i} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full" style={{ background: s.color }} />
                            <span>{s.name}</span>
                          </div>
                          <Badge variant="outline" className="text-[10px]">{s.count} صنف</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Category Value */}
                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-success" /> قيمة المخزون حسب التصنيف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={categoryData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} />
                        <Tooltip formatter={(v: number) => [`${v.toLocaleString()} ر.س`, "القيمة"]} />
                        <Bar dataKey="value" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Slow Moving Items */}
                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Clock className="h-4 w-4 text-warning" /> أصناف راكدة (لم تُصرف)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="max-h-[320px] overflow-y-auto">
                    {slowMovingItems.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">لا توجد أصناف راكدة</p>
                    ) : (
                      <div className="space-y-2">
                        {slowMovingItems.map(si => (
                          <div key={si.id} className="flex items-center justify-between p-2 rounded-lg border bg-warning/5">
                            <div>
                              <p className="text-sm font-medium">{si.name}</p>
                              <p className="text-xs text-muted-foreground">{si.sku} · {si.category}</p>
                            </div>
                            <div className="text-left">
                              <p className="text-sm font-bold text-warning">{(si.currentStock * si.unitCost).toLocaleString()} ر.س</p>
                              <p className="text-[10px] text-muted-foreground">{si.currentStock} {si.unit}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Top 10 by Value */}
              <Card className="rounded-xl shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" /> أعلى 10 أصناف من حيث القيمة المخزنية
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">#</TableHead>
                        <TableHead className="text-right">الصنف</TableHead>
                        <TableHead className="text-right">SKU</TableHead>
                        <TableHead className="text-right">الرصيد</TableHead>
                        <TableHead className="text-right">سعر الوحدة</TableHead>
                        <TableHead className="text-right">القيمة</TableHead>
                        <TableHead className="text-right">ABC</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {abcData.slice(0, 10).map((row, i) => {
                        const orig = filteredItems.find(x => x.name === row.name)
                        return (
                          <TableRow key={i}>
                            <TableCell className="font-mono text-xs">{i + 1}</TableCell>
                            <TableCell className="font-medium text-sm">{row.name}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{orig?.sku}</TableCell>
                            <TableCell>{orig?.currentStock} {orig?.unit}</TableCell>
                            <TableCell>{orig?.unitCost?.toLocaleString()} ر.س</TableCell>
                            <TableCell className="font-bold">{row.value.toLocaleString()} ر.س</TableCell>
                            <TableCell>
                              <Badge className={row.class === "A" ? "bg-destructive/15 text-destructive" : row.class === "B" ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}>
                                {row.class}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {orig?.currentStock === 0
                                ? <Badge variant="destructive">نفاد</Badge>
                                : orig && orig.currentStock <= orig.reorderPoint
                                  ? <Badge className="bg-warning/15 text-warning">منخفض</Badge>
                                  : <Badge className="bg-success/15 text-success">متوفر</Badge>
                              }
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Alerts Tab */}
            <TabsContent value="alerts" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Low Stock */}
                <Card className="rounded-xl shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <ArrowDown className="h-4 w-4 text-warning" /> أصناف تحت نقطة الطلب ({lowStockItems.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="max-h-[400px] overflow-y-auto">
                    {lowStockItems.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">✓ جميع الأصناف فوق نقطة الطلب</p>
                    ) : (
                      <div className="space-y-2">
                        {lowStockItems.map(it => {
                          const pct = it.reorderPoint > 0 ? Math.round((it.currentStock / it.reorderPoint) * 100) : 0
                          return (
                            <div key={it.id} className="p-2.5 rounded-lg border bg-muted/20">
                              <div className="flex items-center justify-between mb-1">
                                <div>
                                  <p className="text-sm font-medium">{it.name}</p>
                                  <p className="text-xs text-muted-foreground">{it.sku} · {it.warehouse}</p>
                                </div>
                                <Badge variant={pct < 30 ? "destructive" : "outline"} className="text-xs">
                                  {it.currentStock} / {it.reorderPoint}
                                </Badge>
                              </div>
                              <Progress value={pct} className="h-1.5" />
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Out of Stock */}
                <Card className="rounded-xl shadow-sm border-destructive/20">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-destructive" /> نفاد تام ({outOfStock.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="max-h-[400px] overflow-y-auto">
                    {outOfStock.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">✓ لا توجد أصناف منفدة</p>
                    ) : (
                      <div className="space-y-2">
                        {outOfStock.map(it => (
                          <div key={it.id} className="p-2.5 rounded-lg border border-destructive/20 bg-destructive/5">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium">{it.name}</p>
                                <p className="text-xs text-muted-foreground">{it.sku} · {it.category}</p>
                              </div>
                              <div className="text-left">
                                <Badge variant="destructive" className="text-xs">نفاد</Badge>
                                {it.isCritical && <Badge className="bg-destructive/30 text-destructive text-[10px] mr-1">حرج</Badge>}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Expiry Alerts */}
                <Card className="rounded-xl shadow-sm lg:col-span-2">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-destructive" /> تنبيهات انتهاء الصلاحية ({expiryAlerts.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {expiryAlerts.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">✓ لا توجد تنبيهات صلاحية</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-right">الصنف</TableHead>
                            <TableHead className="text-right">SKU</TableHead>
                            <TableHead className="text-right">تاريخ الانتهاء</TableHead>
                            <TableHead className="text-right">الأيام المتبقية</TableHead>
                            <TableHead className="text-right">الرصيد</TableHead>
                            <TableHead className="text-right">الخطورة</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {expiryAlerts.slice(0, 15).map((alert, i) => (
                            <TableRow key={i} className={alert.severity === "critical" ? "bg-destructive/5" : alert.severity === "warning" ? "bg-warning/5" : ""}>
                              <TableCell className="font-medium text-sm">{alert.item.name}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">{alert.item.sku}</TableCell>
                              <TableCell className="text-xs">{alert.item.expiryDate}</TableCell>
                              <TableCell>
                                <Badge variant={alert.daysUntilExpiry <= 0 ? "destructive" : alert.daysUntilExpiry <= 30 ? "outline" : "secondary"}>
                                  {alert.daysUntilExpiry <= 0 ? "منتهي" : `${alert.daysUntilExpiry} يوم`}
                                </Badge>
                              </TableCell>
                              <TableCell>{alert.item.currentStock} {alert.item.unit}</TableCell>
                              <TableCell>
                                <Badge className={alert.severity === "critical" ? "bg-destructive/15 text-destructive" : alert.severity === "warning" ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground"}>
                                  {alert.severity === "critical" ? "حرج" : alert.severity === "warning" ? "تحذير" : "عادي"}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Audit Log Tab */}
            <TabsContent value="audit" className="space-y-6 mt-4">
              <Card className="rounded-xl shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-primary" /> سجل العمليات المسجلة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {recentLogs.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-8">لا توجد سجلات عمليات بعد. ستظهر هنا عند إجراء أي عملية على المخزون.</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right">التاريخ</TableHead>
                          <TableHead className="text-right">العملية</TableHead>
                          <TableHead className="text-right">النوع</TableHead>
                          <TableHead className="text-right">المعرف</TableHead>
                          <TableHead className="text-right">المنفذ</TableHead>
                          <TableHead className="text-right">ملاحظات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentLogs.map(log => (
                          <TableRow key={log.id}>
                            <TableCell className="text-xs">{new Date(log.createdAt).toLocaleString("ar-SA")}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">{log.action}</Badge>
                            </TableCell>
                            <TableCell className="text-xs">{log.entityType}</TableCell>
                            <TableCell className="font-mono text-xs text-primary">{log.entityId.slice(0, 8)}...</TableCell>
                            <TableCell className="text-xs">{log.performedBy}</TableCell>
                            <TableCell className="text-xs max-w-[200px] truncate">{log.notes || "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      
        <PageAIAnalysisPanel title="تحليلات لوحة المخزون" actions={aiActions} buildContext={buildContext} />
</motion.div>

      <InventoryAIPanel context={contextForAI} />
      </Layout>
  )
}
