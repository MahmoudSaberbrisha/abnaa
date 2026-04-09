import { useState, useMemo, useCallback } from "react"
import { motion } from "framer-motion"
import { useNavigate } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { useExecutiveDashboard } from "@/hooks/useExecutiveDashboard"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import {
  Package, DollarSign, AlertTriangle, Users, TrendingUp, BarChart3, PieChart,
  Building, ShoppingCart, Shield, Plus, CalendarCheck, Car, MonitorSmartphone,
  Coffee, GraduationCap, Activity, ExternalLink, CheckCircle2, ArrowRightLeft,
  Search, Filter, Brain, Sparkles, RefreshCw, Zap,
  Clock, Target, Gauge, FileText, Bell, TrendingDown, Loader2, Lightbulb,
  Printer, Download, Eye, Utensils, UserCheck, Wrench, Award, MapPin,
  ChevronLeft
} from "lucide-react"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RechartsPieChart, Pie, Cell, AreaChart, Area, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from "recharts"
import { supabase } from "@/integrations/supabase/client"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import ReactMarkdown from "react-markdown"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet, SheetContent, SheetHeader, SheetTitle
} from "@/components/ui/sheet"

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.25 } } }

const TABS = [
  { value: "overview", label: "نظرة عامة", icon: Activity },
  { value: "analytics", label: "التحليلات", icon: BarChart3 },
  { value: "compliance", label: "الامتثال", icon: Shield },
  { value: "actions", label: "إجراءات سريعة", icon: Zap },
]

