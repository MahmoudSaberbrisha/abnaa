// cache-bust
import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import {
  AlertTriangle, Plus, Search, FileText, Clock, CheckCircle2, XCircle, Eye, Shield,
  UserCheck, ClipboardCheck, Archive, ArrowLeft, Printer, Users, MapPin, Calendar,
  Flame, Droplets, AlertOctagon, HardHat, Siren, ImagePlus, X, Paperclip, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildSignaturesHTML, buildTableHTML } from "@/components/PrintFormView"
import { useIncidentReports, useAddIncidentReport } from "@/hooks/useFacilitiesData"
// ─── Types ───
type IncidentType = "حادث" | "إصابة" | "مخالفة سلامة" | "حريق" | "تسرب" | "أخرى"
type Severity = "حرج" | "عالي" | "متوسط" | "بسيط"
type IncidentStatus = "إبلاغ" | "تسجيل وتقييد أولي" | "إجراءات فورية" | "تحقيق وتوصيات" | "اعتماد وإقفال"

interface IncidentApproval {
  stage: string
  name: string
  role: string
  date: string
  signed: boolean
}

interface Incident {
  id: string
  formNumber: "D4"
  // 1-بيانات النموذج الأساسية
  reportNumber: string
  date: string
  time: string
  location: string
  facility: string
  // 2-نوع الحالة
  type: IncidentType
  severity: Severity
  // 3-الوصف
  description: string
  // 4-الأطراف/الشهود
  reportedBy: string
  injuredPerson?: string
  injuryType?: string
  witnesses: string
  // 5-الإجراءات الفورية
  immediateAction: string
  // 6-الصور/المرفقات
  attachments: string[]
  // 7-التوصيات ومنع التكرار
  rootCause?: string
  correctiveAction?: string
  preventiveRecommendation?: string
  // 8-الاعتمادات
  approvals: IncidentApproval[]
  // 9-سير العمل
  status: IncidentStatus
  closedDate?: string
  // 10-ملاحظات
  notes?: string
}

// ─── Workflow Steps (D4) ───
const d4WorkflowSteps = [
  { key: "إبلاغ", label: "الإبلاغ", role: "أي موظف", icon: Siren, color: "bg-destructive" },
  { key: "تسجيل وتقييد أولي", label: "تسجيل وتقييد أولي", role: "مسؤول السلامة/التشغيل", icon: FileText, color: "bg-warning" },
  { key: "إجراءات فورية", label: "إجراءات فورية", role: "المنفذ", icon: HardHat, color: "bg-warning" },
  { key: "تحقيق وتوصيات", label: "تحقيق وتوصيات", role: "السلامة", icon: Search, color: "bg-info" },
  { key: "اعتماد وإقفال", label: "اعتماد وإقفال", role: "المشرف", icon: Archive, color: "bg-success" },
]

