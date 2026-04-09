import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  PackageCheck, ShieldCheck, ClipboardList, TrendingUp,
  BarChart3, FileText, Truck, Filter, CheckCircle2
} from "lucide-react"
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, AreaChart, Area
} from "recharts"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

// ─── Mock Data ───
const COLORS = [
  "hsl(88, 50%, 53%)", "hsl(33, 90%, 58%)", "hsl(199, 89%, 48%)",
  "hsl(0, 84%, 60%)", "hsl(45, 95%, 60%)", "hsl(262, 52%, 55%)"
]

const mockReceivingRecords = [
  { id: "GRN-001", poNumber: "PO-2024-0145", vendor: "شركة المباني للتوريدات", items: 12, totalValue: 45600, status: "مكتمل", date: "2024-03-01", facility: "المبنى الرئيسي", matchStatus: "مطابق" },
  { id: "GRN-002", poNumber: "PO-2024-0152", vendor: "مؤسسة الأمان للأثاث", items: 8, totalValue: 32100, status: "مكتمل", date: "2024-03-03", facility: "مبنى الأكاديمية", matchStatus: "مطابق" },
  { id: "GRN-003", poNumber: "PO-2024-0158", vendor: "شركة التقنية المتقدمة", items: 5, totalValue: 78900, status: "قيد الفحص", date: "2024-03-05", facility: "المبنى الرئيسي", matchStatus: "فرق بسيط" },
  { id: "GRN-004", poNumber: "PO-2024-0161", vendor: "مؤسسة النظافة المثالية", items: 20, totalValue: 12400, status: "مكتمل", date: "2024-03-07", facility: "مبنى الخدمات", matchStatus: "مطابق" },
  { id: "GRN-005", poNumber: "PO-2024-0167", vendor: "شركة الصيانة الشاملة", items: 3, totalValue: 95200, status: "مرفوض", date: "2024-03-10", facility: "المبنى الرئيسي", matchStatus: "فرق جوهري" },
  { id: "GRN-006", poNumber: "PO-2024-0170", vendor: "مؤسسة التكييف والتبريد", items: 6, totalValue: 54300, status: "قيد الفحص", date: "2024-03-12", facility: "مبنى الأكاديمية", matchStatus: "قيد المطابقة" },
  { id: "GRN-007", poNumber: "PO-2024-0175", vendor: "شركة المباني للتوريدات", items: 15, totalValue: 28700, status: "مكتمل", date: "2024-03-14", facility: "المبنى الرئيسي", matchStatus: "مطابق" },
]

const mockPassPermits = [
  { id: "PP-001", type: "إدخال", requester: "أحمد محمد", items: "مواد تنظيف", status: "معتمد", date: "2024-03-01", facility: "المبنى الرئيسي" },
  { id: "PP-002", type: "إخراج", requester: "خالد العتيبي", items: "معدات صيانة", status: "معتمد", date: "2024-03-02", facility: "مبنى الخدمات" },
  { id: "PP-003", type: "إدخال", requester: "سعد الحربي", items: "قطع غيار تكييف", status: "قيد المراجعة", date: "2024-03-04", facility: "مبنى الأكاديمية" },
  { id: "PP-004", type: "إخراج", requester: "فهد القحطاني", items: "أجهزة إلكترونية", status: "مرفوض", date: "2024-03-06", facility: "المبنى الرئيسي" },
  { id: "PP-005", type: "إدخال", requester: "عبدالله السالم", items: "مستلزمات مكتبية", status: "معتمد", date: "2024-03-08", facility: "المبنى الرئيسي" },
  { id: "PP-006", type: "جلب", requester: "ناصر المطيري", items: "مواد بناء", status: "معتمد", date: "2024-03-10", facility: "مبنى الخدمات" },
]

