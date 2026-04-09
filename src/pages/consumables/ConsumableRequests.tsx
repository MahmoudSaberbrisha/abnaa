import { useState, useMemo, useEffect, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  ClipboardList, CheckCircle, XCircle, Clock, Plus, PackageCheck, Search, Download, Eye,
  ArrowRight, Printer, MessageSquare, Bot, Send, Loader2, Sparkles, FileText,
  AlertTriangle, User, Building, Calendar, Hash, FileCheck, RotateCcw, TrendingUp,
  ChevronLeft, ChevronRight
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import {
  getDispenseStatusColor, getPriorityColor,
  DispenseRequest, formatCurrency, generateDispenseId
} from "@/utils/consumableHelpers"
import { useConsumables, useDispenseRequests } from "@/hooks/useConsumablesData"
import { formatDate } from "@/utils/procurementHelpers"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"
import DispenseFormDialog from "@/components/consumables/DispenseFormDialog"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { supabase } from "@/integrations/supabase/client"

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

const ITEMS_PER_PAGE = 15

const WORKFLOW_STEPS = [
  { key: "جديد", label: "طلب جديد", icon: ClipboardList, color: "bg-primary" },
  { key: "قيد المراجعة", label: "قيد المراجعة", icon: FileCheck, color: "bg-amber-500" },
  { key: "معتمد", label: "معتمد", icon: CheckCircle, color: "bg-emerald-500" },
  { key: "مصروف", label: "تم الصرف", icon: PackageCheck, color: "bg-sky-500" },
]

const DEPARTMENTS = [
  "الشؤون الإدارية", "الخدمات المساندة", "الضيافة", "إدارة المرافق",
  "تقنية المعلومات", "السلامة", "المالية", "الموارد البشرية"
]

type ExtendedRequest = DispenseRequest & {
  reviewedBy?: string
  reviewedDate?: string
  rejectionReason?: string
  notes?: string
}

export default function ConsumableRequests() {
  const { data: dbRequests = [] } = useDispenseRequests()
  const { data: dbConsumables = [] } = useConsumables()
  const [requests, setRequests] = useState<ExtendedRequest[]>([])
  useEffect(() => {
    if (dbRequests.length > 0) setRequests(dbRequests.map(r => ({
      ...r,
      reviewedBy: r.status !== "جديد" ? "مراجع النظام" : undefined,
      reviewedDate: r.approvedDate,
    })))
  }, [dbRequests])
  const [formOpen, setFormOpen] = useState(false)
  const [actionItem, setActionItem] = useState<{ request: ExtendedRequest; action: string } | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [priorityFilter, setPriorityFilter] = useState("all")
  const [departmentFilter, setDepartmentFilter] = useState("all")
  const [dateRange, setDateRange] = useState("all")
  const [detailRequest, setDetailRequest] = useState<ExtendedRequest | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [activeTab, setActiveTab] = useState("all")

  // AI Panel
  const [aiQuery, setAiQuery] = useState("")
  const [aiResponse, setAiResponse] = useState("")
  const [aiLoading, setAiLoading] = useState(false)
  const [showAI, setShowAI] = useState(false)

  const filtered = useMemo(() => {
    return requests.filter(r => {
      const matchSearch = !search || r.consumableName.includes(search) || r.requester.includes(search) || r.department.includes(search) || r.id.includes(search)
      const matchStatus = statusFilter === "all" || r.status === statusFilter
      const matchPriority = priorityFilter === "all" || r.priority === priorityFilter
      const matchDept = departmentFilter === "all" || r.department === departmentFilter
      const matchTab = activeTab === "all" ||
        (activeTab === "pending" && r.status === "جديد") ||
        (activeTab === "approved" && (r.status === "معتمد" || r.status === "قيد المراجعة")) ||
        (activeTab === "dispensed" && r.status === "مصروف") ||
        (activeTab === "rejected" && r.status === "مرفوض")

      let matchDate = true
      if (dateRange !== "all") {
        const d = new Date(r.requestDate)
        const now = new Date()
        const days = dateRange === "7" ? 7 : dateRange === "30" ? 30 : dateRange === "90" ? 90 : 365
        matchDate = (now.getTime() - d.getTime()) / 86400000 <= days
      }

      return matchSearch && matchStatus && matchPriority && matchDept && matchTab && matchDate
    })
  }, [requests, search, statusFilter, priorityFilter, departmentFilter, dateRange, activeTab])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paginated = filtered.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)

  useEffect(() => { setCurrentPage(1) }, [search, statusFilter, priorityFilter, departmentFilter, dateRange, activeTab])

  const stats = useMemo(() => ({
    total: requests.length,
    pending: requests.filter(r => r.status === "جديد" || r.status === "قيد المراجعة").length,
    approved: requests.filter(r => r.status === "معتمد" || r.status === "مصروف").length,
    rejected: requests.filter(r => r.status === "مرفوض").length,
    dispensedCost: requests.filter(r => r.status === "مصروف").reduce((s, r) => {
      const c = dbConsumables.find(c => c.id === r.consumableId)
      return s + r.quantity * (c?.unitCost || 0)
    }, 0),
    avgProcessTime: "2.4 ساعة",
    urgentPending: requests.filter(r => (r.status === "جديد") && r.priority !== "عادي").length,
  }), [requests])

  const handleNewRequest = (r: DispenseRequest) => {
    setRequests(prev => [{ ...r, notes: "" }, ...prev])
    toast.success("تم إرسال طلب الصرف بنجاح")
  }

  const handleAction = () => {
    if (!actionItem) return
    const { request, action } = actionItem
    const now = new Date().toISOString()

    setRequests(prev => prev.map(r => {
      if (r.id !== request.id) return r
      if (action === "review") return { ...r, status: "قيد المراجعة" as any, reviewedBy: "مسؤول المستودع", reviewedDate: now }
      if (action === "approve") return { ...r, status: "معتمد" as any, approvedBy: "المدير المباشر", approvedDate: now }
      if (action === "dispense") {
        // Update consumable stock
        const c = dbConsumables.find(c => c.id === r.consumableId)
        if (c) {
          c.currentStock = Math.max(0, c.currentStock - r.quantity)
          c.lastRefill = now.split("T")[0]
        }
        return { ...r, status: "مصروف" as any, dispensedDate: now }
      }
      if (action === "reject") return { ...r, status: "مرفوض" as any, rejectionReason }
      if (action === "reopen") return { ...r, status: "جديد" as any, rejectionReason: undefined, approvedBy: undefined, approvedDate: undefined, reviewedBy: undefined, reviewedDate: undefined }
      return r
    }))

    const labels: Record<string, string> = {
      review: "تم إرسال الطلب للمراجعة",
      approve: "تم اعتماد الطلب",
      dispense: "تم صرف المواد بنجاح",
      reject: "تم رفض الطلب",
      reopen: "تم إعادة فتح الطلب",
    }
    toast.success(labels[action])
    setActionItem(null)
    setRejectionReason("")
  }

  const getActionLabel = () => {
    if (!actionItem) return { title: "", desc: "" }
    const labels: Record<string, { title: string; desc: string }> = {
      review: { title: "إرسال للمراجعة", desc: `هل تريد إرسال الطلب "${actionItem.request.id}" للمراجعة؟` },
      approve: { title: "اعتماد الطلب", desc: `هل تريد اعتماد طلب الصرف "${actionItem.request.id}"؟` },
      dispense: { title: "صرف المواد", desc: `هل تريد تأكيد صرف ${actionItem.request.quantity} ${actionItem.request.unit} من ${actionItem.request.consumableName}؟\nسيتم خصم الكمية من المخزون.` },
      reject: { title: "رفض الطلب", desc: `هل تريد رفض طلب الصرف "${actionItem.request.id}"؟` },
      reopen: { title: "إعادة فتح الطلب", desc: `هل تريد إعادة فتح الطلب "${actionItem.request.id}" وإعادته لحالة جديد؟` },
    }
    return labels[actionItem.action] || { title: "", desc: "" }
  }

  const exportCSV = () => {
    const headers = "الرقم,المستهلك,القسم,مقدم الطلب,الكمية,الوحدة,الأولوية,الحالة,التاريخ,المعتمد,سبب الرفض\n"
    const rows = filtered.map(r =>
      `${r.id},${r.consumableName},${r.department},${r.requester},${r.quantity},${r.unit},${r.priority},${r.status},${r.requestDate},${r.approvedBy || "-"},${r.rejectionReason || "-"}`
    ).join('\n')
    const blob = new Blob(["\uFEFF" + headers + rows], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `dispense-requests-${new Date().toISOString().split("T")[0]}.csv`; a.click()
    toast.success("تم تصدير البيانات")
  }

  const printRequest = (r: ExtendedRequest) => {
    const c = dbConsumables.find(c => c.id === r.consumableId)
    const cost = r.quantity * (c?.unitCost || 0)
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>طلب صرف ${r.id}</title>
      <style>body{font-family:Arial;padding:40px;direction:rtl}table{width:100%;border-collapse:collapse;margin:20px 0}td,th{border:1px solid #333;padding:10px;text-align:right}th{background:#f0f0f0}.header{text-align:center;margin-bottom:30px}.status{padding:5px 15px;border-radius:5px;font-weight:bold}.workflow{display:flex;justify-content:center;gap:10px;margin:20px 0}.step{padding:8px 16px;border-radius:20px;font-size:13px}.active{background:#0ea5e9;color:white}.done{background:#22c55e;color:white}.pending{background:#e5e7eb;color:#666}</style></head>
      <body><div class="header"><h2>نموذج طلب صرف مستهلكات</h2><p>رقم الطلب: ${r.id}</p></div>
      <div class="workflow">${WORKFLOW_STEPS.map(s => `<span class="step ${r.status === s.key ? 'active' : (['مصروف', 'معتمد', 'قيد المراجعة'].indexOf(r.status) >= ['مصروف', 'معتمد', 'قيد المراجعة'].indexOf(s.key) ? 'done' : 'pending')}">${s.label}</span>`).join('')}</div>
      <table><tr><th>المستهلك</th><td>${r.consumableName}</td><th>القسم</th><td>${r.department}</td></tr>
      <tr><th>مقدم الطلب</th><td>${r.requester}</td><th>الأولوية</th><td>${r.priority}</td></tr>
      <tr><th>الكمية</th><td>${r.quantity} ${r.unit}</td><th>التكلفة</th><td>${formatCurrency(cost)}</td></tr>
      <tr><th>المبرر</th><td colspan="3">${r.justification || "-"}</td></tr>
      <tr><th>تاريخ الطلب</th><td>${formatDate(r.requestDate)}</td><th>الحالة</th><td>${r.status}</td></tr>
      ${r.approvedBy ? `<tr><th>اعتمد بواسطة</th><td>${r.approvedBy}</td><th>تاريخ الاعتماد</th><td>${formatDate(r.approvedDate || "")}</td></tr>` : ""}
      ${r.dispensedDate ? `<tr><th>تاريخ الصرف</th><td colspan="3">${formatDate(r.dispensedDate)}</td></tr>` : ""}
      ${r.rejectionReason ? `<tr><th>سبب الرفض</th><td colspan="3">${r.rejectionReason}</td></tr>` : ""}
      </table><div style="margin-top:60px;display:flex;justify-content:space-around"><div><p>____________________</p><p>مقدم الطلب</p></div><div><p>____________________</p><p>مدير القسم</p></div><div><p>____________________</p><p>أمين المستودع</p></div></div></body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  // AI Functions
  const askAI = async (prompt: string) => {
    setAiLoading(true); setAiResponse("")
    try {
      const context = `طلبات الصرف:\n- إجمالي: ${stats.total}\n- معلقة: ${stats.pending} (${stats.urgentPending} عاجلة)\n- معتمدة/مصروفة: ${stats.approved}\n- مرفوضة: ${stats.rejected}\n- تكلفة المصروف: ${stats.dispensedCost}\n\nتفاصيل:\n${requests.slice(0, 20).map(r => `${r.id}: ${r.consumableName}, ${r.quantity} ${r.unit}, ${r.status}, ${r.department}, أولوية: ${r.priority}`).join('\n')}`

      const resp = await supabase.functions.invoke("consumables-ai", { body: { message: prompt, context } })
      if (resp.error) throw resp.error
      setAiResponse(resp.data?.response || "لم يتم الحصول على رد")
    } catch (e: any) {
      setAiResponse(`خطأ: ${e.message || "فشل الاتصال"}`)
    } finally { setAiLoading(false) }
  }

  const aiPresets = [
    { label: "تحليل الطلبات المعلقة", prompt: "حلل الطلبات المعلقة وحدد أولويات الاعتماد بناءً على الأولوية والأثر التشغيلي" },
    { label: "تقرير كفاءة الصرف", prompt: "قيّم كفاءة عملية الصرف من حيث سرعة الاعتماد ومعدل الرفض واقترح تحسينات" },
    { label: "توقع الاحتياجات", prompt: "بناءً على أنماط الصرف الحالية، توقع احتياجات الأقسام للشهر القادم" },
  ]

  // Workflow visualization for detail sheet
  const getStepStatus = (stepKey: string, requestStatus: string) => {
    const order = ["جديد", "قيد المراجعة", "معتمد", "مصروف"]
    const reqIdx = order.indexOf(requestStatus)
    const stepIdx = order.indexOf(stepKey)
    if (requestStatus === "مرفوض") {
      if (stepIdx <= reqIdx) return "rejected"
      return "pending"
    }
    if (stepIdx < reqIdx) return "done"
    if (stepIdx === reqIdx) return "active"
    return "pending"
  }

  return (
    <Layout title="طلبات الصرف" subtitle="إدارة طلبات صرف المستهلكات مع مسار اعتماد متعدد المراحل">
      <div className="space-y-5">
        {/* KPIs */}
        <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <motion.div variants={item}><StatCard title="إجمالي الطلبات" value={stats.total} icon={ClipboardList} variant="blue" /></motion.div>
          <motion.div variants={item}><StatCard title="بانتظار الاعتماد" value={stats.pending} icon={Clock} variant="yellow" /></motion.div>
          <motion.div variants={item}><StatCard title="عاجل/طارئ" value={stats.urgentPending} icon={AlertTriangle} variant="peach" /></motion.div>
          <motion.div variants={item}><StatCard title="معتمد/مصروف" value={stats.approved} icon={CheckCircle} variant="green" /></motion.div>
          <motion.div variants={item}><StatCard title="مرفوض" value={stats.rejected} icon={XCircle} variant="peach" /></motion.div>
          <motion.div variants={item}><StatCard title="تكلفة المصروف" value={formatCurrency(stats.dispensedCost)} icon={PackageCheck} variant="blue" /></motion.div>
          <motion.div variants={item}><StatCard title="متوسط وقت المعالجة" value={stats.avgProcessTime} icon={TrendingUp} variant="green" /></motion.div>
        </motion.div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
            <TabsList className="grid grid-cols-5 w-full max-w-2xl">
              <TabsTrigger value="all">الكل ({requests.length})</TabsTrigger>
              <TabsTrigger value="pending">معلقة ({requests.filter(r => r.status === "جديد").length})</TabsTrigger>
              <TabsTrigger value="approved">معتمدة ({requests.filter(r => r.status === "معتمد" || r.status === "قيد المراجعة").length})</TabsTrigger>
              <TabsTrigger value="dispensed">مصروفة ({requests.filter(r => r.status === "مصروف").length})</TabsTrigger>
              <TabsTrigger value="rejected">مرفوضة ({requests.filter(r => r.status === "مرفوض").length})</TabsTrigger>
            </TabsList>
          </motion.div>

          {/* Toolbar */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="flex flex-wrap gap-3 items-center justify-between mt-4">
            <div className="flex gap-2 items-center flex-wrap flex-1 min-w-0">
              <div className="relative max-w-[220px] flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[120px] h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الحالات</SelectItem>
                  <SelectItem value="جديد">جديد</SelectItem>
                  <SelectItem value="قيد المراجعة">قيد المراجعة</SelectItem>
                  <SelectItem value="معتمد">معتمد</SelectItem>
                  <SelectItem value="مصروف">مصروف</SelectItem>
                  <SelectItem value="مرفوض">مرفوض</SelectItem>
                </SelectContent>
              </Select>
              <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                <SelectTrigger className="w-[100px] h-9"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  <SelectItem value="عادي">عادي</SelectItem>
                  <SelectItem value="عاجل">عاجل</SelectItem>
                  <SelectItem value="طارئ">طارئ</SelectItem>
                </SelectContent>
              </Select>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="القسم" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأقسام</SelectItem>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={dateRange} onValueChange={setDateRange}>
                <SelectTrigger className="w-[110px] h-9"><SelectValue placeholder="الفترة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفترات</SelectItem>
                  <SelectItem value="7">آخر أسبوع</SelectItem>
                  <SelectItem value="30">آخر شهر</SelectItem>
                  <SelectItem value="90">آخر 3 أشهر</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowAI(!showAI)} className={showAI ? "bg-primary/10 text-primary" : ""}>
                <Bot className="h-4 w-4 ml-1" />المساعد الذكي
              </Button>
              <Button variant="outline" size="sm" onClick={exportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
              <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4 ml-1" />طلب صرف جديد</Button>
            </div>
          </motion.div>

          {/* AI Panel */}
          <AnimatePresence>
            {showAI && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                <Card className="border-primary/20 bg-gradient-to-br from-background to-primary/5 mt-4">
                  <CardContent className="pt-5 space-y-3">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-primary/70 grid place-items-center">
                        <Bot className="h-3.5 w-3.5 text-primary-foreground" />
                      </div>
                      <span className="font-semibold text-sm">مساعد طلبات الصرف</span>
                      <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/30">AI</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {aiPresets.map((p, i) => (
                        <Button key={i} variant="outline" size="sm" className="text-xs h-8" onClick={() => askAI(p.prompt)} disabled={aiLoading}>
                          <Sparkles className="h-3 w-3 ml-1" />{p.label}
                        </Button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Textarea value={aiQuery} onChange={e => setAiQuery(e.target.value)} placeholder="اسأل عن طلبات الصرف..." rows={2} className="text-sm" />
                      <Button size="icon" onClick={() => askAI(aiQuery)} disabled={aiLoading || !aiQuery.trim()} className="shrink-0 self-end">
                        {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      </Button>
                    </div>
                    <AnimatePresence>
                      {(aiResponse || aiLoading) && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                          className="rounded-xl bg-muted/50 border p-4 max-h-[250px] overflow-y-auto">
                          {aiLoading ? (
                            <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />جاري التحليل...</div>
                          ) : (
                            <div className="text-sm leading-relaxed whitespace-pre-wrap">{aiResponse}</div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Table */}
          <TabsContent value={activeTab} className="mt-4">
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card><CardContent className="pt-5">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-right w-[90px]">الرقم</TableHead>
                    <TableHead className="text-right">المستهلك</TableHead>
                    <TableHead className="text-right">القسم</TableHead>
                    <TableHead className="text-right">مقدم الطلب</TableHead>
                    <TableHead className="text-right">الكمية</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                    <TableHead className="text-right w-[200px]">إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {paginated.map((r, i) => {
                        const c = dbConsumables.find(c => c.id === r.consumableId)
                        const cost = r.quantity * (c?.unitCost || 0)
                        return (
                          <motion.tr key={r.id} initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}
                            className="group hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setDetailRequest(r)}>
                            <TableCell className="font-mono text-primary text-xs">{r.id}</TableCell>
                            <TableCell className="font-medium text-sm">{r.consumableName}</TableCell>
                            <TableCell className="text-sm">{r.department}</TableCell>
                            <TableCell className="text-sm">{r.requester}</TableCell>
                            <TableCell className="font-bold text-sm">{r.quantity} {r.unit}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{formatCurrency(cost)}</TableCell>
                            <TableCell><Badge className={getPriorityColor(r.priority) + " text-[11px]"}>{r.priority}</Badge></TableCell>
                            <TableCell><Badge className={getDispenseStatusColor(r.status) + " text-[11px]"}>{r.status}</Badge></TableCell>
                            <TableCell className="text-xs">{formatDate(r.requestDate)}</TableCell>
                            <TableCell onClick={e => e.stopPropagation()}>
                              <div className="flex gap-1 flex-wrap">
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setDetailRequest(r)} title="عرض"><Eye className="h-3.5 w-3.5" /></Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => printRequest(r)} title="طباعة"><Printer className="h-3.5 w-3.5" /></Button>
                                {r.status === "جديد" && (
                                  <>
                                    <Button size="sm" variant="outline" className="h-7 text-xs text-amber-600" onClick={() => setActionItem({ request: r, action: "review" })}>
                                      <FileCheck className="h-3 w-3 ml-1" />مراجعة
                                    </Button>
                                    <Button size="sm" variant="outline" className="h-7 text-xs text-success" onClick={() => setActionItem({ request: r, action: "approve" })}>
                                      <CheckCircle className="h-3 w-3 ml-1" />اعتماد
                                    </Button>
                                    <Button size="sm" variant="outline" className="h-7 text-xs text-destructive" onClick={() => setActionItem({ request: r, action: "reject" })}>
                                      <XCircle className="h-3 w-3 ml-1" />رفض
                                    </Button>
                                  </>
                                )}
                                {r.status === "قيد المراجعة" && (
                                  <>
                                    <Button size="sm" variant="outline" className="h-7 text-xs text-success" onClick={() => setActionItem({ request: r, action: "approve" })}>
                                      <CheckCircle className="h-3 w-3 ml-1" />اعتماد
                                    </Button>
                                    <Button size="sm" variant="outline" className="h-7 text-xs text-destructive" onClick={() => setActionItem({ request: r, action: "reject" })}>
                                      <XCircle className="h-3 w-3 ml-1" />رفض
                                    </Button>
                                  </>
                                )}
                                {r.status === "معتمد" && (
                                  <Button size="sm" variant="outline" className="h-7 text-xs text-primary" onClick={() => setActionItem({ request: r, action: "dispense" })}>
                                    <PackageCheck className="h-3 w-3 ml-1" />صرف
                                  </Button>
                                )}
                                {r.status === "مرفوض" && (
                                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setActionItem({ request: r, action: "reopen" })}>
                                    <RotateCcw className="h-3 w-3 ml-1" />إعادة فتح
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </motion.tr>
                        )
                      })}
                    </AnimatePresence>
                  </TableBody>
                </Table>
                {filtered.length === 0 && <p className="text-center text-muted-foreground py-8">لا توجد طلبات مطابقة</p>}

                {/* Pagination */}
                <div className="flex items-center justify-between mt-4 text-sm">
                  <span className="text-muted-foreground">عرض {paginated.length} من {filtered.length} طلب</span>
                  {totalPages > 1 && (
                    <div className="flex items-center gap-2">
                      <Button size="icon" variant="outline" className="h-8 w-8" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                      <span className="text-xs">{currentPage} / {totalPages}</span>
                      <Button size="icon" variant="outline" className="h-8 w-8" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent></Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>

      <DispenseFormDialog open={formOpen} onOpenChange={setFormOpen} onSubmit={handleNewRequest} />

      {/* Confirm dialog with optional rejection reason */}
      <ConfirmDialog
        open={!!actionItem}
        onOpenChange={() => { setActionItem(null); setRejectionReason("") }}
        title={getActionLabel().title}
        description={getActionLabel().desc}
        onConfirm={handleAction}
      >
        {actionItem?.action === "reject" && (
          <div className="mt-3">
            <Label className="text-sm">سبب الرفض</Label>
            <Textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} placeholder="اذكر سبب الرفض..." rows={2} className="mt-1" />
          </div>
        )}
      </ConfirmDialog>

      {/* Detail Sheet */}
      <Sheet open={!!detailRequest} onOpenChange={() => setDetailRequest(null)}>
        <SheetContent side="left" className="w-[460px] sm:w-[520px] overflow-y-auto" dir="rtl">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              تفاصيل الطلب {detailRequest?.id}
            </SheetTitle>
          </SheetHeader>
          {detailRequest && (
            <div className="space-y-5 mt-5">
              {/* Workflow Map */}
              <Card className="border-primary/20">
                <CardContent className="pt-4 pb-3">
                  <p className="text-xs font-semibold text-muted-foreground mb-3">مسار الاعتماد</p>
                  <div className="flex items-center justify-between gap-1">
                    {WORKFLOW_STEPS.map((step, idx) => {
                      const st = getStepStatus(step.key, detailRequest.status)
                      return (
                        <div key={step.key} className="flex items-center gap-1 flex-1">
                          <div className="flex flex-col items-center gap-1 flex-1">
                            <motion.div
                              className={`w-9 h-9 rounded-full grid place-items-center text-xs font-bold ${
                                st === "done" ? "bg-emerald-500 text-white" :
                                st === "active" ? "bg-primary text-primary-foreground ring-2 ring-primary/30" :
                                st === "rejected" ? "bg-destructive text-destructive-foreground" :
                                "bg-muted text-muted-foreground"
                              }`}
                              animate={st === "active" ? { scale: [1, 1.1, 1] } : {}}
                              transition={{ repeat: Infinity, duration: 2 }}
                            >
                              <step.icon className="h-4 w-4" />
                            </motion.div>
                            <span className="text-[10px] text-center leading-tight">{step.label}</span>
                          </div>
                          {idx < WORKFLOW_STEPS.length - 1 && (
                            <div className={`h-0.5 flex-1 mx-0.5 rounded ${
                              st === "done" ? "bg-emerald-400" :
                              st === "rejected" ? "bg-destructive/40" :
                              "bg-muted"
                            }`} />
                          )}
                        </div>
                      )
                    })}
                  </div>
                  {detailRequest.status === "مرفوض" && (
                    <div className="mt-3 p-2 rounded-lg bg-destructive/10 border border-destructive/20">
                      <p className="text-xs text-destructive font-bold">✕ تم رفض الطلب</p>
                      {detailRequest.rejectionReason && <p className="text-xs text-muted-foreground mt-1">{detailRequest.rejectionReason}</p>}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Status Badge */}
              <div className="rounded-xl bg-muted/30 border p-3 text-center">
                <Badge className={getDispenseStatusColor(detailRequest.status) + " text-sm px-4 py-1"}>{detailRequest.status}</Badge>
              </div>

              {/* Details */}
              <div className="space-y-0">
                {[
                  { icon: PackageCheck, label: "المستهلك", value: detailRequest.consumableName },
                  { icon: Building, label: "القسم", value: detailRequest.department },
                  { icon: User, label: "مقدم الطلب", value: detailRequest.requester },
                  { icon: Hash, label: "الكمية", value: `${detailRequest.quantity} ${detailRequest.unit}` },
                  { icon: AlertTriangle, label: "الأولوية", value: detailRequest.priority },
                  { icon: FileText, label: "المبرر", value: detailRequest.justification || "-" },
                  { icon: Calendar, label: "تاريخ الطلب", value: formatDate(detailRequest.requestDate) },
                  ...(detailRequest.reviewedBy ? [{ icon: FileCheck, label: "راجع بواسطة", value: `${detailRequest.reviewedBy} - ${formatDate(detailRequest.reviewedDate || "")}` }] : []),
                  ...(detailRequest.approvedBy ? [{ icon: CheckCircle, label: "اعتمد بواسطة", value: `${detailRequest.approvedBy} - ${formatDate(detailRequest.approvedDate || "")}` }] : []),
                  ...(detailRequest.dispensedDate ? [{ icon: PackageCheck, label: "تاريخ الصرف", value: formatDate(detailRequest.dispensedDate) }] : []),
                ].map((d, i) => (
                  <div key={i} className="flex items-center gap-3 py-2.5 border-b border-muted last:border-0">
                    <d.icon className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-sm text-muted-foreground min-w-[100px]">{d.label}</span>
                    <span className="text-sm font-medium mr-auto">{d.value}</span>
                  </div>
                ))}
              </div>

              {/* Cost Card */}
              {(() => {
                const c = dbConsumables.find(c => c.id === detailRequest.consumableId)
                if (!c) return null
                const stockAfter = Math.max(0, c.currentStock - (detailRequest.status === "مصروف" ? 0 : detailRequest.quantity))
                return (
                  <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-muted-foreground">التكلفة التقديرية</span>
                      <span className="text-xl font-bold text-primary">{formatCurrency(detailRequest.quantity * c.unitCost)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">الرصيد الحالي</span>
                      <span className={c.currentStock <= c.reorderLevel ? "text-destructive font-bold" : ""}>{c.currentStock} {c.unit}</span>
                    </div>
                    {detailRequest.status !== "مصروف" && detailRequest.status !== "مرفوض" && (
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">الرصيد بعد الصرف</span>
                        <span className={stockAfter <= c.reorderLevel ? "text-destructive font-bold" : "text-amber-600 font-bold"}>{stockAfter} {c.unit}</span>
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* Action buttons in detail */}
              <div className="flex gap-2 flex-wrap pt-2">
                <Button variant="outline" size="sm" onClick={() => printRequest(detailRequest)}>
                  <Printer className="h-4 w-4 ml-1" />طباعة
                </Button>
                {detailRequest.status === "جديد" && (
                  <>
                    <Button size="sm" variant="outline" className="text-amber-600" onClick={() => { setDetailRequest(null); setActionItem({ request: detailRequest, action: "review" }) }}>
                      <FileCheck className="h-4 w-4 ml-1" />مراجعة
                    </Button>
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => { setDetailRequest(null); setActionItem({ request: detailRequest, action: "approve" }) }}>
                      <CheckCircle className="h-4 w-4 ml-1" />اعتماد
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => { setDetailRequest(null); setActionItem({ request: detailRequest, action: "reject" }) }}>
                      <XCircle className="h-4 w-4 ml-1" />رفض
                    </Button>
                  </>
                )}
                {detailRequest.status === "قيد المراجعة" && (
                  <>
                    <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => { setDetailRequest(null); setActionItem({ request: detailRequest, action: "approve" }) }}>
                      <CheckCircle className="h-4 w-4 ml-1" />اعتماد
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => { setDetailRequest(null); setActionItem({ request: detailRequest, action: "reject" }) }}>
                      <XCircle className="h-4 w-4 ml-1" />رفض
                    </Button>
                  </>
                )}
                {detailRequest.status === "معتمد" && (
                  <Button size="sm" onClick={() => { setDetailRequest(null); setActionItem({ request: detailRequest, action: "dispense" }) }}>
                    <PackageCheck className="h-4 w-4 ml-1" />تأكيد الصرف
                  </Button>
                )}
                {detailRequest.status === "مرفوض" && (
                  <Button size="sm" variant="outline" onClick={() => { setDetailRequest(null); setActionItem({ request: detailRequest, action: "reopen" }) }}>
                    <RotateCcw className="h-4 w-4 ml-1" />إعادة فتح
                  </Button>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </Layout>
  )
}
