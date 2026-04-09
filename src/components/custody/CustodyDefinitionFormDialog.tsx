import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent } from "@/components/ui/card"
import { CustodyDefinition, CustodyType } from "@/utils/custodyHelpers"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronLeft, ChevronRight, Package, Shield, FileText, CheckCircle2, AlertTriangle, Clock, Wrench, Building2, Tag } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (item: CustodyDefinition) => void
  editItem?: CustodyDefinition | null
}

const custodyTypes: CustodyType[] = ["أصل ثابت", "جهاز إلكتروني", "مفتاح/بطاقة", "أدوات", "أثاث", "مركبة"]

const returnPolicySuggestions = [
  "يُرجع عند انتهاء الخدمة أو النقل",
  "يُرجع فوراً عند انتهاء الخدمة",
  "يُرجع نهاية كل يوم عمل",
  "يُرجع بعد المهمة مع تقرير",
  "يُرجع عند النقل أو إعادة التأثيث",
  "يُرجع عند الاستبدال أو العطل",
]

const durationOptions = [
  "يوم عمل", "أسبوع", "شهر", "3 أشهر", "6 أشهر",
  "سنة", "مدة الخدمة", "حسب المهمة", "3 سنوات", "5 سنوات"
]

const maintenanceCycles = ["شهري", "ربع سنوي", "نصف سنوي", "سنوي"]

const depreciationCategories = [
  "أجهزة حاسب", "أجهزة مكتبية", "أثاث", "مركبات",
  "أدوات ومعدات", "أجهزة اتصال", "معدات سلامة"
]

const departments = [
  "تقنية المعلومات", "الأمن والسلامة", "إدارة الصيانة",
  "الخدمات المساندة", "الشؤون الإدارية", "الإدارة العليا", "المالية"
]

const steps = [
  { id: 1, title: "بيانات النوع", icon: Package },
  { id: 2, title: "سياسات الإرجاع", icon: FileText },
  { id: 3, title: "الصيانة والتصنيف", icon: Wrench },
]

