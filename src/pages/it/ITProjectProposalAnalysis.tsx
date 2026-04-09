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
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  BarChart3, Plus, Search, Filter, Loader2, Printer, Pencil,
  CheckCircle, Clock, Star, TrendingUp, DollarSign, Eye, Lightbulb} from "lucide-react"
import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useITProjects } from "@/hooks/useITProjectsData"

const EMPTY = "__none__"

interface ProposalAnalysis {
  id: string; analysisNumber: string; projectId: string | null; companyName: string
  technicalScore: number; financialScore: number; totalScore: number
  financialOffer: number; deliveryTime: string | null; warrantyPeriod: string | null
  strengths: string | null; weaknesses: string | null; recommendation: string
  analystName: string | null; analysisDate: string | null; status: string
  notes: string | null; createdAt: string
}

const mapRow = (r: any): ProposalAnalysis => ({
  id: r.id, analysisNumber: r.analysis_number, projectId: r.project_id, companyName: r.company_name,
  technicalScore: r.technical_score || 0, financialScore: r.financial_score || 0, totalScore: r.total_score || 0,
  financialOffer: r.financial_offer || 0, deliveryTime: r.delivery_time, warrantyPeriod: r.warranty_period,
  strengths: r.strengths, weaknesses: r.weaknesses, recommendation: r.recommendation,
  analystName: r.analyst_name, analysisDate: r.analysis_date, status: r.status,
  notes: r.notes, createdAt: r.created_at,
})

const statusOptions = ["قيد التحليل", "مكتمل", "ملغي"]
const recommendationOptions = ["مرشح", "قيد التقييم", "غير مرشح"]
const statusConfig: Record<string, string> = {
  "قيد التحليل": "bg-warning/15 text-warning", "مكتمل": "bg-success/15 text-success",
  "ملغي": "bg-destructive/15 text-destructive",
}
const recConfig: Record<string, string> = {
  "مرشح": "bg-success/15 text-success", "قيد التقييم": "bg-warning/15 text-warning",
  "غير مرشح": "bg-destructive/15 text-destructive",
}

const emptyForm = {
  project_id: "", company_name: "", technical_score: "", financial_score: "",
  financial_offer: "", delivery_time: "", warranty_period: "",
  strengths: "", weaknesses: "", recommendation: "قيد التقييم",
  analyst_name: "", analysis_date: new Date().toISOString().split("T")[0],
  status: "قيد التحليل", notes: "",
}

