import { useMemo } from "react"
import { motion } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Truck, TrendingDown, TrendingUp, Scale, Clock, AlertTriangle, Star, Zap, CheckCircle2, XCircle, MinusCircle, ArrowUp, ArrowDown, Minus
} from "lucide-react"
import {
  PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts"
import type { PurchaseOrder, Requisition, VendorContract, ThreeWayMatch, NCR } from "@/utils/procurementHelpers"
import { formatCurrency } from "@/utils/procurementHelpers"
import { cn } from "@/lib/utils"

const COLORS = [
  "hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--success))",
  "hsl(var(--destructive))", "hsl(var(--accent))", "hsl(var(--muted-foreground))"
]

interface AdvancedKPIPanelProps {
  filteredPOs: PurchaseOrder[]
  filteredReqs: Requisition[]
  contracts: VendorContract[]
  threeWayMatches: ThreeWayMatch[]
  ncrs: NCR[]
  totalSpend: number
  totalEstimate: number
}

// Circular gauge SVG component
function CircularGauge({ value, max = 100, color, label, benchmark, benchmarkLabel }: {
  value: number; max?: number; color: string; label: string; benchmark?: number; benchmarkLabel?: string
}) {
  const pct = Math.min(value / max * 100, 100)
  const r = 52, cx = 60, cy = 60, circumference = 2 * Math.PI * r
  const offset = circumference - (pct / 100) * circumference

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
        <motion.circle
          cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="10"
          strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        <text x={cx} y={cy - 4} textAnchor="middle" className="fill-foreground text-xl font-bold">{value}%</text>
        <text x={cx} y={cy + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">{label}</text>
      </svg>
      {benchmark !== undefined && (
        <div className="text-[10px] text-muted-foreground text-center">
          المعيار العالمي: <span className="font-semibold text-foreground">{benchmark}%</span>
          {benchmarkLabel && <span className="mr-1">({benchmarkLabel})</span>}
        </div>
      )}
    </div>
  )
}

// Simulated previous quarter data for comparison
const PREV_QUARTER = {
  otdRate: 72, vfmPct: 8, matchRate: 40, cycleTime: 18,
  totalSpend: 38000, automationRate: 25, avgRating: 3.6, openNCRs: 3,
}

function TrendIndicator({ current, previous, inverted = false, format: fmt }: {
  current: number; previous: number; inverted?: boolean; format?: "pct" | "currency" | "days" | "count"
}) {
  const diff = current - previous
  const pctChange = previous > 0 ? Math.round((diff / previous) * 100) : 0
  const isPositive = inverted ? diff < 0 : diff > 0
  const isNeutral = diff === 0

  let displayDiff = ""
  if (fmt === "currency") displayDiff = formatCurrency(Math.abs(diff))
  else if (fmt === "days") displayDiff = `${Math.abs(diff)} يوم`
  else if (fmt === "pct") displayDiff = `${Math.abs(diff)}%`
  else displayDiff = Math.abs(diff).toString()

  return (
    <div className="flex items-center gap-1">
      {isNeutral ? (
        <Minus className="h-3 w-3 text-muted-foreground" />
      ) : isPositive ? (
        <ArrowUp className="h-3 w-3 text-success" />
      ) : (
        <ArrowDown className="h-3 w-3 text-destructive" />
      )}
      <span className={cn("text-[11px] font-semibold", isNeutral ? "text-muted-foreground" : isPositive ? "text-success" : "text-destructive")}>
        {displayDiff} ({pctChange > 0 ? "+" : ""}{pctChange}%)
      </span>
    </div>
  )
}

function QoQComparison({ otdRate, vfmPct, matchRate, cycleTime, totalSpend, automationRate, avgRating, openNCRs }: {
  otdRate: number; vfmPct: number; matchRate: number; cycleTime: number
  totalSpend: number; automationRate: number; avgRating: number; openNCRs: number
}) {
  const metrics = [
    { label: "OTD", current: otdRate, prev: PREV_QUARTER.otdRate, unit: "%", fmt: "pct" as const, icon: Truck, color: "text-primary", bg: "bg-primary/10" },
    { label: "VFM", current: vfmPct, prev: PREV_QUARTER.vfmPct, unit: "%", fmt: "pct" as const, icon: TrendingDown, color: "text-success", bg: "bg-success/10" },
    { label: "المطابقة الثلاثية", current: matchRate, prev: PREV_QUARTER.matchRate, unit: "%", fmt: "pct" as const, icon: Scale, color: "text-warning", bg: "bg-warning/10" },
    { label: "Cycle Time", current: cycleTime, prev: PREV_QUARTER.cycleTime, unit: " يوم", fmt: "days" as const, icon: Clock, color: "text-primary", bg: "bg-primary/10", inverted: true },
    { label: "الإنفاق", current: totalSpend, prev: PREV_QUARTER.totalSpend, unit: "", fmt: "currency" as const, icon: TrendingDown, color: "text-destructive", bg: "bg-destructive/10", inverted: true },
    { label: "تحويل PR→PO", current: automationRate, prev: PREV_QUARTER.automationRate, unit: "%", fmt: "pct" as const, icon: Zap, color: "text-accent-foreground", bg: "bg-accent/10" },
    { label: "تقييم الموردين", current: Math.round(avgRating * 10) / 10, prev: PREV_QUARTER.avgRating, unit: "/5", fmt: "count" as const, icon: Star, color: "text-success", bg: "bg-success/10" },
    { label: "NCRs مفتوحة", current: openNCRs, prev: PREV_QUARTER.openNCRs, unit: "", fmt: "count" as const, icon: AlertTriangle, color: "text-warning", bg: "bg-warning/10", inverted: true },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
      {metrics.map((m, i) => {
        const diff = m.current - m.prev
        const isPositive = m.inverted ? diff < 0 : diff > 0
        const isNeutral = diff === 0
        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={cn(
              "rounded-lg border p-3 text-center space-y-1.5 transition-colors",
              isNeutral ? "border-muted" : isPositive ? "border-success/30 bg-success/5" : "border-destructive/20 bg-destructive/5"
            )}
          >
            <div className={`w-7 h-7 rounded-md ${m.bg} grid place-items-center mx-auto`}>
              <m.icon className={`h-3.5 w-3.5 ${m.color}`} />
            </div>
            <p className="text-[10px] text-muted-foreground leading-tight">{m.label}</p>
            <p className="text-base font-bold leading-none">
              {m.fmt === "currency" ? formatCurrency(m.current) : `${m.current}${m.unit}`}
            </p>
            <p className="text-[9px] text-muted-foreground">
              السابق: {m.fmt === "currency" ? formatCurrency(m.prev) : `${m.prev}${m.unit}`}
            </p>
            <TrendIndicator current={m.current} previous={m.prev} inverted={m.inverted} format={m.fmt} />
          </motion.div>
        )
      })}
    </div>
  )
}

