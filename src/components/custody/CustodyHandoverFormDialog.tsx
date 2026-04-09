import { useState, useEffect, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CustodyHandover, CustodyType, ReturnCondition } from "@/utils/custodyHelpers"
import { useCustodyDefinitions } from "@/hooks/useCustodyData"
import { Package, User, MapPin, Calendar, Shield, FileText, CheckCircle2, AlertTriangle, Boxes } from "lucide-react"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (item: CustodyHandover) => void
  editItem?: CustodyHandover | null
  inventoryItems?: { id: string; name: string; sku: string; current_stock: number }[]
}

const custodyTypes: CustodyType[] = ["أصل ثابت", "جهاز إلكتروني", "مفتاح/بطاقة", "أدوات", "أثاث", "مركبة"]
const conditions: ReturnCondition[] = ["ممتاز", "جيد", "مقبول", "تالف"]
const departments = ["الشؤون الإدارية", "إدارة المرافق", "إدارة الصيانة", "الخدمات المساندة", "الإدارة العليا", "تقنية المعلومات", "الموارد البشرية", "المالية", "المشتريات", "الأمن والسلامة"]
const locations = ["المبنى الرئيسي - الطابق 1", "المبنى الرئيسي - الطابق 2", "المبنى الرئيسي - الطابق 3", "مبنى الصيانة", "مستودع الصيانة", "موقف المركبات", "مكتب المدير العام", "قسم إدارة المرافق"]
const approvers = ["فهد الدوسري", "خالد الغامدي", "سلطان القحطاني", "عبدالرحمن المدير العام"]

