// cache-bust
import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo, useRef, useEffect } from "react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Shield, Plus, Search, FileText, Clock, CheckCircle2, AlertTriangle, Eye, Bell,
  ChevronLeft, ChevronRight, ArrowRight, UserCheck, Archive, Printer, Filter,
  Phone, MapPin, Calendar, User, ShieldAlert, Scale, ClipboardCheck, AlertCircle,
  XCircle, Radio, Siren, Camera, Upload, X, Image, Paperclip, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildSignaturesHTML, buildTableHTML } from "@/components/PrintFormView"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { useSecurityRounds, useAddSecurityRound } from "@/hooks/useFacilitiesData"
// ───────── Types ─────────
interface SecurityReport {
  id: string
  formNumber: "D1"
  type: "اختراق أمني" | "سرقة" | "تخريب" | "دخول غير مصرح" | "تهديد" | "اشتباه" | "حريق" | "إصابة عمل" | "تسرب مواد" | "أخرى"
  category: "أمني" | "سلامة" | "بيئي"
  title: string
  description: string
  facility: string
  location: string
  zone: string
  date: string
  time: string
  reportedBy: string
  reporterPhone: string
  reporterDepartment: string
  priority: "حرج" | "عاجل" | "مهم" | "عادي"
  severity: "خطير" | "متوسط" | "بسيط"
  involvedPersons?: string
  witnesses?: string
  evidenceDescription?: string
  evidencePhotos?: string[]
  immediateAction?: string
  actionTaken?: string
  policeNotified: boolean
  policeReportNumber?: string
  civilDefenseNotified: boolean
  injuriesCount: number
  damageEstimate?: string
  status: "جديد" | "قيد المراجعة" | "قيد التحقيق" | "محال للجهات" | "تحت الإجراء التصحيحي" | "مغلق"
  resolution?: string
  closedDate?: string
  approvals: {
    stage: string
    approver: string
    date: string
    status: "معتمد" | "مرفوض" | "بانتظار"
  }[]
  timeline: { date: string; action: string; by: string }[]
}

// ───────── Workflow Stages ─────────
const workflowStages = [
  { key: "جديد", label: "استلام البلاغ", icon: Radio, color: "bg-destructive" },
  { key: "قيد المراجعة", label: "المراجعة والتصنيف", icon: ClipboardCheck, color: "bg-warning" },
  { key: "قيد التحقيق", label: "التحقيق", icon: Search, color: "bg-primary" },
  { key: "محال للجهات", label: "الإحالة للجهات", icon: Scale, color: "bg-secondary" },
  { key: "تحت الإجراء التصحيحي", label: "الإجراء التصحيحي", icon: ShieldAlert, color: "bg-accent" },
  { key: "مغلق", label: "الإقفال والأرشفة", icon: Archive, color: "bg-muted" },
]

