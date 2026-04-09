// cache-bust
import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Separator } from "@/components/ui/separator"
import { 
  ClipboardList, Wrench, Clock, AlertTriangle, Shield, Eye, Plus,
  ArrowLeft, ArrowRight, Link2, Sparkles, FileText, CheckCircle2,
  User, MapPin, Camera, Search, BarChart3, TrendingUp} from "lucide-react"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { StatCard } from "@/components/StatCard"
import { 
  WorkOrder, WOStatus, FaultCategory,
  getWOStatusColor, getPriorityBadge, getPriorityLabel, formatDateTime, formatCurrencySAR
} from "@/utils/facilitiesHelpers"
import { useWorkflow } from "@/contexts/WorkflowContext"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildSignaturesHTML } from "@/components/PrintFormView"
const WO_STAGES: WOStatus[] = ["مفتوح", "قيد التشخيص", "مُسنَد", "قيد التنفيذ", "اختبار تشغيل", "بانتظار الإقفال", "مغلق"]

// خريطة تدفق أمر العمل وفق F-02
const WO_FLOW_STEPS = [
  { key: "إنشاء", label: "إنشاء WO", responsible: "مسؤول تشغيل المرافق", stages: ["مفتوح"] },
  { key: "تعيين", label: "تعيين منفذ", responsible: "مسؤول تشغيل المرافق", stages: ["قيد التشخيص", "مُسنَد"] },
  { key: "تنفيذ", label: "تنفيذ", responsible: "الفني/المقاول", stages: ["قيد التنفيذ"] },
  { key: "توثيق", label: "توثيق قبل/بعد", responsible: "الفني", stages: ["قيد التنفيذ"] },
  { key: "اختبار", label: "اختبار", responsible: "مسؤول تشغيل المرافق", stages: ["اختبار تشغيل"] },
  { key: "إغلاق", label: "اعتماد إغلاق", responsible: "مشرف الوجهة/القائد المباشر", stages: ["بانتظار الإقفال", "مغلق"] },
] as const

