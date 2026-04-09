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
import { toast } from "@/components/ui/sonner"
import { ShieldCheck, Users, Timer, ArrowUpDown, DollarSign, AlertTriangle } from "lucide-react"

export interface ApprovalRule {
  id: string
  operation: string
  category: "مالية" | "تشغيلية" | "إدارية"
  preparer: string
  reviewer: string
  approver: string
  finalApprover: string
  threshold: string
  sla: string
  escalation: string
  delegation: boolean
}

export interface ApprovalRuleFormData {
  operation: string
  category: "مالية" | "تشغيلية" | "إدارية"
  preparer: string
  reviewer: string
  approver: string
  finalApprover: string
  thresholdMin: string
  thresholdMax: string
  thresholdCurrency: string
  slaDays: number
  slaUnit: "ساعة" | "يوم عمل" | "يوم"
  escalationEnabled: boolean
  escalationAfterDays: number
  escalationTo: string
  escalationLevel2After: number
  escalationLevel2To: string
  delegation: boolean
  delegationRules: string
  notes: string
}

const emptyForm: ApprovalRuleFormData = {
  operation: "",
  category: "مالية",
  preparer: "",
  reviewer: "",
  approver: "",
  finalApprover: "",
  thresholdMin: "",
  thresholdMax: "",
  thresholdCurrency: "ر.س",
  slaDays: 5,
  slaUnit: "يوم عمل",
  escalationEnabled: true,
  escalationAfterDays: 3,
  escalationTo: "",
  escalationLevel2After: 5,
  escalationLevel2To: "",
  delegation: true,
  delegationRules: "",
  notes: "",
}

const categories: ApprovalRuleFormData["category"][] = ["مالية", "تشغيلية", "إدارية"]
const slaUnits: ApprovalRuleFormData["slaUnit"][] = ["ساعة", "يوم عمل", "يوم"]

const commonRoles = [
  "طالب الشراء", "مدير القسم", "مدير الأصول", "المدير المالي",
  "المدير العام", "مدير العمليات", "المحاسب", "لجنة الفحص",
  "لجنة الجرد", "المُقيّم المعتمد", "مدير المشروع", "الموظف",
  "مدير القسم المصدر", "مدير الصيانة"
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: ApprovalRuleFormData) => void
  editData?: ApprovalRule | null
}

