import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type MaintenanceRecord, formatCurrency } from "@/utils/assetHelpers"
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line
} from "recharts"

const COLORS = [
  "hsl(142, 44%, 28%)", "hsl(199, 89%, 48%)", "hsl(45, 85%, 55%)",
  "hsl(88, 50%, 53%)", "hsl(33, 80%, 50%)", "hsl(0, 72%, 51%)"
]

const TYPE_COLORS: Record<string, string> = {
  "وقائية": "hsl(142, 44%, 28%)",
  "علاجية": "hsl(33, 80%, 50%)",
  "تنبؤية": "hsl(199, 89%, 48%)",
}

interface Props {
  records: MaintenanceRecord[]
}

export function TypeDistributionChart({ records }: Props) {
  const data = useMemo(() => {
    const map: Record<string, number> = {}
    records.forEach(r => { map[r.type] = (map[r.type] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [records])

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">توزيع الطلبات حسب النوع</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={data} cx="50%" cy="50%"
                innerRadius={50} outerRadius={80}
                paddingAngle={4} dataKey="value"
                strokeWidth={2} stroke="hsl(var(--background))"
              >
                {data.map((d, i) => (
                  <Cell key={i} fill={TYPE_COLORS[d.name] || COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(v: number) => [v, 'عدد الطلبات']}
                contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-3 min-w-[120px]">
            {data.map((item) => (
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
  )
}

export function MonthlyCostTrendChart({ records }: Props) {
  const data = useMemo(() => {
    const map: Record<string, { preventive: number; corrective: number; predictive: number }> = {}
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]

    records.forEach(r => {
      const date = new Date(r.scheduledDate)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (!map[key]) map[key] = { preventive: 0, corrective: 0, predictive: 0 }
      const cost = r.cost || r.estimatedCost || 0
      if (r.type === "وقائية") map[key].preventive += cost
      else if (r.type === "علاجية") map[key].corrective += cost
      else map[key].predictive += cost
    })

    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, v]) => {
        const [, m] = key.split('-')
        return {
          month: months[parseInt(m) - 1] || key,
          وقائية: v.preventive,
          علاجية: v.corrective,
          تنبؤية: v.predictive,
          إجمالي: v.preventive + v.corrective + v.predictive,
        }
      })
  }, [records])

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">اتجاه التكاليف الشهرية</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} barSize={18}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis dataKey="month" fontSize={11} tickLine={false} />
            <YAxis fontSize={11} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip
              formatter={(v: number, name: string) => [formatCurrency(v), name]}
              contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }}
            />
            <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
            <Bar dataKey="وقائية" stackId="a" fill={TYPE_COLORS["وقائية"]} radius={[0, 0, 0, 0]} />
            <Bar dataKey="علاجية" stackId="a" fill={TYPE_COLORS["علاجية"]} radius={[0, 0, 0, 0]} />
            <Bar dataKey="تنبؤية" stackId="a" fill={TYPE_COLORS["تنبؤية"]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function MTTRComparisonChart({ records }: Props) {
  const data = useMemo(() => {
    const map: Record<string, { totalMttr: number; count: number }> = {}
    records.filter(r => r.status === "مكتملة" && r.mttr).forEach(r => {
      const key = r.assetName
      if (!map[key]) map[key] = { totalMttr: 0, count: 0 }
      map[key].totalMttr += r.mttr || 0
      map[key].count++
    })
    return Object.entries(map)
      .map(([name, v]) => ({
        name: name.length > 15 ? name.slice(0, 14) + '…' : name,
        fullName: name,
        mttr: Math.round((v.totalMttr / v.count) * 10) / 10,
        count: v.count,
      }))
      .sort((a, b) => b.mttr - a.mttr)
      .slice(0, 8)
  }, [records])

  return (
    <Card className="shadow-elegant col-span-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">مقارنة متوسط زمن الإصلاح (MTTR) بين الأصول</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} layout="vertical" barSize={16} margin={{ right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} horizontal={false} />
            <XAxis type="number" fontSize={11} tickLine={false} unit=" ساعة" />
            <YAxis type="category" dataKey="name" fontSize={11} tickLine={false} width={120} />
            <Tooltip
              formatter={(v: number) => [`${v} ساعة`, 'متوسط MTTR']}
              labelFormatter={(label) => {
                const item = data.find(d => d.name === label)
                return item?.fullName || label
              }}
              contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }}
            />
            <Bar dataKey="mttr" fill="hsl(199, 89%, 48%)" radius={[0, 6, 6, 0]}>
              {data.map((d, i) => (
                <Cell key={i} fill={d.mttr > 6 ? "hsl(0, 72%, 51%)" : d.mttr > 3 ? "hsl(45, 85%, 55%)" : "hsl(142, 44%, 28%)"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "hsl(142, 44%, 28%)" }} /> أقل من 3 ساعات</div>
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "hsl(45, 85%, 55%)" }} /> 3-6 ساعات</div>
          <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "hsl(0, 72%, 51%)" }} /> أكثر من 6 ساعات</div>
        </div>
      </CardContent>
    </Card>
  )
}
