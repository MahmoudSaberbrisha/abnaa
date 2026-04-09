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
  ShieldCheck, Plus, Search, Eye, Pencil, Trash2, Printer, Loader2,
  CheckCircle, XCircle, Clock, FileText, AlertTriangle, ArrowLeft, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { WorkflowMapButton, type WorkflowStage } from "@/components/WorkflowMapButton"
import { useITProjects } from "@/hooks/useITProjectsData"
interface ProjectApproval {
  id: string
  projectId: string
  approvalNumber: string
  decision: string
  rejectionReasons: string | null
  directives: string | null
  approverName: string | null
  approverTitle: string | null
  approvalDate: string | null
  signature: string | null
  notes: string | null
  status: string
  createdAt: string
  updatedAt: string
}

function mapApproval(r: Record<string, unknown>): ProjectApproval {
  return {
    id: r.id as string,
    projectId: r.project_id as string,
    approvalNumber: r.approval_number as string,
    decision: r.decision as string,
    rejectionReasons: r.rejection_reasons as string | null,
    directives: r.directives as string | null,
    approverName: r.approver_name as string | null,
    approverTitle: r.approver_title as string | null,
    approvalDate: r.approval_date as string | null,
    signature: r.signature as string | null,
    notes: r.notes as string | null,
    status: r.status as string,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  }
}

const decisionOptions = ["الموافقة على التنفيذ", "رفض المشروع", "قيد الاعتماد"]
const statusConfig: Record<string, string> = {
  "قيد الاعتماد": "bg-warning/15 text-warning border-warning/30",
  "الموافقة على التنفيذ": "bg-success/15 text-success border-success/30",
  "رفض المشروع": "bg-destructive/15 text-destructive border-destructive/30",
}

const workflowStages: WorkflowStage[] = [
  { key: "review", label: "١- المراجعة الفنية", icon: FileText, responsible: "مدير نظم المعلومات" },
  { key: "approval", label: "٢- الاعتماد", icon: ShieldCheck, responsible: "صاحب الصلاحية" },
  { key: "execute", label: "٣- التوجيه بإعداد المشروع", icon: ArrowLeft, responsible: "مدير نظم المعلومات" },
]

const emptyForm = {
  project_id: "",
  decision: "قيد الاعتماد",
  rejection_reasons: "",
  directives: "",
  approver_name: "",
  approver_title: "",
  approval_date: new Date().toISOString().split("T")[0],
  signature: "",
  notes: "",
}

