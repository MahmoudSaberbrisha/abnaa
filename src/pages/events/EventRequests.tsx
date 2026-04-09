import { useState, useRef, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Search, Calendar, Users, FileText, Loader2, Trash2, CheckCircle2, XCircle, Sparkles, Send, Edit, MapPin, DollarSign, ClipboardList, Phone, ChevronLeft, ChevronRight, Printer, Download, BarChart3, ListChecks, UserCheck, Building, Clock, Target, TrendingUp } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { useEventRequests, useEventPlans, useCreateEventRequest, useUpdateEventRequest, useDeleteEventRequest, useCreateEventPlan, useEventsStats, useEventsAI } from "@/hooks/useEventsData"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EventWorkflowMap } from "@/components/events/EventWorkflowMap"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import ReactMarkdown from "react-markdown"
import type { EventRequest } from "@/hooks/useEventsData"
import { printEventRequest } from "@/utils/eventsPrintTemplates"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"

const statusColor = (s: string) => s === "مؤكد" || s === "معتمد" ? "default" as const : s === "مسودة" || s === "بانتظار" ? "secondary" as const : s === "مرفوض" || s === "ملغى" ? "destructive" as const : "outline" as const

const eventTypes = ["لقاء", "مؤتمر", "ورشة عمل", "حفل", "معرض", "ندوة", "تدريب", "اجتماع رسمي", "زيارة رسمية", "أخرى"]
const priorities = [
  { value: "عادية", label: "عادية" },
  { value: "عاجلة", label: "عاجلة" },
  { value: "منخفضة", label: "منخفضة" },
]
const venueTypes = [
  { value: "داخلي", label: "داخلي" },
  { value: "خارجي", label: "خارجي" },
  { value: "افتراضي", label: "افتراضي" },
  { value: "هجين", label: "هجين" },
]

const logisticsServices = [
  {
    name: "hospitality", label: "ضيافة وتقديم", desc: "وجبات، مشروبات، ضيافة خفيفة",
    subItems: [
      { key: "meals", label: "وجبات رئيسية" },
      { key: "drinks", label: "مشروبات" },
      { key: "snacks", label: "ضيافة خفيفة" },
      { key: "coffee_station", label: "ركن قهوة" },
    ]
  },
  {
    name: "transportation", label: "نقل ومواصلات", desc: "حافلات، سيارات، نقل داخلي",
    subItems: [
      { key: "buses", label: "حافلات" },
      { key: "cars", label: "سيارات" },
      { key: "internal_transport", label: "نقل داخلي" },
    ]
  },
  {
    name: "accommodation", label: "إقامة وفنادق", desc: "حجز فندقي، سكن مؤقت",
    subItems: [
      { key: "single_rooms", label: "غرف مفردة" },
      { key: "double_rooms", label: "غرف مزدوجة" },
      { key: "suites", label: "أجنحة" },
    ]
  },
  {
    name: "equipment", label: "أجهزة ومعدات", desc: "شاشات، صوتيات، إضاءة",
    subItems: [
      { key: "screens", label: "شاشات عرض" },
      { key: "audio", label: "أنظمة صوت" },
      { key: "lighting", label: "إضاءة" },
      { key: "projectors", label: "أجهزة عرض" },
    ]
  },
]

