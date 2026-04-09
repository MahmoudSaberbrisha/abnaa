import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { ClipboardCheck, Plus, Search, Loader2, FileText, Users, Calendar, FolderKanban, Code2, CheckCircle2, XCircle, Send, FlaskConical, GraduationCap, Star, Lock, ChevronLeft, ChevronDown, ChevronUp, Bell, Sparkles, Download, Filter, BarChart3, Clock, TrendingUp } from "lucide-react"
import { useState, useMemo, useCallback } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useITProjects, useITDevRequests } from "@/hooks/useITProjectsData"

interface Handover {
  id: string; handoverNumber: string; projectId: string; devRequestId: string | null
  sourceType: string; handoverDate: string | null
  handoverType: string; authorityName: string | null; authorityTitle: string | null
  department: string | null; items: any[]; executionDuration: string | null
  teamSignatures: any[]; techOfficer: string | null; itManager: string | null
  trainingLocation: string | null; trainingDuration: string | null
  status: string; notes: string | null; createdAt: string
  workflowStage: string
  approvedBy: string | null; approvedDate: string | null
  developerCompany: string | null; developerDeliveryDate: string | null
  testingDate: string | null; testingResult: string | null; testingNotes: string | null
  trainingDate: string | null; trainingAttendees: any[]
  evaluationScore: number | null; evaluationNotes: string | null; evaluatedBy: string | null
  memberEvaluations: any[]
  closedAt: string | null; closedBy: string | null
  workflowHistory: any[]
}

const mapHandover = (r: any): Handover => ({
  id: r.id, handoverNumber: r.handover_number, projectId: r.project_id || "",
  devRequestId: r.dev_request_id || null, sourceType: r.source_type || "project",
  handoverDate: r.handover_date, handoverType: r.handover_type,
  authorityName: r.authority_name, authorityTitle: r.authority_title,
  department: r.department, items: r.items || [], executionDuration: r.execution_duration,
  teamSignatures: r.team_signatures || [], techOfficer: r.tech_officer,
  itManager: r.it_manager, trainingLocation: r.training_location,
  trainingDuration: r.training_duration, status: r.status, notes: r.notes, createdAt: r.created_at,
  workflowStage: r.workflow_stage || "draft",
  approvedBy: r.approved_by, approvedDate: r.approved_date,
  developerCompany: r.developer_company, developerDeliveryDate: r.developer_delivery_date,
  testingDate: r.testing_date, testingResult: r.testing_result, testingNotes: r.testing_notes,
  trainingDate: r.training_date, trainingAttendees: r.training_attendees || [],
  evaluationScore: r.evaluation_score, evaluationNotes: r.evaluation_notes, evaluatedBy: r.evaluated_by,
  memberEvaluations: r.member_evaluations || [],
  closedAt: r.closed_at, closedBy: r.closed_by,
  workflowHistory: r.workflow_history || [],
})

const WORKFLOW_STAGES = [
  { key: "draft", label: "إنشاء المحضر", icon: FileText, color: "text-muted-foreground" },
  { key: "approved", label: "اعتماد المسؤول", icon: CheckCircle2, color: "text-success" },
  { key: "sent_to_developer", label: "تسليم للشركة المطورة", icon: Send, color: "text-info" },
  { key: "testing", label: "اختبار العمل", icon: FlaskConical, color: "text-warning" },
  { key: "training", label: "تسليم وتدريب", icon: GraduationCap, color: "text-primary" },
  { key: "evaluation", label: "الاعتماد والتقييم", icon: Star, color: "text-[hsl(var(--brand-gold,43,74%,49%))]" },
  { key: "closed", label: "الإغلاق", icon: Lock, color: "text-success" },
]

const getStageIndex = (stage: string) => WORKFLOW_STAGES.findIndex(s => s.key === stage)
const getStageLabel = (stage: string) => WORKFLOW_STAGES.find(s => s.key === stage)?.label || stage

const typeOptions = ["استلام", "تسليم وتدريب"]
const statusConfig: Record<string, string> = {
  "مسودة": "bg-muted text-muted-foreground", "معتمد": "bg-success/15 text-success",
  "مرفوض": "bg-destructive/15 text-destructive",
}
const EMPTY = "__none__"

const emptyForm = {
  source_type: "project" as "project" | "dev_request",
  project_id: "", dev_request_id: "",
  handover_date: new Date().toISOString().split("T")[0], handover_type: "استلام",
  authority_name: "", authority_title: "", department: "", execution_duration: "",
  tech_officer: "", it_manager: "", training_location: "", training_duration: "",
  status: "مسودة", notes: "",
  items: [{ page_main: "", page_sub: "", operation_type: "جديد", actions: "", clarifications: "" }],
}

