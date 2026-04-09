import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Asset, formatCurrency } from "@/utils/assetHelpers"
import {
  PieChart as RPieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts"

const COLORS = [
  "hsl(142, 44%, 28%)", "hsl(88, 50%, 53%)", "hsl(45, 85%, 55%)",
  "hsl(33, 80%, 50%)", "hsl(199, 89%, 48%)", "hsl(142, 35%, 45%)"
]

interface Props {
  assets: Asset[]
}

export function NBVByCategoryChart({ assets }: Props) {
  const data = useMemo(() => {
    const map: Record<string, { count: number; cost: number; nbv: number }> = {}
    assets.filter(a => a.status !== "مستبعد").forEach(a => {
      if (!map[a.category]) map[a.category] = { count: 0, cost: 0, nbv: 0 }
      map[a.category].count++
      map[a.category].cost += a.purchaseValue
      map[a.category].nbv += a.currentValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.nbv - a.nbv)
  }, [assets])

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">توزيع القيمة الدفترية حسب الفئة</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <ResponsiveContainer width="100%" height={220}>
            <RPieChart>
              <Pie
                data={data} cx="50%" cy="50%"
                innerRadius={55} outerRadius={85}
                paddingAngle={3} dataKey="nbv"
                strokeWidth={2} stroke="hsl(var(--background))"
              >
                {data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip
                formatter={(v: number) => [formatCurrency(v), 'القيمة الدفترية']}
                contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }}
              />
            </RPieChart>
          </ResponsiveContainer>
          <div className="space-y-2 min-w-[130px]">
            {data.map((item, i) => (
              <div key={item.name} className="flex items-center gap-2 text-xs">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-muted-foreground">{item.name}</span>
                <span className="mr-auto font-semibold">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export function CostVsNBVChart({ assets }: Props) {
  const data = useMemo(() => {
    const map: Record<string, { cost: number; nbv: number }> = {}
    assets.filter(a => a.status !== "مستبعد").forEach(a => {
      if (!map[a.category]) map[a.category] = { cost: 0, nbv: 0 }
      map[a.category].cost += a.purchaseValue
      map[a.category].nbv += a.currentValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v }))
  }, [assets])

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">التكلفة مقابل القيمة الدفترية</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data} barSize={24}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis dataKey="name" fontSize={11} tickLine={false} />
            <YAxis fontSize={11} tickLine={false} />
            <Tooltip
              formatter={(v: number) => formatCurrency(v)}
              contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }}
            />
            <Bar dataKey="cost" name="التكلفة" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
            <Bar dataKey="nbv" name="القيمة الدفترية" fill="hsl(88, 50%, 53%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}

export function TopRiskAssets({ assets }: Props) {
  const scored = useMemo(() => {
    return assets
      .filter(a => a.status !== "مستبعد")
      .map(a => {
        let risk = 0
        const factors: string[] = []

        // No location
        if (!a.location || a.location.trim() === "") { risk += 3; factors.push("بدون موقع") }
        // No custody
        if (!a.user || a.user.trim() === "" || a.user === "—") { risk += 3; factors.push("بدون عهدة") }
        // Over useful life
        const years = (new Date().getTime() - new Date(a.purchaseDate).getTime()) / (1000 * 60 * 60 * 24 * 365)
        if (years > a.usefulLife) { risk += 2; factors.push("تجاوز العمر") }
        // Warranty expired
        if (new Date(a.warrantyExpiry) < new Date()) { risk += 2; factors.push("ضمان منتهي") }
        // Bad condition
        if (a.condition === "تالف") { risk += 3; factors.push("تالف") }
        if (a.condition === "يحتاج صيانة") { risk += 1; factors.push("يحتاج صيانة") }
        // Disabled
        if (a.status === "معطل") { risk += 2; factors.push("معطل") }
        // High value
        if (a.currentValue > 20000) { risk += 1; factors.push("قيمة عالية") }

        return { ...a, risk, factors }
      })
      .filter(a => a.risk > 0)
      .sort((a, b) => b.risk - a.risk)
      .slice(0, 10)
  }, [assets])

  const getRiskColor = (risk: number) => {
    if (risk >= 6) return "bg-destructive text-destructive-foreground"
    if (risk >= 4) return "bg-warning text-warning-foreground"
    return "bg-muted text-muted-foreground"
  }

  return (
    <Card className="shadow-elegant">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">أعلى 10 أصول مخاطرة</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {scored.map((a, i) => (
            <div key={a.id} className="flex items-center gap-3 p-2.5 rounded-lg border hover:bg-muted/30 transition-colors">
              <span className="text-xs text-muted-foreground w-5 text-center font-bold">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{a.name}</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {a.factors.map(f => (
                    <Badge key={f} variant="outline" className="text-[9px] h-4">{f}</Badge>
                  ))}
                </div>
              </div>
              <div className="text-left flex-shrink-0">
                <Badge className={`${getRiskColor(a.risk)} text-[10px]`}>
                  مخاطرة: {a.risk}
                </Badge>
                <p className="text-[10px] text-muted-foreground mt-0.5">{formatCurrency(a.currentValue)}</p>
              </div>
            </div>
          ))}
          {scored.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-4">لا توجد أصول عالية المخاطرة ✓</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
