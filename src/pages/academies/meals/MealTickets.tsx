import { useState, useMemo } from "react"
import { format } from "date-fns"
import { ar } from "date-fns/locale"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { supabase } from "@/integrations/supabase/client"
import { useAcademyMealTickets } from "@/hooks/useAcademyTickets"
import {
  AlertTriangle, Search, Plus, CheckCircle2, Clock, ShieldCheck,
  Sparkles, TrendingUp, Calendar as CalendarIcon, Megaphone, ArrowUpCircle,
  Thermometer, XCircle, UtensilsCrossed, FileText, Printer
} from "lucide-react"

// ─── Workflow ───
const ticketWorkflow = [
  { key: "report", label: "بلاغ جديد", responsible: "المُبلّغ" },
  { key: "classify", label: "تصنيف وتوجيه", responsible: "مسؤول التشغيل" },
  { key: "process", label: "معالجة", responsible: "الجهة المختصة" },
  { key: "escalate", label: "تصعيد", responsible: "المشرف" },
  { key: "resolve", label: "حل وتوثيق", responsible: "المنفذ" },
  { key: "close", label: "إقفال", responsible: "مسؤول التشغيل" },
]

const ticketTypes = [
  "حرارة غير مطابقة", "نقص كمية", "جودة رديئة", "تأخر التوريد", "تلوث / جسم غريب",
  "عبوات تالفة", "عدم مطابقة للمواصفات",
]

type TicketRecord = {
  id: string; type: string; title: string; description: string
  academy: string; supplier: string; priority: "طارئ" | "عالي" | "عادي"
  status: string; reportedBy: string; assignedTo: string; date: string
  slaHours: number; elapsedHours: number; resolution: string
  escalationLevel: number; workflowStep: number
  temperature?: string; mealType?: string; actionTaken?: string
}

// ─── Data loaded from DB via hook ───

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "مفتوح": "bg-rose-100 text-rose-700", "قيد المعالجة": "bg-blue-100 text-blue-700",
    "تم الحل": "bg-emerald-100 text-emerald-700", "مغلق": "bg-slate-100 text-slate-700",
    "تم التصعيد": "bg-violet-100 text-violet-700", "مرفوض": "bg-orange-100 text-orange-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

const priorityColor = (p: string) => {
  const map: Record<string, string> = {
    "طارئ": "bg-rose-100 text-rose-700", "عالي": "bg-amber-100 text-amber-700", "عادي": "bg-blue-100 text-blue-700",
  }
  return map[p] || "bg-muted text-muted-foreground"
}

const emptyForm = {
  type: "", title: "", description: "", academy: "", supplier: "شركة الغذاء المتكامل",
  priority: "عادي" as const, reportedBy: "", assignedTo: "", date: format(new Date(), "yyyy-MM-dd"),
  mealType: "", temperature: "", actionTaken: "",
}