function EventRequestFormDialog({ open, onOpenChange, onSubmit, isPending, defaultValues }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSubmit: (data: any) => void
  isPending: boolean
  defaultValues?: Partial<EventRequest>
}) {
  const [activeTab, setActiveTab] = useState("basic")
  const formRef = useRef<HTMLFormElement>(null)
  const [checkedServices, setCheckedServices] = useState<Record<string, boolean>>({})
  const [subItemQuantities, setSubItemQuantities] = useState<Record<string, number>>({})

  const toggleService = useCallback((name: string, checked: boolean) => {
    setCheckedServices(prev => ({ ...prev, [name]: checked }))
    if (!checked) {
      // Clear sub-item quantities when unchecked
      const service = logisticsServices.find(s => s.name === name)
      if (service) {
        setSubItemQuantities(prev => {
          const next = { ...prev }
          service.subItems.forEach(si => delete next[`${name}_${si.key}`])
          return next
        })
      }
    }
  }, [])

  const setQuantity = useCallback((key: string, val: number) => {
    setSubItemQuantities(prev => ({ ...prev, [key]: Math.max(0, val) }))
  }, [])

  const tabs = [
    { id: "basic", label: "بيانات الطلب", icon: FileText, num: "1" },
    { id: "datetime", label: "الموعد والمكان", icon: Calendar, num: "2" },
    { id: "logistics", label: "المتطلبات اللوجستية", icon: ClipboardList, num: "3" },
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const fd = new FormData(formRef.current!)
    const title = fd.get("title") as string
    const requestedBy = fd.get("requestedBy") as string
    
    if (!title || !title.trim()) {
      toast.error("يرجى إدخال عنوان الفعالية في تبويب البيانات الأساسية")
      setActiveTab("basic")
      return
    }
    
    onSubmit({
      title: title.trim(),
      event_type: fd.get("eventType") as string,
      description: fd.get("description") as string || undefined,
      objective: fd.get("objective") as string || undefined,
      expected_attendees: parseInt(fd.get("attendees") as string) || 10,
      event_date: fd.get("eventDate") as string || undefined,
      start_time: fd.get("startTime") as string || undefined,
      end_time: fd.get("endTime") as string || undefined,
      duration_days: parseInt(fd.get("durationDays") as string) || 1,
      venue_type: fd.get("venueType") as string,
      preferred_venue: fd.get("preferredVenue") as string || undefined,
      requires_transportation: !!checkedServices["transportation"],
      requires_hospitality: !!checkedServices["hospitality"],
      requires_accommodation: !!checkedServices["accommodation"],
      requires_equipment: !!checkedServices["equipment"],
      special_requirements: fd.get("specialReq") as string || undefined,
      estimated_budget: parseFloat(fd.get("budget") as string) || 0,
      department: fd.get("department") as string || undefined,
      requested_by: requestedBy?.trim() || undefined,
      requester_phone: fd.get("phone") as string || undefined,
      requester_email: fd.get("email") as string || undefined,
      priority: fd.get("priority") as string,
      target_audience: fd.get("targetAudience") as string || undefined,
    })
  }

  const goNext = () => {
    const idx = tabs.findIndex(t => t.id === activeTab)
    if (idx < tabs.length - 1) setActiveTab(tabs[idx + 1].id)
  }
  const goPrev = () => {
    const idx = tabs.findIndex(t => t.id === activeTab)
    if (idx > 0) setActiveTab(tabs[idx - 1].id)
  }
  const isFirst = activeTab === tabs[0].id
  const isLast = activeTab === tabs[tabs.length - 1].id

  return (
    <Dialog open={open} onOpenChange={v => { if (!v) { setActiveTab("basic"); onOpenChange(false) } else onOpenChange(true) }}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden gap-0" dir="rtl">
        {/* Header - Brand gradient */}
        <div className="px-6 py-4 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
          <DialogHeader>
            <DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'hsl(0 0% 100% / 0.2)' }}>
                <Calendar className="h-5 w-5 text-primary-foreground" />
              </div>
              {defaultValues ? "تعديل طلب الفعالية" : "طلب فعالية / لقاء جديد"}
            </DialogTitle>
            <p className="text-xs mt-1" style={{ color: 'hsl(0 0% 100% / 0.75)' }}>أدخل بيانات الطلب بدقة لضمان سرعة المعالجة والاعتماد</p>
          </DialogHeader>
          <FormAIAssistant
            formType="event_request"
            onFillFields={(fields) => {
              const form = formRef.current
              if (!form) return
              Object.entries(fields).forEach(([key, val]) => {
                const el = form.querySelector(`[name="${key}"]`) as HTMLInputElement | HTMLTextAreaElement | null
                if (el) { el.value = val; el.dispatchEvent(new Event("input", { bubbles: true })) }
              })
            }}
          />
        </div>

        <form ref={formRef} onSubmit={handleSubmit}>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="tabs-brand w-full">
            {/* Tab Navigation */}
            <div className="border-b border-border bg-muted/20 px-4 pt-3" dir="rtl">
              <TabsList className="w-full h-auto bg-transparent p-0 grid grid-cols-4 gap-1">
                {tabs.map((tab) => (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="rounded-t-lg rounded-b-none px-3 py-2.5 text-xs font-bold gap-2 border border-b-0 border-transparent data-[state=active]:border-border transition-all"
                  >
                    <div className="section-number w-5 h-5 text-[10px]">
                      {tab.num}
                    </div>
                    <tab.icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <ScrollArea className="h-[55vh]" dir="ltr">
              <div className="p-6 space-y-5" dir="rtl">
                {/* ===== Tab 1: البيانات الأساسية ===== */}
                <TabsContent value="basic" className="mt-0 space-y-4" forceMount style={{ display: activeTab === "basic" ? undefined : "none" }}>
                  <div className="dialog-header-brand">
                    <FileText className="h-5 w-5" />
                    <span>١. بيانات الطلب</span>
                  </div>
                  <div className="form-container space-y-4">
                    <div className="section-title">
                      <div className="section-number w-6 h-6 text-[10px]">
                        <Users className="h-3 w-3" />
                      </div>
                      بيانات مقدم الطلب
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs text-foreground">الاسم الكامل <span className="text-destructive">*</span></Label>
                        <Input name="requestedBy" required placeholder="اسم مقدم الطلب" defaultValue={defaultValues?.requested_by} className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-foreground">القسم / الإدارة</Label>
                        <Input name="department" placeholder="القسم التابع له" defaultValue={defaultValues?.department || ""} className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-foreground flex items-center gap-1"><Phone className="h-3 w-3 text-primary" /> رقم الهاتف</Label>
                        <Input name="phone" type="tel" placeholder="05xxxxxxxx" defaultValue={defaultValues?.requester_phone || ""} className="h-11" />
                      </div>
                    </div>
                  </div>

                  <div className="form-container space-y-4">
                    <div className="section-title">
                      <div className="section-number w-6 h-6 text-[10px]">
                        <FileText className="h-3 w-3" />
                      </div>
                      بيانات الفعالية
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-foreground">عنوان الفعالية <span className="text-destructive">*</span></Label>
                      <Input name="title" required placeholder="مثال: لقاء تعريفي لمستفيدي البرنامج" defaultValue={defaultValues?.title} className="h-11" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">نوع الفعالية</Label>
                        <Select name="eventType" defaultValue={defaultValues?.event_type || "لقاء"}>
                          <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {eventTypes.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">الأولوية</Label>
                        <Select name="priority" defaultValue={defaultValues?.priority || "عادية"}>
                          <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {priorities.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-foreground">الهدف من الفعالية</Label>
                      <Textarea name="objective" placeholder="ما الهدف المرجو من هذه الفعالية؟" defaultValue={defaultValues?.objective || ""} rows={2} />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-bold text-foreground">الوصف التفصيلي</Label>
                      <Textarea name="description" placeholder="وصف شامل للفعالية ومحتواها..." defaultValue={defaultValues?.description || ""} rows={2} />
                    </div>
                  </div>
                </TabsContent>

                {/* ===== Tab 2: الموعد والمكان ===== */}
                <TabsContent value="datetime" className="mt-0 space-y-4" forceMount style={{ display: activeTab === "datetime" ? undefined : "none" }}>
                  <div className="dialog-header-brand">
                    <Calendar className="h-5 w-5" />
                    <span>٢. الموعد والمكان</span>
                  </div>
                  <div className="form-container space-y-4">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">تاريخ الفعالية <span className="text-destructive">*</span></Label>
                        <Input name="eventDate" type="date" required defaultValue={defaultValues?.event_date} className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">وقت البدء</Label>
                        <Input name="startTime" type="time" defaultValue={defaultValues?.start_time || ""} className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">وقت الانتهاء</Label>
                        <Input name="endTime" type="time" defaultValue={defaultValues?.end_time || ""} className="h-11" />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">مدة الفعالية (بالأيام)</Label>
                        <Input name="durationDays" type="number" min={1} defaultValue={defaultValues?.duration_days || 1} className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">عدد الحضور المتوقع</Label>
                        <Input name="attendees" type="number" min={1} defaultValue={defaultValues?.expected_attendees || 10} className="h-11" />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-bold text-foreground">الجمهور المستهدف</Label>
                        <Input name="targetAudience" placeholder="مثال: موظفون، مستفيدون، ضيوف..." defaultValue={defaultValues?.target_audience || ""} className="h-11" />
                      </div>
                    </div>
                  </div>

                  <div className="form-container gold space-y-3">
                    <div className="section-title gold">
                      <div className="section-number gold w-6 h-6 text-[10px]">
                        <MapPin className="h-3 w-3" />
                      </div>
                      تفاصيل الموقع
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-xs text-foreground">نوع المكان</Label>
                        <Select name="venueType" defaultValue={defaultValues?.venue_type || "داخلي"}>
                          <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {venueTypes.map(v => <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-foreground">المكان المفضل</Label>
                        <Input name="preferredVenue" placeholder="اسم القاعة أو الموقع" defaultValue={defaultValues?.preferred_venue || ""} className="h-10" />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* ===== Tab 3: المتطلبات اللوجستية ===== */}
                <TabsContent value="logistics" className="mt-0 space-y-4" forceMount style={{ display: activeTab === "logistics" ? undefined : "none" }}>
                  <div className="dialog-header-brand">
                    <ClipboardList className="h-5 w-5" />
                    <span>٣. المتطلبات اللوجستية</span>
                  </div>
                  <div className="form-container space-y-4">
                    <div className="section-title">
                      <div className="section-number w-6 h-6 text-[10px]">✓</div>
                      الخدمات اللوجستية المطلوبة
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      {logisticsServices.map(item => {
                        const isChecked = checkedServices[item.name] || false
                        return (
                          <div key={item.name} className="space-y-0">
                            <label className={`checkbox-item gap-3 p-3 ${isChecked ? 'border-primary bg-primary/5' : ''}`}>
                              <Checkbox
                                name={item.name}
                                checked={isChecked}
                                onCheckedChange={(v) => toggleService(item.name, !!v)}
                                defaultChecked={(defaultValues as any)?.[`requires_${item.name}`] || false}
                                className="mt-0.5"
                              />
                              <div>
                                <span className="text-sm font-bold block text-foreground">{item.label}</span>
                                <span className="text-[10px] text-muted-foreground">{item.desc}</span>
                              </div>
                            </label>
                            {isChecked && (
                              <div className="border border-t-0 rounded-b-lg bg-muted/30 p-3 space-y-2 animate-fade-in">
                                {item.subItems.map(si => {
                                  const qKey = `${item.name}_${si.key}`
                                  return (
                                    <div key={si.key} className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-medium text-foreground">{si.label}</span>
                                      <div className="flex items-center gap-1">
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          className="h-7 w-7 p-0 text-xs"
                                          onClick={() => setQuantity(qKey, (subItemQuantities[qKey] || 0) - 1)}
                                        >−</Button>
                                        <Input
                                          type="number"
                                          min={0}
                                          value={subItemQuantities[qKey] || 0}
                                          onChange={e => setQuantity(qKey, parseInt(e.target.value) || 0)}
                                          className="h-7 w-14 text-center text-xs px-1 [&::-webkit-inner-spin-button]:appearance-none"
                                          name={qKey}
                                        />
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          className="h-7 w-7 p-0 text-xs"
                                          onClick={() => setQuantity(qKey, (subItemQuantities[qKey] || 0) + 1)}
                                        >+</Button>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-bold text-foreground">متطلبات خاصة أخرى</Label>
                    <Textarea name="specialReq" placeholder="أي متطلبات إضافية لم تُذكر أعلاه..." defaultValue={defaultValues?.special_requirements || ""} rows={3} />
                  </div>

                  <div className="form-container gold">
                    <div className="section-title gold">
                      <div className="section-number gold w-6 h-6 text-[10px]">
                        <DollarSign className="h-3 w-3" />
                      </div>
                      الميزانية التقديرية
                    </div>
                    <div className="flex items-center gap-2">
                      <Input name="budget" type="number" min={0} defaultValue={defaultValues?.estimated_budget || 0} className="h-11 flex-1" placeholder="0" />
                      <span className="text-sm font-bold text-secondary whitespace-nowrap">ريال سعودي</span>
                    </div>
                  </div>
                </TabsContent>

              </div>
            </ScrollArea>

            {/* Footer Navigation */}
            <div className="border-t border-border bg-muted/20 px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-muted-foreground font-bold">
                  {tabs.findIndex(t => t.id === activeTab) + 1} / {tabs.length}
                </span>
                <Button type="submit" className="bg-primary hover:bg-primary-dark text-primary-foreground px-6 shadow-md" disabled={isPending}>
                  {isPending && <Loader2 className="h-4 w-4 animate-spin me-1" />}
                  <Send className="h-4 w-4 me-1" />
                  إرسال الطلب
                </Button>
              </div>
              <div className="flex gap-2">
                {!isLast && (
                  <Button type="button" variant="outline" size="sm" onClick={goNext} className="gap-1 border-primary/30 text-primary hover:bg-primary/5">
                    التالي <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button type="button" variant="outline" size="sm" onClick={goPrev} disabled={isFirst} className="gap-1">
                  السابق <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </Tabs>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function EventRequests() {
  const navigate = useNavigate()
  const { data: requests, isLoading } = useEventRequests()
  const { data: plans } = useEventPlans()
  const createRequest = useCreateEventRequest()
  const updateRequest = useUpdateEventRequest()
  const deleteRequest = useDeleteEventRequest()
  const createPlan = useCreateEventPlan()
  const eventsAI = useEventsAI()
  const stats = useEventsStats()
  const [showNew, setShowNew] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<EventRequest | null>(null)
  const [editItem, setEditItem] = useState<EventRequest | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState("")
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTitle, setAiTitle] = useState("")
  const [showAI, setShowAI] = useState(false)
  const [statusFilter, setStatusFilter] = useState("all")

  const filtered = requests?.filter(r => {
    if (statusFilter !== "all" && r.approval_status !== statusFilter) return false
    if (!search) return true
    return r.title.includes(search) || r.request_number.includes(search) || r.requested_by.includes(search)
  })

  const runAI = async (type: string, context: Record<string, unknown>, title: string) => {
    setAiLoading(true); setShowAI(true); setAiResult(""); setAiTitle(title)
    try {
      const result = await eventsAI.mutateAsync({ type: type as any, context })
      setAiResult(result?.suggestion || "لم يتم الحصول على نتائج")
    } catch { setAiResult("حدث خطأ أثناء المعالجة، يرجى المحاولة مرة أخرى") }
    finally { setAiLoading(false) }
  }

  const handleAICostEstimate = (req: EventRequest) => {
    runAI("estimate_cost", {
      eventType: req.event_type, attendees: req.expected_attendees,
      duration: `${req.duration_days} يوم`, venueType: req.venue_type,
      hospitality: req.requires_hospitality, transportation: req.requires_transportation,
      accommodation: req.requires_accommodation, budgetLimit: req.estimated_budget,
    }, "تقدير التكلفة الذكي")
  }

  const handleAIPlanGenerate = (req: EventRequest) => {
    runAI("generate_plan", {
      title: req.title, eventType: req.event_type, date: req.event_date,
      duration: `${req.duration_days} يوم`, attendees: req.expected_attendees,
      venue: req.preferred_venue || req.venue_type, requirements: req.special_requirements,
    }, "خطة التشغيل الذكية")
  }

  const handleAIVendorSuggest = (req: EventRequest) => {
    const services: string[] = []
    if (req.requires_hospitality) services.push("ضيافة وتقديم")
    if (req.requires_transportation) services.push("نقل ومواصلات")
    if (req.requires_accommodation) services.push("إقامة وفنادق")
    if (req.requires_equipment) services.push("أجهزة ومعدات")
    runAI("suggest_vendors", {
      eventType: req.event_type, services, budget: req.estimated_budget,
      qualityLevel: req.priority === "عاجلة" ? "ممتاز" : "عالي",
    }, "اقتراح الموردين")
  }

  const handleReject = () => {
    if (!rejectId) return
    updateRequest.mutate({ id: rejectId, approval_status: "مرفوض", status: "مرفوض", rejection_reason: rejectReason || undefined },
      { onSuccess: () => { setRejectId(null); setRejectReason("") } })
  }

  const handleSubmitForApproval = (id: string) => {
    updateRequest.mutate({ id, status: "مقدم", approval_status: "بانتظار" })
  }

  const handleExportCSV = () => {
    if (!filtered?.length) { toast.info("لا توجد بيانات للتصدير"); return }
    const headers = ["الرقم","العنوان","النوع","التاريخ","الحضور","الميزانية","الأولوية","الحالة","مقدم الطلب","القسم"]
    const rows = filtered.map(r => [r.request_number, r.title, r.event_type, r.event_date, r.expected_attendees, r.estimated_budget, r.priority, r.approval_status, r.requested_by, r.department || ""])
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `طلبات_الفعاليات_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url); toast.success("تم تصدير البيانات بنجاح")
  }

  const handlePrint = (request?: EventRequest | null) => {
    const target = request || selected
    if (!target) return
    printEventRequest(target)
  }

  const canDeleteRequest = (request: EventRequest) => request.status === "مسودة" || request.approval_status === "مرفوض"

  const handleCreatePlanFromRequest = (request: EventRequest) => {
    if (request.approval_status !== "معتمد") {
      toast.warning("لا يمكن تحويل الطلب إلى التخطيط قبل الاعتماد")
      return
    }

    const existingPlan = plans?.find((plan) => plan.event_request_id === request.id)
    if (existingPlan) {
      toast.info("يوجد بالفعل خطة مرتبطة بهذا الطلب")
      navigate("/events/planning")
      return
    }

    createPlan.mutate({
      event_request_id: request.id,
      title: `خطة تشغيل - ${request.title}`,
      event_date: request.event_date,
      venue: request.preferred_venue || undefined,
      estimated_total: request.estimated_budget || 0,
      notes: request.special_requirements || undefined,
    }, {
      onSuccess: () => {
        toast.success("تم إنشاء خطة تشغيل أولية من الطلب")
        navigate("/events/planning")
      },
    })
  }

  return (
    <Layout title="طلبات الفعاليات واللقاءات" subtitle="استقبال وإدارة طلبات الفعاليات عبر نموذج موحد">
      <div className="space-y-6">
        <EventWorkflowMap activeStage="requests" stats={{ requests: stats.pendingRequests, planning: stats.pendingPlans, operations: stats.activeOperations, procurement: stats.totalPurchases, evaluation: stats.totalEvaluations }} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الطلبات" value={stats.totalRequests} icon={FileText} variant="blue" />
          <StatCard title="بانتظار الاعتماد" value={stats.pendingRequests} icon={Calendar} variant="yellow" />
          <StatCard title="معتمدة" value={stats.approvedRequests} icon={CheckCircle2} variant="green" />
          <StatCard title="فعاليات قادمة" value={stats.upcomingEvents} icon={Users} variant="peach" />
        </div>

        <div className="flex justify-between items-center gap-3 flex-wrap">
          <div className="flex gap-2 items-center flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالعنوان أو الرقم أو مقدم الطلب..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="بانتظار">بانتظار</SelectItem>
                <SelectItem value="معتمد">معتمد</SelectItem>
                <SelectItem value="مرفوض">مرفوض</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1">
              <Download className="h-3.5 w-3.5" /> تصدير
            </Button>
            <Button className="btn-primary" onClick={() => setShowNew(true)}>
              <Plus className="h-4 w-4 ml-1" /> طلب فعالية جديد
            </Button>
          </div>
        </div>

        {isLoading ? <Skeleton className="h-64 rounded-xl" /> : (
          <Card className="shadow-elegant">
            <CardContent className="p-0">
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="text-right">الرقم</TableHead>
                  <TableHead className="text-right">العنوان</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">التاريخ</TableHead>
                  <TableHead className="text-right">الحضور</TableHead>
                  <TableHead className="text-right">الميزانية</TableHead>
                  <TableHead className="text-right">الأولوية</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">إجراءات</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {filtered?.map(r => (
                    <TableRow key={r.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelected(r)}>
                      <TableCell className="font-mono text-primary text-xs">{r.request_number}</TableCell>
                      <TableCell>
                        <div className="text-sm font-medium">{r.title}</div>
                        <div className="text-[10px] text-muted-foreground">{r.requested_by} — {r.department}</div>
                      </TableCell>
                      <TableCell className="text-xs">{r.event_type}</TableCell>
                      <TableCell className="text-xs">{r.event_date}</TableCell>
                      <TableCell className="text-xs">{r.expected_attendees}</TableCell>
                      <TableCell className="text-xs font-mono">{r.estimated_budget?.toLocaleString()} ر.س</TableCell>
                      <TableCell><Badge variant={r.priority === "عاجلة" ? "destructive" : "outline"}>{r.priority}</Badge></TableCell>
                      <TableCell><Badge variant={statusColor(r.approval_status)}>{r.approval_status}</Badge></TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onView={() => setSelected(r)}
                          onEdit={() => { setEditItem(r); setShowEdit(true) }}
                          onDelete={canDeleteRequest(r) ? () => setDeleteId(r.id) : undefined}
                          onPrint={() => handlePrint(r)}
                          printConfig={{
                            title: `طلب فعالية - ${r.request_number}`,
                            formCode: r.request_number,
                            getContentHTML: () => `
                              <h2>طلب فعالية: ${r.title}</h2>
                              <p><strong>رقم الطلب:</strong> ${r.request_number}</p>
                              <p><strong>تاريخ الفعالية:</strong> ${r.event_date}</p>
                              <p><strong>الموقع:</strong> ${r.preferred_venue || "—"}</p>
                              <p><strong>مقدم الطلب:</strong> ${r.requested_by}</p>
                              <p><strong>الحالة:</strong> ${r.approval_status}</p>
                              <p><strong>الميزانية:</strong> ${r.estimated_budget?.toLocaleString()} ر.س</p>
                            `,
                          }}
                          extraActions={[
                            ...(r.status === "مسودة"
                              ? [{ label: "تقديم للاعتماد", icon: <Send className="h-3.5 w-3.5" />, onClick: () => handleSubmitForApproval(r.id) }]
                              : []),
                            ...(r.approval_status === "بانتظار"
                              ? [
                                  { label: "اعتماد", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => updateRequest.mutate({ id: r.id, approval_status: "معتمد", status: "مؤكد" }) },
                                  { label: "رفض", icon: <XCircle className="h-3.5 w-3.5" />, onClick: () => setRejectId(r.id), destructive: true },
                                ]
                              : []),
                            ...(r.approval_status === "معتمد"
                              ? [{ label: "إنشاء خطة تشغيل", icon: <FileText className="h-3.5 w-3.5" />, onClick: () => handleCreatePlanFromRequest(r) }]
                              : []),
                          ]}
                          hide={canDeleteRequest(r) ? [] : ["delete"]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                  {(!filtered || filtered.length === 0) && (
                    <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد طلبات</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* نموذج طلب جديد */}
        <EventRequestFormDialog open={showNew} onOpenChange={setShowNew}
          onSubmit={(data) => createRequest.mutate(data, { onSuccess: () => setShowNew(false) })}
          isPending={createRequest.isPending} />

        {/* تعديل — نفس النموذج الاحترافي */}
        {editItem && (
          <EventRequestFormDialog open={showEdit}
            onOpenChange={v => { if (!v) { setShowEdit(false); setEditItem(null) } else setShowEdit(true) }}
            onSubmit={(data) => updateRequest.mutate({ id: editItem.id, ...data }, { onSuccess: () => { setShowEdit(false); setEditItem(null) } })}
            isPending={updateRequest.isPending} defaultValues={editItem} />
        )}

        {/* رفض */}
        <Dialog open={!!rejectId} onOpenChange={() => setRejectId(null)}>
          <DialogContent className="max-w-sm" dir="rtl">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><XCircle className="h-5 w-5 text-destructive" /> سبب الرفض</DialogTitle></DialogHeader>
            <Textarea value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="أدخل سبب الرفض (اختياري)..." rows={3} />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setRejectId(null)}>إلغاء</Button>
              <Button variant="destructive" onClick={handleReject} disabled={updateRequest.isPending}>
                {updateRequest.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />} تأكيد الرفض
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف الطلب"
          description="هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع."
          onConfirm={() => { if (deleteId) deleteRequest.mutate(deleteId, { onSuccess: () => setDeleteId(null) }) }} />

        {/* ===== تفاصيل الطلب — محسّن ===== */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[580px] overflow-y-auto p-0" dir="rtl">
            <div className="px-6 py-4 sticky top-0 z-10" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <SheetHeader>
                <SheetTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                  <Calendar className="h-5 w-5" /> تفاصيل طلب الفعالية
                </SheetTitle>
              </SheetHeader>
              {selected && (
                <div className="flex items-center justify-between mt-2">
                  <Badge className="bg-white/20 text-white border-0">{selected.approval_status}</Badge>
                  <span className="font-mono text-xs text-white/80">{selected.request_number}</span>
                </div>
              )}
            </div>
            {selected && (
              <div className="p-6 space-y-5">
                <h3 className="font-bold text-lg text-foreground">{selected.title}</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Calendar, label: "التاريخ", value: selected.event_date },
                    { icon: Clock, label: "الوقت", value: `${selected.start_time||"—"} - ${selected.end_time||"—"}` },
                    { icon: Users, label: "الحضور", value: `${selected.expected_attendees} شخص` },
                    { icon: Clock, label: "المدة", value: `${selected.duration_days} يوم` },
                    { icon: Building, label: "نوع المكان", value: selected.venue_type },
                    { icon: MapPin, label: "المكان", value: selected.preferred_venue || "—" },
                    { icon: UserCheck, label: "مقدم الطلب", value: selected.requested_by },
                    { icon: Building, label: "القسم", value: selected.department || "—" },
                    { icon: DollarSign, label: "الميزانية", value: `${selected.estimated_budget?.toLocaleString()} ر.س` },
                    { icon: Target, label: "الأولوية", value: selected.priority },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/50">
                      <item.icon className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0"><p className="text-[10px] text-muted-foreground">{item.label}</p><p className="text-xs font-semibold truncate">{item.value}</p></div>
                    </div>
                  ))}
                </div>

                <div className="form-container space-y-2">
                  <p className="text-xs font-bold text-foreground">المتطلبات اللوجستية</p>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { flag: selected.requires_hospitality, label: "ضيافة", icon: "🍽️" },
                      { flag: selected.requires_transportation, label: "نقل", icon: "🚌" },
                      { flag: selected.requires_accommodation, label: "إقامة", icon: "🏨" },
                      { flag: selected.requires_equipment, label: "معدات", icon: "🎛️" },
                    ].map((s, i) => (
                      <Badge key={i} variant={s.flag ? "default" : "outline"} className={s.flag ? "bg-primary/10 text-primary border-primary/30" : "opacity-50"}>
                        {s.icon} {s.label} {s.flag ? "✓" : "✗"}
                      </Badge>
                    ))}
                  </div>
                </div>

                {selected.rejection_reason && (
                  <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3">
                    <p className="text-xs text-destructive font-bold mb-1">⚠️ سبب الرفض:</p>
                    <p className="text-sm">{selected.rejection_reason}</p>
                  </div>
                )}
                {selected.objective && <div className="form-container"><p className="text-xs font-bold text-foreground mb-1">🎯 الهدف</p><p className="text-sm text-muted-foreground">{selected.objective}</p></div>}
                {selected.description && <div className="form-container"><p className="text-xs font-bold text-foreground mb-1">📋 الوصف</p><p className="text-sm text-muted-foreground">{selected.description}</p></div>}
                {selected.special_requirements && <div className="form-container gold"><p className="text-xs font-bold text-foreground mb-1">⭐ متطلبات خاصة</p><p className="text-sm text-muted-foreground">{selected.special_requirements}</p></div>}

                <div className="border-t pt-4 space-y-3">
                  <p className="text-xs font-bold text-foreground flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-secondary" /> إجراءات الذكاء الاصطناعي</p>
                  <div className="grid grid-cols-3 gap-2">
                    <Button variant="outline" size="sm" className="h-auto py-2 flex-col gap-1 text-[10px]" onClick={() => handleAICostEstimate(selected)}>
                      <DollarSign className="h-4 w-4 text-secondary" /> تقدير التكلفة
                    </Button>
                    <Button variant="outline" size="sm" className="h-auto py-2 flex-col gap-1 text-[10px]" onClick={() => handleAIPlanGenerate(selected)}>
                      <ListChecks className="h-4 w-4 text-primary" /> خطة التشغيل
                    </Button>
                    <Button variant="outline" size="sm" className="h-auto py-2 flex-col gap-1 text-[10px]" onClick={() => handleAIVendorSuggest(selected)}>
                      <TrendingUp className="h-4 w-4 text-info" /> اقتراح موردين
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => handlePrint(selected)}><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => { setEditItem(selected); setShowEdit(true); setSelected(null) }}><Edit className="h-3.5 w-3.5" /> تعديل</Button>

                    {selected.status === "مسودة" && (
                      <Button variant="outline" size="sm" className="gap-1" onClick={() => handleSubmitForApproval(selected.id)}>
                        <Send className="h-3.5 w-3.5" /> تقديم للاعتماد
                      </Button>
                    )}

                    {selected.approval_status === "بانتظار" && (
                      <>
                        <Button size="sm" className="gap-1 btn-primary" onClick={() => { updateRequest.mutate({ id: selected.id, approval_status: "معتمد", status: "مؤكد" }); setSelected(null) }}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> اعتماد
                        </Button>
                        <Button variant="destructive" size="sm" className="gap-1" onClick={() => { setRejectId(selected.id); setSelected(null) }}>
                          <XCircle className="h-3.5 w-3.5" /> رفض
                        </Button>
                      </>
                    )}

                    {selected.approval_status === "معتمد" && (
                      <Button variant="outline" size="sm" className="gap-1" onClick={() => handleCreatePlanFromRequest(selected)}>
                        <FileText className="h-3.5 w-3.5" /> إنشاء خطة تشغيل
                      </Button>
                    )}

                    {canDeleteRequest(selected) && (
                      <Button variant="destructive" size="sm" className="gap-1" onClick={() => { setDeleteId(selected.id); setSelected(null) }}>
                        <Trash2 className="h-3.5 w-3.5" /> حذف
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* نتائج AI */}
        <Sheet open={showAI} onOpenChange={setShowAI}>
          <SheetContent side="left" className="w-[480px] sm:w-[580px] overflow-y-auto p-0" dir="rtl">
            <div className="px-6 py-4 sticky top-0 z-10" style={{ background: 'linear-gradient(135deg, hsl(43 80% 51%), hsl(43 70% 40%))' }}>
              <SheetHeader>
                <SheetTitle className="text-white text-lg font-bold flex items-center gap-2">
                  <Sparkles className="h-5 w-5" /> {aiTitle}
                </SheetTitle>
              </SheetHeader>
            </div>
            <div className="p-6">
              {aiLoading ? (
                <div className="flex flex-col items-center py-16 gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-secondary" />
                  <p className="text-sm text-muted-foreground">جاري التحليل بالذكاء الاصطناعي...</p>
                  <p className="text-[10px] text-muted-foreground/60">قد يستغرق هذا بضع ثوانٍ</p>
                </div>
              ) : <div className="prose prose-sm dark:prose-invert max-w-none"><ReactMarkdown>{aiResult}</ReactMarkdown></div>}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </Layout>
  )
}
