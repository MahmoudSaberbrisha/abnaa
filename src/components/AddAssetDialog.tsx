import { useState, useCallback, useMemo, useRef } from "react"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { 
  Package, Save, Sparkles, Loader2, ArrowRight, Upload, X, FileText, 
  Image as ImageIcon, Calculator, Paperclip, CheckCircle2
} from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { toast } from "@/components/ui/sonner"
import { 
  mockClassifications, depMethodLabels, depTypeLabels,
  type AssetClassification 
} from "@/components/classification-settings/classificationData"
import { useSettingBranches } from "@/hooks/useSettingBranches"
import { useSettingLocations } from "@/hooks/useSettingLocations"
import { useSettingVendors } from "@/hooks/useSettingVendors"
import { useDropzone } from "react-dropzone"
import { motion, AnimatePresence } from "framer-motion"

interface AddAssetDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAssetAdded?: (asset: any) => void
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

const assetConditions = ["جديد", "ممتاز", "جيد", "مقبول", "يحتاج صيانة", "تالف"]
const maintenanceOptions = ["لا", "نعم - صيانة دورية", "نعم - صيانة طارئة"]

export function AddAssetDialog({ open, onOpenChange, onAssetAdded }: AddAssetDialogProps) {
  const { branches: rawBranches } = useSettingBranches()
  const { locations: rawLocations } = useSettingLocations()
  const { vendors: rawVendors } = useSettingVendors()
  const flatClassifications = useMemo(() => flattenClassifications(mockClassifications), [])
  const mainCategories = mockClassifications.filter(c => c.isActive)

  const tabOrder = ["basic", "financial", "attachments"] as const
  const [activeTab, setActiveTab] = useState("basic")
  const [direction, setDirection] = useState(0)
  const [attachments, setAttachments] = useState<AttachedFile[]>([])
  const [aiLoading, setAiLoading] = useState(false)

  const handleTabChange = (newTab: string) => {
    const oldIdx = tabOrder.indexOf(activeTab as any)
    const newIdx = tabOrder.indexOf(newTab as any)
    setDirection(newIdx > oldIdx ? 1 : -1)
    setActiveTab(newTab)
  }

  const [form, setForm] = useState({
    mainCategory: "", subCategory: "", classificationId: "",
    assetCode: "", barcode: "", assetName: "", serialNumber: "",
    branch: "", location: "",
    purchaseDate: new Date().toISOString().split("T")[0],
    purchaseCost: "",
    depMethod: "", depType: "", depYearsOrRate: "",
    vendorId: "", maintenanceNeeded: "لا",
    assetAccount: "", depAccount: "", accumDepAccount: "",
    condition: "جديد", bookValue: "", marketValue: "",
    accumDepValue: "0", depStartDate: "", productiveLife: "",
    notes: "", quantity: "1",
  })

  // Sub-units serial numbers (when quantity > 1)
  const [subUnitSerials, setSubUnitSerials] = useState<string[]>([])
  const quantity = parseInt(form.quantity) || 1

  // Sync sub-unit serials when quantity changes
  useMemo(() => {
    if (quantity > 1) {
      setSubUnitSerials(prev => {
        const newArr = [...prev]
        while (newArr.length < quantity) newArr.push("")
        return newArr.slice(0, quantity)
      })
    } else {
      setSubUnitSerials([])
    }
  }, [quantity])

  const set = (field: string, value: string) => setForm(prev => ({ ...prev, [field]: value }))

  const subCategories = useMemo(() => {
    const main = mainCategories.find(c => c.id === form.mainCategory)
    return main?.children?.filter(c => c.isActive) || []
  }, [form.mainCategory])

  const handleClassificationChange = (classId: string) => {
    const cls = flatClassifications.find(c => c.id === classId)
    if (!cls) return
    const findWithAccounts = (id: string): AssetClassification | undefined => {
      const node = flatClassifications.find(c => c.id === id)
      if (node?.glAccountCode) return node
      if (node?.parentId) return findWithAccounts(node.parentId)
      return undefined
    }
    const src = findWithAccounts(classId) || cls
    setForm(prev => ({
      ...prev, classificationId: classId,
      depMethod: cls.depMethod, depType: cls.depType,
      depYearsOrRate: cls.usefulLife.toString(), productiveLife: cls.usefulLife.toString(),
      assetAccount: src.glAccountCode || "", depAccount: src.depAccountCode || "",
      accumDepAccount: src.accumDepAccountCode || "",
    }))
  }

  const filteredLocations = useMemo(() => {
    if (!form.branch) return rawLocations
    const branch = rawBranches.find(b => b.id === form.branch)
    return branch ? rawLocations.filter(l => l.branch === branch.name) : rawLocations
  }, [form.branch, rawBranches, rawLocations])

  const activeVendors = useMemo(() => rawVendors.filter(v => v.status === "نشط"), [rawVendors])

  // Progress calculation
  const progress = useMemo(() => {
    const basicFields = [form.mainCategory, form.assetName, form.assetCode, form.branch, form.location, form.purchaseDate, form.condition, form.serialNumber]
    const financialFields = [form.purchaseCost, form.depMethod, form.depType, form.depYearsOrRate, form.productiveLife, form.assetAccount, form.depAccount, form.accumDepAccount]
    const attachmentScore = attachments.length > 0 ? 1 : 0

    const basicFilled = basicFields.filter(Boolean).length
    const financialFilled = financialFields.filter(Boolean).length
    const totalFields = basicFields.length + financialFields.length + 1
    const filledFields = basicFilled + financialFilled + attachmentScore

    const basicPercent = Math.round((basicFilled / basicFields.length) * 100)
    const financialPercent = Math.round((financialFilled / financialFields.length) * 100)
    const attachmentPercent = attachmentScore * 100
    const totalPercent = Math.round((filledFields / totalFields) * 100)

    return { totalPercent, basicPercent, financialPercent, attachmentPercent }
  }, [form, attachments])

  const generateCode = () => {
    const cls = flatClassifications.find(c => c.id === (form.classificationId || form.subCategory || form.mainCategory))
    const prefix = cls?.code || "AST"
    set("assetCode", `${prefix}-${Math.floor(Math.random() * 9000 + 1000)}`)
  }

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

  // AI Suggest
  const handleAISuggest = useCallback(async () => {
    if (!form.assetName) { toast.error("أدخل اسم الأصل أولاً"); return }
    setAiLoading(true)
    try {
      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-assistant`, {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ type: "suggest", context: `أريد تسجيل أصل ثابت: ${form.assetName}\nاقترح: التصنيف، العمر الافتراضي، طريقة الإهلاك، ملاحظات` })
      })
      if (!resp.ok) throw new Error("فشل الاتصال")
      let content = ""
      if (resp.body) {
        const reader = resp.body.getReader(); const decoder = new TextDecoder(); let buf = ""
        while (true) {
          const { done, value } = await reader.read(); if (done) break
          buf += decoder.decode(value, { stream: true }); let idx: number
          while ((idx = buf.indexOf("\n")) !== -1) {
            let line = buf.slice(0, idx); buf = buf.slice(idx + 1)
            if (line.endsWith("\r")) line = line.slice(0, -1)
            if (!line.startsWith("data: ")) continue
            const json = line.slice(6).trim(); if (json === "[DONE]") break
            try { const p = JSON.parse(json); const d = p.choices?.[0]?.delta?.content; if (d) content += d } catch {}
          }
        }
      }
      const age = content.match(/العمر[:\s]*(\d+)/); const notes = content.match(/ملاحظات[:\s]*(.+?)(?:\n|$)/)
      const u: Record<string, string> = {}
      if (age) { u.depYearsOrRate = age[1]; u.productiveLife = age[1] }
      if (notes) u.notes = notes[1].trim()
      if (Object.keys(u).length) { setForm(prev => ({ ...prev, ...u })); toast.success("تم تطبيق الاقتراحات ✨") }
      else toast.info("لم يتمكن من تحديد اقتراحات")
    } catch (e: any) { toast.error(e.message || "خطأ") } finally { setAiLoading(false) }
  }, [form.assetName])

  const handleSave = () => {
    if (!form.assetName) { toast.error("يرجى إدخال اسم الأصل"); return }
    if (!form.assetCode) generateCode()
    const code = form.assetCode || `AST-${Date.now().toString().slice(-6)}`
    const subUnits = quantity > 1 ? subUnitSerials.map((sn, idx) => ({
      unitId: `${code}/${idx + 1}`,
      serialNumber: sn,
      barcode: `490${Date.now().toString().slice(-8)}${idx}`,
      status: "نشط" as const,
      condition: form.condition as any,
      location: form.location,
      user: "",
      notes: "",
    })) : undefined
    onAssetAdded?.({
      id: code, ...form, quantity: quantity > 1 ? quantity : undefined,
      subUnits,
      attachments: attachments.map(a => ({ name: a.file.name, type: a.type, size: a.file.size })),
      createdAt: new Date().toISOString()
    })
    toast.success(quantity > 1 ? `تم إضافة الأصل "${form.assetName}" مع ${quantity} وحدة فرعية` : `تم إضافة الأصل بنجاح - ${form.assetName}`)
    resetForm()
  }

  const resetForm = () => {
    setForm({ mainCategory: "", subCategory: "", classificationId: "", assetCode: "", barcode: "", assetName: "", serialNumber: "", branch: "", location: "", purchaseDate: new Date().toISOString().split("T")[0], purchaseCost: "", depMethod: "", depType: "", depYearsOrRate: "", vendorId: "", maintenanceNeeded: "لا", assetAccount: "", depAccount: "", accumDepAccount: "", condition: "جديد", bookValue: "", marketValue: "", accumDepValue: "0", depStartDate: "", productiveLife: "", notes: "", quantity: "1" })
    setAttachments([]); setSubUnitSerials([]); setActiveTab("basic"); onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[960px] max-h-[92vh] overflow-hidden p-0 gap-0">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b bg-gradient-to-l from-primary/5 to-transparent">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2.5 text-lg font-bold">
              <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Package className="h-4.5 w-4.5 text-primary" />
              </div>
              إضافة أصول ثابتة
            </DialogTitle>
            <Button variant="ghost" size="sm" onClick={handleAISuggest} disabled={aiLoading || !form.assetName}
              className="gap-1.5 text-xs h-8 rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary">
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              اقتراح ذكي
              <Badge className="text-[8px] px-1 py-0 bg-primary/20 text-primary border-0 mr-0.5">AI</Badge>
            </Button>
          </div>
        </DialogHeader>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange} dir="rtl" className="flex flex-col flex-1 overflow-hidden">
          <div className="px-6 pt-3 pb-0 bg-muted/20">
            <TabsList className="w-full grid grid-cols-3 h-10 p-1 bg-muted/60">
              <TabsTrigger value="basic" className="gap-2 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                <Package className="h-3.5 w-3.5" />
                بيانات الأصل
              </TabsTrigger>
              <TabsTrigger value="financial" className="gap-2 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                <Calculator className="h-3.5 w-3.5" />
                الإهلاك والحسابات
              </TabsTrigger>
              <TabsTrigger value="attachments" className="gap-2 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all duration-200">
                <Paperclip className="h-3.5 w-3.5" />
                المرفقات
                {attachments.length > 0 && <Badge variant="secondary" className="text-[9px] px-1.5 py-0 h-4">{attachments.length}</Badge>}
              </TabsTrigger>
            </TabsList>
            {/* Progress Indicator */}
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  {progress.totalPercent === 100 && <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />}
                  <span className="text-[11px] font-medium text-muted-foreground">
                    نسبة الاكتمال
                  </span>
                </div>
                <span className={`text-[11px] font-bold ${progress.totalPercent === 100 ? "text-green-600" : progress.totalPercent > 50 ? "text-primary" : "text-muted-foreground"}`}>
                  {progress.totalPercent}%
                </span>
              </div>
              <Progress value={progress.totalPercent} className="h-1.5" />
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                <span className={progress.basicPercent === 100 ? "text-green-600" : ""}>
                  بيانات الأصل {progress.basicPercent}%
                </span>
                <span className="text-muted-foreground/30">|</span>
                <span className={progress.financialPercent === 100 ? "text-green-600" : ""}>
                  الإهلاك {progress.financialPercent}%
                </span>
                <span className="text-muted-foreground/30">|</span>
                <span className={progress.attachmentPercent === 100 ? "text-green-600" : ""}>
                  المرفقات {progress.attachmentPercent}%
                </span>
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
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ type: "tween", duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
                className="absolute inset-0 overflow-y-auto"
              >
              {/* ═══════ Tab 1: Basic ═══════ */}
              {activeTab === "basic" && (
                <div className="px-6 py-5 space-y-6">
                  <Section title="التصنيف" variant="primary">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                      <Field label="التصنيف الرئيسي" required>
                        <Select value={form.mainCategory} onValueChange={v => { set("mainCategory", v); set("subCategory", ""); set("classificationId", "") }}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{mainCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                      <Field label="التصنيف الفرعي">
                        <Select value={form.subCategory} onValueChange={v => { set("subCategory", v); handleClassificationChange(v) }} disabled={!form.mainCategory}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{subCategories.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                      <Field label="الفرع">
                        <Select value={form.branch} onValueChange={v => { set("branch", v); set("location", "") }}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{rawBranches.filter(b => b.status === "نشط").map(b => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                      <Field label="مكان الأصل">
                        <Select value={form.location} onValueChange={v => set("location", v)}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{filteredLocations.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                    </div>
                  </Section>
                  <Section title="بيانات الأصل" variant="secondary">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3">
                      <Field label="كود الأصل">
                        <div className="flex gap-1">
                          <Input value={form.assetCode} onChange={e => set("assetCode", e.target.value)} placeholder="تلقائي" className="h-9 flex-1 font-mono text-sm" />
                          <Button type="button" variant="outline" size="icon" className="shrink-0 h-9 w-9" onClick={generateCode}><ArrowRight className="h-3.5 w-3.5" /></Button>
                        </div>
                      </Field>
                      <Field label="الباركود">
                        <Input value={form.barcode} onChange={e => set("barcode", e.target.value)} placeholder="#" className="h-9" />
                      </Field>
                      <Field label="إسم الأصل" required>
                        <Input value={form.assetName} onChange={e => set("assetName", e.target.value)} placeholder="اسم الأصل" className="h-9" />
                      </Field>
                      <Field label="الرقم التسلسلي">
                        <Input value={form.serialNumber} onChange={e => set("serialNumber", e.target.value)} placeholder="SN" className="h-9 font-mono" disabled={quantity > 1} />
                      </Field>
                      <Field label="الكمية">
                        <Input type="number" min="1" max="100" value={form.quantity} onChange={e => set("quantity", e.target.value)} placeholder="1" className="h-9" />
                      </Field>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 mt-3">
                      <Field label="تاريخ الشراء">
                        <Input type="date" value={form.purchaseDate} onChange={e => set("purchaseDate", e.target.value)} className="h-9" />
                      </Field>
                      <Field label="حالة الأصل">
                        <Select value={form.condition} onValueChange={v => set("condition", v)}>
                          <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                          <SelectContent>{assetConditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                      <Field label="إسم المورد">
                        <Select value={form.vendorId} onValueChange={v => set("vendorId", v)}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{activeVendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                      <Field label="هل تحتاج لصيانة ؟">
                        <Select value={form.maintenanceNeeded} onValueChange={v => set("maintenanceNeeded", v)}>
                          <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                          <SelectContent>{maintenanceOptions.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                    </div>
                  </Section>
                   <Section title="الملاحظات" variant="accent">
                     <Textarea value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="ملاحظات إضافية..." rows={2} className="resize-none" />
                   </Section>
                   {quantity > 1 && (
                     <Section title={`الوحدات الفرعية (${quantity} وحدة)`} variant="info">
                       <div className="border rounded-lg overflow-hidden">
                         <table className="w-full text-sm">
                           <thead>
                             <tr className="bg-muted/50 text-right">
                               <th className="px-3 py-2 text-[11px] font-medium text-muted-foreground w-20">#</th>
                               <th className="px-3 py-2 text-[11px] font-medium text-muted-foreground">كود الوحدة</th>
                               <th className="px-3 py-2 text-[11px] font-medium text-muted-foreground">الرقم التسلسلي</th>
                             </tr>
                           </thead>
                           <tbody>
                             {subUnitSerials.map((sn, idx) => (
                               <tr key={idx} className="border-t">
                                 <td className="px-3 py-1.5 text-xs text-muted-foreground">{idx + 1}</td>
                                 <td className="px-3 py-1.5 text-xs font-mono text-primary">{form.assetCode || "AST-XXXX"}/{idx + 1}</td>
                                 <td className="px-3 py-1.5">
                                   <Input
                                     value={sn}
                                     onChange={e => {
                                       const updated = [...subUnitSerials]
                                       updated[idx] = e.target.value
                                       setSubUnitSerials(updated)
                                     }}
                                     placeholder={`SN-${idx + 1}`}
                                     className="h-7 text-xs font-mono"
                                   />
                                 </td>
                               </tr>
                             ))}
                           </tbody>
                         </table>
                       </div>
                       <p className="text-[10px] text-muted-foreground mt-1.5">سيتم إنشاء أصل رئيسي واحد مع {quantity} وحدة فرعية مرتبطة به</p>
                     </Section>
                   )}
                </div>
              )}

              {/* ═══════ Tab 2: Financial ═══════ */}
              {activeTab === "financial" && (
                <div className="px-6 py-5 space-y-6">
                  <Section title="الإهلاك والتكاليف" variant="primary">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-x-4 gap-y-3">
                      <Field label="تكلفة الشراء">
                        <Input type="number" value={form.purchaseCost} onChange={e => set("purchaseCost", e.target.value)} placeholder="0.00" className="h-9" />
                      </Field>
                      <Field label="طريقة الإهلاك">
                        <Select value={form.depMethod} onValueChange={v => set("depMethod", v)}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{Object.entries(depMethodLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                      <Field label="نوع الإهلاك">
                        <Select value={form.depType} onValueChange={v => set("depType", v)}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{Object.entries(depTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                        </Select>
                      </Field>
                      <Field label="نسبة / عدد السنوات">
                        <Input type="number" value={form.depYearsOrRate} onChange={e => set("depYearsOrRate", e.target.value)} placeholder="#" className="h-9" />
                      </Field>
                      <Field label="العمر الإنتاجي">
                        <Input type="number" value={form.productiveLife} onChange={e => set("productiveLife", e.target.value)} placeholder="#" className="h-9" />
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
                      <Field label="القيمة الدفترية">
                        <Input type="number" value={form.bookValue} onChange={e => set("bookValue", e.target.value)} placeholder="0.00" className="h-9" />
                      </Field>
                      <Field label="القيمة السوقية (الشراء)">
                        <Input type="number" value={form.marketValue} onChange={e => set("marketValue", e.target.value)} placeholder="0.00" className="h-9" />
                      </Field>
                      <Field label="قيمة مجمع الإهلاك">
                        <Input type="number" value={form.accumDepValue} onChange={e => set("accumDepValue", e.target.value)} placeholder="0.00" className="h-9" />
                      </Field>
                      <Field label="بداية تاريخ الإهلاك">
                        <Input type="date" value={form.depStartDate} onChange={e => set("depStartDate", e.target.value)} className="h-9" />
                      </Field>
                    </div>
                  </Section>
                </div>
              )}

              {/* ═══════ Tab 3: Attachments ═══════ */}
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
            <Save className="h-3.5 w-3.5" />
            حفظ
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
