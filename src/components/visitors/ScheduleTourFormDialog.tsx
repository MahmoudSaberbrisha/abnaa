import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CalendarDays, Clock, Users, MapPin, Bell, Send } from "lucide-react"
import { useCreateTour, useAllVisitors } from "@/hooks/useVisitorManagement"
import { toast } from "@/components/ui/sonner"

const sections = [
  "مكاتب الإدارة", "مرافق الأيتام", "الأنشطة التعليمية", "الأنشطة الرياضية",
  "المشاريع التنموية", "قاعة الاجتماعات", "المعرض التعريفي للجمعية",
]
const durations = [15, 30, 45, 60, 90, 120]
const reminderTimes = [
  { value: "10", label: "10 دقائق" },
  { value: "30", label: "30 دقيقة" },
  { value: "60", label: "ساعة" },
  { value: "1440", label: "يوم كامل" },
]
const departments = ["العلاقات العامة", "إدارة البرامج", "الإدارة العامة", "التطوير المؤسسي", "الشؤون المالية"]
const escorts = ["أحمد محمد العلي", "فاطمة عبدالله", "خالد الراشد", "نورة السعيد", "سعد العمري"]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function ScheduleTourFormDialog({ open, onOpenChange }: Props) {
  const { data: visitors } = useAllVisitors()
  const createTour = useCreateTour()

  const [form, setForm] = useState({
    visit_id: "", tour_date: new Date().toISOString().split("T")[0],
    start_time: "09:00", duration_minutes: 30, escort_employee: "",
    responsible_department: "العلاقات العامة", selectedSections: [] as string[],
    enable_reminder: true, reminder_minutes: "30", send_confirmation: true, notes: "",
  })

  const toggleSection = (s: string) =>
    setForm(prev => ({
      ...prev,
      selectedSections: prev.selectedSections.includes(s)
        ? prev.selectedSections.filter(x => x !== s) : [...prev.selectedSections, s],
    }))

  const selectAllSections = () =>
    setForm(prev => ({
      ...prev,
      selectedSections: prev.selectedSections.length === sections.length ? [] : [...sections],
    }))

  const resetForm = () => setForm({
    visit_id: "", tour_date: new Date().toISOString().split("T")[0],
    start_time: "09:00", duration_minutes: 30, escort_employee: "",
    responsible_department: "العلاقات العامة", selectedSections: [],
    enable_reminder: true, reminder_minutes: "30", send_confirmation: true, notes: "",
  })

  const handleSubmit = () => {
    if (!form.visit_id) { toast.error("يرجى اختيار الزيارة المرتبطة"); return }
    if (form.selectedSections.length === 0) { toast.error("يرجى اختيار قسم واحد على الأقل"); return }
    createTour.mutate({
      visit_id: form.visit_id, tour_date: form.tour_date, start_time: form.start_time,
      duration_minutes: form.duration_minutes, escort_employee: form.escort_employee || undefined,
      responsible_department: form.responsible_department, sections_to_visit: form.selectedSections,
      enable_reminder: form.enable_reminder, notes: form.notes || undefined,
    }, { onSuccess: () => { onOpenChange(false); resetForm() } })
  }

  const activeVisitors = visitors?.filter(v => v.status !== "غادر") || []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <div className="dialog-header-brand">
            <CalendarDays />
            جدولة جولة تعريفية
          </div>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {/* 1 - Visit Selection */}
          <div className="form-container">
            <h4 className="section-title">
              <div className="section-number">1</div>
              ربط بالزيارة
            </h4>
            <Select value={form.visit_id} onValueChange={v => setForm({ ...form, visit_id: v })}>
              <SelectTrigger><SelectValue placeholder="اختر الزيارة المرتبطة *" /></SelectTrigger>
              <SelectContent>
                {activeVisitors.map(v => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.name} — {v.organization || "بدون جهة"} ({v.visit_date})
                  </SelectItem>
                ))}
                {activeVisitors.length === 0 && (
                  <div className="p-3 text-sm text-muted-foreground text-center">لا توجد زيارات نشطة</div>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* 2 - Date & Time */}
          <div className="form-container gold">
            <h4 className="section-title gold">
              <div className="section-number gold">2</div>
              التاريخ والوقت
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">تاريخ الجولة *</Label>
                <Input type="date" value={form.tour_date}
                  onChange={e => setForm({ ...form, tour_date: e.target.value })}
                  min={new Date().toISOString().split("T")[0]} />
              </div>
              <div>
                <Label className="text-xs">وقت البداية *</Label>
                <Input type="time" value={form.start_time}
                  onChange={e => setForm({ ...form, start_time: e.target.value })} dir="ltr" />
              </div>
              <div>
                <Label className="text-xs">المدة المتوقعة</Label>
                <Select value={String(form.duration_minutes)} onValueChange={v => setForm({ ...form, duration_minutes: parseInt(v) })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{durations.map(d => <SelectItem key={d} value={String(d)}>{d} دقيقة</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* 3 - Escort & Department */}
          <div className="form-container">
            <h4 className="section-title">
              <div className="section-number">3</div>
              المسؤول عن الجولة
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">الموظف المرافق</Label>
                <Select value={form.escort_employee} onValueChange={v => setForm({ ...form, escort_employee: v })}>
                  <SelectTrigger><SelectValue placeholder="اختر الموظف المرافق" /></SelectTrigger>
                  <SelectContent>{escorts.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">القسم المسؤول</Label>
                <Select value={form.responsible_department} onValueChange={v => setForm({ ...form, responsible_department: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* 4 - Sections */}
          <div className="form-container gold">
            <div className="flex items-center justify-between">
              <h4 className="section-title gold">
                <div className="section-number gold">4</div>
                الأقسام المطلوب زيارتها
              </h4>
              <Button variant="link" size="sm" className="text-xs h-auto p-0" onClick={selectAllSections}>
                {form.selectedSections.length === sections.length ? "إلغاء الكل" : "تحديد الكل"}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {sections.map(s => (
                <label key={s} className="checkbox-item">
                  <Checkbox checked={form.selectedSections.includes(s)} onCheckedChange={() => toggleSection(s)} />
                  <span>{s}</span>
                </label>
              ))}
            </div>
            {form.selectedSections.length > 0 && (
              <p className="text-xs text-muted-foreground">تم اختيار {form.selectedSections.length} من {sections.length} أقسام</p>
            )}
          </div>

          {/* 5 - Notifications */}
          <div className="form-container">
            <h4 className="section-title">
              <div className="section-number">5</div>
              الإشعارات والتذكيرات
            </h4>
            <div className="grid grid-cols-3 gap-3">
              <div className="toggle-row">
                <Label className="text-sm">تفعيل إشعار تذكير</Label>
                <Switch checked={form.enable_reminder} onCheckedChange={v => setForm({ ...form, enable_reminder: v })} />
              </div>
              <div>
                <Label className="text-xs">وقت الإشعار قبل الموعد</Label>
                <Select value={form.reminder_minutes} onValueChange={v => setForm({ ...form, reminder_minutes: v })} disabled={!form.enable_reminder}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{reminderTimes.map(r => <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="toggle-row gold">
                <Label className="text-sm">تأكيد واتساب / SMS</Label>
                <Switch checked={form.send_confirmation} onCheckedChange={v => setForm({ ...form, send_confirmation: v })} />
              </div>
            </div>
          </div>

          {/* 6 - Notes */}
          <div className="form-container gold">
            <h4 className="section-title gold">
              <div className="section-number gold">6</div>
              ملاحظات إضافية
            </h4>
            <Textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })}
              rows={2} placeholder="أي ملاحظات خاصة بالجولة..." />
          </div>

          {/* Footer */}
          <div className="dialog-footer">
            <Button variant="destructive" onClick={() => { resetForm(); onOpenChange(false) }}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={!form.visit_id || createTour.isPending} className="btn-brand-submit gap-2">
              <Send className="h-4 w-4" />
              {createTour.isPending ? "جاري الحفظ..." : "حفظ الجدولة"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
