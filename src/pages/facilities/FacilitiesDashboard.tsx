import { useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { VendorAlertsPanel } from "@/components/VendorAlertsPanel"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { StatCard } from "@/components/StatCard"
import { 
  Building, Wrench, AlertTriangle, CheckCircle2, 
  TrendingUp, TrendingDown, Minus, ShieldCheck,
  BarChart3, CalendarDays, Users, Zap, ArrowLeftRight,
  Shield, Sparkles, Link2, ArrowRight, CircleDot, Filter
} from "lucide-react"
import {
  getPriorityBadge, getTicketStatusColor,
  formatDateTime, formatCurrencySAR
} from "@/utils/facilitiesHelpers"
import { useFacilities, useFacilityTickets, useFacilityWorkOrders, usePreventiveMaintenance, useFacilityVendors } from "@/hooks/useFacilitiesData"
import { useWorkflow } from "@/contexts/WorkflowContext"
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const COLORS = [
  "hsl(88, 50%, 53%)", "hsl(33, 90%, 58%)", "hsl(199, 89%, 48%)", 
  "hsl(0, 84%, 60%)", "hsl(45, 95%, 60%)", "hsl(215, 25%, 67%)"
]

const PERIOD_OPTIONS = [
  { value: "all", label: "كل الفترات" },
  { value: "7d", label: "آخر 7 أيام" },
  { value: "30d", label: "آخر 30 يوم" },
  { value: "90d", label: "آخر 3 أشهر" },
]

function filterByPeriod<T extends { createdAt?: string; reportedAt?: string }>(items: T[], period: string): T[] {
  if (period === "all") return items
  const days = period === "7d" ? 7 : period === "30d" ? 30 : 90
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)
  return items.filter(item => {
    const dateStr = (item as any).reportedAt || (item as any).createdAt
    return dateStr ? new Date(dateStr) >= cutoff : true
  })
}

