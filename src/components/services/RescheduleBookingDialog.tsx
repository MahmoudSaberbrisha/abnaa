import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { Badge } from "@/components/ui/badge"
import { Loader2, CalendarDays, Clock, AlertTriangle, CheckCircle2, Building, ArrowLeftRight } from "lucide-react"
import { format, parseISO } from "date-fns"
import { ar } from "date-fns/locale"
import { cn } from "@/lib/utils"
import type { RoomBooking, MeetingRoom } from "@/hooks/useServicesData"

interface RescheduleBookingDialogProps {
  open: boolean
  onClose: () => void
  booking: RoomBooking | null
  rooms: MeetingRoom[]
  bookings: RoomBooking[]
  onReschedule: (data: { id: string; room_id: string; booking_date: string; start_time: string; end_time: string }) => void
  loading: boolean
}

export function RescheduleBookingDialog({ open, onClose, booking, rooms, bookings, onReschedule, loading }: RescheduleBookingDialogProps) {
  const [form, setForm] = useState({
    room_id: "",
    booking_date: "",
    start_time: "09:00",
    end_time: "10:00",
  })
  const [datePickerOpen, setDatePickerOpen] = useState(false)

  useEffect(() => {
    if (booking && open) {
      setForm({
        room_id: booking.room_id,
        booking_date: booking.booking_date,
        start_time: booking.start_time,
        end_time: booking.end_time,
      })
    }
  }, [booking, open])

  // Real-time conflict check
  const conflicts = useMemo(() => {
    if (!form.room_id || !form.booking_date || !form.start_time || !form.end_time) return []
    return bookings.filter(b =>
      b.room_id === form.room_id &&
      b.booking_date === form.booking_date &&
      b.status !== "ملغى" &&
      b.id !== booking?.id &&
      b.start_time < form.end_time &&
      b.end_time > form.start_time
    )
  }, [form.room_id, form.booking_date, form.start_time, form.end_time, bookings, booking?.id])

  const timeInvalid = form.end_time <= form.start_time

  // Duration
  const duration = useMemo(() => {
    if (!form.start_time || !form.end_time) return ""
    const [sh, sm] = form.start_time.split(":").map(Number)
    const [eh, em] = form.end_time.split(":").map(Number)
    const mins = (eh * 60 + em) - (sh * 60 + sm)
    if (mins <= 0) return ""
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h} ساعة${m > 0 ? ` و ${m} دقيقة` : ""}` : `${m} دقيقة`
  }, [form.start_time, form.end_time])

  // Existing bookings for the selected room/date
  const existingBookings = useMemo(() => {
    if (!form.room_id || !form.booking_date) return []
    return bookings.filter(b =>
      b.room_id === form.room_id &&
      b.booking_date === form.booking_date &&
      b.status !== "ملغى" &&
      b.id !== booking?.id
    )
  }, [form.room_id, form.booking_date, bookings, booking?.id])

  // Check if anything changed
  const hasChanges = booking && (
    form.room_id !== booking.room_id ||
    form.booking_date !== booking.booking_date ||
    form.start_time !== booking.start_time ||
    form.end_time !== booking.end_time
  )

  const canSubmit = hasChanges && !timeInvalid && conflicts.length === 0 && form.room_id && form.booking_date

  const handleSubmit = () => {
    if (!booking || !canSubmit) return
    onReschedule({
      id: booking.id,
      room_id: form.room_id,
      booking_date: form.booking_date,
      start_time: form.start_time,
      end_time: form.end_time,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <div className="dialog-header-brand">
            <ArrowLeftRight className="h-5 w-5" />
            تغيير / تأجيل موعد الحجز
          </div>
        </DialogHeader>

        {booking && (
          <div className="space-y-4 py-2">
            {/* Current booking info */}
            <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
              <p className="font-semibold text-base">{booking.title}</p>
              <div className="flex items-center gap-4 text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Building className="h-3 w-3" />
                  {rooms.find(r => r.id === booking.room_id)?.name || "-"}
                </span>
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  {booking.booking_date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {booking.start_time} - {booking.end_time}
                </span>
              </div>
            </div>

            {/* New schedule */}
            <div className="space-y-3">
              <div>
                <Label>القاعة</Label>
                <Select value={form.room_id} onValueChange={v => setForm({ ...form, room_id: v })}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="اختر القاعة" /></SelectTrigger>
                  <SelectContent>
                    {rooms.map(room => (
                      <SelectItem key={room.id} value={room.id}>
                        <span className="flex items-center gap-2">
                          <Building className="h-3 w-3 text-muted-foreground" />
                          {room.name}
                          <span className="text-muted-foreground text-xs">({room.capacity} شخص)</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>التاريخ الجديد</Label>
                  <Popover open={datePickerOpen} onOpenChange={setDatePickerOpen}>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full mt-1 justify-start text-right font-normal text-sm">
                        <CalendarDays className="h-4 w-4 ms-2 text-muted-foreground" />
                        {form.booking_date ? format(parseISO(form.booking_date), "d MMM yyyy", { locale: ar }) : "اختر"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <CalendarComponent
                        mode="single"
                        selected={form.booking_date ? parseISO(form.booking_date) : undefined}
                        onSelect={d => { if (d) setForm({ ...form, booking_date: format(d, "yyyy-MM-dd") }); setDatePickerOpen(false) }}
                        disabled={date => date < new Date(new Date().setHours(0, 0, 0, 0))}
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <Label>من</Label>
                  <Input type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} className="mt-1" dir="ltr" />
                </div>
                <div>
                  <Label>إلى</Label>
                  <Input type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} className="mt-1" dir="ltr" />
                </div>
              </div>

              {/* Duration */}
              {duration && !timeInvalid && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" /> المدة: {duration}
                </p>
              )}
              {timeInvalid && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" /> وقت الانتهاء يجب أن يكون بعد وقت البدء
                </p>
              )}

              {/* Conflict */}
              {conflicts.length > 0 && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm">
                  <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">⛔ تعارض في الحجز!</p>
                    <ul className="mt-1 space-y-0.5">
                      {conflicts.map(c => <li key={c.id}>• {c.title} ({c.start_time} - {c.end_time})</li>)}
                    </ul>
                  </div>
                </div>
              )}

              {/* Existing bookings */}
              {existingBookings.length > 0 && conflicts.length === 0 && (
                <div>
                  <Label className="text-muted-foreground text-xs">حجوزات القاعة في هذا التاريخ</Label>
                  <div className="mt-1 space-y-1">
                    {existingBookings.map(b => (
                      <div key={b.id} className="flex items-center justify-between text-xs bg-muted/50 rounded px-2 py-1.5">
                        <span className="flex items-center gap-1">
                          <div className="w-2 h-2 rounded-full bg-primary/60" />
                          {b.title}
                        </span>
                        <span className="font-mono text-muted-foreground">{b.start_time} - {b.end_time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {existingBookings.length === 0 && form.room_id && form.booking_date && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> لا توجد حجوزات - القاعة متاحة طوال اليوم
                </p>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin ml-1" />}
            تأكيد تغيير الموعد
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
