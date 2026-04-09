import { useState, useMemo } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Plus, Trash2, Save, Send, ClipboardList, User, Tag, FileText,
  Package, DollarSign, AlertTriangle, CheckCircle2, Info, Paperclip
} from "lucide-react"
import AttachmentManager, { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { cn } from "@/lib/utils"
import {
  type Requisition, type RequisitionItem, type RequisitionPriority, type RequisitionCategory,
  formatCurrency
} from "@/utils/procurementHelpers"
import { useInventoryItems } from "@/hooks/useInventoryData"

const DEPARTMENTS = ["الشؤون الإدارية", "تقنية المعلومات", "إدارة المرافق", "الخدمات المساندة", "الموارد البشرية", "المالية"]
const UNITS = ["قطعة", "جهاز", "رزمة", "جالون", "متر", "متر مربع", "كيلوجرام", "لتر", "مجموعة", "كرتون", "رول", "عبوة", "طقم", "خرطوشة", "كيس"]

const ATTACHMENT_CATEGORIES = [
  { value: "مواصفات فنية", label: "مواصفات فنية", icon: "📋" },
  { value: "عرض سعر", label: "عرض سعر", icon: "💰" },
  { value: "كتالوج", label: "كتالوج", icon: "📖" },
  { value: "صورة منتج", label: "صورة منتج", icon: "🖼️" },
  { value: "مستند اعتماد", label: "مستند اعتماد", icon: "✅" },
  { value: "أخرى", label: "أخرى", icon: "📎" },
]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (req: Omit<Requisition, "id">) => void
  editData?: Requisition | null
  nextId: string
}