export default function FacilitiesDashboard() {
  const workflow = useWorkflow()
  const navigate = useNavigate()
  const [facilityFilter, setFacilityFilter] = useState("all")
  const [periodFilter, setPeriodFilter] = useState("all")

  // DB hooks
  const { data: dbFacilities } = useFacilities()
  const { data: dbTickets } = useFacilityTickets()
  const { data: dbWorkOrders } = useFacilityWorkOrders()
  const { data: dbPMPlans } = usePreventiveMaintenance()
  const { data: dbVendors } = useFacilityVendors()

  const facilities = dbFacilities || []
  const tickets = dbTickets || []
  const workOrders = dbWorkOrders || []
  const pmPlans = dbPMPlans || []
  const vendors = dbVendors || []

  const facilityNames = useMemo(() => 
    [...new Set(facilities.map((f: any) => f.name))], [facilities]
  )

  // Apply filters
  const filteredTickets = useMemo(() => {
    let items = tickets as any[]
    if (facilityFilter !== "all") items = items.filter((t: any) => t.facility === facilityFilter)
    if (periodFilter !== "all") {
      const days = periodFilter === "7d" ? 7 : periodFilter === "30d" ? 30 : 90
      const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - days)
      items = items.filter((t: any) => new Date(t.created_at) >= cutoff)
    }
    return items
  }, [tickets, facilityFilter, periodFilter])

  const filteredWOs = useMemo(() => {
    let items = workOrders as any[]
    if (facilityFilter !== "all") items = items.filter((w: any) => w.facility === facilityFilter)
    if (periodFilter !== "all") {
      const days = periodFilter === "7d" ? 7 : periodFilter === "30d" ? 30 : 90
      const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - days)
      items = items.filter((w: any) => new Date(w.created_at) >= cutoff)
    }
    return items
  }, [workOrders, facilityFilter, periodFilter])

  const filteredPMs = useMemo(() => {
    let items = pmPlans as any[]
    if (facilityFilter !== "all") items = items.filter((p: any) => p.facility === facilityFilter)
    return items
  }, [pmPlans, facilityFilter])

  // إحصائيات التدفق
  const flowStats = useMemo(() => {
    const tickets = workflow?.tickets || filteredTickets
    const workOrders = workflow?.workOrders || filteredWOs
    const safetyTasks = workflow?.safetyTasks || []
    const cleaningTasks = workflow?.cleaningTasks || []
    const events = workflow?.events || []

    const ticketsConverted = tickets.filter(t => t.status === "محول لأمر عمل").length
    const ticketsToContractor = tickets.filter(t => t.status === "محول لمقاول").length
    const linkedSafety = safetyTasks.filter(s => s.sourceTicketId || s.sourceWOId).length
    const linkedCleaning = cleaningTasks.filter(c => c.sourceTicketId || c.sourceWOId).length
    const autoClosedTickets = events.filter(e => e.type === "إغلاق" && e.sourceModule === "أوامر_عمل").length

    return { ticketsConverted, ticketsToContractor, linkedSafety, linkedCleaning, autoClosedTickets, totalEvents: events.length }
  }, [workflow, filteredTickets, filteredWOs])

  // Dynamic stats
  const stats = useMemo(() => {
    const openTickets = filteredTickets.filter(t => t.status !== "مغلق").length
    const p1Tickets = filteredTickets.filter(t => t.priority === "P1" && t.status !== "مغلق").length
    const activeWOs = filteredWOs.filter(w => w.status !== "مغلق").length
    const overduePMs = filteredPMs.filter(p => p.status === "متأخر").length
    const avgPMCompliance = filteredPMs.length > 0 
      ? Math.round(filteredPMs.reduce((s, p) => s + p.compliance, 0) / filteredPMs.length) 
      : 0
    const totalCost = filteredWOs.reduce((s, w) => s + w.actualCost, 0)
    return { openTickets, p1Tickets, activeWOs, overduePMs, avgPMCompliance, totalCost }
  }, [filteredTickets, filteredWOs, filteredPMs])

  // Dynamic KPIs
  const dynamicKPIs = useMemo(() => {
    const closedWOs = filteredWOs.filter(w => w.status === "مغلق")
    const withTimes = closedWOs.filter(w => w.startedAt && w.completedAt)
    const avgMTTR = withTimes.length > 0
      ? +(withTimes.reduce((s, w) => s + (new Date(w.completedAt!).getTime() - new Date(w.startedAt!).getTime()) / 3600000, 0) / withTimes.length).toFixed(1)
      : 0

    const totalWOs = filteredWOs.length
    const closedCount = closedWOs.length
    const slaCompliance = totalWOs > 0 ? Math.round((closedCount / totalWOs) * 100) : 0
    const pmCompliance = stats.avgPMCompliance
    const repeatWOs = filteredWOs.filter(w => w.isRepeatFailure).length
    const repeatRate = totalWOs > 0 ? Math.round((repeatWOs / totalWOs) * 100) : 0

    return [
      { name: "متوسط وقت الإصلاح (MTTR)", baseline: "8 ساعات", target: "4 ساعات", actual: `${avgMTTR} ساعات`, status: avgMTTR <= 4 ? "success" : avgMTTR <= 6 ? "warning" : "danger" },
      { name: "الالتزام بمستوى الخدمة (SLA)", baseline: "72%", target: "95%", actual: `${slaCompliance}%`, status: slaCompliance >= 95 ? "success" : slaCompliance >= 80 ? "warning" : "danger" },
      { name: "الالتزام بالصيانة الوقائية", baseline: "55%", target: "90%", actual: `${pmCompliance}%`, status: pmCompliance >= 90 ? "success" : pmCompliance >= 75 ? "warning" : "danger" },
      { name: "معدل تكرار الأعطال", baseline: "15%", target: "5%", actual: `${repeatRate}%`, status: repeatRate <= 5 ? "success" : repeatRate <= 10 ? "warning" : "danger" },
      { name: "أوامر العمل المتراكمة", baseline: "20", target: "5", actual: `${stats.activeWOs}`, status: stats.activeWOs <= 5 ? "success" : stats.activeWOs <= 12 ? "warning" : "danger" },
      { name: "بلاغات P1 مفتوحة", baseline: "5", target: "0", actual: `${stats.p1Tickets}`, status: stats.p1Tickets === 0 ? "success" : stats.p1Tickets <= 2 ? "warning" : "danger" },
    ]
  }, [filteredWOs, stats])

  const woByStatus = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredWOs.forEach(w => { counts[w.status] = (counts[w.status] || 0) + 1 })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredWOs])

  const woByCategory = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredWOs.forEach(w => { counts[w.category] = (counts[w.category] || 0) + 1 })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredWOs])

  const trendIcon = (trend: string) => {
    if (trend === "up") return <TrendingUp className="h-4 w-4 text-success" />
    if (trend === "down") return <TrendingDown className="h-4 w-4 text-destructive" />
    return <Minus className="h-4 w-4 text-muted-foreground" />
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات لوحة المرافق`




  return (
    <Layout title="لوحة تحكم المرافق والصيانة" subtitle="نظرة شاملة على أداء المرافق وأوامر العمل">
      <div className="space-y-6">

        {/* شريط الفلاتر */}
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">تصفية:</span>
              </div>
              <Select value={facilityFilter} onValueChange={setFacilityFilter}>
                <SelectTrigger className="w-[180px]"><SelectValue placeholder="المرفق" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المرافق</SelectItem>
                  {facilityNames.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={periodFilter} onValueChange={setPeriodFilter}>
                <SelectTrigger className="w-[160px]"><SelectValue placeholder="الفترة" /></SelectTrigger>
                <SelectContent>
                  {PERIOD_OPTIONS.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
              {(facilityFilter !== "all" || periodFilter !== "all") && (
                <Button variant="ghost" size="sm" onClick={() => { setFacilityFilter("all"); setPeriodFilter("all") }}>
                  إعادة ضبط
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* بطاقات الإحصائيات - مع drill-down */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="cursor-pointer" onClick={() => navigate("/facilities/tickets")}>
            <StatCard title="بلاغات مفتوحة" value={stats.openTickets} icon={AlertTriangle} variant="yellow"
              trend={{ value: `${stats.p1Tickets} طارئة`, isPositive: false }} />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/facilities/work-orders")}>
            <StatCard title="أوامر عمل نشطة" value={stats.activeWOs} icon={Wrench} variant="blue" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/facilities/preventive")}>
            <StatCard title="نسبة الالتزام بالوقائية" value={`${stats.avgPMCompliance}%`} icon={ShieldCheck} variant="green" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/facilities/reports")}>
            <StatCard title="إجمالي التكاليف (الشهر)" value={formatCurrencySAR(stats.totalCost)} icon={BarChart3} variant="peach" />
          </div>
        </div>

        {/* مؤشرات التدفق بين الوحدات */}
        <Card className="shadow-elegant border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowLeftRight className="h-5 w-5 text-primary" />
              مؤشرات التدفق بين الوحدات
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="text-center p-4 rounded-xl border bg-muted/30 space-y-1">
                <div className="flex justify-center"><Link2 className="h-6 w-6 text-info" /></div>
                <p className="text-2xl font-bold">{flowStats.ticketsConverted}</p>
                <p className="text-xs text-muted-foreground">بلاغات محولة لأوامر عمل</p>
              </div>
              <div className="text-center p-4 rounded-xl border bg-muted/30 space-y-1">
                <div className="flex justify-center"><Users className="h-6 w-6 text-secondary" /></div>
                <p className="text-2xl font-bold">{flowStats.ticketsToContractor}</p>
                <p className="text-xs text-muted-foreground">بلاغات محولة لمقاول</p>
              </div>
              <div className="text-center p-4 rounded-xl border bg-muted/30 space-y-1">
                <div className="flex justify-center"><Shield className="h-6 w-6 text-warning" /></div>
                <p className="text-2xl font-bold">{flowStats.linkedSafety}</p>
                <p className="text-xs text-muted-foreground">مهام سلامة مرتبطة</p>
              </div>
              <div className="text-center p-4 rounded-xl border bg-muted/30 space-y-1">
                <div className="flex justify-center"><Sparkles className="h-6 w-6 text-success" /></div>
                <p className="text-2xl font-bold">{flowStats.linkedCleaning}</p>
                <p className="text-xs text-muted-foreground">مهام نظافة مرتبطة</p>
              </div>
              <div className="text-center p-4 rounded-xl border bg-muted/30 space-y-1">
                <div className="flex justify-center"><CheckCircle2 className="h-6 w-6 text-primary" /></div>
                <p className="text-2xl font-bold">{flowStats.autoClosedTickets}</p>
                <p className="text-xs text-muted-foreground">بلاغات أُغلقت تلقائياً</p>
              </div>
              <div className="text-center p-4 rounded-xl border bg-muted/30 space-y-1">
                <div className="flex justify-center"><CircleDot className="h-6 w-6 text-accent" /></div>
                <p className="text-2xl font-bold">{flowStats.totalEvents}</p>
                <p className="text-xs text-muted-foreground">إجمالي أحداث التدفق</p>
              </div>
            </div>

            {/* مخطط التدفق المرئي */}
            <div className="mt-6 p-4 rounded-xl bg-muted/20 border">
              <p className="text-sm font-medium text-center mb-4">مسار تدفق العمل</p>
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {["بلاغ/طلب", "تصنيف وتشخيص", "أمر عمل", "تنفيذ", "اختبار تشغيل", "إقفال", "تقرير"].map((step, i) => (
                  <div key={step} className="flex items-center gap-2">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 rounded-full bg-primary/15 border-2 border-primary flex items-center justify-center text-xs font-bold text-primary">
                        {i + 1}
                      </div>
                      <span className="text-[10px] text-muted-foreground mt-1 text-center max-w-[70px]">{step}</span>
                    </div>
                    {i < 6 && <ArrowRight className="h-4 w-4 text-muted-foreground mt-[-12px]" />}
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* مؤشرات الأداء الرئيسية - محسوبة ديناميكياً */}
        <Card className="shadow-elegant">
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Zap className="h-5 w-5 text-primary" /> مؤشرات الأداء الرئيسية (KPI)</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {dynamicKPIs.map(kpi => (
                <div key={kpi.name} className="p-4 rounded-xl border bg-card space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{kpi.name}</span>
                    <Badge variant={kpi.status === "success" ? "default" : kpi.status === "warning" ? "secondary" : "destructive"} className="text-[10px]">
                      {kpi.status === "success" ? "ممتاز" : kpi.status === "warning" ? "مقبول" : "حرج"}
                    </Badge>
                  </div>
                  <div className="text-2xl font-bold">{kpi.actual}</div>
                  <p className="text-xs text-muted-foreground">الهدف: {kpi.target}</p>
                </div>
              ))}
            </div>

            {/* جدول KPI الديناميكي */}
            <div className="rounded-xl border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-right font-bold">المؤشر</TableHead>
                    <TableHead className="text-right font-bold">خط الأساس</TableHead>
                    <TableHead className="text-right font-bold">المستهدف</TableHead>
                    <TableHead className="text-right font-bold">الفعلي</TableHead>
                    <TableHead className="text-right font-bold">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dynamicKPIs.map(kpi => (
                    <TableRow key={kpi.name}>
                      <TableCell className="font-medium text-sm">{kpi.name}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{kpi.baseline}</TableCell>
                      <TableCell className="text-xs font-medium">{kpi.target}</TableCell>
                      <TableCell className="text-sm font-bold">{kpi.actual}</TableCell>
                      <TableCell>
                        <Badge variant={kpi.status === "success" ? "default" : kpi.status === "warning" ? "secondary" : "destructive"}>
                          {kpi.status === "success" ? "✓ محقق" : kpi.status === "warning" ? "⚠ قريب" : "✗ متأخر"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-elegant">
            <CardHeader><CardTitle className="text-base">أوامر العمل حسب الحالة</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={woByStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={90} dataKey="value" nameKey="name" label={({ name, value }) => `${name} (${value})`}>
                      {woByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-elegant">
            <CardHeader><CardTitle className="text-base">أوامر العمل حسب التصنيف</CardTitle></CardHeader>
            <CardContent>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={woByCategory} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(88, 50%, 53%)" radius={[0, 6, 6, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-elegant cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/facilities/tickets")}>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><AlertTriangle className="h-5 w-5 text-warning" /> أحدث البلاغات</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {filteredTickets.slice(0, 5).map(t => (
                <div key={t.id} className="flex items-start justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-2">
                    <Badge className={getPriorityBadge(t.priority)}>{t.priority}</Badge>
                    <Badge variant="outline" className={getTicketStatusColor(t.status)}>{t.status}</Badge>
                  </div>
                  <div className="flex-1 text-right mr-3">
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{t.facility} • {formatDateTime(t.reportedAt)}</p>
                  </div>
                </div>
              ))}
              {filteredTickets.length === 0 && (
                <p className="text-center text-muted-foreground text-sm py-4">لا توجد بلاغات للفترة المحددة</p>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-elegant cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/facilities/preventive")}>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><CalendarDays className="h-5 w-5 text-primary" /> حالة خطط الصيانة الوقائية</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {filteredPMs.map(pm => (
                <div key={pm.id} className="p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant={pm.status === "متأخر" ? "destructive" : "outline"}>{pm.status}</Badge>
                    <p className="text-sm font-medium">{pm.title}</p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>الالتزام: {pm.compliance}%</span>
                    <span>{pm.facility} • {pm.frequency}</span>
                  </div>
                  <Progress value={pm.compliance} className="h-1.5 mt-2" />
                </div>
              ))}
              {filteredPMs.length === 0 && (
                <p className="text-center text-muted-foreground text-sm py-4">لا توجد خطط للمرفق المحدد</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* أداء المقاولين */}
        <Card className="shadow-elegant cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate("/facilities/contractors")}>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Users className="h-5 w-5 text-secondary" /> أداء المقاولين</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {vendors.map((v: any) => (
                <div key={v.id} className="p-4 rounded-xl border space-y-2">
                  <p className="font-medium text-sm">{v.name}</p>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className={`w-3 h-3 rounded-full ${i < Math.round(v.rating) ? "bg-primary" : "bg-muted"}`} />
                    ))}
                    <span className="text-xs text-muted-foreground mr-1">{v.rating}</span>
                  </div>
                  <div className="text-xs text-muted-foreground space-y-1">
                    <p>أعمال مكتملة: {v.completedJobs}</p>
                    <p>متوسط الاستجابة: {v.avgResponseTime} ساعة</p>
                    <p>شكاوى: {v.complaints}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* تنبيهات مزودي الخدمات */}
        <VendorAlertsPanel
          maxAlerts={10}
          onViewAll={() => { window.location.href = '/facilities/contractors' }}
        />

        <PageAIAnalysisPanel title="تحليلات لوحة المرافق" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
