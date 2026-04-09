import { useState, useCallback, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { ChevronLeft, ChevronRight, Save, CheckCircle, Plus, X, Sparkles, Loader2, Package, FileText, Truck, Scale } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import type { ReceivingRecord, InspectionChecklistItem, ThreeWayMatchLine, AuditEntry } from "@/utils/assetExtendedHelpers"
import { useAcquisitions } from "@/hooks/useAssetsData"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (rec: ReceivingRecord) => void
  editData?: ReceivingRecord | null
}

const defaultChecklist: InspectionChecklistItem[] = [
  { item: "الكمية مطابقة لأمر الشراء", result: "مطابق", notes: "" },
  { item: "المواصفات الفنية مطابقة", result: "مطابق", notes: "" },
  { item: "الحالة الخارجية سليمة (بدون تلف أو خدوش)", result: "مطابق", notes: "" },
  { item: "التغليف والنقل آمن", result: "مطابق", notes: "" },
  { item: "التشغيل التجريبي ناجح (إن انطبق)", result: "مطابق", notes: "" },
  { item: "المستندات والشهادات والضمانات مرفقة", result: "مطابق", notes: "" },
  { item: "الأرقام التسلسلية مسجلة", result: "مطابق", notes: "" },
]

const categories = ["أجهزة إلكترونية", "أثاث مكتبي", "مركبات", "معدات وأدوات", "مباني ومرافق"]

const getDefaultForm = (editData?: ReceivingRecord | null) => ({
  poNumber: editData?.poNumber || "",
  assetDescription: editData?.assetDescription || "",
  supplier: editData?.supplier || "",
  category: editData?.category || "",
  quantity: editData?.quantity || 1,
  poValue: editData?.poValue || 0,
  receivedBy: editData?.receivedBy || "المستخدم الحالي",
  inspectedBy: editData?.inspectedBy || "",
  receivedDate: editData?.receivedDate || new Date().toISOString().split("T")[0],
  condition: (editData?.condition || "مطابق") as ReceivingRecord["condition"],
  notes: editData?.notes || "",
  invoiceNumber: editData?.invoiceNumber || "",
  invoiceValue: editData?.invoiceValue || 0,
  invoiceDate: editData?.invoiceDate || "",
  deliveryNoteNumber: editData?.deliveryNoteNumber || "",
  serialNumbers: editData?.serialNumbers?.join(", ") || "",
})

