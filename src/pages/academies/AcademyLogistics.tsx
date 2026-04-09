import { useState, useMemo } from "react"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { useNavigate } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyRoutes } from "@/hooks/useAcademyRoutes"
import { useAcademyTrips, useAcademyAttendance } from "@/hooks/useAcademyTrips"
import { useAcademyMealDeliveries } from "@/hooks/useAcademyMeals"
import { useAcademyTransportTickets, useAcademyMealTickets, useAcademyVisitors } from "@/hooks/useAcademyTickets"
import {
  Bus, UtensilsCrossed, AlertTriangle, ClipboardCheck, FileText, BarChart3,
  CheckCircle2, Clock, Users, ShieldCheck, TrendingUp, TrendingDown,
  Sparkles, Loader2, Star, UserCheck, Truck, Receipt, ArrowLeft
} from "lucide-react"
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Legend } from "recharts"

// ─── Workflow ───
const workflowStages = [
  { key: "input", label: "مدخل", icon: FileText, desc: "جدول نقل + قوائم طلاب + خطة وجبات + بلاغات" },
  { key: "process", label: "معالجة", icon: Clock, desc: "تحديث المسارات + معالجة الاستثناءات + تأكيد التوريد" },
  { key: "approve", label: "اعتماد", icon: ShieldCheck, desc: "اعتماد الاستثناءات وفق مصفوفة الصلاحيات" },
  { key: "execute", label: "تنفيذ", icon: Bus, desc: "تشغيل النقل + تسليم/استلام + توزيع الوجبات" },
  { key: "document", label: "توثيق", icon: ClipboardCheck, desc: "سجلات حضور + فحص وجبات + بلاغات SLA" },
  { key: "close", label: "إقفال", icon: CheckCircle2, desc: "إغلاق البلاغات + معالجة أسباب التكرار" },
  { key: "report", label: "تقرير", icon: BarChart3, desc: "تقارير يومية/أسبوعية شاملة" },
]

