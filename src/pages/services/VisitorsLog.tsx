// Visitors Log Management Page - Enhanced
import { useState, useCallback, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import {
  Users, Plus, Search, Sparkles, Eye, UserPlus, LogIn, LogOut,
  AlertCircle, Loader2, Clock, Building, Phone, Mail, Download,
  Printer, Edit, Trash2, Car, CreditCard, FileText, BarChart3,
  TrendingUp, Shield, CalendarDays, RefreshCw, Filter, ChevronDown
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { cn } from "@/lib/utils"
import {
  useVisitors,
  useCreateVisitor, useCheckinVisitor, useCheckoutVisitor,
  useUpdateVisitor, useDeleteVisitor,
  useServicesAI,
  type Visitor,
} from "@/hooks/useServicesData"
import ReactMarkdown from "react-markdown"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts"

const visitorStatusColor = (s: string) =>
  s === "داخل المبنى" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
  s === "غادر" ? "bg-muted text-muted-foreground" :
  s === "متوقع" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
  s === "مسجل" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
  "bg-muted text-muted-foreground"

const purposeOptions = ["اجتماع عمل", "مقابلة وظيفية", "توصيل / شحن", "صيانة", "زيارة رسمية", "تدريب", "تفتيش", "أخرى"]
const idTypeOptions = ["هوية وطنية", "جواز سفر", "إقامة", "رخصة قيادة", "بطاقة موظف"]

export default function VisitorsLog() {
  const { data: visitors, isLoading: visitorsLoading, refetch } = useVisitors()

  const createVisitor = useCreateVisitor()
  const checkinVisitor = useCheckinVisitor()
  const checkoutVisitor = useCheckoutVisitor()
  const updateVisitor = useUpdateVisitor()
  const deleteVisitor = useDeleteVisitor()
  const servicesAI = useServicesAI()

  const [showNewVisitor, setShowNewVisitor] = useState(false)
  const [showEditVisitor, setShowEditVisitor] = useState(false)
  const [editingVisitor, setEditingVisitor] = useState<Visitor | null>(null)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<Visitor | null>(null)
  const [activeTab, setActiveTab] = useState("list")

  const handleAISuggest = useCallback(async (type: "suggest_hospitality" | "optimize_booking" | "predict_visitors" | "analyze_usage", context: Record<string, unknown>) => {
    setAiLoading(true)
    setShowAIPanel(true)
    setAiResult("")
    try {
      const result = await servicesAI.mutateAsync({ type, context })
      setAiResult(result?.suggestion || "لم يتم الحصول على اقتراحات")
    } catch {
      setAiResult("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }, [servicesAI])

  const filteredVisitors = useMemo(() => {
    return visitors?.filter(v => {
      const matchesSearch = !search || v.name.includes(search) || v.organization?.includes(search) || v.visitor_number.includes(search) || v.host_name?.includes(search)
      const matchesStatus = statusFilter === "all" || v.status === statusFilter
      const matchesDate = !dateFilter || v.visit_date === dateFilter
      return matchesSearch && matchesStatus && matchesDate
    })
  }, [visitors, search, statusFilter, dateFilter])

  const today = new Date().toISOString().split("T")[0]
  const todayVisitors = useMemo(() => visitors?.filter(v => v.visit_date === today) || [], [visitors, today])
  const insideVisitors = useMemo(() => visitors?.filter(v => v.status === "داخل المبنى") || [], [visitors])
  const expectedVisitors = useMemo(() => visitors?.filter(v => v.status === "متوقع" || v.status === "مسجل") || [], [visitors])

  // Chart data
  const purposeChartData = useMemo(() => {
    if (!visitors) return []
    const counts: Record<string, number> = {}
    visitors.forEach(v => {
      const p = v.purpose || "أخرى"
      counts[p] = (counts[p] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [visitors])

  const weeklyData = useMemo(() => {
    if (!visitors) return []
    const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس"]
    const dayMap: Record<number, number> = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4 }
    const counts = [0, 0, 0, 0, 0]
    const now = new Date()
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    visitors.forEach(v => {
      const d = new Date(v.visit_date)
      if (d >= weekAgo && d <= now) {
        const dayIdx = dayMap[d.getDay()]
        if (dayIdx !== undefined) counts[dayIdx]++
      }
    })
    return days.map((name, i) => ({ name, visitors: counts[i] }))
  }, [visitors])

  const statusChartData = useMemo(() => {
    if (!visitors) return []
    const counts: Record<string, number> = {}
    visitors.forEach(v => {
      counts[v.status] = (counts[v.status] || 0) + 1
    })
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [visitors])

  const COLORS = ["hsl(var(--primary))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"]

  const handleExportCSV = useCallback(() => {
    if (!filteredVisitors?.length) return
    const headers = ["رقم الزائر", "الاسم", "المنظمة", "الغرض", "المضيف", "تاريخ الزيارة", "الدخول", "الخروج", "الحالة", "رقم البطاقة"]
    const rows = filteredVisitors.map(v => [
      v.visitor_number, v.name, v.organization || "", v.purpose, v.host_name,
      v.visit_date, v.arrival_time || "", v.departure_time || "", v.status, v.badge_number || ""
    ])
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `سجل_الزوار_${today}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [filteredVisitors, today])

  const handlePrintBadge = useCallback((visitor: Visitor) => {
    const printWindow = window.open("", "_blank", "width=400,height=300")
    if (!printWindow) return
    printWindow.document.write(`
      <html dir="rtl"><head><title>بطاقة زائر</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, sans-serif; padding: 20px; text-align: center; }
        .badge { border: 3px solid #2563eb; border-radius: 16px; padding: 24px; max-width: 320px; margin: auto; }
        .title { background: #2563eb; color: white; padding: 8px; border-radius: 8px; font-size: 18px; font-weight: bold; margin-bottom: 16px; }
        .field { margin: 8px 0; font-size: 14px; }
        .field strong { display: block; color: #6b7280; font-size: 12px; }
        .badge-num { font-size: 28px; font-weight: bold; color: #2563eb; margin: 12px 0; }
      </style></head><body>
        <div class="badge">
          <div class="title">بطاقة زائر</div>
          <div class="badge-num">${visitor.badge_number || visitor.visitor_number}</div>
          <div class="field"><strong>الاسم</strong>${visitor.name}</div>
          <div class="field"><strong>الجهة</strong>${visitor.organization || "-"}</div>
          <div class="field"><strong>المضيف</strong>${visitor.host_name}</div>
          <div class="field"><strong>الغرض</strong>${visitor.purpose}</div>
          <div class="field"><strong>التاريخ</strong>${visitor.visit_date}</div>
        </div>
        <script>window.onload=()=>{window.print();}</script>
      </body></html>
    `)
    printWindow.document.close()
  }, [])

  const handleEdit = (visitor: Visitor) => {
    setEditingVisitor(visitor)
    setShowEditVisitor(true)
  }

  const handleDelete = (visitor: Visitor) => {
    setDeleteTarget(visitor)
  }

  return (
    <Layout title="سجل الزوار" subtitle="إدارة وتتبع الزوار والضيوف">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الزوار" value={visitors?.length || 0} icon={Users} variant="blue" />
          <StatCard title="زوار اليوم" value={todayVisitors.length} icon={CalendarDays} variant="yellow" />
          <StatCard title="داخل المبنى حالياً" value={insideVisitors.length} icon={Building} variant="green" />
          <StatCard title="في الانتظار" value={expectedVisitors.length} icon={Clock} variant="peach" />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="tabs-brand" dir="rtl">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="list" className="gap-2">
              <FileText className="h-4 w-4" />
              السجل
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              التحليلات
            </TabsTrigger>
            <TabsTrigger value="ai" className="gap-2">
              <Sparkles className="h-4 w-4" />
              تحليل ذكي
            </TabsTrigger>
          </TabsList>

          {/* ===== LIST TAB ===== */}
          <TabsContent value="list" className="space-y-4">
            {/* Filters & Actions */}
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3 w-full sm:w-auto flex-wrap">
                    <div className="relative flex-1 sm:flex-initial">
                      <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="بحث بالاسم، المنظمة، المضيف..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="ps-10 w-full sm:w-72"
                      />
                    </div>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="الحالة" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">جميع الحالات</SelectItem>
                        <SelectItem value="مسجل">مسجل</SelectItem>
                        <SelectItem value="متوقع">متوقع</SelectItem>
                        <SelectItem value="داخل المبنى">داخل المبنى</SelectItem>
                        <SelectItem value="غادر">غادر</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="date"
                      value={dateFilter}
                      onChange={(e) => setDateFilter(e.target.value)}
                      className="w-40"
                      placeholder="تاريخ"
                    />
                    {(search || statusFilter !== "all" || dateFilter) && (
                      <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setStatusFilter("all"); setDateFilter("") }} className="gap-1">
                        <RefreshCw className="h-4 w-4" /> مسح
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="icon" onClick={() => refetch()} title="تحديث">
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={handleExportCSV} title="تصدير CSV" disabled={!filteredVisitors?.length}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button onClick={() => setShowNewVisitor(true)} className="gap-2">
                      <UserPlus className="h-4 w-4" />
                      تسجيل زائر
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Visitors Table */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    سجل الزوار
                  </CardTitle>
                  <Badge variant="secondary">{filteredVisitors?.length || 0} زائر</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {visitorsLoading ? (
                  <div className="p-6 space-y-4">
                    {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12" />)}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table className="[&_th]:text-right [&_td]:text-right">
                      <TableHeader>
                        <TableRow>
                          <TableHead>رقم الزائر</TableHead>
                          <TableHead>الاسم</TableHead>
                          <TableHead>المنظمة</TableHead>
                          <TableHead>الغرض</TableHead>
                          <TableHead>المضيف</TableHead>
                          <TableHead>تاريخ الزيارة</TableHead>
                          <TableHead>الدخول</TableHead>
                          <TableHead>الخروج</TableHead>
                          <TableHead>البطاقة</TableHead>
                          <TableHead>الحالة</TableHead>
                          <TableHead>الإجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredVisitors?.map((visitor) => (
                          <TableRow key={visitor.id} className="group">
                            <TableCell className="font-mono text-xs">{visitor.visitor_number}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                  <Users className="h-4 w-4 text-primary" />
                                </div>
                                <div>
                                  <p className="font-medium text-sm">{visitor.name}</p>
                                  {visitor.id_number && <p className="text-xs text-muted-foreground">{visitor.id_number}</p>}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm">{visitor.organization || "-"}</TableCell>
                            <TableCell className="text-sm">{visitor.purpose || "-"}</TableCell>
                            <TableCell>
                              <div>
                                <p className="text-sm">{visitor.host_name || "-"}</p>
                                {visitor.host_department && <p className="text-xs text-muted-foreground">{visitor.host_department}</p>}
                              </div>
                            </TableCell>
                            <TableCell className="text-sm">{visitor.visit_date}</TableCell>
                            <TableCell className="text-sm font-mono">{visitor.arrival_time || "-"}</TableCell>
                            <TableCell className="text-sm font-mono">{visitor.departure_time || "-"}</TableCell>
                            <TableCell className="text-sm font-mono">{visitor.badge_number || "-"}</TableCell>
                            <TableCell>
                              <Badge className={cn("text-xs", visitorStatusColor(visitor.status))}>
                                {visitor.status}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button size="icon" variant="ghost" onClick={() => setSelectedVisitor(visitor)} title="عرض التفاصيل">
                                  <Eye className="h-4 w-4" />
                                </Button>
                                {(visitor.status === "متوقع" || visitor.status === "مسجل") && (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="text-emerald-600"
                                    onClick={() => checkinVisitor.mutate(visitor.id)}
                                    title="تسجيل دخول"
                                  >
                                    <LogIn className="h-4 w-4" />
                                  </Button>
                                )}
                                {visitor.status === "داخل المبنى" && (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="text-amber-600"
                                    onClick={() => checkoutVisitor.mutate(visitor.id)}
                                    title="تسجيل خروج"
                                  >
                                    <LogOut className="h-4 w-4" />
                                  </Button>
                                )}
                                {visitor.badge_number && (
                                  <Button size="icon" variant="ghost" onClick={() => handlePrintBadge(visitor)} title="طباعة بطاقة">
                                    <Printer className="h-4 w-4" />
                                  </Button>
                                )}
                                <Button size="icon" variant="ghost" onClick={() => handleEdit(visitor)} title="تعديل">
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleDelete(visitor)} title="حذف">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                        {(!filteredVisitors || filteredVisitors.length === 0) && (
                          <TableRow>
                            <TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                              <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
                              <p className="text-lg font-medium">لا يوجد زوار مسجلين</p>
                              <p className="text-sm mt-1">ابدأ بتسجيل زائر جديد</p>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ===== ANALYTICS TAB ===== */}
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Purpose Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4" />
                    توزيع الزوار حسب الغرض
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {purposeChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={purposeChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          {purposeChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>
                  )}
                </CardContent>
              </Card>

              {/* Weekly Trend */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    حركة الزوار الأسبوعية
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={weeklyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="visitors" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="الزوار" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Status Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    توزيع الحالات
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {statusChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={statusChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={60} outerRadius={100} label>
                          {statusChartData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[280px] flex items-center justify-center text-muted-foreground">لا توجد بيانات</div>
                  )}
                </CardContent>
              </Card>

              {/* Summary Stats */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    ملخص إحصائي
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {[
                    { label: "إجمالي الزيارات هذا الشهر", value: visitors?.filter(v => v.visit_date.startsWith(today.slice(0, 7))).length || 0 },
                    { label: "متوسط الزوار يومياً", value: todayVisitors.length > 0 ? Math.round((visitors?.length || 0) / 30) : 0 },
                    { label: "أكثر جهة زائرة", value: (() => { const orgs: Record<string, number> = {}; visitors?.forEach(v => { if (v.organization) orgs[v.organization] = (orgs[v.organization] || 0) + 1 }); const top = Object.entries(orgs).sort((a, b) => b[1] - a[1])[0]; return top ? `${top[0]} (${top[1]})` : "-" })() },
                    { label: "أكثر مضيف استقبالاً", value: (() => { const hosts: Record<string, number> = {}; visitors?.forEach(v => { if (v.host_name) hosts[v.host_name] = (hosts[v.host_name] || 0) + 1 }); const top = Object.entries(hosts).sort((a, b) => b[1] - a[1])[0]; return top ? `${top[0]} (${top[1]})` : "-" })() },
                  ].map((stat, i) => (
                    <div key={i} className="flex justify-between items-center py-2 border-b last:border-b-0">
                      <span className="text-sm text-muted-foreground">{stat.label}</span>
                      <span className="font-semibold">{stat.value}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===== AI TAB ===== */}
          <TabsContent value="ai" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { title: "تحليل حركة الزوار", desc: "تحليل أنماط الزيارات والتوقعات", icon: TrendingUp, type: "predict_visitors" as const },
                { title: "تحسين الاستقبال", desc: "اقتراحات لتحسين تجربة الزوار", icon: Users, type: "suggest_hospitality" as const },
                { title: "تحليل الأمن", desc: "تقييم المخاطر الأمنية", icon: Shield, type: "analyze_usage" as const },
                { title: "تحسين العمليات", desc: "تحسين إجراءات التسجيل والمتابعة", icon: RefreshCw, type: "optimize_booking" as const },
              ].map((card, i) => (
                <Card key={i} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => handleAISuggest(card.type, { visitors: visitors?.slice(0, 50), todayVisitors, insideCount: insideVisitors.length, totalCount: visitors?.length || 0 })}>
                  <CardContent className="p-4 text-center">
                    <card.icon className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <h3 className="font-semibold text-sm">{card.title}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{card.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {showAIPanel && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" />
                    نتائج التحليل الذكي
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {aiLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      <span className="ms-3 text-muted-foreground">جاري التحليل...</span>
                    </div>
                  ) : (
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <ReactMarkdown>{aiResult}</ReactMarkdown>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>

        {/* New Visitor Dialog */}
        <VisitorFormDialog
          open={showNewVisitor}
          onClose={() => setShowNewVisitor(false)}
          onSubmit={(data) => {
            createVisitor.mutate(data as any)
            setShowNewVisitor(false)
          }}
          loading={createVisitor.isPending}
          title="تسجيل زائر جديد"
        />

        {/* Edit Visitor Dialog */}
        <VisitorFormDialog
          open={showEditVisitor}
          onClose={() => { setShowEditVisitor(false); setEditingVisitor(null) }}
          onSubmit={(data) => {
            if (editingVisitor) {
              updateVisitor.mutate({ id: editingVisitor.id, ...data } as any)
              setShowEditVisitor(false)
              setEditingVisitor(null)
            }
          }}
          loading={updateVisitor.isPending}
          title="تعديل بيانات الزائر"
          defaultValues={editingVisitor || undefined}
        />

        {/* Visitor Detail Sheet */}
        <Sheet open={!!selectedVisitor} onOpenChange={() => setSelectedVisitor(null)}>
          <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle>تفاصيل الزائر</SheetTitle>
            </SheetHeader>
            {selectedVisitor && (
              <div className="mt-6 space-y-5">
                <div className="flex items-center gap-4 pb-4 border-b">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="h-8 w-8 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{selectedVisitor.name}</h3>
                    <p className="text-muted-foreground">{selectedVisitor.organization || "غير محدد"}</p>
                    <Badge className={cn("mt-1", visitorStatusColor(selectedVisitor.status))}>
                      {selectedVisitor.status}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "رقم الزائر", value: selectedVisitor.visitor_number, icon: CreditCard },
                    { label: "نوع الهوية", value: selectedVisitor.id_type || "-" },
                    { label: "رقم الهوية", value: selectedVisitor.id_number || "-" },
                    { label: "تاريخ الزيارة", value: selectedVisitor.visit_date, icon: CalendarDays },
                    { label: "الغرض", value: selectedVisitor.purpose },
                    { label: "المضيف", value: selectedVisitor.host_name },
                    { label: "القسم المضيف", value: selectedVisitor.host_department || "-" },
                    { label: "هاتف المضيف", value: selectedVisitor.host_phone || "-", icon: Phone },
                    { label: "وقت الدخول", value: selectedVisitor.arrival_time || "-", icon: LogIn },
                    { label: "وقت الخروج", value: selectedVisitor.departure_time || "-", icon: LogOut },
                    { label: "رقم البطاقة", value: selectedVisitor.badge_number || "-" },
                    { label: "لوحة المركبة", value: selectedVisitor.vehicle_plate || "-", icon: Car },
                  ].map((field, i) => (
                    <div key={i}>
                      <Label className="text-xs text-muted-foreground">{field.label}</Label>
                      <p className="font-medium text-sm mt-0.5">{field.value}</p>
                    </div>
                  ))}
                </div>

                {selectedVisitor.notes && (
                  <div className="pt-2">
                    <Label className="text-xs text-muted-foreground">ملاحظات</Label>
                    <p className="text-sm mt-1 p-3 bg-muted rounded-lg">{selectedVisitor.notes}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-4 border-t">
                  {(selectedVisitor.status === "متوقع" || selectedVisitor.status === "مسجل") && (
                    <Button
                      className="flex-1"
                      onClick={() => {
                        checkinVisitor.mutate(selectedVisitor.id)
                        setSelectedVisitor(null)
                      }}
                    >
                      <LogIn className="h-4 w-4 ms-2" />
                      تسجيل دخول
                    </Button>
                  )}
                  {selectedVisitor.status === "داخل المبنى" && (
                    <Button
                      className="flex-1"
                      variant="outline"
                      onClick={() => {
                        checkoutVisitor.mutate(selectedVisitor.id)
                        setSelectedVisitor(null)
                      }}
                    >
                      <LogOut className="h-4 w-4 ms-2" />
                      تسجيل خروج
                    </Button>
                  )}
                  {selectedVisitor.badge_number && (
                    <Button variant="outline" onClick={() => handlePrintBadge(selectedVisitor)}>
                      <Printer className="h-4 w-4 ms-2" />
                      طباعة البطاقة
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => { handleEdit(selectedVisitor); setSelectedVisitor(null) }}>
                    <Edit className="h-4 w-4 ms-2" />
                    تعديل
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* Delete Confirmation */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title="حذف سجل الزائر"
          description={`هل أنت متأكد من حذف سجل الزائر "${deleteTarget?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
          onConfirm={() => {
            if (deleteTarget) {
              deleteVisitor.mutate(deleteTarget.id)
              setDeleteTarget(null)
            }
          }}
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />
      </div>
    </Layout>
  )
}

// ==================== Visitor Form Dialog ====================
function VisitorFormDialog({
  open,
  onClose,
  onSubmit,
  loading,
  title,
  defaultValues,
}: {
  open: boolean
  onClose: () => void
  onSubmit: (data: Record<string, string | undefined>) => void
  loading: boolean
  title: string
  defaultValues?: Visitor
}) {
  const [form, setForm] = useState({
    name: defaultValues?.name || "",
    id_type: defaultValues?.id_type || "هوية وطنية",
    id_number: defaultValues?.id_number || "",
    organization: defaultValues?.organization || "",
    purpose: defaultValues?.purpose || "",
    host_name: defaultValues?.host_name || "",
    host_department: defaultValues?.host_department || "",
    host_phone: defaultValues?.host_phone || "",
    facility: defaultValues?.facility || "المبنى الرئيسي",
    visit_date: defaultValues?.visit_date || new Date().toISOString().split("T")[0],
    vehicle_plate: defaultValues?.vehicle_plate || "",
    notes: defaultValues?.notes || "",
  })

  // Reset form when defaultValues change
  useState(() => {
    if (defaultValues) {
      setForm({
        name: defaultValues.name || "",
        id_type: defaultValues.id_type || "هوية وطنية",
        id_number: defaultValues.id_number || "",
        organization: defaultValues.organization || "",
        purpose: defaultValues.purpose || "",
        host_name: defaultValues.host_name || "",
        host_department: defaultValues.host_department || "",
        host_phone: defaultValues.host_phone || "",
        facility: defaultValues.facility || "المبنى الرئيسي",
        visit_date: defaultValues.visit_date || new Date().toISOString().split("T")[0],
        vehicle_plate: defaultValues.vehicle_plate || "",
        notes: defaultValues.notes || "",
      })
    }
  })

  const handleSubmit = () => {
    onSubmit({
      name: form.name,
      id_type: form.id_type || undefined,
      id_number: form.id_number || undefined,
      organization: form.organization || undefined,
      purpose: form.purpose,
      host_name: form.host_name,
      host_department: form.host_department || undefined,
      host_phone: form.host_phone || undefined,
      facility: form.facility,
      visit_date: form.visit_date,
      vehicle_plate: form.vehicle_plate || undefined,
      notes: form.notes || undefined,
    })
    if (!defaultValues) {
      setForm({
        name: "", id_type: "هوية وطنية", id_number: "", organization: "", purpose: "",
        host_name: "", host_department: "", host_phone: "", facility: "المبنى الرئيسي",
        visit_date: new Date().toISOString().split("T")[0], vehicle_plate: "", notes: "",
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            {title}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>اسم الزائر *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="الاسم الكامل" />
            </div>
            <div>
              <Label>نوع الهوية</Label>
              <Select value={form.id_type} onValueChange={(v) => setForm({ ...form, id_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {idTypeOptions.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>رقم الهوية</Label>
              <Input value={form.id_number} onChange={(e) => setForm({ ...form, id_number: e.target.value })} placeholder="رقم الهوية / الجواز" />
            </div>
            <div>
              <Label>الجهة / المنظمة</Label>
              <Input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} placeholder="اسم الجهة" />
            </div>
            <div>
              <Label>غرض الزيارة *</Label>
              <Select value={form.purpose || ""} onValueChange={(v) => setForm({ ...form, purpose: v })}>
                <SelectTrigger><SelectValue placeholder="اختر الغرض" /></SelectTrigger>
                <SelectContent>
                  {purposeOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>اسم المضيف *</Label>
              <Input value={form.host_name} onChange={(e) => setForm({ ...form, host_name: e.target.value })} placeholder="الموظف المستضيف" />
            </div>
            <div>
              <Label>قسم المضيف</Label>
              <Input value={form.host_department} onChange={(e) => setForm({ ...form, host_department: e.target.value })} placeholder="القسم / الإدارة" />
            </div>
            <div>
              <Label>هاتف المضيف</Label>
              <Input value={form.host_phone} onChange={(e) => setForm({ ...form, host_phone: e.target.value })} placeholder="05xxxxxxxx" dir="ltr" />
            </div>
            <div>
              <Label>المرفق</Label>
              <Input value={form.facility} onChange={(e) => setForm({ ...form, facility: e.target.value })} placeholder="المبنى الرئيسي" />
            </div>
            <div>
              <Label>تاريخ الزيارة</Label>
              <Input type="date" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} />
            </div>
            <div>
              <Label>لوحة المركبة</Label>
              <Input value={form.vehicle_plate} onChange={(e) => setForm({ ...form, vehicle_plate: e.target.value })} placeholder="أ ب ج 1234" />
            </div>
            <div className="col-span-2">
              <Label>ملاحظات</Label>
              <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="أي ملاحظات إضافية..." rows={2} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="destructive" onClick={onClose}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={!form.name || !form.purpose || !form.host_name || loading}>
              {loading && <Loader2 className="h-4 w-4 ms-2 animate-spin" />}
              {defaultValues ? "حفظ التعديلات" : "تسجيل"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
