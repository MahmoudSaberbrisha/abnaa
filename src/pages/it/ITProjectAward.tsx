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
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  Award, Plus, Search, Filter, Loader2, Printer, Pencil,
  CheckCircle, Clock, DollarSign, Building2, FileText, Eye, Send, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useITProjects } from "@/hooks/useITProjectsData"

const EMPTY = "__none__"

interface ProjectAward {
  id: string; awardNumber: string; projectId: string | null; companyName: string
  awardDate: string | null; contractValue: number; contractDuration: string | null
  scopeOfWork: string | null; termsAndConditions: string | null; paymentTerms: string | null
  approvedBy: string | null; approvalDate: string | null; notificationDate: string | null
  notificationMethod: string | null; companyResponse: string; status: string
  notes: string | null; createdAt: string
}

const mapRow = (r: any): ProjectAward => ({
  id: r.id, awardNumber: r.award_number, projectId: r.project_id, companyName: r.company_name,
  awardDate: r.award_date, contractValue: r.contract_value || 0, contractDuration: r.contract_duration,
  scopeOfWork: r.scope_of_work, termsAndConditions: r.terms_and_conditions, paymentTerms: r.payment_terms,
  approvedBy: r.approved_by, approvalDate: r.approval_date, notificationDate: r.notification_date,
  notificationMethod: r.notification_method, companyResponse: r.company_response,
  status: r.status, notes: r.notes, createdAt: r.created_at,
})

const statusOptions = ["قيد التعميد", "معتمد", "تم الإبلاغ", "تم القبول", "مرفوض"]
const responseOptions = ["بانتظار الرد", "تم القبول", "تم الرفض"]
const notificationMethods = ["خطاب رسمي", "بريد إلكتروني", "اجتماع مباشر"]
const statusConfig: Record<string, string> = {
  "قيد التعميد": "bg-warning/15 text-warning", "معتمد": "bg-info/15 text-info",
  "تم الإبلاغ": "bg-secondary/15 text-secondary-foreground", "تم القبول": "bg-success/15 text-success",
  "مرفوض": "bg-destructive/15 text-destructive",
}
const responseConfig: Record<string, string> = {
  "بانتظار الرد": "bg-warning/15 text-warning", "تم القبول": "bg-success/15 text-success",
  "تم الرفض": "bg-destructive/15 text-destructive",
}

const emptyForm = {
  project_id: "", company_name: "", award_date: new Date().toISOString().split("T")[0],
  contract_value: "", contract_duration: "", scope_of_work: "", terms_and_conditions: "",
  payment_terms: "", approved_by: "", approval_date: "", notification_date: "",
  notification_method: "خطاب رسمي", company_response: "بانتظار الرد",
  status: "قيد التعميد", notes: "",
}

