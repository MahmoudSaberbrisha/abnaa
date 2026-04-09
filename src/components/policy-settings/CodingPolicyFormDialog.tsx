import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "@/components/ui/sonner"
import { Hash, Plus, X, Barcode, QrCode, Radio, Smartphone, Layers, GripVertical, ArrowUp, ArrowDown } from "lucide-react"

// ─── Types ───

export interface CodingPolicy {
  id: string
  name: string
  pattern: string
  example: string
  segments: { name: string; length: number; type: "ثابت" | "تسلسلي" | "تصنيف" }[]
  autoGenerate: boolean
  supportedTags: ("Barcode" | "QR Code" | "RFID" | "NFC")[]
  status: "مفعّل" | "معطّل"
  duplicateCheck: boolean
  description: string
}

export interface CodingPolicyFormData {
  name: string
  description: string
  status: "مفعّل" | "معطّل"
  segments: { name: string; length: number; type: "ثابت" | "تسلسلي" | "تصنيف" }[]
  separator: string
  autoGenerate: boolean
  duplicateCheck: boolean
  supportedTags: ("Barcode" | "QR Code" | "RFID" | "NFC")[]
  resetSequence: "سنوي" | "شهري" | "لا يُعاد"
  startFrom: number
  paddingLength: number
}

const emptyForm: CodingPolicyFormData = {
  name: "",
  description: "",
  status: "مفعّل",
  segments: [{ name: "الفئة", length: 3, type: "تصنيف" }],
  separator: "-",
  autoGenerate: true,
  duplicateCheck: true,
  supportedTags: ["Barcode", "QR Code"],
  resetSequence: "لا يُعاد",
  startFrom: 1,
  paddingLength: 4,
}

const segmentTypes: CodingPolicyFormData["segments"][0]["type"][] = ["ثابت", "تسلسلي", "تصنيف"]
const allTags = [
  { value: "Barcode" as const, label: "Barcode", icon: Barcode, color: "border-sky-500/30 bg-sky-500/5 text-sky-700" },
  { value: "QR Code" as const, label: "QR Code", icon: QrCode, color: "border-emerald-500/30 bg-emerald-500/5 text-emerald-700" },
  { value: "RFID" as const, label: "RFID", icon: Radio, color: "border-amber-500/30 bg-amber-500/5 text-amber-700" },
  { value: "NFC" as const, label: "NFC", icon: Smartphone, color: "border-violet-500/30 bg-violet-500/5 text-violet-700" },
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: CodingPolicyFormData) => void
  editData?: CodingPolicy | null
}

