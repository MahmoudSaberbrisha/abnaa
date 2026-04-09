import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Progress } from "@/components/ui/progress"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { ContractFormDialog } from "@/components/procurement/ContractFormDialog"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { type AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { buildContractPrintHTML } from "@/utils/procurementPrintTemplates"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { motion } from "framer-motion"
import { toast } from "@/components/ui/sonner"
import {
  Search, FileCheck, Star, Phone, Plus, Edit, Download, Printer,
  CalendarIcon, AlertTriangle, RefreshCw, DollarSign, Shield, Clock,
  Mail, FileText, CheckCircle2, XCircle, CircleDot, TrendingUp, Banknote,
  ArrowLeftRight, History, ShoppingBag
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import {
  getContractStatusColor, formatCurrency, formatDate,
  type VendorContract, type ContractStatus, type PaymentMilestone, type PenaltyClause
} from "@/utils/procurementHelpers"
import { useContracts, usePurchaseOrders } from "@/hooks/useProcurementData"

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

const aiActions: AIQuickAction[] = [
  { id: "performance", label: "أداء الموردين", icon: Star, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل أداء الموردين بناءً على تقييماتهم وقيم عقودهم" },
  { id: "risk", label: "مخاطر العقود", icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حدد العقود عالية المخاطر والقريبة من الانتهاء وقدم توصيات" },
  { id: "renewal", label: "توصيات التجديد", icon: RefreshCw, color: "text-primary", bgColor: "bg-primary/10", prompt: "قدم توصيات لتجديد العقود بناءً على الأداء والقيمة" },
]

const getPaymentStatusColor = (s: string) => {
  switch (s) {
    case "مدفوع": return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
    case "مستحق": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
    case "متأخر": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
    default: return "bg-muted text-muted-foreground"
  }
}

export default function Contracts() {
  const { data: dbContracts = [] } = useContracts()
  const { data: dbPOs = [] } = usePurchaseOrders()

  const initialContracts = useMemo(() => dbContracts.map((c: any) => ({
    id: c.contract_number || c.id, vendor: c.vendor || "", type: c.type || "أخرى",
    startDate: c.start_date || "", endDate: c.end_date || "", value: c.value || 0,
    status: c.status || "نشط", rating: c.rating || 0, contactPerson: c.contact_person || "",
    phone: c.phone || "", email: c.email || "", scope: c.scope || "",
    paymentSchedule: (c.payment_schedule as any[]) || [], penalties: (c.penalties as any[]) || [],
    guaranteeAmount: c.guarantee_amount || 0, guaranteeType: c.guarantee_type || "بدون ضمان",
    guaranteeExpiry: c.guarantee_expiry || "", linkedPOs: (c.linked_pos as any[]) || [],
    renewalHistory: (c.renewal_history as any[]) || [], autoRenew: c.auto_renew || false,
    paymentTerms: c.payment_terms || "", terminationClause: c.termination_clause || "",
  } as VendorContract)), [dbContracts])

  const mockPurchaseOrders = useMemo(() => dbPOs.map((o: any) => ({
    id: o.po_number || o.id, vendor: o.vendor || "", totalAmount: o.total_amount || 0,
    status: o.status || "مسودة", requisitionId: o.pr_id || "", expectedDelivery: o.expected_delivery || "",
    paymentTerms: o.payment_terms || "", otdStatus: o.otd_status || undefined,
  })), [dbPOs])

  const [contracts, setContracts] = useState<VendorContract[]>([])
  useMemo(() => { if (initialContracts.length > 0) setContracts(initialContracts) }, [initialContracts])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()
  const [selectedContract, setSelectedContract] = useState<VendorContract | null>(null)
  const [detailTab, setDetailTab] = useState("info")
  const [showForm, setShowForm] = useState(false)
  const [editContract, setEditContract] = useState<VendorContract | null>(null)
  const [deleteContract, setDeleteContract] = useState<VendorContract | null>(null)
  const [page, setPage] = useState(1)
  const perPage = 10
  const [attachDialog, setAttachDialog] = useState<VendorContract | null>(null)
  const [attachmentsMap, setAttachmentsMap] = useState<Record<string, AttachmentInfo[]>>({})

  const filtered = useMemo(() => contracts.filter(c => {
    const matchSearch = c.vendor.includes(search) || c.id.includes(search) || c.type.includes(search)
    const matchStatus = filterStatus === "all" || c.status === filterStatus
    const matchType = filterType === "all" || c.type === filterType
    const matchFrom = !dateFrom || new Date(c.startDate) >= dateFrom
    const matchTo = !dateTo || new Date(c.endDate) <= dateTo
    return matchSearch && matchStatus && matchType && matchFrom && matchTo
  }), [contracts, search, filterStatus, filterType, dateFrom, dateTo])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  const types = [...new Set(contracts.map(c => c.type))]

  // --- Stats ---
  const stats = useMemo(() => {
    const active = contracts.filter(c => c.status === "نشط")
    const totalValue = contracts.reduce((s, c) => s + c.value, 0)
    const avgRating = contracts.length > 0 ? (contracts.reduce((s, c) => s + c.rating, 0) / contracts.length).toFixed(1) : "0"
    const expiringCount = contracts.filter(c => {
      const days = Math.round((new Date(c.endDate).getTime() - Date.now()) / 86400000)
      return days > 0 && days <= 90 && c.status === "نشط"
    }).length
    const totalPaid = contracts.reduce((s, c) => s + c.paymentSchedule.filter(p => p.status === "مدفوع").reduce((ps, p) => ps + p.amount, 0), 0)
    const totalOverdue = contracts.reduce((s, c) => s + c.paymentSchedule.filter(p => p.status === "متأخر").reduce((ps, p) => ps + p.amount, 0), 0)
    const totalGuarantees = contracts.reduce((s, c) => s + c.guaranteeAmount, 0)
    const appliedPenalties = contracts.reduce((s, c) => s + c.penalties.filter(p => p.applied).reduce((ps, p) => ps + (p.appliedAmount || 0), 0), 0)
    return { total: contracts.length, active: active.length, expiring: expiringCount, totalValue, avgRating, totalPaid, totalOverdue, totalGuarantees, appliedPenalties }
  }, [contracts])

  const handleSubmit = (data: any) => {
    if (editContract) {
      setContracts(prev => prev.map(c => c.id === editContract.id ? { ...c, ...data } : c))
      setEditContract(null)
    } else {
      const newId = `CON-${String(contracts.length + 1).padStart(3, "0")}`
      setContracts(prev => [{
        id: newId, ...data,
        linkedPOs: [],
        renewalHistory: [],
        paymentSchedule: data.paymentSchedule || [],
        penalties: data.penalties || [],
        guaranteeAmount: data.guaranteeAmount || 0,
        guaranteeType: data.guaranteeType || "بدون ضمان",
      }, ...prev])
    }
    setShowForm(false)
  }

  const handleDelete = () => {
    if (!deleteContract) return
    setContracts(prev => prev.filter(c => c.id !== deleteContract.id))
    setDeleteContract(null)
    toast.success("تم حذف العقد بنجاح")
  }

  const handleRenew = (c: VendorContract) => {
    const oldEnd = c.endDate
    const end = new Date(c.endDate)
    const newEnd = new Date(end.setFullYear(end.getFullYear() + 1)).toISOString().split("T")[0]
    const renewalRecord = {
      id: `RN-${Date.now()}`,
      renewalDate: new Date().toISOString().split("T")[0],
      previousEndDate: oldEnd,
      newEndDate: newEnd,
      previousValue: c.value,
      newValue: c.value,
      approvedBy: "المدير العام",
    }
    setContracts(prev => prev.map(x => x.id === c.id ? {
      ...x, endDate: newEnd, status: "نشط" as const,
      renewalHistory: [...x.renewalHistory, renewalRecord]
    } : x))
    toast.success(`تم تجديد العقد ${c.id} حتى ${newEnd}`)
    if (selectedContract?.id === c.id) {
      setSelectedContract(prev => prev ? {
        ...prev, endDate: newEnd, status: "نشط" as const,
        renewalHistory: [...prev.renewalHistory, renewalRecord]
      } : null)
    }
  }

  const handleCancelContract = (c: VendorContract) => {
    setContracts(prev => prev.map(x => x.id === c.id ? { ...x, status: "ملغي" as const } : x))
    toast.success(`تم إلغاء العقد ${c.id}`)
    if (selectedContract?.id === c.id) setSelectedContract(prev => prev ? { ...prev, status: "ملغي" as const } : null)
  }

  const handleSuspendContract = (c: VendorContract) => {
    setContracts(prev => prev.map(x => x.id === c.id ? { ...x, status: "قيد التجديد" as const } : x))
    toast.success(`تم تعليق العقد ${c.id} - قيد التجديد`)
    if (selectedContract?.id === c.id) setSelectedContract(prev => prev ? { ...prev, status: "قيد التجديد" as const } : null)
  }

  const handlePayMilestone = (contractId: string, milestoneId: string) => {
    const now = new Date().toISOString().split("T")[0]
    setContracts(prev => prev.map(c => c.id === contractId ? {
      ...c, paymentSchedule: c.paymentSchedule.map(m => m.id === milestoneId ? { ...m, status: "مدفوع" as const, paidDate: now } : m)
    } : c))
    if (selectedContract?.id === contractId) {
      setSelectedContract(prev => prev ? {
        ...prev, paymentSchedule: prev.paymentSchedule.map(m => m.id === milestoneId ? { ...m, status: "مدفوع" as const, paidDate: now } : m)
      } : null)
    }
    toast.success("تم تسجيل الدفعة بنجاح")
  }

  const handleApplyPenalty = (contractId: string, penaltyId: string) => {
    setContracts(prev => prev.map(c => c.id === contractId ? {
      ...c, penalties: c.penalties.map(p => p.id === penaltyId ? { ...p, applied: true, appliedAmount: p.penaltyType === "نسبة" ? Math.round(c.value * p.value / 100) : p.value } : p)
    } : c))
    if (selectedContract?.id === contractId) {
      setSelectedContract(prev => prev ? {
        ...prev, penalties: prev.penalties.map(p => p.id === penaltyId ? { ...p, applied: true, appliedAmount: p.penaltyType === "نسبة" ? Math.round(prev.value * p.value / 100) : p.value } : p)
      } : null)
    }
    toast.success("تم تطبيق الغرامة")
  }

  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const headers = "رقم العقد,المورد,النوع,البداية,النهاية,القيمة,الضمان,التقييم,الحالة\n"
    const rows = filtered.map(c => `${c.id},${c.vendor},${c.type},${c.startDate},${c.endDate},${c.value},${c.guaranteeAmount},${c.rating},${c.status}`).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "contracts.csv"; a.click()
    toast.success("تم تصدير البيانات")
  }

  const handlePrintList = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>عقود الموردين</title><style>body{font-family:'Segoe UI',Arial;padding:30px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #e5e7eb;padding:8px;text-align:right;font-size:12px}th{background:#f8fafc;font-weight:600}.stats{display:flex;gap:20px;margin-bottom:20px}.stat{background:#f1f5f9;padding:10px 16px;border-radius:8px}.stat-val{font-size:18px;font-weight:700;color:#2563eb}</style></head><body>
      <h1 style="color:#2563eb;margin-bottom:4px">عقود الموردين</h1>
      <p style="color:#6b7280;font-size:12px">تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}</p>
      <div class="stats">
        <div class="stat"><div class="stat-val">${stats.total}</div><div>إجمالي العقود</div></div>
        <div class="stat"><div class="stat-val">${stats.active}</div><div>عقود نشطة</div></div>
        <div class="stat"><div class="stat-val">${formatCurrency(stats.totalValue)}</div><div>إجمالي القيمة</div></div>
      </div>
      <table><tr><th>الرقم</th><th>المورد</th><th>النوع</th><th>البداية</th><th>النهاية</th><th>القيمة</th><th>الضمان</th><th>التقييم</th><th>الحالة</th></tr>
      ${filtered.map(c => `<tr><td>${c.id}</td><td>${c.vendor}</td><td>${c.type}</td><td>${c.startDate}</td><td>${c.endDate}</td><td>${formatCurrency(c.value)}</td><td>${formatCurrency(c.guaranteeAmount)}</td><td>${c.rating}/5</td><td>${c.status}</td></tr>`).join("")}
      </table></body></html>`)
    w.document.close(); w.print()
  }

  const openEdit = (c: VendorContract) => { setEditContract(c); setShowForm(true) }
  const openDetail = (c: VendorContract) => { setSelectedContract(c); setDetailTab("info") }

  const buildContext = useCallback((actionId: string) => {
    return `إجمالي العقود: ${stats.total}\nالنشطة: ${stats.active}\nقريبة الانتهاء: ${stats.expiring}\nإجمالي القيمة: ${formatCurrency(stats.totalValue)}\nمتوسط التقييم: ${stats.avgRating}\nغرامات مطبقة: ${formatCurrency(stats.appliedPenalties)}\nالعقود:\n${contracts.map(c => `${c.id} - ${c.vendor} - ${c.type} - تقييم ${c.rating}/5 - ${c.status} - تنتهي ${c.endDate} - ضمان ${formatCurrency(c.guaranteeAmount)}`).join("\n")}`
  }, [contracts, stats])

  const getContractPrintContent = useCallback((c: VendorContract) => {
    return () => {
      const fullHTML = buildContractPrintHTML(c)
      const match = fullHTML.match(/<div class="print-page">([\s\S]*?)<div class="footer">/)
      return match ? match[1] : ""
    }
  }, [])

  const getDaysLeft = (endDate: string) => Math.round((new Date(endDate).getTime() - Date.now()) / 86400000)

  const getLinkedPOs = (c: VendorContract) => mockPurchaseOrders.filter(po => c.linkedPOs.includes(po.id) || po.vendor === c.vendor)

  const paidPct = (c: VendorContract) => {
    if (c.paymentSchedule.length === 0) return 0
    const paid = c.paymentSchedule.filter(m => m.status === "مدفوع").length
    return Math.round((paid / c.paymentSchedule.length) * 100)
  }

  return (
    <Layout title="عقود الموردين" subtitle="إدارة ومتابعة عقود الموردين مع التنبيهات والتجديد">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>
        {/* KPI Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي العقود" value={stats.total} icon={FileCheck} variant="blue" />
          <StatCard title="عقود نشطة" value={stats.active} icon={CheckCircle2} variant="green" />
          <StatCard title="قريبة الانتهاء" value={stats.expiring} icon={AlertTriangle} variant="yellow" />
          <StatCard title="إجمالي القيمة" value={formatCurrency(stats.totalValue)} icon={DollarSign} variant="peach" />
          <StatCard title="متوسط التقييم" value={`${stats.avgRating}/5`} icon={Star} variant="blue" />
          <StatCard title="غرامات مطبقة" value={formatCurrency(stats.appliedPenalties)} icon={Shield} variant="yellow" />
        </motion.div>

        {/* Alert: Expiring + Overdue Payments */}
        {(stats.expiring > 0 || stats.totalOverdue > 0) && (
          <motion.div variants={itemVariants}>
            <Card className="border-warning/30 bg-warning/5">
              <CardContent className="p-4 space-y-2">
                {stats.expiring > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <AlertTriangle className="h-4 w-4 text-warning" />
                    <span className="font-semibold text-warning">{stats.expiring} عقود تنتهي خلال 90 يوماً</span>
                    <span className="text-muted-foreground">— يُنصح بمراجعة شروط التجديد</span>
                  </div>
                )}
                {stats.totalOverdue > 0 && (
                  <div className="flex items-center gap-2 text-sm">
                    <XCircle className="h-4 w-4 text-destructive" />
                    <span className="font-semibold text-destructive">دفعات متأخرة بقيمة {formatCurrency(stats.totalOverdue)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Filters */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالمورد أو الرقم..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9" />
          </div>
          <Select value={filterStatus} onValueChange={v => { setFilterStatus(v); setPage(1) }}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="نشط">نشط</SelectItem>
              <SelectItem value="منتهي">منتهي</SelectItem>
              <SelectItem value="قيد التجديد">قيد التجديد</SelectItem>
              <SelectItem value="ملغي">ملغي</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={v => { setFilterType(v); setPage(1) }}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="النوع" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الأنواع</SelectItem>
              {types.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(!dateFrom && "text-muted-foreground")}><CalendarIcon className="h-4 w-4 ml-1" />{dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من"}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" /></PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(!dateTo && "text-muted-foreground")}><CalendarIcon className="h-4 w-4 ml-1" />{dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى"}</Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" /></PopoverContent>
          </Popover>
          <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
          <Button variant="outline" size="sm" onClick={handlePrintList}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
          <Button onClick={() => { setEditContract(null); setShowForm(true) }}><Plus className="h-4 w-4 ml-1" />عقد جديد</Button>
        </motion.div>

        {/* Table */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="pt-6">
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="text-right">رقم العقد</TableHead>
                  <TableHead className="text-right">المورد</TableHead>
                  <TableHead className="text-right">النوع</TableHead>
                  <TableHead className="text-right">المدة</TableHead>
                  <TableHead className="text-right">القيمة</TableHead>
                  <TableHead className="text-right">الضمان</TableHead>
                  <TableHead className="text-right">الدفعات</TableHead>
                  <TableHead className="text-right">التقييم</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right w-10">إجراءات</TableHead>
                </TableRow></TableHeader>
                <TableBody>
                  {paginated.map(c => {
                    const daysLeft = getDaysLeft(c.endDate)
                    const paid = paidPct(c)
                    return (
                      <TableRow key={c.id} className="cursor-pointer" onClick={() => openDetail(c)}>
                        <TableCell className="font-mono text-primary font-medium">{c.id}</TableCell>
                        <TableCell className="font-medium">{c.vendor}</TableCell>
                        <TableCell className="text-xs">{c.type}</TableCell>
                        <TableCell className="text-xs">
                          <div>{formatDate(c.startDate)} — {formatDate(c.endDate)}</div>
                          {c.status === "نشط" && daysLeft > 0 && daysLeft <= 90 && <Badge className="mt-1 bg-warning/15 text-warning text-[10px]">{daysLeft} يوم</Badge>}
                          {c.status === "نشط" && daysLeft <= 0 && <Badge className="mt-1 bg-destructive/15 text-destructive text-[10px]">منتهي</Badge>}
                        </TableCell>
                        <TableCell className="font-bold text-sm">{formatCurrency(c.value)}</TableCell>
                        <TableCell className="text-xs">{formatCurrency(c.guaranteeAmount)}</TableCell>
                        <TableCell>
                          {c.paymentSchedule.length > 0 ? (
                            <div className="flex items-center gap-2">
                              <Progress value={paid} className="h-2 w-16" />
                              <span className="text-xs text-muted-foreground">{paid}%</span>
                            </div>
                          ) : <span className="text-xs text-muted-foreground">—</span>}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1"><Star className="h-4 w-4 text-warning fill-warning" /><span className="text-sm font-medium">{c.rating}</span></div>
                        </TableCell>
                        <TableCell><Badge className={getContractStatusColor(c.status)}>{c.status}</Badge></TableCell>
                        <TableCell onClick={e => e.stopPropagation()}>
                          <RowActionsMenu
                            onView={() => openDetail(c)}
                            onEdit={() => openEdit(c)}
                            onDelete={() => setDeleteContract(c)}
                            onAttachments={() => setAttachDialog(c)}
                            printConfig={{
                              title: `عقد - ${c.vendor}`,
                              formCode: c.id,
                              getContentHTML: getContractPrintContent(c),
                            }}
                            extraActions={[
                              ...(c.status === "نشط" ? [
                                { label: "تجديد العقد", icon: <RefreshCw className="h-4 w-4" />, onClick: () => handleRenew(c) },
                                { label: "تعليق العقد", icon: <Clock className="h-4 w-4" />, onClick: () => handleSuspendContract(c) },
                                { label: "إلغاء العقد", icon: <XCircle className="h-4 w-4" />, onClick: () => handleCancelContract(c), destructive: true },
                              ] : []),
                              ...(c.status === "قيد التجديد" ? [
                                { label: "تجديد العقد", icon: <RefreshCw className="h-4 w-4" />, onClick: () => handleRenew(c) },
                              ] : []),
                              ...(c.status === "منتهي" ? [
                                { label: "إعادة تفعيل", icon: <CheckCircle2 className="h-4 w-4" />, onClick: () => handleRenew(c) },
                              ] : []),
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {paginated.length === 0 && <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد عقود مطابقة</TableCell></TableRow>}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">صفحة {page} من {totalPages} ({filtered.length} سجل)</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
                    <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>التالي</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* ========== Detail Dialog ========== */}
        <Dialog open={!!selectedContract} onOpenChange={() => setSelectedContract(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            {selectedContract && (() => {
              const c = selectedContract
              const daysLeft = getDaysLeft(c.endDate)
              const linkedPOs = getLinkedPOs(c)
              const totalPaid = c.paymentSchedule.filter(m => m.status === "مدفوع").reduce((s, m) => s + m.amount, 0)
              const totalAppliedPenalties = c.penalties.filter(p => p.applied).reduce((s, p) => s + (p.appliedAmount || 0), 0)

              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 flex-wrap">
                      <span className="font-mono text-primary">{c.id}</span>
                      <Badge className={getContractStatusColor(c.status)}>{c.status}</Badge>
                      {c.autoRenew && <Badge variant="outline" className="text-xs"><RefreshCw className="h-3 w-3 ml-1" />تجديد تلقائي</Badge>}
                      {c.status === "نشط" && daysLeft > 0 && daysLeft <= 90 && <Badge className="bg-warning/15 text-warning">{daysLeft} يوم متبقي</Badge>}
                    </DialogTitle>
                  </DialogHeader>

                  <Tabs value={detailTab} onValueChange={setDetailTab}>
                    <FormTabs
                      tabs={[
                        { id: "info", label: "بيانات العقد", icon: FileText },
                        { id: "payments", label: "جدول الدفع", icon: DollarSign },
                        { id: "penalties", label: "الغرامات", icon: AlertTriangle },
                        { id: "pos", label: "أوامر الشراء", icon: ShoppingBag },
                        { id: "history", label: "سجل التجديد", icon: RefreshCw },
                      ]}
                      activeTab={detailTab}
                      onTabChange={setDetailTab}
                    />

                    {/* Info Tab */}
                    <TabsContent value="info" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">المورد</span><p className="font-bold text-lg">{c.vendor}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">نوع العقد</span><p className="font-medium">{c.type}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">تاريخ البداية</span><p>{formatDate(c.startDate)}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">تاريخ النهاية</span><p>{formatDate(c.endDate)}</p></div>
                        <div className="space-y-1"><span className="text-muted-foreground text-xs">القيمة الإجمالية</span><p className="font-bold text-primary text-lg">{formatCurrency(c.value)}</p></div>
                        <div className="space-y-1 flex items-center gap-2"><Star className="h-5 w-5 text-warning fill-warning" /><span className="font-bold text-lg">{c.rating}/5</span></div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 text-sm border-t pt-3">
                        <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{c.contactPerson} — {c.phone}</div>
                        {c.email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{c.email}</div>}
                      </div>

                      <div className="border-t pt-3">
                        <span className="text-muted-foreground text-xs">نطاق العمل</span>
                        <p className="mt-1 text-sm leading-relaxed">{c.scope}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-3 border-t pt-3">
                        <Card className="p-3 text-center">
                          <Shield className="h-5 w-5 mx-auto text-primary mb-1" />
                          <p className="text-xs text-muted-foreground">الضمان</p>
                          <p className="font-bold text-sm">{formatCurrency(c.guaranteeAmount)}</p>
                          <p className="text-[10px] text-muted-foreground">{c.guaranteeType}</p>
                        </Card>
                        <Card className="p-3 text-center">
                          <Banknote className="h-5 w-5 mx-auto text-emerald-600 mb-1" />
                          <p className="text-xs text-muted-foreground">المدفوع</p>
                          <p className="font-bold text-sm text-emerald-600">{formatCurrency(totalPaid)}</p>
                          <Progress value={c.value > 0 ? (totalPaid / c.value) * 100 : 0} className="h-1.5 mt-1" />
                        </Card>
                        <Card className="p-3 text-center">
                          <AlertTriangle className="h-5 w-5 mx-auto text-destructive mb-1" />
                          <p className="text-xs text-muted-foreground">غرامات مطبقة</p>
                          <p className="font-bold text-sm text-destructive">{formatCurrency(totalAppliedPenalties)}</p>
                        </Card>
                      </div>

                      {c.terminationClause && (
                        <div className="border-t pt-3">
                          <span className="text-muted-foreground text-xs">شرط الإنهاء</span>
                          <p className="mt-1 text-sm">{c.terminationClause}</p>
                        </div>
                      )}
                    </TabsContent>

                    {/* Payments Tab */}
                    <TabsContent value="payments" className="space-y-4 mt-4">
                      {c.paymentSchedule.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">لا يوجد جدول دفعات محدد لهذا العقد</p>
                      ) : (
                        <>
                          <div className="flex items-center justify-between text-sm mb-2">
                            <span>إجمالي المدفوع: <strong className="text-emerald-600">{formatCurrency(totalPaid)}</strong> من {formatCurrency(c.value)}</span>
                            <span>نسبة الإنجاز: <strong>{Math.round((totalPaid / c.value) * 100)}%</strong></span>
                          </div>
                          <Progress value={(totalPaid / c.value) * 100} className="h-2 mb-4" />
                          <Table>
                            <TableHeader><TableRow>
                              <TableHead className="text-right">#</TableHead>
                              <TableHead className="text-right">الوصف</TableHead>
                              <TableHead className="text-right">النسبة</TableHead>
                              <TableHead className="text-right">المبلغ</TableHead>
                              <TableHead className="text-right">تاريخ الاستحقاق</TableHead>
                              <TableHead className="text-right">الحالة</TableHead>
                              <TableHead className="text-right">إجراء</TableHead>
                            </TableRow></TableHeader>
                            <TableBody>
                              {c.paymentSchedule.map((m, i) => (
                                <TableRow key={m.id}>
                                  <TableCell className="text-xs">{i + 1}</TableCell>
                                  <TableCell className="text-sm font-medium">{m.description}</TableCell>
                                  <TableCell className="text-sm">{m.percentage}%</TableCell>
                                  <TableCell className="font-bold text-sm">{formatCurrency(m.amount)}</TableCell>
                                  <TableCell className="text-xs">{m.dueDate}{m.paidDate && <span className="block text-muted-foreground">دفع: {m.paidDate}</span>}</TableCell>
                                  <TableCell><Badge className={getPaymentStatusColor(m.status)}>{m.status}</Badge></TableCell>
                                  <TableCell>
                                    {(m.status === "مستحق" || m.status === "متأخر") && (
                                      <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handlePayMilestone(c.id, m.id)}>
                                        <CheckCircle2 className="h-3 w-3 ml-1" />تسجيل دفع
                                      </Button>
                                    )}
                                    {m.status === "مدفوع" && m.invoiceNumber && (
                                      <span className="text-xs text-muted-foreground">{m.invoiceNumber}</span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </>
                      )}
                    </TabsContent>

                    {/* Penalties Tab */}
                    <TabsContent value="penalties" className="space-y-4 mt-4">
                      {c.penalties.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">لا توجد بنود غرامات في هذا العقد</p>
                      ) : (
                        <div className="space-y-3">
                          {c.penalties.map((p, i) => (
                            <Card key={p.id} className={cn("p-4", p.applied && "border-destructive/30 bg-destructive/5")}>
                              <div className="flex items-start justify-between">
                                <div className="space-y-1 flex-1">
                                  <div className="flex items-center gap-2">
                                    <Badge variant="outline" className="text-xs">بند {i + 1}</Badge>
                                    {p.applied && <Badge className="bg-destructive/15 text-destructive text-xs">مطبّقة</Badge>}
                                  </div>
                                  <p className="font-medium text-sm mt-1">{p.condition}</p>
                                  <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1">
                                    <span>النوع: {p.penaltyType === "نسبة" ? `${p.value}%` : formatCurrency(p.value)}</span>
                                    {p.maxCap && <span>الحد الأقصى: {p.maxCap}%</span>}
                                    {p.appliedAmount && <span className="text-destructive font-bold">المبلغ المطبق: {formatCurrency(p.appliedAmount)}</span>}
                                  </div>
                                  {p.notes && <p className="text-xs text-muted-foreground mt-1">{p.notes}</p>}
                                </div>
                                {!p.applied && c.status === "نشط" && (
                                  <Button size="sm" variant="destructive" className="h-7 text-xs" onClick={() => handleApplyPenalty(c.id, p.id)}>
                                    تطبيق الغرامة
                                  </Button>
                                )}
                              </div>
                            </Card>
                          ))}
                          {totalAppliedPenalties > 0 && (
                            <div className="text-sm font-bold text-destructive text-left pt-2 border-t">
                              إجمالي الغرامات المطبقة: {formatCurrency(totalAppliedPenalties)}
                            </div>
                          )}
                        </div>
                      )}
                    </TabsContent>

                    {/* Linked POs Tab */}
                    <TabsContent value="pos" className="space-y-4 mt-4">
                      {linkedPOs.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">لا توجد أوامر شراء مرتبطة بهذا العقد</p>
                      ) : (
                        <div className="space-y-3">
                          {linkedPOs.map(po => (
                            <Card key={po.id} className="p-4">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-primary" />
                                  <span className="font-mono font-bold text-primary">{po.id}</span>
                                  <Badge variant="outline" className="text-xs">{po.status}</Badge>
                                </div>
                                <span className="font-bold text-sm">{formatCurrency(po.totalAmount)}</span>
                              </div>
                              <div className="grid grid-cols-3 gap-3 text-xs text-muted-foreground">
                                <div>طلب: {po.requisitionId}</div>
                                <div>التوريد: {formatDate(po.expectedDelivery)}</div>
                                <div>الدفع: {po.paymentTerms}</div>
                              </div>
                              {po.otdStatus && (
                                <Badge className={cn("mt-2 text-[10px]",
                                  po.otdStatus === "مبكر" ? "bg-emerald-100 text-emerald-700" :
                                  po.otdStatus === "في الموعد" ? "bg-blue-100 text-blue-700" :
                                  "bg-red-100 text-red-700"
                                )}>{po.otdStatus}</Badge>
                              )}
                            </Card>
                          ))}
                        </div>
                      )}
                    </TabsContent>

                    {/* Renewal History Tab */}
                    <TabsContent value="history" className="space-y-4 mt-4">
                      {c.renewalHistory.length === 0 ? (
                        <p className="text-center text-muted-foreground py-8">لا يوجد سجل تجديد لهذا العقد</p>
                      ) : (
                        <div className="space-y-3">
                          {c.renewalHistory.map((r, i) => (
                            <Card key={r.id} className="p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <History className="h-4 w-4 text-primary" />
                                <span className="font-bold text-sm">تجديد #{i + 1}</span>
                                <span className="text-xs text-muted-foreground">— {r.renewalDate}</span>
                              </div>
                              <div className="grid grid-cols-2 gap-3 text-xs">
                                <div>
                                  <span className="text-muted-foreground">النهاية السابقة:</span> {r.previousEndDate}
                                  <ArrowLeftRight className="inline h-3 w-3 mx-1 text-muted-foreground" />
                                  <span className="font-bold">{r.newEndDate}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">القيمة:</span> {formatCurrency(r.previousValue)}
                                  {r.newValue !== r.previousValue && (
                                    <><ArrowLeftRight className="inline h-3 w-3 mx-1 text-muted-foreground" /><span className="font-bold">{formatCurrency(r.newValue)}</span>
                                      <Badge className={cn("mr-1 text-[10px]", r.newValue > r.previousValue ? "bg-warning/15 text-warning" : "bg-emerald-100 text-emerald-700")}>
                                        {r.newValue > r.previousValue ? "+" : ""}{Math.round(((r.newValue - r.previousValue) / r.previousValue) * 100)}%
                                      </Badge>
                                    </>
                                  )}
                                </div>
                                <div><span className="text-muted-foreground">المعتمد:</span> {r.approvedBy}</div>
                                {r.notes && <div><span className="text-muted-foreground">ملاحظات:</span> {r.notes}</div>}
                              </div>
                            </Card>
                          ))}
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>

                  <DialogFooter className="gap-2 mt-4">
                    <Button variant="outline" onClick={() => { setSelectedContract(null); openEdit(c) }}><Edit className="h-4 w-4 ml-1" />تعديل</Button>
                    {c.status === "نشط" && <Button onClick={() => handleRenew(c)}><RefreshCw className="h-4 w-4 ml-1" />تجديد العقد</Button>}
                    {c.status === "قيد التجديد" && <Button onClick={() => handleRenew(c)}><RefreshCw className="h-4 w-4 ml-1" />تجديد العقد</Button>}
                  </DialogFooter>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        <ContractFormDialog
          open={showForm}
          onOpenChange={v => { if (!v) { setShowForm(false); setEditContract(null) } }}
          onSubmit={handleSubmit}
          editContract={editContract}
        />

        <ConfirmDialog open={!!deleteContract} onOpenChange={() => setDeleteContract(null)} title="حذف العقد" description={`هل أنت متأكد من حذف العقد ${deleteContract?.id}؟`} onConfirm={handleDelete} variant="danger" />

        {attachDialog && (
          <AttachmentDialog
            open={!!attachDialog}
            onOpenChange={() => setAttachDialog(null)}
            recordId={attachDialog.id}
            recordLabel={`${attachDialog.id} - ${attachDialog.vendor}`}
            attachments={attachmentsMap[attachDialog.id] || []}
            onAttachmentsChange={(atts) => setAttachmentsMap(prev => ({ ...prev, [attachDialog!.id]: atts }))}
          />
        )}

        <PageAIAnalysisPanel title="تحليلات العقود الذكية" actions={aiActions} buildContext={buildContext} />
      </motion.div>
    </Layout>
  )
}
