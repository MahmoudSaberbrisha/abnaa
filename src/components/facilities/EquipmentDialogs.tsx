import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { FireExtinguisher, DoorOpen, Lightbulb, AlertCircle, MapPin, Building, Calendar, Wrench } from "lucide-react"

export interface FireEquipment {
  id: string
  type: "طفاية حريق" | "كاشف دخان" | "إنارة طوارئ" | "مخرج طوارئ" | "نظام رش"
  location: string
  facility: string
  lastInspection: string
  nextInspection: string
  status: "صالح" | "يحتاج صيانة" | "منتهي" | "معيب"
  expiryDate?: string
}

const statusColor = (s: string) => {
  if (s === "صالح") return "bg-success/15 text-success border-success/30"
  if (s === "معيب" || s === "منتهي") return "bg-destructive/15 text-destructive border-destructive/30"
  if (s === "يحتاج صيانة") return "bg-warning/15 text-warning border-warning/30"
  return "bg-muted text-muted-foreground"
}

const equipTypeIcon = (t: string) => {
  if (t === "طفاية حريق") return FireExtinguisher
  if (t === "مخرج طوارئ") return DoorOpen
  if (t === "إنارة طوارئ") return Lightbulb
  return AlertCircle
}

const equipTypes: FireEquipment["type"][] = ["طفاية حريق", "كاشف دخان", "إنارة طوارئ", "مخرج طوارئ", "نظام رش"]
const equipStatuses: FireEquipment["status"][] = ["صالح", "يحتاج صيانة", "منتهي", "معيب"]

// ==================== نافذة عرض التفاصيل ====================
interface ViewProps {
  equipment: FireEquipment | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EquipmentDetailsDialog({ equipment: e, open, onOpenChange }: ViewProps) {
  if (!e) return null
  const Icon = equipTypeIcon(e.type)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Icon className="h-5 w-5 text-primary" />
            تفاصيل المعدة — {e.id}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <InfoRow icon={<Wrench className="h-4 w-4" />} label="النوع" value={e.type} />
            <InfoRow icon={<MapPin className="h-4 w-4" />} label="الموقع" value={e.location} />
            <InfoRow icon={<Building className="h-4 w-4" />} label="المرفق" value={e.facility} />
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">الحالة</p>
              <Badge variant="outline" className={cn("text-xs", statusColor(e.status))}>{e.status}</Badge>
            </div>
            <InfoRow icon={<Calendar className="h-4 w-4" />} label="آخر فحص" value={e.lastInspection} />
            <InfoRow icon={<Calendar className="h-4 w-4" />} label="الفحص القادم" value={e.nextInspection} />
            {e.expiryDate && <InfoRow icon={<Calendar className="h-4 w-4" />} label="تاريخ الانتهاء" value={e.expiryDate} />}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground flex items-center gap-1">{icon} {label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  )
}

// ==================== نافذة إضافة / تعديل ====================
interface FormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  equipment?: FireEquipment | null
  onSave: (data: FireEquipment) => void
  existingIds: string[]
  facilities: string[]
}

export function EquipmentFormDialog({ open, onOpenChange, equipment, onSave, existingIds, facilities }: FormProps) {
  const isEdit = !!equipment
  const today = new Date().toISOString().split("T")[0]

  const handleSubmit = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    const type = fd.get("type") as FireEquipment["type"]
    const status = fd.get("status") as FireEquipment["status"]

    const data: FireEquipment = {
      id: isEdit ? equipment!.id : (fd.get("id") as string).trim(),
      type,
      location: (fd.get("location") as string).trim(),
      facility: (fd.get("facility") as string).trim(),
      lastInspection: (fd.get("lastInspection") as string) || today,
      nextInspection: (fd.get("nextInspection") as string) || today,
      status,
      expiryDate: (fd.get("expiryDate") as string) || undefined,
    }

    if (!data.id || !data.location || !data.facility) return
    if (!isEdit && existingIds.includes(data.id)) return

    onSave(data)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "تعديل معدة السلامة" : "إضافة معدة سلامة جديدة"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="form-section-header primary">بيانات المعدة</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>رقم المعدة *</Label>
              <Input name="id" defaultValue={equipment?.id || ""} placeholder="مثال: ط ح-005" required disabled={isEdit} />
            </div>
            <div className="space-y-2">
              <Label>النوع *</Label>
              <Select name="type" defaultValue={equipment?.type || "طفاية حريق"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {equipTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الموقع *</Label>
              <Input name="location" defaultValue={equipment?.location || ""} placeholder="مثال: الممر الرئيسي - ط.أ" required />
            </div>
            <div className="space-y-2">
              <Label>المرفق *</Label>
              <Select name="facility" defaultValue={equipment?.facility || facilities[0] || ""}>
                <SelectTrigger><SelectValue placeholder="اختر المرفق" /></SelectTrigger>
                <SelectContent>
                  {facilities.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الحالة *</Label>
              <Select name="status" defaultValue={equipment?.status || "صالح"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {equipStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="form-section-header secondary">مواعيد الفحص</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>تاريخ آخر فحص</Label>
              <Input name="lastInspection" type="date" defaultValue={equipment?.lastInspection || today} />
            </div>
            <div className="space-y-2">
              <Label>تاريخ الفحص القادم</Label>
              <Input name="nextInspection" type="date" defaultValue={equipment?.nextInspection || today} />
            </div>
            <div className="space-y-2">
              <Label>تاريخ الانتهاء</Label>
              <Input name="expiryDate" type="date" defaultValue={equipment?.expiryDate || ""} />
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">{isEdit ? "حفظ التعديلات" : "إضافة المعدة"}</Button>
            <Button type="button" variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>إلغاء</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
