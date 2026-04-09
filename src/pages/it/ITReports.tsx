import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useNavigate } from "react-router-dom"
import { cn } from "@/lib/utils"
import {
  BarChart3, Users, Shield, Target, CheckCircle2, AlertTriangle,
  Timer, Laptop, Wifi, Server, HardDrive, Send, FileText, Tag,
  Brain, TrendingUp, Activity, Filter, Download, Printer,
  Star, TicketCheck, Zap, RefreshCw, ExternalLink, Clock,
  Wrench, Building2, Package, DollarSign, ThumbsUp, Gauge
} from "lucide-react"
import { useITTickets, type ITTicket } from "@/hooks/useITTicketsData"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, Area, AreaChart, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts"

const CHART_COLORS = [
  "hsl(var(--primary))", "hsl(var(--success))", "hsl(var(--warning))",
  "hsl(var(--info))", "hsl(var(--destructive))", "hsl(var(--muted-foreground))",
  "hsl(142 60% 45%)", "hsl(210 80% 55%)"
]

const priorities = ["حرجة", "عالية", "متوسطة", "منخفضة"]
const categoryList = ["أجهزة", "شبكات", "برمجيات", "حسابات", "بريد إلكتروني", "طابعات", "أمن معلومات", "أخرى"]
const departments = ["المالية", "الحسابات", "الموارد البشرية", "التسويق", "تقنية المعلومات", "الإدارة العامة", "التشغيل", "الأكاديمية"]

const priorityColors: Record<string, string> = {
  "حرجة": "bg-destructive/15 text-destructive border-destructive/30",
  "عالية": "bg-warning/15 text-warning border-warning/30",
  "متوسطة": "bg-info/15 text-info border-info/30",
  "منخفضة": "bg-muted text-muted-foreground border-border",
}

const statusColors: Record<string, string> = {
  "جديدة": "bg-info/15 text-info",
  "مفتوحة": "bg-destructive/15 text-destructive",
  "قيد التنفيذ": "bg-warning/15 text-warning",
  "بانتظار الرد": "bg-accent text-accent-foreground",
  "تم الحل": "bg-success/15 text-success",
  "مغلقة": "bg-muted text-muted-foreground",
}

const slaByPriority: Record<string, { response: number; resolution: number }> = {
  "حرجة": { response: 0.5, resolution: 4 },
  "عالية": { response: 2, resolution: 8 },
  "متوسطة": { response: 4, resolution: 24 },
  "منخفضة": { response: 8, resolution: 48 },
}

const catIcons: Record<string, any> = {
  "أجهزة": Laptop, "شبكات": Wifi, "برمجيات": Server, "حسابات": HardDrive,
  "بريد إلكتروني": Send, "طابعات": FileText, "أمن معلومات": Shield, "أخرى": Tag,
}

function getTicketResolutionHours(t: ITTicket): number | null {
  if (t.resolutionTime) return t.resolutionTime
  if (t.resolvedAt) {
    return Math.round((new Date(t.resolvedAt).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60) * 10) / 10
  }
  return null
}

function getTicketResponseHours(t: ITTicket): number | null {
  if (t.responseTime) return t.responseTime
  return null
}

function isSlaBreached(t: ITTicket): boolean {
  const sla = slaByPriority[t.priority]
  if (!sla) return false
  const resH = getTicketResolutionHours(t)
  if (resH !== null) return resH > sla.resolution
  if (!["تم الحل", "مغلقة"].includes(t.status)) {
    const hoursOpen = (Date.now() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60)
    return hoursOpen > sla.resolution
  }
  return false
}

interface RatingRow {
  ticket_id: string
  rating: number
  quality_rating: number | null
  time_rating: number | null
  cooperation_rating: number | null
  feedback: string | null
}

interface TechReportRow {
  ticket_id: string
  technician_name: string
  solution_type: string
  diagnosis: string | null
  spare_parts: any
  estimated_cost: number | null
  actual_cost: number | null
  labor_hours: number | null
  external_vendor: string | null
  root_cause: string | null
  status: string
}

