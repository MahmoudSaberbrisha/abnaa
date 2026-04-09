import { useState, useMemo } from "react"
import { format } from "date-fns"
import { ar } from "date-fns/locale"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyMealDeliveries, useAcademyMealInvoices } from "@/hooks/useAcademyMeals"
import { useAcademyMealTickets } from "@/hooks/useAcademyTickets"
import {
  BarChart3, UtensilsCrossed, ShieldCheck, Receipt, AlertTriangle,
  Sparkles, Calendar as CalendarIcon, Printer, TrendingUp, CheckCircle2,
  Thermometer, DollarSign, Star, Search, RotateCcw, FileText,
  Users, Clock, ThumbsUp, Package, ArrowUpRight, ArrowDownRight
} from "lucide-react"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, Legend, PieChart, Pie, Cell, LineChart, Line, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, AreaChart, Area
} from "recharts"

// ─── Types ───
type PeriodType = "daily" | "weekly" | "monthly" | "quarterly" | "custom"

type ReportRecord = {
  id: string; reportNumber: string; title: string; type: string
  period: string; academy: string; generatedDate: string
  generatedBy: string; status: string; summary: string
  keyFindings: string[]; recommendations: string[]
}

// ─── Workflow ───
const reportWorkflow = [
  { key: "collect", label: "جمع البيانات", desc: "تجميع البيانات من كافة المصادر", responsible: "النظام" },
  { key: "process", label: "معالجة وتحليل", desc: "تحليل البيانات وحساب المؤشرات", responsible: "مسؤول التشغيل" },
  { key: "review", label: "مراجعة", desc: "مراجعة التقرير والتحقق من الدقة", responsible: "مشرف التغذية" },
  { key: "approve", label: "اعتماد", desc: "اعتماد التقرير النهائي", responsible: "مدير الأكاديمية" },
  { key: "distribute", label: "توزيع", desc: "توزيع التقرير للجهات المعنية", responsible: "النظام" },
]

// ─── KPI Data by Period ───
const kpiByPeriod: Record<string, {
  totalMeals: number; compliance: number; avgTemp: number; onTimeDelivery: number
  tickets: number; rejections: number; totalCost: number; satisfaction: number
  dispensingRate: number; wasteRate: number; coverageRate: number; avgDeliveryTime: number
}> = {
  daily: { totalMeals: 215, compliance: 95, avgTemp: 64.5, onTimeDelivery: 92, tickets: 1, rejections: 0, totalCost: 2580, satisfaction: 4.5, dispensingRate: 97, wasteRate: 3, coverageRate: 98, avgDeliveryTime: 12 },
  weekly: { totalMeals: 1075, compliance: 93, avgTemp: 63.8, onTimeDelivery: 88, tickets: 3, rejections: 1, totalCost: 12900, satisfaction: 4.3, dispensingRate: 95, wasteRate: 5, coverageRate: 96, avgDeliveryTime: 14 },
  monthly: { totalMeals: 4300, compliance: 91, avgTemp: 63.2, onTimeDelivery: 85, tickets: 8, rejections: 2, totalCost: 51600, satisfaction: 4.2, dispensingRate: 93, wasteRate: 7, coverageRate: 94, avgDeliveryTime: 15 },
  quarterly: { totalMeals: 12900, compliance: 90, avgTemp: 63.5, onTimeDelivery: 86, tickets: 22, rejections: 5, totalCost: 154800, satisfaction: 4.1, dispensingRate: 92, wasteRate: 8, coverageRate: 93, avgDeliveryTime: 16 },
}

// ─── Chart Data ───
const qualityData = [
  { name: "مطابق", value: 90, color: "hsl(var(--chart-2))" },
  { name: "ملاحظات بسيطة", value: 7, color: "hsl(var(--chart-4))" },
  { name: "مرفوض", value: 3, color: "hsl(var(--chart-5))" },
]