export default function ApprovalRuleFormDialog({ open, onOpenChange, onSave, editData }: Props) {
  const [form, setForm] = useState<ApprovalRuleFormData>(emptyForm)

  useEffect(() => {
    if (editData) {
      // Parse existing data into form
      const thresholdMatch = editData.threshold.match(/([\d,]+)/)
      const slaMatch = editData.sla.match(/(\d+)/)
      const escMatch = editData.escalation.match(/(\d+)/)

      setForm({
        operation: editData.operation,
        category: editData.category,
        preparer: editData.preparer,
        reviewer: editData.reviewer,
        approver: editData.approver,
        finalApprover: editData.finalApprover === "—" ? "" : editData.finalApprover,
        thresholdMin: thresholdMatch ? thresholdMatch[1].replace(",", "") : "",
        thresholdMax: "",
        thresholdCurrency: "ر.س",
        slaDays: slaMatch ? parseInt(slaMatch[1]) : 5,
        slaUnit: "يوم عمل",
        escalationEnabled: editData.escalation !== "—",
        escalationAfterDays: escMatch ? parseInt(escMatch[1]) : 3,
        escalationTo: "المدير الأعلى",
        escalationLevel2After: 5,
        escalationLevel2To: "المدير العام",
        delegation: editData.delegation,
        delegationRules: "",
        notes: "",
      })
    } else {
      setForm(emptyForm)
    }
  }, [editData, open])

  const update = <K extends keyof ApprovalRuleFormData>(key: K, value: ApprovalRuleFormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    if (!form.operation || !form.preparer || !form.approver) {
      toast.error("يرجى تعبئة الحقول المطلوبة: العملية، المُعد، والمعتمد")
      return
    }
    onSave(form)
    onOpenChange(false)
    toast.success(editData ? "تم تحديث قاعدة الموافقة بنجاح" : "تم إضافة قاعدة الموافقة بنجاح")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            {editData ? "تعديل قاعدة الموافقة" : "إضافة قاعدة موافقة جديدة"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* ─── Section 1: Operation Info ─── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Users className="h-4 w-4 text-primary" /> معلومات العملية
            </h4>
            <Separator />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>العملية *</Label>
              <Input value={form.operation} onChange={e => update("operation", e.target.value)} placeholder="مثال: اقتناء أصل جديد" />
            </div>
            <div className="space-y-1.5">
              <Label>التصنيف *</Label>
              <Select value={form.category} onValueChange={v => update("category", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ─── Section 2: Approval Chain ─── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <ArrowUpDown className="h-4 w-4 text-primary" /> سلسلة الموافقات
            </h4>
            <Separator />
          </div>

          {/* Visual flow */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: "المُعد (1) *", key: "preparer" as const, color: "border-sky-500/30 bg-sky-500/5" },
              { label: "المراجع (2)", key: "reviewer" as const, color: "border-amber-500/30 bg-amber-500/5" },
              { label: "المعتمد (3) *", key: "approver" as const, color: "border-emerald-500/30 bg-emerald-500/5" },
              { label: "المعتمد النهائي (4)", key: "finalApprover" as const, color: "border-rose-500/30 bg-rose-500/5" },
            ].map(stage => (
              <div key={stage.key} className={`space-y-1.5 rounded-lg p-3 border ${stage.color}`}>
                <Label className="text-xs">{stage.label}</Label>
                <Select value={form[stage.key] || "none"} onValueChange={v => update(stage.key, v === "none" ? "" : v)}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="اختر الدور" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— بدون —</SelectItem>
                    {commonRoles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>

          {/* ─── Section 3: Financial Threshold ─── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <DollarSign className="h-4 w-4 text-primary" /> الحد المالي
            </h4>
            <Separator />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>الحد الأدنى</Label>
              <Input type="number" value={form.thresholdMin} onChange={e => update("thresholdMin", e.target.value)} placeholder="0" dir="ltr" className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>الحد الأعلى</Label>
              <Input type="number" value={form.thresholdMax} onChange={e => update("thresholdMax", e.target.value)} placeholder="بدون حد" dir="ltr" className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>العملة</Label>
              <Select value={form.thresholdCurrency} onValueChange={v => update("thresholdCurrency", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ر.س">ريال سعودي (ر.س)</SelectItem>
                  <SelectItem value="د.إ">درهم إماراتي (د.إ)</SelectItem>
                  <SelectItem value="$">دولار أمريكي ($)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ─── Section 4: SLA ─── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <Timer className="h-4 w-4 text-primary" /> اتفاقية مستوى الخدمة (SLA)
            </h4>
            <Separator />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>مدة SLA *</Label>
              <div className="flex gap-2">
                <Input type="number" min={1} value={form.slaDays} onChange={e => update("slaDays", +e.target.value)} className="w-24 font-mono" dir="ltr" />
                <Select value={form.slaUnit} onValueChange={v => update("slaUnit", v as any)}>
                  <SelectTrigger className="flex-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {slaUnits.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* ─── Section 5: Escalation ─── */}
          <div className="space-y-1">
            <h4 className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <AlertTriangle className="h-4 w-4 text-primary" /> التصعيد
            </h4>
            <Separator />
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Switch checked={form.escalationEnabled} onCheckedChange={v => update("escalationEnabled", v)} />
              <Label className="text-sm">تفعيل التصعيد التلقائي عند تجاوز SLA</Label>
            </div>

            {form.escalationEnabled && (
              <div className="space-y-4 pr-6 border-r-2 border-primary/20">
                {/* Level 1 */}
                <div className="space-y-2">
                  <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20">المستوى الأول</Badge>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">تصعيد بعد (أيام)</Label>
                      <Input type="number" min={1} value={form.escalationAfterDays} onChange={e => update("escalationAfterDays", +e.target.value)} className="font-mono" dir="ltr" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">تصعيد إلى</Label>
                      <Select value={form.escalationTo} onValueChange={v => update("escalationTo", v)}>
                        <SelectTrigger className="text-xs"><SelectValue placeholder="اختر المسؤول" /></SelectTrigger>
                        <SelectContent>
                          {commonRoles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Level 2 */}
                <div className="space-y-2">
                  <Badge variant="outline" className="text-[10px] bg-destructive/10 text-destructive border-destructive/20">المستوى الثاني</Badge>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">تصعيد بعد (أيام)</Label>
                      <Input type="number" min={1} value={form.escalationLevel2After} onChange={e => update("escalationLevel2After", +e.target.value)} className="font-mono" dir="ltr" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">تصعيد إلى</Label>
                      <Select value={form.escalationLevel2To} onValueChange={v => update("escalationLevel2To", v)}>
                        <SelectTrigger className="text-xs"><SelectValue placeholder="اختر المسؤول" /></SelectTrigger>
                        <SelectContent>
                          {commonRoles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ─── Section 6: Delegation ─── */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3">
              <Switch checked={form.delegation} onCheckedChange={v => update("delegation", v)} />
              <Label className="text-sm">السماح بالتفويض</Label>
            </div>
            {form.delegation && (
              <div className="space-y-1.5">
                <Label className="text-xs">قواعد التفويض</Label>
                <Input value={form.delegationRules} onChange={e => update("delegationRules", e.target.value)} placeholder="مثال: تفويض للنائب عند الغياب" className="text-xs" />
              </div>
            )}
          </div>

          {/* ─── Notes ─── */}
          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Textarea value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="ملاحظات إضافية..." rows={2} />
          </div>
        </div>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSave}>{editData ? "حفظ التعديلات" : "إضافة القاعدة"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