export function CustodyDefinitionFormDialog({ open, onOpenChange, onSave, editItem }: Props) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<Partial<CustodyDefinition>>({
    type: "جهاز إلكتروني", name: "", description: "", returnPolicy: "", maxDuration: "",
    requiresApproval: false, inspectionRequired: true, insuranceRequired: false,
    maintenanceCycle: "", responsibleDept: "", depreciationCategory: "",
  })

  useEffect(() => {
    if (editItem) {
      setForm(editItem)
      setStep(1)
    } else {
      setForm({
        type: "جهاز إلكتروني", name: "", description: "", returnPolicy: "", maxDuration: "",
        requiresApproval: false, inspectionRequired: true, insuranceRequired: false,
        maintenanceCycle: "", responsibleDept: "", depreciationCategory: "",
      })
      setStep(1)
    }
  }, [editItem, open])

  const upd = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))

  const canProceed = () => {
    if (step === 1) return !!form.name && !!form.type
    if (step === 2) return !!form.returnPolicy && !!form.maxDuration
    return true
  }

  const handleSave = () => {
    if (!form.name || !form.type) return
    const item: CustodyDefinition = {
      id: editItem?.id || `CD-${String(Date.now()).slice(-4)}`,
      type: form.type as CustodyType,
      name: form.name!,
      description: form.description || "",
      returnPolicy: form.returnPolicy || "",
      maxDuration: form.maxDuration || "",
      requiresApproval: form.requiresApproval ?? false,
      inspectionRequired: form.inspectionRequired ?? true,
      insuranceRequired: form.insuranceRequired ?? false,
      maintenanceCycle: form.maintenanceCycle || undefined,
      responsibleDept: form.responsibleDept || undefined,
      depreciationCategory: form.depreciationCategory || undefined,
    }
    onSave(item)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="text-lg">{editItem ? "تعديل نوع عهدة" : "إضافة نوع عهدة جديد"}</DialogTitle>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="px-6">
          <div className="flex items-center justify-between mb-2">
            {steps.map((s, i) => (
              <div key={s.id} className="flex items-center flex-1">
                <button
                  onClick={() => s.id <= step && setStep(s.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all text-xs font-medium ${
                    step === s.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : step > s.id
                      ? "bg-primary/10 text-primary cursor-pointer"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <s.icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{s.title}</span>
                  <Badge variant="outline" className="text-[9px] h-4 px-1">{s.id}/3</Badge>
                </button>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 rounded ${step > s.id ? "bg-primary" : "bg-muted"}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        <Separator />

        <div className="px-6 py-4 min-h-[320px]">
          <AnimatePresence mode="wait">
            {/* Step 1: Basic Info */}
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1"><Tag className="h-3.5 w-3.5" /> النوع *</Label>
                    <Select value={form.type} onValueChange={v => upd("type", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{custodyTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1"><Package className="h-3.5 w-3.5" /> الاسم *</Label>
                    <Input value={form.name || ""} onChange={e => upd("name", e.target.value)} placeholder="مثال: جهاز حاسب محمول" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>الوصف التفصيلي</Label>
                  <Textarea value={form.description || ""} onChange={e => upd("description", e.target.value)} placeholder="أدخل وصفاً تفصيلياً لنوع العهدة..." className="min-h-[80px]" />
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> الإدارة المسؤولة</Label>
                  <Select value={form.responsibleDept || ""} onValueChange={v => upd("responsibleDept", v)}>
                    <SelectTrigger><SelectValue placeholder="اختر الإدارة" /></SelectTrigger>
                    <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                {/* Quick Policy Preview */}
                <Card className="bg-muted/30 border-dashed">
                  <CardContent className="p-3">
                    <p className="text-[10px] text-muted-foreground mb-2">معاينة سريعة</p>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="text-[10px]">{form.type || "—"}</Badge>
                      <Badge variant="outline" className="text-[10px]">{form.name || "بدون اسم"}</Badge>
                      {form.responsibleDept && <Badge variant="secondary" className="text-[10px]">{form.responsibleDept}</Badge>}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Step 2: Return Policies */}
            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><FileText className="h-3.5 w-3.5" /> سياسة الإرجاع *</Label>
                  <Textarea value={form.returnPolicy || ""} onChange={e => upd("returnPolicy", e.target.value)} placeholder="حدد سياسة إرجاع هذا النوع..." className="min-h-[60px]" />
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {returnPolicySuggestions.map((s, i) => (
                      <Button key={i} variant="outline" size="sm" className="text-[10px] h-6 px-2" onClick={() => upd("returnPolicy", s)}>
                        {s}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> المدة القصوى *</Label>
                  <Select value={form.maxDuration || ""} onValueChange={v => upd("maxDuration", v)}>
                    <SelectTrigger><SelectValue placeholder="اختر المدة" /></SelectTrigger>
                    <SelectContent>{durationOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>

                <Separator />

                <div className="space-y-3">
                  <p className="text-sm font-medium flex items-center gap-2"><Shield className="h-4 w-4 text-primary" /> متطلبات الإجراءات</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Card className={`cursor-pointer transition-all ${form.requiresApproval ? "border-warning bg-warning/5" : "border-muted"}`}
                      onClick={() => upd("requiresApproval", !form.requiresApproval)}>
                      <CardContent className="p-3 flex items-center gap-3">
                        <Switch checked={form.requiresApproval} onCheckedChange={v => upd("requiresApproval", v)} />
                        <div>
                          <p className="text-xs font-medium">يتطلب اعتماد</p>
                          <p className="text-[10px] text-muted-foreground">موافقة المدير المباشر</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className={`cursor-pointer transition-all ${form.inspectionRequired ? "border-primary bg-primary/5" : "border-muted"}`}
                      onClick={() => upd("inspectionRequired", !form.inspectionRequired)}>
                      <CardContent className="p-3 flex items-center gap-3">
                        <Switch checked={form.inspectionRequired} onCheckedChange={v => upd("inspectionRequired", v)} />
                        <div>
                          <p className="text-xs font-medium">يتطلب فحص</p>
                          <p className="text-[10px] text-muted-foreground">فحص عند الإرجاع</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className={`cursor-pointer transition-all ${form.insuranceRequired ? "border-success bg-success/5" : "border-muted"}`}
                      onClick={() => upd("insuranceRequired", !form.insuranceRequired)}>
                      <CardContent className="p-3 flex items-center gap-3">
                        <Switch checked={form.insuranceRequired} onCheckedChange={v => upd("insuranceRequired", v)} />
                        <div>
                          <p className="text-xs font-medium">يتطلب تأمين</p>
                          <p className="text-[10px] text-muted-foreground">تغطية تأمينية</p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Step 3: Maintenance & Classification */}
            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1"><Wrench className="h-3.5 w-3.5" /> دورة الصيانة</Label>
                    <Select value={form.maintenanceCycle || ""} onValueChange={v => upd("maintenanceCycle", v)}>
                      <SelectTrigger><SelectValue placeholder="اختر الدورة" /></SelectTrigger>
                      <SelectContent>{maintenanceCycles.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1"><Tag className="h-3.5 w-3.5" /> فئة الإهلاك</Label>
                    <Select value={form.depreciationCategory || ""} onValueChange={v => upd("depreciationCategory", v)}>
                      <SelectTrigger><SelectValue placeholder="اختر الفئة" /></SelectTrigger>
                      <SelectContent>{depreciationCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>

                <Separator />

                {/* Summary Review */}
                <div className="space-y-2">
                  <p className="text-sm font-medium flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" /> مراجعة قبل الحفظ</p>
                  <Card className="bg-muted/30">
                    <CardContent className="p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-[10px] text-muted-foreground">النوع</p>
                          <p className="text-sm font-medium">{form.type}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">الاسم</p>
                          <p className="text-sm font-medium">{form.name || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">سياسة الإرجاع</p>
                          <p className="text-xs">{form.returnPolicy || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">المدة القصوى</p>
                          <p className="text-xs">{form.maxDuration || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">الإدارة</p>
                          <p className="text-xs">{form.responsibleDept || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-muted-foreground">فئة الإهلاك</p>
                          <p className="text-xs">{form.depreciationCategory || "—"}</p>
                        </div>
                      </div>
                      <Separator />
                      <div className="flex flex-wrap gap-2">
                        {form.requiresApproval && <Badge className="bg-warning/15 text-warning text-[10px]">يتطلب اعتماد</Badge>}
                        {form.inspectionRequired && <Badge className="bg-primary/15 text-primary text-[10px]">يتطلب فحص</Badge>}
                        {form.insuranceRequired && <Badge className="bg-success/15 text-success text-[10px]">يتطلب تأمين</Badge>}
                        {form.maintenanceCycle && <Badge variant="outline" className="text-[10px]">صيانة: {form.maintenanceCycle}</Badge>}
                        {!form.requiresApproval && !form.inspectionRequired && !form.insuranceRequired && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" /> لا توجد متطلبات إضافية
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Separator />

        <DialogFooter className="p-4 flex-row gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <div className="flex-1" />
          {step > 1 && (
            <Button variant="outline" onClick={() => setStep(s => s - 1)} className="gap-1">
              <ChevronRight className="h-4 w-4" /> السابق
            </Button>
          )}
          {step < 3 ? (
            <Button onClick={() => setStep(s => s + 1)} disabled={!canProceed()} className="gap-1">
              التالي <ChevronLeft className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={handleSave} disabled={!form.name || !form.type} className="gap-1">
              <CheckCircle2 className="h-4 w-4" /> حفظ
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