const weeklyDeliveries = [
  { day: "الأحد", onTime: 95, delayed: 5, rejected: 0 },
  { day: "الاثنين", delayed: 8, onTime: 90, rejected: 2 },
  { day: "الثلاثاء", onTime: 88, delayed: 10, rejected: 2 },
  { day: "الأربعاء", onTime: 96, delayed: 4, rejected: 0 },
  { day: "الخميس", onTime: 85, delayed: 12, rejected: 3 },
]

const temperatureTrend = [
  { day: "الأحد", بنين: 65, بنات: 64, المعيار: 63 },
  { day: "الاثنين", بنين: 64, بنات: 62, المعيار: 63 },
  { day: "الثلاثاء", بنين: 66, بنات: 65, المعيار: 63 },
  { day: "الأربعاء", بنين: 63, بنات: 61, المعيار: 63 },
  { day: "الخميس", بنين: 65, بنات: 63, المعيار: 63 },
]

const supplierPerformance = [
  { supplier: "شركة الغذاء المتكامل", deliveries: 40, onTime: 88, quality: 92, complaints: 3, rating: 4.2, cost: 51600 },
  { supplier: "شركة الوجبات الصحية", deliveries: 15, onTime: 94, quality: 96, complaints: 1, rating: 4.6, cost: 19200 },
]

const monthlyFinancial = [
  { month: "يناير", invoiced: 52000, paid: 52000, deductions: 480 },
  { month: "فبراير", invoiced: 48000, paid: 47400, deductions: 600 },
  { month: "مارس", invoiced: 29670, paid: 0, deductions: 0 },
]

const dispensingByStage = [
  { stage: "ابتدائي", total: 120, dispensed: 115, absent: 5, waste: 3 },
  { stage: "متوسط", total: 80, dispensed: 76, absent: 4, waste: 2 },
  { stage: "ثانوي", total: 60, dispensed: 57, absent: 3, waste: 1 },
]

const radarData = [
  { metric: "الجودة", value: 92 },
  { metric: "الالتزام", value: 88 },
  { metric: "الحرارة", value: 85 },
  { metric: "الرضا", value: 84 },
  { metric: "التغطية", value: 96 },
  { metric: "التوريد", value: 90 },
]

const ticketTrend = [
  { week: "أسبوع 1", opened: 3, resolved: 2, pending: 1 },
  { week: "أسبوع 2", opened: 2, resolved: 3, pending: 0 },
  { week: "أسبوع 3", opened: 4, resolved: 3, pending: 1 },
  { week: "أسبوع 4", opened: 1, resolved: 2, pending: 0 },
]

// ─── Mock Reports ───
const initReports = (): ReportRecord[] => [
  {
    id: "RPT-001", reportNumber: "AC-ML-RPT-2026-001",
    title: "تقرير أداء التغذية الأسبوعي",
    type: "أسبوعي", period: "9 - 13 مارس 2026",
    academy: "أكاديمية البنين", generatedDate: "2026-03-14",
    generatedBy: "النظام", status: "معتمد",
    summary: "أداء التغذية خلال الأسبوع الثاني من مارس كان ضمن المعايير المقبولة مع بعض الملاحظات البسيطة على التوريد",
    keyFindings: ["نسبة المطابقة 93%", "تأخير توريد يومين من 5", "درجة حرارة أقل من المعيار يوم الأربعاء"],
    recommendations: ["متابعة المورد بشأن مواعيد التسليم", "تعزيز رقابة الحرارة عند الاستلام"],
  },
  {
    id: "RPT-002", reportNumber: "AC-ML-RPT-2026-002",
    title: "تقرير الجودة الشهري - فبراير",
    type: "شهري", period: "1 - 28 فبراير 2026",
    academy: "الكل", generatedDate: "2026-03-02",
    generatedBy: "أحمد السالم", status: "مسودة",
    summary: "تقرير شامل لجودة الوجبات خلال شهر فبراير يتضمن تحليل HACCP ومؤشرات الأداء التشغيلي",
    keyFindings: ["91% نسبة مطابقة شاملة", "8 بلاغات جودة", "خصم 600 ر.س من المورد"],
    recommendations: ["تحديث قائمة فحص HACCP", "إضافة نقطة فحص ثانية للحرارة"],
  },
]

