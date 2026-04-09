import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useRef } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
import { Slider } from "@/components/ui/slider"
import {
  Plus, Loader2, Star, Sparkles, BarChart3, TrendingUp, Target, CheckCircle2,
  Printer, Download, Edit, Trash2, Search, DollarSign, Users, Calendar,
  Award, BookOpen, FileCheck, Lock, AlertTriangle, ThumbsUp, ThumbsDown,
  ClipboardCheck, ShieldCheck, Building2, Truck, CircleDot, ArrowLeft
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { EventWorkflowMap } from "@/components/events/EventWorkflowMap"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"
import { useEventEvaluations, useCreateEventEvaluation, useUpdateEventEvaluation, useDeleteEventEvaluation, useEventRequests, useEventPlans, useEventPurchases, useEventsAI, useEventsStats } from "@/hooks/useEventsData"
import type { EventEvaluation as EvalType } from "@/hooks/useEventsData"
import { printEventEvaluation } from "@/utils/eventsPrintTemplates"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { toast } from "@/components/ui/sonner"

// ==================== Types ====================
interface VendorEval {
  vendorName: string
  category: string
  qualityScore: number
  deliveryScore: number
  priceScore: number
  communicationScore: number
  overallScore: number
  recommendation: "ممتاز" | "جيد" | "مقبول" | "غير مقبول"
  notes: string
}

interface Lesson {
  category: string
  description: string
  impact: "إيجابي" | "سلبي"
  actionRequired: string
}

// ==================== Helpers ====================
const closureChecklist = [
  { id: "budget", label: "تسوية الميزانية والمطالبات المالية", category: "مالي" },
  { id: "invoices", label: "تحصيل جميع الفواتير من الموردين", category: "مالي" },
  { id: "assets_return", label: "إرجاع المعدات والأصول المستعارة", category: "تشغيلي" },
  { id: "venue_handover", label: "تسليم الموقع/القاعة بعد التفكيك", category: "تشغيلي" },
  { id: "vendor_eval", label: "تقييم أداء الموردين", category: "تقييم" },
  { id: "attendee_feedback", label: "جمع استبيانات رضا الحضور", category: "تقييم" },
  { id: "lessons_doc", label: "توثيق الدروس المستفادة", category: "توثيق" },
  { id: "photos_archive", label: "أرشفة الصور والوثائق", category: "توثيق" },
  { id: "report_submit", label: "إعداد وتقديم التقرير النهائي", category: "إداري" },
  { id: "thank_letters", label: "إرسال رسائل شكر للرعاة والمشاركين", category: "إداري" },
]

const vendorCategories = ["ضيافة", "نقل", "تقنية", "طباعة", "ديكور", "أمن", "إعلام", "أخرى"]
const lessonCategories = ["تخطيط", "لوجستيات", "تواصل", "ميزانية", "موردون", "حضور", "تقنية", "أخرى"]

const ratingLabel = (r: number) => r >= 4.5 ? "ممتاز" : r >= 3.5 ? "جيد جداً" : r >= 2.5 ? "جيد" : r >= 1.5 ? "مقبول" : "ضعيف"
const ratingColor = (r: number) => r >= 4 ? "text-success" : r >= 3 ? "text-primary" : r >= 2 ? "text-warning" : "text-destructive"

export default function EventEvaluation() {
  const { data: evaluations, isLoading } = useEventEvaluations()
  const { data: requests } = useEventRequests()
  const { data: plans } = useEventPlans()
  const { data: purchases } = useEventPurchases()
  const createEval = useCreateEventEvaluation()
  const updateEval = useUpdateEventEvaluation()
  const deleteEval = useDeleteEventEvaluation()
  const eventsAI = useEventsAI()
  const stats = useEventsStats()

  // UI state
  const [activeTab, setActiveTab] = useState("evaluations")
  const [showNew, setShowNew] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editItem, setEditItem] = useState<EvalType | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [aiTitle, setAiTitle] = useState("")
  const [selected, setSelected] = useState<EvalType | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [attachmentTarget, setAttachmentTarget] = useState<EvalType | null>(null)
  const [attachments, setAttachments] = useState<{ name: string; url: string; uploadedAt: string; type: string; size: number }[]>([])

  // Closure state
  const [closureChecks, setClosureChecks] = useState<Record<string, boolean>>({})
  const [closureEvalId, setClosureEvalId] = useState<string | null>(null)

  // Vendor eval state
  const [vendorEvals, setVendorEvals] = useState<VendorEval[]>([])
  const [showVendorForm, setShowVendorForm] = useState(false)

  // Lessons state
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [showLessonForm, setShowLessonForm] = useState(false)

  // New form state
  const [newFormTab, setNewFormTab] = useState("basic")
  const formRef = useRef<HTMLFormElement>(null)

  const filtered = evaluations?.filter(ev => {
    if (!search) return true
    const eventTitle = requests?.find(r => r.id === ev.event_request_id)?.title || ""
    return ev.evaluation_number.includes(search) || eventTitle.includes(search)
  })

  // ==================== AI Handlers ====================
  const runAI = async (type: string, context: Record<string, unknown>, title: string) => {
    setAiLoading(true); setShowAI(true); setAiResult(""); setAiTitle(title)
    try {
      const result = await eventsAI.mutateAsync({ type: type as any, context })
      setAiResult(result?.suggestion || "")
    } catch { setAiResult("حدث خطأ") }
    finally { setAiLoading(false) }
  }

  const handleAnalyze = (ev?: EvalType | null) => {
    const e = ev || selected
    const req = requests?.find(r => r.id === e?.event_request_id)
    runAI("analyze_event", {
      eventTitle: req?.title || "فعالية",
      approvedBudget: req?.estimated_budget || 50000,
      actualCost: e?.total_actual_cost || 0,
      expectedAttendees: req?.expected_attendees || 50,
      actualAttendees: e?.actual_attendees || 0,
      attendeeRating: e?.overall_rating || 3,
      notes: e?.feedback_summary || "",
      objectiveAchieved: e?.objective_achieved,
      variancePercentage: e?.variance_percentage,
    }, "تحليل أداء الفعالية الشامل")
  }

  const handleLessons = () => runAI("lessons_learned", {
    eventType: "فعالية مؤسسية",
    challenges: ["تأخر الموردين", "نقص المعدات", "تجاوز الميزانية"],
    successes: ["حضور فاق التوقعات", "رضا عالي للمشاركين", "تنسيق ممتاز"],
    teamFeedback: "أداء الفريق جيد مع ملاحظات حول التواصل",
    recommendations: "تحسين آلية اختيار الموردين وزيادة فترة التحضير",
  }, "الدروس المستفادة والتوصيات الاستراتيجية")

  const handleVendorAI = () => runAI("analyze_event", {
    analysisType: "vendor_evaluation",
    vendors: vendorEvals.map(v => ({ name: v.vendorName, category: v.category, score: v.overallScore })),
    totalSpend: purchases?.reduce((s, p) => s + p.amount, 0) || 0,
    vendorCount: vendorEvals.length,
  }, "تقييم وتحليل أداء الموردين بالذكاء الاصطناعي")

  const handleImprovementAI = () => runAI("lessons_learned", {
    analysisType: "improvement_plan",
    lessons: lessons.map(l => ({ category: l.category, description: l.description, impact: l.impact })),
    overallRating: avgRating,
    totalEvaluations: evaluations?.length || 0,
    objectiveRate: evaluations?.length ? (evaluations.filter(e => e.objective_achieved).length / evaluations.length * 100) : 0,
  }, "خطة التحسين والتطوير المستمر")

  // ==================== Actions ====================
  const handleExportCSV = () => {
    if (!filtered?.length) { toast.info("لا توجد بيانات"); return }
    const headers = ["الرقم", "الفعالية", "التكلفة الفعلية", "الانحراف%", "الحضور", "التقييم", "الهدف", "الحالة"]
    const rows = filtered.map(ev => [
      ev.evaluation_number,
      requests?.find(r => r.id === ev.event_request_id)?.title || "",
      ev.total_actual_cost,
      `${ev.variance_percentage?.toFixed(1)}%`,
      ev.actual_attendees || "",
      ev.overall_rating || "",
      ev.objective_achieved ? "محقق" : "غير محقق",
      ev.status
    ])
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `تقييمات_الفعاليات_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url); toast.success("تم تصدير البيانات")
  }

  const handlePrint = (ev?: EvalType | null) => {
    const e = ev || selected
    if (!e) return
    const eventTitle = requests?.find(r => r.id === e.event_request_id)?.title || "—"
    printEventEvaluation(e, eventTitle)
  }

  const handleClosure = (evalId: string) => {
    const completedChecks = Object.values(closureChecks).filter(Boolean).length
    if (completedChecks < closureChecklist.length) {
      toast.warning(`يجب إكمال جميع بنود قائمة الإقفال (${completedChecks}/${closureChecklist.length})`)
      return
    }
    updateEval.mutate({
      id: evalId,
      status: "مقفل",
      reviewed_at: new Date().toISOString(),
    }, {
      onSuccess: () => {
        toast.success("تم إقفال الفعالية بنجاح")
        setClosureEvalId(null)
        setClosureChecks({})
      }
    })
  }

  const canDelete = (ev: EvalType) => ev.status === "مسودة"
  const avgRating = evaluations?.length ? (evaluations.reduce((s, e) => s + (e.overall_rating || 0), 0) / evaluations.length) : 0
  const closedCount = evaluations?.filter(e => e.status === "مقفل").length || 0
  const completedCount = evaluations?.filter(e => e.status === "مكتمل").length || 0
  const closureProgress = closureChecklist.length > 0 ? (Object.values(closureChecks).filter(Boolean).length / closureChecklist.length * 100) : 0

  // ==================== Vendor Form Handlers ====================
  const handleAddVendor = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const quality = parseInt(fd.get("quality") as string) || 3
    const delivery = parseInt(fd.get("delivery") as string) || 3
    const price = parseInt(fd.get("price") as string) || 3
    const communication = parseInt(fd.get("communication") as string) || 3
    const overall = (quality + delivery + price + communication) / 4
    const newVendor: VendorEval = {
      vendorName: fd.get("vendorName") as string,
      category: fd.get("category") as string,
      qualityScore: quality,
      deliveryScore: delivery,
      priceScore: price,
      communicationScore: communication,
      overallScore: Math.round(overall * 10) / 10,
      recommendation: overall >= 4 ? "ممتاز" : overall >= 3 ? "جيد" : overall >= 2 ? "مقبول" : "غير مقبول",
      notes: fd.get("notes") as string || "",
    }
    setVendorEvals(prev => [...prev, newVendor])
    setShowVendorForm(false)
    toast.success("تم إضافة تقييم المورد")
  }

  const handleAddLesson = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const newLesson: Lesson = {
      category: fd.get("category") as string,
      description: fd.get("description") as string,
      impact: fd.get("impact") as "إيجابي" | "سلبي",
      actionRequired: fd.get("action") as string,
    }
    setLessons(prev => [...prev, newLesson])
    setShowLessonForm(false)
    toast.success("تم إضافة الدرس المستفاد")
  }

  return (
    <Layout title="الإقفال والتقييم" subtitle="تقييم الفعاليات والدروس المستفادة وتقييم الموردين وخطط التحسين">
      <div className="space-y-6">
        <EventWorkflowMap activeStage="evaluation" stats={{ requests: stats.pendingRequests, planning: stats.pendingPlans, operations: stats.activeOperations, procurement: stats.totalPurchases, evaluation: stats.totalEvaluations }} />

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <StatCard title="إجمالي التقييمات" value={evaluations?.length || 0} icon={Star} variant="blue" />
          <StatCard title="متوسط التقييم" value={avgRating > 0 ? `${avgRating.toFixed(1)}/5` : "—"} icon={Target} variant="green" />
          <StatCard title="التكلفة الفعلية" value={`${(evaluations?.reduce((s, e) => s + (e.total_actual_cost || 0), 0) || 0).toLocaleString()} ر.س`} icon={DollarSign} variant="peach" />
          <StatCard title="الأهداف المحققة" value={evaluations?.filter(e => e.objective_achieved).length || 0} icon={TrendingUp} variant="yellow" />
          <StatCard title="فعاليات مقفلة" value={closedCount} icon={Lock} variant="blue" />
        </div>

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="w-full justify-end">
            <TabsTrigger value="evaluations" className="gap-1.5"><ClipboardCheck className="h-3.5 w-3.5" /> تقييمات الفعاليات</TabsTrigger>
            <TabsTrigger value="closure" className="gap-1.5"><Lock className="h-3.5 w-3.5" /> إقفال الفعاليات</TabsTrigger>
            <TabsTrigger value="vendors" className="gap-1.5"><Building2 className="h-3.5 w-3.5" /> تقييم الموردين</TabsTrigger>
            <TabsTrigger value="lessons" className="gap-1.5"><BookOpen className="h-3.5 w-3.5" /> الدروس المستفادة</TabsTrigger>
            <TabsTrigger value="improvement" className="gap-1.5"><TrendingUp className="h-3.5 w-3.5" /> خطة التحسين</TabsTrigger>
          </TabsList>

          {/* ==================== TAB 1: Evaluations ==================== */}
          <TabsContent value="evaluations">
            <div className="space-y-4">
              <div className="flex justify-between items-center gap-3 flex-wrap">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالرقم أو اسم الفعالية..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1"><Download className="h-3.5 w-3.5" /> تصدير</Button>
                  <Button variant="outline" size="sm" onClick={handleLessons} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل AI</Button>
                  <Button className="btn-primary" onClick={() => { setShowNew(true); setNewFormTab("basic") }}><Plus className="h-4 w-4 ml-1" /> تقييم جديد</Button>
                </div>
              </div>

              {isLoading ? <Skeleton className="h-64 rounded-xl" /> : (
                <Card className="shadow-elegant"><CardContent className="p-0">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">الفعالية</TableHead>
                      <TableHead className="text-right">التكلفة الفعلية</TableHead>
                      <TableHead className="text-right">الانحراف</TableHead>
                      <TableHead className="text-right">الحضور</TableHead>
                      <TableHead className="text-right">التقييم</TableHead>
                      <TableHead className="text-right">الهدف</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {filtered?.map(ev => (
                        <TableRow key={ev.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelected(ev)}>
                          <TableCell className="font-mono text-primary text-xs">{ev.evaluation_number}</TableCell>
                          <TableCell className="text-xs">{requests?.find(r => r.id === ev.event_request_id)?.title || "—"}</TableCell>
                          <TableCell className="text-xs font-mono">{ev.total_actual_cost?.toLocaleString()} ر.س</TableCell>
                          <TableCell className={`text-xs font-mono ${(ev.variance_percentage || 0) > 0 ? "text-destructive" : "text-success"}`}>
                            {(ev.variance_percentage || 0) > 0 ? "+" : ""}{ev.variance_percentage?.toFixed(1)}%
                          </TableCell>
                          <TableCell className="text-xs">{ev.actual_attendees || "—"}</TableCell>
                          <TableCell className="text-xs">{ev.overall_rating ? "⭐".repeat(Math.min(ev.overall_rating, 5)) : "—"}</TableCell>
                          <TableCell>{ev.objective_achieved != null ? <Badge variant={ev.objective_achieved ? "default" : "destructive"}>{ev.objective_achieved ? "محقق" : "غير محقق"}</Badge> : "—"}</TableCell>
                          <TableCell>
                            <Badge variant={ev.status === "مقفل" ? "default" : ev.status === "مكتمل" ? "secondary" : "outline"}>
                              {ev.status === "مقفل" && <Lock className="h-3 w-3 ml-1" />}
                              {ev.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setSelected(ev)}
                              onEdit={ev.status !== "مقفل" ? () => { setEditItem(ev); setShowEdit(true) } : undefined}
                              onDelete={canDelete(ev) ? () => setDeleteId(ev.id) : undefined}
                              onPrint={() => handlePrint(ev)}
                              onAttachments={() => setAttachmentTarget(ev)}
                              extraActions={[
                                ...(ev.status === "مسودة" ? [{ label: "إتمام التقييم", icon: <CheckCircle2 className="h-3.5 w-3.5" />, onClick: () => updateEval.mutate({ id: ev.id, status: "مكتمل", submitted_at: new Date().toISOString() }) }] : []),
                                ...(ev.status === "مكتمل" ? [{ label: "بدء الإقفال", icon: <Lock className="h-3.5 w-3.5" />, onClick: () => { setClosureEvalId(ev.id); setActiveTab("closure") } }] : []),
                                { label: "تحليل AI", icon: <Sparkles className="h-3.5 w-3.5" />, onClick: () => handleAnalyze(ev) },
                              ]}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!filtered || filtered.length === 0) && <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد تقييمات</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent></Card>
              )}
            </div>
          </TabsContent>

          {/* ==================== TAB 2: Closure ==================== */}
          <TabsContent value="closure">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-bold flex items-center gap-2"><Lock className="h-5 w-5 text-primary" /> إقفال الفعاليات</h3>
                {!closureEvalId && (
                  <Select onValueChange={v => { setClosureEvalId(v); setClosureChecks({}) }}>
                    <SelectTrigger className="w-72"><SelectValue placeholder="اختر فعالية للإقفال" /></SelectTrigger>
                    <SelectContent>
                      {evaluations?.filter(e => e.status === "مكتمل").map(e => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.evaluation_number} - {requests?.find(r => r.id === e.event_request_id)?.title || "فعالية"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {closureEvalId ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Checklist */}
                  <Card className="lg:col-span-2 shadow-elegant">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-base flex items-center gap-2">
                          <FileCheck className="h-5 w-5 text-primary" /> قائمة فحص الإقفال
                        </CardTitle>
                        <Button variant="ghost" size="sm" onClick={() => { setClosureEvalId(null); setClosureChecks({}) }}>
                          <ArrowLeft className="h-4 w-4 ml-1" /> رجوع
                        </Button>
                      </div>
                      <Progress value={closureProgress} className="h-2 mt-2" />
                      <p className="text-xs text-muted-foreground mt-1">
                        {Object.values(closureChecks).filter(Boolean).length} / {closureChecklist.length} مكتمل ({closureProgress.toFixed(0)}%)
                      </p>
                    </CardHeader>
                    <CardContent className="space-y-1">
                      {["مالي", "تشغيلي", "تقييم", "توثيق", "إداري"].map(cat => (
                        <div key={cat}>
                          <p className="text-xs font-bold text-muted-foreground mt-3 mb-1.5 flex items-center gap-1">
                            <CircleDot className="h-3 w-3" /> {cat}
                          </p>
                          {closureChecklist.filter(c => c.category === cat).map(item => (
                            <div key={item.id} className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-muted/30 transition-colors border border-transparent hover:border-border/50">
                              <Checkbox
                                checked={closureChecks[item.id] || false}
                                onCheckedChange={checked => setClosureChecks(prev => ({ ...prev, [item.id]: !!checked }))}
                              />
                              <span className={`text-sm flex-1 ${closureChecks[item.id] ? "line-through text-muted-foreground" : ""}`}>
                                {item.label}
                              </span>
                              {closureChecks[item.id] && <CheckCircle2 className="h-4 w-4 text-success" />}
                            </div>
                          ))}
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  {/* Closure Summary */}
                  <Card className="shadow-elegant">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <ShieldCheck className="h-5 w-5 text-secondary" /> ملخص الإقفال
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {(() => {
                        const ev = evaluations?.find(e => e.id === closureEvalId)
                        const req = requests?.find(r => r.id === ev?.event_request_id)
                        return ev ? (
                          <>
                            <div className="space-y-2">
                              {[
                                { label: "الفعالية", value: req?.title || "—", icon: Calendar },
                                { label: "التكلفة الفعلية", value: `${ev.total_actual_cost?.toLocaleString()} ر.س`, icon: DollarSign },
                                { label: "الانحراف", value: `${ev.variance_percentage?.toFixed(1)}%`, icon: TrendingUp },
                                { label: "الحضور", value: `${ev.actual_attendees || "—"}`, icon: Users },
                                { label: "التقييم", value: `${ev.overall_rating || "—"}/5`, icon: Star },
                              ].map((item, i) => (
                                <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/40">
                                  <item.icon className="h-4 w-4 text-primary shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-[10px] text-muted-foreground">{item.label}</p>
                                    <p className="text-xs font-semibold">{item.value}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="border-t pt-3 space-y-2">
                              <Button
                                className="w-full btn-primary gap-2"
                                disabled={closureProgress < 100 || updateEval.isPending}
                                onClick={() => handleClosure(closureEvalId)}
                              >
                                {updateEval.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                                إقفال الفعالية نهائياً
                              </Button>
                              {closureProgress < 100 && (
                                <p className="text-[10px] text-destructive text-center flex items-center justify-center gap-1">
                                  <AlertTriangle className="h-3 w-3" /> أكمل جميع البنود للإقفال
                                </p>
                              )}
                            </div>
                          </>
                        ) : <p className="text-sm text-muted-foreground">لم يتم العثور على التقييم</p>
                      })()}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <Card className="shadow-elegant">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Lock className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">اختر فعالية مكتملة لبدء عملية الإقفال</p>
                    <p className="text-xs mt-1">يتطلب الإقفال إكمال قائمة فحص شاملة تضمن توثيق كافة الجوانب المالية والتشغيلية</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* ==================== TAB 3: Vendor Evaluation ==================== */}
          <TabsContent value="vendors">
            <div className="space-y-4">
              <div className="flex justify-between items-center gap-3">
                <h3 className="text-lg font-bold flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /> تقييم الموردين</h3>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleVendorAI} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> تحليل AI</Button>
                  <Button className="btn-primary" onClick={() => setShowVendorForm(true)}><Plus className="h-4 w-4 ml-1" /> تقييم مورد</Button>
                </div>
              </div>

              {vendorEvals.length > 0 ? (
                <Card className="shadow-elegant"><CardContent className="p-0">
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">المورد</TableHead>
                      <TableHead className="text-right">الفئة</TableHead>
                      <TableHead className="text-right">الجودة</TableHead>
                      <TableHead className="text-right">التسليم</TableHead>
                      <TableHead className="text-right">السعر</TableHead>
                      <TableHead className="text-right">التواصل</TableHead>
                      <TableHead className="text-right">الإجمالي</TableHead>
                      <TableHead className="text-right">التوصية</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {vendorEvals.map((v, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-semibold text-xs">{v.vendorName}</TableCell>
                          <TableCell className="text-xs"><Badge variant="outline">{v.category}</Badge></TableCell>
                          <TableCell className="text-xs">{v.qualityScore}/5</TableCell>
                          <TableCell className="text-xs">{v.deliveryScore}/5</TableCell>
                          <TableCell className="text-xs">{v.priceScore}/5</TableCell>
                          <TableCell className="text-xs">{v.communicationScore}/5</TableCell>
                          <TableCell className={`text-xs font-bold ${ratingColor(v.overallScore)}`}>{v.overallScore}/5</TableCell>
                          <TableCell>
                            <Badge variant={v.recommendation === "ممتاز" ? "default" : v.recommendation === "جيد" ? "secondary" : v.recommendation === "مقبول" ? "outline" : "destructive"}>
                              {v.recommendation}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" onClick={() => setVendorEvals(prev => prev.filter((_, idx) => idx !== i))}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent></Card>
              ) : (
                <Card className="shadow-elegant">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <Building2 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">لم يتم تقييم أي مورد بعد</p>
                    <p className="text-xs mt-1">أضف تقييمات للموردين المشاركين في الفعاليات وفق معايير الجودة والتسليم والسعر</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* ==================== TAB 4: Lessons Learned ==================== */}
          <TabsContent value="lessons">
            <div className="space-y-4">
              <div className="flex justify-between items-center gap-3">
                <h3 className="text-lg font-bold flex items-center gap-2"><BookOpen className="h-5 w-5 text-primary" /> الدروس المستفادة</h3>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleLessons} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> توليد AI</Button>
                  <Button className="btn-primary" onClick={() => setShowLessonForm(true)}><Plus className="h-4 w-4 ml-1" /> درس جديد</Button>
                </div>
              </div>

              {lessons.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {lessons.map((l, i) => (
                    <Card key={i} className="shadow-elegant hover:shadow-lg transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-[10px]">{l.category}</Badge>
                            <Badge variant={l.impact === "إيجابي" ? "default" : "destructive"} className="text-[10px]">
                              {l.impact === "إيجابي" ? <ThumbsUp className="h-3 w-3 ml-1" /> : <ThumbsDown className="h-3 w-3 ml-1" />}
                              {l.impact}
                            </Badge>
                          </div>
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => setLessons(prev => prev.filter((_, idx) => idx !== i))}>
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </Button>
                        </div>
                        <p className="text-sm mt-2 font-medium">{l.description}</p>
                        {l.actionRequired && (
                          <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                            <Target className="h-3 w-3 text-secondary" /> الإجراء: {l.actionRequired}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="shadow-elegant">
                  <CardContent className="py-12 text-center text-muted-foreground">
                    <BookOpen className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">لم يتم توثيق أي دروس بعد</p>
                    <p className="text-xs mt-1">وثّق الدروس الإيجابية والسلبية لتحسين أداء الفعاليات المستقبلية</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* ==================== TAB 5: Improvement ==================== */}
          <TabsContent value="improvement">
            <div className="space-y-4">
              <div className="flex justify-between items-center gap-3">
                <h3 className="text-lg font-bold flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" /> خطة التحسين والتطوير</h3>
                <Button variant="outline" size="sm" onClick={handleImprovementAI} className="gap-1"><Sparkles className="h-3.5 w-3.5" /> خطة تحسين AI</Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> ملخص الأداء</CardTitle></CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">متوسط التقييم</span>
                      <span className={`text-sm font-bold ${ratingColor(avgRating)}`}>{avgRating.toFixed(1)}/5 ({ratingLabel(avgRating)})</span>
                    </div>
                    <Progress value={avgRating * 20} className="h-2" />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">نسبة تحقق الأهداف</span>
                      <span className="text-sm font-bold">{evaluations?.length ? ((evaluations.filter(e => e.objective_achieved).length / evaluations.length) * 100).toFixed(0) : 0}%</span>
                    </div>
                    <Progress value={evaluations?.length ? (evaluations.filter(e => e.objective_achieved).length / evaluations.length) * 100 : 0} className="h-2" />
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">نسبة الإقفال</span>
                      <span className="text-sm font-bold">{evaluations?.length ? ((closedCount / evaluations.length) * 100).toFixed(0) : 0}%</span>
                    </div>
                    <Progress value={evaluations?.length ? (closedCount / evaluations.length) * 100 : 0} className="h-2" />
                  </CardContent>
                </Card>

                <Card className="shadow-elegant">
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Award className="h-4 w-4 text-secondary" /> أفضل الموردين</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {vendorEvals.length > 0 ? (
                      vendorEvals
                        .sort((a, b) => b.overallScore - a.overallScore)
                        .slice(0, 5)
                        .map((v, i) => (
                          <div key={i} className="flex items-center justify-between py-1.5 border-b border-border/30 last:border-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-primary w-5">{i + 1}</span>
                              <span className="text-xs">{v.vendorName}</span>
                            </div>
                            <Badge variant={v.overallScore >= 4 ? "default" : "secondary"} className="text-[10px]">
                              {v.overallScore}/5
                            </Badge>
                          </div>
                        ))
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-4">لا توجد تقييمات للموردين</p>
                    )}
                  </CardContent>
                </Card>

                <Card className="shadow-elegant">
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BookOpen className="h-4 w-4 text-primary" /> ملخص الدروس</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">إجمالي الدروس</span>
                      <span className="text-sm font-bold">{lessons.length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-success flex items-center gap-1"><ThumbsUp className="h-3 w-3" /> إيجابية</span>
                      <span className="text-sm font-bold">{lessons.filter(l => l.impact === "إيجابي").length}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-destructive flex items-center gap-1"><ThumbsDown className="h-3 w-3" /> سلبية</span>
                      <span className="text-sm font-bold">{lessons.filter(l => l.impact === "سلبي").length}</span>
                    </div>
                    {lessons.length > 0 && (
                      <div className="border-t pt-2 mt-2">
                        <p className="text-[10px] text-muted-foreground mb-1">أكثر الفئات تكراراً:</p>
                        <div className="flex flex-wrap gap-1">
                          {[...new Set(lessons.map(l => l.category))].slice(0, 4).map(cat => (
                            <Badge key={cat} variant="outline" className="text-[9px]">{cat} ({lessons.filter(l => l.category === cat).length})</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* ==================== New Evaluation Dialog ==================== */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden p-0 gap-0" dir="rtl">
            <div className="px-6 py-3 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader>
                <DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                  <Star className="h-5 w-5" /> تقييم فعالية جديد
                </DialogTitle>
              </DialogHeader>
              <FormAIAssistant
                formType="event_plan"
                context={{ formPurpose: "event_evaluation" }}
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
            <ScrollArea className="h-[60vh]" dir="rtl">
              <form ref={formRef} onSubmit={e => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                const actualCost = parseFloat(fd.get("actualCost") as string) || 0
                const req = requests?.find(r => r.id === fd.get("eventId"))
                const approvedBudget = req?.estimated_budget || 0
                const budgetVariance = actualCost - approvedBudget
                createEval.mutate({
                  event_request_id: fd.get("eventId") as string || undefined,
                  total_actual_cost: actualCost,
                  budget_variance: budgetVariance,
                  variance_percentage: approvedBudget > 0 ? (budgetVariance / approvedBudget) * 100 : 0,
                  variance_reasons: fd.get("varianceReasons") as string || undefined,
                  actual_attendees: parseInt(fd.get("actualAttendees") as string) || undefined,
                  attendees_variance: req ? (parseInt(fd.get("actualAttendees") as string) || 0) - req.expected_attendees : undefined,
                  overall_rating: parseInt(fd.get("rating") as string) || undefined,
                  attendee_satisfaction_score: parseInt(fd.get("satisfactionScore") as string) || undefined,
                  objective_achieved: fd.get("objectiveAchieved") === "نعم",
                  objective_achievement_notes: fd.get("objectiveNotes") as string || undefined,
                  feedback_summary: fd.get("feedback") as string || undefined,
                  recommendations: fd.get("recommendations") as string || undefined,
                } as any, { onSuccess: () => setShowNew(false) })
              }} className="p-5 space-y-4" dir="rtl">

                <Tabs value={newFormTab} onValueChange={setNewFormTab} dir="rtl">
                  <FormTabs
                    tabs={[
                      { id: "basic", label: "البيانات الأساسية", icon: FileCheck },
                      { id: "financial", label: "التحليل المالي", icon: DollarSign },
                      { id: "quality", label: "الجودة والرضا", icon: Star },
                      { id: "review", label: "التوصيات والمراجعة", icon: ClipboardCheck },
                    ] as FormTabItem[]}
                    activeTab={newFormTab}
                    onTabChange={setNewFormTab}
                    className="mb-3"
                  />

                  <TabsContent value="basic" className="space-y-4">
                    <div className="form-section-header">1. بيانات الفعالية</div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label>الفعالية المرتبطة *</Label>
                        <Select name="eventId">
                          <SelectTrigger><SelectValue placeholder="اختر الفعالية" /></SelectTrigger>
                          <SelectContent>{requests?.filter(r => r.approval_status === "معتمد").map(r => <SelectItem key={r.id} value={r.id}>{r.request_number} - {r.title}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>الحضور الفعلي</Label>
                        <Input name="actualAttendees" type="number" placeholder="عدد الحضور" />
                      </div>
                      <div className="space-y-2">
                        <Label>درجة رضا الحضور (1-100)</Label>
                        <Input name="satisfactionScore" type="number" min={0} max={100} placeholder="85" />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("financial")} className="gap-1">التالي</Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="financial" className="space-y-4">
                    <div className="form-section-header">2. التحليل المالي</div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="space-y-2">
                        <Label>التكلفة الفعلية (ر.س) *</Label>
                        <Input name="actualCost" type="number" required placeholder="0" />
                      </div>
                      <div className="space-y-2">
                        <Label>تحقق الهدف</Label>
                        <Select name="objectiveAchieved">
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="نعم">نعم - محقق</SelectItem>
                            <SelectItem value="لا">لا - غير محقق</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>التقييم العام (1-5) *</Label>
                        <Select name="rating">
                          <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                          <SelectContent>{[5, 4, 3, 2, 1].map(n => <SelectItem key={n} value={String(n)}>{n} ⭐ - {ratingLabel(n)}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>أسباب الانحراف عن الميزانية</Label>
                      <Textarea name="varianceReasons" placeholder="اشرح أسباب تجاوز أو توفير الميزانية..." />
                    </div>
                    <div className="flex justify-between">
                      <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("basic")} className="gap-1">السابق</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("quality")} className="gap-1">التالي</Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="quality" className="space-y-4">
                    <div className="form-section-header">3. الجودة والتغذية الراجعة</div>
                    <div className="space-y-2">
                      <Label>ملاحظات تحقق الأهداف</Label>
                      <Textarea name="objectiveNotes" placeholder="تفاصيل حول مدى تحقق أهداف الفعالية..." />
                    </div>
                    <div className="space-y-2">
                      <Label>ملخص التغذية الراجعة</Label>
                      <Textarea name="feedback" placeholder="ملخص آراء الحضور والمشاركين..." />
                    </div>
                    <div className="flex justify-between">
                      <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("financial")} className="gap-1">السابق</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("review")} className="gap-1">التالي</Button>
                    </div>
                  </TabsContent>

                  <TabsContent value="review" className="space-y-4">
                    <div className="form-section-header">4. التوصيات والمراجعة النهائية</div>
                    <div className="space-y-2">
                      <Label>التوصيات والمقترحات</Label>
                      <Textarea name="recommendations" placeholder="توصيات للفعاليات المستقبلية وفق أفضل الممارسات..." />
                    </div>
                    <div className="border-t pt-4 flex items-center justify-between">
                      <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("quality")} className="gap-1">السابق</Button>
                      <Button type="submit" className="btn-primary" disabled={createEval.isPending}>
                        {createEval.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />} حفظ التقييم
                      </Button>
                    </div>
                  </TabsContent>
                </Tabs>
              </form>
            </ScrollArea>
          </DialogContent>
        </Dialog>

        {/* ==================== Edit Dialog ==================== */}
        {editItem && (
          <Dialog open={showEdit} onOpenChange={v => { if (!v) { setShowEdit(false); setEditItem(null) } }}>
            <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden p-0 gap-0" dir="rtl">
              <div className="px-6 py-3" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
                <DialogHeader>
                  <DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                    <Edit className="h-5 w-5" /> تعديل التقييم - {editItem.evaluation_number}
                  </DialogTitle>
                </DialogHeader>
              </div>
              <ScrollArea className="h-[60vh]" dir="rtl">
                <form onSubmit={e => {
                  e.preventDefault()
                  const fd = new FormData(e.currentTarget)
                  const actualCost = parseFloat(fd.get("actualCost") as string) || 0
                  const req = requests?.find(r => r.id === editItem.event_request_id)
                  const approvedBudget = req?.estimated_budget || 0
                  const budgetVariance = actualCost - approvedBudget
                  updateEval.mutate({
                    id: editItem.id,
                    total_actual_cost: actualCost,
                    budget_variance: budgetVariance,
                    variance_percentage: approvedBudget > 0 ? (budgetVariance / approvedBudget) * 100 : 0,
                    variance_reasons: fd.get("varianceReasons") as string || undefined,
                    actual_attendees: parseInt(fd.get("actualAttendees") as string) || undefined,
                    overall_rating: parseInt(fd.get("rating") as string) || undefined,
                    attendee_satisfaction_score: parseInt(fd.get("satisfactionScore") as string) || undefined,
                    objective_achieved: fd.get("objectiveAchieved") === "نعم",
                    objective_achievement_notes: fd.get("objectiveNotes") as string || undefined,
                    feedback_summary: fd.get("feedback") as string || undefined,
                    recommendations: fd.get("recommendations") as string || undefined,
                  }, { onSuccess: () => { setShowEdit(false); setEditItem(null) } })
                }} className="p-5 space-y-4" dir="rtl">
                  <div className="form-section-header">1. البيانات الأساسية</div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>التكلفة الفعلية (ر.س)</Label><Input name="actualCost" type="number" defaultValue={editItem.total_actual_cost || 0} /></div>
                    <div className="space-y-2"><Label>الحضور الفعلي</Label><Input name="actualAttendees" type="number" defaultValue={editItem.actual_attendees || ""} /></div>
                    <div className="space-y-2"><Label>رضا الحضور (1-100)</Label><Input name="satisfactionScore" type="number" defaultValue={editItem.attendee_satisfaction_score || ""} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label>التقييم العام</Label>
                      <Select name="rating" defaultValue={String(editItem.overall_rating || "")}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{[5, 4, 3, 2, 1].map(n => <SelectItem key={n} value={String(n)}>{n} ⭐</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>تحقق الهدف</Label>
                      <Select name="objectiveAchieved" defaultValue={editItem.objective_achieved ? "نعم" : "لا"}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="نعم">نعم</SelectItem>
                          <SelectItem value="لا">لا</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div />
                  </div>
                  <div className="form-section-header">2. التفاصيل</div>
                  <div className="space-y-2"><Label>أسباب الانحراف</Label><Textarea name="varianceReasons" defaultValue={editItem.variance_reasons || ""} /></div>
                  <div className="space-y-2"><Label>ملاحظات الأهداف</Label><Textarea name="objectiveNotes" defaultValue={editItem.objective_achievement_notes || ""} /></div>
                  <div className="space-y-2"><Label>التغذية الراجعة</Label><Textarea name="feedback" defaultValue={editItem.feedback_summary || ""} /></div>
                  <div className="space-y-2"><Label>التوصيات</Label><Textarea name="recommendations" defaultValue={editItem.recommendations || ""} /></div>
                  <div className="border-t pt-4 flex justify-end">
                    <Button type="submit" className="btn-primary" disabled={updateEval.isPending}>
                      {updateEval.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />} حفظ التعديلات
                    </Button>
                  </div>
                </form>
              </ScrollArea>
            </DialogContent>
          </Dialog>
        )}

        {/* ==================== Vendor Eval Form ==================== */}
        <Dialog open={showVendorForm} onOpenChange={setShowVendorForm}>
          <DialogContent className="max-w-3xl p-0 gap-0" dir="rtl">
            <div className="px-6 py-3" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader>
                <DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                  <Building2 className="h-5 w-5" /> تقييم مورد
                </DialogTitle>
              </DialogHeader>
            </div>
            <form onSubmit={handleAddVendor} className="p-5 space-y-4">
              <div className="form-section-header">1. بيانات المورد</div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>اسم المورد *</Label>
                  <Input name="vendorName" required placeholder="اسم الشركة أو المورد" />
                </div>
                <div className="space-y-2">
                  <Label>فئة الخدمة *</Label>
                  <Select name="category" defaultValue="ضيافة">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{vendorCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div />
              </div>
              <div className="form-section-header">2. معايير التقييم (1-5)</div>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { name: "quality", label: "جودة الخدمة/المنتج" },
                  { name: "delivery", label: "الالتزام بالتسليم" },
                  { name: "price", label: "تنافسية السعر" },
                ].map(item => (
                  <div key={item.name} className="space-y-2">
                    <Label>{item.label} *</Label>
                    <Select name={item.name} defaultValue="3">
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{[5, 4, 3, 2, 1].map(n => <SelectItem key={n} value={String(n)}>{n} - {ratingLabel(n)}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>جودة التواصل *</Label>
                  <Select name="communication" defaultValue="3">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{[5, 4, 3, 2, 1].map(n => <SelectItem key={n} value={String(n)}>{n} - {ratingLabel(n)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="col-span-2 space-y-2">
                  <Label>ملاحظات</Label>
                  <Input name="notes" placeholder="ملاحظات إضافية حول أداء المورد" />
                </div>
              </div>
              <div className="border-t pt-4 flex justify-end">
                <Button type="submit" className="btn-primary">حفظ التقييم</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* ==================== Lesson Form ==================== */}
        <Dialog open={showLessonForm} onOpenChange={setShowLessonForm}>
          <DialogContent className="max-w-3xl p-0 gap-0" dir="rtl">
            <div className="px-6 py-3" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader>
                <DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                  <BookOpen className="h-5 w-5" /> درس مستفاد جديد
                </DialogTitle>
              </DialogHeader>
            </div>
            <form onSubmit={handleAddLesson} className="p-5 space-y-4">
              <div className="form-section-header">1. تصنيف الدرس</div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>الفئة *</Label>
                  <Select name="category" defaultValue="تخطيط">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{lessonCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>التأثير *</Label>
                  <Select name="impact" defaultValue="إيجابي">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="إيجابي">إيجابي ✅</SelectItem>
                      <SelectItem value="سلبي">سلبي ⚠️</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div />
              </div>
              <div className="form-section-header">2. التفاصيل</div>
              <div className="space-y-2">
                <Label>وصف الدرس *</Label>
                <Textarea name="description" required placeholder="اشرح الدرس المستفاد بالتفصيل..." />
              </div>
              <div className="space-y-2">
                <Label>الإجراء المطلوب</Label>
                <Input name="action" placeholder="ما الذي يجب فعله في الفعاليات المستقبلية؟" />
              </div>
              <div className="border-t pt-4 flex justify-end">
                <Button type="submit" className="btn-primary">حفظ الدرس</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* ==================== Delete Confirm ==================== */}
        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف التقييم"
          description="هل أنت متأكد من حذف هذا التقييم؟"
          onConfirm={() => { if (deleteId) deleteEval.mutate(deleteId, { onSuccess: () => setDeleteId(null) }) }} />

        {/* ==================== Attachment Dialog ==================== */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={`مرفقات التقييم - ${attachmentTarget?.evaluation_number || ""}`}
          attachments={attachments}
          onAttachmentsChange={setAttachments}
        />

        {/* ==================== Detail Sheet ==================== */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="right" className="w-[500px] sm:w-[600px] overflow-y-auto p-0" dir="rtl">
            <div className="px-6 py-4 sticky top-0 z-10" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <SheetHeader><SheetTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2"><Star className="h-5 w-5" /> تفاصيل التقييم</SheetTitle></SheetHeader>
              {selected && (
                <div className="flex items-center justify-between mt-2">
                  <Badge className="bg-white/20 text-white border-0">{selected.status}</Badge>
                  <span className="font-mono text-xs text-white/80">{selected.evaluation_number}</span>
                </div>
              )}
            </div>
            {selected && (
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Calendar, label: "الفعالية", value: requests?.find(r => r.id === selected.event_request_id)?.title || "—" },
                    { icon: DollarSign, label: "التكلفة الفعلية", value: `${selected.total_actual_cost?.toLocaleString()} ر.س` },
                    { icon: TrendingUp, label: "الانحراف", value: `${(selected.variance_percentage || 0) > 0 ? "+" : ""}${selected.variance_percentage?.toFixed(1)}%` },
                    { icon: Users, label: "الحضور", value: `${selected.actual_attendees || "—"}` },
                    { icon: Star, label: "التقييم", value: selected.overall_rating ? `${selected.overall_rating}/5 (${ratingLabel(selected.overall_rating)})` : "—" },
                    { icon: Target, label: "تحقق الهدف", value: selected.objective_achieved ? "محقق ✅" : "غير محقق ❌" },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/30 border border-border/50">
                      <item.icon className="h-4 w-4 text-primary shrink-0" />
                      <div className="min-w-0"><p className="text-[10px] text-muted-foreground">{item.label}</p><p className="text-xs font-semibold truncate">{item.value}</p></div>
                    </div>
                  ))}
                </div>

                {selected.variance_reasons && <div className="form-container"><p className="text-xs font-bold mb-1">أسباب الانحراف</p><p className="text-sm text-muted-foreground">{selected.variance_reasons}</p></div>}
                {selected.objective_achievement_notes && <div className="form-container"><p className="text-xs font-bold mb-1">ملاحظات الأهداف</p><p className="text-sm text-muted-foreground">{selected.objective_achievement_notes}</p></div>}
                {selected.feedback_summary && <div className="form-container"><p className="text-xs font-bold mb-1">التغذية الراجعة</p><p className="text-sm text-muted-foreground">{selected.feedback_summary}</p></div>}
                {selected.recommendations && <div className="form-container gold"><p className="text-xs font-bold mb-1">التوصيات</p><p className="text-sm text-muted-foreground">{selected.recommendations}</p></div>}

                <div className="border-t pt-4 space-y-3">
                  <p className="text-xs font-bold flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-secondary" /> إجراءات</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" size="sm" className="h-auto py-2 flex-col gap-1 text-[10px]" onClick={() => handleAnalyze(selected)}>
                      <BarChart3 className="h-4 w-4 text-primary" /> تحليل AI
                    </Button>
                    <Button variant="outline" size="sm" className="h-auto py-2 flex-col gap-1 text-[10px]" onClick={handleLessons}>
                      <BookOpen className="h-4 w-4 text-secondary" /> دروس مستفادة
                    </Button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => handlePrint(selected)}><Printer className="h-3.5 w-3.5" /> طباعة</Button>
                    {selected.status !== "مقفل" && (
                      <Button variant="outline" size="sm" className="gap-1" onClick={() => { setEditItem(selected); setShowEdit(true); setSelected(null) }}><Edit className="h-3.5 w-3.5" /> تعديل</Button>
                    )}
                    {selected.status === "مسودة" && (
                      <Button size="sm" className="gap-1 btn-primary" onClick={() => { updateEval.mutate({ id: selected.id, status: "مكتمل", submitted_at: new Date().toISOString() }); setSelected(null) }}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> إتمام
                      </Button>
                    )}
                    {selected.status === "مكتمل" && (
                      <Button size="sm" className="gap-1 btn-primary" onClick={() => { setClosureEvalId(selected.id); setActiveTab("closure"); setSelected(null) }}>
                        <Lock className="h-3.5 w-3.5" /> إقفال
                      </Button>
                    )}
                  </div>
                  {canDelete(selected) && (
                    <Button variant="destructive" size="sm" className="w-full gap-1" onClick={() => { setDeleteId(selected.id); setSelected(null) }}>
                      <Trash2 className="h-3.5 w-3.5" /> حذف
                    </Button>
                  )}
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* AI Sheet */}
        <AIResultSheet
          open={showAI}
          onOpenChange={setShowAI}
          title={aiTitle}
          subtitle="تحليل مبني على بيانات التقييم والأداء"
          result={aiResult}
          loading={aiLoading}
          loadingContext="يتم تحليل بيانات التقييم"
        />
      </div>
    </Layout>
  )
}
