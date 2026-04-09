// cache-bust
import { useMemo, useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { StatCard } from "@/components/StatCard"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Users, Handshake, Heart, Star, TrendingUp, BarChart3, PieChart,
  Award, Download, FileText, Calendar, UserCheck, UserX, Building2,
  Search, ArrowUpDown, Filter, Table2, Eye, Printer, MessageSquare,
  Phone, ChevronLeft, ChevronRight, Hash, Clock, Lightbulb} from "lucide-react"
import { useAllVisitors, useVisitFeedback, useVisitResults } from "@/hooks/useVisitorManagement"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RechartsPie, Pie, Cell, Legend, LineChart, Line, AreaChart, Area
} from "recharts"
import { toast } from "@/components/ui/sonner"
const COLORS = [
  "#96BE3C", "#E6B41E", "#3B82F6", "#EF4444", "#8B5CF6", "#F97316", "#EC4899", "#06B6D4"
]

const STATUS_COLORS: Record<string, string> = {
  "مسجل": "bg-blue-100 text-blue-800",
  "داخل المبنى": "bg-green-100 text-green-800",
  "غادر": "bg-muted text-muted-foreground",
  "مجدولة": "bg-amber-100 text-amber-800",
  "ملغاة": "bg-red-100 text-red-800",
  "لم يحضر": "bg-red-100 text-red-800",
}

type PeriodFilter = "today" | "week" | "month" | "quarter" | "year" | "all"

function getDateRange(period: PeriodFilter): { start: Date; end: Date } {
  const now = new Date()
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59)
  let start: Date
  switch (period) {
    case "today": start = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break
    case "week": start = new Date(now); start.setDate(start.getDate() - 7); break
    case "month": start = new Date(now.getFullYear(), now.getMonth(), 1); break
    case "quarter": start = new Date(now); start.setMonth(start.getMonth() - 3); break
    case "year": start = new Date(now.getFullYear(), 0, 1); break
    default: start = new Date(2020, 0, 1)
  }
  return { start, end }
}

function getPrevDateRange(period: PeriodFilter): { start: Date; end: Date } {
  const { start, end } = getDateRange(period)
  const diff = end.getTime() - start.getTime()
  return { start: new Date(start.getTime() - diff), end: new Date(start.getTime() - 1) }
}

