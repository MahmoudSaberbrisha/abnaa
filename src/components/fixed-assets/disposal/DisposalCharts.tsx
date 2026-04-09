import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type DisposalRecord, formatCurrency } from "@/utils/assetHelpers"
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from "recharts"

const METHOD_COLORS: Record<string, string> = {
  "بيع": "hsl(142, 44%, 28%)",
  "إعدام": "hsl(0, 72%, 51%)",
  "تبرع": "hsl(199, 89%, 48%)",
  "إرجاع للمورد": "hsl(45, 85%, 55%)",
}

interface Props {
  disposals: DisposalRecord[]
}

export function MethodDistributionChart({ disposals }: Props) {
  const data = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {}
    disposals.forEach(d => {
      if (!map[d.method]) map[d.method] = { count: 0, value: 0 }
      map[d.method].count++
      map[d.method].value += d.bookValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v }))
  }, [disposals])

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">توزيع الطلبات حسب الطريقة</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="count" strokeWidth={2} stroke="hsl(var(--background))">
                {data.map((d, i) => <Cell key={i} fill={METHOD_COLORS[d.name] || "hsl(var(--muted))"} />)}
              </Pie>
              <Tooltip formatter={(v: number) => [v, 'عدد الطلبات']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-3 min-w-[130px]">
            {data.map(item => (
              <div key={item.name} className="flex items-center gap-2 text-sm">
                <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: METHOD_COLORS[item.name] }} />
                <span className="text-muted-foreground">{item.name}</span>
                <span className="mr-auto font-bold">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function MonthlyFinancialImpactChart({ disposals }: Props) {
  const data = useMemo(() => {
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    const map: Record<string, { gain: number; loss: number }> = {}
    disposals.forEach(d => {
      const dateStr = d.disposalDate || d.requestDate
      const date = new Date(dateStr)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (!map[key]) map[key] = { gain: 0, loss: 0 }
      if (d.gainLoss >= 0) map[key].gain += d.gainLoss
      else map[key].loss += Math.abs(d.gainLoss)
    })
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b)).map(([key, v]) => {
      const [, m] = key.split('-')
      return { month: months[parseInt(m) - 1] || key, أرباح: v.gain, خسائر: v.loss }
    })
  }, [disposals])

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">الأثر المالي الشهري</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} barSize={20}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis dataKey="month" fontSize={11} tickLine={false} />
            <YAxis fontSize={11} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
            <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
            <Bar dataKey="أرباح" fill="hsl(142, 44%, 28%)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="خسائر" fill="hsl(0, 72%, 51%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function BookVsDisposalValueChart({ disposals }: Props) {
  const data = useMemo(() => {
    return disposals
      .filter(d => d.bookValue > 0)
      .map(d => ({
        name: d.assetName.length > 18 ? d.assetName.slice(0, 17) + '…' : d.assetName,
        "القيمة الدفترية": d.bookValue,
        "قيمة الاستبعاد": d.disposalValue,
      }))
  }, [disposals])

  return (
    <Card className="shadow-elegant col-span-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">القيمة الدفترية مقابل قيمة الاستبعاد</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={data} barSize={18}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis dataKey="name" fontSize={10} tickLine={false} angle={-15} textAnchor="end" height={50} />
            <YAxis fontSize={11} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
            <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
            <Bar dataKey="القيمة الدفترية" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="قيمة الاستبعاد" fill="hsl(88, 50%, 53%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
