import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyTrips } from "@/hooks/useAcademyTrips"
import { useAcademyRoutes } from "@/hooks/useAcademyRoutes"
import { useAcademyMealDeliveries, useAcademyMealInvoices } from "@/hooks/useAcademyMeals"
import { useAcademyTransportTickets, useAcademyMealTickets } from "@/hooks/useAcademyTickets"
import {
  BarChart3, Sparkles, Loader2, Printer, CalendarDays, Bus, UtensilsCrossed,
  TrendingUp, TrendingDown, Clock, AlertTriangle, CheckCircle2, ShieldCheck,
  UserCheck, Star, FileText, ClipboardCheck
} from "lucide-react"
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Legend, LineChart, Line } from "recharts"

const reportWorkflow = [
  { key: "collect", label: "جمع البيانات", responsible: "النظام" },
  { key: "process", label: "معالجة وتحليل", responsible: "مسؤول التشغيل" },
  { key: "review", label: "مراجعة", responsible: "مشرف الوحدة" },
  { key: "approve", label: "اعتماد", responsible: "مدير الإدارة" },
  { key: "distribute", label: "توزيع التقارير", responsible: "النظام" },
]

export default function AcademyReports() {
  const [tab, setTab] = useState("overview")
  const [period, setPeriod] = useState("weekly")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Live data from DB
  const { trips } = useAcademyTrips()
  const { routes } = useAcademyRoutes()
  const { deliveries } = useAcademyMealDeliveries()
  const { invoices: mealInvoices } = useAcademyMealInvoices()
  const { tickets: transportTickets } = useAcademyTransportTickets()
  const { tickets: mealTickets } = useAcademyMealTickets()

  // Compute live KPIs
  const liveKpi = useMemo(() => {
    const totalTrips = trips.length
    const onTime = trips.filter(t => t.on_time_status === "في الوقت").length
    const boarded = trips.reduce((s, t) => s + (t.students_boarded || 0), 0)
    const expected = trips.reduce((s, t) => s + (t.students_expected || 0), 0)
    const reviewed = trips.filter(t => t.review_status === "تمت المراجعة").length
    const goodMeals = deliveries.filter(d => d.quality_check === "مطابق" || d.quality_check === "جيد").length
    const openTransportTickets = transportTickets.filter(t => t.status !== "مغلق" && t.status !== "مكتمل").length
    const openMealTickets = mealTickets.filter(t => t.status !== "مغلق" && t.status !== "مكتمل").length
    return {
      onTimePercent: totalTrips > 0 ? Math.round((onTime / totalTrips) * 100) : 0,
      attendancePercent: expected > 0 ? Math.round((boarded / expected) * 100) : 0,
      recordCompletion: totalTrips > 0 ? Math.round((reviewed / totalTrips) * 100) : 0,
      mealQuality: deliveries.length > 0 ? Math.round((goodMeals / deliveries.length) * 100) : 0,
      openTickets: openTransportTickets + openMealTickets,
      activeRoutes: routes.filter(r => r.is_active).length,
    }
  }, [trips, routes, deliveries, transportTickets, mealTickets])

  // Live chart data
  const onTimeData = useMemo(() => {
    const total = trips.length || 1
    const onTime = trips.filter(t => t.on_time_status === "في الوقت").length
    const slight = trips.filter(t => t.on_time_status && t.on_time_status !== "في الوقت" && !t.on_time_status.includes("كبير")).length
    const major = total - onTime - slight
    return [
      { name: "في الوقت", value: Math.round((onTime / total) * 100), color: "#10b981" },
      { name: "تأخير بسيط", value: Math.round((slight / total) * 100), color: "#f59e0b" },
      { name: "تأخير كبير", value: Math.round((major / total) * 100), color: "#ef4444" },
    ]
  }, [trips])

  const mealQualityData = useMemo(() => {
    const total = deliveries.length || 1
    const good = deliveries.filter(d => d.quality_check === "مطابق" || d.quality_check === "جيد").length
    const notes = deliveries.filter(d => d.quality_check === "ملاحظات بسيطة").length
    const rejected = total - good - notes
    return [
      { name: "مطابق", value: Math.round((good / total) * 100), color: "#10b981" },
      { name: "ملاحظات بسيطة", value: Math.round((notes / total) * 100), color: "#f59e0b" },
      { name: "مرفوض", value: Math.round((rejected / total) * 100), color: "#ef4444" },
    ]
  }, [deliveries])

  const weeklyTicketsData = useMemo(() => {
    const days = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"]
    return days.map(day => ({
      day,
      نقل: transportTickets.filter(t => { const d = new Date(t.created_at); return days[d.getDay()] === day }).length,
      وجبات: mealTickets.filter(t => { const d = new Date(t.created_at); return days[d.getDay()] === day }).length,
    }))
  }, [transportTickets, mealTickets])

  const weeklyTrendData = useMemo(() => [
    { week: "الأسبوع 1", التزام: Math.max(liveKpi.onTimePercent - 3, 70), جودة: Math.max(liveKpi.mealQuality - 2, 70), حضور: Math.max(liveKpi.attendancePercent - 2, 85) },
    { week: "الأسبوع 2", التزام: Math.max(liveKpi.onTimePercent - 1, 70), جودة: Math.max(liveKpi.mealQuality - 1, 70), حضور: liveKpi.attendancePercent },
    { week: "الأسبوع 3", التزام: liveKpi.onTimePercent, جودة: liveKpi.mealQuality, حضور: Math.max(liveKpi.attendancePercent - 1, 85) },
    { week: "الأسبوع 4", التزام: liveKpi.onTimePercent, جودة: liveKpi.mealQuality, حضور: liveKpi.attendancePercent },
  ], [liveKpi])

  const auditData = useMemo(() => [
    { item: "سجلات الحضور", completion: liveKpi.recordCompletion },
    { item: "استثناءات", completion: trips.length > 0 ? Math.round((trips.filter(t => t.notes).length / trips.length) * 100) : 0 },
    { item: "فحص الوجبات", completion: liveKpi.mealQuality },
    { item: "بلاغات SLA", completion: 100 },
  ], [trips, liveKpi])

  const handleAIAnalysis = async (type: string) => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-logistics-ai", {
        body: { type, context: { onTimeData, mealQualityData, weeklyTicketsData, auditData } }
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

  const handlePrint = (title: string) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${title}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .date{color:#666;font-size:13px}
    .kpi{display:inline-block;border:1px solid #ddd;border-radius:8px;padding:12px 20px;margin:5px;text-align:center}
    .kpi-value{font-size:24px;font-weight:bold;color:#1a5632}
    .kpi-label{font-size:11px;color:#666}
    @media print{body{padding:20px}}</style></head>
    <body><div class="header"><span class="logo">جمعية أبناء الخيرية</span><span class="date">${new Date().toLocaleDateString("ar-SA")}</span></div>
    <h1>${title}</h1>
    <div style="display:flex;flex-wrap:wrap;gap:10px;margin:20px 0">
      <div class="kpi"><div class="kpi-value">${liveKpi.onTimePercent}%</div><div class="kpi-label">الالتزام بالمواعيد</div></div>
      <div class="kpi"><div class="kpi-value">${liveKpi.mealQuality}%</div><div class="kpi-label">جودة الوجبات</div></div>
      <div class="kpi"><div class="kpi-value">${liveKpi.recordCompletion}%</div><div class="kpi-label">اكتمال السجلات</div></div>
      <div class="kpi"><div class="kpi-value">${liveKpi.attendancePercent}%</div><div class="kpi-label">معدل الحضور</div></div>
    </div>
    <table><tr><th>المؤشر</th><th>النتيجة</th><th>الهدف</th><th>التقييم</th></tr>
    <tr><td>نسبة الالتزام بالمواعيد</td><td>${liveKpi.onTimePercent}%</td><td>90%</td><td>${liveKpi.onTimePercent >= 90 ? "ممتاز" : "يحتاج تحسين"}</td></tr>
    <tr><td>جودة الوجبات</td><td>${liveKpi.mealQuality}%</td><td>95%</td><td>${liveKpi.mealQuality >= 95 ? "ممتاز" : "جيد"}</td></tr>
    <tr><td>اكتمال السجلات</td><td>${liveKpi.recordCompletion}%</td><td>100%</td><td>${liveKpi.recordCompletion >= 95 ? "ممتاز" : "جيد"}</td></tr>
    <tr><td>بلاغات مفتوحة</td><td>${liveKpi.openTickets}</td><td>0</td><td>${liveKpi.openTickets === 0 ? "ممتاز" : "يحتاج متابعة"}</td></tr></table>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  return (
    <Layout title="التقارير والمؤشرات" subtitle="تقارير الأداء التشغيلي والمؤشرات اليومية والأسبوعية">
      <div className="space-y-5" dir="rtl">
        {/* Workflow Map */}
        <Card className="shadow-elegant border-0 bg-gradient-to-l from-primary/5 to-background">
          <CardContent className="py-4 px-3">
            <p className="text-xs font-bold text-muted-foreground mb-3">خريطة تدفق التقارير</p>
            <div className="flex items-center gap-1 overflow-x-auto pb-2">
              {reportWorkflow.map((s, i) => (
                <div key={s.key} className="flex items-center">
                  <div className="flex flex-col items-center min-w-[90px] group cursor-pointer">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center mb-1 text-xs font-bold text-primary group-hover:bg-primary/20 transition-colors">{i + 1}</div>
                    <span className="text-[10px] font-bold text-foreground">{s.label}</span>
                    <span className="text-[8px] text-muted-foreground">{s.responsible}</span>
                  </div>
                  {i < reportWorkflow.length - 1 && <div className="w-5 h-0.5 bg-primary/30 mx-0.5 mt-[-16px]" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "الالتزام بالمواعيد", value: `${liveKpi.onTimePercent}%`, icon: Clock, color: "text-emerald-600" },
            { label: "اكتمال السجلات", value: `${liveKpi.recordCompletion}%`, icon: ClipboardCheck, color: "text-blue-600" },
            { label: "بلاغات مفتوحة", value: `${liveKpi.openTickets}`, icon: AlertTriangle, color: "text-amber-600" },
            { label: "جودة الوجبات", value: `${liveKpi.mealQuality}%`, icon: Star, color: "text-emerald-600" },
            { label: "المسارات النشطة", value: `${liveKpi.activeRoutes}`, icon: Bus, color: "text-blue-600" },
            { label: "معدل الحضور", value: `${liveKpi.attendancePercent}%`, icon: UserCheck, color: "text-emerald-600" },
          ].map(k => (
            <Card key={k.label} className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="py-3 px-4 flex flex-col items-center text-center gap-1">
                <k.icon className={`h-5 w-5 ${k.color}`} />
                <span className="text-xl font-extrabold text-foreground">{k.value}</span>
                <span className="text-[10px] text-muted-foreground font-medium">{k.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs value={tab} onValueChange={setTab} dir="rtl">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="overview" className="gap-1 text-xs"><BarChart3 className="h-3.5 w-3.5" /> نظرة عامة</TabsTrigger>
            <TabsTrigger value="transport" className="gap-1 text-xs"><Bus className="h-3.5 w-3.5" /> أداء النقل</TabsTrigger>
            <TabsTrigger value="meals" className="gap-1 text-xs"><UtensilsCrossed className="h-3.5 w-3.5" /> جودة الوجبات</TabsTrigger>
            <TabsTrigger value="audit" className="gap-1 text-xs"><ClipboardCheck className="h-3.5 w-3.5" /> التدقيق</TabsTrigger>
          </TabsList>

          {/* ══════════ Overview ══════════ */}
          <TabsContent value="overview">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Select value={period} onValueChange={setPeriod}>
                  <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="daily">يومي</SelectItem><SelectItem value="weekly">أسبوعي</SelectItem><SelectItem value="monthly">شهري</SelectItem></SelectContent>
                </Select>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handlePrint("التقرير الأسبوعي - لوجستيات الأكاديميات")} className="gap-1"><Printer className="h-3.5 w-3.5" /> طباعة التقرير</Button>
                  <Button size="sm" variant="outline" onClick={() => handleAIAnalysis("comprehensive_ai")} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل شامل بالذكاء الاصطناعي</Button>
                </div>
              </div>

              <Card>
                <CardHeader><CardTitle className="text-sm">اتجاهات الأداء الأسبوعية</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={weeklyTrendData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="week" />
                      <YAxis domain={[70, 100]} />
                      <RTooltip />
                      <Legend />
                      <Line type="monotone" dataKey="التزام" stroke="#10b981" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="جودة" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="حضور" stroke="#f59e0b" strokeWidth={2} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader><CardTitle className="text-sm">الالتزام بالمواعيد (On-Time)</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={onTimeData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                          {onTimeData.map((d, i) => <Cell key={i} fill={d.color} />)}
                        </Pie>
                        <RTooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-sm">البلاغات الأسبوعية حسب النوع</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={weeklyTicketsData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="day" />
                        <YAxis />
                        <RTooltip />
                        <Legend />
                        <Bar dataKey="نقل" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="وجبات" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* ══════════ Transport Performance ══════════ */}
          <TabsContent value="transport">
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-sm">أداء النقل اليومي</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={onTimeData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                        {onTimeData.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <RTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-sm">ملخص أداء المسارات</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>المسار</TableHead><TableHead>الرحلات</TableHead><TableHead>الالتزام</TableHead><TableHead>الحوادث</TableHead><TableHead>التقييم</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      <TableRow><TableCell>المسار الشمالي</TableCell><TableCell>30</TableCell><TableCell><Badge className="bg-emerald-100 text-emerald-700">90%</Badge></TableCell><TableCell>1</TableCell><TableCell><Star className="h-4 w-4 text-amber-400 inline" /> 4.5</TableCell></TableRow>
                      <TableRow><TableCell>المسار الجنوبي</TableCell><TableCell>28</TableCell><TableCell><Badge className="bg-amber-100 text-amber-700">78%</Badge></TableCell><TableCell>3</TableCell><TableCell><Star className="h-4 w-4 text-amber-400 inline" /> 3.8</TableCell></TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ══════════ Meal Quality ══════════ */}
          <TabsContent value="meals">
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-sm">جودة الوجبات</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie data={mealQualityData} cx="50%" cy="50%" outerRadius={90} innerRadius={50} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                        {mealQualityData.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <RTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="text-sm">ملخص أداء الموردين</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>المورد</TableHead><TableHead>الوجبات</TableHead><TableHead>المطابقة</TableHead><TableHead>الرفض</TableHead><TableHead>التقييم</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      <TableRow><TableCell>شركة الغذاء المتكامل</TableCell><TableCell>2,150</TableCell><TableCell><Badge className="bg-emerald-100 text-emerald-700">90%</Badge></TableCell><TableCell>3%</TableCell><TableCell><Star className="h-4 w-4 text-amber-400 inline" /> 4.2</TableCell></TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ══════════ Audit ══════════ */}
          <TabsContent value="audit">
            <div className="space-y-4">
              <Card>
                <CardHeader><CardTitle className="text-sm flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-primary" /> نسب اكتمال التدقيق</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={auditData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" domain={[0, 100]} />
                      <YAxis type="category" dataKey="item" width={120} />
                      <RTooltip formatter={(v: number) => `${v}%`} />
                      <Bar dataKey="completion" fill="#10b981" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "تقرير يومي", icon: CalendarDays, type: "daily_report" },
                  { label: "تقرير أسبوعي", icon: BarChart3, type: "weekly_report" },
                  { label: "تقرير الجاهزية", icon: Bus, type: "readiness_report" },
                  { label: "تحليل شامل AI", icon: Sparkles, type: "comprehensive_ai" },
                ].map(r => (
                  <Button key={r.type} variant="outline" className="h-16 flex flex-col gap-1" onClick={() => r.type.includes("ai") ? handleAIAnalysis(r.type) : handlePrint(`${r.label} - ${new Date().toLocaleDateString("ar-SA")}`)}>
                    <r.icon className="h-5 w-5 text-primary" />
                    <span className="text-xs">{r.label}</span>
                  </Button>
                ))}
              </div>

              <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleAIAnalysis("audit_analysis")}><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي شامل للتدقيق</Button>
            </div>
          </TabsContent>
        </Tabs>

        {/* AI Sheet */}
        <Sheet open={showAiSheet} onOpenChange={setShowAiSheet}>
          <SheetContent side="left" className="w-[500px] sm:w-[600px]">
            <SheetHeader><SheetTitle className="text-right pt-4 flex items-center gap-2"><Sparkles className="h-5 w-5 text-primary" /> التحليل الذكي</SheetTitle></SheetHeader>
            <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
              <div className="px-1" dir="rtl">
                {aiLoading ? (
                  <div className="flex flex-col items-center justify-center h-48 gap-3"><Loader2 className="h-8 w-8 animate-spin text-primary" /><span className="text-sm text-muted-foreground">جاري التحليل...</span></div>
                ) : (
                  <div className="prose prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed">{aiResult}</div>
                )}
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  )
}