function exportVisitorsCsv(visitors: any[], filename = "visitor-reports.csv") {
  const headers = ["رقم الزيارة", "اسم الزائر", "الجوال", "الجهة", "نوع الزائر", "الغرض", "الموظف المرافق", "المرفق", "التاريخ", "الحالة", "النتيجة"]
  const rows = visitors.map(v => [
    v.visit_number, v.name, v.phone || "", v.organization || "", v.visitor_type,
    v.purpose, v.escort_employee || "", v.facility, v.visit_date, v.status, v.visit_result || ""
  ])
  const bom = "\uFEFF"
  const csv = bom + [headers.join(","), ...rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

export default function VisitorReports() {
  const { data: visitors, isLoading } = useAllVisitors()
  const { data: feedbacks } = useVisitFeedback()
  const { data: results } = useVisitResults()

  const [period, setPeriod] = useState<PeriodFilter>("month")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [sortField, setSortField] = useState<"visit_date" | "name">("visit_date")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")

  // Filter visitors by period
  const filtered = useMemo(() => {


    if (!visitors) return []
    const { start, end } = getDateRange(period)
    return visitors.filter(v => {
      const d = new Date(v.visit_date)
      return d >= start && d <= end
    })
  }, [visitors, period])

  const prevFiltered = useMemo(() => {
    if (!visitors) return []
    const { start, end } = getPrevDateRange(period)
    return visitors.filter(v => {
      const d = new Date(v.visit_date)
      return d >= start && d <= end
    })
  }, [visitors, period])

  // KPI stats
  const stats = useMemo(() => {
    const total = filtered.length
    const prevTotal = prevFiltered.length
    const newVisitors = filtered.filter(v => {
      const firstVisit = visitors?.filter(vv => vv.visitor_id === v.visitor_id).sort((a, b) => a.visit_date.localeCompare(b.visit_date))[0]
      return firstVisit?.id === v.id
    }).length

    const converted = filtered.filter(v => v.visit_result && !["زيارة تعريفية", "لم يحضر"].includes(v.visit_result)).length
    const conversionRate = total > 0 ? ((converted / total) * 100).toFixed(1) : "0"

    const noShow = filtered.filter(v => v.status === "لم يحضر" || v.visit_result === "لم يحضر").length
    const noShowRate = total > 0 ? ((noShow / total) * 100).toFixed(1) : "0"

    // Service interest counts
    const serviceInterest: Record<string, number> = {}
    filtered.forEach(v => {
      if (v.purpose) serviceInterest[v.purpose] = (serviceInterest[v.purpose] || 0) + 1
    })

    // Top converting employees
    const empConversions: Record<string, { total: number; converted: number }> = {}
    filtered.forEach(v => {
      if (!v.escort_employee) return
      if (!empConversions[v.escort_employee]) empConversions[v.escort_employee] = { total: 0, converted: 0 }
      empConversions[v.escort_employee].total++
      if (v.visit_result && !["زيارة تعريفية", "لم يحضر"].includes(v.visit_result)) {
        empConversions[v.escort_employee].converted++
      }
    })
    const topConverters = Object.entries(empConversions)
      .map(([name, d]) => ({ name, ...d, rate: d.total > 0 ? ((d.converted / d.total) * 100).toFixed(0) : "0" }))
      .sort((a, b) => b.converted - a.converted)
      .slice(0, 5)

    // Top departments
    const deptCounts: Record<string, number> = {}
    filtered.forEach(v => {
      const dept = v.host_department || v.facility || "غير محدد"
      deptCounts[dept] = (deptCounts[dept] || 0) + 1
    })
    const topDepts = Object.entries(deptCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)

    const change = prevTotal > 0 ? (((total - prevTotal) / prevTotal) * 100).toFixed(0) : "0"

    return { total, newVisitors, conversionRate, noShowRate, converted, noShow, serviceInterest, topConverters, topDepts, change, prevTotal }
  }, [filtered, prevFiltered, visitors])

  // Charts data
  const dailyData = useMemo(() => {
    const days: Record<string, number> = {}
    filtered.forEach(v => { days[v.visit_date] = (days[v.visit_date] || 0) + 1 })
    return Object.entries(days).sort().slice(-30).map(([date, count]) => ({ date: date.slice(5), count }))
  }, [filtered])

  const statusDist = useMemo(() => {
    const counts: Record<string, number> = {}
    filtered.forEach(v => { counts[v.status] = (counts[v.status] || 0) + 1 })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const sourceDist = useMemo(() => {
    const counts: Record<string, number> = {}
    filtered.forEach(v => {
      const src = v.organization || "زيارة مباشرة"
      counts[src] = (counts[src] || 0) + 1
    })
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const resultDist = useMemo(() => {
    if (!results) return []
    const { start, end } = getDateRange(period)
    const periodResults = results.filter(r => {
      const d = new Date(r.created_at)
      return d >= start && d <= end
    })
    const counts: Record<string, number> = {}
    periodResults.forEach(r => { counts[r.visit_result] = (counts[r.visit_result] || 0) + 1 })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [results, period])

  const weeklyTrend = useMemo(() => {
    if (!visitors) return []
    const weeks: Record<string, number> = {}
    const now = new Date()
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i * 7)
      const key = `W${12 - i}`
      weeks[key] = 0
    }
    filtered.forEach(v => {
      const d = new Date(v.visit_date)
      const diffWeeks = Math.floor((now.getTime() - d.getTime()) / (7 * 24 * 60 * 60 * 1000))
      if (diffWeeks >= 0 && diffWeeks < 12) {
        const key = `W${12 - diffWeeks}`
        weeks[key] = (weeks[key] || 0) + 1
      }
    })
    return Object.entries(weeks).map(([week, count]) => ({ week, count }))
  }, [filtered, visitors])

  // Ratings summary
  const avgRating = useMemo(() => {
    if (!feedbacks?.length) return "0"


    return (feedbacks.reduce((s, f) => s + (f.overall_rating || 0), 0) / feedbacks.length).toFixed(1)
  }, [feedbacks])

  // Filtered table data
  const tableData = useMemo(() => {
    let data = [...filtered]
    if (search) {
      const q = search.toLowerCase()
      data = data.filter(v => v.name.toLowerCase().includes(q) || v.phone?.includes(q) || v.visit_number.includes(q) || v.organization?.toLowerCase().includes(q))
    }
    if (statusFilter !== "all") data = data.filter(v => v.status === statusFilter)
    data.sort((a, b) => {
      const aVal = a[sortField] || ""
      const bVal = b[sortField] || ""
      return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal)
    })
    return data
  }, [filtered, search, statusFilter, sortField, sortDir])

  if (isLoading) {
    return <Layout title="تقارير الزيارات" subtitle=""><div className="p-6 space-y-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-32" />)}</div></Layout>
  }

  return (
    <Layout title="تقارير وإحصائيات الزيارات" subtitle="تحليلات شاملة عن الزيارات والزوار">
      <div className="space-y-6">
        {/* Period filter + Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Select value={period} onValueChange={(v) => setPeriod(v as PeriodFilter)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">اليوم</SelectItem>
                <SelectItem value="week">آخر أسبوع</SelectItem>
                <SelectItem value="month">هذا الشهر</SelectItem>
                <SelectItem value="quarter">آخر 3 أشهر</SelectItem>
                <SelectItem value="year">هذه السنة</SelectItem>
                <SelectItem value="all">الكل</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex-1" />
          <Button variant="outline" size="sm" onClick={() => { exportVisitorsCsv(tableData); toast.success("تم تصدير التقرير بنجاح") }}>
            <Download className="h-4 w-4 ml-1" /> تصدير Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => { window.print(); toast.success("جاري الطباعة") }}>
            <FileText className="h-4 w-4 ml-1" /> طباعة PDF
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          <StatCard
            title="إجمالي الزيارات"
            value={stats.total}
            icon={Users}
            variant="blue"
            trend={{ value: `${stats.change}% مقارنة بالفترة السابقة`, isPositive: Number(stats.change) >= 0 }}
          />
          <StatCard title="زوار جدد" value={stats.newVisitors} icon={UserCheck} variant="green" />
          <StatCard title="معدل التحويل" value={`${stats.conversionRate}%`} icon={TrendingUp} variant="primary" />
          <StatCard
            title="حسب الخدمات"
            value={Object.keys(stats.serviceInterest).length}
            icon={Building2}
            variant="yellow"
            subStats={Object.entries(stats.serviceInterest).slice(0, 2).map(([k, v]) => ({ label: k, value: v }))}
          />
          <StatCard title="لم يحضر" value={`${stats.noShowRate}%`} icon={UserX} variant="peach" />
          <StatCard
            title="أكثر قسم جذبًا"
            value={stats.topDepts[0]?.[1] || 0}
            icon={Building2}
            variant="info"
            subStats={stats.topDepts.slice(0, 1).map(([k, v]) => ({ label: k, value: v }))}
          />
          <StatCard title="متوسط التقييم" value={`${avgRating}/5`} icon={Star} variant="warning" />
        </div>

        {/* Period comparison banner */}
        {period !== "all" && (
          <Card className="bg-muted/30 border-dashed">
            <CardContent className="py-3 flex flex-wrap items-center gap-6 text-sm">
              <span className="font-semibold">مقارنة الفترات:</span>
              <span>الفترة الحالية: <strong>{stats.total}</strong> زيارة</span>
              <span>الفترة السابقة: <strong>{stats.prevTotal}</strong> زيارة</span>
              <Badge variant={Number(stats.change) >= 0 ? "default" : "destructive"}>
                {Number(stats.change) >= 0 ? "↑" : "↓"} {Math.abs(Number(stats.change))}%
              </Badge>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="charts" className="space-y-5">
          {/* Professional Tabs */}
          <TabsList className="w-fit ms-auto justify-end gap-1 rounded-2xl bg-gradient-to-l from-muted/80 to-muted/40 p-1.5 backdrop-blur-sm border border-border/30 shadow-sm h-auto">
            <TabsTrigger value="employees" className="gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-300 hover:bg-background/60 hover:shadow-sm data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg data-[state=active]:shadow-primary/10 data-[state=active]:border data-[state=active]:border-primary/25 data-[state=active]:scale-[1.02]">
              <Users className="h-4 w-4" />
              أداء الموظفين
            </TabsTrigger>
            <TabsTrigger value="table" className="gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-300 hover:bg-background/60 hover:shadow-sm data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg data-[state=active]:shadow-primary/10 data-[state=active]:border data-[state=active]:border-primary/25 data-[state=active]:scale-[1.02]">
              <Table2 className="h-4 w-4" />
              الجدول التفصيلي
            </TabsTrigger>
            <TabsTrigger value="charts" className="gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-300 hover:bg-background/60 hover:shadow-sm data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg data-[state=active]:shadow-primary/10 data-[state=active]:border data-[state=active]:border-primary/25 data-[state=active]:scale-[1.02]">
              <BarChart3 className="h-4 w-4" />
              الرسوم البيانية
            </TabsTrigger>
          </TabsList>

          {/* Charts Tab */}
          <TabsContent value="charts" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Daily visits */}
              <Card className="shadow-sm hover:shadow-md transition-shadow duration-300 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center"><BarChart3 className="h-4 w-4 text-blue-600" /></div>
                    الزيارات اليومية
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {dailyData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={dailyData}>
                        <defs>
                          <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" fontSize={11} />
                        <YAxis />
                        <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }} />
                        <Area type="monotone" dataKey="count" fill="url(#dailyGrad)" stroke="#3B82F6" strokeWidth={2} name="الزيارات" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              {/* Status distribution */}
              <Card className="shadow-sm hover:shadow-md transition-shadow duration-300 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center"><PieChart className="h-4 w-4 text-purple-600" /></div>
                    توزيع حالات الزيارات
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {statusDist.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <RechartsPie>
                        <Pie data={statusDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {statusDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ borderRadius: 12 }} /><Legend />
                      </RechartsPie>
                    </ResponsiveContainer>
                  ) : <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              {/* Source distribution */}
              <Card className="shadow-sm hover:shadow-md transition-shadow duration-300 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-violet-100 flex items-center justify-center"><PieChart className="h-4 w-4 text-violet-600" /></div>
                    مصادر الزيارات (الجهات)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {sourceDist.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={sourceDist} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis type="number" />
                        <YAxis type="category" dataKey="name" width={120} fontSize={11} />
                        <Tooltip contentStyle={{ borderRadius: 12 }} />
                        <Bar dataKey="value" fill="#8B5CF6" radius={[0, 6, 6, 0]} name="زيارات" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              {/* Results distribution */}
              <Card className="shadow-sm hover:shadow-md transition-shadow duration-300 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center"><TrendingUp className="h-4 w-4 text-amber-600" /></div>
                    نتائج الزيارات
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {resultDist.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={resultDist}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="name" fontSize={11} />
                        <YAxis />
                        <Tooltip contentStyle={{ borderRadius: 12 }} />
                        <Bar dataKey="value" fill="#E6B41E" radius={[6, 6, 0, 0]} name="العدد" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              {/* Weekly trend */}
              <Card className="lg:col-span-2 shadow-sm hover:shadow-md transition-shadow duration-300 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center"><TrendingUp className="h-4 w-4 text-green-600" /></div>
                    الاتجاه الأسبوعي (آخر 12 أسبوع)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {weeklyTrend.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <LineChart data={weeklyTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="week" fontSize={11} />
                        <YAxis />
                        <Tooltip contentStyle={{ borderRadius: 12 }} />
                        <Line type="monotone" dataKey="count" stroke="#96BE3C" strokeWidth={3} dot={{ r: 5, fill: "#96BE3C", strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 7, stroke: "#96BE3C", strokeWidth: 2, fill: "#fff" }} name="الزيارات" />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : <div className="h-[250px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              {/* Ratings */}
              <Card className="lg:col-span-2 shadow-sm hover:shadow-md transition-shadow duration-300 border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center"><Star className="h-4 w-4 text-amber-500" /></div>
                    ملخص التقييمات
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
                    <div className="text-center p-4 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100/50 border border-amber-200/50">
                      <div className="flex items-center justify-center gap-1 mb-1">
                        {[1, 2, 3, 4, 5].map(i => (
                          <Star key={i} className={`h-4 w-4 ${i <= Math.round(Number(avgRating)) ? "fill-amber-400 text-amber-400" : "text-muted-foreground/20"}`} />
                        ))}
                      </div>
                      <p className="text-2xl font-bold">{avgRating}</p>
                      <p className="text-[10px] text-muted-foreground">التقييم العام ({feedbacks?.length || 0})</p>
                    </div>
                    {[
                      { label: "الاستقبال", key: "reception_rating", color: "from-green-50 to-green-100/50 border-green-200/50" },
                      { label: "التنظيم", key: "organization_rating", color: "from-blue-50 to-blue-100/50 border-blue-200/50" },
                      { label: "العرض", key: "presentation_rating", color: "from-purple-50 to-purple-100/50 border-purple-200/50" },
                      { label: "البرامج", key: "programs_rating", color: "from-pink-50 to-pink-100/50 border-pink-200/50" },
                      { label: "الفريق", key: "team_rating", color: "from-cyan-50 to-cyan-100/50 border-cyan-200/50" },
                      { label: "المرافق", key: "facility_rating", color: "from-orange-50 to-orange-100/50 border-orange-200/50" },
                    ].map(item => {
                      const avg = feedbacks?.length
                        ? (feedbacks.reduce((s, f) => s + ((f as any)[item.key] || 0), 0) / feedbacks.length).toFixed(1)
                        : "0"
                      return (
                        <div key={item.key} className={`text-center p-4 rounded-xl bg-gradient-to-br ${item.color} border`}>
                          <p className="text-2xl font-bold">{avg}</p>
                          <p className="text-[10px] text-muted-foreground font-medium">{item.label}</p>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Table Tab - Professional Interactive */}
          <TabsContent value="table" className="space-y-4">
            {/* Toolbar */}
            <Card className="border-border/50 shadow-sm">
              <CardContent className="p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالاسم، الجوال، الرقم..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 rounded-xl border-border/50 focus:border-primary/50" />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[150px] rounded-xl border-border/50">
                      <Filter className="h-3 w-3 ml-1" />
                      <SelectValue placeholder="الحالة" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الحالات</SelectItem>
                      <SelectItem value="مسجل">مسجل</SelectItem>
                      <SelectItem value="داخل المبنى">داخل المبنى</SelectItem>
                      <SelectItem value="غادر">غادر</SelectItem>
                      <SelectItem value="مجدولة">مجدولة</SelectItem>
                      <SelectItem value="لم يحضر">لم يحضر</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" className="rounded-xl border-border/50 gap-1.5" onClick={() => { setSortDir(sortDir === "asc" ? "desc" : "asc") }}>
                    <ArrowUpDown className="h-3.5 w-3.5" />
                    ترتيب
                  </Button>
                  <div className="flex-1" />
                  <Badge variant="outline" className="rounded-full px-3 py-1 text-xs font-semibold border-primary/20 text-primary bg-primary/5">
                    <Hash className="h-3 w-3 ml-1" />
                    {tableData.length} نتيجة
                  </Badge>
                </div>
              </CardContent>
            </Card>

            {/* Table */}
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gradient-to-l from-muted/80 to-muted/40 hover:bg-muted/60 border-b-2 border-border/30">
                        <TableHead className="font-bold text-foreground text-xs py-3.5">#</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">رقم الزيارة</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">اسم الزائر</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الجوال</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الجهة</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الغرض</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الموظف المرافق</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">المرفق</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">التاريخ</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الحالة</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">النتيجة</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5 text-center">الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {tableData.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={12} className="text-center py-16">
                            <div className="flex flex-col items-center gap-3">
                              <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center">
                                <Search className="h-7 w-7 text-muted-foreground/40" />
                              </div>
                              <p className="text-muted-foreground font-medium">لا توجد بيانات مطابقة</p>
                              <p className="text-xs text-muted-foreground/60">جرّب تغيير الفلاتر أو البحث</p>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : tableData.slice(0, 100).map((v, idx) => (
                        <TableRow key={v.id} className="group hover:bg-primary/[0.03] transition-colors duration-200 border-b border-border/20">
                          <TableCell className="text-xs text-muted-foreground font-mono py-3">{idx + 1}</TableCell>
                          <TableCell className="py-3">
                            <span className="font-mono text-xs px-2 py-1 rounded-md bg-muted/50 text-foreground">{v.visit_number}</span>
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-[10px] font-bold text-primary shrink-0">
                                {v.name?.charAt(0)}
                              </div>
                              <span className="font-semibold text-sm">{v.name}</span>
                            </div>
                          </TableCell>
                          <TableCell dir="ltr" className="text-xs py-3">
                            {v.phone ? (
                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />
                                {v.phone}
                              </span>
                            ) : <span className="text-muted-foreground/40">—</span>}
                          </TableCell>
                          <TableCell className="text-xs py-3">{v.organization || <span className="text-muted-foreground/40">—</span>}</TableCell>
                          <TableCell className="text-xs max-w-[120px] truncate py-3">{v.purpose}</TableCell>
                          <TableCell className="text-xs py-3">{v.escort_employee || <span className="text-muted-foreground/40">—</span>}</TableCell>
                          <TableCell className="text-xs py-3">
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3 w-3 text-muted-foreground/50" />
                              {v.facility}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs py-3">
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {v.visit_date}
                            </span>
                          </TableCell>
                          <TableCell className="py-3">
                            <Badge variant="secondary" className={`${STATUS_COLORS[v.status] || ""} text-[11px] px-2.5 py-0.5 rounded-full font-semibold`}>
                              {v.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs py-3">
                            {v.visit_result ? (
                              <Badge variant="outline" className="text-[10px] rounded-full px-2 py-0.5 border-primary/20 text-primary bg-primary/5 font-medium">
                                {v.visit_result}
                              </Badge>
                            ) : <span className="text-muted-foreground/40">—</span>}
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex items-center justify-center gap-1">
                              <button className="action-icon view" title="عرض التفاصيل"><Eye className="h-3.5 w-3.5" /></button>
                              {v.phone && (
                                <button className="action-icon whatsapp" title="واتساب"
                                  onClick={() => window.open(`https://wa.me/${v.phone?.replace(/\D/g, '')}`, '_blank')}>
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button className="action-icon print" title="طباعة"
                                onClick={() => { toast.success(`طباعة بيانات الزيارة ${v.visit_number}`) }}>
                                <Printer className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {/* Pagination footer */}
                {tableData.length > 0 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-border/30 bg-muted/20">
                    <p className="text-xs text-muted-foreground">
                      عرض <strong>1</strong> إلى <strong>{Math.min(100, tableData.length)}</strong> من <strong>{tableData.length}</strong> سجل
                    </p>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg" disabled>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="default" size="icon" className="h-7 w-7 rounded-lg text-xs">1</Button>
                      <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg" disabled>
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Employees Tab */}
          <TabsContent value="employees" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Award className="h-4 w-4" /> أفضل 5 موظفين في التحويل</CardTitle></CardHeader>
                <CardContent>
                  {stats.topConverters.length > 0 ? (
                    <div className="space-y-3">
                      {stats.topConverters.map((emp, i) => (
                        <div key={emp.name} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${i === 0 ? "bg-amber-100 text-amber-700" : i === 1 ? "bg-slate-100 text-slate-700" : "bg-orange-50 text-orange-700"}`}>
                              {i + 1}
                            </div>
                            <div>
                              <span className="font-medium text-sm">{emp.name}</span>
                              <p className="text-[10px] text-muted-foreground">{emp.total} زيارة • {emp.converted} تحويل</p>
                            </div>
                          </div>
                          <Badge variant="secondary" className="bg-primary/10 text-primary">{emp.rate}%</Badge>
                        </div>
                      ))}
                    </div>
                  ) : <div className="py-8 text-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4" /> مقارنة أداء الموظفين</CardTitle></CardHeader>
                <CardContent>
                  {stats.topConverters.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={stats.topConverters}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" fontSize={11} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="total" fill="#3B82F6" name="إجمالي الزيارات" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="converted" fill="#96BE3C" name="التحويلات" radius={[4, 4, 0, 0]} />
                        <Legend />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4" /> أكثر الأقسام/المرافق جذبًا</CardTitle></CardHeader>
                <CardContent>
                  {stats.topDepts.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={stats.topDepts.map(([name, value]) => ({ name, value }))} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis type="category" dataKey="name" width={120} fontSize={11} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#F97316" radius={[0, 4, 4, 0]} name="زيارات" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Handshake className="h-4 w-4" /> توزيع الخدمات المهتمين بها</CardTitle></CardHeader>
                <CardContent>
                  {Object.keys(stats.serviceInterest).length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <RechartsPie>
                        <Pie
                          data={Object.entries(stats.serviceInterest).map(([name, value]) => ({ name, value }))}
                          dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        >
                          {Object.keys(stats.serviceInterest).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip /><Legend />
                      </RechartsPie>
                    </ResponsiveContainer>
                  ) : <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      </Layout>
  )
}
