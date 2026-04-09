import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { type DisposalRecord } from "@/utils/assetHelpers"
import { Paperclip, X, FileText, Image } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { toast } from "@/components/ui/sonner"

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (data: Omit<DisposalRecord, "id">) => void
  editData?: DisposalRecord | null
}

const methods: DisposalRecord["method"][] = ["بيع", "إعدام", "تبرع", "إرجاع للمورد"]
const priorities: DisposalRecord["priority"][] = ["عالية", "متوسطة", "منخفضة"]

export function DisposalFormDialog({ open, onClose, onSubmit, editData }: Props) {
  const [form, setForm] = useState({
    assetId: "", assetName: "", assetCategory: "",
    method: "إعدام" as DisposalRecord["method"],
    reason: "", requestDate: new Date().toISOString().split("T")[0],
    requestedBy: "", bookValue: 0, disposalValue: 0,
    priority: "متوسطة" as DisposalRecord["priority"],
    buyerName: "", recipientOrg: "", notes: "",
  })
  const [attachments, setAttachments] = useState<DisposalRecord["attachments"]>([])
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (editData) {
      setForm({
        assetId: editData.assetId, assetName: editData.assetName,
        assetCategory: editData.assetCategory || "",
        method: editData.method, reason: editData.reason,
        requestDate: editData.requestDate, requestedBy: editData.requestedBy,
        bookValue: editData.bookValue, disposalValue: editData.disposalValue,
        priority: editData.priority, buyerName: editData.buyerName || "",
        recipientOrg: editData.recipientOrg || "", notes: editData.notes || "",
      })
      setAttachments(editData.attachments || [])
    } else {
      setForm({
        assetId: "", assetName: "", assetCategory: "",
        method: "إعدام", reason: "",
        requestDate: new Date().toISOString().split("T")[0],
        requestedBy: "", bookValue: 0, disposalValue: 0,
        priority: "متوسطة", buyerName: "", recipientOrg: "", notes: "",
      })
      setAttachments([])
    }
  }, [editData, open])

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files?.length) return
    setUploading(true)
    const newAttachments: NonNullable<DisposalRecord["attachments"]> = []
    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) { toast.error(`${file.name} أكبر من 10MB`); continue }
      const path = `disposal/${Date.now()}-${file.name}`
      const { error } = await supabase.storage.from("key-card-attachments").upload(path, file)
      if (error) { toast.error(`خطأ رفع ${file.name}`); continue }
      const { data: urlData } = supabase.storage.from("key-card-attachments").getPublicUrl(path)
      newAttachments.push({ name: file.name, url: urlData.publicUrl, type: file.type, size: file.size, uploadedAt: new Date().toISOString() })
    }
    setAttachments(prev => [...(prev || []), ...newAttachments])
    setUploading(false)
    e.target.value = ""
  }

  const handleSubmit = () => {
    if (!form.assetName || !form.reason || !form.requestedBy) {
      toast.error("يرجى تعبئة الحقول المطلوبة"); return
    }
    const gainLoss = form.disposalValue - form.bookValue
    onSubmit({
      assetId: form.assetId, assetName: form.assetName, assetCategory: form.assetCategory,
      method: form.method, reason: form.reason,
      requestDate: form.requestDate, requestedBy: form.requestedBy,
      approvalDate: "", disposalDate: "",
      bookValue: form.bookValue, disposalValue: form.disposalValue,
      gainLoss, approvedBy: "", status: "معلق",
      priority: form.priority,
      buyerName: form.method === "بيع" ? form.buyerName : undefined,
      recipientOrg: form.method === "تبرع" ? form.recipientOrg : undefined,
      notes: form.notes || undefined,
      attachments: attachments?.length ? attachments : undefined,
    })
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{editData ? "تعديل طلب الاستبعاد" : "طلب استبعاد جديد"}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>رقم الأصل *</Label><Input value={form.assetId} onChange={e => setForm(f => ({ ...f, assetId: e.target.value }))} placeholder="AST-XXX" /></div>
            <div><Label>اسم الأصل *</Label><Input value={form.assetName} onChange={e => setForm(f => ({ ...f, assetName: e.target.value }))} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>فئة الأصل</Label><Input value={form.assetCategory} onChange={e => setForm(f => ({ ...f, assetCategory: e.target.value }))} /></div>
            <div><Label>مقدم الطلب *</Label><Input value={form.requestedBy} onChange={e => setForm(f => ({ ...f, requestedBy: e.target.value }))} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>طريقة الاستبعاد</Label>
              <Select value={form.method} onValueChange={v => setForm(f => ({ ...f, method: v as any }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{methods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>الأولوية</Label>
              <Select value={form.priority} onValueChange={v => setForm(f => ({ ...f, priority: v as any }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>تاريخ الطلب</Label><Input type="date" value={form.requestDate} onChange={e => setForm(f => ({ ...f, requestDate: e.target.value }))} /></div>
          </div>
          <div><Label>سبب الاستبعاد *</Label><Textarea value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} rows={2} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>القيمة الدفترية (ر.س)</Label><Input type="number" value={form.bookValue} onChange={e => setForm(f => ({ ...f, bookValue: +e.target.value }))} /></div>
            <div><Label>قيمة الاستبعاد (ر.س)</Label><Input type="number" value={form.disposalValue} onChange={e => setForm(f => ({ ...f, disposalValue: +e.target.value }))} /></div>
          </div>
          {form.method === "بيع" && (
            <div><Label>اسم المشتري</Label><Input value={form.buyerName} onChange={e => setForm(f => ({ ...f, buyerName: e.target.value }))} /></div>
          )}
          {form.method === "تبرع" && (
            <div><Label>الجهة المستفيدة</Label><Input value={form.recipientOrg} onChange={e => setForm(f => ({ ...f, recipientOrg: e.target.value }))} /></div>
          )}
          <div><Label>ملاحظات</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>

          {/* Attachments */}
          <div>
            <Label>المرفقات</Label>
            <label className="mt-1 flex items-center justify-center gap-2 border-2 border-dashed rounded-lg p-3 cursor-pointer hover:bg-muted/30 transition-colors">
              <Paperclip className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">{uploading ? "جاري الرفع..." : "إرفاق ملفات"}</span>
              <input type="file" multiple className="hidden" onChange={handleFileUpload} disabled={uploading} accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx" />
            </label>
            {attachments && attachments.length > 0 && (
              <div className="mt-2 space-y-1">
                {attachments.map((a, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs p-1.5 rounded bg-muted/30">
                    {a.type.includes("image") ? <Image className="h-3 w-3" /> : <FileText className="h-3 w-3" />}
                    <span className="truncate flex-1">{a.name}</span>
                    <Button variant="ghost" size="sm" className="h-5 w-5 p-0" onClick={() => setAttachments(prev => prev?.filter((_, j) => j !== i))}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button onClick={handleSubmit} className="flex-1">{editData ? "حفظ التعديلات" : "تقديم طلب الاستبعاد"}</Button>
            <Button variant="outline" onClick={onClose}>إلغاء</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
