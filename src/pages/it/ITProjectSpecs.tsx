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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  FileText, Plus, Search, Filter, Loader2, Wand2, Printer, Pencil,
  CheckCircle, Clock, Settings, Shield, Cpu, Eye, Brain, XCircle,
  Paperclip, ListChecks, Zap
} from "lucide-react"
import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useITProjects, useITProjectsAI } from "@/hooks/useITProjectsData"

const EMPTY = "__none__"

interface Spec {
  id: string; specNumber: string; projectId: string | null; title: string; description: string | null
  functionalRequirements: string | null; technicalRequirements: string | null
  securityRequirements: string | null; integrationRequirements: string | null
  performanceCriteria: string | null; preparedBy: string | null; reviewedBy: string | null
  preparationDate: string | null; status: string; notes: string | null; createdAt: string
}

const mapRow = (r: any): Spec => ({
  id: r.id, specNumber: r.spec_number, projectId: r.project_id, title: r.title,
  description: r.description, functionalRequirements: r.functional_requirements,
  technicalRequirements: r.technical_requirements, securityRequirements: r.security_requirements,
  integrationRequirements: r.integration_requirements, performanceCriteria: r.performance_criteria,
  preparedBy: r.prepared_by, reviewedBy: r.reviewed_by, preparationDate: r.preparation_date,
  status: r.status, notes: r.notes, createdAt: r.created_at,
})

const statusOptions = ["مسودة", "قيد المراجعة", "معتمد", "مرفوض"]
const statusConfig: Record<string, string> = {
  "مسودة": "bg-muted text-muted-foreground", "قيد المراجعة": "bg-warning/15 text-warning",
  "معتمد": "bg-success/15 text-success", "مرفوض": "bg-destructive/15 text-destructive",
}

const emptyForm = {
  project_id: "", title: "", description: "", functional_requirements: "", technical_requirements: "",
  security_requirements: "", integration_requirements: "", performance_criteria: "",
  prepared_by: "", reviewed_by: "", preparation_date: new Date().toISOString().split("T")[0],
  status: "مسودة", notes: "", attachments: "[]",
}