function WOFlowTimeline({ currentStatus }: { currentStatus: WOStatus }) {
  const stageIdx = WO_STAGES.indexOf(currentStatus)




  return (
    <div className="flex items-center gap-1 overflow-x-auto py-2">
      {WO_FLOW_STEPS.map((step, i) => {
        // determine if completed based on stage mapping
        const stepStageIndices = step.stages.map(s => WO_STAGES.indexOf(s))
        const maxStepIdx = Math.max(...stepStageIndices)
        const minStepIdx = Math.min(...stepStageIndices)
        const isCompleted = stageIdx > maxStepIdx
        const isCurrent = stageIdx >= minStepIdx && stageIdx <= maxStepIdx
        return (
          <div key={step.key} className="flex items-center">
            <div className={cn(
              "flex flex-col items-center min-w-[85px] p-2 rounded-lg transition-all",
              isCompleted && "bg-success/10",
              isCurrent && "bg-primary/10 ring-2 ring-primary/30",
              !isCompleted && !isCurrent && "bg-muted/30"
            )}>
              <div className={cn(
                "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold mb-1",
                isCompleted && "bg-success text-success-foreground",
                isCurrent && "bg-primary text-primary-foreground",
                !isCompleted && !isCurrent && "bg-muted text-muted-foreground"
              )}>
                {isCompleted ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <span className={cn("text-[10px] text-center font-medium leading-tight", isCurrent && "text-primary")}>{step.label}</span>
              <span className="text-[9px] text-muted-foreground text-center mt-0.5">{step.responsible}</span>
            </div>
            {i < WO_FLOW_STEPS.length - 1 && (
              <ArrowLeft className={cn("h-3.5 w-3.5 mx-0.5 shrink-0", isCompleted ? "text-success" : "text-muted-foreground/30")} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// نموذج إنشاء أمر عمل جديد بتبويبات وفق F-02
function NewWOForm({ onSubmit, onCancel, woCount }: {
  onSubmit: (wo: WorkOrder) => void, onCancel: () => void, woCount: number
}) {
  const [activeTab, setActiveTab] = useState("basic")
  const [formData, setFormData] = useState({
    title: "", description: "",
    type: "تصحيحية" as WorkOrder["type"],
    priority: "P2" as WorkOrder["priority"],
    facility: "", location: "",
    category: "عام" as FaultCategory,
    assignedTo: "", team: "فريق الصيانة",
    ticketRef: "",
    assetRef: "",
    technicalClassification: "",
    estimatedCost: "",
    beforeNotes: "",
    safetyChecks: [
      { item: "ارتداء معدات الوقاية الشخصية PPE", checked: false },
      { item: "فصل مصدر الطاقة / إغلاق المحبس", checked: false },
      { item: "وضع لافتات تحذيرية", checked: false },
      { item: "التأكد من توفر أدوات العمل", checked: false },
    ],
    startDate: new Date().toISOString().split("T")[0],
  })

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const tabs = [
    { id: "basic", label: "بيانات الأمر", icon: FileText },
    { id: "technical", label: "التصنيف الفني", icon: Wrench },
    { id: "safety", label: "السلامة والتنفيذ", icon: Shield },
  ]

  const canSubmit = formData.title && formData.facility && formData.location && formData.assignedTo

  const handleSubmit = () => {
    if (!canSubmit) { toast.error("يرجى تعبئة جميع الحقول المطلوبة"); return }
    const wo: WorkOrder = {
      id: `WO-${String(woCount + 1).padStart(3, "0")}`,
      title: formData.title,
      description: formData.description,
      type: formData.type,
      priority: formData.priority,
      status: "مفتوح",
      facility: formData.facility,
      location: formData.location,
      category: formData.category,
      assignedTo: formData.assignedTo,
      team: formData.team,
      createdAt: new Date().toISOString(),
      ticketId: formData.ticketRef || "",
      slaLevel: formData.priority === "P1" ? "طوارئ" : formData.priority === "P2" ? "مستعجل" : "عادي",
      slaResponseTime: formData.priority === "P1" ? 1 : formData.priority === "P2" ? 4 : 24,
      slaResolutionTime: formData.priority === "P1" ? 4 : formData.priority === "P2" ? 24 : 72,
      estimatedCost: Number(formData.estimatedCost) || 0,
      actualCost: 0,
      safetyChecks: formData.safetyChecks,
      materialsUsed: [],
      isRepeatFailure: false,
      repeatCount: 0,
      beforeNotes: formData.beforeNotes || undefined,
    }
    onSubmit(wo)
  }

  return (
    <div className="space-y-4">
      {/* رأس النموذج */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-sm">F-02</Badge>
          <span className="text-sm font-bold">أمر عمل صيانة (WO)</span>
        </div>
        <Badge className="bg-muted text-muted-foreground font-mono">WO-{String(woCount + 1).padStart(3, "0")}</Badge>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
        <TabsList className="w-full grid grid-cols-3">
          {tabs.map(tab => (
            <TabsTrigger key={tab.id} value={tab.id} className="gap-1 text-xs">
              <tab.icon className="h-3.5 w-3.5" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* تبويب 1: بيانات الأمر */}
        <TabsContent value="basic" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label className="text-sm font-bold">عنوان أمر العمل <span className="text-destructive">*</span></Label>
            <Input value={formData.title} onChange={e => updateField("title", e.target.value)} placeholder="وصف مختصر للعمل المطلوب" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-bold">مرجع البلاغ</Label>
              <Input value={formData.ticketRef} onChange={e => updateField("ticketRef", e.target.value)} placeholder="TKT-XXX (إن وجد)" className="font-mono" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold">نوع الصيانة</Label>
              <Select value={formData.type} onValueChange={v => updateField("type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="وقائية">وقائية (PM)</SelectItem>
                  <SelectItem value="تصحيحية">تصحيحية (CM)</SelectItem>
                  <SelectItem value="طارئة">طارئة (EM)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-bold">الأولوية</Label>
              <Select value={formData.priority} onValueChange={v => updateField("priority", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="P1">P1 - طوارئ (خطر على السلامة)</SelectItem>
                  <SelectItem value="P2">P2 - مستعجل (يؤثر على العمل)</SelectItem>
                  <SelectItem value="P3">P3 - عادي (غير مستعجل)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold">تاريخ البدء</Label>
              <Input type="date" value={formData.startDate} onChange={e => updateField("startDate", e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-bold">الوصف التفصيلي</Label>
            <Textarea value={formData.description} onChange={e => updateField("description", e.target.value)} placeholder="تفاصيل العمل المطلوب والملاحظات الفنية..." rows={3} />
          </div>
        </TabsContent>

        {/* تبويب 2: التصنيف الفني */}
        <TabsContent value="technical" className="space-y-4 mt-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-bold">المرفق / المبنى <span className="text-destructive">*</span></Label>
              <Select value={formData.facility} onValueChange={v => updateField("facility", v)}>
                <SelectTrigger><SelectValue placeholder="اختر المرفق" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="المبنى الرئيسي">المبنى الرئيسي</SelectItem>
                  <SelectItem value="مبنى الأكاديمية">مبنى الأكاديمية</SelectItem>
                  <SelectItem value="المستودع المركزي">المستودع المركزي</SelectItem>
                  <SelectItem value="مركز الفعاليات">مركز الفعاليات</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold">الموقع المحدد <span className="text-destructive">*</span></Label>
              <Input value={formData.location} onChange={e => updateField("location", e.target.value)} placeholder="الطابق / الغرفة / المنطقة" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-bold">الأصل / المعدة</Label>
              <Input value={formData.assetRef} onChange={e => updateField("assetRef", e.target.value)} placeholder="رقم أو اسم الأصل" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold">التصنيف الفني</Label>
              <Select value={formData.category} onValueChange={v => updateField("category", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["كهرباء", "تكييف", "سباكة", "نجارة", "عام", "مصاعد", "إنذار حريق", "شبكات"] as FaultCategory[]).map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-bold">المُسنَد إليه <span className="text-destructive">*</span></Label>
              <Input value={formData.assignedTo} onChange={e => updateField("assignedTo", e.target.value)} placeholder="اسم الفني / المقاول" />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold">الفريق</Label>
              <Select value={formData.team} onValueChange={v => updateField("team", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="فريق الصيانة">فريق الصيانة</SelectItem>
                  <SelectItem value="فريق الكهرباء">فريق الكهرباء</SelectItem>
                  <SelectItem value="فريق التكييف">فريق التكييف</SelectItem>
                  <SelectItem value="مقاول خارجي">مقاول خارجي</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-bold">التكلفة المقدرة (ريال)</Label>
            <Input type="number" value={formData.estimatedCost} onChange={e => updateField("estimatedCost", e.target.value)} placeholder="0" dir="ltr" />
          </div>
        </TabsContent>

        {/* تبويب 3: السلامة والتنفيذ */}
        <TabsContent value="safety" className="space-y-4 mt-4">
          <div className="p-3 rounded-lg bg-warning/5 border border-warning/20">
            <h4 className="text-xs font-bold text-warning mb-2 flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" /> قائمة فحص السلامة قبل التنفيذ
            </h4>
            <div className="space-y-2">
              {formData.safetyChecks.map((sc, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Checkbox
                    checked={sc.checked}
                    onCheckedChange={(checked) => {
                      const updated = [...formData.safetyChecks]
                      updated[i] = { ...updated[i], checked: !!checked }
                      updateField("safetyChecks", updated)
                    }}
                  />
                  <span className="text-sm">{sc.item}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-bold">ملاحظات قبل البدء (توثيق الحالة الحالية)</Label>
            <Textarea value={formData.beforeNotes} onChange={e => updateField("beforeNotes", e.target.value)} placeholder="وصف الحالة الحالية قبل بدء العمل..." rows={3} />
          </div>
          <div className="p-3 rounded-lg bg-muted/30 border">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Camera className="h-4 w-4" />
              <span>يمكن إضافة صور توثيقية (قبل/بعد) بعد إنشاء أمر العمل</span>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <Separator />

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {activeTab !== "basic" && (
            <Button variant="outline" size="sm" onClick={() => {
              const idx = tabs.findIndex(t => t.id === activeTab)
              if (idx > 0) setActiveTab(tabs[idx - 1].id)
            }}>
              <ArrowRight className="h-4 w-4 ml-1" /> السابق
            </Button>
          )}
          {activeTab !== "safety" && (
            <Button variant="outline" size="sm" onClick={() => {
              const idx = tabs.findIndex(t => t.id === activeTab)
              if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1].id)
            }}>
              التالي <ArrowLeft className="h-4 w-4 mr-1" />
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onCancel}>إلغاء</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit} className="btn-primary">
            <Plus className="h-4 w-4 ml-1" /> إنشاء أمر العمل
          </Button>
        </div>
      </div>
    </div>
  )
}

// حوار تفاصيل أمر العمل المحسّن
function WODetailDialog({ wo, onClose }: { wo: WorkOrder, onClose: () => void }) {
  const {
    advanceWO, revertWO, getLinkedItems, updateWorkOrder,
    createSafetyTaskFromWO, createCleaningTaskFromWO
  } = useWorkflow()
  const linked = getLinkedItems(wo.id)
  const currentIdx = WO_STAGES.indexOf(wo.status)
  const canAdvance = currentIdx < WO_STAGES.length - 1
  const canRevert = currentIdx > 0

  return (
    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
      <DialogHeader>
        <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="outline" className="font-mono">F-02</Badge>
            <span className="font-mono text-primary text-lg">{wo.id}</span>
            <Badge className={getPriorityBadge(wo.priority)}>{wo.priority} - {getPriorityLabel(wo.priority)}</Badge>
            <Badge className={getWOStatusColor(wo.status)}>{wo.status}</Badge>
            <Badge variant="outline">{wo.type}</Badge>
          </div>
          <PrintShareButtons
            title={`أمر عمل — ${wo.id}`}
            formCode="F-02"
            getPrintContent={() => buildInfoGridHTML([
              { label: "رقم الأمر", value: wo.id },
              { label: "العنوان", value: wo.title },
              { label: "المرفق", value: wo.facility },
              { label: "النوع", value: wo.type },
              { label: "التصنيف", value: wo.category },
              { label: "الأولوية", value: `${wo.priority} - ${getPriorityLabel(wo.priority)}` },
              { label: "الحالة", value: wo.status },
              { label: "المُسنَد إليه", value: wo.assignedTo },
              { label: "تاريخ الإنشاء", value: formatDateTime(wo.createdAt) },
              { label: "التكلفة الفعلية", value: formatCurrencySAR(wo.actualCost) },
            ]) + buildWorkflowHTML(WO_STAGES.map((s, i) => ({
              label: s,
              status: (i < currentIdx ? "done" : i === currentIdx ? "current" : "pending") as "done" | "current" | "pending"
            }))) + `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:2">${wo.description || "—"}</p></div>` +
            buildSignaturesHTML(["الفني المنفذ", "مشرف الصيانة", "مدير المرافق"])}
          />
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-4">
        {/* خريطة التدفق */}
        <Card className="border-primary/10">
          <CardContent className="p-3">
            <h4 className="text-xs font-bold text-muted-foreground mb-2">خريطة تدفق أمر العمل (F-02)</h4>
            <WOFlowTimeline currentStatus={wo.status} />
          </CardContent>
        </Card>

        <h3 className="font-bold text-lg">{wo.title}</h3>
        <p className="text-muted-foreground text-sm">{wo.description}</p>

        {/* مراحل أمر العمل */}
        <div>
          <p className="text-xs font-bold text-muted-foreground mb-2">تقدم المراحل</p>
          <div className="flex items-center gap-1">
            {WO_STAGES.map((stage, i) => (
              <div key={stage} className="flex-1">
                <div className={cn("h-2 rounded-full", i <= currentIdx ? "bg-primary" : "bg-muted")} />
                <p className={cn("text-[9px] text-center mt-1", i <= currentIdx ? "text-primary font-medium" : "text-muted-foreground")}>{stage}</p>
              </div>
            ))}
          </div>
        </div>

        {/* أزرار التقدم */}
        <div className="flex gap-2 flex-wrap">
          {canRevert && (
            <Button variant="outline" size="sm" onClick={() => { revertWO(wo.id); onClose() }}>
              <ArrowRight className="h-4 w-4 ml-1" /> إرجاع: {WO_STAGES[currentIdx - 1]}
            </Button>
          )}
          {canAdvance && (
            <Button className="btn-primary" size="sm" onClick={() => { advanceWO(wo.id); onClose() }}>
              <ArrowLeft className="h-4 w-4 ml-1" /> نقل إلى: {WO_STAGES[currentIdx + 1]}
            </Button>
          )}
          {wo.status !== "مغلق" && (
            <>
              <Button variant="outline" size="sm" className="border-warning/30 text-warning hover:bg-warning/10" onClick={() => {
                createSafetyTaskFromWO(wo.id, `فحص سلامة: ${wo.title}`)
              }}>
                <Shield className="h-4 w-4 ml-1" /> مهمة سلامة
              </Button>
              <Button variant="outline" size="sm" className="border-success/30 text-success hover:bg-success/10" onClick={() => {
                createCleaningTaskFromWO(wo.id, `تنظيف بعد: ${wo.title}`)
              }}>
                <Sparkles className="h-4 w-4 ml-1" /> مهمة نظافة
              </Button>
            </>
          )}
        </div>

        {/* البلاغ المصدر */}
        {wo.ticketId && (
          <Card className="bg-info/5 border-info/20">
            <CardContent className="p-3 flex items-center gap-3">
              <Link2 className="h-5 w-5 text-info shrink-0" />
              <div className="flex-1">
                <p className="text-xs text-muted-foreground">البلاغ المصدر</p>
                <p className="text-sm font-bold font-mono text-info">{wo.ticketId}</p>
              </div>
              <Button variant="outline" size="sm" className="text-xs" onClick={() => { window.location.href = "/facilities/tickets" }}>
                <Eye className="h-3.5 w-3.5 ml-1" /> عرض البلاغ
              </Button>
            </CardContent>
          </Card>
        )}

        {/* بيانات تفصيلية */}
        <Card className="bg-muted/20">
          <CardContent className="p-4">
            <h4 className="text-xs font-bold text-muted-foreground mb-3">بيانات أمر العمل</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">النوع</span>
                <p className="font-medium">{wo.type}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">التصنيف</span>
                <Badge variant="outline">{wo.category}</Badge>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">المرفق</span>
                <p className="font-medium">{wo.facility}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">الموقع</span>
                <p className="font-medium">{wo.location}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">المُسنَد إليه</span>
                <p className="font-medium">{wo.assignedTo}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">الفريق</span>
                <p className="font-medium">{wo.team}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">تاريخ الإنشاء</span>
                <p className="font-medium">{formatDateTime(wo.createdAt)}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">بدء العمل</span>
                <p className="font-medium">{wo.startedAt ? formatDateTime(wo.startedAt) : "لم يبدأ"}</p>
              </div>
              <div className="space-y-0.5">
                <span className="text-xs text-muted-foreground">SLA</span>
                <p className="font-medium">{wo.slaLevel} ({wo.slaResolutionTime}س)</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* التكاليف */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="bg-muted/10">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">التكلفة المقدرة</span>
              <p className="text-lg font-bold text-primary">{formatCurrencySAR(wo.estimatedCost)}</p>
            </CardContent>
          </Card>
          <Card className="bg-muted/10">
            <CardContent className="p-3 text-center">
              <span className="text-xs text-muted-foreground">التكلفة الفعلية</span>
              <p className="text-lg font-bold">{formatCurrencySAR(wo.actualCost)}</p>
            </CardContent>
          </Card>
        </div>

        {/* توثيق قبل/بعد */}
        {(wo.beforeNotes || wo.afterNotes) && (
          <Card>
            <CardContent className="p-4 space-y-3">
              <h4 className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                <Camera className="h-3.5 w-3.5" /> توثيق قبل / بعد
              </h4>
              {wo.beforeNotes && (
                <div className="p-2 rounded bg-warning/5 border border-warning/10">
                  <span className="text-[10px] font-bold text-warning">قبل التنفيذ:</span>
                  <p className="text-sm mt-0.5">{wo.beforeNotes}</p>
                </div>
              )}
              {wo.afterNotes && (
                <div className="p-2 rounded bg-success/5 border border-success/10">
                  <span className="text-[10px] font-bold text-success">بعد التنفيذ:</span>
                  <p className="text-sm mt-0.5">{wo.afterNotes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ضوابط السلامة */}
        {wo.safetyChecks.length > 0 && (
          <Card className="border-warning/20">
            <CardContent className="p-4">
              <h4 className="text-xs font-bold text-warning mb-2 flex items-center gap-1">
                <Shield className="h-3.5 w-3.5" /> ضوابط السلامة
              </h4>
              <div className="space-y-1.5">
                {wo.safetyChecks.map((sc, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Checkbox checked={sc.checked} disabled />
                    <span className={cn("text-sm", sc.checked && "line-through text-muted-foreground")}>{sc.item}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* المواد المستخدمة */}
        {wo.materialsUsed.length > 0 && (
          <Card>
            <CardContent className="p-4">
              <h4 className="text-xs font-bold text-muted-foreground mb-2">المواد المستخدمة</h4>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">المادة</TableHead>
                    <TableHead className="text-right">الكمية</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {wo.materialsUsed.map((m, i) => (
                    <TableRow key={i}>
                      <TableCell>{m.name}</TableCell>
                      <TableCell>{m.qty}</TableCell>
                      <TableCell>{formatCurrencySAR(m.cost)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* العناصر المرتبطة */}
        {(linked.ticket || linked.safetyTasks.length > 0 || linked.cleaningTasks.length > 0) && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-4 space-y-3">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Link2 className="h-4 w-4 text-primary" /> العناصر المرتبطة
              </h4>
              {linked.ticket && (
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="bg-background">بلاغ</Badge>
                  <span className="font-mono text-primary font-bold">{linked.ticket.id}</span>
                  <span className="text-xs text-muted-foreground">{linked.ticket.title}</span>
                  <Badge className="text-xs">{linked.ticket.status}</Badge>
                </div>
              )}
              {linked.safetyTasks.map(st => (
                <div key={st.id} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
                    <Shield className="h-3 w-3 ml-1" />سلامة
                  </Badge>
                  <span className="font-mono text-xs">{st.id}</span>
                  <span className="text-xs truncate">{st.description}</span>
                  <Badge variant="outline" className="text-xs">{st.status}</Badge>
                </div>
              ))}
              {linked.cleaningTasks.map(ct => (
                <div key={ct.id} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                    <Sparkles className="h-3 w-3 ml-1" />نظافة
                  </Badge>
                  <span className="font-mono text-xs">{ct.id}</span>
                  <span className="text-xs truncate">{ct.description}</span>
                  <Badge variant="outline" className="text-xs">{ct.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* تحليل السبب الجذري */}
        {wo.isRepeatFailure && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4 space-y-2">
              <p className="text-sm font-bold text-destructive flex items-center gap-1"><AlertTriangle className="h-4 w-4" /> تحليل السبب الجذري (عطل متكرر ×{wo.repeatCount})</p>
              {wo.rootCause && <p className="text-sm"><strong>السبب الجذري:</strong> {wo.rootCause}</p>}
              {wo.correctiveAction && <p className="text-sm"><strong>الإجراء التصحيحي:</strong> {wo.correctiveAction}</p>}
            </CardContent>
          </Card>
        )}

        {/* نتيجة الاختبار */}
        {wo.testResult && (
          <div className="p-3 bg-success/10 border border-success/20 rounded-lg">
            <p className="text-sm"><strong>نتيجة الاختبار:</strong> {wo.testResult}</p>
          </div>
        )}

        {/* سجل التدفق */}
        {linked.events.length > 0 && (
          <Card>
            <CardContent className="p-4 space-y-2">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" /> سجل التدفق
              </h4>
              <div className="space-y-1.5">
                {linked.events.map(ev => (
                  <div key={ev.id} className="flex items-start gap-2 text-xs">
                    <span className="text-muted-foreground whitespace-nowrap">{formatDateTime(ev.timestamp)}</span>
                    <span className="font-medium">{ev.description}</span>
                    <Badge variant="outline" className="text-[10px] shrink-0">{ev.sourceModule}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DialogContent>
  )
}

export default function WorkOrdersBoard() {
  const { workOrders, addWorkOrder, getLinkedItems } = useWorkflow()
  
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null)
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState<string>("all")
  const [attachmentTarget, setAttachmentTarget] = useState<WorkOrder | null>(null)
  const [woAttachments, setWoAttachments] = useState<Record<string, AttachmentInfo[]>>({})

  const stats = useMemo(() => ({
    total: workOrders.length,
    active: workOrders.filter(w => w.status !== "مغلق").length,
    emergency: workOrders.filter(w => w.type === "طارئة").length,
    repeatFailures: workOrders.filter(w => w.isRepeatFailure).length,
  }), [workOrders])

  const filteredOrders = useMemo(() => workOrders.filter(w => {
    const matchSearch = !search || w.title.includes(search) || w.id.includes(search) || w.facility.includes(search)
    const matchType = filterType === "all" || w.type === filterType
    return matchSearch && matchType
  }), [workOrders, search, filterType])

  const woByStage = useMemo(() => {
    return WO_STAGES.map(stage => ({
      stage,
      orders: filteredOrders.filter(w => w.status === stage)
    }))
  }, [filteredOrders])

  return (
    <Layout title="أوامر العمل" subtitle="إدارة دورة حياة أوامر العمل من الإنشاء حتى الإقفال (F-02)">
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي أوامر العمل" value={stats.total} icon={ClipboardList} variant="blue" />
          <StatCard title="أوامر نشطة" value={stats.active} icon={Wrench} variant="green" />
          <StatCard title="طوارئ" value={stats.emergency} icon={AlertTriangle} variant="yellow"
            trend={stats.emergency > 0 ? { value: "تتطلب تدخل فوري", isPositive: false } : undefined} />
          <StatCard title="أعطال متكررة" value={stats.repeatFailures} icon={AlertTriangle} variant="peach"
            trend={stats.repeatFailures > 0 ? { value: "تتطلب تحليل جذري", isPositive: false } : undefined} />
        </div>

        {/* شريط الأدوات */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالعنوان أو الرقم أو المرفق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="النوع" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="وقائية">وقائية</SelectItem>
              <SelectItem value="تصحيحية">تصحيحية</SelectItem>
              <SelectItem value="طارئة">طارئة</SelectItem>
            </SelectContent>
          </Select>
          <Button className="btn-primary" onClick={() => setShowNewDialog(true)}>
            <Plus className="h-4 w-4 ml-1" /> أمر عمل جديد (F-02)
          </Button>
        </div>

        <Tabs defaultValue="board">
          <TabsList>
            <TabsTrigger value="board">لوحة المراحل</TabsTrigger>
            <TabsTrigger value="table">عرض جدول</TabsTrigger>
          </TabsList>

          <TabsContent value="board">
            <div className="flex gap-3 overflow-x-auto pb-4">
              {woByStage.map(({ stage, orders }) => (
                <div key={stage} className="min-w-[240px] flex-shrink-0">
                  <div className="flex items-center justify-between mb-2 px-1">
                    <Badge variant="outline" className="text-xs">{orders.length}</Badge>
                    <h3 className="text-sm font-bold">{stage}</h3>
                  </div>
                  <div className="space-y-2">
                    {orders.map(wo => {
                      const linked = getLinkedItems(wo.id)
                      return (
                        <Card key={wo.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedWO(wo)}>
                          <CardContent className="p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <Badge className={getPriorityBadge(wo.priority)}>{wo.priority}</Badge>
                              <span className="font-mono text-xs text-primary">{wo.id}</span>
                            </div>
                            <p className="text-sm font-medium leading-tight">{wo.title}</p>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <Badge variant="outline" className="text-xs">{wo.type}</Badge>
                              <span>{wo.facility}</span>
                            </div>
                            <div className="flex gap-1 flex-wrap">
                              {linked.ticket && (
                                <Badge variant="outline" className="text-[10px] gap-0.5">
                                  <Link2 className="h-2.5 w-2.5" />{linked.ticket.id}
                                </Badge>
                              )}
                              {linked.safetyTasks.length > 0 && (
                                <Badge variant="outline" className="text-[10px] bg-warning/10 text-warning">
                                  <Shield className="h-2.5 w-2.5 ml-0.5" />{linked.safetyTasks.length}
                                </Badge>
                              )}
                              {linked.cleaningTasks.length > 0 && (
                                <Badge variant="outline" className="text-[10px] bg-success/10 text-success">
                                  <Sparkles className="h-2.5 w-2.5 ml-0.5" />{linked.cleaningTasks.length}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">← {wo.assignedTo}</p>
                            {wo.isRepeatFailure && (
                              <Badge variant="destructive" className="text-xs">⚠ عطل متكرر ({wo.repeatCount}x)</Badge>
                            )}
                          </CardContent>
                        </Card>
                      )
                    })}
                    {orders.length === 0 && (
                      <div className="text-center py-6 text-xs text-muted-foreground border border-dashed rounded-lg">لا توجد أوامر</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="table">
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الأمر</TableHead>
                      <TableHead className="text-right">العنوان</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">المرفق</TableHead>
                      <TableHead className="text-right">مرتبط بـ</TableHead>
                      <TableHead className="text-right">المُسنَد إليه</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredOrders.map(wo => {
                      const linked = getLinkedItems(wo.id)
                      return (
                        <TableRow key={wo.id} className="cursor-pointer" onClick={() => setSelectedWO(wo)}>
                          <TableCell className="font-mono text-primary text-xs">{wo.id}</TableCell>
                          <TableCell className="max-w-[200px]">
                            <div className="font-medium text-sm">{wo.title}</div>
                            {wo.isRepeatFailure && <Badge variant="destructive" className="text-[10px] mt-1">متكرر</Badge>}
                          </TableCell>
                          <TableCell><Badge variant="outline" className="text-xs">{wo.type}</Badge></TableCell>
                          <TableCell><Badge className={cn("text-xs", getPriorityBadge(wo.priority))}>{wo.priority}</Badge></TableCell>
                          <TableCell><Badge className={getWOStatusColor(wo.status)}>{wo.status}</Badge></TableCell>
                          <TableCell className="text-xs">{wo.facility}</TableCell>
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              {linked.ticket && <Badge variant="outline" className="text-[10px]"><Link2 className="h-3 w-3 ml-0.5" />{linked.ticket.id}</Badge>}
                              {linked.safetyTasks.length > 0 && <Badge variant="outline" className="text-[10px] bg-warning/10 text-warning"><Shield className="h-3 w-3" /></Badge>}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">{wo.assignedTo}</TableCell>
                          <TableCell className="text-xs">{formatCurrencySAR(wo.actualCost || wo.estimatedCost)}</TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setSelectedWO(wo)}
                              onAttachments={() => setAttachmentTarget(wo)}
                              printConfig={{
                                title: `أمر عمل — ${wo.id}`,
                                formCode: "F-02",
                                getContentHTML: () => buildInfoGridHTML([
                                  { label: "رقم الأمر", value: wo.id },
                                  { label: "العنوان", value: wo.title },
                                  { label: "النوع", value: wo.type },
                                  { label: "الأولوية", value: wo.priority },
                                  { label: "الحالة", value: wo.status },
                                  { label: "المرفق", value: wo.facility },
                                  { label: "المُسنَد إليه", value: wo.assignedTo },
                                  { label: "التكلفة", value: formatCurrencySAR(wo.actualCost || wo.estimatedCost) },
                                ]) + buildSignaturesHTML(["منشئ الأمر", "مسؤول التشغيل", "الفني المنفذ", "المعتمد"])
                              }}
                              hide={["edit", "delete"]}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {filteredOrders.length === 0 && (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد أوامر عمل مطابقة</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* حوار أمر عمل جديد */}
        <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Wrench className="h-5 w-5 text-primary" />
                نموذج أمر عمل صيانة (F-02)
              </DialogTitle>
            </DialogHeader>
            <NewWOForm
              woCount={workOrders.length}
              onSubmit={wo => {
                addWorkOrder(wo)
                setShowNewDialog(false)
                toast.success("تم إنشاء أمر العمل بنجاح", { description: `${wo.id} - ${wo.title}` })
              }}
              onCancel={() => setShowNewDialog(false)}
            />
          </DialogContent>
        </Dialog>

        {/* حوار تفاصيل أمر العمل */}
        <Dialog open={!!selectedWO} onOpenChange={() => setSelectedWO(null)}>
          {selectedWO && <WODetailDialog wo={selectedWO} onClose={() => setSelectedWO(null)} />}
        </Dialog>

        {/* حوار المرفقات */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={attachmentTarget ? `أمر عمل ${attachmentTarget.id}` : ""}
          attachments={woAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setWoAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />
      </div>
      </Layout>
  )
}
