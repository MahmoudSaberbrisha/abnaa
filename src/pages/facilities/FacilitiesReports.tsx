import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  BarChart3, TrendingUp, TrendingDown, Minus, FileText, Download, Filter,
  Calendar, Building2, Wrench, Shield, AlertTriangle, CheckCircle2, Clock,
  Zap, Droplets, ThermometerSun, Activity, Target, PieChart, LayoutDashboard
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import {
  formatCurrencySAR, formatDate,
  type WorkOrder, type Ticket, type PMPlan, type KPI
} from "@/utils/facilitiesHelpers"
import {
  useFacilities, useFacilityTickets, useFacilityWorkOrders, usePreventiveMaintenance
} from "@/hooks/useFacilitiesData"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart as RechartsPie, Pie, Cell, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, AreaChart, Area, ComposedChart
} from "recharts"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// ───────── Colors ─────────
const COLORS = [
  "hsl(152, 57%, 35%)", // أخضر داكن
  "hsl(88, 50%, 53%)",  // أخضر فاتح
  "hsl(33, 90%, 58%)",  // ذهبي
  "hsl(15, 80%, 55%)",  // برتقالي
  "hsl(210, 60%, 50%)", // أزرق
  "hsl(280, 50%, 55%)", // بنفسجي
  "hsl(0, 65%, 55%)",   // أحمر
  "hsl(45, 85%, 55%)",  // أصفر
]

