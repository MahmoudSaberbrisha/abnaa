import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import {
  Eye, CheckCircle, XCircle, RotateCcw, Clock, FileCheck, AlertTriangle, Shield, Timer,
  TrendingDown, CalendarIcon, Search, Download, Printer, User, Building2,
  DollarSign, Package, ArrowLeft, ChevronLeft, ChevronRight, Info,
  FileText, Layers, Zap, UserCheck, ArrowRightLeft, Bell, Users
} from "lucide-react"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { motion } from "framer-motion"
import { StatCard } from "@/components/StatCard"
import { toast } from "sonner"
import { useNavigate } from "react-router-dom"
import {
  getRequisitionStatusColor, formatCurrency, formatDate,
  type ApprovalRecord, type Requisition
} from "@/utils/procurementHelpers"
import { useApprovals, usePurchaseRequisitions } from "@/hooks/useProcurementData"

// === Types & Constants ===
interface Delegation {
  id: string
  fromApprover: string
  toApprover: string
  stage: string
  startDate: string
  endDate: string
  reason: string
  status: "نشط" | "منتهي" | "ملغي"
  createdAt: string
}

interface EscalationRecord {
  id: string
  approvalId: string
  requisitionId: string
  level: number
  escalatedTo: string
  reason: string
  escalatedAt: string
}

const DOA_LIMITS = [
  { stage: "معد", limit: 50000, role: "مقدم الطلب", color: "bg-muted", icon: FileText },
  { stage: "مراجع", limit: 100000, role: "رئيس القسم", color: "bg-primary/10", icon: Eye },
  { stage: "معتمد", limit: 250000, role: "مدير الإدارة", color: "bg-warning/10", icon: Shield },
  { stage: "معتمد نهائي", limit: 999999999, role: "المدير العام", color: "bg-success/10", icon: UserCheck },
]

const SLA_HOURS = 48
const SLA_WARNING_HOURS = 36

const ESCALATION_LEVELS = [
  { level: 1, label: "تنبيه أولي", hours: 36, target: "المعتمد المباشر", color: "text-warning", bgColor: "bg-warning/10" },
  { level: 2, label: "تصعيد لرئيس القسم", hours: 48, target: "رئيس القسم", color: "text-orange-600", bgColor: "bg-orange-500/10" },
  { level: 3, label: "تصعيد للمدير", hours: 72, target: "مدير الإدارة", color: "text-destructive", bgColor: "bg-destructive/10" },
  { level: 4, label: "تصعيد للإدارة العليا", hours: 96, target: "المدير العام", color: "text-destructive", bgColor: "bg-destructive/15" },
]

const APPROVER_OPTIONS = [
  { name: "سعد محمد الحربي", role: "مدير الإدارة" },
  { name: "عبدالرحمن المدير العام", role: "المدير العام" },
  { name: "سلطان الدوسري", role: "رئيس قسم المشتريات" },
  { name: "فهد التقنية", role: "مدير تقنية المعلومات" },
  { name: "أحمد محمد العتيبي", role: "مسؤول الشؤون الإدارية" },
  { name: "ماجد المرافق", role: "مدير المرافق" },
]

