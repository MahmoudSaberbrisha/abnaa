import { useState, useRef } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Plus, Loader2, Ticket, Hotel, Car, Building, CheckCircle2, XCircle, Eye, Trash2, Printer } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { EventWorkflowMap } from "@/components/events/EventWorkflowMap"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { useEventBookings, useCreateEventBooking, useUpdateEventBooking, useDeleteEventBooking, useEventRequests, useEventsStats } from "@/hooks/useEventsData"
import { useMeetingRooms as useRooms } from "@/hooks/useServicesData"
import type { EventBooking } from "@/hooks/useEventsData"
import { printEventBooking } from "@/utils/eventsPrintTemplates"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"

const bookingTypeIcon = (t: string) => {
  if (t.includes("قاعة")) return <Building className="h-4 w-4" />
  if (t.includes("فندق")) return <Hotel className="h-4 w-4" />
  if (t.includes("تذاكر")) return <Ticket className="h-4 w-4" />
  if (t.includes("نقل")) return <Car className="h-4 w-4" />
  return <Ticket className="h-4 w-4" />
}

export default function EventBookings() {
  const { data: bookings, isLoading } = useEventBookings()
  const { data: requests } = useEventRequests()
  const { data: rooms } = useRooms()
  const createBooking = useCreateEventBooking()
  const updateBooking = useUpdateEventBooking()
  const deleteBooking = useDeleteEventBooking()
  const stats = useEventsStats()
  const [showNew, setShowNew] = useState(false)
  const [selected, setSelected] = useState<EventBooking | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const bookingFormRef = useRef<HTMLFormElement>(null)
  return (
    <Layout title="حجوزات الفعاليات" subtitle="إدارة حجوزات القاعات والفنادق والتذاكر والتنقلات">
      <div className="space-y-6">
        <EventWorkflowMap activeStage="bookings" stats={{ requests: stats.pendingRequests, planning: stats.pendingPlans, bookings: stats.pendingBookings, operations: stats.activeOperations }} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الحجوزات" value={bookings?.length || 0} icon={Ticket} variant="blue" />
          <StatCard title="مؤكدة" value={bookings?.filter(b => b.status === "مؤكد").length || 0} icon={CheckCircle2} variant="green" />
          <StatCard title="مبدئية" value={bookings?.filter(b => b.status === "مبدئي").length || 0} icon={Ticket} variant="yellow" />
          <StatCard title="إجمالي التكلفة" value={`${(bookings?.reduce((s, b) => s + (b.total_cost || 0), 0) || 0).toLocaleString()} ر.س`} icon={Ticket} variant="peach" />
        </div>

        <div className="flex justify-end">
          <Button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4 ml-1" /> حجز جديد</Button>
        </div>

        {isLoading ? <Skeleton className="h-64 rounded-xl" /> : (
          <Card className="shadow-elegant"><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">الرقم</TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">العنصر</TableHead>
                <TableHead className="text-right">المورد</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">الكمية</TableHead>
                <TableHead className="text-right">التكلفة</TableHead>
                <TableHead className="text-right">الدفع</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {bookings?.map(b => (
                  <TableRow key={b.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelected(b)}>
                    <TableCell className="font-mono text-primary text-xs">{b.booking_number}</TableCell>
                    <TableCell><div className="flex items-center gap-1 text-xs">{bookingTypeIcon(b.booking_type)}{b.booking_type}</div></TableCell>
                    <TableCell className="text-sm font-medium">{b.item_name}</TableCell>
                    <TableCell className="text-xs">{b.provider_vendor || "—"}</TableCell>
                    <TableCell className="text-xs">{b.booking_date}</TableCell>
                    <TableCell className="text-xs">{b.quantity}</TableCell>
                    <TableCell className="text-xs font-mono">{b.total_cost?.toLocaleString()} {b.currency}</TableCell>
                    <TableCell><Badge variant={b.payment_status === "مدفوع" ? "default" : "outline"}>{b.payment_status}</Badge></TableCell>
                    <TableCell><Badge variant={b.status === "مؤكد" ? "default" : b.status === "ملغى" ? "destructive" : "secondary"}>{b.status}</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                        {b.status === "مبدئي" && <>
                          <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => updateBooking.mutate({ id: b.id, status: "مؤكد" })}><CheckCircle2 className="h-3 w-3" /></Button>
                          <Button size="sm" variant="destructive" className="h-7 text-[10px]" onClick={() => updateBooking.mutate({ id: b.id, status: "ملغى" })}><XCircle className="h-3 w-3" /></Button>
                        </>}
                        {b.payment_status !== "مدفوع" && b.status === "مؤكد" && (
                          <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => updateBooking.mutate({ id: b.id, payment_status: "مدفوع" })}>تسجيل دفع</Button>
                        )}
                        <button className="action-icon view" onClick={() => setSelected(b)}><Eye className="h-3 w-3" /></button>
                        <button className="action-icon view" onClick={() => printEventBooking(b)}><Printer className="h-3 w-3" /></button>
                        {b.status === "مبدئي" && <button className="action-icon delete" onClick={() => setDeleteId(b.id)}><Trash2 className="h-3 w-3" /></button>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {(!bookings || bookings.length === 0) && <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد حجوزات</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        )}

        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف الحجز" description="هل أنت متأكد من حذف هذا الحجز؟" onConfirm={() => { if (deleteId) deleteBooking.mutate(deleteId, { onSuccess: () => setDeleteId(null) }) }} />

        {/* تفاصيل الحجز */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[420px] sm:w-[520px] overflow-y-auto" dir="rtl">
            <SheetHeader><SheetTitle>تفاصيل الحجز</SheetTitle></SheetHeader>
            {selected && (
              <div className="space-y-4 mt-4">
                <div className="flex justify-between items-center">
                  <Badge variant={selected.status === "مؤكد" ? "default" : selected.status === "ملغى" ? "destructive" : "secondary"}>{selected.status}</Badge>
                  <span className="font-mono text-xs text-primary">{selected.booking_number}</span>
                </div>
                <h3 className="font-bold text-lg flex items-center gap-2">{bookingTypeIcon(selected.booking_type)} {selected.item_name}</h3>
                <div className="space-y-2 text-sm">
                  <p className="flex justify-between"><span className="text-muted-foreground">النوع</span><span>{selected.booking_type}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">المورد</span><span>{selected.provider_vendor || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">التاريخ</span><span>{selected.booking_date}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الوقت</span><span>{selected.start_time || "—"} - {selected.end_time || "—"}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الكمية</span><span>{selected.quantity}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">سعر الوحدة</span><span className="font-mono">{selected.unit_cost?.toLocaleString()} {selected.currency}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">الإجمالي</span><span className="font-mono font-bold">{selected.total_cost?.toLocaleString()} {selected.currency}</span></p>
                  <p className="flex justify-between"><span className="text-muted-foreground">حالة الدفع</span><Badge variant={selected.payment_status === "مدفوع" ? "default" : "outline"}>{selected.payment_status}</Badge></p>
                  {selected.confirmation_number && <p className="flex justify-between"><span className="text-muted-foreground">رقم التأكيد</span><span>{selected.confirmation_number}</span></p>}
                  {selected.pickup_location && <p className="flex justify-between"><span className="text-muted-foreground">نقطة الالتقاط</span><span>{selected.pickup_location}</span></p>}
                  {selected.dropoff_location && <p className="flex justify-between"><span className="text-muted-foreground">نقطة الوصول</span><span>{selected.dropoff_location}</span></p>}
                </div>
                {selected.notes && <div className="bg-muted/30 rounded-lg p-3"><p className="text-xs text-muted-foreground mb-1">ملاحظات:</p><p className="text-sm">{selected.notes}</p></div>}
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* نموذج حجز جديد */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto p-0 gap-0" dir="rtl">
            <div className="px-6 py-3 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader><DialogTitle className="text-primary-foreground text-lg font-bold">حجز جديد</DialogTitle></DialogHeader>
              <FormAIAssistant
                formType="event_booking"
                onFillFields={(fields) => {
                  const form = bookingFormRef.current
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
              const qty = parseInt(fd.get("quantity") as string) || 1
              const unitCost = parseFloat(fd.get("unitCost") as string) || 0
              createBooking.mutate({
                booking_type: fd.get("bookingType") as string,
                item_name: fd.get("itemName") as string,
                provider_vendor: fd.get("vendor") as string || undefined,
                booking_date: fd.get("bookingDate") as string,
                start_time: fd.get("startTime") as string || undefined,
                end_time: fd.get("endTime") as string || undefined,
                check_in_date: fd.get("checkin") as string || undefined,
                check_out_date: fd.get("checkout") as string || undefined,
                quantity: qty,
                unit_cost: unitCost,
                total_cost: qty * unitCost,
                pickup_location: fd.get("pickup") as string || undefined,
                dropoff_location: fd.get("dropoff") as string || undefined,
                event_request_id: fd.get("eventId") as string || undefined,
                notes: fd.get("notes") as string || undefined,
              }, { onSuccess: () => setShowNew(false) })
            }} className="p-5 space-y-4" ref={bookingFormRef}>
              <div className="space-y-2">
                <Label>نوع الحجز *</Label>
                <Select name="bookingType" defaultValue="قاعة">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["قاعة", "فندق", "تذاكر طيران", "تذاكر قطار", "نقل بري", "أخرى"].map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>اسم العنصر *</Label><Input name="itemName" required placeholder="مثال: قاعة الاجتماعات الرئيسية" /></div>
              <div className="space-y-2"><Label>المورد/المزود</Label><Input name="vendor" /></div>
              <div className="space-y-2">
                <Label>الفعالية المرتبطة</Label>
                <Select name="eventId">
                  <SelectTrigger><SelectValue placeholder="اختياري" /></SelectTrigger>
                  <SelectContent>{requests?.map(r => <SelectItem key={r.id} value={r.id}>{r.request_number} - {r.title}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>التاريخ *</Label><Input name="bookingDate" type="date" required /></div>
                <div className="space-y-2"><Label>من</Label><Input name="startTime" type="time" /></div>
                <div className="space-y-2"><Label>إلى</Label><Input name="endTime" type="time" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>الكمية</Label><Input name="quantity" type="number" defaultValue={1} min={1} /></div>
                <div className="space-y-2"><Label>سعر الوحدة</Label><Input name="unitCost" type="number" defaultValue={0} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>نقطة الالتقاط</Label><Input name="pickup" /></div>
                <div className="space-y-2"><Label>نقطة الوصول</Label><Input name="dropoff" /></div>
              </div>
              <div className="space-y-2"><Label>ملاحظات</Label><Input name="notes" /></div>
              <Button type="submit" className="w-full btn-primary" disabled={createBooking.isPending}>
                {createBooking.isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : null} إنشاء الحجز
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  )
}
