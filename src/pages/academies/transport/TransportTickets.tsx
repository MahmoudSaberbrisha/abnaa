import { useState, useMemo } from "react"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { format } from "date-fns"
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
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { useAcademyTransportTickets } from "@/hooks/useAcademyTickets"
import {
  AlertTriangle, Search, Plus, CheckCircle2, XCircle, Clock, ShieldCheck,
  Sparkles, RotateCcw, Send, Ban, ThumbsUp, Phone, Bus, MapPin, Users,
  TrendingUp, Calendar as CalendarIcon, FileText, Megaphone, ArrowUpCircle
} from "lucide-react"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

// ─── Types ───
type TicketRecord = {
  id: string; type: string; title: string; description: string
  academy: string; route: string; driver: string; vehicle: string
  priority: "طارئ" | "عالي" | "عادي"; status: string
  reportedBy: string; assignedTo: string; date: string
  slaHours: number; elapsedHours: number
  resolution: string; escalationLevel: number
  workflowStep: number; closedDate: string
}

type ExceptionRecord = {
  id: string; type: string; studentName: string; studentId: string
  academy: string; route: string; reason: string
  approver: string; status: string; date: string
  approvedBy: string; phone: string; notes: string
  workflowStep: number
}

// ─── Workflow ───
const ticketWorkflow = [
  { key: "report", label: "بلاغ جديد", responsible: "المُبلّغ" },
  { key: "classify", label: "تصنيف وتوجيه", responsible: "مسؤول التشغيل" },
  { key: "process", label: "معالجة", responsible: "الجهة المختصة" },
  { key: "escalate", label: "تصعيد", responsible: "المشرف" },
  { key: "resolve", label: "حل وتوثيق", responsible: "المنفذ" },
  { key: "close", label: "إقفال", responsible: "مسؤول التشغيل" },
]

// ─── Default Exceptions (local only, no DB table) ───
const initExceptions = (): ExceptionRecord[] => [
  {
    id: "EX-TR-001", type: "تسليم مبكر", studentName: "عبدالله محمد الأحمد",
    studentId: "STD-001", academy: "أكاديمية البنين", route: "المسار الشمالي",
    reason: "طلب ولي الأمر تسليم الطالب في محطة مختلفة بسبب موعد طبي",
    approver: "ولي الأمر + مشرف", status: "معتمد", date: "2026-03-15",
    approvedBy: "محمد أحمد (والد)", phone: "0551234567", notes: "استثناء ليوم واحد فقط",
    workflowStep: 3,
  },
  {
    id: "EX-TR-002", type: "تغيير مسار", studentName: "نورة خالد السالم",
    studentId: "STD-002", academy: "أكاديمية البنات", route: "المسار الجنوبي",
    reason: "تغيير عنوان السكن مؤقتاً لمدة أسبوع",
    approver: "إدارة الأكاديمية", status: "بانتظار الاعتماد", date: "2026-03-15",
    approvedBy: "-", phone: "0559876543", notes: "من 15 إلى 22 مارس",
    workflowStep: 1,
  },
]

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "معتمد": "bg-emerald-100 text-emerald-700", "مغلق": "bg-slate-200 text-slate-700",
    "قيد المعالجة": "bg-blue-100 text-blue-700", "بانتظار الاعتماد": "bg-amber-100 text-amber-700",
    "مفتوح": "bg-rose-100 text-rose-700", "طارئ": "bg-rose-100 text-rose-700",
    "عالي": "bg-orange-100 text-orange-700", "عادي": "bg-sky-100 text-sky-700",
    "مرفوض": "bg-rose-100 text-rose-700", "تم الحل": "bg-emerald-100 text-emerald-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