export default function ITProjectSpecs() {
  const { data: projects = [] } = useITProjects()
  const aiMut = useITProjectsAI()
  const qc = useQueryClient()

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["it-project-specs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_specs").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(mapRow)
    },
  })

  const createMut = useMutation({
    mutationFn: async (p: Record<string, unknown>) => { const { error } = await supabase.from("it_project_specs").insert(p as any); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-specs"] }); toast.success("تم إنشاء المواصفات") },
    onError: () => toast.error("فشل الإنشاء"),
  })
  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => { const { error } = await supabase.from("it_project_specs").update({ ...p, updated_at: new Date().toISOString() }).eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-specs"] }); toast.success("تم التحديث") },
    onError: () => toast.error("فشل التحديث"),
  })
  const deleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("it_project_specs").delete().eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-specs"] }); toast.success("تم الحذف") },
    onError: () => toast.error("فشل الحذف"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterProject, setFilterProject] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Spec | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formTab, setFormTab] = useState("basic")
  const [detail, setDetail] = useState<Spec | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Spec | null>(null)
  const [aiFilling, setAiFilling] = useState(false)
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)

  const filtered = useMemo(() => items.filter(i => {
    if (search && !i.title.includes(search) && !i.specNumber.includes(search) && !(i.preparedBy || "").includes(search)) return false
    if (filterStatus && i.status !== filterStatus) return false
    if (filterProject && i.projectId !== filterProject) return false
    return true
  }), [items, search, filterStatus, filterProject])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))
  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormTab("basic"); setShowForm(true) }
  const openEdit = (s: Spec) => {
    setEditing(s); setForm({
      project_id: s.projectId || "", title: s.title, description: s.description || "",
      functional_requirements: s.functionalRequirements || "", technical_requirements: s.technicalRequirements || "",
      security_requirements: s.securityRequirements || "", integration_requirements: s.integrationRequirements || "",
      performance_criteria: s.performanceCriteria || "", prepared_by: s.preparedBy || "",
      reviewed_by: s.reviewedBy || "", preparation_date: s.preparationDate || "",
      status: s.status, notes: s.notes || "", attachments: "[]",
    }); setFormTab("basic"); setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error("يرجى إدخال عنوان المواصفات"); return }
    const payload: Record<string, unknown> = {
      project_id: form.project_id || null, title: form.title, description: form.description || null,
      functional_requirements: form.functional_requirements || null, technical_requirements: form.technical_requirements || null,
      security_requirements: form.security_requirements || null, integration_requirements: form.integration_requirements || null,
      performance_criteria: form.performance_criteria || null, prepared_by: form.prepared_by || null,
      reviewed_by: form.reviewed_by || null, preparation_date: form.preparation_date || null,
      status: form.status, notes: form.notes || null,
    }
    if (editing) await updateMut.mutateAsync({ id: editing.id, ...payload })
    else await createMut.mutateAsync(payload)
    setShowForm(false)
  }

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const data = await aiMut.mutateAsync({ type: "fill_specs" })
      if (data?.fields) {
        setForm(prev => ({ ...prev, ...data.fields }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      } else {
        toast.info("لم يتم الحصول على بيانات")
      }
    } catch { toast.error("فشل الاتصال بالذكاء الاصطناعي") }
    setAiFilling(false)
  }

  const handleAnalyze = async () => {
    if (items.length === 0) { toast.info("لا توجد بيانات للتحليل"); return }
    setShowAiSheet(true); setAiLoading(true); setAiResult("")
    try {
      const summary = items.map(s => ({
        title: s.title, status: s.status, preparedBy: s.preparedBy,
        hasFunctional: !!s.functionalRequirements, hasTechnical: !!s.technicalRequirements,
        hasSecurity: !!s.securityRequirements, hasIntegration: !!s.integrationRequirements,
        hasPerformance: !!s.performanceCriteria,
      }))
      const data = await aiMut.mutateAsync({
        type: "analyze",
        prompt: `حلل بيانات المواصفات الفنية التالية وقدم رؤى عن مدى اكتمال المواصفات، جودة التوثيق، الفجوات في المتطلبات، وتوصيات لتحسين عمليات إعداد المواصفات: ${JSON.stringify(summary)}`,
      })
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { toast.error("فشل التحليل الذكي") }
    setAiLoading(false)
  }

  const handleStatusChange = async (s: Spec, newStatus: string) => {
    await updateMut.mutateAsync({ id: s.id, status: newStatus })
    if (detail?.id === s.id) setDetail({ ...s, status: newStatus })
  }

  const handlePrint = (s: Spec) => {
    const project = projects.find(p => p.id === s.projectId)
    const w = window.open("", "_blank"); if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>مواصفات - ${s.specNumber}</title>
    <style>body{font-family:Arial;padding:30px;font-size:11.5px;color:#333}h1{font-size:16px;text-align:center;color:#1a5c2e;border-bottom:2px solid #1a5c2e;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ccc;padding:6px 10px;text-align:right}th{background:#e8f5e9;font-weight:bold;color:#1a5c2e}.footer{margin-top:25px;font-size:10px;color:#888;text-align:center}.section{margin-top:16px;padding:10px;background:#f9f9f9;border-radius:6px;border:1px solid #eee}.section h3{font-size:13px;color:#1a5c2e;margin:0 0 6px}</style></head><body>
    <h1>📋 وثيقة المواصفات الفنية</h1>
    <table><tr><th>العنصر</th><th>التفاصيل</th></tr>
    <tr><td>رقم المواصفات</td><td>${s.specNumber}</td></tr><tr><td>العنوان</td><td>${s.title}</td></tr>
    <tr><td>الوصف</td><td>${s.description || "-"}</td></tr>
    <tr><td>المعد</td><td>${s.preparedBy || "-"}</td></tr><tr><td>المراجع</td><td>${s.reviewedBy || "-"}</td></tr>
    <tr><td>التاريخ</td><td>${s.preparationDate || "-"}</td></tr><tr><td>الحالة</td><td>${s.status}</td></tr>
    ${project ? `<tr><td>المشروع المرتبط</td><td>${project.name}</td></tr>` : ""}
    </table>
    ${s.functionalRequirements ? `<div class="section"><h3>المتطلبات الوظيفية</h3><p>${s.functionalRequirements}</p></div>` : ""}
    ${s.technicalRequirements ? `<div class="section"><h3>المتطلبات التقنية</h3><p>${s.technicalRequirements}</p></div>` : ""}
    ${s.securityRequirements ? `<div class="section"><h3>متطلبات الأمان</h3><p>${s.securityRequirements}</p></div>` : ""}
    ${s.integrationRequirements ? `<div class="section"><h3>متطلبات التكامل</h3><p>${s.integrationRequirements}</p></div>` : ""}
    ${s.performanceCriteria ? `<div class="section"><h3>معايير الأداء</h3><p>${s.performanceCriteria}</p></div>` : ""}
    ${s.notes ? `<div class="section"><h3>ملاحظات</h3><p>${s.notes}</p></div>` : ""}
    <p class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | جمعية أبناء</p></body></html>`)
    w.document.close(); w.print()
  }

  const total = items.length
  const draft = items.filter(i => i.status === "مسودة").length
  const inReview = items.filter(i => i.status === "قيد المراجعة").length
  const approved = items.filter(i => i.status === "معتمد").length

  return (
    <Layout title="إعداد المواصفات الفنية">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><FileText className="h-6 w-6 text-info" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">إعداد المواصفات الفنية</h1>
              <p className="text-sm text-muted-foreground">توثيق المواصفات والمتطلبات الفنية للمشاريع</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleAnalyze} disabled={items.length === 0}>
              <Brain className="h-4 w-4 ml-1" />تحليل ذكي
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />مواصفات جديدة</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي المواصفات" value={total} icon={FileText} variant="primary" />
          <StatCard title="مسودة" value={draft} icon={Clock} variant="warning" />
          <StatCard title="قيد المراجعة" value={inReview} icon={ListChecks} variant="info" />
          <StatCard title="معتمدة" value={approved} icon={CheckCircle} variant="success" />
        </div>

        {/* Filters */}
        <Card className="border-border/50"><CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالعنوان أو الرقم أو المعد..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={filterStatus || EMPTY} onValueChange={v => setFilterStatus(v === EMPTY ? "" : v)}>
              <SelectTrigger><Filter className="h-4 w-4 ml-1" /><SelectValue placeholder="جميع الحالات" /></SelectTrigger>
              <SelectContent><SelectItem value={EMPTY}>جميع الحالات</SelectItem>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={filterProject || EMPTY} onValueChange={v => setFilterProject(v === EMPTY ? "" : v)}>
              <SelectTrigger><Cpu className="h-4 w-4 ml-1" /><SelectValue placeholder="جميع المشاريع" /></SelectTrigger>
              <SelectContent><SelectItem value={EMPTY}>جميع المشاريع</SelectItem>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </CardContent></Card>

        {/* Table */}
        <Card className="border-border/50"><CardContent className="p-0">
          {isLoading ? <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
          : filtered.length === 0 ? <div className="p-12 text-center"><FileText className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد مواصفات</p></div>
          : <Table><TableHeader><TableRow>
              <TableHead className="text-right">الرقم</TableHead>
              <TableHead className="text-right">العنوان</TableHead>
              <TableHead className="text-right">المشروع</TableHead>
              <TableHead className="text-right">المعد</TableHead>
              <TableHead className="text-right">التاريخ</TableHead>
              <TableHead className="text-center">الاكتمال</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-center w-[50px]">إجراءات</TableHead>
            </TableRow></TableHeader>
            <TableBody>{filtered.map(s => {
              const project = projects.find(p => p.id === s.projectId)
              const reqCount = [s.functionalRequirements, s.technicalRequirements, s.securityRequirements, s.integrationRequirements, s.performanceCriteria].filter(Boolean).length
              return (
                <TableRow key={s.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetail(s)}>
                  <TableCell className="font-mono text-xs">{s.specNumber}</TableCell>
                  <TableCell className="font-medium text-sm">{s.title}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{project?.name || "-"}</TableCell>
                  <TableCell className="text-sm">{s.preparedBy || "-"}</TableCell>
                  <TableCell className="text-xs">{s.preparationDate || "-"}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="outline" className="text-xs">{reqCount}/5</Badge>
                  </TableCell>
                  <TableCell><Badge className={cn("text-xs", statusConfig[s.status])}>{s.status}</Badge></TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <RowActionsMenu
                      onView={() => setDetail(s)}
                      onEdit={() => openEdit(s)}
                      onDelete={() => setDeleteTarget(s)}
                      onPrint={() => handlePrint(s)}
                      hide={["attachments"]}
                      extraActions={s.status === "مسودة" ? [
                        { label: "إرسال للمراجعة", icon: <ListChecks className="h-4 w-4" />, onClick: () => handleStatusChange(s, "قيد المراجعة") },
                      ] : s.status === "قيد المراجعة" ? [
                        { label: "اعتماد", icon: <CheckCircle className="h-4 w-4" />, onClick: () => handleStatusChange(s, "معتمد") },
                        { label: "رفض", icon: <XCircle className="h-4 w-4" />, onClick: () => handleStatusChange(s, "مرفوض") },
                      ] : s.status === "مرفوض" ? [
                        { label: "إعادة فتح كمسودة", icon: <Clock className="h-4 w-4" />, onClick: () => handleStatusChange(s, "مسودة") },
                      ] : []}
                    />
                  </TableCell>
                </TableRow>
              )
            })}</TableBody></Table>}
        </CardContent></Card>

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0" dir="rtl">
            <div className="dialog-header-brand px-6 py-3 flex items-center justify-between shrink-0">
              <DialogHeader>
                <DialogTitle className="text-foreground text-xl font-extrabold flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />{editing ? "تعديل المواصفات" : "إعداد مواصفات فنية جديدة"}
                </DialogTitle>
              </DialogHeader>
              <Button
                type="button" size="sm" variant="outline" onClick={handleAIFill} disabled={aiFilling}
                className="h-8 gap-1.5 rounded-lg border-border/60 bg-background/85 text-foreground hover:bg-background text-xs font-bold shadow-sm"
              >
                {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5 text-primary" />}تعبئة ذكية
              </Button>
            </div>

            <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 flex flex-col min-h-0">
              <div className="px-6 pt-3 shrink-0">
                <FormTabs
                  tabs={[
                    { id: "basic", label: "البيانات الأساسية", icon: FileText },
                    { id: "requirements", label: "المتطلبات", icon: ListChecks },
                    { id: "notes", label: "الملاحظات", icon: FileText },
                    { id: "attachments", label: "المرفقات", icon: Paperclip },
                  ] as FormTabItem[]}
                  activeTab={formTab}
                  onTabChange={setFormTab}
                />
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0" dir="rtl">
                <TabsContent value="basic" className="mt-0 space-y-4">
                  <h3 className="section-title" style={{ color: 'hsl(var(--foreground))' }}><span className="section-number">1</span>البيانات الأساسية</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>عنوان المواصفات <span className="text-destructive">*</span></Label><Input value={form.title} onChange={e => setField("title", e.target.value)} placeholder="عنوان وثيقة المواصفات الفنية" className="text-right" /></div>
                    <div className="col-span-2 space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>الوصف</Label><Textarea value={form.description} onChange={e => setField("description", e.target.value)} rows={2} placeholder="وصف موجز للمواصفات" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>المشروع المرتبط</Label>
                      <Select value={form.project_id || EMPTY} onValueChange={v => setField("project_id", v === EMPTY ? "" : v)}>
                        <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                        <SelectContent><SelectItem value={EMPTY}>بدون مشروع</SelectItem>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>تاريخ الإعداد</Label><Input type="date" value={form.preparation_date} onChange={e => setField("preparation_date", e.target.value)} /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>المعد</Label><Input value={form.prepared_by} onChange={e => setField("prepared_by", e.target.value)} placeholder="اسم المعد" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>المراجع</Label><Input value={form.reviewed_by} onChange={e => setField("reviewed_by", e.target.value)} placeholder="اسم المراجع" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>الحالة</Label>
                      <Select value={form.status} onValueChange={v => setField("status", v)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="requirements" className="mt-0 space-y-4">
                  <h3 className="section-title" style={{ color: 'hsl(var(--foreground))' }}><span className="section-number">2</span>المتطلبات الفنية</h3>
                  <div className="space-y-4">
                    <div className="space-y-1.5 text-right"><Label className="font-semibold flex items-center gap-1.5" style={{ color: 'hsl(var(--foreground))' }}><Settings className="h-3.5 w-3.5 text-primary" />المتطلبات الوظيفية</Label><Textarea value={form.functional_requirements} onChange={e => setField("functional_requirements", e.target.value)} rows={3} placeholder="الوظائف المطلوب توفرها في النظام" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold flex items-center gap-1.5" style={{ color: 'hsl(var(--foreground))' }}><Cpu className="h-3.5 w-3.5 text-info" />المتطلبات التقنية</Label><Textarea value={form.technical_requirements} onChange={e => setField("technical_requirements", e.target.value)} rows={3} placeholder="البنية التقنية والمعمارية المطلوبة" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold flex items-center gap-1.5" style={{ color: 'hsl(var(--foreground))' }}><Shield className="h-3.5 w-3.5 text-destructive" />متطلبات الأمان</Label><Textarea value={form.security_requirements} onChange={e => setField("security_requirements", e.target.value)} rows={2} placeholder="متطلبات حماية البيانات والأمان السيبراني" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold flex items-center gap-1.5" style={{ color: 'hsl(var(--foreground))' }}><Zap className="h-3.5 w-3.5 text-warning" />متطلبات التكامل</Label><Textarea value={form.integration_requirements} onChange={e => setField("integration_requirements", e.target.value)} rows={2} placeholder="التكامل مع الأنظمة الأخرى" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold flex items-center gap-1.5" style={{ color: 'hsl(var(--foreground))' }}><ListChecks className="h-3.5 w-3.5 text-success" />معايير الأداء</Label><Textarea value={form.performance_criteria} onChange={e => setField("performance_criteria", e.target.value)} rows={2} placeholder="معايير قياس الأداء المتوقع" className="text-right" /></div>
                  </div>
                </TabsContent>

                <TabsContent value="notes" className="mt-0 space-y-4">
                  <h3 className="section-title" style={{ color: 'hsl(var(--foreground))' }}><span className="section-number">3</span>الملاحظات</h3>
                  <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>ملاحظات إضافية</Label><Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={5} placeholder="أي ملاحظات أو تعليمات إضافية..." className="text-right" /></div>
                </TabsContent>

                <TabsContent value="attachments" className="mt-0 space-y-4">
                  <h3 className="section-title" style={{ color: 'hsl(var(--foreground))' }}><span className="section-number">4</span>المرفقات والمستندات</h3>
                  <AttachmentManager
                    recordId={editing?.id || `new-spec-${Date.now()}`}
                    attachments={(() => { try { return JSON.parse(form.attachments) } catch { return [] } })()}
                    onAttachmentsChange={(atts) => setField("attachments", JSON.stringify(atts))}
                  />
                </TabsContent>
              </div>
            </Tabs>

            <div className="px-6 py-3 border-t border-border/50 flex justify-end gap-2 shrink-0 bg-background">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 ml-1 animate-spin" />}
                {editing ? "حفظ التعديلات" : "إنشاء المواصفات"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detail} onOpenChange={o => !o && setDetail(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detail && (() => {
              const project = projects.find(p => p.id === detail.projectId)
              const reqSections = [
                { label: "المتطلبات الوظيفية", value: detail.functionalRequirements, icon: <Settings className="h-3 w-3 text-primary" /> },
                { label: "المتطلبات التقنية", value: detail.technicalRequirements, icon: <Cpu className="h-3 w-3 text-info" /> },
                { label: "متطلبات الأمان", value: detail.securityRequirements, icon: <Shield className="h-3 w-3 text-destructive" /> },
                { label: "متطلبات التكامل", value: detail.integrationRequirements, icon: <Zap className="h-3 w-3 text-warning" /> },
                { label: "معايير الأداء", value: detail.performanceCriteria, icon: <ListChecks className="h-3 w-3 text-success" /> },
              ]
              return <>
                <SheetHeader>
                  <SheetTitle className="text-lg font-bold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-info" />{detail.title}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={cn("text-xs", statusConfig[detail.status])}>{detail.status}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{detail.specNumber}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">المعد:</span><p className="font-medium">{detail.preparedBy || "-"}</p></div>
                    <div><span className="text-muted-foreground">المراجع:</span><p className="font-medium">{detail.reviewedBy || "-"}</p></div>
                    <div><span className="text-muted-foreground">تاريخ الإعداد:</span><p className="font-medium">{detail.preparationDate || "-"}</p></div>
                    {project && <div><span className="text-muted-foreground">المشروع:</span><p className="font-medium text-info">{project.name}</p></div>}
                  </div>

                  {detail.description && (
                    <div className="bg-muted/30 rounded-lg p-3 border border-border/30">
                      <p className="text-xs font-bold text-muted-foreground mb-1">الوصف</p>
                      <p className="text-sm leading-relaxed">{detail.description}</p>
                    </div>
                  )}

                  {reqSections.map((sec, idx) => sec.value && (
                    <div key={idx} className="bg-muted/30 rounded-lg p-3 border border-border/30">
                      <p className="text-xs font-bold text-muted-foreground mb-1 flex items-center gap-1">{sec.icon}{sec.label}</p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{sec.value}</p>
                    </div>
                  ))}

                  {detail.notes && (
                    <div className="bg-muted/30 rounded-lg p-3 border border-border/30">
                      <p className="text-xs font-bold text-muted-foreground mb-1">ملاحظات</p>
                      <p className="text-sm">{detail.notes}</p>
                    </div>
                  )}

                  {/* Status Actions */}
                  {detail.status === "مسودة" && (
                    <Button size="sm" className="w-full bg-info hover:bg-info/90 text-info-foreground" onClick={() => handleStatusChange(detail, "قيد المراجعة")}>
                      <ListChecks className="h-4 w-4 ml-1" />إرسال للمراجعة
                    </Button>
                  )}
                  {detail.status === "قيد المراجعة" && (
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 bg-success hover:bg-success/90 text-success-foreground" onClick={() => handleStatusChange(detail, "معتمد")}>
                        <CheckCircle className="h-4 w-4 ml-1" />اعتماد
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleStatusChange(detail, "مرفوض")}>
                        <XCircle className="h-4 w-4 ml-1" />رفض
                      </Button>
                    </div>
                  )}
                  {detail.status === "مرفوض" && (
                    <Button size="sm" variant="outline" className="w-full" onClick={() => handleStatusChange(detail, "مسودة")}>
                      <Clock className="h-4 w-4 ml-1" />إعادة فتح كمسودة
                    </Button>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => { setDetail(null); openEdit(detail) }}><Pencil className="h-4 w-4 ml-1" />تعديل</Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => handlePrint(detail)}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
                  </div>
                </div>
              </>
            })()}
          </SheetContent>
        </Sheet>

        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف المواصفات"
          description={`هل أنت متأكد من حذف "${deleteTarget?.title}"؟`}
          onConfirm={() => { if (deleteTarget) { deleteMut.mutate(deleteTarget.id); setDeleteTarget(null) } }} variant="danger" />

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="تحليل المواصفات الفنية" result={aiResult} loading={aiLoading} />
      </div>
    </Layout>
  )
}
