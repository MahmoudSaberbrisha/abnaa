import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { toast } from "@/components/ui/sonner"
import {
  Plus, Trash2, GripVertical, Save, Eye, FileText, Settings, Hash,
  ArrowUp, ArrowDown, Sparkles, GitBranch, Clock, Shield, CheckCheck, ArrowLeft
} from "lucide-react"
import { PrintTemplate, TemplateField, TemplateCategory, WorkflowStep, fieldTypeLabels } from "./types"
import { cn } from "@/lib/utils"

interface TemplateFormDialogProps {
  open: boolean
  onOpenChange: (o: boolean) => void
  template: PrintTemplate | null // null = add mode
  onSave: (tpl: PrintTemplate) => void
  onAISuggest?: (context: string) => void
}

const emptyField = (): TemplateField => ({
  id: crypto.randomUUID(),
  label: "",
  type: "text",
  required: false,
  placeholder: "",
  width: "half",
})

const emptyTemplate = (): PrintTemplate => ({
  id: `TPL-${String(Date.now()).slice(-4)}`,
  code: "",
  name: "",
  category: "عام",
  description: "",
  fields: [],
  lastUpdated: new Date().toISOString().split("T")[0],
  version: "1.0",
  status: "مسودة",
  requiresApproval: false,
  signatories: [],
  printSize: "A4",
  orientation: "عمودي",
  language: "عربي",
  usageCount: 0,
})

