import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import { StatCard } from "@/components/StatCard"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import {
  Headphones, AlertTriangle, RefreshCw, CheckCircle2, Timer,
  BarChart3, Target, Plus, ArrowRight, TrendingUp, Clock, Users,
  Shield, Zap, Activity, Laptop, Wifi, Server, HardDrive, Send,
  FileText, Tag, Brain, Sparkles, Loader2, ThumbsUp, Package,
  Search, Filter, CalendarDays, Download, Printer, Eye
} from "lucide-react"
import { priorityColors, statusColors, categoryList, priorities, departments, technicians } from "./ITSupportTickets"
import { useMemo, useState } from "react"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import { useITTickets, type ITTicket } from "@/hooks/useITTicketsData"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell, LineChart, Line,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, AreaChart, Area
} from "recharts"

// ─── SLA Config ───
const slaByPriority: Record<string, { response: number; resolution: number }> = {
  "حرجة": { response: 0.5, resolution: 4 },
  "عالية": { response: 2, resolution: 8 },
  "متوسطة": { response: 4, resolution: 24 },
  "منخفضة": { response: 8, resolution: 48 },
}

// ─── Category Icons ───
const catIcons: Record<string, any> = {
  "أجهزة": Laptop, "شبكات": Wifi, "برمجيات": Server, "حسابات": HardDrive,
  "بريد إلكتروني": Send, "طابعات": FileText, "أمن معلومات": Shield, "أخرى": Tag,
}

// ─── Chart Colors ───
const CHART_COLORS = [
  "hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))",
  "hsl(var(--chart-4))", "hsl(var(--chart-5))"
]

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime()
  const hours = Math.floor(diff / 3600000)
  if (hours < 1) return "أقل من ساعة"
  if (hours < 24) return `${hours} ساعة`
  const days = Math.floor(hours / 24)
  return `${days} يوم`
}

// Helper to check SLA breach for DB tickets
function isSlaBreached(ticket: ITTicket): boolean {
  const sla = slaByPriority[ticket.priority] || slaByPriority["متوسطة"]
  const created = new Date(ticket.createdAt).getTime()
  const now = Date.now()
  const resolutionDeadline = created + sla.resolution * 3600000
  return now > resolutionDeadline
}

function isSlaResponseBreached(ticket: ITTicket): boolean {
  const sla = slaByPriority[ticket.priority] || slaByPriority["متوسطة"]
  const created = new Date(ticket.createdAt).getTime()
  const now = Date.now()
  const responseDeadline = created + sla.response * 3600000
  return now > responseDeadline
}

