import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { StatCard } from "@/components/StatCard"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { Activity, Plus, Search, Loader2, Clock, CheckCircle, AlertTriangle, TrendingUp, FileText, Download, Brain, Sparkles, BarChart3, Filter } from "lucide-react"
import { useState, useMemo, useCallback } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useITProjects } from "@/hooks/useITProjectsData"

interface Followup {
  id: string; followupNumber: string; projectId: string; followupDate: string | null
  milestone: string | null; completionPercent: number; status: string
  issues: string | null; actionsTaken: string | null; nextSteps: string | null
  responsible: string | null; notes: string | null; createdAt: string
}

const mapFollowup = (r: any): Followup => ({
  id: r.id, followupNumber: r.followup_number, projectId: r.project_id,
  followupDate: r.followup_date, milestone: r.milestone,
  completionPercent: r.completion_percent || 0, status: r.status,
  issues: r.issues, actionsTaken: r.actions_taken, nextSteps: r.next_steps,
  responsible: r.responsible, notes: r.notes, createdAt: r.created_at,
})

const statusConfig: Record<string, string> = {
  "جارٍ": "bg-info/15 text-info", "متأخر": "bg-destructive/15 text-destructive",
  "مكتمل": "bg-success/15 text-success", "معلق": "bg-warning/15 text-warning",
}
const EMPTY = "__none__"
const emptyForm = {
  project_id: "", followup_date: new Date().toISOString().split("T")[0], milestone: "",
  completion_percent: "", status: "جارٍ", issues: "", actions_taken: "", next_steps: "",
  responsible: "", notes: "",
}

