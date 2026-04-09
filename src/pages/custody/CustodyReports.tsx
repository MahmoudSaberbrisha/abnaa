import { useState, useMemo, useCallback } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { StatCard } from "@/components/StatCard"
import {
  BarChart3, UserCheck, Package, Download, Printer, FileText, Shield, TrendingUp,
  Users, PieChartIcon, ArrowRightLeft, Clock, DollarSign, Activity, AlertTriangle,
  CheckCircle2, XCircle, Timer, Layers, Gauge, CalendarCheck, Wrench
} from "lucide-react"
import {
  getHandoverStatusColor, getConditionColor, formatDate
} from "@/utils/custodyHelpers"
import { useCustodyHandovers, useCustodyReturns, useCustodyTransfers, useCustodyAlerts } from "@/hooks/useCustodyData"
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  LineChart, Line, ComposedChart, Scatter
} from "recharts"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import { PrintShareButtons, buildInfoGridHTML, buildTableHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import { toast } from "@/components/ui/sonner"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--accent))", "#6366f1", "#ec4899", "#14b8a6"]
const container = { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 220 } } }

// === Mock financial data per asset type ===
const ASSET_VALUES: Record<string, number> = {
  "أصل ثابت": 25000, "جهاز إلكتروني": 8500, "مفتاح/بطاقة": 150,
  "أدوات": 1200, "أثاث": 3500, "مركبة": 85000
}
const DEPRECIATION_RATES: Record<string, number> = {
  "أصل ثابت": 10, "جهاز إلكتروني": 25, "مفتاح/بطاقة": 0,
  "أدوات": 15, "أثاث": 12.5, "مركبة": 20
}

