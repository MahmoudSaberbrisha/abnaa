import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  BarChart3, Download, Printer, FileText, CheckCircle,
  AlertTriangle, Rocket, TrendingUp, Target, PieChart, Brain, Loader2,
  Search, Filter, DollarSign, Clock, XCircle, Activity
} from "lucide-react"
import { useState, useMemo } from "react"
import { useITProjects, useITProjectsAI } from "@/hooks/useITProjectsData"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart as RechartsPie, Pie, Cell, Legend, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line
} from "recharts"

const STATUS_COLORS: Record<string, string> = {
  "قيد التنفيذ": "hsl(82, 53%, 49%)",
  "تخطيط": "hsl(210, 80%, 55%)",
  "مكتمل": "hsl(152, 60%, 42%)",
  "متوقف": "hsl(0, 70%, 55%)",
  "ملغي": "hsl(0, 0%, 55%)",
}

const PRIORITY_COLORS: Record<string, string> = {
  "حرجة": "hsl(0, 70%, 55%)",
  "عالية": "hsl(25, 85%, 55%)",
  "متوسطة": "hsl(43, 80%, 51%)",
  "منخفضة": "hsl(210, 60%, 55%)",
}

const CATEGORY_COLORS: Record<string, string> = {
  "تطوير أنظمة": "hsl(210, 80%, 55%)",
  "بنية تحتية": "hsl(43, 80%, 51%)",
  "أمن معلومات": "hsl(0, 70%, 55%)",
  "أتمتة عمليات": "hsl(152, 60%, 42%)",
  "تحول رقمي": "hsl(82, 53%, 49%)",
  "أخرى": "hsl(0, 0%, 60%)",
}

const CATEGORY_BG: Record<string, string> = {
  "تطوير أنظمة": "bg-info",
  "بنية تحتية": "bg-warning",
  "أمن معلومات": "bg-destructive",
  "أتمتة عمليات": "bg-success",
  "تحول رقمي": "bg-primary",
}