export default function ITProjectFollowup() {
  const qc = useQueryClient()
  const { data: projects = [] } = useITProjects()
  const { data: followups = [], isLoading } = useQuery({
    queryKey: ["it-project-followups"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_followups").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(mapFollowup)
    },
  })

  const createMut = useMutation({
    mutationFn: async (p: Record<string, unknown>) => {
      const { error } = await supabase.from("it_project_followups").insert(p as any)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-followups"] }); toast.success("تم إنشاء سجل المتابعة") },
    onError: () => toast.error("فشل الإنشاء"),
  })
  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => {
      const { error } = await supabase.from("it_project_followups").update({ ...p, updated_at: new Date().toISOString() }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-followups"] }); toast.success("تم التحديث") },
    onError: () => toast.error("فشل التحديث"),
  })
  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_project_followups").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-followups"] }); toast.success("تم الحذف") },
    onError: () => toast.error("فشل الحذف"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterProject, setFilterProject] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Followup | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<Followup | null>(null)
  const [detail, setDetail] = useState<Followup | null>(null)

  // AI states
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiFilling, setAiFilling] = useState(false)

  const filtered = useMemo(() => followups.filter(f => {
    if (search && !f.followupNumber.includes(search) && !(f.milestone || "").includes(search) && !(f.responsible || "").includes(search)) return false
    if (filterStatus && f.status !== filterStatus) return false
    if (filterProject && f.projectId !== filterProject) return false
    return true
  }), [followups, search, filterStatus, filterProject])

  // Stats
  const stats = useMemo(() => {
    const total = followups.length
    const active = followups.filter(f => f.status === "جارٍ").length
    const delayed = followups.filter(f => f.status === "متأخر").length
    const completed = followups.filter(f => f.status === "مكتمل").length
    const avgCompletion = total > 0 ? Math.round(followups.reduce((s, f) => s + f.completionPercent, 0) / total) : 0
    return { total, active, delayed, completed, avgCompletion }
  }, [followups])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))
  const getProjectName = (pid: string) => projects.find(p => p.id === pid)?.name || "-"

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowForm(true) }
  const openEdit = (f: Followup) => {
    setEditing(f)
    setForm({
      project_id: f.projectId, followup_date: f.followupDate || "", milestone: f.milestone || "",
      completion_percent: String(f.completionPercent), status: f.status,
      issues: f.issues || "", actions_taken: f.actionsTaken || "", next_steps: f.nextSteps || "",
      responsible: f.responsible || "", notes: f.notes || "",
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.project_id) { toast.error("يرجى اختيار المشروع"); return }
    const payload: Record<string, unknown> = {
      project_id: form.project_id, followup_date: form.followup_date || null, milestone: form.milestone || null,
      completion_percent: form.completion_percent ? Number(form.completion_percent) : 0, status: form.status,
      issues: form.issues || null, actions_taken: form.actions_taken || null,
      next_steps: form.next_steps || null, responsible: form.responsible || null, notes: form.notes || null,
    }
    if (editing) await updateMut.mutateAsync({ id: editing.id, ...payload })
    else await createMut.mutateAsync(payload)
    setShowForm(false)
  }

  // AI Analysis
  const handleAIAnalysis = useCallback(async () => {
    if (followups.length === 0) { toast.error("لا توجد بيانات للتحليل"); return }
    setAiLoading(true); setShowAiSheet(true); setAiResult("")
    try {
      const ctx = followups.map(f => ({
        followup_number: f.followupNumber, project: getProjectName(f.projectId),
        milestone: f.milestone, completion: f.completionPercent, status: f.status,
        issues: f.issues, actions: f.actionsTaken, next_steps: f.nextSteps,
        responsible: f.responsible, date: f.followupDate,
      }))
      const { data, error } = await supabase.functions.invoke("it-projects-ai", {
        body: { type: "analyze_followups", context: ctx, prompt: `حلل ${followups.length} سجل متابعة تنفيذ للمشاريع التقنية` }
      })
      if (error) throw error
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { toast.error("فشل التحليل الذكي") }
    finally { setAiLoading(false) }
  }, [followups, projects])

  // AI Smart Fill
  const handleAIFill = useCallback(async () => {
    setAiFilling(true)
    try {
      const { data, error } = await supabase.functions.invoke("it-projects-ai", {
        body: { type: "fill_followup", context: { projects: projects.slice(0, 5).map(p => ({ id: p.id, name: p.name })) } }
      })
      if (error) throw error
      if (data?.fields) {
        const f = data.fields
        setForm(prev => ({
          ...prev,
          project_id: f.project_id || prev.project_id,
          milestone: f.milestone || prev.milestone,
          completion_percent: f.completion_percent || prev.completion_percent,
          status: f.status || prev.status,
          issues: f.issues || prev.issues,
          actions_taken: f.actions_taken || prev.actions_taken,
          next_steps: f.next_steps || prev.next_steps,
          responsible: f.responsible || prev.responsible,
          notes: f.notes || prev.notes,
        }))
        toast.success("تم الملء الذكي بنجاح")
      }
    } catch { toast.error("فشل الملء الذكي") }
    finally { setAiFilling(false) }
  }, [projects])

  // Export CSV
  const handleExport = useCallback(() => {
    if (filtered.length === 0) { toast.error("لا توجد بيانات للتصدير"); return }
    const headers = ["الرقم", "المشروع", "المرحلة", "التاريخ", "الإنجاز%", "المسؤول", "الحالة", "المشكلات", "الإجراءات", "الخطوات القادمة"]
    const rows = filtered.map(f => [
      f.followupNumber, getProjectName(f.projectId), f.milestone || "", f.followupDate || "",
      f.completionPercent, f.responsible || "", f.status, f.issues || "", f.actionsTaken || "", f.nextSteps || ""
    ])
    const bom = "\uFEFF"
    const csv = bom + [headers.join(","), ...rows.map(r => r.map(v => `"${v}"`).join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `followups_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم التصدير بنجاح")
  }, [filtered, projects])

  return (
    <Layout title="متابعة التنفيذ">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-warning/10"><Activity className="h-6 w-6 text-warning" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">متابعة التنفيذ</h1>
              <p className="text-sm text-muted-foreground">متابعة عمل الشركات المنفذة للمشاريع التقنية</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" variant="outline" onClick={handleAIAnalysis} disabled={aiLoading} className="gap-1.5">
              {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Brain className="h-4 w-4" />}
              تحليل ذكي
            </Button>
            <Button size="sm" variant="outline" onClick={handleExport} className="gap-1.5">
              <Download className="h-4 w-4" />تصدير
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />سجل متابعة جديد</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <StatCard title="إجمالي المتابعات" value={stats.total} icon={FileText} variant="blue" />
          <StatCard title="جارية" value={stats.active} icon={Clock} variant="info" />
          <StatCard title="متأخرة" value={stats.delayed} icon={AlertTriangle} variant="rose" />
          <StatCard title="مكتملة" value={stats.completed} icon={CheckCircle} variant="emerald" />
          <StatCard title="متوسط الإنجاز" value={`${stats.avgCompletion}%`} icon={TrendingUp} variant="amber" />
        </div>

        {/* Filters */}
        <Card className="border-border/50"><CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم، المرحلة، المسؤول..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={filterStatus || EMPTY} onValueChange={v => setFilterStatus(v === EMPTY ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent><SelectItem value={EMPTY}>جميع الحالات</SelectItem>{Object.keys(statusConfig).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={filterProject || EMPTY} onValueChange={v => setFilterProject(v === EMPTY ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="المشروع" /></SelectTrigger>
              <SelectContent><SelectItem value={EMPTY}>جميع المشاريع</SelectItem>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              {(search || filterStatus || filterProject) && (
                <Button size="sm" variant="ghost" onClick={() => { setSearch(""); setFilterStatus(""); setFilterProject("") }} className="text-xs gap-1">
                  <Filter className="h-3 w-3" />مسح الفلاتر
                </Button>
              )}
              <span className="text-xs text-muted-foreground mr-auto">{filtered.length} سجل</span>
            </div>
          </div>
        </CardContent></Card>

        {/* Table */}
        <Card className="border-border/50"><CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center"><Activity className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد سجلات متابعة</p></div>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">الرقم</TableHead>
                <TableHead className="text-right">المشروع</TableHead>
                <TableHead className="text-right">المرحلة</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-center">الإنجاز</TableHead>
                <TableHead className="text-right">المسؤول</TableHead>
                <TableHead className="text-center">الحالة</TableHead>
                <TableHead className="text-center w-[50px]">إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered.map(f => (
                  <TableRow key={f.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetail(f)}>
                    <TableCell className="font-mono text-xs">{f.followupNumber}</TableCell>
                    <TableCell className="text-sm font-medium">{getProjectName(f.projectId)}</TableCell>
                    <TableCell className="text-sm">{f.milestone || "-"}</TableCell>
                    <TableCell className="text-sm">{f.followupDate || "-"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 min-w-[80px]">
                        <Progress value={f.completionPercent} className="h-2 flex-1" />
                        <span className="text-xs font-bold">{f.completionPercent}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{f.responsible || "-"}</TableCell>
                    <TableCell className="text-center"><Badge className={cn("text-xs", statusConfig[f.status])}>{f.status}</Badge></TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <RowActionsMenu onView={() => setDetail(f)} onEdit={() => openEdit(f)} onDelete={() => setDeleteTarget(f)} hide={["attachments", "print"]} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent></Card>

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-3xl max-h-[85vh] p-0 gap-0 flex flex-col" dir="rtl">
            <div className="px-5 py-3 shrink-0 border-b border-border/50" style={{ background: 'linear-gradient(135deg, hsl(var(--warning) / 0.08), hsl(var(--primary) / 0.06))' }}>
              <DialogHeader>
                <DialogTitle className="dialog-header-brand !p-0 !border-0 !bg-transparent !rounded-none flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  {editing ? "تعديل سجل المتابعة" : "سجل متابعة جديد"}
                  {!editing && (
                    <Button size="sm" variant="outline" className="mr-auto gap-1.5 text-xs" onClick={handleAIFill} disabled={aiFilling}>
                      {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      ملء ذكي
                    </Button>
                  )}
                </DialogTitle>
              </DialogHeader>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0 space-y-4">
              <div className="flex items-center gap-2"><span className="section-number">1</span><span className="section-title">بيانات المتابعة</span></div>
              <div className="form-container">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="form-field-label">المشروع *</Label>
                    <Select value={form.project_id || EMPTY} onValueChange={v => setField("project_id", v === EMPTY ? "" : v)}>
                      <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label className="form-field-label">تاريخ المتابعة</Label><Input type="date" value={form.followup_date} onChange={e => setField("followup_date", e.target.value)} /></div>
                  <div><Label className="form-field-label">المرحلة / المعلم</Label><Input value={form.milestone} onChange={e => setField("milestone", e.target.value)} placeholder="المرحلة الحالية" /></div>
                  <div><Label className="form-field-label">نسبة الإنجاز (%)</Label><Input type="number" min="0" max="100" value={form.completion_percent} onChange={e => setField("completion_percent", e.target.value)} /></div>
                  <div><Label className="form-field-label">المسؤول</Label><Input value={form.responsible} onChange={e => setField("responsible", e.target.value)} /></div>
                  <div><Label className="form-field-label">الحالة</Label>
                    <Select value={form.status} onValueChange={v => setField("status", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.keys(statusConfig).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2"><span className="section-number gold">2</span><span className="section-title gold">التفاصيل والإجراءات</span></div>
              <div className="form-container gold">
                <div><Label className="form-field-label">المشكلات والعقبات</Label><Textarea value={form.issues} onChange={e => setField("issues", e.target.value)} rows={2} /></div>
                <div><Label className="form-field-label">الإجراءات المتخذة</Label><Textarea value={form.actions_taken} onChange={e => setField("actions_taken", e.target.value)} rows={2} /></div>
                <div><Label className="form-field-label">الخطوات القادمة</Label><Textarea value={form.next_steps} onChange={e => setField("next_steps", e.target.value)} rows={2} /></div>
                <div><Label className="form-field-label">ملاحظات</Label><Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={2} /></div>
              </div>
            </div>
            <div className="dialog-footer px-5 pb-4">
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} className="btn-brand-submit gap-1.5">
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "حفظ التعديلات" : "إنشاء سجل المتابعة"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detail} onOpenChange={o => !o && setDetail(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detail && (<>
              <SheetHeader><SheetTitle className="text-lg font-bold flex items-center gap-2"><Activity className="h-5 w-5 text-warning" />متابعة التنفيذ</SheetTitle></SheetHeader>
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={cn("text-xs", statusConfig[detail.status])}>{detail.status}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">{detail.followupNumber}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between"><span className="text-sm">نسبة الإنجاز</span><span className="text-sm font-bold">{detail.completionPercent}%</span></div>
                  <Progress value={detail.completionPercent} className="h-3" />
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">المشروع:</span><p className="font-medium">{getProjectName(detail.projectId)}</p></div>
                  <div><span className="text-muted-foreground">التاريخ:</span><p className="font-medium">{detail.followupDate || "-"}</p></div>
                  <div><span className="text-muted-foreground">المرحلة:</span><p className="font-medium">{detail.milestone || "-"}</p></div>
                  <div><span className="text-muted-foreground">المسؤول:</span><p className="font-medium">{detail.responsible || "-"}</p></div>
                </div>
                {detail.issues && <div className="bg-destructive/5 rounded-lg p-3"><p className="text-xs font-bold text-destructive mb-1">المشكلات والعقبات</p><p className="text-sm">{detail.issues}</p></div>}
                {detail.actionsTaken && <div className="bg-info/5 rounded-lg p-3"><p className="text-xs font-bold text-info mb-1">الإجراءات المتخذة</p><p className="text-sm">{detail.actionsTaken}</p></div>}
                {detail.nextSteps && <div className="bg-primary/5 rounded-lg p-3"><p className="text-xs font-bold text-primary mb-1">الخطوات القادمة</p><p className="text-sm">{detail.nextSteps}</p></div>}
                {detail.notes && <div className="bg-muted/50 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">ملاحظات</p><p className="text-sm">{detail.notes}</p></div>}
                <div className="flex gap-2 pt-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => { setDetail(null); openEdit(detail) }}>تعديل</Button>
                  <Button size="sm" variant="destructive" className="flex-1" onClick={() => { setDetail(null); setDeleteTarget(detail) }}>حذف</Button>
                </div>
              </div>
            </>)}
          </SheetContent>
        </Sheet>

        {/* AI Sheet */}
        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} loading={aiLoading} result={aiResult} title="تحليل ذكي — متابعة التنفيذ" />

        {/* Delete Confirm */}
        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف سجل المتابعة" description="هل أنت متأكد من الحذف؟" onConfirm={() => { if (deleteTarget) deleteMut.mutateAsync(deleteTarget.id); setDeleteTarget(null) }} variant="danger" />
      </div>
    </Layout>
  )
}
