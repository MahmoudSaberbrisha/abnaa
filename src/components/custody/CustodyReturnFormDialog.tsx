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
import { CustodyReturn, CustodyHandover, ReturnCondition, getConditionColor, formatDate } from "@/utils/custodyHelpers"
import { Package, User, Shield, CheckCircle, AlertTriangle, ClipboardCheck, Camera, ArrowLeft, ArrowRight } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (item: CustodyReturn) => void
  handovers: CustodyHandover[]
}

const conditions: ReturnCondition[] = ["ممتاز", "جيد", "مقبول", "تالف"]

const inspectionChecklist = [
  "التحقق من الرقم التسلسلي",
  "فحص المظهر الخارجي",
  "اختبار الوظائف الأساسية",
  "التحقق من الملحقات المرفقة",
  "فحص كابلات/وصلات الشحن",
]

export function CustodyReturnFormDialog({ open, onOpenChange, onSave, handovers }: Props) {
  const activeHandovers = handovers.filter(h => h.status === "نشط")
  const [step, setStep] = useState(1)
  const [selectedHandover, setSelectedHandover] = useState("")
  const [receivedBy, setReceivedBy] = useState("")
  const [conditionAfter, setConditionAfter] = useState<ReturnCondition>("جيد")
  const [damageNotes, setDamageNotes] = useState("")
  const [inspected, setInspected] = useState(true)
  const [inspectedBy, setInspectedBy] = useState("")
  const [checklist, setChecklist] = useState<boolean[]>(inspectionChecklist.map(() => false))
  const [photos, setPhotos] = useState<string[]>([])

  const selected = activeHandovers.find(h => h.id === selectedHandover)

  useEffect(() => {
    if (!open) {
      setStep(1)
      setSelectedHandover("")
      setReceivedBy("")
      setConditionAfter("جيد")
      setDamageNotes("")
      setInspected(true)
      setInspectedBy("")
      setChecklist(inspectionChecklist.map(() => false))
      setPhotos([])
    }
  }, [open])

  const toggleCheck = (i: number) => setChecklist(prev => prev.map((v, idx) => idx === i ? !v : v))
  const checkedCount = checklist.filter(Boolean).length
  const allChecked = checkedCount === inspectionChecklist.length

  const handleSave = () => {
    if (!selected || !receivedBy) return
    const item: CustodyReturn = {
      id: `CR-${String(Date.now()).slice(-4)}`,
      handoverId: selected.id,
      assetId: selected.assetId,
      assetName: selected.assetName,
      employeeName: selected.employeeName,
      returnDate: new Date().toISOString(),
      receivedBy,
      conditionBefore: selected.condition,
      conditionAfter,
      damageNotes: damageNotes || undefined,
      inspected,
      inspectedBy: inspected ? inspectedBy || undefined : undefined,
    }
    onSave(item)
    onOpenChange(false)
  }

  const canNext1 = !!selectedHandover
  const canNext2 = !!receivedBy && !!conditionAfter
  const canSubmit = canNext1 && canNext2

  // Workflow steps indicator
  const steps = [
    { num: 1, label: "اختيار العهدة", icon: Package },
    { num: 2, label: "الفحص والحالة", icon: ClipboardCheck },
    { num: 3, label: "المراجعة والتأكيد", icon: CheckCircle },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">إرجاع عهدة</DialogTitle>
        </DialogHeader>

        {/* Workflow Steps */}
        <div className="flex items-center justify-center gap-1 py-3">
          {steps.map((s, i) => (
            <div key={s.num} className="flex items-center gap-1">
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                step === s.num ? "bg-primary text-primary-foreground shadow-sm" :
                step > s.num ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
              }`}>
                {step > s.num ? <CheckCircle className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}
                {s.label}
              </div>
              {i < steps.length - 1 && <div className={`w-8 h-0.5 ${step > s.num ? "bg-success" : "bg-border"}`} />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* Step 1: Select Handover */}
          {step === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div>
                <Label className="text-sm font-semibold">اختر العهدة النشطة للإرجاع *</Label>
                <Select value={selectedHandover} onValueChange={setSelectedHandover}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="اختر عهدة..." /></SelectTrigger>
                  <SelectContent>
                    {activeHandovers.map(h => (
                      <SelectItem key={h.id} value={h.id}>
                        <span className="flex items-center gap-2">
                          <Package className="h-3.5 w-3.5 text-muted-foreground" />
                          {h.assetName} — {h.employeeName}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selected && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="border border-primary/20 bg-primary/5 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-bold text-primary flex items-center gap-1.5"><Package className="h-3.5 w-3.5" /> بيانات العهدة المُختارة</p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-background rounded-lg p-2.5 border">
                      <p className="text-[10px] text-muted-foreground">الأصل</p>
                      <p className="font-semibold">{selected.assetName}</p>
                    </div>
                    <div className="bg-background rounded-lg p-2.5 border">
                      <p className="text-[10px] text-muted-foreground">الرقم التسلسلي</p>
                      <p className="font-mono text-xs">{selected.serialNumber || "—"}</p>
                    </div>
                    <div className="bg-background rounded-lg p-2.5 border">
                      <p className="text-[10px] text-muted-foreground">الموظف</p>
                      <p className="font-semibold">{selected.employeeName}</p>
                      <p className="text-[10px] text-muted-foreground">{selected.department}</p>
                    </div>
                    <div className="bg-background rounded-lg p-2.5 border">
                      <p className="text-[10px] text-muted-foreground">تاريخ التسليم</p>
                      <p className="text-xs">{formatDate(selected.handoverDate)}</p>
                    </div>
                    <div className="bg-background rounded-lg p-2.5 border">
                      <p className="text-[10px] text-muted-foreground">حالة الأصل عند التسليم</p>
                      <Badge className={getConditionColor(selected.condition)}>{selected.condition}</Badge>
                    </div>
                    <div className="bg-background rounded-lg p-2.5 border">
                      <p className="text-[10px] text-muted-foreground">الموقع</p>
                      <p className="text-xs">{selected.location || "—"}</p>
                    </div>
                  </div>
                  {selected.expectedReturn && (
                    <div className="bg-warning/10 border border-warning/30 rounded-lg p-2 text-xs text-warning flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      الموعد المتوقع للإرجاع: {formatDate(selected.expectedReturn)}
                    </div>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Step 2: Inspection & Condition */}
          {step === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>المستلم (أمين العهد) *</Label>
                  <Input value={receivedBy} onChange={e => setReceivedBy(e.target.value)} placeholder="اسم المستلم" className="mt-1" />
                </div>
                <div>
                  <Label>حالة الأصل بعد الإرجاع *</Label>
                  <Select value={conditionAfter} onValueChange={v => setConditionAfter(v as ReturnCondition)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>

              {selected && conditionAfter !== selected.condition && (
                <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 flex items-center gap-3 text-sm">
                  <AlertTriangle className="h-5 w-5 text-warning shrink-0" />
                  <div>
                    <p className="font-semibold text-warning">تنبيه: تغيّر في حالة الأصل</p>
                    <p className="text-xs text-muted-foreground">
                      من <Badge className={getConditionColor(selected.condition)} variant="outline">{selected.condition}</Badge>
                      {" → "}
                      <Badge className={getConditionColor(conditionAfter)} variant="outline">{conditionAfter}</Badge>
                    </p>
                  </div>
                </div>
              )}

              <Separator />

              {/* Inspection section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch checked={inspected} onCheckedChange={setInspected} />
                    <Label className="font-semibold">تنفيذ فحص تفصيلي</Label>
                  </div>
                  {inspected && (
                    <Badge variant="outline" className="text-[10px]">
                      {checkedCount}/{inspectionChecklist.length} بند
                    </Badge>
                  )}
                </div>

                {inspected && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-3">
                    <Input placeholder="اسم الفاحص" value={inspectedBy} onChange={e => setInspectedBy(e.target.value)} />
                    <div className="border rounded-lg divide-y">
                      {inspectionChecklist.map((item, i) => (
                        <div key={i} className="flex items-center gap-3 px-3 py-2 hover:bg-muted/50 cursor-pointer" onClick={() => toggleCheck(i)}>
                          <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                            checklist[i] ? "bg-success border-success text-success-foreground" : "border-muted-foreground/30"
                          }`}>
                            {checklist[i] && <CheckCircle className="h-3 w-3" />}
                          </div>
                          <span className="text-sm">{item}</span>
                        </div>
                      ))}
                    </div>
                    {allChecked && (
                      <div className="bg-success/10 border border-success/30 rounded-lg p-2 text-xs text-success text-center flex items-center justify-center gap-1.5">
                        <CheckCircle className="h-3.5 w-3.5" /> تم اجتياز جميع بنود الفحص
                      </div>
                    )}
                  </motion.div>
                )}
              </div>

              <div>
                <Label>ملاحظات / أضرار</Label>
                <Textarea value={damageNotes} onChange={e => setDamageNotes(e.target.value)} placeholder="وصف الأضرار أو الملاحظات إن وُجدت..." className="mt-1" rows={3} />
              </div>
            </motion.div>
          )}

          {/* Step 3: Review & Confirm */}
          {step === 3 && selected && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="border rounded-xl p-4 space-y-4">
                <p className="font-bold text-sm flex items-center gap-1.5"><Shield className="h-4 w-4 text-primary" /> ملخص عملية الإرجاع</p>

                {/* Condition change visualization */}
                <div className="flex items-center justify-center gap-4 py-3 bg-muted/50 rounded-lg">
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground mb-1">الحالة عند التسليم</p>
                    <Badge className={getConditionColor(selected.condition)} >{selected.condition}</Badge>
                  </div>
                  <ArrowLeft className="h-5 w-5 text-muted-foreground" />
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground mb-1">الحالة عند الإرجاع</p>
                    <Badge className={getConditionColor(conditionAfter)}>{conditionAfter}</Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">الأصل</p>
                    <p className="font-semibold">{selected.assetName}</p>
                  </div>
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">الموظف المُرجع</p>
                    <p className="font-semibold">{selected.employeeName}</p>
                  </div>
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">المستلم</p>
                    <p className="font-semibold">{receivedBy}</p>
                  </div>
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">الفحص</p>
                    <p className="font-semibold">{inspected ? `✓ تم (${checkedCount}/${inspectionChecklist.length})` : "لم يُفحص"}</p>
                  </div>
                </div>

                {damageNotes && (
                  <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-xs">
                    <p className="font-bold text-warning mb-1">ملاحظات / أضرار:</p>
                    <p>{damageNotes}</p>
                  </div>
                )}

                {/* Workflow map */}
                <div className="border-t pt-3">
                  <p className="text-[10px] text-muted-foreground mb-2 font-semibold">مسار العمل</p>
                  <div className="flex items-center gap-1 text-[10px]">
                    {["طلب إرجاع", "فحص الأصل", "تقييم الحالة", "اعتماد المستلم", "تحديث السجلات"].map((s, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <div className={`px-2 py-1 rounded-full border ${i <= 2 ? "bg-success/15 text-success border-success/30" : "bg-muted text-muted-foreground"}`}>
                          {i <= 2 ? <CheckCircle className="h-2.5 w-2.5 inline mr-0.5" /> : null}{s}
                        </div>
                        {i < 4 && <div className={`w-3 h-0.5 ${i < 2 ? "bg-success" : "bg-border"}`} />}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <DialogFooter className="flex gap-2 pt-2">
          {step > 1 && (
            <Button variant="outline" onClick={() => setStep(s => s - 1)} className="gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" /> السابق
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          {step < 3 ? (
            <Button onClick={() => setStep(s => s + 1)} disabled={step === 1 ? !canNext1 : !canNext2} className="gap-1.5">
              التالي <ArrowLeft className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button onClick={handleSave} disabled={!canSubmit} className="gap-1.5 bg-success hover:bg-success/90 text-success-foreground">
              <CheckCircle className="h-4 w-4" /> تأكيد الإرجاع
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