export default function ExecutiveDashboard() {
  const navigate = useNavigate()
  const d = useExecutiveDashboard()
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedDept, setSelectedDept] = useState("all")
  const [activeTab, setActiveTab] = useState("overview")
  const [aiAnalysis, setAiAnalysis] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSheetOpen, setAiSheetOpen] = useState(false)
  const [aiAnalysisType, setAiAnalysisType] = useState("comprehensive")

  // Build full stats for AI
  const buildStats = useCallback(() => ({
    totalAssets: d.totalAssets, activeAssets: d.activeAssets,
    totalAssetValue: d.totalAssetValue, currentAssetValue: d.currentAssetValue,
    insuranceCoverage: d.insuranceCoverage, expiringInsurance: d.expiringInsurance,
    capexRate: d.capexRate, totalCapexApproved: d.totalCapexApproved, totalCapexConsumed: d.totalCapexConsumed,
    openFacilityTickets: d.openFacilityTickets, criticalTickets: d.criticalTickets,
    facilityTicketsTotal: d.facilityTicketsTotal, activeWorkOrders: d.activeWorkOrders,
    avgCleaningScore: d.avgCleaningScore,
    fleetReadiness: d.fleetReadiness, totalVehicles: d.totalVehicles, totalTrips: d.totalTrips,
    openITTickets: d.openITTickets, criticalITTickets: d.criticalITTickets,
    itResolutionRate: d.itResolutionRate, itTicketsTotal: d.itTicketsTotal,
    pendingPOs: d.pendingPOs, totalPOValue: d.totalPOValue,
    lowStockConsumables: d.lowStockConsumables, consumablesTotal: d.consumablesTotal,
    consumablesValue: d.consumablesValue,
    pendingServiceRequests: d.pendingServiceRequests, serviceRequestsTotal: d.serviceRequestsTotal,
    activeBookings: d.activeBookings,
    totalStudents: d.totalStudents, activeRoutes: d.activeRoutes,
    totalVisitors: d.totalVisitors, activeVisitors: d.activeVisitors,
    pendingAfterHours: d.pendingAfterHours,
    totalMealDeliveries: d.totalMealDeliveries, mealIssues: d.mealIssues,
    openMealTickets: d.openMealTickets, openTransportTickets: d.openTransportTickets,
    totalPrizesItems: d.totalPrizesItems, totalPrizesQty: d.totalPrizesQty,
    pendingMaintenance: d.pendingMaintenance, maintenanceCost: d.maintenanceCost,
    pendingMovements: d.pendingMovements,
    pendingHandovers: d.pendingHandovers, activeHandovers: d.activeHandovers,
    workOrderCost: d.workOrderCost,
  }), [d])

  // AI Analysis
  const runAIAnalysis = async (type = "comprehensive") => {
    setAiLoading(true)
    setAiAnalysis("")
    setAiAnalysisType(type)
    setAiSheetOpen(true)
    try {
      const resp = await supabase.functions.invoke("executive-ai-analysis", {
        body: { stats: buildStats(), analysisType: type }
      })
      if (resp.error) throw resp.error
      if (resp.data?.error) {
        toast.error(resp.data.error)
        setAiAnalysis("")
        return
      }
      setAiAnalysis(resp.data?.analysis || "لم يتم الحصول على تحليل")
    } catch (e: any) {
      toast.error("حدث خطأ أثناء التحليل الذكي")
      setAiAnalysis("")
    } finally {
      setAiLoading(false)
    }
  }

  // Department cards config
  const departments = useMemo(() => [
    {
      id: "assets", title: "الأصول والممتلكات", subtitle: "إدارة المحفظة العقارية والمعدات",
      icon: Package, variant: "emerald" as const, href: "/fixed-assets",
      mainValue: d.totalAssets, mainLabel: "إجمالي الأصول",
      kpi: `${d.totalAssetValue > 0 ? (d.totalAssetValue / 1000).toFixed(0) : 0}K ر.س`,
      kpiLabel: "القيمة الإجمالية",
      subStats: [
        { label: "نشط", value: d.activeAssets },
        { label: "تأمين", value: d.activeInsurance },
        { label: "صيانة", value: d.pendingMaintenance },
      ],
    },
    {
      id: "custody", title: "العُهد والمسؤوليات", subtitle: "متابعة التسليم والاستلام",
      icon: Users, variant: "amber" as const, href: "/custody",
      mainValue: d.activeHandovers + d.pendingHandovers, mainLabel: "إجمالي العُهد",
      kpi: `${d.activeHandovers}`, kpiLabel: "مسلّمة",
      subStats: [
        { label: "بانتظار", value: d.pendingHandovers },
        { label: "مسلّمة", value: d.activeHandovers },
        { label: "نقل", value: d.pendingMovements },
      ],
    },
    {
      id: "facilities", title: "المرافق والصيانة", subtitle: "البلاغات وأوامر العمل",
      icon: Building, variant: "sky" as const, href: "/facilities",
      mainValue: d.openFacilityTickets, mainLabel: "بلاغات مفتوحة",
      kpi: d.avgCleaningScore > 0 ? `${d.avgCleaningScore}%` : "—", kpiLabel: "جودة النظافة",
      subStats: [
        { label: "أوامر عمل", value: d.activeWorkOrders },
        { label: "حرجة", value: d.criticalTickets },
        { label: "إجمالي", value: d.facilityTicketsTotal },
      ],
    },
    {
      id: "fleet", title: "الأسطول والنقل", subtitle: "المركبات والرحلات",
      icon: Car, variant: "teal" as const, href: "/fleet/dashboard",
      mainValue: d.totalVehicles, mainLabel: "إجمالي المركبات",
      kpi: `${d.fleetReadiness}%`, kpiLabel: "جاهزية الأسطول",
      subStats: [
        { label: "جاهزة", value: d.activeVehicles },
        { label: "رحلات", value: d.totalTrips },
      ],
    },
    {
      id: "procurement", title: "المشتريات والإمداد", subtitle: "أوامر الشراء والمخزون",
      icon: ShoppingCart, variant: "amber" as const, href: "/procurement/dashboard",
      mainValue: d.pendingPOs, mainLabel: "أوامر شراء معلقة",
      kpi: d.totalPOValue > 0 ? `${(d.totalPOValue / 1000).toFixed(0)}K` : "0", kpiLabel: "قيمة المشتريات",
      subStats: [
        { label: "منخفض المخزون", value: d.lowStockConsumables },
        { label: "أصناف", value: d.consumablesTotal },
      ],
    },
    {
      id: "it", title: "الدعم الفني", subtitle: "تذاكر ومتابعة",
      icon: MonitorSmartphone, variant: "violet" as const, href: "/it/dashboard",
      mainValue: d.openITTickets, mainLabel: "تذاكر مفتوحة",
      kpi: `${d.itResolutionRate}%`, kpiLabel: "نسبة الحل",
      subStats: [
        { label: "حرجة", value: d.criticalITTickets },
        { label: "إجمالي", value: d.itTicketsTotal },
      ],
    },
    {
      id: "academies", title: "تشغيل الأكاديميات", subtitle: "النقل والتغذية والطلاب",
      icon: GraduationCap, variant: "emerald" as const, href: "/academies",
      mainValue: d.totalStudents, mainLabel: "إجمالي الطلاب",
      kpi: `${d.activeRoutes}`, kpiLabel: "مسارات نشطة",
      subStats: [
        { label: "وجبات", value: d.totalMealDeliveries },
        { label: "بلاغات نقل", value: d.openTransportTickets },
        { label: "جوائز", value: d.totalPrizesItems },
      ],
    },
    {
      id: "services", title: "الخدمات المساندة", subtitle: "الطلبات والحجوزات والزوار",
      icon: Coffee, variant: "rose" as const, href: "/services/dashboard",
      mainValue: d.pendingServiceRequests, mainLabel: "طلبات معلقة",
      kpi: `${d.serviceRequestsTotal}`, kpiLabel: "إجمالي الطلبات",
      subStats: [
        { label: "حجوزات", value: d.activeBookings },
        { label: "زوار", value: d.totalVisitors },
        { label: "دخول خارج الدوام", value: d.pendingAfterHours },
      ],
    },
  ], [d])

  // Filter departments
  const filteredDepts = useMemo(() => {
    let result = departments
    if (selectedDept !== "all") result = result.filter(dep => dep.id === selectedDept)
    if (searchQuery) result = result.filter(dep => dep.title.includes(searchQuery) || dep.subtitle.includes(searchQuery))
    return result
  }, [departments, selectedDept, searchQuery])

  // Chart data
  const assetStatusData = useMemo(() => {
    const m: Record<string, number> = {}
    d.assets.forEach((a: any) => { m[a.status || "غير محدد"] = (m[a.status || "غير محدد"] || 0) + 1 })
    return Object.entries(m).map(([name, value]) => ({ name, value }))
  }, [d.assets])

  const assetCategoryData = useMemo(() => {
    const m: Record<string, number> = {}
    d.assets.forEach((a: any) => { m[a.category || "غير مصنف"] = (m[a.category || "غير مصنف"] || 0) + 1 })
    const colors = ["hsl(var(--primary))", "hsl(var(--secondary))", "hsl(var(--info))", "hsl(var(--chart-2))", "hsl(var(--destructive))", "hsl(160,50%,45%)", "hsl(280,45%,55%)"]
    return Object.entries(m).map(([name, value], i) => ({ name, value, color: colors[i % colors.length] }))
  }, [d.assets])

  const ticketTrendData = useMemo(() => {
    const m: Record<string, { open: number; closed: number }> = {}
    d.facilityTickets.forEach((t: any) => {
      const month = (t.created_at || "").slice(0, 7) || "غير محدد"
      if (!m[month]) m[month] = { open: 0, closed: 0 }
      if (t.status === "مغلق" || t.status === "مكتمل") m[month].closed++
      else m[month].open++
    })
    return Object.entries(m).sort().slice(-6).map(([name, v]) => ({ name: name.slice(5) || name, ...v }))
  }, [d.facilityTickets])

  // Radar chart for department performance
  const radarData = useMemo(() => [
    { dept: "الأصول", value: d.totalAssets > 0 ? Math.min(Math.round((d.activeAssets / d.totalAssets) * 100), 100) : 0 },
    { dept: "المرافق", value: d.facilityTicketsTotal > 0 ? Math.min(Math.round(((d.facilityTicketsTotal - d.openFacilityTickets) / d.facilityTicketsTotal) * 100), 100) : 100 },
    { dept: "الأسطول", value: d.fleetReadiness },
    { dept: "IT", value: d.itResolutionRate },
    { dept: "المشتريات", value: d.consumablesTotal > 0 ? Math.min(Math.round(((d.consumablesTotal - d.lowStockConsumables) / d.consumablesTotal) * 100), 100) : 100 },
    { dept: "النظافة", value: d.avgCleaningScore || 0 },
  ], [d])

  // Procurement spend data
  const procurementData = useMemo(() => {
    const m: Record<string, number> = {}
    d.purchaseOrders.forEach((po: any) => {
      const month = (po.created_at || "").slice(0, 7)
      if (month) m[month] = (m[month] || 0) + (parseFloat(po.total_amount) || 0)
    })
    return Object.entries(m).sort().slice(-6).map(([name, amount]) => ({
      name: name.slice(5) || name,
      amount: Math.round(amount / 1000)
    }))
  }, [d.purchaseOrders])

  // Compliance items
  const complianceItems = [
    { label: "تغطية التأمين", value: d.insuranceCoverage, target: 100, icon: Shield },
    { label: "أصول نشطة", value: d.totalAssets > 0 ? Math.round((d.activeAssets / d.totalAssets) * 100) : 0, target: 95, icon: Package },
    { label: "استهلاك الميزانية", value: d.capexRate, target: 90, icon: DollarSign },
    { label: "جاهزية الأسطول", value: d.fleetReadiness, target: 90, icon: Car },
    { label: "حل تذاكر IT", value: d.itResolutionRate, target: 90, icon: MonitorSmartphone },
    { label: "جودة النظافة", value: d.avgCleaningScore, target: 85, icon: CheckCircle2 },
  ]

  // Quick actions
  const quickActions = [
    { label: "إضافة أصل", icon: Plus, href: "/assets", color: "bg-primary/10 text-primary border-primary/20 hover:bg-primary/15" },
    { label: "بلاغ مرافق", icon: AlertTriangle, href: "/facilities/tickets", color: "bg-info/10 text-info border-info/20 hover:bg-info/15" },
    { label: "طلب شراء", icon: ShoppingCart, href: "/procurement/requisitions", color: "bg-secondary/10 text-secondary-dark border-secondary/20 hover:bg-secondary/15" },
    { label: "نقل عهدة", icon: ArrowRightLeft, href: "/custody", color: "bg-warning/10 text-warning border-warning/20 hover:bg-warning/15" },
    { label: "تذكرة IT", icon: MonitorSmartphone, href: "/it/tickets", color: "bg-violet-100 text-violet-600 border-violet-200/60 hover:bg-violet-200/50" },
    { label: "حجز قاعة", icon: CalendarCheck, href: "/services/room-bookings", color: "bg-rose-100 text-rose-600 border-rose-200/60 hover:bg-rose-200/50" },
    { label: "تسجيل زائر", icon: UserCheck, href: "/visitors", color: "bg-cyan-100 text-cyan-600 border-cyan-200/60 hover:bg-cyan-200/50" },
    { label: "طلب صيانة", icon: Wrench, href: "/maintenance", color: "bg-orange-100 text-orange-600 border-orange-200/60 hover:bg-orange-200/50" },
  ]

  // AI analysis types
  const aiAnalysisTypes = [
    { id: "comprehensive", label: "تحليل شامل", icon: TrendingUp, desc: "ملخص تنفيذي شامل عن كل الإدارات" },
    { id: "risk", label: "تحليل المخاطر", icon: AlertTriangle, desc: "تحديد المخاطر التشغيلية والمالية" },
    { id: "performance", label: "تقييم الأداء", icon: Target, desc: "بطاقة أداء متوازنة لكل إدارة" },
    { id: "forecast", label: "تحليل تنبؤي", icon: Lightbulb, desc: "توقعات الربع القادم والميزانيات" },
  ]

  // Print dashboard
  const printDashboard = () => {
    const stats = buildStats()
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>لوحة التحكم التنفيذية</title>
    <style>body{font-family:Cairo,sans-serif;padding:30px;direction:rtl}h1{color:#166534;border-bottom:3px solid #166534;padding-bottom:8px}
    h2{color:#333;margin-top:25px}table{width:100%;border-collapse:collapse;margin:10px 0}
    th,td{border:1px solid #ddd;padding:8px 12px;text-align:right}th{background:#f5f5f5;font-weight:bold}
    .kpi{display:inline-block;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:12px 20px;margin:5px;text-align:center}
    .kpi .val{font-size:24px;font-weight:bold;color:#166534}.kpi .lbl{font-size:11px;color:#666}
    .alert{background:#fef2f2;border:1px solid #fecaca;padding:8px 12px;border-radius:6px;margin:4px 0;font-size:13px}</style></head><body>
    <h1>📊 لوحة التحكم التنفيذية</h1><p>تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}</p>
    <h2>مؤشرات الأداء الرئيسية</h2>
    <div>${[
      { l: "إجمالي الأصول", v: stats.totalAssets },
      { l: "القيمة (ر.س)", v: stats.totalAssetValue.toLocaleString() },
      { l: "تغطية التأمين", v: `${stats.insuranceCoverage}%` },
      { l: "جاهزية الأسطول", v: `${stats.fleetReadiness}%` },
      { l: "حل IT", v: `${stats.itResolutionRate}%` },
      { l: "بلاغات مفتوحة", v: stats.openFacilityTickets },
      { l: "ميزانية CapEx", v: `${stats.capexRate}%` },
      { l: "الطلاب", v: stats.totalStudents },
    ].map(k => `<div class="kpi"><div class="val">${k.v}</div><div class="lbl">${k.l}</div></div>`).join("")}</div>
    <h2>التنبيهات</h2>
    ${stats.criticalTickets > 0 ? `<div class="alert">⚠️ ${stats.criticalTickets} بلاغ حرج/عالي يحتاج تدخل فوري</div>` : ""}
    ${stats.criticalITTickets > 0 ? `<div class="alert">⚠️ ${stats.criticalITTickets} تذكرة IT حرجة</div>` : ""}
    ${stats.lowStockConsumables > 0 ? `<div class="alert">📦 ${stats.lowStockConsumables} صنف تحت حد الطلب</div>` : ""}
    ${stats.expiringInsurance > 0 ? `<div class="alert">📋 ${stats.expiringInsurance} بوليصة تأمين ستنتهي خلال 30 يوم</div>` : ""}
    ${stats.pendingMaintenance > 0 ? `<div class="alert">🔧 ${stats.pendingMaintenance} طلب صيانة معلق</div>` : ""}
    <h2>ملخص الإدارات</h2>
    <table><tr><th>الإدارة</th><th>المؤشر الرئيسي</th><th>الحالة</th></tr>
    <tr><td>الأصول</td><td>${stats.totalAssets} أصل (${stats.activeAssets} نشط)</td><td>${stats.activeAssets === stats.totalAssets ? "✅" : "⚠️"}</td></tr>
    <tr><td>المرافق</td><td>${stats.openFacilityTickets} بلاغ مفتوح</td><td>${stats.criticalTickets === 0 ? "✅" : "⚠️"}</td></tr>
    <tr><td>الأسطول</td><td>${stats.totalVehicles} مركبة (${stats.fleetReadiness}% جاهزية)</td><td>${stats.fleetReadiness >= 80 ? "✅" : "⚠️"}</td></tr>
    <tr><td>الدعم الفني</td><td>${stats.openITTickets} تذكرة مفتوحة (${stats.itResolutionRate}% حل)</td><td>${stats.itResolutionRate >= 80 ? "✅" : "⚠️"}</td></tr>
    <tr><td>المشتريات</td><td>${stats.pendingPOs} أمر معلق (${(stats.totalPOValue/1000).toFixed(0)}K قيمة)</td><td>${stats.lowStockConsumables === 0 ? "✅" : "⚠️"}</td></tr>
    <tr><td>الأكاديميات</td><td>${stats.totalStudents} طالب / ${stats.activeRoutes} مسار</td><td>✅</td></tr>
    <tr><td>الخدمات</td><td>${stats.pendingServiceRequests} طلب معلق</td><td>${stats.pendingServiceRequests <= 5 ? "✅" : "⚠️"}</td></tr>
    </table></body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  // Export CSV
  const exportCSV = () => {
    const stats = buildStats()
    const rows = [
      ["المؤشر", "القيمة"],
      ["إجمالي الأصول", stats.totalAssets],
      ["الأصول النشطة", stats.activeAssets],
      ["القيمة الإجمالية", stats.totalAssetValue],
      ["تغطية التأمين %", stats.insuranceCoverage],
      ["استهلاك الميزانية %", stats.capexRate],
      ["بلاغات مفتوحة", stats.openFacilityTickets],
      ["بلاغات حرجة", stats.criticalTickets],
      ["جاهزية الأسطول %", stats.fleetReadiness],
      ["تذاكر IT مفتوحة", stats.openITTickets],
      ["نسبة حل IT %", stats.itResolutionRate],
      ["أوامر شراء معلقة", stats.pendingPOs],
      ["أصناف منخفضة", stats.lowStockConsumables],
      ["طلبات خدمات معلقة", stats.pendingServiceRequests],
      ["إجمالي الطلاب", stats.totalStudents],
      ["مسارات نشطة", stats.activeRoutes],
      ["الزوار", stats.totalVisitors],
      ["صيانة معلقة", stats.pendingMaintenance],
    ]
    const csv = "\uFEFF" + rows.map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `executive-dashboard-${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  // Health score
  const healthScore = useMemo(() => {
    const scores = [
      d.totalAssets > 0 ? (d.activeAssets / d.totalAssets) * 100 : 100,
      d.facilityTicketsTotal > 0 ? ((d.facilityTicketsTotal - d.openFacilityTickets) / d.facilityTicketsTotal) * 100 : 100,
      d.fleetReadiness,
      d.itResolutionRate,
      d.insuranceCoverage,
      d.avgCleaningScore || 50,
    ]
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
  }, [d])

  // PageAIAnalysisPanel config
  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً للبيانات المعروضة" },
    { id: "patterns", label: "تحليل الأنماط", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل الأنماط والاتجاهات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات عملية للتحسين" },
  ]
  const buildContext = (actionId: string) => {
    const s = buildStats()
    return `الصفحة: اللوحة التنفيذية\nالبيانات: ${JSON.stringify(s)}`
  }

  return (
    <Layout title="لوحة التحكم التنفيذية" subtitle="نظرة شاملة على أداء جميع الإدارات">
      <motion.div className="space-y-5 max-w-[1440px] mx-auto" dir="rtl" variants={container} initial="hidden" animate="visible">

        {/* ═══ Filters Bar ═══ */}
        <motion.div variants={item} className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-card border border-border/60">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="بحث في الإدارات..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pr-9 h-9 rounded-lg text-sm"
            />
          </div>
          <Select value={selectedDept} onValueChange={setSelectedDept}>
            <SelectTrigger className="w-[180px] h-9 rounded-lg text-sm">
              <Filter className="h-3.5 w-3.5 ml-1.5 text-muted-foreground" />
              <SelectValue placeholder="جميع الإدارات" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الإدارات</SelectItem>
              <SelectItem value="assets">الأصول</SelectItem>
              <SelectItem value="custody">العُهد</SelectItem>
              <SelectItem value="facilities">المرافق</SelectItem>
              <SelectItem value="fleet">الأسطول</SelectItem>
              <SelectItem value="procurement">المشتريات</SelectItem>
              <SelectItem value="it">الدعم الفني</SelectItem>
              <SelectItem value="academies">الأكاديميات</SelectItem>
              <SelectItem value="services">الخدمات</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1.5 mr-auto">
            <Button variant="outline" size="sm" className="gap-1.5 h-9 rounded-lg" onClick={exportCSV}>
              <Download className="h-3.5 w-3.5" /> تصدير
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-9 rounded-lg" onClick={printDashboard}>
              <Printer className="h-3.5 w-3.5" /> طباعة
            </Button>
          </div>
        </motion.div>

        {/* ═══ Health Score + AI Actions Bar ═══ */}
        <motion.div variants={item} className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
          {/* Health Score */}
          <Card className="rounded-xl border-border/60">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 flex-shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r="42" strokeWidth="8" stroke="hsl(var(--border))" fill="none" />
                    <circle cx="50" cy="50" r="42" strokeWidth="8" fill="none"
                      stroke={healthScore >= 80 ? "hsl(var(--primary))" : healthScore >= 60 ? "hsl(var(--warning))" : "hsl(var(--destructive))"}
                      strokeDasharray={`${healthScore * 2.64} 264`} strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold">{healthScore}%</span>
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-foreground">درجة الصحة التشغيلية</h3>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    مؤشر مركب من {6} معايير أداء رئيسية
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge variant={healthScore >= 80 ? "default" : healthScore >= 60 ? "secondary" : "destructive"} className="text-[10px]">
                      {healthScore >= 80 ? "ممتاز" : healthScore >= 60 ? "جيد" : "يحتاج تحسين"}
                    </Badge>
                    {d.expiringInsurance > 0 && (
                      <Badge variant="secondary" className="text-[10px] bg-warning/10 text-warning border-warning/20">
                        {d.expiringInsurance} بوليصة ستنتهي قريباً
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Analysis buttons */}
          <Card className="rounded-xl border-primary/20 bg-gradient-to-l from-primary/5 to-transparent">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2.5">
                <Brain className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold text-foreground">التحليل الذكي</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {aiAnalysisTypes.map(t => (
                  <Button
                    key={t.id}
                    variant="outline"
                    size="sm"
                    className="h-auto py-2 px-3 gap-2 text-right justify-start rounded-lg text-[11px] leading-tight border-primary/15 hover:bg-primary/5"
                    onClick={() => runAIAnalysis(t.id)}
                    disabled={aiLoading}
                  >
                    <t.icon className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ═══ Tabs ═══ */}
        <div className="relative">
          <div className="relative grid grid-cols-4 gap-1.5 h-auto p-1.5 rounded-2xl border border-border/50 bg-card shadow-sm overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-l from-primary/3 via-secondary/5 to-primary/3 pointer-events-none" />
            {TABS.map(tab => (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={cn(
                  "relative z-10 flex items-center justify-center gap-2 text-sm rounded-xl py-3 font-bold border transition-all duration-300",
                  "border-transparent bg-transparent text-foreground/75",
                  "hover:text-foreground hover:bg-muted/40",
                  activeTab === tab.value && "bg-primary text-primary-foreground border-primary/20 shadow-[0_2px_12px_-3px_hsl(var(--primary)/0.25)] scale-[1.03]"
                )}
              >
                <tab.icon className="h-4 w-4 shrink-0 text-secondary" />
                <span className="truncate leading-none">{tab.label}</span>
                {activeTab === tab.value && (
                  <motion.div
                    layoutId="activeTabIndicator"
                    className="absolute bottom-0 left-1/4 right-1/4 h-0.5 rounded-full bg-secondary"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* ═══ Overview Tab ═══ */}
        {activeTab === "overview" && (
          <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
            {/* KPI Ribbon */}
            <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              <KPIRibbon icon={Package} label="إجمالي الأصول" value={d.totalAssets} color="primary" />
              <KPIRibbon icon={DollarSign} label="القيمة (ألف)" value={d.totalAssetValue > 0 ? `${(d.totalAssetValue / 1000).toFixed(0)}K` : "0"} color="success" />
              <KPIRibbon icon={Building} label="بلاغات مفتوحة" value={d.openFacilityTickets} color="info" />
              <KPIRibbon icon={Car} label="جاهزية الأسطول" value={`${d.fleetReadiness}%`} color="chart-2" />
              <KPIRibbon icon={MonitorSmartphone} label="تذاكر IT" value={d.openITTickets} color="violet" />
              <KPIRibbon icon={GraduationCap} label="الطلاب" value={d.totalStudents} color="primary" />
              <KPIRibbon icon={Utensils} label="الوجبات" value={d.totalMealDeliveries} color="warning" />
              <KPIRibbon icon={UserCheck} label="الزوار" value={d.totalVisitors} color="info" />
            </motion.div>

            {/* CapEx + Insurance */}
            <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Card className="rounded-xl border-border/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 rounded-lg bg-primary/10"><PieChart className="h-4 w-4 text-primary" /></div>
                    <div className="flex-1">
                      <p className="text-[10px] text-muted-foreground">استهلاك الميزانية الرأسمالية (CapEx)</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-lg font-bold">{d.capexRate}%</p>
                        <p className="text-[10px] text-muted-foreground">من {d.totalCapexApproved.toLocaleString("ar-SA")} ر.س</p>
                      </div>
                    </div>
                  </div>
                  <Progress value={d.capexRate} className="h-2" />
                </CardContent>
              </Card>
              <Card className="rounded-xl border-border/60">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 rounded-lg bg-info/10"><Shield className="h-4 w-4 text-info" /></div>
                    <div className="flex-1">
                      <p className="text-[10px] text-muted-foreground">التغطية التأمينية للأصول</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-lg font-bold">{d.insuranceCoverage}%</p>
                        <p className="text-[10px] text-muted-foreground">{d.activeInsurance} بوليصة من {d.totalAssets} أصل</p>
                      </div>
                    </div>
                  </div>
                  <Progress value={d.insuranceCoverage} className="h-2" />
                </CardContent>
              </Card>
            </motion.div>

            {/* Department Cards */}
            <motion.div variants={item}>
              <h2 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                نظرة شاملة على الإدارات
                <Badge variant="secondary" className="text-[10px]">{filteredDepts.length} إدارة</Badge>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {filteredDepts.map((dept) => (
                  <motion.div key={dept.id} variants={item}>
                    <StatCard
                      title={dept.title}
                      subtitle={dept.subtitle}
                      value={dept.mainValue}
                      icon={dept.icon}
                      variant={dept.variant}
                      subStats={dept.subStats}
                      className="cursor-pointer"
                    />
                    <div className="flex items-center justify-between mt-1.5 px-1">
                      <span className="text-[10px] text-muted-foreground">{dept.kpiLabel}: <strong className="text-foreground">{dept.kpi}</strong></span>
                      <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 px-2" onClick={() => navigate(dept.href)}>
                        التفاصيل <ExternalLink className="h-3 w-3" />
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* ═══ Analytics Tab ═══ */}
        {activeTab === "analytics" && (
          <motion.div className="space-y-4" variants={container} initial="hidden" animate="visible">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Asset Status */}
              <motion.div variants={item}>
                <Card className="rounded-xl border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <BarChart3 className="h-4 w-4 text-primary" />
                      توزيع الأصول حسب الحالة
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {assetStatusData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={assetStatusData} barCategoryGap="25%">
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', fontSize: '12px', direction: 'rtl' }} />
                          <Bar dataKey="value" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} name="العدد" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <EmptyChart />}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Asset Category Pie */}
              <motion.div variants={item}>
                <Card className="rounded-xl border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <PieChart className="h-4 w-4 text-secondary" />
                      توزيع الأصول حسب التصنيف
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {assetCategoryData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <RechartsPieChart>
                          <Pie data={assetCategoryData} cx="50%" cy="50%" labelLine={false}
                            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                            outerRadius={85} innerRadius={40} dataKey="value" strokeWidth={2} stroke="hsl(var(--card))">
                            {assetCategoryData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', fontSize: '12px', direction: 'rtl' }} />
                        </RechartsPieChart>
                      </ResponsiveContainer>
                    ) : <EmptyChart />}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Ticket Trend */}
              <motion.div variants={item}>
                <Card className="rounded-xl border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <TrendingUp className="h-4 w-4 text-info" />
                      اتجاه بلاغات المرافق
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {ticketTrendData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={ticketTrendData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} />
                          <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', fontSize: '12px', direction: 'rtl' }} />
                          <Area type="monotone" dataKey="open" fill="hsl(var(--warning) / 0.2)" stroke="hsl(var(--warning))" name="مفتوحة" />
                          <Area type="monotone" dataKey="closed" fill="hsl(var(--primary) / 0.2)" stroke="hsl(var(--primary))" name="مغلقة" />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : <EmptyChart />}
                  </CardContent>
                </Card>
              </motion.div>

              {/* Department Performance Radar */}
              <motion.div variants={item}>
                <Card className="rounded-xl border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <Gauge className="h-4 w-4 text-primary" />
                      أداء الإدارات (مقارن)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={260}>
                      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                        <PolarGrid stroke="hsl(var(--border))" />
                        <PolarAngleAxis dataKey="dept" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9 }} />
                        <Radar name="الأداء" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.2)" strokeWidth={2} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Procurement Spend Trend */}
              {procurementData.length > 0 && (
                <motion.div variants={item}>
                  <Card className="rounded-xl border-border/60">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                        <ShoppingCart className="h-4 w-4 text-secondary" />
                        اتجاه إنفاق المشتريات (ألف ر.س)
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={260}>
                        <AreaChart data={procurementData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} />
                          <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', fontSize: '12px', direction: 'rtl' }} />
                          <Area type="monotone" dataKey="amount" fill="hsl(var(--secondary) / 0.2)" stroke="hsl(var(--secondary))" name="الإنفاق (ألف)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Priority Distribution */}
              <motion.div variants={item}>
                <Card className="rounded-xl border-border/60">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      توزيع البلاغات حسب الأولوية
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {(() => {
                        const m: Record<string, number> = {}
                        ;[...d.facilityTickets, ...d.itTickets].forEach((t: any) => {
                          const p = t.priority || "عادي"
                          m[p] = (m[p] || 0) + 1
                        })
                        const colors: Record<string, string> = {
                          "حرج": "bg-destructive/10 text-destructive border-destructive/20",
                          "عالي": "bg-warning/10 text-warning border-warning/20",
                          "متوسط": "bg-info/10 text-info border-info/20",
                          "عادي": "bg-primary/10 text-primary border-primary/20",
                          "منخفض": "bg-muted text-muted-foreground border-border/40",
                        }
                        return Object.entries(m).map(([name, value]) => (
                          <div key={name} className={cn("text-center p-3 rounded-xl border", colors[name] || colors["عادي"])}>
                            <p className="text-xl font-bold">{value}</p>
                            <p className="text-[10px] mt-1">{name}</p>
                          </div>
                        ))
                      })()}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </motion.div>
        )}

        {/* ═══ Compliance Tab ═══ */}
        {activeTab === "compliance" && (
          <motion.div className="space-y-4" variants={container} initial="hidden" animate="visible">
            <motion.div variants={item}>
              <Card className="rounded-xl border-border/60">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-primary" />
                    مؤشرات الامتثال والأداء المؤسسي
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {complianceItems.map(ci => {
                      const status = ci.value >= ci.target * 0.8 ? "good" : ci.value >= ci.target * 0.5 ? "warn" : "bad"
                      return (
                        <div key={ci.label} className="space-y-3 p-4 rounded-xl border border-border/60 bg-card">
                          <div className="flex items-center gap-2">
                            <div className={cn("p-1.5 rounded-lg", status === "good" ? "bg-primary/10" : status === "warn" ? "bg-warning/10" : "bg-destructive/10")}>
                              <ci.icon className={cn("h-3.5 w-3.5", status === "good" ? "text-primary" : status === "warn" ? "text-warning" : "text-destructive")} />
                            </div>
                            <span className="text-xs text-muted-foreground flex-1">{ci.label}</span>
                            <Badge variant={status === "good" ? "default" : status === "warn" ? "secondary" : "destructive"} className="text-[10px] h-5">
                              {ci.value}%
                            </Badge>
                          </div>
                          <Progress value={ci.value} className="h-2.5" />
                          <p className="text-[10px] text-muted-foreground">الهدف: {ci.target}%</p>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Alerts Summary */}
            <motion.div variants={item}>
              <Card className="rounded-xl border-border/60">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <Bell className="h-4 w-4 text-warning" />
                    التنبيهات والإشعارات الحرجة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {d.criticalTickets > 0 && (
                      <AlertRow icon={AlertTriangle} color="destructive" text={`${d.criticalTickets} بلاغ مرافق حرج/عالي يحتاج تدخل فوري`} action="عرض" onClick={() => navigate("/facilities/requests")} />
                    )}
                    {d.criticalITTickets > 0 && (
                      <AlertRow icon={MonitorSmartphone} color="destructive" text={`${d.criticalITTickets} تذكرة IT حرجة/عالية`} action="عرض" onClick={() => navigate("/it/tickets")} />
                    )}
                    {d.lowStockConsumables > 0 && (
                      <AlertRow icon={TrendingDown} color="warning" text={`${d.lowStockConsumables} صنف مستهلك تحت حد إعادة الطلب`} action="تعبئة" onClick={() => navigate("/consumables/reorder")} />
                    )}
                    {d.expiringInsurance > 0 && (
                      <AlertRow icon={Shield} color="warning" text={`${d.expiringInsurance} بوليصة تأمين ستنتهي خلال 30 يوم`} action="مراجعة" onClick={() => navigate("/fixed-assets/insurance")} />
                    )}
                    {d.pendingHandovers > 0 && (
                      <AlertRow icon={Clock} color="info" text={`${d.pendingHandovers} عهدة بانتظار التسليم`} action="متابعة" onClick={() => navigate("/custody")} />
                    )}
                    {d.pendingPOs > 0 && (
                      <AlertRow icon={ShoppingCart} color="info" text={`${d.pendingPOs} أمر شراء بانتظار الاعتماد`} action="مراجعة" onClick={() => navigate("/procurement/approvals")} />
                    )}
                    {d.pendingMaintenance > 0 && (
                      <AlertRow icon={Wrench} color="info" text={`${d.pendingMaintenance} طلب صيانة معلق`} action="متابعة" onClick={() => navigate("/maintenance")} />
                    )}
                    {d.openMealTickets > 0 && (
                      <AlertRow icon={Utensils} color="warning" text={`${d.openMealTickets} بلاغ تغذية مفتوح`} action="عرض" onClick={() => navigate("/academies/meals/tickets")} />
                    )}
                    {d.openTransportTickets > 0 && (
                      <AlertRow icon={Car} color="warning" text={`${d.openTransportTickets} بلاغ نقل مفتوح`} action="عرض" onClick={() => navigate("/academies/transport/tickets")} />
                    )}
                    {d.criticalTickets === 0 && d.criticalITTickets === 0 && d.lowStockConsumables === 0 && d.pendingHandovers === 0 && d.pendingPOs === 0 && d.expiringInsurance === 0 && d.pendingMaintenance === 0 && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/5 border border-primary/10">
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                        <span className="text-xs text-muted-foreground">لا توجد تنبيهات حرجة حالياً — الأداء ممتاز!</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {/* ═══ Quick Actions Tab ═══ */}
        {activeTab === "actions" && (
          <motion.div className="space-y-4" variants={container} initial="hidden" animate="visible">
            <motion.div variants={item}>
              <Card className="rounded-xl border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Zap className="h-4 w-4 text-secondary" />
                    إجراءات سريعة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                    {quickActions.map((action, i) => (
                      <motion.button
                        key={i}
                        variants={item}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate(action.href)}
                        className={cn("flex flex-col items-center gap-2.5 p-4 rounded-xl border text-xs font-medium transition-all", action.color)}
                      >
                        <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/50">
                          <action.icon className="h-5 w-5" />
                        </div>
                        {action.label}
                      </motion.button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Navigation Links */}
            <motion.div variants={item}>
              <Card className="rounded-xl border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    روابط سريعة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { label: "الهيكل التنظيمي", href: "/org-structure" },
                      { label: "المهام والمسؤوليات", href: "/tasks-responsibilities" },
                      { label: "اللوائح والسياسات", href: "/settings/policies" },
                      { label: "النماذج الإدارية", href: "/facilities/forms" },
                      { label: "الفعاليات", href: "/events" },
                      { label: "الزوار", href: "/visitors" },
                      { label: "التقارير", href: "/reports" },
                      { label: "الإعدادات", href: "/settings" },
                      { label: "لوحة المشتريات", href: "/procurement/dashboard" },
                      { label: "لوحة المرافق", href: "/facilities/dashboard" },
                      { label: "لوحة الأسطول", href: "/fleet/dashboard" },
                      { label: "لوحة IT", href: "/it/dashboard" },
                    ].map(link => (
                      <Button key={link.href} variant="outline" size="sm" className="justify-start gap-2 h-9 text-xs rounded-lg" onClick={() => navigate(link.href)}>
                        <ExternalLink className="h-3 w-3" />
                        {link.label}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </motion.div>

      {/* AI Analysis Sheet */}
      <Sheet open={aiSheetOpen} onOpenChange={setAiSheetOpen}>
        <SheetContent side="left" className="w-[520px] sm:max-w-[560px] p-0 grid grid-rows-[auto_1fr_auto] gap-0" dir="rtl" style={{ direction: "rtl" }}>
          <div className="bg-gradient-to-l from-primary/8 to-primary/3 px-5 pt-5 pb-4 border-b border-border/40">
            <SheetHeader className="space-y-1">
              <SheetTitle className="flex items-center gap-2.5 text-base">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Brain className="h-4 w-4 text-primary" />
                </div>
                <span className="truncate">
                  {aiAnalysisType === "comprehensive" ? "التحليل الشامل" :
                   aiAnalysisType === "risk" ? "تحليل المخاطر" :
                   aiAnalysisType === "performance" ? "تقييم الأداء" : "التحليل التنبؤي"}
                </span>
              </SheetTitle>
            </SheetHeader>
          </div>

          <ScrollArea className="min-h-0 px-5 py-4">
            {aiLoading ? (
              <div className="space-y-3 py-4">
                <div className="flex items-center gap-3">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">جاري التحليل الذكي...</span>
                </div>
                {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
              </div>
            ) : aiAnalysis ? (
              <div className="prose prose-sm max-w-none text-foreground [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-primary [&_ul]:space-y-1 [&_li]:text-sm [&_p]:text-sm [&_p]:leading-relaxed" dir="rtl">
                <ReactMarkdown>{aiAnalysis}</ReactMarkdown>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">لم يتم الحصول على نتائج</p>
            )}
          </ScrollArea>

          <div className="border-t border-border/40 px-5 py-3 bg-card/80 flex items-center gap-2">
            {aiAnalysis && (
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => {
                navigator.clipboard.writeText(aiAnalysis)
                toast.success("تم نسخ التحليل")
              }}>
                نسخ
              </Button>
            )}
            <Button variant="outline" className="flex-1 h-9 text-sm" onClick={() => setAiSheetOpen(false)}>
              إغلاق
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <PageAIAnalysisPanel title="تحليلات اللوحة التنفيذية" actions={aiActions} buildContext={buildContext} />
    </Layout>
  )
}

// Sub-components
function KPIRibbon({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) {
  const styles: Record<string, { bg: string; text: string }> = {
    primary: { bg: "bg-primary/10", text: "text-primary" },
    success: { bg: "bg-primary/10", text: "text-primary" },
    warning: { bg: "bg-warning/10", text: "text-warning" },
    info: { bg: "bg-info/10", text: "text-info" },
    violet: { bg: "bg-violet-100", text: "text-violet-600" },
    "chart-2": { bg: "bg-[hsl(160,50%,45%)]/10", text: "text-[hsl(160,50%,35%)]" },
  }
  const s = styles[color] || styles.primary
  return (
    <Card className="rounded-xl border-border/60">
      <CardContent className="p-3 flex items-center gap-3">
        <div className={cn("p-2 rounded-lg", s.bg)}><Icon className={cn("h-4 w-4", s.text)} /></div>
        <div>
          <p className="text-[10px] text-muted-foreground">{label}</p>
          <p className="text-lg font-bold">{typeof value === "number" ? value.toLocaleString("ar-SA") : value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function AlertRow({ icon: Icon, color, text, action, onClick }: { icon: any; color: string; text: string; action: string; onClick: () => void }) {
  const colorMap: Record<string, { bg: string; border: string; icon: string }> = {
    destructive: { bg: "bg-destructive/5", border: "border-destructive/15", icon: "text-destructive" },
    warning: { bg: "bg-warning/5", border: "border-warning/15", icon: "text-warning" },
    info: { bg: "bg-info/5", border: "border-info/15", icon: "text-info" },
  }
  const c = colorMap[color] || colorMap.info
  return (
    <div className={cn("flex items-center gap-3 p-3 rounded-lg border", c.bg, c.border)}>
      <Icon className={cn("h-4 w-4 shrink-0", c.icon)} />
      <span className="text-xs text-muted-foreground flex-1">{text}</span>
      <Button variant="ghost" size="sm" className="h-7 text-[10px] gap-1" onClick={onClick}>
        {action} <ExternalLink className="h-3 w-3" />
      </Button>
    </div>
  )
}

function EmptyChart() {
  return <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm">لا توجد بيانات كافية</div>
}
