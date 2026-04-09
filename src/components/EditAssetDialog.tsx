import { useState, useEffect, useCallback, useMemo } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Package, Save, Calculator, Paperclip, CheckCircle2, Upload, X, FileText,
  Image as ImageIcon
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { Asset } from "@/utils/assetHelpers"
import {
  mockClassifications, depMethodLabels, depTypeLabels,
  type AssetClassification
} from "@/components/classification-settings/classificationData"
import { useSettingBranches } from "@/hooks/useSettingBranches"
import { useSettingLocations } from "@/hooks/useSettingLocations"
import { useSettingVendors } from "@/hooks/useSettingVendors"
import { useDropzone } from "react-dropzone"
import { motion, AnimatePresence } from "framer-motion"

interface EditAssetDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  asset: Asset | null
  onSave: (updatedAsset: Asset) => void
}

interface AttachedFile {
  id: string; file: File; preview: string; type: "image" | "document"
}

function flattenClassifications(nodes: AssetClassification[], level = 0): (AssetClassification & { level: number })[] {
  const result: (AssetClassification & { level: number })[] = []
  for (const node of nodes) {
    result.push({ ...node, level })
    if (node.children) result.push(...flattenClassifications(node.children, level + 1))
  }
  return result
}

const assetConditions = ["جديد", "ممتاز", "جيد جداً", "جيد", "مقبول", "يحتاج صيانة", "تالف"]
const assetStatuses = ["نشط", "صيانة", "معطل", "مستودع", "مستبعد"]
const acquisitionTypes = ["شراء", "تبرع", "تحويل", "CIP"]
const maintenanceOptions = ["لا", "نعم - صيانة دورية", "نعم - صيانة طارئة"]

