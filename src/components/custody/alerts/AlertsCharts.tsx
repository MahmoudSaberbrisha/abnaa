import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area } from "recharts"
import { CustodyAlert } from "@/utils/custodyHelpers"
import { AlertTriangle, TrendingUp, Clock } from "lucide-react"

interface AlertsChartsProps {
  alerts: CustodyAlert[]
}

const COLORS = ["hsl(var(--destructive))", "hsl(var(--warning))", "hsl(var(--muted-foreground))"]
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export function AlertsCharts({ alerts }: AlertsChartsProps) {
  const types = [...new Set(alerts.map(a => a.type))]
  
  const severityData = [
    { name: "عالي", value: alerts.filter(a => a.severity === "عالي").length },
    { name: "متوسط", value: alerts.filter(a => a.severity === "متوسط").length },
    { name: "منخفض", value: alerts.filter(a => a.severity === "منخفض").length },
  ].filter(d => d.value > 0)

  const typeChartData = types.map(t => ({ name: t, count: alerts.filter(a => a.type === t).length }))

  // SLA compliance data
  const now = Date.now()
  const slaData = [
    { name: "ملتزم", value: alerts.filter(a => a.acknowledged).length, fill: "hsl(var(--success))" },
    { name: "في الوقت", value: alerts.filter(a => !a.acknowledged && new Date(a.dueDate).getTime() > now).length, fill: "hsl(var(--primary))" },
    { name: "متجاوز", value: alerts.filter(a => !a.acknowledged && new Date(a.dueDate).getTime() <= now).length, fill: "hsl(var(--destructive))" },
  ].filter(d => d.value > 0)

  // Weekly trend (mock data based on alerts)
  const weeklyTrend = [
    { day: "السبت", new: 3, resolved: 2 },
    { day: "الأحد", new: 5, resolved: 4 },
    { day: "الاثنين", new: 4, resolved: 3 },
    { day: "الثلاثاء", new: 2, resolved: 5 },
    { day: "الأربعاء", new: 6, resolved: 4 },
    { day: "الخميس", new: 3, resolved: 6 },
    { day: "الجمعة", new: 1, resolved: 2 },
  ]

  return (
    <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Severity Distribution */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-warning" />
            توزيع الخطورة
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie 
                data={severityData} 
                cx="50%" 
                cy="50%" 
                outerRadius={50} 
                innerRadius={25} 
                dataKey="value" 
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} 
                labelLine={false}
              >
                {severityData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: number) => [`${v} تنبيه`, "العدد"]} />
            </PieChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* By Type */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs">حسب النوع</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={typeChartData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis type="category" dataKey="name" width={85} tick={{ fontSize: 9 }} />
              <Tooltip formatter={(v: number) => [`${v} تنبيه`, "العدد"]} />
              <Bar dataKey="count" fill="hsl(var(--warning))" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* SLA Compliance */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-primary" />
            التزام SLA
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={140}>
            <PieChart>
              <Pie 
                data={slaData} 
                cx="50%" 
                cy="50%" 
                outerRadius={50} 
                innerRadius={25} 
                dataKey="value"
              >
                {slaData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Pie>
              <Tooltip formatter={(v: number) => [`${v} تنبيه`, "العدد"]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-3 mt-2">
            {slaData.map((d, i) => (
              <div key={i} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.fill }} />
                <span className="text-[10px] text-muted-foreground">{d.name}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Weekly Trend */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs flex items-center gap-2">
            <TrendingUp className="h-3.5 w-3.5 text-success" />
            الاتجاه الأسبوعي
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={weeklyTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tick={{ fontSize: 8 }} />
              <YAxis tick={{ fontSize: 9 }} />
              <Tooltip />
              <Area type="monotone" dataKey="new" stackId="1" stroke="hsl(var(--warning))" fill="hsl(var(--warning))" fillOpacity={0.3} name="جديد" />
              <Area type="monotone" dataKey="resolved" stackId="2" stroke="hsl(var(--success))" fill="hsl(var(--success))" fillOpacity={0.3} name="محلول" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Quick Summary */}
      <Card className="shadow-sm md:col-span-2 lg:col-span-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs">ملخص سريع حسب النوع</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {types.map(t => {
              const count = alerts.filter(a => a.type === t).length
              const unread = alerts.filter(a => a.type === t && !a.acknowledged).length
              const escalatedCount = alerts.filter(a => a.type === t && a.escalated).length
              const progress = count > 0 ? ((count - unread) / count) * 100 : 0
              
              return (
                <div key={t} className="p-3 rounded-lg border bg-card hover:shadow-sm transition-shadow">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-medium truncate">{t}</p>
                    <Badge variant="secondary" className="text-[10px]">{count}</Badge>
                  </div>
                  <Progress value={progress} className="h-1.5 mb-2" />
                  <div className="flex gap-2 text-[10px] text-muted-foreground">
                    <span>{unread} غير مقروءة</span>
                    {escalatedCount > 0 && (
                      <span className="text-destructive">• {escalatedCount} مصعّد</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
