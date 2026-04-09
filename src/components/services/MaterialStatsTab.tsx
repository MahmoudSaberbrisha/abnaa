import { useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { StatCard } from "@/components/StatCard"
import { cn } from "@/lib/utils"
import { format, subDays, subMonths, startOfMonth, endOfMonth, startOfYear, isWithinInterval } from "date-fns"
import { ar } from "date-fns/locale"
import {
  Package, TrendingUp, TrendingDown, Clock, CheckCircle2, AlertTriangle,
  BarChart3, PieChart, CalendarDays, Timer, Sparkles, Loader2,
  XCircle, Target, ArrowUpRight, Filter, CalendarIcon, ArrowLeftRight,
  Building2, Layers
} from "lucide-react"
import { useServiceRequests } from "@/hooks/useServicesData"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RechartsPie, Pie, Cell, Legend
} from "recharts"

const COLORS = ["hsl(82, 53%, 49%)", "hsl(45, 93%, 47%)", "hsl(200, 70%, 50%)", "hsl(0, 70%, 55%)", "hsl(270, 50%, 55%)", "hsl(180, 50%, 45%)"]
const STATUS_COLORS: Record<string, string> = {
  "جديد": "hsl(45, 93%, 47%)", "قيد المعالجة": "hsl(200, 70%, 50%)", "معتمد": "hsl(82, 53%, 49%)", "مكتمل": "hsl(145, 60%, 40%)", "مرفوض": "hsl(0, 70%, 55%)",
}

const PRESET_RANGES = [
  { label: "آخر 7 أيام", value: "7d" }, { label: "آخر 30 يوم", value: "30d" }, { label: "آخر 90 يوم", value: "90d" },
  { label: "هذا الشهر", value: "this_month" }, { label: "الشهر الماضي", value: "last_month" }, { label: "هذه السنة", value: "this_year" }, { label: "الكل", value: "all" },
]
const DEPARTMENTS = ["الكل", "الإدارة العامة", "تقنية المعلومات", "المالية", "الموارد البشرية", "المرافق", "المشتريات"]
const PRIORITIES_FILTER = ["الكل", "عادية", "عالية", "عاجلة"]

function getDateRange(preset: string) {
  const now = new Date()
  switch (preset) {
    case "7d": return { from: subDays(now, 7), to: now }
    case "30d": return { from: subDays(now, 30), to: now }
    case "90d": return { from: subDays(now, 90), to: now }
    case "this_month": return { from: startOfMonth(now), to: now }
    case "last_month": return { from: startOfMonth(subMonths(now, 1)), to: endOfMonth(subMonths(now, 1)) }
    case "this_year": return { from: startOfYear(now), to: now }
    default: return { from: null as Date | null, to: null as Date | null }
  }
}

function calcStats(reqs: any[]) {
  const total = reqs.length
  const completed = reqs.filter(r => r.status === "مكتمل").length
  const pending = reqs.filter(r => r.status === "جديد" || r.status === "قيد المعالجة").length
  const rejected = reqs.filter(r => r.status === "مرفوض").length
  const approved = reqs.filter(r => r.status === "معتمد").length
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0
  const totalCost = reqs.reduce((s, r) => s + (r.estimated_cost || 0), 0)
  const avgCost = total > 0 ? Math.round(totalCost / total) : 0
  return { total, completed, pending, rejected, approved, completionRate, totalCost, avgCost }
}

function TrendBadge({ current, previous }: { current: number; previous: number }) {
  if (previous === 0 && current === 0) return null
  const diff = previous > 0 ? Math.round(((current - previous) / previous) * 100) : current > 0 ? 100 : 0
  return (
    <Badge variant="outline" className={cn("text-[10px] gap-0.5 px-1.5 py-0", diff > 0 ? "text-emerald-600 border-emerald-200 bg-emerald-50" : diff < 0 ? "text-red-600 border-red-200 bg-red-50" : "text-muted-foreground")}>
      {diff > 0 ? <TrendingUp className="h-3 w-3" /> : diff < 0 ? <TrendingDown className="h-3 w-3" /> : null}
      {diff > 0 ? "+" : ""}{diff}%
    </Badge>
  )
}

