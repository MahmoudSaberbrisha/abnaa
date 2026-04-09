import { useState, useMemo, useCallback } from "react"
import { format, subDays, subWeeks, subMonths, isAfter, parseISO } from "date-fns"
import { ar } from "date-fns/locale"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Search, RefreshCw, Users, PlayCircle, CheckCircle, XCircle, LogIn, LogOut,
  Building, CheckCircle2, Clock, Loader2, FileDown, Eye, Printer, MessageCircle,
  UserCheck, AlertTriangle, ArrowRight, Timer, Sparkles, BarChart3, Shield,
  CalendarIcon, Filter, X, TrendingUp
} from "lucide-react"
import { useAllVisitors, useStartVisit, useCloseVisit, useUpdateVisitStatus, type VisitorFull } from "@/hooks/useVisitorManagement"
import { VisitorAIPanel } from "@/components/visitors/VisitorAIPanel"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"

const statusColor = (s: string) =>
  s === "داخل المبنى" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
  s === "غادر" ? "bg-muted text-muted-foreground" :
  s === "متوقع" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
  s === "مسجل" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
  s === "مجدولة" ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" :
  s === "تمت بنجاح" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
  s === "لم يحضر" ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" :
  "bg-muted text-muted-foreground"

const statusIcon = (s: string) =>
  s === "داخل المبنى" ? Building :
  s === "غادر" ? LogOut :
  s === "مسجل" ? UserCheck :
  s === "مجدولة" ? Clock :
  s === "لم يحضر" ? XCircle :
  s === "تمت بنجاح" ? CheckCircle :
  Clock

const visitStatuses = ["مسجل", "مجدولة", "داخل المبنى", "غادر", "لم يحضر", "مؤجلة", "تمت بنجاح"]
const resultOptions = ["تبرع", "شراكة", "طلب معلومات", "متابعة لاحقاً", "زيارة إعلامية", "زيارة تعريفية فقط"]
const interestLevels = ["منخفض", "متوسط", "عالي"]

const tourSteps = [
  { id: "intro", label: "التعريف بالجمعية", icon: Building, duration: "10 دقائق" },
  { id: "programs", label: "عرض البرامج والمشاريع", icon: BarChart3, duration: "15 دقيقة" },
  { id: "facilities", label: "جولة في المرافق", icon: Building, duration: "20 دقيقة" },
  { id: "projects", label: "عرض المشاريع الميدانية", icon: CheckCircle2, duration: "15 دقيقة" },
  { id: "exhibition", label: "المعرض التعريفي", icon: Sparkles, duration: "10 دقائق" },
  { id: "discussion", label: "حوار مفتوح وأسئلة", icon: MessageCircle, duration: "10 دقائق" },
]

function calcDuration(arrival: string | null | undefined): string {
  if (!arrival) return "-"
  try {
    const [h, m] = arrival.split(":").map(Number)
    const now = new Date()
    const arrDate = new Date()
    arrDate.setHours(h, m, 0, 0)
    const diff = Math.floor((now.getTime() - arrDate.getTime()) / 60000)
    if (diff < 0) return "-"
    if (diff < 60) return `${diff} دقيقة`
    return `${Math.floor(diff / 60)} ساعة ${diff % 60} دقيقة`
  } catch { return "-" }
}

