import { useState, useMemo } from "react"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { format } from "date-fns"
import { Layout } from "@/components/Layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyTrips } from "@/hooks/useAcademyTrips"
import { useAcademyRoutes } from "@/hooks/useAcademyRoutes"
import { useAcademyTransportTickets } from "@/hooks/useAcademyTickets"
import { StatCard } from "@/components/StatCard"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import {
  BarChart3, Sparkles, Loader2, Printer, Bus, MapPin, Users,
  TrendingUp, TrendingDown, Clock, AlertTriangle, CheckCircle2,
  UserCheck, Star, FileText, ClipboardCheck, Calendar as CalendarIcon,
  ShieldCheck, Gauge, Route, Timer, Fuel, Target, Award
} from "lucide-react"
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RTooltip, ResponsiveContainer, Legend, LineChart, Line,
  RadialBarChart, RadialBar, AreaChart, Area
} from "recharts"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

// ─── Period Types ───
type PeriodType = "daily" | "weekly" | "monthly" | "quarterly" | "custom"

// ─── Mock KPI Data per Period ───
const kpiByPeriod: Record<string, {
  onTime: number; attendance: number; slaCompliance: number
  totalTrips: number; totalStudents: number; openTickets: number
  avgDelay: number; fuelEfficiency: number; safetyScore: number
  vehicleReadiness: number; parentSatisfaction: number; driverPerformance: number
}> = {
  daily: { onTime: 88, attendance: 96, slaCompliance: 95, totalTrips: 12, totalStudents: 185, openTickets: 1, avgDelay: 3.2, fuelEfficiency: 92, safetyScore: 97, vehicleReadiness: 100, parentSatisfaction: 4.6, driverPerformance: 93 },
  weekly: { onTime: 85, attendance: 95, slaCompliance: 92, totalTrips: 58, totalStudents: 185, openTickets: 3, avgDelay: 4.1, fuelEfficiency: 89, safetyScore: 95, vehicleReadiness: 96, parentSatisfaction: 4.4, driverPerformance: 91 },
  monthly: { onTime: 83, attendance: 94, slaCompliance: 90, totalTrips: 240, totalStudents: 185, openTickets: 8, avgDelay: 4.8, fuelEfficiency: 87, safetyScore: 94, vehicleReadiness: 94, parentSatisfaction: 4.3, driverPerformance: 89 },
  quarterly: { onTime: 82, attendance: 93, slaCompliance: 88, totalTrips: 720, totalStudents: 185, openTickets: 22, avgDelay: 5.1, fuelEfficiency: 86, safetyScore: 93, vehicleReadiness: 93, parentSatisfaction: 4.2, driverPerformance: 88 },
}

// ─── Chart Data ───
const dailyOnTimeData = [
  { day: "الأحد", onTime: 90, delayed: 8, late: 2 },
  { day: "الاثنين", onTime: 85, delayed: 10, late: 5 },
  { day: "الثلاثاء", onTime: 88, delayed: 9, late: 3 },
  { day: "الأربعاء", onTime: 92, delayed: 6, late: 2 },
  { day: "الخميس", onTime: 82, delayed: 12, late: 6 },
]

const weeklyTrendData = [
  { week: "الأسبوع 1", التزام: 82, حضور: 95, سلامة: 96 },
  { week: "الأسبوع 2", التزام: 85, حضور: 96, سلامة: 97 },
  { week: "الأسبوع 3", التزام: 88, حضور: 94, سلامة: 95 },
  { week: "الأسبوع 4", التزام: 85, حضور: 97, سلامة: 98 },
]

const routePerformance = [
  { route: "الشمالي", trips: 30, onTime: 90, students: 45, incidents: 1, rating: 4.5, delay: 2.1 },
  { route: "الجنوبي", trips: 28, onTime: 78, students: 38, incidents: 3, rating: 3.8, delay: 6.2 },
]

const ticketsByType = [
  { type: "تأخر حافلة", count: 5, color: "#ef4444" },
  { type: "سلوك سائق", count: 2, color: "#f59e0b" },
  { type: "عطل فني", count: 3, color: "#3b82f6" },
  { type: "شكوى ولي أمر", count: 1, color: "#8b5cf6" },
]