export default function AdvancedKPIPanel({
  filteredPOs, filteredReqs, contracts, threeWayMatches, ncrs, totalSpend, totalEstimate
}: AdvancedKPIPanelProps) {

  // OTD breakdown
  const otdData = useMemo(() => {
    const withOtd = filteredPOs.filter(o => o.otdStatus)
    const early = withOtd.filter(o => o.otdStatus === "مبكر").length
    const onTime = withOtd.filter(o => o.otdStatus === "في الموعد").length
    const late = withOtd.filter(o => o.otdStatus === "متأخر").length
    const total = withOtd.length
    const rate = total ? Math.round((early + onTime) / total * 100) : 0
    return { early, onTime, late, total, rate }
  }, [filteredPOs])

  // VFM
  const vfm = useMemo(() => {
    const savings = totalEstimate - totalSpend
    const pct = totalEstimate > 0 ? Math.round((savings / totalEstimate) * 100) : 0
    return { savings, pct: Math.max(pct, 0), totalEstimate, totalSpend }
  }, [totalSpend, totalEstimate])

  // 3-Way Match breakdown
  const matchData = useMemo(() => {
    const total = threeWayMatches.length
    const matched = threeWayMatches.filter(m => m.overallStatus === "مطابق").length
    const minor = threeWayMatches.filter(m => m.overallStatus === "فرق بسيط").length
    const major = threeWayMatches.filter(m => m.overallStatus === "فرق جوهري").length
    const rate = total ? Math.round(matched / total * 100) : 0
    return { matched, minor, major, total, rate }
  }, [threeWayMatches])

  // Spending by category
  const categorySpend = useMemo(() => {
    const operational = filteredPOs.filter(o => o.category === "تشغيلي").reduce((s, o) => s + o.totalAmount, 0)
    const capital = filteredPOs.filter(o => o.category === "أصل رأسمالي").reduce((s, o) => s + o.totalAmount, 0)
    return [
      { name: "تشغيلي", value: operational },
      { name: "رأسمالي", value: capital },
    ].filter(d => d.value > 0)
  }, [filteredPOs])

  // Spending by vendor (top 6)
  const vendorSpend = useMemo(() => {
    const map = new Map<string, number>()
    filteredPOs.forEach(o => map.set(o.vendor, (map.get(o.vendor) || 0) + o.totalAmount))
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([vendor, value]) => ({
        vendor: vendor.length > 18 ? vendor.substring(0, 18) + "…" : vendor,
        value,
        pct: totalSpend > 0 ? Math.round(value / totalSpend * 100) : 0
      }))
  }, [filteredPOs, totalSpend])

  // Secondary metrics
  const cycleData = useMemo(() => {
    const days = filteredPOs.filter(o => o.actualDelivery).map(o =>
      Math.round((new Date(o.actualDelivery!).getTime() - new Date(o.createdAt).getTime()) / 86400000)
    )
    return days.length ? Math.round(days.reduce((a, b) => a + b, 0) / days.length) : 0
  }, [filteredPOs])

  const openNCRs = ncrs.filter(n => n.status === "مفتوح" || n.status === "قيد المعالجة").length
  const avgRating = contracts.length
    ? (contracts.reduce((s, c) => s + c.rating, 0) / contracts.length).toFixed(1)
    : "0"
  const automationRate = useMemo(() => {
    const converted = filteredReqs.filter(r => r.status === "محول لأمر شراء").length
    return filteredReqs.length ? Math.round(converted / filteredReqs.length * 100) : 0
  }, [filteredReqs])

  const cardVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 260, damping: 22 } }
  }

  return (
    <motion.div
      className="space-y-5"
      initial="hidden" animate="visible"
      variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }}
    >
      {/* Section 1 — 3 Gauge KPI Cards */}
      <motion.div variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }} className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* OTD */}
        <motion.div variants={cardVariants}>
          <Card className="h-full border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 grid place-items-center">
                  <Truck className="h-4 w-4 text-primary" />
                </div>
                التوريد في الموعد (OTD)
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <CircularGauge value={otdData.rate} color="hsl(var(--primary))" label="OTD" benchmark={95} benchmarkLabel="World Class" />
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-success" />مبكر</span>
                  <Badge variant="outline" className="text-success border-success/30">{otdData.early}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1"><MinusCircle className="h-3 w-3 text-primary" />في الموعد</span>
                  <Badge variant="outline" className="text-primary border-primary/30">{otdData.onTime}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1"><XCircle className="h-3 w-3 text-destructive" />متأخر</span>
                  <Badge variant="outline" className="text-destructive border-destructive/30">{otdData.late}</Badge>
                </div>
                <div className="pt-1 border-t text-muted-foreground">إجمالي: {otdData.total} أوامر</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* VFM */}
        <motion.div variants={cardVariants}>
          <Card className="h-full border-success/20 bg-gradient-to-br from-success/5 to-transparent">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-success/10 grid place-items-center">
                  <TrendingDown className="h-4 w-4 text-success" />
                </div>
                كفاءة الإنفاق (VFM)
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <CircularGauge value={vfm.pct} color="hsl(var(--success))" label="توفير" benchmark={10} benchmarkLabel="Industry" />
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">التقديري</span>
                  <span className="font-semibold">{formatCurrency(vfm.totalEstimate)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">الفعلي</span>
                  <span className="font-semibold">{formatCurrency(vfm.totalSpend)}</span>
                </div>
                <div className="flex items-center justify-between border-t pt-1">
                  <span className="text-success font-medium">الوفورات</span>
                  <span className="font-bold text-success">{formatCurrency(vfm.savings)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* 3-Way Match */}
        <motion.div variants={cardVariants}>
          <Card className="h-full border-warning/20 bg-gradient-to-br from-warning/5 to-transparent">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-warning/10 grid place-items-center">
                  <Scale className="h-4 w-4 text-warning" />
                </div>
                المطابقة الثلاثية
              </CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-4">
              <CircularGauge value={matchData.rate} color="hsl(var(--warning))" label="مطابقة" benchmark={90} benchmarkLabel="Best Practice" />
              <div className="flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-success" />مطابق</span>
                  <Badge variant="outline" className="text-success border-success/30">{matchData.matched}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1"><MinusCircle className="h-3 w-3 text-warning" />فرق بسيط</span>
                  <Badge variant="outline" className="text-warning border-warning/30">{matchData.minor}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1"><XCircle className="h-3 w-3 text-destructive" />فرق جوهري</span>
                  <Badge variant="outline" className="text-destructive border-destructive/30">{matchData.major}</Badge>
                </div>
                <div className="pt-1 border-t text-muted-foreground">إجمالي: {matchData.total} عمليات</div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Section 1.5 — Quarter-over-Quarter Comparison */}
      <motion.div variants={cardVariants}>
        <Card className="border-accent/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              مقارنة الأداء — الربع الحالي vs الربع السابق
            </CardTitle>
          </CardHeader>
          <CardContent>
            <QoQComparison
              otdRate={otdData.rate}
              vfmPct={vfm.pct}
              matchRate={matchData.rate}
              cycleTime={cycleData}
              totalSpend={totalSpend}
              automationRate={automationRate}
              avgRating={parseFloat(avgRating)}
              openNCRs={openNCRs}
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Section 2 — Spending Charts */}
      <motion.div variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div variants={cardVariants}>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع الإنفاق حسب الفئة</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={categorySpend} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {categorySpend.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع الإنفاق حسب المورد</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={vendorSpend} layout="vertical" margin={{ right: 40 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                  <YAxis type="category" dataKey="vendor" width={130} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]}
                    label={{ position: "right", formatter: (v: number) => `${totalSpend > 0 ? Math.round(v / totalSpend * 100) : 0}%`, fontSize: 10 }} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Section 3 — Secondary Metrics Ribbon */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardContent className="py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                {
                  icon: Clock, label: "زمن الدورة الشرائية", value: `${cycleData} يوم`,
                  sub: "المعيار: 14 يوم", color: "text-primary", bg: "bg-primary/10",
                  progress: Math.min(cycleData / 30 * 100, 100), good: cycleData <= 14
                },
                {
                  icon: AlertTriangle, label: "تقارير عدم مطابقة مفتوحة", value: openNCRs.toString(),
                  sub: openNCRs === 0 ? "لا توجد حالات" : "تحتاج متابعة", color: "text-warning", bg: "bg-warning/10",
                  progress: 0, good: openNCRs === 0
                },
                {
                  icon: Zap, label: "نسبة تحويل الطلبات", value: `${automationRate}%`,
                  sub: "PR → PO", color: "text-accent-foreground", bg: "bg-accent/10",
                  progress: automationRate, good: automationRate >= 60
                },
                {
                  icon: Star, label: "متوسط تقييم الموردين", value: `${avgRating} / 5`,
                  sub: `${contracts.length} مورد`, color: "text-success", bg: "bg-success/10",
                  progress: (parseFloat(avgRating) / 5) * 100, good: parseFloat(avgRating) >= 4
                },
              ].map((m, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                  <div className={`w-9 h-9 rounded-lg ${m.bg} grid place-items-center shrink-0`}>
                    <m.icon className={`h-4 w-4 ${m.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[11px] text-muted-foreground truncate">{m.label}</p>
                    <p className="text-lg font-bold leading-tight">{m.value}</p>
                    {m.progress > 0 && <Progress value={m.progress} className="h-1.5 mt-1" />}
                    <p className="text-[10px] mt-0.5">
                      <span className={m.good ? "text-success" : "text-warning"}>{m.sub}</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