// ───────── Mock Data ─────────
const initialReports: SecurityReport[] = [
  {
    id: "D1-001", formNumber: "D1", type: "دخول غير مصرح", category: "أمني",
    title: "محاولة دخول لمنطقة محظورة", description: "رصدت كاميرات المراقبة شخصاً يحاول الدخول لغرفة الخوادم بدون تصريح في ساعة متأخرة",
    facility: "المبنى الرئيسي", location: "الطابق الأول - غرفة الخوادم", zone: "المنطقة الحساسة أ",
    date: "2026-02-22", time: "23:45", reportedBy: "محمد العتيبي", reporterPhone: "0551234567", reporterDepartment: "الأمن والحراسة",
    priority: "عاجل", severity: "متوسط", involvedPersons: "شخص مجهول", witnesses: "حارس البوابة الرئيسية",
    evidenceDescription: "تسجيل كاميرات المراقبة - كاميرا رقم 7", immediateAction: "تأمين المنطقة فوراً",
    actionTaken: "تم إبلاغ المدير الأمني فوراً وتأمين المنطقة", policeNotified: false, civilDefenseNotified: false,
    injuriesCount: 0, status: "مغلق",
    resolution: "تبين أنه موظف نظافة جديد لم يتم تعريفه بالمناطق المحظورة - تم تحديث قائمة التصاريح", closedDate: "2026-02-23",
    approvals: [
      { stage: "المراجعة", approver: "أحمد الشمري", date: "2026-02-22", status: "معتمد" },
      { stage: "التحقيق", approver: "خالد القحطاني", date: "2026-02-23", status: "معتمد" },
      { stage: "الإغلاق", approver: "المدير العام", date: "2026-02-23", status: "معتمد" },
    ],
    timeline: [
      { date: "2026-02-22 23:45", action: "تسجيل البلاغ", by: "محمد العتيبي" },
      { date: "2026-02-22 23:50", action: "تأمين المنطقة", by: "فريق الأمن" },
      { date: "2026-02-23 08:00", action: "بدء التحقيق", by: "خالد القحطاني" },
      { date: "2026-02-23 14:00", action: "إغلاق البلاغ", by: "المدير العام" },
    ]
  },
  {
    id: "D1-002", formNumber: "D1", type: "تخريب", category: "أمني",
    title: "تخريب كاميرا مراقبة في المواقف", description: "تم اكتشاف تلف متعمد لكاميرا المراقبة رقم 12 في موقف السيارات الخارجي",
    facility: "المبنى الرئيسي", location: "موقف السيارات الخارجي", zone: "المنطقة الخارجية",
    date: "2026-02-26", time: "06:00", reportedBy: "سعيد الدوسري", reporterPhone: "0559876543", reporterDepartment: "الأمن والحراسة",
    priority: "مهم", severity: "متوسط", evidenceDescription: "صور الكاميرا التالفة + تسجيل الكاميرات المجاورة",
    immediateAction: "تركيب كاميرا بديلة مؤقتة", actionTaken: "تم تركيب كاميرا بديلة مؤقتة وتكثيف الدوريات",
    policeNotified: true, policeReportNumber: "BL-2026-4521", civilDefenseNotified: false,
    injuriesCount: 0, damageEstimate: "2,500 ريال", status: "قيد التحقيق",
    approvals: [
      { stage: "المراجعة", approver: "أحمد الشمري", date: "2026-02-26", status: "معتمد" },
      { stage: "التحقيق", approver: "خالد القحطاني", date: "2026-02-26", status: "بانتظار" },
    ],
    timeline: [
      { date: "2026-02-26 06:00", action: "اكتشاف التخريب", by: "سعيد الدوسري" },
      { date: "2026-02-26 06:15", action: "إبلاغ الشرطة", by: "مدير الأمن" },
      { date: "2026-02-26 08:00", action: "تركيب كاميرا بديلة", by: "فريق الصيانة" },
    ]
  },
  {
    id: "D1-003", formNumber: "D1", type: "اشتباه", category: "سلامة",
    title: "حقيبة مشبوهة في الاستقبال", description: "عثر على حقيبة متروكة بدون صاحب في منطقة الاستقبال لأكثر من ساعة",
    facility: "مبنى الأكاديمية", location: "منطقة الاستقبال", zone: "المنطقة العامة",
    date: "2026-02-27", time: "11:20", reportedBy: "نورة الحربي", reporterPhone: "0541112233", reporterDepartment: "الاستقبال",
    priority: "حرج", severity: "خطير",
    immediateAction: "إخلاء المنطقة فوراً", actionTaken: "إخلاء المنطقة + إبلاغ الجهات المختصة",
    policeNotified: true, policeReportNumber: "BL-2026-4530", civilDefenseNotified: true,
    injuriesCount: 0, status: "مغلق",
    resolution: "تبين أنها تعود لأحد الزوار الذي نسيها - تم وضع إجراء لمتابعة الأمتعة المتروكة", closedDate: "2026-02-27",
    approvals: [
      { stage: "المراجعة", approver: "أحمد الشمري", date: "2026-02-27", status: "معتمد" },
      { stage: "التحقيق", approver: "الشرطة", date: "2026-02-27", status: "معتمد" },
      { stage: "الإغلاق", approver: "المدير العام", date: "2026-02-27", status: "معتمد" },
    ],
    timeline: [
      { date: "2026-02-27 11:20", action: "الإبلاغ عن حقيبة مشبوهة", by: "نورة الحربي" },
      { date: "2026-02-27 11:22", action: "إخلاء المنطقة", by: "فريق الأمن" },
      { date: "2026-02-27 11:30", action: "وصول الشرطة", by: "الشرطة" },
      { date: "2026-02-27 12:15", action: "تحديد صاحب الحقيبة", by: "الشرطة" },
      { date: "2026-02-27 12:30", action: "إغلاق البلاغ", by: "المدير العام" },
    ]
  },
]