const attendanceTrend = [
  { day: "الأحد", حاضر: 178, غائب: 7 },
  { day: "الاثنين", حاضر: 180, غائب: 5 },
  { day: "الثلاثاء", حاضر: 175, غائب: 10 },
  { day: "الأربعاء", حاضر: 182, غائب: 3 },
  { day: "الخميس", حاضر: 170, غائب: 15 },
]

const driverScores = [
  { name: "سعد القحطاني", trips: 30, onTime: 93, safety: 98, rating: 4.7, academy: "أكاديمية البنين" },
  { name: "فهد العتيبي", trips: 28, onTime: 76, safety: 88, rating: 3.5, academy: "أكاديمية البنات" },
]

const monthlyFinancial = [
  { month: "يناير", invoiced: 45000, paid: 42000 },
  { month: "فبراير", invoiced: 48000, paid: 48000 },
  { month: "مارس", invoiced: 52000, paid: 38000 },
]

const slaData = [
  { category: "بلاغات طارئة", target: 2, actual: 1.5, compliance: 100 },
  { category: "بلاغات عالية", target: 4, actual: 3.2, compliance: 95 },
  { category: "بلاغات عادية", target: 8, actual: 7.5, compliance: 90 },
  { category: "استثناءات", target: 24, actual: 18, compliance: 100 },
]

// ─── Workflow ───
const reportWorkflow = [
  { key: "collect", label: "جمع البيانات", responsible: "النظام" },
  { key: "process", label: "معالجة وتحليل", responsible: "مسؤول التشغيل" },
  { key: "review", label: "مراجعة", responsible: "مشرف النقل" },
  { key: "approve", label: "اعتماد", responsible: "مدير الأكاديمية" },
  { key: "distribute", label: "توزيع", responsible: "النظام" },
]

