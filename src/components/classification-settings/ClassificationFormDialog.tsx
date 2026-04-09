import { useState, useEffect } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import { toast } from "@/components/ui/sonner"
import {
  type AssetClassification, type DepreciationMethod, type DepreciationType,
  depMethodLabels, depMethodDescriptions, depTypeLabels
} from "./classificationData"
import { Info, Calculator, Landmark, FileText } from "lucide-react"
import { AccountLookup } from "./AccountLookup"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  editItem: AssetClassification | null
  parentId: string | null
  parentName: string
  onSave: (item: AssetClassification) => void
}

const emptyForm = {
  name: "",
  code: "",
  depMethod: "straight-line" as DepreciationMethod,
  depType: "years" as DepreciationType,
  usefulLife: 5,
  residualValue: 5,
  description: "",
  glAccountCode: "",
  depAccountCode: "",
  accumDepAccountCode: "",
  isActive: true,
}

export function ClassificationFormDialog({ open, onOpenChange, editItem, parentId, parentName, onSave }: Props) {
  const [form, setForm] = useState(emptyForm)

  useEffect(() => {
    if (editItem) {
      setForm({
        name: editItem.name,
        code: editItem.code,
        depMethod: editItem.depMethod,
        depType: editItem.depType || "years",
        usefulLife: editItem.usefulLife,
        residualValue: editItem.residualValue,
        description: editItem.description || "",
        glAccountCode: editItem.glAccountCode || "",
        depAccountCode: editItem.depAccountCode || "",
        accumDepAccountCode: editItem.accumDepAccountCode || "",
        isActive: editItem.isActive,
      })
    } else {
      setForm(emptyForm)
    }
  }, [editItem, open])

  const isEditing = !!editItem
  const effectiveParentId = editItem?.parentId ?? parentId

  const handleSubmit = () => {
    if (!form.name.trim() || !form.code.trim()) {
      toast.error("يرجى إدخال الاسم والكود")
      return
    }
    if (form.usefulLife < 0 || form.residualValue < 0 || form.residualValue > 100) {
      toast.error("يرجى التحقق من القيم المدخلة")
      return
    }

    const item: AssetClassification = {
      id: editItem?.id || `CAT-${Date.now()}`,
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      parentId: effectiveParentId,
      depMethod: form.depMethod,
      depType: form.depType,
      usefulLife: form.usefulLife,
      residualValue: form.residualValue,
      assetCount: editItem?.assetCount || 0,
      isActive: form.isActive,
      description: form.description || undefined,
      glAccountCode: form.glAccountCode || undefined,
      depAccountCode: form.depAccountCode || undefined,
      accumDepAccountCode: form.accumDepAccountCode || undefined,
      children: editItem?.children,
    }

    onSave(item)
    toast.success(isEditing ? "تم تحديث التصنيف بنجاح" : "تم إضافة التصنيف بنجاح")
  }

  const title = isEditing
    ? `تعديل التصنيف: ${editItem.name}`
    : parentId
      ? `إضافة تصنيف فرعي تحت: ${parentName}`
      : "إضافة فئة رئيسية جديدة"

  const annualRate = form.usefulLife > 0
    ? ((100 - form.residualValue) / form.usefulLife).toFixed(2)
    : "0"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {title}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* ── القسم 1: البيانات الأساسية ── */}
          <div className="space-y-3">
            <div className="form-section-header primary">
              <Info className="h-4.5 w-4.5" />
              البيانات الأساسية
            </div>
            <div className="grid grid-cols-[120px_1fr_1fr] gap-3">
              <div className="space-y-1.5">
                <Label>كود التصنيف <span className="text-destructive">*</span></Label>
                <Input
                  value={form.code}
                  onChange={e => setForm(p => ({ ...p, code: e.target.value }))}
                  placeholder="ELC"
                  className="font-mono"
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label>اسم التصنيف <span className="text-destructive">*</span></Label>
                <Input
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="مثال: أجهزة إلكترونية"
                />
              </div>
              <div className="space-y-1.5">
                <Label>طريقة الإهلاك <span className="text-destructive">*</span></Label>
                <Select
                  value={form.depMethod}
                  onValueChange={v => setForm(p => ({ ...p, depMethod: v as DepreciationMethod }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(depMethodLabels) as DepreciationMethod[]).map(m => (
                      <SelectItem key={m} value={m}>{depMethodLabels[m]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-xs text-muted-foreground pr-1">{depMethodDescriptions[form.depMethod]}</p>
          </div>

          <Separator />

          {/* ── القسم 2: سياسة الإهلاك ── */}
          <div className="space-y-3">
            <div className="form-section-header secondary">
              <Calculator className="h-4.5 w-4.5" />
              سياسة الإهلاك
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>نوع الإهلاك</Label>
                <Select
                  value={form.depType}
                  onValueChange={v => setForm(p => ({ ...p, depType: v as DepreciationType }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(depTypeLabels) as DepreciationType[]).map(t => (
                      <SelectItem key={t} value={t}>{depTypeLabels[t]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{form.depType === "years" ? "العمر الافتراضي (سنوات)" : "النسبة السنوية (%)"}</Label>
                <Input
                  type="number"
                  min={0}
                  max={form.depType === "percentage" ? 100 : 999}
                  value={form.usefulLife}
                  onChange={e => setForm(p => ({ ...p, usefulLife: Number(e.target.value) }))}
                  placeholder={form.depType === "years" ? "مثال: 5" : "مثال: 20"}
                />
              </div>
              <div className="space-y-1.5">
                <Label>القيمة المتبقية (%)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.residualValue}
                  onChange={e => setForm(p => ({ ...p, residualValue: Number(e.target.value) }))}
                  placeholder="مثال: 5"
                />
              </div>
            </div>

            {/* Calculated rate preview */}
            {form.usefulLife > 0 && (
              <div className="flex items-center gap-3 text-xs bg-primary/5 rounded-lg p-2.5 border border-primary/15">
                <Calculator className="h-4 w-4 text-primary flex-shrink-0" />
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  <span>
                    معدل الإهلاك السنوي:{" "}
                    <span className="font-mono font-bold text-foreground">{annualRate}%</span>
                  </span>
                  <span>
                    قيمة الإهلاك السنوي لكل 1,000:{" "}
                    <span className="font-mono font-bold text-foreground">
                      {((1000 * (100 - form.residualValue) / 100) / form.usefulLife).toFixed(2)}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>

          <Separator />

          {/* ── القسم 3: الحسابات المالية ── */}
          <div className="space-y-3">
            <div className="form-section-header info">
              <Landmark className="h-4.5 w-4.5" />
              ربط الحسابات المالية (GL)
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>حساب الأصل</Label>
                <AccountLookup
                  value={form.glAccountCode}
                  onChange={v => setForm(p => ({ ...p, glAccountCode: v }))}
                  placeholder="اختر حساب الأصل..."
                  filterType="asset"
                />
              </div>
              <div className="space-y-1.5">
                <Label>حساب الإهلاك</Label>
                <AccountLookup
                  value={form.depAccountCode}
                  onChange={v => setForm(p => ({ ...p, depAccountCode: v }))}
                  placeholder="اختر حساب الإهلاك..."
                  filterType="expense"
                />
              </div>
              <div className="space-y-1.5">
                <Label>مجمع حساب الإهلاك</Label>
                <AccountLookup
                  value={form.accumDepAccountCode}
                  onChange={v => setForm(p => ({ ...p, accumDepAccountCode: v }))}
                  placeholder="اختر مجمع الإهلاك..."
                  filterType="asset"
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* ── القسم 4: بيانات إضافية ── */}
          <div className="space-y-3">
          <div className="grid grid-cols-[1fr_auto] gap-3 items-start">
            <div className="space-y-1.5">
              <Label>الوصف</Label>
              <Textarea
                value={form.description}
                onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                placeholder="وصف مختصر للتصنيف..."
                rows={2}
              />
            </div>

            <div className="flex flex-col items-center gap-1.5 bg-muted/30 rounded-lg p-3 border border-border/50 min-w-[120px]">
              <Label className="text-xs">حالة التصنيف</Label>
              <Switch checked={form.isActive} onCheckedChange={v => setForm(p => ({ ...p, isActive: v }))} />
              <span className={`text-xs font-medium ${form.isActive ? "text-emerald-600" : "text-muted-foreground"}`}>
                {form.isActive ? "نشط" : "معطّل"}
              </span>
            </div>
          </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSubmit}>
            {isEditing ? "حفظ التغييرات" : "إضافة التصنيف"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
