// cache-bust
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { StatCard } from "@/components/StatCard"
import {
  FileText, Clock, Star, CheckCircle2, AlertTriangle, TrendingUp, TrendingDown,
  Package, Wrench, BarChart3, Timer, ThumbsUp, Loader2, DollarSign, Lightbulb} from "lucide-react"
import { useMemo, useState } from "react"
import { useServiceRequests, type ServiceRequest } from "@/hooks/useServicesData"
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts"
const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(210, 70%, 50%)",
]

const STATUS_COLORS: Record<string, string> = {
  "جديد": "hsl(var(--chart-4))",
  "قيد المعالجة": "hsl(var(--chart-2))",
  "معتمد": "hsl(210, 70%, 50%)",
  "مكتمل": "hsl(var(--chart-3))",
  "مرفوض": "hsl(var(--destructive))",
}

export default function ServiceRequestsDashboard() {
  const { data: requests, isLoading } = useServiceRequests()
  const [periodFilter, setPeriodFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")

  const filtered = useMemo(() => {


    if (!requests) return []
    let result = [...requests]

    if (typeFilter !== "all") {
      result = result.filter(r => r.request_type === typeFilter)
    }

    if (periodFilter !== "all") {
      const now = new Date()
      const cutoff = new Date()
      if (periodFilter === "week") cutoff.setDate(now.getDate() - 7)
      else if (periodFilter === "month") cutoff.setMonth(now.getMonth() - 1)
      else if (periodFilter === "quarter") cutoff.setMonth(now.getMonth() - 3)
      result = result.filter(r => new Date(r.created_at) >= cutoff)
    }

    return result
  }, [requests, periodFilter, typeFilter])

  // ==================== KPIs ====================
  const kpis = useMemo(() => {
    const total = filtered.length
    const newCount = filtered.filter(r => r.status === "جديد").length
    const processing = filtered.filter(r => r.status === "قيد المعالجة").length
    const completed = filtered.filter(r => r.status === "مكتمل").length
    const rejected = filtered.filter(r => r.status === "مرفوض").length
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0

    // Average response time (days between created and completed)
    const completedRequests = filtered.filter(r => r.status === "مكتمل" && r.completed_at)
    let avgResponseDays = 0
    if (completedRequests.length > 0) {
      const totalDays = completedRequests.reduce((sum, r) => {
        const created = new Date(r.created_at)
        const done = new Date(r.completed_at!)
        return sum + (done.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)
      }, 0)
      avgResponseDays = Math.round((totalDays / completedRequests.length) * 10) / 10
    }

    // Total estimated cost
    const totalCost = filtered.reduce((sum, r) => sum + (r.estimated_cost || 0), 0)

    // Service type breakdown
    const serviceCount = filtered.filter(r => r.request_type === "طلب خدمة").length
    const materialCount = filtered.filter(r => r.request_type === "طلب تأمين مواد").length

    return { total, newCount, processing, completed, rejected, completionRate, avgResponseDays, totalCost, serviceCount, materialCount }
  }, [filtered])

  // ==================== Charts Data ====================
  const statusChartData = useMemo(() => {
    const statusMap: Record<string, number> = {}
    filtered.forEach(r => { statusMap[r.status] = (statusMap[r.status] || 0) + 1 })
    return Object.entries(statusMap).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const categoryChartData = useMemo(() => {
    const catMap: Record<string, number> = {}
    filtered.forEach(r => { catMap[r.category || "غير مصنف"] = (catMap[r.category || "غير مصنف"] || 0) + 1 })
    return Object.entries(catMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)
  }, [filtered])

  const priorityChartData = useMemo(() => {
    const pMap: Record<string, number> = {}
    filtered.forEach(r => { pMap[r.priority || "عادية"] = (pMap[r.priority || "عادية"] || 0) + 1 })
    return Object.entries(pMap).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const departmentChartData = useMemo(() => {
    const dMap: Record<string, number> = {}
    filtered.forEach(r => { dMap[r.department || "غير محدد"] = (dMap[r.department || "غير محدد"] || 0) + 1 })
    return Object.entries(dMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8)
  }, [filtered])

  const monthlyTrendData = useMemo(() => {
    const monthMap: Record<string, { month: string; خدمة: number; مواد: number }> = {}
    filtered.forEach(r => {
      const d = new Date(r.created_at)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const label = d.toLocaleDateString("ar-SA", { month: "short", year: "numeric" })
      if (!monthMap[key]) monthMap[key] = { month: label, خدمة: 0, مواد: 0 }
      if (r.request_type === "طلب خدمة") monthMap[key].خدمة++
      else monthMap[key].مواد++
    })
    return Object.values(monthMap).slice(-6)
  }, [filtered])

  // Recent requests
  const recentRequests = useMemo(() => filtered.slice(0, 5), [filtered])

  if (isLoading) {


    return (
      <Layout title="لوحة تحكم طلبات الخدمات" subtitle="مؤشرات الأداء والتحليلات">
        <div className="space-y-4 p-4" dir="rtl">
          <Skeleton className="h-32 w-full rounded-xl" />
          <div className="grid grid-cols-3 gap-4">
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="لوحة تحكم طلبات الخدمات" subtitle="مؤشرات الأداء والتحليلات">
      <div className="space-y-6" dir="rtl">

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <Select value={periodFilter} onValueChange={setPeriodFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="الفترة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الفترات</SelectItem>
              <SelectItem value="week">آخر أسبوع</SelectItem>
              <SelectItem value="month">آخر شهر</SelectItem>
              <SelectItem value="quarter">آخر 3 أشهر</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="نوع الطلب" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الأنواع</SelectItem>
              <SelectItem value="طلب خدمة">طلب خدمة</SelectItem>
              <SelectItem value="طلب تأمين مواد">طلب تأمين مواد</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الطلبات" value={kpis.total} icon={FileText} variant="blue" />
          <StatCard title="طلبات جديدة" value={kpis.newCount} icon={AlertTriangle} variant="amber" />
          <StatCard title="قيد المعالجة" value={kpis.processing} icon={Clock} variant="info" />
          <StatCard title="زمن الاستجابة" value={`${kpis.avgResponseDays} يوم`} icon={Timer} variant="green" />
          <StatCard title="نسبة الإنجاز" value={`${kpis.completionRate}%`} icon={CheckCircle2} variant="success" />
          <StatCard title="التكلفة التقديرية" value={kpis.totalCost.toLocaleString()} icon={DollarSign} variant="primary" unit="ر.س" />
        </div>

        {/* Type Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <StatCard 
            title="طلبات الخدمات" 
            value={kpis.serviceCount} 
            icon={Wrench} 
            variant="primary" 
            subtitle={`${kpis.total > 0 ? Math.round((kpis.serviceCount / kpis.total) * 100) : 0}% من الإجمالي`} 
          />
          <StatCard 
            title="طلبات تأمين مواد" 
            value={kpis.materialCount} 
            icon={Package} 
            variant="amber" 
            subtitle={`${kpis.total > 0 ? Math.round((kpis.materialCount / kpis.total) * 100) : 0}% من الإجمالي`} 
          />
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Status Distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">توزيع الحالات</CardTitle>
            </CardHeader>
            <CardContent>
              {statusChartData.length === 0 ? (
                <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={90}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {statusChartData.map((entry, i) => (
                        <Cell key={i} fill={STATUS_COLORS[entry.name] || COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Category Distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">التصنيف</CardTitle>
            </CardHeader>
            <CardContent>
              {categoryChartData.length === 0 ? (
                <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={categoryChartData} layout="vertical" margin={{ right: 80 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Priority Distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">الأولوية</CardTitle>
            </CardHeader>
            <CardContent>
              {priorityChartData.length === 0 ? (
                <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>
              ) : (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={priorityChartData}
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}
                    >
                      {priorityChartData.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Monthly Trend */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">الاتجاه الشهري</CardTitle>
            </CardHeader>
            <CardContent>
              {monthlyTrendData.length === 0 ? (
                <p className="text-center text-muted-foreground py-12">لا توجد بيانات كافية</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthlyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="خدمة" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="مواد" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Department Distribution */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">الطلبات حسب القسم</CardTitle>
            </CardHeader>
            <CardContent>
              {departmentChartData.length === 0 ? (
                <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={departmentChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Requests */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">آخر الطلبات</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم الطلب</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">العنوان</TableHead>
                  <TableHead className="text-right">مقدم الطلب</TableHead>
                  <TableHead className="text-right">الأولوية</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      لا توجد طلبات
                    </TableCell>
                  </TableRow>
                ) : (
                  recentRequests.map(req => (
                    <TableRow key={req.id}>
                      <TableCell className="font-mono text-xs">{req.request_number}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="gap-1 text-xs">
                          {req.request_type === "طلب تأمين مواد" ? <Package className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                          {req.request_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{req.title}</TableCell>
                      <TableCell>{req.requested_by}</TableCell>
                      <TableCell>
                        <span className={req.priority === "عاجلة" ? "text-destructive font-medium" : req.priority === "عالية" ? "text-amber-600" : "text-muted-foreground"}>
                          {req.priority}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={req.status === "مكتمل" ? "outline" : req.status === "جديد" ? "secondary" : req.status === "مرفوض" ? "destructive" : "default"}>
                          {req.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
</div>
      </Layout>
  )
}