export default function TransportReports() {
  const [tab, setTab] = useState("overview")
  const [period, setPeriod] = useState<PeriodType>("weekly")
  const [academy, setAcademy] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>()
  const [dateTo, setDateTo] = useState<Date | undefined>()
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Live data
  const { trips } = useAcademyTrips()
  const { routes } = useAcademyRoutes()
  const { tickets } = useAcademyTransportTickets()

  const liveKpi = useMemo(() => {
    const total = trips.length
    const onTime = trips.filter(t => t.on_time_status === "في الوقت" || t.on_time_status === "on_time").length
    const openTickets = tickets.filter(t => t.status !== "مغلق" && t.status !== "مكتمل").length
    const activeRoutes = routes.filter(r => r.is_active).length
    const totalStudents = trips.reduce((s, t) => s + (t.students_expected || 0), 0)
    const boardedStudents = trips.reduce((s, t) => s + (t.students_boarded || 0), 0)
    return {
      onTime: total > 0 ? Math.round((onTime / total) * 100) : 0,
      attendance: totalStudents > 0 ? Math.round((boardedStudents / totalStudents) * 100) : 0,
      totalTrips: total,
      openTickets,
      activeRoutes,
    }
  }, [trips, routes, tickets])

  const kpi = { ...kpiByPeriod[period === "custom" ? "weekly" : period], onTime: liveKpi.onTime, attendance: liveKpi.attendance, totalTrips: liveKpi.totalTrips, openTickets: liveKpi.openTickets }

  const periodLabel: Record<PeriodType, string> = {
    daily: "يومي", weekly: "أسبوعي", monthly: "شهري", quarterly: "ربع سنوي", custom: "مخصص"
  }

  const handleAIAnalysis = async (type: string) => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const context = {
        period: periodLabel[period],
        academy: academy === "all" ? "جميع الأكاديميات" : academy,
        kpi, routePerformance, driverScores, slaData, ticketsByType,
        dateRange: dateFrom && dateTo ? `${format(dateFrom, "yyyy-MM-dd")} إلى ${format(dateTo, "yyyy-MM-dd")}` : "غير محدد",
      }
      const { data, error } = await supabase.functions.invoke("academy-trips-ai", {
        body: { type, context }
      })
      if (error) {
        if (error.message?.includes("429")) toast.error("تم تجاوز حد الطلبات، حاول لاحقاً")
        else if (error.message?.includes("402")) toast.error("يرجى إضافة رصيد")
        else toast.error("حدث خطأ أثناء التحليل")
        setAiResult("فشل التحليل"); return
      }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل") }
    finally { setAiLoading(false) }
  }

  const handlePrint = (title: string, formCode: string) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .date{color:#666;font-size:13px}
    .form-code{background:#f0f9f0;padding:4px 12px;border-radius:4px;font-size:12px;color:#1a5632}
    .kpi{display:inline-block;border:1px solid #ddd;border-radius:8px;padding:12px 20px;margin:5px;text-align:center}
    .kpi-value{font-size:24px;font-weight:bold;color:#1a5632}
    .kpi-label{font-size:11px;color:#666}
    .section{margin-top:30px}
    .section-title{font-size:16px;font-weight:bold;color:#1a5632;margin-bottom:10px;border-right:4px solid #d4af37;padding-right:10px}
    @media print{body{padding:20px}}</style></head>
    <body>
    <div class="header"><span class="logo">جمعية أبناء الخيرية</span><div><span class="form-code">${formCode}</span><br/><span class="date">${new Date().toLocaleDateString("ar-SA")}</span></div></div>
    <h1>${title}</h1>
    <p>الفترة: ${periodLabel[period]} | الأكاديمية: ${academy === "all" ? "جميع الأكاديميات" : academy}${dateFrom ? ` | من: ${format(dateFrom, "yyyy-MM-dd")}` : ""}${dateTo ? ` | إلى: ${format(dateTo, "yyyy-MM-dd")}` : ""}</p>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin:20px 0">
      <div class="kpi"><div class="kpi-value">${kpi.onTime}%</div><div class="kpi-label">الالتزام بالمواعيد</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.attendance}%</div><div class="kpi-label">معدل الحضور</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.slaCompliance}%</div><div class="kpi-label">التزام SLA</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.totalTrips}</div><div class="kpi-label">إجمالي الرحلات</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.vehicleReadiness}%</div><div class="kpi-label">جاهزية المركبات</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.safetyScore}%</div><div class="kpi-label">مؤشر السلامة</div></div>
    </div>
    <div class="section"><div class="section-title">أداء المسارات</div>
    <table><tr><th>المسار</th><th>الرحلات</th><th>الالتزام</th><th>الطلاب</th><th>الحوادث</th><th>متوسط التأخير</th><th>التقييم</th></tr>
    ${routePerformance.map(r => `<tr><td>${r.route}</td><td>${r.trips}</td><td>${r.onTime}%</td><td>${r.students}</td><td>${r.incidents}</td><td>${r.delay} د</td><td>${r.rating}/5</td></tr>`).join("")}</table></div>
    <div class="section"><div class="section-title">أداء السائقين</div>
    <table><tr><th>السائق</th><th>الأكاديمية</th><th>الرحلات</th><th>الالتزام</th><th>السلامة</th><th>التقييم</th></tr>
    ${driverScores.map(d => `<tr><td>${d.name}</td><td>${d.academy}</td><td>${d.trips}</td><td>${d.onTime}%</td><td>${d.safety}%</td><td>${d.rating}/5</td></tr>`).join("")}</table></div>
    <div class="section"><div class="section-title">التزام SLA</div>
    <table><tr><th>الفئة</th><th>الهدف (ساعة)</th><th>الفعلي (ساعة)</th><th>نسبة الالتزام</th></tr>
    ${slaData.map(s => `<tr><td>${s.category}</td><td>${s.target}</td><td>${s.actual}</td><td>${s.compliance}%</td></tr>`).join("")}</table></div>
    <div style="margin-top:40px;text-align:center;color:#999;font-size:11px">تم إنشاء هذا التقرير آلياً بواسطة نظام إدارة النقل - ${formCode}</div>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const getScoreColor = (v: number, t = 90) => v >= t ? "text-emerald-600" : v >= t - 10 ? "text-amber-600" : "text-red-600"
  const getScoreBadge = (v: number, t = 90) => v >= t ? "bg-emerald-100 text-emerald-700" : v >= t - 10 ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"

  return (
    <Layout title="التقارير والمؤشرات - النقل" subtitle="تقارير الأداء التشغيلي والمؤشرات الدورية لإدارة النقل">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق التقارير" stages={reportWorkflow} />

        {/* Filters Bar */}
        <Card className="shadow-sm">
          <CardContent className="py-3 px-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">الفترة:</span>
                <Select value={period} onValueChange={(v) => setPeriod(v as PeriodType)}>
                  <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">يومي</SelectItem>
                    <SelectItem value="weekly">أسبوعي</SelectItem>
                    <SelectItem value="monthly">شهري</SelectItem>
                    <SelectItem value="quarterly">ربع سنوي</SelectItem>
                    <SelectItem value="custom">فترة مخصصة</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">الأكاديمية:</span>
                <Select value={academy} onValueChange={setAcademy}>
                  <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الأكاديميات</SelectItem>
                    <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                    <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {(period === "custom" || period === "monthly" || period === "quarterly") && (
                <>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("h-8 text-xs gap-1", !dateFrom && "text-muted-foreground")}>
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {dateFrom ? format(dateFrom, "yyyy-MM-dd") : "من تاريخ"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("h-8 text-xs gap-1", !dateTo && "text-muted-foreground")}>
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {dateTo ? format(dateTo, "yyyy-MM-dd") : "إلى تاريخ"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                </>
              )}

              <div className="flex-1" />
              <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={() => handlePrint(`تقرير أداء النقل - ${periodLabel[period]}`, "AC-RPT-TR")}>
                <Printer className="h-3.5 w-3.5" /> طباعة
              </Button>
              <Button size="sm" className="h-8 text-xs gap-1 bg-primary" onClick={() => handleAIAnalysis("transport_performance_analysis")}>
                <Sparkles className="h-3.5 w-3.5" /> تحليل ذكي
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="الالتزام بالمواعيد" value={`${kpi.onTime}%`} icon={Clock} variant="emerald" subtitle={`الهدف: 90% | الفترة: ${periodLabel[period]}`} />
          <StatCard title="معدل الحضور" value={`${kpi.attendance}%`} icon={UserCheck} variant="blue" subtitle={`${kpi.totalStudents} طالب مسجل`} />
          <StatCard title="إجمالي الرحلات" value={kpi.totalTrips} icon={Bus} variant="violet" subtitle={`متوسط التأخير: ${kpi.avgDelay} د`} />
          <StatCard title="التزام SLA" value={`${kpi.slaCompliance}%`} icon={ShieldCheck} variant="teal" subtitle={`${kpi.openTickets} بلاغ مفتوح`} />
          <StatCard title="جاهزية المركبات" value={`${kpi.vehicleReadiness}%`} icon={Gauge} variant="amber" subtitle={`كفاءة الوقود: ${kpi.fuelEfficiency}%`} />
          <StatCard title="مؤشر السلامة" value={`${kpi.safetyScore}%`} icon={ShieldCheck} variant="rose" subtitle={`أداء السائقين: ${kpi.driverPerformance}%`} />
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} dir="rtl">
          <TabsList className="grid grid-cols-5 w-full bg-card/80 backdrop-blur border shadow-sm p-1 rounded-xl">
            <TabsTrigger value="overview" className="gap-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"><BarChart3 className="h-3.5 w-3.5" /> نظرة عامة</TabsTrigger>
            <TabsTrigger value="routes" className="gap-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"><Route className="h-3.5 w-3.5" /> أداء المسارات</TabsTrigger>
            <TabsTrigger value="drivers" className="gap-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"><Users className="h-3.5 w-3.5" /> أداء السائقين</TabsTrigger>
            <TabsTrigger value="sla" className="gap-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"><Target className="h-3.5 w-3.5" /> SLA والبلاغات</TabsTrigger>
            <TabsTrigger value="financial" className="gap-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg"><FileText className="h-3.5 w-3.5" /> مالي</TabsTrigger>
          </TabsList>

          {/* ══════════ Overview ══════════ */}
          <TabsContent value="overview">
            <div className="space-y-4 mt-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> اتجاهات الأداء الأسبوعية</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={weeklyTrendData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" />
                      <YAxis domain={[70, 100]} />
                      <RTooltip />
                      <Legend />
                      <Line type="monotone" dataKey="التزام" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="حضور" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="سلامة" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> الالتزام بالمواعيد اليومي</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={dailyOnTimeData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <RTooltip />
                        <Legend />
                        <Bar dataKey="onTime" name="في الوقت %" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="delayed" name="تأخير بسيط %" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="late" name="تأخير كبير %" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-sm flex items-center gap-2"><UserCheck className="h-4 w-4 text-primary" /> حضور الطلاب اليومي</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={240}>
                      <AreaChart data={attendanceTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <RTooltip />
                        <Legend />
                        <Area type="monotone" dataKey="حاضر" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                        <Area type="monotone" dataKey="غائب" stroke="#ef4444" fill="#ef4444" fillOpacity={0.3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleAIAnalysis("overview_analysis")}>
                <Sparkles className="h-3.5 w-3.5" /> تحليل شامل بالذكاء الاصطناعي
              </Button>
            </div>
          </TabsContent>

          {/* ══════════ Route Performance ══════════ */}
          <TabsContent value="routes">
            <div className="space-y-4 mt-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Route className="h-4 w-4 text-primary" /> مقارنة أداء المسارات</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={routePerformance} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} />
                      <YAxis type="category" dataKey="route" width={80} />
                      <RTooltip />
                      <Legend />
                      <Bar dataKey="onTime" name="الالتزام %" fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm">تفاصيل أداء المسارات</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>المسار</TableHead><TableHead>الرحلات</TableHead><TableHead>الطلاب</TableHead>
                        <TableHead>الالتزام</TableHead><TableHead>متوسط التأخير</TableHead><TableHead>الحوادث</TableHead><TableHead>التقييم</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {routePerformance.map(r => (
                        <TableRow key={r.route}>
                          <TableCell className="font-bold">{r.route}</TableCell>
                          <TableCell>{r.trips}</TableCell>
                          <TableCell>{r.students}</TableCell>
                          <TableCell><Badge className={getScoreBadge(r.onTime)}>{r.onTime}%</Badge></TableCell>
                          <TableCell>{r.delay} دقيقة</TableCell>
                          <TableCell><Badge variant={r.incidents > 2 ? "destructive" : "secondary"}>{r.incidents}</Badge></TableCell>
                          <TableCell><Star className="h-4 w-4 text-amber-400 inline" /> {r.rating}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleAIAnalysis("route_performance_analysis")}>
                <Sparkles className="h-3.5 w-3.5" /> تحليل أداء المسارات بالذكاء الاصطناعي
              </Button>
            </div>
          </TabsContent>

          {/* ══════════ Driver Performance ══════════ */}
          <TabsContent value="drivers">
            <div className="space-y-4 mt-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> تقييم أداء السائقين</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>السائق</TableHead><TableHead>الأكاديمية</TableHead><TableHead>الرحلات</TableHead>
                        <TableHead>الالتزام</TableHead><TableHead>السلامة</TableHead><TableHead>التقييم العام</TableHead><TableHead>الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {driverScores.map(d => (
                        <TableRow key={d.name}>
                          <TableCell className="font-bold">{d.name}</TableCell>
                          <TableCell><Badge variant="outline">{d.academy}</Badge></TableCell>
                          <TableCell>{d.trips}</TableCell>
                          <TableCell><Badge className={getScoreBadge(d.onTime)}>{d.onTime}%</Badge></TableCell>
                          <TableCell><Badge className={getScoreBadge(d.safety)}>{d.safety}%</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Star className="h-4 w-4 text-amber-400" />
                              <span className="font-bold">{d.rating}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {d.rating >= 4 ? <Badge className="bg-emerald-100 text-emerald-700">ممتاز</Badge>
                              : d.rating >= 3 ? <Badge className="bg-amber-100 text-amber-700">يحتاج تحسين</Badge>
                              : <Badge className="bg-red-100 text-red-700">ضعيف</Badge>}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle className="text-sm">مقارنة الالتزام بين السائقين</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={driverScores}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis domain={[0, 100]} />
                        <RTooltip />
                        <Legend />
                        <Bar dataKey="onTime" name="الالتزام %" fill="#10b981" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="safety" name="السلامة %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-sm">توزيع تقييمات السائقين</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie
                          data={[
                            { name: "ممتاز (4+)", value: driverScores.filter(d => d.rating >= 4).length, color: "#10b981" },
                            { name: "يحتاج تحسين", value: driverScores.filter(d => d.rating >= 3 && d.rating < 4).length, color: "#f59e0b" },
                            { name: "ضعيف", value: driverScores.filter(d => d.rating < 3).length, color: "#ef4444" },
                          ].filter(d => d.value > 0)}
                          cx="50%" cy="50%" outerRadius={80} dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {[
                            { color: "#10b981" }, { color: "#f59e0b" }, { color: "#ef4444" }
                          ].map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <RTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleAIAnalysis("driver_performance_analysis")}>
                <Sparkles className="h-3.5 w-3.5" /> تحليل أداء السائقين بالذكاء الاصطناعي
              </Button>
            </div>
          </TabsContent>

          {/* ══════════ SLA & Tickets ══════════ */}
          <TabsContent value="sla">
            <div className="space-y-4 mt-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> مصفوفة التزام SLA</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>فئة البلاغ</TableHead><TableHead>الوقت المستهدف (ساعة)</TableHead>
                        <TableHead>الفعلي (ساعة)</TableHead><TableHead>نسبة الالتزام</TableHead><TableHead>الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {slaData.map(s => (
                        <TableRow key={s.category}>
                          <TableCell className="font-bold">{s.category}</TableCell>
                          <TableCell>{s.target}</TableCell>
                          <TableCell>{s.actual}</TableCell>
                          <TableCell><Badge className={getScoreBadge(s.compliance)}>{s.compliance}%</Badge></TableCell>
                          <TableCell>
                            {s.compliance >= 95 ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <AlertTriangle className="h-4 w-4 text-amber-500" />}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle className="text-sm">توزيع البلاغات حسب النوع</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={240}>
                      <PieChart>
                        <Pie data={ticketsByType} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="count" label={({ type, count }) => `${type}: ${count}`}>
                          {ticketsByType.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <RTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-sm">أوقات الاستجابة مقابل الهدف</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={240}>
                      <BarChart data={slaData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="category" />
                        <YAxis />
                        <RTooltip />
                        <Legend />
                        <Bar dataKey="target" name="الهدف (ساعة)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="actual" name="الفعلي (ساعة)" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleAIAnalysis("sla_analysis")}>
                <Sparkles className="h-3.5 w-3.5" /> تحليل SLA والبلاغات بالذكاء الاصطناعي
              </Button>
            </div>
          </TabsContent>

          {/* ══════════ Financial ══════════ */}
          <TabsContent value="financial">
            <div className="space-y-4 mt-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> الفواتير والتحصيل الشهري</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={monthlyFinancial}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <RTooltip formatter={(v: number) => `${v.toLocaleString("ar-SA")} ر.س`} />
                      <Legend />
                      <Bar dataKey="invoiced" name="المفوتر" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="paid" name="المحصّل" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-sm">ملخص مالي</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: "إجمالي المفوتر", value: "145,000 ر.س", icon: FileText, color: "text-blue-600" },
                      { label: "إجمالي المحصّل", value: "128,000 ر.س", icon: CheckCircle2, color: "text-emerald-600" },
                      { label: "المستحق", value: "17,000 ر.س", icon: AlertTriangle, color: "text-amber-600" },
                      { label: "نسبة التحصيل", value: "88%", icon: TrendingUp, color: "text-emerald-600" },
                    ].map(f => (
                      <div key={f.label} className="text-center p-3 rounded-xl border">
                        <f.icon className={`h-5 w-5 mx-auto mb-1 ${f.color}`} />
                        <p className="text-lg font-extrabold text-foreground">{f.value}</p>
                        <p className="text-[10px] text-muted-foreground">{f.label}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleAIAnalysis("financial_analysis")}>
                <Sparkles className="h-3.5 w-3.5" /> تحليل مالي بالذكاء الاصطناعي
              </Button>
            </div>
          </TabsContent>
        </Tabs>

        {/* Quick Reports */}
        <Card>
          <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Printer className="h-4 w-4 text-primary" /> التقارير السريعة</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "تقرير يومي", icon: CalendarIcon, code: "AC-RPT-D" },
                { label: "تقرير أسبوعي", icon: BarChart3, code: "AC-RPT-W" },
                { label: "تقرير شهري", icon: FileText, code: "AC-RPT-M" },
                { label: "تقرير ربع سنوي", icon: Award, code: "AC-RPT-Q" },
              ].map(r => (
                <Button key={r.code} variant="outline" className="h-16 flex flex-col gap-1" onClick={() => handlePrint(`${r.label} - النقل`, r.code)}>
                  <r.icon className="h-5 w-5 text-primary" />
                  <span className="text-xs">{r.label}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* AI Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} result={aiResult} loading={aiLoading} title="تحليل أداء النقل" />
      </div>
    </Layout>
  )
}