const mockInventoryVariances = [
  { id: "IV-001", campaign: "جرد Q1-2024", category: "أثاث مكتبي", bookQty: 150, actualQty: 147, variance: -3, variancePct: -2.0, status: "تمت التسوية", reason: "تالف" },
  { id: "IV-002", campaign: "جرد Q1-2024", category: "أجهزة حاسب", bookQty: 85, actualQty: 85, variance: 0, variancePct: 0, status: "مطابق", reason: "-" },
  { id: "IV-003", campaign: "جرد Q1-2024", category: "معدات صيانة", bookQty: 42, actualQty: 39, variance: -3, variancePct: -7.14, status: "قيد التحقيق", reason: "مفقود" },
  { id: "IV-004", campaign: "جرد Q1-2024", category: "مستلزمات نظافة", bookQty: 200, actualQty: 195, variance: -5, variancePct: -2.5, status: "تمت التسوية", reason: "استهلاك غير موثق" },
  { id: "IV-005", campaign: "جرد Q1-2024", category: "مواد كهربائية", bookQty: 60, actualQty: 62, variance: 2, variancePct: 3.33, status: "قيد التحقيق", reason: "فائض غير مسجل" },
  { id: "IV-006", campaign: "جرد Q1-2024", category: "قطع غيار تكييف", bookQty: 35, actualQty: 33, variance: -2, variancePct: -5.71, status: "معلّق", reason: "قيد البحث" },
]

const monthlyTrend = [
  { month: "يناير", receiving: 12, permits: 8, variances: 2 },
  { month: "فبراير", receiving: 15, permits: 11, variances: 1 },
  { month: "مارس", receiving: 18, permits: 14, variances: 3 },
  { month: "أبريل", receiving: 10, permits: 9, variances: 1 },
  { month: "مايو", receiving: 22, permits: 16, variances: 4 },
  { month: "يونيو", receiving: 14, permits: 12, variances: 2 },
]

const vendorPerformance = [
  { name: "شركة المباني", onTime: 92, quality: 88, compliance: 95 },
  { name: "مؤسسة الأمان", onTime: 85, quality: 90, compliance: 88 },
  { name: "التقنية المتقدمة", onTime: 78, quality: 95, compliance: 82 },
  { name: "النظافة المثالية", onTime: 96, quality: 75, compliance: 90 },
  { name: "الصيانة الشاملة", onTime: 60, quality: 70, compliance: 65 },
]

const receivingByFacility = [
  { name: "المبنى الرئيسي", value: 45 },
  { name: "مبنى الأكاديمية", value: 25 },
  { name: "مبنى الخدمات", value: 20 },
  { name: "مبنى الإدارة", value: 10 },
]

const matchStatusData = [
  { name: "مطابق", value: 68, color: "hsl(88, 50%, 53%)" },
  { name: "فرق بسيط", value: 18, color: "hsl(33, 90%, 58%)" },
  { name: "فرق جوهري", value: 8, color: "hsl(0, 84%, 60%)" },
  { name: "قيد المطابقة", value: 6, color: "hsl(199, 89%, 48%)" },
]

const getStatusBadge = (status: string) => {
  const map: Record<string, string> = {
    "مكتمل": "bg-success/10 text-success border-success/20",
    "معتمد": "bg-success/10 text-success border-success/20",
    "مطابق": "bg-success/10 text-success border-success/20",
    "تمت التسوية": "bg-success/10 text-success border-success/20",
    "قيد الفحص": "bg-warning/10 text-warning border-warning/20",
    "قيد المراجعة": "bg-warning/10 text-warning border-warning/20",
    "قيد التحقيق": "bg-warning/10 text-warning border-warning/20",
    "قيد المطابقة": "bg-info/10 text-info border-info/20",
    "معلّق": "bg-muted text-muted-foreground border-border",
    "مرفوض": "bg-destructive/10 text-destructive border-destructive/20",
  }
  return map[status] || "bg-muted text-muted-foreground border-border"
}

const formatCurrency = (v: number) => v.toLocaleString("ar-SA") + " ر.س"