export default function TransportTickets() {
  const { tickets: dbTickets, create: createTicketMut, update: updateTicketMut, remove: deleteTicketMut } = useAcademyTransportTickets()
  const tickets: TicketRecord[] = useMemo(() => dbTickets.map(t => ({
    id: t.id, type: t.category || "", title: t.title, description: t.description || "",
    academy: t.academy || "", route: t.route_name || "", driver: "", vehicle: "",
    priority: (t.priority || "عادي") as "طارئ" | "عالي" | "عادي", status: t.status || "مفتوح",
    reportedBy: t.reporter || "", assignedTo: t.assignee || "", date: t.created_at?.split("T")[0] || "",
    slaHours: t.sla_hours || 4, elapsedHours: 0,
    resolution: t.corrective_action || "", escalationLevel: t.escalation_level || 0,
    workflowStep: 0, closedDate: t.resolved_at || "",
  })), [dbTickets])
  const [exceptions, setExceptions] = useState<ExceptionRecord[]>(initExceptions)
  const [activeTab, setActiveTab] = useState("tickets")

  // Filters
  const [searchTerm, setSearchTerm] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [filterRoute, setFilterRoute] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined)
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined)

  // Detail / Dialogs
  const [selectedTicket, setSelectedTicket] = useState<TicketRecord | null>(null)
  const [selectedEx, setSelectedEx] = useState<ExceptionRecord | null>(null)
  const [showNewTicket, setShowNewTicket] = useState(false)
  const [showNewException, setShowNewException] = useState(false)

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // New Ticket Form
  const [newTicket, setNewTicket] = useState({
    type: "تأخر حافلة", title: "", description: "", academy: "أكاديمية البنين",
    route: "المسار الشمالي", priority: "عادي" as "طارئ" | "عالي" | "عادي", reportedBy: "",
  })

  // New Exception Form
  const [newException, setNewException] = useState({
    type: "تسليم مبكر", studentName: "", academy: "أكاديمية البنين",
    route: "المسار الشمالي", reason: "", phone: "",
  })

  // ─── Stats ───
  const openTickets = tickets.filter(t => t.status === "مفتوح").length
  const processingTickets = tickets.filter(t => t.status === "قيد المعالجة").length
  const pendingExceptions = exceptions.filter(e => e.status === "بانتظار الاعتماد").length
  const slaBreached = tickets.filter(t => t.elapsedHours >= t.slaHours && t.status !== "مغلق" && t.status !== "تم الحل").length
  const slaCompliance = tickets.length > 0
    ? Math.round(((tickets.length - slaBreached) / tickets.length) * 100)
    : 100

  // ─── Filter Logic ───
  const filteredTickets = useMemo(() => {
    let list = [...tickets]
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      list = list.filter(t => t.id.toLowerCase().includes(q) || t.title.includes(q) || t.driver.includes(q) || t.route.includes(q))
    }
    if (filterStatus !== "all") list = list.filter(t => t.status === filterStatus)
    if (filterPriority !== "all") list = list.filter(t => t.priority === filterPriority)
    if (filterAcademy !== "all") list = list.filter(t => t.academy === filterAcademy)
    if (filterRoute !== "all") list = list.filter(t => t.route === filterRoute)
    if (dateFrom) list = list.filter(t => new Date(t.date) >= dateFrom)
    if (dateTo) list = list.filter(t => new Date(t.date) <= dateTo)
    return list
  }, [tickets, searchTerm, filterStatus, filterPriority, filterAcademy, filterRoute, dateFrom, dateTo])

  const filteredExceptions = useMemo(() => {
    let list = [...exceptions]
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      list = list.filter(e => e.id.toLowerCase().includes(q) || e.studentName.includes(q) || e.route.includes(q))
    }
    if (filterStatus !== "all") list = list.filter(e => e.status === filterStatus)
    if (filterAcademy !== "all") list = list.filter(e => e.academy === filterAcademy)
    if (filterRoute !== "all") list = list.filter(e => e.route === filterRoute)
    return list
  }, [exceptions, searchTerm, filterStatus, filterAcademy, filterRoute])

  const resetFilters = () => {
    setSearchTerm(""); setFilterStatus("all"); setFilterPriority("all")
    setFilterAcademy("all"); setFilterRoute("all"); setDateFrom(undefined); setDateTo(undefined)
  }

  // ─── Ticket Actions ───
  const handleProcessTicket = (t: TicketRecord) => {
    if (t.status === "مغلق" || t.status === "تم الحل") { toast.info("البلاغ مغلق بالفعل"); return }
    updateTicketMut.mutate({ id: t.id, status: "قيد المعالجة" })
  }

  const handleEscalate = (t: TicketRecord) => {
    if (t.escalationLevel >= 3) { toast.error("تم الوصول للحد الأقصى من التصعيد"); return }
    const newLevel = Math.min(t.escalationLevel + 1, 3)
    const levels = ["المشرف المباشر", "مدير الإدارة", "المدير العام"]
    updateTicketMut.mutate({ id: t.id, escalation_level: newLevel, assignee: levels[newLevel - 1] || t.assignedTo })
  }

  const handleResolveTicket = (t: TicketRecord) => {
    if (t.status === "مغلق") { toast.info("البلاغ مغلق بالفعل"); return }
    updateTicketMut.mutate({ id: t.id, status: "تم الحل", resolved_at: new Date().toISOString() })
    if (selectedTicket?.id === t.id) setSelectedTicket(prev => prev ? { ...prev, status: "تم الحل", workflowStep: 4 } : null)
  }

  const handleCloseTicket = (t: TicketRecord) => {
    if (t.status === "مفتوح") { toast.error("لا يمكن إغلاق بلاغ لم تتم معالجته بعد"); return }
    updateTicketMut.mutate({ id: t.id, status: "مغلق", resolved_at: new Date().toISOString() })
    if (selectedTicket?.id === t.id) setSelectedTicket(prev => prev ? { ...prev, status: "مغلق", workflowStep: 5 } : null)
  }

  const handleResetTicket = (t: TicketRecord) => {
    updateTicketMut.mutate({ id: t.id, status: "مفتوح", escalation_level: 0, corrective_action: "", resolved_at: null })
  }

  const handleDeleteTicket = (t: TicketRecord) => {
    if (t.status === "مغلق") { toast.error("لا يمكن حذف بلاغ مغلق"); return }
    deleteTicketMut.mutate(t.id)
  }

  // ─── Exception Actions ───
  const handleApproveException = (ex: ExceptionRecord) => {
    if (ex.status === "معتمد") { toast.info("الاستثناء معتمد مسبقاً"); return }
    setExceptions(prev => prev.map(e => e.id === ex.id ? {
      ...e, status: "معتمد", workflowStep: 3, approvedBy: "مشرف الأكاديمية",
    } : e))
    toast.success(`تم اعتماد الاستثناء ${ex.id}`)
    if (selectedEx?.id === ex.id) setSelectedEx(prev => prev ? { ...prev, status: "معتمد", workflowStep: 3 } : null)
  }

  const handleRejectException = (ex: ExceptionRecord) => {
    if (ex.status === "مرفوض") { toast.info("الاستثناء مرفوض مسبقاً"); return }
    setExceptions(prev => prev.map(e => e.id === ex.id ? { ...e, status: "مرفوض", workflowStep: 0 } : e))
    toast.error(`تم رفض الاستثناء ${ex.id}`)
  }

  const handleDeleteException = (ex: ExceptionRecord) => {
    setExceptions(prev => prev.filter(e => e.id !== ex.id))
    toast.success(`تم حذف الاستثناء ${ex.id}`)
  }

  // ─── Create ───
  const handleCreateTicket = () => {
    if (!newTicket.title || !newTicket.reportedBy) { toast.error("يرجى تعبئة الحقول المطلوبة"); return }
    const slaMap = { "طارئ": 2, "عالي": 4, "عادي": 8 }
    createTicketMut.mutate({
      ticket_number: `TK-TR-${String(tickets.length + 1).padStart(3, "0")}`,
      title: newTicket.title, description: newTicket.description,
      academy: newTicket.academy, route_name: newTicket.route,
      priority: newTicket.priority, status: "مفتوح",
      reporter: newTicket.reportedBy, assignee: "مدير النقل",
      sla_hours: slaMap[newTicket.priority], category: newTicket.type,
    })
    setShowNewTicket(false)
    setNewTicket({ type: "تأخر حافلة", title: "", description: "", academy: "أكاديمية البنين", route: "المسار الشمالي", priority: "عادي", reportedBy: "" })
  }

  const handleCreateException = () => {
    if (!newException.studentName || !newException.reason) { toast.error("يرجى تعبئة الحقول المطلوبة"); return }
    const ex: ExceptionRecord = {
      id: `EX-TR-${String(exceptions.length + 1).padStart(3, "0")}`,
      ...newException, studentId: `STD-${String(exceptions.length + 10).padStart(3, "0")}`,
      approver: "إدارة الأكاديمية", status: "بانتظار الاعتماد", date: new Date().toISOString().split("T")[0],
      approvedBy: "-", notes: "", workflowStep: 0,
    }
    setExceptions(prev => [...prev, ex])
    toast.success(`تم تسجيل الاستثناء ${ex.id}`)
    setShowNewException(false)
    setNewException({ type: "تسليم مبكر", studentName: "", academy: "أكاديمية البنين", route: "المسار الشمالي", reason: "", phone: "" })
  }

  // ─── AI Analysis ───
  const handleAIAnalysis = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const payload = {
        tickets: tickets.map(t => ({ id: t.id, type: t.type, title: t.title, academy: t.academy, route: t.route, driver: t.driver, priority: t.priority, status: t.status, slaHours: t.slaHours, elapsedHours: t.elapsedHours, escalationLevel: t.escalationLevel })),
        exceptions: exceptions.map(e => ({ id: e.id, type: e.type, student: e.studentName, academy: e.academy, route: e.route, status: e.status })),
        summary: { total: tickets.length, open: openTickets, processing: processingTickets, slaCompliance: `${slaCompliance}%`, pendingExceptions, slaBreached },
      }
      const res = await fetch(`${SUPABASE_URL}/functions/v1/academy-tickets-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ data: payload }),
      })
      const json = await res.json()
      if (json.error) throw new Error(json.error)
      setAiResult(json.result)
    } catch (e: any) {
      setAiResult(`⚠️ خطأ: ${e.message}`)
      toast.error("فشل التحليل الذكي")
    } finally { setAiLoading(false) }
  }

  // ─── Print ───
  const getTicketPrintContent = (t: TicketRecord) => `
    <div class="info-grid"><div class="info-item"><div class="info-label">رقم البلاغ</div><div class="info-value">${t.id}</div></div>
    <div class="info-item"><div class="info-label">النوع</div><div class="info-value">${t.type}</div></div>
    <div class="info-item"><div class="info-label">الأكاديمية</div><div class="info-value">${t.academy}</div></div>
    <div class="info-item"><div class="info-label">المسار</div><div class="info-value">${t.route}</div></div>
    <div class="info-item"><div class="info-label">السائق</div><div class="info-value">${t.driver}</div></div>
    <div class="info-item"><div class="info-label">الأولوية</div><div class="info-value">${t.priority}</div></div></div>
    <table><tr><th>العنوان</th><td>${t.title}</td></tr><tr><th>الوصف</th><td>${t.description}</td></tr>
    <tr><th>الحالة</th><td>${t.status}</td></tr><tr><th>SLA</th><td>${t.elapsedHours}/${t.slaHours} ساعة</td></tr>
    <tr><th>مسند إلى</th><td>${t.assignedTo}</td></tr><tr><th>مستوى التصعيد</th><td>${t.escalationLevel}</td></tr>
    ${t.resolution ? `<tr><th>المعالجة</th><td>${t.resolution}</td></tr>` : ""}</table>`

  const getExceptionPrintContent = (ex: ExceptionRecord) => `
    <div class="info-grid"><div class="info-item"><div class="info-label">رقم الاستثناء</div><div class="info-value">${ex.id}</div></div>
    <div class="info-item"><div class="info-label">النوع</div><div class="info-value">${ex.type}</div></div>
    <div class="info-item"><div class="info-label">الطالب</div><div class="info-value">${ex.studentName}</div></div>
    <div class="info-item"><div class="info-label">الأكاديمية</div><div class="info-value">${ex.academy}</div></div></div>
    <table><tr><th>المسار</th><td>${ex.route}</td></tr><tr><th>السبب</th><td>${ex.reason}</td></tr>
    <tr><th>الحالة</th><td>${ex.status}</td></tr><tr><th>المعتمد</th><td>${ex.approvedBy}</td></tr></table>`

  const getRowBg = (status: string) => {
    if (status === "مغلق" || status === "تم الحل" || status === "معتمد") return "bg-emerald-50/40"
    if (status === "مفتوح" || status === "مرفوض") return "bg-red-50/40"
    if (status === "قيد المعالجة") return "bg-blue-50/40"
    if (status === "بانتظار الاعتماد") return "bg-amber-50/40"
    return ""
  }

  // ─── Shared Filter Bar ───
  const FilterBar = () => (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <div className="relative flex-1 min-w-[160px]">
        <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input placeholder="بحث..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pr-9 h-9 text-sm" />
      </div>
      <Select value={filterAcademy} onValueChange={setFilterAcademy}>
        <SelectTrigger className="w-[140px] h-9 text-xs"><SelectValue placeholder="الأكاديمية" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">كل الأكاديميات</SelectItem>
          <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
          <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
        </SelectContent>
      </Select>
      <Select value={filterRoute} onValueChange={setFilterRoute}>
        <SelectTrigger className="w-[140px] h-9 text-xs"><SelectValue placeholder="المسار" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">كل المسارات</SelectItem>
          <SelectItem value="المسار الشمالي">المسار الشمالي</SelectItem>
          <SelectItem value="المسار الجنوبي">المسار الجنوبي</SelectItem>
        </SelectContent>
      </Select>
      <Select value={filterStatus} onValueChange={setFilterStatus}>
        <SelectTrigger className="w-[130px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="all">كل الحالات</SelectItem>
          <SelectItem value="مفتوح">مفتوح</SelectItem>
          <SelectItem value="قيد المعالجة">قيد المعالجة</SelectItem>
          <SelectItem value="تم الحل">تم الحل</SelectItem>
          <SelectItem value="مغلق">مغلق</SelectItem>
          <SelectItem value="معتمد">معتمد</SelectItem>
          <SelectItem value="بانتظار الاعتماد">بانتظار الاعتماد</SelectItem>
          <SelectItem value="مرفوض">مرفوض</SelectItem>
        </SelectContent>
      </Select>
      {activeTab === "tickets" && (
        <Select value={filterPriority} onValueChange={setFilterPriority}>
          <SelectTrigger className="w-[120px] h-9 text-xs"><SelectValue placeholder="الأولوية" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الأولويات</SelectItem>
            <SelectItem value="طارئ">طارئ</SelectItem>
            <SelectItem value="عالي">عالي</SelectItem>
            <SelectItem value="عادي">عادي</SelectItem>
          </SelectContent>
        </Select>
      )}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("h-9 text-xs gap-1 w-[120px]", dateFrom && "text-foreground")}>
            <CalendarIcon className="h-3.5 w-3.5" />
            {dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من تاريخ"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
        </PopoverContent>
      </Popover>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("h-9 text-xs gap-1 w-[120px]", dateTo && "text-foreground")}>
            <CalendarIcon className="h-3.5 w-3.5" />
            {dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى تاريخ"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className={cn("p-3 pointer-events-auto")} />
        </PopoverContent>
      </Popover>
      <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1 text-xs"><RotateCcw className="h-3 w-3" /> إعادة</Button>
    </div>
  )

  return (
    <Layout title="بلاغات واستثناءات النقل" subtitle="إدارة البلاغات التشغيلية والاستثناءات ومتابعة SLA">
      <div className="space-y-5" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <StatCard title="بلاغات مفتوحة" value={openTickets} icon={AlertTriangle} variant="rose" subtitle="تحتاج معالجة" />
          <StatCard title="قيد المعالجة" value={processingTickets} icon={Clock} variant="blue" subtitle="جاري العمل" />
          <StatCard title="استثناءات معلّقة" value={pendingExceptions} icon={ShieldCheck} variant="amber" subtitle="بانتظار الاعتماد" />
          <StatCard title="تجاوز SLA" value={slaBreached} icon={ArrowUpCircle} variant="rose" subtitle="بحاجة تصعيد" />
          <StatCard title="التزام SLA" value={`${slaCompliance}%`} icon={TrendingUp} variant="green" subtitle="معدل الالتزام" />
        </div>

        <WorkflowMapButton title="خريطة تدفق البلاغات — من الإبلاغ إلى الإقفال" stages={ticketWorkflow} />

        {/* Main Tabs */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><Megaphone className="h-5 w-5 text-primary" /> بلاغات واستثناءات النقل</CardTitle>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleAIAnalysis} disabled={aiLoading} className="gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> {aiLoading ? "جارٍ التحليل..." : "تحليل ذكي"}
                </Button>
                {activeTab === "tickets" ? (
                  <Button size="sm" onClick={() => setShowNewTicket(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> بلاغ جديد</Button>
                ) : activeTab === "exceptions" ? (
                  <Button size="sm" onClick={() => setShowNewException(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> استثناء جديد</Button>
                ) : null}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
              <TabsList className="grid grid-cols-3 w-full mb-4">
                <TabsTrigger value="tickets" className="gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> البلاغات <Badge variant="secondary" className="mr-1 text-[10px] px-1.5">{tickets.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="exceptions" className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> الاستثناءات <Badge variant="secondary" className="mr-1 text-[10px] px-1.5">{exceptions.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="sla" className="gap-1">
                  <Clock className="h-3.5 w-3.5" /> SLA والتصعيد
                </TabsTrigger>
              </TabsList>

              {/* ══════════ Tickets Tab ══════════ */}
              <TabsContent value="tickets">
                <FilterBar />
                {filteredTickets.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <AlertTriangle className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">لا توجد بلاغات مطابقة</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>الرقم</TableHead><TableHead>النوع</TableHead><TableHead>العنوان</TableHead>
                      <TableHead>الأكاديمية</TableHead><TableHead>المسار</TableHead><TableHead>الأولوية</TableHead>
                      <TableHead>SLA</TableHead><TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {filteredTickets.map(t => (
                        <TableRow key={t.id} className={getRowBg(t.status)}>
                          <TableCell className="font-mono text-xs">{t.id}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px]">{t.type}</Badge></TableCell>
                          <TableCell className="text-sm font-medium max-w-[200px] truncate">{t.title}</TableCell>
                          <TableCell className="text-xs">{t.academy}</TableCell>
                          <TableCell className="text-xs">{t.route}</TableCell>
                          <TableCell>
                            <Badge className={statusColor(t.priority)}>
                              {t.priority === "طارئ" ? <AlertTriangle className="h-3 w-3 inline me-1" /> : null}{t.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col text-xs">
                              <span>{t.elapsedHours}/{t.slaHours} س</span>
                              <div className="w-14 h-1.5 bg-muted rounded-full mt-1">
                                <div className="h-full rounded-full transition-all" style={{
                                  width: `${Math.min((t.elapsedHours / t.slaHours) * 100, 100)}%`,
                                  backgroundColor: t.elapsedHours / t.slaHours > 0.8 ? "#ef4444" : t.elapsedHours / t.slaHours > 0.5 ? "#f59e0b" : "#10b981"
                                }} />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell><Badge className={statusColor(t.status)}>{t.status}</Badge></TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setSelectedTicket(t)}
                              onDelete={t.status !== "مغلق" ? () => handleDeleteTicket(t) : undefined}
                              hide={["edit", "attachments"]}
                              printConfig={{ title: `بلاغ نقل - ${t.id}`, formCode: "AC-TK", getContentHTML: () => getTicketPrintContent(t) }}
                              extraActions={[
                                ...(t.status === "مفتوح" ? [{ label: "بدء المعالجة", icon: <Send className="h-3.5 w-3.5" />, onClick: () => handleProcessTicket(t) }] : []),
                                ...(t.status !== "مغلق" && t.status !== "تم الحل" ? [{ label: "تصعيد", icon: <ArrowUpCircle className="h-3.5 w-3.5" />, onClick: () => handleEscalate(t) }] : []),
                                ...(t.status === "قيد المعالجة" ? [{ label: "حل البلاغ", icon: <ThumbsUp className="h-3.5 w-3.5" />, onClick: () => handleResolveTicket(t) }] : []),
                                ...(t.status === "تم الحل" ? [{ label: "إغلاق", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => handleCloseTicket(t) }] : []),
                                ...(t.status !== "مفتوح" ? [{ label: "إعادة فتح", icon: <RotateCcw className="h-3.5 w-3.5" />, onClick: () => handleResetTicket(t) }] : []),
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              {/* ══════════ Exceptions Tab ══════════ */}
              <TabsContent value="exceptions">
                <FilterBar />
                {filteredExceptions.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <ShieldCheck className="h-10 w-10 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">لا توجد استثناءات مطابقة</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead>الرقم</TableHead><TableHead>النوع</TableHead><TableHead>الطالب</TableHead>
                      <TableHead>الأكاديمية</TableHead><TableHead>المسار</TableHead><TableHead>السبب</TableHead>
                      <TableHead>الحالة</TableHead><TableHead>إجراءات</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {filteredExceptions.map(ex => (
                        <TableRow key={ex.id} className={getRowBg(ex.status)}>
                          <TableCell className="font-mono text-xs">{ex.id}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px]">{ex.type}</Badge></TableCell>
                          <TableCell className="text-sm font-medium">{ex.studentName}</TableCell>
                          <TableCell className="text-xs">{ex.academy}</TableCell>
                          <TableCell className="text-xs">{ex.route}</TableCell>
                          <TableCell className="max-w-[180px] truncate text-xs">{ex.reason}</TableCell>
                          <TableCell><Badge className={statusColor(ex.status)}>{ex.status}</Badge></TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setSelectedEx(ex)}
                              onDelete={() => handleDeleteException(ex)}
                              hide={["edit", "attachments"]}
                              printConfig={{ title: `استثناء نقل - ${ex.id}`, formCode: "AC-EX", getContentHTML: () => getExceptionPrintContent(ex) }}
                              extraActions={[
                                ...(ex.status === "بانتظار الاعتماد" ? [
                                  { label: "اعتماد", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => handleApproveException(ex) },
                                  { label: "رفض", icon: <Ban className="h-3.5 w-3.5" />, onClick: () => handleRejectException(ex), destructive: true },
                                ] : []),
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </TabsContent>

              {/* ══════════ SLA Tab ══════════ */}
              <TabsContent value="sla">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader><CardTitle className="text-sm flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> مستويات SLA والتصعيد</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        { label: "بلاغ طارئ", sla: "2 ساعات", level: "المستوى 1 → مدير النقل", color: "border-l-4 border-l-rose-400" },
                        { label: "بلاغ عالي الأولوية", sla: "4 ساعات", level: "المستوى 1 → مشرف السلامة", color: "border-l-4 border-l-orange-400" },
                        { label: "بلاغ عادي", sla: "8 ساعات", level: "المستوى 1 → المشرف المباشر", color: "border-l-4 border-l-sky-400" },
                        { label: "تصعيد تلقائي: تجاوز SLA", sla: "×1.5 من SLA", level: "المستوى 2 → مدير الإدارة", color: "border-l-4 border-l-amber-400" },
                        { label: "تصعيد نهائي: 24 ساعة", sla: "24 ساعة", level: "المستوى 3 → المدير العام", color: "border-l-4 border-l-red-500" },
                      ].map((s, i) => (
                        <div key={i} className={`p-3 rounded-lg bg-muted/30 space-y-1 ${s.color}`}>
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-medium">{s.label}</span>
                            <Badge variant="outline" className="text-[10px]">{s.sla}</Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground">{s.level}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader><CardTitle className="text-sm flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> مصفوفة اعتماد الاستثناءات</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {[
                        { type: "تسليم مبكر/متأخر", approver: "ولي الأمر + مشرف الأكاديمية", icon: "👨‍👦" },
                        { type: "تغيير مسار نقل", approver: "إدارة الأكاديمية + مشرف النقل", icon: "🔄" },
                        { type: "تغيير محطة توقف", approver: "مشرف النقل", icon: "📍" },
                        { type: "إعفاء من النقل", approver: "مدير الأكاديمية", icon: "🚫" },
                        { type: "استثناء أمني/طبي", approver: "مدير الأكاديمية + مشرف الأمن", icon: "🏥" },
                      ].map((s, i) => (
                        <div key={i} className="p-3 rounded-lg bg-muted/30 space-y-1">
                          <span className="text-sm font-medium">{s.icon} {s.type}</span>
                          <p className="text-[11px] text-muted-foreground">جهة الاعتماد: {s.approver}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="md:col-span-2">
                    <CardHeader><CardTitle className="text-sm flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" /> نقاط التحكم والرقابة</CardTitle></CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        {[
                          "التحقق من هوية المستلم المعتمد قبل التسليم",
                          "منع تسليم الطالب لغير المصرح لهم",
                          "تسجيل وقت الركوب والنزول آلياً",
                          "توثيق كل استثناء بالمبررات والموافقات",
                          "تصعيد تلقائي عند تجاوز SLA",
                          "تدقيق أسبوعي لجميع الاستثناءات",
                        ].map((c, i) => (
                          <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30">
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                            <span className="text-xs">{c}</span>
                            <Badge className="bg-emerald-100 text-emerald-700 ms-auto text-[10px] shrink-0">مفعّل</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* ─── Ticket Detail Sheet ─── */}
        <Sheet open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل البلاغ {selectedTicket?.id}</SheetTitle></SheetHeader>
            {selectedTicket && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {/* Workflow progress */}
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">0</span> مرحلة سير العمل</h3>
                    <div className="flex items-center gap-1 overflow-x-auto pb-2">
                      {ticketWorkflow.map((s, i) => (
                        <div key={s.key} className="flex items-center">
                          <div className={`flex flex-col items-center min-w-[60px] ${i <= selectedTicket.workflowStep ? "opacity-100" : "opacity-30"}`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold ${i <= selectedTicket.workflowStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                            <span className="text-[9px] font-bold mt-0.5">{s.label}</span>
                          </div>
                          {i < ticketWorkflow.length - 1 && <div className={`w-4 h-0.5 mx-0.5 mt-[-12px] ${i < selectedTicket.workflowStep ? "bg-primary" : "bg-muted"}`} />}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> بيانات البلاغ</h3>
                    {[["الرقم", selectedTicket.id], ["النوع", selectedTicket.type], ["العنوان", selectedTicket.title],
                      ["الأكاديمية", selectedTicket.academy], ["المسار", selectedTicket.route],
                      ["السائق", selectedTicket.driver || "—"], ["المركبة", selectedTicket.vehicle || "—"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> التتبع والمعالجة</h3>
                    <div className="flex justify-between border-b border-border/50 pb-1.5">
                      <span className="text-xs text-muted-foreground">الأولوية</span>
                      <Badge className={statusColor(selectedTicket.priority)}>{selectedTicket.priority}</Badge>
                    </div>
                    <div className="flex justify-between border-b border-border/50 pb-1.5">
                      <span className="text-xs text-muted-foreground">الحالة</span>
                      <Badge className={statusColor(selectedTicket.status)}>{selectedTicket.status}</Badge>
                    </div>
                    {[["SLA", `${selectedTicket.elapsedHours}/${selectedTicket.slaHours} ساعة`],
                      ["مسند إلى", selectedTicket.assignedTo], ["مقدم البلاغ", selectedTicket.reportedBy],
                      ["مستوى التصعيد", selectedTicket.escalationLevel.toString()],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                    {/* SLA bar */}
                    <div className="mt-2">
                      <div className="w-full h-2 bg-muted rounded-full">
                        <div className="h-full rounded-full transition-all" style={{
                          width: `${Math.min((selectedTicket.elapsedHours / selectedTicket.slaHours) * 100, 100)}%`,
                          backgroundColor: selectedTicket.elapsedHours / selectedTicket.slaHours > 0.8 ? "#ef4444" : "#10b981"
                        }} />
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {selectedTicket.elapsedHours >= selectedTicket.slaHours ? "⚠️ تم تجاوز SLA" : `متبقي ${(selectedTicket.slaHours - selectedTicket.elapsedHours).toFixed(1)} ساعة`}
                      </p>
                    </div>
                  </div>

                  {selectedTicket.description && (
                    <div className="form-container">
                      <h3 className="section-title"><span className="section-number">3</span> الوصف</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{selectedTicket.description}</p>
                    </div>
                  )}

                  {selectedTicket.resolution && (
                    <div className="summary-card">
                      <p className="text-xs font-bold mb-1">✅ المعالجة</p>
                      <p className="text-sm">{selectedTicket.resolution}</p>
                    </div>
                  )}

                  {selectedTicket.closedDate && (
                    <div className="summary-card">
                      <p className="text-xs font-bold mb-1">🔒 تم الإغلاق</p>
                      <p className="text-sm">تاريخ الإغلاق: {selectedTicket.closedDate}</p>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex flex-col gap-2">
                    {selectedTicket.status === "مفتوح" && (
                      <Button size="sm" className="w-full gap-1" onClick={() => handleProcessTicket(selectedTicket)}>
                        <Send className="h-4 w-4" /> بدء المعالجة
                      </Button>
                    )}
                    {selectedTicket.status === "قيد المعالجة" && (
                      <Button size="sm" className="w-full gap-1" onClick={() => handleResolveTicket(selectedTicket)}>
                        <ThumbsUp className="h-4 w-4" /> حل البلاغ
                      </Button>
                    )}
                    {selectedTicket.status === "تم الحل" && (
                      <Button size="sm" className="w-full gap-1" onClick={() => handleCloseTicket(selectedTicket)}>
                        <CheckCircle2 className="h-4 w-4" /> إغلاق نهائي
                      </Button>
                    )}
                    {selectedTicket.status !== "مغلق" && selectedTicket.status !== "تم الحل" && (
                      <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleEscalate(selectedTicket)}>
                        <ArrowUpCircle className="h-4 w-4" /> تصعيد (المستوى {selectedTicket.escalationLevel + 1})
                      </Button>
                    )}
                    {selectedTicket.status !== "مفتوح" && (
                      <Button size="sm" variant="ghost" className="w-full gap-1" onClick={() => handleResetTicket(selectedTicket)}>
                        <RotateCcw className="h-4 w-4" /> إعادة فتح
                      </Button>
                    )}
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── Exception Detail Sheet ─── */}
        <Sheet open={!!selectedEx} onOpenChange={() => setSelectedEx(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل الاستثناء {selectedEx?.id}</SheetTitle></SheetHeader>
            {selectedEx && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> بيانات الاستثناء</h3>
                    {[["الرقم", selectedEx.id], ["النوع", selectedEx.type], ["الطالب", selectedEx.studentName],
                      ["الأكاديمية", selectedEx.academy], ["المسار", selectedEx.route], ["التاريخ", selectedEx.date],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                  </div>
                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> التفاصيل والاعتماد</h3>
                    <div className="flex justify-between border-b border-border/50 pb-1.5">
                      <span className="text-xs text-muted-foreground">الحالة</span>
                      <Badge className={statusColor(selectedEx.status)}>{selectedEx.status}</Badge>
                    </div>
                    {[["السبب", selectedEx.reason], ["جهة الاعتماد", selectedEx.approver],
                      ["المعتمد", selectedEx.approvedBy], ["الهاتف", selectedEx.phone],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span><span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                    {selectedEx.notes && <p className="text-xs text-muted-foreground mt-2">📝 {selectedEx.notes}</p>}
                  </div>
                  {selectedEx.status === "بانتظار الاعتماد" && (
                    <div className="grid grid-cols-2 gap-2">
                      <Button size="sm" className="gap-1" onClick={() => handleApproveException(selectedEx)}>
                        <CheckCircle2 className="h-4 w-4" /> اعتماد
                      </Button>
                      <Button size="sm" variant="destructive" className="gap-1" onClick={() => handleRejectException(selectedEx)}>
                        <Ban className="h-4 w-4" /> رفض
                      </Button>
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ─── New Ticket Dialog ─── */}
        <Dialog open={showNewTicket} onOpenChange={setShowNewTicket}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle className="dialog-header-brand"><AlertTriangle className="h-5 w-5" /> بلاغ نقل جديد</DialogTitle></DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">1</span> بيانات البلاغ</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">النوع *</Label>
                      <Select value={newTicket.type} onValueChange={v => setNewTicket(p => ({ ...p, type: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="تأخر حافلة">تأخر حافلة</SelectItem>
                          <SelectItem value="عطل مركبة">عطل مركبة</SelectItem>
                          <SelectItem value="سلوك سائق">سلوك سائق</SelectItem>
                          <SelectItem value="سلامة طلاب">سلامة طلاب</SelectItem>
                          <SelectItem value="مسار خاطئ">مسار خاطئ</SelectItem>
                          <SelectItem value="أخرى">أخرى</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">الأولوية *</Label>
                      <Select value={newTicket.priority} onValueChange={v => setNewTicket(p => ({ ...p, priority: v as any }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="طارئ">🔴 طارئ (SLA: 2 ساعات)</SelectItem>
                          <SelectItem value="عالي">🟠 عالي (SLA: 4 ساعات)</SelectItem>
                          <SelectItem value="عادي">🔵 عادي (SLA: 8 ساعات)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">العنوان *</Label>
                    <Input value={newTicket.title} onChange={e => setNewTicket(p => ({ ...p, title: e.target.value }))} placeholder="وصف مختصر للبلاغ" />
                  </div>
                </div>
                <div className="form-container gold">
                  <h3 className="section-title gold"><span className="section-number gold">2</span> التفاصيل</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">الأكاديمية</Label>
                      <Select value={newTicket.academy} onValueChange={v => setNewTicket(p => ({ ...p, academy: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                          <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">المسار</Label>
                      <Select value={newTicket.route} onValueChange={v => setNewTicket(p => ({ ...p, route: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="المسار الشمالي">المسار الشمالي</SelectItem>
                          <SelectItem value="المسار الجنوبي">المسار الجنوبي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">مقدم البلاغ *</Label>
                    <Input value={newTicket.reportedBy} onChange={e => setNewTicket(p => ({ ...p, reportedBy: e.target.value }))} placeholder="اسم المُبلّغ" />
                  </div>
                  <div>
                    <Label className="text-xs">التفاصيل</Label>
                    <Textarea value={newTicket.description} onChange={e => setNewTicket(p => ({ ...p, description: e.target.value }))} placeholder="تفاصيل البلاغ..." />
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewTicket(false)}>إلغاء</Button>
              <Button onClick={handleCreateTicket} className="gap-1"><Megaphone className="h-4 w-4" /> إرسال البلاغ</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── New Exception Dialog ─── */}
        <Dialog open={showNewException} onOpenChange={setShowNewException}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle className="dialog-header-brand"><ShieldCheck className="h-5 w-5" /> استثناء نقل جديد</DialogTitle></DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">1</span> بيانات الاستثناء</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">النوع *</Label>
                      <Select value={newException.type} onValueChange={v => setNewException(p => ({ ...p, type: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="تسليم مبكر">تسليم مبكر</SelectItem>
                          <SelectItem value="تسليم متأخر">تسليم متأخر</SelectItem>
                          <SelectItem value="تغيير مسار">تغيير مسار</SelectItem>
                          <SelectItem value="تغيير محطة">تغيير محطة</SelectItem>
                          <SelectItem value="إعفاء من النقل">إعفاء من النقل</SelectItem>
                          <SelectItem value="استثناء طبي">استثناء طبي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">الأكاديمية</Label>
                      <Select value={newException.academy} onValueChange={v => setNewException(p => ({ ...p, academy: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                          <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">اسم الطالب *</Label>
                    <Input value={newException.studentName} onChange={e => setNewException(p => ({ ...p, studentName: e.target.value }))} placeholder="الاسم الكامل" />
                  </div>
                </div>
                <div className="form-container gold">
                  <h3 className="section-title gold"><span className="section-number gold">2</span> التفاصيل</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">المسار</Label>
                      <Select value={newException.route} onValueChange={v => setNewException(p => ({ ...p, route: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="المسار الشمالي">المسار الشمالي</SelectItem>
                          <SelectItem value="المسار الجنوبي">المسار الجنوبي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">رقم التواصل</Label>
                      <Input value={newException.phone} onChange={e => setNewException(p => ({ ...p, phone: e.target.value }))} placeholder="0551234567" />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">السبب *</Label>
                    <Textarea value={newException.reason} onChange={e => setNewException(p => ({ ...p, reason: e.target.value }))} placeholder="سبب الاستثناء بالتفصيل..." />
                  </div>
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewException(false)}>إلغاء</Button>
              <Button onClick={handleCreateException} className="gap-1"><ShieldCheck className="h-4 w-4" /> حفظ الاستثناء</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* AI Result Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="التحليل الذكي — بلاغات واستثناءات النقل" result={aiResult} loading={aiLoading} />
      </div>
    </Layout>
  )
}