export default function ReceivingFormDialog({ open, onOpenChange, onSubmit, editData }: Props) {
  const [step, setStep] = useState(0)
  const [aiLoading, setAiLoading] = useState(false)
  const [newChecklistItem, setNewChecklistItem] = useState("")

  const [form, setForm] = useState(getDefaultForm(editData))
  const [checklist, setChecklist] = useState<InspectionChecklistItem[]>(
    editData?.inspectionChecklist || defaultChecklist.map(c => ({ ...c }))
  )
  const [matchLines, setMatchLines] = useState<ThreeWayMatchLine[]>(
    editData?.threeWayMatch || []
  )

  // Reset form when dialog opens/closes or editData changes
  useEffect(() => {
    if (open) {
      setForm(getDefaultForm(editData))
      setChecklist(editData?.inspectionChecklist || defaultChecklist.map(c => ({ ...c })))
      setMatchLines(editData?.threeWayMatch || [])
      setStep(0)
      setNewChecklistItem("")
    }
  }, [open, editData])

  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))

  const { data: acquisitions = [] } = useAcquisitions()

  // PO auto-fill from acquisition data
  const handlePOLookup = useCallback((poNumber: string) => {
    set("poNumber", poNumber)
    if (!poNumber) return
    const acq = acquisitions.find((a: any) => a.purchase_order_number === poNumber)
    if (acq) {
      setForm(prev => ({
        ...prev,
        poNumber,
        assetDescription: (acq as any).description || (acq as any).title || "",
        supplier: (acq as any).vendor || "",
        category: (acq as any).category || "",
        quantity: (acq as any).quantity || 1,
        poValue: (acq as any).actual_cost || (acq as any).estimated_cost || 0,
      }))
      toast.success("تم تعبئة بيانات أمر الشراء تلقائياً")
    }
  }, [])

  const updateChecklist = (idx: number, field: keyof InspectionChecklistItem, value: string) => {
    setChecklist(prev => prev.map((c, i) => i === idx ? { ...c, [field]: value } : c))
  }

  const addCustomChecklistItem = () => {
    if (!newChecklistItem.trim()) return
    setChecklist(prev => [...prev, { item: newChecklistItem.trim(), result: "مطابق", notes: "" }])
    setNewChecklistItem("")
  }

  const addMatchLine = () => {
    setMatchLines(prev => [...prev, {
      item: "", poQty: 0, poPrice: 0, grnQty: 0,
      invoiceQty: 0, invoicePrice: 0, variance: 0, matched: false
    }])
  }

  const updateMatchLine = (idx: number, field: keyof ThreeWayMatchLine, value: any) => {
    setMatchLines(prev => prev.map((l, i) => {
      if (i !== idx) return l
      const updated = { ...l, [field]: value }
      const poTotal = updated.poQty * updated.poPrice
      const invoiceTotal = updated.invoiceQty * updated.invoicePrice
      updated.variance = Math.abs(poTotal - invoiceTotal)
      updated.matched = updated.variance === 0 && updated.poQty === updated.grnQty && updated.grnQty === updated.invoiceQty
      return updated
    }))
  }

  const removeMatchLine = (idx: number) => setMatchLines(prev => prev.filter((_, i) => i !== idx))

  const getMatchStatus = (): ReceivingRecord["matchStatus"] => {
    if (matchLines.length === 0) return "غير مكتمل"
    const allMatched = matchLines.every(l => l.matched)
    if (allMatched) return "مطابق"
    const totalVariance = matchLines.reduce((s, l) => s + l.variance, 0)
    const totalPO = matchLines.reduce((s, l) => s + l.poQty * l.poPrice, 0)
    if (totalPO > 0 && (totalVariance / totalPO) < 0.05) return "فرق بسيط"
    return "فرق جوهري"
  }

  const handleAIInspection = async () => {
    if (!form.assetDescription) { toast.error("أدخل وصف الأصل أولاً"); return }
    setAiLoading(true)
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          type: "suggest",
          context: `اقترح قائمة فحص إضافية مناسبة لاستلام الأصل التالي: ${form.assetDescription}\nالتصنيف: ${form.category}\nالمورد: ${form.supplier}\nاذكر 3-5 بنود فحص إضافية متخصصة لهذا النوع من الأصول.`
        }),
      })
      if (!response.ok) throw new Error("AI error")
      const reader = response.body?.getReader()
      if (!reader) throw new Error("No stream")
      const decoder = new TextDecoder()
      let result = "", buffer = ""
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let idx: number
        while ((idx = buffer.indexOf("\n")) !== -1) {
          let line = buffer.slice(0, idx)
          buffer = buffer.slice(idx + 1)
          if (line.endsWith("\r")) line = line.slice(0, -1)
          if (!line.startsWith("data: ")) continue
          const json = line.slice(6).trim()
          if (json === "[DONE]") break
          try {
            const parsed = JSON.parse(json)
            const c = parsed.choices?.[0]?.delta?.content
            if (c) result += c
          } catch {}
        }
      }
      const lines = result.split("\n").filter(l => l.trim().length > 5)
      const newItems: InspectionChecklistItem[] = lines.slice(0, 5).map(l => ({
        item: l.replace(/^[-*•\d.]+\s*/, "").trim(),
        result: "مطابق" as const,
        notes: ""
      })).filter(i => i.item.length > 3)
      if (newItems.length > 0) {
        setChecklist(prev => [...prev, ...newItems])
        toast.success(`تم إضافة ${newItems.length} بنود فحص مقترحة`)
      } else {
        toast.info("لم يتم العثور على بنود إضافية")
      }
    } catch {
      toast.error("خطأ في الذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = () => {
    if (!form.poNumber || !form.assetDescription || !form.supplier || !form.inspectedBy) {
      toast.error("يرجى تعبئة الحقول المطلوبة (أمر الشراء، الوصف، المورد، المفتش)")
      return
    }
    const now = new Date()
    const id = editData?.id || `RCV-${String(Math.floor(Math.random() * 900) + 100)}`
    const nonConformCount = checklist.filter(c => c.result === "غير مطابق").length

    const rec: ReceivingRecord = {
      id,
      poNumber: form.poNumber,
      assetDescription: form.assetDescription,
      supplier: form.supplier,
      category: form.category,
      receivedDate: form.receivedDate,
      inspectedBy: form.inspectedBy,
      receivedBy: form.receivedBy,
      condition: nonConformCount === 0 ? "مطابق" : nonConformCount <= 1 ? "مطابق جزئياً" : "غير مطابق",
      status: editData?.status || "قيد الفحص",
      notes: form.notes,
      quantity: form.quantity,
      poValue: form.poValue,
      invoiceNumber: form.invoiceNumber || undefined,
      invoiceValue: form.invoiceValue || undefined,
      invoiceDate: form.invoiceDate || undefined,
      deliveryNoteNumber: form.deliveryNoteNumber || undefined,
      serialNumbers: form.serialNumbers ? form.serialNumbers.split(",").map(s => s.trim()).filter(Boolean) : [],
      inspectionChecklist: checklist,
      threeWayMatch: matchLines,
      matchStatus: getMatchStatus(),
      attachments: editData?.attachments || [],
      capitalizationDetails: editData?.capitalizationDetails,
      assetCode: editData?.assetCode,
      capitalizationDate: editData?.capitalizationDate,
      auditTrail: [
        ...(editData?.auditTrail || []),
        {
          action: editData ? "تعديل محضر الاستلام" : "إنشاء محضر استلام",
          by: form.receivedBy,
          date: now.toLocaleString("ar-SA"),
          details: `محضر استلام لـ ${form.assetDescription} من ${form.supplier}`
        }
      ]
    }

    onSubmit(rec)
    toast.success(editData ? "تم تحديث محضر الاستلام" : "تم إنشاء محضر الاستلام بنجاح")
    onOpenChange(false)
  }

  const steps = ["بيانات الاستلام", "قائمة الفحص", "المطابقة الثلاثية", "المراجعة"]

  // Get PO numbers from acquisitions that have PO status
  const availablePOs = acquisitions.filter((a: any) => a.request_number).map((a: any) => a.request_number as string).filter(Boolean)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle>{editData ? `تعديل محضر — ${editData.id}` : "محضر استلام جديد"}</DialogTitle>
        </DialogHeader>

        {/* Progress */}
        <div className="grid grid-flow-col auto-cols-fr gap-2 mb-4">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full grid place-items-center text-xs font-bold ${i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
              <span className={`text-xs hidden sm:block ${i <= step ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
            </div>
          ))}
        </div>

        {/* Step 1: Basic Data */}
        {step === 0 && (
          <div className="space-y-5">
            <div className="form-section-header primary">
              <Truck className="section-icon" />
              <span>بيانات أمر الشراء والتسليم</span>
            </div>
            <div className="form-field-group">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-field-label">رقم أمر الشراء *</label>
                  <div className="flex gap-2">
                    <Input
                      value={form.poNumber}
                      onChange={e => set("poNumber", e.target.value)}
                      placeholder="PO-2025-XXX"
                      className="flex-1"
                      list="po-list"
                    />
                    {availablePOs.length > 0 && (
                      <Select onValueChange={handlePOLookup}>
                        <SelectTrigger className="w-[120px]"><SelectValue placeholder="اختر PO" /></SelectTrigger>
                        <SelectContent>
                          {availablePOs.map(po => <SelectItem key={po} value={po}>{po}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                </div>
                <div><label className="form-field-label">رقم إشعار التسليم</label><Input value={form.deliveryNoteNumber} onChange={e => set("deliveryNoteNumber", e.target.value)} placeholder="DN-2025-XXX" /></div>
              </div>
              <div><label className="form-field-label">وصف الأصل *</label><Input value={form.assetDescription} onChange={e => set("assetDescription", e.target.value)} /></div>
            </div>

            <div className="form-section-header secondary">
              <Package className="section-icon" />
              <span>بيانات المورد والتصنيف</span>
            </div>
            <div className="form-field-group">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="form-field-label">المورد *</label><Input value={form.supplier} onChange={e => set("supplier", e.target.value)} /></div>
                <div>
                  <label className="form-field-label">التصنيف</label>
                  <Select value={form.category} onValueChange={v => set("category", v)}>
                    <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                    <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><label className="form-field-label">الكمية</label><Input type="number" min={1} value={form.quantity} onChange={e => set("quantity", Number(e.target.value))} /></div>
                <div><label className="form-field-label">قيمة أمر الشراء (ر.س)</label><Input type="number" min={0} value={form.poValue} onChange={e => set("poValue", Number(e.target.value))} /></div>
                <div><label className="form-field-label">تاريخ الاستلام</label><Input type="date" value={form.receivedDate} onChange={e => set("receivedDate", e.target.value)} /></div>
                <div><label className="form-field-label">المستلم</label><Input value={form.receivedBy} onChange={e => set("receivedBy", e.target.value)} /></div>
                <div><label className="form-field-label">المفتش *</label><Input value={form.inspectedBy} onChange={e => set("inspectedBy", e.target.value)} placeholder="اسم المفتش" /></div>
                <div><label className="form-field-label">الأرقام التسلسلية</label><Input value={form.serialNumbers} onChange={e => set("serialNumbers", e.target.value)} placeholder="مفصولة بفاصلة" /></div>
              </div>
            </div>

            <div className="form-section-header accent">
              <FileText className="section-icon" />
              <span>بيانات الفاتورة</span>
            </div>
            <div className="form-field-group">
              <div className="grid grid-cols-3 gap-4">
                <div><label className="form-field-label">رقم الفاتورة</label><Input value={form.invoiceNumber} onChange={e => set("invoiceNumber", e.target.value)} /></div>
                <div><label className="form-field-label">قيمة الفاتورة (ر.س)</label><Input type="number" min={0} value={form.invoiceValue} onChange={e => set("invoiceValue", Number(e.target.value))} /></div>
                <div><label className="form-field-label">تاريخ الفاتورة</label><Input type="date" value={form.invoiceDate} onChange={e => set("invoiceDate", e.target.value)} /></div>
              </div>
              <div><label className="form-field-label">ملاحظات</label><Textarea rows={2} value={form.notes} onChange={e => set("notes", e.target.value)} /></div>
            </div>
          </div>
        )}

        {/* Step 2: Inspection Checklist */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="form-section-header info">
              <CheckCircle className="section-icon" />
              <span>قائمة الفحص والمعاينة</span>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={handleAIInspection} disabled={aiLoading}>
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 ml-1 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 ml-1" />}
                اقتراح بنود AI
              </Button>
            </div>
            {checklist.map((c, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2 p-2 rounded-lg border bg-card">
                {c.item ? (
                  <span className="text-sm">{c.item}</span>
                ) : (
                  <Input className="h-8 text-sm" placeholder="اسم البند..." value={c.item} onChange={e => updateChecklist(idx, "item", e.target.value)} />
                )}
                <Select value={c.result} onValueChange={v => updateChecklist(idx, "result", v)}>
                  <SelectTrigger className="w-[130px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="مطابق"><span className="text-success">✓ مطابق</span></SelectItem>
                    <SelectItem value="غير مطابق"><span className="text-destructive">✗ غير مطابق</span></SelectItem>
                    <SelectItem value="غير قابل للفحص"><span className="text-muted-foreground">— غير قابل</span></SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  className="h-8 text-xs"
                  placeholder="ملاحظة..."
                  value={c.notes}
                  onChange={e => updateChecklist(idx, "notes", e.target.value)}
                />
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setChecklist(prev => prev.filter((_, i) => i !== idx))}>
                  <X className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            ))}
            {/* Custom item input */}
            <div className="flex gap-2">
              <Input
                className="flex-1 h-9"
                placeholder="أدخل اسم بند فحص جديد..."
                value={newChecklistItem}
                onChange={e => setNewChecklistItem(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addCustomChecklistItem() } }}
              />
              <Button variant="outline" size="sm" onClick={addCustomChecklistItem} disabled={!newChecklistItem.trim()}>
                <Plus className="h-3.5 w-3.5 ml-1" /> إضافة
              </Button>
            </div>
            <div className="p-3 rounded-lg bg-muted/30 text-sm">
              <span className="text-muted-foreground">نتيجة الفحص: </span>
              {checklist.filter(c => c.result === "غير مطابق").length === 0 ? (
                <Badge className="bg-success text-success-foreground">مطابق</Badge>
              ) : checklist.filter(c => c.result === "غير مطابق").length <= 1 ? (
                <Badge className="bg-warning text-warning-foreground">مطابق جزئياً</Badge>
              ) : (
                <Badge className="bg-destructive text-destructive-foreground">غير مطابق</Badge>
              )}
              <span className="text-xs text-muted-foreground mr-2">
                ({checklist.filter(c => c.result === "مطابق").length}/{checklist.length} بنود مطابقة)
              </span>
            </div>
          </div>
        )}

        {/* Step 3: Three-Way Match */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="form-section-header secondary">
              <Scale className="section-icon" />
              <span>المطابقة الثلاثية (PO ↔ GRN ↔ Invoice)</span>
            </div>
            <p className="text-xs text-muted-foreground">أدخل بنود أمر الشراء وقارنها بالكميات المستلمة والمفوترة</p>
            {matchLines.map((line, idx) => (
              <div key={idx} className="p-3 rounded-lg border bg-card space-y-2">
                <div className="flex items-center justify-between">
                  <Input className="h-8 text-sm flex-1 ml-2" placeholder="اسم البند" value={line.item} onChange={e => updateMatchLine(idx, "item", e.target.value)} />
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeMatchLine(idx)}>
                    <X className="h-3 w-3 text-destructive" />
                  </Button>
                </div>
                <div className="grid grid-cols-6 gap-2 text-xs">
                  <div><Label className="text-[10px]">كمية PO</Label><Input className="h-7 text-xs" type="number" value={line.poQty} onChange={e => updateMatchLine(idx, "poQty", Number(e.target.value))} /></div>
                  <div><Label className="text-[10px]">سعر PO</Label><Input className="h-7 text-xs" type="number" value={line.poPrice} onChange={e => updateMatchLine(idx, "poPrice", Number(e.target.value))} /></div>
                  <div><Label className="text-[10px]">كمية GRN</Label><Input className="h-7 text-xs" type="number" value={line.grnQty} onChange={e => updateMatchLine(idx, "grnQty", Number(e.target.value))} /></div>
                  <div><Label className="text-[10px]">كمية فاتورة</Label><Input className="h-7 text-xs" type="number" value={line.invoiceQty} onChange={e => updateMatchLine(idx, "invoiceQty", Number(e.target.value))} /></div>
                  <div><Label className="text-[10px]">سعر فاتورة</Label><Input className="h-7 text-xs" type="number" value={line.invoicePrice} onChange={e => updateMatchLine(idx, "invoicePrice", Number(e.target.value))} /></div>
                  <div className="flex items-end">
                    {line.matched ? (
                      <Badge className="bg-success text-success-foreground text-[10px] h-7">✓ مطابق</Badge>
                    ) : (
                      <Badge className="bg-warning text-warning-foreground text-[10px] h-7">فرق: {line.variance.toLocaleString("ar-SA")}</Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
            <Button variant="outline" size="sm" className="w-full" onClick={addMatchLine}>
              <Plus className="h-3.5 w-3.5 ml-1" /> إضافة بند مطابقة
            </Button>
            {matchLines.length > 0 && (
              <div className="p-3 rounded-lg bg-muted/30 text-sm flex items-center gap-3">
                <span className="text-muted-foreground">حالة المطابقة:</span>
                <Badge className={
                  getMatchStatus() === "مطابق" ? "bg-success text-success-foreground" :
                  getMatchStatus() === "فرق بسيط" ? "bg-warning text-warning-foreground" :
                  getMatchStatus() === "فرق جوهري" ? "bg-destructive text-destructive-foreground" :
                  "bg-muted text-muted-foreground"
                }>{getMatchStatus()}</Badge>
                <span className="text-xs text-muted-foreground">
                  إجمالي PO: {matchLines.reduce((s, l) => s + l.poQty * l.poPrice, 0).toLocaleString("ar-SA")} ر.س
                  | إجمالي الفاتورة: {matchLines.reduce((s, l) => s + l.invoiceQty * l.invoicePrice, 0).toLocaleString("ar-SA")} ر.س
                </span>
              </div>
            )}
          </div>
        )}

        {/* Step 4: Review */}
        {step === 3 && (
          <div className="space-y-3 text-sm">
            <h4 className="font-bold text-base">ملخص محضر الاستلام</h4>
            <div className="grid grid-cols-2 gap-3 p-4 bg-muted/30 rounded-lg">
              <div><span className="text-muted-foreground">أمر الشراء:</span> <span className="font-mono">{form.poNumber}</span></div>
              <div><span className="text-muted-foreground">المورد:</span> {form.supplier}</div>
              <div><span className="text-muted-foreground">الوصف:</span> {form.assetDescription}</div>
              <div><span className="text-muted-foreground">الكمية:</span> {form.quantity}</div>
              <div><span className="text-muted-foreground">قيمة PO:</span> {form.poValue.toLocaleString("ar-SA")} ر.س</div>
              <div><span className="text-muted-foreground">قيمة الفاتورة:</span> {(form.invoiceValue || 0).toLocaleString("ar-SA")} ر.س</div>
              <div><span className="text-muted-foreground">المفتش:</span> {form.inspectedBy}</div>
              <div><span className="text-muted-foreground">التاريخ:</span> {form.receivedDate}</div>
            </div>
            <div className="flex gap-4">
              <div className="flex-1 p-3 rounded-lg border">
                <p className="text-xs text-muted-foreground mb-1">نتيجة الفحص</p>
                <Badge className={
                  checklist.filter(c => c.result === "غير مطابق").length === 0 ? "bg-success text-success-foreground" :
                  "bg-warning text-warning-foreground"
                }>
                  {checklist.filter(c => c.result === "مطابق").length}/{checklist.length} مطابق
                </Badge>
              </div>
              <div className="flex-1 p-3 rounded-lg border">
                <p className="text-xs text-muted-foreground mb-1">المطابقة الثلاثية</p>
                <Badge className={
                  getMatchStatus() === "مطابق" ? "bg-success text-success-foreground" :
                  getMatchStatus() === "غير مكتمل" ? "bg-muted text-muted-foreground" :
                  "bg-warning text-warning-foreground"
                }>{getMatchStatus()}</Badge>
              </div>
            </div>
            {form.notes && <div><span className="text-muted-foreground">ملاحظات:</span><p className="mt-1 p-2 bg-muted/20 rounded">{form.notes}</p></div>}
          </div>
        )}

        {/* Navigation */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-4 pt-4 border-t">
          <Button variant="outline" onClick={() => step > 0 ? setStep(step - 1) : onOpenChange(false)}>
            <ChevronRight className="h-4 w-4 ml-1" />
            {step > 0 ? "السابق" : "إلغاء"}
          </Button>
          <div className="flex justify-end gap-2">
            {step < 3 ? (
              <Button onClick={() => setStep(step + 1)}>
                التالي <ChevronLeft className="h-4 w-4 mr-1" />
              </Button>
            ) : (
              <Button onClick={handleSubmit}>
                <CheckCircle className="h-4 w-4 ml-1" /> {editData ? "حفظ التعديلات" : "حفظ محضر الاستلام"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