export default function ITReports() {
  const navigate = useNavigate()
  const { data: tickets = [], isLoading } = useITTickets()

  // Real ratings & tech reports from DB
  const [ratings, setRatings] = useState<RatingRow[]>([])
  const [techReports, setTechReports] = useState<TechReportRow[]>([])
  const [dataLoaded, setDataLoaded] = useState(false)

  useEffect(() => {
    async function loadExtras() {
      const [ratingsRes, reportsRes] = await Promise.all([
        supabase.from("it_ticket_ratings").select("ticket_id, rating, quality_rating, time_rating, cooperation_rating, feedback"),
        supabase.from("it_technician_reports").select("ticket_id, technician_name, solution_type, diagnosis, spare_parts, estimated_cost, actual_cost, labor_hours, external_vendor, root_cause, status"),
      ])
      setRatings((ratingsRes.data || []) as RatingRow[])
      setTechReports((reportsRes.data || []) as TechReportRow[])
      setDataLoaded(true)
    }
    loadExtras()
  }, [tickets])

  // Filters
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterDepartment, setFilterDepartment] = useState("all")
  const [filterDateFrom, setFilterDateFrom] = useState("")
  const [filterDateTo, setFilterDateTo] = useState("")

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // Filtered tickets
  const filtered = useMemo(() => {
    return tickets.filter(t => {
      if (filterPriority !== "all" && t.priority !== filterPriority) return false
      if (filterCategory !== "all" && t.category !== filterCategory) return false
      if (filterDepartment !== "all" && t.department !== filterDepartment) return false
      if (filterDateFrom && new Date(t.createdAt) < new Date(filterDateFrom)) return false
      if (filterDateTo && new Date(t.createdAt) > new Date(filterDateTo + "T23:59:59")) return false
      return true
    })
  }, [tickets, filterPriority, filterCategory, filterDepartment, filterDateFrom, filterDateTo])

  const filteredIds = useMemo(() => new Set(filtered.map(t => t.id)), [filtered])

  // Stats
  const totalTickets = filtered.length
  const openTickets = filtered.filter(t => !["تم الحل", "مغلقة"].includes(t.status)).length
  const resolvedTickets = filtered.filter(t => ["تم الحل", "مغلقة"].includes(t.status)).length
  const resolutionRate = totalTickets > 0 ? Math.round((resolvedTickets / totalTickets) * 100) : 0

  const avgResolutionHours = useMemo(() => {
    const resolved = filtered.filter(t => getTicketResolutionHours(t) !== null)
    if (resolved.length === 0) return 0
    const totalH = resolved.reduce((sum, t) => sum + (getTicketResolutionHours(t) || 0), 0)
    return Math.round(totalH / resolved.length * 10) / 10
  }, [filtered])

  const breachedCount = filtered.filter(t => isSlaBreached(t)).length
  const slaCompliance = totalTickets > 0 ? Math.round(((totalTickets - breachedCount) / totalTickets) * 100) : 100

  // Real satisfaction from it_ticket_ratings
  const satisfactionData = useMemo(() => {
    const filteredRatings = ratings.filter(r => filteredIds.has(r.ticket_id))
    if (filteredRatings.length === 0) return { avg: 0, count: 0, quality: 0, time: 0, cooperation: 0, distribution: [] as { stars: number; count: number }[] }
    
    const totalRating = filteredRatings.reduce((s, r) => s + r.rating, 0)
    const totalQuality = filteredRatings.reduce((s, r) => s + (r.quality_rating || r.rating), 0)
    const totalTime = filteredRatings.reduce((s, r) => s + (r.time_rating || r.rating), 0)
    const totalCoop = filteredRatings.reduce((s, r) => s + (r.cooperation_rating || r.rating), 0)
    
    const dist = [0, 0, 0, 0, 0]
    filteredRatings.forEach(r => { if (r.rating >= 1 && r.rating <= 5) dist[r.rating - 1]++ })
    
    return {
      avg: Math.round(totalRating / filteredRatings.length * 10) / 10,
      quality: Math.round(totalQuality / filteredRatings.length * 10) / 10,
      time: Math.round(totalTime / filteredRatings.length * 10) / 10,
      cooperation: Math.round(totalCoop / filteredRatings.length * 10) / 10,
      count: filteredRatings.length,
      distribution: dist.map((count, i) => ({ stars: i + 1, count }))
    }
  }, [ratings, filteredIds])

  // Technician reports stats
  const techReportStats = useMemo(() => {
    const filteredReports = techReports.filter(r => filteredIds.has(r.ticket_id))
    if (filteredReports.length === 0) return null

    const internal = filteredReports.filter(r => r.solution_type === "داخلي").length
    const external = filteredReports.filter(r => r.solution_type === "خارجي").length
    const totalEstCost = filteredReports.reduce((s, r) => s + (r.estimated_cost || 0), 0)
    const totalActCost = filteredReports.reduce((s, r) => s + (r.actual_cost || 0), 0)
    const totalHours = filteredReports.reduce((s, r) => s + (r.labor_hours || 0), 0)
    
    // Spare parts count
    let totalParts = 0
    let totalPartsCost = 0
    filteredReports.forEach(r => {
      if (r.spare_parts && Array.isArray(r.spare_parts)) {
        totalParts += (r.spare_parts as any[]).length
        ;(r.spare_parts as any[]).forEach((p: any) => {
          totalPartsCost += (p.cost || 0) * (p.quantity || 1)
        })
      }
    })

    // Top root causes
    const rootCauses: Record<string, number> = {}
    filteredReports.forEach(r => {
      if (r.root_cause) rootCauses[r.root_cause] = (rootCauses[r.root_cause] || 0) + 1
    })

    // External vendors
    const vendors: Record<string, number> = {}
    filteredReports.filter(r => r.external_vendor).forEach(r => {
      vendors[r.external_vendor!] = (vendors[r.external_vendor!] || 0) + 1
    })

    return {
      total: filteredReports.length,
      internal, external,
      totalEstCost, totalActCost, totalHours, totalParts, totalPartsCost,
      rootCauses: Object.entries(rootCauses).sort((a, b) => b[1] - a[1]).slice(0, 5),
      vendors: Object.entries(vendors).sort((a, b) => b[1] - a[1]),
    }
  }, [techReports, filteredIds])

  // Period comparison
  const periodComparison = useMemo(() => {
    const now = new Date()
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59)
    const thisMonth = tickets.filter(t => new Date(t.createdAt) >= thisMonthStart)
    const lastMonth = tickets.filter(t => { const d = new Date(t.createdAt); return d >= lastMonthStart && d <= lastMonthEnd })
    const thisResolved = thisMonth.filter(t => ["تم الحل", "مغلقة"].includes(t.status)).length
    const lastResolved = lastMonth.filter(t => ["تم الحل", "مغلقة"].includes(t.status)).length
    const change = lastMonth.length > 0 ? Math.round(((thisMonth.length - lastMonth.length) / lastMonth.length) * 100) : 0
    return { thisMonth: { total: thisMonth.length, resolved: thisResolved }, lastMonth: { total: lastMonth.length, resolved: lastResolved }, change }
  }, [tickets])

  // Trend data
  const trendData = useMemo(() => {
    const days: { date: string; created: number; resolved: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().slice(0, 10)
      const label = `${d.getDate()}/${d.getMonth() + 1}`
      days.push({
        date: label,
        created: filtered.filter(t => t.createdAt.slice(0, 10) === dateStr).length,
        resolved: filtered.filter(t => t.resolvedAt && t.resolvedAt.slice(0, 10) === dateStr).length,
      })
    }
    return days
  }, [filtered])

  const overdueTickets = useMemo(() =>
    filtered.filter(t => !["تم الحل", "مغلقة"].includes(t.status) && isSlaBreached(t))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  , [filtered])

  const recentResolved = useMemo(() =>
    filtered.filter(t => ["تم الحل", "مغلقة"].includes(t.status))
      .sort((a, b) => new Date(b.resolvedAt || b.updatedAt).getTime() - new Date(a.resolvedAt || a.updatedAt).getTime())
      .slice(0, 5)
  , [filtered])

  const catStats = useMemo(() => {
    const stats: Record<string, { total: number; open: number; resolved: number }> = {}
    filtered.forEach(t => {
      if (!stats[t.category]) stats[t.category] = { total: 0, open: 0, resolved: 0 }
      stats[t.category].total++
      if (["تم الحل", "مغلقة"].includes(t.status)) stats[t.category].resolved++
      else stats[t.category].open++
    })
    return Object.entries(stats).sort((a, b) => b[1].total - a[1].total)
  }, [filtered])

  const deptStats = useMemo(() => {
    const stats: Record<string, number> = {}
    filtered.forEach(t => { if (t.department) stats[t.department] = (stats[t.department] || 0) + 1 })
    return Object.entries(stats).sort((a, b) => b[1] - a[1])
  }, [filtered])

  const techStats = useMemo(() => {
    const stats: Record<string, { total: number; resolved: number; avgHours: number }> = {}
    filtered.forEach(t => {
      const a = t.assignee || "غير معين"
      if (!stats[a]) stats[a] = { total: 0, resolved: 0, avgHours: 0 }
      stats[a].total++
      if (["تم الحل", "مغلقة"].includes(t.status)) {
        stats[a].resolved++
        const h = getTicketResolutionHours(t)
        if (h !== null) stats[a].avgHours += h
      }
    })
    Object.values(stats).forEach(s => { if (s.resolved > 0) s.avgHours = Math.round(s.avgHours / s.resolved * 10) / 10 })
    return Object.entries(stats).sort((a, b) => b[1].total - a[1].total)
  }, [filtered])

  const priorityChartData = useMemo(() =>
    priorities.map(p => ({ name: p, count: filtered.filter(t => t.priority === p).length })).filter(d => d.count > 0)
  , [filtered])

  const statusChartData = useMemo(() => {
    const statuses = ["جديدة", "مفتوحة", "قيد التنفيذ", "بانتظار الرد", "تم الحل", "مغلقة"]
    return statuses.map(s => ({ name: s, count: filtered.filter(t => t.status === s).length })).filter(d => d.count > 0)
  }, [filtered])

  // Service quality radar chart data
  const qualityRadarData = useMemo(() => {
    if (satisfactionData.count === 0) return []
    return [
      { subject: "الجودة", value: satisfactionData.quality, fullMark: 5 },
      { subject: "السرعة", value: satisfactionData.time, fullMark: 5 },
      { subject: "التعاون", value: satisfactionData.cooperation, fullMark: 5 },
      { subject: "التقييم العام", value: satisfactionData.avg, fullMark: 5 },
    ]
  }, [satisfactionData])

  // AI Report
  const handleAIReport = async (type: string) => {
    setAiLoading(true)
    setShowAiSheet(true)
    setAiResult("")
    try {
      const summary = filtered.map(t =>
        `${t.ticketNumber}: ${t.title} | الحالة: ${t.status} | الأولوية: ${t.priority} | التصنيف: ${t.category} | القسم: ${t.department || '-'} | الفني: ${t.assignee || '-'} | تاريخ الإنشاء: ${t.createdAt} | تاريخ الحل: ${t.resolvedAt || '-'} | وقت الحل: ${getTicketResolutionHours(t) || '-'}h | وقت الاستجابة: ${getTicketResponseHours(t) || '-'}h | SLA مخالف: ${isSlaBreached(t) ? 'نعم' : 'لا'}`
      ).join("\n")

      const techReportContext = techReportStats ? `\nتقارير الفنيين: ${techReportStats.total} تقرير | حل داخلي: ${techReportStats.internal} | حل خارجي: ${techReportStats.external} | التكلفة التقديرية: ${techReportStats.totalEstCost} ر.س | التكلفة الفعلية: ${techReportStats.totalActCost} ر.س | قطع الغيار: ${techReportStats.totalParts} | ساعات العمل: ${techReportStats.totalHours}h` : ""
      const ratingContext = satisfactionData.count > 0 ? `\nتقييمات الخدمة: ${satisfactionData.count} تقييم | الجودة: ${satisfactionData.quality}/5 | السرعة: ${satisfactionData.time}/5 | التعاون: ${satisfactionData.cooperation}/5 | المعدل العام: ${satisfactionData.avg}/5` : ""

      const kpis = `إجمالي التذاكر: ${totalTickets} | مفتوحة: ${openTickets} | محلولة: ${resolvedTickets} | معدل الحل: ${resolutionRate}% | التزام SLA: ${slaCompliance}% | متوسط وقت الحل: ${avgResolutionHours}h | مخالفات SLA: ${breachedCount}${techReportContext}${ratingContext}`

      const prompts: Record<string, string> = {
        executive: `أنشئ ملخصاً تنفيذياً شاملاً لأداء الدعم الفني يتضمن: 1) نظرة عامة 2) أبرز المؤشرات 3) تحليل جودة الخدمة (جودة/وقت/تعاون) 4) تحليل التقارير الفنية (داخلي/خارجي/تكاليف) 5) نقاط القوة والضعف 6) التوصيات. استخدم الجداول.\n\nمؤشرات الأداء: ${kpis}\n\nمقارنة: هذا الشهر ${periodComparison.thisMonth.total}، الشهر الماضي ${periodComparison.lastMonth.total} (${periodComparison.change > 0 ? '+' : ''}${periodComparison.change}%)`,
        sla: `حلل التزام SLA بالتفصيل وقدم: 1) نسب الالتزام لكل أولوية 2) التذاكر المخالفة 3) أنماط التأخير 4) توصيات لتحسين الالتزام وفق معايير ITIL v4.\n\nمؤشرات: ${kpis}`,
        workload: `حلل عبء عمل الفريق التقني: 1) توزيع التذاكر 2) معدل إنجاز كل فني 3) ساعات العمل والتكاليف 4) توصيات لإعادة التوزيع.\n\nمؤشرات: ${kpis}`,
        predictive: `قدم تحليلاً تنبؤياً: 1) الأنماط المتكررة 2) التوقعات المستقبلية 3) الأسباب الجذرية الأكثر شيوعاً 4) إجراءات وقائية.\n\nمؤشرات: ${kpis}`,
        quality: `حلل جودة الخدمة بالتفصيل: 1) تحليل تقييمات الجودة والسرعة والتعاون 2) مقارنة أداء الفنيين 3) نسبة الحلول الداخلية vs الخارجية 4) تحليل التكاليف وقطع الغيار 5) توصيات لتحسين الجودة.\n\nمؤشرات: ${kpis}`,
      }

      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: { prompt: prompts[type] || prompts.executive, context: summary, type: "report" }
      })
      if (error) throw error
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch {
      toast.error("فشل في إنشاء التقرير")
      setAiResult("")
      setShowAiSheet(false)
    } finally {
      setAiLoading(false)
    }
  }

  // Export CSV
  const handleExportCSV = () => {
    if (filtered.length === 0) return toast.error("لا توجد بيانات للتصدير")
    const headers = ["رقم التذكرة", "العنوان", "الحالة", "الأولوية", "التصنيف", "القسم", "الفني", "تاريخ الإنشاء", "تاريخ الحل", "وقت الحل (ساعة)", "مخالفة SLA"]
    const rows = filtered.map(t => [
      t.ticketNumber, `"${t.title}"`, t.status, t.priority, t.category,
      t.department || "", t.assignee || "", t.createdAt, t.resolvedAt || "",
      getTicketResolutionHours(t) || "", isSlaBreached(t) ? "نعم" : "لا"
    ])
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `تقرير_الدعم_الفني_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير التقرير")
  }

  // Print
  const handlePrint = () => {
    const win = window.open("", "_blank")
    if (!win) return
    win.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>تقرير الدعم الفني</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;font-size:12px;color:#333}
    h1{font-size:18px;color:#2d5016;border-bottom:3px solid #82a532;padding-bottom:8px}
    h2{font-size:14px;color:#444;margin-top:20px;border-right:3px solid #82a532;padding-right:8px}
    .stats{display:flex;gap:16px;margin:16px 0;flex-wrap:wrap}.stat{padding:10px 18px;background:#f0f4e8;border-radius:8px;text-align:center;min-width:100px}
    .stat-val{font-size:20px;font-weight:bold;color:#2d5016}.stat-lbl{font-size:10px;color:#666;margin-top:2px}
    table{width:100%;border-collapse:collapse;margin-top:12px;font-size:11px}
    th{background:#f0f4e8;border:1px solid #d4ddc4;padding:6px 10px;text-align:right;color:#2d5016}
    td{border:1px solid #e0e0e0;padding:6px 10px;text-align:right}
    tr:nth-child(even) td{background:#fafafa}
    .badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:bold}
    .breached{color:#dc2626;background:#fee2e2}.ok{color:#16a34a;background:#dcfce7}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📊 تقرير الدعم الفني الشامل</h1>
    <p>تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")} | الفترة: ${filterDateFrom || 'الكل'} - ${filterDateTo || 'الكل'}</p>
    <div class="stats">
      <div class="stat"><div class="stat-val">${totalTickets}</div><div class="stat-lbl">إجمالي التذاكر</div></div>
      <div class="stat"><div class="stat-val">${resolutionRate}%</div><div class="stat-lbl">معدل الحل</div></div>
      <div class="stat"><div class="stat-val">${slaCompliance}%</div><div class="stat-lbl">التزام SLA</div></div>
      <div class="stat"><div class="stat-val">${avgResolutionHours}h</div><div class="stat-lbl">متوسط وقت الحل</div></div>
      <div class="stat"><div class="stat-val">${satisfactionData.avg}/5</div><div class="stat-lbl">رضا العملاء</div></div>
      <div class="stat"><div class="stat-val">${breachedCount}</div><div class="stat-lbl">مخالفات SLA</div></div>
    </div>
    ${satisfactionData.count > 0 ? `<h2>تقييم جودة الخدمة</h2><div class="stats"><div class="stat"><div class="stat-val">${satisfactionData.quality}/5</div><div class="stat-lbl">الجودة</div></div><div class="stat"><div class="stat-val">${satisfactionData.time}/5</div><div class="stat-lbl">السرعة</div></div><div class="stat"><div class="stat-val">${satisfactionData.cooperation}/5</div><div class="stat-lbl">التعاون</div></div></div>` : ''}
    ${techReportStats ? `<h2>التقارير الفنية</h2><div class="stats"><div class="stat"><div class="stat-val">${techReportStats.internal}</div><div class="stat-lbl">حل داخلي</div></div><div class="stat"><div class="stat-val">${techReportStats.external}</div><div class="stat-lbl">حل خارجي</div></div><div class="stat"><div class="stat-val">${techReportStats.totalEstCost.toLocaleString()}</div><div class="stat-lbl">تكلفة تقديرية (ر.س)</div></div><div class="stat"><div class="stat-val">${techReportStats.totalParts}</div><div class="stat-lbl">قطع غيار</div></div></div>` : ''}
    <h2>جميع التذاكر</h2>
    <table><thead><tr><th>رقم</th><th>العنوان</th><th>الحالة</th><th>الأولوية</th><th>التصنيف</th><th>القسم</th><th>الفني</th><th>وقت الحل</th><th>SLA</th></tr></thead>
    <tbody>${filtered.map(t => `<tr><td>${t.ticketNumber}</td><td>${t.title}</td><td>${t.status}</td><td>${t.priority}</td><td>${t.category}</td><td>${t.department || '-'}</td><td>${t.assignee || '-'}</td><td>${getTicketResolutionHours(t) || '-'}h</td><td><span class="badge ${isSlaBreached(t) ? 'breached' : 'ok'}">${isSlaBreached(t) ? 'مخالف' : 'ملتزم'}</span></td></tr>`).join("")}</tbody></table>
    </body></html>`)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }

  const resetFilters = () => {
    setFilterPriority("all"); setFilterCategory("all"); setFilterDepartment("all"); setFilterDateFrom(""); setFilterDateTo("")
  }

  const hasFilters = filterPriority !== "all" || filterCategory !== "all" || filterDepartment !== "all" || filterDateFrom || filterDateTo

  if (isLoading) {
    return (
      <Layout title="تقارير الدعم الفني">
        <div className="p-6 space-y-4" dir="rtl">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-32" />)}</div>
          <div className="grid grid-cols-2 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-64" />)}</div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="تقارير الدعم الفني">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><BarChart3 className="h-6 w-6 text-info" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">تقارير الدعم الفني</h1>
              <p className="text-sm text-muted-foreground">تحليلات الأداء ومؤشرات الجودة</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate("/it/tickets")}>
              <ExternalLink className="h-4 w-4" /> التذاكر
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={handleExportCSV}>
              <Download className="h-4 w-4" /> تصدير CSV
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={handlePrint}>
              <Printer className="h-4 w-4" /> طباعة
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAIReport("executive")}>
              <Brain className="h-4 w-4 text-warning" /> ملخص تنفيذي
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAIReport("sla")}>
              <Shield className="h-4 w-4 text-info" /> تحليل SLA
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAIReport("workload")}>
              <Users className="h-4 w-4 text-success" /> عبء العمل
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAIReport("predictive")}>
              <TrendingUp className="h-4 w-4 text-destructive" /> تنبؤي
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAIReport("quality")}>
              <Gauge className="h-4 w-4 text-primary" /> جودة الخدمة
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-bold text-foreground">الفلاتر</span>
              {hasFilters && (
                <Button variant="ghost" size="sm" className="text-xs gap-1 mr-auto" onClick={resetFilters}>
                  <RefreshCw className="h-3 w-3" /> إعادة تعيين
                </Button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <Label className="text-xs font-bold text-foreground mb-1">الأولوية</Label>
                <Select value={filterPriority} onValueChange={setFilterPriority}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    {priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-bold text-foreground mb-1">التصنيف</Label>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    {categoryList.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-bold text-foreground mb-1">القسم</Label>
                <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-bold text-foreground mb-1">من تاريخ</Label>
                <Input type="date" className="h-9 text-xs" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} />
              </div>
              <div>
                <Label className="text-xs font-bold text-foreground mb-1">إلى تاريخ</Label>
                <Input type="date" className="h-9 text-xs" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPIs Row 1 */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard title="إجمالي التذاكر" value={totalTickets} icon={TicketCheck} variant="blue"
            subStats={[{ label: "مفتوحة", value: openTickets }, { label: "محلولة", value: resolvedTickets }]} />
          <StatCard title="معدل الحل" value={`${resolutionRate}%`} icon={CheckCircle2} variant="green"
            subtitle="نسبة التذاكر المحلولة" />
          <StatCard title="التزام SLA" value={`${slaCompliance}%`} icon={Shield} variant="info"
            subStats={[{ label: "مخالفة", value: breachedCount }]} />
          <StatCard title="متوسط وقت الحل" value={avgResolutionHours} unit="ساعة" icon={Timer} variant="warning" />
        </div>

        {/* KPIs Row 2 - Enhanced with real data */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <StatCard title="رضا العملاء" value={satisfactionData.count > 0 ? `${satisfactionData.avg}/5` : "-"} icon={Star} variant="amber"
            subStats={satisfactionData.count > 0 ? [
              { label: "جودة", value: `${satisfactionData.quality}` },
              { label: "سرعة", value: `${satisfactionData.time}` },
              { label: "تعاون", value: `${satisfactionData.cooperation}` },
            ] : [{ label: "تقييم", value: 0 }]} />
          <StatCard title="تذاكر متأخرة" value={overdueTickets.length} icon={AlertTriangle} variant="rose"
            subtitle="تجاوزت SLA" />
          <StatCard title="هذا الشهر" value={periodComparison.thisMonth.total} icon={TrendingUp}
            variant={periodComparison.change <= 0 ? "emerald" : "peach"}
            subStats={[{ label: periodComparison.change > 0 ? "زيادة" : "انخفاض", value: `${Math.abs(periodComparison.change)}%` }]} />
          <StatCard title="الشهر الماضي" value={periodComparison.lastMonth.total} icon={Clock} variant="cyan"
            subStats={[{ label: "محلولة", value: periodComparison.lastMonth.resolved }]} />
        </div>

        {/* Technician Reports Stats */}
        {techReportStats && techReportStats.total > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            <StatCard title="تقارير فنية" value={techReportStats.total} icon={Wrench} variant="violet"
              subStats={[{ label: "داخلي", value: techReportStats.internal }, { label: "خارجي", value: techReportStats.external }]} />
            <StatCard title="التكلفة التقديرية" value={techReportStats.totalEstCost.toLocaleString()} unit="ر.س" icon={DollarSign} variant="amber" />
            <StatCard title="التكلفة الفعلية" value={techReportStats.totalActCost.toLocaleString()} unit="ر.س" icon={DollarSign} variant="emerald" />
            <StatCard title="قطع الغيار" value={techReportStats.totalParts} icon={Package} variant="sky"
              subStats={[{ label: "تكلفة", value: `${techReportStats.totalPartsCost.toLocaleString()} ر.س` }]} />
            <StatCard title="ساعات العمل" value={techReportStats.totalHours} unit="ساعة" icon={Timer} variant="teal" />
            <StatCard title="موردون خارجيون" value={techReportStats.vendors.length} icon={Building2} variant="cyan" />
          </div>
        )}

        {/* Trend Chart */}
        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> حركة التذاكر - آخر 14 يوم
            </CardTitle>
          </CardHeader>
          <CardContent>
            {trendData.some(d => d.created > 0 || d.resolved > 0) ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="created" name="إنشاء" stroke="hsl(var(--warning))" fill="hsl(var(--warning))" fillOpacity={0.15} strokeWidth={2} />
                  <Area type="monotone" dataKey="resolved" name="حل" stroke="hsl(var(--success))" fill="hsl(var(--success))" fillOpacity={0.15} strokeWidth={2} />
                  <Legend />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-10">لا توجد بيانات في آخر 14 يوم</p>
            )}
          </CardContent>
        </Card>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Zap className="h-4 w-4 text-warning" /> توزيع حسب الأولوية
              </CardTitle>
            </CardHeader>
            <CardContent>
              {priorityChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={priorityChartData} cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                      dataKey="count" nameKey="name" paddingAngle={3}>
                      {priorityChartData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => [`${v} تذكرة`, ""]} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-sm text-muted-foreground py-10">لا توجد بيانات</p>}
            </CardContent>
          </Card>

          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="h-4 w-4 text-info" /> توزيع حسب الحالة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {statusChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={statusChartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: number) => [`${v} تذكرة`, ""]} />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-center text-sm text-muted-foreground py-10">لا توجد بيانات</p>}
            </CardContent>
          </Card>

          {/* Quality Radar */}
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <ThumbsUp className="h-4 w-4 text-success" /> مؤشر جودة الخدمة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {qualityRadarData.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <RadarChart data={qualityRadarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 5]} tick={{ fontSize: 9 }} />
                    <Radar name="التقييم" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.25} strokeWidth={2} />
                    <Tooltip formatter={(v: number) => [`${v}/5`, ""]} />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-10">
                  <Star className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">لا توجد تقييمات بعد</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Fix type breakdown + Customer Satisfaction */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Internal vs External Fix */}
          {techReportStats && techReportStats.total > 0 && (
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><Wrench className="h-4 w-4 text-violet-500" /> نوع الحل (داخلي / خارجي)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-foreground">حل داخلي</span>
                        <span className="text-xs font-bold text-success">{techReportStats.internal} ({techReportStats.total > 0 ? Math.round((techReportStats.internal / techReportStats.total) * 100) : 0}%)</span>
                      </div>
                      <Progress value={techReportStats.total > 0 ? (techReportStats.internal / techReportStats.total) * 100 : 0} className="h-2.5" />
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-foreground">حل خارجي</span>
                        <span className="text-xs font-bold text-warning">{techReportStats.external} ({techReportStats.total > 0 ? Math.round((techReportStats.external / techReportStats.total) * 100) : 0}%)</span>
                      </div>
                      <Progress value={techReportStats.total > 0 ? (techReportStats.external / techReportStats.total) * 100 : 0} className="h-2.5" />
                    </div>
                  </div>

                  {/* Vendors list */}
                  {techReportStats.vendors.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <p className="text-xs font-bold text-foreground mb-2 flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> الموردون الخارجيون</p>
                      <div className="space-y-1.5">
                        {techReportStats.vendors.map(([name, count]) => (
                          <div key={name} className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">{name}</span>
                            <Badge variant="secondary" className="text-[10px]">{count} تذكرة</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Cost summary */}
                  <div className="mt-3 pt-3 border-t border-border/50 grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-muted/30 p-3 text-center">
                      <p className="text-lg font-bold text-foreground">{techReportStats.totalEstCost.toLocaleString()}</p>
                      <p className="text-[10px] text-muted-foreground">التكلفة التقديرية (ر.س)</p>
                    </div>
                    <div className="rounded-lg bg-muted/30 p-3 text-center">
                      <p className="text-lg font-bold text-foreground">{techReportStats.totalActCost.toLocaleString()}</p>
                      <p className="text-[10px] text-muted-foreground">التكلفة الفعلية (ر.س)</p>
                    </div>
                  </div>

                  {/* Root causes */}
                  {techReportStats.rootCauses.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      <p className="text-xs font-bold text-foreground mb-2">الأسباب الجذرية الأكثر شيوعاً</p>
                      <div className="space-y-1.5">
                        {techReportStats.rootCauses.map(([cause, count]) => (
                          <div key={cause} className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground truncate max-w-[200px]">{cause}</span>
                            <Badge variant="outline" className="text-[10px]">{count}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Customer Satisfaction Detailed */}
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Star className="h-4 w-4 text-warning" /> تقييم رضا العملاء</CardTitle>
            </CardHeader>
            <CardContent>
              {satisfactionData.count > 0 ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-6 flex-wrap">
                    <div className="text-center">
                      <p className="text-3xl font-bold text-warning">{satisfactionData.avg}</p>
                      <div className="flex gap-0.5 justify-center mt-1">{[1,2,3,4,5].map(s => <span key={s} className={cn("text-sm", s <= satisfactionData.avg ? "text-warning" : "text-muted")}>★</span>)}</div>
                      <p className="text-[10px] text-muted-foreground mt-1">{satisfactionData.count} تقييم</p>
                    </div>
                    <div className="flex-1 space-y-1.5">
                      {[5,4,3,2,1].map(stars => {
                        const count = satisfactionData.distribution.find(d => d.stars === stars)?.count || 0
                        const pct = satisfactionData.count > 0 ? Math.round((count / satisfactionData.count) * 100) : 0
                        return (
                          <div key={stars} className="flex items-center gap-2">
                            <span className="text-xs w-6 text-left">{stars}★</span>
                            <Progress value={pct} className="h-2 flex-1" />
                            <span className="text-[10px] text-muted-foreground w-12">{count} ({pct}%)</span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Detailed quality breakdown */}
                  <div className="pt-3 border-t border-border/50 grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-success/5 border border-success/20 p-3 text-center">
                      <p className="text-lg font-bold text-success">{satisfactionData.quality}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">الجودة</p>
                      <div className="flex gap-0.5 justify-center mt-1">{[1,2,3,4,5].map(s => <span key={s} className={cn("text-[10px]", s <= satisfactionData.quality ? "text-success" : "text-muted/30")}>★</span>)}</div>
                    </div>
                    <div className="rounded-lg bg-info/5 border border-info/20 p-3 text-center">
                      <p className="text-lg font-bold text-info">{satisfactionData.time}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">السرعة</p>
                      <div className="flex gap-0.5 justify-center mt-1">{[1,2,3,4,5].map(s => <span key={s} className={cn("text-[10px]", s <= satisfactionData.time ? "text-info" : "text-muted/30")}>★</span>)}</div>
                    </div>
                    <div className="rounded-lg bg-warning/5 border border-warning/20 p-3 text-center">
                      <p className="text-lg font-bold text-warning">{satisfactionData.cooperation}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">التعاون</p>
                      <div className="flex gap-0.5 justify-center mt-1">{[1,2,3,4,5].map(s => <span key={s} className={cn("text-[10px]", s <= satisfactionData.cooperation ? "text-warning" : "text-muted/30")}>★</span>)}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Star className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                  <p className="text-sm text-muted-foreground">لا توجد تقييمات بعد</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Detail Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* By Category */}
          <Card className="border-border/50">
            <CardHeader className="pb-2"><CardTitle className="text-sm">التذاكر حسب التصنيف</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {catStats.length > 0 ? catStats.map(([cat, s]) => {
                const Icon = catIcons[cat] || Tag
                const pct = totalTickets > 0 ? Math.round((s.total / totalTickets) * 100) : 0
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><Icon className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-xs font-medium">{cat}</span></div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-success">{s.resolved} محلولة</span>
                        <span className="text-[10px] text-warning">{s.open} مفتوحة</span>
                        <Badge variant="secondary" className="text-[10px]">{s.total}</Badge>
                        <span className="text-[10px] text-muted-foreground">{pct}%</span>
                      </div>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                )
              }) : <p className="text-sm text-muted-foreground text-center py-4">لا توجد بيانات</p>}
            </CardContent>
          </Card>

          {/* By Department */}
          <Card className="border-border/50">
            <CardHeader className="pb-2"><CardTitle className="text-sm">التذاكر حسب القسم</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {deptStats.length > 0 ? deptStats.map(([dept, count]) => {
                const pct = totalTickets > 0 ? Math.round((count / totalTickets) * 100) : 0
                return (
                  <div key={dept} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">{dept}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px]">{count}</Badge>
                        <span className="text-[10px] text-muted-foreground">{pct}%</span>
                      </div>
                    </div>
                    <Progress value={pct} className="h-1.5" />
                  </div>
                )
              }) : <p className="text-sm text-muted-foreground text-center py-4">لا توجد بيانات</p>}
            </CardContent>
          </Card>

          {/* SLA by Priority */}
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4 text-info" /> أداء SLA حسب الأولوية</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {priorities.map(p => {
                const sla = slaByPriority[p]
                const pTickets = filtered.filter(t => t.priority === p)
                const breached = pTickets.filter(t => isSlaBreached(t)).length
                const compliance = pTickets.length > 0 ? Math.round(((pTickets.length - breached) / pTickets.length) * 100) : 100
                const resolvedP = pTickets.filter(t => getTicketResolutionHours(t) !== null)
                const avgH = resolvedP.length > 0 ? Math.round(resolvedP.reduce((s, t) => s + (getTicketResolutionHours(t) || 0), 0) / resolvedP.length * 10) / 10 : 0
                return (
                  <div key={p} className="flex items-center gap-3">
                    <Badge className={cn("text-[10px] w-14 justify-center", priorityColors[p])}>{p}</Badge>
                    <div className="flex-1"><Progress value={compliance} className="h-2" /></div>
                    <span className="text-xs font-medium w-10 text-left">{compliance}%</span>
                    <span className="text-[10px] text-muted-foreground">({pTickets.length})</span>
                    {avgH > 0 && <span className="text-[10px] text-muted-foreground">{avgH}h متوسط</span>}
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Technician Performance */}
          <Card className="border-border/50">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-info" /> أداء الفنيين</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {techStats.length > 0 ? techStats.map(([name, s]) => {
                const resolveRate = s.total > 0 ? Math.round((s.resolved / s.total) * 100) : 0
                return (
                  <div key={name} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center text-[9px] font-bold text-primary">{name.charAt(0)}</div>
                        <span className="text-xs font-medium">{name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-muted-foreground">{s.resolved}/{s.total} محلولة</span>
                        {s.avgHours > 0 && <span className="text-[10px] text-muted-foreground">{s.avgHours}h</span>}
                        <Badge variant={resolveRate >= 50 ? "default" : "secondary"} className="text-[10px]">{resolveRate}%</Badge>
                      </div>
                    </div>
                    <Progress value={resolveRate} className="h-1.5" />
                  </div>
                )
              }) : <p className="text-sm text-muted-foreground text-center py-4">لا توجد بيانات</p>}
            </CardContent>
          </Card>
        </div>

        {/* Tables: Overdue + Recent */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="border-destructive/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-4 w-4" /> تذاكر متأخرة ({overdueTickets.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {overdueTickets.length > 0 ? (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right text-xs">رقم التذكرة</TableHead>
                        <TableHead className="text-right text-xs">العنوان</TableHead>
                        <TableHead className="text-right text-xs">الأولوية</TableHead>
                        <TableHead className="text-right text-xs">الفني</TableHead>
                        <TableHead className="text-right text-xs">التأخير</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {overdueTickets.slice(0, 5).map(t => {
                        const sla = slaByPriority[t.priority]
                        const hoursOpen = Math.round((Date.now() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60))
                        const overBy = sla ? hoursOpen - sla.resolution : hoursOpen
                        return (
                          <TableRow key={t.id}>
                            <TableCell className="text-xs font-mono">{t.ticketNumber}</TableCell>
                            <TableCell className="text-xs max-w-[180px] truncate">{t.title}</TableCell>
                            <TableCell><Badge className={cn("text-[10px]", priorityColors[t.priority])}>{t.priority}</Badge></TableCell>
                            <TableCell className="text-xs">{t.assignee || "-"}</TableCell>
                            <TableCell className="text-xs text-destructive font-bold">+{overBy}h</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : <p className="text-sm text-success text-center py-6">✅ لا توجد تذاكر متأخرة</p>}
            </CardContent>
          </Card>

          <Card className="border-success/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2 text-success">
                <CheckCircle2 className="h-4 w-4" /> آخر التذاكر المحلولة
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentResolved.length > 0 ? (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right text-xs">رقم التذكرة</TableHead>
                        <TableHead className="text-right text-xs">العنوان</TableHead>
                        <TableHead className="text-right text-xs">الفني</TableHead>
                        <TableHead className="text-right text-xs">وقت الحل</TableHead>
                        <TableHead className="text-right text-xs">SLA</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recentResolved.map(t => {
                        const h = getTicketResolutionHours(t)
                        const breached = isSlaBreached(t)
                        return (
                          <TableRow key={t.id}>
                            <TableCell className="text-xs font-mono">{t.ticketNumber}</TableCell>
                            <TableCell className="text-xs max-w-[180px] truncate">{t.title}</TableCell>
                            <TableCell className="text-xs">{t.assignee || "-"}</TableCell>
                            <TableCell className="text-xs">{h !== null ? `${h}h` : "-"}</TableCell>
                            <TableCell>
                              <Badge className={cn("text-[10px]", breached ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success")}>
                                {breached ? "مخالف" : "ملتزم"}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              ) : <p className="text-sm text-muted-foreground text-center py-6">لا توجد تذاكر محلولة</p>}
            </CardContent>
          </Card>
        </div>

        {/* AI Result Sheet */}
        <AIResultSheet
          open={showAiSheet}
          onOpenChange={setShowAiSheet}
          title="تحليل ذكي - الدعم الفني"
          subtitle="تقرير تحليلي مدعوم بالذكاء الاصطناعي"
          result={aiResult}
          loading={aiLoading}
          loadingContext="جاري تحليل بيانات الدعم الفني..."
        />
      </div>
    </Layout>
  )
}