function printBadge(v: VisitorFull) {
  const w = window.open("", "_blank", "width=400,height=600")
  if (!w) return
  w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="UTF-8">
    <title>بطاقة زائر</title>
    <style>
      body { font-family: 'Segoe UI', Tahoma, sans-serif; margin: 0; padding: 20px; background: #fff; }
      .badge { border: 3px solid #1a7a4c; border-radius: 16px; padding: 24px; max-width: 320px; margin: 0 auto; text-align: center; }
      .badge-header { background: linear-gradient(135deg, #1a7a4c, #22c55e); color: white; padding: 16px; border-radius: 12px; margin-bottom: 16px; }
      .badge-header h2 { margin: 0; font-size: 18px; }
      .badge-header p { margin: 4px 0 0; font-size: 12px; opacity: 0.9; }
      .visitor-name { font-size: 24px; font-weight: bold; color: #1a1a1a; margin: 12px 0 6px; }
      .visitor-org { font-size: 14px; color: #666; margin-bottom: 16px; }
      .badge-info { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; text-align: right; font-size: 12px; }
      .badge-info .label { color: #999; } .badge-info .value { color: #333; font-weight: 600; }
      .badge-number { font-size: 28px; font-weight: bold; color: #1a7a4c; margin: 16px 0 8px; letter-spacing: 2px; }
      .vip { background: #fef3c7; border: 2px solid #f59e0b; padding: 4px 12px; border-radius: 20px; display: inline-block; color: #92400e; font-weight: bold; font-size: 12px; margin-bottom: 8px; }
      .qr-placeholder { margin: 12px auto; width: 80px; height: 80px; border: 2px dashed #ccc; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #999; font-size: 10px; }
      @media print { body { padding: 0; } .badge { border-width: 2px; } }
    </style>
  </head><body>
    <div class="badge">
      <div class="badge-header">
        <h2>جمعية أبناء الخيرية</h2>
        <p>بطاقة زائر - Visitor Badge</p>
      </div>
      ${v.is_vip ? '<div class="vip">⭐ VIP</div>' : ''}
      <div class="visitor-name">${v.name}</div>
      <div class="visitor-org">${v.organization || ""}</div>
      <div class="badge-number">${v.badge_number || v.visitor_number}</div>
      <div class="badge-info">
        <div><span class="label">الغرض</span></div><div><span class="value">${v.purpose}</span></div>
        <div><span class="label">المضيف</span></div><div><span class="value">${v.host_name}</span></div>
        <div><span class="label">التاريخ</span></div><div><span class="value">${v.visit_date}</span></div>
        <div><span class="label">الدخول</span></div><div><span class="value">${v.arrival_time || "-"}</span></div>
      </div>
      <div class="qr-placeholder">QR Code</div>
    </div>
    <script>window.onload=()=>window.print()</script>
  </body></html>`)
  w.document.close()
}

function sendWhatsApp(v: VisitorFull) {
  const phone = v.phone?.replace(/\D/g, "") || ""
  if (!phone) { toast.error("لا يوجد رقم هاتف مسجل للزائر"); return }
  const msg = encodeURIComponent(
    `السلام عليكم ${v.name}،\nشكراً لزيارتكم جمعية أبناء الخيرية.\nرقم الزيارة: ${v.visit_number}\nالتاريخ: ${v.visit_date}\nنتمنى أن تكون الزيارة قد نالت رضاكم.\nمع أطيب التحيات 🌿`
  )
  window.open(`whatsapp://send?phone=${phone}&text=${msg}`, "_self")
}

function markNoShow(v: VisitorFull, updateStatus: any) {
  updateStatus.mutate({ id: v.id, status: "لم يحضر" })
}

export default function VisitorTracking() {
  const { data: visitors, isLoading, refetch } = useAllVisitors()
  const startVisit = useStartVisit()
  const closeVisit = useCloseVisit()
  const updateStatus = useUpdateVisitStatus()

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [activeTab, setActiveTab] = useState("all")
  const [dateFilter, setDateFilter] = useState("all") // all | today | week | month | custom
  const [customDate, setCustomDate] = useState<Date | undefined>(undefined)
  const [hostFilter, setHostFilter] = useState("all")
  const [serviceFilter, setServiceFilter] = useState("all")
  const [followUpFilter, setFollowUpFilter] = useState("all")
  const [showFilters, setShowFilters] = useState(false)

  // Execution sheet
  const [execVisitor, setExecVisitor] = useState<VisitorFull | null>(null)
  const [escortEmployee, setEscortEmployee] = useState("")
  const [completedSteps, setCompletedSteps] = useState<string[]>([])
  const [skippedSteps, setSkippedSteps] = useState<string[]>([])

  // Closure sheet
  const [closeVisitor, setCloseVisitor] = useState<VisitorFull | null>(null)
  const [closureForm, setClosureForm] = useState({
    visit_result: "", interest_level: "متوسط",
    wants_donation: false, wants_partnership: false, wants_volunteer: false,
    closure_notes: "",
  })

  // Detail sheet
  const [detailVisitor, setDetailVisitor] = useState<VisitorFull | null>(null)

  // Derived unique values for filter dropdowns
  const uniqueHosts = useMemo(() => {
    const hosts = [...new Set((visitors || []).map(v => v.host_name).filter(Boolean))]
    return hosts.sort()
  }, [visitors])

  const uniqueResults = useMemo(() => {
    const results = [...new Set((visitors || []).map(v => v.visit_result).filter(Boolean) as string[])]
    return results.sort()
  }, [visitors])

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (statusFilter !== "all") count++
    if (typeFilter !== "all") count++
    if (dateFilter !== "all") count++
    if (hostFilter !== "all") count++
    if (serviceFilter !== "all") count++
    if (followUpFilter !== "all") count++
    return count
  }, [statusFilter, typeFilter, dateFilter, hostFilter, serviceFilter, followUpFilter])

  const clearAllFilters = useCallback(() => {
    setStatusFilter("all")
    setTypeFilter("all")
    setDateFilter("all")
    setCustomDate(undefined)
    setHostFilter("all")
    setServiceFilter("all")
    setFollowUpFilter("all")
    setSearch("")
  }, [])

  const filtered = useMemo(() => {
    let list = visitors || []
    // Tab filter
    if (activeTab === "active") list = list.filter(v => v.status === "داخل المبنى")
    else if (activeTab === "pending") list = list.filter(v => v.status === "مسجل" || v.status === "مجدولة")
    else if (activeTab === "completed") list = list.filter(v => v.status === "غادر" || v.status === "تمت بنجاح")

    return list.filter(v => {
      const matchSearch = !search || v.name.includes(search) || v.organization?.includes(search) || v.visitor_number.includes(search)
      const matchStatus = statusFilter === "all" || v.status === statusFilter
      const matchType = typeFilter === "all" || v.visitor_type === typeFilter
      
      // Date filter
      let matchDate = true
      if (dateFilter !== "all" && v.visit_date) {
        const visitDate = parseISO(v.visit_date)
        const today = new Date()
        if (dateFilter === "today") matchDate = v.visit_date === format(today, "yyyy-MM-dd")
        else if (dateFilter === "week") matchDate = isAfter(visitDate, subWeeks(today, 1))
        else if (dateFilter === "month") matchDate = isAfter(visitDate, subMonths(today, 1))
        else if (dateFilter === "custom" && customDate) matchDate = v.visit_date === format(customDate, "yyyy-MM-dd")
      }

      // Host filter
      const matchHost = hostFilter === "all" || v.host_name === hostFilter

      // Service/result filter
      const matchService = serviceFilter === "all" || v.visit_result === serviceFilter

      // Follow-up filter
      let matchFollowUp = true
      if (followUpFilter === "has_result") matchFollowUp = !!v.visit_result
      else if (followUpFilter === "no_result") matchFollowUp = !v.visit_result
      else if (followUpFilter === "donation") matchFollowUp = v.wants_donation === true
      else if (followUpFilter === "partnership") matchFollowUp = v.wants_partnership === true
      else if (followUpFilter === "volunteer") matchFollowUp = v.wants_volunteer === true

      return matchSearch && matchStatus && matchType && matchDate && matchHost && matchService && matchFollowUp
    })
  }, [visitors, search, statusFilter, typeFilter, activeTab, dateFilter, customDate, hostFilter, serviceFilter, followUpFilter])

  const stats = useMemo(() => {
    const all = visitors || []
    const today = new Date().toISOString().split("T")[0]
    const todayVisits = all.filter(v => v.visit_date === today)
    return {
      total: all.length,
      today: todayVisits.length,
      inside: all.filter(v => v.status === "داخل المبنى").length,
      scheduled: all.filter(v => v.status === "مسجل" || v.status === "مجدولة").length,
      completed: all.filter(v => v.status === "غادر" || v.status === "تمت بنجاح").length,
      hasResult: all.filter(v => v.visit_result).length,
      vipCount: all.filter(v => v.is_vip).length,
      conversionRate: all.length > 0
        ? ((all.filter(v => v.wants_donation || v.wants_partnership || v.wants_volunteer).length / all.length) * 100).toFixed(1)
        : "0",
      donorsCount: all.filter(v => v.wants_donation).length,
      partnersCount: all.filter(v => v.wants_partnership).length,
    }
  }, [visitors])

  const tourProgress = useMemo(() => {
    const total = tourSteps.length
    const done = completedSteps.length + skippedSteps.length
    return Math.round((done / total) * 100)
  }, [completedSteps, skippedSteps])

  const handleStartVisit = (v: VisitorFull) => {
    startVisit.mutate({ id: v.id, escort_employee: escortEmployee || undefined }, {
      onSuccess: () => {
        setExecVisitor(null)
        setEscortEmployee("")
      }
    })
  }

  const handleCloseVisit = () => {
    if (!closeVisitor) return
    closeVisit.mutate({
      id: closeVisitor.id,
      visit_result: closureForm.visit_result || undefined,
      interest_level: closureForm.interest_level,
      wants_donation: closureForm.wants_donation,
      wants_partnership: closureForm.wants_partnership,
      wants_volunteer: closureForm.wants_volunteer,
      closure_notes: closureForm.closure_notes || undefined,
    }, {
      onSuccess: () => {
        setCloseVisitor(null)
        setClosureForm({ visit_result: "", interest_level: "متوسط", wants_donation: false, wants_partnership: false, wants_volunteer: false, closure_notes: "" })
      }
    })
  }

  const openExecution = (v: VisitorFull) => {
    setExecVisitor(v)
    setCompletedSteps([])
    setSkippedSteps([])
    setEscortEmployee("")
  }

  const openClosure = (v: VisitorFull) => {
    setCloseVisitor(v)
    setClosureForm({ visit_result: "", interest_level: "متوسط", wants_donation: false, wants_partnership: false, wants_volunteer: false, closure_notes: "" })
  }

  const toggleStep = (stepId: string, type: "complete" | "skip") => {
    if (type === "complete") {
      setCompletedSteps(prev => prev.includes(stepId) ? prev.filter(s => s !== stepId) : [...prev, stepId])
      setSkippedSteps(prev => prev.filter(s => s !== stepId))
    } else {
      setSkippedSteps(prev => prev.includes(stepId) ? prev.filter(s => s !== stepId) : [...prev, stepId])
      setCompletedSteps(prev => prev.filter(s => s !== stepId))
    }
  }

  const exportCsv = () => {
    if (!filtered?.length) return
    const headers = ["رقم الزيارة", "الاسم", "الجهة", "النوع", "التاريخ", "المضيف", "المرافق", "الحالة", "النتيجة", "الملاحظات"]
    const rows = filtered.map(v => [
      v.visit_number, v.name, v.organization || "", v.visitor_type, v.visit_date,
      v.host_name, v.escort_employee || "", v.status, v.visit_result || "", v.closure_notes || ""
    ])
    const csv = [headers, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `متابعة-الزيارات-${new Date().toISOString().split("T")[0]}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  // AI Stats context
  const aiStats = {
    totalVisits: stats.total,
    thisMonth: stats.total,
    today: stats.today,
    inside: stats.inside,
    donors: stats.donorsCount,
    partners: stats.partnersCount,
    delegations: 0,
    vips: stats.vipCount,
    conversionRate: stats.conversionRate,
    avgRating: "0",
  }

  return (
    <Layout title="متابعة الزيارات" subtitle="متابعة وتنفيذ وإغلاق الزيارات من مكان واحد">
      <div className="space-y-6" dir="rtl">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="زيارات اليوم" value={stats.today} icon={CalendarIcon} variant="blue" />
          <StatCard title="داخل المبنى الآن" value={stats.inside} icon={LogIn} variant="green" />
          <StatCard title="منتظرة" value={stats.scheduled} icon={Clock} variant="info" />
          <StatCard title="زوار VIP" value={stats.vipCount} icon={Shield} variant="peach" />
          <StatCard title="معدل التحويل" value={`${stats.conversionRate}%`} icon={TrendingUp} variant="violet" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle} variant="rose" />
        </div>

        {/* Tabs + Filters */}
        <div className="space-y-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
            <TabsList className="inline-flex w-full max-w-xl h-11 gap-1 rounded-xl bg-muted/60 p-1 border border-border/50">
              {[
                { value: "all", label: "الكل", count: visitors?.length || 0 },
                { value: "active", label: "نشطة", count: stats.inside },
                { value: "pending", label: "منتظرة", count: stats.scheduled },
                { value: "completed", label: "مكتملة", count: stats.completed },
              ].map(tab => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className={cn(
                    "flex-1 gap-2 text-xs font-semibold rounded-lg transition-all data-[state=active]:shadow-sm",
                    "data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:border data-[state=active]:border-secondary/50"
                  )}
                >
                  {tab.label}
                  <span className={cn(
                    "inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold",
                    activeTab === tab.value
                      ? "bg-secondary text-secondary-foreground"
                      : "bg-muted-foreground/15 text-muted-foreground"
                  )}>
                    {tab.count}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Card>
            <CardContent className="p-3 space-y-3">
              {/* Row 1: Search + Quick filters + Actions */}
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالاسم أو الجهة أو الرقم..." value={search} onChange={e => setSearch(e.target.value)} className="ps-10 w-64" />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-36"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الحالات</SelectItem>
                      {visitStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger className="w-32 gap-1">
                      <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      <SelectValue placeholder="الفترة" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">جميع الفترات</SelectItem>
                      <SelectItem value="today">اليوم</SelectItem>
                      <SelectItem value="week">آخر أسبوع</SelectItem>
                      <SelectItem value="month">آخر شهر</SelectItem>
                      <SelectItem value="custom">تاريخ محدد</SelectItem>
                    </SelectContent>
                  </Select>
                  {dateFilter === "custom" && (
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                          <CalendarIcon className="h-3.5 w-3.5" />
                          {customDate ? format(customDate, "yyyy-MM-dd") : "اختر تاريخ"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={customDate} onSelect={setCustomDate} initialFocus className="p-3 pointer-events-auto" />
                      </PopoverContent>
                    </Popover>
                  )}
                  <Button
                    variant={showFilters ? "default" : "outline"}
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    <Filter className="h-3.5 w-3.5" />
                    فلاتر متقدمة
                    {activeFilterCount > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-4.5 px-1 rounded-full text-[10px] font-bold bg-secondary text-secondary-foreground">
                        {activeFilterCount}
                      </span>
                    )}
                  </Button>
                </div>
                <div className="flex gap-2">
                  {activeFilterCount > 0 && (
                    <Button variant="ghost" size="sm" onClick={clearAllFilters} className="gap-1 text-xs text-destructive hover:text-destructive">
                      <X className="h-3.5 w-3.5" /> مسح الفلاتر
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={exportCsv} className="gap-1">
                    <FileDown className="h-4 w-4" /> تصدير CSV
                  </Button>
                  <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => refetch()}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Row 2: Advanced Filters (collapsible) */}
              {showFilters && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border/50">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground font-semibold">نوع الزائر</Label>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">جميع الأنواع</SelectItem>
                        {["متبرع", "شريك", "متطوع", "زائر تعريفي", "إعلام", "وفد رسمي"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground font-semibold">الموظف المسؤول</Label>
                    <Select value={hostFilter} onValueChange={setHostFilter}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">جميع الموظفين</SelectItem>
                        {uniqueHosts.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground font-semibold">الخدمة المهتم بها</Label>
                    <Select value={serviceFilter} onValueChange={setServiceFilter}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">جميع الخدمات</SelectItem>
                        {uniqueResults.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground font-semibold">حالة المتابعة</Label>
                    <Select value={followUpFilter} onValueChange={setFollowUpFilter}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الكل" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">الكل</SelectItem>
                        <SelectItem value="has_result">لها نتيجة</SelectItem>
                        <SelectItem value="no_result">بدون نتيجة</SelectItem>
                        <SelectItem value="donation">مهتم بالتبرع</SelectItem>
                        <SelectItem value="partnership">مهتم بالشراكة</SelectItem>
                        <SelectItem value="volunteer">مهتم بالتطوع</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}

              {/* Active filter tags */}
              {activeFilterCount > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {statusFilter !== "all" && (
                    <Badge variant="secondary" className="gap-1 text-[10px] cursor-pointer hover:bg-destructive/10" onClick={() => setStatusFilter("all")}>
                      الحالة: {statusFilter} <X className="h-3 w-3" />
                    </Badge>
                  )}
                  {dateFilter !== "all" && (
                    <Badge variant="secondary" className="gap-1 text-[10px] cursor-pointer hover:bg-destructive/10" onClick={() => { setDateFilter("all"); setCustomDate(undefined) }}>
                      الفترة: {dateFilter === "today" ? "اليوم" : dateFilter === "week" ? "أسبوع" : dateFilter === "month" ? "شهر" : customDate ? format(customDate, "yyyy-MM-dd") : "محدد"} <X className="h-3 w-3" />
                    </Badge>
                  )}
                  {typeFilter !== "all" && (
                    <Badge variant="secondary" className="gap-1 text-[10px] cursor-pointer hover:bg-destructive/10" onClick={() => setTypeFilter("all")}>
                      النوع: {typeFilter} <X className="h-3 w-3" />
                    </Badge>
                  )}
                  {hostFilter !== "all" && (
                    <Badge variant="secondary" className="gap-1 text-[10px] cursor-pointer hover:bg-destructive/10" onClick={() => setHostFilter("all")}>
                      المسؤول: {hostFilter} <X className="h-3 w-3" />
                    </Badge>
                  )}
                  {serviceFilter !== "all" && (
                    <Badge variant="secondary" className="gap-1 text-[10px] cursor-pointer hover:bg-destructive/10" onClick={() => setServiceFilter("all")}>
                      الخدمة: {serviceFilter} <X className="h-3 w-3" />
                    </Badge>
                  )}
                  {followUpFilter !== "all" && (
                    <Badge variant="secondary" className="gap-1 text-[10px] cursor-pointer hover:bg-destructive/10" onClick={() => setFollowUpFilter("all")}>
                      المتابعة: {followUpFilter === "has_result" ? "لها نتيجة" : followUpFilter === "no_result" ? "بدون نتيجة" : followUpFilter === "donation" ? "تبرع" : followUpFilter === "partnership" ? "شراكة" : "تطوع"} <X className="h-3 w-3" />
                    </Badge>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-4">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12" />)}</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[40px] text-start">#</TableHead>
                     <TableHead className="text-start">اسم الزائر</TableHead>
                     <TableHead className="text-start">الجهة</TableHead>
                     <TableHead className="text-start">النوع</TableHead>
                     <TableHead className="text-start">التاريخ</TableHead>
                     <TableHead className="text-start">المدة</TableHead>
                     <TableHead className="text-start">الحالة</TableHead>
                     <TableHead className="text-start">النتيجة</TableHead>
                     <TableHead className="text-start w-[200px]">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered?.map((v, idx) => {
                    const Icon = statusIcon(v.status)
                    return (
                      <TableRow key={v.id} className={cn(
                        v.is_vip && "bg-amber-50/50 dark:bg-amber-900/10",
                        v.status === "داخل المبنى" && "bg-emerald-50/30 dark:bg-emerald-900/5"
                      )}>
                        <TableCell className="text-xs text-muted-foreground">{idx + 1}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {v.is_vip && <Badge variant="outline" className="text-amber-600 border-amber-300 text-[10px] px-1">VIP</Badge>}
                            <div>
                              <span className="font-medium text-sm">{v.name}</span>
                              <p className="text-[10px] text-muted-foreground">{v.visit_number}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{v.organization || "-"}</TableCell>
                        <TableCell><Badge variant="secondary" className="text-[10px]">{v.visitor_type}</Badge></TableCell>
                        <TableCell className="text-sm" dir="ltr"><span className="float-end">{v.visit_date}</span></TableCell>
                        <TableCell>
                          {v.status === "داخل المبنى" ? (
                            <div className="flex items-center gap-1 text-xs">
                              <Timer className="h-3 w-3 text-emerald-600" />
                              <span className="text-emerald-600 font-medium">{calcDuration(v.arrival_time)}</span>
                            </div>
                          ) : v.arrival_time && v.departure_time ? (
                             <span className="text-xs text-muted-foreground" dir="ltr">{v.arrival_time} - {v.departure_time}</span>
                          ) : "-"}
                        </TableCell>
                        <TableCell>
                          <Badge className={cn("text-[10px] gap-1", statusColor(v.status))}>
                            <Icon className="h-3 w-3" />
                            {v.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {v.visit_result ? (
                            <Badge variant="outline" className="text-[10px]">{v.visit_result}</Badge>
                          ) : v.status === "داخل المبنى" ? (
                            <span className="text-[10px] text-amber-600">قيد الزيارة...</span>
                          ) : "-"}
                        </TableCell>
                        <TableCell>
                          <TooltipProvider>
                            <div className="flex gap-0.5 justify-start">
                              {/* View Details */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDetailVisitor(v)}>
                                    <Eye className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>عرض التفاصيل</TooltipContent>
                              </Tooltip>

                              {/* Start Visit */}
                              {(v.status === "مسجل" || v.status === "مجدولة") && (
                                <>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon" variant="ghost" className="h-7 w-7 text-emerald-600 hover:bg-emerald-50" onClick={() => openExecution(v)}>
                                        <LogIn className="h-3.5 w-3.5" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>بدء الزيارة</TooltipContent>
                                  </Tooltip>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-500 hover:bg-rose-50" onClick={() => markNoShow(v, updateStatus)}>
                                        <XCircle className="h-3.5 w-3.5" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>لم يحضر</TooltipContent>
                                  </Tooltip>
                                </>
                              )}

                              {/* Inside Building Actions */}
                              {v.status === "داخل المبنى" && (
                                <>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon" variant="ghost" className="h-7 w-7 text-blue-600 hover:bg-blue-50" onClick={() => openExecution(v)}>
                                        <PlayCircle className="h-3.5 w-3.5" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>تنفيذ الجولة</TooltipContent>
                                  </Tooltip>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon" variant="ghost" className="h-7 w-7 text-rose-600 hover:bg-rose-50" onClick={() => openClosure(v)}>
                                        <LogOut className="h-3.5 w-3.5" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>إغلاق الزيارة</TooltipContent>
                                  </Tooltip>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button size="icon" variant="ghost" className="h-7 w-7 text-primary hover:bg-primary/10" onClick={() => printBadge(v)}>
                                        <Printer className="h-3.5 w-3.5" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>طباعة البطاقة</TooltipContent>
                                  </Tooltip>
                                </>
                              )}

                              {/* WhatsApp for all with phone */}
                              {v.phone && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-7 w-7 text-green-600 hover:bg-green-50" onClick={() => sendWhatsApp(v)}>
                                      <MessageCircle className="h-3.5 w-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>رسالة واتساب</TooltipContent>
                                </Tooltip>
                              )}

                              {/* Print badge for completed */}
                              {(v.status === "غادر" || v.status === "تمت بنجاح") && (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => printBadge(v)}>
                                      <Printer className="h-3.5 w-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>طباعة تقرير الزيارة</TooltipContent>
                                </Tooltip>
                              )}
                            </div>
                          </TooltipProvider>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {(!filtered || filtered.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-16 text-muted-foreground">
                        <Users className="h-12 w-12 mx-auto mb-3 opacity-20" />
                        <p className="font-medium">لا توجد زيارات مطابقة</p>
                        <p className="text-xs mt-1">جرّب تغيير معايير البحث أو التصفية</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Results summary */}
        {filtered && filtered.length > 0 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>عرض {filtered.length} من {visitors?.length || 0} زيارة</span>
            <span>{stats.hasResult} زيارة لها نتيجة • {stats.donorsCount} متبرع محتمل • {stats.partnersCount} شريك محتمل</span>
          </div>
        )}
      </div>

      {/* ====== Execution Sheet ====== */}
      <Sheet open={!!execVisitor} onOpenChange={(o) => !o && setExecVisitor(null)}>
        <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
          {execVisitor && (
            <div className="space-y-5 pt-4">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-base">
                  <PlayCircle className="h-5 w-5 text-primary" />
                  {execVisitor.status === "داخل المبنى" ? "تنفيذ الجولة التعريفية" : "بدء الزيارة"} - {execVisitor.name}
                </SheetTitle>
              </SheetHeader>

              {/* Workflow Timeline */}
              <div className="flex items-center gap-1 px-2">
                {["تسجيل", "بدء الزيارة", "تنفيذ الجولة", "إغلاق"].map((step, i) => {
                  const isActive = (i === 0 && (execVisitor.status === "مسجل" || execVisitor.status === "مجدولة")) ||
                    (i === 1 && execVisitor.status === "داخل المبنى" && completedSteps.length === 0) ||
                    (i === 2 && execVisitor.status === "داخل المبنى" && completedSteps.length > 0) ||
                    (i === 3 && execVisitor.status === "غادر")
                  const isDone = (i === 0) ||
                    (i === 1 && execVisitor.status === "داخل المبنى") ||
                    (i === 2 && tourProgress === 100) ||
                    (i === 3 && execVisitor.status === "غادر")
                  return (
                    <div key={step} className="flex items-center gap-1 flex-1">
                      <div className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 transition-all",
                        isDone ? "bg-primary text-primary-foreground" :
                        isActive ? "bg-primary/20 text-primary ring-2 ring-primary/40" :
                        "bg-muted text-muted-foreground"
                      )}>
                        {isDone ? <CheckCircle className="h-3.5 w-3.5" /> : i + 1}
                      </div>
                      <span className={cn("text-[10px] whitespace-nowrap", isActive ? "text-primary font-semibold" : "text-muted-foreground")}>{step}</span>
                      {i < 3 && <div className={cn("h-0.5 flex-1 rounded", isDone ? "bg-primary" : "bg-muted")} />}
                    </div>
                  )
                })}
              </div>

              {/* Visitor Info */}
              <Card>
                <CardContent className="p-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground text-xs">الجهة:</span> <span className="font-medium">{execVisitor.organization || "-"}</span></div>
                    <div><span className="text-muted-foreground text-xs">النوع:</span> <Badge variant="secondary" className="text-[10px]">{execVisitor.visitor_type}</Badge></div>
                    <div><span className="text-muted-foreground text-xs">الغرض:</span> <span className="font-medium">{execVisitor.purpose}</span></div>
                    <div><span className="text-muted-foreground text-xs">المضيف:</span> <span className="font-medium">{execVisitor.host_name}</span></div>
                  </div>
                </CardContent>
              </Card>

              {/* Start Visit */}
              {(execVisitor.status === "مسجل" || execVisitor.status === "مجدولة") && (
                <Card className="border-primary/30">
                  <CardContent className="p-5 space-y-4">
                    <div>
                      <Label className="text-sm font-semibold">الموظف المرافق</Label>
                      <Input value={escortEmployee} onChange={e => setEscortEmployee(e.target.value)} placeholder="اسم الموظف المرافق للزائر" className="mt-2" />
                    </div>
                    <Button size="lg" className="w-full gap-2" onClick={() => handleStartVisit(execVisitor)} disabled={startVisit.isPending}>
                      {startVisit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-5 w-5" />}
                      بدء الزيارة وتسجيل الدخول
                    </Button>
                    <p className="text-[10px] text-center text-muted-foreground">سيتم تسجيل وقت الدخول وإنشاء بطاقة زائر تلقائياً</p>
                  </CardContent>
                </Card>
              )}

              {/* Tour Steps */}
              {execVisitor.status === "داخل المبنى" && (
                <>
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between text-sm mb-2">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">الدخول:</span>
                          <span className="font-mono font-medium" dir="ltr">{execVisitor.arrival_time}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Timer className="h-4 w-4 text-emerald-600" />
                          <span className="text-emerald-600 font-medium">{calcDuration(execVisitor.arrival_time)}</span>
                        </div>
                      </div>
                      {execVisitor.escort_employee && (
                        <div className="flex items-center gap-2 text-sm">
                          <Shield className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">المرافق:</span>
                          <span className="font-medium">{execVisitor.escort_employee}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-sm">مراحل الجولة التعريفية</h3>
                      <span className="text-xs text-muted-foreground">{completedSteps.length}/{tourSteps.length} مكتملة</span>
                    </div>
                    <Progress value={tourProgress} className="h-2" />
                    
                    {tourSteps.map((step, i) => (
                      <div key={step.id} className={cn(
                        "flex items-center justify-between p-3 rounded-lg border transition-all",
                        completedSteps.includes(step.id) && "bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800",
                        skippedSteps.includes(step.id) && "bg-muted/50 border-muted opacity-60"
                      )}>
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
                            completedSteps.includes(step.id) ? "bg-emerald-500 text-white" :
                            skippedSteps.includes(step.id) ? "bg-muted text-muted-foreground" :
                            "bg-primary/10 text-primary"
                          )}>
                            {completedSteps.includes(step.id) ? <CheckCircle className="h-4 w-4" /> : i + 1}
                          </div>
                          <div>
                            <span className="font-medium text-sm">{step.label}</span>
                            <p className="text-[10px] text-muted-foreground">{step.duration}</p>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button size="sm" variant={completedSteps.includes(step.id) ? "default" : "outline"} className="h-7 text-[10px] px-2" onClick={() => toggleStep(step.id, "complete")}>
                            <CheckCircle2 className="h-3 w-3 me-1" /> تمت
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-[10px] px-2" onClick={() => toggleStep(step.id, "skip")}>
                            تخطي
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <Button variant="outline" className="flex-1 gap-2" onClick={() => printBadge(execVisitor)}>
                      <Printer className="h-4 w-4" /> طباعة البطاقة
                    </Button>
                    <Button className="flex-1 gap-2" onClick={() => { setExecVisitor(null); openClosure(execVisitor) }}>
                      <ArrowRight className="h-4 w-4" /> إغلاق الزيارة
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ====== Closure Sheet ====== */}
      <Sheet open={!!closeVisitor} onOpenChange={(o) => !o && setCloseVisitor(null)}>
        <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
          {closeVisitor && (
            <div className="space-y-5 pt-4">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-base">
                  <CheckCircle className="h-5 w-5 text-primary" />
                  إغلاق الزيارة - {closeVisitor.name}
                </SheetTitle>
              </SheetHeader>

              <Card>
                <CardContent className="p-4">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground text-xs">الجهة:</span> <span className="font-medium">{closeVisitor.organization || "-"}</span></div>
                    <div><span className="text-muted-foreground text-xs">النوع:</span> <Badge variant="secondary" className="text-[10px]">{closeVisitor.visitor_type}</Badge></div>
                    <div><span className="text-muted-foreground text-xs">وقت الدخول:</span> <span className="font-mono" dir="ltr">{closeVisitor.arrival_time || "-"}</span></div>
                    <div><span className="text-muted-foreground text-xs">المدة:</span> <span className="text-emerald-600 font-medium">{calcDuration(closeVisitor.arrival_time)}</span></div>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-semibold">نتيجة الزيارة *</Label>
                  <Select value={closureForm.visit_result} onValueChange={v => setClosureForm({ ...closureForm, visit_result: v })}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="اختر النتيجة" /></SelectTrigger>
                    <SelectContent>
                      {resultOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-semibold">مستوى الاهتمام</Label>
                  <Select value={closureForm.interest_level} onValueChange={v => setClosureForm({ ...closureForm, interest_level: v })}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {interestLevels.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Card className="border-primary/20">
                  <CardContent className="p-4 space-y-3">
                    <h4 className="text-sm font-semibold flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" /> فرص التحويل الاستراتيجي
                    </h4>
                    <div className="flex items-center gap-3">
                      <Switch checked={closureForm.wants_donation} onCheckedChange={v => setClosureForm({ ...closureForm, wants_donation: v })} />
                      <Label className="text-sm">يرغب بالتبرع 💰</Label>
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch checked={closureForm.wants_partnership} onCheckedChange={v => setClosureForm({ ...closureForm, wants_partnership: v })} />
                      <Label className="text-sm">يرغب بالشراكة 🤝</Label>
                    </div>
                    <div className="flex items-center gap-3">
                      <Switch checked={closureForm.wants_volunteer} onCheckedChange={v => setClosureForm({ ...closureForm, wants_volunteer: v })} />
                      <Label className="text-sm">يرغب بالتطوع 🙋</Label>
                    </div>
                  </CardContent>
                </Card>
                <div>
                  <Label className="text-sm font-semibold">ملاحظات الإغلاق</Label>
                  <Textarea value={closureForm.closure_notes} onChange={e => setClosureForm({ ...closureForm, closure_notes: e.target.value })} rows={3} placeholder="توثيق ملاحظات الزيارة والانطباعات..." className="mt-1" />
                </div>
              </div>

              <Button className="w-full gap-2" size="lg" onClick={handleCloseVisit} disabled={closeVisit.isPending}>
                {closeVisit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                إغلاق الزيارة وتسجيل الخروج
              </Button>
              <p className="text-[10px] text-center text-muted-foreground">سيتم تسجيل وقت المغادرة وحفظ النتائج تلقائياً</p>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ====== Detail Sheet ====== */}
      <Sheet open={!!detailVisitor} onOpenChange={(o) => !o && setDetailVisitor(null)}>
        <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto">
          {detailVisitor && (
            <div className="space-y-4 pt-4">
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-base">
                  <Eye className="h-5 w-5 text-primary" />
                  تفاصيل الزيارة
                </SheetTitle>
              </SheetHeader>

              <Tabs defaultValue="info">
                <TabsList className="grid grid-cols-2 w-full">
                  <TabsTrigger value="info">المعلومات</TabsTrigger>
                  <TabsTrigger value="timeline">المسار الزمني</TabsTrigger>
                </TabsList>

                <TabsContent value="info" className="space-y-3 mt-3">
                  {/* Visitor card */}
                  <Card>
                    <CardContent className="p-4 space-y-1">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <Users className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{detailVisitor.name}</h3>
                          <p className="text-sm text-muted-foreground">{detailVisitor.organization || "بدون جهة"}</p>
                        </div>
                        {detailVisitor.is_vip && <Badge className="bg-amber-100 text-amber-700 border-amber-300 ms-auto">VIP ⭐</Badge>}
                      </div>
                    </CardContent>
                  </Card>

                  <div className="space-y-2 text-sm">
                    {[
                      ["رقم الزيارة", detailVisitor.visit_number],
                      ["رقم الزائر", detailVisitor.visitor_number],
                      ["المسمى الوظيفي", detailVisitor.job_title],
                      ["الهاتف", detailVisitor.phone],
                      ["البريد", detailVisitor.email],
                      ["نوع الزائر", detailVisitor.visitor_type],
                      ["الغرض", detailVisitor.purpose],
                      ["المضيف", detailVisitor.host_name],
                      ["قسم المضيف", detailVisitor.host_department],
                      ["المرفق", detailVisitor.facility],
                      ["تاريخ الزيارة", detailVisitor.visit_date],
                      ["وقت الوصول", detailVisitor.arrival_time],
                      ["وقت المغادرة", detailVisitor.departure_time],
                      ["رقم البطاقة", detailVisitor.badge_number],
                      ["لوحة المركبة", detailVisitor.vehicle_plate],
                      ["المرافق", detailVisitor.escort_employee],
                      ["عدد المرافقين", detailVisitor.companion_count > 0 ? detailVisitor.companion_count : null],
                      ["نتيجة الزيارة", detailVisitor.visit_result],
                      ["مستوى الاهتمام", detailVisitor.interest_level],
                      ["ملاحظات الإغلاق", detailVisitor.closure_notes],
                      ["ملاحظات", detailVisitor.notes],
                    ].map(([label, val]) => val ? (
                      <div key={label as string} className="flex justify-between border-b border-border/50 pb-2">
                        <span className="text-muted-foreground">{label}</span>
                        <span className={cn("font-medium max-w-[60%] text-start", (label === "الهاتف" || label === "وقت الوصول" || label === "وقت المغادرة" || label === "رقم الزيارة" || label === "رقم الزائر" || label === "رقم البطاقة" || label === "لوحة المركبة") && "dir-ltr")} dir={(label === "الهاتف" || label === "وقت الوصول" || label === "وقت المغادرة") ? "ltr" : undefined}>{String(val)}</span>
                      </div>
                    ) : null)}
                  </div>

                  {/* Quick Actions */}
                  <div className="flex gap-2 pt-2">
                    {detailVisitor.phone && (
                      <Button variant="outline" size="sm" className="gap-1 flex-1" onClick={() => sendWhatsApp(detailVisitor)}>
                        <MessageCircle className="h-3.5 w-3.5" /> واتساب
                      </Button>
                    )}
                    <Button variant="outline" size="sm" className="gap-1 flex-1" onClick={() => printBadge(detailVisitor)}>
                      <Printer className="h-3.5 w-3.5" /> طباعة
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="timeline" className="mt-3">
                  <div className="space-y-4 relative">
                    <div className="absolute start-3 top-0 bottom-0 w-0.5 bg-border" />
                    {[
                      { label: "تسجيل الزائر", time: detailVisitor.created_at?.split("T")[1]?.substring(0, 5) || "", done: true, icon: UserCheck },
                      { label: "بدء الزيارة", time: detailVisitor.arrival_time || "", done: !!detailVisitor.arrival_time, icon: LogIn },
                      { label: "تنفيذ الجولة", time: detailVisitor.visit_start_time || "", done: !!detailVisitor.visit_start_time, icon: PlayCircle },
                      { label: "إغلاق الزيارة", time: detailVisitor.departure_time || "", done: !!detailVisitor.departure_time, icon: CheckCircle },
                    ].map((step, i) => (
                      <div key={i} className="flex items-start gap-3 relative ps-1">
                        <div className={cn(
                          "w-6 h-6 rounded-full flex items-center justify-center z-10 shrink-0",
                          step.done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                        )}>
                          <step.icon className="h-3.5 w-3.5" />
                        </div>
                        <div className="flex-1 pb-4">
                          <p className={cn("font-medium text-sm", !step.done && "text-muted-foreground")}>{step.label}</p>
                          {step.time && <p className="text-xs text-muted-foreground font-mono" dir="ltr">{step.time}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                  {detailVisitor.visit_result && (
                    <Card className="mt-2">
                      <CardContent className="p-3">
                        <h4 className="text-sm font-semibold mb-2">نتائج الزيارة</h4>
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline">{detailVisitor.visit_result}</Badge>
                          {detailVisitor.wants_donation && <Badge className="bg-emerald-100 text-emerald-700">متبرع محتمل 💰</Badge>}
                          {detailVisitor.wants_partnership && <Badge className="bg-blue-100 text-blue-700">شريك محتمل 🤝</Badge>}
                          {detailVisitor.wants_volunteer && <Badge className="bg-purple-100 text-purple-700">متطوع محتمل 🙋</Badge>}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* AI Panel */}
      <VisitorAIPanel stats={aiStats} />
    </Layout>
  )
}
