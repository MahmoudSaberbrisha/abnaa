import { useState, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Switch } from "@/components/ui/switch"
import {
  Coffee, Plus, Search, Sparkles, Loader2, Clock, Printer,
  CheckCircle2, XCircle, Star, Package, Edit,
  ArrowLeft, Stamp, Play, Lock, FilePlus2, Wand2, BarChart3,
  Send, FileText, ClipboardCheck, TrendingUp, AlertCircle, UserCheck
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"
import { cn } from "@/lib/utils"
import {
  useHospitalityRequests, useCreateHospitalityRequest, useUpdateHospitalityRequest,
  useServicesAI,
  type HospitalityRequest,
} from "@/hooks/useServicesData"
import { toast } from "@/components/ui/sonner"
import ReactMarkdown from "react-markdown"

// ─── Hospitality Items Catalog (removed - charity context, no food/meals) ───

// ─── Workflow Stages ───
const workflowStages = [
  { key: "create", label: "إنشاء الطلب", icon: FilePlus2, description: "تقديم طلب ضيافة جديد" },
  { key: "review", label: "مراجعة الطلب", icon: Search, description: "مراجعة المتطلبات والكميات" },
  { key: "approve", label: "اعتماد الطلب", icon: Stamp, description: "اعتماد من المسؤول المختص" },
  { key: "prepare", label: "تحضير الطلب", icon: Play, description: "تجهيز وتحضير الضيافة" },
  { key: "deliver", label: "توصيل الضيافة", icon: CheckCircle2, description: "توصيل للموقع المطلوب" },
  { key: "close", label: "إغلاق الطلب", icon: Lock, description: "تأكيد الاستلام وإقفال الطلب" },
]

const allStatuses = ["جديد", "قيد المراجعة", "معتمد", "قيد التحضير", "تم التوصيل", "مكتمل", "ملغى"]

function getActiveStageFromStatus(status: string): string {
  const map: Record<string, string> = {
    "جديد": "create", "قيد المراجعة": "review", "معتمد": "approve",
    "قيد التحضير": "prepare", "تم التوصيل": "deliver", "مكتمل": "close",
  }
  return map[status] || "create"
}

function getNextStatus(current: string): string | null {
  const flow: Record<string, string> = {
    "جديد": "قيد المراجعة", "قيد المراجعة": "معتمد", "معتمد": "قيد التحضير",
    "قيد التحضير": "تم التوصيل", "تم التوصيل": "مكتمل",
  }
  return flow[current] || null
}

function getNextStatusLabel(current: string): string | null {
  const map: Record<string, string> = {
    "جديد": "إرسال للمراجعة", "قيد المراجعة": "اعتماد الطلب", "معتمد": "بدء التحضير",
    "قيد التحضير": "تأكيد التوصيل", "تم التوصيل": "إغلاق الطلب",
  }
  return map[current] || null
}

function getNextStatusIcon(current: string) {
  const map: Record<string, typeof Send> = {
    "جديد": Send, "قيد المراجعة": Stamp, "معتمد": Play,
    "قيد التحضير": CheckCircle2, "تم التوصيل": Lock,
  }
  return map[current] || Send
}

const statusColor = (s: string) => {
  switch (s) {
    case "جديد": return "bg-blue-500/10 text-blue-600 border-blue-500/20"
    case "قيد المراجعة": return "bg-amber-500/10 text-amber-600 border-amber-500/20"
    case "معتمد": return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
    case "قيد التحضير": return "bg-orange-500/10 text-orange-600 border-orange-500/20"
    case "تم التوصيل": return "bg-primary/10 text-primary border-primary/20"
    case "مكتمل": return "bg-emerald-500/10 text-emerald-700 border-emerald-500/30"
    case "ملغى": return "bg-destructive/10 text-destructive border-destructive/20"
    default: return "bg-muted text-muted-foreground border-border"
  }
}

// ─── Workflow Map Component ───
function HospitalityWorkflowMap({ currentStatus }: { currentStatus: string }) {
  const activeKey = getActiveStageFromStatus(currentStatus)
  const activeIndex = workflowStages.findIndex(s => s.key === activeKey)

  return (
    <div className="bg-card border border-border rounded-xl p-4 mb-2">
      <h3 className="text-xs font-bold text-muted-foreground mb-3">مسار تدفق العمل — دورة حياة طلب الضيافة</h3>
      <div className="flex items-center gap-1 overflow-x-auto pb-2">
        {workflowStages.map((stage, i) => {
          const Icon = stage.icon
          const isActive = stage.key === activeKey
          const isPast = activeIndex >= 0 && i < activeIndex

          return (
            <div key={stage.key} className="flex items-center">
              <div className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all duration-200 min-w-[90px] relative group",
                isActive && "bg-primary/10 border-2 border-primary shadow-sm",
                isPast && !isActive && "bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800",
                !isActive && !isPast && "border border-transparent"
              )}>
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                  isActive && "bg-primary text-primary-foreground animate-pulse",
                  isPast && !isActive && "bg-emerald-500 text-white",
                  !isActive && !isPast && "bg-muted text-muted-foreground"
                )}>
                  {isPast && !isActive ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <span className={cn(
                  "text-[10px] font-medium text-center leading-tight",
                  isActive ? "text-primary font-bold" : isPast ? "text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"
                )}>{stage.label}</span>
                <span className="hidden group-hover:block absolute -bottom-6 text-[9px] text-muted-foreground whitespace-nowrap z-10 bg-popover px-2 py-0.5 rounded shadow-sm border">{stage.description}</span>
              </div>
              {i < workflowStages.length - 1 && (
                <ArrowLeft className={cn("h-3 w-3 mx-0.5 shrink-0", isPast ? "text-emerald-500" : "text-muted-foreground/30")} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── New Request Form Dialog ───
function NewRequestDialog({
  open, onOpenChange, onSubmit, isPending
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (data: any) => void
  isPending: boolean
}) {
  const [requestType, setRequestType] = useState("ضيافة اجتماع")
  const [persons, setPersons] = useState("10")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [time, setTime] = useState("")
  const [location, setLocation] = useState("")
  const [instructions, setInstructions] = useState("")
  const [requester, setRequester] = useState("")
  const [department, setDepartment] = useState("")
  const [phone, setPhone] = useState("")
  const [needSetup, setNeedSetup] = useState(false)
  const [setupNotes, setSetupNotes] = useState("")

  const handleAIFill = (fields: Record<string, string>) => {
    if (fields.request_type) setRequestType(fields.request_type)
    if (fields.quantity_persons) setPersons(fields.quantity_persons)
    if (fields.delivery_location) setLocation(fields.delivery_location)
    if (fields.special_instructions) setInstructions(fields.special_instructions)
    if (fields.requested_by) setRequester(fields.requested_by)
    if (fields.department) setDepartment(fields.department)
    if (fields.phone) setPhone(fields.phone)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!requestType || !date || !persons) {
      toast.error("يرجى تعبئة الحقول المطلوبة")
      return
    }
    onSubmit({
      request_type: requestType,
      quantity_persons: parseInt(persons) || 1,
      delivery_date: date,
      delivery_time: time || undefined,
      delivery_location: location || undefined,
      estimated_cost: 0,
      special_instructions: [
        instructions,
        requester ? `مقدم الطلب: ${requester}` : "",
        department ? `القسم: ${department}` : "",
        phone ? `الجوال: ${phone}` : "",
        needSetup && setupNotes ? `تجهيزات: ${setupNotes}` : "",
      ].filter(Boolean).join(" | "),
      items: [],
    })
  }

  const reset = () => {
    setRequestType("ضيافة اجتماع"); setPersons("10")
    setDate(new Date().toISOString().split("T")[0]); setTime(""); setLocation("")
    setInstructions(""); setRequester(""); setDepartment(""); setPhone("")
    setNeedSetup(false); setSetupNotes("")
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v) }}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Coffee className="h-5 w-5 text-primary" /> طلب ضيافة جديد
            </span>
            <FormAIAssistant
              formType="event_booking"
              context={{ serviceType: "ضيافة", requestType, persons }}
              onFillFields={handleAIFill}
              variant="header"
              label="تعبئة ذكية"
            />
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(90vh-140px)]">
          <form id="hospitality-form" onSubmit={handleSubmit} className="space-y-4 px-1">
            <Tabs defaultValue="basic" className="w-full" dir="rtl">
              <FormTabs
                tabs={[
                  { id: "basic", label: "البيانات الأساسية", icon: FileText },
                  { id: "logistics", label: "اللوجستيات والتجهيزات", icon: Package },
                ]}
                activeTab={"basic"}
                onTabChange={() => {}}
              />

              <TabsContent value="basic" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>عدد الأشخاص <span className="text-destructive">*</span></Label>
                    <Input type="number" value={persons} onChange={e => setPersons(e.target.value)} min={1} />
                  </div>
                  <div className="space-y-2">
                    <Label>نوع الضيافة <span className="text-destructive">*</span></Label>
                    <Select value={requestType} onValueChange={setRequestType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ضيافة اجتماع">☕ ضيافة اجتماع</SelectItem>
                        <SelectItem value="ضيافة فعالية">🎉 ضيافة فعالية</SelectItem>
                        <SelectItem value="ضيافة زوار">👥 ضيافة زوار</SelectItem>
                        <SelectItem value="ضيافة تدريب">📋 ضيافة تدريب</SelectItem>
                        <SelectItem value="أخرى">📎 أخرى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>وقت التوصيل</Label>
                    <Input type="time" value={time} onChange={e => setTime(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>تاريخ التوصيل <span className="text-destructive">*</span></Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>مقدم الطلب</Label>
                    <Input value={requester} onChange={e => setRequester(e.target.value)} placeholder="الاسم الكامل" />
                  </div>
                  <div className="space-y-2">
                    <Label>القسم / الإدارة</Label>
                    <Select value={department} onValueChange={setDepartment}>
                      <SelectTrigger><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                      <SelectContent>
                        {["الإدارة العامة", "الموارد البشرية", "تقنية المعلومات", "المالية", "التسويق", "العمليات", "الشؤون القانونية", "خدمة العملاء"].map(d => (
                          <SelectItem key={d} value={d}>{d}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>رقم الجوال</Label>
                  <Input value={phone} onChange={e => setPhone(e.target.value)} placeholder="05xxxxxxxx" dir="ltr" className="text-start" />
                </div>
              </TabsContent>

              <TabsContent value="logistics" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>موقع التوصيل</Label>
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger><SelectValue placeholder="اختر الموقع" /></SelectTrigger>
                    <SelectContent>
                      {["قاعة الاجتماعات A", "قاعة الاجتماعات B", "قاعة التدريب", "المكتب التنفيذي", "صالة الاستقبال", "القاعة الرئيسية", "غرفة المؤتمرات", "الطابق الثاني - جناح VIP"].map(l => (
                        <SelectItem key={l} value={l}>{l}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-[1fr_auto] items-center p-3 rounded-lg border gap-3">
                  <Label className="text-sm">هل يحتاج تجهيزات خاصة؟</Label>
                  <Switch checked={needSetup} onCheckedChange={setNeedSetup} />
                </div>
                {needSetup && (
                  <div className="space-y-2">
                    <Label>وصف التجهيزات</Label>
                    <Textarea value={setupNotes} onChange={e => setSetupNotes(e.target.value)} placeholder="مثال: ترتيب طاولة U-Shape، تغطية بيضاء، أزهار..." rows={2} />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>ملاحظات إضافية</Label>
                  <Textarea value={instructions} onChange={e => setInstructions(e.target.value)} placeholder="أي ملاحظات أو تعليمات خاصة..." rows={2} />
                </div>
              </TabsContent>
            </Tabs>
          </form>
        </ScrollArea>

        <DialogFooter>
          <Button type="submit" form="hospitality-form" className="w-full gap-2" disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            إنشاء طلب الضيافة
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Rating Component ───
function RatingStars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <Star
          key={s}
          className={cn(
            "h-5 w-5 transition-colors",
            s <= value ? "text-amber-500 fill-amber-500" : "text-muted-foreground/30",
            onChange && "cursor-pointer hover:text-amber-400"
          )}
          onClick={() => onChange?.(s)}
        />
      ))}
    </div>
  )
}

// ─── Edit Request Dialog ───
function EditRequestDialog({
  request, open, onOpenChange, onSave, isPending
}: {
  request: HospitalityRequest | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onSave: (data: any) => void
  isPending: boolean
}) {
  const [type, setType] = useState("")
  const [persons, setPersons] = useState("")
  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const [location, setLocation] = useState("")
  
  const [instructions, setInstructions] = useState("")

  useState(() => {
    if (request) {
      setType(request.request_type)
      setPersons(String(request.quantity_persons))
      setDate(request.delivery_date)
      setTime(request.delivery_time || "")
      setLocation(request.delivery_location || "")
      
      setInstructions(request.special_instructions || "")
    }
  })

  if (!request) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Edit className="h-5 w-5 text-primary" /> تعديل الطلب {request.request_number}</DialogTitle>
        </DialogHeader>
        <form onSubmit={e => {
          e.preventDefault()
          onSave({
            id: request.id,
            request_type: type,
            quantity_persons: parseInt(persons) || 1,
            delivery_date: date,
            delivery_time: time || undefined,
            delivery_location: location || undefined,
            
            special_instructions: instructions || undefined,
          })
        }} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>نوع الضيافة</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["ضيافة اجتماع", "ضيافة فعالية", "ضيافة زوار", "ضيافة تدريب", "وجبات رسمية", "بوفيه مفتوح", "أخرى"].map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>عدد الأشخاص</Label>
              <Input type="number" value={persons} onChange={e => setPersons(e.target.value)} min={1} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>التاريخ</Label><Input type="date" value={date} onChange={e => setDate(e.target.value)} /></div>
            <div className="space-y-2"><Label>الوقت</Label><Input type="time" value={time} onChange={e => setTime(e.target.value)} /></div>
          </div>
          <div className="space-y-2"><Label>موقع التوصيل</Label><Input value={location} onChange={e => setLocation(e.target.value)} /></div>
          <div className="space-y-2"><Label>تعليمات خاصة</Label><Textarea value={instructions} onChange={e => setInstructions(e.target.value)} rows={2} /></div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <CheckCircle2 className="h-4 w-4 ml-1" />}
            حفظ التعديلات
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Rating Dialog ───
function RatingDialog({
  request, open, onOpenChange, onSave, isPending
}: {
  request: HospitalityRequest | null
  open: boolean
  onOpenChange: (v: boolean) => void
  onSave: (data: { id: string; rating: number; feedback: string }) => void
  isPending: boolean
}) {
  const [rating, setRating] = useState(0)
  const [feedback, setFeedback] = useState("")

  if (!request) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Star className="h-5 w-5 text-amber-500" /> تقييم الخدمة</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">كيف تقيّم جودة الضيافة؟</p>
            <div className="flex justify-center">
              <RatingStars value={rating} onChange={setRating} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>ملاحظات (اختياري)</Label>
            <Textarea value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="ملاحظاتك تساعدنا على التحسين..." rows={3} />
          </div>
          <Button className="w-full" disabled={!rating || isPending} onClick={() => {
            onSave({ id: request.id, rating, feedback })
          }}>
            {isPending ? <Loader2 className="h-4 w-4 animate-spin ml-1" /> : <Send className="h-4 w-4 ml-1" />}
            إرسال التقييم
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Print Function ───
function printRequest(req: HospitalityRequest) {
  const w = window.open("", "_blank")
  if (!w) return
  w.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="UTF-8">
    <title>طلب ضيافة - ${req.request_number}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;max-width:700px;margin:0 auto;color:#1a1a1a}
    h1{font-size:20px;border-bottom:3px solid #2563eb;padding-bottom:8px;color:#2563eb}
    table{width:100%;border-collapse:collapse;margin:16px 0}td,th{border:1px solid #ddd;padding:8px;text-align:right;font-size:13px}
    th{background:#f3f4f6;font-weight:bold}.badge{display:inline-block;padding:2px 10px;border-radius:12px;font-size:11px;background:#dbeafe;color:#1d4ed8}
    .footer{margin-top:40px;border-top:1px solid #eee;padding-top:12px;font-size:11px;color:#888;text-align:center}
    @media print{body{padding:20px}}</style></head><body>
    <h1>☕ طلب ضيافة — ${req.request_number}</h1>
    <table><tr><th>نوع الضيافة</th><td>${req.request_type}</td><th>الحالة</th><td><span class="badge">${req.status}</span></td></tr>
    <tr><th>عدد الأشخاص</th><td>${req.quantity_persons}</td><th>تاريخ التوصيل</th><td>${req.delivery_date}</td></tr>
    <tr><th>وقت التوصيل</th><td>${req.delivery_time?.slice(0, 5) || "—"}</td><th>موقع التوصيل</th><td>${req.delivery_location || "—"}</td></tr>
    ${req.special_instructions ? `<tr><th colspan="4">ملاحظات وتعليمات</th></tr><tr><td colspan="4">${req.special_instructions}</td></tr>` : ""}
    ${req.rating ? `<tr><th>التقييم</th><td colspan="3">${"⭐".repeat(req.rating)} (${req.rating}/5)</td></tr>` : ""}
    </table>
    <div class="footer">تم الطباعة بتاريخ ${new Date().toLocaleDateString("ar-SA")} — نظام إدارة الضيافة</div>
    </body></html>`)
  w.document.close()
  w.print()
}

// ─── Main Page ───
export default function HospitalityRequests() {
  const { data: requests, isLoading } = useHospitalityRequests()
  const createReq = useCreateHospitalityRequest()
  const updateReq = useUpdateHospitalityRequest()
  const servicesAI = useServicesAI()

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [showNewRequest, setShowNewRequest] = useState(false)
  const [selectedReq, setSelectedReq] = useState<HospitalityRequest | null>(null)
  const [editReq, setEditReq] = useState<HospitalityRequest | null>(null)
  const [ratingReq, setRatingReq] = useState<HospitalityRequest | null>(null)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  

  const filtered = requests?.filter(r => {
    const matchSearch = !search || r.request_number.includes(search) || r.request_type.includes(search) || r.delivery_location?.includes(search)
    const matchStatus = statusFilter === "all" || r.status === statusFilter
    return matchSearch && matchStatus
  })

  const stats = {
    total: requests?.length || 0,
    pending: requests?.filter(r => ["جديد", "قيد المراجعة"].includes(r.status)).length || 0,
    preparing: requests?.filter(r => ["معتمد", "قيد التحضير"].includes(r.status)).length || 0,
    delivered: requests?.filter(r => r.status === "تم التوصيل" || r.status === "مكتمل").length || 0,
  }

  const avgRating = requests?.filter(r => r.rating).reduce((acc, r, _, arr) => acc + (r.rating || 0) / arr.length, 0) || 0

  const handleAISuggest = useCallback(async () => {
    setAiLoading(true)
    setShowAIPanel(true)
    setAiResult("")
    try {
      const result = await servicesAI.mutateAsync({
        type: "suggest_hospitality",
        context: {
          attendees: stats.total,
          meetingType: "اجتماع عمل",
          duration: "ساعتين",
          time: "صباحي",
          notes: `إجمالي الطلبات: ${stats.total}, متوسط التقييم: ${avgRating.toFixed(1)}`
        }
      })
      setAiResult(result?.suggestion || "لم يتم الحصول على اقتراحات")
    } catch {
      setAiResult("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }, [servicesAI, stats.total, avgRating])

  const handleAIAnalyze = useCallback(async () => {
    setAiLoading(true)
    setShowAIPanel(true)
    setAiResult("")
    try {
      const result = await servicesAI.mutateAsync({
        type: "analyze_usage",
        context: {
          totalRequests: stats.total,
          pendingRequests: stats.pending,
          deliveredRequests: stats.delivered,
          avgRating: avgRating.toFixed(1),
          roomOccupancy: 75,
          hospitalityCost: requests?.reduce((s, r) => s + (r.actual_cost || r.estimated_cost || 0), 0) || 0
        }
      })
      setAiResult(result?.suggestion || "لم يتم الحصول على تحليل")
    } catch {
      setAiResult("حدث خطأ أثناء الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiLoading(false)
    }
  }, [servicesAI, stats, avgRating, requests])

  const advanceStatus = (req: HospitalityRequest) => {
    const next = getNextStatus(req.status)
    if (!next) return
    const updates: any = { id: req.id, status: next }
    if (next === "مكتمل") updates.completed_at = new Date().toISOString()
    updateReq.mutate(updates, {
      onSuccess: () => {
        if (selectedReq?.id === req.id) setSelectedReq({ ...req, status: next })
      }
    })
  }

  const canEdit = (s: string) => s === "جديد" || s === "قيد المراجعة"
  const canCancel = (s: string) => s === "جديد" || s === "قيد المراجعة"
  const canRate = (s: string) => s === "تم التوصيل" || s === "مكتمل"

  return (
    <Layout title="طلبات الضيافة" subtitle="إدارة وتتبع طلبات الضيافة وفق مسار تدفق مهيكل">
      <div className="space-y-6" dir="rtl">

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={Coffee} variant="blue" />
          <StatCard title="قيد الانتظار" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="قيد التنفيذ" value={stats.preparing} icon={Package} variant="peach" />
          <StatCard title="تم التوصيل" value={stats.delivered} icon={CheckCircle2} variant="green" />
          <StatCard title="متوسط التقييم" value={avgRating > 0 ? `${avgRating.toFixed(1)} ⭐` : "—"} icon={Star} variant="blue" />
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالرقم أو النوع أو الموقع..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الحالات</SelectItem>
              {allStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex-1" />
          <Button variant="outline" size="sm" className="gap-1" onClick={handleAIAnalyze}>
            <BarChart3 className="h-4 w-4 text-primary" /> تحليل ذكي
          </Button>
          <Button variant="outline" size="sm" className="gap-1" onClick={handleAISuggest}>
            <Sparkles className="h-4 w-4 text-amber-500" /> اقتراح ذكي
          </Button>
          <Button onClick={() => setShowNewRequest(true)}>
            <Plus className="h-4 w-4 ml-1" /> طلب ضيافة جديد
          </Button>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 rounded-lg" />)}
              </div>
            ) : (
              <Table>
                <TableHeader>
                   <TableRow>
                     <TableHead className="text-right">الرقم</TableHead>
                     <TableHead className="text-right">النوع</TableHead>
                     <TableHead className="text-right">عدد الأشخاص</TableHead>
                     <TableHead className="text-right">التاريخ</TableHead>
                     <TableHead className="text-right">الوقت</TableHead>
                     <TableHead className="text-right">الموقع</TableHead>
                     <TableHead className="text-right">الحالة</TableHead>
                     <TableHead className="text-right">التقييم</TableHead>
                     <TableHead className="text-right">إجراءات</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                   {filtered?.map(req => {
                     const nextLabel = getNextStatusLabel(req.status)
                     const NextIcon = getNextStatusIcon(req.status)
                     return (
                       <TableRow key={req.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedReq(req)}>
                         <TableCell className="font-mono text-primary text-xs">{req.request_number}</TableCell>
                         <TableCell className="text-xs">{req.request_type}</TableCell>
                         <TableCell className="text-xs">{req.quantity_persons}</TableCell>
                         <TableCell className="text-xs">{req.delivery_date}</TableCell>
                         <TableCell className="text-xs font-mono">{req.delivery_time?.slice(0, 5) || "—"}</TableCell>
                         <TableCell className="text-xs">{req.delivery_location || "—"}</TableCell>
                         <TableCell>
                           <Badge variant="outline" className={cn("text-[10px]", statusColor(req.status))}>
                             {req.status}
                           </Badge>
                         </TableCell>
                        <TableCell>
                          {req.rating ? (
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <Star key={s} className={cn("h-3 w-3", s <= req.rating! ? "text-amber-500 fill-amber-500" : "text-muted-foreground/20")} />
                              ))}
                            </div>
                          ) : <span className="text-muted-foreground/40 text-xs">—</span>}
                        </TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => setSelectedReq(req)}
                            onEdit={canEdit(req.status) ? () => setEditReq(req) : undefined}
                            onDelete={canCancel(req.status) ? () => { setDeleteId(req.id); setDeleteOpen(true) } : undefined}
                            onPrint={() => printRequest(req)}
                            extraActions={[
                              ...(nextLabel ? [{
                                label: nextLabel,
                                icon: <NextIcon className="h-3.5 w-3.5" />,
                                onClick: () => advanceStatus(req)
                              }] : []),
                              ...(canRate(req.status) && !req.rating ? [{
                                label: "تقييم الخدمة",
                                icon: <Star className="h-3.5 w-3.5" />,
                                onClick: () => setRatingReq(req)
                              }] : []),
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {(!filtered || filtered.length === 0) && (
                    <TableRow>
                       <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                        <Coffee className="h-10 w-10 mx-auto mb-2 opacity-30" />
                        <p className="text-sm">لا توجد طلبات ضيافة</p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* ====== New Request Dialog ====== */}
        <NewRequestDialog
          open={showNewRequest}
          onOpenChange={setShowNewRequest}
          isPending={createReq.isPending}
          onSubmit={(data) => {
            createReq.mutate(data, {
              onSuccess: () => { setShowNewRequest(false); toast.success("تم إنشاء طلب الضيافة بنجاح") },
            })
          }}
        />

        {/* ====== Edit Dialog ====== */}
        <EditRequestDialog
          request={editReq}
          open={!!editReq}
          onOpenChange={() => setEditReq(null)}
          isPending={updateReq.isPending}
          onSave={(data) => {
            updateReq.mutate(data, {
              onSuccess: () => { setEditReq(null); toast.success("تم حفظ التعديلات") }
            })
          }}
        />

        {/* ====== Rating Dialog ====== */}
        <RatingDialog
          request={ratingReq}
          open={!!ratingReq}
          onOpenChange={() => setRatingReq(null)}
          isPending={updateReq.isPending}
          onSave={(data) => {
            updateReq.mutate(data, {
              onSuccess: () => { setRatingReq(null); toast.success("تم إرسال التقييم بنجاح") }
            })
          }}
        />

        {/* ====== Request Detail Sheet with Workflow ====== */}
        <Sheet open={!!selectedReq} onOpenChange={() => setSelectedReq(null)}>
          <SheetContent side="left" className="w-[440px] sm:w-[560px]" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Coffee className="h-5 w-5 text-primary" />
                تفاصيل طلب الضيافة
              </SheetTitle>
            </SheetHeader>
            {selectedReq && (
              <ScrollArea className="h-[calc(100vh-100px)] mt-4 pr-1">
                <div className="space-y-4">
                  {/* Status & Number */}
                  <div className="flex justify-between items-center">
                    <Badge variant="outline" className={cn("px-3 py-1", statusColor(selectedReq.status))}>
                      {selectedReq.status}
                    </Badge>
                    <span className="font-mono text-xs text-primary">{selectedReq.request_number}</span>
                  </div>

                  {/* Workflow Map */}
                  <HospitalityWorkflowMap currentStatus={selectedReq.status} />

                  {/* Details */}
                  <Card>
                    <CardContent className="p-4 space-y-3">
                      <h4 className="text-sm font-bold">معلومات الطلب</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between"><span className="text-muted-foreground">نوع الضيافة</span><span>{selectedReq.request_type}</span></div>
                        <Separator />
                        <div className="flex justify-between"><span className="text-muted-foreground">عدد الأشخاص</span><span>{selectedReq.quantity_persons}</span></div>
                        <Separator />
                        <div className="flex justify-between"><span className="text-muted-foreground">تاريخ التوصيل</span><span>{selectedReq.delivery_date}</span></div>
                        <Separator />
                        <div className="flex justify-between"><span className="text-muted-foreground">وقت التوصيل</span><span className="font-mono">{selectedReq.delivery_time?.slice(0, 5) || "—"}</span></div>
                        <Separator />
                        <div className="flex justify-between"><span className="text-muted-foreground">موقع التوصيل</span><span>{selectedReq.delivery_location || "—"}</span></div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Instructions */}
                  {selectedReq.special_instructions && (
                    <Card>
                      <CardContent className="p-4">
                        <h4 className="text-sm font-bold mb-2">ملاحظات وتعليمات</h4>
                        <p className="text-sm bg-muted/30 rounded-lg p-3">{selectedReq.special_instructions}</p>
                      </CardContent>
                    </Card>
                  )}

                  {/* Rating Display */}
                  {selectedReq.rating && (
                    <Card>
                      <CardContent className="p-4 space-y-2">
                        <h4 className="text-sm font-bold">تقييم الخدمة</h4>
                        <RatingStars value={selectedReq.rating} />
                        {selectedReq.feedback && (
                          <p className="text-sm text-muted-foreground bg-muted/30 rounded-lg p-2 mt-2">{selectedReq.feedback}</p>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2 flex-wrap">
                    {getNextStatus(selectedReq.status) && (
                      <Button size="sm" className="flex-1 gap-1" onClick={() => advanceStatus(selectedReq)}>
                        {(() => { const Icon = getNextStatusIcon(selectedReq.status); return <Icon className="h-3.5 w-3.5" /> })()}
                        {getNextStatusLabel(selectedReq.status)}
                      </Button>
                    )}
                    {canEdit(selectedReq.status) && (
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => { setEditReq(selectedReq); setSelectedReq(null) }}>
                        <Edit className="h-3.5 w-3.5" /> تعديل
                      </Button>
                    )}
                    {canRate(selectedReq.status) && !selectedReq.rating && (
                      <Button size="sm" variant="outline" className="gap-1" onClick={() => { setRatingReq(selectedReq); setSelectedReq(null) }}>
                        <Star className="h-3.5 w-3.5" /> تقييم
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => printRequest(selectedReq)}>
                      <Printer className="h-3.5 w-3.5" /> طباعة
                    </Button>
                    {canCancel(selectedReq.status) && (
                      <Button size="sm" variant="destructive" className="gap-1" onClick={() => {
                        updateReq.mutate({ id: selectedReq.id, status: "ملغى" })
                        setSelectedReq({ ...selectedReq, status: "ملغى" })
                      }}>
                        <XCircle className="h-3.5 w-3.5" /> إلغاء
                      </Button>
                    )}
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* ====== AI Panel ====== */}
        <Sheet open={showAIPanel} onOpenChange={setShowAIPanel}>
          <SheetContent side="left" className="w-[420px] sm:w-[520px]" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                تحليل واقتراحات الذكاء الاصطناعي
              </SheetTitle>
            </SheetHeader>
            <div className="mt-4">
              {aiLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">جاري التحليل...</p>
                </div>
              ) : (
                <ScrollArea className="h-[calc(100vh-140px)]">
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown>{aiResult}</ReactMarkdown>
                  </div>
                </ScrollArea>
              )}
            </div>
          </SheetContent>
        </Sheet>

        {/* Delete confirm */}
        <ConfirmDialog
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="إلغاء طلب الضيافة"
          description="هل أنت متأكد من إلغاء هذا الطلب؟ سيتم تغيير حالته إلى ملغى."
          confirmText="إلغاء الطلب"
          variant="danger"
          onConfirm={() => {
            if (deleteId) {
              updateReq.mutate({ id: deleteId, status: "ملغى" })
              setDeleteOpen(false)
              setDeleteId(null)
              toast.success("تم إلغاء الطلب")
            }
          }}
        />
      </div>
    </Layout>
  )
}
