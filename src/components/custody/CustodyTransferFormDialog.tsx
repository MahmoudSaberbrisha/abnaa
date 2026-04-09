import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { CustodyTransfer, CustodyHandover, TransferReason, ReturnCondition, getConditionColor, formatDate } from "@/utils/custodyHelpers"
import { Package, User, ArrowRightLeft, CheckCircle, Shield, ArrowLeft, ArrowRight, Building2 } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (item: CustodyTransfer) => void
  handovers: CustodyHandover[]
}

const reasons: TransferReason[] = ["نقل إداري", "ترقية", "إعارة مؤقتة", "إحلال", "إعادة توزيع"]
const conditions: ReturnCondition[] = ["ممتاز", "جيد", "مقبول", "تالف"]

export function CustodyTransferFormDialog({ open, onOpenChange, onSave, handovers }: Props) {
  const activeHandovers = handovers.filter(h => h.status === "نشط")
  const [step, setStep] = useState(1)
  const [selectedHandover, setSelectedHandover] = useState("")
  const [toEmployeeName, setToEmployeeName] = useState("")
  const [toEmployeeId, setToEmployeeId] = useState("")
  const [toDepartment, setToDepartment] = useState("")
  const [reason, setReason] = useState<TransferReason>("نقل إداري")
  const [approvedBy, setApprovedBy] = useState("")
  const [condition, setCondition] = useState<ReturnCondition>("جيد")
  const [notes, setNotes] = useState("")

  const selected = activeHandovers.find(h => h.id === selectedHandover)

  useEffect(() => {
    if (!open) {
      setStep(1); setSelectedHandover(""); setToEmployeeName(""); setToEmployeeId("")
      setToDepartment(""); setReason("نقل إداري"); setApprovedBy(""); setCondition("جيد"); setNotes("")
    }
  }, [open])

  const handleSave = () => {
    if (!selected || !toEmployeeName || !toDepartment || !approvedBy) return
    const item: CustodyTransfer = {
      id: `CT-${String(Date.now()).slice(-4)}`,
      handoverId: selected.id,
      assetId: selected.assetId,
      assetName: selected.assetName,
      fromEmployeeId: selected.employeeId,
      fromEmployeeName: selected.employeeName,
      fromDepartment: selected.department,
      toEmployeeId: toEmployeeId || `EMP-${String(Date.now()).slice(-4)}`,
      toEmployeeName,
      toDepartment,
      transferDate: new Date().toISOString(),
      reason,
      approvedBy,
      condition,
      notes: notes || undefined,
    }
    onSave(item)
    onOpenChange(false)
  }

  const canNext1 = !!selectedHandover
  const canNext2 = !!toEmployeeName && !!toDepartment
  const canNext3 = !!approvedBy
  const canSubmit = canNext1 && canNext2 && canNext3

  const steps = [
    { num: 1, label: "العهدة الحالية", icon: Package },
    { num: 2, label: "الموظف الجديد", icon: User },
    { num: 3, label: "الاعتماد والتأكيد", icon: Shield },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-primary" /> تحويل عهدة بين موظفين
          </DialogTitle>
        </DialogHeader>

        {/* Steps */}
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
                <Label className="font-semibold">اختر العهدة النشطة *</Label>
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
                  <p className="text-xs font-bold text-primary flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> العهدة الحالية</p>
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
                      <p className="text-[10px] text-muted-foreground">المُستلِم الحالي</p>
                      <p className="font-semibold">{selected.employeeName}</p>
                      <p className="text-[10px] text-muted-foreground">{selected.department}</p>
                    </div>
                    <div className="bg-background rounded-lg p-2.5 border">
                      <p className="text-[10px] text-muted-foreground">الحالة</p>
                      <Badge className={getConditionColor(selected.condition)}>{selected.condition}</Badge>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Step 2: New Employee */}
          {step === 2 && selected && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              {/* Transfer visual */}
              <div className="flex items-center justify-center gap-3 py-3 bg-muted/30 rounded-xl border">
                <div className="text-center px-4">
                  <User className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
                  <p className="text-xs font-bold">{selected.employeeName}</p>
                  <p className="text-[10px] text-muted-foreground">{selected.department}</p>
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <ArrowRightLeft className="h-5 w-5 text-primary" />
                  <span className="text-[9px] text-primary font-bold">تحويل</span>
                </div>
                <div className="text-center px-4">
                  <User className="h-5 w-5 text-primary mx-auto mb-1" />
                  <p className="text-xs font-bold">{toEmployeeName || "..."}</p>
                  <p className="text-[10px] text-muted-foreground">{toDepartment || "..."}</p>
                </div>
              </div>

              <div className="bg-primary/5 rounded-xl p-4 border border-primary/20 space-y-3">
                <p className="text-xs font-bold text-primary flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> بيانات الموظف الجديد</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>اسم الموظف *</Label><Input value={toEmployeeName} onChange={e => setToEmployeeName(e.target.value)} className="mt-1" /></div>
                  <div><Label>رقم الموظف</Label><Input value={toEmployeeId} onChange={e => setToEmployeeId(e.target.value)} placeholder="اختياري" className="mt-1" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>القسم / الإدارة *</Label><Input value={toDepartment} onChange={e => setToDepartment(e.target.value)} className="mt-1" /></div>
                  <div><Label>سبب التحويل *</Label>
                    <Select value={reason} onValueChange={v => setReason(v as TransferReason)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>{reasons.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div><Label>حالة الأصل عند التحويل</Label>
                  <Select value={condition} onValueChange={v => setCondition(v as ReturnCondition)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label>ملاحظات</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} className="mt-1" rows={2} /></div>
            </motion.div>
          )}

          {/* Step 3: Approval & Confirm */}
          {step === 3 && selected && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div>
                <Label className="font-semibold">المعتمِد *</Label>
                <Input value={approvedBy} onChange={e => setApprovedBy(e.target.value)} className="mt-1" placeholder="اسم المعتمد" />
              </div>

              <div className="border rounded-xl p-4 space-y-4">
                <p className="font-bold text-sm flex items-center gap-1.5"><Shield className="h-4 w-4 text-primary" /> ملخص التحويل</p>

                {/* Transfer visualization */}
                <div className="flex items-center justify-center gap-4 py-3 bg-muted/50 rounded-lg">
                  <div className="text-center border rounded-lg p-3 bg-background flex-1">
                    <p className="text-[10px] text-muted-foreground mb-1">من</p>
                    <p className="font-bold text-sm">{selected.employeeName}</p>
                    <p className="text-[10px] text-muted-foreground">{selected.department}</p>
                  </div>
                  <ArrowRightLeft className="h-6 w-6 text-primary shrink-0" />
                  <div className="text-center border rounded-lg p-3 bg-background flex-1 border-primary/30">
                    <p className="text-[10px] text-muted-foreground mb-1">إلى</p>
                    <p className="font-bold text-sm text-primary">{toEmployeeName}</p>
                    <p className="text-[10px] text-muted-foreground">{toDepartment}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">الأصل</p>
                    <p className="font-semibold">{selected.assetName}</p>
                  </div>
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">سبب التحويل</p>
                    <Badge variant="outline">{reason}</Badge>
                  </div>
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">حالة الأصل</p>
                    <Badge className={getConditionColor(condition)}>{condition}</Badge>
                  </div>
                  <div className="p-2.5 bg-muted/30 rounded-lg border">
                    <p className="text-[10px] text-muted-foreground">المعتمد</p>
                    <p className="font-semibold">{approvedBy || "—"}</p>
                  </div>
                </div>

                {notes && (
                  <div className="bg-muted/30 rounded-lg p-3 text-xs border">
                    <p className="font-bold mb-1">ملاحظات:</p>
                    <p>{notes}</p>
                  </div>
                )}

                {/* Workflow */}
                <div className="border-t pt-3">
                  <p className="text-[10px] text-muted-foreground mb-2 font-semibold">مسار العمل</p>
                  <div className="flex items-center gap-1 text-[10px] flex-wrap">
                    {["طلب تحويل", "فحص الأصل", "موافقة المدير", "إقرار المُحوَّل إليه", "تحديث السجلات"].map((s, i) => (
                      <div key={i} className="flex items-center gap-1">
                        <div className={`px-2 py-1 rounded-full border ${i <= 1 ? "bg-success/15 text-success border-success/30" : i === 2 ? "bg-primary/15 text-primary border-primary/30 animate-pulse" : "bg-muted text-muted-foreground"}`}>
                          {i <= 1 ? <CheckCircle className="h-2.5 w-2.5 inline mr-0.5" /> : null}{s}
                        </div>
                        {i < 4 && <div className={`w-3 h-0.5 ${i < 1 ? "bg-success" : "bg-border"}`} />}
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
            <Button onClick={handleSave} disabled={!canSubmit} className="gap-1.5 bg-primary hover:bg-primary/90">
              <CheckCircle className="h-4 w-4" /> تأكيد التحويل
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