export function TemplateFormDialog({ open, onOpenChange, template, onSave, onAISuggest }: TemplateFormDialogProps) {
  const [form, setForm] = useState<PrintTemplate>(emptyTemplate())
  const [newSignatory, setNewSignatory] = useState("")
  const [activeTab, setActiveTab] = useState("basic")
  const [newFieldOption, setNewFieldOption] = useState("")

  const isEdit = !!template

  useEffect(() => {
    if (open) {
      if (template) {
        setForm({ ...template })
      } else {
        setForm(emptyTemplate())
      }
      setActiveTab("basic")
    }
  }, [open, template])

  const updateForm = (patch: Partial<PrintTemplate>) => setForm(prev => ({ ...prev, ...patch }))

  // Field management
  const addField = () => {
    setForm(prev => ({ ...prev, fields: [...prev.fields, emptyField()] }))
  }

  const updateField = (id: string, patch: Partial<TemplateField>) => {
    setForm(prev => ({
      ...prev,
      fields: prev.fields.map(f => f.id === id ? { ...f, ...patch } : f),
    }))
  }

  const removeField = (id: string) => {
    setForm(prev => ({ ...prev, fields: prev.fields.filter(f => f.id !== id) }))
  }

  const moveField = (idx: number, dir: -1 | 1) => {
    const newIdx = idx + dir
    if (newIdx < 0 || newIdx >= form.fields.length) return
    const updated = [...form.fields]
    ;[updated[idx], updated[newIdx]] = [updated[newIdx], updated[idx]]
    setForm(prev => ({ ...prev, fields: updated }))
  }

  // Signatories
  const addSignatory = () => {
    if (!newSignatory.trim()) return
    setForm(prev => ({ ...prev, signatories: [...prev.signatories, newSignatory.trim()] }))
    setNewSignatory("")
  }

  const removeSignatory = (idx: number) => {
    setForm(prev => ({ ...prev, signatories: prev.signatories.filter((_, i) => i !== idx) }))
  }

  const handleSave = () => {
    if (!form.name.trim()) { toast.error("اسم القالب مطلوب"); return }
    if (!form.code.trim()) { toast.error("رمز القالب مطلوب"); return }
    if (form.fields.length === 0) { toast.error("أضف حقلاً واحداً على الأقل"); return }
    const hasEmptyLabel = form.fields.some(f => !f.label.trim())
    if (hasEmptyLabel) { toast.error("جميع الحقول يجب أن تحتوي على عنوان"); return }

    onSave({
      ...form,
      lastUpdated: new Date().toISOString().split("T")[0],
    })
    onOpenChange(false)
    toast.success(isEdit ? "تم تحديث القالب بنجاح" : "تم إضافة القالب بنجاح")
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {isEdit ? `تعديل القالب: ${template?.name}` : "إضافة قالب جديد"}
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="basic" className="text-xs gap-1">
              <FileText className="h-3.5 w-3.5" /> البيانات الأساسية
            </TabsTrigger>
            <TabsTrigger value="fields" className="text-xs gap-1">
              <Hash className="h-3.5 w-3.5" /> الحقول ({form.fields.length})
            </TabsTrigger>
            <TabsTrigger value="workflow" className="text-xs gap-1">
              <GitBranch className="h-3.5 w-3.5" /> مسار العمل ({form.workflowSteps?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="settings" className="text-xs gap-1">
              <Settings className="h-3.5 w-3.5" /> الإعدادات
            </TabsTrigger>
          </TabsList>

          {/* ─── Basic Info ─── */}
          <TabsContent value="basic" className="space-y-4 mt-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>رمز القالب *</Label>
                <Input value={form.code} onChange={e => updateForm({ code: e.target.value })} placeholder="F-AST-XX" className="font-mono" />
              </div>
              <div className="space-y-2 col-span-2">
                <Label>اسم القالب *</Label>
                <Input value={form.name} onChange={e => updateForm({ name: e.target.value })} placeholder="مثال: محضر استلام أصل" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>التصنيف</Label>
                <Select value={form.category} onValueChange={(v: TemplateCategory) => updateForm({ category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(["استلام", "عهدة", "جرد", "استبعاد", "حركات", "صيانة", "تقارير", "عام"] as TemplateCategory[]).map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>الحالة</Label>
                <Select value={form.status} onValueChange={(v: any) => updateForm({ status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="مفعّل">مفعّل</SelectItem>
                    <SelectItem value="مسودة">مسودة</SelectItem>
                    <SelectItem value="معطّل">معطّل</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>رقم الإصدار</Label>
                <Input value={form.version} onChange={e => updateForm({ version: e.target.value })} placeholder="1.0" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>الوصف</Label>
              <Textarea value={form.description} onChange={e => updateForm({ description: e.target.value })} placeholder="وصف مختصر للقالب والغرض منه..." rows={3} />
            </div>

            {onAISuggest && (
              <Button variant="outline" className="gap-2 text-xs" onClick={() => onAISuggest(form.category)}>
                <Sparkles className="h-4 w-4 text-amber-500" />
                اقتراح ذكي بالذكاء الاصطناعي
              </Button>
            )}
          </TabsContent>

          {/* ─── Dynamic Fields ─── */}
          <TabsContent value="fields" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">أضف وأدِر حقول النموذج بالسحب والترتيب</p>
              <div className="flex gap-2">
                {onAISuggest && (
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => onAISuggest(`fields_for_${form.category}_${form.name}`)}>
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" /> اقتراح حقول
                  </Button>
                )}
                <Button size="sm" className="gap-1" onClick={addField}>
                  <Plus className="h-3.5 w-3.5" /> إضافة حقل
                </Button>
              </div>
            </div>

            {form.fields.length === 0 ? (
              <Card className="py-8">
                <CardContent className="text-center text-muted-foreground">
                  <Hash className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">لا توجد حقول بعد. أضف حقولاً أو استخدم الاقتراح الذكي.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {form.fields.map((field, idx) => (
                  <Card key={field.id} className="border-border/50">
                    <CardContent className="p-3">
                      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                        {/* Drag handle + order */}
                        <div className="flex flex-col items-center gap-1 pt-1">
                          <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                          <Badge variant="secondary" className="text-[9px] h-5 w-5 rounded-full p-0 flex items-center justify-center">{idx + 1}</Badge>
                          <div className="flex flex-col gap-0.5">
                            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveField(idx, -1)} disabled={idx === 0}>
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => moveField(idx, 1)} disabled={idx === form.fields.length - 1}>
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>

                        {/* Field config */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-[11px]">عنوان الحقل *</Label>
                            <Input
                              value={field.label}
                              onChange={e => updateField(field.id, { label: e.target.value })}
                              placeholder="مثال: اسم الأصل"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px]">نوع الحقل</Label>
                            <Select value={field.type} onValueChange={(v: TemplateField["type"]) => updateField(field.id, { type: v })}>
                              <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {Object.entries(fieldTypeLabels).map(([val, label]) => (
                                  <SelectItem key={val} value={val}>{label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px]">نص توضيحي</Label>
                            <Input
                              value={field.placeholder || ""}
                              onChange={e => updateField(field.id, { placeholder: e.target.value })}
                              placeholder="نص توضيحي يظهر داخل الحقل"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px]">العرض</Label>
                            <Select value={field.width || "half"} onValueChange={(v: any) => updateField(field.id, { width: v })}>
                              <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="full">عرض كامل</SelectItem>
                                <SelectItem value="half">نصف العرض</SelectItem>
                                <SelectItem value="third">ثلث العرض</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          {field.type === "select" && (
                            <div className="col-span-2 space-y-1">
                              <Label className="text-[11px]">خيارات القائمة</Label>
                              <div className="flex gap-2">
                                <Input
                                  value={newFieldOption}
                                  onChange={e => setNewFieldOption(e.target.value)}
                                  placeholder="أضف خياراً..."
                                  className="h-8 text-sm"
                                  onKeyDown={e => {
                                    if (e.key === "Enter" && newFieldOption.trim()) {
                                      updateField(field.id, { options: [...(field.options || []), newFieldOption.trim()] })
                                      setNewFieldOption("")
                                    }
                                  }}
                                />
                                <Button size="sm" className="h-8" onClick={() => {
                                  if (newFieldOption.trim()) {
                                    updateField(field.id, { options: [...(field.options || []), newFieldOption.trim()] })
                                    setNewFieldOption("")
                                  }
                                }}><Plus className="h-3 w-3" /></Button>
                              </div>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {(field.options || []).map((opt, oi) => (
                                  <Badge key={oi} variant="secondary" className="text-[10px] gap-1">
                                    {opt}
                                    <button onClick={() => updateField(field.id, { options: field.options?.filter((_, i) => i !== oi) })} className="hover:text-destructive">×</button>
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          <div className="flex items-center gap-2 col-span-2">
                            <Switch checked={field.required} onCheckedChange={v => updateField(field.id, { required: v })} />
                            <Label className="text-xs">حقل مطلوب</Label>
                          </div>
                        </div>

                        {/* Delete */}
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => removeField(field.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Live Preview */}
            {form.fields.length > 0 && (
              <>
                <Separator />
                <div>
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Eye className="h-4 w-4 text-primary" /> معاينة مباشرة للنموذج
                  </h4>
                  <Card className="border-2 border-dashed border-primary/20">
                    <CardContent className="p-6">
                      <div className="text-center mb-4 pb-3 border-b">
                        <h3 className="font-bold text-lg">{form.name || "اسم النموذج"}</h3>
                        <p className="text-xs text-muted-foreground">{form.code || "F-AST-XX"} | الإصدار {form.version}</p>
                      </div>
                      <div className="grid grid-cols-6 gap-3">
                        {form.fields.map(f => {
                          const colSpan = f.width === "full" ? "col-span-6" : f.width === "third" ? "col-span-2" : "col-span-3"
                          return (
                            <div key={f.id} className={colSpan}>
                              <Label className="text-xs mb-1 block">
                                {f.label || "حقل بدون عنوان"}
                                {f.required && <span className="text-destructive mr-1">*</span>}
                              </Label>
                              {f.type === "textarea" ? (
                                <Textarea disabled placeholder={f.placeholder} className="h-16 text-xs" />
                              ) : f.type === "select" ? (
                                <Select disabled>
                                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder={f.placeholder || "اختر..."} /></SelectTrigger>
                                </Select>
                              ) : f.type === "checkbox" ? (
                                <div className="flex items-center gap-2 h-8">
                                  <input type="checkbox" disabled className="h-4 w-4" />
                                  <span className="text-xs text-muted-foreground">{f.placeholder}</span>
                                </div>
                              ) : (
                                <Input disabled type={f.type === "date" ? "date" : f.type === "number" ? "number" : "text"} placeholder={f.placeholder} className="h-8 text-xs" />
                              )}
                            </div>
                          )
                        })}
                      </div>
                      {form.signatories.length > 0 && (
                        <div className="mt-6 pt-4 border-t grid grid-cols-3 gap-4">
                          {form.signatories.map(s => (
                            <div key={s} className="text-center">
                              <div className="border-b border-dashed border-muted-foreground/30 mb-1 pb-6" />
                              <p className="text-xs font-medium">{s}</p>
                              <p className="text-[10px] text-muted-foreground">التوقيع / الختم</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </TabsContent>

          {/* ─── Workflow Steps ─── */}
          <TabsContent value="workflow" className="space-y-4 mt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">مسار تدفق إجراءات النموذج</p>
                <p className="text-xs text-muted-foreground">حدد مراحل سير العمل والمسؤوليات وأوقات الإنجاز لكل مرحلة</p>
              </div>
              <Button size="sm" className="gap-1" onClick={() => {
                const steps = form.workflowSteps || []
                updateForm({
                  workflowSteps: [...steps, {
                    step: steps.length + 1,
                    action: "",
                    responsible: "",
                    sla_hours: 24,
                    status_label: "",
                    requires_approval: false,
                    notes: "",
                  }]
                })
              }}>
                <Plus className="h-3.5 w-3.5" /> إضافة مرحلة
              </Button>
            </div>

            {(!form.workflowSteps || form.workflowSteps.length === 0) ? (
              <Card className="py-8">
                <CardContent className="text-center text-muted-foreground">
                  <GitBranch className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">لا توجد مراحل بعد. أضف مراحل مسار العمل لهذا النموذج.</p>
                  <p className="text-xs mt-1">يمكنك تحديد الإجراء والمسؤول ومدة الإنجاز لكل مرحلة</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-2">
                {form.workflowSteps.map((ws, idx) => (
                  <Card key={idx} className={cn(
                    "border-border/50 transition-all",
                    idx === 0 && "border-emerald-500/30 bg-emerald-500/5",
                    idx === (form.workflowSteps?.length || 0) - 1 && "border-primary/30 bg-primary/5"
                  )}>
                    <CardContent className="p-3">
                      <div className="grid grid-cols-[auto_1fr_auto] items-start gap-3">
                        {/* Order & reorder */}
                        <div className="flex flex-col items-center gap-1 pt-1">
                          <div className={cn(
                            "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold",
                            idx === 0 ? "bg-emerald-500 text-white" :
                            idx === (form.workflowSteps?.length || 0) - 1 ? "bg-primary text-primary-foreground" :
                            "bg-muted text-muted-foreground"
                          )}>
                            {idx + 1}
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <Button variant="ghost" size="icon" className="h-5 w-5" disabled={idx === 0}
                              onClick={() => {
                                const steps = [...(form.workflowSteps || [])]
                                ;[steps[idx], steps[idx - 1]] = [steps[idx - 1], steps[idx]]
                                steps.forEach((s, i) => s.step = i + 1)
                                updateForm({ workflowSteps: steps })
                              }}>
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-5 w-5" disabled={idx === (form.workflowSteps?.length || 0) - 1}
                              onClick={() => {
                                const steps = [...(form.workflowSteps || [])]
                                ;[steps[idx], steps[idx + 1]] = [steps[idx + 1], steps[idx]]
                                steps.forEach((s, i) => s.step = i + 1)
                                updateForm({ workflowSteps: steps })
                              }}>
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>

                        {/* Step config */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label className="text-[11px]">الإجراء / المرحلة *</Label>
                            <Input
                              value={ws.action}
                              onChange={e => {
                                const steps = [...(form.workflowSteps || [])]
                                steps[idx] = { ...steps[idx], action: e.target.value }
                                updateForm({ workflowSteps: steps })
                              }}
                              placeholder="مثال: مراجعة الطلب"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px]">الجهة المسؤولة *</Label>
                            <Input
                              value={ws.responsible}
                              onChange={e => {
                                const steps = [...(form.workflowSteps || [])]
                                steps[idx] = { ...steps[idx], responsible: e.target.value }
                                updateForm({ workflowSteps: steps })
                              }}
                              placeholder="مثال: مدير القسم"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px]">حالة الطلب عند هذه المرحلة</Label>
                            <Input
                              value={ws.status_label || ""}
                              onChange={e => {
                                const steps = [...(form.workflowSteps || [])]
                                steps[idx] = { ...steps[idx], status_label: e.target.value }
                                updateForm({ workflowSteps: steps })
                              }}
                              placeholder="مثال: قيد المراجعة"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px]">مدة الإنجاز (ساعات)</Label>
                            <Input
                              type="number"
                              value={ws.sla_hours || ""}
                              onChange={e => {
                                const steps = [...(form.workflowSteps || [])]
                                steps[idx] = { ...steps[idx], sla_hours: Number(e.target.value) || undefined }
                                updateForm({ workflowSteps: steps })
                              }}
                              placeholder="24"
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="space-y-1 col-span-2">
                            <Label className="text-[11px]">ملاحظات</Label>
                            <Input
                              value={ws.notes || ""}
                              onChange={e => {
                                const steps = [...(form.workflowSteps || [])]
                                steps[idx] = { ...steps[idx], notes: e.target.value }
                                updateForm({ workflowSteps: steps })
                              }}
                              placeholder="ملاحظات إضافية عن هذه المرحلة..."
                              className="h-8 text-sm"
                            />
                          </div>
                          <div className="flex items-center gap-2 col-span-2">
                            <Switch
                              checked={ws.requires_approval || false}
                              onCheckedChange={v => {
                                const steps = [...(form.workflowSteps || [])]
                                steps[idx] = { ...steps[idx], requires_approval: v }
                                updateForm({ workflowSteps: steps })
                              }}
                            />
                            <Label className="text-xs">تتطلب اعتماد / توقيع</Label>
                          </div>
                        </div>

                        {/* Delete */}
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => {
                            const steps = (form.workflowSteps || []).filter((_, i) => i !== idx)
                            steps.forEach((s, i) => s.step = i + 1)
                            updateForm({ workflowSteps: steps })
                          }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Workflow Visual Preview */}
            {form.workflowSteps && form.workflowSteps.length > 0 && (
              <>
                <Separator />
                <div>
                  <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Eye className="h-4 w-4 text-primary" /> معاينة مسار التدفق
                  </h4>
                  <Card className="border-2 border-dashed border-primary/20">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-1 overflow-x-auto pb-2">
                        {form.workflowSteps.map((ws, i) => (
                          <div key={i} className="flex items-center">
                            <div className={cn(
                              "flex flex-col items-center gap-1 px-3 py-2 rounded-lg min-w-[100px] border",
                              i === 0 && "bg-emerald-500/10 border-emerald-500/30",
                              i === form.workflowSteps!.length - 1 && "bg-primary/10 border-primary/30",
                              i > 0 && i < form.workflowSteps!.length - 1 && "bg-muted/50 border-border/50"
                            )}>
                              <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                                i === 0 ? "bg-emerald-500 text-white" :
                                i === form.workflowSteps!.length - 1 ? "bg-primary text-primary-foreground" :
                                "bg-muted text-muted-foreground"
                              )}>
                                {i + 1}
                              </div>
                              <span className="text-[10px] font-medium text-center leading-tight">{ws.action || "—"}</span>
                              <span className="text-[9px] text-muted-foreground text-center">{ws.responsible || "—"}</span>
                              {ws.sla_hours && (
                                <span className="text-[8px] text-muted-foreground flex items-center gap-0.5">
                                  <Clock className="h-2.5 w-2.5" /> {ws.sla_hours} ساعة
                                </span>
                              )}
                              {ws.requires_approval && (
                                <Shield className="h-3 w-3 text-amber-500" />
                              )}
                            </div>
                            {i < form.workflowSteps!.length - 1 && (
                              <ArrowLeft className="h-3 w-3 mx-0.5 shrink-0 text-muted-foreground/40" />
                            )}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </TabsContent>

          {/* ─── Settings ─── */}
          <TabsContent value="settings" className="space-y-4 mt-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>حجم الورق</Label>
                <Select value={form.printSize} onValueChange={(v: any) => updateForm({ printSize: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A4">A4</SelectItem>
                    <SelectItem value="A5">A5</SelectItem>
                    <SelectItem value="Letter">Letter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>الاتجاه</Label>
                <Select value={form.orientation} onValueChange={(v: any) => updateForm({ orientation: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="عمودي">عمودي</SelectItem>
                    <SelectItem value="أفقي">أفقي</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>اللغة</Label>
                <Select value={form.language} onValueChange={(v: any) => updateForm({ language: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="عربي">عربي</SelectItem>
                    <SelectItem value="إنجليزي">إنجليزي</SelectItem>
                    <SelectItem value="ثنائي">ثنائي اللغة</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <div>
                <Label>يتطلب موافقة</Label>
                <p className="text-xs text-muted-foreground">تفعيل دورة الاعتماد قبل الطباعة</p>
              </div>
              <Switch checked={form.requiresApproval} onCheckedChange={v => updateForm({ requiresApproval: v })} />
            </div>

            <Separator />

            {/* Signatories */}
            <div className="space-y-3">
              <Label>مسار التوقيعات</Label>
              <div className="flex gap-2">
                <Input
                  value={newSignatory}
                  onChange={e => setNewSignatory(e.target.value)}
                  placeholder="أضف توقيعاً (مثال: مدير الأصول)..."
                  className="flex-1"
                  onKeyDown={e => { if (e.key === "Enter") addSignatory() }}
                />
                <Button onClick={addSignatory} size="sm"><Plus className="h-4 w-4" /></Button>
              </div>
              {form.signatories.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {form.signatories.map((s, i) => (
                    <Badge key={i} variant="outline" className="gap-1 px-3 py-1.5 bg-primary/5">
                      {i + 1}. {s}
                      <button onClick={() => removeSignatory(i)} className="hover:text-destructive mr-1">×</button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="gap-2 pt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button className="gap-1" onClick={handleSave}>
            <Save className="h-4 w-4" />
            {isEdit ? "حفظ التعديلات" : "إضافة القالب"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