// ─── Helpers ───
const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "معتمد": "bg-emerald-100 text-emerald-700",
    "مسودة": "bg-slate-100 text-slate-700",
    "قيد المراجعة": "bg-blue-100 text-blue-700",
    "مرفوض": "bg-rose-100 text-rose-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

const periodLabel: Record<PeriodType, string> = {
  daily: "يومي", weekly: "أسبوعي", monthly: "شهري", quarterly: "ربع سنوي", custom: "مخصص",
}

export default function MealReports() {
  const [tab, setTab] = useState("overview")
  const [period, setPeriod] = useState<PeriodType>("weekly")
  const [academy, setAcademy] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>()
  const [dateTo, setDateTo] = useState<Date | undefined>()
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")

  // Live data
  const { deliveries } = useAcademyMealDeliveries()
  const { invoices } = useAcademyMealInvoices()
  const { tickets: mealTickets } = useAcademyMealTickets()

  const liveKpi = useMemo(() => {
    const total = deliveries.length
    const compliant = deliveries.filter(d => d.quality_check === "مطابق" || d.quality_check === "جيد").length
    const rejected = deliveries.filter(d => d.quality_check === "مرفوض").length
    const temps = deliveries.map(d => parseFloat(d.temperature || "0")).filter(t => t > 0)
    const avgTemp = temps.length > 0 ? Math.round((temps.reduce((s, t) => s + t, 0) / temps.length) * 10) / 10 : 0
    const openTickets = mealTickets.filter(t => t.status !== "مغلق" && t.status !== "مكتمل").length
    const totalCost = invoices.reduce((s, i) => s + (i.grand_total || 0), 0)
    return {
      totalMeals: deliveries.reduce((s, d) => s + (d.received_qty || 0), 0),
      compliance: total > 0 ? Math.round((compliant / total) * 100) : 0,
      avgTemp,
      tickets: openTickets,
      rejections: rejected,
      totalCost,
    }
  }, [deliveries, invoices, mealTickets])

  // Reports state
  const [reports, setReports] = useState(initReports)
  const [selectedReport, setSelectedReport] = useState<ReportRecord | null>(null)

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const kpi = { ...kpiByPeriod[period === "custom" ? "weekly" : period], totalMeals: liveKpi.totalMeals, compliance: liveKpi.compliance, avgTemp: liveKpi.avgTemp, tickets: liveKpi.tickets, rejections: liveKpi.rejections, totalCost: liveKpi.totalCost }

  // Filter reports
  const filteredReports = useMemo(() => {
    let list = [...reports]
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(r => r.reportNumber.toLowerCase().includes(q) || r.title.includes(q))
    }
    if (filterType !== "all") list = list.filter(r => r.type === filterType)
    if (filterStatus !== "all") list = list.filter(r => r.status === filterStatus)
    if (academy !== "all") list = list.filter(r => r.academy === academy || r.academy === "الكل")
    return list
  }, [reports, search, filterType, filterStatus, academy])

  const resetFilters = () => {
    setSearch(""); setFilterType("all"); setFilterStatus("all"); setAcademy("all")
    setDateFrom(undefined); setDateTo(undefined)
  }

  const getScoreColor = (v: number, t = 90) =>
    v >= t ? "text-emerald-600" : v >= t - 10 ? "text-amber-600" : "text-red-600"

  const getScoreBg = (v: number, t = 90) =>
    v >= t ? "bg-emerald-100 text-emerald-700" : v >= t - 10 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700"

  // AI handler
  const handleAI = async (type: string) => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-meals-ai", {
        body: {
          type,
          context: {
            period: periodLabel[period], academy,
            kpi, qualityData, supplierPerformance, monthlyFinancial,
            dispensingByStage, ticketTrend, radarData,
            reports: reports.map(r => ({ number: r.reportNumber, title: r.title, type: r.type, status: r.status, findings: r.keyFindings })),
          },
        },
      })
      if (error) throw new Error("فشل التحليل")
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch (e: any) {
      setAiResult(`⚠️ خطأ: ${e.message}`)
      toast.error("فشل التحليل الذكي")
    } finally { setAiLoading(false) }
  }

  // Approve report
  const handleApproveReport = (rpt: ReportRecord) => {
    setReports(prev => prev.map(r => r.id === rpt.id ? { ...r, status: "معتمد" } : r))
    toast.success(`تم اعتماد التقرير ${rpt.reportNumber}`)
    if (selectedReport?.id === rpt.id) setSelectedReport(prev => prev ? { ...prev, status: "معتمد" } : null)
  }

  // Print
  const handlePrint = (title: string, formCode: string) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .form-code{background:#f0f9f0;padding:4px 12px;border-radius:4px;font-size:12px;color:#1a5632}
    .kpi{display:inline-block;border:1px solid #ddd;border-radius:8px;padding:12px 20px;margin:5px;text-align:center}
    .kpi-value{font-size:24px;font-weight:bold;color:#1a5632}
    .kpi-label{font-size:11px;color:#666}
    @media print{body{padding:20px}}</style></head>
    <body>
    <div class="header"><span class="logo">جمعية أبناء الخيرية</span><div><span class="form-code">${formCode}</span><br/><span style="color:#666;font-size:13px">${new Date().toLocaleDateString("ar-SA")}</span></div></div>
    <h1>${title}</h1>
    <p>الفترة: ${periodLabel[period]} | الأكاديمية: ${academy === "all" ? "الكل" : academy}</p>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin:20px 0">
      <div class="kpi"><div class="kpi-value">${kpi.totalMeals.toLocaleString()}</div><div class="kpi-label">إجمالي الوجبات</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.compliance}%</div><div class="kpi-label">نسبة المطابقة</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.avgTemp}°C</div><div class="kpi-label">متوسط الحرارة</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.onTimeDelivery}%</div><div class="kpi-label">التوريد بالوقت</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.dispensingRate}%</div><div class="kpi-label">نسبة الصرف</div></div>
      <div class="kpi"><div class="kpi-value">${kpi.wasteRate}%</div><div class="kpi-label">نسبة الهدر</div></div>
    </div>
    <table><tr><th>المورد</th><th>التوريدات</th><th>الالتزام</th><th>الجودة</th><th>الشكاوى</th><th>التقييم</th><th>التكلفة</th></tr>
    ${supplierPerformance.map(s => `<tr><td>${s.supplier}</td><td>${s.deliveries}</td><td>${s.onTime}%</td><td>${s.quality}%</td><td>${s.complaints}</td><td>${s.rating}/5</td><td>${s.cost.toLocaleString()} ر.س</td></tr>`).join("")}</table>
    <h2 style="margin-top:30px;color:#1a5632">صرف الوجبات حسب المرحلة</h2>
    <table><tr><th>المرحلة</th><th>الإجمالي</th><th>المنصرف</th><th>الغياب</th><th>الهدر</th></tr>
    ${dispensingByStage.map(d => `<tr><td>${d.stage}</td><td>${d.total}</td><td>${d.dispensed}</td><td>${d.absent}</td><td>${d.waste}</td></tr>`).join("")}</table>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  // Trend indicators
  const getTrend = (val: number, target: number) => {
    if (val >= target) return { icon: ArrowUpRight, color: "text-emerald-600", label: "جيد" }
    return { icon: ArrowDownRight, color: "text-rose-600", label: "يحتاج تحسين" }
  }

  return (
    <Layout title="التقارير والمؤشرات - التغذية" subtitle="تقارير الأداء التشغيلي ومؤشرات جودة الوجبات">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق التقارير (AC-ML-05)" stages={reportWorkflow} />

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
                    <SelectItem value="custom">مخصص</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">الأكاديمية:</span>
                <Select value={academy} onValueChange={setAcademy}>
                  <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="أكاديمية البنين">البنين</SelectItem>
                    <SelectItem value="أكاديمية البنات">البنات</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {period === "custom" && (
                <>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("h-8 text-xs gap-1", dateFrom && "text-foreground")}>
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من تاريخ"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} locale={ar} initialFocus className="p-3 pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("h-8 text-xs gap-1", dateTo && "text-foreground")}>
                        <CalendarIcon className="h-3.5 w-3.5" />
                        {dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى تاريخ"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar mode="single" selected={dateTo} onSelect={setDateTo} locale={ar} initialFocus className="p-3 pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                </>
              )}
              <div className="flex items-center gap-2 mr-auto">
                <Button size="sm" variant="outline" className="h-8 gap-1 text-xs" onClick={() => handleAI("overview_analysis")} disabled={aiLoading}>
                  <Sparkles className="h-3.5 w-3.5" /> {aiLoading ? "جارٍ..." : "تحليل شامل"}
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1 text-xs" onClick={() => handlePrint("تقرير التغذية الشامل", "AC-ML-RPT")}>
                  <Printer className="h-3.5 w-3.5" /> طباعة
                </Button>
                <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1 text-xs h-8">
                  <RotateCcw className="h-3 w-3" /> إعادة
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPIs - 2 rows */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="إجمالي الوجبات" value={kpi.totalMeals.toLocaleString()} icon={UtensilsCrossed} variant="primary" subtitle={periodLabel[period]} />
          <StatCard title="نسبة المطابقة HACCP" value={`${kpi.compliance}%`} icon={ShieldCheck} variant="green" subtitle="معيار الجودة" />
          <StatCard title="متوسط الحرارة" value={`${kpi.avgTemp}°C`} icon={Thermometer} variant={kpi.avgTemp >= 63 ? "sky" : "rose"} subtitle="المعيار ≥63°C" />
          <StatCard title="التوريد بالوقت" value={`${kpi.onTimeDelivery}%`} icon={Clock} variant="blue" subtitle="نسبة الالتزام" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="نسبة الصرف" value={`${kpi.dispensingRate}%`} icon={Package} variant="violet" subtitle="تغطية التوزيع" />
          <StatCard title="نسبة الهدر" value={`${kpi.wasteRate}%`} icon={AlertTriangle} variant="amber" subtitle="وجبات غير مصروفة" />
          <StatCard title="إجمالي التكلفة" value={`${kpi.totalCost.toLocaleString()}`} icon={DollarSign} variant="emerald" subtitle="ر.س" />
          <StatCard title="رضا المستفيدين" value={`${kpi.satisfaction}/5`} icon={Star} variant="rose" subtitle={`${(kpi.satisfaction * 20).toFixed(0)}%`} />
        </div>

        {/* Tabs */}
        <Tabs value={tab} onValueChange={setTab} dir="rtl">
          <TabsList className="grid grid-cols-5 w-full gap-1 bg-transparent h-auto p-0">
            {[
              { v: "overview", label: "نظرة عامة", icon: BarChart3 },
              { v: "quality", label: "الجودة", icon: ShieldCheck },
              { v: "supplier", label: "أداء الموردين", icon: Star },
              { v: "financial", label: "المالية", icon: DollarSign },
              { v: "reports", label: "التقارير", icon: FileText },
            ].map(t => (
              <TabsTrigger key={t.v} value={t.v} className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow border rounded-lg px-2 py-2 flex items-center gap-1.5 transition-all hover:scale-[1.02] text-xs">
                <t.icon className="h-3.5 w-3.5" />
                <span className="font-medium">{t.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          {/* ═══ Overview Tab ═══ */}
          <TabsContent value="overview" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Delivery Trend */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center justify-between">
                    اتجاه التوريدات الأسبوعي
                    <Button size="sm" variant="ghost" onClick={() => handleAI("overview_analysis")} className="gap-1 text-xs"><Sparkles className="h-3.5 w-3.5" /> تحليل</Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={weeklyDeliveries}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <RTooltip />
                      <Legend />
                      <Bar dataKey="onTime" fill="hsl(var(--chart-2))" name="بالوقت" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="delayed" fill="hsl(var(--chart-4))" name="متأخر" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="rejected" fill="hsl(var(--chart-5))" name="مرفوض" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Temperature Trend */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">اتجاه درجات الحرارة</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={temperatureTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} domain={[55, 70]} />
                      <RTooltip />
                      <Legend />
                      <Line type="monotone" dataKey="بنين" stroke="hsl(var(--chart-1))" strokeWidth={2} />
                      <Line type="monotone" dataKey="بنات" stroke="hsl(var(--chart-3))" strokeWidth={2} />
                      <Line type="monotone" dataKey="المعيار" stroke="hsl(var(--chart-5))" strokeDasharray="5 5" strokeWidth={1} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Radar Performance */}
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">مؤشرات الأداء الشامل</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <RadarChart data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                      <Radar name="الأداء" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Dispensing by Stage */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center justify-between">
                    الصرف حسب المرحلة
                    <Button size="sm" variant="ghost" onClick={() => handleAI("dispensing_analysis")} className="gap-1 text-xs"><Sparkles className="h-3.5 w-3.5" /> تحليل</Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={dispensingByStage}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <RTooltip />
                      <Legend />
                      <Bar dataKey="dispensed" fill="hsl(var(--chart-2))" name="منصرف" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="absent" fill="hsl(var(--chart-4))" name="غياب" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="waste" fill="hsl(var(--chart-5))" name="هدر" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ═══ Quality Tab ═══ */}
          <TabsContent value="quality" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center justify-between">
                    توزيع نتائج فحص الجودة HACCP
                    <Button size="sm" variant="ghost" onClick={() => handleAI("quality_report")} className="gap-1 text-xs"><Sparkles className="h-3.5 w-3.5" /> تحليل</Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={qualityData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                        {qualityData.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <RTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">مؤشرات الجودة الرئيسية</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { label: "نسبة المطابقة HACCP", value: kpi.compliance, target: 95, unit: "%" },
                      { label: "متوسط الحرارة", value: kpi.avgTemp, target: 63, unit: "°C" },
                      { label: "التوريد بالوقت", value: kpi.onTimeDelivery, target: 90, unit: "%" },
                      { label: "رضا المستفيدين", value: kpi.satisfaction * 20, target: 80, unit: "%" },
                      { label: "نسبة تغطية الصرف", value: kpi.coverageRate, target: 95, unit: "%" },
                      { label: "نسبة الهدر (↓ أفضل)", value: 100 - kpi.wasteRate, target: 92, unit: "%" },
                    ].map(m => {
                      const trend = getTrend(m.value, m.target)
                      return (
                        <div key={m.label} className="flex items-center justify-between">
                          <span className="text-sm">{m.label}</span>
                          <div className="flex items-center gap-2">
                            <Badge className={getScoreBg(m.value, m.target)}>{m.value}{m.unit}</Badge>
                            <trend.icon className={cn("h-3.5 w-3.5", trend.color)} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Ticket Trend */}
              <Card className="md:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center justify-between">
                    اتجاه البلاغات والشكاوى
                    <Button size="sm" variant="ghost" onClick={() => handleAI("ticket_analysis")} className="gap-1 text-xs"><Sparkles className="h-3.5 w-3.5" /> تحليل</Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <AreaChart data={ticketTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <RTooltip />
                      <Legend />
                      <Area type="monotone" dataKey="opened" fill="hsl(var(--chart-5))" stroke="hsl(var(--chart-5))" fillOpacity={0.2} name="مفتوحة" />
                      <Area type="monotone" dataKey="resolved" fill="hsl(var(--chart-2))" stroke="hsl(var(--chart-2))" fillOpacity={0.2} name="محلولة" />
                      <Area type="monotone" dataKey="pending" fill="hsl(var(--chart-4))" stroke="hsl(var(--chart-4))" fillOpacity={0.2} name="معلقة" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ═══ Supplier Tab ═══ */}
          <TabsContent value="supplier" className="space-y-4 mt-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center justify-between">
                  تقييم أداء الموردين
                  <Button size="sm" variant="ghost" onClick={() => handleAI("supplier_analysis")} className="gap-1 text-xs"><Sparkles className="h-3.5 w-3.5" /> تحليل</Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>المورد</TableHead>
                      <TableHead>التوريدات</TableHead>
                      <TableHead>الالتزام</TableHead>
                      <TableHead>الجودة</TableHead>
                      <TableHead>الشكاوى</TableHead>
                      <TableHead>التكلفة</TableHead>
                      <TableHead>التقييم</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supplierPerformance.map(s => (
                      <TableRow key={s.supplier}>
                        <TableCell className="font-medium text-sm">{s.supplier}</TableCell>
                        <TableCell className="font-mono text-sm">{s.deliveries}</TableCell>
                        <TableCell><Badge className={getScoreBg(s.onTime)}>{s.onTime}%</Badge></TableCell>
                        <TableCell><Badge className={getScoreBg(s.quality)}>{s.quality}%</Badge></TableCell>
                        <TableCell className="font-mono text-sm">{s.complaints}</TableCell>
                        <TableCell className="font-mono text-sm">{s.cost.toLocaleString()} ر.س</TableCell>
                        <TableCell><Badge variant="outline" className="gap-1">{s.rating}/5 ⭐</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Supplier Comparison Chart */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">مقارنة أداء الموردين</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={supplierPerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="supplier" tick={{ fontSize: 10 }} width={140} />
                    <RTooltip />
                    <Legend />
                    <Bar dataKey="onTime" fill="hsl(var(--chart-1))" name="الالتزام %" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="quality" fill="hsl(var(--chart-2))" name="الجودة %" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ Financial Tab ═══ */}
          <TabsContent value="financial" className="space-y-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center justify-between">
                    الفواتير والسداد الشهري
                    <Button size="sm" variant="ghost" onClick={() => handleAI("financial_analysis")} className="gap-1 text-xs"><Sparkles className="h-3.5 w-3.5" /> تحليل</Button>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={monthlyFinancial}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <RTooltip />
                      <Legend />
                      <Bar dataKey="invoiced" fill="hsl(var(--chart-1))" name="المُفوتر" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="paid" fill="hsl(var(--chart-2))" name="المسدد" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">ملخص مالي</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>الشهر</TableHead>
                        <TableHead>المُفوتر</TableHead>
                        <TableHead>المسدد</TableHead>
                        <TableHead>الخصومات</TableHead>
                        <TableHead>نسبة السداد</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {monthlyFinancial.map(m => (
                        <TableRow key={m.month}>
                          <TableCell className="font-medium">{m.month}</TableCell>
                          <TableCell className="font-mono text-sm">{m.invoiced.toLocaleString()}</TableCell>
                          <TableCell className="font-mono text-sm text-emerald-600">{m.paid.toLocaleString()}</TableCell>
                          <TableCell className="font-mono text-sm text-rose-600">{m.deductions > 0 ? `-${m.deductions.toLocaleString()}` : "—"}</TableCell>
                          <TableCell>
                            <Badge className={getScoreBg(m.invoiced > 0 ? (m.paid / m.invoiced) * 100 : 0)}>
                              {m.invoiced > 0 ? `${((m.paid / m.invoiced) * 100).toFixed(0)}%` : "0%"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ═══ Reports Tab ═══ */}
          <TabsContent value="reports" className="space-y-4 mt-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base flex items-center gap-2"><FileText className="h-5 w-5 text-primary" /> سجل التقارير</CardTitle>
                  <Button size="sm" variant="outline" onClick={() => handleAI("overview_analysis")} disabled={aiLoading} className="gap-1">
                    <Sparkles className="h-3.5 w-3.5" /> {aiLoading ? "جارٍ..." : "تحليل شامل"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث برقم التقرير أو العنوان..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
                  </div>
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-[120px] h-9 text-xs"><SelectValue placeholder="النوع" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الأنواع</SelectItem>
                      <SelectItem value="يومي">يومي</SelectItem>
                      <SelectItem value="أسبوعي">أسبوعي</SelectItem>
                      <SelectItem value="شهري">شهري</SelectItem>
                      <SelectItem value="ربع سنوي">ربع سنوي</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[120px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الحالات</SelectItem>
                      <SelectItem value="مسودة">مسودة</SelectItem>
                      <SelectItem value="قيد المراجعة">قيد المراجعة</SelectItem>
                      <SelectItem value="معتمد">معتمد</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1 text-xs"><RotateCcw className="h-3 w-3" /> إعادة</Button>
                </div>

                {filteredReports.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">لا توجد تقارير مطابقة للفلتر</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>رقم التقرير</TableHead>
                        <TableHead>العنوان</TableHead>
                        <TableHead>النوع</TableHead>
                        <TableHead>الفترة</TableHead>
                        <TableHead>الأكاديمية</TableHead>
                        <TableHead>التاريخ</TableHead>
                        <TableHead>الحالة</TableHead>
                        <TableHead>إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReports.map(rpt => (
                        <TableRow key={rpt.id} className={rpt.status === "معتمد" ? "bg-emerald-50/40" : ""}>
                          <TableCell className="font-mono text-xs font-bold text-primary">{rpt.reportNumber}</TableCell>
                          <TableCell className="text-sm">{rpt.title}</TableCell>
                          <TableCell><Badge variant="outline" className="text-xs">{rpt.type}</Badge></TableCell>
                          <TableCell className="text-xs">{rpt.period}</TableCell>
                          <TableCell className="text-xs">{rpt.academy}</TableCell>
                          <TableCell className="text-xs">{rpt.generatedDate}</TableCell>
                          <TableCell><Badge className={statusColor(rpt.status)}>{rpt.status}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setSelectedReport(rpt)}>عرض</Button>
                              {rpt.status === "مسودة" && (
                                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs gap-1" onClick={() => handleApproveReport(rpt)}>
                                  <ThumbsUp className="h-3 w-3" /> اعتماد
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Report Detail Sheet */}
        <Sheet open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل التقرير {selectedReport?.reportNumber}</SheetTitle></SheetHeader>
            {selectedReport && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> بيانات التقرير</h3>
                    {[
                      ["رقم التقرير", selectedReport.reportNumber],
                      ["العنوان", selectedReport.title],
                      ["النوع", selectedReport.type],
                      ["الفترة", selectedReport.period],
                      ["الأكاديمية", selectedReport.academy],
                      ["تاريخ الإنشاء", selectedReport.generatedDate],
                      ["أنشئ بواسطة", selectedReport.generatedBy],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span>
                        <span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                    <div className="flex justify-between pt-1">
                      <span className="text-xs text-muted-foreground">الحالة</span>
                      <Badge className={statusColor(selectedReport.status)}>{selectedReport.status}</Badge>
                    </div>
                  </div>

                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">2</span> ملخص التقرير</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{selectedReport.summary}</p>
                  </div>

                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">3</span> النتائج الرئيسية</h3>
                    <ul className="space-y-1.5">
                      {selectedReport.keyFindings.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">4</span> التوصيات</h3>
                    <ul className="space-y-1.5">
                      {selectedReport.recommendations.map((r, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm">
                          <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-500 shrink-0" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col gap-2">
                    {selectedReport.status === "مسودة" && (
                      <Button size="sm" className="w-full gap-1" onClick={() => handleApproveReport(selectedReport)}>
                        <ThumbsUp className="h-4 w-4" /> اعتماد التقرير
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handlePrint(selectedReport.title, "AC-ML-RPT")}>
                      <Printer className="h-4 w-4" /> طباعة التقرير
                    </Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* AI Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} loading={aiLoading} result={aiResult} title="تحليل ذكي — تقارير التغذية" />
      </div>
    </Layout>
  )
}
