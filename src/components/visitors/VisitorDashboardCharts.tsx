import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts"
import type { VisitorFull } from "@/hooks/useVisitorManagement"

const COLORS = [
  "hsl(var(--primary))",
  "hsl(142, 71%, 45%)",
  "hsl(38, 92%, 50%)",
  "hsl(0, 84%, 60%)",
  "hsl(262, 83%, 58%)",
  "hsl(199, 89%, 48%)",
  "hsl(328, 85%, 60%)",
]

interface Props {
  visitors: VisitorFull[]
  dateRange?: { from: string; to: string }
  visitorTypeFilter?: string
  statusFilter?: string
}

export function VisitorDashboardCharts({ visitors, dateRange, visitorTypeFilter, statusFilter }: Props) {
  const filtered = useMemo(() => {
    let data = [...visitors]
    if (dateRange?.from) data = data.filter(v => v.visit_date >= dateRange.from)
    if (dateRange?.to) data = data.filter(v => v.visit_date <= dateRange.to)
    if (visitorTypeFilter && visitorTypeFilter !== "all") data = data.filter(v => v.visitor_type === visitorTypeFilter)
    if (statusFilter && statusFilter !== "all") data = data.filter(v => v.status === statusFilter)
    return data
  }, [visitors, dateRange, visitorTypeFilter, statusFilter])

  // 1️⃣ Monthly visits trend
  const monthlyData = useMemo(() => {
    const months: Record<string, { total: number; converted: number }> = {}
    const now = new Date()
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      months[key] = { total: 0, converted: 0 }
    }
    filtered.forEach(v => {
      const key = v.visit_date?.substring(0, 7)
      if (key && key in months) {
        months[key].total++
        if (v.wants_donation || v.wants_partnership || v.wants_volunteer) months[key].converted++
      }
    })
    const arabicMonths = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    return Object.entries(months).map(([k, v]) => ({
      month: arabicMonths[parseInt(k.split("-")[1]) - 1],
      الزيارات: v.total,
      التحويلات: v.converted,
    }))
  }, [filtered])

  // 2️⃣ Visitor types donut
  const typeData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(v => { map[v.visitor_type] = (map[v.visitor_type] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }, [filtered])

  // 3️⃣ Visit results
  const resultData = useMemo(() => {
    const map: Record<string, number> = { "تبرع": 0, "شراكة": 0, "تطوع": 0, "متابعة": 0, "زيارة فقط": 0 }
    filtered.forEach(v => {
      if (v.wants_donation) map["تبرع"]++
      if (v.wants_partnership) map["شراكة"]++
      if (v.wants_volunteer) map["تطوع"]++
      if (v.visit_result?.includes("متابعة")) map["متابعة"]++
      if (!v.visit_result && !v.wants_donation && !v.wants_partnership && !v.wants_volunteer && v.status === "غادر") map["زيارة فقط"]++
    })
    return Object.entries(map).filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }))
  }, [filtered])

  // 4️⃣ Purpose analysis
  const purposeData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(v => { if (v.purpose) map[v.purpose] = (map[v.purpose] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8)
  }, [filtered])

  // 5️⃣ Daily trend (current month)
  const dailyData = useMemo(() => {
    const now = new Date()
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    const days: Record<string, number> = {}
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    for (let d = 1; d <= daysInMonth; d++) {
      days[String(d)] = 0
    }
    filtered.filter(v => v.visit_date?.startsWith(thisMonth)).forEach(v => {
      const day = String(parseInt(v.visit_date.split("-")[2]))
      if (day in days) days[day]++
    })
    return Object.entries(days).map(([day, count]) => ({ day, count }))
  }, [filtered])

  // 6️⃣ Organization ranking
  const orgData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(v => {
      const org = v.organization || "بدون جهة"
      map[org] = (map[org] || 0) + 1
    })
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6)
  }, [filtered])

  const tooltipStyle = { borderRadius: 8, fontSize: 12, direction: "rtl" as const }

  return (
    <div className="space-y-4">
      {/* Row 1: Trend + Types */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">اتجاه الزيارات والتحويلات (12 شهر)</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="convGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(142, 71%, 45%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(142, 71%, 45%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="الزيارات" stroke="hsl(var(--primary))" fill="url(#visitGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="التحويلات" stroke="hsl(142, 71%, 45%)" fill="url(#convGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">أنواع الزوار</CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {typeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={typeData} cx="50%" cy="50%" innerRadius={40} outerRadius={75} paddingAngle={3} dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} style={{ fontSize: 9 }}>
                    {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${v} زائر`, ""]} />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Results + Purpose + Daily */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">نتائج الزيارات</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {resultData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={resultData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} width={55} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                    {resultData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">أسباب الزيارة</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {purposeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={purposeData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" fill="hsl(262, 83%, 58%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">حركة الزوار اليومية (الشهر الحالي)</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="day" tick={{ fontSize: 9 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} زائر`, "العدد"]} />
                <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Org ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">أكثر الجهات زيارة</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            {orgData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={orgData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 9 }} width={80} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="value" fill="hsl(199, 89%, 48%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <EmptyChart />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">مقارنة الشهر الحالي بالسابق</CardTitle>
          </CardHeader>
          <CardContent className="h-64">
            <MonthComparison visitors={filtered} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function EmptyChart() {
  return <div className="h-full flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات</div>
}

function MonthComparison({ visitors }: { visitors: VisitorFull[] }) {
  const data = useMemo(() => {
    const now = new Date()
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const prevMonth = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`

    const thisM = visitors.filter(v => v.visit_date?.startsWith(thisMonth))
    const prevM = visitors.filter(v => v.visit_date?.startsWith(prevMonth))

    const metrics = [
      { metric: "إجمالي الزيارات", current: thisM.length, previous: prevM.length },
      { metric: "متبرعين", current: thisM.filter(v => v.wants_donation).length, previous: prevM.filter(v => v.wants_donation).length },
      { metric: "شركاء", current: thisM.filter(v => v.wants_partnership).length, previous: prevM.filter(v => v.wants_partnership).length },
      { metric: "VIP", current: thisM.filter(v => v.is_vip).length, previous: prevM.filter(v => v.is_vip).length },
    ]
    return metrics
  }, [visitors])

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis dataKey="metric" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
        <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12, direction: "rtl" }} />
        <Bar dataKey="current" name="الشهر الحالي" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
        <Bar dataKey="previous" name="الشهر السابق" fill="hsl(var(--primary) / 0.3)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
