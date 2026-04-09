import { useState, useMemo, useCallback } from "react"
import { useSearchParams } from "react-router-dom"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import AdvancedKPIPanel from "@/components/procurement/AdvancedKPIPanel"
import SupplyChainTab from "@/components/procurement/SupplyChainTab"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import {
  DollarSign, ClipboardList, ShoppingBag, FileCheck, Truck, Clock, Scale, TrendingDown,
  CalendarIcon, BarChart3, AlertTriangle, Star, Package
} from "lucide-react"
import { formatCurrency, formatDate, type Requisition, type PurchaseOrder, type VendorContract, type ThreeWayMatch } from "@/utils/procurementHelpers"
import { usePurchaseRequisitions, usePurchaseOrders, useContracts, useGoodsReceipts } from "@/hooks/useProcurementData"
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts"
import { useNavigate } from "react-router-dom"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--success))", "hsl(var(--destructive))", "hsl(var(--accent))"]

const aiActions: AIQuickAction[] = [
  { id: "forecast", label: "توقعات الإنفاق", icon: TrendingDown, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل بيانات المشتريات وقدم توقعات الإنفاق للربع القادم مع توصيات لتحسين الكفاءة" },
  { id: "risk", label: "تحليل المخاطر", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حدد المخاطر الرئيسية في سلسلة التوريد الحالية وقدم خطة تخفيف" },
  { id: "vendor", label: "أداء الموردين", icon: Star, color: "text-success", bgColor: "bg-success/10", prompt: "قيّم أداء الموردين الحاليين وحدد فرص التحسين والتفاوض" },
  { id: "executive", label: "ملخص تنفيذي", icon: BarChart3, color: "text-accent-foreground", bgColor: "bg-accent/10", prompt: "أعد ملخصاً تنفيذياً شاملاً لأداء إدارة المشتريات" },
]

export default function ProcurementDashboard() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") || "overview"

  const { data: dbReqs = [] } = usePurchaseRequisitions()
  const { data: dbPOs = [] } = usePurchaseOrders()
  const { data: dbContracts = [] } = useContracts()
  const { data: dbGRNs = [] } = useGoodsReceipts()

  // Map DB rows to UI-compatible objects
  const mockRequisitions = useMemo(() => dbReqs.map((r: any) => ({
    id: r.pr_number || r.id,
    title: r.title || "",
    department: r.department || "",
    requester: r.requester || "",
    priority: r.priority || "عادي",
    status: r.status || "مسودة",
    category: r.category || "تشغيلي",
    justification: r.justification || "",
    createdAt: r.created_at || "",
    approvalStage: r.approval_stage || "معد",
    totalEstimate: r.total_estimate || 0,
    items: (r.items as any[]) || [],
  })), [dbReqs])

  const mockPurchaseOrders = useMemo(() => dbPOs.map((o: any) => ({
    id: o.po_number || o.id,
    requisitionId: o.pr_id || "",
    vendor: o.vendor || "",
    items: (o.items as any[]) || [],
    status: o.status || "مسودة",
    totalAmount: o.total_amount || 0,
    createdAt: o.created_at || "",
    expectedDelivery: o.expected_delivery || "",
    actualDelivery: o.actual_delivery || undefined,
    paymentTerms: o.payment_terms || "",
    approvedBy: o.approved_by || "",
    category: o.category || "تشغيلي",
    otdStatus: o.otd_status || undefined,
  })), [dbPOs])

  const mockContracts = useMemo(() => dbContracts.map((c: any) => ({
    id: c.contract_number || c.id,
    vendor: c.vendor || "",
    type: c.type || "أخرى",
    startDate: c.start_date || "",
    endDate: c.end_date || "",
    value: c.value || 0,
    status: c.status || "نشط",
    rating: c.rating || 0,
    contactPerson: c.contact_person || "",
    phone: c.phone || "",
    scope: c.scope || "",
    paymentSchedule: (c.payment_schedule as any[]) || [],
    penalties: (c.penalties as any[]) || [],
    guaranteeAmount: c.guarantee_amount || 0,
    guaranteeType: c.guarantee_type || "بدون ضمان",
    linkedPOs: (c.linked_pos as any[]) || [],
    renewalHistory: (c.renewal_history as any[]) || [],
  })), [dbContracts])

  const mockThreeWayMatches: ThreeWayMatch[] = []

  const [filterDept, setFilterDept] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()

  const filteredReqs = useMemo(() => mockRequisitions.filter(r => {
    if (filterDept !== "all" && r.department !== filterDept) return false
    if (dateFrom && new Date(r.createdAt) < dateFrom) return false
    if (dateTo && new Date(r.createdAt) > dateTo) return false
    return true
  }), [filterDept, dateFrom, dateTo])

  const filteredPOs = useMemo(() => mockPurchaseOrders.filter(o => {
    if (dateFrom && new Date(o.createdAt) < dateFrom) return false
    if (dateTo && new Date(o.createdAt) > dateTo) return false
    return true
  }), [dateFrom, dateTo])

  const totalSpend = filteredPOs.reduce((s, o) => s + o.totalAmount, 0)
  const activeReqs = filteredReqs.filter(r => r.status === "بانتظار المراجعة").length
  const activePOs = filteredPOs.filter(o => o.status === "صادر").length
  const otdOrders = filteredPOs.filter(o => o.otdStatus)
  const otdRate = otdOrders.length ? Math.round(otdOrders.filter(o => o.otdStatus === "في الموعد" || o.otdStatus === "مبكر").length / otdOrders.length * 100) : 0
  const threeWayRate = mockThreeWayMatches.length ? Math.round(mockThreeWayMatches.filter(m => m.overallStatus === "مطابق").length / mockThreeWayMatches.length * 100) : 0
  const cycleData = filteredPOs.filter(o => o.actualDelivery).map(o => Math.round((new Date(o.actualDelivery!).getTime() - new Date(o.createdAt).getTime()) / 86400000))
  const avgCycle = cycleData.length ? Math.round(cycleData.reduce((a, b) => a + b, 0) / cycleData.length) : 0
  const totalEstimate = filteredReqs.filter(r => ["محول لأمر شراء", "معتمد"].includes(r.status)).reduce((s, r) => s + r.totalEstimate, 0)
  const savings = totalEstimate - totalSpend
  const activeContracts = mockContracts.filter(c => c.status === "نشط").length

  const statusData = [
    { name: "معتمد", value: filteredReqs.filter(r => r.status === "معتمد").length },
    { name: "بانتظار", value: filteredReqs.filter(r => r.status === "بانتظار المراجعة").length },
    { name: "محول لأمر شراء", value: filteredReqs.filter(r => r.status === "محول لأمر شراء").length },
    { name: "مسودة", value: filteredReqs.filter(r => r.status === "مسودة").length },
  ]

  const deptData = Array.from(new Set(mockRequisitions.map(r => r.department))).map(dept => ({
    department: dept, value: filteredReqs.filter(r => r.department === dept).reduce((s, r) => s + r.totalEstimate, 0)
  })).filter(d => d.value > 0)

  const vendorData = mockContracts.map(c => ({
    vendor: c.vendor.length > 15 ? c.vendor.substring(0, 15) + "..." : c.vendor,
    rating: c.rating, value: c.value / 1000
  }))

  const monthlySpend = [
    { month: "يناير", value: 45000 }, { month: "فبراير", value: 62000 },
    { month: "مارس", value: totalSpend }, { month: "أبريل", value: 0 },
  ]

  const quickLinks = [
    { label: "طلب احتياج جديد", url: "/procurement/requisitions", icon: ClipboardList },
    { label: "أوامر الشراء", url: "/procurement/orders", icon: ShoppingBag },
    { label: "العقود", url: "/procurement/contracts", icon: FileCheck },
    { label: "الاستلام", url: "/procurement/receiving", icon: Truck },
    { label: "الاعتمادات", url: "/procurement/approvals", icon: Scale },
    { label: "التقارير", url: "/procurement/reports", icon: BarChart3 },
  ]

  const buildContext = useCallback((actionId: string) => {
    return `إجمالي الإنفاق: ${formatCurrency(totalSpend)}\nالطلبات النشطة: ${activeReqs}\nأوامر الشراء: ${activePOs}\nنسبة OTD: ${otdRate}%\n3-Way Match: ${threeWayRate}%\nCycle Time: ${avgCycle} يوم\nالوفورات: ${formatCurrency(savings)}\nالعقود النشطة: ${activeContracts}\nعدد الموردين: ${mockContracts.length}\nتوزيع الطلبات: ${statusData.map(s => `${s.name}: ${s.value}`).join(", ")}`
  }, [totalSpend, activeReqs, activePOs, otdRate, threeWayRate, avgCycle, savings, activeContracts])

  const expiringContracts = mockContracts.filter(c => {
    const daysLeft = Math.round((new Date(c.endDate).getTime() - Date.now()) / 86400000)
    return daysLeft > 0 && daysLeft <= 90
  })

  return (
    <Layout title="لوحة تحكم المشتريات والإمداد" subtitle="نظرة شاملة على عمليات المشتريات وسلسلة الإمداد">
      <div className="space-y-6">
        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setSearchParams({ tab: v })} dir="rtl">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="overview" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              نظرة عامة
            </TabsTrigger>
            <TabsTrigger value="supply-chain" className="gap-2">
              <Package className="h-4 w-4" />
              سلسلة الإمداد
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <motion.div className="space-y-6" initial="hidden" animate="visible" variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}>
              {/* Filters */}
              <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } }} className="flex flex-wrap items-center gap-3">
                <Select value={filterDept} onValueChange={setFilterDept}>
                  <SelectTrigger className="w-[180px]"><SelectValue placeholder="القسم" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأقسام</SelectItem>
                    {Array.from(new Set(mockRequisitions.map(r => r.department))).map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-[160px] justify-start text-right", !dateFrom && "text-muted-foreground")}>
                      <CalendarIcon className="ml-2 h-4 w-4" />{dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من تاريخ"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" /></PopoverContent>
                </Popover>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-[160px] justify-start text-right", !dateTo && "text-muted-foreground")}>
                      <CalendarIcon className="ml-2 h-4 w-4" />{dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى تاريخ"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" /></PopoverContent>
                </Popover>
                {(dateFrom || dateTo || filterDept !== "all") && (
                  <Button variant="ghost" size="sm" onClick={() => { setDateFrom(undefined); setDateTo(undefined); setFilterDept("all") }}>مسح الفلاتر</Button>
                )}
              </motion.div>

              {/* KPIs */}
              <motion.div variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                {[
                  { title: "إجمالي الإنفاق", value: formatCurrency(totalSpend), icon: DollarSign, variant: "blue" as const, trend: { value: "+12%", isPositive: true } },
                  { title: "طلبات نشطة", value: activeReqs, icon: ClipboardList, variant: "yellow" as const },
                  { title: "أوامر شراء", value: activePOs, icon: ShoppingBag, variant: "green" as const },
                  { title: "نسبة OTD", value: `${otdRate}%`, icon: Truck, variant: (otdRate >= 80 ? "green" : "yellow") as "green" | "yellow", trend: { value: otdRate >= 80 ? "ممتاز" : "تحسين", isPositive: otdRate >= 80 } },
                  { title: "3-Way Match", value: `${threeWayRate}%`, icon: Scale, variant: "green" as const, trend: { value: threeWayRate >= 80 ? "مطابق" : "فروقات", isPositive: threeWayRate >= 80 } },
                  { title: "Cycle Time", value: `${avgCycle} يوم`, icon: Clock, variant: "blue" as const },
                  { title: "وفورات VFM", value: formatCurrency(savings), icon: TrendingDown, variant: "green" as const, trend: { value: `${((savings / Math.max(totalEstimate, 1)) * 100).toFixed(0)}%`, isPositive: savings > 0 } },
                  { title: "عقود نشطة", value: activeContracts, icon: FileCheck, variant: "peach" as const },
                ].map((card, i) => (
                  <motion.div key={i} variants={{ hidden: { opacity: 0, y: 30, scale: 0.9 }, visible: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 20 } } }}>
                    <StatCard {...card} />
                  </motion.div>
                ))}
              </motion.div>

              <AdvancedKPIPanel filteredPOs={filteredPOs} filteredReqs={filteredReqs} contracts={mockContracts} threeWayMatches={mockThreeWayMatches} ncrs={[]} totalSpend={totalSpend} totalEstimate={totalEstimate} />

              {/* Quick Links */}
              <motion.div variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.05 } } }} className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                {quickLinks.map(link => (
                  <motion.button key={link.url} variants={{ hidden: { opacity: 0, scale: 0.85 }, visible: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 24 } } }} whileHover={{ y: -4, boxShadow: "0 8px 25px -5px hsl(88 50% 53% / 0.2)" }} whileTap={{ scale: 0.97 }} onClick={() => navigate(link.url)} className="group relative h-auto py-5 flex flex-col items-center gap-2.5 rounded-xl border bg-card overflow-hidden transition-colors duration-300 hover:border-primary/30">
                    <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="relative w-10 h-10 rounded-xl bg-primary/10 grid place-items-center transition-all duration-300 group-hover:bg-primary group-hover:scale-110 group-hover:shadow-md">
                      <link.icon className="h-5 w-5 text-primary transition-colors duration-300 group-hover:text-primary-foreground" />
                    </div>
                    <span className="relative text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300">{link.label}</span>
                  </motion.button>
                ))}
              </motion.div>

              {/* Expiring Contracts */}
              {expiringContracts.length > 0 && (
                <motion.div variants={{ hidden: { opacity: 0, x: -20 }, visible: { opacity: 1, x: 0, transition: { duration: 0.5 } } }}>
                  <Card className="border-warning/30 bg-warning/5">
                    <CardContent className="pt-4">
                      <h3 className="font-bold text-sm mb-2 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" />عقود قريبة من الانتهاء ({expiringContracts.length})</h3>
                      <div className="flex flex-wrap gap-2">
                        {expiringContracts.map(c => (
                          <Badge key={c.id} variant="outline" className="border-warning/50 text-warning cursor-pointer" onClick={() => navigate("/procurement/contracts")}>
                            {c.vendor} — ينتهي {formatDate(c.endDate)}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}

              {/* Charts */}
              <motion.div variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.12 } } }} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {[
                  { title: "اتجاه الإنفاق الشهري", chart: (
                    <ResponsiveContainer width="100%" height={250}>
                      <AreaChart data={monthlySpend}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="month" />
                        <YAxis tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Area type="monotone" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  )},
                  { title: "حالة الطلبات", chart: (
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                          {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Legend />
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  )},
                  { title: "الإنفاق حسب القسم", chart: (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={deptData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
                        <YAxis type="category" dataKey="department" width={120} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )},
                  { title: "تقييم الموردين", chart: (
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={vendorData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="vendor" />
                        <YAxis yAxisId="left" />
                        <YAxis yAxisId="right" orientation="right" />
                        <Tooltip />
                        <Legend />
                        <Bar yAxisId="left" dataKey="rating" name="التقييم" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
                        <Bar yAxisId="right" dataKey="value" name="القيمة (ألف)" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )},
                ].map((item, i) => (
                  <motion.div key={i} variants={{ hidden: { opacity: 0, y: 40 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } } }}>
                    <Card>
                      <CardHeader><CardTitle className="text-base">{item.title}</CardTitle></CardHeader>
                      <CardContent>{item.chart}</CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>

              {/* AI Panel */}
              <motion.div variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.5 } } }}>
                <PageAIAnalysisPanel title="تحليلات المشتريات الذكية" actions={aiActions} buildContext={buildContext} />
              </motion.div>
            </motion.div>
          </TabsContent>

          {/* Supply Chain Tab */}
          <TabsContent value="supply-chain">
            <SupplyChainTab />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  )
}
