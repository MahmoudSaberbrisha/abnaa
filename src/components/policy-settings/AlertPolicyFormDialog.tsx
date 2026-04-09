import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/components/ui/sonner"
import {
  Bell, AlertCircle, AlertTriangle, Info, Mail, MessageSquare, Smartphone,
  Zap, Plus, X, Clock, Shield
} from "lucide-react"

export interface AlertPolicy {
  id: string
  event: string
  category: "صيانة" | "مالية" | "جرد" | "عهدة" | "ضمان" | "امتثال"
  severity: "حرج" | "تحذيري" | "معلوماتي"
  triggerBefore: string
  channels: ("بريد إلكتروني" | "إشعار نظام" | "رسالة SMS" | "واتساب")[]
  recipients: string[]
  frequency: string
  status: "مفعّل" | "معطّل"
  escalateAfter?: string
  escalateLevel1?: string
  escalateLevel2?: string
  description?: string
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: AlertPolicy) => void
  editData?: AlertPolicy | null
}

const categories = ["صيانة", "مالية", "جرد", "عهدة", "ضمان", "امتثال"] as const
const severities = ["حرج", "تحذيري", "معلوماتي"] as const
const frequencies = ["مرة واحدة", "يومي", "يومي حتى التنفيذ", "أسبوعي", "شهري"] as const
const allChannels = ["بريد إلكتروني", "إشعار نظام", "رسالة SMS", "واتساب"] as const

const channelIcons: Record<string, any> = {
  "بريد إلكتروني": Mail,
  "إشعار نظام": Bell,
  "رسالة SMS": MessageSquare,
  "واتساب": Smartphone,
}

const severityConfig: Record<string, { icon: any; color: string; bg: string }> = {
  "حرج": { icon: AlertCircle, color: "text-destructive", bg: "bg-destructive/10 border-destructive/20" },
  "تحذيري": { icon: AlertTriangle, color: "text-amber-600", bg: "bg-amber-500/10 border-amber-500/20" },
  "معلوماتي": { icon: Info, color: "text-sky-600", bg: "bg-sky-500/10 border-sky-500/20" },
}

const defaultForm: AlertPolicy = {
  id: "",
  event: "",
  category: "صيانة",
  severity: "تحذيري",
  triggerBefore: "",
  channels: ["إشعار نظام"],
  recipients: [],
  frequency: "مرة واحدة",
  status: "مفعّل",
  escalateAfter: "",
  escalateLevel1: "",
  escalateLevel2: "",
  description: "",
}

