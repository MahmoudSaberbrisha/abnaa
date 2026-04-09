import { useState, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Plus, X } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import type { MaintenanceRecord, MaintenanceType, MaintenancePriority } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (data: Omit<MaintenanceRecord, "id">) => void
  editData?: MaintenanceRecord | null
}

export function MaintenanceFormDialog({ open, onClose, onSubmit, editData }: Props) {
  const { data: dbAssets } = useAssets()
  const allAssets = (dbAssets || []).map(mapDbAssetToUi)
  const [type, setType] = useState<MaintenanceType>(editData?.type || "علاجية")
  const [assetId, setAssetId] = useState(editData?.assetId || "")
  const [description, setDescription] = useState(editData?.description || "")
  const [priority, setPriority] = useState<MaintenancePriority>(editData?.priority || "متوسطة")
  const [scheduledDate, setScheduledDate] = useState(editData?.scheduledDate || "")
  const [estimatedCost, setEstimatedCost] = useState(editData?.estimatedCost?.toString() || "0")
  const [technician, setTechnician] = useState(editData?.technician || "")
  const [notes, setNotes] = useState(editData?.notes || "")
  const [rootCause, setRootCause] = useState(editData?.rootCause || "")
  const [requestedBy, setRequestedBy] = useState(editData?.requestedBy || "")
  const [parts, setParts] = useState<{ name: string; quantity: number; cost: number }[]>(editData?.partsUsed || [])
  const [newPartName, setNewPartName] = useState("")
  const [newPartQty, setNewPartQty] = useState("1")
  const [newPartCost, setNewPartCost] = useState("0")

  const selectedAsset = allAssets.find(a => a.id === assetId)

  const addPart = () => {
    if (!newPartName) return
    setParts(p => [...p, { name: newPartName, quantity: parseInt(newPartQty) || 1, cost: parseFloat(newPartCost) || 0 }])
    setNewPartName(""); setNewPartQty("1"); setNewPartCost("0")
  }

  const handleSubmit = useCallback(() => {
    if (!assetId || !description || !scheduledDate || !technician) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة")
      return
    }
    onSubmit({
      assetId,
      assetName: selectedAsset?.name || editData?.assetName || "",
      type,
      description,
      status: editData?.status || "مجدولة",
      priority,
      scheduledDate,
      completedDate: editData?.completedDate,
      cost: editData?.cost || 0,
      estimatedCost: parseFloat(estimatedCost) || 0,
      technician,
      notes,
      rootCause: rootCause || undefined,
      requestedBy: requestedBy || undefined,
      partsUsed: parts.length > 0 ? parts : undefined,
      attachments: editData?.attachments || [],
    })
    onClose()
    toast.success(editData ? "تم تحديث طلب الصيانة" : "تم إنشاء طلب الصيانة بنجاح")
  }, [assetId, description, scheduledDate, technician, type, priority, estimatedCost, notes, rootCause, requestedBy, parts, selectedAsset, editData, onSubmit, onClose])

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{editData ? "تعديل طلب الصيانة" : "طلب صيانة جديد"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Type */}
          <div>
            <Label className="text-sm font-medium">نوع الصيانة *</Label>
            <Select value={type} onValueChange={v => setType(v as MaintenanceType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="وقائية">🛡️ وقائية (Preventive)</SelectItem>
                <SelectItem value="علاجية">🔧 علاجية (Corrective)</SelectItem>
                <SelectItem value="تنبؤية">🤖 تنبؤية (Predictive AI)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Asset */}
          <div>
            <Label className="text-sm font-medium">الأصل *</Label>
            <Select value={assetId} onValueChange={setAssetId}>
              <SelectTrigger><SelectValue placeholder="اختر الأصل" /></SelectTrigger>
              <SelectContent>
                {allAssets.map(a => (
                  <SelectItem key={a.id} value={a.id}>
                    <span className="font-mono text-xs text-muted-foreground ml-2">{a.id}</span> {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedAsset && (
              <div className="mt-2 p-2 rounded-md bg-muted/50 text-xs flex gap-4">
                <span>الموقع: <strong>{selectedAsset.location}</strong></span>
                <span>الحالة: <Badge variant="outline" className="text-[10px] px-1">{selectedAsset.condition}</Badge></span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">الأولوية *</Label>
              <Select value={priority} onValueChange={v => setPriority(v as MaintenancePriority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="حرجة">🔴 حرجة</SelectItem>
                  <SelectItem value="عالية">🟠 عالية</SelectItem>
                  <SelectItem value="متوسطة">🟡 متوسطة</SelectItem>
                  <SelectItem value="منخفضة">🟢 منخفضة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium">التاريخ المجدول *</Label>
              <Input type="date" value={scheduledDate} onChange={e => setScheduledDate(e.target.value)} />
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">وصف العمل المطلوب *</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="وصف تفصيلي لأعمال الصيانة المطلوبة..." rows={2} />
          </div>

          {type === "علاجية" && (
            <div>
              <Label className="text-sm font-medium">السبب الجذري</Label>
              <Input value={rootCause} onChange={e => setRootCause(e.target.value)} placeholder="ما سبب العطل؟" />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">الفني/المقاول *</Label>
              <Input value={technician} onChange={e => setTechnician(e.target.value)} placeholder="اسم الفني أو الشركة" />
            </div>
            <div>
              <Label className="text-sm font-medium">التكلفة التقديرية (ريال)</Label>
              <Input type="number" value={estimatedCost} onChange={e => setEstimatedCost(e.target.value)} min="0" />
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">مقدم الطلب</Label>
            <Input value={requestedBy} onChange={e => setRequestedBy(e.target.value)} placeholder="اسم مقدم الطلب" />
          </div>

          {/* Parts */}
          <div className="p-3 rounded-lg bg-muted/30 border border-border/50 space-y-3">
            <Label className="text-sm font-medium">قطع الغيار والمواد</Label>
            {parts.map((p, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <span className="flex-1">{p.name}</span>
                <span className="text-muted-foreground">×{p.quantity}</span>
                <span className="font-medium">{p.cost} ر.س</span>
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setParts(prev => prev.filter((_, j) => j !== i))}>
                  <X className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}
            <div className="flex gap-2">
              <Input className="flex-1" placeholder="اسم القطعة" value={newPartName} onChange={e => setNewPartName(e.target.value)} />
              <Input className="w-16" type="number" placeholder="عدد" value={newPartQty} onChange={e => setNewPartQty(e.target.value)} min="1" />
              <Input className="w-24" type="number" placeholder="تكلفة" value={newPartCost} onChange={e => setNewPartCost(e.target.value)} min="0" />
              <Button variant="outline" size="icon" onClick={addPart}><Plus className="h-4 w-4" /></Button>
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">ملاحظات</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="ملاحظات إضافية..." rows={2} />
          </div>

          <div className="flex gap-3 pt-2">
            <Button className="flex-1" onClick={handleSubmit}>{editData ? "حفظ التعديلات" : "إنشاء الطلب"}</Button>
            <Button variant="outline" onClick={onClose}>إلغاء</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
