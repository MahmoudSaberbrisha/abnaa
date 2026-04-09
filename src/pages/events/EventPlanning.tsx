import { useState, useRef } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Plus, Sparkles, Loader2, ClipboardList, CheckCircle2, Clock, XCircle, DollarSign, Search, Printer, Download, Edit, Trash2, Send, Calendar, MapPin, Users, FileText, Target } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { EventWorkflowMap } from "@/components/events/EventWorkflowMap"
import { useEventPlans, useCreateEventPlan, useUpdateEventPlan, useDeleteEventPlan, useEventRequests, useEventsAI, useEventsStats } from "@/hooks/useEventsData"
import type { EventPlan } from "@/hooks/useEventsData"
import { printEventPlan } from "@/utils/eventsPrintTemplates"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import ReactMarkdown from "react-markdown"
import { toast } from "@/components/ui/sonner"
import { useNavigate } from "react-router-dom"

export default function EventPlanning() {
  const navigate = useNavigate()
  const { data: plans, isLoading } = useEventPlans()
  const { data: requests } = useEventRequests()
  const createPlan = useCreateEventPlan()
  const updatePlan = useUpdateEventPlan()
  const deletePlan = useDeleteEventPlan()
  const eventsAI = useEventsAI()
  const stats = useEventsStats()
  const [showNew, setShowNew] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editItem, setEditItem] = useState<EventPlan | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTitle, setAiTitle] = useState("")
  const [selected, setSelected] = useState<EventPlan | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const newFormRef = useRef<HTMLFormElement>(null)

  const approvedRequests = requests?.filter(r => r.approval_status === "معتمد") || []
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)
  const selectedRequest = approvedRequests.find(r => r.id === selectedRequestId)

  const handleRequestChange = (requestId: string) => {
    setSelectedRequestId(requestId === "none" ? null : requestId)
    const form = newFormRef.current
    if (!form) return
    const req = approvedRequests.find(r => r.id === requestId)
    if (req) {
      const setField = (name: string, value: string) => {
        const el = form.querySelector(`[name="${name}"]`) as HTMLInputElement | HTMLTextAreaElement | null
        if (el) { el.value = value; el.dispatchEvent(new Event("input", { bubbles: true })) }
      }
      setField("title", req.title)
      setField("eventDate", req.event_date)
      setField("venue", req.preferred_venue || "")
      setField("budget", String(req.estimated_budget || 0))
    } else {
      // Clear fields if "none" selected
      const clearField = (name: string, def = "") => {
        const el = form.querySelector(`[name="${name}"]`) as HTMLInputElement | HTMLTextAreaElement | null
        if (el) { el.value = def; el.dispatchEvent(new Event("input", { bubbles: true })) }
      }
      clearField("title"); clearField("eventDate"); clearField("venue"); clearField("budget", "0")
    }
  }

  const filtered = plans?.filter(p => {
    if (statusFilter !== "all" && p.approval_status !== statusFilter) return false
    if (!search) return true
    return p.title.includes(search) || p.plan_number.includes(search) || p.coordinator_name?.includes(search)
  })

  const runAI = async (type: string, context: Record<string, unknown>, title: string) => {
    setAiLoading(true); setShowAI(true); setAiResult(""); setAiTitle(title)
    try {
      const result = await eventsAI.mutateAsync({ type: type as any, context })
      setAiResult(result?.suggestion || "لم يتم الحصول على نتائج")
    } catch { setAiResult("حدث خطأ أثناء المعالجة") }
    finally { setAiLoading(false) }
  }

  const handleAIPlan = (plan?: EventPlan | null) => {
    const p = plan || selected
    runAI("generate_plan", {
      title: p?.title || "فعالية جديدة", eventType: "لقاء",
      date: p?.event_date || new Date().toISOString().split("T")[0],
      duration: "يوم واحد", attendees: 50, venue: p?.venue || "قاعة رئيسية",
    }, "خطة تشغيل ذكية")
  }

  const handleAICost = (plan?: EventPlan | null) => {
    const p = plan || selected
    runAI("estimate_cost", {
      eventType: "لقاء", attendees: 50, duration: "يوم واحد",
      venueType: "داخلي", hospitality: true, transportation: false,
      accommodation: false, budgetLimit: p?.estimated_total || 50000,
    }, "تقدير التكلفة الذكي")
  }

  const handleExportCSV = () => {
    if (!filtered?.length) { toast.info("لا توجد بيانات للتصدير"); return }
    const headers = ["الرقم","العنوان","التاريخ","المكان","المنسق","الميزانية","الحالة"]
    const rows = filtered.map(p => [p.plan_number, p.title, p.event_date, p.venue || "", p.coordinator_name || "", p.estimated_total, p.approval_status])
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `خطط_الفعاليات_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url); toast.success("تم تصدير البيانات")
  }

  const handlePrint = (plan?: EventPlan | null) => {
    const p = plan || selected
    if (!p) return
    printEventPlan(p)
  }

  const canDelete = (p: EventPlan) => p.approval_status === "مسودة" || p.approval_status === "مرفوض"

  const handleSubmitForApproval = (id: string) => updatePlan.mutate({ id, approval_status: "بانتظار", status: "بانتظار" })

  const handleReject = () => {
    if (!rejectId) return
    updatePlan.mutate({ id: rejectId, approval_status: "مرفوض", status: "مرفوضة" }, { onSuccess: () => { setRejectId(null); setRejectReason("") } })
  }

  return (
    <Layout title="خطط التشغيل (Run Sheet)" subtitle="إعداد خطط تشغيل الفعاليات مع تقدير التكاليف والاعتماد">
      <div className="space-y-6">
        <EventWorkflowMap activeStage="planning" stats={{ requests: stats.pendingRequests, planning: stats.pendingPlans, operations: stats.activeOperations, procurement: stats.totalPurchases, evaluation: stats.totalEvaluations }} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الخطط" value={plans?.length || 0} icon={ClipboardList} variant="blue" />
          <StatCard title="بانتظار الاعتماد" value={plans?.filter(p => p.approval_status === "بانتظار").length || 0} icon={Clock} variant="yellow" />
          <StatCard title="معتمدة" value={plans?.filter(p => p.approval_status === "معتمد").length || 0} icon={CheckCircle2} variant="green" />
          <StatCard title="إجمالي الميزانيات" value={`${(plans?.reduce((s, p) => s + (p.estimated_total || 0), 0) || 0).toLocaleString()} ر.س`} icon={DollarSign} variant="peach" />
        </div>

        <div className="flex justify-between items-center gap-3 flex-wrap">
          <div className="flex gap-2 items-center flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم، العنوان، المنسق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="بانتظار">بانتظار</SelectItem>
                <SelectItem value="معتمد">معتمد</SelectItem>
                <SelectItem value="مرفوض">مرفوض</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4 ml-1" /> خطة تشغيل جديدة</Button>
          </div>
        </div>

        {isLoading ? <Skeleton className="h-64 rounded-xl" /> : (
          <Card className="shadow-elegant"><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">الرقم</TableHead>
                <TableHead className="text-right">العنوان</TableHead>
                <TableHead className="text-right">الفعالية</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">المكان</TableHead>
                <TableHead className="text-right">المنسق</TableHead>
                <TableHead className="text-right">الميزانية</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered?.map(p => (
                  <TableRow key={p.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelected(p)}>
                    <TableCell className="font-mono text-primary text-xs">{p.plan_number}</TableCell>
                    <TableCell className="text-sm font-medium">{p.title}</TableCell>
                    <TableCell className="text-xs">{(p as any).event_request?.title || "—"}</TableCell>
                    <TableCell className="text-xs">{p.event_date}</TableCell>
                    <TableCell className="text-xs">{p.venue || "—"}</TableCell>
                    <TableCell className="text-xs">{p.coordinator_name || "—"}</TableCell>
                    <TableCell className="text-xs font-mono">{p.estimated_total?.toLocaleString()} ر.س</TableCell>
                    <TableCell><Badge variant={p.approval_status === "معتمد" ? "default" : "secondary"}>{p.approval_status}</Badge></TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setSelected(p)}
                        onEdit={() => { setEditItem(p); setShowEdit(true) }}
                        onDelete={canDelete(p) ? () => setDeleteId(p.id) : undefined}
                        onPrint={() => handlePrint(p)}
                        printConfig={{
                          title: `خطة تشغيل - ${p.plan_number}`,
                          formCode: p.plan_number,
                          getContentHTML: () => `<p><strong>${p.title}</strong></p><p>التاريخ: ${p.event_date}</p><p>المكان: ${p.venue || "—"}</p><p>الميزانية: ${p.estimated_total?.toLocaleString()} ر.س</p>`,
                        }}
                        extraActions={[
                          ...(p.approval_status === "مسودة" ? [{ label: "تقديم للاعتماد", icon: <Send className="h-3.5 w-3.5" />, onClick: () => handleSubmitForApproval(p.id) }] : []),
                          ...(p.approval_status === "بانتظار" ? [
                            { label: "اعتماد", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => updatePlan.mutate({ id: p.id, approval_status: "معتمد", status: "معتمدة" }) },
                            { label: "رفض", icon: <XCircle className="h-3.5 w-3.5" />, onClick: () => setRejectId(p.id), destructive: true },
                          ] : []),
                          ...(p.approval_status === "معتمد" ? [{ label: "إنشاء عملية ميدانية", icon: <ClipboardList className="h-3.5 w-3.5" />, onClick: () => navigate("/events/operations") }] : []),
                        ]}
                        hide={canDelete(p) ? [] : ["delete"]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {(!filtered || filtered.length === 0) && <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد خطط</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        )}

        {/* نموذج خطة جديدة */}
        <Dialog open={showNew} onOpenChange={(v) => { setShowNew(v); if (!v) setSelectedRequestId(null) }}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto p-0 gap-0" dir="rtl">
            <div className="px-6 py-3 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader>
                <DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                  <FileText className="h-5 w-5" /> خطة تشغيل جديدة
                </DialogTitle>
              </DialogHeader>
              <FormAIAssistant
                formType="event_plan"
                onFillFields={(fields) => {
                  const form = newFormRef.current
                  if (!form) return
                  Object.entries(fields).forEach(([key, val]) => {
                    const el = form.querySelector(`[name="${key}"]`) as HTMLInputElement | HTMLTextAreaElement | null
                    if (el) { el.value = val; el.dispatchEvent(new Event("input", { bubbles: true })) }
                  })
                }}
              />
            </div>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              createPlan.mutate({
                title: fd.get("title") as string,
                event_date: fd.get("eventDate") as string,
                event_request_id: fd.get("eventRequestId") as string || undefined,
                venue: fd.get("venue") as string || undefined,
                venue_address: fd.get("venueAddress") as string || undefined,
                coordinator_name: fd.get("coordinator") as string || undefined,
                coordinator_phone: fd.get("coordPhone") as string || undefined,
                estimated_total: parseFloat(fd.get("budget") as string) || 0,
                contingency_plans: fd.get("contingency") as string || undefined,
                notes: fd.get("notes") as string || undefined,
              }, { onSuccess: () => setShowNew(false) })
            }} className="p-5 space-y-4" ref={newFormRef}>
              {/* اختيار الفعالية المرتبطة */}
              <div className="space-y-1.5">
                <Label className="font-bold">الفعالية المرتبطة</Label>
                <Select name="eventRequestId" value={selectedRequestId || "none"} onValueChange={handleRequestChange}>
                  <SelectTrigger><SelectValue placeholder="اختر فعالية معتمدة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— بدون ربط (خطة مستقلة) —</SelectItem>
                    {approvedRequests.map(r => <SelectItem key={r.id} value={r.id}>{r.request_number} - {r.title}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {/* بيانات الفعالية - مسحوبة من الطلب */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs font-bold text-muted-foreground px-2">
                    {selectedRequest ? "🔒 بيانات الفعالية (من الطلب)" : "بيانات الفعالية"}
                  </span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5 col-span-2">
                    <Label>عنوان الخطة *</Label>
                    <Input name="title" required readOnly={!!selectedRequest} className={selectedRequest ? "bg-muted cursor-not-allowed" : ""} />
                    {selectedRequest && <p className="text-[10px] text-muted-foreground">مسحوب من الطلب</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>الحضور المتوقع</Label>
                    <Input value={selectedRequest?.expected_attendees?.toString() || "—"} readOnly className="bg-muted cursor-not-allowed" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>التاريخ *</Label>
                    <Input name="eventDate" type="date" required readOnly={!!selectedRequest} className={selectedRequest ? "bg-muted cursor-not-allowed" : ""} />
                    {selectedRequest && <p className="text-[10px] text-muted-foreground">مسحوب من الطلب</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>المكان</Label>
                    <Input name="venue" readOnly={!!selectedRequest} className={selectedRequest ? "bg-muted cursor-not-allowed" : ""} />
                    {selectedRequest && <p className="text-[10px] text-muted-foreground">مسحوب من الطلب</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>الميزانية التقديرية</Label>
                    <Input name="budget" type="number" defaultValue={0} readOnly={!!selectedRequest} className={selectedRequest ? "bg-muted cursor-not-allowed" : ""} />
                    {selectedRequest && <p className="text-[10px] text-muted-foreground">مسحوب من الطلب</p>}
                  </div>
                </div>
              </div>

              {/* بيانات التشغيل - يملأها المنسق */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs font-bold text-primary px-2">✏️ بيانات التشغيل</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5"><Label>المنسق</Label><Input name="coordinator" /></div>
                  <div className="space-y-1.5"><Label>هاتف المنسق</Label><Input name="coordPhone" /></div>
                  <div className="space-y-1.5"><Label>عنوان المكان</Label><Input name="venueAddress" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5"><Label>خطط الطوارئ البديلة</Label><Textarea name="contingency" placeholder="ماذا لو حدث تأخير أو إلغاء..." rows={2} /></div>
                  <div className="space-y-1.5"><Label>ملاحظات</Label><Textarea name="notes" rows={2} /></div>
                </div>
              </div>
              <Button type="submit" className="w-full btn-primary" disabled={createPlan.isPending}>
                {createPlan.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />} إنشاء الخطة
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* تعديل */}
        {editItem && (
          <Dialog open={showEdit} onOpenChange={v => { if (!v) { setShowEdit(false); setEditItem(null) } }}>
            <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto p-0 gap-0" dir="rtl">
              <div className="px-6 py-3" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
                <DialogHeader><DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2"><Edit className="h-5 w-5" /> تعديل خطة التشغيل</DialogTitle></DialogHeader>
              </div>
              <form onSubmit={e => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                updatePlan.mutate({
                  id: editItem.id,
                  title: fd.get("title") as string,
                  event_date: fd.get("eventDate") as string,
                  venue: fd.get("venue") as string || undefined,
                  coordinator_name: fd.get("coordinator") as string || undefined,
                  coordinator_phone: fd.get("coordPhone") as string || undefined,
                  estimated_total: parseFloat(fd.get("budget") as string) || 0,
                  contingency_plans: fd.get("contingency") as string || undefined,
                  notes: fd.get("notes") as string || undefined,
                }, { onSuccess: () => { setShowEdit(false); setEditItem(null) } })
              }} className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5 col-span-2"><Label>العنوان</Label><Input name="title" defaultValue={editItem.title} required /></div>
                  <div className="space-y-1.5"><Label>التاريخ</Label><Input name="eventDate" type="date" defaultValue={editItem.event_date} /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5"><Label>المكان</Label><Input name="venue" defaultValue={editItem.venue || ""} /></div>
                  <div className="space-y-1.5"><Label>المنسق</Label><Input name="coordinator" defaultValue={editItem.coordinator_name || ""} /></div>
                  <div className="space-y-1.5"><Label>الهاتف</Label><Input name="coordPhone" defaultValue={editItem.coordinator_phone || ""} /></div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5"><Label>الميزانية</Label><Input name="budget" type="number" defaultValue={editItem.estimated_total} /></div>
                  <div className="space-y-1.5"><Label>خطط الطوارئ</Label><Textarea name="contingency" defaultValue={editItem.contingency_plans || ""} rows={2} /></div>
                  <div className="space-y-1.5"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editItem.notes || ""} rows={2} /></div>
                </div>
                <Button type="submit" className="w-full btn-primary" disabled={updatePlan.isPending}>حفظ التعديلات</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}

        {/* رفض */}
        <Dialog open={!!rejectId} onOpenChange={() => setRejectId(null)}>
          <DialogContent className="max-w-sm" dir="rtl">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><XCircle className="h-5 w-5 text-destructive" /> سبب الرفض</DialogTitle></DialogHeader>
            <Textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="أدخل سبب الرفض..." rows={3} />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setRejectId(null)}>إلغاء</Button>
              <Button variant="destructive" onClick={handleReject}>تأكيد الرفض</Button>
            </div>
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف الخطة"
          description="هل أنت متأكد من حذف هذه الخطة؟ لا يمكن التراجع."
          onConfirm={() => { if (deleteId) deletePlan.mutate(deleteId, { onSuccess: () => setDeleteId(null) }) }} />

        {/* تفاصيل الخطة */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[580px] overflow-y-auto p-0" dir="rtl">
            <div className="px-6 py-4 sticky top-0 z-10" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <SheetHeader>
                <SheetTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                  <FileText className="h-5 w-5" /> تفاصيل خطة التشغيل
                </SheetTitle>
              </SheetHeader>
              {selected && (
                <div className="flex items-center justify-between mt-2">
                  <Badge className="bg-white/20 text-white border-0">{selected.approval_status}</Badge>
                  <span className="font-mono text-xs text-white/80">{selected.plan_number}</span>
                </div>
              )}
            </div>
            {selected && (
              <div className="p-6 space-y-5">
                <h3 className="font-bold text-lg">{selected.title}</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Calendar, label: "التاريخ", value: selected.event_date },
                    { icon: MapPin, label: "المكان", value: selected.venue || "—" },
                    { icon: Users, label: "المنسق", value: selected.coordinator_name || "—" },
                    { icon: DollarSign, label: "الميزانية التقديرية", value: `${selected.estimated_total?.toLocaleString()} ر.س` },
                    { icon: DollarSign, label: "الميزانية المعتمدة", value: `${selected.approved_budget?.toLocaleString()} ر.س` },
                    { icon: Target, label: "الحالة", value: selected.approval_status },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/50">
                      <item.icon className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0"><p className="text-[10px] text-muted-foreground">{item.label}</p><p className="text-xs font-semibold truncate">{item.value}</p></div>
                    </div>
                  ))}
                </div>
                {selected.contingency_plans && <div className="form-container"><p className="text-xs font-bold mb-1">خطط الطوارئ</p><p className="text-sm text-muted-foreground">{selected.contingency_plans}</p></div>}
                {selected.notes && <div className="form-container"><p className="text-xs font-bold mb-1">ملاحظات</p><p className="text-sm text-muted-foreground">{selected.notes}</p></div>}

                <div className="border-t pt-4 space-y-3">
                  <p className="text-xs font-bold flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-secondary" /> إجراءات ذكية</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" className="h-auto py-2 flex-col gap-1 text-[10px]" onClick={() => handleAIPlan(selected)}>
                      <Sparkles className="h-4 w-4 text-primary" /> توليد خطة AI
                    </Button>
                    <Button variant="outline" size="sm" className="h-auto py-2 flex-col gap-1 text-[10px]" onClick={() => handleAICost(selected)}>
                      <DollarSign className="h-4 w-4 text-secondary" /> تقدير التكلفة
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => handlePrint(selected)}><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => { setEditItem(selected); setShowEdit(true); setSelected(null) }}><Edit className="h-3.5 w-3.5" /> تعديل</Button>
                    {selected.approval_status === "بانتظار" && (
                      <>
                        <Button size="sm" className="gap-1 btn-primary" onClick={() => { updatePlan.mutate({ id: selected.id, approval_status: "معتمد", status: "معتمدة" }); setSelected(null) }}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> اعتماد
                        </Button>
                        <Button variant="destructive" size="sm" className="gap-1" onClick={() => { setRejectId(selected.id); setSelected(null) }}>
                          <XCircle className="h-3.5 w-3.5" /> رفض
                        </Button>
                      </>
                    )}
                    {canDelete(selected) && (
                      <Button variant="destructive" size="sm" className="gap-1" onClick={() => { setDeleteId(selected.id); setSelected(null) }}>
                        <Trash2 className="h-3.5 w-3.5" /> حذف
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        <AIResultSheet
          open={showAI}
          onOpenChange={setShowAI}
          title={aiTitle}
          subtitle="تحليل مبني على بيانات الخطة التشغيلية"
          result={aiResult}
          loading={aiLoading}
          loadingContext={`يتم تحليل ${plans?.length || 0} خطة تشغيلية`}
        />
      </div>
    </Layout>
  )
}