export function CustodyHandoverFormDialog({ open, onOpenChange, onSave, editItem, inventoryItems = [] }: Props) {
  const { data: custodyDefinitions = [] } = useCustodyDefinitions()
  const defaultForm: Partial<CustodyHandover> = {
    assetName: "", assetType: "جهاز إلكتروني", employeeName: "", department: "",
    handedBy: "", serialNumber: "", condition: "جيد", acknowledgment: false, notes: "",
    status: "نشط", assetId: "", employeeId: "", location: "", approvedBy: "",
    expectedReturn: "", inventoryItemId: "",
  }

  const [form, setForm] = useState<Partial<CustodyHandover>>(defaultForm)
  const [step, setStep] = useState(0)
  const [linkInventory, setLinkInventory] = useState(false)
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (open) {
      setForm(editItem || defaultForm)
      setStep(0)
      setLinkInventory(!!editItem?.inventoryItemId)
      setValidationErrors({})
    }
  }, [open, editItem])

  const matchedDef = useMemo(() => 
    custodyDefinitions.find(d => d.category === form.assetType),
    [form.assetType]
  )

  const validateStep = (s: number): boolean => {
    const errors: Record<string, string> = {}
    if (s === 0) {
      if (!form.assetName?.trim()) errors.assetName = "مطلوب"
      if (!form.assetType) errors.assetType = "مطلوب"
    } else if (s === 1) {
      if (!form.employeeName?.trim()) errors.employeeName = "مطلوب"
      if (!form.department) errors.department = "مطلوب"
    }
    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const nextStep = () => { if (validateStep(step)) setStep(s => Math.min(s + 1, 2)) }
  const prevStep = () => setStep(s => Math.max(s - 1, 0))

  const handleSave = () => {
    if (!validateStep(0) || !validateStep(1)) return
    const now = new Date().toISOString()
    const item: CustodyHandover = {
      id: editItem?.id || `CH-${String(Date.now()).slice(-4)}`,
      assetId: form.assetId || `AST-${String(Date.now()).slice(-4)}`,
      assetName: form.assetName!,
      assetType: form.assetType as CustodyType,
      employeeId: form.employeeId || `EMP-${String(Date.now()).slice(-4)}`,
      employeeName: form.employeeName!,
      department: form.department!,
      handoverDate: editItem?.handoverDate || now,
      expectedReturn: form.expectedReturn || undefined,
      status: form.status as any || "نشط",
      handedBy: form.handedBy || "النظام",
      serialNumber: form.serialNumber || undefined,
      condition: form.condition as ReturnCondition || "جيد",
      acknowledgment: form.acknowledgment ?? false,
      notes: form.notes || undefined,
      location: form.location || undefined,
      approvedBy: form.approvedBy || undefined,
      approvalDate: form.approvedBy ? now : undefined,
      inventoryItemId: linkInventory ? form.inventoryItemId : undefined,
    }
    onSave(item)
    onOpenChange(false)
  }

  const upd = (k: string, v: any) => {
    setForm(p => ({ ...p, [k]: v }))
    setValidationErrors(prev => { const n = { ...prev }; delete n[k]; return n })
  }

  const handleInventorySelect = (itemId: string) => {
    const inv = inventoryItems.find(i => i.id === itemId)
    if (inv) {
      upd("inventoryItemId", itemId)
      upd("assetName", inv.name)
      upd("assetId", inv.sku)
    }
  }

  const steps = [
    { label: "بيانات الأصل", icon: Package },
    { label: "بيانات الموظف", icon: User },
    { label: "الاعتماد والتأكيد", icon: Shield },
  ]

  const canSave = form.assetName?.trim() && form.employeeName?.trim() && form.department

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            {editItem ? "تعديل تسليم عهدة" : "تسليم عهدة جديدة"}
          </DialogTitle>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-2 py-3">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <button
                onClick={() => { if (i < step || validateStep(step)) setStep(i) }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                  i === step ? "bg-primary text-primary-foreground shadow-sm" :
                  i < step ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
                }`}
              >
                {i < step ? <CheckCircle2 className="h-3.5 w-3.5" /> : <s.icon className="h-3.5 w-3.5" />}
                {s.label}
              </button>
              {i < steps.length - 1 && <div className={`w-8 h-0.5 ${i < step ? "bg-success" : "bg-border"}`} />}
            </div>
          ))}
        </div>

        <Separator />

        {/* Step 0: Asset Info */}
        {step === 0 && (
          <div className="grid gap-4 py-3">
            {/* Inventory Link Toggle */}
            <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
              <div className="flex items-center gap-2">
                <Boxes className="h-4 w-4 text-primary" />
                <div>
                  <p className="text-sm font-medium">ربط بالمخزون</p>
                  <p className="text-[10px] text-muted-foreground">اختر صنف من المخزون لخصم الكمية تلقائياً</p>
                </div>
              </div>
              <Switch checked={linkInventory} onCheckedChange={setLinkInventory} />
            </div>

            {linkInventory && inventoryItems.length > 0 && (
              <div>
                <Label>اختر صنف من المخزون</Label>
                <Select value={form.inventoryItemId || ""} onValueChange={handleInventorySelect}>
                  <SelectTrigger><SelectValue placeholder="اختر صنف..." /></SelectTrigger>
                  <SelectContent>
                    {inventoryItems.map(i => (
                      <SelectItem key={i.id} value={i.id}>
                        <span className="flex items-center gap-2">
                          {i.name} <Badge variant="outline" className="text-[9px]">الرصيد: {i.current_stock}</Badge>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="flex items-center gap-1">اسم الأصل <span className="text-destructive">*</span></Label>
                <Input value={form.assetName || ""} onChange={e => upd("assetName", e.target.value)} 
                  className={validationErrors.assetName ? "border-destructive" : ""} placeholder="مثال: لابتوب Dell Latitude" />
                {validationErrors.assetName && <p className="text-[10px] text-destructive mt-0.5">{validationErrors.assetName}</p>}
              </div>
              <div>
                <Label className="flex items-center gap-1">نوع العهدة <span className="text-destructive">*</span></Label>
                <Select value={form.assetType} onValueChange={v => upd("assetType", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{custodyTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>الرقم التسلسلي</Label>
                <Input value={form.serialNumber || ""} onChange={e => upd("serialNumber", e.target.value)} placeholder="S/N" className="font-mono" />
              </div>
              <div>
                <Label>حالة الأصل عند التسليم</Label>
                <Select value={form.condition} onValueChange={v => upd("condition", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>الموقع / المبنى</Label>
              <Select value={form.location || ""} onValueChange={v => upd("location", v)}>
                <SelectTrigger><SelectValue placeholder="اختر الموقع..." /></SelectTrigger>
                <SelectContent>{locations.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            {/* Auto-policy info */}
            {matchedDef && (
              <div className="p-3 rounded-lg border border-primary/20 bg-primary/5 space-y-1">
                <p className="text-xs font-semibold text-primary flex items-center gap-1"><Shield className="h-3.5 w-3.5" /> سياسة العهدة المطبقة</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                  <span className="text-muted-foreground">سياسة الإرجاع:</span><span>{matchedDef.description}</span>
                  <span className="text-muted-foreground">المدة القصوى:</span><span>{matchedDef.max_duration_days}</span>
                  <span className="text-muted-foreground">يتطلب اعتماد:</span><span>{matchedDef.requires_approval ? "نعم" : "لا"}</span>
                  <span className="text-muted-foreground">فحص مطلوب:</span><span>{matchedDef.is_returnable ? "نعم" : "لا"}</span>
                  {matchedDef.notes && <><span className="text-muted-foreground">دورة الصيانة:</span><span>{matchedDef.notes}</span></>}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Step 1: Employee Info */}
        {step === 1 && (
          <div className="grid gap-4 py-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="flex items-center gap-1">اسم الموظف <span className="text-destructive">*</span></Label>
                <Input value={form.employeeName || ""} onChange={e => upd("employeeName", e.target.value)}
                  className={validationErrors.employeeName ? "border-destructive" : ""} placeholder="الاسم الكامل" />
                {validationErrors.employeeName && <p className="text-[10px] text-destructive mt-0.5">{validationErrors.employeeName}</p>}
              </div>
              <div>
                <Label>رقم الموظف</Label>
                <Input value={form.employeeId || ""} onChange={e => upd("employeeId", e.target.value)} placeholder="EMP-XXX" className="font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="flex items-center gap-1">القسم <span className="text-destructive">*</span></Label>
                <Select value={form.department || ""} onValueChange={v => upd("department", v)}>
                  <SelectTrigger className={validationErrors.department ? "border-destructive" : ""}><SelectValue placeholder="اختر القسم..." /></SelectTrigger>
                  <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                </Select>
                {validationErrors.department && <p className="text-[10px] text-destructive mt-0.5">{validationErrors.department}</p>}
              </div>
              <div>
                <Label>المسلِّم</Label>
                <Input value={form.handedBy || ""} onChange={e => upd("handedBy", e.target.value)} placeholder="اسم المسلِّم" />
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> تاريخ التسليم</Label>
                <Input type="date" value={form.handoverDate ? new Date(form.handoverDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]}
                  onChange={e => upd("handoverDate", new Date(e.target.value).toISOString())} />
              </div>
              <div>
                <Label className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> موعد الإرجاع المتوقع</Label>
                <Input type="date" value={form.expectedReturn ? new Date(form.expectedReturn).toISOString().split("T")[0] : ""}
                  onChange={e => upd("expectedReturn", e.target.value ? new Date(e.target.value).toISOString() : "")} />
              </div>
            </div>

            <div>
              <Label>ملاحظات</Label>
              <Textarea value={form.notes || ""} onChange={e => upd("notes", e.target.value)} placeholder="أي ملاحظات إضافية..." rows={3} />
            </div>
          </div>
        )}

        {/* Step 2: Approval & Confirmation */}
        {step === 2 && (
          <div className="grid gap-4 py-3">
            <div className="p-3 rounded-lg border bg-muted/30 space-y-2">
              <p className="text-sm font-semibold">ملخص العهدة</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5"><Package className="h-3 w-3 text-muted-foreground" /><span className="text-muted-foreground">الأصل:</span><span className="font-medium">{form.assetName || "—"}</span></div>
                <div className="flex items-center gap-1.5"><Package className="h-3 w-3 text-muted-foreground" /><span className="text-muted-foreground">النوع:</span><span className="font-medium">{form.assetType}</span></div>
                <div className="flex items-center gap-1.5"><User className="h-3 w-3 text-muted-foreground" /><span className="text-muted-foreground">الموظف:</span><span className="font-medium">{form.employeeName || "—"}</span></div>
                <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-muted-foreground" /><span className="text-muted-foreground">القسم:</span><span className="font-medium">{form.department || "—"}</span></div>
                {form.serialNumber && <div className="flex items-center gap-1.5"><Shield className="h-3 w-3 text-muted-foreground" /><span className="text-muted-foreground">S/N:</span><span className="font-mono font-medium">{form.serialNumber}</span></div>}
                {form.location && <div className="flex items-center gap-1.5"><MapPin className="h-3 w-3 text-muted-foreground" /><span className="text-muted-foreground">الموقع:</span><span className="font-medium">{form.location}</span></div>}
              </div>
            </div>

            <Separator />

            <div>
              <Label>المعتمِد</Label>
              <Select value={form.approvedBy || ""} onValueChange={v => upd("approvedBy", v)}>
                <SelectTrigger><SelectValue placeholder="اختر المعتمد..." /></SelectTrigger>
                <SelectContent>{approvers.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
              </Select>
              {matchedDef?.requires_approval && !form.approvedBy && (
                <p className="text-[10px] text-warning flex items-center gap-1 mt-1"><AlertTriangle className="h-3 w-3" /> هذا النوع يتطلب اعتماد مدير</p>
              )}
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border">
              <div>
                <p className="text-sm font-medium">إقرار استلام الموظف</p>
                <p className="text-[10px] text-muted-foreground">يقر الموظف باستلامه العهدة والالتزام بسياسة الإرجاع</p>
              </div>
              <Switch checked={form.acknowledgment} onCheckedChange={v => upd("acknowledgment", v)} />
            </div>

            {/* Workflow Preview */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground">مسار الاعتماد</p>
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { label: "إعداد", done: true },
                  { label: "مراجعة", done: !!form.assetName && !!form.employeeName },
                  { label: "اعتماد", done: !!form.approvedBy },
                  { label: "تسليم", done: !!form.handedBy },
                  { label: "إقرار", done: form.acknowledgment },
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium ${
                      s.done ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"
                    }`}>
                      {s.done ? "✓" : ""} {s.label}
                    </span>
                    {i < 4 && <span className={`text-xs ${s.done ? "text-success" : "text-muted-foreground"}`}>→</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="flex items-center justify-between gap-2">
          <div className="flex gap-2">
            {step > 0 && <Button variant="outline" onClick={prevStep}>السابق</Button>}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
            {step < 2 ? (
              <Button onClick={nextStep}>التالي</Button>
            ) : (
              <Button onClick={handleSave} disabled={!canSave} className="gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                {editItem ? "حفظ التعديلات" : "تسليم العهدة"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
