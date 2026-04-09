import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  Code2, Plus, Search, Filter, FileText, CheckCircle, Clock,
  AlertTriangle, MessageSquare, ClipboardList, User, Cpu, TestTube, Rocket,
  Loader2, Wand2, Brain, Pencil, Printer, Eye, XCircle, RotateCcw,
  Calendar, Building2, Tag, Lightbulb, Download
} from "lucide-react"
import { useState, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import {
  useITDevRequests, useCreateITDevRequest, useUpdateITDevRequest, useDeleteITDevRequest,
  useITProjectsAI, useCreateITProject, type ITDevRequest
} from "@/hooks/useITProjectsData"
import { supabase } from "@/integrations/supabase/client"

const EMPTY = "__none__"

const workflowStages: WorkflowStage[] = [
  { key: "submit", label: "تقديم الطلب", responsible: "مقدم الطلب", icon: ClipboardList, desc: "تعبئة نموذج طلب التطوير" },
  { key: "review", label: "المراجعة الفنية", responsible: "مدير تقنية المعلومات", icon: User, desc: "تقييم الجدوى الفنية والأولوية" },
  { key: "approve", label: "الاعتماد", responsible: "لجنة المشاريع", icon: CheckCircle, desc: "اعتماد أو رفض الطلب" },
  { key: "develop", label: "التطوير", responsible: "فريق التطوير", icon: Cpu, desc: "بدء أعمال التطوير والبرمجة" },
  { key: "test", label: "الاختبار", responsible: "فريق الجودة", icon: TestTube, desc: "اختبار التغييرات والتحقق" },
  { key: "deploy", label: "النشر والتسليم", responsible: "فريق العمليات", icon: Rocket, desc: "نشر التحديثات في بيئة الإنتاج" },
]

const statusOptions = ["جديد", "قيد المراجعة", "معتمد", "مرفوض", "قيد التطوير", "قيد الاختبار", "مكتمل"]
const priorityOptions = ["حرجة", "عالية", "متوسطة", "منخفضة"]
const typeOptions = ["تطوير جديد", "تعديل نظام", "إصلاح خلل", "تحسين أداء", "تكامل أنظمة"]
const deptOptions = ["تقنية المعلومات", "المالية", "الموارد البشرية", "الإدارة العامة", "التشغيل", "الشؤون الإدارية"]

const statusConfig: Record<string, string> = {
  "جديد": "bg-muted text-muted-foreground",
  "قيد المراجعة": "bg-info/15 text-info",
  "معتمد": "bg-success/15 text-success",
  "مرفوض": "bg-destructive/15 text-destructive",
  "قيد التطوير": "bg-warning/15 text-warning",
  "قيد الاختبار": "bg-accent text-accent-foreground",
  "مكتمل": "bg-success/15 text-success",
}
const priorityConfig: Record<string, string> = {
  "حرجة": "bg-destructive/15 text-destructive",
  "عالية": "bg-warning/15 text-warning",
  "متوسطة": "bg-info/15 text-info",
  "منخفضة": "bg-muted text-muted-foreground",
}

const emptyForm = {
  title: "", description: "", requester: "", department: "تقنية المعلومات",
  priority: "متوسطة", status: "جديد", request_type: "تطوير جديد",
  system_name: "", business_justification: "", expected_benefits: "",
  technical_requirements: "", estimated_hours: "", notes: "",
  assigned_to: "", review_notes: "",
}

export default function ITDevRequests() {
  const { data: requests = [], isLoading } = useITDevRequests()
  const createMut = useCreateITDevRequest()
  const updateMut = useUpdateITDevRequest()
  const deleteMut = useDeleteITDevRequest()
  const createProjectMut = useCreateITProject()
  const aiMut = useITProjectsAI()
  const navigate = useNavigate()

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterPriority, setFilterPriority] = useState("")
  const [filterType, setFilterType] = useState("")
  const [filterDept, setFilterDept] = useState("")

  const [showForm, setShowForm] = useState(false)
  const [editingReq, setEditingReq] = useState<ITDevRequest | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formTab, setFormTab] = useState("basic")

  const [detailReq, setDetailReq] = useState<ITDevRequest | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ITDevRequest | null>(null)

  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiFilling, setAiFilling] = useState(false)

  // AI Suggestions
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)

  const filtered = useMemo(() => requests.filter(r => {
    if (search && !r.title.includes(search) && !r.requestNumber.includes(search) && !r.requester.includes(search)) return false
    if (filterStatus && r.status !== filterStatus) return false
    if (filterPriority && r.priority !== filterPriority) return false
    if (filterType && r.requestType !== filterType) return false
    if (filterDept && r.department !== filterDept) return false
    return true
  }), [requests, search, filterStatus, filterPriority, filterType, filterDept])

  const total = requests.length
  const pending = requests.filter(r => r.status === "قيد المراجعة").length
  const approved = requests.filter(r => r.status === "معتمد" || r.status === "قيد التطوير").length
  const completed = requests.filter(r => r.status === "مكتمل").length

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const resetFilters = () => {
    setSearch(""); setFilterStatus(""); setFilterPriority(""); setFilterType(""); setFilterDept("")
  }
  const hasFilters = search || filterStatus || filterPriority || filterType || filterDept

  const openCreate = () => {
    setEditingReq(null); setForm(emptyForm); setFormTab("basic"); setShowForm(true)
  }
  const openEdit = (r: ITDevRequest) => {
    setEditingReq(r)
    setForm({
      title: r.title, description: r.description || "", requester: r.requester,
      department: r.department || "تقنية المعلومات", priority: r.priority, status: r.status,
      request_type: r.requestType || "تطوير جديد", system_name: r.systemName || "",
      business_justification: r.businessJustification || "", expected_benefits: r.expectedBenefits || "",
      technical_requirements: r.technicalRequirements || "",
      estimated_hours: r.estimatedHours ? String(r.estimatedHours) : "", notes: r.notes || "",
      assigned_to: r.assignedTo || "", review_notes: r.reviewNotes || "",
    })
    setFormTab("basic"); setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.title.trim() || !form.requester.trim()) { toast.error("يرجى إدخال العنوان واسم مقدم الطلب"); return }
    const payload: Record<string, unknown> = {
      title: form.title, description: form.description || null, requester: form.requester,
      department: form.department, priority: form.priority, status: form.status,
      request_type: form.request_type, system_name: form.system_name || null,
      business_justification: form.business_justification || null,
      expected_benefits: form.expected_benefits || null,
      technical_requirements: form.technical_requirements || null,
      estimated_hours: form.estimated_hours ? Number(form.estimated_hours) : null,
      notes: form.notes || null, assigned_to: form.assigned_to || null,
      review_notes: form.review_notes || null,
    }
    if (editingReq) {
      await updateMut.mutateAsync({ id: editingReq.id, ...payload })
    } else {
      await createMut.mutateAsync(payload)
    }
    setShowForm(false)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    await deleteMut.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

  const handleStatusChange = async (r: ITDevRequest, newStatus: string) => {
    await updateMut.mutateAsync({ id: r.id, status: newStatus })
    setDetailReq(prev => prev?.id === r.id ? { ...prev, status: newStatus } : prev)
    toast.success(`تم تحديث الحالة إلى: ${newStatus}`)
  }

  const handleConvertToProject = async (r: ITDevRequest) => {
    try {
      const projNum = `PRJ-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`
      const projectData = await createProjectMut.mutateAsync({
        project_number: projNum,
        name: r.title,
        description: `مشروع مُنشأ من طلب التطوير رقم ${r.requestNumber}\n\n${r.description || ""}\n\nالمبرر التجاري: ${r.businessJustification || "-"}\nالفوائد المتوقعة: ${r.expectedBenefits || "-"}`,
        status: "جديد",
        priority: r.priority === "حرجة" ? "عاجلة" : r.priority,
        category: r.requestType || "تطوير",
        team: "تقنية المعلومات",
        project_manager: r.assignedTo || null,
        objectives: r.expectedBenefits || null,
        scope: r.technicalRequirements || null,
        notes: `مرجع طلب التطوير: ${r.requestNumber}`,
      } as Record<string, unknown>)

      // Link dev request to the new project
      if (projectData?.id) {
        await updateMut.mutateAsync({ id: r.id, linked_project_id: projectData.id } as any)
      }

      toast.success(`تم إنشاء المشروع ${projNum} بنجاح`, {
        description: "تم ربط طلب التطوير بالمشروع الجديد تلقائياً",
      })
      setDetailReq(null)
      navigate("/it/projects")
    } catch {
      toast.error("فشل في تحويل الطلب إلى مشروع")
    }
  }

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const data = await aiMut.mutateAsync({ type: "fill_dev_request" })
      if (data?.fields) {
        setForm(prev => ({ ...prev, ...data.fields }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      }
    } catch { toast.error("فشل الاتصال بالذكاء الاصطناعي") }
    setAiFilling(false)
  }

  const handleAnalyze = async () => {
    setShowAiSheet(true); setAiLoading(true); setAiResult("")
    try {
      const data = await aiMut.mutateAsync({
        type: "analyze_dev_requests",
        prompt: "حلل طلبات التطوير التقني وقدم تقريراً شاملاً يتضمن: توزيع الطلبات حسب الحالة والأولوية، الأنظمة الأكثر طلباً، متوسط ساعات العمل، توصيات لتحسين عملية التطوير",
        context: { requests: requests.map(r => ({ title: r.title, status: r.status, priority: r.priority, department: r.department, requestType: r.requestType, systemName: r.systemName, estimatedHours: r.estimatedHours, assignedTo: r.assignedTo })) },
      })
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { setAiResult("حدث خطأ أثناء التحليل") }
    setAiLoading(false)
  }

  const handleAISuggest = async (r: ITDevRequest) => {
    setShowSuggestions(true); setSuggestionsLoading(true); setSuggestions([])
    try {
      const data = await aiMut.mutateAsync({
        type: "suggest",
        context: { title: r.title, description: r.description, requestType: r.requestType, systemName: r.systemName, priority: r.priority, businessJustification: r.businessJustification, technicalRequirements: r.technicalRequirements },
      })
      setSuggestions(data?.suggestions || [])
    } catch { toast.error("فشل الحصول على الاقتراحات") }
    setSuggestionsLoading(false)
  }

  const handleExport = () => {
    const header = ["رقم الطلب","العنوان","مقدم الطلب","الإدارة","النوع","الأولوية","الحالة","النظام","الساعات المقدرة","المكلف","التاريخ"]
    const rows = filtered.map(r => [r.requestNumber, r.title, r.requester, r.department || "", r.requestType || "", r.priority, r.status, r.systemName || "", r.estimatedHours || "", r.assignedTo || "", new Date(r.createdAt).toLocaleDateString("ar-SA")])
    const csv = "\uFEFF" + [header, ...rows].map(r => r.map(c => `"${c}"`).join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `طلبات_التطوير_${new Date().toISOString().slice(0, 10)}.csv`; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  const handlePrint = (r: ITDevRequest) => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>طلب تطوير - ${r.requestNumber}</title>
    <style>body{font-family:Arial,sans-serif;padding:30px;font-size:11.5px;color:#333}
    h1{font-size:16px;text-align:center;color:#1a5c2e;border-bottom:2px solid #1a5c2e;padding-bottom:8px}
    table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ccc;padding:5px 8px;text-align:right}
    th{background:#e8f5e9;font-weight:bold;color:#1a5c2e}
    .footer{margin-top:25px;font-size:10px;color:#888;text-align:center}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📝 نموذج طلب تطوير</h1>
    <table><tr><th>العنصر</th><th>التفاصيل</th></tr>
    <tr><td>رقم الطلب</td><td>${r.requestNumber}</td></tr>
    <tr><td>العنوان</td><td>${r.title}</td></tr>
    <tr><td>مقدم الطلب</td><td>${r.requester}</td></tr>
    <tr><td>الإدارة</td><td>${r.department || "-"}</td></tr>
    <tr><td>النوع</td><td>${r.requestType || "-"}</td></tr>
    <tr><td>النظام</td><td>${r.systemName || "-"}</td></tr>
    <tr><td>الأولوية</td><td>${r.priority}</td></tr>
    <tr><td>الحالة</td><td>${r.status}</td></tr>
    <tr><td>الوصف</td><td>${r.description || "-"}</td></tr>
    <tr><td>المبرر التجاري</td><td>${r.businessJustification || "-"}</td></tr>
    <tr><td>الفوائد المتوقعة</td><td>${r.expectedBenefits || "-"}</td></tr>
    <tr><td>المتطلبات الفنية</td><td>${r.technicalRequirements || "-"}</td></tr>
    <tr><td>الساعات المقدرة</td><td>${r.estimatedHours || "-"}</td></tr>
    <tr><td>المكلف</td><td>${r.assignedTo || "-"}</td></tr>
    </table>
    <p class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | جمعية أبناء</p>
    </body></html>`)
    w.document.close(); w.print()
  }

  const priorityCategoryForSuggestion: Record<string, string> = {
    "عالية": "bg-warning/15 text-warning border-warning/30",
    "متوسطة": "bg-info/15 text-info border-info/30",
    "منخفضة": "bg-muted text-muted-foreground border-border",
  }

  return (
    <Layout title="طلبات التطوير">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><MessageSquare className="h-6 w-6 text-info" /></div>
            <div><h1 className="text-2xl font-bold text-foreground">طلبات التطوير والتحسين</h1>
              <p className="text-sm text-muted-foreground">إدارة ومتابعة طلبات التطوير التقنية</p>
            </div>
          </div>
          <div className="flex gap-2">
            <WorkflowMapButton stages={workflowStages} title="خريطة تدفق طلبات التطوير" />
            <Button variant="outline" size="sm" onClick={handleExport} disabled={filtered.length === 0}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            <Button variant="outline" size="sm" onClick={handleAnalyze} disabled={requests.length === 0}><Brain className="h-4 w-4 ml-1" />تحليل ذكي</Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />طلب تطوير جديد</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي الطلبات" value={total} icon={FileText} variant="primary" />
          <StatCard title="قيد المراجعة" value={pending} icon={Clock} variant="warning" />
          <StatCard title="معتمدة / قيد التطوير" value={approved} icon={CheckCircle} variant="success" />
          <StatCard title="مكتملة" value={completed} icon={Rocket} variant="info" />
        </div>

        {/* Filters */}
        <Card className="border-border/50">
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالعنوان أو الرقم أو مقدم الطلب..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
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
              <Select value={filterType || EMPTY} onValueChange={v => setFilterType(v === EMPTY ? "" : v)}>
                <SelectTrigger><Tag className="h-4 w-4 ml-1" /><SelectValue placeholder="نوع الطلب" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY}>جميع الأنواع</SelectItem>
                  {typeOptions.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterDept || EMPTY} onValueChange={v => setFilterDept(v === EMPTY ? "" : v)}>
                <SelectTrigger><Building2 className="h-4 w-4 ml-1" /><SelectValue placeholder="الإدارة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={EMPTY}>جميع الإدارات</SelectItem>
                  {deptOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {hasFilters && (
              <div className="flex items-center gap-2 mt-3">
                <span className="text-xs text-muted-foreground">نتائج الفلترة: {filtered.length} من {total}</span>
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={resetFilters}>
                  <RotateCcw className="h-3 w-3" />إعادة تعيين
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="border-border/50">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center"><MessageSquare className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد طلبات تطوير</p></div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">رقم الطلب</TableHead>
                    <TableHead className="text-right">العنوان</TableHead>
                    <TableHead className="text-right">مقدم الطلب</TableHead>
                    <TableHead className="text-right">الإدارة</TableHead>
                    <TableHead className="text-right">النوع</TableHead>
                    <TableHead className="text-center">الأولوية</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-center w-[50px]">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(r => (
                    <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetailReq(r)}>
                      <TableCell className="font-mono text-xs">{r.requestNumber}</TableCell>
                      <TableCell className="font-medium text-sm max-w-[200px] truncate">{r.title}</TableCell>
                      <TableCell className="text-sm">{r.requester}</TableCell>
                      <TableCell className="text-sm">{r.department || "-"}</TableCell>
                      <TableCell><Badge variant="outline" className="text-xs">{r.requestType}</Badge></TableCell>
                      <TableCell className="text-center"><Badge className={cn("text-xs", priorityConfig[r.priority])}>{r.priority}</Badge></TableCell>
                      <TableCell><Badge className={cn("text-xs", statusConfig[r.status] || statusConfig["جديد"])}>{r.status}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(r.createdAt).toLocaleDateString("ar-SA")}</TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu
                          onView={() => setDetailReq(r)}
                          onEdit={() => openEdit(r)}
                          onDelete={() => setDeleteTarget(r)}
                          onPrint={() => handlePrint(r)}
                          hide={["attachments"]}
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
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0" dir="rtl">
            <div className="dialog-header-brand px-6 py-3 flex items-center justify-between">
              <DialogHeader>
                <DialogTitle className="text-white text-lg font-bold flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  {editingReq ? "تعديل طلب التطوير" : "طلب تطوير جديد"}
                </DialogTitle>
              </DialogHeader>
              <Button type="button" size="sm" onClick={handleAIFill} disabled={aiFilling}
                className="h-8 gap-1.5 rounded-lg text-xs font-bold"
                style={{ background: 'hsl(0 0% 100% / 0.2)', color: 'white', border: '1px solid hsl(0 0% 100% / 0.3)' }}>
                {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                تعبئة ذكية
              </Button>
            </div>

            <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 flex flex-col min-h-0">
              <div className="px-6 pt-3 shrink-0">
                <FormTabs
                  tabs={[
                    { id: "basic", label: "البيانات الأساسية", icon: FileText },
                    { id: "details", label: "التفاصيل الفنية", icon: Cpu },
                    { id: "notes", label: "الملاحظات", icon: MessageSquare },
                  ] as FormTabItem[]}
                  activeTab={formTab}
                  onTabChange={setFormTab}
                />
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0">
                <TabsContent value="basic" className="mt-0 space-y-4" dir="rtl">
                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <h3 className="section-title flex items-center gap-2"><span className="section-number">1</span>البيانات الأساسية</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2 grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">عنوان الطلب <span className="text-destructive">*</span></Label>
                        <Input value={form.title} onChange={e => setField("title", e.target.value)} placeholder="عنوان طلب التطوير" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">مقدم الطلب <span className="text-destructive">*</span></Label>
                        <Input value={form.requester} onChange={e => setField("requester", e.target.value)} placeholder="اسم مقدم الطلب" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الإدارة</Label>
                        <Select value={form.department} onValueChange={v => setField("department", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{deptOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">نوع الطلب</Label>
                        <Select value={form.request_type} onValueChange={v => setField("request_type", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{typeOptions.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الأولوية</Label>
                        <Select value={form.priority} onValueChange={v => setField("priority", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{priorityOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">النظام المعني</Label>
                        <Input value={form.system_name} onChange={e => setField("system_name", e.target.value)} placeholder="اسم النظام" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الساعات المقدرة</Label>
                        <Input type="number" value={form.estimated_hours} onChange={e => setField("estimated_hours", e.target.value)} placeholder="0" />
                      </div>
                    </div>
                  </div>
                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <h3 className="section-title flex items-center gap-2"><span className="section-number">2</span>الوصف</h3>
                    <div className="grid gap-1.5">
                      <Label className="text-sm font-semibold text-foreground">الوصف</Label>
                      <Textarea value={form.description} onChange={e => setField("description", e.target.value)} rows={3} placeholder="وصف تفصيلي للطلب" />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="details" className="mt-0 space-y-4" dir="rtl">
                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <h3 className="section-title flex items-center gap-2"><span className="section-number">3</span>التفاصيل الفنية</h3>
                    <div className="grid gap-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-1.5">
                          <Label className="text-sm font-semibold text-foreground">المبرر التجاري</Label>
                          <Textarea value={form.business_justification} onChange={e => setField("business_justification", e.target.value)} rows={2} placeholder="سبب الحاجة لهذا التطوير" />
                        </div>
                        <div className="grid gap-1.5">
                          <Label className="text-sm font-semibold text-foreground">الفوائد المتوقعة</Label>
                          <Textarea value={form.expected_benefits} onChange={e => setField("expected_benefits", e.target.value)} rows={2} placeholder="الفوائد المرجوة من التطوير" />
                        </div>
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المتطلبات الفنية</Label>
                        <Textarea value={form.technical_requirements} onChange={e => setField("technical_requirements", e.target.value)} rows={2} placeholder="المتطلبات الفنية والتقنية" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المكلف بالتنفيذ</Label>
                        <Input value={form.assigned_to} onChange={e => setField("assigned_to", e.target.value)} placeholder="اسم المطور أو الفريق المكلف" />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="notes" className="mt-0 space-y-4" dir="rtl">
                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <h3 className="section-title flex items-center gap-2"><span className="section-number">4</span>الحالة والملاحظات</h3>
                    <div className="grid gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">ملاحظات عامة</Label>
                        <Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={3} placeholder="ملاحظات إضافية" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">ملاحظات المراجعة</Label>
                        <Textarea value={form.review_notes} onChange={e => setField("review_notes", e.target.value)} rows={3} placeholder="ملاحظات فريق المراجعة الفنية" />
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>

            <div className="px-6 py-3 border-t border-border/50 flex justify-end gap-2 shrink-0 bg-background">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 ml-1 animate-spin" />}
                {editingReq ? "حفظ التعديلات" : "إنشاء الطلب"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* ========= Detail Sheet ========= */}
        <Sheet open={!!detailReq} onOpenChange={o => !o && setDetailReq(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detailReq && (
              <>
                <SheetHeader>
                  <SheetTitle className="text-lg font-bold flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-info" />{detailReq.title}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={cn("text-xs", statusConfig[detailReq.status])}>{detailReq.status}</Badge>
                    <Badge className={cn("text-xs", priorityConfig[detailReq.priority])}>{detailReq.priority}</Badge>
                    <Badge variant="outline" className="text-xs">{detailReq.requestType}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{detailReq.requestNumber}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">مقدم الطلب:</span><p className="font-medium">{detailReq.requester}</p></div>
                    <div><span className="text-muted-foreground">الإدارة:</span><p className="font-medium">{detailReq.department || "-"}</p></div>
                    <div><span className="text-muted-foreground">النظام:</span><p className="font-medium">{detailReq.systemName || "-"}</p></div>
                    <div><span className="text-muted-foreground">الساعات المقدرة:</span><p className="font-medium">{detailReq.estimatedHours || "-"}</p></div>
                    <div><span className="text-muted-foreground">المكلف:</span><p className="font-medium">{detailReq.assignedTo || "-"}</p></div>
                    <div><span className="text-muted-foreground">التاريخ:</span><p className="font-medium">{new Date(detailReq.createdAt).toLocaleDateString("ar-SA")}</p></div>
                  </div>

                  {detailReq.description && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">الوصف</p><p className="text-sm">{detailReq.description}</p></div>}
                  {detailReq.businessJustification && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">المبرر التجاري</p><p className="text-sm">{detailReq.businessJustification}</p></div>}
                  {detailReq.expectedBenefits && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">الفوائد المتوقعة</p><p className="text-sm">{detailReq.expectedBenefits}</p></div>}
                  {detailReq.technicalRequirements && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">المتطلبات الفنية</p><p className="text-sm">{detailReq.technicalRequirements}</p></div>}
                  {detailReq.reviewNotes && <div className="bg-info/5 border border-info/20 rounded-lg p-3"><p className="text-xs font-bold text-info mb-1">ملاحظات المراجعة</p><p className="text-sm">{detailReq.reviewNotes}</p></div>}

                  {/* Workflow Status Actions */}
                  <div className="border border-border/50 rounded-lg p-4 space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-2"><ClipboardList className="h-4 w-4 text-primary" />إجراءات سير العمل</h4>
                    <div className="flex gap-2 flex-wrap">
                      {detailReq.status === "جديد" && (
                        <Button size="sm" onClick={() => handleStatusChange(detailReq, "قيد المراجعة")}>
                          <Eye className="h-4 w-4 ml-1" />إحالة للمراجعة الفنية
                        </Button>
                      )}
                      {detailReq.status === "قيد المراجعة" && <>
                        <Button size="sm" className="bg-success hover:bg-success/90" onClick={() => handleStatusChange(detailReq, "معتمد")}>
                          <CheckCircle className="h-4 w-4 ml-1" />اعتماد الطلب
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleStatusChange(detailReq, "مرفوض")}>
                          <XCircle className="h-4 w-4 ml-1" />رفض الطلب
                        </Button>
                      </>}
                      {detailReq.status === "معتمد" && (
                        <Button size="sm" onClick={() => handleStatusChange(detailReq, "قيد التطوير")}>
                          <Cpu className="h-4 w-4 ml-1" />بدء التطوير
                        </Button>
                      )}
                      {detailReq.status === "قيد التطوير" && (
                        <Button size="sm" onClick={() => handleStatusChange(detailReq, "قيد الاختبار")}>
                          <TestTube className="h-4 w-4 ml-1" />إحالة للاختبار
                        </Button>
                      )}
                      {detailReq.status === "قيد الاختبار" && <>
                        <Button size="sm" className="bg-success hover:bg-success/90" onClick={() => handleStatusChange(detailReq, "مكتمل")}>
                          <Rocket className="h-4 w-4 ml-1" />نشر وتسليم
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(detailReq, "قيد التطوير")}>
                          <RotateCcw className="h-4 w-4 ml-1" />إعادة للتطوير
                        </Button>
                      </>}
                      {detailReq.status === "مرفوض" && (
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(detailReq, "جديد")}>
                          <RotateCcw className="h-4 w-4 ml-1" />إعادة فتح الطلب
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Convert to Project */}
                  {["معتمد", "قيد التطوير", "مكتمل"].includes(detailReq.status) && !detailReq.linkedProjectId && (
                    <div className="border border-info/30 bg-info/5 rounded-lg p-4 space-y-2">
                      <h4 className="text-sm font-bold flex items-center gap-2 text-info"><Rocket className="h-4 w-4" />تحويل إلى مشروع تقني</h4>
                      <p className="text-xs text-muted-foreground">يمكنك تحويل هذا الطلب إلى مشروع تقني مستقل مع نسخ البيانات تلقائياً</p>
                      <Button size="sm" className="gap-1.5 bg-info hover:bg-info/90 text-white" onClick={() => handleConvertToProject(detailReq)} disabled={createProjectMut.isPending}>
                        {createProjectMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                        تحويل إلى مشروع
                      </Button>
                    </div>
                  )}
                  {detailReq.linkedProjectId && (
                    <div className="border border-success/30 bg-success/5 rounded-lg p-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-success" />
                        <span className="text-sm font-medium text-success">مرتبط بمشروع تقني</span>
                      </div>
                      <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={() => navigate("/it/projects")}>
                        <Eye className="h-3.5 w-3.5" />عرض المشروع
                      </Button>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => { setDetailReq(null); openEdit(detailReq) }}><Pencil className="h-4 w-4 ml-1" />تعديل</Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handlePrint(detailReq)}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handleAISuggest(detailReq)}>
                      <Lightbulb className="h-4 w-4 ml-1" />اقتراحات AI
                    </Button>
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* ========= AI Suggestions Sheet ========= */}
        <Sheet open={showSuggestions} onOpenChange={setShowSuggestions}>
          <SheetContent side="left" className="w-full sm:max-w-lg overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="text-lg font-bold flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-warning" />اقتراحات الذكاء الاصطناعي
              </SheetTitle>
            </SheetHeader>
            <div className="mt-4 space-y-3">
              {suggestionsLoading ? (
                <div className="p-8 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /><p className="text-sm text-muted-foreground mt-2">جاري تحليل الطلب...</p></div>
              ) : suggestions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">لا توجد اقتراحات حالياً</p>
              ) : suggestions.map((s, i) => (
                <div key={i} className={cn("rounded-lg border p-4 space-y-2", priorityCategoryForSuggestion[s.priority] || "border-border")}>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold">{s.title}</h4>
                    <div className="flex gap-1.5 shrink-0">
                      <Badge variant="outline" className="text-[10px]">{s.category}</Badge>
                      <Badge className={cn("text-[10px]", priorityConfig[s.priority])}>{s.priority}</Badge>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">{s.description}</p>
                  {s.impact && <p className="text-xs"><span className="font-bold text-foreground">الأثر: </span>{s.impact}</p>}
                </div>
              ))}
            </div>
          </SheetContent>
        </Sheet>

        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف الطلب" description={`هل أنت متأكد من حذف "${deleteTarget?.title}"؟`} onConfirm={handleDelete} variant="danger" />
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="التحليل الذكي لطلبات التطوير" result={aiResult} loading={aiLoading} />
      </div>
    </Layout>
  )
}
