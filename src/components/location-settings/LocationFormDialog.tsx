import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "@/components/ui/sonner"
import { MapPin } from "lucide-react"
import {
  LocationFormData, emptyLocationForm, locationTypes, branches, floors, AssetLocation
} from "./types"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: LocationFormData) => void
  editData?: AssetLocation | null
}

export default function LocationFormDialog({ open, onOpenChange, onSave, editData }: Props) {
  const [form, setForm] = useState<LocationFormData>(emptyLocationForm)

  useEffect(() => {
    if (editData) {
      const { id, assetCount, ...rest } = editData
      setForm(rest)
    } else {
      setForm(emptyLocationForm)
    }
  }, [editData, open])

  const updateField = <K extends keyof LocationFormData>(key: K, value: LocationFormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    if (!form.name || !form.code || !form.branch) {
      toast.error("يرجى تعبئة الحقول المطلوبة: الترميز، الاسم، الفرع")
      return
    }
    onSave(form)
    onOpenChange(false)
    toast.success(editData ? "تم تحديث مكان الأصل بنجاح" : "تم إضافة مكان الأصل بنجاح")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            {editData ? "تعديل مكان الأصل" : "إضافة مكان أصل جديد"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          <div className="form-section-header primary">البيانات الأساسية</div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>ترميز الموقع *</Label>
              <Input value={form.code} onChange={e => updateField("code", e.target.value)} placeholder="مثال: HQ-MB-F2-201" dir="ltr" className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>اسم المكان *</Label>
              <Input value={form.name} onChange={e => updateField("name", e.target.value)} placeholder="مثال: مكتب 101" />
            </div>
            <div className="space-y-1.5">
              <Label>الفرع *</Label>
              <Select value={form.branch} onValueChange={v => updateField("branch", v)}>
                <SelectTrigger><SelectValue placeholder="اختر الفرع" /></SelectTrigger>
                <SelectContent>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>الطابق</Label>
              <Select value={form.floor} onValueChange={v => updateField("floor", v)}>
                <SelectTrigger><SelectValue placeholder="اختر الطابق" /></SelectTrigger>
                <SelectContent>
                  {floors.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>رقم الغرفة</Label>
              <Input value={form.room} onChange={e => updateField("room", e.target.value)} placeholder="مثال: 101" />
            </div>
          </div>

          <div className="form-section-header secondary">التفاصيل والإعدادات</div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>نوع المكان</Label>
              <Select value={form.type} onValueChange={v => updateField("type", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {locationTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>السعة</Label>
              <Input type="number" value={form.capacity} onChange={e => updateField("capacity", +e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>الحالة</Label>
              <Select value={form.status} onValueChange={v => updateField("status", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="نشط">نشط</SelectItem>
                  <SelectItem value="غير نشط">غير نشط</SelectItem>
                  <SelectItem value="صيانة">صيانة</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>المسؤول</Label>
              <Input value={form.responsiblePerson} onChange={e => updateField("responsiblePerson", e.target.value)} placeholder="اسم المسؤول" />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSave}>{editData ? "حفظ التعديلات" : "إضافة المكان"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
