import { useState, useCallback, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Sparkles, ChevronLeft, ChevronRight, Save, Send, Loader2, Upload, X, FileText, Image as ImageIcon, Package, DollarSign, ClipboardCheck } from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { useDropzone } from "react-dropzone"
import type { AcquisitionRequest, AcquisitionPriority } from "@/utils/assetExtendedHelpers"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (req: AcquisitionRequest) => void
  editData?: AcquisitionRequest | null
}

interface AttachmentFile {
  file: File
  preview: string
  id: string
}

const categories = ["أجهزة إلكترونية", "أثاث مكتبي", "مركبات", "معدات وأدوات", "مباني ومرافق", "أصول قيد التنفيذ (CIP)"]
const costCenters = ["CC-IT-001", "CC-HR-002", "CC-SEC-001", "CC-ADM-001", "CC-FIN-001", "CC-OPS-001"]
const priorities: AcquisitionPriority[] = ["عاجل", "عالي", "متوسط", "منخفض"]

const defaultForm = {
  assetDescription: "",
  category: "",
  costCenter: "",
  quantity: 1,
  priority: "متوسط" as AcquisitionPriority,
  estimatedCost: 0,
  justification: "",
}

export default function AcquisitionFormDialog({ open, onOpenChange, onSubmit, editData }: Props) {
  const [step, setStep] = useState(0)
  const [aiLoading, setAiLoading] = useState(false)
  const [attachments, setAttachments] = useState<AttachmentFile[]>([])
  const [form, setForm] = useState({ ...defaultForm })

  const isEdit = !!editData

  useEffect(() => {
    if (editData) {
      setForm({
        assetDescription: editData.assetDescription,
        category: editData.category,
        costCenter: editData.costCenter,
        quantity: editData.quantity,
        priority: editData.priority,
        estimatedCost: editData.estimatedCost,
        justification: editData.justification,
      })
      setStep(0)
    } else {
      setForm({ ...defaultForm })
      setStep(0)
      setAttachments([])
    }
  }, [editData, open])

  const set = (k: string, v: any) => setForm(p => ({ ...p, [k]: v }))

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newAttachments = acceptedFiles.map(file => ({
      file,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : "",
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    }))
    setAttachments(prev => [...prev, ...newAttachments])
    toast.success(`تم إضافة ${acceptedFiles.length} ملف`)
  }, [])

  const removeAttachment = (id: string) => {
    setAttachments(prev => {
      const att = prev.find(a => a.id === id)
      if (att?.preview) URL.revokeObjectURL(att.preview)
      return prev.filter(a => a.id !== id)
    })
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif", ".webp"],
      "application/pdf": [".pdf"],
      "application/msword": [".doc"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/vnd.ms-excel": [".xls"],
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
    },
    maxSize: 10 * 1024 * 1024,
    maxFiles: 10,
  })

  const getFileIcon = (file: File) => {
    if (file.type.startsWith("image/")) return <ImageIcon className="h-4 w-4 text-info" />
    return <FileText className="h-4 w-4 text-warning" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const handleAISuggest = async () => {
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
          type: "acquisition-suggest",
          context: `وصف الأصل: ${form.assetDescription}\nالكمية: ${form.quantity}`
        }),
      })

      if (response.status === 429) { toast.error("تم تجاوز حد الطلبات، حاول لاحقاً"); return }
      if (response.status === 402) { toast.error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي"); return }
      if (!response.ok) throw new Error("AI error")

      const reader = response.body?.getReader()
      if (!reader) throw new Error("No stream")
      const decoder = new TextDecoder()
      let result = ""
      let buffer = ""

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
            // Check for tool call
            const toolCall = parsed.choices?.[0]?.message?.tool_calls?.[0]
            if (toolCall?.function?.arguments) {
              try {
                const args = JSON.parse(toolCall.function.arguments)
                if (args.category && categories.includes(args.category)) set("category", args.category)
                if (args.priority && priorities.includes(args.priority)) set("priority", args.priority)
                if (args.estimatedCost && args.estimatedCost > 0) set("estimatedCost", args.estimatedCost)
                if (args.justification) set("justification", args.justification)
                toast.success("تم تعبئة البيانات المقترحة من الذكاء الاصطناعي")
                return
              } catch {}
            }
            // Fallback: streaming text
            const content = parsed.choices?.[0]?.delta?.content
            if (content) result += content
          } catch {
            buffer = line + "\n" + buffer
            break
          }
        }
      }

      // Fallback: if we got text but no tool call, fill justification
      if (result && !form.justification) {
        set("justification", result.slice(0, 500))
      }
      toast.success("تم استلام اقتراحات الذكاء الاصطناعي")
    } catch {
      toast.error("خطأ في الذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }

  const handleSubmit = (asDraft: boolean) => {
    if (!form.assetDescription || !form.category || !form.costCenter) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة")
      return
    }
    const now = new Date()

    if (isEdit && editData) {
      const updated: AcquisitionRequest = {
        ...editData,
        assetDescription: form.assetDescription,
        category: form.category,
        costCenter: form.costCenter,
        estimatedCost: form.estimatedCost,
        quantity: form.quantity,
        justification: form.justification,
        priority: form.priority,
        status: asDraft ? "مسودة" : "بانتظار الموافقة",
        attachments: [...(editData.attachments || []), ...attachments.map(a => a.file.name)],
        approvals: asDraft ? [] : [
          { role: "مدير القسم", name: "", date: "", status: "بانتظار" },
          { role: "المالية", name: "", date: "", status: "بانتظار" },
          { role: "المشتريات", name: "", date: "", status: "بانتظار" },
        ],
        auditTrail: [...editData.auditTrail, {
          action: asDraft ? "تعديل المسودة" : "تعديل وإرسال",
          by: "المستخدم الحالي",
          date: now.toLocaleString("ar-SA"),
          details: asDraft ? "تم تعديل الطلب وحفظه كمسودة" : "تم تعديل الطلب وإرساله للاعتماد"
        }]
      }
      onSubmit(updated)
      toast.success(asDraft ? "تم حفظ التعديلات" : "تم إرسال الطلب المعدّل")
    } else {
      const id = `PR-${now.getFullYear()}-${String(Math.floor(Math.random() * 900) + 100).padStart(3, "0")}`
      const newReq: AcquisitionRequest = {
        id,
        assetDescription: form.assetDescription,
        category: form.category,
        costCenter: form.costCenter,
        estimatedCost: form.estimatedCost,
        quantity: form.quantity,
        justification: form.justification,
        requestedBy: "المستخدم الحالي",
        requestDate: now.toISOString().split("T")[0],
        priority: form.priority,
        status: asDraft ? "مسودة" : "بانتظار الموافقة",
        approvals: asDraft ? [] : [
          { role: "مدير القسم", name: "", date: "", status: "بانتظار" },
          { role: "المالية", name: "", date: "", status: "بانتظار" },
          { role: "المشتريات", name: "", date: "", status: "بانتظار" },
        ],
        rfqQuotes: [],
        attachments: attachments.map(a => a.file.name),
        auditTrail: [{
          action: asDraft ? "إنشاء مسودة" : "إنشاء الطلب وإرساله",
          by: "المستخدم الحالي",
          date: now.toLocaleString("ar-SA"),
          details: asDraft ? "تم حفظ الطلب كمسودة" : "تم إنشاء الطلب وإرساله للاعتماد"
        }]
      }
      onSubmit(newReq)
      toast.success(asDraft ? "تم حفظ المسودة" : "تم إرسال الطلب للاعتماد")
    }

    onOpenChange(false)
    setStep(0)
    setAttachments([])
    setForm({ ...defaultForm })
  }

  const steps = ["بيانات الأصل", "التكلفة والمرفقات", "المراجعة والإرسال"]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? `تعديل الطلب — ${editData?.id}` : "طلب اقتناء جديد"}</DialogTitle>
        </DialogHeader>

        {/* Progress */}
        <div className="grid grid-flow-col auto-cols-fr gap-2 mb-4" dir="rtl">
          {steps.map((s, i) => (
            <div key={i} className="grid grid-flow-col auto-cols-max items-center gap-2">
              <div className={`w-8 h-8 rounded-full grid place-items-center text-xs font-bold transition-colors ${i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {i + 1}
              </div>
              <span className={`text-xs font-medium hidden sm:block ${i <= step ? "text-foreground" : "text-muted-foreground"}`}>{s}</span>
            </div>
          ))}
        </div>

        {/* Step 1 */}
        {step === 0 && (
          <div className="space-y-5">
            <div className="form-section-header primary">
              <Package className="section-icon" />
              <span>بيانات الأصل المطلوب</span>
            </div>
            <div className="form-field-group">
              <div className="grid grid-cols-[1fr_auto] items-end gap-2">
                <div>
                  <label className="form-field-label">وصف الأصل *</label>
                  <Input value={form.assetDescription} onChange={e => set("assetDescription", e.target.value)} placeholder="مثال: أجهزة لابتوب لقسم التقنية" />
                </div>
                <Button variant="outline" size="sm" onClick={handleAISuggest} disabled={aiLoading} className="gap-1">
                  {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  اقتراح AI
                </Button>
              </div>
            </div>

            <div className="form-section-header secondary">
              <ClipboardCheck className="section-icon" />
              <span>التصنيف والأولوية</span>
            </div>
            <div className="form-field-group">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-field-label">التصنيف *</label>
                  <Select value={form.category} onValueChange={v => set("category", v)}>
                    <SelectTrigger><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                    <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="form-field-label">مركز التكلفة *</label>
                  <Select value={form.costCenter} onValueChange={v => set("costCenter", v)}>
                    <SelectTrigger><SelectValue placeholder="اختر مركز التكلفة" /></SelectTrigger>
                    <SelectContent>{costCenters.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="form-field-label">الكمية</label>
                  <Input type="number" min={1} value={form.quantity} onChange={e => set("quantity", Number(e.target.value))} />
                </div>
                <div>
                  <label className="form-field-label">الأولوية</label>
                  <Select value={form.priority} onValueChange={v => set("priority", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{priorities.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {step === 1 && (
          <div className="space-y-5">
            <div className="form-section-header accent">
              <DollarSign className="section-icon" />
              <span>التكلفة والمبرر</span>
            </div>
            <div className="form-field-group">
              <div>
                <label className="form-field-label">التكلفة المقدرة (ر.س) *</label>
                <Input type="number" min={0} value={form.estimatedCost} onChange={e => set("estimatedCost", Number(e.target.value))} />
              </div>
              <div>
                <label className="form-field-label">المبرر التفصيلي *</label>
                <Textarea rows={4} value={form.justification} onChange={e => set("justification", e.target.value)} placeholder="اشرح سبب الحاجة لهذا الأصل..." />
              </div>
            </div>

            <div className="form-section-header info">
              <Upload className="section-icon" />
              <span>المرفقات والمستندات</span>
            </div>
            <div className="form-field-group">
              <div
                {...getRootProps()}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                  isDragActive ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30"
                }`}
              >
                <input {...getInputProps()} />
                <Upload className={`h-8 w-8 mx-auto mb-2 ${isDragActive ? "text-primary" : "text-muted-foreground"}`} />
                {isDragActive ? (
                  <p className="text-sm text-primary font-medium">أفلت الملفات هنا...</p>
                ) : (
                  <>
                    <p className="text-sm text-muted-foreground">اسحب الملفات وأفلتها هنا أو انقر للاختيار</p>
                    <p className="text-xs text-muted-foreground mt-1">PDF, Word, Excel, صور — حتى 10 ملفات (10MB لكل ملف)</p>
                  </>
                )}
              </div>
              {attachments.length > 0 && (
                <div className="mt-3 space-y-2">
                  {attachments.map(att => (
                    <div key={att.id} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 p-2 rounded-lg border bg-card">
                      {att.preview ? (
                        <img src={att.preview} alt="" className="w-10 h-10 rounded object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-muted grid place-items-center">
                          {getFileIcon(att.file)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{att.file.name}</p>
                        <p className="text-xs text-muted-foreground">{formatFileSize(att.file.size)}</p>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {att.file.type.split("/").pop()?.toUpperCase()}
                      </Badge>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeAttachment(att.id)}>
                        <X className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 2 && (
          <div className="space-y-3 text-sm">
            <h4 className="font-bold text-base">ملخص الطلب</h4>
            <div className="grid grid-cols-2 gap-3 p-4 bg-muted/30 rounded-lg">
              <div><span className="text-muted-foreground">الوصف:</span> <span className="font-medium">{form.assetDescription}</span></div>
              <div><span className="text-muted-foreground">التصنيف:</span> <Badge variant="outline">{form.category}</Badge></div>
              <div><span className="text-muted-foreground">مركز التكلفة:</span> <span className="font-mono">{form.costCenter}</span></div>
              <div><span className="text-muted-foreground">الكمية:</span> {form.quantity}</div>
              <div><span className="text-muted-foreground">الأولوية:</span> {form.priority}</div>
              <div><span className="text-muted-foreground">التكلفة المقدرة:</span> <span className="font-bold">{form.estimatedCost.toLocaleString("ar-SA")} ر.س</span></div>
            </div>
            <div>
              <span className="text-muted-foreground">المبرر:</span>
              <p className="mt-1 p-3 bg-muted/20 rounded-lg">{form.justification || "—"}</p>
            </div>
            {attachments.length > 0 && (
              <div>
                <span className="text-muted-foreground">المرفقات ({attachments.length}):</span>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {attachments.map(att => (
                    <div key={att.id} className="grid grid-cols-[auto_1fr] items-center gap-2 p-2 rounded border bg-muted/10 text-xs">
                      {getFileIcon(att.file)}
                      <span className="truncate">{att.file.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="grid grid-cols-[auto_1fr] items-center gap-4 pt-4 border-t">
          <Button variant="outline" onClick={() => step > 0 ? setStep(step - 1) : onOpenChange(false)}>
            <ChevronRight className="h-4 w-4 ml-1" />
            {step > 0 ? "السابق" : "إلغاء"}
          </Button>
          <div className="grid grid-flow-col auto-cols-max justify-end gap-2">
            {step === 2 && (
              <Button variant="secondary" onClick={() => handleSubmit(true)}>
                <Save className="h-4 w-4 ml-1" /> حفظ كمسودة
              </Button>
            )}
            {step < 2 ? (
              <Button onClick={() => setStep(step + 1)}>
                التالي <ChevronLeft className="h-4 w-4 mr-1" />
              </Button>
            ) : (
              <Button onClick={() => handleSubmit(false)}>
                <Send className="h-4 w-4 ml-1" /> {isEdit ? "حفظ وإرسال" : "إرسال للاعتماد"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
