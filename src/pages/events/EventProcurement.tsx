import { useState, useMemo, useRef } from "react"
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { EventWorkflowMap } from "@/components/events/EventWorkflowMap"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import {
  Plus, Search, ShoppingBag, Receipt, DollarSign, CheckCircle2,
  Clock, AlertTriangle, Package, Loader2, Trash2, Eye, Edit,
  XCircle, Sparkles, Filter, Printer, FileText, TrendingUp,
  BarChart3, ArrowUpRight, ArrowDownRight, Calendar, User, Building,
  Hash, CreditCard, Banknote, ShieldCheck, Send, RotateCcw
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import {
  useEventPurchases, useCreateEventPurchase, useUpdateEventPurchase,
  useDeleteEventPurchase, useEventRequests, useEventsAI, useEventsStats
} from "@/hooks/useEventsData"
import type { EventPurchase } from "@/hooks/useEventsData"
import { printEventPurchase } from "@/utils/eventsPrintTemplates"
import { FormAIAssistant } from "@/components/events/FormAIAssistant"
import { AIResultSheet } from "@/components/events/AIResultSheet"

const categories = ["ضيافة", "مطبوعات", "قرطاسية", "مستهلكات", "مطبوعات عاجلة", "تجهيزات", "أخرى"]
const VAT_RATE = 0.15
const BUDGET_LIMIT = 25000

const statusConfig: Record<string, { color: string; icon: React.ElementType; label: string }> = {
  "مسودة": { color: "bg-muted text-muted-foreground", icon: FileText, label: "مسودة" },
  "بانتظار الاعتماد": { color: "bg-warning/10 text-warning border-warning/30", icon: Clock, label: "بانتظار الاعتماد" },
  "معتمد": { color: "bg-info/10 text-info border-info/30", icon: ShieldCheck, label: "معتمد" },
  "مصروف": { color: "bg-success/10 text-success border-success/30", icon: CheckCircle2, label: "مصروف" },
  "مرفوض": { color: "bg-destructive/10 text-destructive border-destructive/30", icon: XCircle, label: "مرفوض" },
}

const categoryIcons: Record<string, string> = {
  "ضيافة": "🍽️", "مطبوعات": "🖨️", "قرطاسية": "✏️", "مستهلكات": "📦",
  "مطبوعات عاجلة": "⚡", "تجهيزات": "🔧", "أخرى": "📋",
}

export default function EventProcurement() {
  const { data: purchases, isLoading } = useEventPurchases()
  const { data: requests } = useEventRequests()
  const createPurchase = useCreateEventPurchase()
  const updatePurchase = useUpdateEventPurchase()
  const deletePurchase = useDeleteEventPurchase()
  const eventsAI = useEventsAI()
  const stats = useEventsStats()

  const [showNew, setShowNew] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [editItem, setEditItem] = useState<EventPurchase | null>(null)
  const [selected, setSelected] = useState<EventPurchase | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [eventFilter, setEventFilter] = useState("all")
  const [showAI, setShowAI] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [itemAiLoading, setItemAiLoading] = useState(false)
  const [itemAiResult, setItemAiResult] = useState("")
  const [showItemAI, setShowItemAI] = useState(false)
  const [showDisburse, setShowDisburse] = useState<EventPurchase | null>(null)
  const [attachmentTarget, setAttachmentTarget] = useState<EventPurchase | null>(null)
  const [attachments, setAttachments] = useState<Record<string, AttachmentInfo[]>>({})
  const purchaseFormRef = useRef<HTMLFormElement>(null)

  // === Computed values ===
  const totalSpent = useMemo(() =>
    (purchases || []).filter(p => p.status === "مصروف").reduce((s, p) => s + (p.amount || 0), 0), [purchases])
  const totalPending = useMemo(() =>
    (purchases || []).filter(p => p.status === "بانتظار الاعتماد").reduce((s, p) => s + (p.amount || 0), 0), [purchases])
  const totalApproved = useMemo(() =>
    (purchases || []).filter(p => p.status === "معتمد").reduce((s, p) => s + (p.amount || 0), 0), [purchases])
  const budgetUsage = Math.min((totalSpent / BUDGET_LIMIT) * 100, 100)

  // Category spending breakdown
  const categorySpending = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {}
    categories.forEach(c => { map[c] = { total: 0, count: 0 } })
    ;(purchases || []).filter(p => p.status === "مصروف").forEach(p => {
      if (map[p.category]) {
        map[p.category].total += p.amount || 0
        map[p.category].count++
      }
    })
    return map
  }, [purchases])

  // Event grouping
  const eventGroups = useMemo(() => {
    const groups: Record<string, { event: any; purchases: EventPurchase[]; total: number }> = {}
    ;(purchases || []).forEach(p => {
      if (p.event_request_id) {
        const ev = requests?.find(r => r.id === p.event_request_id)
        if (!groups[p.event_request_id]) {
          groups[p.event_request_id] = { event: ev, purchases: [], total: 0 }
        }
        groups[p.event_request_id].purchases.push(p)
        groups[p.event_request_id].total += p.amount || 0
      }
    })
    return groups
  }, [purchases, requests])

  const filtered = useMemo(() => {
    let result = purchases || []
    if (activeTab === "pending") result = result.filter(p => p.status === "بانتظار الاعتماد" || p.status === "مسودة")
    else if (activeTab === "done") result = result.filter(p => p.status === "مصروف")
    else if (activeTab === "approved") result = result.filter(p => p.status === "معتمد")
    else if (activeTab === "rejected") result = result.filter(p => p.status === "مرفوض")
    if (categoryFilter !== "all") result = result.filter(p => p.category === categoryFilter)
    if (eventFilter !== "all") {
      if (eventFilter === "unlinked") result = result.filter(p => !p.event_request_id)
      else result = result.filter(p => p.event_request_id === eventFilter)
    }
    if (search) result = result.filter(p =>
      p.purchase_number.includes(search) || p.description?.includes(search) || p.vendor?.includes(search) || p.requested_by?.includes(search)
    )
    return result
  }, [purchases, activeTab, categoryFilter, eventFilter, search])

  const activeFiltersCount = (categoryFilter !== "all" ? 1 : 0) + (eventFilter !== "all" ? 1 : 0) + (search ? 1 : 0)

  // === AI Analysis ===
  const handleAI = async () => {
    setAiLoading(true); setShowAI(true); setAiResult("")
    try {
      const catBreakdown = Object.entries(categorySpending)
        .filter(([, v]) => v.total > 0)
        .map(([k, v]) => `${k}: ${v.total.toLocaleString()} ر.س (${v.count} عملية)`)
        .join("\n")

      const result = await eventsAI.mutateAsync({
        type: "estimate_cost",
        context: {
          eventType: "تحليل مشتريات الفعاليات التشغيلية",
          attendees: 100,
          duration: "يوم واحد",
          venueType: "داخلي",
          hospitality: true,
          transportation: false,
          accommodation: false,
          currentSpending: totalSpent,
          budgetLimit: BUDGET_LIMIT,
          categories: categories.join("، "),
          totalPurchases: purchases?.length || 0,
          pendingAmount: totalPending,
          approvedAmount: totalApproved,
          categoryBreakdown: catBreakdown,
          budgetUsagePercent: budgetUsage.toFixed(1),
          rejectedCount: purchases?.filter(p => p.status === "مرفوض").length || 0,
        }
      })
      setAiResult(result?.suggestion || "")
    } catch { setAiResult("حدث خطأ في التحليل") }
    finally { setAiLoading(false) }
  }

  // === Per-item AI analysis ===
  const handleItemAI = async (p: EventPurchase) => {
    setItemAiLoading(true); setShowItemAI(true); setItemAiResult("")
    try {
      const result = await eventsAI.mutateAsync({
        type: "estimate_cost",
        context: {
          eventType: `تحليل طلب شراء: ${p.description || p.category}`,
          attendees: 0,
          duration: "غير محدد",
          venueType: "غير محدد",
          hospitality: p.category === "ضيافة",
          transportation: false,
          accommodation: false,
          currentSpending: p.amount,
          budgetLimit: BUDGET_LIMIT - totalSpent + (p.status === "مصروف" ? p.amount : 0),
          categories: p.category,
          purchaseDetails: `الرقم: ${p.purchase_number}\nالفئة: ${p.category}\nالمورد: ${p.vendor || "غير محدد"}\nالمبلغ: ${p.amount} ر.س\nالوصف: ${p.description || "غير متوفر"}\nرقم الفاتورة: ${p.invoice_number || "غير متوفر"}`,
        }
      })
      setItemAiResult(result?.suggestion || "")
    } catch { setItemAiResult("حدث خطأ") }
    finally { setItemAiLoading(false) }
  }

  // === Disburse handler ===
  const handleDisburse = (invoiceNum: string, invoiceDate: string) => {
    if (!showDisburse) return
    if (!invoiceNum) { toast.error("رقم الفاتورة مطلوب للصرف"); return }
    updatePurchase.mutate({
      id: showDisburse.id,
      status: "مصروف",
      invoice_number: invoiceNum,
      invoice_date: invoiceDate || new Date().toISOString().split("T")[0],
    }, { onSuccess: () => { setShowDisburse(null); toast.success("تم تسجيل الصرف بنجاح") } })
  }

  // === Resubmit rejected ===
  const handleResubmit = (p: EventPurchase) => {
    updatePurchase.mutate({ id: p.id, status: "بانتظار الاعتماد" }, {
      onSuccess: () => toast.success("تم إعادة تقديم الطلب")
    })
  }

  return (
    <Layout title="مشتريات الفعاليات" subtitle="تأمين المستلزمات التشغيلية ضمن سقف الصلاحية وبفواتير نظامية">
      <div className="space-y-6">
        <EventWorkflowMap activeStage="procurement" stats={{
          requests: stats.pendingRequests, planning: stats.pendingPlans,
          operations: stats.activeOperations, procurement: stats.totalPurchases
        }} />

        {/* Budget Alert */}
        {budgetUsage >= 80 && (
          <div className={`flex items-center gap-3 p-3 rounded-xl border ${budgetUsage >= 100 ? "bg-destructive/5 border-destructive/30" : "bg-warning/5 border-warning/30"}`}>
            <AlertTriangle className={`h-5 w-5 shrink-0 ${budgetUsage >= 100 ? "text-destructive" : "text-warning"}`} />
            <div className="flex-1">
              <p className="text-sm font-bold">{budgetUsage >= 100 ? "🚨 تم تجاوز سقف الصلاحية!" : "⚠️ اقتراب سقف الصلاحية"}</p>
              <p className="text-xs text-muted-foreground">تم استخدام {budgetUsage.toFixed(1)}% من سقف الصلاحية ({BUDGET_LIMIT.toLocaleString()} ر.س)</p>
            </div>
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الطلبات" value={purchases?.length || 0} icon={ShoppingBag} variant="blue" />
          <StatCard title="تم الصرف" value={purchases?.filter(p => p.status === "مصروف").length || 0} icon={CheckCircle2} variant="green" />
          <StatCard title="بانتظار الاعتماد" value={purchases?.filter(p => p.status === "بانتظار الاعتماد").length || 0} icon={Clock} variant="yellow" />
          <StatCard title="معتمد (غير مصروف)" value={purchases?.filter(p => p.status === "معتمد").length || 0} icon={ShieldCheck} variant="peach" />
          <StatCard title="إجمالي المصروف" value={`${totalSpent.toLocaleString()} ر.س`} icon={DollarSign} variant="green" />
          <Card className="border shadow-sm">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Receipt className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">سقف الصلاحية</p>
                  <p className="text-base font-bold">{BUDGET_LIMIT.toLocaleString()}</p>
                </div>
              </div>
              <Progress value={budgetUsage} className={`h-2 ${budgetUsage >= 90 ? "[&>div]:bg-destructive" : budgetUsage >= 70 ? "[&>div]:bg-warning" : ""}`} />
              <div className="flex justify-between mt-1">
                <span className="text-[9px] text-muted-foreground">متبقي: {(BUDGET_LIMIT - totalSpent).toLocaleString()}</span>
                <span className="text-[9px] font-bold">{budgetUsage.toFixed(0)}%</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Category Spending Breakdown */}
        {totalSpent > 0 && (
          <Card className="shadow-sm">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> توزيع الإنفاق حسب الفئة</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {categories.map(cat => {
                  const data = categorySpending[cat]
                  const pct = totalSpent > 0 ? ((data.total / totalSpent) * 100) : 0
                  return (
                    <div key={cat} className={`p-2.5 rounded-lg border text-center transition-colors ${data.total > 0 ? "bg-primary/5 border-primary/20" : "bg-muted/30"}`}>
                      <span className="text-lg">{categoryIcons[cat]}</span>
                      <p className="text-[10px] font-medium mt-1">{cat}</p>
                      <p className="text-xs font-bold mt-0.5">{data.total.toLocaleString()}</p>
                      {data.total > 0 && (
                        <div className="mt-1">
                          <Progress value={pct} className="h-1" />
                          <p className="text-[9px] text-muted-foreground mt-0.5">{pct.toFixed(0)}% • {data.count} عملية</p>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Toolbar */}
        <div className="flex justify-between items-center gap-3 flex-wrap">
          <div className="flex gap-2 items-center flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم، الوصف، المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
            </div>
            <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-1">
              <Filter className="h-4 w-4" /> فلاتر
              {activeFiltersCount > 0 && <Badge variant="secondary" className="text-[9px] h-4 px-1">{activeFiltersCount}</Badge>}
            </Button>
            <Button variant="outline" size="sm" onClick={handleAI} className="gap-1.5 text-primary border-primary/30 hover:bg-primary/5">
              <Sparkles className="h-4 w-4" /> تحليل AI شامل
            </Button>
          </div>
          <Button className="btn-primary" onClick={() => setShowNew(true)}>
            <Plus className="h-4 w-4 ml-1" /> طلب شراء جديد
          </Button>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="flex gap-3 items-center flex-wrap p-3 rounded-lg border bg-muted/20">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px] h-9"><SelectValue placeholder="الفئة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الفئات</SelectItem>
                {categories.map(c => <SelectItem key={c} value={c}>{categoryIcons[c]} {c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={eventFilter} onValueChange={setEventFilter}>
              <SelectTrigger className="w-[200px] h-9"><SelectValue placeholder="الفعالية" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الفعاليات</SelectItem>
                <SelectItem value="unlinked">غير مرتبطة</SelectItem>
                {requests?.filter(r => r.approval_status === "معتمد").map(r => (
                  <SelectItem key={r.id} value={r.id}>{r.request_number} - {r.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {activeFiltersCount > 0 && (
              <Button variant="ghost" size="sm" onClick={() => { setCategoryFilter("all"); setEventFilter("all"); setSearch("") }}>
                <RotateCcw className="h-3.5 w-3.5 ml-1" /> مسح الكل
              </Button>
            )}
          </div>
        )}

        {/* Active filter tags */}
        {activeFiltersCount > 0 && (
          <div className="flex gap-2 flex-wrap">
            {categoryFilter !== "all" && (
              <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => setCategoryFilter("all")}>
                الفئة: {categoryFilter} <XCircle className="h-3 w-3" />
              </Badge>
            )}
            {eventFilter !== "all" && (
              <Badge variant="secondary" className="gap-1 cursor-pointer" onClick={() => setEventFilter("all")}>
                {eventFilter === "unlinked" ? "غير مرتبطة" : `فعالية: ${requests?.find(r => r.id === eventFilter)?.title || ""}`} <XCircle className="h-3 w-3" />
              </Badge>
            )}
          </div>
        )}

        {/* Event Group Summary */}
        {eventFilter !== "all" && eventFilter !== "unlinked" && eventGroups[eventFilter] && (
          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold">{eventGroups[eventFilter].event?.title}</h4>
                  <p className="text-xs text-muted-foreground">{eventGroups[eventFilter].purchases.length} طلب شراء • إجمالي: {eventGroups[eventFilter].total.toLocaleString()} ر.س</p>
                </div>
                <div className="text-left">
                  <p className="text-xs text-muted-foreground">شامل الضريبة</p>
                  <p className="text-sm font-bold text-primary">{(eventGroups[eventFilter].total * (1 + VAT_RATE)).toLocaleString()} ر.س</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs + Table */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="all">الكل ({purchases?.length || 0})</TabsTrigger>
            <TabsTrigger value="pending">قيد المعالجة ({purchases?.filter(p => p.status === "بانتظار الاعتماد" || p.status === "مسودة").length || 0})</TabsTrigger>
            <TabsTrigger value="approved">معتمد ({purchases?.filter(p => p.status === "معتمد").length || 0})</TabsTrigger>
            <TabsTrigger value="done">تم الصرف ({purchases?.filter(p => p.status === "مصروف").length || 0})</TabsTrigger>
            <TabsTrigger value="rejected">مرفوض ({purchases?.filter(p => p.status === "مرفوض").length || 0})</TabsTrigger>
          </TabsList>
        </Tabs>

        {isLoading ? <Skeleton className="h-64 rounded-xl" /> : (
          <Card className="shadow-sm">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right">الرقم</TableHead>
                    <TableHead className="text-right">الفعالية</TableHead>
                    <TableHead className="text-right">الفئة</TableHead>
                    <TableHead className="text-right">الوصف</TableHead>
                    <TableHead className="text-right">المورد</TableHead>
                    <TableHead className="text-right">المبلغ</TableHead>
                    <TableHead className="text-right">الضريبة</TableHead>
                    <TableHead className="text-right">الإجمالي</TableHead>
                    <TableHead className="text-right">الفاتورة</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(p => {
                    const vat = p.amount * VAT_RATE
                    const total = p.amount + vat
                    const sc = statusConfig[p.status] || statusConfig["مسودة"]
                    const linkedEvent = requests?.find(r => r.id === p.event_request_id)
                    return (
                      <TableRow key={p.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelected(p)}>
                        <TableCell className="font-mono text-primary text-xs font-bold">{p.purchase_number}</TableCell>
                        <TableCell className="text-[10px]">
                          {linkedEvent ? (
                            <Badge variant="outline" className="text-[9px] gap-0.5"><Calendar className="h-2.5 w-2.5" />{linkedEvent.title.slice(0, 15)}</Badge>
                          ) : <span className="text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-[10px] gap-1">
                            {categoryIcons[p.category]} {p.category}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs max-w-[150px] truncate">{p.description || "—"}</TableCell>
                        <TableCell className="text-xs">{p.vendor || "—"}</TableCell>
                        <TableCell className="text-xs font-mono">{p.amount.toLocaleString()}</TableCell>
                        <TableCell className="text-[10px] font-mono text-muted-foreground">{vat.toLocaleString()}</TableCell>
                        <TableCell className="text-xs font-mono font-bold">{total.toLocaleString()}</TableCell>
                        <TableCell className="text-xs font-mono">{p.invoice_number || "—"}</TableCell>
                        <TableCell>
                          <Badge className={`text-[10px] gap-1 ${sc.color}`}>
                            <sc.icon className="h-3 w-3" /> {sc.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
                            {p.status === "مسودة" && (
                              <Button size="sm" variant="outline" className="h-7 text-[10px] gap-0.5"
                                onClick={() => updatePurchase.mutate({ id: p.id, status: "بانتظار الاعتماد" })}>
                                <Send className="h-3 w-3" /> تقديم
                              </Button>
                            )}
                            {p.status === "بانتظار الاعتماد" && (
                              <>
                                <Button size="sm" variant="outline" className="h-7 text-[10px] gap-0.5 text-success border-success/30 hover:bg-success/5"
                                  onClick={() => updatePurchase.mutate({ id: p.id, status: "معتمد", approved_by: "المدير", approval_date: new Date().toISOString() })}>
                                  <CheckCircle2 className="h-3 w-3" /> اعتماد
                                </Button>
                                <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:bg-destructive/5"
                                  onClick={() => updatePurchase.mutate({ id: p.id, status: "مرفوض" })}>
                                  <XCircle className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                            {p.status === "معتمد" && (
                              <Button size="sm" className="h-7 text-[10px] gap-0.5"
                                onClick={() => setShowDisburse(p)}>
                                <Banknote className="h-3 w-3" /> صرف
                              </Button>
                            )}
                            {p.status === "مرفوض" && (
                              <Button size="sm" variant="outline" className="h-7 text-[10px] gap-0.5"
                                onClick={() => handleResubmit(p)}>
                                <RotateCcw className="h-3 w-3" /> إعادة تقديم
                              </Button>
                            )}
                            <RowActionsMenu
                              onView={() => setSelected(p)}
                              onEdit={() => { setEditItem(p); setShowEdit(true) }}
                              onDelete={(p.status === "مسودة" || p.status === "مرفوض") ? () => setDeleteId(p.id) : undefined}
                              onAttachments={() => setAttachmentTarget(p)}
                              onPrint={() => printEventPurchase(p)}
                              printConfig={{
                                title: `طلب شراء ${p.purchase_number}`,
                                formCode: "EPR",
                                getContentHTML: () => `
                                  <div style="padding:10px">
                                    <p><strong>رقم الطلب:</strong> ${p.purchase_number}</p>
                                    <p><strong>الفئة:</strong> ${p.category}</p>
                                    <p><strong>المورد:</strong> ${p.vendor || "—"}</p>
                                    <p><strong>الوصف:</strong> ${p.description || "—"}</p>
                                    <p><strong>المبلغ:</strong> ${p.amount?.toLocaleString()} ر.س</p>
                                    <p><strong>الضريبة (15%):</strong> ${(p.amount * VAT_RATE).toLocaleString()} ر.س</p>
                                    <p><strong>الإجمالي:</strong> ${(p.amount * (1 + VAT_RATE)).toLocaleString()} ر.س</p>
                                    <p><strong>رقم الفاتورة:</strong> ${p.invoice_number || "—"}</p>
                                    <p><strong>الحالة:</strong> ${p.status}</p>
                                  </div>
                                `
                              }}
                              hide={["delete"]}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {filtered.length === 0 && (
                    <TableRow><TableCell colSpan={11} className="text-center py-12 text-muted-foreground">
                      <Package className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p>لا توجد مشتريات</p>
                    </TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
              {/* Summary footer */}
              {filtered.length > 0 && (
                <div className="border-t px-4 py-2.5 flex items-center justify-between bg-muted/20 text-xs">
                  <span className="text-muted-foreground">{filtered.length} طلب</span>
                  <div className="flex gap-4">
                    <span>المبلغ: <strong>{filtered.reduce((s, p) => s + p.amount, 0).toLocaleString()}</strong> ر.س</span>
                    <span>الضريبة: <strong>{(filtered.reduce((s, p) => s + p.amount, 0) * VAT_RATE).toLocaleString()}</strong></span>
                    <span>الإجمالي: <strong className="text-primary">{(filtered.reduce((s, p) => s + p.amount, 0) * (1 + VAT_RATE)).toLocaleString()}</strong> ر.س</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* ====== New Purchase Dialog ====== */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto p-0 gap-0" dir="rtl">
            <div className="px-6 py-3 flex items-center justify-between" style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 36%))' }}>
              <DialogHeader>
                <DialogTitle className="text-primary-foreground text-lg font-bold flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5" /> طلب شراء فعالية جديد
                </DialogTitle>
              </DialogHeader>
              <FormAIAssistant
                formType="event_purchase"
                onFillFields={(fields) => {
                  const form = purchaseFormRef.current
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
              const amount = parseFloat(fd.get("amount") as string) || 0
              if (amount <= 0) { toast.error("المبلغ يجب أن يكون أكبر من صفر"); return }
              if (totalSpent + amount > BUDGET_LIMIT) {
                toast.warning(`تنبيه: المبلغ يتجاوز سقف الصلاحية المتبقي (${(BUDGET_LIMIT - totalSpent).toLocaleString()} ر.س)`)
              }
              createPurchase.mutate({
                event_request_id: fd.get("eventId") as string || undefined,
                category: fd.get("category") as string,
                description: fd.get("description") as string || undefined,
                vendor: fd.get("vendor") as string || undefined,
                amount,
                invoice_number: fd.get("invoiceNumber") as string || undefined,
                invoice_date: fd.get("invoiceDate") as string || undefined,
                requested_by: fd.get("requestedBy") as string || undefined,
                budget_code: fd.get("budgetCode") as string || undefined,
                notes: fd.get("notes") as string || undefined,
              }, { onSuccess: () => setShowNew(false) })
            }} className="p-5 space-y-4" ref={purchaseFormRef}>
              <div className="form-section-header">1. ربط الفعالية والفئة</div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>الفعالية المرتبطة</Label>
                  <Select name="eventId">
                    <SelectTrigger><SelectValue placeholder="اختر الفعالية" /></SelectTrigger>
                    <SelectContent>
                      {requests?.filter(r => r.approval_status === "معتمد").map(r => (
                        <SelectItem key={r.id} value={r.id}>{r.request_number} - {r.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>فئة المشتريات *</Label>
                  <Select name="category" defaultValue="ضيافة">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {categories.map(c => <SelectItem key={c} value={c}>{categoryIcons[c]} {c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>مقدم الطلب</Label>
                  <Input name="requestedBy" placeholder="اسم مقدم الطلب" />
                </div>
              </div>

              <div className="form-section-header">2. تفاصيل المشتريات</div>
              <div className="space-y-2">
                <Label>وصف المشتريات *</Label>
                <Textarea name="description" placeholder="تفاصيل المواد أو الخدمات المطلوبة..." required />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>المورد / المتجر</Label><Input name="vendor" placeholder="اسم المورد" /></div>
                <div className="space-y-2">
                  <Label>المبلغ (ر.س) * <span className="text-muted-foreground text-[10px]">(بدون ضريبة)</span></Label>
                  <Input name="amount" type="number" min={0} max={BUDGET_LIMIT} required placeholder="0" />
                </div>
                <div className="space-y-2"><Label>رمز الميزانية</Label><Input name="budgetCode" placeholder="اختياري" /></div>
              </div>

              <div className="form-section-header">3. بيانات الفاتورة</div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>رقم الفاتورة</Label><Input name="invoiceNumber" placeholder="رقم الفاتورة النظامية" /></div>
                <div className="space-y-2"><Label>تاريخ الفاتورة</Label><Input name="invoiceDate" type="date" /></div>
                <div className="space-y-2"><Label>ملاحظات</Label><Input name="notes" placeholder="ملاحظات إضافية" /></div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t">
                <div className="text-xs text-muted-foreground space-y-0.5">
                  <p className="flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3 text-warning" />
                    المتبقي من سقف الصلاحية: <span className="font-bold">{(BUDGET_LIMIT - totalSpent).toLocaleString()}</span> ر.س
                  </p>
                  <p className="text-[10px]">ضريبة القيمة المضافة (15%) تحسب تلقائياً</p>
                </div>
                <Button type="submit" className="btn-primary" disabled={createPurchase.isPending}>
                  {createPurchase.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />}
                  رفع للاعتماد
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* ====== Edit Dialog ====== */}
        <Dialog open={showEdit} onOpenChange={v => { if (!v) { setShowEdit(false); setEditItem(null) } }}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>تعديل طلب الشراء</DialogTitle></DialogHeader>
            {editItem && (
              <form onSubmit={e => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                updatePurchase.mutate({
                  id: editItem.id,
                  category: fd.get("category") as string,
                  description: fd.get("description") as string || undefined,
                  vendor: fd.get("vendor") as string || undefined,
                  amount: parseFloat(fd.get("amount") as string) || 0,
                  invoice_number: fd.get("invoiceNumber") as string || undefined,
                  invoice_date: fd.get("invoiceDate") as string || undefined,
                  requested_by: fd.get("requestedBy") as string || undefined,
                  notes: fd.get("notes") as string || undefined,
                }, { onSuccess: () => { setShowEdit(false); setEditItem(null) } })
              }} className="space-y-4">
                <div className="space-y-2">
                  <Label>الفئة</Label>
                  <Select name="category" defaultValue={editItem.category}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{categoryIcons[c]} {c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>الوصف</Label><Textarea name="description" defaultValue={editItem.description || ""} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>المورد</Label><Input name="vendor" defaultValue={editItem.vendor || ""} /></div>
                  <div className="space-y-2"><Label>المبلغ</Label><Input name="amount" type="number" defaultValue={editItem.amount} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>رقم الفاتورة</Label><Input name="invoiceNumber" defaultValue={editItem.invoice_number || ""} /></div>
                  <div className="space-y-2"><Label>تاريخ الفاتورة</Label><Input name="invoiceDate" type="date" defaultValue={editItem.invoice_date || ""} /></div>
                </div>
                <div className="space-y-2"><Label>مقدم الطلب</Label><Input name="requestedBy" defaultValue={editItem.requested_by || ""} /></div>
                <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editItem.notes || ""} /></div>
                <Button type="submit" className="w-full btn-primary" disabled={updatePurchase.isPending}>
                  {updatePurchase.isPending && <Loader2 className="h-4 w-4 animate-spin ml-1" />} حفظ التعديلات
                </Button>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* ====== Disburse Dialog ====== */}
        <DisburseDialog
          open={!!showDisburse}
          onOpenChange={() => setShowDisburse(null)}
          purchase={showDisburse}
          onConfirm={handleDisburse}
          isPending={updatePurchase.isPending}
        />

        {/* Delete Confirm */}
        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={() => setDeleteId(null)}
          title="حذف طلب الشراء"
          description="هل أنت متأكد من حذف هذا الطلب؟ لا يمكن التراجع."
          onConfirm={() => { if (deleteId) deletePurchase.mutate(deleteId, { onSuccess: () => setDeleteId(null) }) }}
        />

        {/* Attachment Dialog */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={`مرفقات ${attachmentTarget?.purchase_number || ""}`}
          attachments={attachmentTarget ? (attachments[attachmentTarget.id] || []) : []}
          onAttachmentsChange={(newAttachments) => {
            if (attachmentTarget) {
              setAttachments(prev => ({ ...prev, [attachmentTarget.id]: newAttachments }))
            }
          }}
        />

        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[560px] overflow-y-auto p-0" dir="rtl">
            {selected && (() => {
              const sc = statusConfig[selected.status] || statusConfig["مسودة"]
              const vat = selected.amount * VAT_RATE
              const total = selected.amount + vat
              const linkedEvent = requests?.find(r => r.id === selected.event_request_id)
              return (
                <>
                  <div className="px-6 py-4 border-b bg-muted/20">
                    <SheetHeader>
                      <SheetTitle className="text-lg font-bold flex items-center gap-2">
                        <ShoppingBag className="h-5 w-5 text-primary" /> تفاصيل طلب الشراء
                      </SheetTitle>
                    </SheetHeader>
                    <div className="flex items-center justify-between mt-3">
                      <Badge className={`gap-1 ${sc.color}`}><sc.icon className="h-3 w-3" />{sc.label}</Badge>
                      <span className="font-mono text-sm font-bold text-primary">{selected.purchase_number}</span>
                    </div>
                  </div>
                  <div className="p-6 space-y-5">
                    {/* Linked Event */}
                    {linkedEvent && (
                      <div className="p-3 rounded-lg border border-primary/20 bg-primary/5">
                        <p className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1"><Calendar className="h-3 w-3" /> الفعالية المرتبطة</p>
                        <p className="text-sm font-bold">{linkedEvent.title}</p>
                        <p className="text-xs text-muted-foreground">{linkedEvent.request_number} • {linkedEvent.event_date}</p>
                      </div>
                    )}

                    {/* Financial Details */}
                    <div className="bg-muted/30 rounded-xl p-4 space-y-2">
                      <h4 className="text-xs font-bold flex items-center gap-1.5"><DollarSign className="h-3.5 w-3.5 text-primary" /> التفاصيل المالية</h4>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="text-center p-2 bg-background rounded-lg">
                          <p className="text-[10px] text-muted-foreground">المبلغ</p>
                          <p className="text-sm font-bold font-mono">{selected.amount.toLocaleString()}</p>
                        </div>
                        <div className="text-center p-2 bg-background rounded-lg">
                          <p className="text-[10px] text-muted-foreground">ضريبة 15%</p>
                          <p className="text-sm font-mono">{vat.toLocaleString()}</p>
                        </div>
                        <div className="text-center p-2 bg-primary/10 rounded-lg">
                          <p className="text-[10px] text-primary font-bold">الإجمالي</p>
                          <p className="text-sm font-bold font-mono text-primary">{total.toLocaleString()}</p>
                        </div>
                      </div>
                    </div>

                    {/* Info Grid */}
                    <div className="space-y-2.5 text-sm">
                      {[
                        { icon: Package, label: "الفئة", value: `${categoryIcons[selected.category]} ${selected.category}` },
                        { icon: Building, label: "المورد", value: selected.vendor || "—" },
                        { icon: Hash, label: "رقم الفاتورة", value: selected.invoice_number || "—", mono: true },
                        { icon: Calendar, label: "تاريخ الفاتورة", value: selected.invoice_date || "—" },
                        { icon: User, label: "مقدم الطلب", value: selected.requested_by || "—" },
                        { icon: ShieldCheck, label: "معتمد بواسطة", value: selected.approved_by || "—" },
                        { icon: CreditCard, label: "رمز الميزانية", value: selected.budget_code || "—" },
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between py-1.5 border-b border-dashed border-border/50 last:border-0">
                          <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                            <item.icon className="h-3.5 w-3.5" /> {item.label}
                          </span>
                          <span className={`text-xs ${item.mono ? "font-mono" : ""}`}>{item.value}</span>
                        </div>
                      ))}
                    </div>

                    {selected.description && (
                      <div className="bg-muted/30 rounded-lg p-3">
                        <p className="text-[10px] text-muted-foreground mb-1">الوصف:</p>
                        <p className="text-sm leading-relaxed">{selected.description}</p>
                      </div>
                    )}
                    {selected.notes && (
                      <div className="bg-muted/30 rounded-lg p-3">
                        <p className="text-[10px] text-muted-foreground mb-1">ملاحظات:</p>
                        <p className="text-sm leading-relaxed">{selected.notes}</p>
                      </div>
                    )}

                    {/* Actions */}
                    <Separator />
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => printEventPurchase(selected)}>
                        <Printer className="h-3.5 w-3.5" /> طباعة
                      </Button>
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs text-primary border-primary/30" onClick={() => handleItemAI(selected)}>
                        <Sparkles className="h-3.5 w-3.5" /> تحليل AI
                      </Button>
                      {selected.status === "مسودة" && (
                        <Button size="sm" className="gap-1.5 text-xs" onClick={() => {
                          updatePurchase.mutate({ id: selected.id, status: "بانتظار الاعتماد" })
                          setSelected(null)
                        }}>
                          <Send className="h-3.5 w-3.5" /> تقديم للاعتماد
                        </Button>
                      )}
                      {selected.status === "معتمد" && (
                        <Button size="sm" className="gap-1.5 text-xs" onClick={() => { setShowDisburse(selected); setSelected(null) }}>
                          <Banknote className="h-3.5 w-3.5" /> تسجيل صرف
                        </Button>
                      )}
                    </div>
                  </div>
                </>
              )
            })()}
          </SheetContent>
        </Sheet>

        {/* AI Sheets */}
        <AIResultSheet
          open={showAI}
          onOpenChange={setShowAI}
          title="تحليل ذكي لمشتريات الفعاليات"
          subtitle={`تحليل ${purchases?.length || 0} طلب شراء • إجمالي: ${totalSpent.toLocaleString()} ر.س`}
          result={aiResult}
          loading={aiLoading}
          loadingContext={`يتم تحليل ${purchases?.length || 0} طلب شراء ومقارنة الإنفاق بسقف الصلاحية`}
        />
        <AIResultSheet
          open={showItemAI}
          onOpenChange={setShowItemAI}
          title="تحليل طلب الشراء"
          subtitle="تحليل تفصيلي بالذكاء الاصطناعي"
          result={itemAiResult}
          loading={itemAiLoading}
          loadingContext="يتم تحليل بيانات طلب الشراء..."
        />
      </div>
    </Layout>
  )
}

// === Disburse Sub-Dialog ===
function DisburseDialog({ open, onOpenChange, purchase, onConfirm, isPending }: {
  open: boolean; onOpenChange: (v: boolean) => void; purchase: EventPurchase | null
  onConfirm: (invoiceNum: string, invoiceDate: string) => void; isPending: boolean
}) {
  const [invoiceNum, setInvoiceNum] = useState("")
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0])

  if (!purchase) return null
  const vat = purchase.amount * VAT_RATE
  const total = purchase.amount + vat

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Banknote className="h-5 w-5 text-success" /> تسجيل صرف</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="bg-success/5 border border-success/20 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">{purchase.purchase_number}</p>
            <p className="text-sm font-bold mt-1">{purchase.description || purchase.category}</p>
            <div className="flex justify-between mt-2 text-xs">
              <span>المبلغ: {purchase.amount.toLocaleString()}</span>
              <span>الضريبة: {vat.toLocaleString()}</span>
              <span className="font-bold">الإجمالي: {total.toLocaleString()}</span>
            </div>
          </div>
          <div className="space-y-2">
            <Label>رقم الفاتورة النظامية *</Label>
            <Input value={invoiceNum} onChange={e => setInvoiceNum(e.target.value)} placeholder="مطلوب لتسجيل الصرف" />
          </div>
          <div className="space-y-2">
            <Label>تاريخ الفاتورة</Label>
            <Input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>إلغاء</Button>
          <Button onClick={() => onConfirm(invoiceNum, invoiceDate)} disabled={isPending || !invoiceNum} className="gap-1.5">
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            <CheckCircle2 className="h-4 w-4" /> تأكيد الصرف
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
