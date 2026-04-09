import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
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
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { FileText, Plus, Search, Send, Clock, CheckCircle, XCircle, Loader2, Wand2, Building2, Phone, Mail, Calendar, DollarSign, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { useState, useMemo } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useITProjects, type ITProject } from "@/hooks/useITProjectsData"

interface RFQ {
  id: string; rfqNumber: string; projectId: string; companyName: string; contactPerson: string | null
  email: string | null; phone: string | null; sentDate: string | null; deadline: string | null
  status: string; technicalSpecs: string | null; financialOffer: number; technicalScore: number
  notes: string | null; createdAt: string
}

const mapRFQ = (r: any): RFQ => ({
  id: r.id, rfqNumber: r.rfq_number, projectId: r.project_id, companyName: r.company_name,
  contactPerson: r.contact_person, email: r.email, phone: r.phone, sentDate: r.sent_date,
  deadline: r.deadline, status: r.status, technicalSpecs: r.technical_specs,
  financialOffer: r.financial_offer || 0, technicalScore: r.technical_score || 0,
  notes: r.notes, createdAt: r.created_at,
})

const statusConfig: Record<string, string> = {
  "مرسل": "bg-info/15 text-info", "مستلم": "bg-warning/15 text-warning",
  "قيد التقييم": "bg-secondary/15 text-secondary", "مقبول": "bg-success/15 text-success",
  "مرفوض": "bg-destructive/15 text-destructive",
}

const EMPTY = "__none__"
const emptyForm = {
  project_id: "", company_name: "", contact_person: "", email: "", phone: "",
  sent_date: new Date().toISOString().split("T")[0], deadline: "", status: "مرسل",
  technical_specs: "", financial_offer: "", technical_score: "", notes: "",
}

