import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Progress } from "@/components/ui/progress"
import { StatCard } from "@/components/StatCard"
import { cn } from "@/lib/utils"
import { format, subDays, subMonths, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, differenceInDays } from "date-fns"
import { motion } from "framer-motion"
import {
  BarChart3, TrendingDown, TrendingUp, ShoppingCart, FileCheck, DollarSign, Clock, Truck, Scale, Download, Printer,
  Star, AlertTriangle, Brain, Target, ArrowUpDown, CheckCircle2, XCircle, CalendarIcon, Activity, Gauge, Zap,
  ArrowUp, ArrowDown, Minus, Filter, RotateCcw, PieChart as PieChartIcon, LineChart as LineChartIcon
} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { formatCurrency, formatDate } from "@/utils/procurementHelpers"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts"
import { usePurchaseRequisitions, usePurchaseOrders, useContracts, useGoodsReceipts } from "@/hooks/useProcurementData"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--accent))"]

const reportAiActions: AIQuickAction[] = [
  { id: "executive", label: "ملخص تنفيذي", icon: BarChart3, color: "text-primary", bgColor: "bg-primary/10", prompt: "أعد ملخصاً تنفيذياً شاملاً لأداء المشتريات مع مقارنة بالمعايير العالمية" },
  { id: "forecast", label: "توقعات الإنفاق", icon: TrendingDown, color: "text-success", bgColor: "bg-success/10", prompt: "توقع الإنفاق للأشهر القادمة بناءً على البيانات التاريخية" },
  { id: "optimize", label: "فرص التحسين", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حدد فرص تحسين عمليات المشتريات وتقليل التكاليف" },
  { id: "vendor-risk", label: "تحليل مخاطر الموردين", icon: Target, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل مخاطر الموردين بناءً على أداء التوريد والجودة والأسعار" },
]

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

const departments = ["الكل", "الشؤون الإدارية", "تقنية المعلومات", "إدارة المرافق", "الخدمات المساندة"]
const periodPresets = [
  { label: "هذا الشهر", value: "thisMonth" },
  { label: "الشهر الماضي", value: "lastMonth" },
  { label: "هذا الربع", value: "thisQuarter" },
  { label: "الربع الماضي", value: "lastQuarter" },
  { label: "آخر 90 يوم", value: "last90" },
  { label: "آخر 6 أشهر", value: "last6m" },
  { label: "السنة الحالية", value: "thisYear" },
  { label: "مخصص", value: "custom" },
]

const categories = ["الكل", "تشغيلي", "أصل رأسمالي"]
const priorities = ["الكل", "عاجل", "عادي", "منخفض"]

// Gauge component for KPI visualization
function KPIGauge({ value, max, label, target, unit = "%", color }: { value: number; max: number; label: string; target: number; unit?: string; color: string }) {
  const pct = Math.min((value / max) * 100, 100)
  const targetPct = Math.min((target / max) * 100, 100)
  const isGood = color === "success" ? value >= target : value <= target

  return (
    <div className="text-center space-y-2">
      <div className="relative w-24 h-24 mx-auto">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
          <circle cx="50" cy="50" r="42" fill="none" stroke={`hsl(var(--${color}))`} strokeWidth="8"
            strokeDasharray={`${pct * 2.64} 264`} strokeLinecap="round" className="transition-all duration-1000" />
          {/* Target marker */}
          <circle cx="50" cy="50" r="42" fill="none" stroke={`hsl(var(--${color}) / 0.3)`} strokeWidth="2"
            strokeDasharray={`2 ${264 - 2}`} strokeDashoffset={`${-targetPct * 2.64}`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold">{typeof value === 'number' && !isNaN(value) ? (Number.isInteger(value) ? value : value.toFixed(1)) : '—'}</span>
          <span className="text-[10px] text-muted-foreground">{unit}</span>
        </div>
      </div>
      <p className="text-xs font-medium">{label}</p>
      <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
        <span>الهدف: {target}{unit}</span>
        {isGood ? <CheckCircle2 className="h-3 w-3 text-success" /> : <AlertTriangle className="h-3 w-3 text-warning" />}
      </div>
    </div>
  )
}

// Trend indicator
function TrendBadge({ current, previous, inverse = false }: { current: number; previous: number; inverse?: boolean }) {
  if (!previous || previous === 0) return <Badge variant="outline" className="text-[10px]">—</Badge>
  const change = ((current - previous) / previous) * 100
  const isPositive = inverse ? change < 0 : change > 0
  const Icon = change > 0 ? ArrowUp : change < 0 ? ArrowDown : Minus
  return (
    <Badge className={cn("text-[10px] gap-0.5", isPositive ? "bg-success/15 text-success" : change === 0 ? "bg-muted text-muted-foreground" : "bg-destructive/15 text-destructive")}>
      <Icon className="h-2.5 w-2.5" />{Math.abs(change).toFixed(1)}%
    </Badge>
  )
}

// Mini sparkline
function Sparkline({ data, color = "primary" }: { data: number[]; color?: string }) {
  if (!data.length) return null
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1
  const w = 80, h = 28
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / range) * h}`).join(" ")
  return (
    <svg width={w} height={h} className="inline-block">
      <polyline points={points} fill="none" stroke={`hsl(var(--${color}))`} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  )
}

export default function ProcurementReports() {
  const { data: dbReqs } = usePurchaseRequisitions()
  const { data: dbPOs } = usePurchaseOrders()
  const { data: dbContracts } = useContracts()
  const { data: dbGRNs } = useGoodsReceipts()

  // Map DB data to arrays with safe defaults
  const allRequisitions = useMemo(() => (dbReqs || []).map((r: any) => ({
    id: r.pr_number || r.id, department: r.department || "", status: r.status || "",
    totalEstimate: r.estimated_total || 0, createdAt: r.created_at || "", priority: r.priority || "",
    category: r.category || "", vendor: "",
  })), [dbReqs])

  const allPurchaseOrders = useMemo(() => (dbPOs || []).map((r: any) => ({
    id: r.po_number || r.id, vendor: r.vendor_name || "", status: r.status || "",
    totalAmount: r.total_amount || 0, createdAt: r.created_at || "", category: r.category || "",
    expectedDelivery: r.expected_delivery || "", actualDelivery: r.actual_delivery || null,
    paymentTerms: r.payment_terms || "", approvedBy: r.approved_by || "",
    otdStatus: r.delivery_status || null, department: r.department || "", priority: r.priority || "",
    items: [],
  })), [dbPOs])

  const allContracts = useMemo(() => (dbContracts || []).map((r: any) => ({
    id: r.contract_number || r.id, vendor: r.vendor_name || "", value: r.total_value || 0,
    rating: r.vendor_rating || 3,
  })), [dbContracts])

  const allGoodsReceipts = useMemo(() => (dbGRNs || []).map((r: any) => ({
    id: r.grn_number || r.id, vendor: r.vendor_name || "", matchStatus: r.match_status || "معلق",
  })), [dbGRNs])

  // Derive vendors from live data
  const vendors = useMemo(() => ["الكل", ...Array.from(new Set(allPurchaseOrders.map((o: any) => o.vendor).filter(Boolean)))], [allPurchaseOrders])

  // Three-way match placeholder (derived from GRNs + POs)
  const threeWayMatches = useMemo(() => {
    return allGoodsReceipts.map((grn: any, i: number) => {
      const po = allPurchaseOrders.find((p: any) => p.id === grn.poId) || allPurchaseOrders[i]
      return {
        poId: po?.id || `PO-${i}`,
        grnId: grn.id || `GRN-${i}`,
        invoiceNumber: `INV-${String(i + 1).padStart(3, "0")}`,
        poAmount: po?.totalAmount || 0,
        invoiceAmount: po?.totalAmount || 0,
        variance: 0,
        overallStatus: grn.matchStatus || "معلق",
      }
    })
  }, [allGoodsReceipts, allPurchaseOrders])

  const [periodPreset, setPeriodPreset] = useState("thisYear")
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()
  const [filterDept, setFilterDept] = useState("الكل")
  const [filterVendor, setFilterVendor] = useState("الكل")
  const [filterCategory, setFilterCategory] = useState("الكل")
  const [filterPriority, setFilterPriority] = useState("الكل")
  const [comparisonMode, setComparisonMode] = useState<"previous" | "qoq" | "yoy">("previous")

  // Resolve period preset to dates
  const resolvedDates = useMemo(() => {
    const now = new Date()
    switch (periodPreset) {
      case "thisMonth": return { from: startOfMonth(now), to: endOfMonth(now) }
      case "lastMonth": return { from: startOfMonth(subMonths(now, 1)), to: endOfMonth(subMonths(now, 1)) }
      case "thisQuarter": return { from: startOfQuarter(now), to: endOfQuarter(now) }
      case "lastQuarter": return { from: startOfQuarter(subMonths(now, 3)), to: endOfQuarter(subMonths(now, 3)) }
      case "last90": return { from: subDays(now, 90), to: now }
      case "last6m": return { from: subMonths(now, 6), to: now }
      case "thisYear": return { from: new Date(now.getFullYear(), 0, 1), to: now }
      case "custom": return { from: dateFrom, to: dateTo }
      default: return { from: undefined, to: undefined }
    }
  }, [periodPreset, dateFrom, dateTo])

  // Comparison period
  const comparisonDates = useMemo(() => {
    const { from, to } = resolvedDates
    if (!from || !to) return { from: undefined, to: undefined }
    const days = differenceInDays(to, from)
    switch (comparisonMode) {
      case "previous": return { from: subDays(from, days + 1), to: subDays(from, 1) }
      case "qoq": return { from: subMonths(from, 3), to: subMonths(to, 3) }
      case "yoy": return { from: subMonths(from, 12), to: subMonths(to, 12) }
      default: return { from: undefined, to: undefined }
    }
  }, [resolvedDates, comparisonMode])

  const filterData = useCallback((data: any[], dateField: string, from?: Date, to?: Date) => {
    return data.filter(r => {
      const matchDept = filterDept === "الكل" || r.department === filterDept
      const matchVendor = filterVendor === "الكل" || r.vendor === filterVendor
      const matchCat = filterCategory === "الكل" || r.category === filterCategory
      const matchPri = filterPriority === "الكل" || r.priority === filterPriority
      const d = new Date(r[dateField])
      const matchFrom = !from || d >= from
      const matchTo = !to || d <= to
      return matchDept && matchVendor && matchCat && matchPri && matchFrom && matchTo
    })
  }, [filterDept, filterVendor, filterCategory, filterPriority])

  // Current period data
  const filteredReqs = useMemo(() => filterData(allRequisitions, "createdAt", resolvedDates.from, resolvedDates.to), [filterData, resolvedDates])
  const filteredPOs = useMemo(() => filterData(allPurchaseOrders, "createdAt", resolvedDates.from, resolvedDates.to), [filterData, resolvedDates])

  // Previous period data for comparison
  const prevReqs = useMemo(() => filterData(allRequisitions, "createdAt", comparisonDates.from, comparisonDates.to), [filterData, comparisonDates])
  const prevPOs = useMemo(() => filterData(allPurchaseOrders, "createdAt", comparisonDates.from, comparisonDates.to), [filterData, comparisonDates])

  // KPIs - Current
  const totalSpend = useMemo(() => filteredPOs.reduce((s, o) => s + o.totalAmount, 0), [filteredPOs])
  const matchRate = allGoodsReceipts.filter(r => r.matchStatus === "مطابق").length / Math.max(allGoodsReceipts.length, 1) * 100
  const threeWayRate = threeWayMatches.filter(m => m.overallStatus === "مطابق").length / Math.max(threeWayMatches.length, 1) * 100
  const otdOrders = filteredPOs.filter(o => o.otdStatus)
  const otdRate = otdOrders.length ? (otdOrders.filter(o => o.otdStatus === "في الموعد" || o.otdStatus === "مبكر").length / otdOrders.length * 100) : 0
  const cycleData = useMemo(() => filteredPOs.filter(o => o.actualDelivery).map(o => {
    const created = new Date(o.createdAt).getTime()
    const delivered = new Date(o.actualDelivery!).getTime()
    return { name: o.id, days: Math.round((delivered - created) / (1000 * 60 * 60 * 24)), vendor: o.vendor }
  }), [filteredPOs])
  const avgCycleTime = cycleData.length ? cycleData.reduce((s, c) => s + c.days, 0) / cycleData.length : 0
  const totalEstimate = useMemo(() => filteredReqs.filter(r => r.status === "محول لأمر شراء" || r.status === "معتمد").reduce((s, r) => s + r.totalEstimate, 0), [filteredReqs])
  const savings = totalEstimate - totalSpend
  const savingsPercent = totalEstimate ? (savings / totalEstimate) * 100 : 0

  // KPIs - Previous
  const prevSpend = useMemo(() => prevPOs.reduce((s, o) => s + o.totalAmount, 0), [prevPOs])
  const prevOtdOrders = prevPOs.filter(o => o.otdStatus)
  const prevOtdRate = prevOtdOrders.length ? (prevOtdOrders.filter(o => o.otdStatus === "في الموعد" || o.otdStatus === "مبكر").length / prevOtdOrders.length * 100) : 0
  const prevCycleData = prevPOs.filter(o => o.actualDelivery).map(o => {
    const created = new Date(o.createdAt).getTime()
    const delivered = new Date(o.actualDelivery!).getTime()
    return Math.round((delivered - created) / (1000 * 60 * 60 * 24))
  })
  const prevAvgCycle = prevCycleData.length ? prevCycleData.reduce((s, c) => s + c, 0) / prevCycleData.length : 0
  const prevEstimate = prevReqs.filter(r => r.status === "محول لأمر شراء" || r.status === "معتمد").reduce((s, r) => s + r.totalEstimate, 0)
  const prevSavings = prevEstimate - prevSpend
  const prevSavingsPercent = prevEstimate ? (prevSavings / prevEstimate) * 100 : 0

  // Vendor performance
  const vendorPerf = useMemo(() => {
    const vendorMap = new Map<string, { vendor: string; rating: number; value: number; otd: number; total: number; quality: number; avgCycle: number }>()
    allContracts.forEach(c => {
      const pos = filteredPOs.filter(o => o.vendor === c.vendor)
      const otdCount = pos.filter(o => o.otdStatus === "في الموعد" || o.otdStatus === "مبكر").length
      const cycles = pos.filter(o => o.actualDelivery).map(o => {
        const d = (new Date(o.actualDelivery!).getTime() - new Date(o.createdAt).getTime()) / (1000 * 60 * 60 * 24)
        return Math.round(d)
      })
      vendorMap.set(c.vendor, {
        vendor: c.vendor.length > 25 ? c.vendor.substring(0, 25) + "..." : c.vendor,
        rating: c.rating,
        value: c.value,
        otd: otdCount,
        total: pos.length,
        quality: allGoodsReceipts.filter(r => r.vendor === c.vendor && r.matchStatus === "مطابق").length,
        avgCycle: cycles.length ? Math.round(cycles.reduce((a, b) => a + b, 0) / cycles.length) : 0,
      })
    })
    return Array.from(vendorMap.values())
  }, [filteredPOs])

  // Chart data
  const statusData = useMemo(() => [
    { name: "معتمد", value: filteredReqs.filter(r => r.status === "معتمد").length },
    { name: "بانتظار", value: filteredReqs.filter(r => r.status === "بانتظار المراجعة").length },
    { name: "محول لأمر شراء", value: filteredReqs.filter(r => r.status === "محول لأمر شراء").length },
    { name: "مسودة", value: filteredReqs.filter(r => r.status === "مسودة").length },
  ], [filteredReqs])

  const deptData = useMemo(() => departments.slice(1).map(dept => ({
    department: dept.length > 15 ? dept.substring(0, 15) + "…" : dept,
    current: filteredReqs.filter(r => r.department === dept).reduce((s, r) => s + r.totalEstimate, 0),
    previous: prevReqs.filter(r => r.department === dept).reduce((s, r) => s + r.totalEstimate, 0),
  })), [filteredReqs, prevReqs])

  const categoryData = useMemo(() => [
    { name: "تشغيلي", value: filteredPOs.filter(o => o.category === "تشغيلي").reduce((s, o) => s + o.totalAmount, 0) },
    { name: "أصل رأسمالي", value: filteredPOs.filter(o => o.category === "أصل رأسمالي").reduce((s, o) => s + o.totalAmount, 0) },
  ], [filteredPOs])

  // Monthly trend data
  const monthlyTrend = useMemo(() => {
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    return months.map((m, i) => {
      const monthPOs = allPurchaseOrders.filter(o => new Date(o.createdAt).getMonth() === i)
      const monthReqs = allRequisitions.filter(r => new Date(r.createdAt).getMonth() === i)
      return {
        month: m.substring(0, 3),
        spend: monthPOs.reduce((s, o) => s + o.totalAmount, 0),
        orders: monthPOs.length,
        reqs: monthReqs.length,
      }
    })
  }, [])

  // Sparkline data
  const spendSparkline = monthlyTrend.map(m => m.spend)
  const ordersSparkline = monthlyTrend.map(m => m.orders)

  const activeFiltersCount = [filterDept, filterVendor, filterCategory, filterPriority].filter(f => f !== "الكل").length + (periodPreset !== "thisYear" ? 1 : 0)

  const handleReset = () => {
    setPeriodPreset("thisYear")
    setDateFrom(undefined)
    setDateTo(undefined)
    setFilterDept("الكل")
    setFilterVendor("الكل")
    setFilterCategory("الكل")
    setFilterPriority("الكل")
  }

  const handleExport = () => {
    const bom = "\uFEFF"
    const data = `تقرير المشتريات المتقدم\nالفترة,${resolvedDates.from ? format(resolvedDates.from, "yyyy/MM/dd") : "الكل"} - ${resolvedDates.to ? format(resolvedDates.to, "yyyy/MM/dd") : "الكل"}\nالقسم,${filterDept}\nالمورد,${filterVendor}\n\nالمؤشرات التشغيلية\nإجمالي الإنفاق,${totalSpend}\nCycle Time,${avgCycleTime.toFixed(1)} يوم\nOTD,${otdRate.toFixed(0)}%\n3-Way Match,${threeWayRate.toFixed(0)}%\nVFM,${savingsPercent.toFixed(1)}%\nالوفورات,${savings}\n\nالإنفاق حسب القسم\n${deptData.map(d => `${d.department},${d.current}`).join("\n")}\n\nأداء الموردين\n${vendorPerf.map(v => `${v.vendor},${v.rating}/5,OTD:${v.total ? Math.round(v.otd / v.total * 100) : 0}%`).join("\n")}`
    const blob = new Blob([bom + data], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "procurement-kpi-report.csv"; a.click()
  }

  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>تقارير KPI المشتريات</title>
      <style>
        body{font-family:'Segoe UI',Arial,sans-serif;padding:30px;color:#1a1a1a}
        .header{text-align:center;margin-bottom:30px;border-bottom:3px solid #2563eb;padding-bottom:15px}
        .header h1{color:#2563eb;margin:0 0 5px}
        .header p{color:#666;margin:0;font-size:13px}
        .logo{font-size:24px;font-weight:bold;color:#2563eb;margin-bottom:5px}
        .kpi-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px}
        .kpi{border:1px solid #e5e7eb;border-radius:8px;padding:12px;text-align:center}
        .kpi-value{font-size:22px;font-weight:bold;color:#2563eb}
        .kpi-label{font-size:11px;color:#666;margin-top:4px}
        .kpi-trend{font-size:10px;margin-top:2px}
        .kpi-trend.up{color:#16a34a}.kpi-trend.down{color:#dc2626}
        table{width:100%;border-collapse:collapse;margin:16px 0}
        th,td{border:1px solid #e5e7eb;padding:8px;text-align:right;font-size:12px}
        th{background:#f8fafc;font-weight:600}
        h3{color:#2563eb;font-size:14px;margin:20px 0 8px;border-bottom:1px solid #e5e7eb;padding-bottom:5px}
        .target-row{display:flex;justify-content:space-between;font-size:11px;color:#888;margin-top:4px}
        @media print{body{padding:15px}}
      </style></head><body>
      <div class="header">
        <div class="logo">جمعية أبناء</div>
        <h1>تقرير مؤشرات أداء المشتريات التشغيلية</h1>
        <p>التاريخ: ${new Date().toLocaleDateString("ar-SA")} | الفترة: ${resolvedDates.from ? format(resolvedDates.from, "yyyy/MM/dd") : "الكل"} - ${resolvedDates.to ? format(resolvedDates.to, "yyyy/MM/dd") : "الكل"} | القسم: ${filterDept}</p>
      </div>
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-value">${formatCurrency(totalSpend)}</div><div class="kpi-label">إجمالي الإنفاق</div><div class="target-row"><span>السابق: ${formatCurrency(prevSpend)}</span></div></div>
        <div class="kpi"><div class="kpi-value">${avgCycleTime.toFixed(1)} يوم</div><div class="kpi-label">Cycle Time</div><div class="target-row"><span>الهدف: ≤10 أيام</span></div></div>
        <div class="kpi"><div class="kpi-value">${otdRate.toFixed(0)}%</div><div class="kpi-label">OTD التسليم في الموعد</div><div class="target-row"><span>الهدف: ≥90%</span></div></div>
        <div class="kpi"><div class="kpi-value">${threeWayRate.toFixed(0)}%</div><div class="kpi-label">3-Way Match</div><div class="target-row"><span>الهدف: ≥95%</span></div></div>
        <div class="kpi"><div class="kpi-value">${savingsPercent.toFixed(1)}%</div><div class="kpi-label">VFM الوفورات</div><div class="target-row"><span>الهدف: ≥8%</span></div></div>
        <div class="kpi"><div class="kpi-value">${vendorPerf.length ? (vendorPerf.reduce((s, v) => s + v.rating, 0) / vendorPerf.length).toFixed(1) : '—'}/5</div><div class="kpi-label">تقييم الموردين</div><div class="target-row"><span>الهدف: ≥4.0</span></div></div>
      </div>
      <h3>أداء الموردين</h3>
      <table><tr><th>المورد</th><th>التقييم</th><th>OTD</th><th>الجودة</th><th>Cycle Time</th><th>قيمة العقد</th></tr>
      ${vendorPerf.map(v => `<tr><td>${v.vendor}</td><td>${v.rating}/5</td><td>${v.total ? Math.round(v.otd / v.total * 100) : 0}%</td><td>${v.quality} مطابق</td><td>${v.avgCycle} يوم</td><td>${formatCurrency(v.value)}</td></tr>`).join("")}</table>
      <h3>المطابقة الثلاثية</h3>
      <table><tr><th>PO</th><th>GRN</th><th>الفاتورة</th><th>مبلغ PO</th><th>مبلغ الفاتورة</th><th>الفرق</th><th>النتيجة</th></tr>
      ${threeWayMatches.map(m => `<tr><td>${m.poId}</td><td>${m.grnId}</td><td>${m.invoiceNumber}</td><td>${formatCurrency(m.poAmount)}</td><td>${formatCurrency(m.invoiceAmount)}</td><td>${formatCurrency(m.variance)}</td><td>${m.overallStatus}</td></tr>`).join("")}</table>
      </body></html>`)
    w.document.close(); w.print()
  }

  const comparisonLabel = comparisonMode === "qoq" ? "مقارنة ربعية (QoQ)" : comparisonMode === "yoy" ? "مقارنة سنوية (YoY)" : "مقارنة بالفترة السابقة"

  return (
    <Layout title="تقارير المشتريات" subtitle="KPIs تشغيلية متقدمة مع مقارنات زمنية ومعيارية">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>

        {/* Advanced Filters Bar */}
        <motion.div variants={itemVariants}>
          <Card className="border-primary/20">
            <CardContent className="pt-4 pb-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5 text-sm font-medium text-primary">
                  <Filter className="h-4 w-4" />
                  <span>الفلاتر</span>
                  {activeFiltersCount > 0 && <Badge className="bg-primary text-primary-foreground h-5 w-5 p-0 text-[10px] flex items-center justify-center rounded-full">{activeFiltersCount}</Badge>}
                </div>

                <Select value={periodPreset} onValueChange={setPeriodPreset}>
                  <SelectTrigger className="w-[150px] h-8 text-xs"><CalendarIcon className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                  <SelectContent>{periodPresets.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
                </Select>

                {periodPreset === "custom" && (
                  <>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className={cn("h-8 text-xs", !dateFrom && "text-muted-foreground")}>{dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من"}</Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" /></PopoverContent>
                    </Popover>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className={cn("h-8 text-xs", !dateTo && "text-muted-foreground")}>{dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى"}</Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" /></PopoverContent>
                    </Popover>
                  </>
                )}

                <div className="h-6 w-px bg-border" />

                <Select value={filterDept} onValueChange={setFilterDept}>
                  <SelectTrigger className="w-[140px] h-8 text-xs"><SelectValue placeholder="القسم" /></SelectTrigger>
                  <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>

                <Select value={filterVendor} onValueChange={setFilterVendor}>
                  <SelectTrigger className="w-[150px] h-8 text-xs"><SelectValue placeholder="المورد" /></SelectTrigger>
                  <SelectContent>{vendors.map(v => <SelectItem key={v} value={v}>{v.length > 20 ? v.substring(0, 20) + "…" : v}</SelectItem>)}</SelectContent>
                </Select>

                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-[120px] h-8 text-xs"><SelectValue placeholder="الفئة" /></SelectTrigger>
                  <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>

                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                  <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>

                <div className="h-6 w-px bg-border" />

                <Select value={comparisonMode} onValueChange={(v: any) => setComparisonMode(v)}>
                  <SelectTrigger className="w-[160px] h-8 text-xs"><ArrowUpDown className="h-3 w-3 ml-1" /><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="previous">الفترة السابقة</SelectItem>
                    <SelectItem value="qoq">ربعية (QoQ)</SelectItem>
                    <SelectItem value="yoy">سنوية (YoY)</SelectItem>
                  </SelectContent>
                </Select>

                {activeFiltersCount > 0 && (
                  <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={handleReset}><RotateCcw className="h-3 w-3 ml-1" />إعادة تعيين</Button>
                )}

                <div className="flex-1" />
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleExport}><Download className="h-3 w-3 ml-1" />تصدير</Button>
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handlePrint}><Printer className="h-3 w-3 ml-1" />طباعة</Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* KPI Gauges Row */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2"><Gauge className="h-5 w-5 text-primary" />مؤشرات الأداء التشغيلية (KPIs) — {comparisonLabel}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
                {/* 1. Total Spend */}
                <div className="text-center space-y-2 border rounded-lg p-4">
                  <DollarSign className="h-6 w-6 mx-auto text-primary" />
                  <p className="text-xl font-bold">{formatCurrency(totalSpend)}</p>
                  <p className="text-xs text-muted-foreground">إجمالي الإنفاق</p>
                  <TrendBadge current={totalSpend} previous={prevSpend} inverse />
                  <Sparkline data={spendSparkline} color="primary" />
                </div>

                {/* 2. Cycle Time */}
                <div className="text-center space-y-2 border rounded-lg p-4">
                  <KPIGauge value={avgCycleTime} max={30} label="Cycle Time (أيام)" target={10} unit=" يوم" color="primary" />
                  <TrendBadge current={avgCycleTime} previous={prevAvgCycle} inverse />
                </div>

                {/* 3. OTD */}
                <div className="text-center space-y-2 border rounded-lg p-4">
                  <KPIGauge value={otdRate} max={100} label="OTD التسليم %" target={90} color="success" />
                  <TrendBadge current={otdRate} previous={prevOtdRate} />
                </div>

                {/* 4. 3-Way Match */}
                <div className="text-center space-y-2 border rounded-lg p-4">
                  <KPIGauge value={threeWayRate} max={100} label="3-Way Match %" target={95} color="primary" />
                </div>

                {/* 5. VFM Savings */}
                <div className="text-center space-y-2 border rounded-lg p-4">
                  <KPIGauge value={savingsPercent} max={20} label="VFM الوفورات %" target={8} color="success" />
                  <TrendBadge current={savingsPercent} previous={prevSavingsPercent} />
                </div>

                {/* 6. Vendor Rating */}
                <div className="text-center space-y-2 border rounded-lg p-4">
                  <KPIGauge value={vendorPerf.length ? vendorPerf.reduce((s, v) => s + v.rating, 0) / vendorPerf.length : 0} max={5} label="تقييم الموردين" target={4} unit="/5" color="warning" />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Tabs */}
        <motion.div variants={itemVariants}>
          <Tabs defaultValue="trends">
            <TabsList className="flex-wrap">
              <TabsTrigger value="trends"><LineChartIcon className="h-3.5 w-3.5 ml-1" />الاتجاهات</TabsTrigger>
              <TabsTrigger value="overview"><PieChartIcon className="h-3.5 w-3.5 ml-1" />نظرة عامة</TabsTrigger>
              <TabsTrigger value="vendors"><Star className="h-3.5 w-3.5 ml-1" />بطاقة أداء الموردين</TabsTrigger>
              <TabsTrigger value="match"><Scale className="h-3.5 w-3.5 ml-1" />المطابقة الثلاثية</TabsTrigger>
              <TabsTrigger value="benchmarking"><Target className="h-3.5 w-3.5 ml-1" />المقارنة المعيارية</TabsTrigger>
            </TabsList>

            {/* Trends Tab */}
            <TabsContent value="trends" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle className="text-base">اتجاه الإنفاق الشهري</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={monthlyTrend}>
                        <defs>
                          <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Area type="monotone" dataKey="spend" stroke="hsl(var(--primary))" fill="url(#spendGrad)" strokeWidth={2} name="الإنفاق" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-base">حجم الطلبات والأوامر الشهرية</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="reqs" name="طلبات احتياج" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="orders" name="أوامر شراء" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader><CardTitle className="text-base">Cycle Time حسب أمر الشراء (أيام)</CardTitle></CardHeader>
                <CardContent>
                  {cycleData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={cycleData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip content={({ active, payload }) => active && payload?.length ? (
                          <div className="bg-background border rounded-lg p-2 shadow text-sm">
                            <p className="font-medium">{payload[0]?.payload?.name}</p>
                            <p className="text-muted-foreground">{payload[0]?.payload?.vendor}</p>
                            <p className="font-bold">{payload[0]?.value} يوم</p>
                            <p className="text-[10px] text-muted-foreground">الهدف: ≤10 أيام</p>
                          </div>
                        ) : null} />
                        {/* Reference line for target */}
                        <Bar dataKey="days" radius={[4, 4, 0, 0]}>
                          {cycleData.map((entry, i) => (
                            <Cell key={i} fill={entry.days <= 10 ? "hsl(var(--success))" : entry.days <= 15 ? "hsl(var(--warning))" : "hsl(var(--destructive))"} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <p className="text-muted-foreground text-center py-8">لا توجد بيانات كافية</p>}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6 mt-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle className="text-base">حالة الطلبات</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                          {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Legend />
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-base">الإنفاق حسب القسم (الفترة الحالية vs السابقة)</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={deptData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                        <YAxis type="category" dataKey="department" width={110} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                        <Bar dataKey="current" name="الحالية" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={12} />
                        <Bar dataKey="previous" name="السابقة" fill="hsl(var(--muted-foreground))" radius={[0, 4, 4, 0]} barSize={12} opacity={0.4} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader><CardTitle className="text-base">تشغيلي vs رأسمالي</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name }) => name}>
                          {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader><CardTitle className="text-base">ملخص الفترة</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { label: "عدد الطلبات", current: filteredReqs.length, prev: prevReqs.length },
                        { label: "أوامر الشراء", current: filteredPOs.length, prev: prevPOs.length },
                        { label: "الإنفاق", current: totalSpend, prev: prevSpend, isCurrency: true },
                        { label: "الوفورات", current: savings, prev: prevSavings, isCurrency: true },
                      ].map((item, i) => (
                        <div key={i} className="border rounded-lg p-3 space-y-1">
                          <p className="text-xs text-muted-foreground">{item.label}</p>
                          <p className="text-lg font-bold">{item.isCurrency ? formatCurrency(item.current) : item.current}</p>
                          <div className="flex items-center gap-1">
                            <span className="text-[10px] text-muted-foreground">السابق: {item.isCurrency ? formatCurrency(item.prev) : item.prev}</span>
                            <TrendBadge current={item.current} previous={item.prev} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Vendors Tab - Scorecard */}
            <TabsContent value="vendors" className="space-y-6 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2"><Star className="h-4 w-4" />بطاقة أداء الموردين (Vendor Scorecard)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {vendorPerf.map((v, i) => {
                      const otdPct = v.total ? Math.round(v.otd / v.total * 100) : 0
                      const overallScore = ((v.rating / 5) * 40 + (otdPct / 100) * 30 + (v.quality > 0 ? 20 : 0) + (v.avgCycle <= 10 ? 10 : v.avgCycle <= 15 ? 5 : 0))
                      return (
                        <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} className="border rounded-xl p-5 hover:shadow-md transition-shadow">
                          <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold",
                                overallScore >= 80 ? "bg-success/15 text-success" : overallScore >= 60 ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive"
                              )}>{Math.round(overallScore)}</div>
                              <div>
                                <h4 className="font-semibold">{v.vendor}</h4>
                                <p className="text-xs text-muted-foreground">قيمة العقد: {formatCurrency(v.value)}</p>
                              </div>
                            </div>
                            <Badge className={overallScore >= 80 ? "bg-success/15 text-success" : overallScore >= 60 ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive"}>
                              {overallScore >= 80 ? "ممتاز" : overallScore >= 60 ? "جيد" : "ضعيف"}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-5 gap-3">
                            {[
                              { label: "التقييم العام", value: `${v.rating}/5`, pct: (v.rating / 5) * 100, color: v.rating >= 4 ? "success" : v.rating >= 3 ? "warning" : "destructive" },
                              { label: "OTD التوريد", value: `${otdPct}%`, pct: otdPct, color: otdPct >= 90 ? "success" : otdPct >= 75 ? "warning" : "destructive" },
                              { label: "الجودة", value: `${v.quality} مطابق`, pct: v.quality > 0 ? 80 : 20, color: v.quality > 0 ? "success" : "destructive" },
                              { label: "Cycle Time", value: `${v.avgCycle} يوم`, pct: Math.max(0, 100 - (v.avgCycle / 30 * 100)), color: v.avgCycle <= 10 ? "success" : v.avgCycle <= 15 ? "warning" : "destructive" },
                              { label: "أوامر الشراء", value: `${v.total}`, pct: Math.min(100, v.total * 25), color: "primary" },
                            ].map((metric, j) => (
                              <div key={j} className="text-center space-y-1.5">
                                <p className="text-[10px] text-muted-foreground">{metric.label}</p>
                                <p className={cn("text-sm font-bold", `text-${metric.color}`)}>{metric.value}</p>
                                <Progress value={metric.pct} className="h-1.5" />
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Vendor Radar */}
              <Card>
                <CardHeader><CardTitle className="text-base">مقارنة الموردين (Radar)</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={350}>
                    <RadarChart data={[
                      { metric: "التقييم", ...Object.fromEntries(vendorPerf.map(v => [v.vendor, (v.rating / 5) * 100])) },
                      { metric: "OTD", ...Object.fromEntries(vendorPerf.map(v => [v.vendor, v.total ? (v.otd / v.total) * 100 : 0])) },
                      { metric: "الجودة", ...Object.fromEntries(vendorPerf.map(v => [v.vendor, v.quality > 0 ? 80 : 20])) },
                      { metric: "السرعة", ...Object.fromEntries(vendorPerf.map(v => [v.vendor, Math.max(0, 100 - v.avgCycle * 3)])) },
                      { metric: "الحجم", ...Object.fromEntries(vendorPerf.map(v => [v.vendor, Math.min(100, v.total * 25)])) },
                    ]}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="metric" />
                      <PolarRadiusAxis domain={[0, 100]} />
                      {vendorPerf.slice(0, 4).map((v, i) => (
                        <Radar key={i} name={v.vendor} dataKey={v.vendor} stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.15} />
                      ))}
                      <Legend />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 3-Way Match Tab */}
            <TabsContent value="match" className="space-y-6 mt-4">
              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2"><Scale className="h-4 w-4" />تقرير المطابقة الثلاثية (3-Way Match)</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="text-center border rounded-lg p-4 bg-success/5">
                      <CheckCircle2 className="h-5 w-5 text-success mx-auto mb-1" />
                      <p className={`text-2xl font-bold ${threeWayRate >= 80 ? "text-success" : "text-warning"}`}>{threeWayRate.toFixed(0)}%</p>
                      <p className="text-xs text-muted-foreground">نسبة المطابقة</p>
                      <p className="text-[10px] text-muted-foreground mt-1">الهدف: ≥95%</p>
                    </div>
                    <div className="text-center border rounded-lg p-4 bg-destructive/5">
                      <XCircle className="h-5 w-5 text-destructive mx-auto mb-1" />
                      <p className="text-2xl font-bold text-destructive">{threeWayMatches.filter(m => m.overallStatus !== "مطابق").length}</p>
                      <p className="text-xs text-muted-foreground">فروقات مفتوحة</p>
                    </div>
                    <div className="text-center border rounded-lg p-4 bg-warning/5">
                      <DollarSign className="h-5 w-5 text-warning mx-auto mb-1" />
                      <p className="text-2xl font-bold text-warning">{formatCurrency(Math.abs(threeWayMatches.reduce((s, m) => s + m.variance, 0)))}</p>
                      <p className="text-xs text-muted-foreground">قيمة الفروقات</p>
                    </div>
                    <div className="text-center border rounded-lg p-4 bg-primary/5">
                      <Activity className="h-5 w-5 text-primary mx-auto mb-1" />
                      <p className="text-2xl font-bold text-primary">{threeWayMatches.length}</p>
                      <p className="text-xs text-muted-foreground">إجمالي المطابقات</p>
                    </div>
                  </div>

                  {threeWayMatches.map((m, i) => (
                    <div key={i} className="border rounded-lg p-4 mb-3 hover:shadow-sm transition-shadow">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 text-sm">
                          <Badge variant="outline" className="font-mono">{m.poId}</Badge>
                          <span className="text-muted-foreground">↔</span>
                          <Badge variant="outline" className="font-mono">{m.grnId}</Badge>
                          <span className="text-muted-foreground">↔</span>
                          <Badge variant="outline" className="font-mono">{m.invoiceNumber}</Badge>
                        </div>
                        <Badge className={m.overallStatus === "مطابق" ? "bg-success/15 text-success" : m.overallStatus === "فرق بسيط" ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive"}>{m.overallStatus}</Badge>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-sm">
                        <div><span className="text-muted-foreground">PO:</span> <span className="font-medium">{formatCurrency(m.poAmount)}</span></div>
                        <div><span className="text-muted-foreground">GRN:</span> <span className="font-medium">{formatCurrency(m.poAmount)}</span></div>
                        <div><span className="text-muted-foreground">فاتورة:</span> <span className="font-medium">{formatCurrency(m.invoiceAmount)}</span></div>
                        <div><span className="text-muted-foreground">فرق:</span> <span className={cn("font-bold", m.variance !== 0 ? "text-destructive" : "text-success")}>{formatCurrency(m.variance)} (0%)</span></div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Benchmarking Tab */}
            <TabsContent value="benchmarking" className="space-y-6 mt-4">
              {(() => {
                const benchmarks = [
                  { kpi: "Cycle Time (أيام)", yours: avgCycleTime, industry: 15, worldClass: 7, icon: Clock, target: 10 },
                  { kpi: "OTD التسليم في الموعد", yours: Math.round(otdRate), industry: 85, worldClass: 95, icon: Truck, suffix: "%", target: 90 },
                  { kpi: "3-Way Match Rate", yours: Math.round(threeWayRate), industry: 80, worldClass: 95, icon: Scale, suffix: "%", target: 95 },
                  { kpi: "نسبة الوفر VFM", yours: Number(savingsPercent.toFixed(1)), industry: 5, worldClass: 12, icon: TrendingDown, suffix: "%", target: 8 },
                  { kpi: "تقييم الموردين (من 5)", yours: vendorPerf.length ? Number((vendorPerf.reduce((s, v) => s + v.rating, 0) / vendorPerf.length).toFixed(1)) : 0, industry: 3.5, worldClass: 4.5, icon: Star, target: 4 },
                  { kpi: "نسبة أتمتة الطلبات", yours: Math.round(filteredReqs.filter(r => r.status === "محول لأمر شراء").length / Math.max(filteredReqs.length, 1) * 100), industry: 60, worldClass: 90, icon: Zap, suffix: "%", target: 75 },
                ]

                const getStatus = (b: typeof benchmarks[0]) => {
                  const isLower = b.kpi.includes("Cycle Time")
                  if (isLower) return b.yours <= b.worldClass ? "world" : b.yours <= b.industry ? "good" : "below"
                  return b.yours >= b.worldClass ? "world" : b.yours >= b.industry ? "good" : "below"
                }

                const radarData = benchmarks.map(b => ({
                  kpi: b.kpi.length > 18 ? b.kpi.substring(0, 18) + "…" : b.kpi,
                  yours: b.kpi.includes("Cycle Time") ? Math.max(0, 100 - (b.yours / 30 * 100)) : (b.suffix === "%" ? b.yours : b.yours / 5 * 100),
                  industry: b.kpi.includes("Cycle Time") ? Math.max(0, 100 - (b.industry / 30 * 100)) : (b.suffix === "%" ? b.industry : b.industry / 5 * 100),
                  worldClass: b.kpi.includes("Cycle Time") ? Math.max(0, 100 - (b.worldClass / 30 * 100)) : (b.suffix === "%" ? b.worldClass : b.worldClass / 5 * 100),
                }))

                const worldCount = benchmarks.filter(b => getStatus(b) === "world").length
                const goodCount = benchmarks.filter(b => getStatus(b) === "good").length
                const belowCount = benchmarks.filter(b => getStatus(b) === "below").length

                return (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <StatCard title="أفضل من المعيار العالمي" value={worldCount} icon={CheckCircle2} variant="success" />
                      <StatCard title="ضمن معيار الصناعة" value={goodCount} icon={Target} variant="warning" />
                      <StatCard title="أقل من المعيار" value={belowCount} icon={XCircle} variant="rose" />
                    </div>

                    <Card>
                      <CardHeader><CardTitle className="text-base flex items-center gap-2"><ArrowUpDown className="h-4 w-4" />مقارنة الأداء مع المعايير</CardTitle></CardHeader>
                      <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart data={radarData} layout="vertical">
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis type="number" domain={[0, 100]} tickFormatter={v => `${v}%`} />
                            <YAxis type="category" dataKey="kpi" width={140} tick={{ fontSize: 11 }} />
                            <Tooltip formatter={(v: number) => `${v.toFixed(0)}%`} />
                            <Legend />
                            <Bar dataKey="yours" name="أداؤك" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={10} />
                            <Bar dataKey="industry" name="معيار الصناعة" fill="hsl(var(--warning))" radius={[0, 4, 4, 0]} barSize={10} />
                            <Bar dataKey="worldClass" name="الأفضل عالمياً" fill="hsl(var(--success))" radius={[0, 4, 4, 0]} barSize={10} />
                          </BarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader><CardTitle className="text-base">تفاصيل المقارنة المعيارية</CardTitle></CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {benchmarks.map((b, i) => {
                            const status = getStatus(b)
                            const suffix = b.suffix || ""
                            return (
                              <div key={i} className="border rounded-lg p-4">
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-2">
                                    <b.icon className="h-4 w-4 text-muted-foreground" />
                                    <h4 className="font-medium text-sm">{b.kpi}</h4>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-muted-foreground">الهدف: {b.target}{suffix}</span>
                                    <Badge className={status === "world" ? "bg-success/15 text-success" : status === "good" ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive"}>
                                      {status === "world" ? "متفوق" : status === "good" ? "جيد" : "يحتاج تحسين"}
                                    </Badge>
                                  </div>
                                </div>
                                <div className="grid grid-cols-3 gap-3 text-center text-sm">
                                  <div className="border rounded p-2 bg-primary/5">
                                    <p className="text-xs text-muted-foreground mb-1">أداؤك</p>
                                    <p className="font-bold text-primary text-lg">{typeof b.yours === 'number' ? (Number.isInteger(b.yours) ? b.yours : b.yours.toFixed(1)) : b.yours}{suffix}</p>
                                  </div>
                                  <div className="border rounded p-2 bg-warning/5">
                                    <p className="text-xs text-muted-foreground mb-1">معيار الصناعة</p>
                                    <p className="font-bold text-warning text-lg">{b.industry}{suffix}</p>
                                  </div>
                                  <div className="border rounded p-2 bg-success/5">
                                    <p className="text-xs text-muted-foreground mb-1">الأفضل عالمياً</p>
                                    <p className="font-bold text-success text-lg">{b.worldClass}{suffix}</p>
                                  </div>
                                </div>
                                <div className="mt-3 w-full bg-muted rounded-full h-2 overflow-hidden">
                                  {(() => {
                                    const isLower = b.kpi.includes("Cycle Time")
                                    const max = isLower ? 30 : (b.suffix === "%" ? 100 : 5)
                                    const pct = isLower ? Math.max(0, 100 - (b.yours / max * 100)) : (b.yours / max * 100)
                                    return <div className={`h-2 rounded-full transition-all duration-1000 ${status === "world" ? "bg-success" : status === "good" ? "bg-warning" : "bg-destructive"}`} style={{ width: `${Math.min(100, pct)}%` }} />
                                  })()}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )
              })()}
            </TabsContent>
          </Tabs>
        </motion.div>

        <PageAIAnalysisPanel
          title="تحليلات المشتريات الذكية"
          actions={reportAiActions}
          buildContext={useCallback(() => `إجمالي الإنفاق: ${formatCurrency(totalSpend)} (السابق: ${formatCurrency(prevSpend)})\n3-Way Match: ${threeWayRate.toFixed(0)}%\nOTD: ${otdRate.toFixed(0)}% (السابق: ${prevOtdRate.toFixed(0)}%)\nCycle Time: ${avgCycleTime.toFixed(1)} يوم (السابق: ${prevAvgCycle.toFixed(1)})\nVFM: ${savingsPercent.toFixed(1)}% (السابق: ${prevSavingsPercent.toFixed(1)}%)\nالقسم: ${filterDept} | المورد: ${filterVendor}\nأداء الموردين: ${vendorPerf.map(v => `${v.vendor}: ${v.rating}/5, OTD:${v.total ? Math.round(v.otd / v.total * 100) : 0}%`).join(", ")}`, [totalSpend, prevSpend, threeWayRate, otdRate, prevOtdRate, avgCycleTime, prevAvgCycle, savingsPercent, prevSavingsPercent, filterDept, filterVendor, vendorPerf])}
        />
      </motion.div>
    </Layout>
  )
}
