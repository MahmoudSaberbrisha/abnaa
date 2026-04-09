import { useState } from "react"
import { motion } from "framer-motion"
import { useNavigate } from "react-router-dom"
import { 
  Package, DollarSign, AlertTriangle, Users, TrendingUp, BarChart3, PieChart,
  Building, ShieldCheck, ClipboardList, FileText, Zap,
  Plus, Search, CalendarCheck, ArrowRightLeft,
  Network, CheckCircle2, ExternalLink, Activity, ShoppingCart, Shield,
  GraduationCap, MonitorSmartphone, Coffee, Car, Sparkles, Filter,
  Loader2
} from "lucide-react"
import { useExecutiveDashboard } from "@/hooks/useExecutiveDashboard"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RechartsPieChart, Pie, Cell
} from "recharts"

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 }
}

export function Dashboard() {
  const navigate = useNavigate()
  const d = useExecutiveDashboard()
  const [search, setSearch] = useState("")
  const [deptFilter, setDeptFilter] = useState("all")
  const [activeTab, setActiveTab] = useState("overview")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")

  // AI Analysis handler
  const handleAIAnalysis = async () => {
    setAiLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke("executive-ai-analysis", {
        body: {
          stats: {
            totalAssets: d.totalAssets, activeAssets: d.activeAssets, totalAssetValue: d.totalAssetValue,
            insuranceCoverage: d.insuranceCoverage, capexRate: d.capexRate,
            openFacilityTickets: d.openFacilityTickets, criticalTickets: d.criticalTickets,
            fleetReadiness: d.fleetReadiness, openITTickets: d.openITTickets,
            pendingServiceRequests: d.pendingServiceRequests, lowStockConsumables: d.lowStockConsumables,
          }
        }
      })
      if (error) throw error
      setAiResult(data?.analysis || "لم يتم الحصول على تحليل")
      setActiveTab("analytics")
    } catch {
      toast.error("فشل التحليل الذكي")
    } finally {
      setAiLoading(false)
    }
  }

  // Chart data
  const assetStatusData = (() => {
    const statusMap: Record<string, number> = {}
    d.assets.forEach((a: any) => {
      const s = a.status || "غير محدد"
      statusMap[s] = (statusMap[s] || 0) + 1
    })
    return Object.entries(statusMap).map(([name, value]) => ({ name, value }))
  })()

  const assetCategoryData = (() => {
    const catMap: Record<string, number> = {}
    d.assets.forEach((a: any) => {
      const c = a.category || "غير مصنف"
      catMap[c] = (catMap[c] || 0) + 1
    })
    const colors = [
      "hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--info))",
      "hsl(160,50%,45%)", "hsl(var(--warning))", "hsl(280,45%,55%)",
      "hsl(30,75%,55%)", "hsl(var(--chart-2))"
    ]
    return Object.entries(catMap).map(([name, value], i) => ({
      name, value, color: colors[i % colors.length]
    }))
  })()

  const ticketPriorityData = (() => {
    const map: Record<string, number> = {}
    d.facilityTickets.forEach((t: any) => {
      const p = t.priority || "عادي"
      map[p] = (map[p] || 0) + 1
    })
    const colors: Record<string, string> = {
      "حرج": "hsl(var(--destructive))", "عالي": "hsl(var(--warning))",
      "متوسط": "hsl(var(--info))", "عادي": "hsl(var(--primary))", "منخفض": "hsl(var(--chart-2))"
    }
    return Object.entries(map).map(([name, value]) => ({
      name, value, color: colors[name] || "hsl(var(--muted-foreground))"
    }))
  })()

  // Department cards config
  const departments = [
    {
      id: "assets", title: "الأصول والممتلكات", icon: Package, color: "primary",
      href: "/fixed-assets/dashboard",
      stats: [
        { label: "إجمالي", value: d.totalAssets },
        { label: "نشط", value: d.activeAssets },
        { label: "تأمين", value: d.activeInsurance },
      ],
      kpi: { label: "القيمة الإجمالية", value: d.totalAssetValue > 0 ? `${(d.totalAssetValue / 1000).toFixed(0)}K` : "0" }
    },
    {
      id: "custody", title: "العُهد والمسؤوليات", icon: Users, color: "secondary",
      href: "/custody",
      stats: [
        { label: "مسلّمة", value: d.activeHandovers },
        { label: "بانتظار", value: d.pendingHandovers },
        { label: "إجمالي", value: d.activeHandovers + d.pendingHandovers },
      ],
      kpi: { label: "التغطية التأمينية", value: `${d.insuranceCoverage}%` }
    },
    {
      id: "facilities", title: "المرافق والصيانة", icon: Building, color: "info",
      href: "/facilities/dashboard",
      stats: [
        { label: "بلاغات مفتوحة", value: d.openFacilityTickets },
        { label: "أوامر عمل", value: d.activeWorkOrders },
        { label: "حرجة", value: d.criticalTickets },
      ],
      kpi: { label: "جودة النظافة", value: d.avgCleaningScore > 0 ? `${d.avgCleaningScore}%` : "—" }
    },
    {
      id: "fleet", title: "الأسطول والنقل", icon: Car, color: "teal",
      href: "/fleet/dashboard",
      stats: [
        { label: "مركبات", value: d.totalVehicles },
        { label: "جاهزة", value: d.activeVehicles },
        { label: "طلبات نقل", value: d.totalTrips },
      ],
      kpi: { label: "جاهزية الأسطول", value: `${d.fleetReadiness}%` }
    },
    {
      id: "procurement", title: "المشتريات والإمداد", icon: ShoppingCart, color: "warning",
      href: "/procurement/dashboard",
      stats: [
        { label: "أوامر شراء معلقة", value: d.pendingPOs },
        { label: "مستهلكات منخفضة", value: d.lowStockConsumables },
        { label: "إجمالي أصناف", value: d.consumablesTotal },
      ],
      kpi: { label: "قيمة المشتريات", value: d.totalPOValue > 0 ? `${(d.totalPOValue / 1000).toFixed(0)}K` : "0" }
    },
    {
      id: "it", title: "الدعم الفني", icon: MonitorSmartphone, color: "accent",
      href: "/it/dashboard",
      stats: [
        { label: "تذاكر مفتوحة", value: d.openITTickets },
        { label: "حرجة", value: d.criticalITTickets },
        { label: "إجمالي", value: d.itTicketsTotal },
      ],
      kpi: { label: "نسبة الحل", value: d.itTicketsTotal > 0 ? `${Math.round(((d.itTicketsTotal - d.openITTickets) / d.itTicketsTotal) * 100)}%` : "—" }
    },
    {
      id: "academies", title: "تشغيل الأكاديميات", icon: GraduationCap, color: "teal",
      href: "/academies",
      stats: [
        { label: "طلاب", value: d.totalStudents },
        { label: "مسارات نشطة", value: d.activeRoutes },
      ],
      kpi: { label: "المسارات", value: `${d.activeRoutes}` }
    },
    {
      id: "services", title: "الخدمات المساندة", icon: Coffee, color: "secondary",
      href: "/services/dashboard",
      stats: [
        { label: "طلبات معلقة", value: d.pendingServiceRequests },
        { label: "حجوزات نشطة", value: d.activeBookings },
        { label: "إجمالي طلبات", value: d.serviceRequestsTotal },
      ],
      kpi: { label: "الطلبات", value: `${d.serviceRequestsTotal}` }
    },
  ]

  const filteredDepts = departments.filter(dept => {
    if (search && !dept.title.includes(search)) return false
    if (deptFilter !== "all" && dept.id !== deptFilter) return false
    return true
  })

  // Color helpers
  const getColorClasses = (color: string) => {
    const map: Record<string, { icon: string; bg: string; border: string; text: string }> = {
      primary: { icon: "bg-primary/15 text-primary", bg: "bg-primary/5", border: "border-primary/20", text: "text-primary" },
      secondary: { icon: "bg-secondary/15 text-secondary-dark", bg: "bg-secondary/5", border: "border-secondary/20", text: "text-secondary-dark" },
      info: { icon: "bg-info/15 text-info", bg: "bg-info/5", border: "border-info/20", text: "text-info" },
      warning: { icon: "bg-warning/15 text-warning", bg: "bg-warning/5", border: "border-warning/20", text: "text-warning" },
      accent: { icon: "bg-accent/20 text-accent-foreground", bg: "bg-accent/5", border: "border-accent/20", text: "text-accent-foreground" },
      teal: { icon: "bg-[hsl(160,50%,45%)]/15 text-[hsl(160,50%,35%)]", bg: "bg-[hsl(160,50%,45%)]/5", border: "border-[hsl(160,50%,45%)]/20", text: "text-[hsl(160,50%,35%)]" },
      destructive: { icon: "bg-destructive/15 text-destructive", bg: "bg-destructive/5", border: "border-destructive/20", text: "text-destructive" },
    }
    return map[color] || map.primary
  }

  // Compliance metrics
  const complianceItems = [
    { label: "تغطية التأمين", value: d.insuranceCoverage, target: 100, icon: Shield },
    { label: "أصول نشطة", value: d.totalAssets > 0 ? Math.round((d.activeAssets / d.totalAssets) * 100) : 0, target: 95, icon: Package },
    { label: "استهلاك الميزانية", value: d.capexRate, target: 90, icon: DollarSign },
    { label: "جاهزية الأسطول", value: d.fleetReadiness, target: 90, icon: Car },
    { label: "حل تذاكر IT", value: d.itTicketsTotal > 0 ? Math.round(((d.itTicketsTotal - d.openITTickets) / d.itTicketsTotal) * 100) : 0, target: 90, icon: MonitorSmartphone },
  ]

  // Quick actions
  const quickActions = [
    { label: "إضافة أصل", icon: Plus, href: "/assets", color: "primary" },
    { label: "بلاغ مرافق", icon: AlertTriangle, href: "/facilities/tickets", color: "warning" },
    { label: "طلب شراء", icon: ShoppingCart, href: "/procurement/requisitions", color: "secondary" },
    { label: "نقل عهدة", icon: ArrowRightLeft, href: "/custody", color: "info" },
    { label: "تذكرة IT", icon: MonitorSmartphone, href: "/it/tickets", color: "accent" },
    { label: "حجز قاعة", icon: CalendarCheck, href: "/services/room-bookings", color: "teal" },
  ]

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto" dir="rtl">

      {/* Filter bar */}
      <motion.div {...fadeIn} className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px]">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="بحث في الإدارات..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pr-10 h-9 rounded-xl border-border/60 bg-card text-sm"
            />
          </div>
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="h-9 w-[160px] rounded-xl text-xs border-border/60 bg-card">
            <Filter className="h-3.5 w-3.5 ml-1.5 text-muted-foreground" />
            <SelectValue placeholder="جميع الإدارات" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">جميع الإدارات</SelectItem>
            {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button
          size="sm"
          className="h-9 gap-1.5 rounded-xl text-xs font-semibold bg-gradient-to-l from-primary to-primary/80 text-white shadow-sm hover:shadow-md transition-shadow"
          onClick={handleAIAnalysis}
          disabled={aiLoading}
        >
          {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          تحليل ذكي
        </Button>
      </motion.div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="w-full flex items-center gap-1 rounded-xl bg-card border border-border/60 p-1">
          {[
            { value: "overview", label: "نظرة عامة", icon: BarChart3 },
            { value: "analytics", label: "التحليلات", icon: TrendingUp },
            { value: "compliance", label: "الامتثال", icon: ShieldCheck },
            { value: "actions", label: "إجراءات سريعة", icon: Zap },
          ].map(tab => {
            const isActive = activeTab === tab.value
            return (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition-all duration-200 cursor-pointer border",
                  isActive
                    ? "bg-primary/8 border-primary/25 text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40"
                )}
              >
                <tab.icon className="h-4 w-4" style={{ color: "hsl(var(--secondary))" }} />
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* ====== TAB: Overview ====== */}
        <TabsContent value="overview" className="space-y-5 mt-4">
          {/* Top KPI ribbon */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <KPICard icon={Package} label="إجمالي الأصول" value={d.totalAssets} color="primary" />
            <KPICard icon={DollarSign} label="القيمة (ألف ر.س)" value={d.totalAssetValue > 0 ? Math.round(d.totalAssetValue / 1000).toLocaleString("ar-SA") : "0"} color="success" />
            <KPICard icon={Users} label="عُهد فعّالة" value={d.activeHandovers} color="warning" />
            <KPICard icon={Building} label="بلاغات مفتوحة" value={d.openFacilityTickets} color="info" />
            <KPICard icon={Car} label="جاهزية الأسطول" value={`${d.fleetReadiness}%`} color="teal" />
            <KPICard icon={MonitorSmartphone} label="تذاكر IT" value={d.openITTickets} color="accent" />
          </div>

          {/* CapEx + Insurance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ProgressCard
              icon={PieChart}
              iconColor="primary"
              title="استهلاك الميزانية الرأسمالية (CapEx)"
              value={d.capexRate}
              subtitle={`من ${d.totalCapexApproved.toLocaleString("ar-SA")} ر.س`}
              barColor="primary"
            />
            <ProgressCard
              icon={Shield}
              iconColor="info"
              title="التغطية التأمينية للأصول"
              value={d.insuranceCoverage}
              subtitle={`${d.activeInsurance} بوليصة من ${d.totalAssets} أصل`}
              barColor="info"
            />
          </div>

          {/* Department Cards */}
          <div>
            <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              نظرة شاملة على الإدارات
              <Badge variant="secondary" className="text-[10px] mr-auto">{filteredDepts.length} إدارة</Badge>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {filteredDepts.map((dept, i) => {
                const cc = getColorClasses(dept.color)
                return (
                  <motion.div
                    key={dept.id}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <Card
                      className={cn(
                        "rounded-xl border cursor-pointer transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 group overflow-hidden relative",
                        cc.border
                      )}
                      onClick={() => navigate(dept.href)}
                    >
                      {/* Decorative top stripe */}
                      <div className={cn("h-1 w-full", cc.icon.split(" ")[0])} />
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-2.5">
                            <div className={cn("p-2 rounded-xl", cc.icon)}>
                              <dept.icon className="h-4.5 w-4.5" />
                            </div>
                            <div>
                              <h3 className="text-[13px] font-bold text-foreground">{dept.title}</h3>
                              <p className="text-[10px] text-muted-foreground">
                                {dept.kpi.label}: <span className={cn("font-bold", cc.text)}>{dept.kpi.value}</span>
                              </p>
                            </div>
                          </div>
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {dept.stats.map(stat => (
                            <div key={stat.label} className="text-center p-1.5 rounded-lg bg-muted/30">
                              <p className="text-sm font-bold text-foreground">{typeof stat.value === "number" ? stat.value.toLocaleString("ar-SA") : stat.value}</p>
                              <p className="text-[9px] text-muted-foreground leading-tight">{stat.label}</p>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </div>
        </TabsContent>

        {/* ====== TAB: Analytics ====== */}
        <TabsContent value="analytics" className="space-y-5 mt-4">
          {/* AI Analysis result */}
          {aiResult && (
            <Card className="rounded-xl border-primary/20 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-bold text-primary">
                  <Sparkles className="h-4 w-4" />
                  التحليل الاستراتيجي الذكي
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{aiResult}</div>
              </CardContent>
            </Card>
          )}

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="rounded-xl border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  توزيع الأصول حسب الحالة
                </CardTitle>
              </CardHeader>
              <CardContent>
                {assetStatusData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={assetStatusData} barCategoryGap="25%">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid hsl(var(--border))', fontSize: '12px', direction: 'rtl' }} />
                      <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="العدد" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState />
                )}
              </CardContent>
            </Card>

            <Card className="rounded-xl border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <PieChart className="h-4 w-4 text-secondary" />
                  توزيع الأصول حسب التصنيف
                </CardTitle>
              </CardHeader>
              <CardContent>
                {assetCategoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <RechartsPieChart>
                      <Pie data={assetCategoryData} cx="50%" cy="50%" labelLine={false}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={85} innerRadius={45} dataKey="value" strokeWidth={2} stroke="hsl(var(--card))">
                        {assetCategoryData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid hsl(var(--border))', fontSize: '12px', direction: 'rtl' }} />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyState />
                )}
              </CardContent>
            </Card>
          </div>

          {/* Ticket priority */}
          {ticketPriorityData.length > 0 && (
            <Card className="rounded-xl border-border/60">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <AlertTriangle className="h-4 w-4 text-warning" />
                  بلاغات المرافق حسب الأولوية
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {ticketPriorityData.map(item => (
                    <div key={item.name} className="text-center p-3.5 rounded-xl bg-muted/30 border border-border/40">
                      <p className="text-2xl font-bold" style={{ color: item.color }}>{item.value}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{item.name}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ====== TAB: Compliance ====== */}
        <TabsContent value="compliance" className="space-y-5 mt-4">
          <Card className="rounded-xl border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                ملخص الامتثال والأداء المؤسسي
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
                {complianceItems.map(item => {
                  const status = item.value >= item.target * 0.8 ? "good" : item.value >= item.target * 0.5 ? "warn" : "bad"
                  return (
                    <div key={item.label} className="space-y-3 p-4 rounded-xl bg-muted/20 border border-border/30">
                      <div className="flex items-center gap-2">
                        <div className={cn(
                          "p-1.5 rounded-lg",
                          status === "good" ? "bg-primary/10 text-primary" :
                          status === "warn" ? "bg-warning/10 text-warning" : "bg-destructive/10 text-destructive"
                        )}>
                          <item.icon className="h-3.5 w-3.5" />
                        </div>
                        <span className="text-xs text-muted-foreground flex-1">{item.label}</span>
                        <span className={cn(
                          "text-sm font-bold",
                          status === "good" ? "text-primary" : status === "warn" ? "text-warning" : "text-destructive"
                        )}>{item.value}%</span>
                      </div>
                      <Progress value={item.value} className="h-2.5" />
                      <p className="text-[10px] text-muted-foreground text-center">
                        المستهدف: {item.target}% — 
                        {status === "good" ? " ✅ ضمن المعيار" : status === "warn" ? " ⚠️ يحتاج تحسين" : " 🔴 أقل من المطلوب"}
                      </p>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* CapEx + Insurance detailed */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ProgressCard
              icon={PieChart}
              iconColor="primary"
              title="استهلاك الميزانية الرأسمالية (CapEx)"
              value={d.capexRate}
              subtitle={`المعتمد: ${d.totalCapexApproved.toLocaleString("ar-SA")} ر.س | المستهلك: ${d.totalCapexConsumed.toLocaleString("ar-SA")} ر.س`}
              barColor="primary"
            />
            <ProgressCard
              icon={Shield}
              iconColor="info"
              title="التغطية التأمينية للأصول"
              value={d.insuranceCoverage}
              subtitle={`${d.activeInsurance} بوليصة سارية من ${d.totalAssets} أصل`}
              barColor="info"
            />
          </div>
        </TabsContent>

        {/* ====== TAB: Quick Actions ====== */}
        <TabsContent value="actions" className="space-y-5 mt-4">
          {/* Quick nav */}
          <Card className="rounded-xl border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Network className="h-4 w-4 text-primary" />
                وصول سريع
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "الهيكل التنظيمي", icon: Network, href: "/org-structure" },
                  { label: "المهام والمسؤوليات", icon: ClipboardList, href: "/tasks-responsibilities" },
                  { label: "اللوائح والسياسات", icon: FileText, href: "/settings/policies" },
                  { label: "النماذج الإدارية", icon: ClipboardList, href: "/facilities/forms" },
                ].map(item => (
                  <Button key={item.href} onClick={() => navigate(item.href)} variant="outline" size="sm" className="gap-1.5 rounded-xl text-xs h-9">
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Action cards */}
          <Card className="rounded-xl border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <Zap className="h-4 w-4 text-secondary" />
                إجراءات سريعة
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {quickActions.map((action, i) => {
                  const cc = getColorClasses(action.color)
                  return (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04, duration: 0.2 }}
                      whileHover={{ y: -3, scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => navigate(action.href)}
                      className={cn(
                        "flex flex-col items-center gap-3 p-4 rounded-xl border text-xs font-semibold transition-all duration-200",
                        cc.bg, cc.border, "hover:shadow-md"
                      )}
                    >
                      <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center", cc.icon)}>
                        <action.icon className="h-5 w-5" />
                      </div>
                      <span className="text-foreground">{action.label}</span>
                    </motion.button>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ─── Sub-components ────────────────────────────────────

function KPICard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) {
  const colorMap: Record<string, { bg: string; text: string }> = {
    primary: { bg: "bg-primary/10", text: "text-primary" },
    success: { bg: "bg-primary/10", text: "text-primary" },
    warning: { bg: "bg-warning/10", text: "text-warning" },
    info: { bg: "bg-info/10", text: "text-info" },
    accent: { bg: "bg-accent/15", text: "text-accent-foreground" },
    teal: { bg: "bg-[hsl(160,50%,45%)]/10", text: "text-[hsl(160,50%,35%)]" },
  }
  const c = colorMap[color] || colorMap.primary
  return (
    <Card className="rounded-xl border-border/50 hover:shadow-md transition-shadow duration-200">
      <CardContent className="p-3.5 flex items-center gap-3">
        <div className={cn("p-2.5 rounded-xl", c.bg)}>
          <Icon className={cn("h-4.5 w-4.5", c.text)} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] text-muted-foreground truncate">{label}</p>
          <p className="text-lg font-bold text-foreground">{typeof value === "number" ? value.toLocaleString("ar-SA") : value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function ProgressCard({ icon: Icon, iconColor, title, value, subtitle, barColor }: {
  icon: any; iconColor: string; title: string; value: number; subtitle: string; barColor: string
}) {
  const bgMap: Record<string, string> = { primary: "bg-primary/10", info: "bg-info/10", warning: "bg-warning/10" }
  const textMap: Record<string, string> = { primary: "text-primary", info: "text-info", warning: "text-warning" }
  return (
    <Card className="rounded-xl border-border/50">
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className={cn("p-2.5 rounded-xl", bgMap[iconColor] || "bg-primary/10")}>
            <Icon className={cn("h-4.5 w-4.5", textMap[iconColor] || "text-primary")} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] text-muted-foreground truncate">{title}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-bold text-foreground">{value}%</p>
              <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
            </div>
          </div>
        </div>
        <Progress value={value} className="h-2.5" />
      </CardContent>
    </Card>
  )
}

function EmptyState() {
  return (
    <div className="h-[260px] flex flex-col items-center justify-center text-muted-foreground gap-2">
      <BarChart3 className="h-8 w-8 opacity-30" />
      <p className="text-sm">لا توجد بيانات حتى الآن</p>
    </div>
  )
}
