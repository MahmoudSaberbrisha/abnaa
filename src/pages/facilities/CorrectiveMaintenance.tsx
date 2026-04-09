import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo, useCallback, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Wrench, AlertTriangle, CheckCircle2, Clock, Plus, Search, Eye, 
  ChevronLeft, ChevronRight, FileText, Shield, Package, DollarSign, Link2,
  AlertCircle, RotateCcw, ClipboardCheck, History, Edit, Trash2, 
  Download, BarChart3, Timer, X, GitBranch, Zap, Users, Settings,
  Droplets, Wind, Hammer, Network, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { 
  WorkOrder, getWOStatusColor, getPriorityBadge, formatDateTime, formatCurrencySAR 
} from "@/utils/facilitiesHelpers"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { useWorkflow } from "@/contexts/WorkflowContext"
import { motion, AnimatePresence } from "framer-motion"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildSignaturesHTML, buildTableHTML } from "@/components/PrintFormView"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Line, Legend } from "recharts"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const WO_STAGES: WorkOrder["status"][] = ["مفتوح", "قيد التشخيص", "مُسنَد", "قيد التنفيذ", "اختبار تشغيل", "بانتظار الإقفال", "مغلق"]
const categoryOptions = ["كهرباء", "تكييف", "سباكة", "نجارة", "عام", "مصاعد", "إنذار حريق", "شبكات"] as const
const CHART_COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--destructive))", "#10b981", "#8b5cf6", "#f59e0b", "#06b6d4", "#ec4899"]
const DEFAULT_SAFETY_CHECKS = [
  "إيقاف مصدر الطاقة (Lock Out/Tag Out)",
  "ارتداء معدات الوقاية الشخصية (PPE)",
  "تهوية المنطقة عند الحاجة",
  "وضع لوحات تحذيرية",
  "التأكد من عدم وجود مواد خطرة",
  "إبلاغ مشرف السلامة",
]

type AuditEntry = { timestamp: string; action: string; user: string; fromStatus?: string; toStatus?: string }
type FiveWhyEntry = { question: string; answer: string }
type FishboneCause = { category: string; causes: string[] }

const FISHBONE_CATEGORIES = [
  { key: "الإنسان", icon: Users, color: "text-blue-500" },
  { key: "المعدات", icon: Settings, color: "text-orange-500" },
  { key: "البيئة", icon: Wind, color: "text-green-500" },
  { key: "المواد", icon: Package, color: "text-purple-500" },
  { key: "الطريقة", icon: GitBranch, color: "text-red-500" },
]

function getSLAStatus(wo: WorkOrder): { label: string; color: string; breached: boolean; progress: number } {
  const created = new Date(wo.createdAt).getTime()
  const now = wo.closedAt ? new Date(wo.closedAt).getTime() : Date.now()
  const elapsed = (now - created) / (1000 * 60 * 60)
  const slaHours = wo.slaResolutionTime || 72
  const progress = Math.min((elapsed / slaHours) * 100, 100)
  if (elapsed > slaHours) return { label: "تجاوز SLA", color: "bg-destructive text-destructive-foreground", breached: true, progress: 100 }
  if (elapsed > slaHours * 0.75) return { label: "اقتراب SLA", color: "bg-warning text-warning-foreground", breached: false, progress }
  return { label: "ضمن SLA", color: "bg-success/15 text-success", breached: false, progress }
}

function exportCSV(data: WorkOrder[], filename: string) {
  const BOM = "\uFEFF"
  const headers = ["رقم الأمر", "العنوان", "التصنيف", "الأولوية", "الحالة", "المرفق", "المُسنَد إليه", "التكلفة المقدرة", "التكلفة الفعلية", "متكرر", "SLA الاستجابة", "SLA الحل", "تاريخ الإنشاء"]
  const rows = data.map(w => [w.id, w.title, w.category, w.priority, w.status, w.facility, w.assignedTo, w.estimatedCost, w.actualCost || 0, w.isRepeatFailure ? `${w.repeatCount}x` : "لا", w.slaResponseTime, w.slaResolutionTime, w.createdAt].join(","))
  const csv = BOM + [headers.join(","), ...rows].join("\n")
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url; a.download = `${filename}.csv`; a.click()
  URL.revokeObjectURL(url)
}

