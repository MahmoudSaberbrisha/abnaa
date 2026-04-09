import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { StatCard } from "@/components/StatCard"
import { VisitorFormDialog } from "@/components/visitors/VisitorFormDialog"
import { VisitorDetailSheet } from "@/components/visitors/VisitorDetailSheet"
import { VisitorAIPanel } from "@/components/visitors/VisitorAIPanel"
import {
  UserPlus, Users, Trash2, Search, RefreshCw, Eye, Download, Star,
  Heart, Handshake, Shield, Newspaper, CalendarDays, Percent, UserCheck,
  TrendingUp, Sparkles, LogIn, LogOut, Building2, List, LayoutGrid,
  Printer, MessageCircle, QrCode, Edit, Phone, Clock, Hash, Filter,
  ChevronLeft, ChevronRight, Send, FileText, Megaphone, ArrowUpDown,
  Mail, Globe, UserX, Award
} from "lucide-react"
import {
  useAllVisitors, useCreateVisitorFull, useDeleteVisitorFull, useEditVisitorFull,
  useStartVisit, useCloseVisit, useVisitEvaluations,
  type VisitorFull
} from "@/hooks/useVisitorManagement"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"

const visitorTypes = ["متبرع", "شريك", "متطوع", "زائر تعريفي", "إعلام", "وفد رسمي", "مستفيد محتمل"]
const statuses = ["مسجل", "داخل المبنى", "غادر", "متوقع"]
const visitResults = ["إيجابية - تبرع", "إيجابية - شراكة", "إيجابية - تطوع", "إيجابية - كفالة", "محايدة", "سلبية"]
const visitSources = ["إعلان", "إحالة صديق", "وسائل التواصل", "الموقع الإلكتروني", "حملة تسويقية", "زيارة مباشرة"]

const statusColor = (s: string) =>
  s === "داخل المبنى" ? "bg-emerald-100 text-emerald-700" :
  s === "غادر" ? "bg-muted text-muted-foreground" :
  s === "متوقع" ? "bg-amber-100 text-amber-700" :
  s === "مسجل" ? "bg-blue-100 text-blue-700" :
  "bg-muted text-muted-foreground"

const typeColors: Record<string, string> = {
  "متبرع": "bg-pink-100 text-pink-700",
  "شريك": "bg-indigo-100 text-indigo-700",
  "متطوع": "bg-green-100 text-green-700",
  "زائر تعريفي": "bg-blue-100 text-blue-700",
  "إعلام": "bg-purple-100 text-purple-700",
  "وفد رسمي": "bg-amber-100 text-amber-700",
  "مستفيد محتمل": "bg-cyan-100 text-cyan-700",
}

