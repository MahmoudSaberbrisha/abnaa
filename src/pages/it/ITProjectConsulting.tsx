import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  Building2, Plus, Search, Filter, Loader2, Wand2, Printer, Pencil,
  CheckCircle, Clock, FileText, Phone, Mail, Star, Users, Eye, Brain,
  MessageSquare, XCircle, Sparkles, TrendingUp, Lightbulb, DollarSign, Paperclip
} from "lucide-react"
import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useITProjects, useITProjectsAI, type ITProject } from "@/hooks/useITProjectsData"

const EMPTY = "__none__"

interface Consultation {
  id: string; consultationNumber: string; projectId: string | null; companyName: string
  contactPerson: string | null; phone: string | null; email: string | null; specialization: string | null
  consultationDate: string | null; consultationSummary: string | null; recommendations: string | null
  estimatedCost: number; rating: string; status: string; notes: string | null; createdAt: string
}

const mapRow = (r: any): Consultation => ({
  id: r.id, consultationNumber: r.consultation_number, projectId: r.project_id,
  companyName: r.company_name, contactPerson: r.contact_person, phone: r.phone, email: r.email,
  specialization: r.specialization, consultationDate: r.consultation_date,
  consultationSummary: r.consultation_summary, recommendations: r.recommendations,
  estimatedCost: r.estimated_cost || 0, rating: r.rating, status: r.status,
  notes: r.notes, createdAt: r.created_at,
})

const statusOptions = ["قيد الاستشارة", "مكتمل", "ملغي"]
const ratingOptions = ["ممتاز", "جيد جداً", "جيد", "مقبول", "ضعيف"]
const statusConfig: Record<string, string> = {
  "قيد الاستشارة": "bg-warning/15 text-warning",
  "مكتمل": "bg-success/15 text-success",
  "ملغي": "bg-destructive/15 text-destructive",
}
const ratingConfig: Record<string, string> = {
  "ممتاز": "bg-success/15 text-success",
  "جيد جداً": "bg-info/15 text-info",
  "جيد": "bg-primary/15 text-primary",
  "مقبول": "bg-warning/15 text-warning",
  "ضعيف": "bg-destructive/15 text-destructive",
}

const emptyForm = {
  project_id: "", company_name: "", contact_person: "", phone: "", email: "",
  specialization: "", consultation_date: new Date().toISOString().split("T")[0],
  consultation_summary: "", recommendations: "", estimated_cost: "",
  rating: "جيد", status: "قيد الاستشارة", notes: "", attachments: "[]",
}

