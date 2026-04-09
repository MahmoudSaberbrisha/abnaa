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
import { Plus, Loader2, Mail, Send, Clock, CheckCircle2, Eye, Printer } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { EventWorkflowMap } from "@/components/events/EventWorkflowMap"
import { useEventCorrespondence, useCreateEventCorrespondence, useUpdateEventCorrespondence, useEventRequests, useEventsStats } from "@/hooks/useEventsData"
import type { EventCorrespondence } from "@/hooks/useEventsData"
import { printEventCorrespondence } from "@/utils/eventsPrintTemplates"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"

export default function EventCoordination() {
  const { data: correspondence, isLoading } = useEventCorrespondence()
  const { data: requests } = useEventRequests()
  const createCorr = useCreateEventCorrespondence()
  const updateCorr = useUpdateEventCorrespondence()
  const stats = useEventsStats()
  const [showNew, setShowNew] = useState(false)
  const [selected, setSelected] = useState<EventCorrespondence | null>(null)
  const corrFormRef = useRef<HTMLFormElement>(null)

  return (
    <Layout title="المراسلات والتنسيق" subtitle="التنسيق مع الإدارات والموردين والجهات الخارجية">
      <div className="space-y-6">
        <EventWorkflowMap activeStage="coordination" stats={{ requests: stats.pendingRequests, planning: stats.pendingPlans, bookings: stats.pendingBookings, operations: stats.activeOperations }} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي المراسلات" value={correspondence?.length || 0} icon={Mail} variant="blue" />
          <StatCard title="مرسلة" value={correspondence?.filter(c => c.status === "مرسلة").length || 0} icon={Send} variant="green" />
          <StatCard title="بانتظار الرد" value={correspondence?.filter(c => c.requires_response && !c.response_received).length || 0} icon={Clock} variant="yellow" />
          <StatCard title="تم الرد" value={correspondence?.filter(c => c.response_received).length || 0} icon={CheckCircle2} variant="peach" />
        </div>

        <div className="flex justify-end">
          <Button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4 ml-1" /> مراسلة جديدة</Button>
        </div>

        {isLoading ? <Skeleton className="h-64 rounded-xl" /> : (
          <Card className="shadow-elegant"><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">المرجع</TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">الموضوع</TableHead>
                <TableHead className="text-right">المستلم</TableHead>
                <TableHead className="text-right">الجهة</TableHead>
                <TableHead className="text-right">تحتاج رد</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {correspondence?.map(c => (
                  <TableRow key={c.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelected(c)}>
                    <TableCell className="font-mono text-primary text-xs">{c.reference_number}</TableCell>
                    <TableCell className="text-xs">{c.correspondence_type.replace(/_/g, " ")}</TableCell>
                    <TableCell className="text-sm font-medium">{c.subject}</TableCell>
                    <TableCell className="text-xs">{c.recipient_name || "—"}</TableCell>
                    <TableCell className="text-xs">{c.recipient_organization || "—"}</TableCell>
                    <TableCell>{c.requires_response ? <Badge variant={c.response_received ? "default" : "secondary"}>{c.response_received ? "تم الرد" : "بانتظار"}</Badge> : "—"}</TableCell>
                    <TableCell><Badge variant={c.status === "مرسلة" ? "default" : "secondary"}>{c.status}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                        {c.status === "مسودة" && <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => updateCorr.mutate({ id: c.id, status: "مرسلة", sent_date: new Date().toISOString() })}><Send className="h-3 w-3 ml-0.5" /> إرسال</Button>}
                        {c.requires_response && !c.response_received && c.status === "مرسلة" && (
                          <Button size="sm" className="h-7 text-[10px]" onClick={() => updateCorr.mutate({ id: c.id, response_received: true, response_date: new Date().toISOString() })}>تم الرد</Button>
                        )}
                        <Button size="sm" variant="ghost" className="h-7 text-[10px]" onClick={() => setSelected(c)}><Eye className="h-3 w-3" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 text-[10px]" onClick={() => printEventCorrespondence(c)}><Printer className="h-3 w-3" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {(!correspondence || correspondence.length === 0) && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد مراسلات</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        )}

        {/* نموذج مراسلة جديدة */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto p-0 gap-0" dir="rtl">
            <div className="px-6 py-3 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader><DialogTitle className="text-primary-foreground text-lg font-bold">مراسلة جديدة</DialogTitle></DialogHeader>
              <FormAIAssistant
                formType="event_correspondence"
                onFillFields={(fields) => {
                  const form = corrFormRef.current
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
              createCorr.mutate({
                correspondence_type: fd.get("corrType") as string,
                subject: fd.get("subject") as string,
                recipient_type: fd.get("recipientType") as string || undefined,
                recipient_name: fd.get("recipientName") as string || undefined,
                recipient_organization: fd.get("recipientOrg") as string || undefined,
                recipient_email: fd.get("recipientEmail") as string || undefined,
                recipient_phone: fd.get("recipientPhone") as string || undefined,
                content: fd.get("content") as string || undefined,
                event_request_id: fd.get("eventId") as string || undefined,
                requires_response: fd.get("requiresResponse") === "نعم",
                response_deadline: fd.get("deadline") as string || undefined,
                sent_by: fd.get("sentBy") as string || undefined,
              }, { onSuccess: () => setShowNew(false) })
            }} className="p-5 space-y-4" ref={corrFormRef}>
              <div className="space-y-2">
                <Label>نوع المراسلة *</Label>
                <Select name="corrType" defaultValue="مراسلة_داخلية">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["مراسلة_داخلية", "مراسلة_خارجية", "طلب_عروض", "تأكيد_حجز", "شكر", "دعوة"].map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>الموضوع *</Label><Input name="subject" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>نوع المستلم</Label>
                  <Select name="recipientType"><SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                    <SelectContent>{["إدارة", "مورد", "ضيف", "جهة_حكومية", "راعي"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>اسم المستلم</Label><Input name="recipientName" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>الجهة</Label><Input name="recipientOrg" /></div>
                <div className="space-y-2"><Label>البريد الإلكتروني</Label><Input name="recipientEmail" type="email" /></div>
              </div>
              <div className="space-y-2"><Label>الهاتف</Label><Input name="recipientPhone" /></div>
              <div className="space-y-2"><Label>المحتوى</Label><Textarea name="content" rows={4} /></div>
              <div className="space-y-2">
                <Label>الفعالية المرتبطة</Label>
                <Select name="eventId"><SelectTrigger><SelectValue placeholder="اختياري" /></SelectTrigger>
                  <SelectContent>{requests?.map(r => <SelectItem key={r.id} value={r.id}>{r.request_number} - {r.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>تحتاج رد؟</Label>
                  <Select name="requiresResponse" defaultValue="لا"><SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="نعم">نعم</SelectItem><SelectItem value="لا">لا</SelectItem></SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>موعد الرد</Label><Input name="deadline" type="date" /></div>
              </div>
              <div className="space-y-2"><Label>المرسل</Label><Input name="sentBy" /></div>
              <Button type="submit" className="w-full btn-primary" disabled={createCorr.isPending}>
                {createCorr.isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null} إنشاء المراسلة
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* تفاصيل المراسلة */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[420px] sm:w-[520px] overflow-y-auto" dir="rtl">
            <SheetHeader><SheetTitle>تفاصيل المراسلة</SheetTitle></SheetHeader>
            {selected && (
              <div className="space-y-4 mt-4">
                <div className="flex justify-between items-center">
                  <Badge variant={selected.status === "مرسلة" ? "default" : "secondary"}>{selected.status}</Badge>
                  <span className="font-mono text-xs text-primary">{selected.reference_number}</span>
                </div>
                <h3 className="font-bold text-lg">{selected.subject}</h3>
                <div className="space-y-2 text-sm">
                  <p className="flex justify-between"><span className="text-muted-foreground">النوع</span><span>{selected.correspondence_type.replace(/_/g, " ")}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">المستلم</span><span>{selected.recipient_name || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الجهة</span><span>{selected.recipient_organization || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">البريد</span><span>{selected.recipient_email || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الهاتف</span><span>{selected.recipient_phone || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">المرسل</span><span>{selected.sent_by || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">تاريخ الإرسال</span><span>{selected.sent_date ? new Date(selected.sent_date).toLocaleDateString("ar-SA") : "—"}</span></p>
                  {selected.requires_response && (
                    <>
                      <p className="flex justify-between"><span className="text-muted-foreground">حالة الرد</span><Badge variant={selected.response_received ? "default" : "secondary"}>{selected.response_received ? "تم الرد" : "بانتظار"}</Badge></p>
                      {selected.response_deadline && <p className="flex justify-between"><span className="text-muted-foreground">موعد الرد</span><span>{selected.response_deadline}</span></p>}
                    </>
                  )}
                </div>
                {selected.content && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs text-muted-foreground mb-1">المحتوى:</p><p className="text-sm whitespace-pre-wrap">{selected.content}</p></div>}
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  )
}
