import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { AlertTriangle, FileCheck, Star, Plus, Trash2, Paperclip } from "lucide-react"
import { toast } from "sonner"
import { formatCurrency, type VendorContract, type ContractStatus, type ContractType, type PaymentMilestone, type PenaltyClause } from "@/utils/procurementHelpers"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"

const CONTRACT_TYPES: ContractType[] = ["عقد توريد سنوي", "عقد صيانة", "عقد توريد تقنية", "عقد خدمات نظافة", "عقد استشارات", "عقد تشغيل", "عقد إيجار", "أخرى"]
const GUARANTEE_TYPES: VendorContract["guaranteeType"][] = ["ضمان بنكي", "شيك مصدق", "كفالة ائتمانية", "بدون ضمان"]

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (contract: Omit<VendorContract, "id" | "renewalHistory" | "linkedPOs">) => void
  editContract?: VendorContract | null
}

export function ContractFormDialog({ open, onOpenChange, onSubmit, editContract }: Props) {
  const [tab, setTab] = useState("basic")
  const [vendor, setVendor] = useState("")
  const [type, setType] = useState<ContractType>("عقد توريد سنوي")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [value, setValue] = useState(0)
  const [status, setStatus] = useState<ContractStatus>("نشط")
  const [rating, setRating] = useState(3)
  const [contactPerson, setContactPerson] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [scope, setScope] = useState("")
  const [paymentTerms, setPaymentTerms] = useState("")
  const [autoRenew, setAutoRenew] = useState(false)
  const [terminationClause, setTerminationClause] = useState("")
  const [paymentSchedule, setPaymentSchedule] = useState<PaymentMilestone[]>([])
  const [penalties, setPenalties] = useState<PenaltyClause[]>([])
  const [guaranteeAmount, setGuaranteeAmount] = useState(0)
  const [guaranteeType, setGuaranteeType] = useState<VendorContract["guaranteeType"]>("ضمان بنكي")
  const [guaranteeExpiry, setGuaranteeExpiry] = useState("")
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([])
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    if (open) {
      if (editContract) {
        setVendor(editContract.vendor); setType(editContract.type); setStartDate(editContract.startDate); setEndDate(editContract.endDate)
        setValue(editContract.value); setStatus(editContract.status); setRating(editContract.rating)
        setContactPerson(editContract.contactPerson); setPhone(editContract.phone); setEmail(editContract.email || "")
        setScope(editContract.scope); setPaymentTerms(editContract.paymentTerms || ""); setAutoRenew(editContract.autoRenew || false)
        setTerminationClause(editContract.terminationClause || "")
        setPaymentSchedule([...editContract.paymentSchedule]); setPenalties([...editContract.penalties])
        setGuaranteeAmount(editContract.guaranteeAmount); setGuaranteeType(editContract.guaranteeType)
        setGuaranteeExpiry(editContract.guaranteeExpiry || "")
      } else {
        setVendor(""); setType("عقد توريد سنوي"); setStartDate(""); setEndDate(""); setValue(0); setStatus("نشط"); setRating(3)
        setContactPerson(""); setPhone(""); setEmail(""); setScope(""); setPaymentTerms(""); setAutoRenew(false); setTerminationClause("")
        setPaymentSchedule([]); setPenalties([]); setGuaranteeAmount(0); setGuaranteeType("ضمان بنكي"); setGuaranteeExpiry("")
      }
      setErrors([]); setTab("basic")
    }
  }, [open, editContract])

  const addPaymentMilestone = () => {
    const id = `PM-NEW-${Date.now()}`
    setPaymentSchedule(prev => [...prev, { id, description: "", percentage: 0, amount: 0, dueDate: "", status: "بانتظار" }])
  }

  const updateMilestone = (id: string, field: keyof PaymentMilestone, val: any) => {
    setPaymentSchedule(prev => prev.map(m => {
      if (m.id !== id) return m
      const updated = { ...m, [field]: val }
      if (field === "percentage" && value > 0) updated.amount = Math.round(value * (Number(val) / 100))
      return updated
    }))
  }

  const removeMilestone = (id: string) => setPaymentSchedule(prev => prev.filter(m => m.id !== id))

  const addPenalty = () => {
    const id = `PEN-NEW-${Date.now()}`
    setPenalties(prev => [...prev, { id, condition: "", penaltyType: "نسبة", value: 0, applied: false }])
  }

  const updatePenalty = (id: string, field: keyof PenaltyClause, val: any) => {
    setPenalties(prev => prev.map(p => p.id === id ? { ...p, [field]: val } : p))
  }

  const removePenalty = (id: string) => setPenalties(prev => prev.filter(p => p.id !== id))

  const validate = (): boolean => {
    const errs: string[] = []
    if (!vendor.trim()) errs.push("اسم المورد مطلوب")
    if (!startDate) errs.push("تاريخ البداية مطلوب")
    if (!endDate) errs.push("تاريخ النهاية مطلوب")
    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) errs.push("تاريخ النهاية يجب أن يكون بعد البداية")
    if (value <= 0) errs.push("قيمة العقد يجب أن تكون أكبر من صفر")
    if (!contactPerson.trim()) errs.push("جهة الاتصال مطلوبة")
    if (!phone.trim()) errs.push("رقم الهاتف مطلوب")
    if (!scope.trim()) errs.push("نطاق العمل مطلوب")
    const totalPct = paymentSchedule.reduce((s, m) => s + m.percentage, 0)
    if (paymentSchedule.length > 0 && Math.abs(totalPct - 100) > 0.5) errs.push(`مجموع نسب الدفعات ${totalPct}% - يجب أن يساوي 100%`)
    setErrors(errs)
    return errs.length === 0
  }

  const handleSubmit = () => {
    if (!validate()) { setTab("review"); return }
    onSubmit({ vendor, type, startDate, endDate, value, status, rating, contactPerson, phone, email, scope, paymentTerms, autoRenew, terminationClause, paymentSchedule, penalties, guaranteeAmount, guaranteeType, guaranteeExpiry })
    toast.success(editContract ? "تم حفظ التعديلات" : "تم إنشاء العقد بنجاح")
    onOpenChange(false)
  }

  const durationMonths = startDate && endDate ? Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24 * 30)) : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{editContract ? `تعديل العقد ${editContract.id}` : "إنشاء عقد جديد"}</DialogTitle></DialogHeader>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full grid grid-cols-6">
            <TabsTrigger value="basic">البيانات الأساسية</TabsTrigger>
            <TabsTrigger value="financial">الشروط المالية</TabsTrigger>
            <TabsTrigger value="payments">جدول الدفع</TabsTrigger>
            <TabsTrigger value="penalties">الغرامات</TabsTrigger>
            <TabsTrigger value="attachments"><Paperclip className="h-3.5 w-3.5 ml-1" />المرفقات</TabsTrigger>
            <TabsTrigger value="review">مراجعة</TabsTrigger>
          </TabsList>

          {/* Basic Tab */}
          <TabsContent value="basic" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>المورد *</Label><Input value={vendor} onChange={e => setVendor(e.target.value)} placeholder="اسم المورد أو الشركة" /></div>
              <div className="space-y-2">
                <Label>نوع العقد *</Label>
                <Select value={type} onValueChange={v => setType(v as ContractType)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CONTRACT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>تاريخ البداية *</Label><Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></div>
              <div className="space-y-2"><Label>تاريخ النهاية *</Label><Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></div>
            </div>
            {durationMonths > 0 && <Badge variant="outline" className="text-xs">مدة العقد: {durationMonths} شهر</Badge>}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>جهة الاتصال *</Label><Input value={contactPerson} onChange={e => setContactPerson(e.target.value)} /></div>
              <div className="space-y-2"><Label>الهاتف *</Label><Input value={phone} onChange={e => setPhone(e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>البريد الإلكتروني</Label><Input type="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
              <div className="space-y-2">
                <Label>الحالة</Label>
                <Select value={status} onValueChange={v => setStatus(v as ContractStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="نشط">نشط</SelectItem>
                    <SelectItem value="قيد التجديد">قيد التجديد</SelectItem>
                    <SelectItem value="منتهي">منتهي</SelectItem>
                    <SelectItem value="ملغي">ملغي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2"><Label>نطاق العمل *</Label><Textarea value={scope} onChange={e => setScope(e.target.value)} placeholder="وصف تفصيلي لنطاق العمل والخدمات..." rows={4} /></div>
            <div className="flex items-center gap-3">
              <Switch checked={autoRenew} onCheckedChange={setAutoRenew} /><Label>تجديد تلقائي</Label>
            </div>
            <div className="space-y-2"><Label>شرط الإنهاء</Label><Textarea value={terminationClause} onChange={e => setTerminationClause(e.target.value)} placeholder="شروط إنهاء العقد..." rows={2} /></div>
            <div className="flex justify-end"><Button onClick={() => setTab("financial")}>التالي →</Button></div>
          </TabsContent>

          {/* Financial Tab */}
          <TabsContent value="financial" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>قيمة العقد (ر.س) *</Label><Input type="number" min={0} value={value} onChange={e => setValue(Number(e.target.value))} /></div>
              <div className="space-y-2"><Label>التقييم (1-5)</Label><Input type="number" min={1} max={5} step={0.1} value={rating} onChange={e => setRating(Number(e.target.value))} /></div>
            </div>
            <div className="space-y-2">
              <Label>شروط الدفع</Label>
              <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                <SelectTrigger><SelectValue placeholder="اختر شروط الدفع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="فوري">فوري عند الاستلام</SelectItem>
                  <SelectItem value="15 يوم">15 يوم من تاريخ الفاتورة</SelectItem>
                  <SelectItem value="30 يوم">30 يوم من تاريخ الفاتورة</SelectItem>
                  <SelectItem value="45 يوم">45 يوم من تاريخ الفاتورة</SelectItem>
                  <SelectItem value="60 يوم">60 يوم من تاريخ الفاتورة</SelectItem>
                  <SelectItem value="شهري">دفعات شهرية</SelectItem>
                  <SelectItem value="ربع سنوي">دفعات ربع سنوية</SelectItem>
                  <SelectItem value="حسب الإنجاز">حسب مراحل الإنجاز</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-2"><Label>قيمة الضمان</Label><Input type="number" min={0} value={guaranteeAmount} onChange={e => setGuaranteeAmount(Number(e.target.value))} /></div>
              <div className="space-y-2">
                <Label>نوع الضمان</Label>
                <Select value={guaranteeType} onValueChange={v => setGuaranteeType(v as VendorContract["guaranteeType"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{GUARANTEE_TYPES.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>انتهاء الضمان</Label><Input type="date" value={guaranteeExpiry} onChange={e => setGuaranteeExpiry(e.target.value)} /></div>
            </div>
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setTab("basic")}>← السابق</Button>
              <Button onClick={() => setTab("payments")}>التالي →</Button>
            </div>
          </TabsContent>

          {/* Payment Schedule Tab */}
          <TabsContent value="payments" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">جدول الدفعات</h3>
              <Button size="sm" variant="outline" onClick={addPaymentMilestone}><Plus className="h-4 w-4 ml-1" />إضافة دفعة</Button>
            </div>
            {paymentSchedule.length === 0 ? (
              <p className="text-center text-muted-foreground py-6 text-sm">لا توجد دفعات — اضغط "إضافة دفعة" لإنشاء جدول الدفع</p>
            ) : (
              <div className="space-y-3 max-h-[40vh] overflow-y-auto">
                {paymentSchedule.map((m, idx) => (
                  <Card key={m.id} className="p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline" className="text-xs">دفعة {idx + 1}</Badge>
                      <div className="flex-1" />
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeMilestone(m.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1"><Label className="text-xs">الوصف</Label><Input className="h-8 text-sm" value={m.description} onChange={e => updateMilestone(m.id, "description", e.target.value)} placeholder="وصف الدفعة" /></div>
                      <div className="space-y-1"><Label className="text-xs">تاريخ الاستحقاق</Label><Input className="h-8 text-sm" type="date" value={m.dueDate} onChange={e => updateMilestone(m.id, "dueDate", e.target.value)} /></div>
                      <div className="space-y-1"><Label className="text-xs">النسبة %</Label><Input className="h-8 text-sm" type="number" min={0} max={100} value={m.percentage} onChange={e => updateMilestone(m.id, "percentage", Number(e.target.value))} /></div>
                      <div className="space-y-1"><Label className="text-xs">المبلغ</Label><Input className="h-8 text-sm" type="number" value={m.amount} onChange={e => updateMilestone(m.id, "amount", Number(e.target.value))} /></div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
            {paymentSchedule.length > 0 && (
              <div className="flex items-center justify-between text-sm p-2 rounded bg-muted/50">
                <span>إجمالي النسب: <strong>{paymentSchedule.reduce((s, m) => s + m.percentage, 0)}%</strong></span>
                <span>إجمالي المبالغ: <strong className="text-primary">{formatCurrency(paymentSchedule.reduce((s, m) => s + m.amount, 0))}</strong></span>
              </div>
            )}
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setTab("financial")}>← السابق</Button>
              <Button onClick={() => setTab("penalties")}>التالي →</Button>
            </div>
          </TabsContent>

          {/* Penalties Tab */}
          <TabsContent value="penalties" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">غرامات التأخير والجزاءات</h3>
              <Button size="sm" variant="outline" onClick={addPenalty}><Plus className="h-4 w-4 ml-1" />إضافة بند</Button>
            </div>
            {penalties.length === 0 ? (
              <p className="text-center text-muted-foreground py-6 text-sm">لا توجد بنود غرامات — اضغط "إضافة بند" لتحديد شروط الجزاءات</p>
            ) : (
              <div className="space-y-3 max-h-[40vh] overflow-y-auto">
                {penalties.map((p, idx) => (
                  <Card key={p.id} className="p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline" className="text-xs">بند {idx + 1}</Badge>
                      <div className="flex-1" />
                      <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removePenalty(p.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      <div className="space-y-1"><Label className="text-xs">الشرط / الحالة</Label><Input className="h-8 text-sm" value={p.condition} onChange={e => updatePenalty(p.id, "condition", e.target.value)} placeholder="مثال: تأخير التوريد عن الموعد" /></div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="space-y-1">
                          <Label className="text-xs">نوع الغرامة</Label>
                          <Select value={p.penaltyType} onValueChange={v => updatePenalty(p.id, "penaltyType", v)}>
                            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="نسبة">نسبة %</SelectItem>
                              <SelectItem value="مبلغ ثابت">مبلغ ثابت</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1"><Label className="text-xs">{p.penaltyType === "نسبة" ? "النسبة %" : "المبلغ (ر.س)"}</Label><Input className="h-8 text-sm" type="number" min={0} value={p.value} onChange={e => updatePenalty(p.id, "value", Number(e.target.value))} /></div>
                        {p.penaltyType === "نسبة" && (
                          <div className="space-y-1"><Label className="text-xs">الحد الأقصى %</Label><Input className="h-8 text-sm" type="number" min={0} value={p.maxCap || 0} onChange={e => updatePenalty(p.id, "maxCap", Number(e.target.value))} /></div>
                        )}
                      </div>
                      <div className="space-y-1"><Label className="text-xs">ملاحظات</Label><Input className="h-8 text-sm" value={p.notes || ""} onChange={e => updatePenalty(p.id, "notes", e.target.value)} /></div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setTab("payments")}>← السابق</Button>
              <Button onClick={() => setTab("attachments")}>التالي →</Button>
            </div>
          </TabsContent>

          {/* Attachments Tab */}
          <TabsContent value="attachments" className="space-y-4 mt-4">
            <AttachmentManager recordId={editContract?.id || "new-contract"} attachments={attachments} onAttachmentsChange={setAttachments} />
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setTab("penalties")}>← السابق</Button>
              <Button onClick={() => setTab("review")}>التالي →</Button>
            </div>
          </TabsContent>

          {/* Review Tab */}
          <TabsContent value="review" className="space-y-4 mt-4">
            {errors.length > 0 && (
              <Card className="border-destructive/30 bg-destructive/5">
                <CardContent className="p-3">
                  <div className="flex items-center gap-2 mb-2"><AlertTriangle className="h-4 w-4 text-destructive" /><span className="font-bold text-sm text-destructive">يرجى تصحيح الأخطاء:</span></div>
                  <ul className="text-sm text-destructive space-y-1 list-disc list-inside">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>
                </CardContent>
              </Card>
            )}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-muted-foreground">المورد:</span> <span className="font-medium">{vendor}</span></div>
              <div><span className="text-muted-foreground">النوع:</span> {type}</div>
              <div><span className="text-muted-foreground">البداية:</span> {startDate}</div>
              <div><span className="text-muted-foreground">النهاية:</span> {endDate} ({durationMonths} شهر)</div>
              <div><span className="text-muted-foreground">القيمة:</span> <span className="font-bold text-primary">{formatCurrency(value)}</span></div>
              <div><span className="text-muted-foreground">الضمان:</span> {formatCurrency(guaranteeAmount)} ({guaranteeType})</div>
              <div className="flex items-center gap-1"><Star className="h-4 w-4 text-warning fill-warning" />{rating}/5</div>
              <div><span className="text-muted-foreground">تجديد تلقائي:</span> {autoRenew ? "نعم" : "لا"}</div>
            </div>
            {paymentSchedule.length > 0 && <div className="text-sm"><span className="text-muted-foreground">عدد الدفعات:</span> {paymentSchedule.length}</div>}
            {penalties.length > 0 && <div className="text-sm"><span className="text-muted-foreground">بنود الغرامات:</span> {penalties.length}</div>}
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setTab("attachments")}>← السابق</Button>
              <Button onClick={handleSubmit}><FileCheck className="h-4 w-4 ml-1" />{editContract ? "حفظ التعديلات" : "إنشاء العقد"}</Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