export default function SupplyChainTab() {
  const navigate = useNavigate()
  const [facilityFilter, setFacilityFilter] = useState("all")
  const [periodFilter, setPeriodFilter] = useState("all")

  const totalReceiving = mockReceivingRecords.length
  const completedReceiving = mockReceivingRecords.filter(r => r.status === "مكتمل").length
  const pendingReceiving = mockReceivingRecords.filter(r => r.status === "قيد الفحص").length
  const totalReceivingValue = mockReceivingRecords.reduce((s, r) => s + r.totalValue, 0)
  const totalPermits = mockPassPermits.length
  const approvedPermits = mockPassPermits.filter(p => p.status === "معتمد").length
  const totalVariances = mockInventoryVariances.length
  const resolvedVariances = mockInventoryVariances.filter(v => v.status === "تمت التسوية" || v.status === "مطابق").length
  const criticalVariances = mockInventoryVariances.filter(v => Math.abs(v.variancePct) > 5).length
  const matchRate = Math.round((mockReceivingRecords.filter(r => r.matchStatus === "مطابق").length / totalReceiving) * 100)

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={facilityFilter} onValueChange={setFacilityFilter}>
            <SelectTrigger className="w-[180px] text-sm"><SelectValue placeholder="كل المنشآت" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل المنشآت</SelectItem>
              <SelectItem value="المبنى الرئيسي">المبنى الرئيسي</SelectItem>
              <SelectItem value="مبنى الأكاديمية">مبنى الأكاديمية</SelectItem>
              <SelectItem value="مبنى الخدمات">مبنى الخدمات</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Select value={periodFilter} onValueChange={setPeriodFilter}>
          <SelectTrigger className="w-[150px] text-sm"><SelectValue placeholder="كل الفترات" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">كل الفترات</SelectItem>
            <SelectItem value="7d">آخر 7 أيام</SelectItem>
            <SelectItem value="30d">آخر 30 يوم</SelectItem>
            <SelectItem value="90d">آخر 3 أشهر</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="outline" size="sm" className="gap-1.5 mr-auto" onClick={() => navigate("/facilities/forms")}>
          <FileText className="h-4 w-4" />مركز النماذج
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "محاضر الاستلام", value: totalReceiving, sub: `${completedReceiving} مكتمل`, icon: PackageCheck, color: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
          { label: "قيمة التوريدات", value: formatCurrency(totalReceivingValue), sub: `${pendingReceiving} قيد الفحص`, icon: TrendingUp, color: "text-success", bg: "bg-success/10", border: "border-success/20" },
          { label: "أذونات التمرير", value: totalPermits, sub: `${approvedPermits} معتمد`, icon: ShieldCheck, color: "text-info", bg: "bg-info/10", border: "border-info/20" },
          { label: "نسبة المطابقة", value: `${matchRate}%`, sub: `${criticalVariances} فرق جوهري`, icon: ClipboardList, color: "text-warning", bg: "bg-warning/10", border: "border-warning/20" },
        ].map((kpi, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card className={cn("border-r-4", kpi.border)}>
              <CardContent className="p-4 flex items-start gap-3">
                <div className={cn("w-11 h-11 rounded-xl flex items-center justify-center shrink-0", kpi.bg)}>
                  <kpi.icon className={cn("h-5.5 w-5.5", kpi.color)} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{kpi.value}</p>
                  <p className="text-xs text-muted-foreground">{kpi.label}</p>
                  <p className="text-[10px] text-muted-foreground/70 mt-0.5">{kpi.sub}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />اتجاه العمليات الشهري
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, direction: "rtl" }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="receiving" name="محاضر استلام" stackId="1" stroke="hsl(199, 89%, 48%)" fill="hsl(199, 89%, 48%)" fillOpacity={0.3} />
                <Area type="monotone" dataKey="permits" name="أذونات تمرير" stackId="2" stroke="hsl(88, 50%, 53%)" fill="hsl(88, 50%, 53%)" fillOpacity={0.3} />
                <Area type="monotone" dataKey="variances" name="فروقات جرد" stackId="3" stroke="hsl(0, 84%, 60%)" fill="hsl(0, 84%, 60%)" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success" />حالة المطابقة الثلاثية
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={matchStatusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                  {matchStatusData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, direction: "rtl" }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap gap-2 justify-center mt-2">
              {matchStatusData.map((d, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="text-[10px] text-muted-foreground">{d.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detail Tabs */}
      <Tabs defaultValue="receiving" dir="rtl">
        <TabsList className="w-full justify-start bg-muted/30 p-1 rounded-xl">
          <TabsTrigger value="receiving" className="gap-1.5 text-xs rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <PackageCheck className="h-3.5 w-3.5" /> محاضر الاستلام ({totalReceiving})
          </TabsTrigger>
          <TabsTrigger value="permits" className="gap-1.5 text-xs rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <ShieldCheck className="h-3.5 w-3.5" /> أذونات التمرير ({totalPermits})
          </TabsTrigger>
          <TabsTrigger value="variances" className="gap-1.5 text-xs rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <ClipboardList className="h-3.5 w-3.5" /> فروقات الجرد ({totalVariances})
          </TabsTrigger>
          <TabsTrigger value="vendors" className="gap-1.5 text-xs rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <Truck className="h-3.5 w-3.5" /> أداء الموردين
          </TabsTrigger>
        </TabsList>

        {/* Receiving Tab */}
        <TabsContent value="receiving">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">رقم السند</TableHead>
                    <TableHead className="w-28">أمر الشراء</TableHead>
                    <TableHead>المورد</TableHead>
                    <TableHead className="w-20 text-center">الأصناف</TableHead>
                    <TableHead className="w-28 text-center">القيمة</TableHead>
                    <TableHead className="w-24">المنشأة</TableHead>
                    <TableHead className="w-24 text-center">المطابقة</TableHead>
                    <TableHead className="w-24 text-center">الحالة</TableHead>
                    <TableHead className="w-20">التاريخ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockReceivingRecords.map(r => (
                    <TableRow key={r.id} className="hover:bg-muted/50">
                      <TableCell className="font-mono text-xs text-primary">{r.id}</TableCell>
                      <TableCell className="font-mono text-xs">{r.poNumber}</TableCell>
                      <TableCell className="text-sm">{r.vendor}</TableCell>
                      <TableCell className="text-center text-sm">{r.items}</TableCell>
                      <TableCell className="text-center text-sm font-medium">{formatCurrency(r.totalValue)}</TableCell>
                      <TableCell className="text-xs">{r.facility}</TableCell>
                      <TableCell className="text-center"><Badge variant="outline" className={cn("text-[10px]", getStatusBadge(r.matchStatus))}>{r.matchStatus}</Badge></TableCell>
                      <TableCell className="text-center"><Badge variant="outline" className={cn("text-[10px]", getStatusBadge(r.status))}>{r.status}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Permits Tab */}
        <TabsContent value="permits">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">الرقم</TableHead>
                    <TableHead className="w-20">النوع</TableHead>
                    <TableHead>مقدم الطلب</TableHead>
                    <TableHead>الأصناف</TableHead>
                    <TableHead className="w-28">المنشأة</TableHead>
                    <TableHead className="w-24 text-center">الحالة</TableHead>
                    <TableHead className="w-24">التاريخ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockPassPermits.map(p => (
                    <TableRow key={p.id} className="hover:bg-muted/50">
                      <TableCell className="font-mono text-xs text-primary">{p.id}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-[10px]", p.type === "إدخال" ? "bg-success/10 text-success border-success/20" : p.type === "إخراج" ? "bg-warning/10 text-warning border-warning/20" : "bg-info/10 text-info border-info/20")}>
                          {p.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">{p.requester}</TableCell>
                      <TableCell className="text-sm">{p.items}</TableCell>
                      <TableCell className="text-xs">{p.facility}</TableCell>
                      <TableCell className="text-center"><Badge variant="outline" className={cn("text-[10px]", getStatusBadge(p.status))}>{p.status}</Badge></TableCell>
                      <TableCell className="text-xs text-muted-foreground">{p.date}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Variances Tab */}
        <TabsContent value="variances">
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-20">الرقم</TableHead>
                    <TableHead className="w-28">الحملة</TableHead>
                    <TableHead>الفئة</TableHead>
                    <TableHead className="w-20 text-center">دفتري</TableHead>
                    <TableHead className="w-20 text-center">فعلي</TableHead>
                    <TableHead className="w-20 text-center">الفرق</TableHead>
                    <TableHead className="w-20 text-center">النسبة</TableHead>
                    <TableHead className="w-28">السبب</TableHead>
                    <TableHead className="w-24 text-center">الحالة</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {mockInventoryVariances.map(v => (
                    <TableRow key={v.id} className="hover:bg-muted/50">
                      <TableCell className="font-mono text-xs text-primary">{v.id}</TableCell>
                      <TableCell className="text-xs">{v.campaign}</TableCell>
                      <TableCell className="text-sm">{v.category}</TableCell>
                      <TableCell className="text-center text-sm">{v.bookQty}</TableCell>
                      <TableCell className="text-center text-sm">{v.actualQty}</TableCell>
                      <TableCell className={cn("text-center text-sm font-bold", v.variance < 0 ? "text-destructive" : v.variance > 0 ? "text-success" : "text-muted-foreground")}>
                        {v.variance > 0 ? `+${v.variance}` : v.variance}
                      </TableCell>
                      <TableCell className={cn("text-center text-xs font-medium", Math.abs(v.variancePct) > 5 ? "text-destructive" : "text-muted-foreground")}>
                        {v.variancePct > 0 ? `+${v.variancePct.toFixed(1)}%` : `${v.variancePct.toFixed(1)}%`}
                      </TableCell>
                      <TableCell className="text-xs">{v.reason}</TableCell>
                      <TableCell className="text-center"><Badge variant="outline" className={cn("text-[10px]", getStatusBadge(v.status))}>{v.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          <div className="grid grid-cols-3 gap-3 mt-4">
            <Card className="border-r-4 border-success/30">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-success">{resolvedVariances}</p>
                <p className="text-xs text-muted-foreground">تمت التسوية / مطابق</p>
              </CardContent>
            </Card>
            <Card className="border-r-4 border-warning/30">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-warning">{totalVariances - resolvedVariances}</p>
                <p className="text-xs text-muted-foreground">قيد المعالجة</p>
              </CardContent>
            </Card>
            <Card className="border-r-4 border-destructive/30">
              <CardContent className="p-4 text-center">
                <p className="text-2xl font-bold text-destructive">{criticalVariances}</p>
                <p className="text-xs text-muted-foreground">فروقات جوهرية (&gt;5%)</p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Vendors Tab */}
        <TabsContent value="vendors">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">أداء الموردين — نسبة الالتزام</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={vendorPerformance} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, direction: "rtl" }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="onTime" name="الالتزام بالمواعيد" fill="hsl(199, 89%, 48%)" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="quality" name="جودة التوريد" fill="hsl(88, 50%, 53%)" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="compliance" name="الامتثال" fill="hsl(33, 90%, 58%)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">توزيع الاستلام حسب المنشأة</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={receivingByFacility} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                      {receivingByFacility.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, direction: "rtl" }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 mt-3">
                  {vendorPerformance.map((v, i) => {
                    const avg = Math.round((v.onTime + v.quality + v.compliance) / 3)
                    return (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-xs w-24 truncate">{v.name}</span>
                        <Progress value={avg} className="flex-1 h-2" />
                        <span className={cn("text-xs font-bold w-10 text-left", avg >= 85 ? "text-success" : avg >= 70 ? "text-warning" : "text-destructive")}>{avg}%</span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
