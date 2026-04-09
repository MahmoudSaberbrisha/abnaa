import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Loader2, Edit } from "lucide-react"
import type { RoomBooking } from "@/hooks/useServicesData"

interface EditBookingDialogProps {
  open: boolean
  onClose: () => void
  booking: RoomBooking | null
  onSave: (data: {
    id: string
    title: string
    organizer: string
    organizer_department?: string
    organizer_phone?: string
    organizer_email?: string
    attendees: number
    meeting_type?: string
    hospitality_needs?: string
    setup_requirements?: string
  }) => void
  loading: boolean
}

const meetingTypes = [
  "اجتماع عمل", "اجتماع مجلس إدارة", "ورشة عمل", "تدريب",
  "مقابلة", "عرض تقديمي", "مؤتمر فيديو", "اجتماع عصف ذهني", "أخرى"
]

export function EditBookingDialog({ open, onClose, booking, onSave, loading }: EditBookingDialogProps) {
  const [form, setForm] = useState({
    title: "",
    organizer: "",
    organizer_department: "",
    organizer_phone: "",
    organizer_email: "",
    attendees: 5,
    meeting_type: "اجتماع عمل",
    hospitality_needs: "",
    setup_requirements: "",
  })

  useEffect(() => {
    if (booking && open) {
      setForm({
        title: booking.title,
        organizer: booking.organizer,
        organizer_department: booking.organizer_department || "",
        organizer_phone: booking.organizer_phone || "",
        organizer_email: booking.organizer_email || "",
        attendees: booking.attendees,
        meeting_type: booking.meeting_type || "اجتماع عمل",
        hospitality_needs: booking.hospitality_needs || "",
        setup_requirements: booking.setup_requirements || "",
      })
    }
  }, [booking, open])

  const handleSubmit = () => {
    if (!booking) return
    onSave({
      id: booking.id,
      title: form.title,
      organizer: form.organizer,
      organizer_department: form.organizer_department || undefined,
      organizer_phone: form.organizer_phone || undefined,
      organizer_email: form.organizer_email || undefined,
      attendees: form.attendees,
      meeting_type: form.meeting_type || undefined,
      hospitality_needs: form.hospitality_needs || undefined,
      setup_requirements: form.setup_requirements || undefined,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <div className="dialog-header-brand">
            <Edit className="h-5 w-5" />
            تعديل بيانات الحجز
          </div>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>عنوان الاجتماع <span className="text-destructive">*</span></Label>
            <Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>نوع الاجتماع</Label>
              <Select value={form.meeting_type} onValueChange={v => setForm({ ...form, meeting_type: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {meetingTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>عدد الحضور</Label>
              <Input type="number" min={1} value={form.attendees} onChange={e => setForm({ ...form, attendees: parseInt(e.target.value) || 1 })} className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>اسم المنظم <span className="text-destructive">*</span></Label>
              <Input value={form.organizer} onChange={e => setForm({ ...form, organizer: e.target.value })} className="mt-1" />
            </div>
            <div>
              <Label>القسم</Label>
              <Input value={form.organizer_department} onChange={e => setForm({ ...form, organizer_department: e.target.value })} className="mt-1" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>رقم الجوال</Label>
              <Input value={form.organizer_phone} onChange={e => setForm({ ...form, organizer_phone: e.target.value })} className="mt-1" dir="ltr" />
            </div>
            <div>
              <Label>البريد الإلكتروني</Label>
              <Input type="email" value={form.organizer_email} onChange={e => setForm({ ...form, organizer_email: e.target.value })} className="mt-1" dir="ltr" />
            </div>
          </div>
          <div>
            <Label>متطلبات الضيافة</Label>
            <Textarea value={form.hospitality_needs} onChange={e => setForm({ ...form, hospitality_needs: e.target.value })} className="mt-1" rows={2} />
          </div>
          <div>
            <Label>التجهيزات التقنية</Label>
            <Textarea value={form.setup_requirements} onChange={e => setForm({ ...form, setup_requirements: e.target.value })} className="mt-1" rows={2} />
          </div>
        </div>
        <div className="flex gap-2 justify-end pt-2">
          <Button variant="outline" onClick={onClose}>إلغاء</Button>
          <Button onClick={handleSubmit} disabled={!form.title || !form.organizer || loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin ml-1" />}
            حفظ التعديلات
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