export default function AlertPolicyFormDialog({ open, onOpenChange, onSave, editData }: Props) {
  const [form, setForm] = useState<AlertPolicy>(defaultForm)
  const [newRecipient, setNewRecipient] = useState("")
  const [enableEscalation, setEnableEscalation] = useState(false)

  const isEdit = !!editData

  useEffect(() => {
    if (open) {
      if (editData) {
        setForm(editData)
        setEnableEscalation(!!editData.escalateAfter)
      } else {
        setForm({ ...defaultForm, id: `ALR-${String(Date.now()).slice(-4)}` })
        setEnableEscalation(false)
      }
      setNewRecipient("")
    }
  }, [open, editData])

  const update = <K extends keyof AlertPolicy>(key: K, value: AlertPolicy[K]) =>
    setForm(prev => ({ ...prev, [key]: value }))

  const toggleChannel = (ch: typeof allChannels[number]) => {
    setForm(prev => ({
      ...prev,
      channels: prev.channels.includes(ch)
        ? prev.channels.filter(c => c !== ch)
        : [...prev.channels, ch],
    }))
  }

  const addRecipient = () => {
    const trimmed = newRecipient.trim()
    if (trimmed && !form.recipients.includes(trimmed)) {
      update("recipients", [...form.recipients, trimmed])
      setNewRecipient("")
    }
  }

  const removeRecipient = (r: string) =>
    update("recipients", form.recipients.filter(x => x !== r))

  const handleSave = () => {
    if (!form.event.trim()) return toast.error("يرجى إدخال اسم الحدث")
    if (!form.triggerBefore.trim()) return toast.error("يرجى تحديد توقيت التنبيه")
    if (form.channels.length === 0) return toast.error("يرجى اختيار قناة إرسال واحدة على الأقل")
    if (form.recipients.length === 0) return toast.error("يرجى إضافة مستلم واحد على الأقل")

    const data = { ...form }
    if (!enableEscalation) {
      data.escalateAfter = undefined
      data.escalateLevel1 = undefined
      data.escalateLevel2 = undefined
    }

    onSave(data)
    onOpenChange(false)
    toast.success(isEdit ? "تم تحديث سياسة التنبيه بنجاح" : "تم إضافة سياسة التنبيه بنجاح")
  }

  const SevIcon = severityConfig[form.severity]?.icon || Info
  const sevCfg = severityConfig[form.severity]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg">
            <Bell className="h-5 w-5 text-primary" />
            {isEdit ? "تعديل سياسة التنبيه" : "إضافة سياسة تنبيه جديدة"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* ─── Basic Info ─── */}
          <div className="form-section-header primary">
            <Bell className="h-4.5 w-4.5" /> معلومات التنبيه
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>كود التنبيه</Label>
              <Input value={form.id} disabled className="font-mono bg-muted/50" />
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label>اسم الحدث <span className="text-destructive">*</span></Label>
              <Input value={form.event} onChange={e => update("event", e.target.value)} placeholder="مثال: انتهاء الضمان" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>الفئة</Label>
              <Select value={form.category} onValueChange={v => update("category", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>توقيت التنبيه <span className="text-destructive">*</span></Label>
              <Input value={form.triggerBefore} onChange={e => update("triggerBefore", e.target.value)} placeholder="مثال: 90 يوم أو فوري" />
            </div>
            <div className="space-y-1.5">
              <Label>تكرار الإرسال</Label>
              <Select value={form.frequency} onValueChange={v => update("frequency", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {frequencies.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ─── Severity ─── */}
          <div className="form-section-header secondary">
            <Shield className="h-4.5 w-4.5" /> مستوى الخطورة
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              {severities.map(s => {
                const cfg = severityConfig[s]
                const Icon = cfg.icon
                const selected = form.severity === s
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => update("severity", s)}
                    className={`relative flex items-center gap-3 p-3 rounded-lg border-2 transition-all ${
                      selected
                        ? `${cfg.bg} border-current ring-1 ring-current/20`
                        : "border-border hover:border-muted-foreground/30 bg-card"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${cfg.color}`} />
                    <div className="text-right">
                      <p className={`font-semibold text-sm ${selected ? cfg.color : "text-foreground"}`}>{s}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {s === "حرج" ? "يتطلب تدخل فوري" : s === "تحذيري" ? "يحتاج متابعة" : "للعلم والاطلاع"}
                      </p>
                    </div>
                    {selected && (
                      <div className="absolute top-1.5 left-1.5 w-2 h-2 rounded-full bg-current" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* ─── Channels ─── */}
          <div className="form-section-header accent">
            <Mail className="h-4.5 w-4.5" /> قنوات الإرسال
          </div>
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-3">
              {allChannels.map(ch => {
                const Icon = channelIcons[ch]
                const selected = form.channels.includes(ch)
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                      selected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                        : "border-border hover:border-muted-foreground/30 bg-card"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${selected ? "text-primary" : "text-muted-foreground"}`} />
                    <span className={`text-xs font-medium ${selected ? "text-primary" : "text-muted-foreground"}`}>
                      {ch}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* ─── Recipients ─── */}
          <div className="form-section-header info">المستلمون</div>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input
                value={newRecipient}
                onChange={e => setNewRecipient(e.target.value)}
                placeholder="أدخل اسم المستلم أو الدور الوظيفي"
                onKeyDown={e => e.key === "Enter" && (e.preventDefault(), addRecipient())}
                className="flex-1"
              />
              <Button type="button" variant="outline" size="icon" onClick={addRecipient}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {form.recipients.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.recipients.map(r => (
                  <Badge key={r} variant="secondary" className="gap-1 pl-1">
                    {r}
                    <button type="button" onClick={() => removeRecipient(r)} className="hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* ─── Escalation ─── */}
          <div className="form-section-header secondary">
            <Zap className="h-4.5 w-4.5" /> التصعيد التلقائي
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-amber-500" />
                التصعيد التلقائي
              </Label>
              <Switch checked={enableEscalation} onCheckedChange={setEnableEscalation} />
            </div>

            {enableEscalation && (
              <div className="grid grid-cols-3 gap-4 p-4 rounded-lg border bg-muted/30">
                <div className="space-y-1.5">
                  <Label className="text-xs">تصعيد بعد</Label>
                  <Input
                    value={form.escalateAfter || ""}
                    onChange={e => update("escalateAfter", e.target.value)}
                    placeholder="مثال: يوم واحد"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">المستوى الأول</Label>
                  <Input
                    value={form.escalateLevel1 || ""}
                    onChange={e => update("escalateLevel1", e.target.value)}
                    placeholder="مثال: مدير العمليات"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">المستوى الثاني</Label>
                  <Input
                    value={form.escalateLevel2 || ""}
                    onChange={e => update("escalateLevel2", e.target.value)}
                    placeholder="مثال: المدير العام"
                  />
                </div>

                {/* Visual escalation flow */}
                <div className="col-span-3 mt-2">
                  <div className="flex items-center justify-center gap-2 text-xs">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/20">
                      <Clock className="h-3 w-3 text-amber-600" />
                      <span className="text-amber-700">{form.escalateAfter || "—"}</span>
                    </div>
                    <span className="text-muted-foreground">→</span>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-orange-500/10 border border-orange-500/20">
                      <span className="text-orange-700">{form.escalateLevel1 || "المستوى ١"}</span>
                    </div>
                    <span className="text-muted-foreground">→</span>
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-destructive/10 border border-destructive/20">
                      <span className="text-destructive">{form.escalateLevel2 || "المستوى ٢"}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ─── Description & Status ─── */}
          <div className="form-section-header primary">ملاحظات والحالة</div>
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label>ملاحظات / وصف</Label>
              <Textarea
                value={form.description || ""}
                onChange={e => update("description", e.target.value)}
                placeholder="وصف إضافي لسياسة التنبيه..."
                rows={2}
              />
            </div>
            <div className="space-y-1.5 flex flex-col justify-end">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-card">
                <Label>الحالة</Label>
                <div className="flex items-center gap-2">
                  <span className={`text-xs ${form.status === "مفعّل" ? "text-emerald-600" : "text-muted-foreground"}`}>
                    {form.status}
                  </span>
                  <Switch
                    checked={form.status === "مفعّل"}
                    onCheckedChange={v => update("status", v ? "مفعّل" : "معطّل")}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSave}>
            {isEdit ? "حفظ التعديلات" : "إضافة السياسة"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
