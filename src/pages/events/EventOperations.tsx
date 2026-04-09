import { useState, useRef } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Plus, Loader2, Wrench, CheckCircle2, Clock, Play, Square, Printer, Download, Edit, Trash2, Search, Calendar, MapPin, Users, Target, Sparkles, AlertTriangle, Filter, Bell } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { EventWorkflowMap } from "@/components/events/EventWorkflowMap"
import { useEventOperations, useCreateEventOperation, useUpdateEventOperation, useDeleteEventOperation, useEventRequests, useEventPlans, useEventsAI, useEventsStats } from "@/hooks/useEventsData"
import type { EventOperation } from "@/hooks/useEventsData"
import { printEventOperation } from "@/utils/eventsPrintTemplates"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"
import ReactMarkdown from "react-markdown"

const opTypes = ["تجهيز_قاعة", "نقل_معدات", "استقبال", "تنسيق", "تركيب_بنرات", "تجهيز_ضيافة", "تجهيز_تقني", "إغلاق"]

export default function EventOperations() {
  const { data: operations, isLoading } = useEventOperations()
  const { data: requests } = useEventRequests()
  const { data: plans } = useEventPlans()
  const createOp = useCreateEventOperation()
  const updateOp = useUpdateEventOperation()
  const deleteOp = useDeleteEventOperation()
  const eventsAI = useEventsAI()
  const stats = useEventsStats()
  const [showNew, setShowNew] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editItem, setEditItem] = useState<EventOperation | null>(null)
  const [selected, setSelected] = useState<EventOperation | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [progressUpdate, setProgressUpdate] = useState<{ id: string; value: number } | null>(null)
  const [search, setSearch] = useState("")
  const [showAI, setShowAI] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const opFormRef = useRef<HTMLFormElement>(null)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [eventFilter, setEventFilter] = useState<string>("all")

  const approvedRequests = requests?.filter(r => r.approval_status === "معتمد") || []
  const approvedPlans = plans?.filter(p => p.approval_status === "معتمد") || []

  const selectedEvent = approvedRequests.find(r => r.id === selectedEventId)
  const selectedPlan = approvedPlans.find(p => p.id === selectedPlanId)

  // حساب العمليات المتأخرة
  const today = new Date().toISOString().split("T")[0]
  const overdueOps = operations?.filter(o => o.status !== "مكتملة" && o.scheduled_date < today) || []

  // تجميع العمليات حسب الفعالية
  const eventGroups = (() => {
    if (!operations) return []
    const groups = new Map<string, { eventId: string | null; eventTitle: string; ops: typeof operations }>()
    operations.forEach(o => {
      const evReq = (o as any).event_request
      const eventId = o.event_request_id || null
      const key = eventId || "__unlinked__"
      if (!groups.has(key)) {
        groups.set(key, {
          eventId,
          eventTitle: evReq?.title || "عمليات غير مرتبطة",
          ops: [],
        })
      }
      groups.get(key)!.ops.push(o)
    })
    return Array.from(groups.values()).sort((a, b) => b.ops.length - a.ops.length)
  })()

  // Events that have operations
  const eventsWithOps = eventGroups.filter(g => g.eventId).map(g => ({ id: g.eventId!, title: g.eventTitle, count: g.ops.length }))

  const handleEventChange = (eventId: string) => {
    const id = eventId === "none" ? null : eventId
    setSelectedEventId(id)
    const form = opFormRef.current
    if (!form) return
    const req = approvedRequests.find(r => r.id === id)
    const setField = (name: string, value: string) => {
      const el = form.querySelector(`[name="${name}"]`) as HTMLInputElement | HTMLTextAreaElement | null
      if (el) { el.value = value; el.dispatchEvent(new Event("input", { bubbles: true })) }
    }
    if (req) {
      setField("date", req.event_date)
      setField("location", req.preferred_venue || "")
      const matchingPlan = approvedPlans.find(p => p.event_request_id === id)
      if (matchingPlan) {
        setSelectedPlanId(matchingPlan.id)
      }
    } else {
      setField("date", ""); setField("location", "")
      setSelectedPlanId(null)
    }
  }

  const handlePlanChange = (planId: string) => {
    const id = planId === "none" ? null : planId
    setSelectedPlanId(id)
    const form = opFormRef.current
    if (!form) return
    const plan = approvedPlans.find(p => p.id === id)
    if (plan) {
      const setField = (name: string, value: string) => {
        const el = form.querySelector(`[name="${name}"]`) as HTMLInputElement | HTMLTextAreaElement | null
        if (el) { el.value = value; el.dispatchEvent(new Event("input", { bubbles: true })) }
      }
      if (!selectedEventId && plan.event_request_id) {
        setSelectedEventId(plan.event_request_id)
      }
      setField("date", plan.event_date)
      setField("location", plan.venue || "")
    }
  }

  const filtered = operations?.filter(o => {
    if (eventFilter !== "all") {
      if (eventFilter === "unlinked") {
        if (o.event_request_id) return false
      } else if (eventFilter === "overdue") {
        if (o.status === "مكتملة" || o.scheduled_date >= today) return false
      } else {
        if (o.event_request_id !== eventFilter) return false
      }
    }
    if (!search) return true
    return o.title.includes(search) || o.operation_number.includes(search) || o.assigned_to?.includes(search)
  })

  const handleProgressUpdate = () => {
    if (!progressUpdate) return
    const newStatus = progressUpdate.value >= 100 ? "مكتملة" : progressUpdate.value > 0 ? "قيد التنفيذ" : "مجدولة"
    updateOp.mutate({ id: progressUpdate.id, progress_percentage: progressUpdate.value, status: newStatus }, { onSuccess: () => setProgressUpdate(null) })
  }

  const handleExportCSV = () => {
    if (!filtered?.length) { toast.info("لا توجد بيانات"); return }
    const headers = ["الرقم","النوع","العنوان","التاريخ","الموقع","المسؤول","التقدم","الحالة"]
    const rows = filtered.map(o => [o.operation_number, o.operation_type, o.title, o.scheduled_date, o.location || "", o.assigned_to || "", `${o.progress_percentage}%`, o.status])
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `العمليات_الميدانية_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url); toast.success("تم تصدير البيانات")
  }

  const handlePrint = (op?: EventOperation | null) => {
    const o = op || selected
    if (!o) return
    printEventOperation(o)
  }

  const handleAI = async () => {
    setAiLoading(true); setShowAI(true); setAiResult("")
    try {
      const result = await eventsAI.mutateAsync({ type: "generate_plan", context: {
        title: "تحليل العمليات الميدانية",
        eventType: "عمليات",
        attendees: operations?.length || 0,
        duration: "يوم واحد",
        date: new Date().toISOString().split("T")[0],
        venue: "الموقع",
        requirements: `إجمالي العمليات: ${operations?.length}, المكتملة: ${operations?.filter(o => o.status === "مكتملة").length}, النشطة: ${operations?.filter(o => o.status === "قيد التنفيذ").length}`,
      }})
      setAiResult(result?.suggestion || "")
    } catch { setAiResult("حدث خطأ") }
    finally { setAiLoading(false) }
  }

  const canDelete = (o: EventOperation) => o.status === "مجدولة"

  return (
    <Layout title="التجهيز الميداني" subtitle="نقل المعدات وتجهيز الموقع ونقاط الاستقبال والضيافة">
      <div className="space-y-6">
        <EventWorkflowMap activeStage="operations" stats={{ requests: stats.pendingRequests, planning: stats.pendingPlans, operations: stats.activeOperations, procurement: stats.totalPurchases, evaluation: stats.totalEvaluations }} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي العمليات" value={operations?.length || 0} icon={Wrench} variant="blue" />
          <StatCard title="مجدولة" value={operations?.filter(o => o.status === "مجدولة").length || 0} icon={Clock} variant="yellow" />
          <StatCard title="قيد التنفيذ" value={operations?.filter(o => o.status === "قيد التنفيذ").length || 0} icon={Wrench} variant="peach" />
          <StatCard title="مكتملة" value={operations?.filter(o => o.status === "مكتملة").length || 0} icon={CheckCircle2} variant="green" />
        </div>

        {/* تنبيهات العمليات المتأخرة */}
        {overdueOps.length > 0 && (
          <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 flex items-center gap-3">
            <div className="bg-destructive/20 rounded-full p-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-destructive">⚠️ {overdueOps.length} عملية متأخرة عن الموعد المحدد</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {overdueOps.slice(0, 3).map(o => o.title).join("، ")}
                {overdueOps.length > 3 && ` و${overdueOps.length - 3} أخرى`}
              </p>
            </div>
            <Button variant="outline" size="sm" className="gap-1 border-destructive/30 text-destructive hover:bg-destructive/10" onClick={() => setEventFilter("overdue")}>
              <Bell className="h-3.5 w-3.5" /> عرض المتأخرة
            </Button>
          </div>
        )}

        {/* ملخص الفعاليات المرتبطة */}
        {eventGroups.length > 1 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-muted-foreground flex items-center gap-1"><Filter className="h-3.5 w-3.5" /> حصر العمليات حسب الفعالية</p>
            <div className="flex gap-2 flex-wrap">
              <Button variant={eventFilter === "all" ? "default" : "outline"} size="sm" className="gap-1 text-xs h-8" onClick={() => setEventFilter("all")}>
                الكل <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{operations?.length || 0}</Badge>
              </Button>
              {eventsWithOps.map(ev => {
                const evOps = operations?.filter(o => o.event_request_id === ev.id) || []
                const completedCount = evOps.filter(o => o.status === "مكتملة").length
                const overdueCount = evOps.filter(o => o.status !== "مكتملة" && o.scheduled_date < today).length
                const progressPct = evOps.length > 0 ? Math.round((completedCount / evOps.length) * 100) : 0
                return (
                  <Button key={ev.id} variant={eventFilter === ev.id ? "default" : "outline"} size="sm" className="gap-1.5 text-xs h-auto py-1.5 px-3" onClick={() => setEventFilter(ev.id)}>
                    <div className="text-right">
                      <span className="block">{ev.title}</span>
                      <span className="text-[10px] opacity-70">{completedCount}/{ev.count} مكتملة • {progressPct}%</span>
                    </div>
                    {overdueCount > 0 && <Badge variant="destructive" className="text-[10px] px-1 py-0">{overdueCount}</Badge>}
                  </Button>
                )
              })}
              {eventGroups.some(g => !g.eventId) && (
                <Button variant={eventFilter === "unlinked" ? "default" : "outline"} size="sm" className="gap-1 text-xs h-8" onClick={() => setEventFilter("unlinked")}>
                  غير مرتبطة <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{eventGroups.find(g => !g.eventId)?.ops.length || 0}</Badge>
                </Button>
              )}
              {overdueOps.length > 0 && (
                <Button variant={eventFilter === "overdue" ? "destructive" : "outline"} size="sm" className="gap-1 text-xs h-8 border-destructive/30 text-destructive hover:bg-destructive/10" onClick={() => setEventFilter("overdue")}>
                  <AlertTriangle className="h-3 w-3" /> متأخرة <Badge variant="destructive" className="text-[10px] px-1.5 py-0">{overdueOps.length}</Badge>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* ملخص تقدم الفعالية المُختارة */}
        {eventFilter !== "all" && eventFilter !== "unlinked" && eventFilter !== "overdue" && (() => {
          const evOps = operations?.filter(o => o.event_request_id === eventFilter) || []
          const completed = evOps.filter(o => o.status === "مكتملة").length
          const inProgress = evOps.filter(o => o.status === "قيد التنفيذ").length
          const scheduled = evOps.filter(o => o.status === "مجدولة").length
          const overdue = evOps.filter(o => o.status !== "مكتملة" && o.scheduled_date < today).length
          const totalProgress = evOps.length > 0 ? Math.round(evOps.reduce((s, o) => s + o.progress_percentage, 0) / evOps.length) : 0
          return (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    ملخص عمليات: {eventsWithOps.find(e => e.id === eventFilter)?.title}
                  </h4>
                  <span className="text-lg font-bold text-primary">{totalProgress}%</span>
                </div>
                <Progress value={totalProgress} className="h-2.5 mb-3" />
                <div className="grid grid-cols-4 gap-3 text-center text-xs">
                  <div className="bg-background rounded-lg p-2 border">
                    <p className="text-lg font-bold text-muted-foreground">{scheduled}</p><p className="text-muted-foreground">مجدولة</p>
                  </div>
                  <div className="bg-background rounded-lg p-2 border">
                    <p className="text-lg font-bold text-secondary">{inProgress}</p><p className="text-muted-foreground">قيد التنفيذ</p>
                  </div>
                  <div className="bg-background rounded-lg p-2 border">
                    <p className="text-lg font-bold text-primary">{completed}</p><p className="text-muted-foreground">مكتملة</p>
                  </div>
                  <div className="bg-background rounded-lg p-2 border">
                    <p className="text-lg font-bold text-destructive">{overdue}</p><p className="text-muted-foreground">متأخرة</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })()}

        <div className="flex justify-between items-center gap-3 flex-wrap">
          <div className="flex gap-2 items-center flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم، العنوان، المسؤول..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
            <Button variant="outline" size="sm" onClick={handleAI} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل AI</Button>
            <Button className="btn-primary" onClick={() => setShowNew(true)}><Plus className="h-4 w-4 ml-1" /> عملية جديدة</Button>
          </div>
        </div>

        {isLoading ? <Skeleton className="h-64 rounded-xl" /> : (
          <Card className="shadow-elegant"><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">الرقم</TableHead>
                <TableHead className="text-right">النوع</TableHead>
                <TableHead className="text-right">العنوان</TableHead>
                <TableHead className="text-right">الفعالية</TableHead>
                <TableHead className="text-right">التاريخ</TableHead>
                <TableHead className="text-right">الموقع</TableHead>
                <TableHead className="text-right">المسؤول</TableHead>
                <TableHead className="text-right">التقدم</TableHead>
                <TableHead className="text-right">الحالة</TableHead>
                <TableHead className="text-right">إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtered?.map(o => {
                  const isOverdue = o.status !== "مكتملة" && o.scheduled_date < today
                  return (
                  <TableRow key={o.id} className={`cursor-pointer hover:bg-muted/30 ${isOverdue ? "bg-destructive/5" : ""}`} onClick={() => setSelected(o)}>
                    <TableCell className="font-mono text-primary text-xs">{o.operation_number}</TableCell>
                    <TableCell className="text-xs">{o.operation_type.replace(/_/g, " ")}</TableCell>
                    <TableCell className="text-sm font-medium">
                      <span className="flex items-center gap-1.5">
                        {isOverdue && <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                        {o.title}
                      </span>
                    </TableCell>
                    <TableCell className="text-xs">{(o as any).event_request?.title || "—"}</TableCell>
                    <TableCell className={`text-xs ${isOverdue ? "text-destructive font-bold" : ""}`}>{o.scheduled_date}</TableCell>
                    <TableCell className="text-xs">{o.location || "—"}</TableCell>
                    <TableCell className="text-xs">{o.assigned_to || "—"}</TableCell>
                    <TableCell>
                      <button className="w-20 group" onClick={e => { e.stopPropagation(); setProgressUpdate({ id: o.id, value: o.progress_percentage }) }}>
                        <Progress value={o.progress_percentage} className="h-2" />
                        <span className="text-[10px] text-muted-foreground group-hover:text-primary">{o.progress_percentage}%</span>
                      </button>
                    </TableCell>
                    <TableCell>
                      {isOverdue ? (
                        <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" /> متأخرة</Badge>
                      ) : (
                        <Badge variant={o.status === "مكتملة" ? "default" : o.status === "قيد التنفيذ" ? "secondary" : "outline"}>{o.status}</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setSelected(o)}
                        onEdit={() => { setEditItem(o); setShowEdit(true) }}
                        onDelete={canDelete(o) ? () => setDeleteId(o.id) : undefined}
                        onPrint={() => handlePrint(o)}
                        printConfig={{
                          title: `عملية ميدانية - ${o.operation_number}`,
                          formCode: o.operation_number,
                          getContentHTML: () => `<p><strong>${o.title}</strong></p><p>النوع: ${o.operation_type}</p><p>التاريخ: ${o.scheduled_date}</p><p>التقدم: ${o.progress_percentage}%</p>`,
                        }}
                        extraActions={[
                          ...(o.status === "مجدولة" ? [{ label: "بدء التنفيذ", icon: <Play className="h-3.5 w-3.5" />, onClick: () => updateOp.mutate({ id: o.id, status: "قيد التنفيذ", progress_percentage: 10, actual_start_time: new Date().toISOString() }) }] : []),
                          ...(o.status === "قيد التنفيذ" ? [{ label: "إنهاء", icon: <Square className="h-3.5 w-3.5" />, onClick: () => updateOp.mutate({ id: o.id, status: "مكتملة", progress_percentage: 100, actual_end_time: new Date().toISOString() }) }] : []),
                        ]}
                        hide={canDelete(o) ? [] : ["delete"]}
                      />
                    </TableCell>
                  </TableRow>
                  )
                })}

                {(!filtered || filtered.length === 0) && <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد عمليات</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        )}

        {/* تحديث التقدم */}
        <Dialog open={!!progressUpdate} onOpenChange={() => setProgressUpdate(null)}>
          <DialogContent className="max-w-sm" dir="rtl">
            <DialogHeader><DialogTitle>تحديث نسبة التقدم</DialogTitle></DialogHeader>
            {progressUpdate && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>النسبة المئوية: {progressUpdate.value}%</Label>
                  <Input type="range" min={0} max={100} step={5} value={progressUpdate.value} onChange={e => setProgressUpdate({ ...progressUpdate, value: parseInt(e.target.value) })} />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setProgressUpdate(null)} className="flex-1">إلغاء</Button>
                  <Button className="flex-1 btn-primary" onClick={handleProgressUpdate} disabled={updateOp.isPending}>تحديث</Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* نموذج عملية جديدة */}
        <Dialog open={showNew} onOpenChange={(v) => { setShowNew(v); if (!v) { setSelectedEventId(null); setSelectedPlanId(null) } }}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto p-0 gap-0" dir="rtl">
            <div className="px-6 py-3 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader><DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2"><Wrench className="h-5 w-5" /> عملية ميدانية جديدة</DialogTitle></DialogHeader>
              <FormAIAssistant
                formType="event_operation"
                onFillFields={(fields) => {
                  const form = opFormRef.current
                  if (!form) return
                  Object.entries(fields).forEach(([key, val]) => {
                    const el = form.querySelector(`[name="${key}"]`) as HTMLInputElement | HTMLTextAreaElement | null
                    if (el) { el.value = val; el.dispatchEvent(new Event("input", { bubbles: true })) }
                  })
                }}
              />
            </div>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              createOp.mutate({
                operation_type: fd.get("opType") as string,
                title: fd.get("title") as string,
                description: fd.get("description") as string || undefined,
                scheduled_date: fd.get("date") as string,
                scheduled_time: fd.get("time") as string || undefined,
                location: fd.get("location") as string || undefined,
                assigned_to: fd.get("assignedTo") as string || undefined,
                event_request_id: selectedEventId || undefined,
                event_plan_id: selectedPlanId || undefined,
                notes: fd.get("notes") as string || undefined,
              }, { onSuccess: () => { setShowNew(false); setSelectedEventId(null); setSelectedPlanId(null) } })
            }} className="p-5 space-y-4" ref={opFormRef}>
              {/* ربط بالفعالية والخطة */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs font-bold text-primary px-2">🔗 ربط بالفعالية</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>الفعالية المرتبطة</Label>
                    <Select value={selectedEventId || "none"} onValueChange={handleEventChange}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="اختر فعالية" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">— بدون ربط —</SelectItem>
                        {approvedRequests.map(r => <SelectItem key={r.id} value={r.id}>{r.request_number} - {r.title}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>الخطة المرتبطة</Label>
                    <Select value={selectedPlanId || "none"} onValueChange={handlePlanChange}>
                      <SelectTrigger className="h-11"><SelectValue placeholder="اختر خطة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">— بدون خطة —</SelectItem>
                        {approvedPlans.map(p => <SelectItem key={p.id} value={p.id}>{p.plan_number} - {p.title}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {selectedEvent && (
                  <div className="bg-muted/50 rounded-lg p-3 border border-border/50 text-xs space-y-1">
                    <p className="font-bold text-primary">📋 بيانات الفعالية المرتبطة:</p>
                    <div className="grid grid-cols-3 gap-2 text-muted-foreground">
                      <span>التاريخ: <strong className="text-foreground">{selectedEvent.event_date}</strong></span>
                      <span>المكان: <strong className="text-foreground">{selectedEvent.preferred_venue || "—"}</strong></span>
                      <span>الحضور: <strong className="text-foreground">{selectedEvent.expected_attendees || "—"}</strong></span>
                    </div>
                  </div>
                )}
              </div>

              {/* بيانات العملية */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-px flex-1 bg-border" />
                  <span className="text-xs font-bold text-muted-foreground px-2">✏️ بيانات العملية</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label>نوع العملية *</Label>
                    <Select name="opType" defaultValue="تجهيز_قاعة">
                      <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>{opTypes.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5 col-span-2"><Label>العنوان *</Label><Input name="title" required className="h-11" /></div>
                </div>
                <div className="space-y-1.5"><Label>الوصف</Label><Textarea name="description" rows={2} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>التاريخ *</Label>
                    <Input name="date" type="date" required className={`h-11 ${selectedEvent ? "bg-muted cursor-not-allowed" : ""}`} readOnly={!!selectedEvent} />
                    {selectedEvent && <p className="text-[10px] text-muted-foreground">مسحوب من الفعالية</p>}
                  </div>
                  <div className="space-y-1.5"><Label>الوقت</Label><Input name="time" type="time" className="h-11" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>الموقع</Label>
                    <Input name="location" className={`h-11 ${selectedEvent ? "bg-muted cursor-not-allowed" : ""}`} readOnly={!!selectedEvent} />
                    {selectedEvent && <p className="text-[10px] text-muted-foreground">مسحوب من الفعالية</p>}
                  </div>
                  <div className="space-y-1.5"><Label>المسؤول</Label><Input name="assignedTo" className="h-11" /></div>
                </div>
                <div className="space-y-1.5"><Label>ملاحظات</Label><Textarea name="notes" rows={2} /></div>
              </div>
              <Button type="submit" className="w-full btn-primary h-11" disabled={createOp.isPending}>
                {createOp.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />} إنشاء العملية
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* تعديل */}
        {editItem && (
          <Dialog open={showEdit} onOpenChange={v => { if (!v) { setShowEdit(false); setEditItem(null) } }}>
            <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
              <DialogHeader><DialogTitle>تعديل العملية الميدانية</DialogTitle></DialogHeader>
              <form onSubmit={e => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                updateOp.mutate({
                  id: editItem.id,
                  title: fd.get("title") as string,
                  description: fd.get("description") as string || undefined,
                  scheduled_date: fd.get("date") as string,
                  scheduled_time: fd.get("time") as string || undefined,
                  location: fd.get("location") as string || undefined,
                  assigned_to: fd.get("assignedTo") as string || undefined,
                  notes: fd.get("notes") as string || undefined,
                }, { onSuccess: () => { setShowEdit(false); setEditItem(null) } })
              }} className="space-y-4">
                <div className="space-y-2"><Label>العنوان</Label><Input name="title" defaultValue={editItem.title} required className="h-11" /></div>
                <div className="space-y-2"><Label>الوصف</Label><Textarea name="description" defaultValue={editItem.description || ""} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" defaultValue={editItem.scheduled_date} className="h-11" /></div>
                  <div className="space-y-2"><Label>الوقت</Label><Input name="time" type="time" defaultValue={editItem.scheduled_time || ""} className="h-11" /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>الموقع</Label><Input name="location" defaultValue={editItem.location || ""} className="h-11" /></div>
                  <div className="space-y-2"><Label>المسؤول</Label><Input name="assignedTo" defaultValue={editItem.assigned_to || ""} className="h-11" /></div>
                </div>
                <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editItem.notes || ""} /></div>
                <Button type="submit" className="w-full btn-primary" disabled={updateOp.isPending}>حفظ التعديلات</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}

        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف العملية"
          description="هل أنت متأكد من حذف هذه العملية؟"
          onConfirm={() => { if (deleteId) deleteOp.mutate(deleteId, { onSuccess: () => setDeleteId(null) }) }} />

        {/* تفاصيل العملية */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[580px] overflow-y-auto p-0" dir="rtl">
            <div className="px-6 py-4 sticky top-0 z-10" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <SheetHeader><SheetTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2"><Wrench className="h-5 w-5" /> تفاصيل العملية الميدانية</SheetTitle></SheetHeader>
              {selected && (
                <div className="flex items-center justify-between mt-2">
                  <Badge className="bg-white/20 text-white border-0">{selected.status}</Badge>
                  <span className="font-mono text-xs text-white/80">{selected.operation_number}</span>
                </div>
              )}
            </div>
            {selected && (
              <div className="p-6 space-y-5">
                <h3 className="font-bold text-lg">{selected.title}</h3>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Wrench, label: "النوع", value: selected.operation_type.replace(/_/g, " ") },
                    { icon: Calendar, label: "التاريخ", value: selected.scheduled_date },
                    { icon: Clock, label: "الوقت", value: selected.scheduled_time || "—" },
                    { icon: MapPin, label: "الموقع", value: selected.location || "—" },
                    { icon: Users, label: "المسؤول", value: selected.assigned_to || "—" },
                    { icon: Target, label: "الحالة", value: selected.status },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/50">
                      <item.icon className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0"><p className="text-[10px] text-muted-foreground">{item.label}</p><p className="text-xs font-semibold truncate">{item.value}</p></div>
                    </div>
                  ))}
                </div>
                <div><Label className="text-xs text-muted-foreground">التقدم</Label><Progress value={selected.progress_percentage} className="h-3 mt-1" /><p className="text-xs text-muted-foreground mt-1">{selected.progress_percentage}%</p></div>
                {selected.description && <div className="form-container"><p className="text-xs font-bold mb-1">الوصف</p><p className="text-sm text-muted-foreground">{selected.description}</p></div>}
                {selected.notes && <div className="form-container"><p className="text-xs font-bold mb-1">ملاحظات</p><p className="text-sm text-muted-foreground">{selected.notes}</p></div>}
                <div className="border-t pt-4 grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => handlePrint(selected)}><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                  <Button variant="outline" size="sm" className="gap-1" onClick={() => { setEditItem(selected); setShowEdit(true); setSelected(null) }}><Edit className="h-3.5 w-3.5" /> تعديل</Button>
                  {selected.status === "مجدولة" && (
                    <Button size="sm" className="gap-1 btn-primary" onClick={() => { updateOp.mutate({ id: selected.id, status: "قيد التنفيذ", progress_percentage: 10 }); setSelected(null) }}><Play className="h-3.5 w-3.5" /> بدء</Button>
                  )}
                  {selected.status === "قيد التنفيذ" && (
                    <Button size="sm" className="gap-1 btn-primary" onClick={() => { updateOp.mutate({ id: selected.id, status: "مكتملة", progress_percentage: 100 }); setSelected(null) }}><CheckCircle2 className="h-3.5 w-3.5" /> إنهاء</Button>
                  )}
                  {canDelete(selected) && (
                    <Button variant="destructive" size="sm" className="gap-1" onClick={() => { setDeleteId(selected.id); setSelected(null) }}><Trash2 className="h-3.5 w-3.5" /> حذف</Button>
                  )}
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        <AIResultSheet
          open={showAI}
          onOpenChange={setShowAI}
          title="تحليل العمليات الذكي"
          subtitle="تحليل مبني على بيانات العمليات الحالية"
          result={aiResult}
          loading={aiLoading}
          loadingContext={`يتم تحليل ${operations?.length || 0} عملية ميدانية`}
        />
      </div>
    </Layout>
  )
}
