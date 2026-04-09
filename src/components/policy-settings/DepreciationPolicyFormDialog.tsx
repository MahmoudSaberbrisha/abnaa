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
import { TrendingDown, BookOpen, Calendar, Layers, Settings, RefreshCw } from "lucide-react"

export interface DepreciationPolicy {
  id: string
  name: string
  method: "قسط ثابت" | "قسط متناقص" | "وحدات الإنتاج" | "مجموع أرقام السنوات"
  defaultLife: number
  residualPercent: number
  category: string
  status: "مفعّل" | "معطّل"
  autoClose: "شهري" | "سنوي" | "يدوي"
  standard: "IFRS" | "GAAP" | "محلي"
  componentDep: boolean
  reviewDate: string
  description: string
}

export interface DepreciationFormData {
  name: string
  method: DepreciationPolicy["method"]
  defaultLife: number
  residualPercent: number
  category: string
  status: DepreciationPolicy["status"]
  autoClose: DepreciationPolicy["autoClose"]
  standard: DepreciationPolicy["standard"]
  componentDep: boolean
  reviewDate: string
  description: string
  // Extended fields
  accelerationRate: number
  productionUnitsTotal: number
  minimumBookValue: number
  impairmentCheck: boolean
  impairmentFrequency: "شهري" | "ربع سنوي" | "سنوي"
  revaluationAllowed: boolean
  revaluationFrequency: "سنوي" | "كل 3 سنوات" | "كل 5 سنوات"
  proRataConvention: "يوم فعلي" | "نصف شهر" | "شهر كامل" | "نصف سنة"
  linkedAccounts: {
    assetAccount: string
    depreciationExpense: string
    accumulatedDep: string
    disposalGainLoss: string
  }
  notes: string
}

const emptyForm: DepreciationFormData = {
  name: "",
  method: "قسط ثابت",
  defaultLife: 5,
  residualPercent: 5,
  category: "",
  status: "مفعّل",
  autoClose: "شهري",
  standard: "IFRS",
  componentDep: false,
  reviewDate: new Date().toISOString().split("T")[0],
  description: "",
  accelerationRate: 2,
  productionUnitsTotal: 0,
  minimumBookValue: 1,
  impairmentCheck: true,
  impairmentFrequency: "سنوي",
  revaluationAllowed: false,
  revaluationFrequency: "سنوي",
  proRataConvention: "يوم فعلي",
  linkedAccounts: {
    assetAccount: "",
    depreciationExpense: "",
    accumulatedDep: "",
    disposalGainLoss: "",
  },
  notes: "",
}

const methods: DepreciationPolicy["method"][] = ["قسط ثابت", "قسط متناقص", "وحدات الإنتاج", "مجموع أرقام السنوات"]
const standards: DepreciationPolicy["standard"][] = ["IFRS", "GAAP", "محلي"]
const autoCloseOptions: DepreciationPolicy["autoClose"][] = ["شهري", "سنوي", "يدوي"]
const proRataOptions: DepreciationFormData["proRataConvention"][] = ["يوم فعلي", "نصف شهر", "شهر كامل", "نصف سنة"]
const impairmentFreqs: DepreciationFormData["impairmentFrequency"][] = ["شهري", "ربع سنوي", "سنوي"]
const revalFreqs: DepreciationFormData["revaluationFrequency"][] = ["سنوي", "كل 3 سنوات", "كل 5 سنوات"]

const categories = [
  "أجهزة إلكترونية", "أثاث مكتبي", "مركبات", "مباني ومرافق",
  "معدات وأدوات", "أصول غير ملموسة", "شبكات واتصالات", "أنظمة أمنية"
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (data: DepreciationFormData) => void
  editData?: DepreciationPolicy | null
}