export default function ITProjectAward() {
  const { data: projects = [] } = useITProjects()
  const qc = useQueryClient()

  const { data: items = [], isLoading } = useQuery({
    queryKey: ["it-project-awards"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_awards").select("*").order("created_at", { ascending: false })


      if (error) throw error


      return (data || []).map(mapRow)
    },
  })

  const createMut = useMutation({
    mutationFn: async (p: Record<string, unknown>) => { const { error } = await supabase.from("it_project_awards").insert(p as any); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-awards"] }); toast.success("تم إنشاء التعميد") },
    onError: () => toast.error("فشل الإنشاء"),
  })
  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => { const { error } = await supabase.from("it_project_awards").update({ ...p, updated_at: new Date().toISOString() }).eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-awards"] }); toast.success("تم التحديث") },
    onError: () => toast.error("فشل التحديث"),
  })
  const deleteMut = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("it_project_awards").delete().eq("id", id); if (error) throw error },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-awards"] }); toast.success("تم الحذف") },
    onError: () => toast.error("فشل الحذف"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<ProjectAward | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formTab, setFormTab] = useState("basic")
  const [detail, setDetail] = useState<ProjectAward | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProjectAward | null>(null)

  const filtered = useMemo(() => items.filter(i => {
    if (search && !i.companyName.includes(search) && !i.awardNumber.includes(search)) return false
    if (filterStatus && i.status !== filterStatus) return false
    return true
  }), [items, search, filterStatus])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))
  const openCreate = () => { setEditing(null); setForm(emptyForm); setFormTab("basic"); setShowForm(true) }
  const openEdit = (a: ProjectAward) => {
    setEditing(a); setForm({
      project_id: a.projectId || "", company_name: a.companyName, award_date: a.awardDate || "",
      contract_value: String(a.contractValue || ""), contract_duration: a.contractDuration || "",
      scope_of_work: a.scopeOfWork || "", terms_and_conditions: a.termsAndConditions || "",
      payment_terms: a.paymentTerms || "", approved_by: a.approvedBy || "",
      approval_date: a.approvalDate || "", notification_date: a.notificationDate || "",
      notification_method: a.notificationMethod || "خطاب رسمي",
      company_response: a.companyResponse, status: a.status, notes: a.notes || "",
    }); setFormTab("basic"); setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.company_name.trim()) { toast.error("يرجى إدخال اسم الشركة"); return }
    const payload: Record<string, unknown> = {
      project_id: form.project_id || null, company_name: form.company_name,
      award_date: form.award_date || null, contract_value: Number(form.contract_value) || 0,
      contract_duration: form.contract_duration || null, scope_of_work: form.scope_of_work || null,
      terms_and_conditions: form.terms_and_conditions || null, payment_terms: form.payment_terms || null,
      approved_by: form.approved_by || null, approval_date: form.approval_date || null,
      notification_date: form.notification_date || null, notification_method: form.notification_method || null,
      company_response: form.company_response, status: form.status, notes: form.notes || null,
    }
    if (editing) await updateMut.mutateAsync({ id: editing.id, ...payload })
    else await createMut.mutateAsync(payload)
    setShowForm(false)
  }

  const handlePrint = (a: ProjectAward) => {
    const w = window.open("", "_blank"); if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>تعميد - ${a.awardNumber}</title>
    <style>body{font-family:Arial;padding:30px;font-size:11.5px;color:#333}h1{font-size:16px;text-align:center;color:#1a5c2e;border-bottom:2px solid #1a5c2e;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #ccc;padding:5px 8px;text-align:right}th{background:#e8f5e9;font-weight:bold;color:#1a5c2e}.footer{margin-top:25px;font-size:10px;color:#888;text-align:center}</style></head><body>
    <h1>🏆 خطاب التعميد</h1>
    <table><tr><th>العنصر</th><th>التفاصيل</th></tr>
    <tr><td>رقم التعميد</td><td>${a.awardNumber}</td></tr><tr><td>الشركة</td><td>${a.companyName}</td></tr>
    <tr><td>قيمة العقد</td><td>${a.contractValue?.toLocaleString()} ر.س</td></tr>
    <tr><td>مدة العقد</td><td>${a.contractDuration || "-"}</td></tr>
    <tr><td>نطاق العمل</td><td>${a.scopeOfWork || "-"}</td></tr>
    <tr><td>شروط الدفع</td><td>${a.paymentTerms || "-"}</td></tr>
    <tr><td>المعتمد</td><td>${a.approvedBy || "-"}</td></tr>
    <tr><td>طريقة الإبلاغ</td><td>${a.notificationMethod || "-"}</td></tr>
    <tr><td>رد الشركة</td><td>${a.companyResponse}</td></tr>
    </table><p class="footer">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | جمعية أبناء</p></body></html>`)
    w.document.close(); w.print()
  }

  const total = items.length
  const pending = items.filter(i => i.status === "قيد التعميد").length
  const accepted = items.filter(i => i.companyResponse === "تم القبول").length

  return (
    <Layout title="التعميد">
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><Award className="h-6 w-6 text-info" /></div>
            <div><h1 className="text-2xl font-bold text-foreground">التعميد</h1>
              <p className="text-sm text-muted-foreground">تعميد الشركات بقبول عروضها والبدء في التنفيذ</p>
            </div>
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />تعميد جديد</Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard title="إجمالي التعميدات" value={total} icon={Award} variant="primary" />
          <StatCard title="قيد التعميد" value={pending} icon={Clock} variant="warning" />
          <StatCard title="تم القبول" value={accepted} icon={CheckCircle} variant="success" />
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
          : filtered.length === 0 ? <div className="p-12 text-center"><Award className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد تعميدات</p></div>
          : <Table><TableHeader><TableRow>
              <TableHead className="text-right">الرقم</TableHead><TableHead className="text-right">الشركة</TableHead>
              <TableHead className="text-right">قيمة العقد</TableHead><TableHead className="text-right">المدة</TableHead>
              <TableHead className="text-center">رد الشركة</TableHead><TableHead className="text-right">الحالة</TableHead>
              <TableHead className="text-center w-[50px]">إجراءات</TableHead>
            </TableRow></TableHeader>
            <TableBody>{filtered.map(a => (
              <TableRow key={a.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetail(a)}>
                <TableCell className="font-mono text-xs">{a.awardNumber}</TableCell>
                <TableCell className="font-medium text-sm">{a.companyName}</TableCell>
                <TableCell className="text-sm">{a.contractValue?.toLocaleString()} ر.س</TableCell>
                <TableCell className="text-sm">{a.contractDuration || "-"}</TableCell>
                <TableCell className="text-center"><Badge className={cn("text-xs", responseConfig[a.companyResponse])}>{a.companyResponse}</Badge></TableCell>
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
                <Award className="h-5 w-5" />{editing ? "تعديل التعميد" : "تعميد جديد"}
              </DialogTitle></DialogHeader>
            </div>
            <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 overflow-hidden flex flex-col">
              <div className="px-6 pt-3"><FormTabs
                tabs={[
                  { id: "basic", label: "بيانات التعميد", icon: Award },
                  { id: "terms", label: "الشروط والأحكام", icon: FileText },
                  { id: "notification", label: "الإبلاغ والرد", icon: Send },
                ] as FormTabItem[]}
                activeTab={formTab}
                onTabChange={setFormTab}
              /></div>
              <ScrollArea className="flex-1 px-6 py-4">
                <TabsContent value="basic" className="mt-0 space-y-4">
                  <h3 className="section-title flex items-center gap-2"><span className="section-number">1</span>بيانات التعميد</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2"><Label>اسم الشركة <span className="text-destructive">*</span></Label><Input value={form.company_name} onChange={e => setField("company_name", e.target.value)} placeholder="الشركة المعمدة" /></div>
                    <div><Label>المشروع المرتبط</Label>
                      <Select value={form.project_id || EMPTY} onValueChange={v => setField("project_id", v === EMPTY ? "" : v)}>
                        <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                        <SelectContent><SelectItem value={EMPTY}>بدون</SelectItem>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div><Label>تاريخ التعميد</Label><Input type="date" value={form.award_date} onChange={e => setField("award_date", e.target.value)} /></div>
                    <div><Label>قيمة العقد (ر.س)</Label><Input type="number" value={form.contract_value} onChange={e => setField("contract_value", e.target.value)} placeholder="0" /></div>
                    <div><Label>مدة العقد</Label><Input value={form.contract_duration} onChange={e => setField("contract_duration", e.target.value)} placeholder="مثال: 6 أشهر" /></div>
                    <div className="col-span-2"><Label>نطاق العمل</Label><Textarea value={form.scope_of_work} onChange={e => setField("scope_of_work", e.target.value)} rows={3} placeholder="تفاصيل نطاق العمل المطلوب" /></div>
                    <div><Label>المعتمد</Label><Input value={form.approved_by} onChange={e => setField("approved_by", e.target.value)} placeholder="اسم صاحب الصلاحية" /></div>
                    <div><Label>تاريخ الاعتماد</Label><Input type="date" value={form.approval_date} onChange={e => setField("approval_date", e.target.value)} /></div>
                  </div>
                </TabsContent>
                <TabsContent value="terms" className="mt-0 space-y-4">
                  <h3 className="section-title flex items-center gap-2"><span className="section-number">2</span>الشروط والأحكام</h3>
                  <div><Label>الشروط والأحكام</Label><Textarea value={form.terms_and_conditions} onChange={e => setField("terms_and_conditions", e.target.value)} rows={4} placeholder="الشروط والأحكام التعاقدية" /></div>
                  <div><Label>شروط الدفع</Label><Textarea value={form.payment_terms} onChange={e => setField("payment_terms", e.target.value)} rows={3} placeholder="آلية وجدول الدفعات" /></div>
                  <div><Label>الحالة</Label><Select value={form.status} onValueChange={v => setField("status", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{statusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
                </TabsContent>
                <TabsContent value="notification" className="mt-0 space-y-4">
                  <h3 className="section-title flex items-center gap-2"><span className="section-number">3</span>الإبلاغ والرد</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div><Label>تاريخ الإبلاغ</Label><Input type="date" value={form.notification_date} onChange={e => setField("notification_date", e.target.value)} /></div>
                    <div><Label>طريقة الإبلاغ</Label><Select value={form.notification_method} onValueChange={v => setField("notification_method", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{notificationMethods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent></Select></div>
                    <div><Label>رد الشركة</Label><Select value={form.company_response} onValueChange={v => setField("company_response", v)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{responseOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
                  </div>
                  <div><Label>ملاحظات</Label><Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={3} placeholder="ملاحظات إضافية" /></div>
                </TabsContent>
              </ScrollArea>
            </Tabs>
            <div className="px-6 py-3 border-t border-border/50 flex justify-end gap-2 bg-background">
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 ml-1 animate-spin" />}
                {editing ? "حفظ التعديلات" : "إنشاء التعميد"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Sheet open={!!detail} onOpenChange={o => !o && setDetail(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detail && <>
              <SheetHeader><SheetTitle className="text-lg font-bold flex items-center gap-2"><Award className="h-5 w-5 text-info" />{detail.companyName}</SheetTitle></SheetHeader>
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={cn("text-xs", statusConfig[detail.status])}>{detail.status}</Badge>
                  <Badge className={cn("text-xs", responseConfig[detail.companyResponse])}>{detail.companyResponse}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">{detail.awardNumber}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">قيمة العقد:</span><p className="font-medium">{detail.contractValue?.toLocaleString()} ر.س</p></div>
                  <div><span className="text-muted-foreground">مدة العقد:</span><p className="font-medium">{detail.contractDuration || "-"}</p></div>
                  <div><span className="text-muted-foreground">المعتمد:</span><p className="font-medium">{detail.approvedBy || "-"}</p></div>
                  <div><span className="text-muted-foreground">تاريخ التعميد:</span><p className="font-medium">{detail.awardDate || "-"}</p></div>
                  <div><span className="text-muted-foreground">طريقة الإبلاغ:</span><p className="font-medium">{detail.notificationMethod || "-"}</p></div>
                  <div><span className="text-muted-foreground">تاريخ الإبلاغ:</span><p className="font-medium">{detail.notificationDate || "-"}</p></div>
                </div>
                {detail.scopeOfWork && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">نطاق العمل</p><p className="text-sm">{detail.scopeOfWork}</p></div>}
                {detail.termsAndConditions && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">الشروط والأحكام</p><p className="text-sm">{detail.termsAndConditions}</p></div>}
                {detail.paymentTerms && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs font-bold text-muted-foreground mb-1">شروط الدفع</p><p className="text-sm">{detail.paymentTerms}</p></div>}
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => { setDetail(null); openEdit(detail) }}><Pencil className="h-4 w-4 ml-1" />تعديل</Button>
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => handlePrint(detail)}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
                </div>
              </div>
            </>}
          </SheetContent>
        </Sheet>

        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف التعميد" description={`هل أنت متأكد من حذف تعميد "${deleteTarget?.companyName}"؟`} onConfirm={() => { if (deleteTarget) { deleteMut.mutate(deleteTarget.id); setDeleteTarget(null) } }} variant="danger" />


      </div>
      </Layout>
  )
}