export default function CodingPolicyFormDialog({ open, onOpenChange, onSave, editData }: Props) {
  const [form, setForm] = useState<CodingPolicyFormData>(emptyForm)

  useEffect(() => {
    if (editData) {
      setForm({
        name: editData.name,
        description: editData.description,
        status: editData.status,
        segments: [...editData.segments],
        separator: "-",
        autoGenerate: editData.autoGenerate,
        duplicateCheck: editData.duplicateCheck,
        supportedTags: [...editData.supportedTags],
        resetSequence: "لا يُعاد",
        startFrom: 1,
        paddingLength: 4,
      })
    } else {
      setForm(emptyForm)
    }
  }, [editData, open])

  const update = <K extends keyof CodingPolicyFormData>(key: K, value: CodingPolicyFormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  // ─── Segment management ───
  const addSegment = () => {
    if (form.segments.length >= 8) return
    update("segments", [...form.segments, { name: "", length: 3, type: "ثابت" }])
  }

  const removeSegment = (index: number) => {
    if (form.segments.length <= 1) return
    update("segments", form.segments.filter((_, i) => i !== index))
  }

  const updateSegment = (index: number, field: string, value: any) => {
    const updated = [...form.segments]
    updated[index] = { ...updated[index], [field]: value }
    update("segments", updated)
  }

  const moveSegment = (index: number, direction: -1 | 1) => {
    const newIndex = index + direction
    if (newIndex < 0 || newIndex >= form.segments.length) return
    const updated = [...form.segments]
    ;[updated[index], updated[newIndex]] = [updated[newIndex], updated[index]]
    update("segments", updated)
  }

  // ─── Tag toggle ───
  const toggleTag = (tag: (typeof allTags)[0]["value"]) => {
    const current = form.supportedTags
    if (current.includes(tag)) {
      update("supportedTags", current.filter(t => t !== tag))
    } else {
      update("supportedTags", [...current, tag])
    }
  }

  // ─── Preview ───
  const actualSeparator = form.separator === "none" ? "" : form.separator
  const patternPreview = form.segments.map(s => `[${s.name || "..."}]`).join(actualSeparator)
  const examplePreview = form.segments.map(s => {
    if (s.type === "تسلسلي") return "0".repeat(Math.max(0, form.paddingLength - 1)) + form.startFrom
    if (s.type === "تصنيف") return "X".repeat(s.length)
    return "A".repeat(s.length)
  }).join(actualSeparator)

  const handleSave = () => {
    if (!form.name.trim()) {
      toast.error("يرجى إدخال اسم السياسة")
      return
    }
    if (form.segments.some(s => !s.name.trim())) {
      toast.error("يرجى تسمية جميع المقاطع")
      return
    }
    if (form.supportedTags.length === 0) {
      toast.error("يرجى اختيار نظام تعريف واحد على الأقل")
      return
    }
    onSave(form)
    onOpenChange(false)
    toast.success(editData ? "تم تحديث سياسة التكويد بنجاح" : "تم إضافة سياسة التكويد بنجاح")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Hash className="h-5 w-5 text-primary" />
            {editData ? "تعديل سياسة التكويد" : "إضافة سياسة تكويد جديدة"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* ─── Section 1: Basic Info ─── */}
          <SectionHeader icon={<Hash className="h-4.5 w-4.5" />} title="معلومات السياسة" variant="primary" />
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label>اسم السياسة *</Label>
              <Input value={form.name} onChange={e => update("name", e.target.value)} placeholder="مثال: تكويد الأجهزة الإلكترونية" />
            </div>
            <div className="space-y-1.5">
              <Label>الحالة</Label>
              <Select value={form.status} onValueChange={v => update("status", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="مفعّل">مفعّل</SelectItem>
                  <SelectItem value="معطّل">معطّل</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>الوصف</Label>
            <Textarea value={form.description} onChange={e => update("description", e.target.value)} placeholder="وصف مختصر للسياسة..." rows={2} />
          </div>

          {/* ─── Section 2: Segments ─── */}
          <SectionHeader icon={<Layers className="h-4.5 w-4.5" />} title="المقاطع (Segments)" variant="secondary" />

          <div className="space-y-3">
            {form.segments.map((seg, i) => (
              <div key={i} className="flex items-center gap-2 p-3 rounded-lg border border-border/50 bg-muted/20">
                {/* Reorder */}
                <div className="flex flex-col gap-0.5">
                  <Button variant="ghost" size="icon" className="h-5 w-5" disabled={i === 0} onClick={() => moveSegment(i, -1)}>
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-5 w-5" disabled={i === form.segments.length - 1} onClick={() => moveSegment(i, 1)}>
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>

                <Badge variant="outline" className="text-[10px] w-6 h-6 rounded-full flex items-center justify-center shrink-0">
                  {i + 1}
                </Badge>

                {/* Name */}
                <div className="flex-1 space-y-1">
                  <Input
                    value={seg.name}
                    onChange={e => updateSegment(i, "name", e.target.value)}
                    placeholder="اسم المقطع"
                    className="h-8 text-xs"
                  />
                </div>

                {/* Length */}
                <div className="w-20 space-y-1">
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={seg.length}
                    onChange={e => updateSegment(i, "length", +e.target.value)}
                    className="h-8 text-xs font-mono"
                    dir="ltr"
                  />
                </div>

                {/* Type */}
                <div className="w-28">
                  <Select value={seg.type} onValueChange={v => updateSegment(i, "type", v)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {segmentTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {/* Remove */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-destructive hover:text-destructive shrink-0"
                  disabled={form.segments.length <= 1}
                  onClick={() => removeSegment(i)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}

            <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={addSegment} disabled={form.segments.length >= 8}>
              <Plus className="h-3 w-3" /> إضافة مقطع
            </Button>
          </div>

          {/* Separator & sequence settings */}
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">الفاصل</Label>
              <Select value={form.separator} onValueChange={v => update("separator", v)}>
                <SelectTrigger className="font-mono"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="-">شرطة (-)</SelectItem>
                  <SelectItem value="/">خط مائل (/)</SelectItem>
                  <SelectItem value=".">نقطة (.)</SelectItem>
                  <SelectItem value="_">شرطة سفلية (_)</SelectItem>
                  <SelectItem value="none">بدون فاصل</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">بدء التسلسل</Label>
              <Input type="number" min={1} value={form.startFrom} onChange={e => update("startFrom", +e.target.value)} className="font-mono" dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">طول الترقيم</Label>
              <Input type="number" min={1} max={10} value={form.paddingLength} onChange={e => update("paddingLength", +e.target.value)} className="font-mono" dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">إعادة التسلسل</Label>
              <Select value={form.resetSequence} onValueChange={v => update("resetSequence", v as any)}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="لا يُعاد">لا يُعاد</SelectItem>
                  <SelectItem value="سنوي">سنوي</SelectItem>
                  <SelectItem value="شهري">شهري</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Live Preview */}
          <div className="bg-muted/40 rounded-lg p-4 space-y-2 border border-border/30">
            <span className="text-xs font-semibold text-muted-foreground">معاينة مباشرة</span>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">النمط:</span>
              <code className="bg-background px-3 py-1 rounded text-sm font-mono border border-border">{patternPreview}</code>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">مثال:</span>
              <Badge variant="outline" className="font-mono text-sm bg-primary/5 text-primary border-primary/20 px-3">{examplePreview}</Badge>
            </div>
          </div>

          {/* ─── Section 3: Identification Tags ─── */}
          <SectionHeader icon={<QrCode className="h-4.5 w-4.5" />} title="أنظمة التعريف" variant="accent" />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {allTags.map(tag => {
              const TagIcon = tag.icon
              const isSelected = form.supportedTags.includes(tag.value)
              return (
                <button
                  key={tag.value}
                  type="button"
                  onClick={() => toggleTag(tag.value)}
                  className={`p-4 rounded-xl border-2 transition-all text-center space-y-2 ${
                    isSelected
                      ? `${tag.color} border-current shadow-sm`
                      : "border-border/40 bg-muted/20 text-muted-foreground hover:border-border"
                  }`}
                >
                  <TagIcon className={`h-8 w-8 mx-auto ${isSelected ? "" : "opacity-40"}`} />
                  <p className="text-sm font-semibold">{tag.label}</p>
                  <Badge variant={isSelected ? "default" : "secondary"} className="text-[10px]">
                    {isSelected ? "مفعّل" : "معطّل"}
                  </Badge>
                </button>
              )
            })}
          </div>

          {/* ─── Section 4: Options ─── */}
          <SectionHeader icon={<GripVertical className="h-4.5 w-4.5" />} title="خيارات متقدمة" variant="info" />

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-3 rounded-lg border border-border/30 bg-muted/10">
              <div>
                <Label className="text-sm">التوليد التلقائي</Label>
                <p className="text-[10px] text-muted-foreground">توليد الكود تلقائياً عند إنشاء أصل</p>
              </div>
              <Switch checked={form.autoGenerate} onCheckedChange={v => update("autoGenerate", v)} />
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg border border-border/30 bg-muted/10">
              <div>
                <Label className="text-sm">فحص التكرار</Label>
                <p className="text-[10px] text-muted-foreground">منع إدخال أكواد مكررة</p>
              </div>
              <Switch checked={form.duplicateCheck} onCheckedChange={v => update("duplicateCheck", v)} />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSave}>{editData ? "حفظ التعديلات" : "إضافة السياسة"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Helper: Section Header ───
function SectionHeader({ icon, title, variant = "primary" }: { icon: React.ReactNode; title: string; variant?: "primary" | "secondary" | "accent" | "info" }) {
  return (
    <div className={`form-section-header ${variant}`}>
      {icon} {title}
    </div>
  )
}
