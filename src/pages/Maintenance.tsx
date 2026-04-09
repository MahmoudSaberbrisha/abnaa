import { useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StatCard } from "@/components/StatCard"
import { 
  Wrench, Shield, AlertTriangle, Bot, Clock, CheckCircle2, 
  TrendingUp, Calendar, FileText, ArrowLeft, BarChart3, Zap,
  Timer, Package, DollarSign, AlertCircle, Lightbulb} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { formatCurrency } from "@/utils/assetHelpers"
import { useMaintenanceRecords } from "@/hooks/useAssetsData"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from "recharts"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const COLORS = [
  "hsl(142, 44%, 28%)", "hsl(199, 89%, 48%)", "hsl(45, 85%, 55%)",
  "hsl(33, 80%, 50%)", "hsl(0, 72%, 51%)", "hsl(88, 50%, 53%)"
]

const TYPE_COLORS: Record<string, string> = {
  "وقائية": "hsl(142, 44%, 28%)",
  "علاجية": "hsl(33, 80%, 50%)",
  "تنبؤية": "hsl(199, 89%, 48%)",
}

export default function Maintenance() {
  const navigate = useNavigate()
  const { data: dbRecords } = useMaintenanceRecords()
  const records = useMemo(() => (dbRecords || []).map((r: any) => ({
    id: r.id, assetId: r.asset_id, assetName: r.title, type: r.type || "وقائية",
    description: r.description || "", status: r.status || "مجدولة", priority: r.priority || "متوسطة",
    scheduledDate: r.scheduled_date || "", completedDate: r.completed_date || "",
    cost: r.cost || 0, technician: r.performed_by || "", notes: r.notes || "",
  })), [dbRecords])

  const stats = useMemo(() => {
    const total = records.length
    const completed = records.filter(r => r.status === "مكتملة").length
    const inProgress = records.filter(r => r.status === "قيد التنفيذ").length
    const overdue = records.filter(r => r.status === "متأخرة").length
    const scheduled = records.filter(r => r.status === "مجدولة").length
    const totalCost = records.filter(r => r.status === "مكتملة").reduce((s, r) => s + (r.cost || 0), 0)
    const preventive = records.filter(r => r.type === "وقائية").length
    const corrective = records.filter(r => r.type === "علاجية").length
    const predictive = records.filter(r => r.type === "تنبؤية").length
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0
    const avgMttr = 0
    return { total, completed, inProgress, overdue, scheduled, totalCost, preventive, corrective, predictive, completionRate, avgMttr: Math.round(avgMttr * 10) / 10 }
  }, [records])

  const typeDistribution = useMemo(() => {
    const map: Record<string, number> = {}
    records.forEach(r => { map[r.type] = (map[r.type] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [records])

  const statusDistribution = useMemo(() => {
    const map: Record<string, number> = {}
    records.forEach(r => { map[r.status] = (map[r.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [records])

  const monthlyCosts = useMemo(() => {
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    const map: Record<string, { preventive: number; corrective: number; predictive: number }> = {}
    records.forEach(r => {
      const date = new Date(r.scheduledDate)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (!map[key]) map[key] = { preventive: 0, corrective: 0, predictive: 0 }
      const cost = r.cost || 0
      if (r.type === "وقائية") map[key].preventive += cost
      else if (r.type === "علاجية") map[key].corrective += cost
      else map[key].predictive += cost
    })
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => {
      const [, m] = key.split('-')
      return { month: months[parseInt(m) - 1] || key, وقائية: v.preventive, علاجية: v.corrective, تنبؤية: v.predictive }
    })
  }, [records])

  const recentRecords = useMemo(() => {
    return [...records].sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime()).slice(0, 8)
  }, [records])

  const quickLinks = [
    { title: "الصيانة الوقائية", url: "/maintenance/preventive", icon: Shield, color: "text-success", count: stats.preventive },
    { title: "الصيانة التصحيحية", url: "/maintenance/corrective", icon: AlertTriangle, color: "text-warning", count: stats.corrective },
    { title: "الصيانة التنبؤية", url: "/maintenance/predictive", icon: Bot, color: "text-info", count: stats.predictive },
    { title: "أوامر العمل", url: "/maintenance/work-orders", icon: FileText, color: "text-primary", count: stats.inProgress },
    { title: "صيانة الطوارئ", url: "/maintenance/emergency", icon: Zap, color: "text-destructive", count: stats.overdue },
    { title: "تقارير الصيانة", url: "/maintenance/reports", icon: BarChart3, color: "text-muted-foreground", count: null },
  ]

  const statusColor = (s: string) => {
    if (s === "مكتملة") return "bg-success/15 text-success border-success/30"
    if (s === "قيد التنفيذ") return "bg-info/15 text-info border-info/30"
    if (s === "متأخرة") return "bg-destructive/15 text-destructive border-destructive/30"
    if (s === "مجدولة") return "bg-warning/15 text-warning border-warning/30"
    return "bg-muted text-muted-foreground"
  }

  const priorityColor = (p: string) => {
    if (p === "حرجة") return "bg-destructive/15 text-destructive"
    if (p === "عالية") return "bg-warning/15 text-warning"
    if (p === "متوسطة") return "bg-info/15 text-info"
    return "bg-muted text-muted-foreground"
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية للتحسين" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الصيانة`



  return (
    <Layout title="لوحة تحكم الصيانة والتشغيل" subtitle="نظرة شاملة على جميع أعمال الصيانة الوقائية والتصحيحية والتنبؤية">
      <div className="space-y-6" dir="rtl">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي طلبات الصيانة" value={stats.total} icon={Wrench} variant="blue"
            subStats={[
              { label: "مكتملة", value: stats.completed },
              { label: "قيد التنفيذ", value: stats.inProgress },
            ]}
          />
          <StatCard title="نسبة الإنجاز" value={`${stats.completionRate}%`} icon={CheckCircle2} variant="green"
            trend={{ value: `${stats.completed} من ${stats.total}`, isPositive: stats.completionRate > 70 }}
          />
          <StatCard title="متوسط زمن الإصلاح" value={`${stats.avgMttr} ساعة`} icon={Timer} variant="yellow"
            subStats={[
              { label: "متأخرة", value: stats.overdue },
              { label: "مجدولة", value: stats.scheduled },
            ]}
          />
          <StatCard title="إجمالي التكاليف" value={formatCurrency(stats.totalCost)} icon={DollarSign} variant="peach"
            subStats={[
              { label: "وقائية", value: stats.preventive },
              { label: "علاجية", value: stats.corrective },
            ]}
          />
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {quickLinks.map((link, i) => (
            <motion.div key={link.url} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="shadow-elegant hover:shadow-lg transition-shadow cursor-pointer group" onClick={() => navigate(link.url)}>
                <CardContent className="p-4 text-center space-y-2">
                  <link.icon className={cn("h-7 w-7 mx-auto", link.color)} />
                  <p className="text-xs font-medium">{link.title}</p>
                  {link.count !== null && <Badge variant="secondary" className="text-xs">{link.count}</Badge>}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Type Distribution */}
          <Card className="shadow-elegant">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">توزيع الطلبات حسب النوع</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={typeDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                      {typeDistribution.map((d, i) => (
                        <Cell key={i} fill={TYPE_COLORS[d.name] || COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => [v, 'عدد الطلبات']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-3 min-w-[120px]">
                  {typeDistribution.map((item) => (
                    <div key={item.name} className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: TYPE_COLORS[item.name] || COLORS[0] }} />
                      <span className="text-muted-foreground">{item.name}</span>
                      <span className="mr-auto font-bold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Status Distribution */}
          <Card className="shadow-elegant">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">توزيع الطلبات حسب الحالة</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={statusDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                      {statusDistribution.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => [v, 'عدد']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-3 min-w-[120px]">
                  {statusDistribution.map((item, i) => (
                    <div key={item.name} className="flex items-center gap-2 text-sm">
                      <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                      <span className="text-muted-foreground">{item.name}</span>
                      <span className="mr-auto font-bold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Cost Trend */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">اتجاه التكاليف الشهرية</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyCosts} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                <XAxis dataKey="month" fontSize={11} tickLine={false} />
                <YAxis fontSize={11} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number, name: string) => [formatCurrency(v), name]} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
                <Bar dataKey="وقائية" stackId="a" fill={TYPE_COLORS["وقائية"]} radius={[0, 0, 0, 0]} />
                <Bar dataKey="علاجية" stackId="a" fill={TYPE_COLORS["علاجية"]} radius={[0, 0, 0, 0]} />
                <Bar dataKey="تنبؤية" stackId="a" fill={TYPE_COLORS["تنبؤية"]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Recent Records */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-base">آخر طلبات الصيانة</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate("/maintenance/work-orders")}>عرض الكل</Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground text-xs">
                    <th className="text-right py-2 px-2">الرقم</th>
                    <th className="text-right py-2 px-2">الأصل</th>
                    <th className="text-right py-2 px-2">النوع</th>
                    <th className="text-right py-2 px-2">الأولوية</th>
                    <th className="text-right py-2 px-2">الحالة</th>
                    <th className="text-right py-2 px-2">التاريخ</th>
                    <th className="text-right py-2 px-2">الفني</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRecords.map(r => (
                    <tr key={r.id} className="border-b last:border-0 hover:bg-muted/40 transition-colors">
                      <td className="py-2 px-2 font-mono text-xs">{r.id}</td>
                      <td className="py-2 px-2">{r.assetName.length > 20 ? r.assetName.slice(0, 19) + '…' : r.assetName}</td>
                      <td className="py-2 px-2"><Badge variant="outline" className="text-xs">{r.type}</Badge></td>
                      <td className="py-2 px-2"><Badge variant="outline" className={cn("text-xs", priorityColor(r.priority))}>{r.priority}</Badge></td>
                      <td className="py-2 px-2"><Badge variant="outline" className={cn("text-xs", statusColor(r.status))}>{r.status}</Badge></td>
                      <td className="py-2 px-2 text-muted-foreground text-xs">{r.scheduledDate}</td>
                      <td className="py-2 px-2 text-xs">{r.technician}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      
        <PageAIAnalysisPanel title="تحليلات الصيانة" actions={aiActions} buildContext={buildContext} />
</div>
      </Layout>
  )
}
