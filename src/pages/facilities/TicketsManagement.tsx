// cache-bust
import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { 
  Plus, Search, AlertTriangle, Eye, Link2, Shield, Sparkles, Clock,
  FileText, User, MapPin, CheckCircle2, ArrowLeft, ArrowRight, Bell, BellRing, Timer, XCircle,
  ArrowUpCircle, Zap, ChevronLeft, Download, BarChart3, TrendingUp} from "lucide-react"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { 
  Ticket, TicketPriority, FaultCategory,
  getTicketStatusColor, getPriorityBadge, getPriorityLabel, formatDateTime
} from "@/utils/facilitiesHelpers"
import { StatCard } from "@/components/StatCard"
import { useWorkflow, SLA_LIMITS, type WorkflowNotification } from "@/contexts/WorkflowContext"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { exportTicketsCsv } from "@/utils/exportFacilitiesCsv"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { PrintShareButtons, buildInfoGridHTML, buildSignaturesHTML } from "@/components/PrintFormView"
// مكون عرض العناصر المرتبطة
function LinkedItemsBadges({ ticketId }: { ticketId: string }) {
  const { getLinkedItems } = useWorkflow()
  const linked = getLinkedItems(ticketId)




  
  return (
    <div className="flex gap-1 flex-wrap">
      {linked.workOrder && (
        <Badge variant="outline" className="text-xs gap-1 bg-primary/5">
          <Link2 className="h-3 w-3" />{linked.workOrder.id}
        </Badge>
      )}
      {linked.safetyTasks.length > 0 && (
        <Badge variant="outline" className="text-xs gap-1 bg-warning/10 text-warning">
          <Shield className="h-3 w-3" />سلامة ({linked.safetyTasks.length})
        </Badge>
      )}
      {linked.cleaningTasks.length > 0 && (
        <Badge variant="outline" className="text-xs gap-1 bg-success/10 text-success">
          <Sparkles className="h-3 w-3" />نظافة ({linked.cleaningTasks.length})
        </Badge>
      )}
    </div>
  )
}

// خريطة تدفق البلاغ
const workflowSteps = [
  { key: "استقبال", label: "استقبال البلاغ", desc: "مسؤول تشغيل المرافق", icon: FileText },
  { key: "تصنيف", label: "تسجيل وتصنيف الأولوية", desc: "مسؤول تشغيل المرافق", icon: AlertTriangle },
  { key: "إصدار أمر عمل", label: "إصدار رقم أمر عمل WO", desc: "مسؤول تشغيل المرافق", icon: FileText },
  { key: "تنفيذ", label: "تنفيذ (داخلي/مقاول)", desc: "الفني/المقاول", icon: Shield },
  { key: "فحص وتشغيل", label: "فحص وتشغيل", desc: "مسؤول تشغيل المرافق", icon: CheckCircle2 },
  { key: "إغلاق", label: "إغلاق وإشعار", desc: "مسؤول تشغيل المرافق/مشرف الوجهة", icon: CheckCircle2 },
] as const

function WorkflowTimeline({ currentStep }: { currentStep?: string }) {
  const currentIdx = workflowSteps.findIndex(s => s.key === currentStep)
  return (
    <div className="flex items-center gap-1 overflow-x-auto py-2">
      {workflowSteps.map((step, i) => {
        const isCompleted = currentIdx > i
        const isCurrent = currentIdx === i
        const Icon = step.icon
        return (
          <div key={step.key} className="flex items-center">
            <div className={cn(
              "flex flex-col items-center min-w-[90px] p-2 rounded-lg transition-all",
              isCompleted && "bg-success/10",
              isCurrent && "bg-primary/10 ring-2 ring-primary/30",
              !isCompleted && !isCurrent && "bg-muted/30"
            )}>
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold mb-1",
                isCompleted && "bg-success text-success-foreground",
                isCurrent && "bg-primary text-primary-foreground",
                !isCompleted && !isCurrent && "bg-muted text-muted-foreground"
              )}>
                {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </div>
              <span className={cn("text-[10px] text-center font-medium leading-tight", isCurrent && "text-primary")}>{step.label}</span>
              <span className="text-[9px] text-muted-foreground text-center mt-0.5">{step.desc}</span>
            </div>
            {i < workflowSteps.length - 1 && (
              <ArrowLeft className={cn("h-4 w-4 mx-0.5 shrink-0", isCompleted ? "text-success" : "text-muted-foreground/30")} />
            )}
          </div>
        )
      })}
    </div>
  )
}