export default function CorrectiveMaintenance() {
  const { workOrders: allWOs } = useWorkflow()
  const [orders, setOrders] = useState<WorkOrder[]>([])
  
  useEffect(() => {
    setOrders(allWOs.filter(w => w.type === "تصحيحية"))
  }, [allWOs])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterFacility, setFilterFacility] = useState("all")
  const [selectedWO, setSelectedWO] = useState<WorkOrder | null>(null)
  const [detailTab, setDetailTab] = useState("info")
  const [showNewOrder, setShowNewOrder] = useState(false)
  const [showEditOrder, setShowEditOrder] = useState(false)
  const [editingWO, setEditingWO] = useState<WorkOrder | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<WorkOrder | null>(null)
  const [mainTab, setMainTab] = useState("orders")
  const [newFormTab, setNewFormTab] = useState("basic")
  // RCA advanced state
  const [fiveWhys, setFiveWhys] = useState<FiveWhyEntry[]>([{ question: "لماذا حدث العطل؟", answer: "" }])
  const [fishbone, setFishbone] = useState<FishboneCause[]>(FISHBONE_CATEGORIES.map(c => ({ category: c.key, causes: [] })))
  const [newFishboneCause, setNewFishboneCause] = useState<Record<string, string>>({})
  // Materials inline
  const [newMatName, setNewMatName] = useState("")
  const [newMatQty, setNewMatQty] = useState(1)
  const [newMatCost, setNewMatCost] = useState(0)
  // Audit log per WO
  const [auditLogs, setAuditLogs] = useState<Record<string, AuditEntry[]>>({})
  // New order safety checks
  const [newOrderSafetyChecks, setNewOrderSafetyChecks] = useState<string[]>([...DEFAULT_SAFETY_CHECKS])
  const [newSafetyItem, setNewSafetyItem] = useState("")
  // New order materials
  const [newOrderMaterials, setNewOrderMaterials] = useState<{ name: string; qty: number; cost: number }[]>([])
  const [attachmentTarget, setAttachmentTarget] = useState<WorkOrder | null>(null)
  const [cmAttachments, setCmAttachments] = useState<Record<string, AttachmentInfo[]>>({})
  const facilities = useMemo(() => [...new Set(orders.map(o => o.facility))], [orders])

  const activeFilters = [filterStatus, filterCategory, filterPriority, filterFacility].filter(f => f !== "all").length

  const filtered = useMemo(() => orders.filter(w => {
    const matchSearch = !search || w.title.includes(search) || w.id.includes(search) || w.facility.includes(search)
    const matchStatus = filterStatus === "all" || w.status === filterStatus
    const matchCategory = filterCategory === "all" || w.category === filterCategory
    const matchPriority = filterPriority === "all" || w.priority === filterPriority
    const matchFacility = filterFacility === "all" || w.facility === filterFacility
    return matchSearch && matchStatus && matchCategory && matchPriority && matchFacility
  }), [orders, search, filterStatus, filterCategory, filterPriority, filterFacility])

  const stats = useMemo(() => {
    const src = filtered
    const slaBreaches = src.filter(w => getSLAStatus(w).breached).length
    return {
      total: src.length,
      active: src.filter(w => w.status !== "مغلق").length,
      repeat: src.filter(w => w.isRepeatFailure).length,
      totalCost: src.reduce((s, w) => s + (w.actualCost || w.estimatedCost), 0),
      closed: src.filter(w => w.status === "مغلق").length,
      slaBreaches,
      slaCompliance: src.length > 0 ? Math.round(((src.length - slaBreaches) / src.length) * 100) : 100,
    }
  }, [filtered])

  const faultCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    filtered.forEach(w => { counts[w.category] = (counts[w.category] || 0) + 1 })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [filtered])

  const addAudit = useCallback((woId: string, action: string, fromStatus?: string, toStatus?: string) => {
    setAuditLogs(prev => ({
      ...prev,
      [woId]: [...(prev[woId] || []), { timestamp: new Date().toISOString(), action, user: "المستخدم الحالي", fromStatus, toStatus }]
    }))
  }, [])

  const advanceWO = (woId: string) => {
    setOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const idx = WO_STAGES.indexOf(w.status)
      if (idx < WO_STAGES.length - 1) {
        const newStatus = WO_STAGES[idx + 1]
        const updated = { ...w, status: newStatus } as WorkOrder
        if (newStatus === "قيد التنفيذ") updated.startedAt = new Date().toISOString()
        if (newStatus === "مغلق") updated.closedAt = new Date().toISOString()
        if (newStatus === "اختبار تشغيل") updated.completedAt = new Date().toISOString()
        addAudit(woId, "تقديم مرحلة", w.status, newStatus)
        toast.success(`تم تقديم الأمر ${w.id} إلى: ${newStatus}`)
        return updated
      }
      return w
    }))
    setSelectedWO(null)
  }

  const revertWO = (woId: string) => {
    setOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const idx = WO_STAGES.indexOf(w.status)
      if (idx > 0) {
        const newStatus = WO_STAGES[idx - 1]
        addAudit(woId, "إرجاع مرحلة", w.status, newStatus)
        toast.warning(`تم إرجاع الأمر ${w.id} إلى: ${newStatus}`)
        return { ...w, status: newStatus } as WorkOrder
      }
      return w
    }))
    setSelectedWO(null)
  }

  const deleteWO = () => {
    if (!deleteTarget) return
    addAudit(deleteTarget.id, "حذف أمر العمل")
    setOrders(prev => prev.filter(w => w.id !== deleteTarget.id))
    toast.success(`تم حذف أمر العمل ${deleteTarget.id}`)
    setDeleteTarget(null)
    setSelectedWO(null)
  }

  const toggleSafetyCheck = (woId: string, idx: number) => {
    setOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const checks = w.safetyChecks.map((c, i) => i === idx ? { ...c, checked: !c.checked } : c)
      return { ...w, safetyChecks: checks }
    }))
    if (selectedWO?.id === woId) {
      setSelectedWO(prev => prev ? {
        ...prev,
        safetyChecks: prev.safetyChecks.map((c, i) => i === idx ? { ...c, checked: !c.checked } : c)
      } : null)
    }
  }

  const addMaterialToWO = (woId: string) => {
    if (!newMatName) return
    const mat = { name: newMatName, qty: newMatQty, cost: newMatCost }
    setOrders(prev => prev.map(w => w.id === woId ? { ...w, materialsUsed: [...w.materialsUsed, mat], actualCost: w.materialsUsed.reduce((s, m) => s + m.cost, 0) + mat.cost } : w))
    if (selectedWO?.id === woId) {
      setSelectedWO(prev => prev ? { ...prev, materialsUsed: [...prev.materialsUsed, mat], actualCost: prev.materialsUsed.reduce((s, m) => s + m.cost, 0) + mat.cost } : null)
    }
    addAudit(woId, `إضافة مادة: ${newMatName}`)
    setNewMatName(""); setNewMatQty(1); setNewMatCost(0)
    toast.success("تمت إضافة المادة")
  }

  const removeMaterialFromWO = (woId: string, idx: number) => {
    setOrders(prev => prev.map(w => {
      if (w.id !== woId) return w
      const mats = w.materialsUsed.filter((_, i) => i !== idx)
      return { ...w, materialsUsed: mats, actualCost: mats.reduce((s, m) => s + m.cost, 0) }
    }))
    if (selectedWO?.id === woId) {
      setSelectedWO(prev => {
        if (!prev) return null
        const mats = prev.materialsUsed.filter((_, i) => i !== idx)
        return { ...prev, materialsUsed: mats, actualCost: mats.reduce((s, m) => s + m.cost, 0) }
      })
    }
    addAudit(woId, "حذف مادة")
  }

  const updateRootCause = (woId: string, rootCause: string, correctiveAction: string) => {
    setOrders(prev => prev.map(w => w.id === woId ? { ...w, rootCause, correctiveAction } : w))
    addAudit(woId, "تحديث تحليل RCA")
    toast.success("تم حفظ تحليل السبب الجذري")
  }

  const clearFilters = () => {
    setFilterStatus("all"); setFilterCategory("all"); setFilterPriority("all"); setFilterFacility("all"); setSearch("")
  }

  // --- Chart data ---
  const chartCategoryData = useMemo(() => faultCounts.map(([name, value]) => ({ name, value })), [faultCounts])
  const chartMonthlyData = useMemo(() => {
    const months: Record<string, { month: string; count: number; cost: number }> = {}
    filtered.forEach(w => {
      const m = new Date(w.createdAt).toLocaleDateString("ar-SA", { year: "numeric", month: "short" })
      if (!months[m]) months[m] = { month: m, count: 0, cost: 0 }
      months[m].count++
      months[m].cost += w.actualCost || w.estimatedCost
    })
    return Object.values(months).slice(-6)
  }, [filtered])
  const chartFacilityData = useMemo(() => {
    const facs: Record<string, { facility: string; total: number; closed: number; breached: number }> = {}
    filtered.forEach(w => {
      if (!facs[w.facility]) facs[w.facility] = { facility: w.facility, total: 0, closed: 0, breached: 0 }
      facs[w.facility].total++
      if (w.status === "مغلق") facs[w.facility].closed++
      if (getSLAStatus(w).breached) facs[w.facility].breached++
    })
    return Object.values(facs)
  }, [filtered])

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الصيانة التصحيحية`



  return (
    <Layout title="الصيانة التصحيحية (CM)" subtitle="معالجة الأعطال وتحليل الأسباب الجذرية">
      <div className="space-y-6">
        {/* التبويبات الرئيسية */}
        <Tabs value={mainTab} onValueChange={setMainTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl">
            <TabsTrigger value="orders" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4">
              <Wrench className="h-4 w-4 ml-1" /> أوامر العمل
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4">
              <BarChart3 className="h-4 w-4 ml-1" /> التقارير
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders" className="space-y-6 mt-4">
            {/* الإحصائيات */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <StatCard title="أوامر تصحيحية" value={stats.total} icon={Wrench} variant="blue"
                subStats={[{ label: "مغلقة", value: stats.closed }, { label: "نشطة", value: stats.active }]} />
              <StatCard title="نشطة حالياً" value={stats.active} icon={Clock} variant="green" />
              <StatCard title="أعطال متكررة" value={stats.repeat} icon={AlertTriangle} variant="yellow"
                trend={stats.repeat > 0 ? { value: "تتطلب تحليل RCA", isPositive: false } : undefined} />
              <StatCard title="التزام SLA" value={`${stats.slaCompliance}%`} icon={Timer} variant={stats.slaBreaches > 0 ? "peach" : "green"}
                subStats={[{ label: "تجاوزات", value: stats.slaBreaches }]} />
              <StatCard title="إجمالي التكلفة" value={formatCurrencySAR(stats.totalCost)} icon={DollarSign} variant="peach" />
            </div>

            {/* تنبيه الأعطال المتكررة */}
            {stats.repeat > 0 && (
              <Card className="border-warning/50 bg-warning/5">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <RotateCcw className="h-5 w-5 text-warning" />
                    <h3 className="font-bold text-sm text-warning">أعطال متكررة تتطلب تحليل السبب الجذري ({stats.repeat})</h3>
                  </div>
                  <div className="space-y-1">
                    {filtered.filter(w => w.isRepeatFailure).map(w => (
                      <div key={w.id} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-warning/10 cursor-pointer hover:bg-warning/15 transition-colors"
                        onClick={() => { setSelectedWO(w); setDetailTab("rca") }}>
                        <Badge variant="outline" className="border-warning text-warning text-[10px]">تكرر {w.repeatCount} مرات</Badge>
                        <span className="font-medium">{w.title} — {w.facility}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* تصنيف الأعطال */}
            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base">تصنيف الأعطال (Reason Codes)</CardTitle></CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {faultCounts.map(([cat, count]) => (
                    <div key={cat} className="flex items-center gap-2 px-4 py-2 rounded-lg border bg-card cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => setFilterCategory(filterCategory === cat ? "all" : cat)}>
                      <span className={cn("font-medium text-sm", filterCategory === cat && "text-primary")}>{cat}</span>
                      <Badge variant={filterCategory === cat ? "default" : "outline"}>{count}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* شريط الأدوات */}
            <Card className="shadow-elegant">
              <CardContent className="p-4">
                <div className="flex flex-wrap gap-3 items-center justify-between">
                  <div className="flex flex-wrap gap-3 items-center flex-1">
                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                      <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input placeholder="بحث بالرقم أو العنوان أو المرفق..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                    </div>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-[130px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">كل الحالات</SelectItem>
                        {WO_STAGES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={filterCategory} onValueChange={setFilterCategory}>
                      <SelectTrigger className="w-[130px]"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">كل التصنيفات</SelectItem>
                        {categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={filterPriority} onValueChange={setFilterPriority}>
                      <SelectTrigger className="w-[110px]"><SelectValue placeholder="الأولوية" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">كل الأولويات</SelectItem>
                        <SelectItem value="P1">P1 - طوارئ</SelectItem>
                        <SelectItem value="P2">P2 - مستعجل</SelectItem>
                        <SelectItem value="P3">P3 - عادي</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select value={filterFacility} onValueChange={setFilterFacility}>
                      <SelectTrigger className="w-[130px]"><SelectValue placeholder="المرفق" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">كل المرافق</SelectItem>
                        {facilities.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {activeFilters > 0 && (
                      <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-muted-foreground">
                        <X className="h-3 w-3 ml-1" /> مسح ({activeFilters})
                      </Button>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => { exportCSV(filtered, "corrective-maintenance"); toast.success("تم تصدير CSV") }}>
                      <Download className="h-4 w-4 ml-1" /> تصدير CSV
                    </Button>
                    <Button className="btn-primary" onClick={() => { setShowNewOrder(true); setNewFormTab("basic"); setNewOrderSafetyChecks([...DEFAULT_SAFETY_CHECKS]); setNewOrderMaterials([]) }}>
                      <Plus className="h-4 w-4 ml-1" /> أمر تصحيحي جديد
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* جدول الأوامر */}
            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><Wrench className="h-5 w-5 text-warning" /> سجل الأعطال والإصلاحات ({filtered.length})</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الأمر</TableHead>
                      <TableHead className="text-right">العنوان</TableHead>
                      <TableHead className="text-right">التصنيف</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">SLA</TableHead>
                      <TableHead className="text-right">المُسنَد إليه</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right">متكرر</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((wo, i) => {
                      const sla = getSLAStatus(wo)
                      return (
                        <motion.tr key={wo.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                          className="border-b transition-colors hover:bg-muted/50 cursor-pointer group"
                          onClick={() => { setSelectedWO(wo); setDetailTab("info") }}>
                          <TableCell className="font-mono text-primary">{wo.id}</TableCell>
                          <TableCell>
                            <div className="font-medium text-sm">{wo.title}</div>
                            <div className="text-xs text-muted-foreground">{wo.facility}</div>
                          </TableCell>
                          <TableCell><Badge variant="outline">{wo.category}</Badge></TableCell>
                          <TableCell><Badge className={getPriorityBadge(wo.priority)}>{wo.priority}</Badge></TableCell>
                          <TableCell><Badge className={getWOStatusColor(wo.status)}>{wo.status}</Badge></TableCell>
                          <TableCell><Badge className={cn("text-[10px]", sla.color)}>{sla.label}</Badge></TableCell>
                          <TableCell className="text-sm">{wo.assignedTo}</TableCell>
                          <TableCell className="text-sm">{formatCurrencySAR(wo.actualCost || wo.estimatedCost)}</TableCell>
                          <TableCell>
                            {wo.isRepeatFailure ? <Badge variant="destructive">{wo.repeatCount}x</Badge> : <span className="text-xs text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-0 opacity-60 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => { setSelectedWO(wo); setDetailTab("info") }}
                                onEdit={() => { setEditingWO({ ...wo }); setShowEditOrder(true) }}
                                onDelete={() => setDeleteTarget(wo)}
                                extraActions={wo.status !== "مغلق" ? [
                                  { label: "تقديم مرحلة", icon: <ChevronLeft className="h-3.5 w-3.5" />, onClick: () => advanceWO(wo.id) }
                                ] : []}
                                printConfig={{
                                  title: `أمر تصحيحي — ${wo.id}`,
                                  formCode: "CM",
                                  getContentHTML: () => buildInfoGridHTML([
                                    { label: "رقم الأمر", value: wo.id },
                                    { label: "العنوان", value: wo.title },
                                    { label: "التصنيف", value: wo.category },
                                    { label: "الأولوية", value: wo.priority },
                                    { label: "الحالة", value: wo.status },
                                    { label: "المرفق", value: wo.facility },
                                    { label: "المُسنَد إليه", value: wo.assignedTo },
                                    { label: "التكلفة", value: formatCurrencySAR(wo.actualCost || wo.estimatedCost) },
                                  ]) + (wo.materialsUsed.length > 0 ? buildTableHTML(["المادة", "الكمية", "التكلفة"], wo.materialsUsed.map(m => [m.name, String(m.qty), formatCurrencySAR(m.cost)])) : "") +
                                  buildSignaturesHTML(["منشئ الأمر", "مسؤول التشغيل", "الفني المنفذ", "المعتمد"])
                                }}
                                hide={[]}
                                onAttachments={() => setAttachmentTarget(wo)}
                              />
                            </div>
                          </TableCell>
                        </motion.tr>
                      )
                    })}
                    {filtered.length === 0 && (
                      <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد أوامر مطابقة</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ======= تبويب التقارير ======= */}
          <TabsContent value="reports" className="space-y-6 mt-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="إجمالي الأوامر" value={stats.total} icon={Wrench} variant="blue" />
              <StatCard title="نسبة الإنجاز" value={`${stats.total > 0 ? Math.round((stats.closed / stats.total) * 100) : 0}%`} icon={CheckCircle2} variant="green" />
              <StatCard title="التزام SLA" value={`${stats.slaCompliance}%`} icon={Timer} variant={stats.slaBreaches > 0 ? "peach" : "green"} />
              <StatCard title="إجمالي التكاليف" value={formatCurrencySAR(stats.totalCost)} icon={DollarSign} variant="peach" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* توزيع الأعطال حسب التصنيف */}
              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-sm">توزيع الأعطال حسب التصنيف</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={chartCategoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={90} label={({ name, value }) => `${name} (${value})`}>
                        {chartCategoryData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* اتجاه الأعطال الشهري */}
              <Card className="shadow-elegant">
                <CardHeader><CardTitle className="text-sm">اتجاه الأعطال الشهري</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={chartMonthlyData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="count" name="عدد الأعطال" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* مقارنة المرافق */}
              <Card className="shadow-elegant lg:col-span-2">
                <CardHeader><CardTitle className="text-sm">مقارنة المرافق</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <ComposedChart data={chartFacilityData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="facility" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="total" name="إجمالي" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="closed" name="مغلقة" fill="#10b981" radius={[4, 4, 0, 0]} />
                      <Line dataKey="breached" name="تجاوز SLA" stroke="hsl(var(--destructive))" strokeWidth={2} dot={{ r: 4 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* ======= نافذة تفاصيل الأمر ======= */}
        <Dialog open={!!selectedWO} onOpenChange={() => setSelectedWO(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedWO && (() => {
              const stageIdx = WO_STAGES.indexOf(selectedWO.status)
              const safetyCompleted = selectedWO.safetyChecks.filter(c => c.checked).length
              const sla = getSLAStatus(selectedWO)
              const logs = auditLogs[selectedWO.id] || []
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="grid grid-cols-[1fr_auto] items-center gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Wrench className="h-5 w-5 text-warning" />
                        <span>{selectedWO.title}</span>
                        <Badge className={getPriorityBadge(selectedWO.priority)}>{selectedWO.priority}</Badge>
                        <Badge className={getWOStatusColor(selectedWO.status)}>{selectedWO.status}</Badge>
                        <Badge className={cn("text-[10px]", sla.color)}>{sla.label}</Badge>
                        {selectedWO.isRepeatFailure && <Badge variant="destructive">متكرر {selectedWO.repeatCount}x</Badge>}
                      </div>
                      <PrintShareButtons
                        title={`أمر عمل تصحيحي — ${selectedWO.id}`}
                        formCode={selectedWO.id}
                        getPrintContent={() => buildInfoGridHTML([
                          { label: "رقم الأمر", value: selectedWO.id },
                          { label: "العنوان", value: selectedWO.title },
                          { label: "المرفق", value: selectedWO.facility },
                          { label: "الأولوية", value: selectedWO.priority },
                          { label: "الحالة", value: selectedWO.status },
                          { label: "التصنيف", value: selectedWO.category },
                          { label: "المُسنَد إليه", value: selectedWO.assignedTo },
                          { label: "تاريخ الإنشاء", value: selectedWO.createdAt },
                          { label: "التكلفة الفعلية", value: `${selectedWO.actualCost.toLocaleString("ar-SA")} ر.س` },
                        ]) + buildWorkflowHTML(WO_STAGES.map((s, i) => ({
                          label: s,
                          status: (i < stageIdx ? "done" : i === stageIdx ? "current" : "pending") as "done" | "current" | "pending"
                        }))) + `<div class="section"><h3 class="section-title">الوصف</h3><p style="font-size:12px;line-height:2">${selectedWO.description || "—"}</p></div>` +
                        buildSignaturesHTML(["الفني المنفذ", "مشرف الصيانة", "مدير المرافق"])}
                      />
                    </DialogTitle>
                  </DialogHeader>

                  {/* شريط المراحل */}
                  <div className="flex items-center gap-1 overflow-x-auto py-2">
                    {WO_STAGES.map((stage, idx) => (
                      <div key={stage} className={cn(
                        "flex items-center gap-1 px-3 py-1.5 rounded-full text-[10px] font-medium whitespace-nowrap transition-colors",
                        idx < stageIdx ? "bg-success/15 text-success" :
                        idx === stageIdx ? "bg-primary text-primary-foreground" :
                        "bg-muted text-muted-foreground"
                      )}>
                        {idx < stageIdx ? <CheckCircle2 className="h-3 w-3" /> : idx === stageIdx ? <Clock className="h-3 w-3" /> : null}
                        {stage}
                      </div>
                    ))}
                  </div>

                  {/* SLA Progress */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>SLA الحل: {selectedWO.slaResolutionTime} ساعة</span>
                      <span className={cn(sla.breached && "text-destructive font-bold")}>{Math.round(sla.progress)}%</span>
                    </div>
                    <Progress value={sla.progress} className={cn("h-2", sla.breached && "[&>div]:bg-destructive")} />
                  </div>

                  {/* ملخص سريع */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">الرقم</p>
                      <p className="font-bold font-mono text-primary">{selectedWO.id}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">المرفق</p>
                      <p className="font-bold">{selectedWO.facility}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">التكلفة المقدرة</p>
                      <p className="font-bold">{formatCurrencySAR(selectedWO.estimatedCost)}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">التكلفة الفعلية</p>
                      <p className="font-bold">{formatCurrencySAR(selectedWO.actualCost)}</p>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground bg-muted/30 p-3 rounded-lg">{selectedWO.description}</p>

                  <Tabs value={detailTab} onValueChange={setDetailTab} dir="rtl">
                    <TabsList className="w-full justify-start gap-1 bg-muted/50 p-1 rounded-xl flex-wrap">
                      <TabsTrigger value="info" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <FileText className="h-3 w-3 ml-1" /> المعلومات
                      </TabsTrigger>
                      <TabsTrigger value="safety" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <Shield className="h-3 w-3 ml-1" /> السلامة ({safetyCompleted}/{selectedWO.safetyChecks.length})
                      </TabsTrigger>
                      <TabsTrigger value="materials" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <Package className="h-3 w-3 ml-1" /> المواد ({selectedWO.materialsUsed.length})
                      </TabsTrigger>
                      <TabsTrigger value="rca" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <AlertCircle className="h-3 w-3 ml-1" /> تحليل RCA
                      </TabsTrigger>
                      <TabsTrigger value="audit" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-xs">
                        <History className="h-3 w-3 ml-1" /> السجل ({logs.length})
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="info" className="space-y-3">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">التصنيف</p><Badge variant="outline">{selectedWO.category}</Badge></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">المُسنَد إليه</p><p className="font-medium">{selectedWO.assignedTo}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">الفريق</p><p className="font-medium">{selectedWO.team}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">الموقع</p><p className="font-medium">{selectedWO.location}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">تاريخ الإنشاء</p><p className="font-medium">{formatDateTime(selectedWO.createdAt)}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">تاريخ البدء</p><p className="font-medium">{selectedWO.startedAt ? formatDateTime(selectedWO.startedAt) : "لم يبدأ"}</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">SLA الاستجابة</p><p className="font-medium">{selectedWO.slaResponseTime} ساعة</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">SLA الحل</p><p className="font-medium">{selectedWO.slaResolutionTime} ساعة</p></div>
                        <div className="space-y-0.5"><p className="text-muted-foreground text-xs">البلاغ المرتبط</p><p className="font-mono font-medium text-primary">{selectedWO.ticketId || "—"}</p></div>
                      </div>
                      {selectedWO.beforeNotes && <p className="text-xs bg-muted/30 p-2 rounded-lg"><strong>ملاحظات قبل:</strong> {selectedWO.beforeNotes}</p>}
                      {selectedWO.afterNotes && <p className="text-xs bg-success/10 p-2 rounded-lg"><strong>ملاحظات بعد:</strong> {selectedWO.afterNotes}</p>}
                      {selectedWO.testResult && <p className="text-xs bg-info/10 p-2 rounded-lg"><strong>نتيجة الاختبار:</strong> {selectedWO.testResult}</p>}
                    </TabsContent>

                    <TabsContent value="safety" className="space-y-3">
                      <h4 className="font-bold text-sm">فحوصات السلامة</h4>
                      <div className="space-y-2 border rounded-xl p-4">
                        {selectedWO.safetyChecks.map((check, i) => (
                          <div key={i} className={cn("flex items-center gap-3 p-2.5 rounded-lg transition-colors", check.checked ? "bg-success/5" : "hover:bg-muted/50")}>
                            <Checkbox checked={check.checked} onCheckedChange={() => toggleSafetyCheck(selectedWO.id, i)} />
                            <span className={cn("text-sm", check.checked && "line-through text-muted-foreground")}>{check.item}</span>
                          </div>
                        ))}
                        {selectedWO.safetyChecks.length === 0 && <p className="text-center py-4 text-muted-foreground text-sm">لا توجد فحوصات سلامة</p>}
                      </div>
                      {selectedWO.safetyChecks.length > 0 && <Progress value={(safetyCompleted / Math.max(selectedWO.safetyChecks.length, 1)) * 100} className="h-3" />}
                    </TabsContent>

                    {/* المواد التفاعلية */}
                    <TabsContent value="materials" className="space-y-3">
                      <h4 className="font-bold text-sm">المواد المستخدمة</h4>
                      {selectedWO.materialsUsed.length > 0 && (
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-right">المادة</TableHead>
                              <TableHead className="text-right">الكمية</TableHead>
                              <TableHead className="text-right">التكلفة</TableHead>
                              <TableHead className="text-right w-10"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedWO.materialsUsed.map((m, i) => (
                              <TableRow key={i}>
                                <TableCell>{m.name}</TableCell>
                                <TableCell>{m.qty}</TableCell>
                                <TableCell>{formatCurrencySAR(m.cost)}</TableCell>
                                <TableCell>
                                  <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => removeMaterialFromWO(selectedWO.id, i)}>
                                    <X className="h-3 w-3" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow className="font-bold">
                              <TableCell colSpan={2}>الإجمالي</TableCell>
                              <TableCell colSpan={2}>{formatCurrencySAR(selectedWO.materialsUsed.reduce((s, m) => s + m.cost, 0))}</TableCell>
                            </TableRow>
                          </TableBody>
                        </Table>
                      )}
                      {/* إضافة مادة جديدة */}
                      <div className="border rounded-xl p-3 space-y-2">
                        <p className="text-xs font-bold text-muted-foreground">إضافة مادة جديدة</p>
                        <div className="grid grid-cols-3 gap-2">
                          <Input placeholder="اسم المادة" value={newMatName} onChange={e => setNewMatName(e.target.value)} className="text-sm" />
                          <Input type="number" placeholder="الكمية" value={newMatQty} onChange={e => setNewMatQty(Number(e.target.value))} min={1} className="text-sm" />
                          <Input type="number" placeholder="التكلفة" value={newMatCost} onChange={e => setNewMatCost(Number(e.target.value))} min={0} className="text-sm" />
                        </div>
                        <Button size="sm" variant="outline" onClick={() => addMaterialToWO(selectedWO.id)} disabled={!newMatName}>
                          <Plus className="h-3 w-3 ml-1" /> إضافة
                        </Button>
                      </div>
                    </TabsContent>

                    {/* RCA المتقدم */}
                    <TabsContent value="rca" className="space-y-4">
                      <h4 className="font-bold text-sm flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-warning" /> تحليل السبب الجذري (RCA)
                      </h4>

                      {/* Basic RCA */}
                      <form onSubmit={e => {
                        e.preventDefault()
                        const fd = new FormData(e.currentTarget)
                        updateRootCause(selectedWO.id, fd.get("rootCause") as string, fd.get("correctiveAction") as string)
                        setSelectedWO(prev => prev ? { ...prev, rootCause: fd.get("rootCause") as string, correctiveAction: fd.get("correctiveAction") as string } : null)
                      }} className="space-y-3 border rounded-xl p-4">
                        <p className="text-xs font-bold text-muted-foreground">التحليل الأساسي</p>
                        <div className="space-y-2">
                          <Label className="text-xs">السبب الجذري</Label>
                          <Textarea name="rootCause" defaultValue={selectedWO.rootCause || ""} placeholder="ما السبب الرئيسي للعطل؟" className="text-sm" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">الإجراء التصحيحي</Label>
                          <Textarea name="correctiveAction" defaultValue={selectedWO.correctiveAction || ""} placeholder="ما الإجراء الذي تم اتخاذه لمنع التكرار؟" className="text-sm" />
                        </div>
                        <Button type="submit" size="sm">حفظ التحليل</Button>
                      </form>

                      {/* 5 Whys */}
                      <div className="border rounded-xl p-4 space-y-3">
                        <p className="text-xs font-bold flex items-center gap-1"><Zap className="h-3 w-3 text-warning" /> منهجية 5-Whys</p>
                        {fiveWhys.map((w, i) => (
                          <div key={i} className="space-y-1">
                            <Label className="text-xs text-primary">لماذا {i + 1}: {w.question}</Label>
                            <Input value={w.answer} onChange={e => {
                              const updated = [...fiveWhys]
                              updated[i] = { ...updated[i], answer: e.target.value }
                              setFiveWhys(updated)
                            }} placeholder={`الإجابة ${i + 1}...`} className="text-sm" />
                          </div>
                        ))}
                        {fiveWhys.length < 5 && fiveWhys[fiveWhys.length - 1]?.answer && (
                          <Button variant="outline" size="sm" onClick={() => setFiveWhys(prev => [...prev, { question: `لماذا "${prev[prev.length - 1].answer}"؟`, answer: "" }])}>
                            <Plus className="h-3 w-3 ml-1" /> لماذا التالي
                          </Button>
                        )}
                      </div>

                      {/* Fishbone */}
                      <div className="border rounded-xl p-4 space-y-3">
                        <p className="text-xs font-bold flex items-center gap-1"><GitBranch className="h-3 w-3 text-primary" /> مخطط Fishbone (إيشيكاوا)</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {fishbone.map((fb) => {
                            const catInfo = FISHBONE_CATEGORIES.find(c => c.key === fb.category)
                            const Icon = catInfo?.icon || Package
                            return (
                              <div key={fb.category} className="border rounded-lg p-3 space-y-2">
                                <div className="flex items-center gap-2">
                                  <Icon className={cn("h-4 w-4", catInfo?.color)} />
                                  <span className="font-bold text-xs">{fb.category}</span>
                                </div>
                                {fb.causes.map((c, ci) => (
                                  <div key={ci} className="flex items-center gap-1 text-xs bg-muted/30 px-2 py-1 rounded">
                                    <span className="flex-1">{c}</span>
                                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => {
                                      setFishbone(prev => prev.map(f => f.category === fb.category ? { ...f, causes: f.causes.filter((_, idx) => idx !== ci) } : f))
                                    }}><X className="h-3 w-3" /></Button>
                                  </div>
                                ))}
                                <div className="flex gap-1">
                                  <Input placeholder="سبب جديد..." value={newFishboneCause[fb.category] || ""} onChange={e => setNewFishboneCause(prev => ({ ...prev, [fb.category]: e.target.value }))} className="text-xs h-7" />
                                  <Button variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => {
                                    const val = newFishboneCause[fb.category]
                                    if (!val) return
                                    setFishbone(prev => prev.map(f => f.category === fb.category ? { ...f, causes: [...f.causes, val] } : f))
                                    setNewFishboneCause(prev => ({ ...prev, [fb.category]: "" }))
                                  }}>+</Button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </TabsContent>

                    {/* سجل العمليات */}
                    <TabsContent value="audit" className="space-y-3">
                      <h4 className="font-bold text-sm flex items-center gap-2"><History className="h-4 w-4 text-muted-foreground" /> سجل العمليات</h4>
                      {logs.length > 0 ? (
                        <div className="space-y-2 border rounded-xl p-4">
                          {logs.slice().reverse().map((log, i) => (
                            <div key={i} className="flex items-start gap-3 text-xs p-2 rounded-lg bg-muted/20">
                              <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
                              <div className="flex-1">
                                <p className="font-medium">{log.action}</p>
                                {log.fromStatus && <p className="text-muted-foreground">{log.fromStatus} → {log.toStatus}</p>}
                                <p className="text-muted-foreground">{log.user} — {formatDateTime(log.timestamp)}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-center py-6 text-muted-foreground text-sm">لا توجد عمليات مسجلة بعد</p>
                      )}
                    </TabsContent>
                  </Tabs>

                  {/* أزرار الإجراءات */}
                  <div className="flex gap-2 pt-2 flex-wrap">
                    {selectedWO.status !== "مغلق" && (
                      <Button className="btn-primary flex-1" onClick={() => advanceWO(selectedWO.id)}>
                        <ChevronLeft className="h-4 w-4 ml-1" /> تقديم إلى: {WO_STAGES[stageIdx + 1] || ""}
                      </Button>
                    )}
                    {stageIdx > 0 && selectedWO.status !== "مغلق" && (
                      <Button variant="outline" onClick={() => revertWO(selectedWO.id)}>
                        <ChevronRight className="h-4 w-4 ml-1" /> إرجاع إلى: {WO_STAGES[stageIdx - 1]}
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => { setEditingWO({ ...selectedWO }); setShowEditOrder(true) }}>
                      <Edit className="h-4 w-4 ml-1" /> تعديل
                    </Button>
                    <Button variant="outline" className="text-destructive border-destructive/30" onClick={() => setDeleteTarget(selectedWO)}>
                      <Trash2 className="h-4 w-4 ml-1" /> حذف
                    </Button>
                  </div>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* ======= نموذج أمر تصحيحي جديد (متقدم) ======= */}
        <Dialog open={showNewOrder} onOpenChange={setShowNewOrder}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>إنشاء أمر تصحيحي جديد</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const newWO: WorkOrder = {
                id: `WO-${String(orders.length + 10).padStart(3, "0")}`,
                ticketId: fd.get("ticketId") as string || "",
                title: fd.get("title") as string,
                description: fd.get("description") as string,
                type: "تصحيحية",
                category: fd.get("category") as any,
                priority: fd.get("priority") as any,
                status: "مفتوح",
                facility: fd.get("facility") as string,
                location: fd.get("location") as string,
                slaLevel: fd.get("priority") === "P1" ? "طوارئ" : fd.get("priority") === "P2" ? "مستعجل" : "عادي",
                slaResponseTime: fd.get("priority") === "P1" ? 1 : fd.get("priority") === "P2" ? 4 : 24,
                slaResolutionTime: fd.get("priority") === "P1" ? 4 : fd.get("priority") === "P2" ? 24 : 72,
                assignedTo: fd.get("assignedTo") as string,
                team: fd.get("team") as string,
                createdAt: new Date().toISOString(),
                estimatedCost: parseInt(fd.get("cost") as string) || 0,
                actualCost: newOrderMaterials.reduce((s, m) => s + m.cost, 0),
                materialsUsed: [...newOrderMaterials],
                safetyChecks: newOrderSafetyChecks.map(item => ({ item, checked: false })),
                isRepeatFailure: false,
                repeatCount: 0,
                beforeNotes: fd.get("beforeNotes") as string || undefined,
              }
              setOrders(prev => [newWO, ...prev])
              addAudit(newWO.id, "إنشاء أمر عمل جديد")
              setShowNewOrder(false)
              toast.success("تم إنشاء أمر العمل التصحيحي", { description: newWO.id })
            }} className="space-y-4">
              <Tabs value={newFormTab} onValueChange={setNewFormTab} dir="rtl">
                <FormTabs
                  tabs={[
                    { id: "basic", label: "البيانات الأساسية", icon: Wrench },
                    { id: "safety", label: "السلامة", icon: Shield, badge: newOrderSafetyChecks.length },
                    { id: "materials", label: "المواد", icon: Package, badge: newOrderMaterials.length },
                    { id: "linking", label: "الربط", icon: Link2 },
                  ] as FormTabItem[]}
                  activeTab={newFormTab}
                  onTabChange={setNewFormTab}
                />

                <TabsContent value="basic" className="space-y-3 mt-3">
                  <div className="space-y-2"><Label>عنوان العطل</Label><Input name="title" required placeholder="وصف مختصر للعطل" /></div>
                  <div className="space-y-2"><Label>الوصف التفصيلي</Label><Textarea name="description" required placeholder="تفاصيل العطل..." /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>التصنيف</Label>
                      <Select name="category" defaultValue="كهرباء">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>الأولوية</Label>
                      <Select name="priority" defaultValue="P2">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="P1">P1 - طوارئ</SelectItem>
                          <SelectItem value="P2">P2 - مستعجل</SelectItem>
                          <SelectItem value="P3">P3 - عادي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
                    <div className="space-y-2"><Label>الموقع</Label><Input name="location" required placeholder="الموقع داخل المبنى" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>المُسنَد إليه</Label><Input name="assignedTo" required placeholder="اسم الفني أو المقاول" /></div>
                    <div className="space-y-2"><Label>الفريق</Label><Input name="team" required placeholder="اسم الفريق" /></div>
                  </div>
                  <div className="space-y-2"><Label>التكلفة المقدرة (ر.س)</Label><Input name="cost" type="number" defaultValue={0} min={0} /></div>
                </TabsContent>

                <TabsContent value="safety" className="space-y-3 mt-3">
                  <p className="text-xs text-muted-foreground">فحوصات السلامة التي ستُطبّق على هذا الأمر</p>
                  <div className="space-y-2 border rounded-xl p-4">
                    {newOrderSafetyChecks.map((item, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-muted/50">
                        <span className="text-sm flex-1">{item}</span>
                        <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => setNewOrderSafetyChecks(prev => prev.filter((_, idx) => idx !== i))}><X className="h-3 w-3" /></Button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input placeholder="بند سلامة جديد..." value={newSafetyItem} onChange={e => setNewSafetyItem(e.target.value)} className="text-sm" />
                    <Button variant="outline" size="sm" onClick={() => { if (newSafetyItem) { setNewOrderSafetyChecks(prev => [...prev, newSafetyItem]); setNewSafetyItem("") } }}>
                      <Plus className="h-3 w-3 ml-1" /> إضافة
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="materials" className="space-y-3 mt-3">
                  <p className="text-xs text-muted-foreground">المواد المطلوبة للإصلاح</p>
                  {newOrderMaterials.length > 0 && (
                    <div className="space-y-1">
                      {newOrderMaterials.map((m, i) => (
                        <div key={i} className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/20">
                          <span>{m.name} × {m.qty}</span>
                          <div className="flex items-center gap-2">
                            <span>{formatCurrencySAR(m.cost)}</span>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => setNewOrderMaterials(prev => prev.filter((_, idx) => idx !== i))}><X className="h-3 w-3" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2">
                    <Input placeholder="اسم المادة" id="nm-name" className="text-sm" />
                    <Input type="number" placeholder="الكمية" id="nm-qty" defaultValue={1} min={1} className="text-sm" />
                    <Input type="number" placeholder="التكلفة" id="nm-cost" defaultValue={0} min={0} className="text-sm" />
                  </div>
                  <Button variant="outline" size="sm" onClick={() => {
                    const name = (document.getElementById("nm-name") as HTMLInputElement)?.value
                    const qty = Number((document.getElementById("nm-qty") as HTMLInputElement)?.value) || 1
                    const cost = Number((document.getElementById("nm-cost") as HTMLInputElement)?.value) || 0
                    if (name) { setNewOrderMaterials(prev => [...prev, { name, qty, cost }]); (document.getElementById("nm-name") as HTMLInputElement).value = "" }
                  }}>
                    <Plus className="h-3 w-3 ml-1" /> إضافة مادة
                  </Button>
                </TabsContent>

                <TabsContent value="linking" className="space-y-3 mt-3">
                  <div className="space-y-2"><Label>رقم البلاغ المرتبط</Label><Input name="ticketId" placeholder="مثال: TK-001" /></div>
                  <div className="space-y-2"><Label>ملاحظات قبل الإصلاح</Label><Textarea name="beforeNotes" placeholder="وصف حالة الأصل قبل التدخل..." /></div>
                </TabsContent>
              </Tabs>

              <Button type="submit" className="w-full btn-primary">إنشاء أمر العمل</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* ======= نموذج التعديل ======= */}
        <Dialog open={showEditOrder} onOpenChange={setShowEditOrder}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>تعديل أمر العمل {editingWO?.id}</DialogTitle></DialogHeader>
            {editingWO && (
              <form onSubmit={e => {
                e.preventDefault()
                const fd = new FormData(e.currentTarget)
                const updated: WorkOrder = {
                  ...editingWO,
                  title: fd.get("title") as string,
                  description: fd.get("description") as string,
                  category: fd.get("category") as any,
                  priority: fd.get("priority") as any,
                  facility: fd.get("facility") as string,
                  location: fd.get("location") as string,
                  assignedTo: fd.get("assignedTo") as string,
                  team: fd.get("team") as string,
                  estimatedCost: parseInt(fd.get("cost") as string) || 0,
                  beforeNotes: fd.get("beforeNotes") as string || undefined,
                  afterNotes: fd.get("afterNotes") as string || undefined,
                  testResult: fd.get("testResult") as string || undefined,
                  ticketId: fd.get("ticketId") as string || "",
                }
                setOrders(prev => prev.map(w => w.id === updated.id ? updated : w))
                if (selectedWO?.id === updated.id) setSelectedWO(updated)
                addAudit(updated.id, "تعديل بيانات أمر العمل")
                setShowEditOrder(false)
                toast.success("تم تحديث أمر العمل")
              }} className="space-y-3">
                <div className="space-y-2"><Label>عنوان العطل</Label><Input name="title" required defaultValue={editingWO.title} /></div>
                <div className="space-y-2"><Label>الوصف التفصيلي</Label><Textarea name="description" required defaultValue={editingWO.description} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>التصنيف</Label>
                    <Select name="category" defaultValue={editingWO.category}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{categoryOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>الأولوية</Label>
                    <Select name="priority" defaultValue={editingWO.priority}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="P1">P1 - طوارئ</SelectItem>
                        <SelectItem value="P2">P2 - مستعجل</SelectItem>
                        <SelectItem value="P3">P3 - عادي</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required defaultValue={editingWO.facility} /></div>
                  <div className="space-y-2"><Label>الموقع</Label><Input name="location" required defaultValue={editingWO.location} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>المُسنَد إليه</Label><Input name="assignedTo" required defaultValue={editingWO.assignedTo} /></div>
                  <div className="space-y-2"><Label>الفريق</Label><Input name="team" required defaultValue={editingWO.team} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2"><Label>التكلفة المقدرة</Label><Input name="cost" type="number" defaultValue={editingWO.estimatedCost} min={0} /></div>
                  <div className="space-y-2"><Label>رقم البلاغ</Label><Input name="ticketId" defaultValue={editingWO.ticketId || ""} /></div>
                </div>
                <div className="space-y-2"><Label>ملاحظات قبل</Label><Textarea name="beforeNotes" defaultValue={editingWO.beforeNotes || ""} /></div>
                <div className="space-y-2"><Label>ملاحظات بعد</Label><Textarea name="afterNotes" defaultValue={editingWO.afterNotes || ""} /></div>
                <div className="space-y-2"><Label>نتيجة الاختبار</Label><Textarea name="testResult" defaultValue={editingWO.testResult || ""} /></div>
                <Button type="submit" className="w-full btn-primary">حفظ التعديلات</Button>
              </form>
            )}
          </DialogContent>
        </Dialog>

        {/* تأكيد الحذف */}
        <ConfirmDialog
          open={!!deleteTarget}
          onOpenChange={() => setDeleteTarget(null)}
          onConfirm={deleteWO}
          title="حذف أمر العمل"
          description={`هل أنت متأكد من حذف أمر العمل ${deleteTarget?.id}؟ لا يمكن التراجع عن هذا الإجراء.`}
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* حوار المرفقات */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={attachmentTarget ? `أمر تصحيحي ${attachmentTarget.id}` : ""}
          attachments={cmAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setCmAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />

        <PageAIAnalysisPanel title="تحليلات الصيانة التصحيحية" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
