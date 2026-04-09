import { useState, useCallback } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { MapPin, Users, RefreshCw, ArrowUpDown, Scissors, Merge, Paperclip, X, FileText, Image, File } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import type { AssetMovement, MovementType } from "@/utils/assetExtendedHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { mapDbAssetToUi } from "@/utils/assetHelpers"
import { supabase } from "@/integrations/supabase/client"

const BUCKET = "key-card-attachments"

const movementTypes: { type: MovementType; label: string; icon: any; description: string }[] = [
  { type: "نقل موقع", label: "نقل موقع", icon: MapPin, description: "نقل الأصل من موقع إلى آخر" },
  { type: "تغيير عهدة", label: "تغيير عهدة", icon: Users, description: "تغيير الشخص المسؤول عن الأصل" },
  { type: "إعادة تصنيف", label: "إعادة تصنيف", icon: RefreshCw, description: "تغيير فئة أو تصنيف الأصل" },
  { type: "تحسين (CapEx)", label: "تحسين (CapEx)", icon: ArrowUpDown, description: "رسملة تحسينات جوهرية على الأصل" },
  { type: "تجزئة", label: "تجزئة", icon: Scissors, description: "تقسيم أصل واحد إلى عدة وحدات" },
  { type: "دمج", label: "دمج", icon: Merge, description: "دمج عدة أصول في وحدة واحدة" },
]