function WorkflowStepper({ currentStage, collapsed = false }: { currentStage: string; collapsed?: boolean }) {
  const currentIdx = getStageIndex(currentStage)
  if (collapsed) {
    const current = WORKFLOW_STAGES[currentIdx]
    const Icon = current?.icon || FileText
    return (
      <div className="flex items-center gap-2 py-1 px-1">
        <div className="w-7 h-7 rounded-full flex items-center justify-center border-2 border-primary bg-primary/10 text-primary">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <span className="text-xs font-bold text-primary">{current?.label}</span>
        <span className="text-[10px] text-muted-foreground">({currentIdx + 1}/{WORKFLOW_STAGES.length})</span>
      </div>
    )
  }
  return (
    <div className="flex items-center gap-0 overflow-x-auto py-3 px-1">
      {WORKFLOW_STAGES.map((stage, idx) => {
        const Icon = stage.icon
        const isDone = idx < currentIdx
        const isCurrent = idx === currentIdx
        const isFuture = idx > currentIdx
        return (
          <div key={stage.key} className="flex items-center shrink-0">
            <div className={cn(
              "flex flex-col items-center gap-1 min-w-[70px]",
              isFuture && "opacity-40"
            )}>
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all",
                isDone && "bg-success border-success text-white",
                isCurrent && "border-primary bg-primary/10 text-primary ring-2 ring-primary/20",
                isFuture && "border-muted-foreground/30 text-muted-foreground/50"
              )}>
                {isDone ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-3.5 w-3.5" />}
              </div>
              <span className={cn(
                "text-[9px] text-center leading-tight font-medium max-w-[72px]",
                isCurrent && "text-primary font-bold",
                isDone && "text-success",
                isFuture && "text-muted-foreground/50"
              )}>{stage.label}</span>
            </div>
            {idx < WORKFLOW_STAGES.length - 1 && (
              <div className={cn(
                "w-6 h-0.5 mx-0.5 mt-[-14px]",
                idx < currentIdx ? "bg-success" : "bg-muted-foreground/20"
              )} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function StepperToggle({ currentStage }: { currentStage: string }) {
  const [expanded, setExpanded] = useState(true)
  return (
    <div>
      <div className="flex items-center justify-between px-3 pt-2">
        <span className="text-[10px] text-muted-foreground font-medium">مراحل سير العمل</span>
        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </Button>
      </div>
      <WorkflowStepper currentStage={currentStage} collapsed={!expanded} />
    </div>
  )
}

export default function ITProjectHandover() {
  const qc = useQueryClient()
  const { data: projects = [] } = useITProjects()
  const { data: devRequests = [] } = useITDevRequests()
  const { data: handovers = [], isLoading } = useQuery({
    queryKey: ["it-project-handovers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_handovers").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(mapHandover)
    },
  })

  const createMut = useMutation({
    mutationFn: async (p: Record<string, unknown>) => {
      const { error } = await supabase.from("it_project_handovers").insert(p as any)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-handovers"] }); toast.success("تم إنشاء المحضر") },
    onError: () => toast.error("فشل الإنشاء"),
  })
  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => {
      const { error } = await supabase.from("it_project_handovers").update({ ...p, updated_at: new Date().toISOString() } as any).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-handovers"] }); toast.success("تم التحديث") },
    onError: () => toast.error("فشل التحديث"),
  })
  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_project_handovers").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-handovers"] }); toast.success("تم الحذف") },
    onError: () => toast.error("فشل الحذف"),
  })

  const [search, setSearch] = useState("")
  const [detailTab, setDetailTab] = useState<"info" | "log">("info")
  const [pageTab, setPageTab] = useState<"استلام" | "تسليم وتدريب">("استلام")
  const [filterStage, setFilterStage] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Handover | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Handover | null>(null)
  const [detail, setDetail] = useState<Handover | null>(null)
  const [attachmentTarget, setAttachmentTarget] = useState<{ id: string; label: string } | null>(null)
  const [handoverAttachments, setHandoverAttachments] = useState<Record<string, AttachmentInfo[]>>({})
  const [actionDialog, setActionDialog] = useState<{ type: string; handover: Handover } | null>(null)
  const [actionForm, setActionForm] = useState<Record<string, string>>({})
  const [itemActionDialog, setItemActionDialog] = useState<{ handover: Handover; itemIndex: number } | null>(null)
  const [itemActionForm, setItemActionForm] = useState<Record<string, string>>({})
  const [evalMemberDialog, setEvalMemberDialog] = useState<{ handover: Handover; memberIndex: number } | null>(null)
  const [evalMemberForm, setEvalMemberForm] = useState<Record<string, string>>({})
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiFilling, setAiFilling] = useState(false)

  const receptionStages = ["draft", "approved", "sent_to_developer", "testing"]
  const deliveryStages = ["training", "evaluation", "closed"]
  const filtered = useMemo(() => handovers.filter(h => {
    if (pageTab === "استلام" && !receptionStages.includes(h.workflowStage) && h.handoverType !== "استلام") return false
    if (pageTab === "تسليم وتدريب" && !deliveryStages.includes(h.workflowStage) && h.handoverType !== "تسليم وتدريب") return false
    if (search && !h.handoverNumber.includes(search) && !(h.authorityName || "").includes(search) && !getSourceName(h).includes(search)) return false
    if (filterStage && h.workflowStage !== filterStage) return false
    if (filterStatus && h.status !== filterStatus) return false
    return true
  }), [handovers, search, pageTab, filterStage, filterStatus])

  // Stats
  const stats = useMemo(() => {
    const total = handovers.length
    const drafts = handovers.filter(h => h.workflowStage === "draft").length
    const inProgress = handovers.filter(h => !["draft", "closed"].includes(h.workflowStage)).length
    const closed = handovers.filter(h => h.workflowStage === "closed").length
    const avgScore = (() => {
      const scores = handovers.filter(h => h.evaluationScore).map(h => h.evaluationScore!)
      return scores.length > 0 ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : 0
    })()
    return { total, drafts, inProgress, closed, avgScore }
  }, [handovers])

  // AI Analysis
  const handleAIAnalysis = useCallback(async () => {
    setShowAiSheet(true)
    setAiLoading(true)
    setAiResult("")
    try {
      const { data, error } = await supabase.functions.invoke("it-projects-ai", {
        body: {
          type: "analyze_handovers",
          context: handovers.map(h => ({
            number: h.handoverNumber, type: h.handoverType, stage: h.workflowStage,
            status: h.status, date: h.handoverDate, department: h.department,
            itemsCount: h.items.length, score: h.evaluationScore,
            stagesCompleted: h.workflowHistory?.length || 0,
          })),
        },
      })
      if (error) throw error
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch (e) { toast.error("فشل التحليل الذكي"); setAiResult("") }
    finally { setAiLoading(false) }
  }, [handovers])

  // AI Smart Fill for handover form
  const handleAIFill = useCallback(async () => {
    setAiFilling(true)
    try {
      const { data, error } = await supabase.functions.invoke("it-projects-ai", {
        body: { type: "fill_handover", context: { handover_type: form.handover_type } },
      })
      if (error) throw error
      const fields = data?.fields
      if (fields) {
        setForm(prev => ({
          ...prev,
          authority_name: fields.authority_name || prev.authority_name,
          authority_title: fields.authority_title || prev.authority_title,
          department: fields.department || prev.department,
          execution_duration: fields.execution_duration || prev.execution_duration,
          tech_officer: fields.tech_officer || prev.tech_officer,
          it_manager: fields.it_manager || prev.it_manager,
          notes: fields.notes || prev.notes,
          items: fields.items?.length > 0 ? fields.items : prev.items,
        }))
        toast.success("تم الملء الذكي بنجاح")
      }
    } catch (e) { toast.error("فشل الملء الذكي") }
    finally { setAiFilling(false) }
  }, [form.handover_type])

  // Export CSV
  const handleExport = useCallback(() => {
    const headers = ["رقم المحضر", "النوع", "التاريخ", "المرحلة", "الحالة", "الإدارة", "صاحب الصلاحية", "عدد البنود", "التقييم"]
    const rows = filtered.map(h => [h.handoverNumber, h.handoverType, h.handoverDate || "", getStageLabel(h.workflowStage), h.status, h.department || "", h.authorityName || "", h.items.length, h.evaluationScore || ""])
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `محاضر_التسليم_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات")
  }, [filtered])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))
  const getProjectName = (pid: string) => projects.find(p => p.id === pid)?.name || "-"
  const getDevRequestTitle = (did: string | null) => devRequests.find((d: any) => d.id === did)?.title || "-"
  const getSourceName = (h: Handover) => h.sourceType === "dev_request" ? getDevRequestTitle(h.devRequestId) : getProjectName(h.projectId)

  const openCreate = () => { setEditing(null); setForm({ ...emptyForm, handover_type: pageTab }); setShowForm(true) }
  const openEdit = (h: Handover) => {
    setEditing(h)
    setForm({
      source_type: (h.sourceType as "project" | "dev_request") || "project",
      project_id: h.projectId, dev_request_id: h.devRequestId || "",
      handover_date: h.handoverDate || "", handover_type: h.handoverType,
      authority_name: h.authorityName || "", authority_title: h.authorityTitle || "",
      department: h.department || "", execution_duration: h.executionDuration || "",
      tech_officer: h.techOfficer || "", it_manager: h.itManager || "",
      training_location: h.trainingLocation || "", training_duration: h.trainingDuration || "",
      status: h.status, notes: h.notes || "",
      items: h.items.length > 0 ? h.items : emptyForm.items,
    })
    setShowForm(true)
  }

  const addItem = () => setForm(prev => ({ ...prev, items: [...prev.items, { page_main: "", page_sub: "", operation_type: "جديد", actions: "", clarifications: "" }] }))
  const updateItem = (idx: number, key: string, val: string) => {
    setForm(prev => {
      const items = [...prev.items]
      items[idx] = { ...items[idx], [key]: val }
      return { ...prev, items }
    })
  }
  const removeItem = (idx: number) => setForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }))

  const handleSave = async () => {
    if (form.source_type === "project" && !form.project_id) { toast.error("يرجى اختيار المشروع"); return }
    if (form.source_type === "dev_request" && !form.dev_request_id) { toast.error("يرجى اختيار طلب التطوير"); return }
    const payload: Record<string, unknown> = {
      source_type: form.source_type,
      project_id: form.source_type === "project" ? form.project_id : null,
      dev_request_id: form.source_type === "dev_request" ? form.dev_request_id : null,
      handover_date: form.handover_date || null, handover_type: form.handover_type,
      authority_name: form.authority_name || null, authority_title: form.authority_title || null,
      department: form.department || null, execution_duration: form.execution_duration || null,
      tech_officer: form.tech_officer || null, it_manager: form.it_manager || null,
      training_location: form.training_location || null, training_duration: form.training_duration || null,
      status: form.status, notes: form.notes || null, items: form.items,
      workflow_stage: "draft",
    }
    if (editing) await updateMut.mutateAsync({ id: editing.id, ...payload })
    else await createMut.mutateAsync(payload)
    setShowForm(false)
  }

  const stageNotifications: Record<string, { title: string; message: string }> = {
    approved: { title: "📋 تم اعتماد المحضر", message: "تم اعتماد المحضر بنجاح — يرجى إشعار الشركة المطورة للبدء بالتنفيذ" },
    sent_to_developer: { title: "🚀 تم التسليم للشركة المطورة", message: "تم تسليم المحضر للشركة المطورة — يرجى متابعة التنفيذ وإشعار فريق الاختبار" },
    testing: { title: "🧪 بدء مرحلة الاختبار", message: "تم الانتقال لمرحلة الاختبار — يرجى إشعار فريق الجودة لبدء الاختبارات" },
    training: { title: "🎓 بدء مرحلة التسليم والتدريب", message: "تم الانتقال لمرحلة التسليم والتدريب — يرجى إشعار الفريق المستلم لحضور التدريب" },
    evaluation: { title: "⭐ مرحلة الاعتماد والتقييم", message: "تم الانتقال لمرحلة الاعتماد والتقييم — يرجى من كل عضو إدراج توقيعه وتقييمه" },
    closed: { title: "🔒 تم إغلاق المحضر", message: "تم إغلاق المحضر بنجاح — تم أرشفة جميع البيانات" },
    draft: { title: "↩️ تم إرجاع المحضر", message: "تم رفض/إرجاع المحضر للمراجعة — يرجى التعديل وإعادة الرفع" },
  }

  const advanceWorkflow = async (h: Handover, nextStage: string, extraData: Record<string, unknown> = {}) => {
    const now = new Date().toISOString()
    const historyEntry = { from: h.workflowStage, to: nextStage, date: now, notes: extraData.notes || "" }
    const newHistory = [...(h.workflowHistory || []), historyEntry]
    await updateMut.mutateAsync({
      id: h.id,
      workflow_stage: nextStage,
      workflow_history: newHistory,
      ...extraData,
    })
    // Show notification
    const notif = stageNotifications[nextStage]
    if (notif) {
      toast.success(notif.title, { description: notif.message })
    }
    setDetail(null)
    setActionDialog(null)
    setActionForm({})
  }

  const handlePrint = (h: Handover) => {
    const proj = projects.find(p => p.id === h.projectId)
    const isTraining = h.handoverType === "تسليم وتدريب"
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>محضر ${h.handoverType}</title>
    <style>body{font-family:'Traditional Arabic',Arial,sans-serif;padding:30px;font-size:13px;color:#333}
    h1{text-align:center;font-size:18px;color:#1a5c2e;text-decoration:underline}
    table{width:100%;border-collapse:collapse;margin-top:15px}th,td{border:1px solid #999;padding:6px 8px;text-align:right}
    th{background:#e8f5e9;font-weight:bold}.info{margin:8px 0;line-height:1.6}
    .sig-table{margin-top:25px}.sig-table td{border:1px solid #999;padding:8px;min-height:40px}
    .footer-sig{margin-top:30px;display:flex;justify-content:space-between}
    @media print{body{padding:15px}}</style></head><body>
    <h1>محضر ${h.handoverType}</h1>
    <p class="info">أنه في يوم.... الموافق <b>${h.handoverDate || "............"}</b> وفي إطار تنفيذ عمليات مشروع (${proj?.name || "..."}) والخاص بـ إدارة: ${h.department || "-"}</p>
    <p class="info">وبحضور صاحب الصلاحية: ${h.authorityName || "-"} &nbsp;&nbsp; بصفته: ${h.authorityTitle || "-"}</p>
    <p class="info">تم ${h.handoverType === "استلام" ? "استلام" : "تسليم"} العمليات على النحو التالي:</p>
    <table><tr><th>م</th><th>اسم الصفحة الرئيسية</th><th>اسم الصفحة الفرعية</th><th>نوع العملية</th>${h.handoverType === "استلام" ? "<th>الإجراءات</th><th>المرفقات</th>" : ""}<th>إيضاحات</th></tr>
    ${h.items.map((item: any, i: number) => `<tr><td>${i + 1}</td><td>${item.page_main || ""}</td><td>${item.page_sub || ""}</td><td>${item.operation_type || ""}</td>${h.handoverType === "استلام" ? `<td>${item.actions || ""}</td><td></td>` : ""}<td>${item.clarifications || ""}</td></tr>`).join("")}
    </table>
    <p class="info">مدة التنفيذ المطلوبة: ${h.executionDuration || "-"}</p>
    ${isTraining ? `<p class="info" style="color:#1a5c2e;font-weight:bold">مكان التدريب: ${h.trainingLocation || "-"} &nbsp;&nbsp; مدة التدريب: ${h.trainingDuration || "-"}</p>` : ""}
    <table class="sig-table"><tr><th>الاسم</th><th>المسمى الوظيفي</th><th>التوقيع</th></tr>
    <tr><td>&nbsp;</td><td></td><td></td></tr><tr><td>&nbsp;</td><td></td><td></td></tr></table>
    <div class="footer-sig"><div>مسؤول التقنية/ ${h.techOfficer || ""}</div><div>التوقيع/</div><div>التاريخ/</div></div>
    <p style="margin-top:15px"><b>مدير إدارة نظم المعلومات</b> ${h.itManager || ""}</p>
    </body></html>`)
    w.document.close(); w.print()
  }

  const getStageActions = (h: Handover) => {
    switch (h.workflowStage) {
      case "draft": return [{ label: "اعتماد المحضر", action: "approve", icon: CheckCircle2, className: "bg-success hover:bg-success/90 text-white" }, { label: "رفض", action: "reject", icon: XCircle, className: "bg-destructive hover:bg-destructive/90 text-white" }]
      case "approved": return [{ label: "تسليم للشركة المطورة", action: "send_to_dev", icon: Send, className: "bg-info hover:bg-info/90 text-white" }]
      case "sent_to_developer": return [{ label: "بدء الاختبار", action: "start_testing", icon: FlaskConical, className: "bg-warning hover:bg-warning/90 text-white" }]
      case "testing": return [{ label: "تسليم وتدريب الفريق", action: "start_training", icon: GraduationCap, className: "bg-primary hover:bg-primary/90 text-white" }]
      case "training": return [{ label: "الاعتماد والتقييم", action: "evaluate", icon: Star, className: "bg-[hsl(43,74%,49%)] hover:bg-[hsl(43,74%,42%)] text-white" }]
      case "evaluation": return [{ label: "إغلاق المحضر", action: "close", icon: Lock, className: "bg-success hover:bg-success/90 text-white" }]
      default: return []
    }
  }

  const renderActionDialog = () => {
    if (!actionDialog) return null
    const { type, handover } = actionDialog
    const titles: Record<string, string> = {
      approve: "اعتماد المحضر", reject: "رفض المحضر", send_to_dev: "تسليم للشركة المطورة",
      start_testing: "بدء اختبار العمل", start_training: "تسليم وتدريب الفريق",
      evaluate: "تقييم واعتمادات الفريق", close: "إغلاق المحضر",
    }
    return (
      <Dialog open={!!actionDialog} onOpenChange={() => { setActionDialog(null); setActionForm({}) }}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader><DialogTitle className="text-base">{titles[type] || type}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {type === "approve" && (<>
              <div><Label className="text-xs">المعتمد</Label><Input value={actionForm.approved_by || ""} onChange={e => setActionForm(p => ({ ...p, approved_by: e.target.value }))} placeholder="اسم المعتمد" /></div>
            </>)}
            {type === "send_to_dev" && (<>
              <div><Label className="text-xs">اسم الشركة المطورة</Label><Input value={actionForm.developer_company || ""} onChange={e => setActionForm(p => ({ ...p, developer_company: e.target.value }))} /></div>
              <div><Label className="text-xs">تاريخ التسليم للشركة</Label><Input type="date" value={actionForm.developer_delivery_date || ""} onChange={e => setActionForm(p => ({ ...p, developer_delivery_date: e.target.value }))} /></div>
            </>)}
            {type === "start_testing" && (<>
              <div><Label className="text-xs">تاريخ الاختبار</Label><Input type="date" value={actionForm.testing_date || ""} onChange={e => setActionForm(p => ({ ...p, testing_date: e.target.value }))} /></div>
            </>)}
            {type === "start_training" && (
              <div className="text-center py-4 space-y-3">
                <GraduationCap className="h-10 w-10 text-primary mx-auto" />
                <p className="text-sm text-foreground font-medium">سيتم نقل المحضر لمرحلة التسليم والتدريب</p>
                <p className="text-xs text-muted-foreground">بعد التأكيد سيتم فتح جدول البنود لتعبئة بيانات التسليم والتدريب لكل بند</p>
              </div>
            )}
            {type === "evaluate" && (
              <div className="text-center space-y-2 py-4">
                <Star className="h-10 w-10 text-[hsl(43,74%,49%)] mx-auto" />
                <p className="text-sm text-foreground font-medium">سيتم نقل المحضر لمرحلة الاعتماد والتقييم</p>
                <p className="text-xs text-muted-foreground">بعد التأكيد سيتم فتح لوحة الأعضاء لإدراج التوقيع والتقييم لكل عضو</p>
              </div>
            )}
            {type === "close" && (<>
              <div><Label className="text-xs">أغلق بواسطة</Label><Input value={actionForm.closed_by || ""} onChange={e => setActionForm(p => ({ ...p, closed_by: e.target.value }))} /></div>
            </>)}
            <div><Label className="text-xs">ملاحظات</Label><Textarea value={actionForm.notes || ""} onChange={e => setActionForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="ملاحظات إضافية..." /></div>
            <div className="flex gap-2 pt-2">
              <Button className="flex-1" onClick={async () => {
                const stageMap: Record<string, string> = {
                  approve: "approved", reject: "draft", send_to_dev: "sent_to_developer",
                  start_testing: "testing", start_training: "training", evaluate: "evaluation", close: "closed",
                }
                const extra: Record<string, unknown> = { ...actionForm }
                if (type === "approve") { extra.approved_date = new Date().toISOString().split("T")[0]; extra.status = "معتمد" }
                if (type === "reject") { extra.status = "مرفوض" }
                // Don't change handover_type anymore
                if (type === "close") { extra.closed_at = new Date().toISOString() }
                const nextStage = stageMap[type]
                // For training & evaluate stages, open detail sheet after advancing
                if (type === "start_training" || type === "evaluate") {
                  const now = new Date().toISOString()
                  const historyEntry = { from: handover.workflowStage, to: nextStage, date: now, notes: extra.notes || "" }
                  const newHistory = [...(handover.workflowHistory || []), historyEntry]
                  const updatePayload: any = {
                    id: handover.id,
                    workflow_stage: nextStage,
                    workflow_history: newHistory,
                    ...extra,
                  }
                  if (type === "evaluate") {
                    // Initialize member_evaluations from existing signatures
                    const members = [
                      ...(handover.techOfficer ? [{ name: handover.techOfficer, role: "مسؤول التقنية" }] : []),
                      ...(handover.itManager ? [{ name: handover.itManager, role: "مدير نظم المعلومات" }] : []),
                    ]
                    const existingEvals = (handover as any).memberEvaluations || []
                    if (existingEvals.length === 0) {
                      updatePayload.member_evaluations = members.map(m => ({ name: m.name, role: m.role, signed: false, score: null, notes: "" }))
                    }
                  }
                  await updateMut.mutateAsync(updatePayload)
                  const notif = stageNotifications[nextStage]
                  if (notif) toast.success(notif.title, { description: notif.message })
                  setActionDialog(null)
                  setActionForm({})
                  setDetailTab("info")
                  const updatedHandover = { ...handover, workflowStage: nextStage as string, workflowHistory: newHistory }
                  // Don't change handoverType
                  if (type === "evaluate") (updatedHandover as any).memberEvaluations = updatePayload.member_evaluations || (handover as any).memberEvaluations || []
                  setDetail(updatedHandover as Handover)
                } else {
                  await advanceWorkflow(handover, nextStage, extra)
                }
              }} disabled={updateMut.isPending}>
                {updateMut.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />}
                تأكيد
              </Button>
              <Button variant="outline" onClick={() => { setActionDialog(null); setActionForm({}) }}>إلغاء</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Layout title="محاضر التسليم والاستلام">
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-success/10"><ClipboardCheck className="h-6 w-6 text-success" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">محاضر التسليم والاستلام</h1>
              <p className="text-sm text-muted-foreground">توثيق عمليات تسليم واستلام المشاريع التقنية</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={handleAIAnalysis}>
              <Sparkles className="h-4 w-4 text-[hsl(43,74%,49%)]" />تحليل ذكي
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={handleExport}>
              <Download className="h-4 w-4" />تصدير
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />محضر جديد</Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-5 gap-3">
          <StatCard title="إجمالي المحاضر" value={stats.total} icon={BarChart3} variant="blue" />
          <StatCard title="مسودات" value={stats.drafts} icon={FileText} variant="info" />
          <StatCard title="قيد التنفيذ" value={stats.inProgress} icon={Clock} variant="warning" />
          <StatCard title="مغلقة" value={stats.closed} icon={CheckCircle2} variant="green" />
          <StatCard title="متوسط التقييم" value={stats.avgScore || "-"} icon={Star} variant="peach" />
        </div>

        {/* Page tabs */}
        <div className="flex items-center gap-1 p-1 bg-muted/50 rounded-lg w-fit">
          {(["استلام", "تسليم وتدريب"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setPageTab(tab)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-all",
                pageTab === tab ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted"
              )}
            >
              {tab === "استلام" ? <ClipboardCheck className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
              {tab === "استلام" ? "محاضر الاستلام" : "محاضر التسليم والتدريب"}
              <Badge variant="outline" className={cn("text-[10px] h-4 px-1 mr-1", pageTab === tab ? "border-white/40 text-white" : "")}>
                {tab === "استلام"
                  ? handovers.filter(h => receptionStages.includes(h.workflowStage) || h.handoverType === "استلام").length
                  : handovers.filter(h => deliveryStages.includes(h.workflowStage) || h.handoverType === "تسليم وتدريب").length}
              </Badge>
            </button>
          ))}
        </div>

        {/* Filters */}
        <Card className="border-border/50"><CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم أو الاسم أو المشروع..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={filterStage || "__all__"} onValueChange={v => setFilterStage(v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-[180px]"><Filter className="h-3.5 w-3.5 ml-1 text-muted-foreground" /><SelectValue placeholder="المرحلة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">جميع المراحل</SelectItem>
                {WORKFLOW_STAGES.map(s => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus || "__all__"} onValueChange={v => setFilterStatus(v === "__all__" ? "" : v)}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">جميع الحالات</SelectItem>
                {Object.keys(statusConfig).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            {(filterStage || filterStatus) && (
              <Button variant="ghost" size="sm" className="text-xs text-destructive" onClick={() => { setFilterStage(""); setFilterStatus("") }}>مسح الفلاتر</Button>
            )}
          </div>
        </CardContent></Card>

        <Card className="border-border/50"><CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center"><ClipboardCheck className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد محاضر</p></div>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">الرقم</TableHead>
                <TableHead className="text-right">المشروع</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-center">النوع</TableHead>
                <TableHead className="text-center">المرحلة</TableHead>
                <TableHead className="text-center">الحالة</TableHead>
                <TableHead className="text-center">البنود</TableHead>
                <TableHead className="text-center w-[50px]">إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.map(h => (
                  <TableRow key={h.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetail(h)}>
                    <TableCell className="font-mono text-xs">{h.handoverNumber}</TableCell>
                    <TableCell className="text-sm">
                      <div className="flex items-center gap-1.5">
                        {h.sourceType === "dev_request" ? <Code2 className="h-3.5 w-3.5 text-info shrink-0" /> : <FolderKanban className="h-3.5 w-3.5 text-primary shrink-0" />}
                        <span className="truncate max-w-[180px]">{getSourceName(h)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{h.handoverDate || "-"}</TableCell>
                    <TableCell className="text-center"><Badge variant="outline" className="text-[10px]">{h.handoverType}</Badge></TableCell>
                    <TableCell className="text-center">
                      <Badge variant="outline" className="text-[10px] gap-1">
                        {(() => { const S = WORKFLOW_STAGES.find(s => s.key === h.workflowStage); return S ? <S.icon className={cn("h-3 w-3", S.color)} /> : null })()}
                        {getStageLabel(h.workflowStage)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center"><Badge className={cn("text-xs", statusConfig[h.status])}>{h.status}</Badge></TableCell>
                    <TableCell className="text-center text-xs">{h.items.length}</TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <RowActionsMenu
                        onView={() => setDetail(h)}
                        onEdit={() => openEdit(h)}
                        onDelete={() => setDeleteTarget(h)}
                        onPrint={() => handlePrint(h)}
                        onAttachments={() => setAttachmentTarget({ id: h.id, label: `محضر ${h.handoverNumber}` })}
                        extraActions={getStageActions(h).map(act => ({
                          label: act.label,
                          icon: <act.icon className="h-3.5 w-3.5" />,
                          onClick: () => setActionDialog({ type: act.action, handover: h }),
                        }))}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent></Card>

        {/* Form */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-3xl max-h-[85vh] p-0 gap-0 flex flex-col" dir="rtl">
            <div className="px-5 py-3 shrink-0 border-b border-border/50 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(var(--success) / 0.08), hsl(var(--primary) / 0.06))' }}>
              <DialogHeader><DialogTitle className="dialog-header-brand !p-0 !border-0 !bg-transparent !rounded-none"><ClipboardCheck />{editing ? "تعديل المحضر" : "محضر جديد"}</DialogTitle></DialogHeader>
              <Button variant="outline" size="sm" className="gap-1.5 text-xs border-[hsl(43,74%,49%)]/30 text-[hsl(43,74%,49%)] hover:bg-[hsl(43,74%,49%)]/10" onClick={handleAIFill} disabled={aiFilling}>
                {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}ملء ذكي
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0 space-y-4">
              <div className="flex items-center gap-2"><span className="section-number">1</span><span className="section-title">بيانات المحضر</span></div>
              <div className="form-container">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="form-field-label">مصدر المحضر *</Label>
                    <Select value={form.source_type} onValueChange={v => { setForm(prev => ({ ...prev, source_type: v as "project" | "dev_request", project_id: "", dev_request_id: "" })) }}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="project"><div className="flex items-center gap-2"><FolderKanban className="h-3.5 w-3.5" />وثيقة مشروع</div></SelectItem>
                        <SelectItem value="dev_request"><div className="flex items-center gap-2"><Code2 className="h-3.5 w-3.5" />طلب تطوير وتحسين</div></SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {form.source_type === "project" ? (
                    <div><Label className="form-field-label">المشروع *</Label>
                      <Select value={form.project_id || EMPTY} onValueChange={v => setField("project_id", v === EMPTY ? "" : v)}>
                        <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                        <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  ) : (
                    <div><Label className="form-field-label">طلب التطوير *</Label>
                      <Select value={form.dev_request_id || EMPTY} onValueChange={v => setField("dev_request_id", v === EMPTY ? "" : v)}>
                        <SelectTrigger><SelectValue placeholder="اختر طلب التطوير" /></SelectTrigger>
                        <SelectContent>{devRequests.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.title}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  )}
                  <div><Label className="form-field-label">نوع المحضر</Label>
                    <Select value={form.handover_type} onValueChange={v => setField("handover_type", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{typeOptions.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label className="form-field-label">التاريخ</Label><Input type="date" value={form.handover_date} onChange={e => setField("handover_date", e.target.value)} /></div>
                  <div><Label className="form-field-label">الإدارة</Label><Input value={form.department} onChange={e => setField("department", e.target.value)} /></div>
                  <div><Label className="form-field-label">صاحب الصلاحية</Label><Input value={form.authority_name} onChange={e => setField("authority_name", e.target.value)} /></div>
                  <div><Label className="form-field-label">بصفته</Label><Input value={form.authority_title} onChange={e => setField("authority_title", e.target.value)} /></div>
                </div>
              </div>

              <div className="flex items-center gap-2"><span className="section-number gold">2</span><span className="section-title gold">بنود العمليات</span></div>
              <div className="form-container gold">
                {form.items.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-5 gap-2 items-end border-b border-border/30 pb-2">
                    <div><Label className="form-field-label text-[10px]">الصفحة الرئيسية</Label><Input value={item.page_main} onChange={e => updateItem(idx, "page_main", e.target.value)} className="text-xs h-8" /></div>
                    <div><Label className="form-field-label text-[10px]">الصفحة الفرعية</Label><Input value={item.page_sub} onChange={e => updateItem(idx, "page_sub", e.target.value)} className="text-xs h-8" /></div>
                    <div><Label className="form-field-label text-[10px]">نوع العملية</Label>
                      <Select value={item.operation_type} onValueChange={v => updateItem(idx, "operation_type", v)}>
                        <SelectTrigger className="text-xs h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>{["جديد", "تعديل", "تحسين"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label className="form-field-label text-[10px]">إيضاحات</Label><Input value={item.clarifications} onChange={e => updateItem(idx, "clarifications", e.target.value)} className="text-xs h-8" /></div>
                    <Button variant="ghost" size="sm" className="h-8 text-destructive" onClick={() => removeItem(idx)}>حذف</Button>
                  </div>
                ))}
                <Button variant="outline" size="sm" onClick={addItem} className="text-xs"><Plus className="h-3 w-3 ml-1" />إضافة بند</Button>
              </div>

              <div className="flex items-center gap-2"><span className="section-number">3</span><span className="section-title">التوقيعات والاعتماد</span></div>
              <div className="form-container">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="form-field-label">مدة التنفيذ</Label><Input value={form.execution_duration} onChange={e => setField("execution_duration", e.target.value)} /></div>
                  <div><Label className="form-field-label">مسؤول التقنية</Label><Input value={form.tech_officer} onChange={e => setField("tech_officer", e.target.value)} /></div>
                  <div><Label className="form-field-label">مدير إدارة نظم المعلومات</Label><Input value={form.it_manager} onChange={e => setField("it_manager", e.target.value)} /></div>
                  <div><Label className="form-field-label">الحالة</Label>
                    <Select value={form.status} onValueChange={v => setField("status", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.keys(statusConfig).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                {form.handover_type === "تسليم وتدريب" && (
                  <div className="grid grid-cols-2 gap-3 border-t border-border/30 pt-3">
                    <div><Label className="form-field-label">مكان التدريب</Label><Input value={form.training_location} onChange={e => setField("training_location", e.target.value)} /></div>
                    <div><Label className="form-field-label">مدة التدريب</Label><Input value={form.training_duration} onChange={e => setField("training_duration", e.target.value)} /></div>
                  </div>
                )}
                <div><Label className="form-field-label">ملاحظات</Label><Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={2} /></div>
              </div>
            </div>
            <div className="dialog-footer px-5 pb-4">
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} className="btn-brand-submit gap-1.5">
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "حفظ التعديلات" : "إنشاء المحضر"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detail} onOpenChange={o => !o && setDetail(null)}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto p-0" dir="rtl">
            {detail && (<>
              <div className="sticky top-0 z-10 px-5 py-4 border-b border-border/50" style={{ background: 'linear-gradient(135deg, hsl(var(--success) / 0.08), hsl(var(--primary) / 0.05))' }}>
                <SheetHeader><SheetTitle className="text-lg font-bold flex items-center gap-2"><ClipboardCheck className="h-5 w-5 text-success" />تفاصيل المحضر</SheetTitle></SheetHeader>
                <div className="flex items-center gap-2 flex-wrap mt-2">
                  <Badge variant="outline" className="text-xs">{detail.handoverType}</Badge>
                  <Badge className={cn("text-xs", statusConfig[detail.status])}>{detail.status}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">{detail.handoverNumber}</span>
                </div>
              </div>

              <div className="px-5 py-4 space-y-4">
                <Card className="border-border/40"><CardContent className="p-0">
                  <StepperToggle currentStage={detail.workflowStage} />
                </CardContent></Card>

                <div className="flex gap-1 p-1 bg-muted/40 rounded-lg">
                  <button onClick={() => setDetailTab("info")} className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-all", detailTab === "info" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted")}>
                    <FileText className="h-3.5 w-3.5" />البيانات والبنود
                  </button>
                  <button onClick={() => setDetailTab("log")} className={cn("flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-all", detailTab === "log" ? "bg-primary text-white shadow-sm" : "text-muted-foreground hover:bg-muted")}>
                    <Calendar className="h-3.5 w-3.5" />سجل العمليات
                    {detail.workflowHistory?.length > 0 && <Badge variant="outline" className={cn("text-[9px] h-4 px-1", detailTab === "log" ? "border-white/40 text-white" : "")}>{detail.workflowHistory.length}</Badge>}
                  </button>
                </div>

                {detailTab === "info" ? (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2 border-b border-border/40 pb-2"><FileText className="h-4 w-4 text-success" />بيانات المحضر</h3>
                      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">رقم المحضر:</span><span className="font-mono text-xs font-medium">{detail.handoverNumber}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">التاريخ:</span><span className="text-xs font-medium">{detail.handoverDate || "-"}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">{detail.sourceType === "dev_request" ? "طلب التطوير:" : "المشروع:"}</span><span className="text-xs font-medium">{getSourceName(detail)}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">الإدارة:</span><span className="text-xs font-medium">{detail.department || "-"}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">صاحب الصلاحية:</span><span className="text-xs font-medium">{detail.authorityName || "-"}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">مدة التنفيذ:</span><span className="text-xs font-medium">{detail.executionDuration || "-"}</span></div>
                      </div>
                    </div>

                    {detail.workflowStage === "training" && (
                      <div className="relative overflow-hidden border-2 border-primary rounded-xl p-5 bg-gradient-to-l from-primary/10 via-primary/5 to-transparent">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-primary rounded-r" />
                        <div className="absolute -left-6 -bottom-6 opacity-[0.06]">
                          <GraduationCap className="h-28 w-28 text-primary" />
                        </div>
                        <div className="relative flex items-start gap-3">
                          <div className="shrink-0 w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
                            <GraduationCap className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-primary mb-0.5">🎯 مرحلة تسليم وتدريب الفريق</h3>
                            <p className="text-xs text-muted-foreground mb-3">اضغط على كل بند في الجدول أدناه لإدخال بيانات التسليم والتدريب</p>
                            {(() => { const d = detail.items.filter((it: any) => it.delivery_status === "تم التسليم").length; const t = detail.items.length; const pct = t > 0 ? Math.round((d / t) * 100) : 0; return (
                              <div className="flex items-center gap-3">
                                <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                                  <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs font-bold text-primary shrink-0">{d}/{t} تم تسليمه ({pct}%)</span>
                              </div>
                            ) })()}
                          </div>
                        </div>
                      </div>
                    )}

                    {detail.workflowStage === "evaluation" && (
                      <div className="relative overflow-hidden border-2 border-[hsl(43,74%,49%)] rounded-xl p-5 bg-gradient-to-l from-[hsl(43,74%,49%)]/10 via-[hsl(43,74%,49%)]/5 to-transparent">
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-[hsl(43,74%,49%)] rounded-r" />
                        <div className="absolute -left-6 -bottom-6 opacity-[0.06]">
                          <Star className="h-28 w-28 text-[hsl(43,74%,49%)]" />
                        </div>
                        <div className="relative flex items-start gap-3">
                          <div className="shrink-0 w-10 h-10 rounded-xl bg-[hsl(43,74%,49%)]/15 flex items-center justify-center">
                            <Star className="h-5 w-5 text-[hsl(43,74%,49%)]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-bold text-[hsl(43,74%,49%)] mb-0.5">⭐ مرحلة الاعتماد والتقييم</h3>
                            <p className="text-xs text-muted-foreground mb-3">اضغط على كل عضو لإدراج التوقيع والتقييم</p>
                            {(() => { const evals = detail.memberEvaluations || []; const signed = evals.filter((e: any) => e.signed).length; const total = evals.length; const pct = total > 0 ? Math.round((signed / total) * 100) : 0; return (
                              <div className="flex items-center gap-3">
                                <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                                  <div className="h-full rounded-full bg-[hsl(43,74%,49%)] transition-all duration-500" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="text-xs font-bold text-[hsl(43,74%,49%)] shrink-0">{signed}/{total} وقّع ({pct}%)</span>
                              </div>
                            ) })()}
                          </div>
                        </div>
                        {/* Members list */}
                        <div className="mt-4 space-y-2 relative">
                          {(detail.memberEvaluations || []).map((member: any, idx: number) => (
                            <div
                              key={idx}
                              onClick={() => {
                                setEvalMemberDialog({ handover: detail, memberIndex: idx })
                                setEvalMemberForm({ signed: member.signed ? "true" : "false", notes: member.notes || "", _itemScores: member.itemScores ? JSON.stringify(member.itemScores) : "" })
                              }}
                              className={cn(
                                "flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all hover:shadow-sm",
                                member.signed ? "bg-success/5 border-success/30" : "bg-muted/30 border-border/50 hover:border-[hsl(43,74%,49%)]/50"
                              )}
                            >
                              <div className="flex items-center gap-3">
                                <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold", member.signed ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                                  {member.signed ? <CheckCircle2 className="h-4 w-4" /> : <Users className="h-4 w-4" />}
                                </div>
                                <div>
                                  <p className="text-sm font-medium">{member.name}</p>
                                  <p className="text-[10px] text-muted-foreground">{member.role}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {member.signed && member.score && (
                                  <Badge className="bg-[hsl(43,74%,49%)]/15 text-[hsl(43,74%,49%)] text-[10px]">
                                    <Star className="h-3 w-3 ml-0.5" />{member.score}/10
                                  </Badge>
                                )}
                                {member.signed ? (
                                  <Badge className="bg-success/15 text-success text-[10px]">تم التوقيع</Badge>
                                ) : (
                                  <Badge variant="outline" className="text-[10px]">بانتظار التوقيع</Badge>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {detail.items.length > 0 && (
                      <div>
                        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2 border-b border-border/40 pb-2"><Calendar className="h-4 w-4 text-[hsl(43,74%,49%)]" />تفاصيل المحضر</h3>
                        <div className="border border-border/50 rounded-lg overflow-hidden">
                          <Table>
                            <TableHeader><TableRow className="bg-muted/50">
                              <TableHead className="text-right text-xs font-bold w-[40px]">م</TableHead>
                              <TableHead className="text-right text-xs font-bold">الصفحة الرئيسية</TableHead>
                              <TableHead className="text-right text-xs font-bold">الفرعية</TableHead>
                              <TableHead className="text-right text-xs font-bold">النوع</TableHead>
                              <TableHead className="text-right text-xs font-bold">الإجراءات</TableHead>
                              <TableHead className="text-right text-xs font-bold">إيضاحات</TableHead>
                              <TableHead className="text-center text-xs font-bold w-[90px]">الإجراء</TableHead>
                            </TableRow></TableHeader>
                            <TableBody>{detail.items.map((item: any, i: number) => (
                              <TableRow key={i} className={cn(detail.workflowStage === "training" && "cursor-pointer hover:bg-primary/5")} onClick={() => { if (detail.workflowStage === "training") { setItemActionDialog({ handover: detail, itemIndex: i }); setItemActionForm({ delivery_status: item.delivery_status || "لم يتم التسليم", training_hours: item.training_hours || "", training_location: item.training_location || "", branch: item.branch || "", item_notes: item.item_notes || "" }) } }}>
                                <TableCell className="text-xs text-center">{i + 1}</TableCell>
                                <TableCell className="text-xs font-medium">{item.page_main || "-"}</TableCell>
                                <TableCell className="text-xs">{item.page_sub || "-"}</TableCell>
                                <TableCell><Badge variant="outline" className={cn("text-[10px]", item.operation_type === "جديد" ? "border-success/50 text-success" : "border-warning/50 text-warning")}>{item.operation_type}</Badge></TableCell>
                                <TableCell className="text-xs">{item.actions || "-"}</TableCell>
                                <TableCell className="text-xs">{item.clarifications || "-"}</TableCell>
                                <TableCell className="text-center">
                                  {item.delivery_status === "تم التسليم" ? <Badge className="bg-success/15 text-success text-[10px]">تم التسليم</Badge>
                                    : item.delivery_status === "لم يتم التسليم" && detail.workflowStage === "training" ? <Badge className="bg-destructive/15 text-destructive text-[10px]">لم يتم التسليم</Badge>
                                    : item.delivery_status ? <Badge className="bg-destructive/15 text-destructive text-[10px]">{item.delivery_status}</Badge>
                                    : <span className="text-muted-foreground text-[10px]">-</span>}
                                </TableCell>
                              </TableRow>
                            ))}</TableBody>
                          </Table>
                        </div>
                      </div>
                    )}

                    <div>
                      <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2 border-b border-border/40 pb-2"><Users className="h-4 w-4 text-primary" />التوقيعات</h3>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">مسؤول التقنية:</span><span className="text-xs font-medium">{detail.techOfficer || "-"}</span></div>
                        <div className="flex justify-between"><span className="text-muted-foreground text-xs">مدير نظم المعلومات:</span><span className="text-xs font-medium">{detail.itManager || "-"}</span></div>
                      </div>
                    </div>

                    {detail.notes && (
                      <div>
                        <h3 className="text-sm font-bold text-foreground mb-2 flex items-center gap-2 border-b border-border/40 pb-2"><FileText className="h-4 w-4 text-muted-foreground" />ملاحظات</h3>
                        <p className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3">{detail.notes}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {detail.approvedBy && (
                      <div className="bg-success/5 rounded-lg p-3 border border-success/20">
                        <p className="text-xs font-bold text-success mb-1">✓ تم الاعتماد</p>
                        <p className="text-xs text-muted-foreground">المعتمد: {detail.approvedBy} — التاريخ: {detail.approvedDate || "-"}</p>
                      </div>
                    )}
                    {detail.developerCompany && (
                      <div className="bg-info/5 rounded-lg p-3 border border-info/20">
                        <p className="text-xs font-bold text-info mb-1">✓ تم التسليم للشركة المطورة</p>
                        <p className="text-xs text-muted-foreground">الشركة: {detail.developerCompany} — التاريخ: {detail.developerDeliveryDate || "-"}</p>
                      </div>
                    )}
                    {detail.testingDate && (
                      <div className="bg-warning/5 rounded-lg p-3 border border-warning/20">
                        <p className="text-xs font-bold text-warning mb-1">✓ تم الاختبار</p>
                        <p className="text-xs text-muted-foreground">تاريخ الاختبار: {detail.testingDate} {detail.testingResult ? `— النتيجة: ${detail.testingResult}` : ""}</p>
                        {detail.testingNotes && <p className="text-xs text-muted-foreground mt-1">{detail.testingNotes}</p>}
                      </div>
                    )}
                    {detail.evaluationScore && (
                      <div className="bg-[hsl(43,74%,49%)]/5 rounded-lg p-3 border border-[hsl(43,74%,49%)]/20">
                        <p className="text-xs font-bold text-[hsl(43,74%,49%)] mb-1">✓ تم التقييم</p>
                        <p className="text-xs text-muted-foreground">التقييم: {detail.evaluationScore}/10 — المقيّم: {detail.evaluatedBy || "-"}</p>
                        {detail.evaluationNotes && <p className="text-xs text-muted-foreground mt-1">{detail.evaluationNotes}</p>}
                      </div>
                    )}
                    {detail.closedAt && (
                      <div className="bg-success/5 rounded-lg p-3 border border-success/20">
                        <p className="text-xs font-bold text-success mb-1">🔒 مغلق</p>
                        <p className="text-xs text-muted-foreground">أغلق بواسطة: {detail.closedBy || "-"} — التاريخ: {new Date(detail.closedAt).toLocaleDateString("ar-SA")}</p>
                      </div>
                    )}

                    {detail.workflowHistory && detail.workflowHistory.length > 0 ? (
                      <div>
                        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2 border-b border-border/40 pb-2"><Calendar className="h-4 w-4 text-muted-foreground" />سجل المراحل</h3>
                        <div className="space-y-2">
                          {detail.workflowHistory.map((entry: any, i: number) => (
                            <div key={i} className="flex items-center gap-3 text-xs bg-muted/20 rounded-lg p-2">
                              <ChevronLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                              <span className="text-muted-foreground">{getStageLabel(entry.from)}</span>
                              <span>→</span>
                              <span className="font-medium">{getStageLabel(entry.to)}</span>
                              <span className="text-muted-foreground mr-auto">{entry.date ? new Date(entry.date).toLocaleDateString("ar-SA") : ""}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : !detail.approvedBy && !detail.developerCompany && !detail.testingDate ? (
                      <div className="text-center py-8">
                        <Calendar className="h-8 w-8 mx-auto mb-2 text-muted-foreground/30" />
                        <p className="text-xs text-muted-foreground">لا يوجد سجل عمليات بعد</p>
                      </div>
                    ) : null}
                  </div>
                )}

                <div className="border-t border-border/40 pt-4">
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${2 + getStageActions(detail).length + 1}, 1fr)` }}>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setDetail(null); openEdit(detail) }}><FileText className="h-3.5 w-3.5" />تعديل</Button>
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => handlePrint(detail)}><FileText className="h-3.5 w-3.5" />طباعة</Button>
                    {getStageActions(detail).map(act => (
                      <Button key={act.action} size="sm" className={cn("gap-1.5", act.className)} onClick={() => setActionDialog({ type: act.action, handover: detail })}>
                        <act.icon className="h-3.5 w-3.5" />{act.label}
                      </Button>
                    ))}
                    <Button size="sm" variant="outline" className="gap-1.5" onClick={() => { setDetail(null); setAttachmentTarget({ id: detail.id, label: `محضر ${detail.handoverNumber}` }) }}>المرفقات</Button>
                  </div>
                </div>
              </div>
            </>)}
          </SheetContent>
        </Sheet>

        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف المحضر" description={`هل أنت متأكد من حذف المحضر "${deleteTarget?.handoverNumber}"؟`} onConfirm={() => { if (deleteTarget) deleteMut.mutateAsync(deleteTarget.id); setDeleteTarget(null) }} variant="danger" />

        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={attachmentTarget?.label || ""}
          attachments={handoverAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setHandoverAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />

        {renderActionDialog()}

        {/* Per-item training action dialog */}
        <Dialog open={!!itemActionDialog} onOpenChange={() => { setItemActionDialog(null); setItemActionForm({}) }}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-base flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-primary" />إجراءات العمليات
              </DialogTitle>
            </DialogHeader>
            {itemActionDialog && (() => {
              const item = itemActionDialog.handover.items[itemActionDialog.itemIndex]
              return (
                <div className="space-y-3">
                  <div className="bg-muted/30 rounded-lg p-3 border border-border/40">
                    <p className="text-xs text-muted-foreground mb-0.5">البند رقم {itemActionDialog.itemIndex + 1}</p>
                    <p className="text-sm font-bold">{item?.page_main || "-"} — {item?.page_sub || "-"}</p>
                    <p className="text-xs text-muted-foreground mt-1">نوع العملية: {item?.operation_type || "-"}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <Label className="text-xs font-medium mb-1 block">الإجراء</Label>
                      <Select value={itemActionForm.delivery_status || "لم يتم التسليم"} onValueChange={v => setItemActionForm(p => ({ ...p, delivery_status: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="تم التسليم"><div className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-success" />تم التسليم</div></SelectItem>
                          <SelectItem value="لم يتم التسليم"><div className="flex items-center gap-2"><XCircle className="h-3.5 w-3.5 text-destructive" />لم يتم التسليم</div></SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs font-medium mb-1 block">ساعات التدريب</Label>
                      <Input type="number" value={itemActionForm.training_hours || ""} onChange={e => setItemActionForm(p => ({ ...p, training_hours: e.target.value }))} placeholder="عدد الساعات" className="h-9" />
                    </div>
                    <div>
                      <Label className="text-xs font-medium mb-1 block">مكان التدريب</Label>
                      <Input value={itemActionForm.training_location || ""} onChange={e => setItemActionForm(p => ({ ...p, training_location: e.target.value }))} placeholder="مكان التدريب" className="h-9" />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs font-medium mb-1 block">الفرع</Label>
                      <Input value={itemActionForm.branch || ""} onChange={e => setItemActionForm(p => ({ ...p, branch: e.target.value }))} placeholder="اختر الفرع" className="h-9" />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs font-medium mb-1 block">ملاحظات</Label>
                      <Textarea value={itemActionForm.item_notes || ""} onChange={e => setItemActionForm(p => ({ ...p, item_notes: e.target.value }))} rows={2} placeholder="ملاحظات إضافية..." />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button className="flex-1 gap-1.5" onClick={async () => {
                      const h = itemActionDialog.handover
                      const idx = itemActionDialog.itemIndex
                      const updatedItems = [...h.items]
                      updatedItems[idx] = {
                        ...updatedItems[idx],
                        delivery_status: itemActionForm.delivery_status || "لم يتم التسليم",
                        training_hours: itemActionForm.training_hours || "",
                        training_location: itemActionForm.training_location || "",
                        branch: itemActionForm.branch || "",
                        item_notes: itemActionForm.item_notes || "",
                      }
                      await updateMut.mutateAsync({ id: h.id, items: updatedItems })
                      // Update detail view
                      setDetail({ ...h, items: updatedItems })
                      setItemActionDialog(null)
                      setItemActionForm({})
                    }} disabled={updateMut.isPending}>
                      {updateMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                      حفظ
                    </Button>
                    <Button variant="outline" className="gap-1.5 text-destructive border-destructive/30" onClick={() => { setItemActionDialog(null); setItemActionForm({}) }}>إغلاق</Button>
                  </div>
                </div>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* Per-member evaluation dialog */}
        <Dialog open={!!evalMemberDialog} onOpenChange={() => { setEvalMemberDialog(null); setEvalMemberForm({}) }}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-base flex items-center gap-2">
                <Star className="h-4 w-4 text-[hsl(43,74%,49%)]" />التوقيع والتقييم
              </DialogTitle>
            </DialogHeader>
            {evalMemberDialog && (() => {
              const member = evalMemberDialog.handover.memberEvaluations[evalMemberDialog.memberIndex]
              const items = evalMemberDialog.handover.items || []
              const itemScores: number[] = evalMemberForm._itemScores ? JSON.parse(evalMemberForm._itemScores) : items.map((_: any, i: number) => member?.itemScores?.[i] || 0)
              const setItemScore = (idx: number, score: number) => {
                const newScores = [...itemScores]
                newScores[idx] = score
                setEvalMemberForm(p => ({ ...p, _itemScores: JSON.stringify(newScores) }))
              }
              const avgScore = (() => { const valid = itemScores.filter(s => s > 0); return valid.length > 0 ? Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10 : 0 })()

              const StarRating = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
                <div className="flex items-center gap-0.5 direction-ltr" dir="ltr">
                  {Array.from({ length: 10 }, (_, i) => (
                    <button key={i} type="button" onClick={() => onChange(i + 1)} className="p-0 border-0 bg-transparent cursor-pointer transition-transform hover:scale-110">
                      <Star className={cn("h-4 w-4 transition-colors", i < value ? "fill-[hsl(43,74%,49%)] text-[hsl(43,74%,49%)]" : "text-muted-foreground/30")} />
                    </button>
                  ))}
                  {value > 0 && <span className="text-xs font-bold text-[hsl(43,74%,49%)] mr-1.5">{value}/10</span>}
                </div>
              )

              return (
                <div className="space-y-3">
                  <div className="bg-muted/30 rounded-lg p-3 border border-border/40 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold">{member?.name}</p>
                      <p className="text-xs text-muted-foreground">{member?.role}</p>
                    </div>
                    <Select value={evalMemberForm.signed || "false"} onValueChange={v => setEvalMemberForm(p => ({ ...p, signed: v }))}>
                      <SelectTrigger className="h-8 w-[140px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true"><div className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-success" />تم التوقيع</div></SelectItem>
                        <SelectItem value="false"><div className="flex items-center gap-2"><XCircle className="h-3.5 w-3.5 text-destructive" />لم يتم التوقيع</div></SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Per-item star ratings */}
                  <div>
                    <Label className="text-xs font-medium mb-2 block">تقييم العمليات ({items.length} بند)</Label>
                    <div className="space-y-2 max-h-[300px] overflow-y-auto border border-border/40 rounded-lg p-2">
                      {items.map((item: any, idx: number) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-muted/20 border border-border/30 space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-muted-foreground bg-muted rounded-full w-5 h-5 flex items-center justify-center shrink-0">{idx + 1}</span>
                            <span className="text-xs font-medium truncate">{item.page_main || "بند"}{item.page_sub ? ` — ${item.page_sub}` : ""}</span>
                          </div>
                          <StarRating value={itemScores[idx] || 0} onChange={v => setItemScore(idx, v)} />
                        </div>
                      ))}
                    </div>
                    {avgScore > 0 && (
                      <div className="flex items-center justify-between mt-2 px-2 py-1.5 bg-[hsl(43,74%,49%)]/10 rounded-lg border border-[hsl(43,74%,49%)]/20">
                        <span className="text-xs font-medium text-[hsl(43,74%,49%)]">المتوسط العام</span>
                        <span className="text-sm font-bold text-[hsl(43,74%,49%)]">{avgScore}/10</span>
                      </div>
                    )}
                  </div>

                  <div>
                    <Label className="text-xs font-medium mb-1 block">ملاحظات</Label>
                    <Textarea value={evalMemberForm.notes || ""} onChange={e => setEvalMemberForm(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="ملاحظات إضافية..." />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button className="flex-1 gap-1.5" onClick={async () => {
                      const h = evalMemberDialog.handover
                      const idx = evalMemberDialog.memberIndex
                      const updatedEvals = [...h.memberEvaluations]
                      updatedEvals[idx] = {
                        ...updatedEvals[idx],
                        signed: evalMemberForm.signed === "true",
                        score: avgScore || null,
                        itemScores,
                        notes: evalMemberForm.notes || "",
                      }
                      // Calculate overall avg from all members
                      const allScores = updatedEvals.filter((e: any) => e.score).map((e: any) => e.score)
                      const overallAvg = allScores.length > 0 ? Math.round((allScores.reduce((a: number, b: number) => a + b, 0) / allScores.length) * 10) / 10 : null
                      await updateMut.mutateAsync({ id: h.id, member_evaluations: updatedEvals, evaluation_score: overallAvg })
                      setDetail({ ...h, memberEvaluations: updatedEvals, evaluationScore: overallAvg })
                      setEvalMemberDialog(null)
                      setEvalMemberForm({})
                    }} disabled={updateMut.isPending}>
                      {updateMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                      حفظ
                    </Button>
                    <Button variant="outline" className="gap-1.5 text-destructive border-destructive/30" onClick={() => { setEvalMemberDialog(null); setEvalMemberForm({}) }}>إغلاق</Button>
                  </div>
                </div>
              )
            })()}
          </DialogContent>
        </Dialog>

        <AIResultSheet
          open={showAiSheet}
          onOpenChange={setShowAiSheet}
          title="التحليل الذكي لمحاضر التسليم والاستلام"
          subtitle="تحليل شامل لتحسين عمليات التسليم والاستلام"
          result={aiResult}
          loading={aiLoading}
          loadingContext="جاري تحليل بيانات محاضر التسليم والاستلام..."
        />
      </div>
    </Layout>
  )
}
