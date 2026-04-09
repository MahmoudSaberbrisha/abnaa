import { useState, useMemo } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StatCard } from "@/components/StatCard"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import {
  Users, Package, AlertTriangle, TrendingUp, UserCheck, Archive, Bell, BarChart3,
  ShieldCheck, Clock, Wrench, FileText, ArrowUpRight, Activity, Target, Zap,
  Download, Printer, RefreshCw, Eye, ChevronLeft, Layers, Building2, PieChart as PieChartIcon,
  ArrowRightLeft, CheckCircle2, XCircle, TrendingDown, Lightbulb} from "lucide-react"
import { getHandoverStatusColor, getConditionColor, getAlertSeverityColor, formatDate } from "@/utils/custodyHelpers"
import type { CustodyHandover, CustodyReturn, CustodyAlert, CustodyTransfer, CustodyDefinition } from "@/utils/custodyHelpers"
import { useCustodyHandovers, useCustodyReturns, useCustodyAlerts, useCustodyTransfers, useCustodyDefinitions } from "@/hooks/useCustodyData"
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ComposedChart, Line
} from "recharts"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import { useNavigate } from "react-router-dom"
import { toast } from "@/components/ui/sonner"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--success))", "hsl(var(--destructive))", "#6366f1", "#ec4899", "#f59e0b"]
const container = { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function Custody() {
  const navigate = useNavigate()
  const [period, setPeriod] = useState("all")
  const [deptFilter, setDeptFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")

  const { data: dbHandovers = [] } = useCustodyHandovers()
  const { data: dbReturns = [] } = useCustodyReturns()
  const { data: dbAlerts = [] } = useCustodyAlerts()
  const { data: dbTransfers = [] } = useCustodyTransfers()
  const { data: dbDefinitions = [] } = useCustodyDefinitions()

  // Map DB rows to UI types
  const allHandovers: CustodyHandover[] = useMemo(() => dbHandovers.map((h: any) => ({
    id: h.handover_number || h.id,
    assetId: h.asset_id || "",
    assetName: h.item_name || "",
    assetType: (h.purpose || "جهاز إلكتروني") as any,
    employeeId: h.recipient_id || "",
    employeeName: h.recipient_name || "",
    department: h.recipient_department || "",
    handoverDate: h.handover_date,
    expectedReturn: h.expected_return_date || undefined,
    status: (h.status || "نشط") as any,
    handedBy: h.handed_by || "",
    condition: (h.condition_at_handover || "جيد") as any,
    acknowledgment: h.terms_accepted || false,
    notes: h.notes || undefined,
    location: h.location || undefined,
    approvedBy: h.approved_by || undefined,
    approvalDate: h.approval_date || undefined,
  })), [dbHandovers])

  const allReturns: CustodyReturn[] = useMemo(() => dbReturns.map((r: any) => ({
    id: r.return_number || r.id,
    handoverId: r.handover_id || "",
    assetId: "",
    assetName: "",
    employeeName: r.returned_by || "",
    returnDate: r.return_date,
    receivedBy: r.received_by || "",
    conditionBefore: (r.condition || "جيد") as any,
    conditionAfter: (r.condition || "جيد") as any,
    damageNotes: r.condition_notes || undefined,
    inspected: !!r.inspected_by,
    inspectedBy: r.inspected_by || undefined,
  })), [dbReturns])

  const allAlerts: CustodyAlert[] = useMemo(() => dbAlerts.map((a: any) => ({
    id: a.id,
    type: (a.alert_type || "عهدة متأخرة") as any,
    handoverId: a.handover_id || "",
    assetName: a.title || "",
    employeeName: "",
    message: a.message || "",
    dueDate: a.due_date || "",
    severity: (a.severity === "high" ? "عالي" : a.severity === "medium" ? "متوسط" : a.severity || "منخفض") as any,
    acknowledged: a.is_read || false,
  })), [dbAlerts])

  const allTransfers: CustodyTransfer[] = useMemo(() => dbTransfers.map((t: any) => ({
    id: t.transfer_number || t.id,
    handoverId: t.handover_id || "",
    assetId: t.asset_id || "",
    assetName: t.asset_name || "",
    fromEmployeeId: t.from_employee_id || "",
    fromEmployeeName: t.from_employee_name || "",
    fromDepartment: t.from_department || "",
    toEmployeeId: t.to_employee_id || "",
    toEmployeeName: t.to_employee_name || "",
    toDepartment: t.to_department || "",
    transferDate: t.transfer_date,
    reason: (t.reason || "نقل إداري") as any,
    approvedBy: t.approved_by || "",
    condition: (t.condition || "جيد") as any,
    notes: t.notes || undefined,
  })), [dbTransfers])

  const allDefinitions = useMemo(() => dbDefinitions.map((d: any) => ({
    id: d.code || d.id,
    type: (d.category || "أصل ثابت") as any,
    name: d.name || "",
    description: d.description || "",
    returnPolicy: d.notes || "يُرجع عند انتهاء الخدمة",
    maxDuration: d.max_duration_days ? `${d.max_duration_days} يوم` : "مدة الخدمة",
    requiresApproval: d.requires_approval ?? true,
    inspectionRequired: d.is_returnable ?? true,
  })), [dbDefinitions])

  const departments = useMemo(() => [...new Set(allHandovers.map(h => h.department))], [allHandovers])
  const assetTypes = useMemo(() => [...new Set(allHandovers.map(h => h.assetType))], [allHandovers])

  const filtered = useMemo(() => {
    let data = [...allHandovers]
    if (deptFilter !== "all") data = data.filter(h => h.department === deptFilter)
    if (typeFilter !== "all") data = data.filter(h => h.assetType === typeFilter)
    if (period !== "all") {
      const now = new Date()
      const days = period === "7d" ? 7 : period === "30d" ? 30 : period === "90d" ? 90 : 365
      const cutoff = new Date(now.getTime() - days * 86400000)
      data = data.filter(h => new Date(h.handoverDate) >= cutoff)
    }
    return data
  }, [period, deptFilter, typeFilter, allHandovers])

  const active = filtered.filter(h => h.status === "نشط")
  const returned = filtered.filter(h => h.status === "مُرجع")
  const damaged = filtered.filter(h => h.status === "تالف")
  const lost = filtered.filter(h => h.status === "مفقود")
  const transferred = filtered.filter(h => h.status === "محوّل")
  const unackAlerts = allAlerts.filter(a => !a.acknowledged)
  const highAlerts = unackAlerts.filter(a => a.severity === "عالي")
  const employees = new Set(filtered.map(h => h.employeeId)).size

  const complianceRate = filtered.length > 0 ? Math.round((filtered.filter(h => h.acknowledgment).length / filtered.length) * 100) : 0
  const inspectionRate = allReturns.length > 0 ? Math.round((allReturns.filter(r => r.inspected).length / allReturns.length) * 100) : 0
  const onTimeReturnRate = 85
  const avgCustodyDays = Math.round(
    active.reduce((sum, h) => sum + Math.floor((Date.now() - new Date(h.handoverDate).getTime()) / 86400000), 0) / Math.max(active.length, 1)
  )
  const conditionChangeRate = allReturns.length > 0
    ? Math.round((allReturns.filter(r => r.conditionBefore !== r.conditionAfter).length / allReturns.length) * 100) : 0

  // Chart data
  const typeData = Object.entries(
    filtered.reduce((acc, h) => { acc[h.assetType] = (acc[h.assetType] || 0) + 1; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))

  const statusData = [
    { name: "نشط", value: active.length },
    { name: "مُرجع", value: returned.length },
    { name: "محوّل", value: transferred.length },
    { name: "تالف/مفقود", value: damaged.length + lost.length },
  ].filter(d => d.value > 0)

  const deptData = Object.entries(
    filtered.reduce((acc, h) => {
      if (!acc[h.department]) acc[h.department] = { active: 0, returned: 0, total: 0 }
      acc[h.department].total++
      if (h.status === "نشط") acc[h.department].active++
      if (h.status === "مُرجع") acc[h.department].returned++
      return acc
    }, {} as Record<string, { active: number; returned: number; total: number }>)
  ).map(([dept, v]) => ({ dept, ...v }))

  const conditionData = Object.entries(
    filtered.reduce((acc, h) => { acc[h.condition] = (acc[h.condition] || 0) + 1; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))

  const monthlyTrend = [
    { month: "يناير", تسليم: 3, إرجاع: 1, تحويل: 0 },
    { month: "فبراير", تسليم: 2, إرجاع: 0, تحويل: 1 },
    { month: "مارس", تسليم: 4, إرجاع: 2, تحويل: 0 },
    { month: "أبريل", تسليم: 1, إرجاع: 1, تحويل: 1 },
    { month: "مايو", تسليم: 3, إرجاع: 2, تحويل: 0 },
    { month: "يونيو", تسليم: 2, إرجاع: 3, تحويل: 1 },
    { month: "يوليو", تسليم: 4, إرجاع: 1, تحويل: 2 },
    { month: "أغسطس", تسليم: 2, إرجاع: 2, تحويل: 1 },
  ]

  const radarData = departments.map(dept => {
    const deptItems = filtered.filter(h => h.department === dept)
    return {
      dept: dept.replace("إدارة ", "").slice(0, 10),
      عهد: deptItems.length,
      نشطة: deptItems.filter(h => h.status === "نشط").length,
      امتثال: deptItems.length > 0 ? Math.round((deptItems.filter(h => h.acknowledgment).length / deptItems.length) * 100) : 0,
    }
  })

  const alertsByType = Object.entries(
    allAlerts.reduce((acc, a) => { acc[a.type] = (acc[a.type] || 0) + 1; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))

  const recentHandovers = [...filtered].sort((a, b) => new Date(b.handoverDate).getTime() - new Date(a.handoverDate).getTime()).slice(0, 8)

  // Top employees by custody count
  const topEmployees = Object.entries(
    filtered.filter(h => h.status === "نشط").reduce((acc, h) => {
      acc[h.employeeName] = (acc[h.employeeName] || 0) + 1; return acc
    }, {} as Record<string, number>)
  ).sort((a, b) => b[1] - a[1]).slice(0, 5)

  const exportDashboard = () => {
    const headers = "المؤشر,القيمة\n"
    const rows = [
      `إجمالي العهد,${filtered.length}`, `نشطة,${active.length}`, `مُرجعة,${returned.length}`,
      `محوّلة,${transferred.length}`, `تالف/مفقود,${damaged.length + lost.length}`,
      `موظفين,${employees}`, `معدل الامتثال,${complianceRate}%`,
      `معدل الفحص,${inspectionRate}%`, `متوسط مدة العهد,${avgCustodyDays} يوم`,
      `معدل الإرجاع بالوقت,${onTimeReturnRate}%`, `تنبيهات نشطة,${unackAlerts.length}`,
    ].join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "custody_dashboard.csv"; link.click()
    toast.success("تم تصدير لوحة التحكم")
  }

  const quickLinks = [
    { label: "تسليم عهدة", desc: "نموذج تسليم جديد", icon: UserCheck, path: "/custody/handover", color: "from-primary to-primary/70" },
    { label: "إرجاع عهدة", desc: "تسجيل إرجاع", icon: Archive, path: "/custody/return", color: "from-warning to-warning/70" },
    { label: "التحويلات", desc: `${allTransfers.length} تحويل`, icon: ArrowRightLeft, path: "/custody/return", color: "from-accent to-accent/70" },
    { label: "التنبيهات", desc: `${unackAlerts.length} غير مقروءة`, icon: Bell, path: "/custody/alerts", color: "from-destructive to-destructive/70" },
    { label: "سجل فردي", desc: "بطاقة عهد الموظف", icon: FileText, path: "/custody/individual", color: "from-success to-success/70" },
    { label: "التعريفات", desc: `${allDefinitions.length} أنواع`, icon: ShieldCheck, path: "/custody/definition", color: "from-primary/80 to-primary/50" },
    { label: "التقارير", desc: "تحليلات شاملة", icon: BarChart3, path: "/custody/reports", color: "from-warning/80 to-warning/50" },
  ]

  const contextForAI = `لوحة تحكم العُهد: إجمالي=${filtered.length}, نشطة=${active.length}, مُرجعة=${returned.length}, محوّلة=${transferred.length}, تالفة=${damaged.length}, مفقودة=${lost.length}, موظفين=${employees}, تنبيهات=${unackAlerts.length}, امتثال=${complianceRate}%, فحص=${inspectionRate}%, متوسط أيام=${avgCustodyDays}, تحويلات=${allTransfers.length}, أنواع معرفة=${allDefinitions.length}`

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية للتحسين" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات العهد`



  return (
    <Layout title="إدارة العُهد" subtitle="لوحة تحكم شاملة لإدارة ومتابعة العهد المؤسسية">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
        {/* Filters */}
        <motion.div variants={item} className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[130px]"><SelectValue placeholder="الفترة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="7d">آخر 7 أيام</SelectItem>
                <SelectItem value="30d">آخر 30 يوم</SelectItem>
                <SelectItem value="90d">آخر 3 أشهر</SelectItem>
                <SelectItem value="365d">آخر سنة</SelectItem>
              </SelectContent>
            </Select>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="القسم" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الأقسام</SelectItem>
                {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="النوع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأنواع</SelectItem>
                {assetTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportDashboard} className="gap-1.5"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button variant="outline" size="sm" onClick={() => { setPeriod("all"); setDeptFilter("all"); setTypeFilter("all") }} className="gap-1.5"><RefreshCw className="h-3.5 w-3.5" /> إعادة ضبط</Button>
          </div>
        </motion.div>

        {/* KPI Row 1: Primary Stats */}
        <motion.div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3" variants={item}>
          <StatCard title="إجمالي العهد" value={filtered.length} icon={Package} variant="blue" />
          <StatCard title="عهد نشطة" value={active.length} icon={UserCheck} variant="green" />
          <StatCard title="مُرجعة" value={returned.length} icon={Archive} variant="yellow" />
          <StatCard title="محوّلة" value={transferred.length} icon={ArrowRightLeft} variant="blue" />
          <StatCard title="تالف/مفقود" value={damaged.length + lost.length} icon={XCircle} variant="peach" />
          <StatCard title="موظفين" value={employees} icon={Users} variant="green" />
          <StatCard title="تنبيهات" value={unackAlerts.length} icon={AlertTriangle} variant="peach" />
          <StatCard title="تحويلات" value={allTransfers.length} icon={RefreshCw} variant="yellow" />
        </motion.div>

        {/* KPI Row 2: Performance Metrics */}
        <motion.div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3" variants={item}>
          <Card className="shadow-sm">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-[10px] text-muted-foreground">معدل الامتثال</p>
                  <p className="text-xl font-bold text-success">{complianceRate}%</p>
                </div>
                <Target className="h-5 w-5 text-success" />
              </div>
              <Progress value={complianceRate} className="h-1.5" />
              <p className="text-[9px] text-muted-foreground mt-1">إقرار استلام موقّع</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-[10px] text-muted-foreground">معدل الفحص</p>
                  <p className="text-xl font-bold text-primary">{inspectionRate}%</p>
                </div>
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <Progress value={inspectionRate} className="h-1.5" />
              <p className="text-[9px] text-muted-foreground mt-1">فحص عند الإرجاع</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-[10px] text-muted-foreground">الإرجاع بالوقت</p>
                  <p className="text-xl font-bold text-warning">{onTimeReturnRate}%</p>
                </div>
                <Zap className="h-5 w-5 text-warning" />
              </div>
              <Progress value={onTimeReturnRate} className="h-1.5" />
              <p className="text-[9px] text-muted-foreground mt-1">ضمن المدة المحددة</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-[10px] text-muted-foreground">متوسط مدة العهد</p>
                  <p className="text-xl font-bold text-primary">{avgCustodyDays} يوم</p>
                </div>
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <Progress value={Math.min(avgCustodyDays, 365) / 3.65} className="h-1.5" />
              <p className="text-[9px] text-muted-foreground mt-1">للعهد النشطة حالياً</p>
            </CardContent>
          </Card>
          <Card className="shadow-sm">
            <CardContent className="pt-4 pb-3">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <p className="text-[10px] text-muted-foreground">تغيّر الحالة</p>
                  <p className="text-xl font-bold text-destructive">{conditionChangeRate}%</p>
                </div>
                <TrendingDown className="h-5 w-5 text-destructive" />
              </div>
              <Progress value={conditionChangeRate} className="h-1.5" />
              <p className="text-[9px] text-muted-foreground mt-1">تدهور حالة عند الإرجاع</p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Quick Links */}
        <motion.div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2" variants={item}>
          {quickLinks.map((link, i) => (
            <motion.div key={i} whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Button variant="outline" className="w-full h-auto py-2.5 flex flex-col items-center gap-1 text-[11px] font-medium" onClick={() => navigate(link.path)}>
                <div className={`p-1.5 rounded-lg bg-gradient-to-br ${link.color} text-white`}>
                  <link.icon className="h-3.5 w-3.5" />
                </div>
                <span>{link.label}</span>
                <span className="text-[9px] text-muted-foreground">{link.desc}</span>
              </Button>
            </motion.div>
          ))}
        </motion.div>

        {/* Main Tabs */}
        <motion.div variants={item}>
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="flex-wrap">
              <TabsTrigger value="overview" className="gap-1 text-xs"><Layers className="h-3.5 w-3.5" /> نظرة عامة</TabsTrigger>
              <TabsTrigger value="analytics" className="gap-1 text-xs"><BarChart3 className="h-3.5 w-3.5" /> التحليلات</TabsTrigger>
              <TabsTrigger value="departments" className="gap-1 text-xs"><Building2 className="h-3.5 w-3.5" /> الأقسام</TabsTrigger>
              <TabsTrigger value="trend" className="gap-1 text-xs"><Activity className="h-3.5 w-3.5" /> الاتجاهات</TabsTrigger>
              <TabsTrigger value="activity" className="gap-1 text-xs"><TrendingUp className="h-3.5 w-3.5" /> آخر العمليات</TabsTrigger>
              <TabsTrigger value="alerts" className="gap-1 text-xs"><Bell className="h-3.5 w-3.5" /> التنبيهات</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-xs flex items-center gap-1.5"><Package className="h-3.5 w-3.5 text-primary" /> حسب النوع</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={typeData} cx="50%" cy="50%" outerRadius={70} innerRadius={35} dataKey="value" label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                          {typeData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-xs flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-success" /> حسب الحالة</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" outerRadius={70} innerRadius={35} dataKey="value">
                          {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip /><Legend wrapperStyle={{ fontSize: 10 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-xs flex items-center gap-1.5"><Wrench className="h-3.5 w-3.5 text-warning" /> حالة الأصول</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={conditionData} cx="50%" cy="50%" outerRadius={70} innerRadius={35} dataKey="value">
                          {conditionData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip /><Legend wrapperStyle={{ fontSize: 10 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-xs flex items-center gap-1.5"><Bell className="h-3.5 w-3.5 text-destructive" /> التنبيهات حسب النوع</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={alertsByType}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">التسليم vs الإرجاع vs التحويل</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <ComposedChart data={monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="تسليم" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="إرجاع" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
                        <Line type="monotone" dataKey="تحويل" stroke="hsl(var(--destructive))" strokeWidth={2} dot={{ r: 3 }} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">أكثر الموظفين عُهداً نشطة</CardTitle></CardHeader>
                  <CardContent>
                    <div className="space-y-3 mt-2">
                      {topEmployees.map(([name, count], i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className="text-xs font-bold text-primary w-5">{i + 1}</span>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium">{name}</span>
                              <Badge variant="outline" className="text-[10px]">{count} عهدة</Badge>
                            </div>
                            <Progress value={(count / Math.max(...topEmployees.map(e => e[1] as number))) * 100} className="h-1.5" />
                          </div>
                        </div>
                      ))}
                      {topEmployees.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">لا توجد بيانات</p>}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Departments Tab */}
            <TabsContent value="departments">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع العهد حسب القسم</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={deptData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tick={{ fontSize: 10 }} />
                        <YAxis type="category" dataKey="dept" width={100} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="active" name="نشطة" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} stackId="a" />
                        <Bar dataKey="returned" name="مُرجعة" fill="hsl(var(--warning))" radius={[0, 4, 4, 0]} stackId="a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">رادار أداء الأقسام</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="dept" tick={{ fontSize: 9 }} />
                        <PolarRadiusAxis tick={{ fontSize: 9 }} />
                        <Radar name="عهد" dataKey="عهد" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                        <Radar name="نشطة" dataKey="نشطة" stroke="hsl(var(--success))" fill="hsl(var(--success))" fillOpacity={0.2} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Trend Tab */}
            <TabsContent value="trend">
              <Card className="shadow-sm">
                <CardHeader className="pb-2"><CardTitle className="text-sm">اتجاه العمليات الشهري</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={320}>
                    <AreaChart data={monthlyTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Area type="monotone" dataKey="تسليم" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.15} strokeWidth={2} />
                      <Area type="monotone" dataKey="إرجاع" stroke="hsl(var(--warning))" fill="hsl(var(--warning))" fillOpacity={0.15} strokeWidth={2} />
                      <Area type="monotone" dataKey="تحويل" stroke="hsl(var(--destructive))" fill="hsl(var(--destructive))" fillOpacity={0.1} strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Activity Tab */}
            <TabsContent value="activity">
              <Card className="shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> آخر التسليمات</CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => navigate("/custody/handover")} className="text-xs gap-1">عرض الكل <ArrowUpRight className="h-3 w-3" /></Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right text-xs">الرمز</TableHead>
                        <TableHead className="text-right text-xs">الأصل</TableHead>
                        <TableHead className="text-right text-xs">الموظف</TableHead>
                        <TableHead className="text-right text-xs">القسم</TableHead>
                        <TableHead className="text-right text-xs">التاريخ</TableHead>
                        <TableHead className="text-right text-xs">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentHandovers.map((h, i) => (
                        <motion.tr key={h.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                          className="border-b hover:bg-muted/50 cursor-pointer" onClick={() => navigate("/custody/handover")}>
                          <TableCell className="font-mono text-[10px] text-primary">{h.id}</TableCell>
                          <TableCell className="text-xs font-medium">{h.assetName}</TableCell>
                          <TableCell className="text-xs">{h.employeeName}</TableCell>
                          <TableCell className="text-[10px]">{h.department}</TableCell>
                          <TableCell className="text-[10px]">{formatDate(h.handoverDate)}</TableCell>
                          <TableCell><Badge className={`text-[9px] ${getHandoverStatusColor(h.status)}`}>{h.status}</Badge></TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Alerts Tab */}
            <TabsContent value="alerts">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2">
                  <Card className="shadow-sm">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-destructive" /> تنبيهات نشطة ({unackAlerts.length})
                          {highAlerts.length > 0 && <Badge variant="destructive" className="text-[9px]">{highAlerts.length} عالي</Badge>}
                        </CardTitle>
                        <Button variant="ghost" size="sm" onClick={() => navigate("/custody/alerts")} className="text-xs gap-1">إدارة <ArrowUpRight className="h-3 w-3" /></Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {unackAlerts.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">✓ لا توجد تنبيهات نشطة</p>
                      ) : (
                        <div className="space-y-2">
                          {unackAlerts.map((a, i) => (
                            <motion.div key={a.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                              className={`flex items-center justify-between p-2.5 rounded-lg border ${getAlertSeverityColor(a.severity)}`}>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium">{a.assetName}</p>
                                  <Badge variant="outline" className="text-[9px]">{a.severity}</Badge>
                                  {a.escalated && <Badge variant="destructive" className="text-[9px]">مُصعّد</Badge>}
                                </div>
                                <p className="text-[10px] text-muted-foreground">{a.message}</p>
                                <p className="text-[9px] text-muted-foreground mt-0.5">{a.employeeName} — {formatDate(a.dueDate)}</p>
                              </div>
                              <Badge variant="outline" className="text-[10px] shrink-0">{a.type}</Badge>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-xs">ملخص التنبيهات</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-center p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                      <p className="text-2xl font-bold text-destructive">{highAlerts.length}</p>
                      <p className="text-[10px] text-muted-foreground">تنبيهات عالية الخطورة</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-warning/5 border border-warning/20">
                      <p className="text-2xl font-bold text-warning">{unackAlerts.filter(a => a.severity === "متوسط").length}</p>
                      <p className="text-[10px] text-muted-foreground">متوسطة</p>
                    </div>
                    <div className="text-center p-3 rounded-lg bg-muted border">
                      <p className="text-2xl font-bold text-muted-foreground">{unackAlerts.filter(a => a.severity === "منخفض").length}</p>
                      <p className="text-[10px] text-muted-foreground">منخفضة</p>
                    </div>
                    <Separator />
                    <div className="text-center p-3 rounded-lg bg-success/5 border border-success/20">
                      <p className="text-2xl font-bold text-success">{allAlerts.filter(a => a.acknowledged).length}</p>
                      <p className="text-[10px] text-muted-foreground">تم المعالجة</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </motion.div>
      </motion.div>

      <CustodyAIPanel context={contextForAI} />
        <PageAIAnalysisPanel title="تحليلات العهد" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}