export default function MealTickets() {
  const { tickets: dbMealTickets, create: createMealTicketMut, update: updateMealTicketMut, remove: deleteMealTicketMut } = useAcademyMealTickets()
  const tickets: TicketRecord[] = useMemo(() => dbMealTickets.map(t => ({
    id: t.id, type: t.ticket_type || t.category || "", title: t.title, description: t.description || "",
    academy: t.academy || "", supplier: t.supplier || "", priority: (t.priority || "عادي") as "طارئ" | "عالي" | "عادي",
    status: t.status || "مفتوح", reportedBy: t.reporter || "", assignedTo: t.assignee || "",
    date: t.created_at?.split("T")[0] || "", slaHours: t.sla_hours || 4, elapsedHours: 0,
    resolution: t.corrective_action || "", escalationLevel: t.escalation_level || 0, workflowStep: 0,
    temperature: "", mealType: t.meal_date || "", actionTaken: "",
  })), [dbMealTickets])
  const [tab, setTab] = useState("tickets")
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined)
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined)
  const [selected, setSelected] = useState<TicketRecord | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [newForm, setNewForm] = useState(emptyForm)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  const filtered = useMemo(() => tickets.filter(t => {
    if (search && !t.title.includes(search) && !t.id.includes(search) && !t.reportedBy.includes(search)) return false
    if (filterStatus !== "all" && t.status !== filterStatus) return false
    if (filterPriority !== "all" && t.priority !== filterPriority) return false
    if (filterAcademy !== "all" && t.academy !== filterAcademy) return false
    if (filterType !== "all" && t.type !== filterType) return false
    if (dateFrom && new Date(t.date) < dateFrom) return false
    if (dateTo && new Date(t.date) > dateTo) return false
    return true
  }), [tickets, search, filterStatus, filterPriority, filterAcademy, filterType, dateFrom, dateTo])

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => t.status === "مفتوح").length,
    processing: tickets.filter(t => t.status === "قيد المعالجة").length,
    resolved: tickets.filter(t => t.status === "تم الحل" || t.status === "مغلق").length,
    escalated: tickets.filter(t => t.status === "تم التصعيد").length,
    slaBreached: tickets.filter(t => t.elapsedHours > t.slaHours).length,
    slaCompliance: tickets.length > 0 ? Math.round((tickets.filter(t => t.elapsedHours <= t.slaHours).length / tickets.length) * 100) : 100,
    avgResolutionTime: tickets.filter(t => t.status === "تم الحل").length > 0
      ? (tickets.filter(t => t.status === "تم الحل").reduce((s, t) => s + t.elapsedHours, 0) / tickets.filter(t => t.status === "تم الحل").length).toFixed(1)
      : "0",
  }), [tickets])

  const handleResolve = (t: TicketRecord) => {
    updateMealTicketMut.mutate({ id: t.id, status: "تم الحل", corrective_action: t.resolution || "تم المعالجة والتوثيق", resolved_at: new Date().toISOString() })
    if (selected?.id === t.id) setSelected(prev => prev ? { ...prev, status: "تم الحل", workflowStep: 4 } : null)
  }

  const handleClose = (t: TicketRecord) => {
    updateMealTicketMut.mutate({ id: t.id, status: "مغلق" })
    if (selected?.id === t.id) setSelected(prev => prev ? { ...prev, status: "مغلق", workflowStep: 5 } : null)
  }

  const handleEscalate = (t: TicketRecord) => {
    const newLevel = t.escalationLevel + 1
    updateMealTicketMut.mutate({ id: t.id, status: "تم التصعيد", escalation_level: newLevel })
    if (selected?.id === t.id) setSelected(prev => prev ? { ...prev, status: "تم التصعيد", escalationLevel: newLevel, workflowStep: 3 } : null)
  }

  const handleProcess = (t: TicketRecord) => {
    updateMealTicketMut.mutate({ id: t.id, status: "قيد المعالجة" })
    if (selected?.id === t.id) setSelected(prev => prev ? { ...prev, status: "قيد المعالجة", workflowStep: 2 } : null)
  }

  const handleSaveNew = () => {
    if (!newForm.type || !newForm.title || !newForm.academy || !newForm.reportedBy) {
      toast.error("يرجى تعبئة الحقول المطلوبة"); return
    }
    const slaMap: Record<string, number> = {
      "حرارة غير مطابقة": 2, "نقص كمية": 4, "جودة رديئة": 2,
      "تأخر التوريد": 1, "تلوث / جسم غريب": 0.5, "عبوات تالفة": 4, "عدم مطابقة للمواصفات": 2,
    }
    createMealTicketMut.mutate({
      ticket_number: `TK-ML-${String(tickets.length + 1).padStart(3, "0")}`,
      title: newForm.title, description: newForm.description,
      academy: newForm.academy, supplier: newForm.supplier,
      priority: newForm.priority, status: "مفتوح",
      reporter: newForm.reportedBy, assignee: newForm.assignedTo || "مشرف الجودة",
      sla_hours: slaMap[newForm.type] || 4, ticket_type: newForm.type, category: newForm.type,
      meal_date: newForm.date,
    })
    setShowNew(false); setNewForm(emptyForm)
  }

  const handleAI = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const { data, error } = await supabase.functions.invoke("academy-meals-ai", {
        body: { type: "ticket_analysis", context: { tickets, stats } }
      })
      if (error) { toast.error("حدث خطأ في التحليل"); setAiResult("فشل في الاتصال"); return }
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch { toast.error("فشل الاتصال"); setAiResult("فشل") }
    finally { setAiLoading(false) }
  }

  const handlePrint = (t: TicketRecord) => {
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>بلاغ تغذية - ${t.id}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold;width:30%}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .form-code{background:#f0f9f0;padding:4px 12px;border-radius:4px;font-size:12px;color:#1a5632}
    .priority-badge{display:inline-block;padding:2px 10px;border-radius:10px;font-size:12px;font-weight:bold}
    .sla-bar{height:8px;border-radius:4px;background:#e5e7eb;margin-top:4px}
    .sla-fill{height:100%;border-radius:4px}
    @media print{body{padding:20px}}</style></head>
    <body>
    <div class="header"><span class="logo">جمعية أبناء الخيرية</span><span class="form-code">AC-ML-04</span></div>
    <h1>بلاغ تغذية - ${t.id}</h1>
    <table>
    <tr><th>العنوان</th><td>${t.title}</td></tr>
    <tr><th>النوع</th><td>${t.type}</td></tr>
    <tr><th>نوع الوجبة</th><td>${t.mealType || "—"}</td></tr>
    <tr><th>الأكاديمية</th><td>${t.academy}</td></tr>
    <tr><th>المورد</th><td>${t.supplier}</td></tr>
    <tr><th>الأولوية</th><td>${t.priority}</td></tr>
    <tr><th>الحالة</th><td>${t.status}</td></tr>
    <tr><th>التاريخ</th><td>${t.date}</td></tr>
    <tr><th>المُبلّغ</th><td>${t.reportedBy}</td></tr>
    <tr><th>المُكلّف</th><td>${t.assignedTo}</td></tr>
    <tr><th>SLA</th><td>${t.elapsedHours}h / ${t.slaHours}h</td></tr>
    ${t.temperature ? `<tr><th>درجة الحرارة</th><td>${t.temperature}</td></tr>` : ""}
    <tr><th>الوصف</th><td>${t.description}</td></tr>
    ${t.resolution ? `<tr><th>الحل</th><td>${t.resolution}</td></tr>` : ""}
    ${t.actionTaken ? `<tr><th>الإجراء المتخذ</th><td>${t.actionTaken}</td></tr>` : ""}
    </table>
    <div style="margin-top:30px;display:flex;justify-content:space-between">
      <div style="text-align:center"><p>المُبلّغ</p><p style="margin-top:40px;border-top:1px solid #333;padding-top:5px">${t.reportedBy}</p></div>
      <div style="text-align:center"><p>المُكلّف</p><p style="margin-top:40px;border-top:1px solid #333;padding-top:5px">${t.assignedTo}</p></div>
      <div style="text-align:center"><p>مدير الأكاديمية</p><p style="margin-top:40px;border-top:1px solid #333;padding-top:5px">___________</p></div>
    </div></body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  // ─── SLA Matrix ───
  const slaMatrix = [
    { category: "حرارة غير مطابقة", sla: "2 ساعة", escalation: "مدير الأكاديمية", action: "إيقاف التوزيع فوراً", icon: <Thermometer className="h-4 w-4 text-rose-500" /> },
    { category: "نقص كمية", sla: "4 ساعات", escalation: "مشرف التغذية", action: "تعويض من المورد", icon: <UtensilsCrossed className="h-4 w-4 text-amber-500" /> },
    { category: "جودة رديئة", sla: "2 ساعة", escalation: "مدير الأكاديمية", action: "محضر رفض + إبلاغ المورد", icon: <XCircle className="h-4 w-4 text-orange-500" /> },
    { category: "تأخر التوريد", sla: "1 ساعة", escalation: "مسؤول المشتريات", action: "تفعيل خطة بديلة", icon: <Clock className="h-4 w-4 text-blue-500" /> },
    { category: "تلوث / جسم غريب", sla: "فوري", escalation: "المدير العام", action: "إيقاف + تحقيق + إبلاغ الجهات", icon: <AlertTriangle className="h-4 w-4 text-rose-600" /> },
    { category: "عبوات تالفة", sla: "4 ساعات", escalation: "مشرف التغذية", action: "رفض الشحنة + توثيق", icon: <FileText className="h-4 w-4 text-slate-500" /> },
    { category: "عدم مطابقة للمواصفات", sla: "2 ساعة", escalation: "مدير الأكاديمية", action: "محضر رفض + خصم مالي", icon: <ShieldCheck className="h-4 w-4 text-violet-500" /> },
  ]

  const renderWorkflowStepper = (step: number) => (
    <div className="flex items-center gap-1 my-4 overflow-x-auto pb-2">
      {ticketWorkflow.map((s, i) => (
        <div key={s.key} className="flex items-center">
          <div className={cn(
            "flex flex-col items-center min-w-[70px]",
          )}>
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all",
              i < step ? "bg-emerald-500 border-emerald-500 text-white"
                : i === step ? "bg-primary border-primary text-primary-foreground"
                  : "bg-muted border-border text-muted-foreground"
            )}>{i + 1}</div>
            <span className={cn("text-[9px] mt-1 text-center leading-tight", i <= step ? "text-foreground font-medium" : "text-muted-foreground")}>{s.label}</span>
            <span className="text-[8px] text-muted-foreground">{s.responsible}</span>
          </div>
          {i < ticketWorkflow.length - 1 && (
            <div className={cn("w-6 h-0.5 mt-[-16px]", i < step ? "bg-emerald-500" : "bg-border")} />
          )}
        </div>
      ))}
    </div>
  )

  return (
    <Layout title="بلاغات التغذية" subtitle="إدارة بلاغات الوجبات والجودة ومتابعة SLA">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق بلاغات التغذية (AC-ML-04)" stages={ticketWorkflow} />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="بلاغات مفتوحة" value={stats.open} icon={AlertTriangle} variant="rose" subtitle="بحاجة معالجة" />
          <StatCard title="قيد المعالجة" value={stats.processing} icon={Clock} variant="sky" subtitle="جارٍ العمل عليها" />
          <StatCard title="تم الحل / مغلق" value={stats.resolved} icon={CheckCircle2} variant="green" subtitle="مُعالجة ومُوثقة" />
          <StatCard title="التزام SLA" value={`${stats.slaCompliance}%`} icon={TrendingUp} variant="emerald" subtitle={`متوسط الحل: ${stats.avgResolutionTime}h`} />
        </div>

        <Tabs value={tab} onValueChange={setTab} dir="rtl">
          <TabsList className="grid grid-cols-2 w-full">
            <TabsTrigger value="tickets" className="gap-1 text-xs"><AlertTriangle className="h-3.5 w-3.5" /> البلاغات</TabsTrigger>
            <TabsTrigger value="sla" className="gap-1 text-xs"><ShieldCheck className="h-3.5 w-3.5" /> SLA والتصعيد</TabsTrigger>
          </TabsList>

          {/* ═══ Tickets Tab ═══ */}
          <TabsContent value="tickets">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-base flex items-center gap-2"><Megaphone className="h-5 w-5 text-primary" /> سجل البلاغات</CardTitle>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={handleAI} disabled={aiLoading} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل ذكي</Button>
                    <Button size="sm" onClick={() => setShowNew(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> بلاغ جديد</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {/* Filters */}
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <div className="relative flex-1 min-w-[160px]">
                    <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالرقم أو العنوان أو المُبلّغ..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
                  </div>
                  <Select value={filterAcademy} onValueChange={setFilterAcademy}>
                    <SelectTrigger className="w-[130px] h-9 text-xs"><SelectValue placeholder="الأكاديمية" /></SelectTrigger>
                    <SelectContent><SelectItem value="all">كل الأكاديميات</SelectItem><SelectItem value="أكاديمية البنين">البنين</SelectItem><SelectItem value="أكاديمية البنات">البنات</SelectItem></SelectContent>
                  </Select>
                  <Select value={filterType} onValueChange={setFilterType}>
                    <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue placeholder="نوع البلاغ" /></SelectTrigger>
                    <SelectContent><SelectItem value="all">كل الأنواع</SelectItem>{ticketTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[130px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                    <SelectContent><SelectItem value="all">كل الحالات</SelectItem><SelectItem value="مفتوح">مفتوح</SelectItem><SelectItem value="قيد المعالجة">قيد المعالجة</SelectItem><SelectItem value="تم الحل">تم الحل</SelectItem><SelectItem value="تم التصعيد">تم التصعيد</SelectItem><SelectItem value="مغلق">مغلق</SelectItem></SelectContent>
                  </Select>
                  <Select value={filterPriority} onValueChange={setFilterPriority}>
                    <SelectTrigger className="w-[110px] h-9 text-xs"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                    <SelectContent><SelectItem value="all">الكل</SelectItem><SelectItem value="طارئ">طارئ</SelectItem><SelectItem value="عالي">عالي</SelectItem><SelectItem value="عادي">عادي</SelectItem></SelectContent>
                  </Select>
                  <Popover>
                    <PopoverTrigger asChild><Button variant="outline" size="sm" className="h-9 gap-1 text-xs"><CalendarIcon className="h-3.5 w-3.5" />{dateFrom ? format(dateFrom, "MM/dd", { locale: ar }) : "من"}</Button></PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} /></PopoverContent>
                  </Popover>
                  <Popover>
                    <PopoverTrigger asChild><Button variant="outline" size="sm" className="h-9 gap-1 text-xs"><CalendarIcon className="h-3.5 w-3.5" />{dateTo ? format(dateTo, "MM/dd", { locale: ar }) : "إلى"}</Button></PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={setDateTo} /></PopoverContent>
                  </Popover>
                  {(search || filterStatus !== "all" || filterPriority !== "all" || filterAcademy !== "all" || filterType !== "all" || dateFrom || dateTo) && (
                    <Button variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground" onClick={() => { setSearch(""); setFilterStatus("all"); setFilterPriority("all"); setFilterAcademy("all"); setFilterType("all"); setDateFrom(undefined); setDateTo(undefined) }}>مسح الفلاتر</Button>
                  )}
                </div>

                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-xs">الرقم</TableHead><TableHead className="text-xs">النوع</TableHead><TableHead className="text-xs">العنوان</TableHead>
                    <TableHead className="text-xs">الأكاديمية</TableHead><TableHead className="text-xs">الأولوية</TableHead>
                    <TableHead className="text-xs">SLA</TableHead><TableHead className="text-xs">الحالة</TableHead><TableHead className="text-xs">إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد بلاغات مطابقة للفلاتر</TableCell></TableRow>
                    ) : filtered.map(t => {
                      const slaPct = Math.min((t.elapsedHours / t.slaHours) * 100, 100)
                      const slaBreached = t.elapsedHours > t.slaHours
                      return (
                        <TableRow key={t.id} className={cn(slaBreached && t.status === "مفتوح" && "bg-rose-50/50 dark:bg-rose-950/10")}>
                          <TableCell className="font-mono text-xs">{t.id}</TableCell>
                          <TableCell className="text-xs">{t.type}</TableCell>
                          <TableCell className="font-medium text-xs max-w-[200px] truncate">{t.title}</TableCell>
                          <TableCell className="text-xs">{t.academy}</TableCell>
                          <TableCell><Badge className={priorityColor(t.priority)}>{t.priority}</Badge></TableCell>
                          <TableCell>
                            <div className="w-20">
                              <Progress value={slaPct} className={cn("h-1.5", slaBreached ? "[&>div]:bg-rose-500" : slaPct > 75 ? "[&>div]:bg-amber-500" : "[&>div]:bg-emerald-500")} />
                              <span className={cn("text-[9px]", slaBreached ? "text-rose-600 font-bold" : "text-muted-foreground")}>{t.elapsedHours}h / {t.slaHours}h</span>
                            </div>
                          </TableCell>
                          <TableCell><Badge className={statusColor(t.status)}>{t.status}</Badge></TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setSelected(t)}
                              onPrint={() => handlePrint(t)}
                              extraActions={[
                                ...(t.status === "مفتوح" ? [{ label: "بدء المعالجة", icon: <Clock className="h-4 w-4 text-blue-500" />, onClick: () => handleProcess(t) }] : []),
                                ...(t.status !== "تم الحل" && t.status !== "مغلق" ? [
                                  { label: "حل البلاغ", icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, onClick: () => handleResolve(t) },
                                  { label: "تصعيد", icon: <ArrowUpCircle className="h-4 w-4 text-violet-500" />, onClick: () => handleEscalate(t) },
                                ] : []),
                                ...(t.status === "تم الحل" ? [{ label: "إقفال", icon: <ShieldCheck className="h-4 w-4 text-slate-500" />, onClick: () => handleClose(t) }] : []),
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                <div className="text-xs text-muted-foreground mt-2">إجمالي: {filtered.length} بلاغ من {tickets.length}</div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ SLA Tab ═══ */}
          <TabsContent value="sla">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-primary" /> مصفوفة SLA والتصعيد — بلاغات التغذية</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-xs">نوع البلاغ</TableHead><TableHead className="text-xs">وقت SLA</TableHead>
                    <TableHead className="text-xs">جهة التصعيد</TableHead><TableHead className="text-xs">الإجراء المطلوب</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {slaMatrix.map((s, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-medium text-sm flex items-center gap-2">{s.icon} {s.category}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">{s.sla}</Badge></TableCell>
                        <TableCell className="text-sm">{s.escalation}</TableCell>
                        <TableCell className="text-xs">{s.action}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ═══ Detail Sheet ═══ */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل البلاغ {selected?.id}</SheetTitle></SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-4 px-1" dir="rtl">
                  {renderWorkflowStepper(selected.workflowStep)}

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ["الرقم", selected.id], ["النوع", selected.type], ["نوع الوجبة", selected.mealType || "—"],
                      ["الأكاديمية", selected.academy], ["المورد", selected.supplier],
                      ["التاريخ", selected.date], ["المُبلّغ", selected.reportedBy], ["المُكلّف", selected.assignedTo],
                    ].map(([k, v]) => (
                      <div key={k} className="flex flex-col border-b pb-2">
                        <span className="text-xs text-muted-foreground">{k}</span>
                        <span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-3">
                    <div className="flex-1">
                      <span className="text-xs text-muted-foreground">الأولوية</span>
                      <div><Badge className={priorityColor(selected.priority)}>{selected.priority}</Badge></div>
                    </div>
                    <div className="flex-1">
                      <span className="text-xs text-muted-foreground">الحالة</span>
                      <div><Badge className={statusColor(selected.status)}>{selected.status}</Badge></div>
                    </div>
                    <div className="flex-1">
                      <span className="text-xs text-muted-foreground">SLA</span>
                      <div>
                        <Progress value={Math.min((selected.elapsedHours / selected.slaHours) * 100, 100)} className={cn("h-2 mt-1", selected.elapsedHours > selected.slaHours ? "[&>div]:bg-rose-500" : "[&>div]:bg-emerald-500")} />
                        <span className="text-[10px] text-muted-foreground">{selected.elapsedHours}h / {selected.slaHours}h</span>
                      </div>
                    </div>
                  </div>

                  {selected.temperature && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg text-sm flex items-center gap-2">
                      <Thermometer className="h-4 w-4 text-amber-600" /> <strong>درجة الحرارة المسجلة:</strong> {selected.temperature}
                    </div>
                  )}

                  <div className="p-3 bg-muted/30 rounded-lg text-sm"><strong>الوصف:</strong> {selected.description}</div>
                  {selected.resolution && <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg text-sm"><strong>الحل:</strong> {selected.resolution}</div>}
                  {selected.actionTaken && <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg text-sm"><strong>الإجراء المتخذ:</strong> {selected.actionTaken}</div>}

                  {selected.escalationLevel > 0 && (
                    <div className="p-3 bg-violet-50 dark:bg-violet-950/30 rounded-lg text-sm flex items-center gap-2">
                      <ArrowUpCircle className="h-4 w-4 text-violet-600" /> <strong>مستوى التصعيد:</strong> {selected.escalationLevel}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-3">
                    {selected.status === "مفتوح" && <Button size="sm" variant="outline" className="gap-1" onClick={() => handleProcess(selected)}><Clock className="h-4 w-4" /> بدء المعالجة</Button>}
                    {selected.status !== "تم الحل" && selected.status !== "مغلق" && (
                      <>
                        <Button size="sm" className="gap-1" onClick={() => handleResolve(selected)}><CheckCircle2 className="h-4 w-4" /> حل البلاغ</Button>
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => handleEscalate(selected)}><ArrowUpCircle className="h-4 w-4" /> تصعيد</Button>
                      </>
                    )}
                    {selected.status === "تم الحل" && <Button size="sm" variant="outline" className="gap-1" onClick={() => handleClose(selected)}><ShieldCheck className="h-4 w-4" /> إقفال</Button>}
                    <Button size="sm" variant="ghost" className="gap-1" onClick={() => handlePrint(selected)}><Printer className="h-4 w-4" /> طباعة</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ═══ New Ticket Dialog ═══ */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader className="dialog-header-brand"><DialogTitle>بلاغ تغذية جديد</DialogTitle></DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-3 p-1" dir="rtl">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>النوع <span className="text-rose-500">*</span></Label>
                    <Select value={newForm.type} onValueChange={v => setNewForm(p => ({ ...p, type: v }))}>
                      <SelectTrigger><SelectValue placeholder="اختر النوع" /></SelectTrigger>
                      <SelectContent>{ticketTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>الأولوية <span className="text-rose-500">*</span></Label>
                    <Select value={newForm.priority} onValueChange={(v: any) => setNewForm(p => ({ ...p, priority: v }))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="طارئ">طارئ</SelectItem><SelectItem value="عالي">عالي</SelectItem><SelectItem value="عادي">عادي</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>الأكاديمية <span className="text-rose-500">*</span></Label>
                    <Select value={newForm.academy} onValueChange={v => setNewForm(p => ({ ...p, academy: v }))}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent><SelectItem value="أكاديمية البنين">البنين</SelectItem><SelectItem value="أكاديمية البنات">البنات</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>نوع الوجبة</Label>
                    <Select value={newForm.mealType} onValueChange={v => setNewForm(p => ({ ...p, mealType: v }))}>
                      <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                      <SelectContent><SelectItem value="فطور">فطور</SelectItem><SelectItem value="غداء">غداء</SelectItem><SelectItem value="عشاء">عشاء</SelectItem><SelectItem value="وجبة خفيفة">وجبة خفيفة</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div><Label>التاريخ</Label><Input type="date" value={newForm.date} onChange={e => setNewForm(p => ({ ...p, date: e.target.value }))} /></div>
                  <div><Label>درجة الحرارة</Label><Input placeholder="مثال: 58°C" value={newForm.temperature} onChange={e => setNewForm(p => ({ ...p, temperature: e.target.value }))} /></div>
                </div>
                <div><Label>العنوان <span className="text-rose-500">*</span></Label><Input placeholder="عنوان البلاغ" value={newForm.title} onChange={e => setNewForm(p => ({ ...p, title: e.target.value }))} /></div>
                <div><Label>المُبلّغ <span className="text-rose-500">*</span></Label><Input placeholder="اسم المُبلّغ" value={newForm.reportedBy} onChange={e => setNewForm(p => ({ ...p, reportedBy: e.target.value }))} /></div>
                <div><Label>المُكلّف</Label><Input placeholder="الجهة المُكلّفة بالمعالجة" value={newForm.assignedTo} onChange={e => setNewForm(p => ({ ...p, assignedTo: e.target.value }))} /></div>
                <div><Label>الوصف</Label><Textarea placeholder="وصف تفصيلي للبلاغ..." value={newForm.description} onChange={e => setNewForm(p => ({ ...p, description: e.target.value }))} /></div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowNew(false); setNewForm(emptyForm) }}>إلغاء</Button>
              <Button onClick={handleSaveNew}>حفظ البلاغ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} loading={aiLoading} result={aiResult} title="تحليل ذكي — بلاغات التغذية" />
      </div>
    </Layout>
  )
}
