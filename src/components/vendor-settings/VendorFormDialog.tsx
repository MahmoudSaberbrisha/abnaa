import { useState, useEffect } from "react"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Building, User, CreditCard, FileText, Paperclip, Upload, X } from "lucide-react"
import { VendorDocument, VendorFormData, emptyVendorForm, vendorTypes, paymentTermsOptions, cities, documentCategories, DocumentCategory, qualificationStatuses } from "./types"

interface VendorFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: VendorFormData) => void
  initialData?: VendorFormData
  mode: "add" | "edit"
}

export function VendorFormDialog({ open, onOpenChange, onSubmit, initialData, mode }: VendorFormDialogProps) {
  const [form, setForm] = useState<VendorFormData>(emptyVendorForm)
  const [errors, setErrors] = useState<Partial<Record<keyof VendorFormData, string>>>({})
  const [pendingFiles, setPendingFiles] = useState<Array<{ file: File; category: DocumentCategory | "" }>>([])
  const [docErrors, setDocErrors] = useState("")

  useEffect(() => {
    if (open) {
      setForm(initialData || emptyVendorForm)
      setErrors({})
      setPendingFiles([])
      setDocErrors("")
    }
  }, [open, initialData])

  const update = (field: keyof VendorFormData, value: string | VendorDocument[]) => {
    setForm(prev => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: undefined }))
  }

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return
    const allowedExtensions = /\.(pdf|doc|docx|xls|xlsx|jpg|jpeg|png)$/i
    const newPending: Array<{ file: File; category: DocumentCategory | "" }> = []
    Array.from(files).forEach((file) => {
      if (!allowedExtensions.test(file.name)) return
      if (file.size > 10 * 1024 * 1024) return
      newPending.push({ file, category: "" })
    })
    if (newPending.length > 0) {
      setPendingFiles(prev => [...prev, ...newPending])
      setDocErrors("")
    }
  }

  const setPendingCategory = (index: number, category: DocumentCategory) => {
    setPendingFiles(prev => prev.map((p, i) => i === index ? { ...p, category } : p))
  }

  const removePending = (index: number) => {
    setPendingFiles(prev => prev.filter((_, i) => i !== index))
  }

  const addPendingToDocuments = () => {
    const uncategorized = pendingFiles.some(p => !p.category)
    if (uncategorized) {
      setDocErrors("يجب تحديد تصنيف لكل مرفق قبل الإضافة")
      return
    }
    const added: VendorDocument[] = pendingFiles.map(p => ({
      id: `DOC-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: p.file.name,
      sizeKb: Math.round(p.file.size / 1024),
      type: p.file.type || "application/octet-stream",
      uploadedAt: new Date().toISOString().split("T")[0],
      category: p.category as DocumentCategory,
    }))
    update("documents", [...(form.documents || []), ...added])
    setPendingFiles([])
    setDocErrors("")
  }

  const removeDocument = (id: string) => {
    update("documents", (form.documents || []).filter(doc => doc.id !== id))
  }

  const validate = (): boolean => {
    const e: Partial<Record<keyof VendorFormData, string>> = {}
    if (!form.name.trim()) e.name = "اسم المورد مطلوب"
    if (!form.type) e.type = "نوع المورد مطلوب"
    if (!form.phone.trim()) e.phone = "رقم الهاتف مطلوب"
    else if (!/^0[0-9]{9,}$/.test(form.phone.replace(/\s/g, ""))) e.phone = "رقم هاتف غير صحيح"
    if (!form.email.trim()) e.email = "البريد الإلكتروني مطلوب"
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "بريد إلكتروني غير صحيح"
    if (!form.taxNumber.trim()) e.taxNumber = "الرقم الضريبي مطلوب"
    else if (form.taxNumber.length !== 15) e.taxNumber = "الرقم الضريبي يجب أن يكون 15 رقم"
    if (!form.crNumber.trim()) e.crNumber = "رقم السجل التجاري مطلوب"
    if (!form.contactPerson.trim()) e.contactPerson = "اسم المسؤول مطلوب"
    if (form.iban && !/^SA[0-9]{22}$/.test(form.iban.replace(/\s/g, ""))) e.iban = "رقم IBAN غير صحيح"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (pendingFiles.length > 0) {
      setDocErrors("يوجد مرفقات لم يتم إضافتها بعد، حدد تصنيفها وأضفها أولاً")
      return
    }
    if (validate()) {
      onSubmit(form)
    }
  }

  const Field = ({ label, field, required, dir, type = "text", placeholder }: {
    label: string; field: keyof VendorFormData; required?: boolean; dir?: string; type?: string; placeholder?: string
  }) => (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <Input
        type={type}
        value={(form[field] as string) || ""}
        onChange={e => update(field, e.target.value)}
        dir={dir}
        placeholder={placeholder}
        className={errors[field] ? "border-destructive" : ""}
      />
      {errors[field] && <p className="text-[10px] text-destructive">{errors[field]}</p>}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto" dir="rtl" style={{ direction: "rtl" }}>
        <DialogHeader>
          <DialogTitle className="text-lg text-right">
            {mode === "add" ? "إضافة مورد جديد" : "تعديل بيانات المورد"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground text-right">
            {mode === "add" ? "أدخل بيانات المورد الجديد بالكامل" : "قم بتحديث بيانات المورد"}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="basic" className="mt-2" dir="rtl">
          <TabsList className="grid w-full grid-cols-5 h-auto [direction:rtl]">
            <TabsTrigger value="basic" className="gap-1.5 text-xs py-2">البيانات الأساسية <Building className="h-3.5 w-3.5" /></TabsTrigger>
            <TabsTrigger value="contact" className="gap-1.5 text-xs py-2">جهة الاتصال <User className="h-3.5 w-3.5" /></TabsTrigger>
            <TabsTrigger value="financial" className="gap-1.5 text-xs py-2">البيانات المالية <CreditCard className="h-3.5 w-3.5" /></TabsTrigger>
            <TabsTrigger value="contract" className="gap-1.5 text-xs py-2">العقد والملاحظات <FileText className="h-3.5 w-3.5" /></TabsTrigger>
            <TabsTrigger value="documents" className="gap-1.5 text-xs py-2">المستندات والمرفقات <Paperclip className="h-3.5 w-3.5" /></TabsTrigger>
          </TabsList>

          {/* Basic tab */}
          <TabsContent value="basic" className="space-y-4 mt-4" dir="rtl">
            <div className="grid grid-cols-3 gap-4">
              <Field label="اسم المورد" field="name" required placeholder="اسم الشركة أو المؤسسة" />
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">نوع المورد <span className="text-destructive">*</span></Label>
                <Select value={form.type} onValueChange={v => update("type", v)}>
                  <SelectTrigger className={errors.type ? "border-destructive" : ""}>
                    <SelectValue placeholder="اختر النوع" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendorTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.type && <p className="text-[10px] text-destructive">{errors.type}</p>}
              </div>
              <Field label="التخصص" field="specialization" placeholder="مجال التخصص الرئيسي" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="رقم الهاتف" field="phone" required dir="ltr" placeholder="0112345678" />
              <Field label="البريد الإلكتروني" field="email" required dir="ltr" type="email" placeholder="info@company.sa" />
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">المدينة</Label>
                <Select value={form.city} onValueChange={v => update("city", v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر المدينة" />
                  </SelectTrigger>
                  <SelectContent>
                    {cities.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-2">
                <Field label="العنوان" field="address" placeholder="العنوان التفصيلي" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">الحالة</Label>
                <Select value={form.status} onValueChange={v => update("status", v as VendorFormData["status"])}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="نشط">نشط</SelectItem>
                    <SelectItem value="معلق">معلق</SelectItem>
                    <SelectItem value="غير نشط">غير نشط</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">حالة التأهيل</Label>
                <Select value={form.qualificationStatus || "جديد"} onValueChange={v => update("qualificationStatus", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {qualificationStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>

          {/* Contact tab */}
          <TabsContent value="contact" className="space-y-4 mt-4" dir="rtl">
            <div className="grid grid-cols-3 gap-4">
              <Field label="اسم المسؤول" field="contactPerson" required placeholder="اسم مسؤول التواصل" />
              <Field label="هاتف المسؤول" field="contactPhone" dir="ltr" placeholder="0551234567" />
              <Field label="رقم السجل التجاري" field="crNumber" required dir="ltr" placeholder="1010123456" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="الرقم الضريبي" field="taxNumber" required dir="ltr" placeholder="300012345600003" />
            </div>
          </TabsContent>

          {/* Financial tab */}
          <TabsContent value="financial" className="space-y-4 mt-4" dir="rtl">
            <div className="grid grid-cols-3 gap-4">
              <Field label="اسم البنك" field="bankName" placeholder="اسم البنك" />
              <div className="col-span-2">
                <Field label="رقم IBAN" field="iban" dir="ltr" placeholder="SA0380000000608010167519" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">شروط الدفع</Label>
                <Select value={form.paymentTerms} onValueChange={v => update("paymentTerms", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentTermsOptions.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>

          {/* Contract tab */}
          <TabsContent value="contract" className="space-y-4 mt-4" dir="rtl">
            <div className="grid grid-cols-3 gap-4">
              <Field label="بداية العقد" field="contractStart" type="date" />
              <Field label="نهاية العقد" field="contractEnd" type="date" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">ملاحظات</Label>
              <Textarea
                value={form.notes}
                onChange={e => update("notes", e.target.value)}
                placeholder="ملاحظات إضافية عن المورد..."
                rows={4}
              />
            </div>
          </TabsContent>

          {/* Documents tab */}
          <TabsContent value="documents" className="space-y-4 mt-4" dir="rtl">
            <div className="rounded-xl border border-dashed border-border p-4">
              <Label htmlFor="vendor-documents" className="text-sm font-medium">رفع مرفقات المورد</Label>
              <p className="text-xs text-muted-foreground mt-1">الصيغ المسموحة: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG (الحد الأقصى 10 ميغابايت لكل ملف)</p>
              <div className="grid grid-cols-[1fr_auto] gap-2 mt-3">
                <Input id="vendor-documents" type="file" multiple onChange={(e) => handleFiles(e.target.files)} accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png" />
                <Button type="button" variant="outline" className="gap-1.5">
                  <Upload className="h-4 w-4" /> اختيار ملفات
                </Button>
              </div>
            </div>

            {/* Pending files needing classification */}
            {pendingFiles.length > 0 && (
              <div className="space-y-2 rounded-lg border border-primary/30 bg-primary/5 p-3">
                <p className="text-xs font-medium text-primary">حدد تصنيف كل مرفق قبل الإضافة:</p>
                {docErrors && <p className="text-xs text-destructive font-medium">{docErrors}</p>}
                {pendingFiles.map((p, i) => (
                  <div key={i} className="grid grid-cols-[auto_1fr_180px_auto] items-center gap-3 p-2 rounded-lg border bg-background">
                    <Paperclip className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm truncate text-right">{p.file.name}</p>
                    <Select value={p.category} onValueChange={(v) => setPendingCategory(i, v as DocumentCategory)}>
                      <SelectTrigger className={!p.category ? "border-destructive" : ""}>
                        <SelectValue placeholder="اختر التصنيف *" />
                      </SelectTrigger>
                      <SelectContent>
                        {documentCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <button type="button" className="text-destructive hover:opacity-80" onClick={() => removePending(i)}>
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <Button type="button" size="sm" onClick={addPendingToDocuments} className="mt-2">
                  إضافة المرفقات
                </Button>
              </div>
            )}

            {/* Added documents */}
            <div className="space-y-2">
              {(form.documents || []).length === 0 ? (
                <div className="text-xs text-muted-foreground text-center py-4 border rounded-lg">لا توجد مرفقات بعد</div>
              ) : (
                (form.documents || []).map((doc) => (
                  <div key={doc.id} className="grid grid-cols-[auto_auto_1fr_auto] items-center gap-3 p-2 rounded-lg border">
                    <button type="button" className="text-destructive hover:opacity-80" onClick={() => removeDocument(doc.id)}>
                      <X className="h-4 w-4" />
                    </button>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium whitespace-nowrap">{doc.category}</span>
                    <div className="grid text-right">
                      <p className="text-sm font-medium truncate">{doc.name}</p>
                      <p className="text-xs text-muted-foreground">{doc.uploadedAt} · {doc.sizeKb} كيلوبايت</p>
                    </div>
                    <Paperclip className="h-4 w-4 text-muted-foreground" />
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-4 grid grid-flow-col auto-cols-max justify-start gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSubmit}>
            {mode === "add" ? "إضافة المورد" : "حفظ التعديلات"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