export default function ITProjectRFQ() {
  const qc = useQueryClient()
  const { data: projects = [] } = useITProjects()
  const { data: rfqs = [], isLoading } = useQuery({
    queryKey: ["it-project-rfqs"],
    queryFn: async () => {
      const { data, error } = await supabase.from("it_project_rfqs").select("*").order("created_at", { ascending: false })


      if (error) throw error


      return (data || []).map(mapRFQ)
    },
  })

  const createMut = useMutation({
    mutationFn: async (p: Record<string, unknown>) => {
      const { error } = await supabase.from("it_project_rfqs").insert(p as any)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-rfqs"] }); toast.success("تم إنشاء طلب عرض السعر") },
    onError: () => toast.error("فشل الإنشاء"),
  })
  const updateMut = useMutation({
    mutationFn: async ({ id, ...p }: any) => {
      const { error } = await supabase.from("it_project_rfqs").update({ ...p, updated_at: new Date().toISOString() }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-rfqs"] }); toast.success("تم التحديث") },
    onError: () => toast.error("فشل التحديث"),
  })
  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("it_project_rfqs").delete().eq("id", id)
      if (error) throw error
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["it-project-rfqs"] }); toast.success("تم الحذف") },
    onError: () => toast.error("فشل الحذف"),
  })

  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<RFQ | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [deleteTarget, setDeleteTarget] = useState<RFQ | null>(null)
  const [detail, setDetail] = useState<RFQ | null>(null)

  const filtered = useMemo(() => rfqs.filter(r => {
    if (search && !r.companyName.includes(search) && !r.rfqNumber.includes(search)) return false
    if (filterStatus && r.status !== filterStatus) return false
    return true
  }), [rfqs, search, filterStatus])

  const setField = (k: string, v: string) => setForm(prev => ({ ...prev, [k]: v }))

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowForm(true) }
  const openEdit = (r: RFQ) => {
    setEditing(r)
    setForm({
      project_id: r.projectId, company_name: r.companyName, contact_person: r.contactPerson || "",
      email: r.email || "", phone: r.phone || "", sent_date: r.sentDate || "",
      deadline: r.deadline || "", status: r.status, technical_specs: r.technicalSpecs || "",
      financial_offer: String(r.financialOffer || ""), technical_score: String(r.technicalScore || ""),
      notes: r.notes || "",
    })
    setShowForm(true)
  }

  const handleSave = async () => {
    if (!form.company_name.trim()) { toast.error("يرجى إدخال اسم الشركة"); return }
    if (!form.project_id) { toast.error("يرجى اختيار المشروع"); return }
    const payload: Record<string, unknown> = {
      project_id: form.project_id, company_name: form.company_name, contact_person: form.contact_person || null,
      email: form.email || null, phone: form.phone || null, sent_date: form.sent_date || null,
      deadline: form.deadline || null, status: form.status, technical_specs: form.technical_specs || null,
      financial_offer: form.financial_offer ? Number(form.financial_offer) : 0,
      technical_score: form.technical_score ? Number(form.technical_score) : 0, notes: form.notes || null,
    }
    if (editing) await updateMut.mutateAsync({ id: editing.id, ...payload })
    else await createMut.mutateAsync(payload)
    setShowForm(false)
  }

  const getProjectName = (pid: string) => projects.find(p => p.id === pid)?.name || "-"

  const handlePrint = (r: RFQ) => {
    const proj = projects.find(p => p.id === r.projectId)
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>طلب عرض سعر</title>
    <style>body{font-family:'Traditional Arabic',Arial,sans-serif;padding:40px;font-size:14px;color:#333;line-height:1.8}
    h1{text-align:center;font-size:20px;text-decoration:underline;margin-bottom:30px}
    .header-row{display:flex;justify-content:space-between;margin-bottom:5px}
    .content{margin:20px 0;text-align:justify}
    .signature{margin-top:60px;font-weight:bold}
    @media print{body{padding:20px}}</style></head><body>
    <h1>طلب عرض سعر</h1>
    <div class="header-row"><span>السادة/ شركة ${r.companyName}</span><span>المحترمين</span></div>
    <p style="text-align:left">السلام عليكم ورحمة الله وبركاته،</p>
    <p style="text-align:center;font-weight:bold">تحية طيبة وبعد:</p>
    <p class="content">ترغب الجمعية الخيرية لرعاية للأيتام بإنشاء مشروع / ${proj?.name || "....................."}</p>
    <p class="content">وعليه برجاء التكرم بإرسال عرض سعر فني ومالي وفق المواصفات الفنية المرفقة، مع توضيح وكتابة التفاصيل الخاصة بكم من حيث العرض الفني والذي يحتوي على هيكلة المشروع والإطار الزمني للتنفيذ والمواصفات التقنية وصولا الى التدريب على استخدام البرنامج والدعم الفني، والعرض المالي بما يشمل من التكاليف المالية والدفعات وطرق السداد.</p>
    <p style="text-align:center">شاكرين ومقدرين حسن تعاونكم معنا</p>
    <p class="signature">مدير إدارة نظم المعلومات</p>
    <p style="font-size:11px;color:#888;margin-top:40px">رقم الطلب: ${r.rfqNumber} | تاريخ الإرسال: ${r.sentDate || "-"} | الموعد النهائي: ${r.deadline || "-"}</p>
    </body></html>`)
    w.document.close(); w.print()
  }

  return (
    <Layout title="طلبات عروض الأسعار">
      <div className="p-6 space-y-6" dir="rtl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><Send className="h-6 w-6 text-info" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">طلبات عروض الأسعار</h1>
              <p className="text-sm text-muted-foreground">مخاطبة الشركات التقنية وتقييم العروض</p>
            </div>
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="h-4 w-4 ml-1" />طلب عرض سعر جديد</Button>
        </div>

        {/* Filters */}
        <Card className="border-border/50"><CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالشركة أو الرقم..." className="pr-9" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <Select value={filterStatus || EMPTY} onValueChange={v => setFilterStatus(v === EMPTY ? "" : v)}>
              <SelectTrigger><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value={EMPTY}>جميع الحالات</SelectItem>
                {Object.keys(statusConfig).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent></Card>

        {/* Table */}
        <Card className="border-border/50"><CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center"><Loader2 className="h-8 w-8 mx-auto animate-spin text-muted-foreground" /></div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center"><Send className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" /><p className="text-muted-foreground">لا توجد طلبات عروض أسعار</p></div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الرقم</TableHead>
                  <TableHead className="text-right">المشروع</TableHead>
                  <TableHead className="text-right">الشركة</TableHead>
                  <TableHead className="text-right">تاريخ الإرسال</TableHead>
                  <TableHead className="text-right">الموعد النهائي</TableHead>
                  <TableHead className="text-right">العرض المالي</TableHead>
                  <TableHead className="text-center">الحالة</TableHead>
                  <TableHead className="text-center w-[50px]">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(r => (
                  <TableRow key={r.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setDetail(r)}>
                    <TableCell className="font-mono text-xs">{r.rfqNumber}</TableCell>
                    <TableCell className="text-sm">{getProjectName(r.projectId)}</TableCell>
                    <TableCell className="font-medium text-sm">{r.companyName}</TableCell>
                    <TableCell className="text-sm">{r.sentDate || "-"}</TableCell>
                    <TableCell className="text-sm">{r.deadline || "-"}</TableCell>
                    <TableCell className="text-sm">{r.financialOffer?.toLocaleString()} ر.س</TableCell>
                    <TableCell className="text-center"><Badge className={cn("text-xs", statusConfig[r.status])}>{r.status}</Badge></TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <RowActionsMenu onView={() => setDetail(r)} onEdit={() => openEdit(r)} onDelete={() => setDeleteTarget(r)} onPrint={() => handlePrint(r)} hide={["attachments"]} />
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
            <div className="px-5 py-3 shrink-0 border-b border-border/50" style={{ background: 'linear-gradient(135deg, hsl(var(--info) / 0.08), hsl(var(--primary) / 0.06))' }}>
              <DialogHeader><DialogTitle className="dialog-header-brand !p-0 !border-0 !bg-transparent !rounded-none"><Send />{editing ? "تعديل طلب عرض السعر" : "طلب عرض سعر جديد"}</DialogTitle></DialogHeader>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0 space-y-4">
              <div className="flex items-center gap-2"><span className="section-number">1</span><span className="section-title">بيانات المشروع والشركة</span></div>
              <div className="form-container">
                <div className="grid grid-cols-1 gap-3">
                  <div>
                    <Label className="form-field-label">المشروع *</Label>
                    <Select value={form.project_id || EMPTY} onValueChange={v => setField("project_id", v === EMPTY ? "" : v)}>
                      <SelectTrigger><SelectValue placeholder="اختر المشروع" /></SelectTrigger>
                      <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="form-field-label">اسم الشركة *</Label><Input value={form.company_name} onChange={e => setField("company_name", e.target.value)} placeholder="اسم الشركة التقنية" /></div>
                  <div><Label className="form-field-label">مسؤول التواصل</Label><Input value={form.contact_person} onChange={e => setField("contact_person", e.target.value)} /></div>
                  <div><Label className="form-field-label">البريد الإلكتروني</Label><Input type="email" value={form.email} onChange={e => setField("email", e.target.value)} /></div>
                  <div><Label className="form-field-label">رقم الهاتف</Label><Input value={form.phone} onChange={e => setField("phone", e.target.value)} /></div>
                </div>
              </div>

              <div className="flex items-center gap-2"><span className="section-number gold">2</span><span className="section-title gold">تفاصيل العرض</span></div>
              <div className="form-container gold">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="form-field-label">تاريخ الإرسال</Label><Input type="date" value={form.sent_date} onChange={e => setField("sent_date", e.target.value)} /></div>
                  <div><Label className="form-field-label">الموعد النهائي للاستلام</Label><Input type="date" value={form.deadline} onChange={e => setField("deadline", e.target.value)} /></div>
                  <div><Label className="form-field-label">العرض المالي (ر.س)</Label><Input type="number" value={form.financial_offer} onChange={e => setField("financial_offer", e.target.value)} placeholder="0" /></div>
                  <div><Label className="form-field-label">التقييم الفني (%)</Label><Input type="number" value={form.technical_score} onChange={e => setField("technical_score", e.target.value)} placeholder="0" /></div>
                </div>
                <div><Label className="form-field-label">الحالة</Label>
                  <Select value={form.status} onValueChange={v => setField("status", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{Object.keys(statusConfig).map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-2"><span className="section-number">3</span><span className="section-title">المواصفات والملاحظات</span></div>
              <div className="form-container">
                <div><Label className="form-field-label">المواصفات الفنية المطلوبة</Label><Textarea value={form.technical_specs} onChange={e => setField("technical_specs", e.target.value)} rows={3} placeholder="المواصفات الفنية المطلوبة في العرض" /></div>
                <div><Label className="form-field-label">ملاحظات</Label><Textarea value={form.notes} onChange={e => setField("notes", e.target.value)} rows={2} /></div>
              </div>
            </div>
            <div className="dialog-footer px-5 pb-4">
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} className="btn-brand-submit gap-1.5">
                {(createMut.isPending || updateMut.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "حفظ التعديلات" : "إرسال طلب عرض السعر"}
              </Button>
              <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <Sheet open={!!detail} onOpenChange={o => !o && setDetail(null)}>
          <SheetContent side="left" className="w-full sm:max-w-xl overflow-y-auto" dir="rtl">
            {detail && (<>
              <SheetHeader><SheetTitle className="text-lg font-bold flex items-center gap-2"><Send className="h-5 w-5 text-info" />{detail.companyName}</SheetTitle></SheetHeader>
              <div className="mt-4 space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge className={cn("text-xs", statusConfig[detail.status])}>{detail.status}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">{detail.rfqNumber}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-muted-foreground">المشروع:</span><p className="font-medium">{getProjectName(detail.projectId)}</p></div>
                  <div><span className="text-muted-foreground">مسؤول التواصل:</span><p className="font-medium">{detail.contactPerson || "-"}</p></div>
                  <div><span className="text-muted-foreground">البريد:</span><p className="font-medium">{detail.email || "-"}</p></div>
                  <div><span className="text-muted-foreground">الهاتف:</span><p className="font-medium">{detail.phone || "-"}</p></div>
                  <div><span className="text-muted-foreground">تاريخ الإرسال:</span><p className="font-medium">{detail.sentDate || "-"}</p></div>
                  <div><span className="text-muted-foreground">الموعد النهائي:</span><p className="font-medium">{detail.deadline || "-"}</p></div>
                  <div><span className="text-muted-foreground">العرض المالي:</span><p className="font-medium">{detail.financialOffer?.toLocaleString()} ر.س</p></div>
                  <div><span className="text-muted-foreground">التقييم الفني:</span><p className="font-medium">{detail.technicalScore}%</p></div>
                </div>
                {detail.technicalSpecs && <div><p className="text-xs font-bold text-muted-foreground mb-1">المواصفات الفنية</p><p className="text-sm">{detail.technicalSpecs}</p></div>}
                {detail.notes && <div><p className="text-xs font-bold text-muted-foreground mb-1">ملاحظات</p><p className="text-sm">{detail.notes}</p></div>}
                <div className="flex gap-2 pt-2">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => { setDetail(null); openEdit(detail) }}>تعديل</Button>
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => handlePrint(detail)}>طباعة</Button>
                </div>
              </div>
            </>)}
          </SheetContent>
        </Sheet>

        <ConfirmDialog open={!!deleteTarget} onOpenChange={o => !o && setDeleteTarget(null)} title="حذف طلب عرض السعر" description={`هل أنت متأكد من حذف طلب "${deleteTarget?.companyName}"؟`} onConfirm={() => { if (deleteTarget) deleteMut.mutateAsync(deleteTarget.id); setDeleteTarget(null) }} variant="danger" />


      </div>
      </Layout>
  )
}