export default function ITProjectConsulting() {
  const { data: projects = [] } = useITProjects()
  const aiMut = useITProjectsAI()
  const qc = useQueryClient()

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["it-project-consultations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_consultations").select("*").order("created_at", { ascending: false })
      if (error) throw error
      return (data || []).map(mapRow)
    },
  })

  const createMut = useMutation({
    mutationFn: async (p: Record<string, unknown>) => { const { error } = await supabase.from("it_project_consultations").insert(p as any); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-consultations"] }); toast.success("تم إنشاء سجل الاستشارة") },
    onError: () => toast.error("فشل الإنشاء"),
  })
  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => { const { error } = await supabase.from("it_project_consultations").update({ ...p, updated_at: new Date().toISOString() }).eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-consultations"] }); toast.success("تم التحديث") },
    onError: () => toast.error("فشل التحديث"),
  })
  const deleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("it_project_consultations").delete().eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-consultations"] }); toast.success("تم الحذف") },
    onError: () => toast.error("فشل الحذف"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [filterRating, setFilterRating] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<Consultation | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formTab, setFormTab] = useState("basic")
  const [detail, setDetail] = useState<Consultation | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Consultation | null>(null)
  const [aiFilling, setAiFilling] = useState(false)
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)

  const filtered = useMemo(() => items.filter(i => {
    if (search && !i.companyName.includes(search) && !i.consultationNumber.includes(search) && !(i.specialization || "").includes(search)) return false
    if (filterStatus && i.status !== filterStatus) return false
    if (filterRating && i.rating !== filterRating) return false
    return true
  }), [items, search, filterStatus, filterRating])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormTab("basic"); setShowForm(true) }
  const openEdit = (c: Consultation) => {
    setEditing(c)
    setForm({
      project_id: c.projectId || "", company_name: c.companyName, contact_person: c.contactPerson || "",
      phone: c.phone || "", email: c.email || "", specialization: c.specialization || "",
      consultation_date: c.consultationDate || "", consultation_summary: c.consultationSummary || "",
      recommendations: c.recommendations || "", estimated_cost: String(c.estimatedCost || ""),
      rating: c.rating, status: c.status, notes: c.notes || "", attachments: "[]",
    })
    setFormTab("basic"); setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.company_name.trim()) { toast.error("يرجى إدخال اسم الشركة"); return }
    const payload: Record<string, unknown> = {
      project_id: form.project_id || null, company_name: form.company_name,
      contact_person: form.contact_person || null, phone: form.phone || null, email: form.email || null,
      specialization: form.specialization || null, consultation_date: form.consultation_date || null,
      consultation_summary: form.consultation_summary || null, recommendations: form.recommendations || null,
      estimated_cost: form.estimated_cost ? Number(form.estimated_cost) : 0,
      rating: form.rating, status: form.status, notes: form.notes || null,
    }
    if (editing) await updateMut.mutateAsync({ id: editing.id, ...payload })
    else await createMut.mutateAsync(payload)
    setShowForm(false)
  }

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const data = await aiMut.mutateAsync({ type: "fill_consultation" })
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
      const summary = items.map(c => ({
        company: c.companyName, specialization: c.specialization, rating: c.rating,
        status: c.status, cost: c.estimatedCost, date: c.consultationDate,
      }))
      const data = await aiMut.mutateAsync({
        type: "analyze",
        prompt: `حلل بيانات استشارات الشركات التقنية التالية وقدم رؤى عن أفضل الشركات، مقارنة بين التخصصات، تحليل التكاليف، وتوصيات لاختيار الشركات المناسبة: ${JSON.stringify(summary)}`,
      })
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch { toast.error("فشل التحليل الذكي") }
    setAiLoading(false)
  }

  const handleStatusChange = async (c: Consultation, newStatus: string) => {
    await updateMut.mutateAsync({ id: c.id, status: newStatus })
    if (detail?.id === c.id) setDetail({ ...c, status: newStatus })
  }

  const handlePrint = (c: Consultation) => {
    const projectName = projects.find(p => p.id === c.projectId)?.name || "غير محدد"
    const w = window.open("", "_blank"); if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>استشارة - ${c.consultationNumber}</title>
    <style>body{font-family:Arial;padding:30px;font-size:11.5px;color:#333}h1{font-size:16px;text-align:center;color:#1a5c2e;border-bottom:2px solid #1a5c2e;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ccc;padding:6px 10px;text-align:right}th{background:#e8f5e9;font-weight:bold;color:#1a5c2e}.footer{margin-top:25px;font-size:10px;color:#888;text-align:center}.section{margin-top:16px;padding:10px;background:#f9f9f9;border-radius:6px;border:1px solid #eee}.section h3{font-size:13px;color:#1a5c2e;margin:0 0 6px}</style></head><body>
    <h1>🏢 سجل استشارة شركة تقنية</h1>
    <table><tr><th>العنصر</th><th>التفاصيل</th></tr>
    <tr><td>رقم الاستشارة</td><td>${c.consultationNumber}</td></tr>
    <tr><td>اسم الشركة</td><td>${c.companyName}</td></tr>
    <tr><td>شخص التواصل</td><td>${c.contactPerson || "-"}</td></tr>
    <tr><td>التخصص</td><td>${c.specialization || "-"}</td></tr>
    <tr><td>الهاتف</td><td>${c.phone || "-"}</td></tr>
    <tr><td>البريد</td><td>${c.email || "-"}</td></tr>
    <tr><td>تاريخ الاستشارة</td><td>${c.consultationDate || "-"}</td></tr>
    <tr><td>التقييم</td><td>${c.rating}</td></tr>
    <tr><td>الحالة</td><td>${c.status}</td></tr>
    <tr><td>التكلفة التقديرية</td><td>${c.estimatedCost?.toLocaleString()} ر.س</td></tr>
    <tr><td>المشروع المرتبط</td><td>${projectName}</td></tr>
    </table>
    ${c.consultationSummary ? `<div class="section"><h3>ملخص الاستشارة</h3><p>${c.consultationSummary}</p></div>` : ""}
    ${c.recommendations ? `<div class="section"><h3>التوصيات</h3><p>${c.recommendations}</p></div>` : ""}
    ${c.notes ? `<div class="section"><h3>ملاحظات</h3><p>${c.notes}</p></div>` : ""}
    <p class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | جمعية أبناء</p></body></html>`)
    w.document.close(); w.print()
  }

  const total = items.length
  const active = items.filter(i => i.status === "قيد الاستشارة").length
  const completed = items.filter(i => i.status === "مكتمل").length
  const totalCost = items.reduce((s, i) => s + (i.estimatedCost || 0), 0)

  return (
    <Layout title="استشارة الشركات التقنية">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><Building2 className="h-6 w-6 text-info" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">استشارة الشركات التقنية</h1>
              <p className="text-sm text-muted-foreground">استشارة الشركات التقنية المتخصصة للمشاريع</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleAnalyze} disabled={items.length === 0}>
              <Brain className="h-4 w-4 ml-1" />تحليل ذكي
            </Button>
            <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />استشارة جديدة</Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard title="إجمالي الاستشارات" value={total} icon={Building2} variant="primary" />
          <StatCard title="قيد الاستشارة" value={active} icon={Clock} variant="warning" />
          <StatCard title="مكتملة" value={completed} icon={CheckCircle} variant="success" />
          <StatCard title="إجمالي التكاليف" value={`${(totalCost / 1000).toFixed(0)}K ر.س`} icon={DollarSign} variant="info" />
        </div>

        {/* Filters */}
        <Card className="border-border/50"><CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالشركة أو الرقم أو التخصص..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={filterStatus || EMPTY} onValueChange={v => setFilterStatus(v === EMPTY ? "" : v)}>
              <SelectTrigger><Filter className="h-4 w-4 ml-1" /><SelectValue placeholder="جميع الحالات" /></SelectTrigger>
              <SelectContent><SelectItem value={EMPTY}>جميع الحالات</SelectItem>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={filterRating || EMPTY} onValueChange={v => setFilterRating(v === EMPTY ? "" : v)}>
              <SelectTrigger><Star className="h-4 w-4 ml-1" /><SelectValue placeholder="جميع التقييمات" /></SelectTrigger>
              <SelectContent><SelectItem value={EMPTY}>جميع التقييمات</SelectItem>{ratingOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </CardContent></Card>

        {/* Table */}
        <Card className="border-border/50"><CardContent className="p-0">
          {isLoading ? <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
          : filtered.length === 0 ? <div className="p-12 text-center"><Building2 className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد استشارات</p></div>
          : <Table><TableHeader><TableRow>
              <TableHead className="text-right">الرقم</TableHead>
              <TableHead className="text-right">اسم الشركة</TableHead>
              <TableHead className="text-right">التخصص</TableHead>
              <TableHead className="text-right">المشروع</TableHead>
              <TableHead className="text-right">التاريخ</TableHead>
              <TableHead className="text-right">التكلفة</TableHead>
              <TableHead className="text-center">التقييم</TableHead>
              <TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-center w-[50px]">إجراءات</TableHead>
            </TableRow></TableHeader>
            <TableBody>{filtered.map(c => {
              const project = projects.find(p => p.id === c.projectId)
              return (
                <TableRow key={c.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetail(c)}>
                  <TableCell className="font-mono text-xs">{c.consultationNumber}</TableCell>
                  <TableCell className="font-medium text-sm">{c.companyName}</TableCell>
                  <TableCell className="text-sm">{c.specialization || "-"}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{project?.name || "-"}</TableCell>
                  <TableCell className="text-xs">{c.consultationDate || "-"}</TableCell>
                  <TableCell className="text-xs font-medium">{c.estimatedCost ? `${c.estimatedCost.toLocaleString()} ر.س` : "-"}</TableCell>
                  <TableCell className="text-center"><Badge className={cn("text-xs", ratingConfig[c.rating])}>{c.rating}</Badge></TableCell>
                  <TableCell><Badge className={cn("text-xs", statusConfig[c.status])}>{c.status}</Badge></TableCell>
                  <TableCell onClick={e => e.stopPropagation()}>
                    <RowActionsMenu
                      onView={() => setDetail(c)}
                      onEdit={() => openEdit(c)}
                      onDelete={() => setDeleteTarget(c)}
                      onPrint={() => handlePrint(c)}
                      hide={["attachments"]}
                      extraActions={c.status === "قيد الاستشارة" ? [
                        { label: "إكمال الاستشارة", icon: <CheckCircle className="h-4 w-4" />, onClick: () => handleStatusChange(c, "مكتمل") },
                        { label: "إلغاء الاستشارة", icon: <XCircle className="h-4 w-4" />, onClick: () => handleStatusChange(c, "ملغي") },
                      ] : c.status === "ملغي" ? [
                        { label: "إعادة فتح", icon: <Clock className="h-4 w-4" />, onClick: () => handleStatusChange(c, "قيد الاستشارة") },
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
                  <Building2 className="h-5 w-5 text-primary" />{editing ? "تعديل الاستشارة" : "استشارة شركة جديدة"}
                </DialogTitle>
              </DialogHeader>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleAIFill}
                disabled={aiFilling}
                className="h-8 gap-1.5 rounded-lg border-border/60 bg-background/85 text-foreground hover:bg-background text-xs font-bold shadow-sm"
              >
                {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5 text-primary" />}تعبئة ذكية
              </Button>
            </div>

            <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 flex flex-col min-h-0">
              <div className="px-6 pt-3 shrink-0">
                <FormTabs
                  tabs={[
                    { id: "basic", label: "بيانات الشركة", icon: Building2 },
                    { id: "details", label: "تفاصيل الاستشارة", icon: FileText },
                    { id: "attachments", label: "المرفقات", icon: Paperclip },
                  ] as FormTabItem[]}
                  activeTab={formTab}
                  onTabChange={setFormTab}
                />
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4 min-h-0" dir="rtl">
                <TabsContent value="basic" className="mt-0 space-y-4">
                  <h3 className="section-title" style={{ color: 'hsl(var(--foreground))' }}><span className="section-number">1</span>بيانات الشركة</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>اسم الشركة <span className="text-destructive">*</span></Label><Input value={form.company_name} onChange={e => setField("company_name", e.target.value)} placeholder="اسم الشركة التقنية" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>التخصص</Label><Input value={form.specialization} onChange={e => setField("specialization", e.target.value)} placeholder="مجال التخصص" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>شخص التواصل</Label><Input value={form.contact_person} onChange={e => setField("contact_person", e.target.value)} placeholder="اسم المسؤول" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>البريد الإلكتروني</Label><Input value={form.email} onChange={e => setField("email", e.target.value)} placeholder="email@company.com" dir="ltr" className="text-left" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>الهاتف</Label><Input value={form.phone} onChange={e => setField("phone", e.target.value)} placeholder="05xxxxxxxx" dir="ltr" className="text-left" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>تاريخ الاستشارة</Label><Input type="date" value={form.consultation_date} onChange={e => setField("consultation_date", e.target.value)} /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>المشروع المرتبط</Label>
                      <Select value={form.project_id || EMPTY} onValueChange={v => setField("project_id", v === EMPTY ? "" : v)}>
                        <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                        <SelectContent><SelectItem value={EMPTY}>بدون مشروع</SelectItem>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="details" className="mt-0 space-y-4">
                  <h3 className="section-title" style={{ color: 'hsl(var(--foreground))' }}><span className="section-number">2</span>تفاصيل الاستشارة</h3>
                  <div className="space-y-4">
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>ملخص الاستشارة</Label><Textarea value={form.consultation_summary} onChange={e => setField("consultation_summary", e.target.value)} rows={3} placeholder="ملخص ما تم مناقشته مع الشركة" className="text-right" /></div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>التوصيات</Label><Textarea value={form.recommendations} onChange={e => setField("recommendations", e.target.value)} rows={3} placeholder="توصيات الشركة والحلول المقترحة" className="text-right" /></div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>التكلفة التقديرية (ر.س)</Label><Input type="number" value={form.estimated_cost} onChange={e => setField("estimated_cost", e.target.value)} placeholder="0" dir="ltr" className="text-left" /></div>
                      <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>التقييم</Label>
                        <Select value={form.rating} onValueChange={v => setField("rating", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{ratingOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>الحالة</Label>
                        <Select value={form.status} onValueChange={v => setField("status", v)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-right"><Label className="font-semibold" style={{ color: 'hsl(var(--foreground))' }}>ملاحظات</Label><Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={2} placeholder="ملاحظات إضافية" className="text-right" /></div>
                  </div>
                </TabsContent>

                <TabsContent value="attachments" className="mt-0 space-y-4">
                  <h3 className="section-title" style={{ color: 'hsl(var(--foreground))' }}><span className="section-number">3</span>المرفقات والمستندات</h3>
                  <AttachmentManager
                    recordId={editing?.id || `new-consultation-${Date.now()}`}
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
                {editing ? "حفظ التعديلات" : "إنشاء الاستشارة"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detail} onOpenChange={o => !o && setDetail(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detail && (() => {
              const project = projects.find(p => p.id === detail.projectId)
              return <>
                <SheetHeader>
                  <SheetTitle className="text-lg font-bold flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-info" />{detail.companyName}
                  </SheetTitle>
                </SheetHeader>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={cn("text-xs", statusConfig[detail.status])}>{detail.status}</Badge>
                    <Badge className={cn("text-xs", ratingConfig[detail.rating])}>{detail.rating}</Badge>
                    {detail.specialization && <Badge variant="outline" className="text-xs">{detail.specialization}</Badge>}
                    <span className="font-mono text-xs text-muted-foreground">{detail.consultationNumber}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">شخص التواصل:</span><p className="font-medium">{detail.contactPerson || "-"}</p></div>
                    <div><span className="text-muted-foreground">التخصص:</span><p className="font-medium">{detail.specialization || "-"}</p></div>
                    <div className="flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      <div><span className="text-muted-foreground">الهاتف:</span>
                        {detail.phone ? <a href={`tel:${detail.phone}`} className="font-medium text-info hover:underline block">{detail.phone}</a> : <p className="font-medium">-</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      <div><span className="text-muted-foreground">البريد:</span>
                        {detail.email ? <a href={`mailto:${detail.email}`} className="font-medium text-info hover:underline block">{detail.email}</a> : <p className="font-medium">-</p>}
                      </div>
                    </div>
                    <div><span className="text-muted-foreground">التاريخ:</span><p className="font-medium">{detail.consultationDate || "-"}</p></div>
                    <div><span className="text-muted-foreground">التكلفة التقديرية:</span><p className="font-medium">{detail.estimatedCost ? `${detail.estimatedCost.toLocaleString()} ر.س` : "-"}</p></div>
                    {project && <div className="col-span-2"><span className="text-muted-foreground">المشروع المرتبط:</span><p className="font-medium text-info">{project.name}</p></div>}
                  </div>

                  {detail.consultationSummary && (
                    <div className="bg-muted/30 rounded-lg p-3 border border-border/30">
                      <p className="text-xs font-bold text-muted-foreground mb-1 flex items-center gap-1"><MessageSquare className="h-3 w-3" />ملخص الاستشارة</p>
                      <p className="text-sm leading-relaxed">{detail.consultationSummary}</p>
                    </div>
                  )}
                  {detail.recommendations && (
                    <div className="bg-success/5 rounded-lg p-3 border border-success/20">
                      <p className="text-xs font-bold text-success mb-1 flex items-center gap-1"><Lightbulb className="h-3 w-3" />التوصيات</p>
                      <p className="text-sm leading-relaxed">{detail.recommendations}</p>
                    </div>
                  )}
                  {detail.notes && (
                    <div className="bg-muted/30 rounded-lg p-3 border border-border/30">
                      <p className="text-xs font-bold text-muted-foreground mb-1">ملاحظات</p>
                      <p className="text-sm">{detail.notes}</p>
                    </div>
                  )}

                  {/* Status Actions */}
                  {detail.status === "قيد الاستشارة" && (
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 bg-success hover:bg-success/90 text-success-foreground" onClick={() => handleStatusChange(detail, "مكتمل")}>
                        <CheckCircle className="h-4 w-4 ml-1" />إكمال الاستشارة
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleStatusChange(detail, "ملغي")}>
                        <XCircle className="h-4 w-4 ml-1" />إلغاء
                      </Button>
                    </div>
                  )}
                  {detail.status === "ملغي" && (
                    <Button size="sm" variant="outline" className="w-full" onClick={() => handleStatusChange(detail, "قيد الاستشارة")}>
                      <Clock className="h-4 w-4 ml-1" />إعادة فتح الاستشارة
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

        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف الاستشارة"
          description={`هل أنت متأكد من حذف استشارة "${deleteTarget?.companyName}"؟`}
          onConfirm={() => { if (deleteTarget) { deleteMut.mutate(deleteTarget.id); setDeleteTarget(null) } }} variant="danger" />

        <AIResultSheet open={showAiSheet} onOpenChange={setShowAiSheet} title="تحليل استشارات الشركات التقنية" result={aiResult} loading={aiLoading} />
      </div>
    </Layout>
  )
}