export default function AcademyLogistics() {
  const navigate = useNavigate()
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Live data
  const { routes } = useAcademyRoutes()
  const { trips } = useAcademyTrips()
  const { attendance } = useAcademyAttendance()
  const { deliveries } = useAcademyMealDeliveries()
  const { tickets: transportTickets } = useAcademyTransportTickets()
  const { tickets: mealTickets } = useAcademyMealTickets()
  const { visitors } = useAcademyVisitors()

  // Computed KPIs
  const liveStats = useMemo(() => {
    const totalTrips = trips.length
    const onTimeTrips = trips.filter(t => t.on_time_status === "في الوقت" || t.on_time_status === "on_time").length
    const onTimePct = totalTrips > 0 ? Math.round((onTimeTrips / totalTrips) * 100) : 0

    const totalDeliveries = deliveries.length
    const goodQuality = deliveries.filter(d => d.quality_check === "مطابق" || d.quality_check === "جيد").length
    const qualityPct = totalDeliveries > 0 ? Math.round((goodQuality / totalDeliveries) * 100) : 0

    const allTickets = [...transportTickets, ...mealTickets]
    const openTickets = allTickets.filter(t => t.status !== "مغلق" && t.status !== "مكتمل").length

    const activeRoutes = routes.filter(r => r.is_active).length

    const todayVisitors = visitors.filter(v => v.date === new Date().toISOString().split("T")[0]).length

    return { onTimePct, qualityPct, openTickets, activeRoutes, totalDeliveries, todayVisitors }
  }, [trips, deliveries, transportTickets, mealTickets, routes, visitors])

  // Chart data from live stats
  const onTimeData = useMemo(() => {
    const onTime = trips.filter(t => t.on_time_status === "في الوقت" || t.on_time_status === "on_time").length
    const slight = trips.filter(t => t.on_time_status === "تأخير بسيط").length
    const late = trips.length - onTime - slight
    return [
      { name: "في الوقت", value: onTime || 1, color: "#10b981" },
      { name: "تأخير بسيط", value: slight || 0, color: "#f59e0b" },
      { name: "تأخير كبير", value: Math.max(0, late), color: "#ef4444" },
    ]
  }, [trips])

  const mealQualityData = useMemo(() => {
    const good = deliveries.filter(d => d.quality_check === "مطابق" || d.quality_check === "جيد").length
    const notes = deliveries.filter(d => d.quality_check === "ملاحظات بسيطة" || d.quality_check === "مقبول").length
    const rejected = deliveries.filter(d => d.quality_check === "مرفوض").length
    return [
      { name: "مطابق", value: good || 1, color: "#10b981" },
      { name: "ملاحظات بسيطة", value: notes || 0, color: "#f59e0b" },
      { name: "مرفوض", value: rejected || 0, color: "#ef4444" },
    ]
  }, [deliveries])

  const handleAIAnalysis = async (type: string) => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-logistics-ai", {
        body: { type, context: { onTimeData, mealQualityData, stats: liveStats } }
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

  const kpis = [
    { label: "نسبة الالتزام بالمواعيد", value: `${liveStats.onTimePct}%`, icon: Clock, trend: "+2%", color: "text-emerald-600" },
    { label: "مسارات نشطة", value: String(liveStats.activeRoutes), icon: Bus, trend: "0", color: "text-blue-600" },
    { label: "بلاغات مفتوحة", value: String(liveStats.openTickets), icon: AlertTriangle, trend: `-${liveStats.openTickets}`, color: "text-amber-600" },
    { label: "جودة الوجبات", value: `${liveStats.qualityPct}%`, icon: Star, trend: "+3%", color: "text-emerald-600" },
    { label: "توريدات اليوم", value: String(liveStats.totalDeliveries), icon: UtensilsCrossed, trend: "0", color: "text-blue-600" },
    { label: "زوار اليوم", value: String(liveStats.todayVisitors), icon: Users, trend: "0", color: "text-amber-600" },
  ]

  const quickLinks = [
    { label: "متابعة رحلات النقل", icon: Truck, url: "/academies/transport-trips", desc: "المسارات والرحلات اليومية والفواتير", count: `${trips.length} رحلة` },
    { label: "إدارة الوجبات والفواتير", icon: UtensilsCrossed, url: "/academies/meals", desc: "استلام وفحص الوجبات والمطالبات", count: `${deliveries.length} توريد` },
    { label: "سجل زوار الأكاديمية", icon: Users, url: "/academies/visitors", desc: "تسجيل ومتابعة الزوار والمراجعين", count: `${liveStats.todayVisitors} زائر اليوم` },
    { label: "البلاغات والاستثناءات", icon: AlertTriangle, url: "/academies/tickets", desc: "إدارة البلاغات والاستثناءات وSLA", count: `${liveStats.openTickets} بلاغ مفتوح` },
    { label: "سجلات الحضور والركوب", icon: UserCheck, url: "/academies/transport-trips", desc: "حضور الطلاب وسجلات الركوب", count: `${attendance.length} سجل` },
    { label: "التقارير والمؤشرات", icon: BarChart3, url: "/academies/reports", desc: "تقارير الأداء والتدقيق والمؤشرات", count: "تقرير أسبوعي" },
  ]

  return (
    <Layout title="لوجستيات وتشغيل الأكاديميات" subtitle="لوحة تحكم شاملة لإدارة النقل والتغذية والبلاغات">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق العمليات التشغيلية" stages={workflowStages} />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {kpis.map(k => (
            <Card key={k.label} className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="py-3 px-4 flex flex-col items-center text-center gap-1">
                <k.icon className={`h-5 w-5 ${k.color}`} />
                <span className="text-xl font-extrabold text-foreground">{k.value}</span>
                <span className="text-[10px] text-muted-foreground font-medium">{k.label}</span>
                <span className={`text-[10px] font-bold ${k.trend.startsWith("+") || k.trend === "0%" ? "text-emerald-500" : "text-amber-500"}`}>
                  {k.trend.startsWith("+") ? <TrendingUp className="h-3 w-3 inline" /> : k.trend.startsWith("-") ? <TrendingDown className="h-3 w-3 inline" /> : null} {k.trend}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickLinks.map(link => (
            <Card key={link.label} className="shadow-sm hover:shadow-md transition-shadow cursor-pointer group" onClick={() => navigate(link.url)}>
              <CardContent className="py-4 px-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors flex-shrink-0">
                    <link.icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{link.label}</h3>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{link.desc}</p>
                    <Badge variant="outline" className="mt-2 text-[10px]">{link.count}</Badge>
                  </div>
                  <ArrowLeft className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors mt-1" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Charts Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">الالتزام بالمواعيد</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={onTimeData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                    {onTimeData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <RTooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">جودة الوجبات</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={mealQualityData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name, value }) => `${name}: ${value}%`}>
                    {mealQualityData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Pie>
                  <RTooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-sm">البلاغات الأسبوعية</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={[
                  { day: "نقل", count: transportTickets.length },
                  { day: "وجبات", count: mealTickets.length },
                ]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <RTooltip />
                  <Bar dataKey="count" name="بلاغات" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* AI Analysis Button */}
        <Button variant="outline" className="w-full gap-2 h-12" onClick={() => handleAIAnalysis("comprehensive_ai")}>
          <Sparkles className="h-5 w-5 text-primary" />
          <span className="font-bold">تحليل شامل بالذكاء الاصطناعي</span>
        </Button>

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