export function RequisitionFormDialog({ open, onOpenChange, onSubmit, editData, nextId }: Props) {
  const isEdit = !!editData
  const [tab, setTab] = useState("basic")

  // Form state
  const [title, setTitle] = useState(editData?.title || "")
  const [department, setDepartment] = useState(editData?.department || "")
  const [requester, setRequester] = useState(editData?.requester || "")
  const [priority, setPriority] = useState<RequisitionPriority>(editData?.priority || "عادي")
  const [category, setCategory] = useState<RequisitionCategory>(editData?.category || "تشغيلي")
  const [justification, setJustification] = useState(editData?.justification || "")
  const [specifications, setSpecifications] = useState(editData?.specifications || "")
  const [deliveryNotes, setDeliveryNotes] = useState("")
  const [attachments, setAttachments] = useState<AttachmentInfo[]>([])
  const [items, setItems] = useState<RequisitionItem[]>(
    editData?.items?.length ? editData.items : [{ name: "", quantity: 1, unit: "قطعة", estimatedPrice: 0 }]
  )

  // Validation
  const [errors, setErrors] = useState<Record<string, string>>({})

  const totalEstimate = useMemo(() => items.reduce((s, i) => s + i.quantity * i.estimatedPrice, 0), [items])
  const validItems = items.filter(i => i.name.trim() && i.quantity > 0)

  const { items: inventoryItemsData } = useInventoryItems()

  const stockChecks = useMemo(() => items.map(item => {
    const inv = inventoryItemsData.find((i: any) => i.name.includes(item.name) || item.name.includes(i.name))
    return { available: inv ? inv.currentStock >= item.quantity : false, stock: inv?.currentStock || 0, unit: inv?.unit || "" }
  }), [items, inventoryItemsData])

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    if (!title.trim()) errs.title = "عنوان الطلب مطلوب"
    if (title.length > 200) errs.title = "العنوان يجب ألا يتجاوز 200 حرف"
    if (!department) errs.department = "يرجى اختيار القسم"
    if (!requester.trim()) errs.requester = "اسم مقدم الطلب مطلوب"
    if (!justification.trim()) errs.justification = "المبرر مطلوب"
    if (justification.length > 1000) errs.justification = "المبرر يجب ألا يتجاوز 1000 حرف"
    if (validItems.length === 0) errs.items = "يجب إضافة صنف واحد على الأقل"
    items.forEach((item, i) => {
      if (item.name.trim() && item.quantity <= 0) errs[`qty_${i}`] = "الكمية يجب أن تكون أكبر من صفر"
      if (item.name.trim() && item.estimatedPrice < 0) errs[`price_${i}`] = "السعر لا يمكن أن يكون سالباً"
    })
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      // Navigate to the tab with errors
      if (errs.title || errs.department || errs.requester || errs.justification) setTab("basic")
      else if (Object.keys(errs).some(k => k.startsWith("qty_") || k.startsWith("price_") || k === "items")) setTab("items")
    }
    return Object.keys(errs).length === 0
  }

  const handleSave = (asDraft: boolean) => {
    if (!validate()) return
    onSubmit({
      title: title.trim(),
      department,
      requester: requester.trim(),
      priority,
      category,
      status: asDraft ? "مسودة" : "بانتظار المراجعة",
      justification: justification.trim(),
      specifications: specifications.trim(),
      createdAt: editData?.createdAt || new Date().toISOString(),
      approvalStage: asDraft ? "معد" : "مراجع",
      totalEstimate,
      stockAvailable: stockChecks.some(s => s.available),
      items: validItems,
    })
    resetForm()
  }

  const resetForm = () => {
    setTitle(""); setDepartment(""); setRequester(""); setPriority("عادي"); setCategory("تشغيلي")
    setJustification(""); setSpecifications(""); setDeliveryNotes(""); setAttachments([])
    setItems([{ name: "", quantity: 1, unit: "قطعة", estimatedPrice: 0 }])
    setErrors({}); setTab("basic")
  }

  const updateItem = (idx: number, field: keyof RequisitionItem, value: string | number) => {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item))
  }

  const addItem = () => setItems(prev => [...prev, { name: "", quantity: 1, unit: "قطعة", estimatedPrice: 0 }])
  const removeItem = (idx: number) => setItems(prev => prev.filter((_, i) => i !== idx))

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) resetForm(); onOpenChange(v) }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        {/* Gradient Header */}
        <div className="bg-gradient-to-l from-primary/10 via-primary/5 to-transparent border-b px-6 py-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-lg">
              <div className="w-10 h-10 rounded-xl bg-primary grid place-items-center">
                <ClipboardList className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <span>{isEdit ? `تعديل الطلب ${editData.id}` : "إنشاء طلب احتياج جديد"}</span>
                {!isEdit && <p className="text-xs text-muted-foreground font-normal mt-0.5">رقم الطلب المتوقع: <span className="font-mono text-primary">{nextId}</span></p>}
              </div>
            </DialogTitle>
          </DialogHeader>
        </div>

        <div className="px-6 py-4">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="w-full grid grid-cols-4">
              <TabsTrigger value="basic" className="flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5" />البيانات الأساسية
              </TabsTrigger>
              <TabsTrigger value="items" className="flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5" />الأصناف المطلوبة
                {validItems.length > 0 && <Badge variant="secondary" className="text-[10px] h-4 px-1">{validItems.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="attachments" className="flex items-center gap-1.5">
                <Paperclip className="h-3.5 w-3.5" />المرفقات
                {attachments.length > 0 && <Badge variant="secondary" className="text-[10px] h-4 px-1">{attachments.length}</Badge>}
              </TabsTrigger>
              <TabsTrigger value="review" className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />مراجعة وإرسال
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Basic Info */}
            <TabsContent value="basic" className="mt-4 space-y-5">
              {/* Section: Request Info */}
              <div>
                <div className="form-section-header primary">
                  <ClipboardList className="section-icon" />
                  <span>بيانات الطلب</span>
                </div>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">عنوان الطلب <span className="text-destructive">*</span></Label>
                    <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="مثال: طلب مستلزمات مكتبية - الربع الثاني" className={errors.title ? "border-destructive" : ""} />
                    {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">القسم <span className="text-destructive">*</span></Label>
                      <Select value={department} onValueChange={setDepartment}>
                        <SelectTrigger className={errors.department ? "border-destructive" : ""}><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                        <SelectContent>
                          {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      {errors.department && <p className="text-xs text-destructive">{errors.department}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold">مقدم الطلب <span className="text-destructive">*</span></Label>
                      <div className="relative">
                        <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input value={requester} onChange={e => setRequester(e.target.value)} placeholder="الاسم الكامل" className={cn("pr-9", errors.requester && "border-destructive")} />
                      </div>
                      {errors.requester && <p className="text-xs text-destructive">{errors.requester}</p>}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section: Classification */}
              <div>
                <div className="form-section-header secondary">
                  <Tag className="section-icon" />
                  <span>التصنيف والأولوية</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">الأولوية</Label>
                    <Select value={priority} onValueChange={v => setPriority(v as RequisitionPriority)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="عاجل"><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-destructive" />عاجل</span></SelectItem>
                        <SelectItem value="عادي"><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-info" />عادي</span></SelectItem>
                        <SelectItem value="منخفض"><span className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-muted-foreground" />منخفض</span></SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">فئة الطلب</Label>
                    <Select value={category} onValueChange={v => setCategory(v as RequisitionCategory)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="تشغيلي">تشغيلي (OPEX)</SelectItem>
                        <SelectItem value="أصل رأسمالي">أصل رأسمالي (CAPEX)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Section: Justification */}
              <div>
                <div className="form-section-header accent">
                  <FileText className="section-icon" />
                  <span>المبرر والمواصفات</span>
                </div>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">مبرر الطلب <span className="text-destructive">*</span></Label>
                    <Textarea value={justification} onChange={e => setJustification(e.target.value)} placeholder="اشرح سبب الحاجة لهذا الطلب..." rows={3} className={errors.justification ? "border-destructive" : ""} />
                    <div className="flex justify-between">
                      {errors.justification && <p className="text-xs text-destructive">{errors.justification}</p>}
                      <p className="text-xs text-muted-foreground mr-auto">{justification.length}/1000</p>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">المواصفات الفنية <span className="text-muted-foreground">(اختياري)</span></Label>
                    <Textarea value={specifications} onChange={e => setSpecifications(e.target.value)} placeholder="أدخل المواصفات الفنية المطلوبة إن وجدت..." rows={2} />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">ملاحظات التسليم <span className="text-muted-foreground">(اختياري)</span></Label>
                    <Input value={deliveryNotes} onChange={e => setDeliveryNotes(e.target.value)} placeholder="مثال: التسليم في المستودع الرئيسي" />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="button" onClick={() => setTab("items")}>التالي: الأصناف المطلوبة →</Button>
              </div>
            </TabsContent>

            {/* Tab 2: Items */}
            <TabsContent value="items" className="mt-4 space-y-4">
              <div className="form-section-header info">
                <Package className="section-icon" />
                <span>الأصناف المطلوبة</span>
              </div>

              {errors.items && (
                <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 p-2 rounded-lg">
                  <AlertTriangle className="h-4 w-4" />{errors.items}
                </div>
              )}

              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div key={idx} className="border rounded-xl p-4 bg-card space-y-3 relative group">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-xs">صنف {idx + 1}</Badge>
                      <div className="flex items-center gap-2">
                        {stockChecks[idx]?.available && (
                          <Badge className="bg-success/15 text-success text-[10px]">
                            <CheckCircle2 className="h-3 w-3 ml-1" />متوفر بالمخزون ({stockChecks[idx].stock} {stockChecks[idx].unit})
                          </Badge>
                        )}
                        {items.length > 1 && (
                          <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:bg-destructive/10" onClick={() => removeItem(idx)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-12 gap-3">
                      <div className="col-span-5 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">اسم الصنف *</Label>
                        <Input value={item.name} onChange={e => updateItem(idx, "name", e.target.value)} placeholder="اسم الصنف" />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">الكمية *</Label>
                        <Input type="number" min={1} value={item.quantity} onChange={e => updateItem(idx, "quantity", Number(e.target.value))} className={errors[`qty_${idx}`] ? "border-destructive" : ""} />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">الوحدة</Label>
                        <Select value={item.unit} onValueChange={v => updateItem(idx, "unit", v)}>
                          <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-3 space-y-1">
                        <Label className="text-[10px] text-muted-foreground">السعر التقديري</Label>
                        <Input type="number" min={0} value={item.estimatedPrice} onChange={e => updateItem(idx, "estimatedPrice", Number(e.target.value))} className={errors[`price_${idx}`] ? "border-destructive" : ""} />
                      </div>
                    </div>
                    {item.name && item.quantity > 0 && item.estimatedPrice > 0 && (
                      <div className="text-left text-xs text-muted-foreground">
                        الإجمالي: <span className="font-bold text-foreground">{formatCurrency(item.quantity * item.estimatedPrice)}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <Button type="button" variant="outline" className="w-full border-dashed" onClick={addItem}>
                <Plus className="h-4 w-4 ml-1" />إضافة صنف جديد
              </Button>

              {/* Summary */}
              <div className="rounded-xl border-2 border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-primary" />
                    <span className="font-bold text-sm">إجمالي القيمة التقديرية</span>
                  </div>
                  <span className="text-2xl font-black text-primary">{formatCurrency(totalEstimate)}</span>
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  <span>{validItems.length} صنف</span>
                  <span>•</span>
                  <span>{validItems.reduce((s, i) => s + i.quantity, 0)} وحدة إجمالية</span>
                  {category === "أصل رأسمالي" && totalEstimate > 50000 && (
                    <>
                      <span>•</span>
                      <span className="text-warning flex items-center gap-1"><Info className="h-3 w-3" />يتطلب موافقة الإدارة العليا</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex justify-between">
                <Button type="button" variant="outline" onClick={() => setTab("basic")}>→ السابق</Button>
                <Button type="button" onClick={() => setTab("attachments")}>التالي: المرفقات →</Button>
              </div>
            </TabsContent>

            {/* Tab 3: Attachments */}
            <TabsContent value="attachments" className="mt-4 space-y-4">
              <div className="form-section-header accent">
                <Paperclip className="section-icon" />
                <span>المرفقات والمستندات الداعمة</span>
              </div>

              <div className="rounded-xl border p-4 bg-muted/10 space-y-2">
                <p className="text-xs text-muted-foreground">
                  يمكنك إرفاق المواصفات الفنية، عروض الأسعار، الكتالوجات، أو أي مستندات داعمة للطلب. حدد نوع كل مرفق بعد الرفع.
                </p>
              </div>

              <AttachmentManager
                recordId={editData?.id || nextId}
                attachments={attachments}
                onAttachmentsChange={setAttachments}
              />

              {/* Attachment Category Selector */}
              {attachments.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold flex items-center gap-2"><Tag className="h-3.5 w-3.5 text-primary" />تصنيف المرفقات</h4>
                  {attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-3 bg-muted/30 rounded-lg p-2.5">
                      <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-xs font-medium truncate flex-1 min-w-0">{att.name}</span>
                      <Select
                        value={(att as any).category || ""}
                        onValueChange={v => {
                          const updated = attachments.map((a, idx) => idx === i ? { ...a, category: v } : a)
                          setAttachments(updated as AttachmentInfo[])
                        }}
                      >
                        <SelectTrigger className="w-[160px] h-8 text-xs">
                          <SelectValue placeholder="نوع المرفق" />
                        </SelectTrigger>
                        <SelectContent>
                          {ATTACHMENT_CATEGORIES.map(c => (
                            <SelectItem key={c.value} value={c.value}>
                              <span className="flex items-center gap-1.5">{c.icon}{c.label}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between">
                <Button type="button" variant="outline" onClick={() => setTab("items")}>→ السابق</Button>
                <Button type="button" onClick={() => setTab("review")}>التالي: مراجعة وإرسال →</Button>
              </div>
            </TabsContent>

            {/* Tab 3: Review */}
            <TabsContent value="review" className="mt-4 space-y-4">
              <div className="form-section-header primary">
                <CheckCircle2 className="section-icon" />
                <span>مراجعة الطلب قبل الإرسال</span>
              </div>

              <div className="space-y-3">
                {/* Summary Card */}
                <div className="rounded-xl border p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div><span className="text-muted-foreground">العنوان:</span> <span className="font-medium">{title || "—"}</span></div>
                    <div><span className="text-muted-foreground">القسم:</span> <span className="font-medium">{department || "—"}</span></div>
                    <div><span className="text-muted-foreground">مقدم الطلب:</span> <span className="font-medium">{requester || "—"}</span></div>
                    <div><span className="text-muted-foreground">الأولوية:</span> <Badge variant="outline" className={priority === "عاجل" ? "border-destructive text-destructive" : ""}>{priority}</Badge></div>
                    <div><span className="text-muted-foreground">الفئة:</span> <Badge variant="outline" className={category === "أصل رأسمالي" ? "border-primary text-primary" : ""}>{category}</Badge></div>
                    <div><span className="text-muted-foreground">عدد الأصناف:</span> <span className="font-bold">{validItems.length}</span></div>
                  </div>
                  <div className="border-t pt-3">
                    <span className="text-muted-foreground text-sm">المبرر:</span>
                    <p className="text-sm mt-1">{justification || "—"}</p>
                  </div>
                  {specifications && (
                    <div className="border-t pt-3">
                      <span className="text-muted-foreground text-sm">المواصفات:</span>
                      <p className="text-sm mt-1 bg-muted/50 p-2 rounded">{specifications}</p>
                    </div>
                  )}
                </div>

                {/* Items Summary Table */}
                <div className="rounded-xl border overflow-hidden">
                  <table className="w-full text-sm" dir="rtl">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="text-right p-2.5 font-medium text-xs">#</th>
                        <th className="text-right p-2.5 font-medium text-xs">الصنف</th>
                        <th className="text-right p-2.5 font-medium text-xs">الكمية</th>
                        <th className="text-right p-2.5 font-medium text-xs">الوحدة</th>
                        <th className="text-right p-2.5 font-medium text-xs">السعر</th>
                        <th className="text-right p-2.5 font-medium text-xs">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody>
                      {validItems.map((item, i) => (
                        <tr key={i} className="border-t">
                          <td className="p-2.5 text-muted-foreground">{i + 1}</td>
                          <td className="p-2.5 font-medium">{item.name}</td>
                          <td className="p-2.5">{item.quantity}</td>
                          <td className="p-2.5">{item.unit}</td>
                          <td className="p-2.5">{formatCurrency(item.estimatedPrice)}</td>
                          <td className="p-2.5 font-bold">{formatCurrency(item.quantity * item.estimatedPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-primary/5 border-t-2 border-primary/20">
                      <tr>
                        <td colSpan={5} className="p-2.5 font-bold text-left">الإجمالي</td>
                        <td className="p-2.5 font-black text-primary text-lg">{formatCurrency(totalEstimate)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Stock Warnings */}
                {stockChecks.some(s => s.available) && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/30 text-sm">
                    <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-warning">تنبيه: بعض الأصناف متوفرة بالمخزون</p>
                      <p className="text-muted-foreground text-xs mt-0.5">يرجى التأكد من عدم وجود المواد المطلوبة في المستودعات قبل الإرسال</p>
                    </div>
                  </div>
                )}

                {category === "أصل رأسمالي" && (
                  <div className="flex items-start gap-2 p-3 rounded-lg bg-info/10 border border-info/30 text-sm">
                    <Info className="h-4 w-4 text-info mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold text-info">طلب أصول رأسمالية (CAPEX)</p>
                      <p className="text-muted-foreground text-xs mt-0.5">سيخضع هذا الطلب لمسار اعتماد أصول رأسمالية يتطلب موافقات إضافية</p>
                    </div>
                  </div>
                )}
                {attachments.length > 0 && (
                  <div className="rounded-xl border p-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <Paperclip className="h-4 w-4 text-primary" />
                      المرفقات ({attachments.length} ملف)
                    </div>
                    <div className="space-y-1.5">
                      {attachments.map((att, i) => {
                        const cat = ATTACHMENT_CATEGORIES.find(c => c.value === (att as any).category)
                        return (
                          <div key={i} className="flex items-center gap-2 text-xs">
                            <FileText className="h-3 w-3 text-muted-foreground" />
                            <span className="font-medium">{att.name}</span>
                            {cat && <Badge variant="outline" className="text-[10px]">{cat.icon} {cat.label}</Badge>}
                            {!(att as any).category && <span className="text-muted-foreground">(بدون تصنيف)</span>}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between">
                <Button type="button" variant="outline" onClick={() => setTab("attachments")}>→ السابق</Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer Actions */}
        <DialogFooter className="border-t px-6 py-4 bg-muted/30">
          <div className="flex w-full gap-2 justify-between">
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>إلغاء</Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => handleSave(true)}>
                <Save className="h-4 w-4 ml-1" />حفظ كمسودة
              </Button>
              <Button type="button" onClick={() => handleSave(false)} className="bg-primary">
                <Send className="h-4 w-4 ml-1" />حفظ وإرسال للمراجعة
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
