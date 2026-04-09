import { useState, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { toast } from "@/components/ui/sonner"
import type { WarrantyContract, WarrantyType } from "@/utils/assetExtendedHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (data: Omit<WarrantyContract, "id">) => void
  editData?: WarrantyContract | null
}

export function WarrantyFormDialog({ open, onClose, onSubmit, editData }: Props) {
  const { data: dbAssets } = useAssets()
  const allAssets = (dbAssets || []).map(mapDbAssetToUi)
  const [type, setType] = useState<WarrantyType>(editData?.type || "ضمان مصنع")
  const [assetId, setAssetId] = useState(editData?.assetId || "")
  const [provider, setProvider] = useState(editData?.provider || "")
  const [startDate, setStartDate] = useState(editData?.startDate || "")
  const [endDate, setEndDate] = useState(editData?.endDate || "")
  const [coverage, setCoverage] = useState(editData?.coverage || "")
  const [cost, setCost] = useState(editData?.cost?.toString() || "0")
  const [contactInfo, setContactInfo] = useState(editData?.contactInfo || "")
  const [contractNumber, setContractNumber] = useState(editData?.contractNumber || "")
  const [autoRenew, setAutoRenew] = useState(editData?.autoRenew || false)
  const [renewalDate, setRenewalDate] = useState(editData?.renewalDate || "")
  const [slaResponseTime, setSlaResponseTime] = useState(editData?.slaResponseTime || "")
  const [slaResolutionTime, setSlaResolutionTime] = useState(editData?.slaResolutionTime || "")
  const [notes, setNotes] = useState(editData?.notes || "")

  const selectedAsset = allAssets.find(a => a.id === assetId)

  const handleSubmit = useCallback(() => {
    if (!assetId || !provider || !startDate || !endDate || !coverage) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة")
      return
    }
    const today = new Date()
    const end = new Date(endDate)
    const diffDays = Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    let status: WarrantyContract["status"] = "ساري"
    if (diffDays <= 0) status = "منتهي"
    else if (diffDays <= 90) status = "قريب الانتهاء"

    onSubmit({
      assetId,
      assetName: selectedAsset?.name || editData?.assetName || "",
      type,
      provider,
      startDate,
      endDate,
      coverage,
      cost: parseFloat(cost) || 0,
      status,
      contactInfo,
      contractNumber,
      autoRenew,
      renewalDate: renewalDate || undefined,
      slaResponseTime: slaResponseTime || undefined,
      slaResolutionTime: slaResolutionTime || undefined,
      notes,
      attachments: editData?.attachments || [],
      renewalHistory: editData?.renewalHistory || [],
    })
    onClose()
    toast.success(editData ? "تم تحديث العقد/الضمان بنجاح" : "تم إضافة العقد/الضمان بنجاح")
  }, [assetId, provider, startDate, endDate, coverage, cost, type, contactInfo, contractNumber, autoRenew, renewalDate, slaResponseTime, slaResolutionTime, notes, selectedAsset, editData, onSubmit, onClose])

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{editData ? "تعديل العقد/الضمان" : "إضافة عقد/ضمان جديد"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Type */}
          <div>
            <Label className="text-sm font-medium">نوع العقد/الضمان *</Label>
            <Select value={type} onValueChange={v => setType(v as WarrantyType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ضمان مصنع">🛡️ ضمان مصنع</SelectItem>
                <SelectItem value="عقد صيانة">🔧 عقد صيانة</SelectItem>
                <SelectItem value="SLA">📋 اتفاقية مستوى خدمة (SLA)</SelectItem>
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
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">مزود الخدمة *</Label>
              <Input value={provider} onChange={e => setProvider(e.target.value)} placeholder="اسم الشركة أو الوكيل" />
            </div>
            <div>
              <Label className="text-sm font-medium">رقم العقد</Label>
              <Input value={contractNumber} onChange={e => setContractNumber(e.target.value)} placeholder="رقم مرجعي" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">تاريخ البداية *</Label>
              <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
            </div>
            <div>
              <Label className="text-sm font-medium">تاريخ النهاية *</Label>
              <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
            </div>
          </div>

          <div>
            <Label className="text-sm font-medium">نطاق التغطية *</Label>
            <Textarea value={coverage} onChange={e => setCoverage(e.target.value)} placeholder="وصف تفصيلي لما يغطيه العقد/الضمان..." rows={2} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">التكلفة (ريال)</Label>
              <Input type="number" value={cost} onChange={e => setCost(e.target.value)} min="0" />
            </div>
            <div>
              <Label className="text-sm font-medium">معلومات التواصل</Label>
              <Input value={contactInfo} onChange={e => setContactInfo(e.target.value)} placeholder="هاتف أو بريد إلكتروني" />
            </div>
          </div>

          {/* SLA Fields */}
          {(type === "SLA" || type === "عقد صيانة") && (
            <div className="grid grid-cols-2 gap-4 p-3 rounded-lg bg-muted/30 border border-border/50">
              <div>
                <Label className="text-sm font-medium">وقت الاستجابة (SLA)</Label>
                <Input value={slaResponseTime} onChange={e => setSlaResponseTime(e.target.value)} placeholder="مثال: 4 ساعات" />
              </div>
              <div>
                <Label className="text-sm font-medium">وقت الحل (SLA)</Label>
                <Input value={slaResolutionTime} onChange={e => setSlaResolutionTime(e.target.value)} placeholder="مثال: 24 ساعة" />
              </div>
            </div>
          )}

          {/* Auto Renew */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50">
            <div>
              <Label className="text-sm font-medium">تجديد تلقائي</Label>
              <p className="text-xs text-muted-foreground">تجديد العقد تلقائياً عند اقتراب الانتهاء</p>
            </div>
            <Switch checked={autoRenew} onCheckedChange={setAutoRenew} />
          </div>

          {autoRenew && (
            <div>
              <Label className="text-sm font-medium">تاريخ التجديد</Label>
              <Input type="date" value={renewalDate} onChange={e => setRenewalDate(e.target.value)} />
            </div>
          )}

          <div>
            <Label className="text-sm font-medium">ملاحظات</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="ملاحظات إضافية..." rows={2} />
          </div>

          <div className="flex gap-3 pt-2">
            <Button className="flex-1" onClick={handleSubmit}>{editData ? "حفظ التعديلات" : "إضافة"}</Button>
            <Button variant="outline" onClick={onClose}>إلغاء</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
