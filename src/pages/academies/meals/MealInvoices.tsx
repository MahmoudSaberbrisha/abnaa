import { useState, useMemo } from "react"
import { format } from "date-fns"
import { ar } from "date-fns/locale"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { supabase } from "@/integrations/supabase/client"
import { useAcademyMealInvoices } from "@/hooks/useAcademyMeals"
import {
  Receipt, Plus, Send, DollarSign, FileText, CheckCircle2, AlertTriangle,
  Search, Sparkles, Calendar as CalendarIcon, Clock, TrendingUp,
  RotateCcw, Ban, ThumbsUp, Calculator, Banknote, UtensilsCrossed
} from "lucide-react"

// ─── Workflow ───
const invoiceWorkflow = [
  { key: "prepare", label: "إعداد", desc: "إعداد الفاتورة وحساب التكاليف", responsible: "مسؤول التغذية" },
  { key: "review", label: "مراجعة", desc: "مراجعة البيانات والكميات", responsible: "مشرف التغذية" },
  { key: "approve", label: "اعتماد", desc: "اعتماد المطالبة المالية", responsible: "مدير الأكاديمية" },
  { key: "submit", label: "رفع للمالية", desc: "رفع المطالبة للإدارة المالية", responsible: "مسؤول التشغيل" },
  { key: "pay", label: "السداد", desc: "تنفيذ الصرف للمورد", responsible: "الإدارة المالية" },
  { key: "close", label: "إقفال", desc: "أرشفة الفاتورة", responsible: "المحاسبة" },
]

// ─── Meal Recipes ───
const mealRecipes: Record<string, { label: string; description: string }> = {
  "فطور-1": { label: "فطور صحي متكامل", description: "بيض مسلوق، جبنة بيضاء، خبز بر، خيار وطماطم، عصير برتقال طبيعي" },
  "فطور-2": { label: "فطور خفيف", description: "كرواسون بالجبنة، فاكهة موسمية، حليب طازج" },
  "فطور-3": { label: "فطور تقليدي", description: "فول مدمس، تميس، زيت زيتون، شاي، تمر" },
  "غداء-1": { label: "أرز بالدجاج المشوي", description: "أرز بسمتي، دجاج مشوي متبل، سلطة خضراء، عصير طبيعي، فاكهة" },
  "غداء-2": { label: "كبسة لحم", description: "أرز كبسة، لحم ضأن طري، سلطة خضار، لبن، حلا" },
  "غداء-3": { label: "مكرونة بالصوص", description: "مكرونة بالصوص الأحمر واللحم المفروم، سلطة، عصير، فاكهة" },
  "غداء-4": { label: "سمك مشوي", description: "سمك فيليه مشوي، أرز أبيض، سلطة كول سلو، عصير ليمون بالنعناع" },
  "عشاء-1": { label: "عشاء خفيف", description: "ساندويش دجاج، سلطة خضار، عصير تفاح" },
  "عشاء-2": { label: "عشاء متنوع", description: "بيتزا صغيرة، سلطة ذرة، حليب بالشوكولاتة" },
}

type InvoiceRecord = {
  id: string; invoiceNumber: string; supplier: string
  period: string; totalDays: number; totalMeals: number
  unitPrice: number; totalAmount: number; vatAmount: number; grandTotal: number
  status: string; claimStatus: string; submissionDate: string; approvalDate: string; paymentDate: string
  academy: string; notes: string; deductions: number
  workflowStep: number; reviewedBy: string; approvedBy: string; rejectionReason: string
  invoiceDate: string; mealType: string; mealRecipeKey: string; mealDescription: string
}