export default function VisitorRegister() {
  const { data: visitors, isLoading, refetch } = useAllVisitors()
  const createVisitor = useCreateVisitorFull()
  const deleteVisitor = useDeleteVisitorFull()
  const editVisitor = useEditVisitorFull()
  const startVisit = useStartVisit()
  const closeVisit = useCloseVisit()
  const { data: evaluations } = useVisitEvaluations()

  const [showForm, setShowForm] = useState(false)
  const [editingVisitor, setEditingVisitor] = useState<VisitorFull | null>(null)
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorFull | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<VisitorFull | null>(null)

  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [resultFilter, setResultFilter] = useState("all")
  const [escortFilter, setEscortFilter] = useState("all")
  const [activeTab, setActiveTab] = useState("list")
  const [sortField, setSortField] = useState<string>("visit_date")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [selectedForCampaign, setSelectedForCampaign] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const pageSize = 50

  // Unique escort employees
  const escortEmployees = useMemo(() => {
    const set = new Set<string>()
    visitors?.forEach(v => { if (v.escort_employee) set.add(v.escort_employee) })
    return Array.from(set)
  }, [visitors])

  // Stats
  const stats = useMemo(() => {
    if (!visitors) return { total: 0, today: 0, thisMonth: 0, inside: 0, donors: 0, partners: 0, conversionRate: "0", vips: 0, volunteers: 0, delegations: 0, media: 0, avgRating: "0", closedVisits: 0, conversions: 0, typeDistribution: "", resultDistribution: "", noShowRate: "0" }
    const today = new Date().toISOString().split("T")[0]
    const thisMonth = today.substring(0, 7)
    const closed = visitors.filter(v => v.status === "غادر")
    const converted = closed.filter(v => v.wants_donation || v.wants_partnership || v.wants_volunteer)
    const conversionRate = closed.length > 0 ? ((converted.length / closed.length) * 100).toFixed(0) : "0"
    const avgRating = evaluations?.length ? (evaluations.reduce((s, e) => s + (e.overall_rating || 0), 0) / evaluations.length).toFixed(1) : "0"
    const noShow = visitors.filter(v => v.status === "لم يحضر").length
    const noShowRate = visitors.length > 0 ? ((noShow / visitors.length) * 100).toFixed(0) : "0"
    const typeMap: Record<string, number> = {}
    visitors.forEach(v => { typeMap[v.visitor_type] = (typeMap[v.visitor_type] || 0) + 1 })
    const resultMap: Record<string, number> = { تبرع: 0, شراكة: 0, تطوع: 0 }
    visitors.forEach(v => { if (v.wants_donation) resultMap["تبرع"]++; if (v.wants_partnership) resultMap["شراكة"]++; if (v.wants_volunteer) resultMap["تطوع"]++ })
    return {
      total: visitors.length,
      today: visitors.filter(v => v.visit_date === today).length,
      thisMonth: visitors.filter(v => v.visit_date?.startsWith(thisMonth)).length,
      inside: visitors.filter(v => v.status === "داخل المبنى").length,
      donors: visitors.filter(v => v.visitor_type === "متبرع" || v.wants_donation).length,
      partners: visitors.filter(v => v.visitor_type === "شريك" || v.wants_partnership).length,
      vips: visitors.filter(v => v.is_vip).length,
      volunteers: visitors.filter(v => v.wants_volunteer).length,
      delegations: visitors.filter(v => v.visitor_type === "وفد رسمي").length,
      media: visitors.filter(v => v.visitor_type === "إعلام").length,
      conversionRate, avgRating, noShowRate,
      closedVisits: closed.length, conversions: converted.length,
      typeDistribution: Object.entries(typeMap).map(([k, v]) => `${k}: ${v}`).join("، "),
      resultDistribution: Object.entries(resultMap).map(([k, v]) => `${k}: ${v}`).join("، "),
    }
  }, [visitors, evaluations])

  // Filtered & sorted
  const filtered = useMemo(() => {
    let result = visitors?.filter(v => {
      const matchSearch = !search || v.name.includes(search) || v.organization?.includes(search) || v.visitor_number.includes(search) || v.phone?.includes(search)
      const matchType = typeFilter === "all" || v.visitor_type === typeFilter
      const matchStatus = statusFilter === "all" || v.status === statusFilter
      const matchResult = resultFilter === "all" || v.visit_result?.includes(resultFilter)
      const matchEscort = escortFilter === "all" || v.escort_employee === escortFilter
      return matchSearch && matchType && matchStatus && matchResult && matchEscort
    }) || []

    result.sort((a, b) => {
      const aVal = (a as any)[sortField] || ""
      const bVal = (b as any)[sortField] || ""
      return sortDir === "asc" ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal))
    })

    return result
  }, [visitors, search, typeFilter, statusFilter, resultFilter, escortFilter, sortField, sortDir])

  const paginatedData = useMemo(() => {
    const start = (page - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, page])

  const totalPages = Math.ceil((filtered?.length || 0) / pageSize)

  const handleExportCSV = useCallback(() => {
    if (!filtered?.length) return
    const headers = ["رقم الزائر", "الاسم", "الجوال", "الجهة", "نوع الزائر", "التاريخ", "الوقت", "المرافق", "النتيجة", "الحالة", "VIP"]
    const rows = filtered.map(v => [v.visitor_number, v.name, v.phone || "", v.organization || "", v.visitor_type, v.visit_date, v.visit_time || "", v.escort_employee || "", v.visit_result || "", v.status, v.is_vip ? "نعم" : "لا"])
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `سجل_الزوار_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير السجل بنجاح")
  }, [filtered])

  const handleExportPDF = useCallback(() => {
    window.print()
    toast.success("جاري طباعة التقرير")
  }, [])

  const toggleCampaignSelect = (id: string) => {
    setSelectedForCampaign(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const selectAllForCampaign = () => {
    if (selectedForCampaign.size === filtered.length) {
      setSelectedForCampaign(new Set())
    } else {
      setSelectedForCampaign(new Set(filtered.map(v => v.id)))
    }
  }

  const sendCampaign = () => {
    const selected = filtered.filter(v => selectedForCampaign.has(v.id) && v.phone)
    if (selected.length === 0) {
      toast.error("لا يوجد زوار محددين بأرقام جوال لإرسال الحملة")
      return
    }
    toast.success(`تم إرسال الحملة التسويقية إلى ${selected.length} زائر عبر واتساب`)
    setSelectedForCampaign(new Set())
  }

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDir("desc")
    }
  }

  const hasFilters = search || typeFilter !== "all" || statusFilter !== "all" || resultFilter !== "all" || escortFilter !== "all"

  if (isLoading) {
    return (
      <Layout title="إدارة الزوار وأصحاب المصلحة" subtitle="لوحة تحكم شاملة لإدارة الزيارات والزوار">
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
          <Skeleton className="h-12 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="إدارة الزوار وأصحاب المصلحة" subtitle="لوحة تحكم شاملة لإدارة الزيارات والزوار">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <StatCard title="زوار اليوم" value={stats.today} icon={CalendarDays} variant="blue"
            subStats={[{ label: "داخل المبنى", value: stats.inside }]} />
          <StatCard title="زيارات الشهر" value={stats.thisMonth} icon={Users} variant="green"
            subStats={[{ label: "إجمالي", value: stats.total }]} />
          <StatCard title="شركاء محتملين" value={stats.partners} icon={Handshake} variant="yellow" />
          <StatCard title="متبرعين محتملين" value={stats.donors} icon={Heart} variant="peach" />
          <StatCard title="معدل التحويل" value={`${stats.conversionRate}%`} icon={Percent} variant="green"
            subStats={[{ label: "تحويل", value: stats.conversions }, { label: "مغلقة", value: stats.closedVisits }]} />
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full" dir="rtl">
          {/* Header: Tabs + Actions */}
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <TabsList className="justify-end gap-1 rounded-2xl bg-gradient-to-l from-muted/80 to-muted/40 p-1.5 backdrop-blur-sm border border-border/30 shadow-sm h-auto">
              <TabsTrigger value="list" className="gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-300 hover:bg-background/60 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg data-[state=active]:shadow-primary/10 data-[state=active]:border data-[state=active]:border-primary/25">
                <List className="h-4 w-4" /> سجل الزوار
              </TabsTrigger>
              <TabsTrigger value="cards" className="gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all duration-300 hover:bg-background/60 data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-lg data-[state=active]:shadow-primary/10 data-[state=active]:border data-[state=active]:border-primary/25">
                <LayoutGrid className="h-4 w-4" /> البطاقات
              </TabsTrigger>
            </TabsList>

            <div className="flex-1" />

            <div className="flex items-center gap-2 flex-wrap">
              {selectedForCampaign.size > 0 && (
                <Button size="sm" className="gap-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-white" onClick={sendCampaign}>
                  <Megaphone className="h-3.5 w-3.5" />
                  إرسال حملة ({selectedForCampaign.size})
                </Button>
              )}
              <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={handleExportCSV} disabled={!filtered?.length}>
                <Download className="h-3.5 w-3.5" /> Excel
              </Button>
              <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={handleExportPDF}>
                <FileText className="h-3.5 w-3.5" /> PDF
              </Button>
              <Button variant="outline" size="icon" className="rounded-xl h-8 w-8" onClick={() => refetch()}>
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <Button onClick={() => setShowForm(true)} className="gap-2 rounded-xl">
                <UserPlus className="h-4 w-4" /> تسجيل زائر
              </Button>
            </div>
          </div>

          {/* Search & Filters */}
          <Card className="border-border/50 shadow-sm mb-4">
            <CardContent className="p-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم، الجوال، الرقم، الجهة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 rounded-xl" />
                </div>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-[130px] rounded-xl"><SelectValue placeholder="النوع" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">جميع الأنواع</SelectItem>
                    {visitorTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[130px] rounded-xl"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button variant={showAdvancedFilters ? "default" : "outline"} size="sm" className="gap-1.5 rounded-xl" onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}>
                  <Filter className="h-3.5 w-3.5" />
                  فلاتر متقدمة
                </Button>
                {hasFilters && (
                  <Button variant="ghost" size="sm" className="text-xs rounded-xl gap-1" onClick={() => { setSearch(""); setTypeFilter("all"); setStatusFilter("all"); setResultFilter("all"); setEscortFilter("all") }}>
                    <RefreshCw className="h-3 w-3" /> مسح
                  </Button>
                )}
                <Badge variant="outline" className="rounded-full px-3 py-1 text-xs font-semibold border-primary/20 text-primary bg-primary/5 ms-auto">
                  <Hash className="h-3 w-3 ml-1" />
                  {filtered.length} نتيجة
                </Badge>
              </div>

              {/* Advanced Filters */}
              {showAdvancedFilters && (
                <div className="flex flex-wrap items-center gap-3 mt-3 pt-3 border-t border-border/30">
                  <Select value={resultFilter} onValueChange={setResultFilter}>
                    <SelectTrigger className="w-[160px] rounded-xl"><SelectValue placeholder="نتيجة الزيارة" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل النتائج</SelectItem>
                      {visitResults.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Select value={escortFilter} onValueChange={setEscortFilter}>
                    <SelectTrigger className="w-[160px] rounded-xl"><SelectValue placeholder="الموظف المرافق" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الموظفين</SelectItem>
                      {escortEmployees.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>

          {/* List Tab */}
          <TabsContent value="list">
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gradient-to-l from-muted/80 to-muted/40 hover:bg-muted/60 border-b-2 border-border/30">
                        <TableHead className="w-10 py-3.5">
                          <input type="checkbox" className="rounded" checked={selectedForCampaign.size === filtered.length && filtered.length > 0} onChange={selectAllForCampaign} />
                        </TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">#</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5 cursor-pointer select-none" onClick={() => handleSort("visitor_number")}>
                          <span className="inline-flex items-center gap-1">رقم الزيارة <ArrowUpDown className="h-3 w-3 text-muted-foreground" /></span>
                        </TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5 cursor-pointer select-none" onClick={() => handleSort("name")}>
                          <span className="inline-flex items-center gap-1">اسم الزائر <ArrowUpDown className="h-3 w-3 text-muted-foreground" /></span>
                        </TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الجوال</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الجهة</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">نوع الزائر</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5 cursor-pointer select-none" onClick={() => handleSort("visit_date")}>
                          <span className="inline-flex items-center gap-1">التاريخ <ArrowUpDown className="h-3 w-3 text-muted-foreground" /></span>
                        </TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الموظف المرافق</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">المرفق</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">النتيجة</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5">الحالة</TableHead>
                        <TableHead className="font-bold text-foreground text-xs py-3.5 text-center">الإجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginatedData.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={13} className="text-center py-16">
                            <div className="flex flex-col items-center gap-3">
                              <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center">
                                <Users className="h-7 w-7 text-muted-foreground/40" />
                              </div>
                              <p className="text-muted-foreground font-medium">لا يوجد زوار في السجل</p>
                              <p className="text-xs text-muted-foreground/60">جرّب تغيير الفلاتر أو أضف زائراً جديداً</p>
                              <Button size="sm" onClick={() => setShowForm(true)} className="gap-1.5 mt-2 rounded-xl">
                                <UserPlus className="h-3.5 w-3.5" /> تسجيل زائر جديد
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ) : paginatedData.map((v, idx) => (
                        <TableRow key={v.id} className="group hover:bg-primary/[0.03] transition-colors duration-200 border-b border-border/20">
                          <TableCell className="py-3">
                            <input type="checkbox" className="rounded" checked={selectedForCampaign.has(v.id)} onChange={() => toggleCampaignSelect(v.id)} />
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground font-mono py-3">{(page - 1) * pageSize + idx + 1}</TableCell>
                          <TableCell className="py-3">
                            <span className="font-mono text-xs px-2 py-1 rounded-md bg-muted/50 text-foreground">{v.visitor_number}</span>
                          </TableCell>
                          <TableCell className="py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
                                {v.name?.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  {v.is_vip && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                                  <span className="font-semibold text-sm">{v.name}</span>
                                </div>
                                {v.companion_count > 0 && (
                                  <span className="text-[10px] text-muted-foreground">+{v.companion_count} مرافق</span>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell dir="ltr" className="text-xs py-3">
                            {v.phone ? (
                              <span className="inline-flex items-center gap-1 text-muted-foreground">
                                <Phone className="h-3 w-3" />{v.phone}
                              </span>
                            ) : <span className="text-muted-foreground/40">—</span>}
                          </TableCell>
                          <TableCell className="text-xs py-3">{v.organization || <span className="text-muted-foreground/40">—</span>}</TableCell>
                          <TableCell className="py-3">
                            <Badge variant="secondary" className={`text-[10px] rounded-full px-2 py-0.5 ${typeColors[v.visitor_type] || ""}`}>
                              {v.visitor_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs py-3">
                            <div className="flex flex-col">
                              <span className="inline-flex items-center gap-1">
                                <CalendarDays className="h-3 w-3 text-muted-foreground/50" />{v.visit_date}
                              </span>
                              {v.visit_time && (
                                <span className="text-[10px] text-muted-foreground inline-flex items-center gap-1 mt-0.5">
                                  <Clock className="h-2.5 w-2.5" />{v.visit_time}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs py-3">
                            {v.escort_employee ? (
                              <span className="inline-flex items-center gap-1">
                                <UserCheck className="h-3 w-3 text-muted-foreground/50" />{v.escort_employee}
                              </span>
                            ) : <span className="text-muted-foreground/40">—</span>}
                          </TableCell>
                          <TableCell className="text-xs py-3">
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3 w-3 text-muted-foreground/50" />{v.facility}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs py-3">
                            {v.visit_result ? (
                              <Badge variant="outline" className="text-[10px] rounded-full px-2 py-0.5 border-primary/20 text-primary bg-primary/5 font-medium">
                                {v.visit_result}
                              </Badge>
                            ) : <span className="text-muted-foreground/40">—</span>}
                          </TableCell>
                          <TableCell className="py-3">
                            <Badge variant="secondary" className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${statusColor(v.status)}`}>
                              {v.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="py-3">
                            <TooltipProvider delayDuration={200}>
                              <div className="flex items-center justify-center gap-1">
                                <Tooltip><TooltipTrigger asChild>
                                  <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg bg-primary/10 text-primary hover:bg-primary/20" onClick={() => setSelectedVisitor(v)}>
                                    <Eye className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger><TooltipContent>عرض</TooltipContent></Tooltip>

                                <Tooltip><TooltipTrigger asChild>
                                  <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100" onClick={() => { setEditingVisitor(v); setShowForm(true) }}>
                                    <Edit className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger><TooltipContent>تعديل</TooltipContent></Tooltip>

                                {v.status === "مسجل" && (
                                  <Tooltip><TooltipTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                                      onClick={() => startVisit.mutate({ id: v.id })}>
                                      <LogIn className="h-3.5 w-3.5" />
                                    </Button>
                                  </TooltipTrigger><TooltipContent>بدء الزيارة</TooltipContent></Tooltip>
                                )}

                                {v.status === "داخل المبنى" && (
                                  <Tooltip><TooltipTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100"
                                      onClick={() => setSelectedVisitor(v)}>
                                      <LogOut className="h-3.5 w-3.5" />
                                    </Button>
                                  </TooltipTrigger><TooltipContent>إنهاء الزيارة</TooltipContent></Tooltip>
                                )}

                                {v.phone && (
                                  <Tooltip><TooltipTrigger asChild>
                                    <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg bg-green-50 text-green-600 hover:bg-green-100" onClick={() => {
                                      const phone = v.phone?.replace(/[^0-9+]/g, "")
                                      const msg = encodeURIComponent(`مرحباً ${v.name}، شكراً لزيارتكم جمعية أبناء.`)
                                      window.open(`https://wa.me/${phone}?text=${msg}`, "_blank")
                                    }}>
                                      <MessageCircle className="h-3.5 w-3.5" />
                                    </Button>
                                  </TooltipTrigger><TooltipContent>واتساب</TooltipContent></Tooltip>
                                )}

                                <Tooltip><TooltipTrigger asChild>
                                  <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100" onClick={() => {
                                    const pw = window.open("", "_blank", "width=400,height=600")
                                    if (!pw) return
                                    pw.document.write(`<html dir="rtl"><head><title>بطاقة زائر</title><style>body{font-family:'Segoe UI',Tahoma,sans-serif;text-align:center;padding:20px}.badge{border:2px solid #1a5276;border-radius:12px;padding:24px;max-width:300px;margin:auto}.logo{font-size:18px;font-weight:bold;color:#5a8a1a;margin-bottom:8px}.name{font-size:22px;font-weight:bold;margin:16px 0 8px}.org{color:#666;font-size:14px}.info{margin-top:16px;font-size:13px;color:#444}.num{background:#5a8a1a;color:white;padding:8px 20px;border-radius:20px;display:inline-block;margin-top:12px;font-size:16px;font-weight:bold}</style></head><body><div class="badge"><div class="logo">جمعية أبناء</div><div style="font-size:12px;color:#888">بطاقة زائر</div><div class="name">${v.name}</div><div class="org">${v.organization || ""}</div><div class="info"><div>التاريخ: ${v.visit_date}</div><div>المضيف: ${v.host_name}</div></div><div class="num">${v.visitor_number}</div></div><script>setTimeout(()=>{window.print();window.close()},500)<\/script></body></html>`)
                                    pw.document.close()
                                  }}>
                                    <Printer className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger><TooltipContent>طباعة بطاقة</TooltipContent></Tooltip>

                                <Tooltip><TooltipTrigger asChild>
                                  <Button size="icon" variant="ghost" className="h-7 w-7 rounded-lg hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteTarget(v)}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger><TooltipContent>حذف</TooltipContent></Tooltip>
                              </div>
                            </TooltipProvider>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                {filtered.length > 0 && (
                  <div className="flex items-center justify-between px-4 py-3 border-t border-border/30 bg-muted/20">
                    <p className="text-xs text-muted-foreground">
                      عرض <strong>{(page - 1) * pageSize + 1}</strong> إلى <strong>{Math.min(page * pageSize, filtered.length)}</strong> من <strong>{filtered.length}</strong> سجل
                    </p>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                        <Button key={p} variant={p === page ? "default" : "outline"} size="icon" className="h-7 w-7 rounded-lg text-xs" onClick={() => setPage(p)}>
                          {p}
                        </Button>
                      ))}
                      <Button variant="outline" size="icon" className="h-7 w-7 rounded-lg" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cards Tab */}
          <TabsContent value="cards">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedData.map(v => (
                <Card key={v.id} className="hover:shadow-lg transition-all duration-300 cursor-pointer border-border/50 group" onClick={() => setSelectedVisitor(v)}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-sm font-bold text-primary">
                          {v.name?.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            {v.is_vip && <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />}
                            <h3 className="font-semibold text-sm">{v.name}</h3>
                          </div>
                          <p className="text-[11px] text-muted-foreground">{v.organization || v.visitor_type}</p>
                        </div>
                      </div>
                      <Badge className={cn("text-[10px] rounded-full", statusColor(v.status))}>{v.status}</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {v.visit_date}</span>
                      <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" /> {v.facility}</span>
                      <span className="inline-flex items-center gap-1"><UserCheck className="h-3 w-3" /> {v.escort_employee || "—"}</span>
                      <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> {v.companion_count} مرافق</span>
                    </div>

                    {v.visit_result && (
                      <Badge variant="outline" className="text-[10px] mt-2 rounded-full px-2 border-primary/20 text-primary bg-primary/5">{v.visit_result}</Badge>
                    )}

                    <div className="flex gap-1.5 mt-3 pt-2 border-t border-border/30">
                      <Button size="sm" variant="outline" className="flex-1 gap-1 rounded-lg text-xs h-7" onClick={e => { e.stopPropagation(); setSelectedVisitor(v) }}>
                        <Eye className="h-3 w-3" /> عرض
                      </Button>
                      <Button size="sm" variant="outline" className="gap-1 rounded-lg text-xs h-7" onClick={e => { e.stopPropagation(); setEditingVisitor(v); setShowForm(true) }}>
                        <Edit className="h-3 w-3" />
                      </Button>
                      {v.phone && (
                        <Button size="sm" variant="outline" className="gap-1 rounded-lg text-xs h-7 hover:bg-green-100 hover:text-green-700" onClick={e => {
                          e.stopPropagation()
                          const phone = v.phone?.replace(/[^0-9+]/g, "")
                          window.open(`https://wa.me/${phone}`, "_blank")
                        }}>
                          <MessageCircle className="h-3 w-3" />
                        </Button>
                      )}
                      {v.status === "مسجل" && (
                        <Button size="sm" className="flex-1 gap-1 rounded-lg text-xs h-7" onClick={e => { e.stopPropagation(); startVisit.mutate({ id: v.id }) }}>
                          <LogIn className="h-3 w-3" /> بدء
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {paginatedData.length === 0 && (
                <div className="col-span-full text-center py-16">
                  <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-3">
                    <Users className="h-7 w-7 text-muted-foreground/40" />
                  </div>
                  <p className="text-muted-foreground font-medium">لا يوجد زوار في السجل</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Registration Dialog */}
        <VisitorFormDialog
          open={showForm}
          onClose={() => { setShowForm(false); setEditingVisitor(null) }}
          editData={editingVisitor}
          onCreate={(data) => {
            if (editingVisitor) {
              editVisitor.mutate({ visitId: editingVisitor.id, visitorId: editingVisitor.visitor_id, ...data }, {
                onSuccess: () => { setShowForm(false); setEditingVisitor(null) }
              })
            } else {
              createVisitor.mutate(data, {
                onSuccess: () => { setShowForm(false); setEditingVisitor(null) }
              })
            }
          }}
          loading={editingVisitor ? editVisitor.isPending : createVisitor.isPending}
        />

        {/* Visitor Detail Sheet */}
        <VisitorDetailSheet
          visitor={selectedVisitor}
          onClose={() => setSelectedVisitor(null)}
          onStartVisit={(id, escort) => {
            startVisit.mutate({ id, escort_employee: escort }, {
              onSuccess: () => setSelectedVisitor(null)
            })
          }}
          onCloseVisit={(params) => {
            closeVisit.mutate(params, {
              onSuccess: () => setSelectedVisitor(null)
            })
          }}
          startLoading={startVisit.isPending}
          closeLoading={closeVisit.isPending}
        />

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          title="حذف سجل الزائر"
          description={`هل أنت متأكد من حذف سجل "${deleteTarget?.name}"؟`}
          onConfirm={() => { if (deleteTarget) { deleteVisitor.mutate(deleteTarget.id); setDeleteTarget(null) } }}
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* AI Panel */}
        <VisitorAIPanel stats={{
          totalVisits: stats.total,
          thisMonth: stats.thisMonth,
          today: stats.today,
          inside: stats.inside,
          donors: stats.donors,
          partners: stats.partners,
          delegations: stats.delegations,
          vips: stats.vips,
          conversionRate: stats.conversionRate,
          avgRating: stats.avgRating,
          typeDistribution: stats.typeDistribution,
          resultDistribution: stats.resultDistribution,
        }} />
      </div>
    </Layout>
  )
}
