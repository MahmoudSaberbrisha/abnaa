import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Consumable, CONSUMABLE_CATEGORIES, generateConsumableId } from "@/utils/consumableHelpers"
import { motion } from "framer-motion"
import { Package2, Save, X } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  consumable?: Consumable | null
  onSave: (c: Consumable) => void
}

const emptyForm: Omit<Consumable, 'id'> = {
  name: "", category: "مواد نظافة", unit: "عبوة", monthlyRate: 0, currentStock: 0,
  reorderLevel: 0, maxStock: 0, unitCost: 0, lastRefill: new Date().toISOString().split('T')[0],
  supplier: "", location: "", barcode: "", expiryDate: "", batchNumber: "", notes: ""
}

export default function ConsumableFormDialog({ open, onOpenChange, consumable, onSave }: Props) {
  const [form, setForm] = useState<any>({ ...emptyForm })
  const isEdit = !!consumable

  useEffect(() => {
    if (consumable) setForm({ ...consumable })
    else setForm({ ...emptyForm })
  }, [consumable, open])

  const update = (k: string, v: any) => setForm((p: any) => ({ ...p, [k]: v }))

  const handleSave = () => {
    const item: Consumable = { ...form, id: consumable?.id || generateConsumableId() }
    onSave(item)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Package2 className="h-5 w-5 text-primary" />
            {isEdit ? "تعديل مستهلك" : "إضافة مستهلك جديد"}
          </DialogTitle>
        </DialogHeader>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          {/* Basic Info */}
          <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
            <h3 className="text-sm font-bold text-primary">البيانات الأساسية</h3>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>الاسم *</Label><Input value={form.name} onChange={e => update("name", e.target.value)} /></div>
              <div>
                <Label>الفئة *</Label>
                <Select value={form.category} onValueChange={v => update("category", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CONSUMABLE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>الوحدة</Label><Input value={form.unit} onChange={e => update("unit", e.target.value)} /></div>
              <div><Label>الباركود</Label><Input value={form.barcode} onChange={e => update("barcode", e.target.value)} /></div>
            </div>
          </div>

          {/* Stock Levels */}
          <div className="rounded-xl border bg-info/5 p-4 space-y-3">
            <h3 className="text-sm font-bold text-info">مستويات المخزون</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><Label>المخزون الحالي</Label><Input type="number" value={form.currentStock} onChange={e => update("currentStock", +e.target.value)} /></div>
              <div><Label>نقطة إعادة الطلب</Label><Input type="number" value={form.reorderLevel} onChange={e => update("reorderLevel", +e.target.value)} /></div>
              <div><Label>الحد الأقصى</Label><Input type="number" value={form.maxStock} onChange={e => update("maxStock", +e.target.value)} /></div>
              <div><Label>المعدل الشهري</Label><Input type="number" value={form.monthlyRate} onChange={e => update("monthlyRate", +e.target.value)} /></div>
            </div>
          </div>

          {/* Financial & Supplier */}
          <div className="rounded-xl border bg-warning/5 p-4 space-y-3">
            <h3 className="text-sm font-bold text-warning">التكلفة والتوريد</h3>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>تكلفة الوحدة (ر.س)</Label><Input type="number" value={form.unitCost} onChange={e => update("unitCost", +e.target.value)} /></div>
              <div><Label>المورد</Label><Input value={form.supplier} onChange={e => update("supplier", e.target.value)} /></div>
              <div><Label>الموقع التخزيني</Label><Input value={form.location} onChange={e => update("location", e.target.value)} /></div>
              <div><Label>آخر تعبئة</Label><Input type="date" value={form.lastRefill} onChange={e => update("lastRefill", e.target.value)} /></div>
            </div>
          </div>

          {/* Batch & Expiry */}
          <div className="rounded-xl border bg-destructive/5 p-4 space-y-3">
            <h3 className="text-sm font-bold text-destructive">الصلاحية والدُفعة</h3>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>تاريخ الانتهاء</Label><Input type="date" value={form.expiryDate || ""} onChange={e => update("expiryDate", e.target.value)} /></div>
              <div><Label>رقم الدُفعة</Label><Input value={form.batchNumber || ""} onChange={e => update("batchNumber", e.target.value)} /></div>
            </div>
          </div>

          <div><Label>ملاحظات</Label><Textarea value={form.notes || ""} onChange={e => update("notes", e.target.value)} rows={2} /></div>

          <div className="flex gap-2 justify-end pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 ml-1" />إلغاء</Button>
            <Button onClick={handleSave} disabled={!form.name}><Save className="h-4 w-4 ml-1" />{isEdit ? "حفظ التعديلات" : "إضافة"}</Button>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  )
}
