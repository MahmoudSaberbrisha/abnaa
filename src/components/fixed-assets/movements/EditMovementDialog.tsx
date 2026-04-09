import { useState, useEffect, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Edit2, Clock, AlertTriangle } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import type { AssetMovement, MovementEditRecord } from "@/utils/assetExtendedHelpers"

const fieldLabels: Record<string, string> = {
  toValue: "إلى",
  fromValue: "من",
  priority: "الأولوية",
  reason: "سبب الحركة",
  notes: "ملاحظات",
}

interface Props {
  movement: AssetMovement | null
  open: boolean
  onClose: () => void
  onSave: (id: string, updates: Partial<AssetMovement>, editRecord: MovementEditRecord) => void
}

export function EditMovementDialog({ movement, open, onClose, onSave }: Props) {
  const [toValue, setToValue] = useState("")
  const [fromValue, setFromValue] = useState("")
  const [priority, setPriority] = useState<"عاجل" | "عالي" | "عادي">("عادي")
  const [reason, setReason] = useState("")
  const [notes, setNotes] = useState("")

  useEffect(() => {
    if (movement) {
      setToValue(movement.toValue)
      setFromValue(movement.fromValue)
      setPriority(movement.priority)
      setReason(movement.reason)
      setNotes(movement.notes)
    }
  }, [movement])

  const handleSave = useCallback(() => {
    if (!movement) return
    if (!toValue || !reason) {
      toast.error("يرجى تعبئة الحقول المطلوبة")
      return
    }

    const changes: { field: string; oldValue: string; newValue: string }[] = []
    if (toValue !== movement.toValue) changes.push({ field: "toValue", oldValue: movement.toValue, newValue: toValue })
    if (fromValue !== movement.fromValue) changes.push({ field: "fromValue", oldValue: movement.fromValue, newValue: fromValue })
    if (priority !== movement.priority) changes.push({ field: "priority", oldValue: movement.priority, newValue: priority })
    if (reason !== movement.reason) changes.push({ field: "reason", oldValue: movement.reason, newValue: reason })
    if (notes !== movement.notes) changes.push({ field: "notes", oldValue: movement.notes, newValue: notes })

    if (changes.length === 0) {
      toast.info("لم يتم إجراء أي تعديل")
      onClose()
      return
    }

    const editRecord: MovementEditRecord = {
      date: new Date().toISOString().split("T")[0],
      editedBy: "المستخدم الحالي",
      changes,
    }

    onSave(movement.id, { toValue, fromValue, priority, reason, notes }, editRecord)
    onClose()
    toast.success(`تم تعديل الحركة ${movement.id} بنجاح`)
  }, [movement, toValue, fromValue, priority, reason, notes, onSave, onClose])

  if (!movement) return null

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Edit2 className="h-5 w-5 text-primary" />
            تعديل الحركة {movement.id}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Info Banner */}
          <div className="flex items-center gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20 text-sm">
            <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
            <span>التعديل متاح فقط للحركات المعلقة. سيتم حفظ سجل كامل بالتغييرات.</span>
          </div>

          {/* Read-only info */}
          <Card>
            <CardContent className="p-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">الأصل</span>
                <span className="font-medium">{movement.assetName} ({movement.assetId})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">نوع الحركة</span>
                <Badge variant="outline" className="text-xs">{movement.type}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">مقدم الطلب</span>
                <span>{movement.requestedBy}</span>
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Editable fields */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">من *</Label>
              <Input value={fromValue} onChange={e => setFromValue(e.target.value)} />
            </div>
            <div>
              <Label className="text-sm font-medium">إلى *</Label>
              <Input value={toValue} onChange={e => setToValue(e.target.value)} />
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">الأولوية</Label>
            <Select value={priority} onValueChange={v => setPriority(v as any)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="عاجل">🔴 عاجل</SelectItem>
                <SelectItem value="عالي">🟡 عالي</SelectItem>
                <SelectItem value="عادي">🟢 عادي</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm font-medium">سبب الحركة *</Label>
            <Textarea value={reason} onChange={e => setReason(e.target.value)} rows={2} />
          </div>

          <div>
            <Label className="text-sm font-medium">ملاحظات</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} />
          </div>

          {/* Existing edit history */}
          {movement.editHistory && movement.editHistory.length > 0 && (
            <>
              <Separator />
              <div>
                <div className="text-sm font-medium mb-2 flex items-center gap-1">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  سجل التعديلات السابقة ({movement.editHistory.length})
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {movement.editHistory.map((edit, i) => (
                    <div key={i} className="p-2 rounded bg-muted/50 text-xs space-y-1">
                      <div className="flex justify-between text-muted-foreground">
                        <span>{edit.editedBy}</span>
                        <span>{edit.date}</span>
                      </div>
                      {edit.changes.map((c, j) => (
                        <div key={j} className="flex gap-1">
                          <Badge variant="outline" className="text-[10px] px-1">{fieldLabels[c.field] || c.field}</Badge>
                          <span className="line-through text-destructive/70">{c.oldValue.substring(0, 30)}</span>
                          <span>←</span>
                          <span className="text-success">{c.newValue.substring(0, 30)}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button className="flex-1" onClick={handleSave}>
              <Edit2 className="h-4 w-4 ml-1" /> حفظ التعديلات
            </Button>
            <Button variant="outline" onClick={onClose}>إلغاء</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