// نموذج إنشاء بلاغ جديد بتبويبات
function NewTicketForm({ onSubmit, onCancel, ticketCount }: { 
  onSubmit: (ticket: Ticket) => void, onCancel: () => void, ticketCount: number 
}) {
  const [activeTab, setActiveTab] = useState("basic")
  const [formData, setFormData] = useState({
    title: "", description: "", facility: "", location: "",
    category: "عام" as FaultCategory, priority: "P2" as TicketPriority,
    source: "بلاغ إدارة" as Ticket["source"],
    impact: "", impactScope: "محدود" as "محدود" | "متوسط" | "واسع",
    reportedBy: "", reporterDepartment: "", reporterPhone: "", reporterEmployeeId: "",
    date: new Date().toISOString().split("T")[0],
    time: new Date().toTimeString().slice(0, 5),
  })

  const updateField = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const tabs = [
    { id: "basic", label: "بيانات البلاغ", icon: FileText },
    { id: "reporter", label: "بيانات المبلّغ", icon: User },
    { id: "location", label: "الموقع والتصنيف", icon: MapPin },
  ]

  const canSubmit = formData.title && formData.description && formData.facility && formData.location && formData.reportedBy

  const handleSubmit = () => {
    if (!canSubmit) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة")
      return
    }
    const ticket: Ticket = {
      id: `SR-${String(ticketCount + 1).padStart(4, "0")}`,
      formNumber: "F-01",
      title: formData.title,
      description: formData.description,
      source: formData.source,
      priority: formData.priority,
      status: "جديد",
      facility: formData.facility,
      location: formData.location,
      category: formData.category,
      reportedBy: formData.reportedBy,
      reporterDepartment: formData.reporterDepartment,
      reporterPhone: formData.reporterPhone,
      reporterEmployeeId: formData.reporterEmployeeId,
      reportedAt: new Date().toISOString(),
      dateTime: `${formData.date}T${formData.time}`,
      impact: formData.impact,
      impactScope: formData.impactScope,
      workflowStep: "استقبال",
    }
    onSubmit(ticket)
  }

  return (
    <div className="space-y-4">
      {/* رقم النموذج */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5 border border-primary/20">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-mono text-sm">F-01</Badge>
          <span className="text-sm font-bold">طلب خدمة / بلاغ صيانة (SR)</span>
        </div>
        <Badge className="bg-muted text-muted-foreground font-mono">SR-{String(ticketCount + 1).padStart(4, "0")}</Badge>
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

        {/* تبويب 1: بيانات البلاغ */}
        <TabsContent value="basic" className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label className="text-sm font-bold">عنوان البلاغ <span className="text-destructive">*</span></Label>
            <Input value={formData.title} onChange={e => updateField("title", e.target.value)} placeholder="وصف مختصر للمشكلة أو الطلب" />
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-bold">الوصف التفصيلي <span className="text-destructive">*</span></Label>
            <Textarea value={formData.description} onChange={e => updateField("description", e.target.value)} placeholder="اشرح تفاصيل المشكلة أو الطلب بدقة..." rows={3} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm font-bold">التاريخ</Label>
              <Input type="date" value={formData.date} onChange={e => updateField("date", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold">الوقت</Label>
              <Input type="time" value={formData.time} onChange={e => updateField("time", e.target.value)} />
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
              <Label className="text-sm font-bold">مصدر البلاغ</Label>
              <Select value={formData.source} onValueChange={v => updateField("source", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="بلاغ إدارة">بلاغ إدارة / قسم</SelectItem>
                  <SelectItem value="تفتيش">جولة تفتيش</SelectItem>
                  <SelectItem value="تنبيه نظام">تنبيه نظام</SelectItem>
                  <SelectItem value="PM مجدول">صيانة وقائية مجدولة</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </TabsContent>

        {/* تبويب 2: بيانات المبلّغ */}
        <TabsContent value="reporter" className="space-y-4 mt-4">
          <div className="p-3 rounded-lg bg-muted/30 border border-muted">
            <p className="text-xs text-muted-foreground mb-3">بيانات الشخص أو الجهة التي رفعت البلاغ</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label className="text-sm font-bold">اسم المبلّغ <span className="text-destructive">*</span></Label>
                <Input value={formData.reportedBy} onChange={e => updateField("reportedBy", e.target.value)} placeholder="الاسم الكامل" />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-bold">رقم الموظف</Label>
                <Input value={formData.reporterEmployeeId} onChange={e => updateField("reporterEmployeeId", e.target.value)} placeholder="مثال: EMP-0001" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-3">
              <div className="space-y-2">
                <Label className="text-sm font-bold">الإدارة / القسم</Label>
                <Input value={formData.reporterDepartment} onChange={e => updateField("reporterDepartment", e.target.value)} placeholder="مثال: إدارة تقنية المعلومات" />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-bold">رقم التواصل</Label>
                <Input value={formData.reporterPhone} onChange={e => updateField("reporterPhone", e.target.value)} placeholder="05XXXXXXXX" dir="ltr" />
              </div>
            </div>
          </div>
        </TabsContent>

        {/* تبويب 3: الموقع والتصنيف */}
        <TabsContent value="location" className="space-y-4 mt-4">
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
              <Label className="text-sm font-bold">تصنيف العطل</Label>
              <Select value={formData.category} onValueChange={v => updateField("category", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["كهرباء", "تكييف", "سباكة", "نجارة", "عام", "مصاعد", "إنذار حريق", "شبكات"] as FaultCategory[]).map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold">نطاق الأثر</Label>
              <Select value={formData.impactScope} onValueChange={v => updateField("impactScope", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="محدود">محدود (شخص/غرفة واحدة)</SelectItem>
                  <SelectItem value="متوسط">متوسط (قسم/طابق)</SelectItem>
                  <SelectItem value="واسع">واسع (مبنى كامل)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-bold">وصف الأثر والحجم</Label>
            <Textarea value={formData.impact} onChange={e => updateField("impact", e.target.value)} placeholder="ما تأثير المشكلة على العمل والموظفين؟" rows={2} />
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
          {activeTab !== "location" && (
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
            <Plus className="h-4 w-4 ml-1" /> تسجيل البلاغ
          </Button>
        </div>
      </div>
    </div>
  )
}

// حوار تفاصيل البلاغ المحسّن
function TicketDetailDialog({ ticket, onClose }: { ticket: Ticket, onClose: () => void }) {
  const { 
    convertTicketToWO, convertTicketToContractor, getLinkedItems,
    createSafetyTaskFromTicket, createCleaningTaskFromTicket, updateTicketStatus,
    escalateTicket
  } = useWorkflow()
  const linked = getLinkedItems(ticket.id)

  // تحديد خطوة التدفق الحالية من الحالة
  const getCurrentStep = () => {
    if (ticket.workflowStep) return ticket.workflowStep
    switch (ticket.status) {
      case "جديد": return "استقبال"
      case "قيد التشخيص": return "تصنيف"
      case "محول لأمر عمل": return "إصدار أمر عمل"
      case "محول لمقاول": return "تنفيذ"
      case "مغلق": return "إغلاق"
      default: return "استقبال"
    }
  }

  return (
    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
      <DialogHeader>
        <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant="outline" className="font-mono">{ticket.formNumber || "F-01"}</Badge>
            <span className="font-mono text-primary">{ticket.id}</span>
            <Badge className={getPriorityBadge(ticket.priority)}>{ticket.priority} - {getPriorityLabel(ticket.priority)}</Badge>
            <Badge className={getTicketStatusColor(ticket.status)}>{ticket.status}</Badge>
          </div>
          <PrintShareButtons
            title={`بلاغ صيانة — ${ticket.id}`}
            formCode={ticket.formNumber || "F-01"}
            getPrintContent={() => buildInfoGridHTML([
              { label: "رقم البلاغ", value: ticket.id },
              { label: "العنوان", value: ticket.title },
              { label: "المرفق", value: ticket.facility },
              { label: "الموقع", value: ticket.location },
              { label: "التصنيف", value: ticket.category },
              { label: "الأولوية", value: `${ticket.priority} - ${getPriorityLabel(ticket.priority)}` },
              { label: "الحالة", value: ticket.status },
              { label: "المُبلّغ", value: ticket.reportedBy },
              { label: "تاريخ البلاغ", value: formatDateTime(ticket.reportedAt) },
            ]) + `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:2">${ticket.description}</p></div>` +
            buildSignaturesHTML(["مقدم البلاغ", "مسؤول التشغيل", "الفني المنفذ", "مشرف المرافق"])}
          />
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-4">
        {/* خريطة التدفق */}
        <Card className="border-primary/10">
          <CardContent className="p-3">
            <h4 className="text-xs font-bold text-muted-foreground mb-2">خريطة تدفق البلاغ</h4>
            <WorkflowTimeline currentStep={getCurrentStep()} />
          </CardContent>
        </Card>

        {/* بيانات البلاغ */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">العنوان</span>
            <p className="font-bold">{ticket.title}</p>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">المرفق</span>
            <p className="font-medium">{ticket.facility}</p>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">الموقع</span>
            <p className="font-medium">{ticket.location}</p>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">التصنيف</span>
            <Badge variant="outline">{ticket.category}</Badge>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">المصدر</span>
            <p className="font-medium">{ticket.source}</p>
          </div>
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">التاريخ</span>
            <p className="font-medium">{formatDateTime(ticket.reportedAt)}</p>
          </div>
        </div>

        <div className="p-3 rounded-lg bg-muted/30 border">
          <p className="text-xs font-bold mb-1">الوصف التفصيلي:</p>
          <p className="text-sm">{ticket.description}</p>
        </div>

        {ticket.impact && (
          <div className="p-3 rounded-lg bg-warning/5 border border-warning/20">
            <p className="text-xs font-bold mb-1 text-warning">الأثر:</p>
            <p className="text-sm">{ticket.impact}</p>
            {ticket.impactScope && <Badge variant="outline" className="mt-1 text-[10px]">نطاق: {ticket.impactScope}</Badge>}
          </div>
        )}

        {/* بيانات المبلّغ */}
        <Card className="bg-muted/20">
          <CardContent className="p-3">
            <h4 className="text-xs font-bold text-muted-foreground mb-2 flex items-center gap-1">
              <User className="h-3.5 w-3.5" /> بيانات المبلّغ
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
              <div><span className="text-xs text-muted-foreground">الاسم:</span> <span className="font-medium">{ticket.reportedBy}</span></div>
              {ticket.reporterDepartment && <div><span className="text-xs text-muted-foreground">الإدارة:</span> <span className="font-medium">{ticket.reporterDepartment}</span></div>}
              {ticket.reporterEmployeeId && <div><span className="text-xs text-muted-foreground">رقم الموظف:</span> <span className="font-mono text-xs">{ticket.reporterEmployeeId}</span></div>}
              {ticket.reporterPhone && <div><span className="text-xs text-muted-foreground">التواصل:</span> <span className="font-mono text-xs" dir="ltr">{ticket.reporterPhone}</span></div>}
            </div>
          </CardContent>
        </Card>

        {/* الاعتمادات */}
        {(ticket.receivedBy || ticket.reviewedBy || ticket.approvedBy) && (
          <Card className="bg-success/5 border-success/20">
            <CardContent className="p-3">
              <h4 className="text-xs font-bold text-muted-foreground mb-2">الاعتمادات والتواقيع</h4>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {ticket.receivedBy && <div className="p-2 rounded bg-background"><span className="text-muted-foreground">الاستقبال:</span><br/><span className="font-medium">{ticket.receivedBy}</span></div>}
                {ticket.reviewedBy && <div className="p-2 rounded bg-background"><span className="text-muted-foreground">المراجعة:</span><br/><span className="font-medium">{ticket.reviewedBy}</span></div>}
                {ticket.approvedBy && <div className="p-2 rounded bg-background"><span className="text-muted-foreground">الاعتماد:</span><br/><span className="font-medium">{ticket.approvedBy}</span></div>}
              </div>
            </CardContent>
          </Card>
        )}

        {/* العناصر المرتبطة */}
        {(linked.workOrder || linked.safetyTasks.length > 0 || linked.cleaningTasks.length > 0) && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-4 space-y-3">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Link2 className="h-4 w-4 text-primary" /> العناصر المرتبطة
              </h4>
              {linked.workOrder && (
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="bg-background">أمر عمل</Badge>
                  <span className="font-mono text-primary font-bold">{linked.workOrder.id}</span>
                  <Badge className={getPriorityBadge(linked.workOrder.priority)}>{linked.workOrder.status}</Badge>
                </div>
              )}
              {linked.safetyTasks.map(st => (
                <div key={st.id} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
                    <Shield className="h-3 w-3 ml-1" />سلامة
                  </Badge>
                  <span className="font-mono text-xs">{st.id}</span>
                  <span className="text-xs">{st.description}</span>
                </div>
              ))}
              {linked.cleaningTasks.map(ct => (
                <div key={ct.id} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                    <Sparkles className="h-3 w-3 ml-1" />نظافة
                  </Badge>
                  <span className="font-mono text-xs">{ct.id}</span>
                  <span className="text-xs">{ct.description}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* حالة التصعيد */}
        {ticket.isEscalated && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-3">
              <h4 className="text-xs font-bold text-destructive mb-2 flex items-center gap-1">
                <ArrowUpCircle className="h-3.5 w-3.5" /> حالة التصعيد (المستوى {ticket.escalationLevel})
              </h4>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-muted-foreground">مُصعَّد إلى:</span> <span className="font-bold">{ticket.escalatedTo}</span></div>
                <div><span className="text-muted-foreground">تاريخ التصعيد:</span> <span className="font-medium">{ticket.escalatedAt ? formatDateTime(ticket.escalatedAt) : "-"}</span></div>
                {ticket.escalationReason && (
                  <div className="col-span-2"><span className="text-muted-foreground">السبب:</span> <span className="font-medium">{ticket.escalationReason}</span></div>
                )}
              </div>
              <div className="flex gap-1 mt-2">
                {[1, 2, 3].map(lvl => (
                  <div key={lvl} className={cn(
                    "flex-1 h-1.5 rounded-full",
                    (ticket.escalationLevel ?? 0) >= lvl ? "bg-destructive" : "bg-muted"
                  )} />
                ))}
              </div>
              <div className="flex justify-between text-[9px] text-muted-foreground mt-0.5">
                <span>مشرف</span><span>مدير</span><span>مدير عام</span>
              </div>
            </CardContent>
          </Card>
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

        {/* أزرار الإجراءات */}
        <Separator />
        <div className="flex gap-2 flex-wrap">
          {ticket.status !== "محول لأمر عمل" && ticket.status !== "مغلق" && (
            <Button className="btn-primary" onClick={() => { convertTicketToWO(ticket.id); onClose() }}>
              <FileText className="h-4 w-4 ml-1" /> تحويل لأمر عمل
            </Button>
          )}
          {ticket.status !== "محول لمقاول" && ticket.status !== "مغلق" && (
            <Button variant="outline" onClick={() => { convertTicketToContractor(ticket.id); onClose() }}>تحويل لمقاول</Button>
          )}
          {ticket.status !== "مغلق" && (ticket.escalationLevel ?? 0) < 3 && (
            <Button variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive/10" onClick={() => {
              escalateTicket(ticket.id, "تصعيد يدوي من قبل المستخدم")
            }}>
              <ArrowUpCircle className="h-4 w-4 ml-1" /> تصعيد
            </Button>
          )}
          {ticket.status !== "مغلق" && (
            <>
              <Button variant="outline" className="border-warning/30 text-warning hover:bg-warning/10" onClick={() => {
                createSafetyTaskFromTicket(ticket.id, `فحص سلامة: ${ticket.title}`)
              }}>
                <Shield className="h-4 w-4 ml-1" /> مهمة سلامة
              </Button>
              <Button variant="outline" className="border-success/30 text-success hover:bg-success/10" onClick={() => {
                createCleaningTaskFromTicket(ticket.id, `تنظيف: ${ticket.title}`)
              }}>
                <Sparkles className="h-4 w-4 ml-1" /> مهمة نظافة
              </Button>
            </>
          )}
          {ticket.status !== "مغلق" && ticket.status !== "جديد" && (
            <Button variant="destructive" onClick={() => { updateTicketStatus(ticket.id, "مغلق"); onClose() }}>إغلاق البلاغ</Button>
          )}
          {ticket.status === "جديد" && (
            <Button variant="secondary" onClick={() => { updateTicketStatus(ticket.id, "قيد التشخيص"); onClose() }}>بدء التشخيص</Button>
          )}
        </div>
      </div>
    </DialogContent>
  )
}

export default function TicketsManagement() {
  const { tickets, addTicket, getLinkedItems, notifications, markNotificationRead, markAllNotificationsRead, getUnreadCount, getSLAAlerts, escalateTicket, autoEscalateOverdue } = useWorkflow()
  
  const [search, setSearch] = useState("")
  const [filterPriority, setFilterPriority] = useState<string>("all")
  const [filterStatus, setFilterStatus] = useState<string>("all")
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null)
  const [showNewDialog, setShowNewDialog] = useState(false)
  const [attachmentTarget, setAttachmentTarget] = useState<Ticket | null>(null)
  const [ticketAttachments, setTicketAttachments] = useState<Record<string, AttachmentInfo[]>>({})

  const filtered = useMemo(() => tickets.filter(t => {
    const matchSearch = t.title.includes(search) || t.id.includes(search) || t.facility.includes(search)
    const matchPriority = filterPriority === "all" || t.priority === filterPriority
    const matchStatus = filterStatus === "all" || t.status === filterStatus
    return matchSearch && matchPriority && matchStatus
  }), [tickets, search, filterPriority, filterStatus])

  const stats = useMemo(() => ({
    total: tickets.length,
    open: tickets.filter(t => t.status !== "مغلق").length,
    p1: tickets.filter(t => t.priority === "P1" && t.status !== "مغلق").length,
    avgAge: "2.3 يوم",
  }), [tickets])

  const slaAlerts = getSLAAlerts()
  const unreadCount = getUnreadCount()

  return (
    <Layout title="إدارة البلاغات والتذاكر" subtitle="استقبال وتصنيف ومتابعة بلاغات المرافق وطلبات الخدمة (F-01)">
      <div className="space-y-6">
        {/* الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="إجمالي البلاغات" value={stats.total} icon={FileText} variant="blue" />
          <StatCard title="بلاغات مفتوحة" value={stats.open} icon={AlertTriangle} variant="yellow" />
          <StatCard title="طوارئ (P1)" value={stats.p1} icon={AlertTriangle} variant="peach"
            trend={stats.p1 > 0 ? { value: "تتطلب تدخل فوري", isPositive: false } : undefined} />
          <StatCard title="تنبيهات SLA" value={slaAlerts.length} icon={Timer} variant="peach"
            trend={slaAlerts.filter(a => a.isBreached).length > 0 ? { value: `${slaAlerts.filter(a => a.isBreached).length} تجاوز`, isPositive: false } : undefined} />
          <StatCard title="متوسط العمر" value={stats.avgAge} icon={Clock} variant="green" />
        </div>

        {/* تنبيهات SLA */}
        {slaAlerts.length > 0 && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Timer className="h-5 w-5 text-destructive" />
                  <h3 className="font-bold text-sm text-destructive">تنبيهات مستوى الخدمة SLA ({slaAlerts.length})</h3>
                </div>
                <Button
                  variant="destructive"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => {
                    const count = autoEscalateOverdue()
                    if (count === 0) toast.info("لا توجد بلاغات تحتاج تصعيد حالياً")
                  }}
                >
                  <Zap className="h-3.5 w-3.5" /> تصعيد تلقائي للمتأخرة
                </Button>
              </div>
              <div className="space-y-2">
                {slaAlerts.map(alert => {
                  const escalationLevel = alert.ticket.escalationLevel ?? 0
                  return (
                    <div key={alert.ticket.id} className={cn(
                      "flex items-center justify-between text-xs px-3 py-2.5 rounded-lg",
                      alert.isBreached ? "bg-destructive/10 border border-destructive/20" : "bg-warning/10 border border-warning/20"
                    )}>
                      <div className="flex items-center gap-2">
                        {alert.isBreached ? <XCircle className="h-4 w-4 text-destructive" /> : <AlertTriangle className="h-4 w-4 text-warning" />}
                        <span className="font-mono font-bold">{alert.ticket.id}</span>
                        <span className="font-medium">{alert.ticket.title}</span>
                        {alert.ticket.isEscalated && (
                          <Badge variant="outline" className="text-[10px] border-destructive/50 text-destructive gap-0.5">
                            <ArrowUpCircle className="h-3 w-3" /> مستوى {escalationLevel}
                            {alert.ticket.escalatedTo && ` → ${alert.ticket.escalatedTo}`}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={cn("text-[10px]", alert.isBreached ? "border-destructive/50 text-destructive" : "border-warning/50 text-warning")}>
                          {alert.type === "response" ? "استجابة" : "حل"}: {alert.hoursElapsed}س / {alert.slaLimit}س
                        </Badge>
                        <Badge className={cn("text-[10px]", getPriorityBadge(alert.ticket.priority))}>{alert.ticket.priority}</Badge>
                        {alert.isBreached && <Badge variant="destructive" className="text-[10px]">تجاوز!</Badge>}
                        {alert.isBreached && escalationLevel < 3 && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-[10px] border-destructive/30 text-destructive hover:bg-destructive/10"
                            onClick={() => escalateTicket(alert.ticket.id)}
                          >
                            <ArrowUpCircle className="h-3 w-3 ml-0.5" /> تصعيد
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* شريط الأدوات */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالعنوان أو الرقم أو المرفق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="w-[130px]"><SelectValue placeholder="الأولوية" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="P1">P1 طوارئ</SelectItem>
              <SelectItem value="P2">P2 مستعجل</SelectItem>
              <SelectItem value="P3">P3 عادي</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[150px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="جديد">جديد</SelectItem>
              <SelectItem value="قيد التشخيص">قيد التشخيص</SelectItem>
              <SelectItem value="محول لأمر عمل">محول لأمر عمل</SelectItem>
              <SelectItem value="محول لمقاول">محول لمقاول</SelectItem>
              <SelectItem value="مغلق">مغلق</SelectItem>
            </SelectContent>
          </Select>

          {/* مركز الإشعارات */}
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon" className="relative">
                {unreadCount > 0 ? <BellRing className="h-4 w-4 text-destructive" /> : <Bell className="h-4 w-4" />}
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">{unreadCount}</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-96 p-0" align="end" dir="rtl">
              <div className="flex items-center justify-between p-3 border-b">
                <h4 className="font-bold text-sm flex items-center gap-1">
                  <Bell className="h-4 w-4" /> الإشعارات ({notifications.length})
                </h4>
                {unreadCount > 0 && (
                  <Button variant="ghost" size="sm" className="text-xs h-7" onClick={markAllNotificationsRead}>
                    تعليم الكل كمقروء
                  </Button>
                )}
              </div>
              <ScrollArea className="max-h-[350px]">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">لا توجد إشعارات</div>
                ) : (
                  notifications.slice(0, 20).map(n => (
                    <div
                      key={n.id}
                      className={cn(
                        "px-3 py-2.5 border-b last:border-0 cursor-pointer hover:bg-muted/50 transition-colors",
                        !n.read && "bg-primary/5"
                      )}
                      onClick={() => markNotificationRead(n.id)}
                    >
                      <div className="flex items-start gap-2">
                        <div className={cn(
                          "mt-0.5 w-2 h-2 rounded-full shrink-0",
                          n.severity === "critical" && "bg-destructive",
                          n.severity === "warning" && "bg-warning",
                          n.severity === "info" && "bg-primary",
                        )} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold">{n.title}</span>
                            {!n.read && <Badge className="text-[8px] h-4 bg-primary">جديد</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{n.message}</p>
                          <span className="text-[10px] text-muted-foreground">{formatDateTime(n.timestamp)}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
            </PopoverContent>
          </Popover>

          <Button variant="outline" size="sm" onClick={() => { exportTicketsCsv(filtered, "tickets-export"); toast.success("تم تصدير CSV") }}>
            <Download className="h-4 w-4 ml-1" /> تصدير CSV
          </Button>
          <Button className="btn-primary" onClick={() => setShowNewDialog(true)}>
            <Plus className="h-4 w-4 ml-1" /> بلاغ جديد (F-01)
          </Button>
        </div>

        {/* جدول البلاغات */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الرقم</TableHead>
                  <TableHead className="text-right">العنوان</TableHead>
                  <TableHead className="text-right">المرفق</TableHead>
                  <TableHead className="text-right">التصنيف</TableHead>
                  <TableHead className="text-right">الأولوية</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">مرتبط بـ</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">إجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(t => (
                  <TableRow key={t.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedTicket(t)}>
                    <TableCell className="font-mono text-primary font-medium text-xs">{t.id}</TableCell>
                    <TableCell className="max-w-[200px]">
                      <div className="font-medium text-sm">{t.title}</div>
                      <div className="text-xs text-muted-foreground truncate">{t.description}</div>
                    </TableCell>
                    <TableCell className="text-sm">{t.facility}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{t.category}</Badge></TableCell>
                    <TableCell><Badge className={cn("text-xs", getPriorityBadge(t.priority))}>{t.priority} - {getPriorityLabel(t.priority)}</Badge></TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Badge className={getTicketStatusColor(t.status)}>{t.status}</Badge>
                        {t.isEscalated && (
                          <Badge variant="outline" className="text-[9px] border-destructive/40 text-destructive gap-0.5">
                            <ArrowUpCircle className="h-2.5 w-2.5" />{t.escalationLevel}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell><LinkedItemsBadges ticketId={t.id} /></TableCell>
                    <TableCell className="text-xs">{formatDateTime(t.reportedAt)}</TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setSelectedTicket(t)}
                        onAttachments={() => setAttachmentTarget(t)}
                        onDelete={() => {
                          if (confirm(`هل تريد حذف البلاغ ${t.id}؟`)) {
                            toast.success(`تم حذف البلاغ ${t.id}`)
                          }
                        }}
                        printConfig={{
                          title: `بلاغ صيانة — ${t.id}`,
                          formCode: t.formNumber || "F-01",
                          getContentHTML: () => buildInfoGridHTML([
                            { label: "رقم البلاغ", value: t.id },
                            { label: "العنوان", value: t.title },
                            { label: "المرفق", value: t.facility },
                            { label: "الموقع", value: t.location },
                            { label: "التصنيف", value: t.category },
                            { label: "الأولوية", value: `${t.priority} - ${getPriorityLabel(t.priority)}` },
                            { label: "الحالة", value: t.status },
                            { label: "المُبلّغ", value: t.reportedBy },
                            { label: "تاريخ البلاغ", value: formatDateTime(t.reportedAt) },
                          ]) + `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:2">${t.description}</p></div>` +
                          buildSignaturesHTML(["مقدم البلاغ", "مسؤول التشغيل", "الفني المنفذ", "مشرف المرافق"])
                        }}
                        hide={["edit"]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد بلاغات مطابقة</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* حوار بلاغ جديد */}
        <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                نموذج طلب خدمة / بلاغ صيانة (F-01)
              </DialogTitle>
            </DialogHeader>
            <NewTicketForm
              ticketCount={tickets.length}
              onSubmit={ticket => {
                addTicket(ticket)
                setShowNewDialog(false)
                toast.success("تم تسجيل البلاغ بنجاح", { description: `${ticket.id} - ${ticket.title}` })
              }}
              onCancel={() => setShowNewDialog(false)}
            />
          </DialogContent>
        </Dialog>

        {/* حوار تفاصيل البلاغ */}
        <Dialog open={!!selectedTicket} onOpenChange={() => setSelectedTicket(null)}>
          {selectedTicket && <TicketDetailDialog ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />}
        </Dialog>

        {/* حوار المرفقات */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={attachmentTarget ? `بلاغ ${attachmentTarget.id}` : ""}
          attachments={ticketAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setTicketAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />
      </div>
      </Layout>
  )
}