export default function MaterialStatsTab() {
  const { data: requests } = useServiceRequests()
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [rangePreset, setRangePreset] = useState("all")
  const [customFrom, setCustomFrom] = useState<Date | undefined>()
  const [customTo, setCustomTo] = useState<Date | undefined>()
  const [deptFilter, setDeptFilter] = useState("الكل")
  const [priorityFilter, setPriorityFilter] = useState("الكل")
  const [compareEnabled, setCompareEnabled] = useState(false)

  const allRequests = useMemo(() => requests?.filter(r => r.request_type === "طلب تأمين مواد") || [], [requests])

  const dateRange = useMemo(() => {
    if (rangePreset === "custom") return { from: customFrom || null, to: customTo || null }
    return getDateRange(rangePreset)
  }, [rangePreset, customFrom, customTo])

  const comparisonRange = useMemo(() => {
    if (!compareEnabled || !dateRange.from || !dateRange.to) return null
    const duration = dateRange.to.getTime() - dateRange.from.getTime()
    return { from: new Date(dateRange.from.getTime() - duration), to: new Date(dateRange.from.getTime() - 1) }
  }, [compareEnabled, dateRange])

  const filterReqs = (reqs: any[], range: { from: Date | null; to: Date | null } | null) => {
    return reqs.filter(r => {
      if (range?.from && range?.to && !isWithinInterval(new Date(r.created_at), { start: range.from, end: range.to })) return false
      if (deptFilter !== "الكل" && r.department !== deptFilter) return false
      if (priorityFilter !== "الكل" && r.priority !== priorityFilter) return false
      return true
    })
  }

  const materialRequests = useMemo(() => filterReqs(allRequests, dateRange), [allRequests, dateRange, deptFilter, priorityFilter])
  const comparisonRequests = useMemo(() => comparisonRange ? filterReqs(allRequests, comparisonRange) : [], [allRequests, comparisonRange, deptFilter, priorityFilter])

  const stats = useMemo(() => calcStats(materialRequests), [materialRequests])
  const prevStats = useMemo(() => calcStats(comparisonRequests), [comparisonRequests])

  const statusData = useMemo(() => {
    const map: Record<string, number> = {}
    materialRequests.forEach(r => { map[r.status] = (map[r.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [materialRequests])

  const deptData = useMemo(() => {
    const map: Record<string, number> = {}
    materialRequests.forEach(r => { map[r.department || "غير محدد"] = (map[r.department || "غير محدد"] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8)
  }, [materialRequests])

  const priorityData = useMemo(() => {
    const map: Record<string, number> = {}
    materialRequests.forEach(r => { map[r.priority || "عادية"] = (map[r.priority || "عادية"] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [materialRequests])

  const monthlyData = useMemo(() => {
    const map: Record<string, { month: string; total: number; completed: number }> = {}
    materialRequests.forEach(r => {
      const d = new Date(r.created_at)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
      const label = d.toLocaleDateString("ar-SA", { month: "short", year: "numeric" })
      if (!map[key]) map[key] = { month: label, total: 0, completed: 0 }
      map[key].total++
      if (r.status === "مكتمل") map[key].completed++
    })
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0])).slice(-6).map(([, v]) => v)
  }, [materialRequests])

  const handleAIAnalysis = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const departments: Record<string, number> = {}; const priorities: Record<string, number> = {}
      materialRequests.forEach(r => {
        departments[r.department || "غير محدد"] = (departments[r.department || "غير محدد"] || 0) + 1
        priorities[r.priority || "عادية"] = (priorities[r.priority || "عادية"] || 0) + 1
      })
      const { data, error } = await supabase.functions.invoke("services-ai", {
        body: { type: "analyze_material_requests", context: { totalRequests: stats.total, completedRequests: stats.completed, pendingRequests: stats.pending, rejectedRequests: stats.rejected, completionRate: `${stats.completionRate}%`, totalCost: stats.totalCost, avgCost: stats.avgCost, departments, priorities } },
      })
      if (error) throw error
      setAiResult(data?.suggestion || "لم يتم الحصول على نتائج")
    } catch (e: any) { toast.error("فشل التحليل الذكي", { description: e.message }); setAiResult(""); setShowAiSheet(false) }
    finally { setAiLoading(false) }
  }

  const resetFilters = () => { setRangePreset("all"); setCustomFrom(undefined); setCustomTo(undefined); setDeptFilter("الكل"); setPriorityFilter("الكل"); setCompareEnabled(false) }
  const hasActiveFilters = rangePreset !== "all" || deptFilter !== "الكل" || priorityFilter !== "الكل"

  return (
    <div className="space-y-5">
      {/* Filters */}
      <Card className="border-border/60">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Filter className="h-4 w-4 text-primary" />
            <span className="text-sm font-bold text-foreground">الفلاتر والفترات الزمنية</span>
            {hasActiveFilters && <Button variant="ghost" size="sm" onClick={resetFilters} className="text-xs text-muted-foreground hover:text-destructive me-auto">إعادة ضبط</Button>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div>
              <label className="text-[11px] text-muted-foreground mb-1 block">الفترة الزمنية</label>
              <Select value={rangePreset} onValueChange={v => { setRangePreset(v); if (v !== "custom") { setCustomFrom(undefined); setCustomTo(undefined) } }}>
                <SelectTrigger className="h-9 text-xs"><CalendarDays className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><SelectValue /></SelectTrigger>
                <SelectContent>{PRESET_RANGES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}<SelectItem value="custom">فترة مخصصة</SelectItem></SelectContent>
              </Select>
            </div>
            {rangePreset === "custom" && (<>
              <div>
                <label className="text-[11px] text-muted-foreground mb-1 block">من تاريخ</label>
                <Popover><PopoverTrigger asChild><Button variant="outline" className={cn("h-9 w-full justify-start text-xs gap-1", !customFrom && "text-muted-foreground")}><CalendarIcon className="h-3.5 w-3.5" />{customFrom ? format(customFrom, "yyyy/MM/dd") : "اختر"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={customFrom} onSelect={setCustomFrom} className="p-3 pointer-events-auto" locale={ar} /></PopoverContent></Popover>
              </div>
              <div>
                <label className="text-[11px] text-muted-foreground mb-1 block">إلى تاريخ</label>
                <Popover><PopoverTrigger asChild><Button variant="outline" className={cn("h-9 w-full justify-start text-xs gap-1", !customTo && "text-muted-foreground")}><CalendarIcon className="h-3.5 w-3.5" />{customTo ? format(customTo, "yyyy/MM/dd") : "اختر"}</Button></PopoverTrigger><PopoverContent className="w-auto p-0" align="start"><Calendar mode="single" selected={customTo} onSelect={setCustomTo} className="p-3 pointer-events-auto" locale={ar} /></PopoverContent></Popover>
              </div>
            </>)}
            <div>
              <label className="text-[11px] text-muted-foreground mb-1 block">الإدارة</label>
              <Select value={deptFilter} onValueChange={setDeptFilter}><SelectTrigger className="h-9 text-xs"><Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><SelectValue /></SelectTrigger><SelectContent>{DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent></Select>
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground mb-1 block">الأولوية</label>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}><SelectTrigger className="h-9 text-xs"><AlertTriangle className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><SelectValue /></SelectTrigger><SelectContent>{PRIORITIES_FILTER.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
            </div>
          </div>
          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border/40">
            <Button variant={compareEnabled ? "default" : "outline"} size="sm" onClick={() => setCompareEnabled(!compareEnabled)} className="gap-1.5 text-xs"><ArrowLeftRight className="h-3.5 w-3.5" />مقارنة مع الفترة السابقة</Button>
            {compareEnabled && comparisonRange && <span className="text-[11px] text-muted-foreground">الفترة المقارنة: {format(comparisonRange.from, "yyyy/MM/dd")} — {format(comparisonRange.to, "yyyy/MM/dd")}</span>}
            {hasActiveFilters && <Badge variant="secondary" className="text-[10px] gap-1 me-auto"><Filter className="h-3 w-3" />{materialRequests.length} نتيجة من {allRequests.length}</Badge>}
          </div>
        </CardContent>
      </Card>

      {/* AI */}
      <div className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-l from-primary/5 to-accent/10 border border-primary/20">
        <Sparkles className="h-6 w-6 text-primary shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-bold text-foreground">التحليل الذكي لطلبات تأمين المواد</p>
          <p className="text-xs text-muted-foreground">تحليل شامل بالذكاء الاصطناعي لتحسين عمليات التوريد</p>
        </div>
        <Button onClick={handleAIAnalysis} disabled={aiLoading || materialRequests.length === 0} className="gap-2">
          {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}تحليل ذكي
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard title="إجمالي الطلبات" value={stats.total} icon={Package} variant="violet" />
        <StatCard title="معلقة" value={stats.pending} icon={AlertTriangle} variant="amber" />
        <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle2} variant="emerald" />
        <StatCard title="مرفوضة" value={stats.rejected} icon={XCircle} variant="rose" />
        <StatCard title="إجمالي التكلفة" value={`${stats.totalCost.toLocaleString()} ر.س`} icon={TrendingUp} variant="sky" />
        <StatCard title="متوسط التكلفة" value={`${stats.avgCost.toLocaleString()} ر.س`} icon={BarChart3} variant="violet" />
      </div>

      {/* Comparison */}
      {compareEnabled && comparisonRange && (
        <Card className="border-s-4 border-s-info">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-3"><ArrowLeftRight className="h-5 w-5 text-info" /><span className="text-sm font-bold">مقارنة الفترات</span></div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "إجمالي الطلبات", cur: stats.total, prev: prevStats.total },
                { label: "المكتملة", cur: stats.completed, prev: prevStats.completed },
                { label: "نسبة الإنجاز", cur: stats.completionRate, prev: prevStats.completionRate, suffix: "%" },
                { label: "التكلفة", cur: stats.totalCost, prev: prevStats.totalCost },
              ].map((item, i) => (
                <div key={i} className="text-center p-3 rounded-xl bg-muted/30">
                  <p className="text-[11px] text-muted-foreground mb-1">{item.label}</p>
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-lg font-bold">{item.suffix ? `${item.cur}${item.suffix}` : item.cur.toLocaleString()}</span>
                    <span className="text-muted-foreground">vs</span>
                    <span className="text-lg font-bold text-muted-foreground">{item.suffix ? `${item.prev}${item.suffix}` : item.prev.toLocaleString()}</span>
                  </div>
                  <TrendBadge current={item.cur} previous={item.prev} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><PieChart className="h-4 w-4 text-primary" /> توزيع الحالات</CardTitle></CardHeader>
          <CardContent>{statusData.length > 0 ? (<ResponsiveContainer width="100%" height={250}><RechartsPie><Pie data={statusData} cx="50%" cy="50%" innerRadius={45} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>{statusData.map((entry, i) => <Cell key={i} fill={STATUS_COLORS[entry.name] || COLORS[i % COLORS.length]} />)}</Pie><Tooltip /></RechartsPie></ResponsiveContainer>) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}</CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> الطلبات حسب الإدارة</CardTitle></CardHeader>
          <CardContent>{deptData.length > 0 ? (<ResponsiveContainer width="100%" height={250}><BarChart data={deptData} layout="vertical"><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" /><YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" fill="hsl(82, 53%, 49%)" radius={[0, 4, 4, 0]} /></BarChart></ResponsiveContainer>) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}</CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-amber-500" /> توزيع الأولويات</CardTitle></CardHeader>
          <CardContent>{priorityData.length > 0 ? (<ResponsiveContainer width="100%" height={250}><RechartsPie><Pie data={priorityData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>{priorityData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Legend /><Tooltip /></RechartsPie></ResponsiveContainer>) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}</CardContent>
        </Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><CalendarDays className="h-4 w-4 text-blue-500" /> الاتجاه الشهري</CardTitle></CardHeader>
          <CardContent>{monthlyData.length > 0 ? (<ResponsiveContainer width="100%" height={250}><BarChart data={monthlyData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" tick={{ fontSize: 11 }} /><YAxis /><Tooltip /><Legend /><Bar dataKey="total" name="إجمالي" fill="hsl(82, 53%, 49%)" radius={[4, 4, 0, 0]} /><Bar dataKey="completed" name="مكتمل" fill="hsl(145, 60%, 40%)" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer>) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}</CardContent>
        </Card>
      </div>

      {/* Recent */}
      <Card><CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Package className="h-4 w-4 text-primary" /> آخر الطلبات</CardTitle></CardHeader>
        <CardContent>{materialRequests.length > 0 ? (<div className="space-y-2">{materialRequests.slice(0, 5).map(r => (<div key={r.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"><div className="flex items-center gap-3"><span className="text-xs font-mono text-muted-foreground">{r.request_number}</span><span className="text-sm font-medium">{r.title}</span></div><div className="flex items-center gap-2"><Badge variant="outline" className="text-xs">{r.department || "-"}</Badge><Badge variant={r.status === "مكتمل" ? "default" : r.status === "مرفوض" ? "destructive" : "secondary"} className="text-xs">{r.status}</Badge></div></div>))}</div>) : <p className="text-center text-muted-foreground py-8">لا توجد طلبات بعد</p>}</CardContent>
      </Card>

      <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="التحليل الذكي لطلبات تأمين المواد" subtitle="تحليل شامل لتحسين عمليات التوريد" result={aiResult} loading={aiLoading} loadingContext="جاري تحليل بيانات طلبات تأمين المواد..." />
    </div>
  )
}