// ─── Workflow Map (Horizontal) ───
function WorkflowMap({ currentStep }: { currentStep: IncidentStatus }) {
  const currentIdx = d4WorkflowSteps.findIndex(s => s.key === currentStep)




  return (
    <div className="w-full overflow-x-auto py-3">
      <div className="flex items-center justify-center gap-0 min-w-fit mx-auto">
        {d4WorkflowSteps.map((step, i) => {
          const done = i <= currentIdx
          const active = i === currentIdx
          const Icon = step.icon
          return (
            <div key={step.key} className="flex items-center">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: i * 0.06 }}
                className="flex flex-col items-center gap-1 min-w-[100px]"
              >
                <div className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap",
                  done ? (active ? "bg-primary text-primary-foreground shadow-md" : "bg-success/80 text-success-foreground") : "bg-muted text-muted-foreground"
                )}>
                  <Icon className="h-3.5 w-3.5" />
                  {step.label}
                </div>
                <span className="text-[10px] text-muted-foreground text-center leading-tight">{step.role}</span>
                <span className="text-[10px] font-mono text-muted-foreground">{i + 1}</span>
              </motion.div>
              {i < d4WorkflowSteps.length - 1 && (
                <div className={cn("w-6 h-[2px] mx-1 shrink-0", done ? "bg-primary" : "bg-muted-foreground/20")} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Mock Data ───
const initialIncidents: Incident[] = [
  {
    id: "D4-001", formNumber: "D4", reportNumber: "INC-2026-001",
    type: "إصابة", severity: "متوسط",
    description: "أصيب عامل الصيانة بجرح في اليد أثناء استبدال فلتر التكييف بسبب عدم ارتداء قفازات الحماية",
    facility: "المبنى الرئيسي", location: "الطابق الثاني - غرفة التكييف",
    date: "2026-02-20", time: "10:30",
    reportedBy: "م. سلطان الشهري",
    injuredPerson: "فهد العمري", injuryType: "جرح في اليد",
    witnesses: "أحمد الفهد",
    immediateAction: "إسعافات أولية + نقل للمستشفى",
    rootCause: "عدم ارتداء معدات الوقاية الشخصية",
    correctiveAction: "تعميم إلزامي بارتداء القفازات + تدريب سلامة",
    preventiveRecommendation: "تنفيذ برنامج تدريبي شهري على السلامة المهنية",
    attachments: [],
    approvals: [
      { stage: "إبلاغ", name: "م. سلطان الشهري", role: "المبلّغ", date: "2026-02-20", signed: true },
      { stage: "تسجيل وتقييد أولي", name: "أ. خالد المنصور", role: "مسؤول السلامة/التشغيل", date: "2026-02-20", signed: true },
      { stage: "إجراءات فورية", name: "م. فهد", role: "المنفذ", date: "2026-02-21", signed: true },
      { stage: "تحقيق وتوصيات", name: "لجنة السلامة", role: "السلامة", date: "2026-02-23", signed: true },
      { stage: "اعتماد وإقفال", name: "م. سعد", role: "المشرف", date: "2026-02-25", signed: true },
    ],
    status: "اعتماد وإقفال", closedDate: "2026-02-25",
  },
  {
    id: "D4-002", formNumber: "D4", reportNumber: "INC-2026-002",
    type: "مخالفة سلامة", severity: "حرج",
    description: "تم اكتشاف مواد تنظيف كيميائية مخزنة بدون تهوية مناسبة في المستودع الفرعي",
    facility: "مبنى الأكاديمية", location: "المستودع الفرعي",
    date: "2026-02-25", time: "14:00",
    reportedBy: "أ. نورة السعيد",
    witnesses: "م. عبدالله",
    immediateAction: "نقل المواد فوراً لمكان مناسب",
    attachments: [],
    approvals: [
      { stage: "إبلاغ", name: "أ. نورة السعيد", role: "المبلّغة", date: "2026-02-25", signed: true },
      { stage: "تسجيل وتقييد أولي", name: "أ. خالد المنصور", role: "مسؤول السلامة/التشغيل", date: "2026-02-25", signed: true },
    ],
    status: "إجراءات فورية",
  },
  {
    id: "D4-003", formNumber: "D4", reportNumber: "INC-2026-003",
    type: "حادث", severity: "بسيط",
    description: "انزلق أحد الزوار في الممر الرئيسي بسبب أرضية مبللة بدون لافتة تحذيرية",
    facility: "المبنى الرئيسي", location: "الممر الرئيسي - الطابق الأرضي",
    date: "2026-02-27", time: "09:15",
    reportedBy: "حارس الأمن",
    witnesses: "موظف الاستقبال",
    immediateAction: "وضع لافتات تحذير + تجفيف الأرضية",
    attachments: [],
    approvals: [
      { stage: "إبلاغ", name: "حارس الأمن", role: "المبلّغ", date: "2026-02-27", signed: true },
    ],
    status: "تسجيل وتقييد أولي",
  },
  {
    id: "D4-004", formNumber: "D4", reportNumber: "INC-2026-004",
    type: "حريق", severity: "حرج",
    description: "اندلاع حريق صغير في غرفة الكهرباء بسبب ماس كهربائي في لوحة التوزيع",
    facility: "المبنى الرئيسي", location: "غرفة الكهرباء - الطابق السفلي",
    date: "2026-02-28", time: "08:45",
    reportedBy: "م. ماجد العتيبي",
    witnesses: "فني الكهرباء أحمد",
    immediateAction: "إخلاء الطابق + استخدام طفاية CO2 + إبلاغ الدفاع المدني",
    attachments: [],
    approvals: [
      { stage: "إبلاغ", name: "م. ماجد العتيبي", role: "المبلّغ", date: "2026-02-28", signed: true },
    ],
    status: "إبلاغ",
  },
]

const severityConfig: Record<Severity, { color: string; bg: string; icon: typeof AlertTriangle }> = {
  "حرج": { color: "text-destructive", bg: "bg-destructive text-destructive-foreground", icon: AlertOctagon },
  "عالي": { color: "text-warning", bg: "bg-warning text-warning-foreground", icon: AlertTriangle },
  "متوسط": { color: "text-info", bg: "bg-info/80 text-info-foreground", icon: AlertTriangle },
  "بسيط": { color: "text-muted-foreground", bg: "bg-muted text-muted-foreground", icon: AlertTriangle },
}

const typeIcon: Record<IncidentType, typeof AlertTriangle> = {
  "حادث": AlertTriangle,
  "إصابة": HardHat,
  "مخالفة سلامة": Shield,
  "حريق": Flame,
  "تسرب": Droplets,
  "أخرى": AlertOctagon,
}

const statusStepIndex = (s: IncidentStatus) => d4WorkflowSteps.findIndex(st => st.key === s)

export default function IncidentReport() {
  const incidentsQuery = useIncidentReports()
  const addIncident = useAddIncidentReport()
  const [incidents, setIncidents] = useState(initialIncidents)

  useEffect(() => {
    if (incidentsQuery.data && incidentsQuery.data.length > 0) {
      const dbIncidents: Incident[] = incidentsQuery.data.map((r: any) => ({
        id: r.report_number || r.id.slice(0, 8),
        formNumber: "D4" as const,
        reportNumber: r.report_number || r.id.slice(0, 8),
        date: r.incident_date?.split("T")?.[0] || r.created_at?.split("T")[0] || "",
        time: r.incident_time || "",
        location: r.location || r.location_detail || "",
        facility: r.facility || "",
        type: (r.incident_type || "حادث") as IncidentType,
        severity: (r.severity || "متوسط") as Severity,
        description: r.description || "",
        reportedBy: r.reporter || r.reported_by || "",
        injuredPerson: r.injured_person || "",
        injuryType: r.injury_type || "",
        witnesses: Array.isArray(r.witnesses) ? r.witnesses.join("، ") : (r.witnesses || ""),
        immediateAction: r.immediate_action || "",
        attachments: Array.isArray(r.attachments) ? r.attachments : [],
        rootCause: r.root_cause || "",
        correctiveAction: Array.isArray(r.corrective_actions) ? r.corrective_actions.join("، ") : (r.corrective_actions || ""),
        preventiveRecommendation: r.preventive_recommendation || r.preventive_measures || "",
        approvals: Array.isArray(r.approvals) ? r.approvals : [],
        status: (r.status || "إبلاغ") as IncidentStatus,
        closedDate: r.closed_date || "",
        notes: r.notes || "",
      }))
      setIncidents(dbIncidents)
    }
  }, [incidentsQuery.data])
  const [showNewIncident, setShowNewIncident] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterSeverity, setFilterSeverity] = useState("all")
  const [activeTab, setActiveTab] = useState("register")

  // New form approval workflow
  const [formApprovalStage, setFormApprovalStage] = useState(0)
  const [formApprovals, setFormApprovals] = useState<{ name: string; date: string }[]>([])
  // File attachments (local blob URLs)
  const [newIncidentFiles, setNewIncidentFiles] = useState<{ file: File; preview: string }[]>([])

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return
    const newFiles = Array.from(files).slice(0, 10 - newIncidentFiles.length).map(file => ({
      file,
      preview: URL.createObjectURL(file),
    }))
    setNewIncidentFiles(prev => [...prev, ...newFiles])
  }

  const removeFile = (index: number) => {
    setNewIncidentFiles(prev => {
      const updated = [...prev]
      URL.revokeObjectURL(updated[index].preview)
      updated.splice(index, 1)
      return updated
    })
  }

  const stats = useMemo(() => ({
    total: incidents.length,
    open: incidents.filter(i => statusStepIndex(i.status) < 4).length,
    investigating: incidents.filter(i => i.status === "تحقيق وتوصيات").length,
    closed: incidents.filter(i => i.status === "اعتماد وإقفال").length,
    critical: incidents.filter(i => (i.severity === "حرج" || i.severity === "عالي") && i.status !== "اعتماد وإقفال").length,
    byType: {
      "حادث": incidents.filter(i => i.type === "حادث").length,
      "إصابة": incidents.filter(i => i.type === "إصابة").length,
      "مخالفة سلامة": incidents.filter(i => i.type === "مخالفة سلامة").length,
      "حريق": incidents.filter(i => i.type === "حريق").length,
    }
  }), [incidents])

  const filtered = useMemo(() => incidents.filter(i => {
    const matchSearch = !search || i.description.includes(search) || i.id.includes(search) || i.facility.includes(search) || i.reportedBy.includes(search)
    const matchStatus = filterStatus === "all" || i.status === filterStatus
    const matchSeverity = filterSeverity === "all" || i.severity === filterSeverity
    return matchSearch && matchStatus && matchSeverity
  }), [incidents, search, filterStatus, filterSeverity])

  const advanceIncident = (id: string) => {
    setIncidents(prev => prev.map(inc => {
      if (inc.id !== id) return inc
      const steps: IncidentStatus[] = ["إبلاغ", "تسجيل وتقييد أولي", "إجراءات فورية", "تحقيق وتوصيات", "اعتماد وإقفال"]
      const idx = steps.indexOf(inc.status)
      if (idx >= steps.length - 1) return inc
      const nextStatus = steps[idx + 1]
      const newApproval: IncidentApproval = {
        stage: nextStatus, name: "المستخدم الحالي", role: d4WorkflowSteps[idx + 1].role,
        date: new Date().toISOString().split("T")[0], signed: true
      }
      return {
        ...inc,
        status: nextStatus,
        approvals: [...inc.approvals, newApproval],
        closedDate: nextStatus === "اعتماد وإقفال" ? new Date().toISOString().split("T")[0] : inc.closedDate,
      }
    }))
    toast.success("تم الانتقال للمرحلة التالية")
  }

  const nextActionLabel = (status: IncidentStatus) => {
    switch (status) {
      case "إبلاغ": return "تسجيل وتقييد"
      case "تسجيل وتقييد أولي": return "إجراءات فورية"
      case "إجراءات فورية": return "تحقيق وتوصيات"
      case "تحقيق وتوصيات": return "اعتماد وإقفال"
      default: return null
    }
  }

  const handleNewIncident = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const newId = `D4-${String(incidents.length + 1).padStart(3, "0")}`
    const reportNum = `INC-2026-${String(incidents.length + 1).padStart(3, "0")}`
    const inc: Incident = {
      id: newId,
      formNumber: "D4",
      reportNumber: reportNum,
      type: fd.get("type") as IncidentType,
      severity: fd.get("severity") as Severity,
      description: fd.get("description") as string,
      facility: fd.get("facility") as string,
      location: fd.get("location") as string,
      date: fd.get("date") as string,
      time: fd.get("time") as string,
      reportedBy: fd.get("reportedBy") as string,
      injuredPerson: (fd.get("injuredPerson") as string) || undefined,
      injuryType: (fd.get("injuryType") as string) || undefined,
      witnesses: fd.get("witnesses") as string || "",
      immediateAction: fd.get("immediateAction") as string || "",
      attachments: newIncidentFiles.map(f => f.preview),
      approvals: [{
        stage: "إبلاغ", name: fd.get("reportedBy") as string, role: "المبلّغ",
        date: fd.get("date") as string, signed: true,
      }],
      status: "إبلاغ",
      notes: fd.get("notes") as string || undefined,
    }
    // Save to DB
    addIncident.mutate({
      report_number: reportNum,
      title: `${inc.type} - ${inc.facility}`,
      description: inc.description,
      facility: inc.facility,
      location: inc.location,
      incident_type: inc.type,
      severity: inc.severity,
      incident_date: inc.date,
      incident_time: inc.time,
      reporter: inc.reportedBy,
      injured_person: inc.injuredPerson || null,
      injury_type: inc.injuryType || null,
      witnesses: inc.witnesses ? [inc.witnesses] : [],
      immediate_action: inc.immediateAction,
      approvals: inc.approvals,
      status: "إبلاغ",
      notes: inc.notes || null,
    })
    setIncidents(prev => [...prev, inc])
    setShowNewIncident(false)
    setFormApprovalStage(0)
    setFormApprovals([])
    setNewIncidentFiles([])
    toast.success("تم تسجيل البلاغ بنجاح", { description: `${inc.type} — ${inc.id}` })
  }

  const formApprovalStages = [
    { stage: "إبلاغ", role: "المبلّغ" },
    { stage: "تسجيل وتقييد أولي", role: "مسؤول السلامة/التشغيل" },
    { stage: "إجراءات فورية", role: "المنفذ" },
    { stage: "تحقيق وتوصيات", role: "السلامة" },
    { stage: "اعتماد وإقفال", role: "المشرف" },
  ]

  return (
    <Layout title="تسجيل الحوادث والإصابات والمخالفات (D4)" subtitle="نموذج D4 — تسجيل ومتابعة وتحقيق الحوادث والإصابات والمخالفات وفق أفضل الممارسات">
      <div className="space-y-6">
        {/* ── إحصائيات ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard title="إجمالي البلاغات" value={stats.total} icon={FileText} variant="blue" />
          <StatCard title="بلاغات مفتوحة" value={stats.open} icon={AlertTriangle} variant="yellow"
            subStats={[{ label: "تحقيق", value: stats.investigating }]} />
          <StatCard title="حرجة/عالية مفتوحة" value={stats.critical} icon={XCircle} variant="peach"
            trend={stats.critical > 0 ? { value: "تتطلب معالجة فورية", isPositive: false } : undefined} />
          <StatCard title="مكتملة ومقفلة" value={stats.closed} icon={CheckCircle2} variant="green" />
        </div>

        {/* ── تنبيه حالات حرجة ── */}
        {stats.critical > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-5 w-5 text-destructive" />
                <h3 className="font-bold text-sm text-destructive">حالات حرجة/عالية مفتوحة ({stats.critical})</h3>
              </div>
              {incidents.filter(i => (i.severity === "حرج" || i.severity === "عالي") && i.status !== "اعتماد وإقفال").map(i => (
                <div key={i.id} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-destructive/10 cursor-pointer hover:bg-destructive/15" onClick={() => setSelectedIncident(i)}>
                  <div className="flex items-center gap-2">
                    <Badge className={severityConfig[i.severity].bg + " text-[10px]"}>{i.severity}</Badge>
                    <Badge variant="outline" className="text-[10px]">{i.type}</Badge>
                  </div>
                  <span className="font-medium">{i.description.slice(0, 60)}...</span>
                  <span className="text-muted-foreground font-mono">{i.id}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* ── التبويبات ── */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl flex-wrap h-auto">
            <TabsTrigger value="register" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <FileText className="h-4 w-4 ml-1" /> سجل الحوادث
            </TabsTrigger>
            <TabsTrigger value="workflow" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <ClipboardCheck className="h-4 w-4 ml-1" /> خريطة التدفق
            </TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Eye className="h-4 w-4 ml-1" /> التحليل والإحصاءات
            </TabsTrigger>
          </TabsList>

          {/* ── تبويب: سجل الحوادث ── */}
          <TabsContent value="register" className="space-y-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex gap-2 items-center flex-wrap">
                <div className="relative w-56">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-40"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {d4WorkflowSteps.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                  <SelectTrigger className="w-32"><SelectValue placeholder="الخطورة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="حرج">حرج</SelectItem>
                    <SelectItem value="عالي">عالي</SelectItem>
                    <SelectItem value="متوسط">متوسط</SelectItem>
                    <SelectItem value="بسيط">بسيط</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button variant="destructive" onClick={() => { setShowNewIncident(true); setFormApprovalStage(0); setFormApprovals([]); setNewIncidentFiles([]) }}>
                <Plus className="h-4 w-4 ml-1" /> تسجيل حادث / إصابة / مخالفة
              </Button>
            </div>

            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead className="text-right">رقم البلاغ</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">الوصف</TableHead>
                      <TableHead className="text-right">المرفق / الموقع</TableHead>
                      <TableHead className="text-right">التاريخ/الوقت</TableHead>
                      <TableHead className="text-right">الخطورة</TableHead>
                      <TableHead className="text-right">المرحلة</TableHead>
                      <TableHead className="text-right">المبلّغ</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map(i => {
                      const TypeIcon = typeIcon[i.type]
                      return (
                        <TableRow key={i.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedIncident(i)}>
                          <TableCell className="font-mono text-primary text-xs">{i.id}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-[10px] gap-1">
                              <TypeIcon className="h-3 w-3" />{i.type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm max-w-[220px] truncate">{i.description}</TableCell>
                          <TableCell className="text-xs">
                            <div>{i.facility}</div>
                            <div className="text-[10px] text-muted-foreground">{i.location}</div>
                          </TableCell>
                          <TableCell className="text-xs font-mono">{i.date}<br /><span className="text-muted-foreground">{i.time}</span></TableCell>
                          <TableCell><Badge className={cn("text-[10px]", severityConfig[i.severity].bg)}>{i.severity}</Badge></TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("text-[10px]",
                              i.status === "اعتماد وإقفال" ? "border-success text-success" :
                              i.status === "إبلاغ" ? "border-destructive text-destructive" :
                              "border-warning text-warning"
                            )}>{i.status}</Badge>
                          </TableCell>
                          <TableCell className="text-xs">{i.reportedBy}</TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex gap-1">
                              {nextActionLabel(i.status) && (
                                <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => advanceIncident(i.id)}>
                                  {nextActionLabel(i.status)}
                                </Button>
                              )}
                              {i.status === "اعتماد وإقفال" && <span className="text-[10px] text-success flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> مقفل</span>}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {filtered.length === 0 && (
                      <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">لا توجد بلاغات مطابقة</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── تبويب: خريطة التدفق ── */}
          <TabsContent value="workflow" className="space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-primary" /> خريطة تدفق نموذج D4 — حادث/إصابة/مخالفة</CardTitle>
              </CardHeader>
              <CardContent>
                <WorkflowMap currentStep="تحقيق وتوصيات" />
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {d4WorkflowSteps.map((step, i) => {
                const Icon = step.icon
                const count = incidents.filter(inc => inc.status === step.key).length
                return (
                  <Card key={step.key} className="text-center">
                    <CardContent className="p-4 space-y-2">
                      <div className={cn("w-10 h-10 rounded-xl mx-auto grid place-items-center", step.color)}>
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <p className="text-xs font-bold">{step.label}</p>
                      <p className="text-[10px] text-muted-foreground">{step.role}</p>
                      <Badge variant="outline" className="text-xs">{count} بلاغ</Badge>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </TabsContent>

          {/* ── تبويب: التحليل والإحصاءات ── */}
          <TabsContent value="analytics" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {(Object.entries(stats.byType) as [string, number][]).map(([type, count]) => {
                const Icon = typeIcon[type as IncidentType] || AlertTriangle
                return (
                  <Card key={type}>
                    <CardContent className="p-4 text-center space-y-2">
                      <Icon className="h-6 w-6 mx-auto text-warning" />
                      <p className="text-xl font-bold">{count}</p>
                      <p className="text-xs text-muted-foreground">{type}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <Card>
              <CardHeader><CardTitle className="text-sm">توزيع حسب درجة الخطورة</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(["حرج", "عالي", "متوسط", "بسيط"] as Severity[]).map(sev => {
                    const count = incidents.filter(i => i.severity === sev).length
                    const pct = stats.total > 0 ? (count / stats.total) * 100 : 0
                    return (
                      <div key={sev} className="flex items-center gap-3">
                        <Badge className={cn("text-[10px] min-w-[50px] justify-center", severityConfig[sev].bg)}>{sev}</Badge>
                        <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                          <div className={cn("h-full rounded-full transition-all",
                            sev === "حرج" ? "bg-destructive" : sev === "عالي" ? "bg-warning" : sev === "متوسط" ? "bg-info" : "bg-muted-foreground"
                          )} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs font-mono w-8 text-left">{count}</span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-sm">توزيع حسب المرحلة</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-5 gap-2">
                  {d4WorkflowSteps.map(step => {
                    const count = incidents.filter(i => i.status === step.key).length
                    return (
                      <div key={step.key} className="text-center p-3 rounded-xl bg-muted/30">
                        <p className="text-lg font-bold text-primary">{count}</p>
                        <p className="text-[10px] text-muted-foreground">{step.label}</p>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ── نافذة تفاصيل البلاغ ── */}
        {selectedIncident && (
          <Dialog open={!!selectedIncident} onOpenChange={() => setSelectedIncident(null)}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
              <DialogHeader>
                <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={severityConfig[selectedIncident.severity].bg + " text-xs"}>{selectedIncident.severity}</Badge>
                    <Badge variant="outline" className="text-xs gap-1">
                      {(() => { const I = typeIcon[selectedIncident.type]; return <I className="h-3 w-3" /> })()}
                      {selectedIncident.type}
                    </Badge>
                    <span className="font-mono text-primary">{selectedIncident.id}</span>
                  </div>
                  <PrintShareButtons
                    title={`تقرير حادث — ${selectedIncident.id}`}
                    formCode={selectedIncident.reportNumber}
                    getPrintContent={() => buildInfoGridHTML([
                      { label: "رقم التقرير", value: selectedIncident.reportNumber },
                      { label: "النوع", value: selectedIncident.type },
                      { label: "الخطورة", value: selectedIncident.severity },
                      { label: "المرفق", value: selectedIncident.facility },
                      { label: "الموقع", value: selectedIncident.location },
                      { label: "التاريخ", value: selectedIncident.date },
                      { label: "الوقت", value: selectedIncident.time },
                      { label: "المُبلّغ", value: selectedIncident.reportedBy },
                      { label: "الشهود", value: selectedIncident.witnesses || "—" },
                      { label: "الحالة", value: selectedIncident.status },
                    ]) + `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:2">${selectedIncident.description}</p></div>` +
                    `<div class="section"><h3 class="section-title">الإجراءات الفورية</h3><p style="font-size:12px;line-height:2">${selectedIncident.immediateAction}</p></div>` +
                    (selectedIncident.preventiveRecommendation ? `<div class="section"><h3 class="section-title">التوصيات</h3><p style="font-size:12px;line-height:2">${selectedIncident.preventiveRecommendation}</p></div>` : "") +
                    buildTableHTML(["المرحلة", "المعتمد", "التاريخ", "الحالة"],
                      selectedIncident.approvals.map(a => [a.stage, a.name, a.date, a.signed ? "✓ موقّع" : "—"])
                    ) + buildSignaturesHTML(["المُبلّغ", "مسؤول السلامة", "مدير المرافق", "المدير العام"])}
                  />
                </DialogTitle>
                <DialogDescription>نموذج D4 — {selectedIncident.reportNumber}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                {/* خريطة التدفق */}
                <Card className="border-primary/10">
                  <CardContent className="p-3">
                    <WorkflowMap currentStep={selectedIncident.status} />
                  </CardContent>
                </Card>

                {/* بيانات النموذج — 11 حقل */}
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" /> بيانات النموذج (D4)
                  </div>
                  <Table>
                    <TableBody>
                      {[
                        { label: "رقم البلاغ", value: selectedIncident.reportNumber },
                        { label: "التاريخ/الوقت", value: `${selectedIncident.date} — ${selectedIncident.time}` },
                        { label: "الموقع", value: `${selectedIncident.facility} — ${selectedIncident.location}` },
                        { label: "نوع الحالة", value: selectedIncident.type },
                        { label: "وصف مختصر", value: selectedIncident.description },
                        { label: "أطراف/شهود", value: selectedIncident.witnesses || "—" },
                        { label: "إجراءات فورية", value: selectedIncident.immediateAction || "—" },
                        { label: "صور/مرفقات", value: selectedIncident.attachments.length > 0 ? `${selectedIncident.attachments.length} مرفق` : "لا توجد مرفقات" },
                        { label: "توصية منع التكرار", value: selectedIncident.preventiveRecommendation || "—" },
                        { label: "اعتماد مسؤول السلامة", value: selectedIncident.approvals.find(a => a.stage === "تسجيل وتقييد أولي")?.name || "—" },
                        { label: "اعتماد المشرف", value: selectedIncident.approvals.find(a => a.stage === "اعتماد وإقفال")?.name || "—" },
                      ].map((row, i) => (
                        <TableRow key={i} className="text-xs">
                          <TableCell className="w-8 font-mono text-muted-foreground text-center">{i + 1}</TableCell>
                          <TableCell className="font-bold text-foreground w-40">{row.label}</TableCell>
                          <TableCell>{row.value}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* معرض الصور والمرفقات */}
                {selectedIncident.attachments.length > 0 && (
                  <div className="border rounded-xl overflow-hidden">
                    <div className="bg-muted/50 px-3 py-2 text-xs font-bold flex items-center gap-1">
                      <Paperclip className="h-3.5 w-3.5" /> صور ومرفقات الحادث ({selectedIncident.attachments.length})
                    </div>
                    <div className="p-3">
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {selectedIncident.attachments.map((url, i) => (
                          <div key={i} className="rounded-lg overflow-hidden border cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all" onClick={() => window.open(url, "_blank")}>
                            <img src={url} alt={`مرفق ${i + 1}`} className="w-full h-24 object-cover" />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* بيانات المصاب */}
                {selectedIncident.injuredPerson && (
                  <div className="border border-destructive/20 rounded-xl overflow-hidden">
                    <div className="bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive flex items-center gap-1">
                      <HardHat className="h-3.5 w-3.5" /> بيانات المصاب
                    </div>
                    <div className="p-3 grid grid-cols-2 gap-2 text-sm">
                      <div><span className="text-muted-foreground text-xs">الاسم:</span> <span className="font-medium">{selectedIncident.injuredPerson}</span></div>
                      <div><span className="text-muted-foreground text-xs">نوع الإصابة:</span> <span className="font-medium">{selectedIncident.injuryType}</span></div>
                    </div>
                  </div>
                )}

                {/* التحقيق والإجراءات التصحيحية */}
                {(selectedIncident.rootCause || selectedIncident.correctiveAction) && (
                  <div className="border border-info/20 rounded-xl overflow-hidden">
                    <div className="bg-info/10 px-3 py-2 text-xs font-bold text-info flex items-center gap-1">
                      <Search className="h-3.5 w-3.5" /> نتائج التحقيق والإجراءات التصحيحية
                    </div>
                    <div className="p-3 space-y-2 text-sm">
                      {selectedIncident.rootCause && <div><span className="text-xs text-muted-foreground">السبب الجذري:</span><p className="font-medium">{selectedIncident.rootCause}</p></div>}
                      {selectedIncident.correctiveAction && <div><span className="text-xs text-muted-foreground">الإجراء التصحيحي:</span><p className="font-medium">{selectedIncident.correctiveAction}</p></div>}
                      {selectedIncident.preventiveRecommendation && <div><span className="text-xs text-muted-foreground">توصية منع التكرار:</span><p className="font-medium">{selectedIncident.preventiveRecommendation}</p></div>}
                    </div>
                  </div>
                )}

                {/* الاعتمادات والتواقيع */}
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">الاعتمادات والتواقيع</div>
                  <Table>
                    <TableHeader>
                      <TableRow className="text-[10px]">
                        <TableHead className="text-right">المرحلة</TableHead>
                        <TableHead className="text-right">الاسم</TableHead>
                        <TableHead className="text-right">الصفة</TableHead>
                        <TableHead className="text-right">التوقيع</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {d4WorkflowSteps.map((step, i) => {
                        const approval = selectedIncident.approvals.find(a => a.stage === step.key)
                        return (
                          <TableRow key={i} className="text-[11px]">
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-1">
                                {approval?.signed ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <span className="h-3.5 w-3.5 rounded-full border border-muted-foreground/30 inline-block" />}
                                {step.label}
                              </div>
                            </TableCell>
                            <TableCell>{approval?.name || "—"}</TableCell>
                            <TableCell className="text-muted-foreground text-[10px]">{step.role}</TableCell>
                            <TableCell>{approval?.signed ? <span className="text-success">✓ تم التوقيع</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                            <TableCell className="font-mono text-[10px]">{approval?.date || "__ / __ / __"}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>

                {/* إجراءات */}
                <div className="flex gap-2 flex-wrap">
                  {nextActionLabel(selectedIncident.status) && (
                    <Button onClick={() => { advanceIncident(selectedIncident.id); setSelectedIncident(null) }}>
                      {nextActionLabel(selectedIncident.status)}
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => toast.info("طباعة النموذج قيد التطوير")}>
                    <Printer className="h-4 w-4 ml-1" /> طباعة D4
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* ── نموذج تسجيل حادث جديد (D4) ── */}
        <Dialog open={showNewIncident} onOpenChange={(open) => { setShowNewIncident(open); if (!open) { setFormApprovalStage(0); setFormApprovals([]); setNewIncidentFiles([]) } }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-destructive flex items-center gap-2">
                <AlertOctagon className="h-5 w-5" /> نموذج حادث/إصابة/مخالفة سلامة (D4)
              </DialogTitle>
              <DialogDescription>تعبئة بيانات النموذج وفق الوثيقة التشغيلية — 11 حقل إلزامي</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleNewIncident} className="space-y-4">
              {/* 1- بيانات أساسية */}
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-destructive/10 px-3 py-2 text-xs font-bold text-destructive">بيانات النموذج</div>
                <div className="p-3 space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1"><Label className="text-xs">رقم البلاغ</Label><Input value={`D4-${String(incidents.length + 1).padStart(3, "0")}`} readOnly className="bg-muted/30 text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">التاريخ</Label><Input name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} className="text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">الوقت</Label><Input name="time" type="time" required className="text-xs" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">المرفق</Label><Input name="facility" required className="text-xs" placeholder="مثال: المبنى الرئيسي" /></div>
                    <div className="space-y-1"><Label className="text-xs">الموقع المحدد</Label><Input name="location" required className="text-xs" placeholder="مثال: الطابق الثاني - غرفة 205" /></div>
                  </div>
                </div>
              </div>

              {/* 2- نوع الحالة والخطورة */}
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-warning/10 px-3 py-2 text-xs font-bold text-warning">نوع الحالة ودرجة الخطورة</div>
                <div className="p-3 grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">نوع الحالة (حادث/إصابة/مخالفة)</Label>
                    <Select name="type" defaultValue="حادث">
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {(["حادث", "إصابة", "مخالفة سلامة", "حريق", "تسرب", "أخرى"] as IncidentType[]).map(t => (
                          <SelectItem key={t} value={t}>{t}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">درجة الخطورة</Label>
                    <Select name="severity" defaultValue="متوسط">
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="حرج"><span className="text-destructive font-bold">● حرج</span></SelectItem>
                        <SelectItem value="عالي"><span className="text-warning font-bold">● عالي</span></SelectItem>
                        <SelectItem value="متوسط"><span className="text-info font-bold">● متوسط</span></SelectItem>
                        <SelectItem value="بسيط"><span className="text-muted-foreground font-bold">● بسيط</span></SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* 3- الوصف المختصر */}
              <div className="space-y-1">
                <Label className="text-xs">وصف مختصر للحالة</Label>
                <Textarea name="description" required rows={3} className="text-xs" placeholder="وصف تفصيلي لما حدث..." />
              </div>

              {/* 4- الأطراف والشهود */}
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-muted/50 px-3 py-2 text-xs font-bold">الأطراف والشهود</div>
                <div className="p-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">المبلّغ</Label><Input name="reportedBy" required className="text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">الشهود</Label><Input name="witnesses" className="text-xs" placeholder="أسماء الشهود (إن وجدوا)" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">اسم المصاب (إن وجد)</Label><Input name="injuredPerson" className="text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">نوع الإصابة</Label><Input name="injuryType" className="text-xs" placeholder="مثال: كسر، جرح، حرق..." /></div>
                  </div>
                </div>
              </div>

              {/* 5- الإجراءات الفورية */}
              <div className="space-y-1">
                <Label className="text-xs">الإجراءات الفورية المتخذة</Label>
                <Textarea name="immediateAction" rows={2} className="text-xs" placeholder="ما الإجراء الذي تم اتخاذه فوراً؟" />
              </div>

              {/* 6- الصور والمرفقات */}
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-muted/50 px-3 py-2 text-xs font-bold flex items-center gap-1">
                  <Paperclip className="h-3.5 w-3.5" /> صور ومرفقات الحادث
                </div>
                <div className="p-3 space-y-3">
                  <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-muted-foreground/30 rounded-lg p-4 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all">
                    <ImagePlus className="h-8 w-8 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">اضغط لاختيار صور أو ملفات (حتى 10 ملفات)</span>
                    <input
                      type="file"
                      multiple
                      accept="image/*,.pdf,.doc,.docx"
                      className="hidden"
                      onChange={(e) => handleFilesSelected(e.target.files)}
                    />
                  </label>
                  {newIncidentFiles.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {newIncidentFiles.map((f, i) => (
                        <div key={i} className="relative group rounded-lg overflow-hidden border bg-muted/20">
                          {f.file.type.startsWith("image/") ? (
                            <img src={f.preview} alt={f.file.name} className="w-full h-20 object-cover" />
                          ) : (
                            <div className="w-full h-20 flex flex-col items-center justify-center gap-1">
                              <FileText className="h-6 w-6 text-muted-foreground" />
                              <span className="text-[9px] text-muted-foreground truncate max-w-full px-1">{f.file.name}</span>
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFile(i)}
                            className="absolute top-1 left-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                          <div className="absolute bottom-0 inset-x-0 bg-black/50 px-1 py-0.5">
                            <span className="text-[8px] text-white truncate block">{f.file.name}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <p className="text-[10px] text-muted-foreground">{newIncidentFiles.length}/10 ملفات مرفقة</p>
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">ملاحظات إضافية</Label>
                <Textarea name="notes" rows={2} className="text-xs" placeholder="أي ملاحظات أخرى..." />
              </div>

              {/* الاعتمادات والتواقيع — تدفق مرحلي */}
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-muted/50 px-3 py-2 text-xs font-bold flex items-center justify-between">
                  <span>الاعتمادات والتواقيع</span>
                  {formApprovalStage < 5 && (
                    <Badge className="bg-primary/15 text-primary text-[10px]">
                      المرحلة الحالية: {formApprovalStages[Math.min(formApprovalStage, 4)]?.stage}
                    </Badge>
                  )}
                </div>
                <Table>
                  <TableHeader>
                    <TableRow className="text-[10px]">
                      <TableHead className="text-right">المرحلة</TableHead>
                      <TableHead className="text-right">الاسم</TableHead>
                      <TableHead className="text-right">الصفة</TableHead>
                      <TableHead className="text-right">التوقيع</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {formApprovalStages.map((row, i) => {
                      const completed = i < formApprovalStage
                      const isCurrent = i === formApprovalStage && formApprovalStage < 5
                      const approvalData = formApprovals[i]
                      return (
                        <TableRow key={i} className={cn("text-[11px]", isCurrent && "bg-primary/5 ring-1 ring-primary/20")}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-1">
                              {completed && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                              {isCurrent && <Clock className="h-3.5 w-3.5 text-primary animate-pulse" />}
                              {!completed && !isCurrent && <span className="h-3.5 w-3.5 rounded-full border border-muted-foreground/30 inline-block" />}
                              {row.stage}
                            </div>
                          </TableCell>
                          <TableCell>
                            {completed ? <span className="font-medium">{approvalData?.name}</span> :
                              isCurrent ? <Input name={`inc_approval_name_${i}`} className="h-7 text-[11px] border-dashed" placeholder="أدخل الاسم" /> :
                              <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-[10px]">{row.role}</TableCell>
                          <TableCell>
                            {completed ? <span className="text-success font-medium">✓ تم التوقيع</span> :
                              isCurrent ? <Input name={`inc_approval_sig_${i}`} className="h-7 text-[11px] border-dashed" placeholder="التوقيع" /> :
                              <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell>
                            {completed ? <span className="font-mono text-[10px]">{approvalData?.date}</span> :
                              isCurrent ? <Input name={`inc_approval_date_${i}`} type="date" defaultValue={new Date().toISOString().split("T")[0]} className="h-7 text-[11px] border-dashed" /> :
                              <span className="text-muted-foreground">__ / __ / __</span>}
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {formApprovalStage < 5 ? (
                <Button
                  type="button"
                  variant={formApprovalStage === 0 ? "destructive" : "default"}
                  className="w-full"
                  onClick={(e) => {
                    const form = (e.target as HTMLElement).closest("form")!
                    const fd = new FormData(form)
                    const idx = formApprovalStage
                    const name = fd.get(`inc_approval_name_${idx}`) as string
                    const sig = fd.get(`inc_approval_sig_${idx}`) as string
                    const date = fd.get(`inc_approval_date_${idx}`) as string
                    if (!name) {
                      toast.error("يرجى تعبئة الاسم للمرحلة الحالية")
                      return
                    }
                    const newApprovals = [...formApprovals]
                    newApprovals[idx] = { name, date: date || new Date().toISOString().split("T")[0] }
                    setFormApprovals(newApprovals)
                    setFormApprovalStage(idx + 1)
                    if (idx + 1 < 5) {
                      toast.success(`تم حفظ "${formApprovalStages[idx].stage}" — انتقال إلى "${formApprovalStages[idx + 1].stage}"`)
                    } else {
                      toast.success("تم اكتمال جميع الاعتمادات — يمكنك الآن تسجيل البلاغ")
                    }
                  }}
                >
                  {formApprovalStage === 0 && "حفظ بيانات المبلّغ والانتقال للتسجيل"}
                  {formApprovalStage === 1 && "حفظ بيانات مسؤول السلامة والانتقال للإجراءات"}
                  {formApprovalStage === 2 && "حفظ بيانات المنفذ والانتقال للتحقيق"}
                  {formApprovalStage === 3 && "حفظ بيانات لجنة التحقيق والانتقال للاعتماد"}
                  {formApprovalStage === 4 && "حفظ بيانات المعتمد"}
                </Button>
              ) : (
                <Button type="submit" variant="destructive" className="w-full">
                  <CheckCircle2 className="h-4 w-4 ml-1" />
                  تسجيل البلاغ وحفظ النموذج
                </Button>
              )}
            </form>
          </DialogContent>
        </Dialog>
      </div>
      </Layout>
  )
}
