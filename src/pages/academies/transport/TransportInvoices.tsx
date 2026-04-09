import { useState, useMemo } from "react"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { format } from "date-fns"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { useAcademyRoutes } from "@/hooks/useAcademyRoutes"
import { useAcademyTransportInvoices } from "@/hooks/useAcademyTrips"
import { statusColor, type TransportInvoice } from "@/utils/academyHelpers"
import {
  Plus, Receipt, Send, DollarSign, FileText, CheckCircle2, Clock, Search,
  Sparkles, RotateCcw, Ban, ThumbsUp, AlertTriangle, TrendingUp, FileCheck,
  Calculator, Banknote, CalendarDays, Calendar as CalendarIcon
} from "lucide-react"

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

const invoiceWorkflow = [
  { key: "prepare", label: "إعداد", desc: "إعداد الفاتورة", responsible: "مسؤول التشغيل" },
  { key: "review", label: "مراجعة", desc: "مراجعة البيانات", responsible: "مشرف الوحدة" },
  { key: "approve", label: "اعتماد", desc: "اعتماد المطالبة", responsible: "مدير القسم" },
  { key: "submit", label: "رفع للمالية", desc: "رفع المطالبة", responsible: "المالية" },
  { key: "pay", label: "السداد", desc: "تنفيذ الصرف", responsible: "المالية" },
  { key: "close", label: "إقفال", desc: "أرشفة", responsible: "المحاسبة" },
]

// Extended invoice type with workflow
type InvoiceRecord = TransportInvoice & {
  workflowStep: number // 0-5
  reviewedBy: string
  approvedBy: string
  rejectionReason: string
  academy: string
  invoiceDate: string
}

const initInvoices = (dbInvoices: any[]): InvoiceRecord[] => {
  if (dbInvoices.length === 0) return []
  return dbInvoices.map((inv: any, idx: number) => ({
    id: inv.id, invoiceNumber: inv.invoice_number, companyName: inv.company_name,
    period: inv.period_from && inv.period_to ? `${inv.period_from} - ${inv.period_to}` : "",
    totalTrips: inv.total_trips, totalStudents: inv.total_students,
    unitPrice: Number(inv.unit_price), totalAmount: Number(inv.total_amount),
    vatAmount: Number(inv.vat_amount), grandTotal: Number(inv.grand_total),
    status: inv.status, submissionDate: inv.submission_date || "", approvalDate: inv.approval_date || "",
    paymentDate: inv.payment_date || "", routes: inv.routes || [], notes: inv.notes || "",
    claimStatus: inv.claim_status || "معلق",
    workflowStep: inv.status === "مدفوعة" ? 5 : inv.status === "مرفوعة للمالية" ? 3 : 0,
    reviewedBy: inv.status === "مدفوعة" ? "محمد الأحمدي" : "",
    approvedBy: inv.status === "مدفوعة" ? "عبدالله الشمري" : "",
    rejectionReason: "", academy: idx === 0 ? "أكاديمية البنين" : "أكاديمية البنات",
    invoiceDate: inv.created_at?.split("T")[0] || new Date().toISOString().split("T")[0],
  }))
}

