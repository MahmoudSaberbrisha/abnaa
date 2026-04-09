import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  Code2, Plus, Search, Filter, FileText, CheckCircle, Clock, Rocket,
  AlertTriangle, BarChart3, Calendar, Users, Target, Sparkles, Loader2,
  Wand2, Eye, Pencil, Trash2, Printer, Share2, Brain, ClipboardList,
  User, TestTube, Settings, Lightbulb, TrendingUp, Shield, DollarSign, Star,
  ArrowLeft, ArrowRight, Upload, Paperclip, X, File
} from "lucide-react"
import { useState, useMemo, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import {
  useITProjects, useCreateITProject, useUpdateITProject, useDeleteITProject,
  useITProjectsAI, type ITProject
} from "@/hooks/useITProjectsData"
import { supabase } from "@/integrations/supabase/client"

const EMPTY = "__none__"

const workflowStages: WorkflowStage[] = [
  { key: "request", label: "١- طلب مشروع تقني", responsible: "مدير الجهة الطالبة", icon: ClipboardList, desc: "تقوم الجهة أو الإدارة بطلب تنفيذ مشروع معين وترفع طلبها للإدارة المعنية" },
  { key: "tech_review", label: "٢- المراجعة الفنية", responsible: "مدير نظم المعلومات", icon: User, desc: "المراجعة الفنية لوثيقة المشروع" },
  { key: "approval", label: "٣- الموافقة على التنفيذ", responsible: "مدير عام الجمعية", icon: CheckCircle, desc: "الموافقة على تنفيذ المشروع من عدمه" },
  { key: "consulting", label: "٤- استشارة الشركات", responsible: "مدير نظم المعلومات", icon: Settings, desc: "استشارة الشركات التقنية المتخصصة" },
  { key: "specs", label: "٥- إعداد المواصفات الفنية", responsible: "مدير نظم المعلومات", icon: FileText, desc: "إعداد المواصفات الفنية المطلوبة" },
  { key: "rfq", label: "٦- طلب عرض سعر", responsible: "مدير نظم المعلومات", icon: Target, desc: "مخاطبة الشركات التقنية لطلب عرض فني ومالي" },
  { key: "analyze", label: "٧- تحليل العروض", responsible: "مدير نظم المعلومات", icon: Star, desc: "تحليل ودراسة عروض الأسعار وترشيح الشركة الأفضل" },
  { key: "award", label: "٨- التعميد", responsible: "مدير نظم المعلومات", icon: CheckCircle, desc: "تعميد الإدارة المعنية بتعميد الشركة بقبول عرضهم" },
  { key: "handover", label: "٩- محضر تسليم المشروع", responsible: "مدير نظم المعلومات", icon: Rocket, desc: "تسليم الشركة للبدء في إجراءات تنفيذ المشروع" },
  { key: "followup", label: "١٠- متابعة التنفيذ", responsible: "مدير نظم المعلومات", icon: Settings, desc: "متابعة عمل الشركة المنفذة للمشروع" },
  { key: "acceptance", label: "١١- محضر استلام", responsible: "مدير نظم المعلومات", icon: TestTube, desc: "استلام المشروع من الشركة بعد التحقق من مطابقة المواصفات" },
  { key: "training", label: "١٢- محضر تسليم وتدريب", responsible: "مدير نظم المعلومات", icon: Target, desc: "تسليم المشروع للإدارة المعنية مع التدريب على الاستخدام" },
]

const statusOptions = ["تخطيط", "قيد التنفيذ", "متوقف", "مكتمل"]
const priorityOptions = ["حرجة", "عالية", "متوسطة", "منخفضة"]
const categoryOptions = ["تطوير أنظمة", "بنية تحتية", "أمن معلومات", "أتمتة عمليات", "تحول رقمي"]

const statusConfig: Record<string, string> = {
  "تخطيط": "bg-muted text-muted-foreground",
  "قيد التنفيذ": "bg-info/15 text-info",
  "متوقف": "bg-destructive/15 text-destructive",
  "مكتمل": "bg-success/15 text-success",
}
const priorityConfig: Record<string, string> = {
  "حرجة": "bg-destructive/15 text-destructive",
  "عالية": "bg-warning/15 text-warning",
  "متوسطة": "bg-info/15 text-info",
  "منخفضة": "bg-muted text-muted-foreground",
}

interface PhaseActivity {
  process: string
  duration: string
  actions: string
  outputs: string
  responsible: string
  budget: string
}
interface ProjectPhase {
  name: string
  duration: string
  activities: PhaseActivity[]
  totalBudget: string
}
const emptyActivity = (): PhaseActivity => ({ process: "", duration: "", actions: "", outputs: "", responsible: "", budget: "" })
const emptyPhase = (): ProjectPhase => ({ name: "المرحلة الأولى", duration: "", activities: [emptyActivity()], totalBudget: "" })

const emptyForm = {
  name: "", description: "", status: "تخطيط", priority: "متوسطة", category: "تطوير أنظمة",
  team: "", project_manager: "", start_date: "", end_date: "", budget: "",
  objectives: "", scope: "", strategic_goal: "", kpis: "", deliverables: "", risks: "", notes: "",
}

const workflowStageKeys = workflowStages.map(s => s.key)

export default function ITProjects() {
  const navigate = useNavigate()
  const { data: projects = [], isLoading } = useITProjects()
  const createMut = useCreateITProject()
  const updateMut = useUpdateITProject()
  const deleteMut = useDeleteITProject()
  const aiMut = useITProjectsAI()

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterPriority, setFilterPriority] = useState("")
  const [filterCategory, setFilterCategory] = useState("")

  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState<ITProject | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [phases, setPhases] = useState<ProjectPhase[]>([emptyPhase()])
  const [formTab, setFormTab] = useState("basic")
  const [attachments, setAttachments] = useState<{ name: string; size: number; type: string; file: globalThis.File }[]>([])
  const [uploading, setUploading] = useState(false)
  const [projectFiles, setProjectFiles] = useState<{ name: string; url: string; size: number }[]>([])
  const [loadingFiles, setLoadingFiles] = useState(false)

  const [detailProject, setDetailProject] = useState<ITProject | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ITProject | null>(null)

  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiFilling, setAiFilling] = useState(false)

  type AISuggestion = { title: string; description: string; priority: string; category: string; impact: string }
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([])
  const [suggestLoading, setSuggestLoading] = useState(false)

  const filtered = useMemo(() => projects.filter(p => {
    if (search && !p.name.includes(search) && !p.projectNumber.includes(search) && !(p.projectManager || "").includes(search)) return false
    if (filterStatus && p.status !== filterStatus) return false
    if (filterPriority && p.priority !== filterPriority) return false
    if (filterCategory && p.category !== filterCategory) return false
    return true
  }), [projects, search, filterStatus, filterPriority, filterCategory])

  const stats = useMemo(() => {
    const active = projects.filter(p => p.status === "قيد التنفيذ").length
    const planning = projects.filter(p => p.status === "تخطيط").length
    const completed = projects.filter(p => p.status === "مكتمل").length
    const totalBudget = projects.reduce((s, p) => s + p.budget, 0)
    return { active, planning, completed, totalBudget }
  }, [projects])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const openCreate = () => {
    setEditingProject(null)
    setForm(emptyForm)
    setPhases([emptyPhase()])
    setFormTab("basic")
    setAttachments([])
    setShowForm(true)
  }

  const openEdit = (p: ITProject) => {
    setEditingProject(p)
    setForm({
      name: p.name, description: p.description || "", status: p.status, priority: p.priority,
      category: p.category || "تطوير أنظمة", team: p.team || "", project_manager: p.projectManager || "",
      start_date: p.startDate || "", end_date: p.endDate || "", budget: String(p.budget || ""),
      objectives: p.objectives || "", scope: p.scope || "", strategic_goal: p.strategicGoal || "",
      kpis: p.kpis || "", deliverables: p.deliverables || "", risks: p.risks || "", notes: p.notes || "",
    })
    setPhases(Array.isArray(p.phases) && p.phases.length ? p.phases as ProjectPhase[] : [emptyPhase()])
    setFormTab("basic")
    setShowForm(true)
  }

  const uploadAttachments = async (projectId: string) => {
    if (attachments.length === 0) return []
    setUploading(true)
    const uploaded: { name: string; path: string; size: number }[] = []
    for (const att of attachments) {
      const path = `${projectId}/${Date.now()}_${att.name}`
      const { error } = await supabase.storage.from("it-project-attachments").upload(path, att.file)
      if (!error) uploaded.push({ name: att.name, path, size: att.size })
      else toast.error(`فشل رفع ${att.name}`)
    }
    setUploading(false)
    return uploaded
  }

  const loadProjectFiles = async (projectId: string) => {
    setLoadingFiles(true)
    const { data } = await supabase.storage.from("it-project-attachments").list(projectId)
    if (data) {
      setProjectFiles(data.map(f => ({
        name: f.name.replace(/^\d+_/, ""),
        url: supabase.storage.from("it-project-attachments").getPublicUrl(`${projectId}/${f.name}`).data.publicUrl,
        size: f.metadata?.size || 0,
      })))
    }
    setLoadingFiles(false)
  }

  const deleteProjectFile = async (projectId: string, fileName: string) => {
    const { data } = await supabase.storage.from("it-project-attachments").list(projectId)
    const file = data?.find(f => f.name.replace(/^\d+_/, "") === fileName || f.name === fileName)
    if (file) {
      await supabase.storage.from("it-project-attachments").remove([`${projectId}/${file.name}`])
      toast.success("تم حذف المرفق")
      loadProjectFiles(projectId)
    }
  }

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error("يرجى إدخال اسم المشروع"); return }
    if (form.start_date && form.end_date && form.start_date > form.end_date) { toast.error("تاريخ البدء يجب أن يكون قبل تاريخ الانتهاء"); return }
    const payload: Record<string, unknown> = {
      name: form.name, description: form.description || null, status: form.status, priority: form.priority,
      category: form.category, team: form.team || null, project_manager: form.project_manager || null,
      start_date: form.start_date || null, end_date: form.end_date || null,
      budget: form.budget ? Number(form.budget) : 0, objectives: form.objectives || null,
      scope: form.scope || null, strategic_goal: form.strategic_goal || null,
      kpis: form.kpis || null, deliverables: form.deliverables || null,
      risks: form.risks || null, notes: form.notes || null,
      phases: phases.some(ph => ph.name || ph.activities.some(a => a.process)) ? phases : null,
    }
    let projectId = editingProject?.id
    if (editingProject) {
      await updateMut.mutateAsync({ id: editingProject.id, ...payload })
    } else {
      const result = await createMut.mutateAsync(payload)
      projectId = (result as any)?.id
    }
    if (projectId && attachments.length > 0) {
      await uploadAttachments(projectId)
    }
    setShowForm(false)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    await deleteMut.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

  const handleStatusChange = async (p: ITProject, newStatus: string) => {
    const progress = newStatus === "مكتمل" ? 100 : newStatus === "متوقف" ? p.progress : p.progress
    await updateMut.mutateAsync({ id: p.id, status: newStatus, progress, ...(newStatus === "مكتمل" ? { actual_end_date: new Date().toISOString().split("T")[0] } : {}) })
  }

  const handleProgressUpdate = async (p: ITProject, val: number) => {
    const status = val >= 100 ? "مكتمل" : val > 0 ? "قيد التنفيذ" : p.status
    await updateMut.mutateAsync({ id: p.id, progress: val, status })
  }

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const data = await aiMut.mutateAsync({ type: "fill_project", context: { category: form.category } })
      if (data?.fields) {
        setForm(prev => ({
          ...prev,
          name: data.fields.name || prev.name,
          description: data.fields.description || prev.description,
          priority: data.fields.priority || prev.priority,
          category: data.fields.category || prev.category,
          team: data.fields.team || prev.team,
          project_manager: data.fields.project_manager || prev.project_manager,
          budget: data.fields.budget || prev.budget,
          objectives: data.fields.objectives || prev.objectives,
          scope: data.fields.scope || prev.scope,
          strategic_goal: data.fields.strategic_goal || prev.strategic_goal,
          deliverables: data.fields.deliverables || prev.deliverables,
          risks: data.fields.risks || prev.risks,
          kpis: data.fields.kpis || prev.kpis,
          notes: data.fields.notes || prev.notes,
        }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      }
    } catch { toast.error("فشل الاتصال بالذكاء الاصطناعي") }
    setAiFilling(false)
  }

  const handleAnalyze = async () => {
    setShowAiSheet(true)
    setAiLoading(true)
    setAiResult("")
    try {
      const data = await aiMut.mutateAsync({
        type: "analyze",
        prompt: `حلل المشاريع التقنية التالية وقدم تقريراً شاملاً`,
        context: { projects: projects.map(p => ({ name: p.name, status: p.status, priority: p.priority, progress: p.progress, budget: p.budget, spent: p.spent, category: p.category })) },
      })
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { setAiResult("حدث خطأ أثناء التحليل") }
    setAiLoading(false)
  }

  const handleSuggest = async (p: ITProject) => {
    setSuggestions([])
    setSuggestLoading(true)
    try {
      const data = await aiMut.mutateAsync({
        type: "suggest",
        context: { name: p.name, status: p.status, priority: p.priority, progress: p.progress, budget: p.budget, spent: p.spent, category: p.category, objectives: p.objectives, risks: p.risks, scope: p.scope },
      })
      setSuggestions(data?.suggestions || [])
    } catch { toast.error("فشل الحصول على الاقتراحات") }
    setSuggestLoading(false)
  }

  const suggestCategoryIcon: Record<string, React.ReactNode> = {
    "تقني": <Settings className="h-4 w-4" />,
    "إداري": <Users className="h-4 w-4" />,
    "مالي": <DollarSign className="h-4 w-4" />,
    "جودة": <Star className="h-4 w-4" />,
    "مخاطر": <Shield className="h-4 w-4" />,
  }
  const suggestPriorityColor: Record<string, string> = {
    "عالية": "bg-destructive/15 text-destructive",
    "متوسطة": "bg-warning/15 text-warning",
    "منخفضة": "bg-muted text-muted-foreground",
  }

  const handlePrint = (p: ITProject) => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>وثيقة مشروع - ${p.name}</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;font-size:11.5px;color:#333}
    h1{font-size:16px;text-align:center;color:#1a5c2e;border-bottom:2px solid #1a5c2e;padding-bottom:8px}
    table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ccc;padding:5px 8px;text-align:right}
    th{background:#e8f5e9;font-weight:bold;color:#1a5c2e}.section{margin-top:15px;font-weight:bold;color:#1a5c2e;font-size:13px;border-bottom:1px solid #1a5c2e;padding-bottom:3px}
    .footer{margin-top:25px;font-size:10px;color:#888;text-align:center}
    @media print{body{padding:15px}}</style></head><body>
    <h1>🏗️ نموذج وثيقة مشروع</h1>
    <table><tr><th>العنصر</th><th>الوصف</th></tr>
    <tr><td>رقم المشروع</td><td>${p.projectNumber}</td></tr>
    <tr><td>اسم المشروع</td><td>${p.name}</td></tr>
    <tr><td>وصف المشروع</td><td>${p.description || "-"}</td></tr>
    <tr><td>الحالة</td><td>${p.status}</td></tr>
    <tr><td>الأولوية</td><td>${p.priority}</td></tr>
    <tr><td>الفئة</td><td>${p.category || "-"}</td></tr>
    <tr><td>مدير المشروع</td><td>${p.projectManager || "-"}</td></tr>
    <tr><td>الفريق</td><td>${p.team || "-"}</td></tr>
    <tr><td>تاريخ البدء</td><td>${p.startDate || "-"}</td></tr>
    <tr><td>تاريخ الانتهاء</td><td>${p.endDate || "-"}</td></tr>
    <tr><td>الميزانية</td><td>${p.budget?.toLocaleString()} ر.س</td></tr>
    <tr><td>المصروف</td><td>${p.spent?.toLocaleString()} ر.س</td></tr>
    <tr><td>نسبة الإنجاز</td><td>${p.progress}%</td></tr></table>
    <p class="section">الارتباط بالخطة الاستراتيجية</p>
    <p>${p.strategicGoal || "-"}</p>
    <p class="section">نطاق العمل</p><p>${p.scope || "-"}</p>
    <p class="section">أهداف المشروع</p><p>${p.objectives || "-"}</p>
    <p class="section">المخرجات المتوقعة</p><p>${p.deliverables || "-"}</p>
    <p class="section">المخاطر</p><p>${p.risks || "-"}</p>
    <p class="section">مؤشرات الأداء</p><p>${p.kpis || "-"}</p>
    <p class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | جمعية أبناء</p>
    </body></html>`)
    w.document.close(); w.print()
  }

  return (
    <Layout title="المشاريع التقنية">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10">
              <Code2 className="h-6 w-6 text-info" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">المشاريع التقنية</h1>
              <p className="text-sm text-muted-foreground">إدارة ومتابعة المشاريع التقنية والتطويرية</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleAnalyze} disabled={projects.length === 0}>
              <Brain className="h-4 w-4 ml-1" />تحليل ذكي
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />مشروع جديد</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="مشاريع جارية" value={stats.active} icon={Rocket} variant="info" />
          <StatCard title="في التخطيط" value={stats.planning} icon={Clock} variant="warning" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle} variant="success" />
          <StatCard title="إجمالي الميزانية" value={`${(stats.totalBudget / 1000).toFixed(0)}K ر.س`} icon={BarChart3} variant="primary" />
        </div>

        {/* Filters */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو الرقم أو مدير المشروع..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <Select value={filterStatus || EMPTY} onValueChange={v => setFilterStatus(v === EMPTY ? "" : v)}>
                <SelectTrigger><Filter className="h-4 w-4 ml-1" /><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY}>جميع الحالات</SelectItem>
                  {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterPriority || EMPTY} onValueChange={v => setFilterPriority(v === EMPTY ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="الأولوية" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY}>جميع الأولويات</SelectItem>
                  {priorityOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCategory || EMPTY} onValueChange={v => setFilterCategory(v === EMPTY ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="الفئة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY}>جميع الفئات</SelectItem>
                  {categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Projects Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center"><Code2 className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد مشاريع</p></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الرقم</TableHead>
                    <TableHead className="text-right">اسم المشروع</TableHead>
                    <TableHead className="text-right">الفئة</TableHead>
                    <TableHead className="text-right">مدير المشروع</TableHead>
                    <TableHead className="text-center">الأولوية</TableHead>
                    <TableHead className="text-center">التقدم</TableHead>
                    <TableHead className="text-right">الميزانية</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-center w-[50px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(p => (
                    <TableRow key={p.id} className="cursor-pointer hover:bg-muted/50" onClick={() => { setDetailProject(p); loadProjectFiles(p.id) }}>
                      <TableCell className="font-mono text-xs">{p.projectNumber}</TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium text-sm">{p.name}</span>
                          {p.description && <p className="text-xs text-muted-foreground truncate max-w-[250px]">{p.description}</p>}
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{p.category}</Badge></TableCell>
                      <TableCell className="text-sm">{p.projectManager || "-"}</TableCell>
                      <TableCell className="text-center"><Badge className={cn("text-xs", priorityConfig[p.priority])}>{p.priority}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <Progress value={p.progress} className="h-2 flex-1" />
                          <span className="text-xs font-bold">{p.progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{p.budget?.toLocaleString()} ر.س</TableCell>
                      <TableCell><Badge className={cn("text-xs", statusConfig[p.status])}>{p.status}</Badge></TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => { setDetailProject(p); loadProjectFiles(p.id) }}
                          onEdit={() => openEdit(p)}
                          onDelete={() => setDeleteTarget(p)}
                          onPrint={() => handlePrint(p)}
                          onAttachments={() => { setDetailProject(p); loadProjectFiles(p.id) }}
                          extraActions={p.status !== "مكتمل" ? [{
                            label: p.status === "تخطيط" ? "بدء التنفيذ" : "إكمال المشروع",
                            icon: <CheckCircle className="h-4 w-4" />,
                            onClick: () => handleStatusChange(p, p.status === "تخطيط" ? "قيد التنفيذ" : "مكتمل"),
                          }] : []}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* ========= Create/Edit Form ========= */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-3xl max-h-[85vh] p-0 gap-0 flex flex-col" dir="rtl">
            {/* Header */}
            <div className="px-5 py-3 shrink-0 flex items-center justify-between border-b border-border/50" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49% / 0.08), hsl(43 80% 51% / 0.06))' }}>
              <DialogHeader>
                <DialogTitle className="dialog-header-brand !p-0 !border-0 !bg-transparent !rounded-none">
                  <Code2 />
                  {editingProject ? "تعديل المشروع" : "نموذج وثيقة مشروع جديد"}
                </DialogTitle>
              </DialogHeader>
              <Button type="button" size="sm" onClick={handleAIFill} disabled={aiFilling}
                className="h-8 gap-1.5 rounded-lg text-xs font-bold bg-primary/10 text-primary hover:bg-primary/20 border-0">
                {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                تعبئة ذكية
              </Button>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-3 shrink-0">
              <div className="grid grid-cols-5 gap-1 bg-muted/60 p-1 rounded-xl backdrop-blur-sm" dir="rtl">
                {[
                  { key: "basic", label: "تفاصيل المشروع", icon: FileText },
                  { key: "plan", label: "الخطة والأهداف", icon: Target },
                  { key: "team", label: "فريق المشروع", icon: Users },
                  { key: "timeline", label: "الإطار الزمني", icon: Calendar },
                  { key: "review", label: "الملاحظات", icon: ClipboardList },
                ].map(t => (
                  <button key={t.key} onClick={() => setFormTab(t.key)}
                    className={cn("py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5",
                      formTab === t.key
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    )}>
                    <t.icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0 space-y-4">
              {formTab === "basic" && (
                <div className="space-y-4">
                  {/* Section 1: Basic Info */}
                  <div className="flex items-center gap-2">
                    <span className="section-number">1</span>
                    <span className="section-title">البيانات الأساسية</span>
                  </div>
                  <div className="form-container">
                    <div className="grid grid-cols-1 gap-3">
                      <div>
                        <Label className="form-field-label">اسم المشروع *</Label>
                        <Input value={form.name} onChange={e => setField("name", e.target.value)} placeholder="اسم المشروع التقني" />
                      </div>
                      <div>
                        <Label className="form-field-label">تعريف مختصر عن المشروع</Label>
                        <Textarea value={form.description} onChange={e => setField("description", e.target.value)} rows={2} placeholder="وصف موجز للمشروع" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="form-field-label">الأولوية</Label>
                        <Select value={form.priority} onValueChange={v => setField("priority", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{priorityOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="form-field-label">الفئة</Label>
                        <Select value={form.category} onValueChange={v => setField("category", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>


                  {/* Section 2: Schedule & Budget */}
                  <div className="flex items-center gap-2">
                    <span className="section-number gold">2</span>
                    <span className="section-title gold">الجدول الزمني والميزانية</span>
                  </div>
                  <div className="form-container">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="form-field-label">تاريخ البدء</Label>
                        <Input type="date" value={form.start_date} onChange={e => setField("start_date", e.target.value)} />
                      </div>
                      <div>
                        <Label className="form-field-label">تاريخ الانتهاء المتوقع</Label>
                        <Input type="date" value={form.end_date} onChange={e => setField("end_date", e.target.value)} />
                      </div>
                      <div>
                        <Label className="form-field-label">الحالة</Label>
                        <Select value={form.status} onValueChange={v => setField("status", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="form-field-label">الميزانية المقترحة (ر.س)</Label>
                        <Input type="number" value={form.budget} onChange={e => setField("budget", e.target.value)} placeholder="0" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {formTab === "team" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="section-number">1</span>
                    <span className="section-title">إدارة المشروع</span>
                  </div>
                  <div className="form-container">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="form-field-label">مدير المشروع</Label>
                        <Input value={form.project_manager} onChange={e => setField("project_manager", e.target.value)} placeholder="اسم مدير المشروع" />
                      </div>
                      <div>
                        <Label className="form-field-label">الفريق المسؤول</Label>
                        <Input value={form.team} onChange={e => setField("team", e.target.value)} placeholder="اسم الفريق أو القسم" />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="section-number gold">2</span>
                    <span className="section-title gold">الفريق المقترح</span>
                  </div>
                  <div className="form-container gold">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label className="form-field-label">راعي المشروع (Sponsor)</Label>
                        <Input value={(form as any).sponsor || ""} onChange={e => setField("sponsor", e.target.value)} placeholder="المسؤول التنفيذي الراعي" />
                      </div>
                      <div>
                        <Label className="form-field-label">المحلل الفني</Label>
                        <Input value={(form as any).tech_analyst || ""} onChange={e => setField("tech_analyst", e.target.value)} placeholder="اسم المحلل الفني" />
                      </div>
                      <div>
                        <Label className="form-field-label">مطور رئيسي</Label>
                        <Input value={(form as any).lead_developer || ""} onChange={e => setField("lead_developer", e.target.value)} placeholder="المطور الرئيسي" />
                      </div>
                      <div>
                        <Label className="form-field-label">مسؤول الاختبار</Label>
                        <Input value={(form as any).qa_lead || ""} onChange={e => setField("qa_lead", e.target.value)} placeholder="مسؤول ضمان الجودة" />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="section-number">3</span>
                    <span className="section-title">أصحاب المصلحة</span>
                  </div>
                  <div className="form-container">
                    <div>
                      <Label className="form-field-label">الجهات المعنية وأصحاب المصلحة</Label>
                      <Textarea value={(form as any).stakeholders || ""} onChange={e => setField("stakeholders", e.target.value)} rows={3} placeholder="الأقسام والجهات المستفيدة من المشروع" />
                    </div>
                  </div>
                </div>
              )}

              {formTab === "plan" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="section-number">1</span>
                    <span className="section-title">الارتباط الاستراتيجي</span>
                  </div>
                  <div className="form-container">
                    <div>
                      <Label className="form-field-label">الهدف الاستراتيجي ذات العلاقة</Label>
                      <Input value={form.strategic_goal} onChange={e => setField("strategic_goal", e.target.value)} placeholder="ربط المشروع بالخطة الاستراتيجية" />
                    </div>
                    <div>
                      <Label className="form-field-label">نطاق العمل بالمشروع</Label>
                      <Textarea value={form.scope} onChange={e => setField("scope", e.target.value)} rows={2} placeholder="تحديد حدود ونطاق المشروع" />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="section-number gold">2</span>
                    <span className="section-title gold">الأهداف والمخرجات</span>
                  </div>
                  <div className="form-container gold">
                    <div>
                      <Label className="form-field-label">أهداف المشروع</Label>
                      <Textarea value={form.objectives} onChange={e => setField("objectives", e.target.value)} rows={2} placeholder="الأهداف المرجو تحقيقها" />
                    </div>
                    <div>
                      <Label className="form-field-label">المخرجات المتوقعة</Label>
                      <Textarea value={form.deliverables} onChange={e => setField("deliverables", e.target.value)} rows={2} placeholder="المنتجات والمخرجات النهائية" />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="section-number">3</span>
                    <span className="section-title">المؤشرات والمخاطر</span>
                  </div>
                  <div className="form-container">
                    <div>
                      <Label className="form-field-label">مؤشرات الأداء (KPIs)</Label>
                      <Textarea value={form.kpis} onChange={e => setField("kpis", e.target.value)} rows={2} placeholder="مؤشرات قياس نجاح المشروع" />
                    </div>
                    <div>
                      <Label className="form-field-label">المخاطر المحتملة</Label>
                      <Textarea value={form.risks} onChange={e => setField("risks", e.target.value)} rows={2} placeholder="المخاطر وخطط التخفيف" />
                    </div>
                  </div>
                </div>
              )}

              {formTab === "timeline" && (
                <div className="space-y-4">
                  {phases.map((phase, pi) => (
                    <div key={pi} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="section-number">{pi + 1}</span>
                        <span className="section-title">{phase.name || `المرحلة ${pi + 1}`}</span>
                        {phases.length > 1 && (
                          <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive mr-auto"
                            onClick={() => setPhases(prev => prev.filter((_, i) => i !== pi))}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                      <div className="form-container">
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <Label className="form-field-label">اسم المرحلة</Label>
                            <Input value={phase.name} onChange={e => {
                              const np = [...phases]; np[pi] = { ...np[pi], name: e.target.value }; setPhases(np)
                            }} placeholder="مثال: المرحلة الأولى - التحليل" />
                          </div>
                          <div>
                            <Label className="form-field-label">مدة تنفيذ المرحلة</Label>
                            <Input value={phase.duration} onChange={e => {
                              const np = [...phases]; np[pi] = { ...np[pi], duration: e.target.value }; setPhases(np)
                            }} placeholder="مثال: 4 أسابيع" />
                          </div>
                        </div>

                        {/* Activities Table */}
                        <div className="mt-3 border rounded-lg overflow-hidden">
                          <Table dir="rtl">
                            <TableHeader>
                              <TableRow className="bg-primary/5">
                                <TableHead className="text-right text-xs font-bold w-8">م</TableHead>
                                <TableHead className="text-right text-xs font-bold">العملية</TableHead>
                                <TableHead className="text-right text-xs font-bold">المدة</TableHead>
                                <TableHead className="text-right text-xs font-bold">الإجراءات</TableHead>
                                <TableHead className="text-right text-xs font-bold">المخرجات المتوقعة</TableHead>
                                <TableHead className="text-right text-xs font-bold">مسؤول العملية</TableHead>
                                <TableHead className="text-right text-xs font-bold">الميزانية</TableHead>
                                <TableHead className="w-8"></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {phase.activities.map((act, ai) => (
                                <TableRow key={ai}>
                                  <TableCell className="text-xs font-bold text-center">{ai + 1}</TableCell>
                                  <TableCell><Input className="h-7 text-xs" value={act.process} onChange={e => {
                                    const np = [...phases]; np[pi].activities[ai] = { ...act, process: e.target.value }; setPhases(np)
                                  }} /></TableCell>
                                  <TableCell><Input className="h-7 text-xs" value={act.duration} onChange={e => {
                                    const np = [...phases]; np[pi].activities[ai] = { ...act, duration: e.target.value }; setPhases(np)
                                  }} /></TableCell>
                                  <TableCell><Input className="h-7 text-xs" value={act.actions} onChange={e => {
                                    const np = [...phases]; np[pi].activities[ai] = { ...act, actions: e.target.value }; setPhases(np)
                                  }} /></TableCell>
                                  <TableCell><Input className="h-7 text-xs" value={act.outputs} onChange={e => {
                                    const np = [...phases]; np[pi].activities[ai] = { ...act, outputs: e.target.value }; setPhases(np)
                                  }} /></TableCell>
                                  <TableCell><Input className="h-7 text-xs" value={act.responsible} onChange={e => {
                                    const np = [...phases]; np[pi].activities[ai] = { ...act, responsible: e.target.value }; setPhases(np)
                                  }} /></TableCell>
                                  <TableCell><Input className="h-7 text-xs" type="number" value={act.budget} onChange={e => {
                                    const np = [...phases]; np[pi].activities[ai] = { ...act, budget: e.target.value }; setPhases(np)
                                  }} /></TableCell>
                                  <TableCell>
                                    {phase.activities.length > 1 && (
                                      <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive"
                                        onClick={() => {
                                          const np = [...phases]; np[pi].activities = np[pi].activities.filter((_, i) => i !== ai); setPhases(np)
                                        }}>
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <Button size="sm" variant="outline" className="text-xs gap-1" onClick={() => {
                            const np = [...phases]; np[pi].activities.push(emptyActivity()); setPhases(np)
                          }}>
                            <Plus className="h-3 w-3" /> إضافة نشاط
                          </Button>
                          <div className="flex items-center gap-2">
                            <Label className="text-xs text-muted-foreground">إجمالي ميزانية المرحلة:</Label>
                            <span className="text-xs font-bold text-primary">
                              {phase.activities.reduce((s, a) => s + (Number(a.budget) || 0), 0).toLocaleString()} ر.س
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <Button variant="outline" className="w-full text-xs gap-1 border-dashed" onClick={() => {
                    setPhases(prev => [...prev, { ...emptyPhase(), name: `المرحلة ${prev.length + 1}` }])
                  }}>
                    <Plus className="h-3 w-3" /> إضافة مرحلة جديدة
                  </Button>
                </div>
              )}

              {formTab === "review" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="section-number">1</span>
                    <span className="section-title">الملاحظات</span>
                  </div>
                  <div className="form-container">
                    <div>
                      <Label className="form-field-label">ملاحظات</Label>
                      <Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={4} placeholder="ملاحظات إضافية" />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="section-number gold">2</span>
                    <span className="section-title gold">المرفقات</span>
                  </div>
                  <div className="form-container gold">
                    <div>
                      <Label className="form-field-label flex items-center gap-1.5"><Paperclip className="h-3.5 w-3.5" />إرفاق ملفات</Label>
                      <p className="text-xs text-muted-foreground mb-2">يمكنك إرفاق المستندات والصور المتعلقة بالمشروع (PDF, DOC, صور) - الحد الأقصى 10 ميجابايت لكل ملف</p>
                      <div className="border-2 border-dashed border-border/60 rounded-lg p-6 text-center hover:border-primary/40 transition-colors">
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif"
                          className="hidden"
                          id="project-attachments"
                          onChange={(e) => {
                            const files = Array.from(e.target.files || [])
                            const validFiles = files.filter(f => {
                              if (f.size > 10 * 1024 * 1024) {
                                toast.error(`الملف "${f.name}" يتجاوز الحد الأقصى (10 ميجابايت)`)
                                return false
                              }
                              return true
                            })
                            setAttachments(prev => [...prev, ...validFiles.map(f => ({ name: f.name, size: f.size, type: f.type, file: f }))])
                            e.target.value = ""
                          }}
                        />
                        <label htmlFor="project-attachments" className="cursor-pointer flex flex-col items-center gap-2">
                          <Upload className="h-8 w-8 text-muted-foreground/50" />
                          <span className="text-sm text-muted-foreground">اضغط لاختيار الملفات أو اسحبها هنا</span>
                          <span className="text-xs text-muted-foreground/60">PDF, DOC, XLS, PPT, JPG, PNG</span>
                        </label>
                      </div>
                    </div>

                    {attachments.length > 0 && (
                      <div className="space-y-2 mt-3">
                        <Label className="form-field-label text-xs">الملفات المرفقة ({attachments.length})</Label>
                        {attachments.map((att, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/40 border border-border/30">
                            <div className="flex items-center gap-2 min-w-0">
                              <File className="h-4 w-4 text-primary shrink-0" />
                              <span className="text-xs font-medium truncate">{att.name}</span>
                              <span className="text-[10px] text-muted-foreground shrink-0">({(att.size / 1024).toFixed(0)} KB)</span>
                            </div>
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive shrink-0"
                              onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}>
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="dialog-footer px-5 pb-4">
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} className="btn-brand-submit gap-1.5">
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editingProject ? "حفظ التعديلات" : "إنشاء المشروع"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* ========= Detail Sheet ========= */}
        <Sheet open={!!detailProject} onOpenChange={o => !o && setDetailProject(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detailProject && (
              <>
                <SheetHeader>
                  <SheetTitle className="text-lg font-bold flex items-center gap-2">
                    <Code2 className="h-5 w-5 text-info" />
                    {detailProject.name}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={cn("text-xs", statusConfig[detailProject.status])}>{detailProject.status}</Badge>
                    <Badge className={cn("text-xs", priorityConfig[detailProject.priority])}>{detailProject.priority}</Badge>
                    <Badge variant="outline" className="text-xs">{detailProject.category}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{detailProject.projectNumber}</span>
                  </div>

                  {/* Workflow Stepper */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-muted-foreground">خطوات سير العمل</p>
                    <div className="grid grid-cols-4 gap-1">
                      {workflowStages.map((stage, idx) => {
                        const currentIdx = workflowStageKeys.indexOf((detailProject as any).workflowStage || "request")
                        const isCompleted = idx < currentIdx
                        const isCurrent = idx === currentIdx
                        const stageRoutes: Record<string, string> = {
                          request: "/it/projects",
                          tech_review: "/it/projects/tech-review",
                          approval: "/it/projects/approval",
                          consulting: "/it/projects/consulting",
                          specs: "/it/projects/specs",
                          rfq: "/it/projects/rfq",
                          analyze: "/it/projects/proposal-analysis",
                          award: "/it/projects/award",
                          handover: "/it/projects/handover",
                          followup: "/it/projects/followup",
                          acceptance: "/it/projects/handover",
                          training: "/it/projects/handover",
                        }
                        return (
                          <button key={stage.key} onClick={() => {
                            if (stageRoutes[stage.key]) {
                              setDetailProject(null)
                              navigate(stageRoutes[stage.key])
                            }
                          }}
                            className={cn(
                              "p-1.5 rounded-md text-[9px] leading-tight text-center border transition-all",
                              isCompleted ? "bg-success/15 border-success/30 text-success" :
                              isCurrent ? "bg-info/15 border-info/30 text-info font-bold ring-1 ring-info/20" :
                              "bg-muted/50 border-border/30 text-muted-foreground hover:bg-muted"
                            )}>
                            <div className="font-bold">{idx + 1}</div>
                            <div className="truncate">{stage.label.replace(/[٠-٩]+-\s*/, "")}</div>
                          </button>
                        )
                      })}
                    </div>
                    {/* Workflow Action Button */}
                    {(() => {
                      const currentIdx = workflowStageKeys.indexOf((detailProject as any).workflowStage || "request")
                      const nextStage = workflowStages[currentIdx + 1]
                      const stageRoutes: Record<string, string> = {
                          request: "/it/projects",
                          tech_review: "/it/projects/tech-review",
                          approval: "/it/projects/approval",
                          consulting: "/it/projects/consulting",
                          specs: "/it/projects/specs",
                          rfq: "/it/projects/rfq",
                          analyze: "/it/projects/proposal-analysis",
                          award: "/it/projects/award",
                          handover: "/it/projects/handover",
                          followup: "/it/projects/followup",
                          acceptance: "/it/projects/handover",
                          training: "/it/projects/handover",
                        }
                      if (!nextStage) return null
                      return (
                        <div className="flex items-center gap-2 mt-2">
                          <Button
                            size="sm"
                            className="flex-1 gap-2 bg-info hover:bg-info/90 text-info-foreground"
                            onClick={async () => {
                              await updateMut.mutateAsync({ id: detailProject.id, workflow_stage: nextStage.key })
                              if (stageRoutes[nextStage.key]) {
                                setDetailProject(null)
                                navigate(stageRoutes[nextStage.key])
                              }
                            }}
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            الانتقال إلى: {nextStage.label.replace(/[٠-٩]+-\s*/, "")}
                          </Button>
                          {currentIdx > 0 && (
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1 text-xs"
                              onClick={() => {
                                const prevStage = workflowStages[currentIdx - 1]
                                updateMut.mutateAsync({ id: detailProject.id, workflow_stage: prevStage.key })
                              }}
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                              تراجع
                            </Button>
                          )}
                        </div>
                      )
                    })()}
                  </div>

                  {/* Progress */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">نسبة الإنجاز</span>
                      <span className="text-sm font-bold">{detailProject.progress}%</span>
                    </div>
                    <Progress value={detailProject.progress} className="h-3" />
                    {detailProject.status !== "مكتمل" && (
                      <div className="flex gap-1">
                        {[25, 50, 75, 100].map(v => (
                          <Button key={v} size="sm" variant="outline" className="text-xs flex-1"
                            onClick={() => handleProgressUpdate(detailProject, v)}>{v}%</Button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">مدير المشروع:</span><p className="font-medium">{detailProject.projectManager || "-"}</p></div>
                    <div><span className="text-muted-foreground">الفريق:</span><p className="font-medium">{detailProject.team || "-"}</p></div>
                    <div><span className="text-muted-foreground">تاريخ البدء:</span><p className="font-medium">{detailProject.startDate || "-"}</p></div>
                    <div><span className="text-muted-foreground">تاريخ الانتهاء:</span><p className="font-medium">{detailProject.endDate || "-"}</p></div>
                    <div><span className="text-muted-foreground">الميزانية:</span><p className="font-medium">{detailProject.budget?.toLocaleString()} ر.س</p></div>
                    <div><span className="text-muted-foreground">المصروف:</span><p className="font-medium text-warning">{detailProject.spent?.toLocaleString()} ر.س</p></div>
                  </div>

                  {detailProject.strategicGoal && <div><p className="text-xs font-bold text-muted-foreground mb-1">الهدف الاستراتيجي</p><p className="text-sm">{detailProject.strategicGoal}</p></div>}
                  {detailProject.scope && <div><p className="text-xs font-bold text-muted-foreground mb-1">نطاق العمل</p><p className="text-sm">{detailProject.scope}</p></div>}
                  {detailProject.objectives && <div><p className="text-xs font-bold text-muted-foreground mb-1">الأهداف</p><p className="text-sm">{detailProject.objectives}</p></div>}
                  {detailProject.deliverables && <div><p className="text-xs font-bold text-muted-foreground mb-1">المخرجات</p><p className="text-sm">{detailProject.deliverables}</p></div>}
                  {detailProject.risks && <div><p className="text-xs font-bold text-muted-foreground mb-1">المخاطر</p><p className="text-sm">{detailProject.risks}</p></div>}
                  {detailProject.kpis && <div><p className="text-xs font-bold text-muted-foreground mb-1">مؤشرات الأداء</p><p className="text-sm">{detailProject.kpis}</p></div>}
                  {detailProject.notes && <div><p className="text-xs font-bold text-muted-foreground mb-1">ملاحظات</p><p className="text-sm">{detailProject.notes}</p></div>}

                  {/* Attachments Section */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="section-number"><Paperclip className="h-3.5 w-3.5" /></span>
                        <span className="section-title">المرفقات</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => loadProjectFiles(detailProject.id)} disabled={loadingFiles}>
                          {loadingFiles ? <Loader2 className="h-3 w-3 animate-spin" /> : <Eye className="h-3 w-3" />}
                          تحديث
                        </Button>
                        <label htmlFor="detail-attach-upload" className="cursor-pointer">
                          <Button size="sm" variant="outline" className="h-7 text-xs gap-1 pointer-events-none">
                            <Upload className="h-3 w-3" />إضافة مرفق
                          </Button>
                        </label>
                        <input type="file" id="detail-attach-upload" className="hidden" multiple
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || [])
                            if (files.length === 0) return
                            setUploading(true)
                            for (const f of files) {
                              if (f.size > 10 * 1024 * 1024) { toast.error(`${f.name} أكبر من 10 ميجابايت`); continue }
                              const path = `${detailProject.id}/${Date.now()}_${f.name}`
                              const { error } = await supabase.storage.from("it-project-attachments").upload(path, f)
                              if (error) toast.error(`فشل رفع ${f.name}`)
                            }
                            setUploading(false)
                            toast.success("تم رفع المرفقات بنجاح")
                            loadProjectFiles(detailProject.id)
                            e.target.value = ""
                          }}
                        />
                      </div>
                    </div>
                    {uploading && (
                      <div className="flex items-center justify-center py-4">
                        <Loader2 className="h-5 w-5 animate-spin text-primary ml-2" />
                        <span className="text-sm text-muted-foreground">جارٍ رفع المرفقات...</span>
                      </div>
                    )}
                    {projectFiles.length > 0 ? (
                      <div className="space-y-2">
                        {projectFiles.map((f, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/40 border border-border/30">
                            <div className="flex items-center gap-2 min-w-0">
                              <File className="h-4 w-4 text-primary shrink-0" />
                              <span className="text-sm truncate">{f.name}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" asChild>
                                <a href={f.url} target="_blank" rel="noopener noreferrer"><Eye className="h-3.5 w-3.5" /></a>
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive"
                                onClick={() => deleteProjectFile(detailProject.id, f.name)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : !loadingFiles && (
                      <div className="text-center py-4 text-sm text-muted-foreground">لا توجد مرفقات</div>
                    )}
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="section-number gold"><Lightbulb className="h-3.5 w-3.5" /></span>
                        <span className="section-title gold">اقتراحات الذكاء الاصطناعي</span>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => handleSuggest(detailProject)} disabled={suggestLoading}
                        className="h-7 text-xs gap-1 bg-secondary/10 text-secondary hover:bg-secondary/20 border-secondary/30">
                        {suggestLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                        توليد اقتراحات
                      </Button>
                    </div>
                    {suggestLoading && (
                      <div className="form-container gold flex items-center justify-center py-6">
                        <Loader2 className="h-6 w-6 animate-spin text-secondary" />
                        <span className="text-sm text-muted-foreground mr-2">جارٍ تحليل المشروع...</span>
                      </div>
                    )}
                    {suggestions.length > 0 && (
                      <div className="space-y-2">
                        {suggestions.map((s, i) => (
                          <div key={i} className="form-container gold !p-3 space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-secondary">{suggestCategoryIcon[s.category] || <Lightbulb className="h-4 w-4" />}</span>
                                <span className="text-sm font-bold text-foreground">{s.title}</span>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Badge variant="outline" className="text-[10px]">{s.category}</Badge>
                                <Badge className={cn("text-[10px]", suggestPriorityColor[s.priority])}>{s.priority}</Badge>
                              </div>
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">{s.description}</p>
                            <div className="flex items-center gap-1.5 pt-1">
                              <TrendingUp className="h-3 w-3 text-success" />
                              <span className="text-[11px] text-success font-medium">{s.impact}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Status Actions */}
                  {detailProject.status !== "مكتمل" && (
                    <div className="flex gap-2 pt-2">
                      {detailProject.status === "تخطيط" && <Button size="sm" className="flex-1" onClick={() => handleStatusChange(detailProject, "قيد التنفيذ")}><Rocket className="h-4 w-4 ml-1" />بدء التنفيذ</Button>}
                      {detailProject.status === "قيد التنفيذ" && <>
                        <Button size="sm" variant="outline" className="flex-1" onClick={() => handleStatusChange(detailProject, "متوقف")}><AlertTriangle className="h-4 w-4 ml-1" />إيقاف</Button>
                        <Button size="sm" className="flex-1" onClick={() => handleStatusChange(detailProject, "مكتمل")}><CheckCircle className="h-4 w-4 ml-1" />إكمال</Button>
                      </>}
                      {detailProject.status === "متوقف" && <Button size="sm" className="flex-1" onClick={() => handleStatusChange(detailProject, "قيد التنفيذ")}><Rocket className="h-4 w-4 ml-1" />استئناف</Button>}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => { setDetailProject(null); openEdit(detailProject) }}><Pencil className="h-4 w-4 ml-1" />تعديل</Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handlePrint(detailProject)}><Printer className="h-4 w-4 ml-1" />طباعة الوثيقة</Button>
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={o => !o && setDeleteTarget(null)}
          title="حذف المشروع"
          description={`هل أنت متأكد من حذف المشروع "${deleteTarget?.name}"؟`}
          onConfirm={handleDelete}
          variant="danger"
        />

        {/* AI Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="التحليل الاستراتيجي للمشاريع" result={aiResult} loading={aiLoading} />

        <WorkflowMapButton stages={workflowStages} title="خريطة تدفق وثيقة المشروع" />
      </div>
    </Layout>
  )
}