export default function FacilitiesReports() {
  const facilitiesQuery = useFacilities()
  const ticketsQuery = useFacilityTickets()
  const workOrdersQuery = useFacilityWorkOrders()
  const pmQuery = usePreventiveMaintenance()

  const allFacilities = facilitiesQuery.data || []
  const allTickets = ticketsQuery.data || []
  const allWorkOrders = workOrdersQuery.data || []
  const allPMPlans = pmQuery.data || []

  // ───────── Filters ─────────
  const [selectedFacility, setSelectedFacility] = useState("الكل")
  const [selectedPeriod, setSelectedPeriod] = useState("6months")
  const [selectedCategory, setSelectedCategory] = useState("الكل")
  const [activeTab, setActiveTab] = useState("overview")

  const facilityNames = ["الكل", ...allFacilities.map((f: any) => f.name)]
  const categories = ["الكل", "كهرباء", "تكييف", "سباكة", "نجارة", "مصاعد", "إنذار حريق", "شبكات", "عام"]

  // ───────── Filtered Data ─────────
  const filteredTickets = useMemo(() => allTickets.filter((t: any) =>
    (selectedFacility === "الكل" || t.facility === selectedFacility) &&
    (selectedCategory === "الكل" || t.category === selectedCategory)
  ), [selectedFacility, selectedCategory, allTickets])

  const filteredWOs = useMemo(() => allWorkOrders.filter((w: any) =>
    (selectedFacility === "الكل" || w.facility === selectedFacility) &&
    (selectedCategory === "الكل" || w.category === selectedCategory)
  ), [selectedFacility, selectedCategory, allWorkOrders])

  const filteredPMs = useMemo(() => allPMPlans.filter((p: any) =>
    (selectedFacility === "الكل" || p.facility === selectedFacility)
  ), [selectedFacility, allPMPlans])

  // ───────── Computed Stats ─────────
  const stats = useMemo(() => {
    const openTickets = filteredTickets.filter((t: any) => t.status !== "مغلق").length
    const closedTickets = filteredTickets.filter((t: any) => t.status === "مغلق").length
    const totalCost = filteredWOs.reduce((s: number, w: any) => s + (w.actual_cost || w.actualCost || 0), 0)
    const estimatedCost = filteredWOs.reduce((s: number, w: any) => s + (w.estimated_cost || w.estimatedCost || 0), 0)
    const closedWOs = filteredWOs.filter((w: any) => w.status === "مغلق").length
    const avgCompliance = filteredPMs.length > 0
      ? Math.round(filteredPMs.reduce((s: number, p: any) => s + (p.compliance || 0), 0) / filteredPMs.length)
      : 0
    const repeatFailures = filteredWOs.filter((w: any) => w.is_repeat_failure || w.isRepeatFailure).length
    const p1Count = filteredTickets.filter((t: any) => t.priority === "P1").length
    const overduePMs = filteredPMs.filter((p: any) => p.status === "متأخر").length

    return { openTickets, closedTickets, totalCost, estimatedCost, closedWOs, avgCompliance, repeatFailures, p1Count, overduePMs }
  }, [filteredTickets, filteredWOs, filteredPMs])

  // ───────── Chart Data ─────────
  const monthlyData = [
    { month: "سبتمبر", tickets: 15, wos: 12, cost: 8500, pm: 8 },
    { month: "أكتوبر", tickets: 18, wos: 16, cost: 12000, pm: 10 },
    { month: "نوفمبر", tickets: 12, wos: 10, cost: 6500, pm: 7 },
    { month: "ديسمبر", tickets: 20, wos: 18, cost: 15000, pm: 12 },
    { month: "يناير", tickets: 14, wos: 11, cost: 9200, pm: 9 },
    { month: "فبراير", tickets: 8, wos: 6, cost: 4930, pm: 6 },
  ]

  const slaData = [
    { month: "سبتمبر", sla: 88, pm: 82, satisfaction: 75 },
    { month: "أكتوبر", sla: 85, pm: 84, satisfaction: 78 },
    { month: "نوفمبر", sla: 90, pm: 88, satisfaction: 82 },
    { month: "ديسمبر", sla: 82, pm: 85, satisfaction: 76 },
    { month: "يناير", sla: 89, pm: 90, satisfaction: 85 },
    { month: "فبراير", sla: 91, pm: 87, satisfaction: 88 },
  ]

  const categoryDistribution = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredTickets.forEach((t: any) => { counts[t.category] = (counts[t.category] || 0) + 1 })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredTickets])

  const priorityDistribution = useMemo(() => {
    const map = { P1: 0, P2: 0, P3: 0 }
    filteredTickets.forEach((t: any) => { map[t.priority] = (map[t.priority] || 0) + 1 })
    return [
      { name: "عاجل (P1)", value: map.P1 },
      { name: "متوسط (P2)", value: map.P2 },
      { name: "عادي (P3)", value: map.P3 },
    ]
  }, [filteredTickets])

  const facilityComparison = useMemo(() =>
    allFacilities.map((f: any) => ({
      name: (f.name || "").replace("المبنى ", "").replace("مبنى ", ""),
      tickets: allTickets.filter((t: any) => t.facility === f.name).length,
      wos: allWorkOrders.filter((w: any) => w.facility === f.name).length,
      cost: allWorkOrders.filter((w: any) => w.facility === f.name).reduce((s: number, w: any) => s + (w.actual_cost || 0), 0),
      occupancy: f.occupancy_rate || 0,
    }))
  , [allFacilities, allTickets, allWorkOrders])

  const costBreakdown = useMemo(() => {
    const map: Record<string, number> = {}
    filteredWOs.forEach((w: any) => { map[w.category] = (map[w.category] || 0) + (w.actual_cost || 0) })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [filteredWOs])

  const dynamicKPIs = useMemo(() => {
    const totalTickets = allTickets.length
    const closedTickets = allTickets.filter((t: any) => t.status === "مغلق").length
    const slaRate = totalTickets > 0 ? Math.round((closedTickets / totalTickets) * 100) : 0
    const pmCompliance = allPMPlans.length > 0 ? Math.round(allPMPlans.reduce((s: number, p: any) => s + (p.compliance || 0), 0) / allPMPlans.length) : 0
    return [
      { label: "SLA الالتزام", value: slaRate, target: 95, unit: "%", trend: "up" as const, trendValue: "" },
      { label: "الصيانة الوقائية", value: pmCompliance, target: 90, unit: "%", trend: "stable" as const, trendValue: "" },
      { label: "البلاغات المفتوحة", value: allTickets.filter((t: any) => t.status !== "مغلق").length, target: 5, unit: "بلاغ", trend: "down" as const, trendValue: "" },
      { label: "أوامر العمل المغلقة", value: allWorkOrders.filter((w: any) => w.status === "مغلق").length, target: allWorkOrders.length, unit: "أمر", trend: "up" as const, trendValue: "" },
    ]
  }, [allTickets, allWorkOrders, allPMPlans])

  const radarData = dynamicKPIs.map(k => ({
    subject: k.label,
    actual: k.value,
    target: k.target,
  }))

  const woStatusDistribution = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredWOs.forEach((w: any) => { counts[w.status] = (counts[w.status] || 0) + 1 })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredWOs])

  const trendIcon = (trend: string) => {
    if (trend === "up") return <TrendingUp className="h-3.5 w-3.5 text-primary" />
    if (trend === "down") return <TrendingDown className="h-3.5 w-3.5 text-destructive" />
    return <Minus className="h-3.5 w-3.5 text-muted-foreground" />
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تقارير المرافق`



  return (
    <Layout title="تقارير المرافق والصيانة" subtitle="تقارير الأداء والتحليلات الشهرية وفق أفضل الممارسات">
      <div className="space-y-5">
        {/* ═══════ شريط الفلاتر ═══════ */}
        <Card>
          <CardContent className="p-3">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex flex-wrap gap-2 items-center">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={selectedFacility} onValueChange={setSelectedFacility}>
                  <SelectTrigger className="w-44 text-xs h-9"><Building2 className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {facilityNames.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-32 text-xs h-9"><Wrench className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                  <SelectTrigger className="w-32 text-xs h-9"><Calendar className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3months">3 أشهر</SelectItem>
                    <SelectItem value="6months">6 أشهر</SelectItem>
                    <SelectItem value="12months">12 شهر</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="outline" size="sm" onClick={() => toast.info("تصدير التقرير قيد التطوير")}>
                <Download className="h-4 w-4 ml-1" /> تصدير PDF
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ═══════ الإحصائيات الرئيسية ═══════ */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="بلاغات مفتوحة" value={stats.openTickets} icon={AlertTriangle} variant="yellow" />
          <StatCard title="عاجلة (P1)" value={stats.p1Count} icon={Zap} variant="peach"
            trend={stats.p1Count > 2 ? { value: "تحتاج متابعة", isPositive: false } : undefined} />
          <StatCard title="أوامر عمل مغلقة" value={stats.closedWOs} icon={CheckCircle2} variant="green" />
          <StatCard title="تكاليف الصيانة" value={formatCurrencySAR(stats.totalCost)} icon={BarChart3} variant="blue" />
          <StatCard title="التزام PM" value={`${stats.avgCompliance}%`} icon={Target} variant="green" />
          <StatCard title="أعطال متكررة" value={stats.repeatFailures} icon={Activity} variant="peach"
            trend={stats.repeatFailures > 0 ? { value: "تحتاج تحليل جذر", isPositive: false } : undefined} />
        </div>

        {/* ═══════ التبويبات الرئيسية ═══════ */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-5 w-full">
            <TabsTrigger value="overview" className="text-xs gap-1"><LayoutDashboard className="h-3 w-3" /> نظرة عامة</TabsTrigger>
            <TabsTrigger value="kpis" className="text-xs gap-1"><Target className="h-3 w-3" /> مؤشرات الأداء</TabsTrigger>
            <TabsTrigger value="tickets" className="text-xs gap-1"><FileText className="h-3 w-3" /> البلاغات</TabsTrigger>
            <TabsTrigger value="costs" className="text-xs gap-1"><BarChart3 className="h-3 w-3" /> التكاليف</TabsTrigger>
            <TabsTrigger value="comparison" className="text-xs gap-1"><Building2 className="h-3 w-3" /> المقارنة</TabsTrigger>
          </TabsList>

          {/* ══ نظرة عامة ══ */}
          <TabsContent value="overview" className="space-y-5 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* البلاغات وأوامر العمل */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">البلاغات وأوامر العمل والصيانة الوقائية (6 أشهر)</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                        <YAxis yAxisId="right" orientation="left" tick={{ fontSize: 11 }} hide />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar yAxisId="left" dataKey="tickets" name="بلاغات" fill={COLORS[2]} radius={[4, 4, 0, 0]} />
                        <Bar yAxisId="left" dataKey="wos" name="أوامر عمل" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
                        <Line yAxisId="left" type="monotone" dataKey="pm" name="صيانة وقائية" stroke={COLORS[4]} strokeWidth={2} dot={{ r: 4 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* اتجاه الأداء */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">اتجاه مؤشرات الأداء الرئيسية</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={slaData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis domain={[60, 100]} tick={{ fontSize: 11 }} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Area type="monotone" dataKey="sla" name="SLA %" stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.15} strokeWidth={2} />
                        <Area type="monotone" dataKey="pm" name="التزام PM %" stroke={COLORS[4]} fill={COLORS[4]} fillOpacity={0.1} strokeWidth={2} />
                        <Area type="monotone" dataKey="satisfaction" name="رضا المستفيدين %" stroke={COLORS[2]} fill={COLORS[2]} fillOpacity={0.1} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* توزيع التصنيفات */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع البلاغات حسب التصنيف</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie data={categoryDistribution} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name} (${value})`} labelLine={{ strokeWidth: 1 }}>
                          {categoryDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      </RechartsPie>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* توزيع حالات أوامر العمل */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">حالات أوامر العمل</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie data={woStatusDistribution} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name} (${value})`} labelLine={{ strokeWidth: 1 }}>
                          {woStatusDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      </RechartsPie>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ══ مؤشرات الأداء KPIs ══ */}
          <TabsContent value="kpis" className="space-y-5 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {dynamicKPIs.map(kpi => (
                <Card key={kpi.label} className="overflow-hidden">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">{trendIcon(kpi.trend)} <span className="text-xs text-muted-foreground">{kpi.trendValue}</span></div>
                      <span className="text-[10px] text-muted-foreground font-medium">{kpi.label}</span>
                    </div>
                    <div className="text-2xl font-bold text-foreground">
                      {kpi.value} <span className="text-sm font-normal text-muted-foreground">{kpi.unit}</span>
                    </div>
                    <Progress value={Math.min((kpi.value / kpi.target) * 100, 100)} className="h-2" />
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>الفعلي: {kpi.value}</span>
                      <span>الهدف: {kpi.target} {kpi.unit}</span>
                    </div>
                    <Badge variant={kpi.value >= kpi.target ? "default" : "secondary"} className="text-[9px]">
                      {kpi.value >= kpi.target ? "✓ محقق" : `${Math.round((kpi.value / kpi.target) * 100)}% من الهدف`}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* مخطط الرادار */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">مقارنة الأداء الفعلي مقابل الأهداف (رادار)</CardTitle></CardHeader>
              <CardContent>
                <div className="h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                      <PolarRadiusAxis tick={{ fontSize: 10 }} />
                      <Radar name="الفعلي" dataKey="actual" stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.25} strokeWidth={2} />
                      <Radar name="الهدف" dataKey="target" stroke={COLORS[3]} fill={COLORS[3]} fillOpacity={0.1} strokeWidth={2} strokeDasharray="5 5" />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══ تحليل البلاغات ══ */}
          <TabsContent value="tickets" className="space-y-5 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* توزيع الأولويات */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع البلاغات حسب الأولوية</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPie>
                        <Pie data={priorityDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={4} dataKey="value"
                          label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`} labelLine={{ strokeWidth: 1 }}>
                          <Cell fill={COLORS[6]} />
                          <Cell fill={COLORS[2]} />
                          <Cell fill={COLORS[1]} />
                        </Pie>
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      </RechartsPie>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* جدول ملخص البلاغات */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">ملخص البلاغات الحالية ({filteredTickets.length})</CardTitle></CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30">
                        <TableHead className="text-right text-[10px]">الرقم</TableHead>
                        <TableHead className="text-right text-[10px]">العنوان</TableHead>
                        <TableHead className="text-right text-[10px]">التصنيف</TableHead>
                        <TableHead className="text-right text-[10px]">الأولوية</TableHead>
                        <TableHead className="text-right text-[10px]">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTickets.slice(0, 6).map(t => (
                        <TableRow key={t.id}>
                          <TableCell className="text-[10px] font-mono text-primary">{t.id}</TableCell>
                          <TableCell className="text-[10px] max-w-[150px] truncate">{t.title}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[8px]">{t.category}</Badge></TableCell>
                          <TableCell>
                            <Badge className={cn("text-[8px]",
                              t.priority === "P1" ? "bg-destructive text-destructive-foreground" :
                              t.priority === "P2" ? "bg-warning text-warning-foreground" :
                              "bg-muted text-muted-foreground"
                            )}>{t.priority}</Badge>
                          </TableCell>
                          <TableCell><Badge variant="secondary" className="text-[8px]">{t.status}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            {/* تحليل زمن الاستجابة */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">تحليل أوقات الاستجابة والإنجاز</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-xl border bg-card space-y-2 text-center">
                    <Clock className="h-8 w-8 mx-auto text-primary" />
                    <p className="text-2xl font-bold text-foreground">4.2 <span className="text-sm font-normal text-muted-foreground">ساعة</span></p>
                    <p className="text-xs text-muted-foreground">متوسط وقت الإصلاح (MTTR)</p>
                    <Badge variant="secondary" className="text-[9px]">الهدف: 3 ساعات</Badge>
                  </div>
                  <div className="p-4 rounded-xl border bg-card space-y-2 text-center">
                    <Zap className="h-8 w-8 mx-auto text-warning-foreground" />
                    <p className="text-2xl font-bold text-foreground">1.5 <span className="text-sm font-normal text-muted-foreground">ساعة</span></p>
                    <p className="text-xs text-muted-foreground">متوسط وقت الاستجابة</p>
                    <Badge variant="default" className="text-[9px]">✓ ضمن الهدف</Badge>
                  </div>
                  <div className="p-4 rounded-xl border bg-card space-y-2 text-center">
                    <CheckCircle2 className="h-8 w-8 mx-auto text-primary" />
                    <p className="text-2xl font-bold text-foreground">78 <span className="text-sm font-normal text-muted-foreground">%</span></p>
                    <p className="text-xs text-muted-foreground">نسبة الإصلاح من المرة الأولى</p>
                    <Badge variant="secondary" className="text-[9px]">الهدف: 85%</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ══ تحليل التكاليف ══ */}
          <TabsContent value="costs" className="space-y-5 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border-r-4 border-r-primary">
                <CardContent className="p-4 text-center space-y-1">
                  <p className="text-xs text-muted-foreground">إجمالي التكاليف الفعلية</p>
                  <p className="text-xl font-bold text-foreground">{formatCurrencySAR(stats.totalCost)}</p>
                </CardContent>
              </Card>
              <Card className="border-r-4 border-r-warning">
                <CardContent className="p-4 text-center space-y-1">
                  <p className="text-xs text-muted-foreground">التكاليف المقدّرة</p>
                  <p className="text-xl font-bold text-foreground">{formatCurrencySAR(stats.estimatedCost)}</p>
                </CardContent>
              </Card>
              <Card className="border-r-4" style={{ borderRightColor: stats.totalCost <= stats.estimatedCost ? "hsl(var(--primary))" : "hsl(var(--destructive))" }}>
                <CardContent className="p-4 text-center space-y-1">
                  <p className="text-xs text-muted-foreground">الانحراف</p>
                  <p className={cn("text-xl font-bold", stats.totalCost <= stats.estimatedCost ? "text-primary" : "text-destructive")}>
                    {formatCurrencySAR(Math.abs(stats.totalCost - stats.estimatedCost))}
                    <span className="text-sm font-normal mr-1">{stats.totalCost <= stats.estimatedCost ? "وفر" : "تجاوز"}</span>
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* تكاليف شهرية */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">اتجاه التكاليف الشهرية (ريال)</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => formatCurrencySAR(v)} />
                        <Area type="monotone" dataKey="cost" name="التكلفة" stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.2} strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* تكاليف حسب التصنيف */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع التكاليف حسب التصنيف</CardTitle></CardHeader>
                <CardContent>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={costBreakdown} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: number) => formatCurrencySAR(v)} />
                        <Bar dataKey="value" name="التكلفة" fill={COLORS[0]} radius={[0, 4, 4, 0]}>
                          {costBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ══ مقارنة المرافق ══ */}
          <TabsContent value="comparison" className="space-y-5 mt-4">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">مقارنة الأداء بين المرافق</CardTitle></CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={facilityComparison}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="tickets" name="بلاغات" fill={COLORS[2]} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="wos" name="أوامر عمل" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* جدول مقارنة تفصيلي */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">تفاصيل المقارنة</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="text-right text-xs">المرفق</TableHead>
                      <TableHead className="text-right text-xs">البلاغات</TableHead>
                      <TableHead className="text-right text-xs">أوامر العمل</TableHead>
                      <TableHead className="text-right text-xs">التكاليف</TableHead>
                      <TableHead className="text-right text-xs">نسبة الإشغال</TableHead>
                      <TableHead className="text-right text-xs">التكلفة/م²</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allFacilities.map((f: any, i: number) => {
                      const fTickets = allTickets.filter((t: any) => t.facility === f.name).length
                      const fCost = allWorkOrders.filter((w: any) => w.facility === f.name).reduce((s: number, w: any) => s + (w.actual_cost || 0), 0)
                      const fWOs = allWorkOrders.filter((w: any) => w.facility === f.name).length
                      return (
                        <TableRow key={f.id}>
                          <TableCell className="text-xs font-medium">{f.name}</TableCell>
                          <TableCell className="text-xs">{fTickets}</TableCell>
                          <TableCell className="text-xs">{fWOs}</TableCell>
                          <TableCell className="text-xs">{formatCurrencySAR(fCost)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress value={f.occupancy_rate || 0} className="h-1.5 w-16" />
                              <span className="text-[10px]">{f.occupancy_rate || 0}%</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{(f.area_sqm || 0) > 0 ? formatCurrencySAR(Math.round(fCost / f.area_sqm)) : "—"}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* نسب الإشغال */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">نسب الإشغال والتكاليف التشغيلية</CardTitle></CardHeader>
              <CardContent>
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={facilityComparison}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="right" orientation="left" tick={{ fontSize: 11 }} hide />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar yAxisId="left" dataKey="occupancy" name="الإشغال %" fill={COLORS[4]} radius={[4, 4, 0, 0]} />
                      <Line yAxisId="left" type="monotone" dataKey="cost" name="التكاليف" stroke={COLORS[3]} strokeWidth={2} dot={{ r: 5 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <PageAIAnalysisPanel title="تحليلات تقارير المرافق" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