export default function TransportInvoices() {
  const { invoices: dbInvoices, createInvoice, updateInvoice, deleteInvoice } = useAcademyTransportInvoices()
  const { routes: dbRoutes } = useAcademyRoutes()
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([])
  
  // Sync DB invoices to local state
  useMemo(() => {
    const mapped = initInvoices(dbInvoices)
    if (mapped.length > 0) setInvoices(mapped)
  }, [dbInvoices])

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null)
  const [showNewInvoice, setShowNewInvoice] = useState(false)
  const [activeTab, setActiveTab] = useState("all")

  // Filters
  const [searchTerm, setSearchTerm] = useState("")
  const [filterCompany, setFilterCompany] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined)
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined)

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // New invoice form
  const [newForm, setNewForm] = useState({
    companyName: "شركة النقل المتكامل",
    periodFrom: "",
    periodTo: "",
    totalTrips: "",
    totalStudents: "",
    unitPrice: "15",
    routes: "",
    notes: "",
  })

  const computedPeriod = (from: string, to: string) => {
    if (!from || !to) return ""
    try {
      const f = new Date(from)
      const t = new Date(to)
      return `${format(f, "d")} - ${format(t, "d MMMM yyyy")}`
    } catch { return `${from} - ${to}` }
  }

  // Stats
  const totalAmount = invoices.reduce((s, i) => s + i.grandTotal, 0)
  const paidAmount = invoices.filter(i => i.status === "مدفوعة").reduce((s, i) => s + i.grandTotal, 0)
  const pendingAmount = invoices.filter(i => i.status !== "مدفوعة").reduce((s, i) => s + i.grandTotal, 0)
  const paid = invoices.filter(i => i.status === "مدفوعة").length
  const pending = invoices.filter(i => i.status !== "مدفوعة").length

  // Filter logic
  const filtered = useMemo(() => {
    let list = [...invoices]
    if (activeTab === "pending") list = list.filter(i => i.status !== "مدفوعة")
    if (activeTab === "paid") list = list.filter(i => i.status === "مدفوعة")
    if (searchTerm) {
      const q = searchTerm.toLowerCase()
      list = list.filter(i => i.invoiceNumber.toLowerCase().includes(q) || i.companyName.includes(q) || i.period.includes(q))
    }
    if (filterCompany !== "all") list = list.filter(i => i.companyName === filterCompany)
    if (filterStatus !== "all") list = list.filter(i => i.status === filterStatus)
    if (filterAcademy !== "all") list = list.filter(i => i.academy === filterAcademy)
    if (dateFrom) list = list.filter(i => new Date(i.invoiceDate) >= dateFrom)
    if (dateTo) list = list.filter(i => new Date(i.invoiceDate) <= dateTo)
    return list
  }, [invoices, activeTab, searchTerm, filterCompany, filterStatus, filterAcademy, dateFrom, dateTo])

  const companies = [...new Set(invoices.map(i => i.companyName))]
  const statuses = [...new Set(invoices.map(i => i.status))]

  const resetFilters = () => {
    setSearchTerm(""); setFilterCompany("all"); setFilterStatus("all"); setFilterAcademy("all"); setDateFrom(undefined); setDateTo(undefined)
  }

  // Actions
  const handleSubmitToFinance = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.info("الفاتورة مسددة بالفعل"); return }
    if (inv.status === "مرفوعة للمالية") { toast.info("الفاتورة مرفوعة مسبقاً"); return }
    setInvoices(prev => prev.map(i => i.id === inv.id ? {
      ...i,
      status: "مرفوعة للمالية",
      claimStatus: "مرفوعة",
      workflowStep: 3,
      submissionDate: new Date().toISOString().split("T")[0],
    } : i))
    toast.success(`تم رفع الفاتورة ${inv.invoiceNumber} للمالية`)
    if (selectedInvoice?.id === inv.id) {
      setSelectedInvoice(prev => prev ? { ...prev, status: "مرفوعة للمالية", claimStatus: "مرفوعة", workflowStep: 3 } : null)
    }
  }

  const handleApprove = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.info("الفاتورة مسددة بالفعل"); return }
    setInvoices(prev => prev.map(i => i.id === inv.id ? {
      ...i,
      status: "مدفوعة",
      claimStatus: "مسددة",
      workflowStep: 5,
      approvalDate: new Date().toISOString().split("T")[0],
      paymentDate: new Date().toISOString().split("T")[0],
      approvedBy: "المدير المالي",
    } : i))
    toast.success(`تم اعتماد وسداد الفاتورة ${inv.invoiceNumber}`)
    if (selectedInvoice?.id === inv.id) {
      setSelectedInvoice(prev => prev ? { ...prev, status: "مدفوعة", claimStatus: "مسددة", workflowStep: 5 } : null)
    }
  }

  const handleReject = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.info("لا يمكن رفض فاتورة مسددة"); return }
    setInvoices(prev => prev.map(i => i.id === inv.id ? {
      ...i,
      status: "مرفوضة",
      claimStatus: "مرفوضة",
      workflowStep: 0,
      rejectionReason: "بيانات غير مكتملة",
    } : i))
    toast.error(`تم رفض الفاتورة ${inv.invoiceNumber}`)
  }

  const handleResetInvoice = (inv: InvoiceRecord) => {
    setInvoices(prev => prev.map(i => i.id === inv.id ? {
      ...i,
      status: "مسودة",
      claimStatus: "قيد الإعداد",
      workflowStep: 0,
      submissionDate: "",
      approvalDate: "",
      paymentDate: "",
      reviewedBy: "",
      approvedBy: "",
      rejectionReason: "",
    } : i))
    toast.info(`تمت إعادة الفاتورة ${inv.invoiceNumber} إلى مسودة`)
  }

  const handleCreateInvoice = () => {
    const trips = parseInt(newForm.totalTrips) || 0
    const students = parseInt(newForm.totalStudents) || 0
    const price = parseFloat(newForm.unitPrice) || 0
    const total = trips * price
    const vat = total * 0.15
    const grand = total + vat

    if (!newForm.periodFrom || !newForm.periodTo || trips === 0) {
      toast.error("يرجى تعبئة البيانات المطلوبة")
      return
    }

    const newInv: InvoiceRecord = {
      id: `TI-${String(invoices.length + 1).padStart(3, "0")}`,
      invoiceNumber: `INV-TR-2026-${String(invoices.length + 1).padStart(3, "0")}`,
      companyName: newForm.companyName,
      period: computedPeriod(newForm.periodFrom, newForm.periodTo),
      totalTrips: trips,
      totalStudents: students,
      unitPrice: price,
      totalAmount: total,
      vatAmount: vat,
      grandTotal: grand,
      status: "مسودة",
      submissionDate: "",
      approvalDate: "",
      paymentDate: "",
      routes: newForm.routes ? newForm.routes.split("،").map(r => r.trim()) : [],
      notes: newForm.notes,
      claimStatus: "قيد الإعداد",
      workflowStep: 0,
      reviewedBy: "",
      approvedBy: "",
      rejectionReason: "",
      academy: "أكاديمية البنين",
      invoiceDate: new Date().toISOString().split("T")[0],
    }
    setInvoices(prev => [...prev, newInv])
    toast.success(`تم إنشاء الفاتورة ${newInv.invoiceNumber} بنجاح`)
    setShowNewInvoice(false)
    setNewForm({ companyName: "شركة النقل المتكامل", periodFrom: "", periodTo: "", totalTrips: "", totalStudents: "", unitPrice: "15", routes: "", notes: "" })
  }

  // AI Analysis
  const handleAIAnalysis = async () => {
    setAiLoading(true)
    setShowAiSheet(true)
    try {
      const payload = {
        invoices: invoices.map(i => ({
          invoiceNumber: i.invoiceNumber, company: i.companyName, period: i.period,
          trips: i.totalTrips, students: i.totalStudents, unitPrice: i.unitPrice,
          total: i.totalAmount, vat: i.vatAmount, grandTotal: i.grandTotal,
          status: i.status, claimStatus: i.claimStatus,
          submissionDate: i.submissionDate, paymentDate: i.paymentDate,
          routes: i.routes,
        })),
        summary: {
          totalInvoices: invoices.length, totalAmount, paidAmount, pendingAmount,
          paidCount: paid, pendingCount: pending,
          collectionRate: invoices.length > 0 ? ((paid / invoices.length) * 100).toFixed(1) + "%" : "0%",
        },
      }
      const res = await fetch(`${SUPABASE_URL}/functions/v1/academy-invoices-ai`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ data: payload }),
      })
      const json = await res.json()
      if (json.error) throw new Error(json.error)
      setAiResult(json.result)
    } catch (e: any) {
      setAiResult(`⚠️ خطأ في التحليل: ${e.message}`)
      toast.error("فشل التحليل الذكي")
    } finally {
      setAiLoading(false)
    }
  }

  // Delete
  const handleDelete = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.error("لا يمكن حذف فاتورة مسددة"); return }
    setInvoices(prev => prev.filter(i => i.id !== inv.id))
    toast.success(`تم حذف الفاتورة ${inv.invoiceNumber}`)
  }

  // Print
  const getInvoicePrintContent = (inv: InvoiceRecord) => `
    <div class="info-grid">
      <div class="info-item"><div class="info-label">رقم الفاتورة</div><div class="info-value">${inv.invoiceNumber}</div></div>
      <div class="info-item"><div class="info-label">الشركة</div><div class="info-value">${inv.companyName}</div></div>
      <div class="info-item"><div class="info-label">الفترة</div><div class="info-value">${inv.period}</div></div>
      <div class="info-item"><div class="info-label">عدد الرحلات</div><div class="info-value">${inv.totalTrips}</div></div>
      <div class="info-item"><div class="info-label">عدد الطلاب</div><div class="info-value">${inv.totalStudents}</div></div>
      <div class="info-item"><div class="info-label">سعر الوحدة</div><div class="info-value">${inv.unitPrice} ر.س</div></div>
    </div>
    <table><tr><th>البند</th><th>المبلغ</th></tr>
    <tr><td>الإجمالي قبل الضريبة</td><td>${inv.totalAmount.toLocaleString()} ر.س</td></tr>
    <tr><td>ضريبة القيمة المضافة (15%)</td><td>${inv.vatAmount.toLocaleString()} ر.س</td></tr>
    <tr style="font-weight:bold;background:#e8f5e9"><td>المجموع الكلي</td><td>${inv.grandTotal.toLocaleString()} ر.س</td></tr></table>
    <table><tr><th>الحالة</th><td>${inv.status}</td><th>المطالبة</th><td>${inv.claimStatus}</td></tr>
    ${inv.paymentDate ? `<tr><th>تاريخ السداد</th><td>${inv.paymentDate}</td><th>اعتمد بواسطة</th><td>${inv.approvedBy}</td></tr>` : ""}
    </table>
    <p><strong>المسارات:</strong> ${inv.routes.join("، ")}</p>
    ${inv.notes ? `<p><strong>ملاحظات:</strong> ${inv.notes}</p>` : ""}`

  // Computed auto-calc for new form
  const calcTotal = (parseInt(newForm.totalTrips) || 0) * (parseFloat(newForm.unitPrice) || 0)
  const calcVat = calcTotal * 0.15
  const calcGrand = calcTotal + calcVat

  const getRowBg = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") return "bg-emerald-50/40"
    if (inv.status === "مرفوضة") return "bg-red-50/40"
    if (inv.status === "مرفوعة للمالية") return "bg-blue-50/40"
    return ""
  }

  return (
    <Layout title="فواتير النقل والمطالبات المالية">
      <div className="space-y-5" dir="rtl">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <StatCard title="إجمالي الفواتير" value={invoices.length} icon={Receipt} variant="primary" subtitle="فواتير مسجلة" />
          <StatCard title="إجمالي المبالغ" value={totalAmount.toLocaleString()} icon={DollarSign} variant="blue" subtitle="ر.س" />
          <StatCard title="المبالغ المسددة" value={paidAmount.toLocaleString()} icon={CheckCircle2} variant="green" subtitle={`${paid} فاتورة`} />
          <StatCard title="المبالغ المستحقة" value={pendingAmount.toLocaleString()} icon={AlertTriangle} variant="amber" subtitle={`${pending} فاتورة`} />
          <StatCard title="نسبة التحصيل" value={invoices.length > 0 ? `${((paid / invoices.length) * 100).toFixed(0)}%` : "0%"} icon={TrendingUp} variant="violet" subtitle="معدل السداد" />
        </div>

        <WorkflowMapButton title="خريطة تدفق المطالبات المالية — من الإعداد إلى السداد" stages={invoiceWorkflow} />

        {/* Main Card with Tabs */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><Receipt className="h-5 w-5 text-primary" /> فواتير النقل والمطالبات</CardTitle>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleAIAnalysis} disabled={aiLoading} className="gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> {aiLoading ? "جارٍ التحليل..." : "تحليل ذكي"}
                </Button>
                <Button size="sm" onClick={() => setShowNewInvoice(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> فاتورة جديدة</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
              <TabsList className="grid grid-cols-3 w-full mb-4">
                <TabsTrigger value="all" className="gap-1">
                  <Receipt className="h-3.5 w-3.5" /> الكل <Badge variant="secondary" className="mr-1 text-[10px] px-1.5">{invoices.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="pending" className="gap-1">
                  <Clock className="h-3.5 w-3.5" /> المستحقة <Badge variant="secondary" className="mr-1 text-[10px] px-1.5 bg-amber-100 text-amber-700">{pending}</Badge>
                </TabsTrigger>
                <TabsTrigger value="paid" className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> المسددة <Badge variant="secondary" className="mr-1 text-[10px] px-1.5 bg-emerald-100 text-emerald-700">{paid}</Badge>
                </TabsTrigger>
              </TabsList>

              {/* Filters */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <div className="relative flex-1 min-w-[160px]">
                  <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث برقم الفاتورة أو الشركة..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pr-9 h-9 text-sm" />
                </div>
                <Select value={filterAcademy} onValueChange={setFilterAcademy}>
                  <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue placeholder="الأكاديمية" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأكاديميات</SelectItem>
                    <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                    <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterCompany} onValueChange={setFilterCompany}>
                  <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue placeholder="الشركة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الشركات</SelectItem>
                    {companies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className={cn("h-9 text-xs gap-1 w-[130px]", dateFrom && "text-foreground")}>
                      <CalendarIcon className="h-3.5 w-3.5" />
                      {dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من تاريخ"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} initialFocus className={cn("p-3 pointer-events-auto")} />
                  </PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className={cn("h-9 text-xs gap-1 w-[130px]", dateTo && "text-foreground")}>
                      <CalendarIcon className="h-3.5 w-3.5" />
                      {dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى تاريخ"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={dateTo} onSelect={setDateTo} initialFocus className={cn("p-3 pointer-events-auto")} />
                  </PopoverContent>
                </Popover>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[130px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button variant="ghost" size="sm" onClick={resetFilters} className="gap-1 text-xs"><RotateCcw className="h-3 w-3" /> إعادة</Button>
              </div>

              {/* Table (shared across tabs) */}
              {[("all"), ("pending"), ("paid")].map(tab => (
                <TabsContent key={tab} value={tab}>
                  {filtered.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Receipt className="h-10 w-10 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">لا توجد فواتير {tab === "pending" ? "مستحقة" : tab === "paid" ? "مسددة" : ""} مطابقة للفلتر</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>رقم الفاتورة</TableHead><TableHead>الشركة</TableHead><TableHead>الفترة</TableHead><TableHead>الرحلات</TableHead>
                        <TableHead>الإجمالي</TableHead><TableHead>الضريبة</TableHead><TableHead>المجموع</TableHead><TableHead>الحالة</TableHead><TableHead>المطالبة</TableHead><TableHead>إجراءات</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {filtered.map(inv => (
                          <TableRow key={inv.id} className={getRowBg(inv)}>
                            <TableCell className="font-mono text-xs">{inv.invoiceNumber}</TableCell>
                            <TableCell className="text-sm">{inv.companyName}</TableCell>
                            <TableCell className="text-xs">{inv.period}</TableCell>
                            <TableCell>{inv.totalTrips}</TableCell>
                            <TableCell className="font-mono text-xs">{inv.totalAmount.toLocaleString()} ر.س</TableCell>
                            <TableCell className="font-mono text-xs">{inv.vatAmount.toLocaleString()} ر.س</TableCell>
                            <TableCell className="font-mono text-xs font-bold">{inv.grandTotal.toLocaleString()} ر.س</TableCell>
                            <TableCell><Badge className={statusColor(inv.status)}>{inv.status}</Badge></TableCell>
                            <TableCell><Badge className={statusColor(inv.claimStatus)}>{inv.claimStatus}</Badge></TableCell>
                            <TableCell>
                              <RowActionsMenu
                                onView={() => setSelectedInvoice(inv)}
                                onEdit={inv.status !== "مدفوعة" ? () => { toast.info("يمكنك تعديل الفاتورة من شاشة التفاصيل") ; setSelectedInvoice(inv) } : undefined}
                                onDelete={inv.status !== "مدفوعة" ? () => handleDelete(inv) : undefined}
                                hide={["attachments"]}
                                printConfig={{
                                  title: `فاتورة - ${inv.invoiceNumber}`,
                                  formCode: "AC-INV",
                                  getContentHTML: () => getInvoicePrintContent(inv),
                                }}
                                extraActions={[
                                  ...(inv.status === "مسودة" || inv.status === "مرفوضة" ? [{
                                    label: "رفع للمالية", icon: <Send className="h-3.5 w-3.5" />, onClick: () => handleSubmitToFinance(inv),
                                  }] : []),
                                  ...(inv.status === "مرفوعة للمالية" ? [{
                                    label: "اعتماد وسداد", icon: <ThumbsUp className="h-3.5 w-3.5" />, onClick: () => handleApprove(inv),
                                  }] : []),
                                  ...(inv.status !== "مدفوعة" && inv.status !== "مرفوضة" && inv.status !== "مسودة" ? [{
                                    label: "رفض", icon: <Ban className="h-3.5 w-3.5" />, onClick: () => handleReject(inv), destructive: true,
                                  }] : []),
                                  ...(inv.status !== "مسودة" ? [{
                                    label: "إعادة لمسودة", icon: <RotateCcw className="h-3.5 w-3.5" />, onClick: () => handleResetInvoice(inv),
                                  }] : []),
                                ]}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </TabsContent>
              ))}
            </Tabs>
          </CardContent>
        </Card>

        {/* Invoice Detail Sheet */}
        <Sheet open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل الفاتورة {selectedInvoice?.invoiceNumber}</SheetTitle></SheetHeader>
            {selectedInvoice && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {/* Workflow progress */}
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">0</span> مرحلة سير العمل</h3>
                    <div className="flex items-center gap-1 overflow-x-auto pb-2">
                      {invoiceWorkflow.map((s, i) => (
                        <div key={s.key} className="flex items-center">
                          <div className={`flex flex-col items-center min-w-[60px] ${i <= selectedInvoice.workflowStep ? "opacity-100" : "opacity-30"}`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold ${i <= selectedInvoice.workflowStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                            <span className="text-[9px] font-bold mt-0.5">{s.label}</span>
                          </div>
                          {i < invoiceWorkflow.length - 1 && <div className={`w-4 h-0.5 mx-0.5 mt-[-12px] ${i < selectedInvoice.workflowStep ? "bg-primary" : "bg-muted"}`} />}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> بيانات الفاتورة</h3>
                    {[
                      ["الرقم", selectedInvoice.invoiceNumber],
                      ["الشركة", selectedInvoice.companyName],
                      ["الفترة", selectedInvoice.period],
                      ["الرحلات", selectedInvoice.totalTrips.toString()],
                      ["الطلاب", selectedInvoice.totalStudents.toString()],
                      ["المسارات", selectedInvoice.routes.join("، ")],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span>
                        <span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> البيانات المالية</h3>
                    {[
                      ["سعر الوحدة", `${selectedInvoice.unitPrice} ر.س`],
                      ["الإجمالي", `${selectedInvoice.totalAmount.toLocaleString()} ر.س`],
                      ["الضريبة (15%)", `${selectedInvoice.vatAmount.toLocaleString()} ر.س`],
                      ["المجموع الكلي", `${selectedInvoice.grandTotal.toLocaleString()} ر.س`],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span>
                        <span className="text-sm font-bold">{v}</span>
                      </div>
                    ))}
                  </div>

                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">3</span> حالة المطالبة</h3>
                    <div className="flex justify-between border-b border-border/50 pb-1.5">
                      <span className="text-xs text-muted-foreground">الحالة</span>
                      <Badge className={statusColor(selectedInvoice.status)}>{selectedInvoice.status}</Badge>
                    </div>
                    <div className="flex justify-between border-b border-border/50 pb-1.5">
                      <span className="text-xs text-muted-foreground">المطالبة</span>
                      <Badge className={statusColor(selectedInvoice.claimStatus)}>{selectedInvoice.claimStatus}</Badge>
                    </div>
                    {selectedInvoice.submissionDate && (
                      <div className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">تاريخ الرفع</span>
                        <span className="text-sm">{selectedInvoice.submissionDate}</span>
                      </div>
                    )}
                    {selectedInvoice.approvedBy && (
                      <div className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">اعتمد بواسطة</span>
                        <span className="text-sm">{selectedInvoice.approvedBy}</span>
                      </div>
                    )}
                    {selectedInvoice.rejectionReason && (
                      <div className="summary-card border-red-200 bg-red-50">
                        <p className="text-xs font-bold mb-1 text-red-700">❌ سبب الرفض</p>
                        <p className="text-sm text-red-600">{selectedInvoice.rejectionReason}</p>
                      </div>
                    )}
                  </div>

                  {selectedInvoice.paymentDate && (
                    <div className="summary-card">
                      <p className="text-xs font-bold mb-1">✅ تم السداد</p>
                      <p className="text-sm">تاريخ السداد: {selectedInvoice.paymentDate}</p>
                    </div>
                  )}

                  {selectedInvoice.notes && (
                    <div className="form-container">
                      <h3 className="section-title"><span className="section-number">4</span> ملاحظات</h3>
                      <p className="text-sm text-muted-foreground">{selectedInvoice.notes}</p>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div className="flex flex-col gap-2">
                    {(selectedInvoice.status === "مسودة" || selectedInvoice.status === "مرفوضة") && (
                      <Button size="sm" className="w-full gap-1" onClick={() => handleSubmitToFinance(selectedInvoice)}>
                        <Send className="h-4 w-4" /> رفع للمالية
                      </Button>
                    )}
                    {selectedInvoice.status === "مرفوعة للمالية" && (
                      <div className="grid grid-cols-2 gap-2">
                        <Button size="sm" className="gap-1" onClick={() => handleApprove(selectedInvoice)}>
                          <ThumbsUp className="h-4 w-4" /> اعتماد وسداد
                        </Button>
                        <Button size="sm" variant="destructive" className="gap-1" onClick={() => handleReject(selectedInvoice)}>
                          <Ban className="h-4 w-4" /> رفض
                        </Button>
                      </div>
                    )}
                    {selectedInvoice.status !== "مسودة" && (
                      <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleResetInvoice(selectedInvoice)}>
                        <RotateCcw className="h-4 w-4" /> إعادة لمسودة
                      </Button>
                    )}
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* New Invoice Dialog */}
        <Dialog open={showNewInvoice} onOpenChange={setShowNewInvoice}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle className="dialog-header-brand"><Receipt className="h-5 w-5" /> إنشاء فاتورة نقل جديدة</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">1</span> بيانات الفاتورة</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">شركة النقل</Label>
                      <Select value={newForm.companyName} onValueChange={v => setNewForm(p => ({ ...p, companyName: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {companies.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">من تاريخ *</Label>
                      <Input type="date" value={newForm.periodFrom} onChange={e => setNewForm(p => ({ ...p, periodFrom: e.target.value }))} />
                    </div>
                    <div>
                      <Label className="text-xs">إلى تاريخ *</Label>
                      <Input type="date" value={newForm.periodTo} onChange={e => setNewForm(p => ({ ...p, periodTo: e.target.value }))} />
                    </div>
                    <div>
                      <Label className="text-xs">عدد الرحلات *</Label>
                      <Input type="number" value={newForm.totalTrips} onChange={e => setNewForm(p => ({ ...p, totalTrips: e.target.value }))} placeholder="30" />
                    </div>
                    <div>
                      <Label className="text-xs">إجمالي الطلاب</Label>
                      <Input type="number" value={newForm.totalStudents} onChange={e => setNewForm(p => ({ ...p, totalStudents: e.target.value }))} placeholder="750" />
                    </div>
                  </div>
                </div>
                <div className="form-container gold">
                  <h3 className="section-title gold"><span className="section-number gold">2</span> البيانات المالية</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">سعر الوحدة (ر.س)</Label>
                      <Input type="number" value={newForm.unitPrice} onChange={e => setNewForm(p => ({ ...p, unitPrice: e.target.value }))} placeholder="15" />
                    </div>
                    <div>
                      <Label className="text-xs">الإجمالي (محسوب)</Label>
                      <Input readOnly value={calcTotal > 0 ? `${calcTotal.toLocaleString()} ر.س` : ""} className="bg-muted/50" />
                    </div>
                    <div>
                      <Label className="text-xs">الضريبة 15%</Label>
                      <Input readOnly value={calcVat > 0 ? `${calcVat.toLocaleString()} ر.س` : ""} className="bg-muted/50" />
                    </div>
                    <div>
                      <Label className="text-xs font-bold">المجموع الكلي</Label>
                      <Input readOnly value={calcGrand > 0 ? `${calcGrand.toLocaleString()} ر.س` : ""} className="bg-muted/50 font-bold" />
                    </div>
                  </div>
                </div>
                <div>
                  <Label className="text-xs">المسارات</Label>
                  <Input value={newForm.routes} onChange={e => setNewForm(p => ({ ...p, routes: e.target.value }))} placeholder="المسار الشمالي، المسار الجنوبي" />
                </div>
                <div>
                  <Label className="text-xs">ملاحظات</Label>
                  <Textarea value={newForm.notes} onChange={e => setNewForm(p => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات إضافية..." />
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewInvoice(false)}>إلغاء</Button>
              <Button onClick={handleCreateInvoice} className="gap-1"><Calculator className="h-4 w-4" /> حفظ الفاتورة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* AI Result Sheet */}
        <AIResultSheet
          open={showAiSheet}
          onOpenChange={setShowAiSheet}
          title="التحليل المالي الذكي — فواتير النقل"
          result={aiResult}
          loading={aiLoading}
        />
      </div>
    </Layout>
  )
}