export default function ITProjectApproval() {
  const qc = useQueryClient()
  const { data: projects = [] } = useITProjects()
  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ["it-project-approvals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_approvals").select("*").order("created_at", { ascending: false })


      if (error) throw error


      return (data || []).map(r => mapApproval(r as Record<string, unknown>))
    },
  })

  const createMut = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      const { error } = await supabase.from("it_project_approvals").insert(payload as any)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-approvals"] }); toast.success("تم حفظ قرار الاعتماد") },
    onError: () => toast.error("فشل حفظ القرار"),
  })

  const updateMut = useMutation({
    mutationFn: async ({ id, ...payload }: Record<string, unknown> & { id: string }) => {
      const { error } = await supabase.from("it_project_approvals").update({ ...payload, updated_at: new Date().toISOString() } as any).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-approvals"] }); toast.success("تم تحديث القرار") },
    onError: () => toast.error("فشل تحديث القرار"),
  })

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_project_approvals").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-approvals"] }); toast.success("تم حذف القرار") },
    onError: () => toast.error("فشل حذف القرار"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ProjectApproval | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [detailApproval, setDetailApproval] = useState<ProjectApproval | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProjectApproval | null>(null)

  const filtered = useMemo(() => approvals.filter(a => {
    if (search) {
      const pName = projects.find(p => p.id === a.projectId)?.name || ""
      if (!a.approvalNumber.includes(search) && !pName.includes(search) && !(a.approverName || "").includes(search)) return false
    }
    if (filterStatus && a.decision !== filterStatus) return false
    return true
  }), [approvals, search, filterStatus, projects])

  const stats = useMemo(() => ({
    total: approvals.length,
    pending: approvals.filter(a => a.decision === "قيد الاعتماد").length,
    approved: approvals.filter(a => a.decision === "الموافقة على التنفيذ").length,
    rejected: approvals.filter(a => a.decision === "رفض المشروع").length,
  }), [approvals])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowForm(true) }

  const openEdit = (a: ProjectApproval) => {
    setEditing(a)
    setForm({
      project_id: a.projectId,
      decision: a.decision,
      rejection_reasons: a.rejectionReasons || "",
      directives: a.directives || "",
      approver_name: a.approverName || "",
      approver_title: a.approverTitle || "",
      approval_date: a.approvalDate || "",
      signature: a.signature || "",
      notes: a.notes || "",
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.project_id) { toast.error("يرجى اختيار المشروع"); return }
    if (form.decision === "رفض المشروع" && !form.rejection_reasons.trim()) {
      toast.error("يرجى ذكر أسباب الرفض"); return
    }
    const payload: Record<string, unknown> = { ...form, status: form.decision }
    Object.keys(payload).forEach(k => { if (payload[k] === "") payload[k] = null })
    payload.project_id = form.project_id
    payload.decision = form.decision
    payload.status = form.decision

    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, ...payload })
    } else {
      await createMut.mutateAsync(payload)
    }
    setShowForm(false)
  }

  const getProjectName = (id: string) => projects.find(p => p.id === id)?.name || "-"
  const getProjectNumber = (id: string) => projects.find(p => p.id === id)?.projectNumber || "-"

  const availableProjects = editing
    ? projects
    : projects.filter(p => !approvals.some(a => a.projectId === p.id))

  return (
    <Layout title="اعتماد المشاريع التقنية">
      <div className="space-y-4" dir="rtl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-info" />
              اعتماد المشاريع التقنية
            </h1>
            <p className="text-sm text-muted-foreground">الموافقة على تنفيذ المشاريع التقنية أو رفضها مع إبداء الأسباب</p>
          </div>
          <Button onClick={openCreate} className="gap-1.5"><Plus className="h-4 w-4" /> قرار اعتماد جديد</Button>
        </div>

        <div className="grid grid-cols-4 gap-3">
          <StatCard title="إجمالي القرارات" value={stats.total} icon={ShieldCheck} />
          <StatCard title="قيد الاعتماد" value={stats.pending} icon={Clock} variant="warning" />
          <StatCard title="موافق عليها" value={stats.approved} icon={CheckCircle} variant="success" />
          <StatCard title="مرفوضة" value={stats.rejected} icon={XCircle} variant="rose" />
        </div>

        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Select value={filterStatus} onValueChange={v => setFilterStatus(v === "all" ? "" : v)}>
                <SelectTrigger className="w-[180px]"><SelectValue placeholder="القرار" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  {decisionOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-0">
            <Table dir="rtl">
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">رقم القرار</TableHead>
                  <TableHead className="text-right">المشروع</TableHead>
                  <TableHead className="text-right">القرار</TableHead>
                  <TableHead className="text-right">المعتمد</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">التوجيهات</TableHead>
                  <TableHead className="text-center w-[100px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">لا توجد قرارات</TableCell></TableRow>
                ) : filtered.map(a => (
                  <TableRow key={a.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetailApproval(a)}>
                    <TableCell className="font-mono text-xs">{a.approvalNumber}</TableCell>
                    <TableCell className="font-medium text-sm">{getProjectName(a.projectId)}</TableCell>
                    <TableCell>
                      <Badge className={cn("text-[10px]", statusConfig[a.decision])}>{a.decision}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{a.approverName || "-"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{a.approvalDate || "-"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{a.directives || a.rejectionReasons || "-"}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1" onClick={e => e.stopPropagation()}>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setDetailApproval(a)}><Eye className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(a)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => setDeleteTarget(a)}><Trash2 className="h-3.5 w-3.5" /></Button>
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
              <ShieldCheck className="h-5 w-5" />
              {editing ? "تعديل قرار الاعتماد" : "نموذج اعتماد مشروع تقني"}
            </DialogTitle>

            <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0 space-y-4">
              {/* Section 1: Project */}
              <div className="flex items-center gap-2">
                <span className="section-number">1</span>
                <span className="section-title">المشروع</span>
              </div>
              <div className="form-container">
                <div>
                  <Label className="form-field-label">اختيار المشروع *</Label>
                  <Select value={form.project_id} onValueChange={v => setField("project_id", v)}>
                    <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                    <SelectContent>
                      {availableProjects.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.projectNumber} - {p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Section 2: Decision */}
              <div className="flex items-center gap-2">
                <span className="section-number gold">2</span>
                <span className="section-title gold">قرار الاعتماد</span>
              </div>
              <div className="form-container gold">
                <div>
                  <Label className="form-field-label">القرار *</Label>
                  <Select value={form.decision} onValueChange={v => setField("decision", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{decisionOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                {form.decision === "رفض المشروع" && (
                  <div className="border-r-4 border-destructive/40 pr-3">
                    <Label className="form-field-label text-destructive">أسباب رفض المشروع *</Label>
                    <Textarea value={form.rejection_reasons} onChange={e => setField("rejection_reasons", e.target.value)} rows={4}
                      placeholder="يرجى ذكر أسباب الرفض بالتفصيل... (سيتم الاحتفاظ بالطلب مع أسباب الرفض)" className="border-destructive/30" />
                    <p className="text-[10px] text-muted-foreground mt-1">* سيتم الاحتفاظ بالطلب في السجل مع توثيق أسباب الرفض</p>
                  </div>
                )}

                {form.decision === "الموافقة على التنفيذ" && (
                  <div className="border-r-4 border-success/40 pr-3">
                    <Label className="form-field-label text-success">التوجيهات لمدير إدارة نظم المعلومات</Label>
                    <Textarea value={form.directives} onChange={e => setField("directives", e.target.value)} rows={4}
                      placeholder="التوجيه بإعداد المشروع وتحديد المتطلبات الفنية والمالية..." className="border-success/30" />
                    <p className="text-[10px] text-muted-foreground mt-1">✓ سيتم توجيه مدير إدارة نظم المعلومات بإعداد المشروع للتنفيذ</p>
                  </div>
                )}

                <div>
                  <Label className="form-field-label">ملاحظات إضافية</Label>
                  <Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={2} placeholder="ملاحظات..." />
                </div>
              </div>

              {/* Section 3: Approver */}
              <div className="flex items-center gap-2">
                <span className="section-number">3</span>
                <span className="section-title">بيانات المعتمد</span>
              </div>
              <div className="form-container">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="form-field-label">اسم المعتمد</Label>
                    <Input value={form.approver_name} onChange={e => setField("approver_name", e.target.value)} placeholder="صاحب الصلاحية" />
                  </div>
                  <div>
                    <Label className="form-field-label">المسمى الوظيفي</Label>
                    <Input value={form.approver_title} onChange={e => setField("approver_title", e.target.value)} placeholder="المسمى الوظيفي" />
                  </div>
                  <div>
                    <Label className="form-field-label">تاريخ الاعتماد</Label>
                    <Input type="date" value={form.approval_date} onChange={e => setField("approval_date", e.target.value)} />
                  </div>
                  <div>
                    <Label className="form-field-label">التوقيع</Label>
                    <Input value={form.signature} onChange={e => setField("signature", e.target.value)} placeholder="التوقيع" />
                  </div>
                </div>
              </div>
            </div>

            <div className="dialog-footer px-5 pb-4">
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} className="btn-brand-submit gap-1.5">
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "حفظ التعديلات" : "حفظ القرار"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detailApproval} onOpenChange={() => setDetailApproval(null)}>
          <SheetContent side="left" className="w-[480px] overflow-y-auto" dir="rtl">
            {detailApproval && (
              <>
                <SheetHeader>
                  <SheetTitle className="text-lg font-bold flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-info" />
                    قرار الاعتماد {detailApproval.approvalNumber}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <Badge className={cn("text-xs", statusConfig[detailApproval.decision])}>{detailApproval.decision}</Badge>

                  <div className="space-y-1">
                    <p className="text-xs font-bold text-muted-foreground">المشروع</p>
                    <p className="text-sm font-medium">{getProjectName(detailApproval.projectId)}</p>
                    <p className="text-xs text-muted-foreground">{getProjectNumber(detailApproval.projectId)}</p>
                  </div>

                  {detailApproval.decision === "رفض المشروع" && detailApproval.rejectionReasons && (
                    <div className="p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                      <p className="text-xs font-bold text-destructive mb-1">أسباب الرفض</p>
                      <p className="text-sm">{detailApproval.rejectionReasons}</p>
                    </div>
                  )}

                  {detailApproval.decision === "الموافقة على التنفيذ" && detailApproval.directives && (
                    <div className="p-3 rounded-lg bg-success/5 border border-success/20">
                      <p className="text-xs font-bold text-success mb-1">التوجيهات</p>
                      <p className="text-sm">{detailApproval.directives}</p>
                    </div>
                  )}

                  {detailApproval.notes && (
                    <div><p className="text-xs font-bold text-muted-foreground mb-1">ملاحظات</p><p className="text-sm">{detailApproval.notes}</p></div>
                  )}

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">المعتمد:</span><p className="font-medium">{detailApproval.approverName || "-"}</p></div>
                    <div><span className="text-muted-foreground">المسمى:</span><p className="font-medium">{detailApproval.approverTitle || "-"}</p></div>
                    <div><span className="text-muted-foreground">التاريخ:</span><p className="font-medium">{detailApproval.approvalDate || "-"}</p></div>
                    <div><span className="text-muted-foreground">التوقيع:</span><p className="font-medium">{detailApproval.signature || "-"}</p></div>
                  </div>

                  <div className="flex gap-2 pt-3">
                    <Button size="sm" variant="outline" className="flex-1 gap-1" onClick={() => { setDetailApproval(null); openEdit(detailApproval) }}>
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

        <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف قرار الاعتماد</AlertDialogTitle>
              <AlertDialogDescription>هل أنت متأكد من حذف القرار {deleteTarget?.approvalNumber}؟</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>إلغاء</AlertDialogCancel>
              <AlertDialogAction onClick={() => { if (deleteTarget) { deleteMut.mutateAsync(deleteTarget.id); setDeleteTarget(null) } }} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <WorkflowMapButton stages={workflowStages} title="خريطة تدفق الاعتماد" />
      </div>
      </Layout>
  )
}
