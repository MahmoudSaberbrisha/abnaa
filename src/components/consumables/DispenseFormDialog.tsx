import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { DispenseRequest, Consumable, generateDispenseId } from "@/utils/consumableHelpers"
import { useConsumables } from "@/hooks/useConsumablesData"
import { ClipboardList, Send } from "lucide-react"
import { motion } from "framer-motion"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (r: DispenseRequest) => void
}

export default function DispenseFormDialog({ open, onOpenChange, onSubmit }: Props) {
  const { data: consumables = [] } = useConsumables()
  const [form, setForm] = useState({
    consumableId: "", department: "", requester: "", quantity: 1, justification: "", priority: "عادي" as string
  })
  const update = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))
  const selected = (consumables as any[]).find(c => c.id === form.consumableId)

  const handleSubmit = () => {
    if (!selected || !form.requester || !form.department) return
    const req: DispenseRequest = {
      id: generateDispenseId(),
      consumableId: form.consumableId,
      consumableName: selected.name,
      department: form.department,
      requester: form.requester,
      quantity: form.quantity,
      unit: selected.unit,
      status: "جديد",
      requestDate: new Date().toISOString(),
      justification: form.justification,
      priority: form.priority as any,
    }
    onSubmit(req)
    onOpenChange(false)
    setForm({ consumableId: "", department: "", requester: "", quantity: 1, justification: "", priority: "عادي" })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" />
            طلب صرف جديد
          </DialogTitle>
        </DialogHeader>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div>
            <Label>المستهلك *</Label>
            <Select value={form.consumableId} onValueChange={v => update("consumableId", v)}>
              <SelectTrigger><SelectValue placeholder="اختر المستهلك" /></SelectTrigger>
              <SelectContent>{(consumables as any[]).map(c => <SelectItem key={c.id} value={c.id}>{c.name} ({c.current_stock || c.currentStock} {c.unit})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>مقدم الطلب *</Label><Input value={form.requester} onChange={e => update("requester", e.target.value)} /></div>
            <div><Label>القسم *</Label><Input value={form.department} onChange={e => update("department", e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>الكمية</Label><Input type="number" min={1} value={form.quantity} onChange={e => update("quantity", +e.target.value)} /></div>
            <div>
              <Label>الأولوية</Label>
              <Select value={form.priority} onValueChange={v => update("priority", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="عادي">عادي</SelectItem>
                  <SelectItem value="عاجل">عاجل</SelectItem>
                  <SelectItem value="طارئ">طارئ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div><Label>المبرر</Label><Textarea value={form.justification} onChange={e => update("justification", e.target.value)} rows={2} /></div>
          {selected && form.quantity > selected.currentStock && (
            <p className="text-destructive text-sm font-bold">⚠️ الكمية المطلوبة تتجاوز الرصيد المتاح ({selected.currentStock})</p>
          )}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <Button onClick={handleSubmit} disabled={!selected || !form.requester || !form.department}>
              <Send className="h-4 w-4 ml-1" />إرسال الطلب
            </Button>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  )
}