// ─── Data loaded from DB via hook ───

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "مسودة": "bg-slate-100 text-slate-700", "قيد المراجعة": "bg-blue-100 text-blue-700",
    "معتمدة": "bg-primary/10 text-primary", "مرفوعة للمالية": "bg-violet-100 text-violet-700",
    "مدفوعة": "bg-emerald-100 text-emerald-700", "مسددة": "bg-emerald-100 text-emerald-700",
    "مرفوضة": "bg-rose-100 text-rose-700", "قيد الإعداد": "bg-slate-100 text-slate-700",
    "مرفوعة": "bg-violet-100 text-violet-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL

export default function MealInvoices() {
  const { invoices: dbInvoices, updateInvoice: updateInvoiceMut, createInvoice: createInvoiceMut } = useAcademyMealInvoices()
  const invoices: InvoiceRecord[] = useMemo(() => dbInvoices.map(inv => ({
    id: inv.id, invoiceNumber: inv.invoice_number, supplier: inv.supplier || "",
    period: inv.period_from && inv.period_to ? `${inv.period_from} - ${inv.period_to}` : "",
    totalDays: inv.total_days || 0, totalMeals: inv.total_meals || 0,
    unitPrice: inv.unit_price || 0, totalAmount: inv.total_amount || 0,
    vatAmount: inv.vat_amount || 0, grandTotal: inv.grand_total || 0,
    status: inv.status || "مسودة", claimStatus: inv.status || "", submissionDate: inv.submission_date || "",
    approvalDate: inv.approval_date || "", paymentDate: "",
    academy: (inv.academies && inv.academies[0]) || "", notes: inv.notes || "", deductions: 0,
    workflowStep: 0, reviewedBy: "", approvedBy: "", rejectionReason: "",
    invoiceDate: inv.created_at?.split("T")[0] || "", mealType: "", mealRecipeKey: "", mealDescription: "",
  })), [dbInvoices])
  const [activeTab, setActiveTab] = useState("all")
  const [selected, setSelected] = useState<InvoiceRecord | null>(null)
  const [showNew, setShowNew] = useState(false)

  // Filters
  const [search, setSearch] = useState("")
  const [filterAcademy, setFilterAcademy] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterSupplier, setFilterSupplier] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date | undefined>()
  const [dateTo, setDateTo] = useState<Date | undefined>()

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)

  // New form
  const [newForm, setNewForm] = useState({
    supplier: "شركة الغذاء المتكامل",
    academy: "أكاديمية البنين",
    mealType: "غداء",
    mealRecipeKey: "",
    mealDescription: "",
    periodFrom: "",
    periodTo: "",
    totalDays: "",
    totalMeals: "",
    unitPrice: "12",
    deductions: "0",
    notes: "",
  })

  // Get filtered recipes based on selected mealType
  const availableRecipes = Object.entries(mealRecipes).filter(([key]) => key.startsWith(newForm.mealType))

  const handleRecipeChange = (recipeKey: string) => {
    const recipe = mealRecipes[recipeKey]
    setNewForm(p => ({
      ...p,
      mealRecipeKey: recipeKey,
      mealDescription: recipe?.description || "",
    }))
  }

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

  // Filters
  const suppliers = [...new Set(invoices.map(i => i.supplier))]
  const statuses = [...new Set(invoices.map(i => i.status))]

  const filtered = useMemo(() => {
    let list = [...invoices]
    if (activeTab === "pending") list = list.filter(i => i.status !== "مدفوعة")
    if (activeTab === "paid") list = list.filter(i => i.status === "مدفوعة")
    if (search) {
      const q = search.toLowerCase()
      list = list.filter(i => i.invoiceNumber.toLowerCase().includes(q) || i.supplier.includes(q) || i.period.includes(q))
    }
    if (filterAcademy !== "all") list = list.filter(i => i.academy === filterAcademy)
    if (filterSupplier !== "all") list = list.filter(i => i.supplier === filterSupplier)
    if (filterStatus !== "all") list = list.filter(i => i.status === filterStatus)
    if (dateFrom) list = list.filter(i => new Date(i.invoiceDate) >= dateFrom)
    if (dateTo) list = list.filter(i => new Date(i.invoiceDate) <= dateTo)
    return list
  }, [invoices, activeTab, search, filterAcademy, filterSupplier, filterStatus, dateFrom, dateTo])

  const resetFilters = () => {
    setSearch(""); setFilterAcademy("all"); setFilterStatus("all"); setFilterSupplier("all"); setDateFrom(undefined); setDateTo(undefined)
  }

  // ─── Actions ───
  const handleSubmitToFinance = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.info("الفاتورة مسددة بالفعل"); return }
    if (inv.status === "مرفوعة للمالية") { toast.info("الفاتورة مرفوعة مسبقاً"); return }
    updateInvoiceMut.mutate({ id: inv.id, status: "مرفوعة للمالية", submission_date: new Date().toISOString().split("T")[0] })
    if (selected?.id === inv.id) setSelected(prev => prev ? { ...prev, status: "مرفوعة للمالية", claimStatus: "مرفوعة", workflowStep: 3 } : null)
  }

  const handleApprove = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.info("الفاتورة مسددة بالفعل"); return }
    updateInvoiceMut.mutate({ id: inv.id, status: "مدفوعة", approval_date: new Date().toISOString().split("T")[0] })
    if (selected?.id === inv.id) setSelected(prev => prev ? { ...prev, status: "مدفوعة", claimStatus: "مسددة", workflowStep: 5 } : null)
  }

  const handleReject = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.info("لا يمكن رفض فاتورة مسددة"); return }
    updateInvoiceMut.mutate({ id: inv.id, status: "مرفوضة" })
  }

  const handleResetInvoice = (inv: InvoiceRecord) => {
    updateInvoiceMut.mutate({ id: inv.id, status: "مسودة", submission_date: null, approval_date: null })
  }

  const handleDelete = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") { toast.error("لا يمكن حذف فاتورة مسددة"); return }
    // Delete not exposed from hook - use update to archive
    updateInvoiceMut.mutate({ id: inv.id, status: "محذوفة" })
  }

  const handleCreate = () => {
    const days = parseInt(newForm.totalDays) || 0
    const meals = parseInt(newForm.totalMeals) || 0
    const price = parseFloat(newForm.unitPrice) || 0
    const deductions = parseFloat(newForm.deductions) || 0
    const total = meals * price - deductions
    const vat = total * 0.15
    const grand = total + vat

    if (!newForm.periodFrom || !newForm.periodTo || meals === 0) {
      toast.error("يرجى تعبئة البيانات المطلوبة (الفترة وعدد الوجبات)")
      return
    }

    createInvoiceMut.mutate({
      invoice_number: `INV-ML-2026-${String(invoices.length + 1).padStart(3, "0")}`,
      supplier: newForm.supplier,
      period_from: newForm.periodFrom,
      period_to: newForm.periodTo,
      total_days: days,
      total_meals: meals,
      unit_price: price,
      total_amount: total,
      vat_amount: vat,
      grand_total: grand,
      status: "مسودة",
      academies: [newForm.academy],
      notes: newForm.notes,
    })
    setShowNew(false)
    setNewForm({ supplier: "شركة الغذاء المتكامل", academy: "أكاديمية البنين", mealType: "غداء", mealRecipeKey: "", mealDescription: "", periodFrom: "", periodTo: "", totalDays: "", totalMeals: "", unitPrice: "12", deductions: "0", notes: "" })
  }

  // AI
  const handleAI = async () => {
    setAiLoading(true); setShowAiSheet(true)
    try {
      const payload = {
        invoices: invoices.map(i => ({
          invoiceNumber: i.invoiceNumber, supplier: i.supplier, period: i.period,
          meals: i.totalMeals, days: i.totalDays, unitPrice: i.unitPrice,
          total: i.totalAmount, vat: i.vatAmount, grandTotal: i.grandTotal,
          deductions: i.deductions, status: i.status, claimStatus: i.claimStatus,
          academy: i.academy, mealType: i.mealType,
        })),
        summary: {
          totalInvoices: invoices.length, totalAmount, paidAmount, pendingAmount,
          paidCount: paid, pendingCount: pending,
          collectionRate: invoices.length > 0 ? ((paid / invoices.length) * 100).toFixed(1) + "%" : "0%",
        },
      }
      const { data, error } = await supabase.functions.invoke("academy-meals-ai", {
        body: { type: "financial_analysis", context: payload }
      })
      if (error) throw new Error("فشل التحليل")
      setAiResult(data?.analysis || "لا توجد نتائج")
    } catch (e: any) {
      setAiResult(`⚠️ خطأ في التحليل: ${e.message}`)
      toast.error("فشل التحليل الذكي")
    } finally { setAiLoading(false) }
  }

  // Print
  const getInvoicePrintContent = (inv: InvoiceRecord) => `
    <div class="info-grid">
      <div class="info-item"><div class="info-label">رقم الفاتورة</div><div class="info-value">${inv.invoiceNumber}</div></div>
      <div class="info-item"><div class="info-label">المورد</div><div class="info-value">${inv.supplier}</div></div>
      <div class="info-item"><div class="info-label">الأكاديمية</div><div class="info-value">${inv.academy}</div></div>
      <div class="info-item"><div class="info-label">الفترة</div><div class="info-value">${inv.period}</div></div>
      <div class="info-item"><div class="info-label">عدد الأيام</div><div class="info-value">${inv.totalDays}</div></div>
      <div class="info-item"><div class="info-label">إجمالي الوجبات</div><div class="info-value">${inv.totalMeals.toLocaleString()}</div></div>
      <div class="info-item"><div class="info-label">نوع الوجبة</div><div class="info-value">${inv.mealType}</div></div>
      <div class="info-item"><div class="info-label">وصف الوجبة</div><div class="info-value">${mealRecipes[inv.mealRecipeKey]?.label || inv.mealRecipeKey || "-"}</div></div>
      <div class="info-item"><div class="info-label">سعر الوحدة</div><div class="info-value">${inv.unitPrice} ر.س</div></div>
    </div>
    ${inv.mealDescription ? `<div style="background:#f0f9f0;border:1px solid #d4edda;border-radius:8px;padding:12px;margin:10px 0"><strong>🍽️ تفاصيل الوصفة:</strong> ${inv.mealDescription}</div>` : ""}
    <table><tr><th>البند</th><th>المبلغ</th></tr>
    <tr><td>الإجمالي قبل الضريبة</td><td>${inv.totalAmount.toLocaleString()} ر.س</td></tr>
    ${inv.deductions > 0 ? `<tr><td>الخصومات</td><td style="color:red">-${inv.deductions.toLocaleString()} ر.س</td></tr>` : ""}
    <tr><td>ضريبة القيمة المضافة (15%)</td><td>${inv.vatAmount.toLocaleString()} ر.س</td></tr>
    <tr style="font-weight:bold;background:#e8f5e9"><td>المجموع الكلي</td><td>${inv.grandTotal.toLocaleString()} ر.س</td></tr></table>
    <table><tr><th>الحالة</th><td>${inv.status}</td><th>المطالبة</th><td>${inv.claimStatus}</td></tr>
    ${inv.paymentDate ? `<tr><th>تاريخ السداد</th><td>${inv.paymentDate}</td><th>اعتمد بواسطة</th><td>${inv.approvedBy}</td></tr>` : ""}
    </table>
    ${inv.notes ? `<p><strong>ملاحظات:</strong> ${inv.notes}</p>` : ""}`

  // Computed
  const calcMeals = parseInt(newForm.totalMeals) || 0
  const calcPrice = parseFloat(newForm.unitPrice) || 0
  const calcDeductions = parseFloat(newForm.deductions) || 0
  const calcTotal = calcMeals * calcPrice - calcDeductions
  const calcVat = calcTotal * 0.15
  const calcGrand = calcTotal + calcVat

  const getRowBg = (inv: InvoiceRecord) => {
    if (inv.status === "مدفوعة") return "bg-emerald-50/40"
    if (inv.status === "مرفوضة") return "bg-red-50/40"
    if (inv.status === "مرفوعة للمالية") return "bg-blue-50/40"
    return ""
  }

  return (
    <Layout title="فواتير الوجبات والمطالبات" subtitle="إدارة الفواتير والمطالبات المالية لخدمات التغذية">
      <div className="space-y-5" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <StatCard title="إجمالي الفواتير" value={invoices.length} icon={Receipt} variant="primary" subtitle="فواتير مسجلة" />
          <StatCard title="إجمالي المبالغ" value={totalAmount.toLocaleString()} icon={DollarSign} variant="blue" subtitle="ر.س" />
          <StatCard title="المبالغ المسددة" value={paidAmount.toLocaleString()} icon={CheckCircle2} variant="green" subtitle={`${paid} فاتورة`} />
          <StatCard title="المبالغ المستحقة" value={pendingAmount.toLocaleString()} icon={AlertTriangle} variant="amber" subtitle={`${pending} فاتورة`} />
          <StatCard title="نسبة التحصيل" value={invoices.length > 0 ? `${((paid / invoices.length) * 100).toFixed(0)}%` : "0%"} icon={TrendingUp} variant="violet" subtitle="معدل السداد" />
        </div>

        <WorkflowMapButton title="خريطة تدفق المطالبات المالية — فواتير الوجبات" stages={invoiceWorkflow} />

        {/* Main Card */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><UtensilsCrossed className="h-5 w-5 text-primary" /> فواتير الوجبات والمطالبات</CardTitle>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={handleAI} disabled={aiLoading} className="gap-1">
                  <Sparkles className="h-3.5 w-3.5" /> {aiLoading ? "جارٍ التحليل..." : "تحليل ذكي"}
                </Button>
                <Button size="sm" onClick={() => setShowNew(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> فاتورة جديدة</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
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
                  <Input placeholder="بحث برقم الفاتورة أو المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
                </div>
                <Select value={filterAcademy} onValueChange={setFilterAcademy}>
                  <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue placeholder="الأكاديمية" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأكاديميات</SelectItem>
                    <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                    <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterSupplier} onValueChange={setFilterSupplier}>
                  <SelectTrigger className="w-[150px] h-9 text-xs"><SelectValue placeholder="المورد" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الموردين</SelectItem>
                    {suppliers.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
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
                    <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} locale={ar} initialFocus className={cn("p-3 pointer-events-auto")} />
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
                    <Calendar mode="single" selected={dateTo} onSelect={setDateTo} locale={ar} initialFocus className={cn("p-3 pointer-events-auto")} />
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

              {/* Table across all tabs */}
              {["all", "pending", "paid"].map(tab => (
                <TabsContent key={tab} value={tab}>
                  {filtered.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Receipt className="h-10 w-10 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">لا توجد فواتير {tab === "pending" ? "مستحقة" : tab === "paid" ? "مسددة" : ""} مطابقة للفلتر</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader><TableRow>
                        <TableHead>رقم الفاتورة</TableHead><TableHead>المورد</TableHead><TableHead>الأكاديمية</TableHead><TableHead>الفترة</TableHead>
                        <TableHead>الوجبات</TableHead><TableHead>الإجمالي</TableHead><TableHead>الضريبة</TableHead><TableHead>المجموع</TableHead>
                        <TableHead>الحالة</TableHead><TableHead>المطالبة</TableHead><TableHead>إجراءات</TableHead>
                      </TableRow></TableHeader>
                      <TableBody>
                        {filtered.map(inv => (
                          <TableRow key={inv.id} className={getRowBg(inv)}>
                            <TableCell className="font-mono text-xs font-bold text-primary">{inv.invoiceNumber}</TableCell>
                            <TableCell className="text-sm">{inv.supplier}</TableCell>
                            <TableCell className="text-xs">{inv.academy}</TableCell>
                            <TableCell className="text-xs">{inv.period}</TableCell>
                            <TableCell className="font-mono text-xs">{inv.totalMeals.toLocaleString()}</TableCell>
                            <TableCell className="font-mono text-xs">{inv.totalAmount.toLocaleString()} ر.س</TableCell>
                            <TableCell className="font-mono text-xs">{inv.vatAmount.toLocaleString()} ر.س</TableCell>
                            <TableCell className="font-mono text-xs font-bold">{inv.grandTotal.toLocaleString()} ر.س</TableCell>
                            <TableCell><Badge className={statusColor(inv.status)}>{inv.status}</Badge></TableCell>
                            <TableCell><Badge className={statusColor(inv.claimStatus)}>{inv.claimStatus}</Badge></TableCell>
                            <TableCell>
                              <RowActionsMenu
                                onView={() => setSelected(inv)}
                                onEdit={inv.status !== "مدفوعة" ? () => { toast.info("يمكنك تعديل الفاتورة من شاشة التفاصيل"); setSelected(inv) } : undefined}
                                onDelete={inv.status !== "مدفوعة" ? () => handleDelete(inv) : undefined}
                                hide={["attachments"]}
                                printConfig={{
                                  title: `فاتورة وجبات - ${inv.invoiceNumber}`,
                                  formCode: "AC-ML-INV",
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

        {/* Detail Sheet */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[450px] sm:w-[520px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل الفاتورة {selected?.invoiceNumber}</SheetTitle></SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-3 px-1" dir="rtl">
                  {/* Workflow progress */}
                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">0</span> مرحلة سير العمل</h3>
                    <div className="flex items-center gap-1 overflow-x-auto pb-2">
                      {invoiceWorkflow.map((s, i) => (
                        <div key={s.key} className="flex items-center">
                          <div className={`flex flex-col items-center min-w-[60px] ${i <= selected.workflowStep ? "opacity-100" : "opacity-30"}`}>
                            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold ${i <= selected.workflowStep ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                            <span className="text-[9px] font-bold mt-0.5">{s.label}</span>
                          </div>
                          {i < invoiceWorkflow.length - 1 && <div className={`w-4 h-0.5 mx-0.5 mt-[-12px] ${i < selected.workflowStep ? "bg-primary" : "bg-muted"}`} />}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-container">
                    <h3 className="section-title"><span className="section-number">1</span> بيانات الفاتورة</h3>
                    {[
                      ["الرقم", selected.invoiceNumber],
                      ["المورد", selected.supplier],
                      ["الأكاديمية", selected.academy],
                      ["الفترة", selected.period],
                      ["عدد الأيام", selected.totalDays.toString()],
                      ["إجمالي الوجبات", selected.totalMeals.toLocaleString()],
                      ["نوع الوجبة", selected.mealType],
                      ["وصف الوجبة", mealRecipes[selected.mealRecipeKey]?.label || selected.mealRecipeKey || "-"],
                    ].map(([k, v]) => (
                      <div key={k} className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">{k}</span>
                        <span className="text-sm font-medium">{v}</span>
                      </div>
                    ))}
                  </div>

                  {selected.mealDescription && (
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3">
                      <p className="text-[11px] font-bold text-primary mb-1">🍽️ تفاصيل الوصفة</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{selected.mealDescription}</p>
                    </div>
                  )}

                  <div className="form-container gold">
                    <h3 className="section-title gold"><span className="section-number gold">2</span> البيانات المالية</h3>
                    {[
                      ["سعر الوحدة", `${selected.unitPrice} ر.س`],
                      ["الإجمالي", `${selected.totalAmount.toLocaleString()} ر.س`],
                      ...(selected.deductions > 0 ? [["الخصومات", `-${selected.deductions.toLocaleString()} ر.س`]] : []),
                      ["الضريبة (15%)", `${selected.vatAmount.toLocaleString()} ر.س`],
                      ["المجموع الكلي", `${selected.grandTotal.toLocaleString()} ر.س`],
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
                      <Badge className={statusColor(selected.status)}>{selected.status}</Badge>
                    </div>
                    <div className="flex justify-between border-b border-border/50 pb-1.5">
                      <span className="text-xs text-muted-foreground">المطالبة</span>
                      <Badge className={statusColor(selected.claimStatus)}>{selected.claimStatus}</Badge>
                    </div>
                    {selected.submissionDate && (
                      <div className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">تاريخ الرفع</span>
                        <span className="text-sm">{selected.submissionDate}</span>
                      </div>
                    )}
                    {selected.approvedBy && (
                      <div className="flex justify-between border-b border-border/50 pb-1.5">
                        <span className="text-xs text-muted-foreground">اعتمد بواسطة</span>
                        <span className="text-sm">{selected.approvedBy}</span>
                      </div>
                    )}
                    {selected.rejectionReason && (
                      <div className="summary-card border-red-200 bg-red-50">
                        <p className="text-xs font-bold mb-1 text-red-700">❌ سبب الرفض</p>
                        <p className="text-sm text-red-600">{selected.rejectionReason}</p>
                      </div>
                    )}
                  </div>

                  {selected.paymentDate && (
                    <div className="summary-card">
                      <p className="text-xs font-bold mb-1">✅ تم السداد</p>
                      <p className="text-sm">تاريخ السداد: {selected.paymentDate}</p>
                    </div>
                  )}

                  {selected.notes && (
                    <div className="form-container">
                      <h3 className="section-title"><span className="section-number">4</span> ملاحظات</h3>
                      <p className="text-sm text-muted-foreground">{selected.notes}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    {(selected.status === "مسودة" || selected.status === "مرفوضة") && (
                      <Button size="sm" className="w-full gap-1" onClick={() => handleSubmitToFinance(selected)}>
                        <Send className="h-4 w-4" /> رفع للمالية
                      </Button>
                    )}
                    {selected.status === "مرفوعة للمالية" && (
                      <div className="grid grid-cols-2 gap-2">
                        <Button size="sm" className="gap-1" onClick={() => handleApprove(selected)}>
                          <ThumbsUp className="h-4 w-4" /> اعتماد وسداد
                        </Button>
                        <Button size="sm" variant="destructive" className="gap-1" onClick={() => handleReject(selected)}>
                          <Ban className="h-4 w-4" /> رفض
                        </Button>
                      </div>
                    )}
                    {selected.status !== "مسودة" && (
                      <Button size="sm" variant="outline" className="w-full gap-1" onClick={() => handleResetInvoice(selected)}>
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
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader>
              <DialogTitle className="dialog-header-brand"><UtensilsCrossed className="h-5 w-5" /> إنشاء فاتورة وجبات جديدة</DialogTitle>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]" dir="ltr">
              <div className="space-y-4 p-1" dir="rtl">
                <div className="form-container">
                  <h3 className="section-title"><span className="section-number">1</span> بيانات الفاتورة</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">المورد</Label>
                      <Select value={newForm.supplier} onValueChange={v => setNewForm(p => ({ ...p, supplier: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="شركة الغذاء المتكامل">شركة الغذاء المتكامل</SelectItem>
                          <SelectItem value="شركة الوجبات الصحية">شركة الوجبات الصحية</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">الأكاديمية</Label>
                      <Select value={newForm.academy} onValueChange={v => setNewForm(p => ({ ...p, academy: v }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="أكاديمية البنين">أكاديمية البنين</SelectItem>
                          <SelectItem value="أكاديمية البنات">أكاديمية البنات</SelectItem>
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
                      <Label className="text-xs">نوع الوجبة</Label>
                      <Select value={newForm.mealType} onValueChange={v => setNewForm(p => ({ ...p, mealType: v, mealRecipeKey: "", mealDescription: "" }))}>
                        <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="فطور">فطور</SelectItem>
                          <SelectItem value="غداء">غداء</SelectItem>
                          <SelectItem value="عشاء">عشاء</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">عدد الأيام</Label>
                      <Input type="number" value={newForm.totalDays} onChange={e => setNewForm(p => ({ ...p, totalDays: e.target.value }))} placeholder="10" />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs">وصف الوجبة (الوصفة)</Label>
                      <Select value={newForm.mealRecipeKey} onValueChange={handleRecipeChange}>
                        <SelectTrigger className="h-9"><SelectValue placeholder="اختر وصفة الوجبة..." /></SelectTrigger>
                        <SelectContent>
                          {availableRecipes.map(([key, recipe]) => (
                            <SelectItem key={key} value={key}>{recipe.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {newForm.mealDescription && (
                      <div className="col-span-2 rounded-lg border border-primary/20 bg-primary/5 p-3">
                        <p className="text-[11px] font-bold text-primary mb-1">🍽️ تفاصيل الوصفة</p>
                        <p className="text-xs text-muted-foreground leading-relaxed">{newForm.mealDescription}</p>
                      </div>
                    )}
                    <div className="col-span-2">
                      <Label className="text-xs">إجمالي الوجبات *</Label>
                      <Input type="number" value={newForm.totalMeals} onChange={e => setNewForm(p => ({ ...p, totalMeals: e.target.value }))} placeholder="2000" />
                    </div>
                  </div>
                </div>

                <div className="form-container gold">
                  <h3 className="section-title gold"><span className="section-number gold">2</span> البيانات المالية</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs">سعر الوحدة (ر.س)</Label>
                      <Input type="number" value={newForm.unitPrice} onChange={e => setNewForm(p => ({ ...p, unitPrice: e.target.value }))} placeholder="12" />
                    </div>
                    <div>
                      <Label className="text-xs">الخصومات (ر.س)</Label>
                      <Input type="number" value={newForm.deductions} onChange={e => setNewForm(p => ({ ...p, deductions: e.target.value }))} placeholder="0" />
                    </div>
                    <div>
                      <Label className="text-xs">الإجمالي (محسوب)</Label>
                      <Input readOnly value={calcTotal > 0 ? `${calcTotal.toLocaleString()} ر.س` : ""} className="bg-muted/50" />
                    </div>
                    <div>
                      <Label className="text-xs">الضريبة 15%</Label>
                      <Input readOnly value={calcVat > 0 ? `${calcVat.toLocaleString()} ر.س` : ""} className="bg-muted/50" />
                    </div>
                    <div className="col-span-2">
                      <Label className="text-xs font-bold">المجموع الكلي</Label>
                      <Input readOnly value={calcGrand > 0 ? `${calcGrand.toLocaleString()} ر.س` : ""} className="bg-muted/50 font-bold" />
                    </div>
                  </div>
                </div>

                <div>
                  <Label className="text-xs">ملاحظات</Label>
                  <Textarea value={newForm.notes} onChange={e => setNewForm(p => ({ ...p, notes: e.target.value }))} placeholder="ملاحظات إضافية..." />
                </div>
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNew(false)}>إلغاء</Button>
              <Button onClick={handleCreate} className="gap-1"><Calculator className="h-4 w-4" /> حفظ الفاتورة</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* AI Sheet */}
        <AIResultSheet
          open={showAiSheet}
          onOpenChange={setShowAiSheet}
          title="التحليل المالي الذكي — فواتير الوجبات"
          result={aiResult}
          loading={aiLoading}
        />
      </div>
    </Layout>
  )
}