// ───────── Workflow Map Component ─────────
function WorkflowMap({ currentStatus }: { currentStatus: string }) {
  const currentIdx = workflowStages.findIndex(s => s.key === currentStatus)




  return (
    <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
      {workflowStages.map((stage, i) => {
        const Icon = stage.icon
        const isActive = i === currentIdx
        const isPast = i < currentIdx
        return (
          <div key={stage.key} className="flex items-center gap-1 flex-1 min-w-0">
            <motion.div
              initial={{ scale: 0.9, opacity: 0.5 }}
              animate={{ scale: isActive ? 1.05 : 1, opacity: isActive || isPast ? 1 : 0.4 }}
              className={cn(
                "flex flex-col items-center gap-1 px-2 py-2 rounded-lg border-2 transition-all flex-1 min-w-[80px]",
                isActive ? "border-primary bg-primary/10 shadow-md" : isPast ? "border-primary/30 bg-primary/5" : "border-border bg-muted/30"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center",
                isActive ? "bg-primary text-primary-foreground" : isPast ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
              )}>
                {isPast ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </div>
              <span className={cn("text-[9px] text-center font-medium leading-tight", isActive ? "text-primary" : "text-muted-foreground")}>
                {stage.label}
              </span>
              <span className="text-[8px] text-muted-foreground">{i + 1}/6</span>
            </motion.div>
            {i < workflowStages.length - 1 && (
              <ArrowRight className={cn("h-3 w-3 shrink-0", i < currentIdx ? "text-primary" : "text-muted-foreground/30")} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ───────── Main Component ─────────
export default function SecurityReports() {
  const roundsQuery = useSecurityRounds()
  const addRound = useAddSecurityRound()
  const [reports, setReports] = useState(initialReports)

  useEffect(() => {
    if (roundsQuery.data && roundsQuery.data.length > 0) {
      const dbReports: SecurityReport[] = roundsQuery.data.map((r: any) => ({
        id: r.round_number || r.id,
        formNumber: "D1" as const,
        type: (r.report_type || "أخرى") as SecurityReport["type"],
        category: (r.category || "أمني") as SecurityReport["category"],
        title: r.title || "",
        description: r.description || "",
        facility: r.facility || "",
        location: r.location || "",
        zone: r.zone || "",
        date: r.round_date || r.created_at?.split("T")[0] || "",
        time: r.round_time || "",
        reportedBy: r.reported_by || r.guard_name || "",
        reporterPhone: r.reporter_phone || "",
        reporterDepartment: r.reporter_department || "",
        priority: (r.priority || "عادي") as SecurityReport["priority"],
        severity: (r.severity || "بسيط") as SecurityReport["severity"],
        involvedPersons: r.involved_persons || "",
        witnesses: r.witnesses_text || "",
        evidenceDescription: r.evidence_description || "",
        immediateAction: r.immediate_action || "",
        actionTaken: r.action_taken || "",
        policeNotified: r.police_notified || false,
        policeReportNumber: r.police_report_number || "",
        civilDefenseNotified: r.civil_defense_notified || false,
        injuriesCount: r.injuries_count || 0,
        damageEstimate: r.damage_estimate || "",
        status: (r.status || "جديد") as SecurityReport["status"],
        resolution: r.resolution || "",
        closedDate: r.closed_date || "",
        approvals: Array.isArray(r.approvals) ? r.approvals : [],
        timeline: Array.isArray(r.timeline) ? r.timeline : [],
      }))
      setReports(dbReports)
    }
  }, [roundsQuery.data])
  const [showNewReport, setShowNewReport] = useState(false)
  const [selectedReport, setSelectedReport] = useState<SecurityReport | null>(null)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("الكل")
  const [filterPriority, setFilterPriority] = useState<string>("الكل")
  const [filterCategory, setFilterCategory] = useState<string>("الكل")
  const [newFormTab, setNewFormTab] = useState("basic")
  const [policeNotified, setPoliceNotified] = useState(false)
  const [civilDefenseNotified, setCivilDefenseNotified] = useState(false)
  const [newReportFiles, setNewReportFiles] = useState<{ file: File; url: string }[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [attachmentTarget, setAttachmentTarget] = useState<SecurityReport | null>(null)
  const [secAttachments, setSecAttachments] = useState<Record<string, AttachmentInfo[]>>({})

  const handleFilesSelected = (files: FileList | null) => {
    if (!files) return
    const remaining = 10 - newReportFiles.length
    const toAdd = Array.from(files).slice(0, remaining)
    const mapped = toAdd.map(f => ({ file: f, url: URL.createObjectURL(f) }))
    setNewReportFiles(prev => [...prev, ...mapped])
  }

  const removeFile = (idx: number) => {
    setNewReportFiles(prev => {
      URL.revokeObjectURL(prev[idx].url)
      return prev.filter((_, i) => i !== idx)
    })
  }

  const cleanupFiles = () => {
    newReportFiles.forEach(f => URL.revokeObjectURL(f.url))
    setNewReportFiles([])
  }

  const stats = useMemo(() => ({
    total: reports.length,
    open: reports.filter(r => r.status !== "مغلق").length,
    critical: reports.filter(r => (r.priority === "حرج" || r.priority === "عاجل") && r.status !== "مغلق").length,
    policeInvolved: reports.filter(r => r.policeNotified).length,
    injuries: reports.reduce((sum, r) => sum + r.injuriesCount, 0),
    byStatus: workflowStages.map(s => ({ label: s.label, key: s.key, count: reports.filter(r => r.status === s.key).length })),
  }), [reports])

  const filtered = useMemo(() => reports.filter(r => {
    if (search && !r.title.includes(search) && !r.id.includes(search) && !r.reportedBy.includes(search)) return false
    if (filterStatus !== "الكل" && r.status !== filterStatus) return false
    if (filterPriority !== "الكل" && r.priority !== filterPriority) return false
    if (filterCategory !== "الكل" && r.category !== filterCategory) return false
    return true
  }), [reports, search, filterStatus, filterPriority, filterCategory])

  const priorityConfig: Record<string, { color: string; icon: typeof AlertTriangle }> = {
    "حرج": { color: "bg-destructive text-destructive-foreground", icon: XCircle },
    "عاجل": { color: "bg-destructive/80 text-destructive-foreground", icon: AlertTriangle },
    "مهم": { color: "bg-warning text-warning-foreground", icon: AlertCircle },
    "عادي": { color: "bg-muted text-muted-foreground", icon: Clock },
  }

  const severityColor = (s: string) => {
    if (s === "خطير") return "bg-destructive/10 text-destructive border-destructive/30"
    if (s === "متوسط") return "bg-warning/10 text-warning-foreground border-warning/30"
    return "bg-muted text-muted-foreground border-border"
  }

  const statusColor = (s: string) => {
    if (s === "جديد") return "destructive" as const
    if (s === "مغلق") return "default" as const
    return "secondary" as const
  }

  const nextStatus = (current: string): string | null => {
    const idx = workflowStages.findIndex(s => s.key === current)
    if (idx < 0 || idx >= workflowStages.length - 1) return null
    return workflowStages[idx + 1].key
  }

  const advanceStatus = (id: string) => {
    setReports(prev => prev.map(r => {
      if (r.id !== id) return r
      const next = nextStatus(r.status)
      if (!next) return r
      const updated = {
        ...r,
        status: next as SecurityReport["status"],
        timeline: [...r.timeline, { date: new Date().toISOString().replace("T", " ").slice(0, 16), action: `تحويل إلى: ${next}`, by: "المستخدم الحالي" }],
      }
      if (next === "مغلق") updated.closedDate = new Date().toISOString().split("T")[0]
      return updated
    }))
    toast.success("تم تحديث حالة البلاغ")
  }

  const handleSubmitNew = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const newId = `D1-${String(reports.length + 1).padStart(3, "0")}`
    const rep: SecurityReport = {
      id: newId,
      formNumber: "D1",
      type: fd.get("type") as any || "أخرى",
      category: fd.get("category") as any || "أمني",
      title: fd.get("title") as string,
      description: fd.get("description") as string,
      facility: fd.get("facility") as string,
      location: fd.get("location") as string,
      zone: fd.get("zone") as string || "",
      date: fd.get("date") as string,
      time: fd.get("time") as string,
      reportedBy: fd.get("reportedBy") as string,
      reporterPhone: fd.get("reporterPhone") as string || "",
      reporterDepartment: fd.get("reporterDepartment") as string || "",
      priority: fd.get("priority") as any || "عادي",
      severity: fd.get("severity") as any || "بسيط",
      involvedPersons: fd.get("involvedPersons") as string || undefined,
      witnesses: fd.get("witnesses") as string || undefined,
      evidenceDescription: fd.get("evidence") as string || undefined,
      immediateAction: fd.get("immediateAction") as string || undefined,
      actionTaken: fd.get("actionTaken") as string || undefined,
      policeNotified,
      policeReportNumber: fd.get("policeReportNumber") as string || undefined,
      civilDefenseNotified,
      injuriesCount: parseInt(fd.get("injuriesCount") as string) || 0,
      damageEstimate: fd.get("damageEstimate") as string || undefined,
      status: "جديد",
      approvals: [],
      timeline: [{ date: `${fd.get("date")} ${fd.get("time")}`, action: "تسجيل البلاغ", by: fd.get("reportedBy") as string }],
      evidencePhotos: newReportFiles.map(f => f.url),
    }
    // Save to DB
    addRound.mutate({
      round_number: newId,
      facility: rep.facility,
      guard_name: rep.reportedBy,
      round_date: rep.date,
      status: "جديد",
      report_type: rep.type,
      category: rep.category,
      title: rep.title,
      description: rep.description,
      location: rep.location,
      zone: rep.zone,
      round_time: rep.time,
      reported_by: rep.reportedBy,
      reporter_phone: rep.reporterPhone,
      reporter_department: rep.reporterDepartment,
      priority: rep.priority,
      severity: rep.severity,
      involved_persons: rep.involvedPersons || null,
      immediate_action: rep.immediateAction || null,
      action_taken: rep.actionTaken || null,
      police_notified: rep.policeNotified,
      civil_defense_notified: rep.civilDefenseNotified,
      injuries_count: rep.injuriesCount,
      approvals: rep.approvals,
      timeline: rep.timeline,
    })
    setReports(prev => [...prev, rep])
    setShowNewReport(false)
    setPoliceNotified(false)
    setCivilDefenseNotified(false)
    setNewFormTab("basic")
    setNewReportFiles([])
    toast.success("تم تسجيل البلاغ بنجاح", { description: `${rep.id} - ${rep.title}` })
  }

  return (
    <Layout title="البلاغات الأمنية وبلاغات السلامة (D1)" subtitle="نموذج D1 - تسجيل ومتابعة البلاغات الأمنية وبلاغات السلامة وفق أفضل الممارسات">
      <div className="space-y-6">
        {/* خريطة التدفق العامة */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /> دورة حياة البلاغ الأمني — 6 مراحل تشغيلية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
              {workflowStages.map((stage, i) => {
                const Icon = stage.icon
                const count = stats.byStatus.find(s => s.key === stage.key)?.count || 0
                return (
                  <div key={stage.key} className="flex items-center gap-1 flex-1 min-w-0">
                    <div className={cn(
                      "flex flex-col items-center gap-1 px-3 py-3 rounded-xl border flex-1 min-w-[90px] transition-all",
                      count > 0 ? "border-primary/40 bg-primary/5" : "border-border bg-card"
                    )}>
                      <div className={cn("w-9 h-9 rounded-full flex items-center justify-center", count > 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="text-[10px] text-center font-medium leading-tight text-foreground">{stage.label}</span>
                      <Badge variant={count > 0 ? "default" : "outline"} className="text-[9px] h-4">{count}</Badge>
                    </div>
                    {i < workflowStages.length - 1 && <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground/40" />}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="إجمالي البلاغات" value={stats.total} icon={Shield} variant="blue" />
          <StatCard title="بلاغات مفتوحة" value={stats.open} icon={AlertTriangle} variant="yellow" />
          <StatCard title="حرجة / عاجلة" value={stats.critical} icon={Siren} variant="peach"
            trend={stats.critical > 0 ? { value: "تتطلب تدخل فوري", isPositive: false } : undefined} />
          <StatCard title="محالة للجهات الأمنية" value={stats.policeInvolved} icon={Scale} variant="green" />
          <StatCard title="إصابات مسجلة" value={stats.injuries} icon={AlertCircle} variant="blue" />
        </div>

        {/* شريط الأدوات */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative w-56">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم أو العنوان أو المبلّغ..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 text-xs" />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-36 text-xs h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل الحالات</SelectItem>
                {workflowStages.map(s => <SelectItem key={s.key} value={s.key}>{s.key}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterPriority} onValueChange={setFilterPriority}>
              <SelectTrigger className="w-28 text-xs h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل الأولويات</SelectItem>
                {["حرج", "عاجل", "مهم", "عادي"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-28 text-xs h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل التصنيفات</SelectItem>
                {["أمني", "سلامة", "بيئي"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button variant="destructive" onClick={() => setShowNewReport(true)}>
            <Plus className="h-4 w-4 ml-1" /> تسجيل بلاغ جديد (D1)
          </Button>
        </div>

        {/* سجل البلاغات */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right text-xs">الرقم</TableHead>
                  <TableHead className="text-right text-xs">التصنيف</TableHead>
                  <TableHead className="text-right text-xs">النوع</TableHead>
                  <TableHead className="text-right text-xs">العنوان</TableHead>
                  <TableHead className="text-right text-xs">المرفق</TableHead>
                  <TableHead className="text-right text-xs">التاريخ</TableHead>
                  <TableHead className="text-right text-xs">الأولوية</TableHead>
                  <TableHead className="text-right text-xs">الخطورة</TableHead>
                  <TableHead className="text-right text-xs">الحالة</TableHead>
                  <TableHead className="text-right text-xs">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد بلاغات مطابقة</TableCell></TableRow>
                )}
                {filtered.map(r => (
                  <TableRow key={r.id} className="cursor-pointer hover:bg-muted/40" onClick={() => setSelectedReport(r)}>
                    <TableCell className="font-mono text-primary text-xs font-bold">{r.id}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[9px]",
                        r.category === "أمني" ? "border-destructive/40 text-destructive" :
                        r.category === "سلامة" ? "border-warning/40 text-warning-foreground" :
                        "border-primary/40 text-primary"
                      )}>{r.category}</Badge>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-[9px]">{r.type}</Badge></TableCell>
                    <TableCell className="text-xs font-medium max-w-[180px] truncate">{r.title}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.facility}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.date}</TableCell>
                    <TableCell>
                      <Badge className={cn("text-[9px]", priorityConfig[r.priority]?.color)}>{r.priority}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[9px]", severityColor(r.severity))}>{r.severity}</Badge>
                    </TableCell>
                    <TableCell><Badge variant={statusColor(r.status)} className="text-[9px]">{r.status}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1 items-center" onClick={e => e.stopPropagation()}>
                        {r.status !== "مغلق" && (
                          <Button size="sm" variant="outline" className="h-7 text-[9px] px-2" onClick={() => advanceStatus(r.id)}>
                            {nextStatus(r.status) === "مغلق" ? "إغلاق" : "تقديم ←"}
                          </Button>
                        )}
                        <RowActionsMenu
                          onView={() => setSelectedReport(r)}
                          printConfig={{
                            title: `بلاغ أمني — ${r.id}`,
                            formCode: "SEC",
                            getContentHTML: () => `<div class="info-grid"><div class="info-item"><label>الرقم</label><span>${r.id}</span></div><div class="info-item"><label>العنوان</label><span>${r.title}</span></div><div class="info-item"><label>المرفق</label><span>${r.facility}</span></div><div class="info-item"><label>الأولوية</label><span>${r.priority}</span></div><div class="info-item"><label>الحالة</label><span>${r.status}</span></div></div>`
                          }}
                          hide={["edit", "delete"]}
                          onAttachments={() => setAttachmentTarget(r)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* ═══════ تفاصيل البلاغ ═══════ */}
        <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
                <div className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  تفاصيل البلاغ {selectedReport?.id}
                  {selectedReport && <Badge variant={statusColor(selectedReport.status)} className="mr-2">{selectedReport.status}</Badge>}
                </div>
                {selectedReport && <PrintShareButtons
                  title={`بلاغ أمني — ${selectedReport.id}`}
                  formCode={selectedReport.id}
                  getPrintContent={() => buildInfoGridHTML([
                    { label: "رقم البلاغ", value: selectedReport.id },
                    { label: "النوع", value: selectedReport.type },
                    { label: "التصنيف", value: selectedReport.category },
                    { label: "العنوان", value: selectedReport.title },
                    { label: "المرفق", value: selectedReport.facility },
                    { label: "الموقع", value: selectedReport.location },
                    { label: "المنطقة", value: selectedReport.zone },
                    { label: "التاريخ", value: selectedReport.date },
                    { label: "الأولوية", value: selectedReport.priority },
                    { label: "الخطورة", value: selectedReport.severity },
                    { label: "المُبلّغ", value: selectedReport.reportedBy },
                    { label: "الحالة", value: selectedReport.status },
                  ]) + `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:2">${selectedReport.description}</p></div>` +
                  (selectedReport.actionTaken ? `<div class="section"><h3 class="section-title">الإجراء المتخذ</h3><p style="font-size:12px;line-height:2">${selectedReport.actionTaken}</p></div>` : "") +
                  buildTableHTML(["المرحلة", "المعتمد", "التاريخ", "الحالة"],
                    selectedReport.approvals.map(a => [a.stage, a.approver, a.date, a.status === "معتمد" ? "✓ موقّع" : a.status])
                  ) + buildSignaturesHTML(["مسؤول الأمن", "مشرف السلامة", "مدير المرافق", "المدير العام"])}
                />}
              </DialogTitle>
            </DialogHeader>
            {selectedReport && (
              <Tabs defaultValue="details" className="mt-2">
                <TabsList className="grid grid-cols-4 w-full">
                  <TabsTrigger value="details" className="text-xs">البيانات</TabsTrigger>
                  <TabsTrigger value="workflow" className="text-xs">التدفق</TabsTrigger>
                  <TabsTrigger value="approvals" className="text-xs">الاعتمادات</TabsTrigger>
                  <TabsTrigger value="timeline" className="text-xs">السجل الزمني</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-4 mt-3">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                    <InfoField icon={FileText} label="التصنيف" value={<Badge variant="outline" className="text-[10px]">{selectedReport.category}</Badge>} />
                    <InfoField icon={ShieldAlert} label="النوع" value={<Badge variant="outline" className="text-[10px]">{selectedReport.type}</Badge>} />
                    <InfoField icon={AlertTriangle} label="الأولوية" value={<Badge className={cn("text-[10px]", priorityConfig[selectedReport.priority]?.color)}>{selectedReport.priority}</Badge>} />
                    <InfoField icon={AlertCircle} label="الخطورة" value={<Badge variant="outline" className={cn("text-[10px]", severityColor(selectedReport.severity))}>{selectedReport.severity}</Badge>} />
                    <InfoField icon={MapPin} label="المرفق" value={selectedReport.facility} />
                    <InfoField icon={MapPin} label="الموقع" value={selectedReport.location} />
                    <InfoField icon={Calendar} label="التاريخ" value={`${selectedReport.date} - ${selectedReport.time}`} />
                    <InfoField icon={User} label="المبلّغ" value={selectedReport.reportedBy} />
                    <InfoField icon={Phone} label="هاتف المبلّغ" value={selectedReport.reporterPhone} />
                  </div>

                  <div className="p-3 bg-muted/50 rounded-lg border">
                    <p className="text-xs font-bold mb-1 text-foreground">الوصف التفصيلي:</p>
                    <p className="text-sm text-foreground/80">{selectedReport.description}</p>
                  </div>

                  {selectedReport.involvedPersons && (
                    <div className="p-2 bg-destructive/5 rounded border border-destructive/20">
                      <p className="text-xs font-bold text-destructive">الأشخاص المعنيون:</p>
                      <p className="text-sm">{selectedReport.involvedPersons}</p>
                    </div>
                  )}
                  {selectedReport.witnesses && (
                    <div><p className="text-xs font-bold">الشهود:</p><p className="text-sm">{selectedReport.witnesses}</p></div>
                  )}
                  {selectedReport.evidenceDescription && (
                    <div className="p-2 bg-muted/30 rounded border">
                      <p className="text-xs font-bold flex items-center gap-1"><Camera className="h-3 w-3" /> الأدلة والمستندات:</p>
                      <p className="text-sm">{selectedReport.evidenceDescription}</p>
                    </div>
                  )}
                  {selectedReport.immediateAction && (
                    <div className="p-2 bg-warning/10 rounded border border-warning/20">
                      <p className="text-xs font-bold">الإجراء الفوري:</p>
                      <p className="text-sm">{selectedReport.immediateAction}</p>
                    </div>
                  )}
                  {selectedReport.actionTaken && (
                    <div><p className="text-xs font-bold">الإجراء المتخذ:</p><p className="text-sm">{selectedReport.actionTaken}</p></div>
                  )}

                  {/* الجهات الأمنية */}
                  <div className="grid grid-cols-2 gap-3">
                    {selectedReport.policeNotified && (
                      <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                        <p className="text-xs font-bold text-primary flex items-center gap-1"><Scale className="h-3 w-3" /> تم إبلاغ الشرطة</p>
                        {selectedReport.policeReportNumber && <p className="text-sm mt-1">رقم المحضر: <span className="font-mono">{selectedReport.policeReportNumber}</span></p>}
                      </div>
                    )}
                    {selectedReport.civilDefenseNotified && (
                      <div className="p-3 bg-destructive/5 rounded-lg border border-destructive/20">
                        <p className="text-xs font-bold text-destructive flex items-center gap-1"><Siren className="h-3 w-3" /> تم إبلاغ الدفاع المدني</p>
                      </div>
                    )}
                  </div>

                  {selectedReport.injuriesCount > 0 && (
                    <div className="p-2 bg-destructive/10 rounded border border-destructive/30">
                      <p className="text-xs font-bold text-destructive">عدد الإصابات: {selectedReport.injuriesCount}</p>
                    </div>
                  )}
                  {selectedReport.damageEstimate && (
                    <div><p className="text-xs font-bold">تقدير الأضرار:</p><p className="text-sm">{selectedReport.damageEstimate}</p></div>
                  )}

                  {/* المرفقات */}
                  {selectedReport.evidencePhotos && selectedReport.evidencePhotos.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-bold flex items-center gap-1"><Paperclip className="h-3 w-3" /> المرفقات والأدلة المصورة ({selectedReport.evidencePhotos.length})</p>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {selectedReport.evidencePhotos.map((url, i) => (
                          <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border overflow-hidden hover:ring-2 hover:ring-primary transition-all aspect-square">
                            <img src={url} alt={`دليل ${i + 1}`} className="w-full h-full object-cover" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedReport.resolution && (
                    <div className="p-3 bg-primary/5 rounded-lg border border-primary/20">
                      <p className="text-xs font-bold text-primary">النتيجة والتوصيات:</p>
                      <p className="text-sm mt-1">{selectedReport.resolution}</p>
                      {selectedReport.closedDate && <p className="text-[10px] text-muted-foreground mt-1">تاريخ الإغلاق: {selectedReport.closedDate}</p>}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="workflow" className="mt-3">
                  <WorkflowMap currentStatus={selectedReport.status} />
                  {selectedReport.status !== "مغلق" && (
                    <div className="flex justify-center mt-4">
                      <Button onClick={() => { advanceStatus(selectedReport.id); setSelectedReport(null) }}>
                        تقديم إلى المرحلة التالية: {nextStatus(selectedReport.status)} ←
                      </Button>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="approvals" className="mt-3">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right text-xs">المرحلة</TableHead>
                        <TableHead className="text-right text-xs">المعتمد</TableHead>
                        <TableHead className="text-right text-xs">التاريخ</TableHead>
                        <TableHead className="text-right text-xs">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedReport.approvals.length === 0 && (
                        <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground text-xs py-4">لا توجد اعتمادات بعد</TableCell></TableRow>
                      )}
                      {selectedReport.approvals.map((a, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-xs font-medium">{a.stage}</TableCell>
                          <TableCell className="text-xs">{a.approver}</TableCell>
                          <TableCell className="text-xs">{a.date}</TableCell>
                          <TableCell>
                            <Badge variant={a.status === "معتمد" ? "default" : a.status === "مرفوض" ? "destructive" : "secondary"} className="text-[9px]">
                              {a.status === "معتمد" && <CheckCircle2 className="h-3 w-3 ml-1" />}
                              {a.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TabsContent>

                <TabsContent value="timeline" className="mt-3">
                  <div className="space-y-3">
                    {selectedReport.timeline.map((t, i) => (
                      <div key={i} className="flex gap-3 items-start">
                        <div className="flex flex-col items-center">
                          <div className={cn("w-3 h-3 rounded-full", i === 0 ? "bg-primary" : "bg-muted-foreground/40")} />
                          {i < selectedReport.timeline.length - 1 && <div className="w-0.5 h-8 bg-border" />}
                        </div>
                        <div className="flex-1 pb-2">
                          <p className="text-sm font-medium">{t.action}</p>
                          <div className="flex gap-3 text-[10px] text-muted-foreground mt-0.5">
                            <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{t.date}</span>
                            <span className="flex items-center gap-1"><User className="h-3 w-3" />{t.by}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>
            )}
          </DialogContent>
        </Dialog>

        {/* ═══════ نموذج بلاغ جديد ═══════ */}
        <Dialog open={showNewReport} onOpenChange={v => { if (!v) { setShowNewReport(false); setNewFormTab("basic"); setPoliceNotified(false); setCivilDefenseNotified(false); cleanupFiles() } }}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-destructive" />
                نموذج تسجيل بلاغ أمني / سلامة (D1)
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitNew}>
              <Tabs value={newFormTab} onValueChange={setNewFormTab}>
                <FormTabs
                  tabs={[
                    { id: "basic", label: "البيانات الأساسية", icon: Shield },
                    { id: "reporter", label: "بيانات المبلّغ", icon: User },
                    { id: "location", label: "الموقع والتصنيف", icon: MapPin },
                    { id: "actions", label: "الإجراءات والأدلة", icon: ClipboardCheck },
                  ] as FormTabItem[]}
                  activeTab={newFormTab}
                  onTabChange={setNewFormTab}
                  className="mb-4"
                />

                <TabsContent value="basic" className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">تصنيف البلاغ *</Label>
                      <Select name="category" defaultValue="أمني">
                        <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="أمني">أمني</SelectItem>
                          <SelectItem value="سلامة">سلامة</SelectItem>
                          <SelectItem value="بيئي">بيئي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">نوع البلاغ *</Label>
                      <Select name="type" defaultValue="اشتباه">
                        <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["اختراق أمني", "سرقة", "تخريب", "دخول غير مصرح", "تهديد", "اشتباه", "حريق", "إصابة عمل", "تسرب مواد", "أخرى"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">الأولوية *</Label>
                      <Select name="priority" defaultValue="مهم">
                        <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["حرج", "عاجل", "مهم", "عادي"].map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">درجة الخطورة *</Label>
                      <Select name="severity" defaultValue="متوسط">
                        <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {["خطير", "متوسط", "بسيط"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5"><Label className="text-xs">عنوان البلاغ *</Label><Input name="title" required className="text-xs" /></div>
                  <div className="space-y-1.5"><Label className="text-xs">الوصف التفصيلي *</Label><Textarea name="description" required rows={3} className="text-xs" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">التاريخ *</Label><Input name="date" type="date" required className="text-xs" defaultValue={new Date().toISOString().split("T")[0]} /></div>
                    <div className="space-y-1.5"><Label className="text-xs">الوقت *</Label><Input name="time" type="time" required className="text-xs" /></div>
                  </div>
                  <div className="flex justify-end">
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("reporter")}>التالي ← بيانات المبلّغ</Button>
                  </div>
                </TabsContent>

                <TabsContent value="reporter" className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">اسم المبلّغ *</Label><Input name="reportedBy" required className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">رقم الهاتف</Label><Input name="reporterPhone" type="tel" className="text-xs" /></div>
                  </div>
                  <div className="space-y-1.5"><Label className="text-xs">القسم / الإدارة</Label><Input name="reporterDepartment" className="text-xs" /></div>
                  <div className="space-y-1.5"><Label className="text-xs">الأشخاص المعنيون</Label><Input name="involvedPersons" className="text-xs" placeholder="أسماء الأشخاص المتورطين أو المتضررين" /></div>
                  <div className="space-y-1.5"><Label className="text-xs">الشهود</Label><Input name="witnesses" className="text-xs" placeholder="أسماء الشهود إن وُجدوا" /></div>
                  <div className="flex justify-between">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setNewFormTab("basic")}>→ السابق</Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("location")}>التالي ← الموقع</Button>
                  </div>
                </TabsContent>

                <TabsContent value="location" className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">المرفق *</Label><Input name="facility" required className="text-xs" placeholder="مثال: المبنى الرئيسي" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">الموقع المحدد *</Label><Input name="location" required className="text-xs" placeholder="مثال: الطابق الأول - غرفة 105" /></div>
                  </div>
                  <div className="space-y-1.5"><Label className="text-xs">المنطقة / النطاق</Label><Input name="zone" className="text-xs" placeholder="مثال: المنطقة الحساسة أ" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">عدد الإصابات</Label><Input name="injuriesCount" type="number" min="0" defaultValue="0" className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">تقدير الأضرار</Label><Input name="damageEstimate" className="text-xs" placeholder="مثال: 5,000 ريال" /></div>
                  </div>
                  <div className="flex justify-between">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setNewFormTab("reporter")}>→ السابق</Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("actions")}>التالي ← الإجراءات</Button>
                  </div>
                </TabsContent>

                <TabsContent value="actions" className="space-y-3">
                  <div className="space-y-1.5"><Label className="text-xs">الإجراء الفوري المتخذ</Label><Textarea name="immediateAction" rows={2} className="text-xs" placeholder="ما هو الإجراء الذي تم اتخاذه فوراً؟" /></div>
                  <div className="space-y-1.5"><Label className="text-xs">الإجراءات الإضافية</Label><Textarea name="actionTaken" rows={2} className="text-xs" /></div>
                  <div className="space-y-1.5"><Label className="text-xs">وصف الأدلة والمستندات</Label><Textarea name="evidence" rows={2} className="text-xs" placeholder="صور، تسجيلات كاميرات، شهادات..." /></div>

                  {/* رفع المرفقات */}
                  <div className="space-y-2">
                    <Label className="text-xs flex items-center gap-1"><Camera className="h-3 w-3" /> صور ومرفقات الأدلة (حتى 10 ملفات)</Label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.pdf,.doc,.docx"
                      multiple
                      className="hidden"
                      onChange={e => handleFilesSelected(e.target.files)}
                    />
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={e => { e.preventDefault(); e.stopPropagation() }}
                      onDrop={e => { e.preventDefault(); e.stopPropagation(); handleFilesSelected(e.dataTransfer.files) }}
                      className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                    >
                      <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-1" />
                      <p className="text-[11px] text-muted-foreground">اضغط أو اسحب الملفات هنا</p>
                      <p className="text-[9px] text-muted-foreground">صور، PDF، مستندات — حتى 10 ملفات</p>
                    </div>
                    {newReportFiles.length > 0 && (
                      <div className="grid grid-cols-4 gap-2 mt-2">
                        {newReportFiles.map((f, i) => (
                          <div key={i} className="relative group rounded-lg border overflow-hidden aspect-square bg-muted/30">
                            {f.file.type.startsWith("image/") ? (
                              <img src={f.url} alt={f.file.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center p-1">
                                <FileText className="h-6 w-6 text-muted-foreground" />
                                <span className="text-[8px] text-muted-foreground text-center mt-1 line-clamp-2">{f.file.name}</span>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => removeFile(i)}
                              className="absolute top-0.5 left-0.5 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X className="h-3 w-3" />
                            </button>
                            <div className="absolute bottom-0 inset-x-0 bg-background/80 px-1 py-0.5">
                              <span className="text-[7px] text-muted-foreground truncate block">{(f.file.size / 1024).toFixed(0)} KB</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* الجهات الرسمية */}
                  <div className="p-3 rounded-lg border bg-muted/30 space-y-3">
                    <p className="text-xs font-bold text-foreground">إبلاغ الجهات الرسمية</p>
                    <div className="flex items-center gap-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox checked={policeNotified} onCheckedChange={v => setPoliceNotified(!!v)} />
                        <span className="text-xs">تم إبلاغ الشرطة</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <Checkbox checked={civilDefenseNotified} onCheckedChange={v => setCivilDefenseNotified(!!v)} />
                        <span className="text-xs">تم إبلاغ الدفاع المدني</span>
                      </label>
                    </div>
                    {policeNotified && (
                      <div className="space-y-1.5"><Label className="text-xs">رقم المحضر الشرطي</Label><Input name="policeReportNumber" className="text-xs" /></div>
                    )}
                  </div>

                  <div className="flex justify-between pt-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setNewFormTab("location")}>→ السابق</Button>
                    <Button type="submit" variant="destructive" className="px-8">
                      <ShieldAlert className="h-4 w-4 ml-1" /> تسجيل البلاغ
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </form>
          </DialogContent>
        </Dialog>

        {/* حوار المرفقات */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={attachmentTarget ? `بلاغ أمني ${attachmentTarget.id}` : ""}
          attachments={secAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setSecAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />
      </div>
      </Layout>
  )
}

// ───────── Helper Component ─────────
function InfoField({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
      <div>
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <div className="text-xs font-medium">{value}</div>
      </div>
    </div>
  )
}
