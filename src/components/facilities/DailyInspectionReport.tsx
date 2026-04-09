import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Legend
} from "recharts"
import { CheckCircle2, XCircle, AlertTriangle, MapPin, Building, TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

interface InspectionItem {
  category: string
  item: string
  status: "مطابق" | "غير مطابق" | "لا ينطبق"
  notes?: string
}

interface DailyInspectionRecord {
  id: string
  refNumber: string
  facility: string
  inspector: string
  date: string
  shift: "صباحي" | "مسائي"
  items: InspectionItem[]
  overallResult: "مطابق" | "غير مطابق"
  signature: string
  remarks: string
}

interface Props {
  inspections: DailyInspectionRecord[]
}

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--success))",
  "hsl(var(--warning))",
  "hsl(var(--info))",
  "hsl(var(--secondary))",
  "hsl(var(--accent))",
]

export function DailyInspectionReport({ inspections }: Props) {
  // Parse location and room from category format "الموقع — الغرفة"
  const parseCategory = (cat: string) => {
    const parts = cat.split(" — ")
    return { location: parts[0] || cat, room: parts[1] || "" }
  }

  // Aggregate by location
  const locationStats = useMemo(() => {
    const map: Record<string, { total: number; pass: number; fail: number; na: number }> = {}
    inspections.forEach(insp => {
      insp.items.forEach(it => {
        const { location } = parseCategory(it.category)
        if (!map[location]) map[location] = { total: 0, pass: 0, fail: 0, na: 0 }
        map[location].total++
        if (it.status === "مطابق") map[location].pass++
        else if (it.status === "غير مطابق") map[location].fail++
        else map[location].na++
      })
    })
    return Object.entries(map).map(([name, d]) => ({
      name,
      compliance: d.total - d.na > 0 ? Math.round((d.pass / (d.total - d.na)) * 100) : 100,
      pass: d.pass,
      fail: d.fail,
      na: d.na,
      total: d.total,
    })).sort((a, b) => b.compliance - a.compliance)
  }, [inspections])

  // Aggregate by room
  const roomStats = useMemo(() => {
    const map: Record<string, { total: number; pass: number; fail: number; na: number; location: string }> = {}
    inspections.forEach(insp => {
      insp.items.forEach(it => {
        const { location, room } = parseCategory(it.category)
        if (!room) return
        const key = `${location} — ${room}`
        if (!map[key]) map[key] = { total: 0, pass: 0, fail: 0, na: 0, location }
        map[key].total++
        if (it.status === "مطابق") map[key].pass++
        else if (it.status === "غير مطابق") map[key].fail++
        else map[key].na++
      })
    })
    return Object.entries(map).map(([name, d]) => ({
      name,
      shortName: name.split(" — ")[1] || name,
      location: d.location,
      compliance: d.total - d.na > 0 ? Math.round((d.pass / (d.total - d.na)) * 100) : 100,
      pass: d.pass,
      fail: d.fail,
    })).sort((a, b) => a.compliance - b.compliance)
  }, [inspections])

  // Top non-compliant items
  const nonCompliantItems = useMemo(() => {
    const map: Record<string, { count: number; category: string }> = {}
    inspections.forEach(insp => {
      insp.items.filter(it => it.status === "غير مطابق").forEach(it => {
        const key = `${it.category}::${it.item}`
        if (!map[key]) map[key] = { count: 0, category: it.category }
        map[key].count++
      })
    })
    return Object.entries(map)
      .map(([key, d]) => ({ item: key.split("::")[1], category: d.category, count: d.count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
  }, [inspections])

  // Overall summary
  const overall = useMemo(() => {
    const allItems = inspections.flatMap(i => i.items)
    const applicable = allItems.filter(i => i.status !== "لا ينطبق")
    const pass = applicable.filter(i => i.status === "مطابق").length
    const fail = applicable.filter(i => i.status === "غير مطابق").length
    const compliance = applicable.length > 0 ? Math.round((pass / applicable.length) * 100) : 0
    return { total: allItems.length, pass, fail, na: allItems.length - applicable.length, compliance, inspectionCount: inspections.length }
  }, [inspections])

  // Pie data for overall
  const pieData = [
    { name: "مطابق", value: overall.pass },
    { name: "غير مطابق", value: overall.fail },
    { name: "لا ينطبق", value: overall.na },
  ]
  const pieColors = ["hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--muted-foreground))"]

  // Radar data from locations
  const radarData = locationStats.map(l => ({ subject: l.name, compliance: l.compliance }))

  if (inspections.length === 0) {
    return (
      <Card className="shadow-elegant">
        <CardContent className="p-12 text-center">
          <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">لا توجد سجلات تفتيش يومي لعرض التقرير</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-primary/10 border-l-4 border-l-primary">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-black text-foreground">{overall.inspectionCount}</p>
            <p className="text-xs text-muted-foreground mt-1">عدد التفتيشات</p>
          </CardContent>
        </Card>
        <Card className="bg-success/10 border-l-4 border-l-success">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-black text-success">{overall.compliance}%</p>
            <p className="text-xs text-muted-foreground mt-1">نسبة المطابقة الإجمالية</p>
          </CardContent>
        </Card>
        <Card className="bg-success/10 border-l-4 border-l-success">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-black text-foreground">{overall.pass}</p>
            <p className="text-xs text-muted-foreground mt-1">بنود مطابقة</p>
          </CardContent>
        </Card>
        <Card className="bg-destructive/10 border-l-4 border-l-destructive">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-black text-destructive">{overall.fail}</p>
            <p className="text-xs text-muted-foreground mt-1">بنود غير مطابقة</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart - Compliance by Location */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              نسبة المطابقة حسب الموقع
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={locationStats} layout="vertical" margin={{ right: 10, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(value: number) => [`${value}%`, "نسبة المطابقة"]}
                    contentStyle={{ direction: "rtl", borderRadius: 8, fontSize: 12 }}
                  />
                  <Bar dataKey="compliance" radius={[0, 6, 6, 0]}>
                    {locationStats.map((entry, i) => (
                      <Cell
                        key={entry.name}
                        fill={entry.compliance >= 90 ? "hsl(var(--success))" : entry.compliance >= 70 ? "hsl(var(--warning))" : "hsl(var(--destructive))"}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie Chart - Overall Distribution */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              توزيع نتائج التفتيش الإجمالي
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={pieColors[i]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ direction: "rtl", borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ direction: "rtl", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Radar Chart - Locations */}
        {radarData.length >= 3 && (
          <Card className="shadow-elegant">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Building className="h-5 w-5 text-primary" />
                مقارنة المواقع (رادار)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
                    <Radar name="المطابقة %" dataKey="compliance" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.25} />
                    <Legend wrapperStyle={{ direction: "rtl", fontSize: 12 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Room-level breakdown */}
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Building className="h-5 w-5 text-primary" />
              نسبة المطابقة حسب الغرفة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-72 overflow-y-auto">
            {roomStats.map(room => (
              <div key={room.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium truncate max-w-[60%]">{room.shortName}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px]">{room.location}</Badge>
                    <span className={cn(
                      "font-bold",
                      room.compliance >= 90 ? "text-success" : room.compliance >= 70 ? "text-warning" : "text-destructive"
                    )}>
                      {room.compliance}%
                    </span>
                  </div>
                </div>
                <Progress
                  value={room.compliance}
                  className={cn(
                    "h-2",
                    room.compliance >= 90 ? "[&>div]:bg-success" : room.compliance >= 70 ? "[&>div]:bg-warning" : "[&>div]:bg-destructive"
                  )}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Non-compliant items table */}
      {nonCompliantItems.length > 0 && (
        <Card className="shadow-elegant">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <XCircle className="h-5 w-5 text-destructive" />
              أكثر البنود عدم مطابقة
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {nonCompliantItems.map((item, i) => (
                <div key={i} className="flex items-center justify-between py-2.5 gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-destructive/15 text-destructive text-xs font-bold grid place-items-center shrink-0">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{item.item}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{item.category}</p>
                    </div>
                  </div>
                  <Badge variant="destructive" className="shrink-0">{item.count} مرة</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