export default function CustodyReports() {
  const { data: dbHandovers = [] } = useCustodyHandovers()
  const { data: dbReturns = [] } = useCustodyReturns()
  const { data: dbTransfers = [] } = useCustodyTransfers()
  const { data: dbAlerts = [] } = useCustodyAlerts()
  // Map DB snake_case to component camelCase
  const custodyHandovers = dbHandovers.map((h: any) => ({
    ...h, department: h.department || h.employee_department || "", assetType: h.asset_type || h.custody_type || "",
    handoverDate: h.handover_date || "", condition: h.condition_at_handover || h.condition || "",
    acknowledgment: h.is_acknowledged ?? h.acknowledgment ?? false, expectedReturn: h.expected_return_date || h.expected_return || "",
    employeeId: h.employee_id || "", employeeName: h.employee_name || "", assetName: h.asset_name || "",
  }))
  const custodyReturns = dbReturns.map((r: any) => ({
    ...r, handoverId: r.handover_id || "", conditionBefore: r.condition || "", conditionAfter: r.condition || "",
    inspectedBy: r.inspected_by || "",
  }))
  const custodyTransfers = dbTransfers as any[]
  const custodyAlerts = dbAlerts as any[]
  const [deptFilter, setDeptFilter] = useState("all")
  const [periodFilter, setPeriodFilter] = useState("all")

  const departments = useMemo(() => [...new Set(custodyHandovers.map(h => h.department))], [])

  const filtered = useMemo(() => {
    let data = custodyHandovers
    if (deptFilter !== "all") data = data.filter(h => h.department === deptFilter)
    if (periodFilter !== "all") {
      const now = Date.now()
      const days = periodFilter === "30" ? 30 : periodFilter === "90" ? 90 : 365
      data = data.filter(h => (now - new Date(h.handoverDate).getTime()) / 86400000 <= days)
    }
    return data
  }, [deptFilter, periodFilter])

  const active = filtered.filter(h => h.status === "نشط")
  const returned = filtered.filter(h => h.status === "مُرجع")
  const damaged = filtered.filter(h => h.condition === "تالف")
  const complianceRate = filtered.length > 0 ? Math.round((filtered.filter(h => h.acknowledgment).length / filtered.length) * 100) : 0
  const avgDays = active.length > 0 ? Math.round(active.reduce((sum, h) => sum + Math.floor((Date.now() - new Date(h.handoverDate).getTime()) / 86400000), 0) / active.length) : 0

  // === Financial Calculations ===
  const totalAssetValue = useMemo(() => filtered.reduce((s, h) => s + (ASSET_VALUES[h.assetType] || 0), 0), [filtered])
  const activeAssetValue = useMemo(() => active.reduce((s, h) => s + (ASSET_VALUES[h.assetType] || 0), 0), [active])
  const totalDepreciation = useMemo(() => filtered.reduce((s, h) => {
    const val = ASSET_VALUES[h.assetType] || 0
    const rate = DEPRECIATION_RATES[h.assetType] || 0
    const years = Math.max(0.5, (Date.now() - new Date(h.handoverDate).getTime()) / (365.25 * 86400000))
    return s + Math.min(val, val * (rate / 100) * years)
  }, 0), [filtered])
  const netBookValue = totalAssetValue - totalDepreciation
  const damagedValue = useMemo(() => damaged.reduce((s, h) => s + (ASSET_VALUES[h.assetType] || 0), 0), [damaged])

  const financialByDept = useMemo(() => departments.map(d => {
    const items = filtered.filter(h => h.department === d)
    const val = items.reduce((s, h) => s + (ASSET_VALUES[h.assetType] || 0), 0)
    const dep = items.reduce((s, h) => {
      const v = ASSET_VALUES[h.assetType] || 0
      const r = DEPRECIATION_RATES[h.assetType] || 0
      const y = Math.max(0.5, (Date.now() - new Date(h.handoverDate).getTime()) / (365.25 * 86400000))
      return s + Math.min(v, v * (r / 100) * y)
    }, 0)
    return { dept: d, قيمة: Math.round(val), إهلاك: Math.round(dep), صافي: Math.round(val - dep) }
  }), [departments, filtered])

  const financialByType = useMemo(() => {
    const types = [...new Set(filtered.map(h => h.assetType))]
    return types.map(t => {
      const items = filtered.filter(h => h.assetType === t)
      return { name: t, عدد: items.length, قيمة: items.length * (ASSET_VALUES[t] || 0) }
    }).sort((a, b) => b.قيمة - a.قيمة)
  }, [filtered])

  // === Lifecycle Analysis ===
  const lifecycleData = useMemo(() => {
    const stages = { "تسليم": 0, "تشغيل": 0, "صيانة": 0, "إرجاع": 0, "تالف/مفقود": 0 }
    filtered.forEach(h => {
      if (h.status === "نشط") {
        const days = Math.floor((Date.now() - new Date(h.handoverDate).getTime()) / 86400000)
        if (days < 30) stages["تسليم"]++
        else stages["تشغيل"]++
      } else if (h.status === "مُرجع") stages["إرجاع"]++
      else if (h.status === "تالف" || h.status === "مفقود") stages["تالف/مفقود"]++
      else if (h.status === "محوّل") stages["صيانة"]++
    })
    return Object.entries(stages).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const agingBuckets = useMemo(() => {
    const buckets = { "0-30 يوم": 0, "31-90 يوم": 0, "91-180 يوم": 0, "181-365 يوم": 0, "+365 يوم": 0 }
    active.forEach(h => {
      const d = Math.floor((Date.now() - new Date(h.handoverDate).getTime()) / 86400000)
      if (d <= 30) buckets["0-30 يوم"]++
      else if (d <= 90) buckets["31-90 يوم"]++
      else if (d <= 180) buckets["91-180 يوم"]++
      else if (d <= 365) buckets["181-365 يوم"]++
      else buckets["+365 يوم"]++
    })
    return Object.entries(buckets).map(([name, value]) => ({ name, value }))
  }, [active])

  const conditionTransition = useMemo(() => {
    const conditions = ["ممتاز", "جيد", "مقبول", "تالف"]
    return conditions.map(c => ({
      name: c,
      عند_التسليم: filtered.filter(h => h.condition === c).length,
      عند_الإرجاع: custodyReturns.filter(r => r.conditionBefore === c || r.conditionAfter === c).length
    }))
  }, [filtered])

  // === Compliance Metrics ===
  const inspectionRate = useMemo(() => {
    const withInspection = custodyReturns.filter(r => r.inspectedBy).length
    return custodyReturns.length > 0 ? Math.round((withInspection / custodyReturns.length) * 100) : 0
  }, [])

  const overdueItems = useMemo(() =>
    active.filter(h => h.expectedReturn && new Date(h.expectedReturn) < new Date()),
  [active])

  const acknowledgmentByDept = useMemo(() => departments.map(d => {
    const items = filtered.filter(h => h.department === d)
    const acked = items.filter(h => h.acknowledgment).length
    return { dept: d, نسبة_الامتثال: items.length > 0 ? Math.round((acked / items.length) * 100) : 0, إجمالي: items.length, مكتمل: acked }
  }), [departments, filtered])

  const radarData = useMemo(() => departments.map(d => {
    const items = filtered.filter(h => h.department === d)
    const acked = items.filter(h => h.acknowledgment).length
    return {
      dept: d,
      امتثال: items.length > 0 ? Math.round((acked / items.length) * 100) : 0,
      عهد: items.length * 10,
      إرجاع: custodyReturns.filter(r => filtered.find(h => h.id === r.handoverId && h.department === d)).length * 20,
    }
  }), [departments, filtered])

  // Data for charts/tables
  const typeData = useMemo(() => Object.entries(
    filtered.reduce((acc, h) => { acc[h.assetType] = (acc[h.assetType] || 0) + 1; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value })), [filtered])

  const statusData = useMemo(() => Object.entries(
    filtered.reduce((acc, h) => { acc[h.status] = (acc[h.status] || 0) + 1; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value })), [filtered])

  const monthlyTrend = [
    { month: "يناير", تسليم: 3, إرجاع: 1, تحويل: 0 },
    { month: "فبراير", تسليم: 2, إرجاع: 0, تحويل: 1 },
    { month: "مارس", تسليم: 4, إرجاع: 2, تحويل: 0 },
    { month: "أبريل", تسليم: 1, إرجاع: 1, تحويل: 1 },
    { month: "مايو", تسليم: 3, إرجاع: 2, تحويل: 0 },
    { month: "يونيو", تسليم: 2, إرجاع: 3, تحويل: 1 },
  ]

  const employeeRanking = useMemo(() => Object.entries(
    filtered.reduce((acc: Record<string, number>, h: any) => { const name = h.employeeName || h.employee_name || ""; acc[name] = (acc[name] || 0) + 1; return acc }, {} as Record<string, number>)
  ).map(([name, count]) => ({ name, count: count as number })).sort((a, b) => b.count - a.count), [filtered])

  // === Export ===
  const exportCSV = useCallback(() => {
    const headers = "الرقم,الأصل,النوع,الموظف,القسم,الحالة,حالة الأصل,التاريخ,الموقع,القيمة,الإهلاك السنوي\n"
    const rows = filtered.map(h => {
      const val = ASSET_VALUES[h.assetType] || 0
      const dep = Math.round(val * (DEPRECIATION_RATES[h.assetType] || 0) / 100)
      return `${h.id},${h.assetName},${h.assetType},${h.employeeName},${h.department},${h.status},${h.condition},${formatDate(h.handoverDate)},${h.location || ""},${val},${dep}`
    }).join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "custody_full_report.csv"; link.click()
    toast.success("تم تصدير التقرير بنجاح")
  }, [filtered])

  // === Print ===
  const getPrintContent = useCallback(() => {
    const statsHTML = buildInfoGridHTML([
      { label: "إجمالي التسليمات", value: String(filtered.length) },
      { label: "عهد نشطة", value: String(active.length) },
      { label: "إرجاعات", value: String(returned.length) },
      { label: "تحويلات", value: String(custodyTransfers.length) },
      { label: "معدل الامتثال", value: `${complianceRate}%` },
      { label: "متوسط مدة الحيازة", value: `${avgDays} يوم` },
      { label: "القيمة الإجمالية", value: `${(totalAssetValue / 1000).toFixed(0)} ألف ر.س` },
      { label: "صافي القيمة الدفترية", value: `${(netBookValue / 1000).toFixed(0)} ألف ر.س` },
    ])

    const detailsTable = buildTableHTML(
      ["الرقم", "الأصل", "النوع", "الموظف", "القسم", "الحالة", "القيمة", "التاريخ"],
      filtered.map(h => [
        h.id, h.assetName, h.assetType, h.employeeName, h.department,
        `<span class="badge ${h.status === "نشط" ? "badge-green" : h.status === "مُرجع" ? "badge-blue" : "badge-red"}">${h.status}</span>`,
        `${(ASSET_VALUES[h.assetType] || 0).toLocaleString()} ر.س`,
        formatDate(h.handoverDate)
      ])
    )

    const financialTable = `<div class="section"><h3 class="section-title">التقرير المالي حسب القسم</h3>${buildTableHTML(
      ["القسم", "القيمة الإجمالية", "الإهلاك المتراكم", "صافي القيمة"],
      financialByDept.map(d => [d.dept, `${d.قيمة.toLocaleString()} ر.س`, `${d.إهلاك.toLocaleString()} ر.س`, `${d.صافي.toLocaleString()} ر.س`])
    )}</div>`

    const complianceTable = `<div class="section"><h3 class="section-title">تقرير الامتثال</h3>${buildTableHTML(
      ["القسم", "إجمالي العهد", "الإقرارات المكتملة", "نسبة الامتثال"],
      acknowledgmentByDept.map(d => [d.dept, String(d.إجمالي), String(d.مكتمل), `<span class="badge ${d.نسبة_الامتثال >= 80 ? "badge-green" : d.نسبة_الامتثال >= 50 ? "badge-yellow" : "badge-red"}">${d.نسبة_الامتثال}%</span>`])
    )}</div>`

    const overdueTable = overdueItems.length > 0 ? `<div class="section"><h3 class="section-title">العهد المتأخرة عن الإرجاع (${overdueItems.length})</h3>${buildTableHTML(
      ["الرقم", "الأصل", "الموظف", "تاريخ الإرجاع المتوقع", "أيام التأخر"],
      overdueItems.map(h => [h.id, h.assetName, h.employeeName, formatDate(h.expectedReturn!), String(Math.floor((Date.now() - new Date(h.expectedReturn!).getTime()) / 86400000))])
    )}</div>` : ""

    const sigs = buildSignaturesHTML(["مدير العهد", "المدير المالي", "مدير الامتثال", "المدير العام"])

    return `
      <div class="section"><h3 class="section-title">ملخص تنفيذي</h3>${statsHTML}</div>
      ${financialTable}
      ${complianceTable}
      ${overdueTable}
      <div class="section"><h3 class="section-title">تفاصيل العهد</h3>${detailsTable}</div>
      ${sigs}
    `
  }, [filtered, active, returned, complianceRate, avgDays, totalAssetValue, netBookValue, financialByDept, acknowledgmentByDept, overdueItems])

  const fmt = (n: number) => n >= 1000000 ? `${(n / 1000000).toFixed(1)}M` : n >= 1000 ? `${(n / 1000).toFixed(0)}K` : String(n)

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل العهد", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لحالة العهد والتوزيع" },
    { id: "tracking", label: "تتبع الحركة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل حركة العهد والتسليم والإرجاع" },
    { id: "alerts", label: "تنبيهات ذكية", icon: AlertTriangle, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "حدد العهد المتأخرة والمشكلات المحتملة" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات تقارير العهد`



  return (
    <Layout title="تقارير العهد الشاملة" subtitle="تقارير مالية وتحليل دورة حياة الأصل وتقارير الامتثال">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
        {/* KPIs Row */}
        <motion.div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3" variants={item}>
          <StatCard title="إجمالي التسليمات" value={filtered.length} icon={UserCheck} variant="blue" />
          <StatCard title="عهد نشطة" value={active.length} icon={Package} variant="green" />
          <StatCard title="إرجاعات" value={returned.length} icon={CheckCircle2} variant="yellow" />
          <StatCard title="تحويلات" value={custodyTransfers.length} icon={ArrowRightLeft} variant="peach" />
          <StatCard title="القيمة الإجمالية" value={`${fmt(totalAssetValue)} ر.س`} icon={DollarSign} variant="blue" />
          <StatCard title="صافي القيمة" value={`${fmt(netBookValue)} ر.س`} icon={TrendingUp} variant="green" />
          <StatCard title="معدل الامتثال" value={`${complianceRate}%`} icon={Shield} variant="green" />
          <StatCard title="متوسط الحيازة" value={`${avgDays} يوم`} icon={Clock} variant="peach" />
        </motion.div>

        {/* Filters & Actions */}
        <motion.div variants={item} className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2 flex-wrap">
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="القسم" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأقسام</SelectItem>
                {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={periodFilter} onValueChange={setPeriodFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="الفترة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الفترات</SelectItem>
                <SelectItem value="30">آخر 30 يوم</SelectItem>
                <SelectItem value="90">آخر 90 يوم</SelectItem>
                <SelectItem value="365">آخر سنة</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5"><Download className="h-3.5 w-3.5" /> تصدير CSV</Button>
            <PrintShareButtons title="تقارير العهد الشاملة" formCode="CUS-RPT" getPrintContent={getPrintContent} />
          </div>
        </motion.div>

        {/* Main Tabs */}
        <motion.div variants={item}>
          <Tabs defaultValue="financial" className="space-y-4">
            <TabsList className="flex-wrap h-auto gap-1 p-1">
              <TabsTrigger value="financial" className="gap-1"><DollarSign className="h-3.5 w-3.5" /> التقارير المالية</TabsTrigger>
              <TabsTrigger value="lifecycle" className="gap-1"><Activity className="h-3.5 w-3.5" /> دورة الحياة</TabsTrigger>
              <TabsTrigger value="compliance" className="gap-1"><Shield className="h-3.5 w-3.5" /> الامتثال</TabsTrigger>
              <TabsTrigger value="charts" className="gap-1"><PieChartIcon className="h-3.5 w-3.5" /> التوزيع</TabsTrigger>
              <TabsTrigger value="trend" className="gap-1"><TrendingUp className="h-3.5 w-3.5" /> الاتجاهات</TabsTrigger>
              <TabsTrigger value="detailed" className="gap-1"><FileText className="h-3.5 w-3.5" /> تفصيلي</TabsTrigger>
            </TabsList>

            {/* ===== FINANCIAL TAB ===== */}
            <TabsContent value="financial">
              <div className="space-y-4">
                {/* Financial Summary Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "القيمة الإجمالية للعهد", value: totalAssetValue, icon: DollarSign, color: "text-primary" },
                    { label: "الإهلاك المتراكم", value: totalDepreciation, icon: TrendingUp, color: "text-destructive" },
                    { label: "صافي القيمة الدفترية", value: netBookValue, icon: Layers, color: "text-green-600" },
                    { label: "قيمة الأصول التالفة", value: damagedValue, icon: AlertTriangle, color: "text-yellow-600" },
                  ].map(s => (
                    <Card key={s.label} className="shadow-sm">
                      <CardContent className="pt-4 pb-3">
                        <div className="flex items-center gap-2 mb-2">
                          <s.icon className={`h-4 w-4 ${s.color}`} />
                          <span className="text-[11px] text-muted-foreground">{s.label}</span>
                        </div>
                        <p className="text-lg font-bold">{s.value.toLocaleString()} <span className="text-xs font-normal text-muted-foreground">ر.س</span></p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Financial by Department */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> التحليل المالي حسب القسم</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={280}>
                        <ComposedChart data={financialByDept}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="dept" tick={{ fontSize: 10 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Bar dataKey="قيمة" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="القيمة الإجمالية" />
                          <Bar dataKey="إهلاك" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} opacity={0.7} name="الإهلاك" />
                          <Line type="monotone" dataKey="صافي" stroke="hsl(var(--success))" strokeWidth={2} dot name="الصافي" />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Financial by Type */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><PieChartIcon className="h-4 w-4 text-primary" /> توزيع القيمة حسب نوع الأصل</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie data={financialByType} cx="50%" cy="50%" outerRadius={90} innerRadius={40} dataKey="قيمة" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                            {financialByType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip formatter={(v: number) => `${v.toLocaleString()} ر.س`} />
                        </PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>

                {/* Financial Detail Table */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">البيان المالي التفصيلي</CardTitle></CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>نوع الأصل</TableHead><TableHead>العدد</TableHead><TableHead>سعر الوحدة</TableHead>
                        <TableHead>القيمة الإجمالية</TableHead><TableHead>معدل الإهلاك</TableHead><TableHead>الإهلاك السنوي</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {financialByType.map(t => (
                          <TableRow key={t.name}>
                            <TableCell className="font-medium">{t.name}</TableCell>
                            <TableCell>{t.عدد}</TableCell>
                            <TableCell>{(ASSET_VALUES[t.name] || 0).toLocaleString()} ر.س</TableCell>
                            <TableCell className="font-semibold">{t.قيمة.toLocaleString()} ر.س</TableCell>
                            <TableCell><Badge variant="outline">{DEPRECIATION_RATES[t.name] || 0}%</Badge></TableCell>
                            <TableCell className="text-destructive">{Math.round(t.قيمة * (DEPRECIATION_RATES[t.name] || 0) / 100).toLocaleString()} ر.س</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ===== LIFECYCLE TAB ===== */}
            <TabsContent value="lifecycle">
              <div className="space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Lifecycle Stages */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Activity className="h-4 w-4 text-primary" /> مراحل دورة الحياة</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={lifecycleData} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis type="number" tick={{ fontSize: 10 }} />
                          <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                            {lifecycleData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>

                  {/* Aging Analysis */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Timer className="h-4 w-4 text-primary" /> تحليل عمر الحيازة</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={agingBuckets}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                          <YAxis tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}>
                            {agingBuckets.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>

                {/* Condition Tracking */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Gauge className="h-4 w-4 text-primary" /> تتبع حالة الأصول (التسليم مقابل الإرجاع)</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={conditionTransition}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="عند_التسليم" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="عند التسليم" />
                        <Bar dataKey="عند_الإرجاع" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} name="عند الإرجاع" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Overdue Items */}
                {overdueItems.length > 0 && (
                  <Card className="shadow-sm border-destructive/30">
                    <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2 text-destructive"><AlertTriangle className="h-4 w-4" /> عهد متأخرة عن الإرجاع ({overdueItems.length})</CardTitle></CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead>الرقم</TableHead><TableHead>الأصل</TableHead><TableHead>الموظف</TableHead>
                          <TableHead>تاريخ الإرجاع المتوقع</TableHead><TableHead>أيام التأخر</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {overdueItems.map(h => (
                            <TableRow key={h.id}>
                              <TableCell className="font-mono text-xs text-primary">{h.id}</TableCell>
                              <TableCell className="font-medium">{h.assetName}</TableCell>
                              <TableCell>{h.employeeName}</TableCell>
                              <TableCell>{formatDate(h.expectedReturn!)}</TableCell>
                              <TableCell><Badge variant="destructive">{Math.floor((Date.now() - new Date(h.expectedReturn!).getTime()) / 86400000)} يوم</Badge></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* ===== COMPLIANCE TAB ===== */}
            <TabsContent value="compliance">
              <div className="space-y-4">
                {/* Compliance KPIs */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "معدل الامتثال العام", value: complianceRate, target: 95, icon: Shield },
                    { label: "معدل الفحص عند الإرجاع", value: inspectionRate, target: 100, icon: CheckCircle2 },
                    { label: "عهد متأخرة", value: overdueItems.length, isCount: true, icon: XCircle },
                    { label: "تنبيهات نشطة", value: custodyAlerts.filter(a => !a.acknowledged).length, isCount: true, icon: AlertTriangle },
                  ].map(k => (
                    <Card key={k.label} className="shadow-sm">
                      <CardContent className="pt-4 pb-3">
                        <div className="flex items-center gap-2 mb-2">
                          <k.icon className="h-4 w-4 text-primary" />
                          <span className="text-[11px] text-muted-foreground">{k.label}</span>
                        </div>
                        {k.isCount ? (
                          <p className={`text-2xl font-bold ${(k.value as number) > 0 ? "text-destructive" : "text-green-600"}`}>{k.value}</p>
                        ) : (
                          <>
                            <p className="text-2xl font-bold">{k.value}%</p>
                            <Progress value={k.value as number} className="h-1.5 mt-2" />
                            <p className="text-[10px] text-muted-foreground mt-1">الهدف: {k.target}%</p>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Compliance by Department */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-sm">الامتثال حسب القسم</CardTitle></CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {acknowledgmentByDept.map(d => (
                          <div key={d.dept} className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="font-medium">{d.dept}</span>
                              <span className={`font-bold ${d.نسبة_الامتثال >= 80 ? "text-green-600" : d.نسبة_الامتثال >= 50 ? "text-yellow-600" : "text-destructive"}`}>{d.نسبة_الامتثال}%</span>
                            </div>
                            <Progress value={d.نسبة_الامتثال} className="h-2" />
                            <p className="text-[10px] text-muted-foreground">{d.مكتمل} من {d.إجمالي} إقرار مكتمل</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Radar Compliance */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-sm">رادار أداء الأقسام</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={280}>
                        <RadarChart data={radarData}>
                          <PolarGrid />
                          <PolarAngleAxis dataKey="dept" tick={{ fontSize: 10 }} />
                          <PolarRadiusAxis tick={{ fontSize: 9 }} />
                          <Radar name="امتثال" dataKey="امتثال" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                          <Radar name="عهد" dataKey="عهد" stroke="hsl(var(--warning))" fill="hsl(var(--warning))" fillOpacity={0.15} />
                          <Legend wrapperStyle={{ fontSize: 11 }} />
                          <Tooltip />
                        </RadarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>

                {/* Active Alerts Table */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" /> التنبيهات النشطة</CardTitle></CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>الرقم</TableHead><TableHead>النوع</TableHead><TableHead>الأصل</TableHead>
                        <TableHead>الموظف</TableHead><TableHead>الخطورة</TableHead><TableHead>الحالة</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {custodyAlerts.map(a => (
                          <TableRow key={a.id}>
                            <TableCell className="font-mono text-xs text-primary">{a.id}</TableCell>
                            <TableCell><Badge variant="outline" className="text-[10px]">{a.type}</Badge></TableCell>
                            <TableCell className="font-medium text-sm">{a.assetName}</TableCell>
                            <TableCell className="text-sm">{a.employeeName}</TableCell>
                            <TableCell>
                              <Badge className={a.severity === "عالي" ? "bg-destructive/10 text-destructive" : a.severity === "متوسط" ? "bg-yellow-100 text-yellow-700" : "bg-blue-100 text-blue-700"}>{a.severity}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge className={!a.acknowledged ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}>{a.acknowledged ? "تم الاطلاع" : "نشط"}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ===== CHARTS TAB ===== */}
            <TabsContent value="charts">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { title: "حسب النوع", data: typeData },
                  { title: "حسب الحالة", data: statusData },
                ].map(chart => (
                  <Card key={chart.title} className="shadow-sm">
                    <CardHeader className="pb-2"><CardTitle className="text-xs">{chart.title}</CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={200}>
                        <PieChart><Pie data={chart.data} cx="50%" cy="50%" outerRadius={70} innerRadius={30} dataKey="value" label={({ name }) => name} labelLine={false}>
                          {chart.data.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie><Tooltip /><Legend wrapperStyle={{ fontSize: 10 }} /></PieChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                ))}
                <Card className="shadow-sm col-span-1 md:col-span-2">
                  <CardHeader className="pb-2"><CardTitle className="text-xs">ترتيب الموظفين</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={employeeRanking.slice(0, 8)}>
                        <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 10 }} />
                        <Tooltip /><Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* ===== TREND TAB ===== */}
            <TabsContent value="trend">
              <Card className="shadow-sm">
                <CardHeader className="pb-2"><CardTitle className="text-sm">اتجاه التسليم والإرجاع والتحويل الشهري</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} />
                      <Tooltip /><Legend />
                      <Area type="monotone" dataKey="تسليم" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.15} strokeWidth={2} />
                      <Area type="monotone" dataKey="إرجاع" stroke="hsl(var(--warning))" fill="hsl(var(--warning))" fillOpacity={0.15} strokeWidth={2} />
                      <Area type="monotone" dataKey="تحويل" stroke="hsl(var(--success))" fill="hsl(var(--success))" fillOpacity={0.15} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ===== DETAILED TAB ===== */}
            <TabsContent value="detailed">
              <Card className="shadow-sm">
                <CardContent className="pt-5">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>الرقم</TableHead><TableHead>الأصل</TableHead><TableHead>النوع</TableHead>
                      <TableHead>الموظف</TableHead><TableHead>القسم</TableHead><TableHead>القيمة</TableHead>
                      <TableHead>التاريخ</TableHead><TableHead>الحالة</TableHead><TableHead>الأصل</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {filtered.map(h => (
                        <TableRow key={h.id}>
                          <TableCell className="font-mono text-primary text-xs">{h.id}</TableCell>
                          <TableCell className="text-sm font-medium">{h.assetName}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px]">{h.assetType}</Badge></TableCell>
                          <TableCell>{h.employeeName}</TableCell>
                          <TableCell className="text-xs">{h.department}</TableCell>
                          <TableCell className="text-xs font-semibold">{(ASSET_VALUES[h.assetType] || 0).toLocaleString()}</TableCell>
                          <TableCell className="text-xs">{formatDate(h.handoverDate)}</TableCell>
                          <TableCell><Badge className={getHandoverStatusColor(h.status)}>{h.status}</Badge></TableCell>
                          <TableCell><Badge className={getConditionColor(h.condition)}>{h.condition}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </motion.div>
      </motion.div>
      <CustodyAIPanel context={`تقارير العهد: تسليمات=${filtered.length}, نشطة=${active.length}, إرجاعات=${returned.length}, تحويلات=${custodyTransfers.length}, قيمة=${totalAssetValue}, صافي=${Math.round(netBookValue)}, امتثال=${complianceRate}%, متأخرة=${overdueItems.length}, فحص=${inspectionRate}%`} />
        <PageAIAnalysisPanel title="تحليلات تقارير العهد" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}