export default function ITProjectReports() {
  const { data: projects = [], isLoading } = useITProjects()
  const aiMut = useITProjectsAI()

  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTitle, setAiTitle] = useState("")

  // Filters
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")

  const statuses = useMemo(() => [...new Set(projects.map(p => p.status))], [projects])
  const priorities = useMemo(() => [...new Set(projects.map(p => p.priority))], [projects])
  const categories = useMemo(() => [...new Set(projects.map(p => p.category || "أخرى"))], [projects])

  const filtered = useMemo(() => {
    return projects.filter(p => {
      if (searchTerm && !p.name.includes(searchTerm) && !p.projectNumber.includes(searchTerm)) return false
      if (statusFilter !== "all" && p.status !== statusFilter) return false
      if (priorityFilter !== "all" && p.priority !== priorityFilter) return false
      if (categoryFilter !== "all" && (p.category || "أخرى") !== categoryFilter) return false
      return true
    })
  }, [projects, searchTerm, statusFilter, priorityFilter, categoryFilter])

  // KPIs
  const activeProjects = useMemo(() => filtered.filter(p => p.status === "قيد التنفيذ" || p.status === "تخطيط"), [filtered])
  const completedProjects = useMemo(() => filtered.filter(p => p.status === "مكتمل"), [filtered])
  const stoppedProjects = useMemo(() => filtered.filter(p => p.status === "متوقف"), [filtered])
  const totalBudget = useMemo(() => filtered.reduce((s, p) => s + p.budget, 0), [filtered])
  const totalSpent = useMemo(() => filtered.reduce((s, p) => s + p.spent, 0), [filtered])
  const spentPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0
  const avgProgress = filtered.length > 0 ? Math.round(filtered.reduce((s, p) => s + p.progress, 0) / filtered.length) : 0

  // Chart data
  const statusChartData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(p => { map[p.status] = (map[p.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value, fill: STATUS_COLORS[name] || "hsl(0,0%,60%)" }))
  }, [filtered])

  const priorityChartData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(p => { map[p.priority] = (map[p.priority] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value, fill: PRIORITY_COLORS[name] || "hsl(0,0%,60%)" }))
  }, [filtered])

  const categoryChartData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(p => { const c = p.category || "أخرى"; map[c] = (map[c] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value, fill: CATEGORY_COLORS[name] || "hsl(0,0%,60%)" }))
  }, [filtered])

  const budgetChartData = useMemo(() => {
    return filtered.map(p => ({
      name: p.name.length > 20 ? p.name.substring(0, 20) + "..." : p.name,
      budget: p.budget,
      spent: p.spent,
    }))
  }, [filtered])

  const progressChartData = useMemo(() => {
    return filtered.map(p => ({
      name: p.name.length > 18 ? p.name.substring(0, 18) + "..." : p.name,
      progress: p.progress,
    }))
  }, [filtered])

  const radarData = useMemo(() => {
    if (filtered.length === 0) return []
    const onTime = filtered.filter(p => {
      if (!p.endDate) return true
      return new Date(p.endDate) >= new Date()
    }).length
    const budgetHealth = filtered.filter(p => p.budget > 0 && (p.spent / p.budget) <= 1).length
    return [
      { subject: "الإنجاز", value: avgProgress },
      { subject: "الالتزام بالميزانية", value: filtered.length > 0 ? Math.round((budgetHealth / filtered.length) * 100) : 0 },
      { subject: "الالتزام بالجدول", value: filtered.length > 0 ? Math.round((onTime / filtered.length) * 100) : 0 },
      { subject: "المشاريع النشطة", value: filtered.length > 0 ? Math.round((activeProjects.length / filtered.length) * 100) : 0 },
      { subject: "نسبة الإتمام", value: filtered.length > 0 ? Math.round((completedProjects.length / filtered.length) * 100) : 0 },
    ]
  }, [filtered, avgProgress, activeProjects, completedProjects])

  // Delayed projects
  const delayedProjects = useMemo(() => {
    return filtered.filter(p => {
      if (!p.endDate || p.status === "مكتمل" || p.status === "ملغي") return false
      return new Date(p.endDate) < new Date()
    })
  }, [filtered])

  // Over-budget projects
  const overBudgetProjects = useMemo(() => {
    return filtered.filter(p => p.budget > 0 && p.spent > p.budget)
  }, [filtered])

  const handleExport = () => {
    const rows = [["رقم المشروع", "المشروع", "التصنيف", "الحالة", "الأولوية", "التقدم %", "الميزانية", "المصروف", "مدير المشروع", "تاريخ البدء", "تاريخ الانتهاء"]]
    filtered.forEach(p => rows.push([
      p.projectNumber, p.name, p.category || "-", p.status, p.priority,
      String(p.progress), String(p.budget), String(p.spent),
      p.projectManager || "-", p.startDate || "-", p.endDate || "-"
    ]))
    const csv = rows.map(r => r.join(",")).join("\n")
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = "it-projects-report.csv"; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير التقرير بنجاح")
  }

  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تقرير المشاريع التقنية</title>
    <style>body{font-family:'Segoe UI',Arial,sans-serif;padding:30px;font-size:12px;color:#1a1a1a}
    h1{font-size:20px;color:#1a5c2e;border-bottom:3px solid #1a5c2e;padding-bottom:8px}
    .summary{display:flex;gap:20px;margin:15px 0;flex-wrap:wrap}
    .summary-item{background:#f0f9f0;border:1px solid #d4edda;border-radius:8px;padding:10px 16px;min-width:120px;text-align:center}
    .summary-item .label{font-size:11px;color:#666;margin-bottom:4px}.summary-item .val{font-size:18px;font-weight:bold;color:#1a5c2e}
    table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #ddd;padding:8px 10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold;font-size:11px;color:#1a5c2e}
    td{font-size:11px}tr:nth-child(even){background:#fafafa}
    .footer{margin-top:20px;color:#94a3b8;font-size:10px;border-top:1px solid #e2e8f0;padding-top:8px}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📊 تقرير أداء المشاريع التقنية</h1>
    <div class="summary">
      <div class="summary-item"><div class="label">إجمالي المشاريع</div><div class="val">${filtered.length}</div></div>
      <div class="summary-item"><div class="label">مشاريع نشطة</div><div class="val">${activeProjects.length}</div></div>
      <div class="summary-item"><div class="label">مكتملة</div><div class="val">${completedProjects.length}</div></div>
      <div class="summary-item"><div class="label">متوسط الإنجاز</div><div class="val">${avgProgress}%</div></div>
      <div class="summary-item"><div class="label">إجمالي الميزانية</div><div class="val">${totalBudget.toLocaleString()} ر.س</div></div>
      <div class="summary-item"><div class="label">المصروف</div><div class="val">${totalSpent.toLocaleString()} ر.س</div></div>
    </div>
    <table><thead><tr><th>الرقم</th><th>المشروع</th><th>التصنيف</th><th>التقدم</th><th>الميزانية</th><th>المصروف</th><th>الحالة</th><th>الأولوية</th><th>مدير المشروع</th></tr></thead>
    <tbody>${filtered.map(p => `<tr><td>${p.projectNumber}</td><td>${p.name}</td><td>${p.category || "-"}</td><td>${p.progress}%</td><td>${p.budget.toLocaleString()} ر.س</td><td>${p.spent.toLocaleString()} ر.س</td><td>${p.status}</td><td>${p.priority}</td><td>${p.projectManager || "-"}</td></tr>`).join("")}</tbody></table>
    <div class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | إدارة نظم المعلومات — جمعية أبناء</div>
    </body></html>`)
    w.document.close(); w.print()
  }

  const runAI = async (type: string, title: string, prompt: string) => {
    setShowAiSheet(true); setAiLoading(true); setAiResult(""); setAiTitle(title)
    try {
      const ctx = filtered.map(p => ({
        name: p.name, projectNumber: p.projectNumber, status: p.status, priority: p.priority,
        progress: p.progress, budget: p.budget, spent: p.spent, category: p.category,
        projectManager: p.projectManager, startDate: p.startDate, endDate: p.endDate, team: p.team,
      }))
      const data = await aiMut.mutateAsync({ type, prompt, context: { projects: ctx, totalBudget, totalSpent, avgProgress } })
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { setAiResult("حدث خطأ أثناء التحليل") }
    setAiLoading(false)
  }

  const handleAnalyze = () => runAI("analyze", "التحليل الاستراتيجي للمشاريع",
    "قدم تقريراً تحليلياً شاملاً عن أداء المشاريع التقنية يتضمن: 1) ملخص تنفيذي 2) تحليل الأداء المالي والتشغيلي 3) المشاريع المتأخرة والمتعثرة 4) توصيات استراتيجية 5) خطة تحسين مقترحة")

  const handleRiskAnalysis = () => runAI("analyze", "تحليل المخاطر",
    "حلل المخاطر المحتملة للمشاريع التقنية بناءً على البيانات المتاحة: التأخر الزمني، تجاوز الميزانية، نقص الموارد. قدم مصفوفة المخاطر مع خطط التخفيف لكل مشروع")

  const handleBudgetForecast = () => runAI("analyze", "التوقعات المالية",
    "قدم تقريراً مالياً تفصيلياً يتضمن: 1) تحليل الإنفاق الفعلي مقابل المخطط 2) توقعات الإنفاق حتى نهاية المشاريع 3) المشاريع المتجاوزة للميزانية 4) توصيات لتحسين الكفاءة المالية")

  const clearFilters = () => {
    setSearchTerm(""); setStatusFilter("all"); setPriorityFilter("all"); setCategoryFilter("all")
  }

  const hasFilters = searchTerm || statusFilter !== "all" || priorityFilter !== "all" || categoryFilter !== "all"

  return (
    <Layout title="تقارير المشاريع">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10"><BarChart3 className="h-6 w-6 text-primary" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">تقارير المشاريع التقنية</h1>
              <p className="text-xs text-muted-foreground mt-0.5">تحليل شامل لأداء المشاريع والميزانيات والجداول الزمنية</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={handleAnalyze} disabled={filtered.length === 0}>
              <Brain className="h-4 w-4 ml-1" />تحليل ذكي
            </Button>
            <Button variant="outline" size="sm" onClick={handleRiskAnalysis} disabled={filtered.length === 0}>
              <AlertTriangle className="h-4 w-4 ml-1" />تحليل المخاطر
            </Button>
            <Button variant="outline" size="sm" onClick={handleBudgetForecast} disabled={filtered.length === 0}>
              <DollarSign className="h-4 w-4 ml-1" />التوقعات المالية
            </Button>
            <Button variant="outline" size="sm" onClick={handleExport} disabled={filtered.length === 0}>
              <Download className="h-4 w-4 ml-1" />تصدير CSV
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} disabled={filtered.length === 0}>
              <Printer className="h-4 w-4 ml-1" />طباعة
            </Button>
          </div>
        </div>

        {/* Filters */}
        <Card className="border-border/50">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">فلاتر البحث</span>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-destructive h-7 px-2">
                  <XCircle className="h-3 w-3 ml-1" />مسح الفلاتر
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">بحث</Label>
                <div className="relative">
                  <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="اسم أو رقم المشروع..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pr-8 h-9 text-sm" />
                </div>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">الحالة</Label>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الحالات</SelectItem>
                    {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">الأولوية</Label>
                <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الأولويات</SelectItem>
                    {priorities.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground mb-1 block">التصنيف</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع التصنيفات</SelectItem>
                    {categories.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي المشاريع" value={filtered.length} icon={FileText} variant="primary" />
          <StatCard title="مشاريع نشطة" value={activeProjects.length} icon={Rocket} variant="warning" />
          <StatCard title="مكتملة" value={completedProjects.length} icon={CheckCircle} variant="success" />
          <StatCard title="متوقفة" value={stoppedProjects.length} icon={AlertTriangle} variant="rose" />
          <StatCard title="متوسط الإنجاز" value={avgProgress + "%"} icon={Target} variant="info" />
          <StatCard title="استهلاك الميزانية" value={spentPct + "%"} icon={DollarSign} variant="amber" />
        </div>

        {isLoading ? (
          <div className="py-16 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
        ) : filtered.length === 0 ? (
          <Card className="border-border/50"><CardContent className="py-12 text-center text-muted-foreground">لا توجد بيانات مطابقة للفلاتر المحددة</CardContent></Card>
        ) : (
          <>
            {/* Charts Row 1: Budget Bar + Category Pie */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><DollarSign className="h-4 w-4 text-primary" /> الميزانية مقابل المصروف</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={budgetChartData} layout="vertical" margin={{ right: 10, left: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis type="number" tickFormatter={v => (v / 1000).toFixed(0) + "K"} style={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="name" width={130} style={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => v.toLocaleString() + " ر.س"} contentStyle={{ direction: "rtl", fontSize: 12 }} />
                      <Bar dataKey="budget" name="الميزانية" fill="hsl(82, 53%, 49%)" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="spent" name="المصروف" fill="hsl(43, 80%, 51%)" radius={[0, 4, 4, 0]} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><PieChart className="h-4 w-4 text-primary" /> توزيع التصنيفات</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <RechartsPie>
                      <Pie data={categoryChartData} cx="50%" cy="50%" outerRadius={100} innerRadius={50} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`} style={{ fontSize: 11 }}>
                        {categoryChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                      </Pie>
                      <Tooltip contentStyle={{ direction: "rtl", fontSize: 12 }} />
                    </RechartsPie>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Charts Row 2: Progress + Status + Radar */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> نسبة الإنجاز</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={progressChartData} margin={{ right: 5, left: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="name" style={{ fontSize: 9 }} angle={-20} textAnchor="end" height={60} />
                      <YAxis domain={[0, 100]} style={{ fontSize: 10 }} />
                      <Tooltip formatter={(v: number) => v + "%"} contentStyle={{ direction: "rtl", fontSize: 12 }} />
                      <Bar dataKey="progress" name="الإنجاز" radius={[6, 6, 0, 0]}>
                        {progressChartData.map((entry, i) => (
                          <Cell key={i} fill={entry.progress >= 80 ? "hsl(152,60%,42%)" : entry.progress >= 50 ? "hsl(82,53%,49%)" : entry.progress >= 25 ? "hsl(43,80%,51%)" : "hsl(0,70%,55%)"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Activity className="h-4 w-4 text-primary" /> توزيع الحالات</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <RechartsPie>
                      <Pie data={statusChartData} cx="50%" cy="50%" outerRadius={90} innerRadius={40} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`} style={{ fontSize: 11 }}>
                        {statusChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                      </Pie>
                      <Tooltip contentStyle={{ direction: "rtl", fontSize: 12 }} />
                    </RechartsPie>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> مؤشرات الأداء</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={80}>
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="subject" style={{ fontSize: 10 }} />
                      <PolarRadiusAxis domain={[0, 100]} style={{ fontSize: 9 }} />
                      <Radar name="الأداء" dataKey="value" stroke="hsl(82, 53%, 49%)" fill="hsl(82, 53%, 49%)" fillOpacity={0.3} />
                      <Tooltip contentStyle={{ direction: "rtl", fontSize: 12 }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Projects Performance Detail */}
            <Card className="border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" /> تفاصيل أداء المشاريع</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {filtered.map((p) => {
                  const budgetPct = p.budget > 0 ? Math.round((p.spent / p.budget) * 100) : 0
                  const isOverBudget = p.spent > p.budget && p.budget > 0
                  const isDelayed = p.endDate && new Date(p.endDate) < new Date() && p.status !== "مكتمل" && p.status !== "ملغي"
                  return (
                    <div key={p.id} className="p-3 rounded-lg border border-border/40 bg-muted/20 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] font-mono">{p.projectNumber}</Badge>
                          <span className="text-sm font-semibold">{p.name}</span>
                          <Badge className={cn("text-[10px]",
                            p.status === "مكتمل" ? "bg-success/15 text-success" :
                            p.status === "قيد التنفيذ" ? "bg-primary/15 text-primary" :
                            p.status === "تخطيط" ? "bg-info/15 text-info" :
                            p.status === "متوقف" ? "bg-destructive/15 text-destructive" :
                            "bg-muted text-muted-foreground"
                          )}>{p.status}</Badge>
                          {isDelayed && <Badge className="bg-destructive/15 text-destructive text-[10px]"><Clock className="h-3 w-3 ml-0.5" />متأخر</Badge>}
                          {isOverBudget && <Badge className="bg-warning/15 text-warning text-[10px]"><DollarSign className="h-3 w-3 ml-0.5" />تجاوز الميزانية</Badge>}
                        </div>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>{p.projectManager || "-"}</span>
                          <span>{p.category || "-"}</span>
                          <span className="font-bold text-foreground text-sm">{p.progress}%</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">الإنجاز</span>
                            <span className="font-semibold">{p.progress}%</span>
                          </div>
                          <Progress value={p.progress} className="h-1.5" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">الميزانية</span>
                            <span className={cn("font-semibold", isOverBudget && "text-destructive")}>{budgetPct}% ({p.spent.toLocaleString()} / {p.budget.toLocaleString()} ر.س)</span>
                          </div>
                          <Progress value={Math.min(budgetPct, 100)} className="h-1.5" />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            {/* Alerts Section */}
            {(delayedProjects.length > 0 || overBudgetProjects.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {delayedProjects.length > 0 && (
                  <Card className="border-destructive/30 bg-destructive/5">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2 text-destructive"><Clock className="h-4 w-4" /> مشاريع متأخرة ({delayedProjects.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {delayedProjects.map(p => (
                        <div key={p.id} className="flex items-center justify-between text-sm p-2 rounded-lg bg-background/80">
                          <span className="font-medium">{p.name}</span>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>الموعد: {p.endDate}</span>
                            <Badge variant="outline" className="text-destructive text-[10px]">{p.progress}%</Badge>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
                {overBudgetProjects.length > 0 && (
                  <Card className="border-warning/30 bg-warning/5">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2 text-warning"><DollarSign className="h-4 w-4" /> تجاوز الميزانية ({overBudgetProjects.length})</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {overBudgetProjects.map(p => (
                        <div key={p.id} className="flex items-center justify-between text-sm p-2 rounded-lg bg-background/80">
                          <span className="font-medium">{p.name}</span>
                          <span className="text-xs text-destructive font-bold">+{((p.spent - p.budget)).toLocaleString()} ر.س</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* Financial Summary */}
            <Card className="border-border/50">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><DollarSign className="h-4 w-4 text-primary" /> الملخص المالي</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-xs text-muted-foreground mb-1">إجمالي الميزانية</p>
                    <p className="text-lg font-bold text-foreground">{totalBudget.toLocaleString()} <span className="text-xs text-muted-foreground">ر.س</span></p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-xs text-muted-foreground mb-1">إجمالي المصروف</p>
                    <p className="text-lg font-bold text-warning">{totalSpent.toLocaleString()} <span className="text-xs text-muted-foreground">ر.س</span></p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-xs text-muted-foreground mb-1">المتبقي</p>
                    <p className="text-lg font-bold text-success">{(totalBudget - totalSpent).toLocaleString()} <span className="text-xs text-muted-foreground">ر.س</span></p>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-muted/30">
                    <p className="text-xs text-muted-foreground mb-1">نسبة الاستهلاك</p>
                    <p className="text-lg font-bold text-foreground">{spentPct}%</p>
                    <Progress value={spentPct} className="h-1.5 mt-1" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title={aiTitle || "التحليل الاستراتيجي للمشاريع"} result={aiResult} loading={aiLoading} />
      </div>
    </Layout>
  )
}