interface AttachmentInfo {
  name: string
  url: string
  type: string
  size: number
  uploadedAt: string
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileIcon(type: string) {
  if (type.startsWith("image/")) return <Image className="h-4 w-4 text-blue-500" />
  if (type.includes("pdf")) return <FileText className="h-4 w-4 text-destructive" />
  return <File className="h-4 w-4 text-muted-foreground" />
}

interface Props {
  open: boolean
  onClose: () => void
  onSubmit: (movement: Omit<AssetMovement, "id">) => void
}

export function MovementRequestDialog({ open, onClose, onSubmit }: Props) {
  const { data: dbAssets } = useAssets()
  const allAssets = (dbAssets || []).map(mapDbAssetToUi)
  const [selectedType, setSelectedType] = useState<MovementType>("نقل موقع")
  const [assetId, setAssetId] = useState("")
  const [fromValue, setFromValue] = useState("")
  const [toValue, setToValue] = useState("")
  const [reason, setReason] = useState("")
  const [notes, setNotes] = useState("")
  const [priority, setPriority] = useState<"عاجل" | "عالي" | "عادي">("عادي")
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([])
  const [uploading, setUploading] = useState(false)

  const selectedAsset = allAssets.find(a => a.id === assetId)

  const resetForm = useCallback(() => {
    setAssetId("")
    setFromValue("")
    setToValue("")
    setReason("")
    setNotes("")
    setPriority("عادي")
    setAttachments([])
  }, [])

  const handleAssetChange = useCallback((id: string) => {
    setAssetId(id)
    const asset = allAssets.find(a => a.id === id)
    if (!asset) return
    if (selectedType === "نقل موقع") setFromValue(asset.location)
    else if (selectedType === "تغيير عهدة") setFromValue(asset.user)
    else if (selectedType === "إعادة تصنيف") setFromValue(`${asset.category} → ${asset.subCategory}`)
    else if (selectedType === "تحسين (CapEx)") setFromValue(`القيمة الحالية: ${asset.currentValue.toLocaleString()} ريال`)
    else setFromValue("")
  }, [selectedType])

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    
    setUploading(true)
    const newAttachments: AttachmentInfo[] = []

    for (const file of Array.from(files)) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error(`الملف ${file.name} أكبر من 10 ميجابايت`)
        continue
      }
      const path = `movements/${Date.now()}-${file.name}`
      const { error } = await supabase.storage.from(BUCKET).upload(path, file)
      if (error) {
        toast.error(`خطأ في رفع ${file.name}`)
        continue
      }
      const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path)
      newAttachments.push({
        name: file.name,
        url: urlData.publicUrl,
        type: file.type,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      })
    }

    setAttachments(prev => [...prev, ...newAttachments])
    if (newAttachments.length > 0) toast.success(`تم رفع ${newAttachments.length} ملف`)
    setUploading(false)
    e.target.value = ""
  }, [])

  const removeAttachment = useCallback((index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }, [])

  const handleSubmit = useCallback(() => {
    if (!assetId || !fromValue || !toValue || !reason) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة")
      return
    }
    onSubmit({
      assetId,
      assetName: selectedAsset?.name || "",
      type: selectedType,
      fromValue,
      toValue,
      requestedBy: "المستخدم الحالي",
      requestDate: new Date().toISOString().split("T")[0],
      approvedBy: "",
      status: "معلق",
      priority,
      reason,
      notes,
      attachments,
      approvalHistory: [],
    })
    resetForm()
    onClose()
    toast.success("تم إنشاء طلب الحركة بنجاح")
  }, [assetId, fromValue, toValue, reason, selectedType, priority, notes, attachments, selectedAsset, onSubmit, onClose, resetForm])

  const getFromLabel = () => {
    switch (selectedType) {
      case "نقل موقع": return "الموقع الحالي"
      case "تغيير عهدة": return "الحائز الحالي"
      case "إعادة تصنيف": return "التصنيف الحالي"
      case "تحسين (CapEx)": return "الوضع الحالي"
      case "تجزئة": return "الأصل الأصلي"
      case "دمج": return "الأصول المراد دمجها"
    }
  }

  const getToLabel = () => {
    switch (selectedType) {
      case "نقل موقع": return "الموقع الجديد"
      case "تغيير عهدة": return "الحائز الجديد"
      case "إعادة تصنيف": return "التصنيف الجديد"
      case "تحسين (CapEx)": return "وصف التحسين وقيمته"
      case "تجزئة": return "الوحدات الناتجة"
      case "دمج": return "الأصل المدمج الناتج"
    }
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-lg">طلب حركة جديد</DialogTitle>
        </DialogHeader>

        <div className="space-y-5">
          {/* Movement Type Selection */}
          <div>
            <Label className="text-sm font-medium mb-2 block">نوع الحركة</Label>
            <Tabs value={selectedType} onValueChange={v => { setSelectedType(v as MovementType); setFromValue(""); setToValue("") }}>
              <TabsList className="grid grid-cols-3 gap-1 h-auto p-1">
                {movementTypes.map(mt => {
                  const Icon = mt.icon
                  return (
                    <TabsTrigger key={mt.type} value={mt.type} className="text-xs py-2 px-2 gap-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                      <Icon className="h-3.5 w-3.5" />
                      {mt.label}
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </Tabs>
            <p className="text-xs text-muted-foreground mt-1">
              {movementTypes.find(t => t.type === selectedType)?.description}
            </p>
          </div>

          {/* Asset Selection */}
          <div>
            <Label className="text-sm font-medium">الأصل *</Label>
            <Select value={assetId} onValueChange={handleAssetChange}>
              <SelectTrigger><SelectValue placeholder="اختر الأصل" /></SelectTrigger>
              <SelectContent>
                {allAssets.map(a => (
                  <SelectItem key={a.id} value={a.id}>
                    <span className="font-mono text-xs text-muted-foreground ml-2">{a.id}</span>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedAsset && (
              <div className="mt-2 p-2 rounded-md bg-muted/50 text-xs space-y-1">
                <div className="flex gap-4">
                  <span>الموقع: <strong>{selectedAsset.location}</strong></span>
                  <span>الحائز: <strong>{selectedAsset.user}</strong></span>
                </div>
                <div className="flex gap-4">
                  <span>التصنيف: <strong>{selectedAsset.category}</strong></span>
                  <span>الحالة: <Badge variant="outline" className="text-[10px] px-1">{selectedAsset.status}</Badge></span>
                </div>
              </div>
            )}
          </div>

          {/* Priority */}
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

          {/* From / To */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">{getFromLabel()} *</Label>
              <Input value={fromValue} onChange={e => setFromValue(e.target.value)} placeholder={getFromLabel()} />
            </div>
            <div>
              <Label className="text-sm font-medium">{getToLabel()} *</Label>
              <Input value={toValue} onChange={e => setToValue(e.target.value)} placeholder={getToLabel()} />
            </div>
          </div>

          {/* Reason */}
          <div>
            <Label className="text-sm font-medium">سبب الحركة *</Label>
            <Textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="اذكر سبب طلب هذه الحركة..." rows={2} />
          </div>

          {/* Notes */}
          <div>
            <Label className="text-sm font-medium">ملاحظات إضافية</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="ملاحظات اختيارية..." rows={2} />
          </div>

          {/* Attachments */}
          <div>
            <Label className="text-sm font-medium flex items-center gap-1 mb-2">
              <Paperclip className="h-4 w-4" /> المرفقات
            </Label>
            <div className="border border-dashed border-border rounded-lg p-4 space-y-3">
              <label className="flex items-center justify-center gap-2 cursor-pointer py-3 rounded-md bg-muted/40 hover:bg-muted/60 transition-colors text-sm text-muted-foreground">
                <Paperclip className="h-4 w-4" />
                {uploading ? "جاري الرفع..." : "اضغط لإرفاق ملفات (صور، PDF، مستندات)"}
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
                  onChange={handleFileUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>

              {attachments.length > 0 && (
                <div className="space-y-2">
                  {attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30 text-sm">
                      {getFileIcon(att.type)}
                      <span className="flex-1 truncate">{att.name}</span>
                      <span className="text-xs text-muted-foreground">{formatFileSize(att.size)}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeAttachment(i)}>
                        <X className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button className="flex-1" onClick={handleSubmit} disabled={uploading}>إرسال الطلب</Button>
            <Button variant="outline" onClick={() => { resetForm(); onClose() }}>إلغاء</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