export default function ITProjectProposalAnalysis() {
  const { data: projects = [] } = useITProjects()
  const qc = useQueryClient()

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["it-project-proposal-analysis"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_proposal_analysis").select("*").order("created_at", { ascending: false })


      if (error) throw error


      return (data || []).map(mapRow)
    },
  })

  const createMut = useMutation({
    mutationFn: async (p: Record<string, unknown>) => { const { error } = await supabase.from("it_project_proposal_analysis").insert(p as any); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-proposal-analysis"] }); toast.success("تم إنشاء التحليل") },
    onError: () => toast.error("فشل الإنشاء"),
  })
  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => { const { error } = await supabase.from("it_project_proposal_analysis").update({ ...p, updated_at: new Date().toISOString() }).eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-proposal-analysis"] }); toast.success("تم التحديث") },
    onError: () => toast.error("فشل التحديث"),
  })
  const deleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("it_project_proposal_analysis").delete().eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-proposal-analysis"] }); toast.success("تم الحذف") },
    onError: () => toast.error("فشل الحذف"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ProposalAnalysis | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formTab, setFormTab] = useState("basic")
  const [detail, setDetail] = useState<ProposalAnalysis | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProposalAnalysis | null>(null)

  const filtered = useMemo(() => items.filter(i => {
    if (search && !i.companyName.includes(search) && !i.analysisNumber.includes(search)) return false
    if (filterStatus && i.status !== filterStatus) return false
    return true
  }), [items, search, filterStatus])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))
  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormTab("basic"); setShowForm(true) }
  const openEdit = (a: ProposalAnalysis) => {
    setEditing(a); setForm({
      project_id: a.projectId || "", company_name: a.companyName,
      technical_score: String(a.technicalScore), financial_score: String(a.financialScore),
      financial_offer: String(a.financialOffer), delivery_time: a.deliveryTime || "",
      warranty_period: a.warrantyPeriod || "", strengths: a.strengths || "",
      weaknesses: a.weaknesses || "", recommendation: a.recommendation,
      analyst_name: a.analystName || "", analysis_date: a.analysisDate || "",
      status: a.status, notes: a.notes || "",
    }); setFormTab("basic"); setShowForm(true)
  }

  const calcTotal = () => {
    const t = Number(form.technical_score) || 0; const f = Number(form.financial_score) || 0
    return ((t * 0.6) + (f * 0.4)).toFixed(1)
  }

  const handleSave = async () => {
    if (!form.company_name.trim()) { toast.error("يرجى إدخال اسم الشركة"); return }
    const payload: Record<string, unknown> = {
      project_id: form.project_id || null, company_name: form.company_name,
      technical_score: Number(form.technical_score) || 0, financial_score: Number(form.financial_score) || 0,
      total_score: Number(calcTotal()), financial_offer: Number(form.financial_offer) || 0,
      delivery_time: form.delivery_time || null, warranty_period: form.warranty_period || null,
      strengths: form.strengths || null, weaknesses: form.weaknesses || null,
      recommendation: form.recommendation, analyst_name: form.analyst_name || null,
      analysis_date: form.analysis_date || null, status: form.status, notes: form.notes || null,
    }
    if (editing) await updateMut.mutateAsync({ id: editing.id, ...payload })
    else await createMut.mutateAsync(payload)
    setShowForm(false)
  }

  const handlePrint = (a: ProposalAnalysis) => {
    const w = window.open("", "_blank"); if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تحليل عرض - ${a.analysisNumber}</title>
    <style>body{font-family:Arial;padding:30px;font-size:11.5px;color:#333}h1{font-size:16px;text-align:center;color:#1a5c2e;border-bottom:2px solid #1a5c2e;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ccc;padding:5px 8px;text-align:right}th{background:#e8f5e9;font-weight:bold;color:#1a5c2e}.footer{margin-top:25px;font-size:10px;color:#888;text-align:center}</style></head><body>
    <h1>📊 تحليل ودراسة العرض</h1>
    <table><tr><th>العنصر</th><th>التفاصيل</th></tr>
    <tr><td>رقم التحليل</td><td>${a.analysisNumber}</td></tr><tr><td>الشركة</td><td>${a.companyName}</td></tr>
    <tr><td>التقييم الفني</td><td>${a.technicalScore}/100</td></tr><tr><td>التقييم المالي</td><td>${a.financialScore}/100</td></tr>
    <tr><td>المجموع</td><td>${a.totalScore}/100</td></tr><tr><td>العرض المالي</td><td>${a.financialOffer?.toLocaleString()} ر.س</td></tr>
    <tr><td>مدة التسليم</td><td>${a.deliveryTime || "-"}</td></tr><tr><td>التوصية</td><td>${a.recommendation}</td></tr>
    <tr><td>نقاط القوة</td><td>${a.strengths || "-"}</td></tr><tr><td>نقاط الضعف</td><td>${a.weaknesses || "-"}</td></tr>
    </table><p class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | جمعية أبناء</p></body></html>`)
    w.document.close(); w.print()
  }

  const total = items.length
  const analyzing = items.filter(i => i.status === "قيد التحليل").length
  const recommended = items.filter(i => i.recommendation === "مرشح").length

  return (
    <Layout title="تحليل ودراسة العروض">
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><BarChart3 className="h-6 w-6 text-info" /></div>
            <div><h1 className="text-2xl font-bold text-foreground">تحليل ودراسة العروض</h1>
              <p className="text-sm text-muted-foreground">تقييم ومقارنة عروض الشركات وترشيح الأفضل</p>
            </div>
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />تحليل عرض جديد</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="إجمالي التحليلات" value={total} icon={BarChart3} variant="primary" />
          <StatCard title="قيد التحليل" value={analyzing} icon={Clock} variant="warning" />
          <StatCard title="مرشحة" value={recommended} icon={Star} variant="success" />
        </div>

        <Card className="border-border/50"><CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="relative"><Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input placeholder="بحث..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} /></div>
            <Select value={filterStatus || EMPTY} onValueChange={v => setFilterStatus(v === EMPTY ? "" : v)}>
              <SelectTrigger><Filter className="h-4 w-4 ml-1" /><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent><SelectItem value={EMPTY}>الكل</SelectItem>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </CardContent></Card>

        <Card className="border-border/50"><CardContent className="p-0">
          {isLoading ? <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
          : filtered.length === 0 ? <div className="p-12 text-center"><BarChart3 className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد تحليلات</p></div>
          : <Table><TableHeader><TableRow>
              <TableHead className="text-right">الرقم</TableHead><TableHead className="text-right">الشركة</TableHead>
              <TableHead className="text-center">فني</TableHead><TableHead className="text-center">مالي</TableHead>
              <TableHead className="text-center">المجموع</TableHead><TableHead className="text-right">العرض المالي</TableHead>
              <TableHead className="text-center">التوصية</TableHead><TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-center w-[50px]">إجراءات</TableHead>
            </TableRow></TableHeader>
            <TableBody>{filtered.map(a => (
              <TableRow key={a.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetail(a)}>
                <TableCell className="font-mono text-xs">{a.analysisNumber}</TableCell>
                <TableCell className="font-medium text-sm">{a.companyName}</TableCell>
                <TableCell className="text-center"><div className="flex items-center gap-1 justify-center"><Progress value={a.technicalScore} className="h-2 w-12" /><span className="text-xs font-bold">{a.technicalScore}</span></div></TableCell>
                <TableCell className="text-center"><div className="flex items-center gap-1 justify-center"><Progress value={a.financialScore} className="h-2 w-12" /><span className="text-xs font-bold">{a.financialScore}</span></div></TableCell>
                <TableCell className="text-center font-bold text-sm">{a.totalScore}</TableCell>
                <TableCell className="text-sm">{a.financialOffer?.toLocaleString()} ر.س</TableCell>
                <TableCell className="text-center"><Badge className={cn("text-xs", recConfig[a.recommendation])}>{a.recommendation}</Badge></TableCell>
                <TableCell><Badge className={cn("text-xs", statusConfig[a.status])}>{a.status}</Badge></TableCell>
                <TableCell onClick={e => e.stopPropagation()}>
                  <RowActionsMenu onView={() => setDetail(a)} onEdit={() => openEdit(a)} onDelete={() => setDeleteTarget(a)} onPrint={() => handlePrint(a)} hide={["attachments"]} />
                </TableCell>
              </TableRow>
            ))}</TableBody></Table>}
        </CardContent></Card>

        {/* Form */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0" dir="rtl">
            <div className="dialog-header-brand px-6 py-3">
              <DialogHeader><DialogTitle className="text-white text-lg font-bold flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />{editing ? "تعديل التحليل" : "تحليل عرض جديد"}
              </DialogTitle></DialogHeader>
            </div>
            <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 overflow-hidden flex flex-col">
              <div className="px-6 pt-3"><FormTabs
                tabs={[
                  { id: "basic", label: "البيانات والتقييم", icon: BarChart3 },
                  { id: "details", label: "التحليل والتوصية", icon: TrendingUp },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
              /></div>
              <ScrollArea className="flex-1 px-6 py-4">
                <TabsContent value="basic" className="mt-0 space-y-4">
                  <h3 className="section-title flex items-center gap-2"><span className="section-number">1</span>بيانات العرض</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2"><Label>اسم الشركة <span className="text-destructive">*</span></Label><Input value={form.company_name} onChange={e => setField("company_name", e.target.value)} placeholder="اسم الشركة المقدمة للعرض" /></div>
                    <div><Label>المشروع المرتبط</Label>
                      <Select value={form.project_id || EMPTY} onValueChange={v => setField("project_id", v === EMPTY ? "" : v)}>
                        <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                        <SelectContent><SelectItem value={EMPTY}>بدون</SelectItem>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>العرض المالي (ر.س)</Label><Input type="number" value={form.financial_offer} onChange={e => setField("financial_offer", e.target.value)} placeholder="0" /></div>
                    <div><Label>التقييم الفني (من 100)</Label><Input type="number" min="0" max="100" value={form.technical_score} onChange={e => setField("technical_score", e.target.value)} placeholder="0" /></div>
                    <div><Label>التقييم المالي (من 100)</Label><Input type="number" min="0" max="100" value={form.financial_score} onChange={e => setField("financial_score", e.target.value)} placeholder="0" /></div>
                    <div className="col-span-2 bg-primary/5 rounded-lg p-3 text-center">
                      <span className="text-sm text-muted-foreground">المجموع الموزون (60% فني + 40% مالي): </span>
                      <span className="text-lg font-bold text-primary">{calcTotal()}/100</span>
                    </div>
                    <div><Label>مدة التسليم</Label><Input value={form.delivery_time} onChange={e => setField("delivery_time", e.target.value)} placeholder="مثال: 6 أشهر" /></div>
                    <div><Label>فترة الضمان</Label><Input value={form.warranty_period} onChange={e => setField("warranty_period", e.target.value)} placeholder="مثال: سنة" /></div>
                  </div>
                </TabsContent>
                <TabsContent value="details" className="mt-0 space-y-4">
                  <h3 className="section-title flex items-center gap-2"><span className="section-number">2</span>التحليل والتوصية</h3>
                  <div><Label>نقاط القوة</Label><Textarea value={form.strengths} onChange={e => setField("strengths", e.target.value)} rows={3} placeholder="نقاط قوة العرض المقدم" /></div>
                  <div><Label>نقاط الضعف</Label><Textarea value={form.weaknesses} onChange={e => setField("weaknesses", e.target.value)} rows={3} placeholder="نقاط ضعف العرض المقدم" /></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div><Label>التوصية</Label><Select value={form.recommendation} onValueChange={v => setField("recommendation", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{recommendationOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
                    <div><Label>الحالة</Label><Select value={form.status} onValueChange={v => setField("status", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
                    <div><Label>المحلل</Label><Input value={form.analyst_name} onChange={e => setField("analyst_name", e.target.value)} placeholder="اسم المحلل" /></div>
                    <div><Label>تاريخ التحليل</Label><Input type="date" value={form.analysis_date} onChange={e => setField("analysis_date", e.target.value)} /></div>
                  </div>
                  <div><Label>ملاحظات</Label><Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={2} placeholder="ملاحظات إضافية" /></div>
                </TabsContent>
              </ScrollArea>
            </Tabs>
            <div className="px-6 py-3 border-t border-border/50 flex justify-end gap-2 bg-background">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 ml-1 animate-spin" />}
                {editing ? "حفظ التعديلات" : "إنشاء التحليل"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Sheet open={!!detail} onOpenChange={o => !o && setDetail(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detail && <>
              <SheetHeader><SheetTitle className="text-lg font-bold flex items-center gap-2"><BarChart3 className="h-5 w-5 text-info" />{detail.companyName}</SheetTitle></SheetHeader>
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={cn("text-xs", statusConfig[detail.status])}>{detail.status}</Badge>
                  <Badge className={cn("text-xs", recConfig[detail.recommendation])}>{detail.recommendation}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">{detail.analysisNumber}</span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="bg-info/5 rounded-lg p-3"><p className="text-xs text-muted-foreground">فني</p><p className="text-lg font-bold text-info">{detail.technicalScore}</p></div>
                  <div className="bg-warning/5 rounded-lg p-3"><p className="text-xs text-muted-foreground">مالي</p><p className="text-lg font-bold text-warning">{detail.financialScore}</p></div>
                  <div className="bg-success/5 rounded-lg p-3"><p className="text-xs text-muted-foreground">المجموع</p><p className="text-lg font-bold text-success">{detail.totalScore}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">العرض المالي:</span><p className="font-medium">{detail.financialOffer?.toLocaleString()} ر.س</p></div>
                  <div><span className="text-muted-foreground">مدة التسليم:</span><p className="font-medium">{detail.deliveryTime || "-"}</p></div>
                  <div><span className="text-muted-foreground">فترة الضمان:</span><p className="font-medium">{detail.warrantyPeriod || "-"}</p></div>
                  <div><span className="text-muted-foreground">المحلل:</span><p className="font-medium">{detail.analystName || "-"}</p></div>
                </div>
                {detail.strengths && <div className="bg-success/5 border border-success/20 rounded-lg p-3"><p className="text-xs font-bold text-success mb-1">نقاط القوة</p><p className="text-sm">{detail.strengths}</p></div>}
                {detail.weaknesses && <div className="bg-destructive/5 border border-destructive/20 rounded-lg p-3"><p className="text-xs font-bold text-destructive mb-1">نقاط الضعف</p><p className="text-sm">{detail.weaknesses}</p></div>}
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => { setDetail(null); openEdit(detail) }}><Pencil className="h-4 w-4 ml-1" />تعديل</Button>
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => handlePrint(detail)}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
                </div>
              </div>
            </>}
          </SheetContent>
        </Sheet>

        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف التحليل" description={`هل أنت متأكد من حذف تحليل "${deleteTarget?.companyName}"؟`} onConfirm={() => { if (deleteTarget) { deleteMut.mutate(deleteTarget.id); setDeleteTarget(null) } }} variant="danger" />


      </div>
      </Layout>
  )
}