export default function ITDashboard() {
  const navigate = useNavigate()
  const { data: dbTickets = [], isLoading: ticketsLoading } = useITTickets()
  const [tab, setTab] = useState("overview")

  // Filters
  const [search, setSearch] = useState("")
  const [period, setPeriod] = useState("all")
  const [department, setDepartment] = useState("all")
  const [priority, setPriority] = useState("all")
  const [category, setCategory] = useState("all")
  const [status, setStatus] = useState("all")
  const [assignee, setAssignee] = useState("all")

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Unique departments & assignees from tickets
  const allDepartments = useMemo(() => [...new Set(dbTickets.map(t => t.department).filter(Boolean) as string[])], [dbTickets])
  const allAssignees = useMemo(() => [...new Set(dbTickets.map(t => t.assignee).filter(Boolean) as string[])], [dbTickets])

  // Filter DB tickets
  const filteredTickets = useMemo(() => {
    let list = [...dbTickets]
    if (search) {
      const s = search.toLowerCase()
      list = list.filter(t => t.title.toLowerCase().includes(s) || t.ticketNumber.toLowerCase().includes(s) || (t.requester || "").toLowerCase().includes(s))
    }
    if (department !== "all") list = list.filter(t => t.department === department)
    if (priority !== "all") list = list.filter(t => t.priority === priority)
    if (category !== "all") list = list.filter(t => t.category === category)
    if (status !== "all") {
      if (status === "active") list = list.filter(t => !["تم الحل", "مغلقة"].includes(t.status))
      else list = list.filter(t => t.status === status)
    }
    if (assignee !== "all") list = list.filter(t => t.assignee === assignee)
    if (period !== "all") {
      const now = new Date()
      const msInDay = 86400000
      list = list.filter(t => {
        const created = new Date(t.createdAt)
        const diff = now.getTime() - created.getTime()
        switch (period) {
          case "today": return diff < msInDay
          case "week": return diff < 7 * msInDay
          case "month": return diff < 30 * msInDay
          case "quarter": return diff < 90 * msInDay
          default: return true
        }
      })
    }
    return list
  }, [dbTickets, search, department, priority, category, status, assignee, period])

  // Stats from real DB
  const stats = useMemo(() => {
    const t = filteredTickets
    const open = t.filter(t => ["جديدة", "مفتوحة"].includes(t.status)).length
    const inProgress = t.filter(t => ["قيد التنفيذ", "بانتظار الرد"].includes(t.status)).length
    const resolved = t.filter(t => ["تم الحل", "مغلقة"].includes(t.status)).length
    const activeTickets = t.filter(t => !["تم الحل", "مغلقة"].includes(t.status))
    const breached = activeTickets.filter(t => isSlaBreached(t)).length
    const critical = t.filter(t => t.priority === "حرجة" && !["تم الحل", "مغلقة"].includes(t.status)).length
    // Avg response time from resolved tickets that have responseTime
    const resolvedWithResponse = t.filter(t => t.responseTime != null)
    const avgResponseTime = resolvedWithResponse.length > 0 ? resolvedWithResponse.reduce((a, t) => a + (t.responseTime || 0), 0) / resolvedWithResponse.length : 0
    const resolutionRate = t.length > 0 ? Math.round((resolved / t.length) * 100) : 0
    const slaCompliance = activeTickets.length > 0 ? Math.round(((activeTickets.length - breached) / activeTickets.length) * 100) : 100
    return { open, inProgress, resolved, breached, total: t.length, critical, avgResponseTime, resolutionRate, slaCompliance }
  }, [filteredTickets])

  // Category stats
  const catStats = useMemo(() => {
    const counts: Record<string, { total: number; open: number }> = {}
    filteredTickets.forEach(t => {
      if (!counts[t.category]) counts[t.category] = { total: 0, open: 0 }
      counts[t.category].total++
      if (!["تم الحل", "مغلقة"].includes(t.status)) counts[t.category].open++
    })
    return Object.entries(counts).sort((a, b) => b[1].total - a[1].total)
  }, [filteredTickets])

  // Priority distribution for pie
  const priorityPie = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredTickets.filter(t => !["تم الحل", "مغلقة"].includes(t.status)).forEach(t => {
      counts[t.priority] = (counts[t.priority] || 0) + 1
    })
    return [
      { name: "حرجة", value: counts["حرجة"] || 0, color: "hsl(var(--destructive))" },
      { name: "عالية", value: counts["عالية"] || 0, color: "hsl(var(--warning))" },
      { name: "متوسطة", value: counts["متوسطة"] || 0, color: "hsl(var(--chart-4))" },
      { name: "منخفضة", value: counts["منخفضة"] || 0, color: "hsl(var(--chart-2))" },
    ].filter(d => d.value > 0)
  }, [filteredTickets])

  // Team workload
  const techLoad = useMemo(() => {
    const load: Record<string, { active: number; resolved: number }> = {}
    filteredTickets.forEach(t => {
      const assigneeName = t.assignee || "غير معيّن"
      if (!load[assigneeName]) load[assigneeName] = { active: 0, resolved: 0 }
      if (["تم الحل", "مغلقة"].includes(t.status)) load[assigneeName].resolved++
      else load[assigneeName].active++
    })
    return Object.entries(load).sort((a, b) => b[1].active - a[1].active)
  }, [filteredTickets])

  // Recent tickets
  const recentTickets = useMemo(() =>
    [...filteredTickets].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5)
  , [filteredTickets])

  // Weekly trend - computed from real data (last 7 days)
  const weeklyTrend = useMemo(() => {
    const dayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
    const now = new Date()
    const days: { day: string; جديدة: number; محلولة: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i)
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate())
      const dayEnd = new Date(dayStart.getTime() + 86400000)
      const created = dbTickets.filter(t => {
        const c = new Date(t.createdAt); return c >= dayStart && c < dayEnd
      }).length
      const resolved = dbTickets.filter(t => {
        if (!t.resolvedAt) return false
        const r = new Date(t.resolvedAt); return r >= dayStart && r < dayEnd
      }).length
      days.push({ day: dayNames[dayStart.getDay()], جديدة: created, محلولة: resolved })
    }
    return days
  }, [dbTickets])

  // Response time trend - computed from real data
  const responseTrend = useMemo(() => {
    const dayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"]
    const now = new Date()
    const days: { day: string; avgResponse: number; slaTarget: number }[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i)
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate())
      const dayEnd = new Date(dayStart.getTime() + 86400000)
      const dayTickets = dbTickets.filter(t => {
        const c = new Date(t.createdAt); return c >= dayStart && c < dayEnd && t.responseTime != null
      })
      const avg = dayTickets.length > 0 ? dayTickets.reduce((a, t) => a + (t.responseTime || 0), 0) / dayTickets.length : 0
      days.push({ day: dayNames[dayStart.getDay()], avgResponse: Math.round(avg * 10) / 10, slaTarget: 2 })
    }
    return days
  }, [dbTickets])

  // Radar data - computed from real stats
  const radarData = useMemo(() => {
    return [
      { metric: "الجودة", value: stats.resolutionRate },
      { metric: "السرعة", value: stats.avgResponseTime > 0 ? Math.max(0, 100 - Math.round(stats.avgResponseTime * 10)) : 85 },
      { metric: "SLA", value: stats.slaCompliance },
      { metric: "الإنتاجية", value: stats.total > 0 ? Math.min(100, Math.round((stats.resolved / Math.max(stats.total, 1)) * 100)) : 0 },
      { metric: "التغطية", value: techLoad.length > 0 ? Math.min(100, Math.round((techLoad.filter(([, s]) => s.active > 0).length / techLoad.length) * 100)) : 0 },
    ]
  }, [stats, techLoad])

  // Category bar chart data
  const catChartData = useMemo(() =>
    catStats.map(([cat, s]) => ({ name: cat, مفتوحة: s.open, إجمالي: s.total }))
  , [catStats])

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (search) count++
    if (period !== "all") count++
    if (department !== "all") count++
    if (priority !== "all") count++
    if (category !== "all") count++
    if (status !== "all") count++
    if (assignee !== "all") count++
    return count
  }, [search, period, department, priority, category, status, assignee])

  // AI handler
  const handleAI = async (type: string) => {
    setAiLoading(true)
    try {
      const summary = filteredTickets.map(t =>
        `${t.ticketNumber}: ${t.title} | الحالة: ${t.status} | الأولوية: ${t.priority} | التصنيف: ${t.category} | الفني: ${t.assignee || "غير معيّن"} | القسم: ${t.department || "-"} | SLA متجاوز: ${isSlaBreached(t) ? "نعم" : "لا"}`
      ).join("\n")

      const prompts: Record<string, string> = {
        dashboard: "قدم ملخصاً تنفيذياً شاملاً لحالة الدعم الفني يتضمن:\n1) نظرة عامة على الوضع الحالي\n2) أهم المخاطر والتحديات\n3) تحليل أداء SLA\n4) أهم 5 توصيات عاجلة مرتبة حسب الأولوية\n5) مؤشرات الأداء الرئيسية مع تقييم",
        sla: "حلل أداء اتفاقية مستوى الخدمة (SLA) بالتفصيل:\n1) نسبة الالتزام لكل أولوية\n2) التذاكر المتجاوزة وأسبابها المحتملة\n3) اقتراحات لتحسين أوقات الاستجابة\n4) مقارنة مع معايير ITIL العالمية",
        team: "حلل أداء فريق الدعم الفني:\n1) توزيع العبء على الفنيين\n2) معدل إنجاز كل فني\n3) نقاط القوة والضعف\n4) اقتراحات لإعادة توزيع المهام\n5) خطة تطوير الكفاءات",
        predict: "بناءً على البيانات الحالية، قدم تحليلاً تنبؤياً:\n1) التذاكر المتوقعة الأسبوع القادم\n2) المشاكل المتكررة التي تحتاج حلول جذرية\n3) التوقعات الموسمية\n4) الاستثمارات الوقائية المقترحة",
      }

      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: { prompt: prompts[type] || prompts.dashboard, context: summary, type }
      })
      if (error) throw error
      setAiResult(data?.result || "")
      setShowAiSheet(true)
    } catch {
      toast.error("فشل في الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  const resetFilters = () => {
    setSearch(""); setPeriod("all"); setDepartment("all"); setPriority("all")
    setCategory("all"); setStatus("all"); setAssignee("all")
  }

  const handleExportCSV = () => {
    const headers = ["الرقم", "العنوان", "الحالة", "الأولوية", "التصنيف", "المسؤول", "القسم", "SLA"]
    const rows = filteredTickets.map(t => [
      t.ticketNumber, t.title, t.status, t.priority, t.category, t.assignee || "-", t.department || "-",
      isSlaBreached(t) ? "متجاوز" : "ضمن SLA"
    ])
    const csv = [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `it-dashboard-${new Date().toISOString().slice(0,10)}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  const handlePrint = () => {
    window.print()
    toast.success("تم إرسال الصفحة للطباعة")
  }

  return (
    <Layout title="لوحة تحكم الدعم الفني">
      <div className="p-4 md:p-6 space-y-5" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10">
              <Headphones className="h-6 w-6 text-info" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">لوحة تحكم الدعم الفني</h1>
              <p className="text-sm text-muted-foreground">نظرة شاملة على حالة الدعم التقني ومؤشرات الأداء</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportCSV}>
              <Download className="h-3.5 w-3.5" /> تصدير
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handlePrint}>
              <Printer className="h-3.5 w-3.5" /> طباعة
            </Button>
            <Button variant="outline" className="gap-2" onClick={() => handleAI("dashboard")} disabled={aiLoading}>
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-warning" />}
              {aiLoading ? "جاري التحليل..." : "تحليل ذكي"}
            </Button>
            <Button className="gap-2" onClick={() => navigate("/it/tickets")}>
              <Plus className="h-4 w-4" /> تذكرة جديدة
            </Button>
          </div>
        </div>

        {/* Advanced Filters */}
        <Card className="border-border/50">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">فلاتر البحث</span>
              {activeFiltersCount > 0 && (
                <Badge variant="secondary" className="text-[10px]">{activeFiltersCount} فلتر نشط</Badge>
              )}
              <div className="flex-1" />
              {activeFiltersCount > 0 && (
                <Button variant="ghost" size="sm" className="text-xs gap-1 text-destructive hover:text-destructive" onClick={resetFilters}>
                  <RefreshCw className="h-3 w-3" /> مسح الفلاتر
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              <div className="relative lg:col-span-1">
                <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="بحث..." className="pr-8 h-9 text-xs" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الفترة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الفترات</SelectItem>
                  <SelectItem value="today">اليوم</SelectItem>
                  <SelectItem value="week">هذا الأسبوع</SelectItem>
                  <SelectItem value="month">هذا الشهر</SelectItem>
                  <SelectItem value="quarter">هذا الربع</SelectItem>
                </SelectContent>
              </Select>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="القسم" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأقسام</SelectItem>
                  {allDepartments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={priority} onValueChange={setPriority}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأولويات</SelectItem>
                  {priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع التصنيفات</SelectItem>
                  {categoryList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="active">نشطة فقط</SelectItem>
                  <SelectItem value="جديدة">جديدة</SelectItem>
                  <SelectItem value="مفتوحة">مفتوحة</SelectItem>
                  <SelectItem value="قيد التنفيذ">قيد التنفيذ</SelectItem>
                  <SelectItem value="بانتظار الرد">بانتظار الرد</SelectItem>
                  <SelectItem value="تم الحل">تم الحل</SelectItem>
                  <SelectItem value="مغلقة">مغلقة</SelectItem>
                </SelectContent>
              </Select>
              <Select value={assignee} onValueChange={setAssignee}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="المسؤول" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الفنيين</SelectItem>
                  {allAssignees.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <div className="cursor-pointer" onClick={() => navigate("/it/tickets")}>
            <StatCard title="إجمالي التذاكر" value={stats.total} icon={BarChart3} variant="info" />
          </div>
          <div className="cursor-pointer" onClick={() => { setStatus("active"); navigate("/it/tickets/open") }}>
            <StatCard title="مفتوحة" value={stats.open} icon={AlertTriangle} variant="rose" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/it/tickets")}>
            <StatCard title="قيد المعالجة" value={stats.inProgress} icon={RefreshCw} variant="warning" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/it/tickets")}>
            <StatCard title="تم الحل" value={stats.resolved} icon={CheckCircle2} variant="success" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/it/tickets")}>
            <StatCard title="حرجة نشطة" value={stats.critical} icon={Zap} variant="rose" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/it/tickets/open")}>
            <StatCard title="تجاوز SLA" value={stats.breached} icon={Timer} variant="peach" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/it/tickets/reports")}>
            <StatCard title="معدل الحل" value={`${stats.resolutionRate}%`} icon={Target} variant="emerald" />
          </div>
          <div className="cursor-pointer" onClick={() => navigate("/it/tickets/reports")}>
            <StatCard title="متوسط الاستجابة" value={`${stats.avgResponseTime > 0 ? stats.avgResponseTime.toFixed(1) : "—"}س`} icon={ThumbsUp} variant="amber" />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid grid-cols-4 w-full bg-muted/50 backdrop-blur-sm border border-border/50 p-1 rounded-xl">
            {[
              { val: "overview", label: "نظرة عامة", icon: Activity },
              { val: "sla", label: "SLA والأداء", icon: Shield },
              { val: "team", label: "الفريق", icon: Users },
              { val: "analytics", label: "تحليلات متقدمة", icon: Brain },
            ].map(t => (
              <TabsTrigger key={t.val} value={t.val} className={cn(
                "gap-1.5 text-xs rounded-lg transition-all data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-md"
              )}>
                <t.icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Ticket Trend */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-chart-1" /> اتجاه التذاكر الأسبوعي
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={weeklyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} />
                      <RTooltip />
                      <Legend />
                      <Bar dataKey="جديدة" fill="hsl(var(--chart-4))" name="جديدة" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="محلولة" fill="hsl(var(--chart-2))" name="محلولة" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Priority Distribution Pie */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Target className="h-4 w-4 text-chart-3" /> توزيع الأولويات (النشطة)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {priorityPie.length > 0 ? (
                    <ResponsiveContainer width="100%" height={260}>
                      <PieChart>
                        <Pie data={priorityPie} cx="50%" cy="50%" outerRadius={90} innerRadius={45} dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}>
                          {priorityPie.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <RTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">لا توجد تذاكر نشطة</div>
                  )}
                </CardContent>
              </Card>

              {/* Category Distribution */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-chart-1" /> التذاكر حسب التصنيف
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={catChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
                      <RTooltip />
                      <Legend />
                      <Bar dataKey="مفتوحة" fill="hsl(var(--chart-4))" name="مفتوحة" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="إجمالي" fill="hsl(var(--chart-1))" name="إجمالي" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* KPI Radar */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Activity className="h-4 w-4 text-chart-2" /> مؤشرات الأداء الشامل
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                      <Radar name="الأداء" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.25} />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Recent Tickets */}
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-info" /> آخر التذاكر</CardTitle>
                  <Button variant="ghost" size="sm" className="gap-1 text-xs" onClick={() => navigate("/it/tickets")}>
                    عرض الكل <ArrowRight className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {recentTickets.map(t => (
                    <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors" onClick={() => navigate("/it/tickets")}>
                      <span className="font-mono text-xs text-primary font-medium min-w-[90px]">{t.ticketNumber}</span>
                      <span className="text-sm flex-1 truncate">{t.title}</span>
                      <Badge className={cn("text-[10px]", priorityColors[t.priority])}>{t.priority}</Badge>
                      <Badge className={cn("text-[10px]", statusColors[t.status])}>{t.status}</Badge>
                      <span className="text-[10px] text-muted-foreground hidden sm:inline">{t.assignee || "غير معيّن"}</span>
                      <span className="text-[10px] text-muted-foreground hidden md:inline">{timeAgo(t.createdAt)}</span>
                      {isSlaBreached(t) && !["تم الحل", "مغلقة"].includes(t.status) && (
                        <Badge variant="destructive" className="text-[9px]">SLA ⚠</Badge>
                      )}
                    </div>
                  ))}
                  {recentTickets.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">لا توجد تذاكر مطابقة للفلاتر المحددة</p>}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* SLA Tab */}
          <TabsContent value="sla" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={() => handleAI("sla")} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Brain className="h-3.5 w-3.5 text-warning" />}
                تحليل SLA بالذكاء الاصطناعي
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* SLA Compliance by Priority */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4 text-info" /> التزام SLA حسب الأولوية</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {(["حرجة", "عالية", "متوسطة", "منخفضة"] as const).map(p => {
                    const sla = slaByPriority[p]
                    const active = filteredTickets.filter(t => t.priority === p && !["تم الحل", "مغلقة"].includes(t.status))
                    const breached = active.filter(t => isSlaBreached(t)).length
                    const compliance = active.length > 0 ? Math.round(((active.length - breached) / active.length) * 100) : 100
                    return (
                      <div key={p} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge className={cn("text-[10px] w-14 justify-center", priorityColors[p])}>{p}</Badge>
                            <span className="text-[10px] text-muted-foreground">استجابة: {sla.response}س | حل: {sla.resolution}س</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={cn("text-xs font-bold", compliance >= 90 ? "text-success" : compliance >= 70 ? "text-warning" : "text-destructive")}>{compliance}%</span>
                            <span className="text-[10px] text-muted-foreground">({active.length} تذكرة)</span>
                          </div>
                        </div>
                        <Progress value={compliance} className="h-2" />
                      </div>
                    )
                  })}
                </CardContent>
              </Card>

              {/* Response Time Trend */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-chart-3" /> متوسط وقت الاستجابة (ساعة)</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={responseTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <RTooltip />
                      <Legend />
                      <Line type="monotone" dataKey="avgResponse" stroke="hsl(var(--chart-1))" strokeWidth={2} name="متوسط الاستجابة" dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="slaTarget" stroke="hsl(var(--chart-5))" strokeDasharray="5 5" strokeWidth={1} name="هدف SLA" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* SLA Matrix */}
              <Card className="border-border/50 lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /> مصفوفة SLA</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-right p-2 font-medium text-muted-foreground">الأولوية</th>
                          <th className="text-center p-2 font-medium text-muted-foreground">وقت الاستجابة</th>
                          <th className="text-center p-2 font-medium text-muted-foreground">وقت الحل</th>
                          <th className="text-center p-2 font-medium text-muted-foreground">تذاكر نشطة</th>
                          <th className="text-center p-2 font-medium text-muted-foreground">متجاوزة</th>
                          <th className="text-center p-2 font-medium text-muted-foreground">نسبة الالتزام</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(["حرجة", "عالية", "متوسطة", "منخفضة"] as const).map(p => {
                          const sla = slaByPriority[p]
                          const active = filteredTickets.filter(t => t.priority === p && !["تم الحل", "مغلقة"].includes(t.status))
                          const breached = active.filter(t => isSlaBreached(t)).length
                          const compliance = active.length > 0 ? Math.round(((active.length - breached) / active.length) * 100) : 100
                          return (
                            <tr key={p} className="border-b border-border/50 hover:bg-muted/30">
                              <td className="p-2"><Badge className={cn("text-[10px]", priorityColors[p])}>{p}</Badge></td>
                              <td className="text-center p-2">{sla.response} ساعة</td>
                              <td className="text-center p-2">{sla.resolution} ساعة</td>
                              <td className="text-center p-2 font-medium">{active.length}</td>
                              <td className="text-center p-2"><span className={breached > 0 ? "text-destructive font-bold" : "text-success"}>{breached}</span></td>
                              <td className="text-center p-2"><Badge className={cn("text-[10px]", compliance >= 90 ? "bg-success/15 text-success" : compliance >= 70 ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive")}>{compliance}%</Badge></td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Team Tab */}
          <TabsContent value="team" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={() => handleAI("team")} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Brain className="h-3.5 w-3.5 text-warning" />}
                تحليل أداء الفريق
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Team Performance Chart */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-chart-1" /> أداء الفنيين</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={techLoad.map(([name, s]) => ({ name, نشطة: s.active, محلولة: s.resolved }))} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={100} />
                      <RTooltip />
                      <Legend />
                      <Bar dataKey="نشطة" fill="hsl(var(--chart-4))" name="نشطة" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="محلولة" fill="hsl(var(--chart-2))" name="محلولة" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Team Cards */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-info" /> حمل العمل التفصيلي</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {techLoad.map(([name, s]) => {
                    const resolveRate = (s.active + s.resolved) > 0 ? Math.round((s.resolved / (s.active + s.resolved)) * 100) : 0
                    return (
                      <div key={name} className="p-3 rounded-lg border border-border/50 bg-muted/20 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">{name.charAt(0)}</div>
                            <div>
                              <p className="text-sm font-medium">{name}</p>
                              <p className="text-[10px] text-muted-foreground">{s.active} نشطة · {s.resolved} محلولة</p>
                            </div>
                          </div>
                          <Badge className={cn("text-[10px]", resolveRate >= 60 ? "bg-success/15 text-success" : "bg-warning/15 text-warning")}>{resolveRate}% إنجاز</Badge>
                        </div>
                        <Progress value={resolveRate} className="h-1.5" />
                      </div>
                    )
                  })}
                  {techLoad.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">لا توجد تذاكر</p>}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-4 mt-4">
            <div className="flex justify-end">
              <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={() => handleAI("predict")} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Brain className="h-3.5 w-3.5 text-warning" />}
                تحليل تنبؤي
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Summary Cards */}
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">ملخص الأداء</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { label: "معدل الحل", value: `${stats.resolutionRate}%`, color: stats.resolutionRate >= 70 ? "text-success" : "text-warning" },
                    { label: "التزام SLA", value: `${stats.slaCompliance}%`, color: stats.slaCompliance >= 90 ? "text-success" : "text-warning" },
                    { label: "متوسط الاستجابة", value: `${stats.avgResponseTime > 0 ? stats.avgResponseTime.toFixed(1) : "—"} ساعة`, color: stats.avgResponseTime <= 2 ? "text-success" : "text-warning" },
                    { label: "تذاكر حرجة", value: stats.critical, color: stats.critical === 0 ? "text-success" : "text-destructive" },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground">{item.label}</span>
                      <span className={cn("text-sm font-bold", item.color)}>{item.value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Category Details */}
              <Card className="border-border/50 lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Package className="h-4 w-4 text-chart-3" /> تفصيل التصنيفات</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {catStats.map(([cat, s]) => {
                    const Icon = catIcons[cat] || Tag
                    const pct = stats.total > 0 ? Math.round((s.total / stats.total) * 100) : 0
                    return (
                      <div key={cat} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => { setCategory(cat); setTab("overview") }}>
                        <div className="p-1.5 rounded-lg bg-primary/10"><Icon className="h-3.5 w-3.5 text-primary" /></div>
                        <span className="text-xs flex-1 font-medium">{cat}</span>
                        <span className="text-[10px] text-muted-foreground">{s.open} مفتوحة</span>
                        <Badge variant="secondary" className="text-[10px]">{s.total}</Badge>
                        <div className="w-20"><Progress value={pct} className="h-1.5" /></div>
                        <span className="text-[10px] text-muted-foreground w-8 text-left">{pct}%</span>
                      </div>
                    )
                  })}
                  {catStats.length === 0 && <p className="text-xs text-muted-foreground text-center py-6">لا توجد بيانات</p>}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* Quick Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: "التذاكر المفتوحة", desc: "عرض وإدارة التذاكر النشطة", icon: AlertTriangle, url: "/it/tickets/open", color: "text-destructive", bg: "bg-destructive/10" },
            { label: "تقارير الدعم", desc: "تقارير الأداء والتحليلات", icon: BarChart3, url: "/it/tickets/reports", color: "text-info", bg: "bg-info/10" },
            { label: "التجهيزات التقنية", desc: "سجل الأجهزة والمعدات", icon: Laptop, url: "/it/equipment", color: "text-primary", bg: "bg-primary/10" },
            { label: "المشاريع التقنية", desc: "متابعة المشاريع الجارية", icon: Activity, url: "/it/projects", color: "text-success", bg: "bg-success/10" },
          ].map((item, i) => (
            <Card key={i} className="border-border/50 hover:shadow-md transition-all cursor-pointer group" onClick={() => navigate(item.url)}>
              <CardContent className="p-4 text-center space-y-2">
                <div className={cn("p-3 rounded-xl mx-auto w-fit", item.bg)}>
                  <item.icon className={cn("h-6 w-6", item.color)} />
                </div>
                <p className="text-sm font-medium text-foreground">{item.label}</p>
                <p className="text-[10px] text-muted-foreground">{item.desc}</p>
                <ArrowRight className="h-3 w-3 mx-auto text-muted-foreground group-hover:text-primary transition-colors" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* AI Result Sheet */}
      <AIResultSheet
        open={showAiSheet}
        onOpenChange={setShowAiSheet}
        result={aiResult}
        title="تحليل الدعم الفني الذكي"
        loading={aiLoading}
      />
    </Layout>
  )
}
