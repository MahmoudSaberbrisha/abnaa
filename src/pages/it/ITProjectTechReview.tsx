// cache-bust
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"
import {
  ClipboardCheck, Plus, Search, Eye, Pencil, Trash2, Printer, Loader2,
  CheckCircle, XCircle, Clock, FileText, AlertTriangle, User, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { useITProjects } from "@/hooks/useITProjectsData"
interface TechReview {
  id: string
  projectId: string
  reviewNumber: string
  projectDefinition: string
  projectDescription: string
  projectTimeline: string
  technicalOpinion: string
  definitionNotes: string | null
  descriptionNotes: string | null
  timelineNotes: string | null
  opinionNotes: string | null
  reviewerName: string | null
  reviewerTitle: string | null
  reviewDate: string | null
  signature: string | null
  status: string
  createdAt: string
  updatedAt: string
}

function mapReview(r: Record<string, unknown>): TechReview {
  return {
    id: r.id as string,
    projectId: r.project_id as string,
    reviewNumber: r.review_number as string,
    projectDefinition: r.project_definition as string,
    projectDescription: r.project_description as string,
    projectTimeline: r.project_timeline as string,
    technicalOpinion: r.technical_opinion as string,
    definitionNotes: r.definition_notes as string | null,
    descriptionNotes: r.description_notes as string | null,
    timelineNotes: r.timeline_notes as string | null,
    opinionNotes: r.opinion_notes as string | null,
    reviewerName: r.reviewer_name as string | null,
    reviewerTitle: r.reviewer_title as string | null,
    reviewDate: r.review_date as string | null,
    signature: r.signature as string | null,
    status: r.status as string,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

const completionOptions = ["مكتمل", "غير مكتمل"]
const opinionOptions = ["الموافقة", "عدم الموافقة"]
const statusOptions = ["قيد المراجعة", "مُعتمد", "مرفوض"]

const statusConfig: Record<string, string> = {
  "قيد المراجعة": "bg-warning/15 text-warning border-warning/30",
  "مُعتمد": "bg-success/15 text-success border-success/30",
  "مرفوض": "bg-destructive/15 text-destructive border-destructive/30",
}

const workflowStages: WorkflowStage[] = [
  { key: "submit", label: "١- تقديم المشروع", responsible: "مدير الجهة", icon: FileText },
  { key: "review", label: "٢- المراجعة الفنية", responsible: "مدير نظم المعلومات", icon: ClipboardCheck },
  { key: "decision", label: "٣- القرار", responsible: "مدير نظم المعلومات", icon: CheckCircle },
]

const emptyForm = {
  project_id: "",
  project_definition: "غير مكتمل",
  project_description: "غير مكتمل",
  project_timeline: "غير مكتمل",
  technical_opinion: "الموافقة",
  definition_notes: "",
  description_notes: "",
  timeline_notes: "",
  opinion_notes: "",
  reviewer_name: "",
  reviewer_title: "مدير إدارة نظم المعلومات",
  review_date: new Date().toISOString().split("T")[0],
  signature: "",
  status: "قيد المراجعة",
}

export default function ITProjectTechReview() {
  const qc = useQueryClient()
  const { data: projects = [] } = useITProjects()
  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["it-project-reviews"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_reviews").select("*").order("created_at", { ascending: false })


      if (error) throw error


      return (data || []).map(r => mapReview(r as Record<string, unknown>))
    },
  })

  const createMut = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const { error } = await supabase.from("it_project_reviews").insert(payload as any)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-reviews"] }); toast.success("تم إنشاء المراجعة الفنية") },
    onError: () => toast.error("فشل إنشاء المراجعة"),
  })

  const updateMut = useMutation({
    mutationFn: async ({ id, ...payload }: Record<string, unknown> & { id: string }) => {
      const { error } = await supabase.from("it_project_reviews").update({ ...payload, updated_at: new Date().toISOString() } as any).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-reviews"] }); toast.success("تم تحديث المراجعة") },
    onError: () => toast.error("فشل تحديث المراجعة"),
  })

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_project_reviews").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-reviews"] }); toast.success("تم حذف المراجعة") },
    onError: () => toast.error("فشل حذف المراجعة"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<TechReview | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [detailReview, setDetailReview] = useState<TechReview | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TechReview | null>(null)

  const filtered = useMemo(() => reviews.filter(r => {
    if (search) {
      const pName = projects.find(p => p.id === r.projectId)?.name || ""
      if (!r.reviewNumber.includes(search) && !pName.includes(search) && !(r.reviewerName || "").includes(search)) return false
    }
    if (filterStatus && r.status !== filterStatus) return false
    return true
  }), [reviews, search, filterStatus, projects])

  const stats = useMemo(() => ({
    total: reviews.length,
    pending: reviews.filter(r => r.status === "قيد المراجعة").length,
    approved: reviews.filter(r => r.status === "مُعتمد").length,
    rejected: reviews.filter(r => r.status === "مرفوض").length,
  }), [reviews])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
  }

  const openEdit = (r: TechReview) => {
    setEditing(r)
    setForm({
      project_id: r.projectId,
      project_definition: r.projectDefinition,
      project_description: r.projectDescription,
      project_timeline: r.projectTimeline,
      technical_opinion: r.technicalOpinion,
      definition_notes: r.definitionNotes || "",
      description_notes: r.descriptionNotes || "",
      timeline_notes: r.timelineNotes || "",
      opinion_notes: r.opinionNotes || "",
      reviewer_name: r.reviewerName || "",
      reviewer_title: r.reviewerTitle || "مدير إدارة نظم المعلومات",
      review_date: r.reviewDate || "",
      signature: r.signature || "",
      status: r.status,
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.project_id) { toast.error("يرجى اختيار المشروع"); return }
    const payload: Record<string, unknown> = { ...form }
    Object.keys(payload).forEach(k => { if (payload[k] === "") payload[k] = null })
    payload.project_id = form.project_id
    payload.status = form.status

    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, ...payload })
    } else {
      await createMut.mutateAsync(payload)
    }
    setShowForm(false)
  }

  const getProjectName = (id: string) => projects.find(p => p.id === id)?.name || "-"
  const getProjectNumber = (id: string) => projects.find(p => p.id === id)?.projectNumber || "-"

  // Filter projects that don't already have a review
  const availableProjects = editing
    ? projects
    : projects.filter(p => !reviews.some(r => r.projectId === p.id))

  return (
    <Layout title="المراجعة الفنية للمشاريع">
      <div className="space-y-4" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <ClipboardCheck className="h-6 w-6 text-info" />
              المراجعة الفنية لوثائق المشاريع
            </h1>
            <p className="text-sm text-muted-foreground">مراجعة واعتماد وثائق المشاريع التقنية من قبل إدارة نظم المعلومات</p>
          </div>
          <Button onClick={openCreate} className="gap-1.5">
            <Plus className="h-4 w-4" /> مراجعة فنية جديدة
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          <StatCard title="إجمالي المراجعات" value={stats.total} icon={ClipboardCheck} />
          <StatCard title="قيد المراجعة" value={stats.pending} icon={Clock} variant="warning" />
          <StatCard title="مُعتمد" value={stats.approved} icon={CheckCircle} variant="success" />
          <StatCard title="مرفوض" value={stats.rejected} icon={XCircle} variant="rose" />
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم أو المشروع أو المراجع..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Select value={filterStatus} onValueChange={v => setFilterStatus(v === "all" ? "" : v)}>
                <SelectTrigger className="w-[160px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  {statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            <Table dir="rtl">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم المراجعة</TableHead>
                  <TableHead className="text-right">المشروع</TableHead>
                  <TableHead className="text-right">التعريف</TableHead>
                  <TableHead className="text-right">الوصف</TableHead>
                  <TableHead className="text-right">الإطار الزمني</TableHead>
                  <TableHead className="text-right">الرأي الفني</TableHead>
                  <TableHead className="text-right">المراجع</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-center w-[100px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد مراجعات</TableCell></TableRow>
                ) : filtered.map(r => (
                  <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetailReview(r)}>
                    <TableCell className="font-mono text-xs">{r.reviewNumber}</TableCell>
                    <TableCell className="font-medium text-sm">{getProjectName(r.projectId)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[10px]", r.projectDefinition === "مكتمل" ? "text-success border-success/30" : "text-warning border-warning/30")}>
                        {r.projectDefinition}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[10px]", r.projectDescription === "مكتمل" ? "text-success border-success/30" : "text-warning border-warning/30")}>
                        {r.projectDescription}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[10px]", r.projectTimeline === "مكتمل" ? "text-success border-success/30" : "text-warning border-warning/30")}>
                        {r.projectTimeline}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("text-[10px]", r.technicalOpinion === "الموافقة" ? "text-success border-success/30" : "text-destructive border-destructive/30")}>
                        {r.technicalOpinion}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{r.reviewerName || "-"}</TableCell>
                    <TableCell><Badge className={cn("text-[10px]", statusConfig[r.status])}>{r.status}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.reviewDate || "-"}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1" onClick={e => e.stopPropagation()}>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setDetailReview(r)}><Eye className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(r)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => setDeleteTarget(r)}><Trash2 className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0" dir="rtl">
            <DialogTitle className="dialog-header-brand">
              <ClipboardCheck className="h-5 w-5" />
              {editing ? "تعديل المراجعة الفنية" : "نموذج المراجعة الفنية لوثيقة المشروع"}
            </DialogTitle>

            <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0 space-y-4">
              {/* Section 1: Project Selection */}
              <div className="flex items-center gap-2">
                <span className="section-number">1</span>
                <span className="section-title">المشروع</span>
              </div>
              <div className="form-container">
                <div>
                  <Label className="form-field-label">اختيار المشروع *</Label>
                  <Select value={form.project_id} onValueChange={v => setField("project_id", v)}>
                    <SelectTrigger><SelectValue placeholder="اختر المشروع للمراجعة" /></SelectTrigger>
                    <SelectContent>
                      {availableProjects.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.projectNumber} - {p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Section 2: Review Checklist */}
              <div className="flex items-center gap-2">
                <span className="section-number gold">2</span>
                <span className="section-title gold">بنود المراجعة الفنية</span>
              </div>
              <div className="form-container gold">
                <div className="border rounded-lg overflow-hidden">
                  <Table dir="rtl">
                    <TableHeader>
                      <TableRow className="bg-primary/5">
                        <TableHead className="text-right text-xs font-bold">بند المراجعة</TableHead>
                        <TableHead className="text-center text-xs font-bold w-[120px]">الحالة</TableHead>
                        <TableHead className="text-right text-xs font-bold">ملاحظات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell className="text-sm font-medium">التعريف بالمشروع</TableCell>
                        <TableCell>
                          <Select value={form.project_definition} onValueChange={v => setField("project_definition", v)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>{completionOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell><Input className="h-8 text-xs" value={form.definition_notes} onChange={e => setField("definition_notes", e.target.value)} placeholder="ملاحظات..." /></TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="text-sm font-medium">وصف المشروع</TableCell>
                        <TableCell>
                          <Select value={form.project_description} onValueChange={v => setField("project_description", v)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>{completionOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell><Input className="h-8 text-xs" value={form.description_notes} onChange={e => setField("description_notes", e.target.value)} placeholder="ملاحظات..." /></TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell className="text-sm font-medium">الإطار الزمني لتنفيذ المشروع</TableCell>
                        <TableCell>
                          <Select value={form.project_timeline} onValueChange={v => setField("project_timeline", v)}>
                            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>{completionOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell><Input className="h-8 text-xs" value={form.timeline_notes} onChange={e => setField("timeline_notes", e.target.value)} placeholder="ملاحظات..." /></TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Section 3: Technical Opinion */}
              <div className="flex items-center gap-2">
                <span className="section-number">3</span>
                <span className="section-title">الرأي الفني</span>
              </div>
              <div className="form-container">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="form-field-label">الرأي الفني</Label>
                    <Select value={form.technical_opinion} onValueChange={v => setField("technical_opinion", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{opinionOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="form-field-label">حالة المراجعة</Label>
                    <Select value={form.status} onValueChange={v => setField("status", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                {form.technical_opinion === "عدم الموافقة" && (
                  <div>
                    <Label className="form-field-label">أسباب عدم الموافقة *</Label>
                    <Textarea value={form.opinion_notes} onChange={e => setField("opinion_notes", e.target.value)} rows={3} placeholder="تذكر أسباب عدم الموافقة بالتفصيل..." />
                  </div>
                )}
              </div>

              {/* Section 4: Reviewer */}
              <div className="flex items-center gap-2">
                <span className="section-number gold">4</span>
                <span className="section-title gold">بيانات المراجع</span>
              </div>
              <div className="form-container gold">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="form-field-label">اسم المراجع</Label>
                    <Input value={form.reviewer_name} onChange={e => setField("reviewer_name", e.target.value)} placeholder="مدير إدارة نظم المعلومات" />
                  </div>
                  <div>
                    <Label className="form-field-label">المسمى الوظيفي</Label>
                    <Input value={form.reviewer_title} onChange={e => setField("reviewer_title", e.target.value)} placeholder="مدير إدارة نظم المعلومات" />
                  </div>
                  <div>
                    <Label className="form-field-label">تاريخ المراجعة</Label>
                    <Input type="date" value={form.review_date} onChange={e => setField("review_date", e.target.value)} />
                  </div>
                  <div>
                    <Label className="form-field-label">التوقيع</Label>
                    <Input value={form.signature} onChange={e => setField("signature", e.target.value)} placeholder="التوقيع" />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="dialog-footer px-5 pb-4">
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} className="btn-brand-submit gap-1.5">
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "حفظ التعديلات" : "حفظ المراجعة"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detailReview} onOpenChange={() => setDetailReview(null)}>
          <SheetContent side="left" className="w-[480px] overflow-y-auto" dir="rtl">
            {detailReview && (
              <>
                <SheetHeader>
                  <SheetTitle className="text-lg font-bold flex items-center gap-2">
                    <ClipboardCheck className="h-5 w-5 text-info" />
                    المراجعة الفنية {detailReview.reviewNumber}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={cn("text-xs", statusConfig[detailReview.status])}>{detailReview.status}</Badge>
                    <span className="font-mono text-xs text-muted-foreground">{detailReview.reviewNumber}</span>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-muted-foreground">المشروع</p>
                    <p className="text-sm font-medium">{getProjectName(detailReview.projectId)}</p>
                    <p className="text-xs text-muted-foreground">{getProjectNumber(detailReview.projectId)}</p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-muted-foreground">بنود المراجعة الفنية</p>
                    <div className="border rounded-lg overflow-hidden">
                      <Table dir="rtl">
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead className="text-right text-[10px] font-bold">البند</TableHead>
                            <TableHead className="text-center text-[10px] font-bold">الحالة</TableHead>
                            <TableHead className="text-right text-[10px] font-bold">ملاحظات</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {[
                            { label: "التعريف بالمشروع", val: detailReview.projectDefinition, notes: detailReview.definitionNotes },
                            { label: "وصف المشروع", val: detailReview.projectDescription, notes: detailReview.descriptionNotes },
                            { label: "الإطار الزمني", val: detailReview.projectTimeline, notes: detailReview.timelineNotes },
                          ].map((item, i) => (
                            <TableRow key={i}>
                              <TableCell className="text-xs">{item.label}</TableCell>
                              <TableCell className="text-center">
                                {item.val === "مكتمل" ? (
                                  <CheckCircle className="h-4 w-4 text-success mx-auto" />
                                ) : (
                                  <AlertTriangle className="h-4 w-4 text-warning mx-auto" />
                                )}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">{item.notes || "-"}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-bold text-muted-foreground">الرأي الفني</p>
                    <Badge className={cn("text-xs", detailReview.technicalOpinion === "الموافقة" ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive")}>
                      {detailReview.technicalOpinion}
                    </Badge>
                    {detailReview.opinionNotes && (
                      <p className="text-sm text-muted-foreground">{detailReview.opinionNotes}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">المراجع:</span><p className="font-medium">{detailReview.reviewerName || "-"}</p></div>
                    <div><span className="text-muted-foreground">المسمى:</span><p className="font-medium">{detailReview.reviewerTitle || "-"}</p></div>
                    <div><span className="text-muted-foreground">التاريخ:</span><p className="font-medium">{detailReview.reviewDate || "-"}</p></div>
                    <div><span className="text-muted-foreground">التوقيع:</span><p className="font-medium">{detailReview.signature || "-"}</p></div>
                  </div>

                  <div className="flex gap-2 pt-3">
                    <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => { setDetailReview(null); openEdit(detailReview) }}>
                      <Pencil className="h-3.5 w-3.5" /> تعديل
                    </Button>
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5" /> طباعة
                    </Button>
                  </div>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>

        {/* Delete Dialog */}
        <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف المراجعة الفنية</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من حذف المراجعة {deleteTarget?.reviewNumber}؟</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={() => { if (deleteTarget) { deleteMut.mutateAsync(deleteTarget.id); setDeleteTarget(null) } }} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <WorkflowMapButton stages={workflowStages} title="خريطة تدفق المراجعة الفنية" />
      </div>
      </Layout>
  )
}