const approvalAiActions: AIQuickAction[] = [
  { id: "bottleneck", label: "اختناقات العمليات", icon: Timer, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل مسارات الاعتماد وحدد الاختناقات والتأخيرات" },
  { id: "sla", label: "تحليل SLA", icon: Clock, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل مدى الالتزام بمعايير SLA وقدم توصيات لتحسين زمن الاستجابة" },
  { id: "patterns", label: "أنماط الرفض", icon: XCircle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل أسباب رفض الطلبات وقدم توصيات لتقليل معدل الرفض" },
]

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

const stageActionColor = (action: string) => {
  switch (action) {
    case "موافقة": return "bg-success/15 text-success border-success/30"
    case "رفض": return "bg-destructive/15 text-destructive border-destructive/30"
    case "إعادة": return "bg-warning/15 text-warning border-warning/30"
    case "بانتظار": return "bg-muted text-muted-foreground"
    default: return "bg-muted text-muted-foreground"
  }
}

// === Component ===
export default function Approvals() {
  const navigate = useNavigate()
  const { data: dbApprovals = [] } = useApprovals()
  const { data: dbReqs = [] } = usePurchaseRequisitions()

  const initialApprovals = useMemo(() => dbApprovals.map((a: any) => ({
    id: a.id, requisitionId: a.entity_id || "", stage: a.stage || "معد",
    approver: a.approver_name || "", action: a.status || "بانتظار",
    date: a.created_at || "", comments: a.comments || "",
    amountLimit: a.amount_limit || undefined,
  } as ApprovalRecord)), [dbApprovals])

  const initialRequisitions = useMemo(() => dbReqs.map((r: any) => ({
    id: r.pr_number || r.id, title: r.title || "", department: r.department || "",
    requester: r.requester || "", priority: r.priority || "عادي", status: r.status || "مسودة",
    category: r.category || "تشغيلي", justification: r.justification || "", createdAt: r.created_at || "",
    approvalStage: r.approval_stage || "معد", totalEstimate: r.total_estimate || 0, items: (r.items as any[]) || [],
  } as Requisition)), [dbReqs])

  const [approvals, setApprovals] = useState<ApprovalRecord[]>([])
  const [requisitions, setRequisitions] = useState<Requisition[]>([])
  useMemo(() => { if (initialApprovals.length > 0) setApprovals(initialApprovals) }, [initialApprovals])
  useMemo(() => { if (initialRequisitions.length > 0) setRequisitions(initialRequisitions) }, [initialRequisitions])
  const [filterStage, setFilterStage] = useState("all")
  const [filterAction, setFilterAction] = useState("all")
  const [search, setSearch] = useState("")
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null)
  const [actionDialog, setActionDialog] = useState<{ approval: ApprovalRecord; action: "موافقة" | "رفض" | "إعادة" } | null>(null)
  const [actionComment, setActionComment] = useState("")
  const [page, setPage] = useState(1)
  const perPage = 10

  // Delegation state
  const [delegations, setDelegations] = useState<Delegation[]>([
    { id: "DEL-001", fromApprover: "سعد محمد الحربي", toApprover: "سلطان الدوسري", stage: "معتمد", startDate: "2024-03-20", endDate: "2024-03-30", reason: "إجازة سنوية", status: "نشط", createdAt: "2024-03-19T10:00:00Z" },
  ])
  const [showDelegationDialog, setShowDelegationDialog] = useState(false)
  const [delegationForm, setDelegationForm] = useState({ fromApprover: "", toApprover: "", stage: "", startDate: "", endDate: "", reason: "" })
  const [showDelegationsList, setShowDelegationsList] = useState(false)

  // Escalation state
  const [escalations, setEscalations] = useState<EscalationRecord[]>([])
  const [showEscalationPanel, setShowEscalationPanel] = useState(false)

  const pendingApprovals = useMemo(() => approvals.filter(a => a.action === "بانتظار"), [approvals])
  const filtered = useMemo(() => {
    let result = approvals
    if (filterStage !== "all") result = result.filter(a => a.stage === filterStage)
    if (filterAction !== "all") result = result.filter(a => a.action === filterAction)
    if (search) result = result.filter(a => a.id.includes(search) || a.requisitionId.includes(search) || a.approver.includes(search))
    if (dateFrom) result = result.filter(a => new Date(a.date) >= dateFrom)
    if (dateTo) result = result.filter(a => new Date(a.date) <= dateTo)
    return result
  }, [approvals, filterStage, filterAction, search, dateFrom, dateTo])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  const stats = useMemo(() => {
    const total = approvals.length
    const pending = pendingApprovals.length
    const approved = approvals.filter(a => a.action === "موافقة").length
    const rejected = approvals.filter(a => a.action === "رفض").length
    const activeDelegations = delegations.filter(d => d.status === "نشط").length
    const slaCompliance = (() => {
      const completed = approvals.filter(a => a.action === "موافقة" || a.action === "رفض")
      if (!completed.length) return 100
      const withinSLA = completed.filter(a => Math.round((Date.now() - new Date(a.date).getTime()) / 3600000) <= SLA_HOURS * 30).length
      return Math.round(withinSLA / completed.length * 100)
    })()
    // Count overdue
    const overdueCount = pendingApprovals.filter(a => {
      const hours = Math.round((Date.now() - new Date(a.date).getTime()) / (1000 * 60 * 60))
      return hours > SLA_HOURS
    }).length
    return { total, pending, approved, rejected, slaCompliance, activeDelegations, overdueCount }
  }, [approvals, pendingApprovals, delegations])

  const reqApprovals = selectedReqId ? approvals.filter(a => a.requisitionId === selectedReqId) : []
  const selectedReq = selectedReqId ? requisitions.find(r => r.id === selectedReqId) : null

  const checkSoD = (approval: ApprovalRecord): boolean => {
    const req = requisitions.find(r => r.id === approval.requisitionId)
    if (!req) return true
    return approval.approver !== req.requester
  }

  const checkSLA = (approval: ApprovalRecord): { overdue: boolean; warning: boolean; hours: number; pct: number; escalationLevel: number } => {
    const hours = Math.round((Date.now() - new Date(approval.date).getTime()) / (1000 * 60 * 60))
    const escalationLevel = ESCALATION_LEVELS.filter(e => hours >= e.hours).length
    return { overdue: hours > SLA_HOURS, warning: hours > SLA_WARNING_HOURS && hours <= SLA_HOURS, hours, pct: Math.min((hours / SLA_HOURS) * 100, 100), escalationLevel }
  }

  const checkDoA = (approval: ApprovalRecord): { withinLimit: boolean; limit: number } => {
    const req = requisitions.find(r => r.id === approval.requisitionId)
    const doa = DOA_LIMITS.find(d => d.stage === approval.stage)
    if (!req || !doa) return { withinLimit: true, limit: 0 }
    return { withinLimit: req.totalEstimate <= doa.limit, limit: doa.limit }
  }

  // Check active delegation for an approver
  const getActiveDelegation = (approver: string, stage: string) => {
    return delegations.find(d => d.fromApprover === approver && d.stage === stage && d.status === "نشط")
  }

  const handleApprovalAction = () => {
    if (!actionDialog) return
    const { approval, action } = actionDialog

    setApprovals(prev => prev.map(a => a.id === approval.id ? {
      ...a, action, date: new Date().toISOString(), comments: actionComment || undefined
    } : a))

    if (action === "موافقة") {
      const stages: Array<"معد" | "مراجع" | "معتمد" | "معتمد نهائي"> = ["معد", "مراجع", "معتمد", "معتمد نهائي"]
      const currentIdx = stages.indexOf(approval.stage as any)
      if (currentIdx < stages.length - 1) {
        const nextStage = stages[currentIdx + 1]
        const defaultApprover = nextStage === "معتمد" ? "سعد محمد الحربي" : nextStage === "معتمد نهائي" ? "عبدالرحمن المدير العام" : "المراجع المختص"
        // Check if there's a delegation
        const delegation = getActiveDelegation(defaultApprover, nextStage)
        const actualApprover = delegation ? delegation.toApprover : defaultApprover

        const nextApproval: ApprovalRecord = {
          id: `APR-${String(approvals.length + 1).padStart(3, "0")}`,
          requisitionId: approval.requisitionId,
          stage: nextStage,
          approver: actualApprover,
          action: "بانتظار",
          date: new Date().toISOString(),
        }
        setApprovals(prev => [...prev, nextApproval])
        setRequisitions(prev => prev.map(r => r.id === approval.requisitionId ? { ...r, approvalStage: nextStage, status: "بانتظار المراجعة" as const } : r))
        
        if (delegation) {
          toast.success(`تمت الموافقة وتحويل المرحلة التالية (${nextStage}) إلى ${actualApprover} بموجب التفويض`)
        } else {
          toast.success(`تمت الموافقة على ${approval.requisitionId} — المرحلة: ${approval.stage}`)
        }
      } else {
        setRequisitions(prev => prev.map(r => r.id === approval.requisitionId ? { ...r, approvalStage: "معتمد نهائي", status: "معتمد" as const } : r))
        toast.success(`تم الاعتماد النهائي لـ ${approval.requisitionId}`)
      }
    } else if (action === "رفض") {
      setRequisitions(prev => prev.map(r => r.id === approval.requisitionId ? { ...r, status: "مرفوض" as const } : r))
      toast.error(`تم رفض ${approval.requisitionId}`)
    } else if (action === "إعادة") {
      setRequisitions(prev => prev.map(r => r.id === approval.requisitionId ? { ...r, status: "مسودة" as const, approvalStage: "معد" as const } : r))
      toast.info(`تمت إعادة ${approval.requisitionId} للمعد`)
    }

    setActionDialog(null)
    setActionComment("")
  }

  const handleEscalate = (approval: ApprovalRecord) => {
    const sla = checkSLA(approval)
    const escalationLevel = ESCALATION_LEVELS[Math.min(sla.escalationLevel, ESCALATION_LEVELS.length - 1)]
    const newEscalation: EscalationRecord = {
      id: `ESC-${String(escalations.length + 1).padStart(3, "0")}`,
      approvalId: approval.id,
      requisitionId: approval.requisitionId,
      level: escalationLevel.level,
      escalatedTo: escalationLevel.target,
      reason: `تجاوز SLA — ${sla.hours} ساعة (المستوى ${escalationLevel.level})`,
      escalatedAt: new Date().toISOString(),
    }
    setEscalations(prev => [...prev, newEscalation])
    toast.warning(`تم التصعيد للمستوى ${escalationLevel.level}: ${escalationLevel.target}`)
  }

  const handleCreateDelegation = () => {
    const { fromApprover, toApprover, stage, startDate, endDate, reason } = delegationForm
    if (!fromApprover || !toApprover || !stage || !startDate || !endDate || !reason.trim()) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة")
      return
    }
    if (fromApprover === toApprover) {
      toast.error("لا يمكن التفويض لنفس الشخص")
      return
    }
    const newDelegation: Delegation = {
      id: `DEL-${String(delegations.length + 1).padStart(3, "0")}`,
      fromApprover, toApprover, stage, startDate, endDate, reason,
      status: "نشط",
      createdAt: new Date().toISOString(),
    }
    setDelegations(prev => [...prev, newDelegation])
    setShowDelegationDialog(false)
    setDelegationForm({ fromApprover: "", toApprover: "", stage: "", startDate: "", endDate: "", reason: "" })
    toast.success(`تم إنشاء تفويض من ${fromApprover} إلى ${toApprover}`)
  }

  const handleRevokeDelegation = (id: string) => {
    setDelegations(prev => prev.map(d => d.id === id ? { ...d, status: "ملغي" as const } : d))
    toast.success("تم إلغاء التفويض")
  }

  const buildApprovalContext = useCallback((actionId: string) => {
    return `إجمالي الاعتمادات: ${stats.total}\nبانتظار: ${stats.pending}\nموافقة: ${stats.approved}\nمرفوض: ${stats.rejected}\nSLA: ${SLA_HOURS}h\nمتأخر: ${stats.overdueCount}\nتفويضات نشطة: ${stats.activeDelegations}\nالاعتمادات:\n${approvals.map(a => `${a.id} - ${a.requisitionId} - ${a.stage} - ${a.approver} - ${a.action}`).join("\n")}`
  }, [approvals, stats])

  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const headers = "الرقم,رقم الطلب,المرحلة,المعتمد,الإجراء,التاريخ,ملاحظات\n"
    const rows = filtered.map(a => `${a.id},${a.requisitionId},${a.stage},${a.approver},${a.action},${a.date.split("T")[0]},${a.comments || ""}`).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "approvals.csv"; a.click()
  }

  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>سجل الاعتمادات</title>
      <style>
        body{font-family:'Segoe UI',Arial,sans-serif;padding:30px;color:#1a1a1a}
        .header{text-align:center;margin-bottom:30px;border-bottom:3px solid #4a7c59;padding-bottom:15px}
        .header h1{color:#4a7c59;margin:0 0 5px}
        .header p{color:#666;margin:0;font-size:13px}
        table{width:100%;border-collapse:collapse;margin:16px 0}
        th,td{border:1px solid #e5e7eb;padding:8px;text-align:right;font-size:12px}
        th{background:#f0f5f1;font-weight:600;color:#4a7c59}
        .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px}
        .stat{border:1px solid #e5e7eb;border-radius:8px;padding:10px;text-align:center}
        .stat-val{font-size:20px;font-weight:bold;color:#4a7c59}
        .stat-label{font-size:11px;color:#666}
        .badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:11px}
        .badge-success{background:#dcfce7;color:#166534}
        .badge-danger{background:#fee2e2;color:#991b1b}
        .badge-warning{background:#fef3c7;color:#92400e}
        .badge-muted{background:#f3f4f6;color:#6b7280}
        @media print{body{padding:15px}}
      </style></head><body>
      <div class="header">
        <h1>سجل الاعتمادات — مصفوفة DoA</h1>
        <p>التاريخ: ${new Date().toLocaleDateString("ar-SA")} | SLA: ${SLA_HOURS} ساعة</p>
      </div>
      <div class="stats">
        <div class="stat"><div class="stat-val">${stats.total}</div><div class="stat-label">إجمالي</div></div>
        <div class="stat"><div class="stat-val">${stats.pending}</div><div class="stat-label">بانتظار</div></div>
        <div class="stat"><div class="stat-val">${stats.approved}</div><div class="stat-label">معتمد</div></div>
        <div class="stat"><div class="stat-val">${stats.rejected}</div><div class="stat-label">مرفوض</div></div>
      </div>
      <table><tr><th>الرقم</th><th>رقم الطلب</th><th>المرحلة</th><th>الدور</th><th>المعتمد</th><th>الإجراء</th><th>التاريخ</th><th>ملاحظات</th></tr>
      ${filtered.map(a => {
        const badgeClass = a.action === "موافقة" ? "badge-success" : a.action === "رفض" ? "badge-danger" : a.action === "إعادة" ? "badge-warning" : "badge-muted"
        const role = DOA_LIMITS.find(d => d.stage === a.stage)?.role || ""
        return `<tr><td>${a.id}</td><td>${a.requisitionId}</td><td>${a.stage}</td><td>${role}</td><td>${a.approver}</td><td><span class="badge ${badgeClass}">${a.action}</span></td><td>${formatDate(a.date)}</td><td>${a.comments || "—"}</td></tr>`
      }).join("")}
      </table></body></html>`)
    w.document.close(); w.print()
  }

  const clearFilters = () => { setFilterStage("all"); setFilterAction("all"); setSearch(""); setDateFrom(undefined); setDateTo(undefined); setPage(1) }
  const hasFilters = filterStage !== "all" || filterAction !== "all" || search || dateFrom || dateTo

  return (
    <Layout title="مراجعة واعتماد الطلبات" subtitle="مصفوفة اعتماد DoA | فصل المهام SoD | تتبع SLA | تفويض الصلاحيات">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>
        {/* KPI Stats */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <StatCard title="إجمالي الاعتمادات" value={stats.total} icon={FileCheck} variant="blue" />
          <StatCard title="بانتظار الاعتماد" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="معتمد" value={stats.approved} icon={CheckCircle} variant="green" />
          <StatCard title="مرفوض" value={stats.rejected} icon={XCircle} variant="peach" />
          <StatCard title="التزام SLA" value={`${stats.slaCompliance}%`} icon={Timer} variant={stats.slaCompliance >= 80 ? "green" : "yellow"} trend={{ value: stats.slaCompliance >= 80 ? "جيد" : "تحسين", isPositive: stats.slaCompliance >= 80 }} />
          <StatCard title="متأخر عن SLA" value={stats.overdueCount} icon={AlertTriangle} variant={stats.overdueCount > 0 ? "peach" : "green"} />
          <StatCard title="تفويضات نشطة" value={stats.activeDelegations} icon={ArrowRightLeft} variant="blue" />
        </motion.div>

        {/* DoA Matrix + Escalation Levels */}
        <motion.div variants={itemVariants}>
          <Card className="border-primary/20">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  مصفوفة الصلاحيات المالية (DoA) — مسار الاعتماد
                </h3>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setShowDelegationsList(true)}>
                    <ArrowRightLeft className="h-3.5 w-3.5 ml-1" />التفويضات ({delegations.filter(d => d.status === "نشط").length})
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setShowDelegationDialog(true)}>
                    <Users className="h-3.5 w-3.5 ml-1" />تفويض جديد
                  </Button>
                </div>
              </div>

              {/* Visual Workflow Pipeline */}
              <div className="flex items-stretch gap-0 overflow-x-auto py-2">
                {DOA_LIMITS.map((d, i) => {
                  const IconComp = d.icon
                  const activeDelegation = delegations.find(del => del.stage === d.stage && del.status === "نشط")
                  return (
                    <div key={d.stage} className="flex items-center">
                      <div className={`relative border-2 rounded-xl p-4 min-w-[140px] text-center ${d.color} border-border hover:shadow-md transition-shadow`}>
                        <div className="w-10 h-10 rounded-full bg-background border-2 border-primary/30 mx-auto mb-2 grid place-items-center">
                          <IconComp className="h-4 w-4 text-primary" />
                        </div>
                        <p className="text-xs font-bold">{d.stage}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{d.role}</p>
                        <p className="font-bold text-sm mt-1">{d.limit >= 999999999 ? "غير محدود" : formatCurrency(d.limit)}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">SLA: {SLA_HOURS}h</p>
                        {activeDelegation && (
                          <Badge className="mt-2 bg-primary/10 text-primary text-[9px]">
                            <ArrowRightLeft className="h-2.5 w-2.5 ml-0.5" />مفوض: {activeDelegation.toApprover.split(" ")[0]}
                          </Badge>
                        )}
                      </div>
                      {i < DOA_LIMITS.length - 1 && (
                        <div className="flex flex-col items-center mx-1 gap-0.5">
                          <div className="w-8 h-0.5 bg-primary/30" />
                          <ArrowLeft className="h-3 w-3 text-primary/40" />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Escalation Levels Strip */}
              <div className="mt-3 border-t pt-3">
                <p className="text-[11px] font-semibold text-muted-foreground mb-2 flex items-center gap-1"><Bell className="h-3 w-3" />مستويات التصعيد عند تجاوز SLA:</p>
                <div className="grid grid-cols-4 gap-2">
                  {ESCALATION_LEVELS.map(e => (
                    <div key={e.level} className={`${e.bgColor} rounded-lg p-2 text-center`}>
                      <div className={`text-xs font-bold ${e.color}`}>المستوى {e.level}</div>
                      <div className="text-[10px] text-muted-foreground">{e.label}</div>
                      <div className="text-[10px] font-mono mt-0.5">≥ {e.hours}h</div>
                      <div className="text-[10px] text-muted-foreground">{e.target}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4 mt-3 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1"><Shield className="h-3 w-3 text-primary" />SoD: لا يجوز للمعد أن يكون المعتمد</span>
                <span className="flex items-center gap-1"><Timer className="h-3 w-3 text-warning" />SLA: {SLA_HOURS} ساعة لكل مرحلة</span>
                <span className="flex items-center gap-1"><Zap className="h-3 w-3 text-destructive" />تصعيد تلقائي عند التجاوز</span>
                <span className="flex items-center gap-1"><ArrowRightLeft className="h-3 w-3 text-primary" />تفويض الصلاحيات متاح</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Filters */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم أو المعتمد..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9" />
          </div>
          <Select value={filterStage} onValueChange={v => { setFilterStage(v); setPage(1) }}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="المرحلة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل المراحل</SelectItem>
              <SelectItem value="معد">معد</SelectItem>
              <SelectItem value="مراجع">مراجع</SelectItem>
              <SelectItem value="معتمد">معتمد</SelectItem>
              <SelectItem value="معتمد نهائي">معتمد نهائي</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterAction} onValueChange={v => { setFilterAction(v); setPage(1) }}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="الإجراء" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الإجراءات</SelectItem>
              <SelectItem value="بانتظار">بانتظار</SelectItem>
              <SelectItem value="موافقة">موافقة</SelectItem>
              <SelectItem value="رفض">رفض</SelectItem>
              <SelectItem value="إعادة">إعادة</SelectItem>
            </SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(!dateFrom && "text-muted-foreground")}><CalendarIcon className="h-4 w-4 ml-1" />{dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من"}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" /></PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(!dateTo && "text-muted-foreground")}><CalendarIcon className="h-4 w-4 ml-1" />{dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى"}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" /></PopoverContent>
          </Popover>
          {hasFilters && <Button variant="ghost" size="sm" onClick={clearFilters}>مسح الفلاتر</Button>}
          <div className="mr-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={handlePrint}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
          </div>
        </motion.div>

        {/* Pending Approvals */}
        {pendingApprovals.length > 0 && (
          <motion.div variants={itemVariants}>
            <Card className="border-warning/30 bg-warning/5">
              <CardContent className="pt-6">
                <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                  طلبات بانتظار الاعتماد ({pendingApprovals.length})
                  {stats.overdueCount > 0 && <Badge className="bg-destructive/15 text-destructive">{stats.overdueCount} متأخر</Badge>}
                </h3>
                <div className="space-y-4">
                  {pendingApprovals.map(a => {
                    const req = requisitions.find(r => r.id === a.requisitionId)
                    const sla = checkSLA(a)
                    const sod = checkSoD(a)
                    const doa = checkDoA(a)
                    const doaInfo = DOA_LIMITS.find(d => d.stage === a.stage)
                    const delegation = getActiveDelegation(a.approver, a.stage)
                    const currentEscLevel = ESCALATION_LEVELS.filter(e => sla.hours >= e.hours)
                    const highestEsc = currentEscLevel.length > 0 ? currentEscLevel[currentEscLevel.length - 1] : null
                    return (
                      <div key={a.id} className={`border rounded-xl p-4 bg-card space-y-3 transition-colors ${sla.overdue ? "border-destructive/40 shadow-sm shadow-destructive/10" : sla.warning ? "border-warning/40" : "border-border"}`}>
                        {/* Header */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-primary font-bold text-base">{a.requisitionId}</span>
                              <Badge variant="outline" className="text-xs">{a.stage}</Badge>
                              {doaInfo && <Badge variant="secondary" className="text-[10px]">{doaInfo.role}</Badge>}
                              {req && <Badge className={getRequisitionStatusColor(req.status)}>{req.status}</Badge>}
                            </div>
                            {req && <p className="text-sm font-medium">{req.title}</p>}
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {highestEsc && sla.overdue && (
                              <Badge className={`${highestEsc.bgColor} ${highestEsc.color} text-xs`}>
                                <Bell className="h-3 w-3 ml-1" />تصعيد مستوى {highestEsc.level}
                              </Badge>
                            )}
                            {sla.overdue && !highestEsc && <Badge className="bg-destructive/15 text-destructive text-xs"><Timer className="h-3 w-3 ml-1" />متأخر {sla.hours}h</Badge>}
                            {sla.warning && !sla.overdue && <Badge className="bg-warning/15 text-warning text-xs"><Timer className="h-3 w-3 ml-1" />تحذير {sla.hours}h</Badge>}
                            {!doa.withinLimit && <Badge className="bg-warning/15 text-warning text-xs">يتجاوز DoA</Badge>}
                            {!sod && <Badge className="bg-destructive/15 text-destructive text-xs"><Shield className="h-3 w-3 ml-1" />تعارض SoD</Badge>}
                            {delegation && <Badge className="bg-primary/10 text-primary text-xs"><ArrowRightLeft className="h-3 w-3 ml-1" />مفوض</Badge>}
                          </div>
                        </div>

                        {/* Details Grid */}
                        {req && (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-muted/30 rounded-lg p-3">
                            <div className="flex items-center gap-1.5">
                              <User className="h-3.5 w-3.5 text-muted-foreground" />
                              <div><p className="text-muted-foreground">مقدم الطلب</p><p className="font-medium">{req.requester}</p></div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                              <div><p className="text-muted-foreground">القسم</p><p className="font-medium">{req.department}</p></div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                              <div><p className="text-muted-foreground">القيمة التقديرية</p><p className="font-bold text-primary">{formatCurrency(req.totalEstimate)}</p></div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                              <div><p className="text-muted-foreground">الفئة</p><p className="font-medium">{req.category}</p></div>
                            </div>
                          </div>
                        )}

                        {/* Items Preview */}
                        {req && req.items.length > 0 && (
                          <div className="text-xs">
                            <p className="text-muted-foreground mb-1 flex items-center gap-1"><Package className="h-3 w-3" />الأصناف ({req.items.length}):</p>
                            <div className="flex flex-wrap gap-1.5">
                              {req.items.slice(0, 4).map((item, i) => (
                                <Badge key={i} variant="outline" className="text-[10px] font-normal">{item.name} × {item.quantity}</Badge>
                              ))}
                              {req.items.length > 4 && <Badge variant="secondary" className="text-[10px]">+{req.items.length - 4} أخرى</Badge>}
                            </div>
                          </div>
                        )}

                        {/* SLA Progress with escalation */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-3 text-xs">
                            <span className="text-muted-foreground shrink-0">SLA ({SLA_HOURS}h):</span>
                            <Progress value={sla.pct} className={cn("h-2.5 flex-1", sla.overdue ? "[&>div]:bg-destructive" : sla.warning ? "[&>div]:bg-warning" : "[&>div]:bg-primary")} />
                            <span className={cn("font-mono shrink-0", sla.overdue ? "text-destructive font-bold" : sla.warning ? "text-warning" : "text-muted-foreground")}>{sla.hours}h / {SLA_HOURS}h</span>
                          </div>
                          {sla.escalationLevel > 0 && (
                            <div className="flex gap-1">
                              {ESCALATION_LEVELS.slice(0, sla.escalationLevel).map(e => (
                                <Badge key={e.level} className={`${e.bgColor} ${e.color} text-[9px]`}>L{e.level}</Badge>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Approver + Actions */}
                        <div className="flex items-center justify-between pt-1 border-t flex-wrap gap-2">
                          <div className="text-xs text-muted-foreground">
                            المعتمد الحالي: <span className="font-medium text-foreground">{a.approver}</span>
                            {delegation && <span className="text-primary"> (مفوض من {delegation.fromApprover})</span>}
                          </div>
                          <div className="flex gap-2 flex-wrap">
                            <Button size="sm" onClick={() => setActionDialog({ approval: a, action: "موافقة" })} disabled={!sod} className="h-8">
                              <CheckCircle className="h-3.5 w-3.5 ml-1" />موافقة
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => setActionDialog({ approval: a, action: "رفض" })} className="h-8">
                              <XCircle className="h-3.5 w-3.5 ml-1" />رفض
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setActionDialog({ approval: a, action: "إعادة" })} className="h-8">
                              <RotateCcw className="h-3.5 w-3.5 ml-1" />إعادة
                            </Button>
                            {sla.overdue && (
                              <Button size="sm" variant="outline" onClick={() => handleEscalate(a)} className="h-8 text-destructive border-destructive/30 hover:bg-destructive/5">
                                <Bell className="h-3.5 w-3.5 ml-1" />تصعيد
                              </Button>
                            )}
                            <Button size="sm" variant="ghost" onClick={() => setSelectedReqId(a.requisitionId)} className="h-8">
                              <Eye className="h-3.5 w-3.5 ml-1" />تفاصيل
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Escalation History */}
        {escalations.length > 0 && (
          <motion.div variants={itemVariants}>
            <Card className="border-destructive/20">
              <CardContent className="pt-6">
                <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
                  <Bell className="h-4 w-4 text-destructive" />سجل التصعيدات ({escalations.length})
                </h3>
                <div className="space-y-2">
                  {escalations.map(e => (
                    <div key={e.id} className="flex items-center justify-between p-3 rounded-lg border bg-destructive/5 text-sm">
                      <div className="flex items-center gap-3">
                        <Badge className="bg-destructive/15 text-destructive">L{e.level}</Badge>
                        <span className="font-mono text-primary">{e.requisitionId}</span>
                        <span className="text-muted-foreground">→</span>
                        <span className="font-medium">{e.escalatedTo}</span>
                      </div>
                      <div className="text-xs text-muted-foreground">{formatDate(e.escalatedAt)}</div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* All Approvals History */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                سجل الاعتمادات
                <Badge variant="secondary" className="mr-2">{filtered.length} سجل</Badge>
              </h3>
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="text-right">الرقم</TableHead>
                  <TableHead className="text-right">رقم الطلب</TableHead>
                  <TableHead className="text-right">عنوان الطلب</TableHead>
                  <TableHead className="text-right">القيمة</TableHead>
                  <TableHead className="text-right">المرحلة</TableHead>
                  <TableHead className="text-right">الدور</TableHead>
                  <TableHead className="text-right">المعتمد</TableHead>
                  <TableHead className="text-right">الإجراء</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">ملاحظات</TableHead>
                  <TableHead className="text-right">إجراءات</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {paginated.map(a => {
                    const req = requisitions.find(r => r.id === a.requisitionId)
                    const doaInfo = DOA_LIMITS.find(d => d.stage === a.stage)
                    return (
                      <TableRow key={a.id} className="hover:bg-muted/50">
                        <TableCell className="font-mono text-xs">{a.id}</TableCell>
                        <TableCell className="font-mono text-primary font-medium cursor-pointer hover:underline" onClick={() => setSelectedReqId(a.requisitionId)}>{a.requisitionId}</TableCell>
                        <TableCell className="text-xs max-w-[150px] truncate">{req?.title || "—"}</TableCell>
                        <TableCell className="text-xs font-medium">{req ? formatCurrency(req.totalEstimate) : "—"}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{a.stage}</Badge></TableCell>
                        <TableCell className="text-[10px] text-muted-foreground">{doaInfo?.role || "—"}</TableCell>
                        <TableCell className="text-xs">{a.approver}</TableCell>
                        <TableCell><Badge className={stageActionColor(a.action)}>{a.action}</Badge></TableCell>
                        <TableCell className="text-xs">{formatDate(a.date)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[120px] truncate">{a.comments || "—"}</TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onView={() => setSelectedReqId(a.requisitionId)}
                            hide={["edit", "attachments", "print", "delete"]}
                            extraActions={a.action === "بانتظار" ? [
                              { label: "موافقة", icon: <CheckCircle className="h-3.5 w-3.5" />, onClick: () => setActionDialog({ approval: a, action: "موافقة" }) },
                              { label: "رفض", icon: <XCircle className="h-3.5 w-3.5" />, onClick: () => setActionDialog({ approval: a, action: "رفض" }), destructive: true },
                            ] : []}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {paginated.length === 0 && <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">لا توجد اعتمادات مطابقة</TableCell></TableRow>}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">صفحة {page} من {totalPages} ({filtered.length} سجل)</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronRight className="h-4 w-4" /></Button>
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                      <Button key={p} size="sm" variant={page === p ? "default" : "outline"} onClick={() => setPage(p)}>{p}</Button>
                    ))}
                    <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronLeft className="h-4 w-4" /></Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Approval Action Dialog */}
        <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
          <DialogContent className="max-w-lg">
            {actionDialog && (() => {
              const req = requisitions.find(r => r.id === actionDialog.approval.requisitionId)
              const doa = checkDoA(actionDialog.approval)
              const sod = checkSoD(actionDialog.approval)
              const doaInfo = DOA_LIMITS.find(d => d.stage === actionDialog.approval.stage)
              const delegation = getActiveDelegation(actionDialog.approval.approver, actionDialog.approval.stage)
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      {actionDialog.action === "موافقة" ? <CheckCircle className="h-5 w-5 text-success" /> : actionDialog.action === "رفض" ? <XCircle className="h-5 w-5 text-destructive" /> : <RotateCcw className="h-5 w-5 text-warning" />}
                      تأكيد {actionDialog.action}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="bg-muted/50 p-4 rounded-lg space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">الطلب:</span><span className="font-mono font-bold text-primary">{actionDialog.approval.requisitionId}</span></div>
                      {req && <div className="flex justify-between"><span className="text-muted-foreground">العنوان:</span><span className="font-medium">{req.title}</span></div>}
                      {req && <div className="flex justify-between"><span className="text-muted-foreground">القيمة:</span><span className="font-bold">{formatCurrency(req.totalEstimate)}</span></div>}
                      <div className="flex justify-between"><span className="text-muted-foreground">المرحلة:</span><span>{actionDialog.approval.stage} ({doaInfo?.role})</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">حد الصلاحية:</span><span>{doa.limit >= 999999999 ? "غير محدود" : formatCurrency(doa.limit)}</span></div>
                      {delegation && (
                        <div className="flex justify-between"><span className="text-muted-foreground">بموجب تفويض من:</span><span className="text-primary font-medium">{delegation.fromApprover}</span></div>
                      )}
                    </div>

                    {(!doa.withinLimit || !sod) && (
                      <div className="space-y-2">
                        {!doa.withinLimit && (
                          <div className="flex items-center gap-2 p-2 rounded bg-warning/10 text-warning text-xs">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            <span>القيمة تتجاوز حد صلاحية هذه المرحلة ({formatCurrency(doa.limit)})</span>
                          </div>
                        )}
                        {!sod && (
                          <div className="flex items-center gap-2 p-2 rounded bg-destructive/10 text-destructive text-xs">
                            <Shield className="h-4 w-4 shrink-0" />
                            <span>تعارض فصل المهام (SoD): المعتمد هو نفسه مقدم الطلب</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">الإجراء:</span>
                      <Badge className={cn("text-sm px-3 py-1", stageActionColor(actionDialog.action))}>{actionDialog.action}</Badge>
                    </div>

                    <div className="space-y-2">
                      <Label>ملاحظات {actionDialog.action === "رفض" ? "(مطلوبة)" : "(اختيارية)"}</Label>
                      <Textarea value={actionComment} onChange={e => setActionComment(e.target.value)} required={actionDialog.action === "رفض"} placeholder="أدخل ملاحظاتك..." rows={3} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setActionDialog(null)}>إلغاء</Button>
                    <Button
                      onClick={handleApprovalAction}
                      className={cn(actionDialog.action === "رفض" && "bg-destructive text-destructive-foreground hover:bg-destructive/90", actionDialog.action === "إعادة" && "bg-warning text-warning-foreground hover:bg-warning/90")}
                      disabled={(actionDialog.action === "رفض" && !actionComment.trim()) || (!sod && actionDialog.action === "موافقة")}
                    >
                      تأكيد {actionDialog.action}
                    </Button>
                  </DialogFooter>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* Delegation Dialog */}
        <Dialog open={showDelegationDialog} onOpenChange={setShowDelegationDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-primary" />إنشاء تفويض صلاحيات</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>المفوِّض (من) *</Label>
                  <Select value={delegationForm.fromApprover} onValueChange={v => setDelegationForm(prev => ({ ...prev, fromApprover: v }))}>
                    <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                    <SelectContent>
                      {APPROVER_OPTIONS.map(a => <SelectItem key={a.name} value={a.name}>{a.name} — {a.role}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>المفوَّض إليه (إلى) *</Label>
                  <Select value={delegationForm.toApprover} onValueChange={v => setDelegationForm(prev => ({ ...prev, toApprover: v }))}>
                    <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                    <SelectContent>
                      {APPROVER_OPTIONS.filter(a => a.name !== delegationForm.fromApprover).map(a => <SelectItem key={a.name} value={a.name}>{a.name} — {a.role}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label>مرحلة الاعتماد *</Label>
                <Select value={delegationForm.stage} onValueChange={v => setDelegationForm(prev => ({ ...prev, stage: v }))}>
                  <SelectTrigger><SelectValue placeholder="اختر المرحلة..." /></SelectTrigger>
                  <SelectContent>
                    {DOA_LIMITS.map(d => <SelectItem key={d.stage} value={d.stage}>{d.stage} — {d.role} (حتى {d.limit >= 999999999 ? "غير محدود" : formatCurrency(d.limit)})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>من تاريخ *</Label>
                  <Input type="date" value={delegationForm.startDate} onChange={e => setDelegationForm(prev => ({ ...prev, startDate: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>إلى تاريخ *</Label>
                  <Input type="date" value={delegationForm.endDate} onChange={e => setDelegationForm(prev => ({ ...prev, endDate: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>سبب التفويض *</Label>
                <Textarea value={delegationForm.reason} onChange={e => setDelegationForm(prev => ({ ...prev, reason: e.target.value }))} placeholder="مثال: إجازة سنوية، رحلة عمل..." rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDelegationDialog(false)}>إلغاء</Button>
              <Button onClick={handleCreateDelegation}><ArrowRightLeft className="h-4 w-4 ml-1" />إنشاء التفويض</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delegations List */}
        <Dialog open={showDelegationsList} onOpenChange={setShowDelegationsList}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><ArrowRightLeft className="h-5 w-5 text-primary" />سجل التفويضات</DialogTitle></DialogHeader>
            {delegations.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">لا توجد تفويضات</p>
            ) : (
              <div className="space-y-3">
                {delegations.map(d => (
                  <Card key={d.id} className={d.status === "نشط" ? "border-primary/30" : "opacity-60"}>
                    <CardContent className="p-4 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-primary font-bold">{d.id}</span>
                          <Badge className={d.status === "نشط" ? "bg-success/15 text-success" : d.status === "ملغي" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"}>{d.status}</Badge>
                          <Badge variant="outline">{d.stage}</Badge>
                        </div>
                        {d.status === "نشط" && (
                          <Button size="sm" variant="outline" className="text-destructive border-destructive/30 h-7" onClick={() => handleRevokeDelegation(d.id)}>
                            <XCircle className="h-3 w-3 ml-1" />إلغاء
                          </Button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div><span className="text-muted-foreground">من:</span> <span className="font-medium">{d.fromApprover}</span></div>
                        <div><span className="text-muted-foreground">إلى:</span> <span className="font-medium text-primary">{d.toApprover}</span></div>
                        <div><span className="text-muted-foreground">الفترة:</span> {d.startDate} → {d.endDate}</div>
                        <div><span className="text-muted-foreground">السبب:</span> {d.reason}</div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <Button onClick={() => { setShowDelegationsList(false); setShowDelegationDialog(true) }}>
                <Users className="h-4 w-4 ml-1" />تفويض جديد
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Requisition Detail */}
        <Dialog open={!!selectedReqId} onOpenChange={() => setSelectedReqId(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            {selectedReq && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    تفاصيل الطلب {selectedReq.id}
                  </DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="details" className="w-full">
                  <TabsList className="w-full justify-start">
                    <TabsTrigger value="details">البيانات الأساسية</TabsTrigger>
                    <TabsTrigger value="items">الأصناف ({selectedReq.items.length})</TabsTrigger>
                    <TabsTrigger value="workflow">مسار الاعتماد</TabsTrigger>
                  </TabsList>

                  <TabsContent value="details" className="space-y-4 mt-4">
                    <h3 className="font-bold text-lg">{selectedReq.title}</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground text-xs">مقدم الطلب</p><p className="font-medium">{selectedReq.requester}</p></div></div>
                        <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground text-xs">القسم</p><p className="font-medium">{selectedReq.department}</p></div></div>
                        <div className="flex items-center gap-2"><CalendarIcon className="h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground text-xs">تاريخ الإنشاء</p><p className="font-medium">{formatDate(selectedReq.createdAt)}</p></div></div>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground text-xs">القيمة التقديرية</p><p className="font-bold text-primary text-lg">{formatCurrency(selectedReq.totalEstimate)}</p></div></div>
                        <div className="flex items-center gap-2"><Layers className="h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground text-xs">الفئة</p><Badge variant="outline">{selectedReq.category}</Badge></div></div>
                        <div className="flex items-center gap-2"><Info className="h-4 w-4 text-muted-foreground" /><div><p className="text-muted-foreground text-xs">الحالة</p><Badge className={getRequisitionStatusColor(selectedReq.status)}>{selectedReq.status}</Badge></div></div>
                      </div>
                    </div>
                    {selectedReq.justification && (
                      <div className="bg-muted/30 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-1">المبرر:</p>
                        <p className="text-sm">{selectedReq.justification}</p>
                      </div>
                    )}
                    <div className="flex gap-2 pt-2">
                      <Button size="sm" variant="outline" onClick={() => { setSelectedReqId(null); navigate("/procurement/requisitions") }}>
                        <FileText className="h-3.5 w-3.5 ml-1" />عرض في صفحة الطلبات
                      </Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="items" className="mt-4">
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead className="text-right">#</TableHead>
                        <TableHead className="text-right">الصنف</TableHead>
                        <TableHead className="text-right">الكمية</TableHead>
                        <TableHead className="text-right">الوحدة</TableHead>
                        <TableHead className="text-right">السعر التقديري</TableHead>
                        <TableHead className="text-right">الإجمالي</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {selectedReq.items.map((item, i) => (
                          <TableRow key={i}>
                            <TableCell className="font-mono text-xs">{i + 1}</TableCell>
                            <TableCell className="font-medium text-sm">{item.name}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>{item.unit}</TableCell>
                            <TableCell>{formatCurrency(item.estimatedPrice)}</TableCell>
                            <TableCell className="font-medium">{formatCurrency(item.quantity * item.estimatedPrice)}</TableCell>
                          </TableRow>
                        ))}
                        <TableRow className="bg-muted/30 font-bold">
                          <TableCell colSpan={5} className="text-left">الإجمالي</TableCell>
                          <TableCell>{formatCurrency(selectedReq.totalEstimate)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </TabsContent>

                  <TabsContent value="workflow" className="mt-4 space-y-4">
                    {/* Visual Workflow Pipeline */}
                    <div className="flex items-center justify-center gap-0 py-4 overflow-x-auto">
                      {(["معد", "مراجع", "معتمد", "معتمد نهائي"] as const).map((stage, i) => {
                        const record = reqApprovals.find(a => a.stage === stage)
                        const doa = DOA_LIMITS.find(d => d.stage === stage)
                        const isActive = record?.action === "بانتظار"
                        const isDone = record?.action === "موافقة"
                        const isRejected = record?.action === "رفض"
                        const sla = record ? checkSLA(record) : null
                        return (
                          <div key={stage} className="flex items-center">
                            <div className={cn(
                              "flex flex-col items-center gap-1 px-4 py-3 rounded-xl border-2 min-w-[120px] text-center transition-all",
                              isDone ? "border-success bg-success/5" : isRejected ? "border-destructive bg-destructive/5" : isActive ? "border-warning bg-warning/5 ring-2 ring-warning/30" : "border-muted bg-muted/30"
                            )}>
                              <div className={cn("w-10 h-10 rounded-full grid place-items-center", isDone ? "bg-success text-success-foreground" : isRejected ? "bg-destructive text-destructive-foreground" : isActive ? "bg-warning text-warning-foreground animate-pulse" : "bg-muted")}>
                                {isDone ? <CheckCircle className="h-5 w-5" /> : isRejected ? <XCircle className="h-5 w-5" /> : isActive ? <Clock className="h-5 w-5" /> : <span className="text-sm font-bold">{i + 1}</span>}
                              </div>
                              <span className="text-xs font-bold">{stage}</span>
                              <span className="text-[9px] text-muted-foreground">{doa?.role}</span>
                              {record && <span className="text-[9px] text-muted-foreground">{record.approver}</span>}
                              {record && record.action !== "بانتظار" && <span className="text-[9px]">{formatDate(record.date)}</span>}
                              {isActive && sla && (
                                <div className="w-full mt-1">
                                  <Progress value={sla.pct} className={cn("h-1.5", sla.overdue ? "[&>div]:bg-destructive" : sla.warning ? "[&>div]:bg-warning" : "[&>div]:bg-primary")} />
                                  <span className={cn("text-[8px] font-mono", sla.overdue ? "text-destructive" : "text-muted-foreground")}>{sla.hours}h</span>
                                </div>
                              )}
                            </div>
                            {i < 3 && (
                              <div className={cn("w-10 h-0.5 mx-1", isDone ? "bg-success" : "bg-muted")} />
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <Separator />

                    {/* Detailed timeline */}
                    <div className="space-y-2">
                      {(["معد", "مراجع", "معتمد", "معتمد نهائي"] as const).map(stage => {
                        const record = reqApprovals.find(a => a.stage === stage)
                        const doa = DOA_LIMITS.find(d => d.stage === stage)
                        const sla = record ? checkSLA(record) : null
                        return (
                          <div key={stage} className="flex items-center gap-3 p-3 rounded-lg border">
                            {record?.action === "موافقة" ? <CheckCircle className="h-5 w-5 text-success shrink-0" /> : record?.action === "رفض" ? <XCircle className="h-5 w-5 text-destructive shrink-0" /> : record?.action === "بانتظار" ? <Clock className="h-5 w-5 text-warning shrink-0 animate-pulse" /> : <div className="h-5 w-5 rounded-full border-2 border-muted shrink-0" />}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-medium text-sm">{stage}</span>
                                <span className="text-[10px] text-muted-foreground">({doa?.role})</span>
                                {doa && <span className="text-[10px] text-muted-foreground">حد: {doa.limit >= 999999999 ? "∞" : formatCurrency(doa.limit)}</span>}
                                {record?.action === "بانتظار" && sla && sla.overdue && (
                                  <Badge className="bg-destructive/15 text-destructive text-[9px]"><Timer className="h-2.5 w-2.5 ml-0.5" />{sla.hours}h متأخر</Badge>
                                )}
                              </div>
                              {record && <span className="text-xs text-muted-foreground">{record.approver} — {formatDate(record.date)}</span>}
                              {record?.comments && <p className="text-xs text-muted-foreground mt-0.5 bg-muted/30 rounded px-2 py-1">{record.comments}</p>}
                            </div>
                            {record && <Badge className={stageActionColor(record.action)}>{record.action}</Badge>}
                          </div>
                        )
                      })}
                    </div>
                  </TabsContent>
                </Tabs>
              </>
            )}
          </DialogContent>
        </Dialog>

        <PageAIAnalysisPanel title="تحليلات الاعتمادات" actions={approvalAiActions} buildContext={buildApprovalContext} />
      </motion.div>
    </Layout>
  )
}