export default function DepreciationPolicyFormDialog({ open, onOpenChange, onSave, editData }: Props) {
  const [form, setForm] = useState<DepreciationFormData>(emptyForm)

  useEffect(() => {
    if (editData) {
      setForm({
        ...emptyForm,
        name: editData.name,
        method: editData.method,
        defaultLife: editData.defaultLife,
        residualPercent: editData.residualPercent,
        category: editData.category,
        status: editData.status,
        autoClose: editData.autoClose,
        standard: editData.standard,
        componentDep: editData.componentDep,
        reviewDate: editData.reviewDate,
        description: editData.description,
      })
    } else {
      setForm(emptyForm)
    }
  }, [editData, open])

  const update = <K extends keyof DepreciationFormData>(key: K, value: DepreciationFormData[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const updateAccount = (key: keyof DepreciationFormData["linkedAccounts"], value: string) => {
    setForm(prev => ({ ...prev, linkedAccounts: { ...prev.linkedAccounts, [key]: value } }))
  }

  const handleSave = () => {
    if (!form.name || !form.category) {
      toast.error("يرجى تعبئة الحقول المطلوبة: اسم السياسة والفئة")
      return
    }
    onSave(form)
    onOpenChange(false)
    toast.success(editData ? "تم تحديث سياسة الإهلاك بنجاح" : "تم إضافة سياسة الإهلاك بنجاح")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-primary" />
            {editData ? "تعديل سياسة الإهلاك" : "إضافة سياسة إهلاك جديدة"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 mt-2">
          {/* ─── Section 1: Basic Info ─── */}
          <div className="form-section-header primary">
            <BookOpen className="h-4.5 w-4.5" /> المعلومات الأساسية
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="col-span-2 space-y-1.5">
              <Label>اسم السياسة *</Label>
              <Input value={form.name} onChange={e => update("name", e.target.value)} placeholder="مثال: سياسة إهلاك الأجهزة الإلكترونية" />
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
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>فئة الأصول *</Label>
              <Select value={form.category} onValueChange={v => update("category", v)}>
                <SelectTrigger><SelectValue placeholder="اختر الفئة" /></SelectTrigger>
                <SelectContent>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>المعيار المحاسبي</Label>
              <Select value={form.standard} onValueChange={v => update("standard", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {standards.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>تاريخ المراجعة القادمة</Label>
              <Input type="date" value={form.reviewDate} onChange={e => update("reviewDate", e.target.value)} dir="ltr" className="font-mono" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>الوصف</Label>
            <Textarea value={form.description} onChange={e => update("description", e.target.value)} placeholder="وصف السياسة ونطاق تطبيقها..." rows={2} />
          </div>

          {/* ─── Section 2: Depreciation Method ─── */}
          <div className="form-section-header secondary">
            <Settings className="h-4.5 w-4.5" /> طريقة الإهلاك
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>طريقة الإهلاك *</Label>
              <Select value={form.method} onValueChange={v => update("method", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {methods.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>العمر الإنتاجي (سنة) *</Label>
              <Input type="number" min={1} max={100} value={form.defaultLife} onChange={e => update("defaultLife", +e.target.value)} dir="ltr" className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label>نسبة القيمة المتبقية (%)</Label>
              <Input type="number" min={0} max={100} value={form.residualPercent} onChange={e => update("residualPercent", +e.target.value)} dir="ltr" className="font-mono" />
            </div>
          </div>

          {/* Conditional fields based on method */}
          {form.method === "قسط متناقص" && (
            <div className="grid grid-cols-3 gap-4 pr-4 border-r-2 border-primary/20">
              <div className="space-y-1.5">
                <Label className="text-xs">معدل التسارع</Label>
                <Input type="number" min={1} max={5} step={0.5} value={form.accelerationRate} onChange={e => update("accelerationRate", +e.target.value)} dir="ltr" className="font-mono" />
                <p className="text-[10px] text-muted-foreground">القيمة الافتراضية: 2 (200%)</p>
              </div>
            </div>
          )}

          {form.method === "وحدات الإنتاج" && (
            <div className="grid grid-cols-3 gap-4 pr-4 border-r-2 border-primary/20">
              <div className="space-y-1.5">
                <Label className="text-xs">إجمالي الوحدات المتوقعة</Label>
                <Input type="number" min={0} value={form.productionUnitsTotal} onChange={e => update("productionUnitsTotal", +e.target.value)} dir="ltr" className="font-mono" placeholder="مثال: 100,000 ساعة" />
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label>قاعدة التناسب الزمني (Pro-Rata)</Label>
              <Select value={form.proRataConvention} onValueChange={v => update("proRataConvention", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {proRataOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>الحد الأدنى للقيمة الدفترية</Label>
              <Input type="number" min={0} value={form.minimumBookValue} onChange={e => update("minimumBookValue", +e.target.value)} dir="ltr" className="font-mono" />
              <p className="text-[10px] text-muted-foreground">القيمة التي يتوقف عندها الإهلاك</p>
            </div>
            <div className="space-y-1.5">
              <Label>الإقفال التلقائي</Label>
              <Select value={form.autoClose} onValueChange={v => update("autoClose", v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {autoCloseOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* ─── Section 3: Component & Impairment ─── */}
          <div className="form-section-header accent">
            <Layers className="h-4.5 w-4.5" /> إهلاك المكوّنات واختبار الانخفاض
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-4 rounded-lg p-4 border border-border/50 bg-muted/20">
              <div className="flex items-center gap-3">
                <Switch checked={form.componentDep} onCheckedChange={v => update("componentDep", v)} />
                <div>
                  <Label className="text-sm">إهلاك المكوّنات</Label>
                  <p className="text-[10px] text-muted-foreground">إهلاك كل مكوّن من الأصل بشكل مستقل (IAS 16.43)</p>
                </div>
              </div>
              {form.componentDep && (
                <div className="bg-primary/5 rounded p-2 border border-primary/10">
                  <p className="text-[10px] text-muted-foreground">
                    سيتم تقسيم الأصل إلى مكوّنات فرعية، ولكل مكوّن عمر إنتاجي وطريقة إهلاك مستقلة.
                    مثال: المبنى (40 سنة)، التكييف (15 سنة)، المصاعد (20 سنة).
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4 rounded-lg p-4 border border-border/50 bg-muted/20">
              <div className="flex items-center gap-3">
                <Switch checked={form.impairmentCheck} onCheckedChange={v => update("impairmentCheck", v)} />
                <div>
                  <Label className="text-sm">اختبار انخفاض القيمة</Label>
                  <p className="text-[10px] text-muted-foreground">فحص دوري وفق IAS 36</p>
                </div>
              </div>
              {form.impairmentCheck && (
                <div className="space-y-1.5">
                  <Label className="text-xs">تكرار الفحص</Label>
                  <Select value={form.impairmentFrequency} onValueChange={v => update("impairmentFrequency", v as any)}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {impairmentFreqs.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          </div>

          {/* ─── Section 4: Revaluation ─── */}
          <div className="form-section-header info">
            <RefreshCw className="h-4.5 w-4.5" /> إعادة التقييم
          </div>
          <div className="rounded-lg p-4 border border-border/50 bg-muted/20 space-y-4">
            <div className="flex items-center gap-3">
              <Switch checked={form.revaluationAllowed} onCheckedChange={v => update("revaluationAllowed", v)} />
              <div>
                <Label className="text-sm">السماح بإعادة التقييم</Label>
                <p className="text-[10px] text-muted-foreground">نموذج إعادة التقييم وفق IAS 16.31</p>
              </div>
            </div>
            {form.revaluationAllowed && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">تكرار إعادة التقييم</Label>
                  <Select value={form.revaluationFrequency} onValueChange={v => update("revaluationFrequency", v as any)}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {revalFreqs.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>

          {/* ─── Section 5: Linked Accounts ─── */}
          <div className="form-section-header primary">
            <Calendar className="h-4.5 w-4.5" /> الحسابات المرتبطة
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-xs">حساب الأصل</Label>
              <Input value={form.linkedAccounts.assetAccount} onChange={e => updateAccount("assetAccount", e.target.value)} placeholder="مثال: 1510 - أصول ثابتة" className="text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">مصروف الإهلاك</Label>
              <Input value={form.linkedAccounts.depreciationExpense} onChange={e => updateAccount("depreciationExpense", e.target.value)} placeholder="مثال: 6810 - مصروف إهلاك" className="text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">مجمع الإهلاك</Label>
              <Input value={form.linkedAccounts.accumulatedDep} onChange={e => updateAccount("accumulatedDep", e.target.value)} placeholder="مثال: 1519 - مجمع إهلاك" className="text-xs" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">أرباح/خسائر الاستبعاد</Label>
              <Input value={form.linkedAccounts.disposalGainLoss} onChange={e => updateAccount("disposalGainLoss", e.target.value)} placeholder="مثال: 7510 - أرباح استبعاد" className="text-xs" />
            </div>
          </div>

          {/* ─── Notes ─── */}
          <div className="space-y-1.5">
            <Label>ملاحظات</Label>
            <Textarea value={form.notes} onChange={e => update("notes", e.target.value)} placeholder="ملاحظات إضافية حول السياسة..." rows={2} />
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
