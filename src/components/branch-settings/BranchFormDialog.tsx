import { useState, useEffect, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/sonner"
import { Upload, X, FileText, Paperclip, CalendarDays } from "lucide-react"
import { LocationPicker } from "@/components/facilities/LocationPicker"
import { BranchFormData, BranchDocument, BranchDocCategory, emptyBranchForm, branchTypes, cities, branchDocCategories } from "./types"
import { FacilityLocation } from "@/utils/facilitiesHelpers"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: BranchFormData) => void
  initialData?: BranchFormData
  mode: "add" | "edit"
}

export function BranchFormDialog({ open, onOpenChange, onSubmit, initialData, mode }: Props) {
  const [form, setForm] = useState<BranchFormData>(emptyBranchForm)
  const [activeTab, setActiveTab] = useState("basic")
  const [pendingFiles, setPendingFiles] = useState<{ file: File; category: BranchDocCategory | ""; expiryDate: string }[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setForm(initialData || emptyBranchForm)
      setActiveTab("basic")
      setPendingFiles([])
    }
  }, [open, initialData])

  const update = (field: keyof BranchFormData, value: any) =>
    setForm(prev => ({ ...prev, [field]: value }))

  const handleLocationChange = (loc: FacilityLocation) => {
    setForm(prev => ({
      ...prev,
      facilityLocation: loc,
      latitude: loc.lat?.toString() || "",
      longitude: loc.lng?.toString() || "",
      city: loc.city || prev.city,
      postalCode: loc.postalCode || prev.postalCode,
      address: [loc.neighborhood, loc.street].filter(Boolean).join(" - ") || prev.address,
    }))
  }

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const maxSize = 10 * 1024 * 1024
    const valid = files.filter(f => {
      if (f.size > maxSize) { toast.error(`${f.name} أكبر من 10MB`); return false }
      return true
    })
    setPendingFiles(prev => [...prev, ...valid.map(f => ({ file: f, category: "" as BranchDocCategory | "", expiryDate: "" }))])
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const confirmPendingFile = (idx: number) => {
    const p = pendingFiles[idx]
    if (!p.category) { toast.error("يجب اختيار تصنيف المستند"); return }
    const doc: BranchDocument = {
      id: crypto.randomUUID(),
      name: p.file.name,
      size: p.file.size,
      type: p.file.type,
      category: p.category as BranchDocCategory,
      expiryDate: p.expiryDate || undefined,
      addedAt: new Date().toISOString(),
      file: p.file,
    }
    setForm(prev => ({ ...prev, documents: [...prev.documents, doc] }))
    setPendingFiles(prev => prev.filter((_, i) => i !== idx))
  }

  const removeDocument = (id: string) => {
    setForm(prev => ({ ...prev, documents: prev.documents.filter(d => d.id !== id) }))
  }

  const handleSubmit = () => {
    if (!form.name.trim()) { toast.error("اسم الفرع مطلوب"); setActiveTab("basic"); return }
    if (!form.code.trim()) { toast.error("رمز الفرع مطلوب"); setActiveTab("basic"); return }
    if (!form.city && !form.facilityLocation?.city) { toast.error("المدينة مطلوبة"); setActiveTab("basic"); return }
    if (!form.address.trim() && !form.facilityLocation?.neighborhood) { toast.error("العنوان مطلوب"); setActiveTab("location"); return }
    if (!form.phone.trim()) { toast.error("رقم الهاتف مطلوب"); setActiveTab("contact"); return }
    if (pendingFiles.length > 0) { toast.error("يوجد مرفقات لم يتم تأكيد تصنيفها"); setActiveTab("documents"); return }
    onSubmit(form)
  }

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B"
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB"
    return (bytes / (1024 * 1024)).toFixed(1) + " MB"
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto" dir="rtl" style={{ direction: "rtl" }}>
        <DialogHeader>
          <DialogTitle>{mode === "add" ? "إضافة فرع جديد" : "تعديل بيانات الفرع"}</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="basic">البيانات الأساسية</TabsTrigger>
            <TabsTrigger value="contact">الاتصال</TabsTrigger>
            <TabsTrigger value="location">الموقع والخريطة</TabsTrigger>
            <TabsTrigger value="documents" className="flex items-center gap-1">
              <Paperclip className="h-3.5 w-3.5" />
              المستندات
              {(form.documents.length + pendingFiles.length) > 0 && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{form.documents.length + pendingFiles.length}</Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Basic */}
          <TabsContent value="basic" className="space-y-4 mt-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>اسم الفرع *</Label>
                <Input value={form.name} onChange={e => update("name", e.target.value)} placeholder="مثال: فرع جدة" />
              </div>
              <div className="space-y-2">
                <Label>رمز الفرع *</Label>
                <Input value={form.code} onChange={e => update("code", e.target.value.toUpperCase())} placeholder="مثال: JED" maxLength={5} />
              </div>
              <div className="space-y-2">
                <Label>نوع الفرع</Label>
                <Select value={form.type} onValueChange={v => update("type", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {branchTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>الحالة</Label>
                <Select value={form.status} onValueChange={v => update("status", v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="نشط">نشط</SelectItem>
                    <SelectItem value="غير نشط">غير نشط</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>مدير الفرع</Label>
                <Input value={form.manager} onChange={e => update("manager", e.target.value)} placeholder="اسم المدير" />
              </div>
              <div className="space-y-2">
                <Label>عدد الموظفين</Label>
                <Input type="number" value={form.employeeCount} onChange={e => update("employeeCount", +e.target.value)} min={0} />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>تاريخ الافتتاح</Label>
                <Input type="date" value={form.openingDate} onChange={e => update("openingDate", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>ساعات العمل</Label>
                <Input value={form.workingHours} onChange={e => update("workingHours", e.target.value)} placeholder="08:00 - 16:00" dir="ltr" />
              </div>
              <div />
            </div>
            <div className="space-y-2">
              <Label>ملاحظات</Label>
              <Textarea value={form.notes} onChange={e => update("notes", e.target.value)} rows={2} placeholder="ملاحظات إضافية..." />
            </div>
          </TabsContent>

          {/* Tab 2: Contact */}
          <TabsContent value="contact" className="space-y-4 mt-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>رقم الهاتف *</Label>
                <Input value={form.phone} onChange={e => update("phone", e.target.value)} placeholder="0112345678" dir="ltr" />
              </div>
              <div className="space-y-2">
                <Label>الفاكس</Label>
                <Input value={form.fax} onChange={e => update("fax", e.target.value)} placeholder="0112345679" dir="ltr" />
              </div>
              <div className="space-y-2">
                <Label>البريد الإلكتروني</Label>
                <Input type="email" value={form.email} onChange={e => update("email", e.target.value)} placeholder="branch@company.sa" dir="ltr" />
              </div>
            </div>
          </TabsContent>

          {/* Tab 3: Location with Map */}
          <TabsContent value="location" className="space-y-4 mt-4">
            <LocationPicker
              value={form.facilityLocation || { region: "", city: "", neighborhood: "", street: "", postalCode: "", lat: undefined, lng: undefined }}
              onChange={handleLocationChange}
            />
          </TabsContent>

          {/* Tab 4: Documents */}
          <TabsContent value="documents" className="space-y-4 mt-4">
            {/* Upload area */}
            <div
              className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
              <p className="text-sm font-medium">اسحب الملفات أو انقر للتحميل</p>
              <p className="text-xs text-muted-foreground mt-1">PDF, صور, Word — بحد أقصى 10MB لكل ملف</p>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                onChange={handleFilesSelected}
              />
            </div>

            {/* Pending files needing classification */}
            {pendingFiles.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-bold text-destructive">ملفات تحتاج تصنيف ({pendingFiles.length})</Label>
                {pendingFiles.map((p, idx) => (
                  <div key={idx} className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center border rounded-lg p-2 bg-destructive/5">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="text-xs truncate">{p.file.name}</span>
                      <span className="text-[10px] text-muted-foreground">({formatSize(p.file.size)})</span>
                    </div>
                    <Select value={p.category} onValueChange={v => setPendingFiles(prev => prev.map((pf, i) => i === idx ? { ...pf, category: v as BranchDocCategory } : pf))}>
                      <SelectTrigger className="w-[140px] h-8 text-xs">
                        <SelectValue placeholder="التصنيف *" />
                      </SelectTrigger>
                      <SelectContent>
                        {branchDocCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Input
                      type="date"
                      className="w-[130px] h-8 text-xs"
                      value={p.expiryDate}
                      onChange={e => setPendingFiles(prev => prev.map((pf, i) => i === idx ? { ...pf, expiryDate: e.target.value } : pf))}
                      placeholder="تاريخ الانتهاء"
                    />
                    <div className="flex gap-1">
                      <Button size="sm" variant="default" className="h-7 text-xs px-2" onClick={() => confirmPendingFile(idx)}>تأكيد</Button>
                      <Button size="sm" variant="ghost" className="h-7 px-1.5" onClick={() => setPendingFiles(prev => prev.filter((_, i) => i !== idx))}>
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Confirmed documents */}
            {form.documents.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-bold">المستندات المرفقة ({form.documents.length})</Label>
                {form.documents.map(doc => (
                  <div key={doc.id} className="grid grid-cols-[auto_1fr_auto_auto_auto] gap-3 items-center border rounded-lg p-2.5 bg-muted/30">
                    <FileText className="h-4 w-4 text-primary" />
                    <div className="min-w-0">
                      <p className="text-sm truncate font-medium">{doc.name}</p>
                      <p className="text-[10px] text-muted-foreground">{formatSize(doc.size)}</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] shrink-0">{doc.category}</Badge>
                    {doc.expiryDate && (
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1 shrink-0">
                        <CalendarDays className="h-3 w-3" />
                        {doc.expiryDate}
                      </span>
                    )}
                    <Button size="sm" variant="ghost" className="h-7 px-1.5 text-destructive hover:text-destructive" onClick={() => removeDocument(doc.id)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}

            {form.documents.length === 0 && pendingFiles.length === 0 && (
              <p className="text-center text-sm text-muted-foreground py-6">لا توجد مستندات مرفقة</p>
            )}
          </TabsContent>
        </Tabs>

        <DialogFooter className="grid grid-cols-[auto_auto] justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={handleSubmit}>{mode === "add" ? "إضافة الفرع" : "حفظ التعديلات"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