export function EditAssetDialog({ open, onOpenChange, asset, onSave }: EditAssetDialogProps) {
  const { branches: rawBranches } = useSettingBranches()
  const { locations: rawLocations } = useSettingLocations()
  const { vendors: rawVendors } = useSettingVendors()
  const flatClassifications = useMemo(() => flattenClassifications(mockClassifications), [])
  const mainCategories = mockClassifications.filter(c => c.isActive)

  const tabOrder = ["basic", "financial", "attachments"] as const
  const [activeTab, setActiveTab] = useState("basic")
  const [direction, setDirection] = useState(0)
  const [attachments, setAttachments] = useState<AttachedFile[]>([])

  const [form, setForm] = useState({
    id: "", name: "", category: "", subCategory: "", serialNumber: "", barcode: "",
    location: "", department: "", user: "", purchaseDate: "", purchaseValue: "",
    currentValue: "", salvageValue: "", usefulLife: "", depreciationMethod: "",
    depreciationRate: "", accumulatedDepreciation: "", acquisitionType: "",
    status: "", condition: "", lifecycleStage: "", warrantyExpiry: "",
    lastMaintenanceDate: "", nextMaintenanceDate: "", manufacturer: "", model: "",
    invoiceNumber: "", supplier: "", notes: "", branch: "",
    assetAccount: "", depAccount: "", accumDepAccount: "", depStartDate: "",
  })

  useEffect(() => {
    if (asset) {
      setForm({
        id: asset.id, name: asset.name, category: asset.category,
        subCategory: asset.subCategory, serialNumber: asset.serialNumber,
        barcode: asset.barcode, location: asset.location, department: asset.department,
        user: asset.user, purchaseDate: asset.purchaseDate,
        purchaseValue: String(asset.purchaseValue), currentValue: String(asset.currentValue),
        salvageValue: String(asset.salvageValue), usefulLife: String(asset.usefulLife),
        depreciationMethod: asset.depreciationMethod, depreciationRate: String(asset.depreciationRate),
        accumulatedDepreciation: String(asset.accumulatedDepreciation),
        acquisitionType: asset.acquisitionType, status: asset.status,
        condition: asset.condition, lifecycleStage: asset.lifecycleStage,
        warrantyExpiry: asset.warrantyExpiry, lastMaintenanceDate: asset.lastMaintenanceDate,
        nextMaintenanceDate: asset.nextMaintenanceDate, manufacturer: asset.manufacturer,
        model: asset.model, invoiceNumber: asset.invoiceNumber, supplier: asset.supplier,
        notes: asset.notes, branch: "", assetAccount: "", depAccount: "",
        accumDepAccount: "", depStartDate: "",
      })
      setActiveTab("basic")
      setAttachments([])
    }
  }, [asset])

  const handleTabChange = (newTab: string) => {
    const oldIdx = tabOrder.indexOf(activeTab as any)
    const newIdx = tabOrder.indexOf(newTab as any)
    setDirection(newIdx > oldIdx ? 1 : -1)
    setActiveTab(newTab)
  }

  const set = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }))

  const filteredLocations = useMemo(() => {
    if (!form.branch) return rawLocations
    const branch = rawBranches.find(b => b.id === form.branch)
    return branch ? rawLocations.filter(l => l.branch === branch.name) : rawLocations
  }, [form.branch, rawBranches, rawLocations])

  const activeVendors = useMemo(() => rawVendors.filter(v => v.status === "نشط"), [rawVendors])

  // Progress calculation
  const progress = useMemo(() => {
    const basicFields = [form.name, form.category, form.serialNumber, form.location, form.user, form.purchaseDate, form.condition, form.status]
    const financialFields = [form.purchaseValue, form.depreciationMethod, form.depreciationRate, form.usefulLife, form.salvageValue, form.accumulatedDepreciation, form.currentValue, form.acquisitionType]
    const attachmentScore = attachments.length > 0 ? 1 : 0
    const basicFilled = basicFields.filter(Boolean).length
    const financialFilled = financialFields.filter(Boolean).length
    const totalFields = basicFields.length + financialFields.length + 1
    const filledFields = basicFilled + financialFilled + attachmentScore
    return {
      totalPercent: Math.round((filledFields / totalFields) * 100),
      basicPercent: Math.round((basicFilled / basicFields.length) * 100),
      financialPercent: Math.round((financialFilled / financialFields.length) * 100),
      attachmentPercent: attachmentScore * 100,
    }
  }, [form, attachments])

  // File upload
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: AttachedFile[] = acceptedFiles.map(file => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      file, preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
      type: file.type.startsWith("image/") ? "image" : "document",
    }))
    setAttachments(prev => [...prev, ...newFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp"], "application/pdf": [".pdf"] },
    maxSize: 10 * 1024 * 1024, onDropRejected: () => toast.error("الملف كبير أو نوعه غير مدعوم"),
  })

  const removeAttachment = (id: string) => {
    setAttachments(prev => { const f = prev.find(x => x.id === id); if (f?.preview) URL.revokeObjectURL(f.preview); return prev.filter(x => x.id !== id) })
  }

  const handleSave = () => {
    if (!form.name.trim()) { toast.error("يرجى إدخال اسم الأصل"); return }
    const updated: Asset = {
      ...asset!,
      name: form.name, category: form.category, subCategory: form.subCategory,
      serialNumber: form.serialNumber, barcode: form.barcode, location: form.location,
      department: form.department, user: form.user, purchaseDate: form.purchaseDate,
      purchaseValue: Number(form.purchaseValue) || 0,
      currentValue: Number(form.currentValue) || 0,
      salvageValue: Number(form.salvageValue) || 0,
      usefulLife: Number(form.usefulLife) || 0,
      depreciationMethod: form.depreciationMethod as Asset["depreciationMethod"],
      depreciationRate: Number(form.depreciationRate) || 0,
      accumulatedDepreciation: Number(form.accumulatedDepreciation) || 0,
      acquisitionType: form.acquisitionType as Asset["acquisitionType"],
      status: form.status as Asset["status"],
      condition: form.condition as Asset["condition"],
      lifecycleStage: form.lifecycleStage as Asset["lifecycleStage"],
      warrantyExpiry: form.warrantyExpiry, lastMaintenanceDate: form.lastMaintenanceDate,
      nextMaintenanceDate: form.nextMaintenanceDate, manufacturer: form.manufacturer,
      model: form.model, invoiceNumber: form.invoiceNumber, supplier: form.supplier,
      notes: form.notes,
    }
    onSave(updated)
    onOpenChange(false)
    toast.success("تم تحديث الأصل بنجاح")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[960px] max-h-[92vh] overflow-hidden p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b bg-gradient-to-l from-primary/5 to-transparent">
          <DialogTitle className="flex items-center gap-2.5 text-lg font-bold">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Package className="h-4.5 w-4.5 text-primary" />
            </div>
            تعديل الأصل - {asset?.id}
          </DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} dir="rtl" className="flex flex-col flex-1 overflow-hidden">
          <div className="px-6 pt-3 pb-0 bg-muted/20">
            <TabsList className="w-full grid grid-cols-3 h-10 p-1 bg-muted/60">
              <TabsTrigger value="basic" className="gap-2 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                <Package className="h-3.5 w-3.5" />بيانات الأصل
              </TabsTrigger>
              <TabsTrigger value="financial" className="gap-2 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                <Calculator className="h-3.5 w-3.5" />الإهلاك والحسابات
              </TabsTrigger>
              <TabsTrigger value="attachments" className="gap-2 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                <Paperclip className="h-3.5 w-3.5" />المرفقات
                {attachments.length > 0 && <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{attachments.length}</Badge>}
              </TabsTrigger>
            </TabsList>
            {/* Progress */}
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {progress.totalPercent === 100 && <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />}
                  <span className="text-[11px] font-medium text-muted-foreground">نسبة الاكتمال</span>
                </div>
                <span className={`text-[11px] font-bold ${progress.totalPercent === 100 ? "text-green-600" : progress.totalPercent > 50 ? "text-primary" : "text-muted-foreground"}`}>
                  {progress.totalPercent}%
                </span>
              </div>
              <Progress value={progress.totalPercent} className="h-1.5" />
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className={progress.basicPercent === 100 ? "text-green-600" : ""}>بيانات الأصل {progress.basicPercent}%</span>
                <span className="text-muted-foreground/30">|</span>
                <span className={progress.financialPercent === 100 ? "text-green-600" : ""}>الإهلاك {progress.financialPercent}%</span>
                <span className="text-muted-foreground/30">|</span>
                <span className={progress.attachmentPercent === 100 ? "text-green-600" : ""}>المرفقات {progress.attachmentPercent}%</span>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-hidden relative min-h-[420px]">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeTab}
                custom={direction}
                variants={{
                  enter: (d: number) => ({ x: d > 0 ? 80 : -80, opacity: 0 }),
                  center: { x: 0, opacity: 1 },
                  exit: (d: number) => ({ x: d > 0 ? -80 : 80, opacity: 0 }),
                }}
                initial="enter" animate="center" exit="exit"
                transition={{ type: "tween", duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="absolute inset-0 overflow-y-auto"
              >
                {/* Tab 1: Basic */}
                {activeTab === "basic" && (
                  <div className="px-6 py-5 space-y-6">
                    <Section title="التصنيف والموقع" variant="primary">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                        <Field label="التصنيف الرئيسي">
                          <Input value={form.category} onChange={e => set("category", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="التصنيف الفرعي">
                          <Input value={form.subCategory} onChange={e => set("subCategory", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="الفرع">
                          <Select value={form.branch} onValueChange={v => { set("branch", v); set("location", "") }}>
                            <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                            <SelectContent>{rawBranches.filter(b => b.status === "نشط").map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                          </Select>
                        </Field>
                        <Field label="الموقع">
                          <Input value={form.location} onChange={e => set("location", e.target.value)} className="h-9" />
                        </Field>
                      </div>
                    </Section>
                    <Section title="بيانات الأصل" variant="secondary">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                        <Field label="كود الأصل">
                          <Input value={form.id} disabled className="h-9 font-mono text-sm bg-muted/50" />
                        </Field>
                        <Field label="الباركود">
                          <Input value={form.barcode} onChange={e => set("barcode", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="اسم الأصل" required>
                          <Input value={form.name} onChange={e => set("name", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="الرقم التسلسلي">
                          <Input value={form.serialNumber} onChange={e => set("serialNumber", e.target.value)} className="h-9 font-mono" />
                        </Field>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 mt-3">
                        <Field label="الشركة المصنعة">
                          <Input value={form.manufacturer} onChange={e => set("manufacturer", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="الموديل">
                          <Input value={form.model} onChange={e => set("model", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="القسم">
                          <Input value={form.department} onChange={e => set("department", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="المستخدم المسؤول">
                          <Input value={form.user} onChange={e => set("user", e.target.value)} className="h-9" />
                        </Field>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 mt-3">
                        <Field label="تاريخ الشراء">
                          <Input type="date" value={form.purchaseDate} onChange={e => set("purchaseDate", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="الحالة الفنية">
                          <Select value={form.condition} onValueChange={v => set("condition", v)}>
                            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                            <SelectContent>{assetConditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                          </Select>
                        </Field>
                        <Field label="حالة الأصل">
                          <Select value={form.status} onValueChange={v => set("status", v)}>
                            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                            <SelectContent>{assetStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                          </Select>
                        </Field>
                        <Field label="نوع الاقتناء">
                          <Select value={form.acquisitionType} onValueChange={v => set("acquisitionType", v)}>
                            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                            <SelectContent>{acquisitionTypes.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                          </Select>
                        </Field>
                      </div>
                    </Section>
                    <Section title="الضمان والصيانة" variant="accent">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                        <Field label="رقم الفاتورة">
                          <Input value={form.invoiceNumber} onChange={e => set("invoiceNumber", e.target.value)} className="h-9 font-mono" />
                        </Field>
                        <Field label="المورد">
                          <Input value={form.supplier} onChange={e => set("supplier", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="انتهاء الضمان">
                          <Input type="date" value={form.warrantyExpiry} onChange={e => set("warrantyExpiry", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="آخر صيانة">
                          <Input type="date" value={form.lastMaintenanceDate} onChange={e => set("lastMaintenanceDate", e.target.value)} className="h-9" />
                        </Field>
                      </div>
                    </Section>
                    <Section title="ملاحظات" variant="info">
                      <Textarea value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="ملاحظات إضافية..." rows={2} className="resize-none" />
                    </Section>
                  </div>
                )}

                {/* Tab 2: Financial */}
                {activeTab === "financial" && (
                  <div className="px-6 py-5 space-y-6">
                    <Section title="الإهلاك والتكاليف" variant="primary">
                      <div className="grid grid-cols-2 md:grid-cols-5 gap-x-4 gap-y-3">
                        <Field label="تكلفة الشراء">
                          <Input type="number" value={form.purchaseValue} onChange={e => set("purchaseValue", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="طريقة الإهلاك">
                          <Select value={form.depreciationMethod} onValueChange={v => set("depreciationMethod", v)}>
                            <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                            <SelectContent>{Object.entries(depMethodLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                          </Select>
                        </Field>
                        <Field label="نسبة الإهلاك %">
                          <Input type="number" value={form.depreciationRate} onChange={e => set("depreciationRate", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="العمر الإنتاجي (سنوات)">
                          <Input type="number" value={form.usefulLife} onChange={e => set("usefulLife", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="بداية تاريخ الإهلاك">
                          <Input type="date" value={form.depStartDate} onChange={e => set("depStartDate", e.target.value)} className="h-9" />
                        </Field>
                      </div>
                    </Section>
                    <Section title="الحسابات المالية" variant="info">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4 gap-y-3">
                        <Field label="حساب الأصل">
                          <Input value={form.assetAccount} onChange={e => set("assetAccount", e.target.value)} placeholder="رقم الحساب" className="h-9 font-mono" />
                        </Field>
                        <Field label="حساب الإهلاك">
                          <Input value={form.depAccount} onChange={e => set("depAccount", e.target.value)} placeholder="رقم الحساب" className="h-9 font-mono" />
                        </Field>
                        <Field label="حساب مجمع الإهلاك">
                          <Input value={form.accumDepAccount} onChange={e => set("accumDepAccount", e.target.value)} placeholder="رقم الحساب" className="h-9 font-mono" />
                        </Field>
                      </div>
                    </Section>
                    <Section title="القيم المالية" variant="accent">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                        <Field label="القيمة الحالية">
                          <Input type="number" value={form.currentValue} onChange={e => set("currentValue", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="القيمة المتبقية (الخردة)">
                          <Input type="number" value={form.salvageValue} onChange={e => set("salvageValue", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="الإهلاك المتراكم">
                          <Input type="number" value={form.accumulatedDepreciation} onChange={e => set("accumulatedDepreciation", e.target.value)} className="h-9" />
                        </Field>
                        <Field label="الصيانة القادمة">
                          <Input type="date" value={form.nextMaintenanceDate} onChange={e => set("nextMaintenanceDate", e.target.value)} className="h-9" />
                        </Field>
                      </div>
                    </Section>
                  </div>
                )}

                {/* Tab 3: Attachments */}
                {activeTab === "attachments" && (
                  <div className="px-6 py-5 space-y-5">
                    <Section title="المرفقات والصور" variant="secondary">
                      <div
                        {...getRootProps()}
                        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-200 ${isDragActive ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/20 hover:border-primary/40 hover:bg-muted/30"}`}
                      >
                        <input {...getInputProps()} />
                        <div className="h-12 w-12 rounded-full bg-muted/60 flex items-center justify-center mx-auto mb-3">
                          <Upload className="h-5 w-5 text-muted-foreground" />
                        </div>
                        <p className="text-sm font-medium">{isDragActive ? "أفلت الملفات هنا..." : "اسحب وأفلت الملفات هنا أو انقر للتصفح"}</p>
                        <p className="text-xs text-muted-foreground mt-1.5">PDF, JPG, PNG, WEBP — حتى 10 ميجابايت</p>
                      </div>
                    </Section>
                    {attachments.length > 0 && (
                      <div className="space-y-3">
                        <p className="text-xs font-medium text-muted-foreground">الملفات المرفقة ({attachments.length})</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {attachments.map(att => (
                            <div key={att.id} className="flex items-center gap-3 p-2.5 border rounded-lg bg-background hover:bg-muted/20 transition-colors group">
                              {att.type === "image" && att.preview ? (
                                <img src={att.preview} alt={att.file.name} className="h-12 w-12 rounded-md object-cover border" />
                              ) : (
                                <div className="h-12 w-12 rounded-md bg-muted flex items-center justify-center"><FileText className="h-5 w-5 text-muted-foreground" /></div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium truncate">{att.file.name}</p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <Badge variant="outline" className="text-[9px] h-4 gap-0.5">
                                    {att.type === "image" ? <ImageIcon className="h-2.5 w-2.5" /> : <FileText className="h-2.5 w-2.5" />}
                                    {att.type === "image" ? "صورة" : "مستند"}
                                  </Badge>
                                  <span className="text-[9px] text-muted-foreground">{(att.file.size / 1024).toFixed(0)} KB</span>
                                </div>
                              </div>
                              <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive" onClick={() => removeAttachment(att.id)}><X className="h-3.5 w-3.5" /></Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {attachments.length === 0 && (
                      <div className="text-center py-10 text-muted-foreground">
                        <Paperclip className="h-10 w-10 mx-auto mb-2 opacity-20" />
                        <p className="text-xs">لا توجد مرفقات بعد</p>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </Tabs>

        {/* Footer */}
        <DialogFooter className="px-6 py-3 border-t bg-muted/20 gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button size="sm" onClick={handleSave} className="gap-2 min-w-[100px]">
            <Save className="h-3.5 w-3.5" />حفظ التغييرات
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Section({ title, variant = "primary", children }: { title: string; variant?: "primary" | "secondary" | "accent" | "info"; children: React.ReactNode }) {
  return (
    <div>
      <div className={`form-section-header ${variant}`}>{title}</div>
      {children}
    </div>
  )
}

function Field({ label, required, children, className }: { label: string; required?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={`space-y-1 ${className || ""}`}>
      <Label className="text-[11px] text-muted-foreground font-normal">{label}{required && <span className="text-destructive mr-0.5">*</span>}</Label>
      {children}
    </div>
  )
}
