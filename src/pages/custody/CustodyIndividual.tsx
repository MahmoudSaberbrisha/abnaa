import { useState, useMemo } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import {
  Search, Eye, FileText, UserCheck, Printer, Download, User, Package, Calendar, MapPin,
  Clock, ArrowRightLeft, Shield, AlertTriangle, CheckCircle2, XCircle, TrendingUp,
  Building2, Wrench, BarChart3, Activity, ChevronLeft, ChevronRight
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { CustodyHandover, CustodyTransfer, getHandoverStatusColor, getConditionColor, formatDate } from "@/utils/custodyHelpers"
import { useCustodyHandovers, useCustodyReturns, useCustodyTransfers, useCustodyAlerts } from "@/hooks/useCustodyData"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import { toast } from "@/components/ui/sonner"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"

const COLORS = ["hsl(var(--success))", "hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--destructive))", "hsl(var(--accent))", "#6366f1"]
const container = { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

interface EmployeeCard {
  id: string; name: string; department: string; totalItems: number; activeItems: number
  returnedItems: number; transferredItems: number; damagedItems: number; items: CustodyHandover[]
  avgDays: number; complianceRate: number; transfers: CustodyTransfer[]; alerts: number
}

export default function CustodyIndividual() {
  const { data: custodyHandovers = [] } = useCustodyHandovers()
  const { data: custodyReturns = [] } = useCustodyReturns()
  const { data: custodyTransfers = [] } = useCustodyTransfers()
  const { data: custodyAlerts = [] } = useCustodyAlerts()
  const [search, setSearch] = useState("")
  const [deptFilter, setDeptFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeCard | null>(null)
  const [sortBy, setSortBy] = useState<"name" | "active" | "total" | "avg">("active")

  const departments = useMemo(() => [...new Set((custodyHandovers as any[]).map(h => h.department || h.employee_department || ""))].filter(Boolean), [custodyHandovers])

  const employees = useMemo<EmployeeCard[]>(() => {
    const hList = custodyHandovers as any[]
    const tList = custodyTransfers as any[]
    const aList = custodyAlerts as any[]
    const list = Array.from(new Set(hList.map(h => h.employee_id || h.employeeId))).filter(Boolean).map(id => {
      const items = hList.filter(h => (h.employee_id || h.employeeId) === id)
      const first = items[0]
      const activeItems = items.filter(i => i.status === "نشط")
      const avgDays = activeItems.length > 0 ? Math.round(activeItems.reduce((sum: number, h: any) => sum + Math.floor((Date.now() - new Date(h.handover_date || h.handoverDate).getTime()) / 86400000), 0) / activeItems.length) : 0
      const transfers = tList.filter(t => (t.from_employee_id || t.fromEmployeeId) === id || (t.to_employee_id || t.toEmployeeId) === id)
      const complianceRate = items.length > 0 ? Math.round((items.filter((h: any) => h.acknowledgment || h.is_acknowledged).length / items.length) * 100) : 0
      const alerts = aList.filter(a => items.some((h: any) => h.id === (a.handover_id || a.handoverId)) && !(a.is_read || a.acknowledged)).length
      return {
        id, name: first.employee_name || first.employeeName, department: first.department || first.employee_department || "",
        totalItems: items.length, activeItems: activeItems.length,
        returnedItems: items.filter((i: any) => i.status === "مُرجع").length,
        damagedItems: items.filter((i: any) => i.status === "تالف" || i.status === "مفقود").length,
        transferredItems: transfers.length, items: items as any as CustodyHandover[], avgDays, complianceRate, transfers: transfers as any as CustodyTransfer[], alerts
      }
    }).filter(e => {
      const matchSearch = !search || e.name.includes(search) || e.id.includes(search)
      const matchDept = deptFilter === "all" || e.department === deptFilter
      const matchStatus = statusFilter === "all" ||
        (statusFilter === "active" && e.activeItems > 0) ||
        (statusFilter === "alert" && e.alerts > 0) ||
        (statusFilter === "clean" && e.activeItems === 0)
      return matchSearch && matchDept && matchStatus
    })

    return list.sort((a, b) => {


      if (sortBy === "active") return b.activeItems - a.activeItems
      if (sortBy === "total") return b.totalItems - a.totalItems
      if (sortBy === "avg") return b.avgDays - a.avgDays
      return a.name.localeCompare(b.name, "ar")
    })
  }, [search, deptFilter, statusFilter, sortBy])

  const totalActive = custodyHandovers.filter(h => h.status === "نشط").length
  const totalEmployeesWithAlerts = employees.filter(e => e.alerts > 0).length
  const avgCompliance = employees.length > 0 ? Math.round(employees.reduce((s, e) => s + e.complianceRate, 0) / employees.length) : 0
  const maxCustodyEmployee = employees.length > 0 ? employees.reduce((a, b) => a.activeItems > b.activeItems ? a : b) : null

  const handlePrint = (emp: EmployeeCard) => {
    const transferRows = emp.transfers.map((t, i) =>
      `<tr><td>${i + 1}</td><td>${t.assetName}</td><td>${t.fromEmployeeName === emp.name ? "صادر" : "وارد"}</td><td>${t.fromEmployeeName === emp.name ? t.toEmployeeName : t.fromEmployeeName}</td><td>${t.reason}</td><td>${formatDate(t.transferDate)}</td><td>${t.condition}</td></tr>`
    ).join("")

    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>بطاقة عهد - ${emp.name}</title>
    <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;max-width:800px;margin:0 auto;color:#1a1a1a;font-size:11.5px}
    .header{text-align:center;border-bottom:3px double #1a365d;padding-bottom:14px;margin-bottom:20px}
    .header h2{color:#1a365d;font-size:18px;margin-bottom:4px}
    .header p{color:#888;font-size:10px}
    .info-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}
    .info-box{padding:10px;border:1px solid #e5e5e5;border-radius:6px;text-align:center;background:#fafafa}
    .info-box label{display:block;font-size:9px;color:#888;margin-bottom:3px}
    .info-box span{font-weight:700;font-size:15px;color:#1a365d}
    .info-box .green{color:#16a34a}.info-box .orange{color:#ea580c}.info-box .red{color:#dc2626}
    table{width:100%;border-collapse:collapse;margin:12px 0;font-size:11px}
    th,td{border:1px solid #ddd;padding:6px 8px;text-align:right}
    th{background:#f0f4f8;font-weight:700;font-size:10px}
    .section-title{font-size:13px;font-weight:700;color:#1a365d;margin:16px 0 8px;padding-bottom:4px;border-bottom:1px solid #e5e5e5}
    .badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:9px;font-weight:600}
    .bg-green{background:#d4edda;color:#155724}.bg-blue{background:#cce5ff;color:#004085}
    .bg-orange{background:#fff3cd;color:#856404}.bg-red{background:#f8d7da;color:#721c24}
    .compliance-bar{height:8px;background:#e5e5e5;border-radius:4px;margin-top:4px}
    .compliance-fill{height:100%;border-radius:4px;background:#16a34a}
    .workflow{display:flex;justify-content:center;gap:8px;margin:16px 0;flex-wrap:wrap}
    .workflow-step{text-align:center;padding:6px 12px;border-radius:8px;border:1px solid #ddd;font-size:9px;min-width:80px}
    .workflow-step.active{background:#1a365d;color:white;border-color:#1a365d}
    .sigs{margin-top:30px;display:grid;grid-template-columns:repeat(3,1fr);gap:30px;text-align:center}
    .sigs div{border-top:2px solid #333;padding-top:8px;font-size:10px}
    .footer{text-align:center;margin-top:20px;font-size:9px;color:#aaa;border-top:1px dashed #ddd;padding-top:8px}
    @media print{body{padding:15px}}
    </style></head><body>
    <div class="header">
      <h2>بطاقة عهد الموظف الشاملة</h2>
      <p>جمعية أبناء — نظام إدارة العُهد المؤسسية</p>
    </div>

    <div class="info-grid">
      <div class="info-box"><label>رقم الموظف</label><span>${emp.id}</span></div>
      <div class="info-box"><label>الاسم</label><span style="font-size:13px">${emp.name}</span></div>
      <div class="info-box"><label>القسم</label><span style="font-size:12px">${emp.department}</span></div>
      <div class="info-box"><label>معدل الامتثال</label><span class="${emp.complianceRate >= 80 ? 'green' : emp.complianceRate >= 50 ? 'orange' : 'red'}">${emp.complianceRate}%</span>
        <div class="compliance-bar"><div class="compliance-fill" style="width:${emp.complianceRate}%"></div></div>
      </div>
    </div>

    <div class="info-grid">
      <div class="info-box"><label>إجمالي العهد</label><span>${emp.totalItems}</span></div>
      <div class="info-box"><label>عهد نشطة</label><span class="green">${emp.activeItems}</span></div>
      <div class="info-box"><label>مُرجعة</label><span>${emp.returnedItems}</span></div>
      <div class="info-box"><label>متوسط المدة</label><span>${emp.avgDays} يوم</span></div>
    </div>

    <p class="section-title">📋 قائمة العُهد</p>
    <table>
      <tr><th>#</th><th>الأصل</th><th>النوع</th><th>الرقم التسلسلي</th><th>الموقع</th><th>تاريخ التسليم</th><th>الحالة</th><th>حالة الأصل</th><th>المدة (يوم)</th></tr>
      ${emp.items.map((h, i) => {
        const days = Math.floor((Date.now() - new Date(h.handoverDate).getTime()) / 86400000)
        return `<tr><td>${i + 1}</td><td>${h.assetName}</td><td>${h.assetType}</td><td>${h.serialNumber || "—"}</td><td>${h.location || "—"}</td><td>${formatDate(h.handoverDate)}</td><td><span class="badge ${h.status === "نشط" ? "bg-green" : h.status === "مُرجع" ? "bg-blue" : "bg-orange"}">${h.status}</span></td><td>${h.condition}</td><td>${days}</td></tr>`
      }).join("")}
    </table>

    ${emp.transfers.length > 0 ? `
    <p class="section-title">🔄 سجل التحويلات</p>
    <table>
      <tr><th>#</th><th>الأصل</th><th>الاتجاه</th><th>الطرف الآخر</th><th>السبب</th><th>التاريخ</th><th>الحالة</th></tr>
      ${transferRows}
    </table>` : ""}

    <div class="workflow">
      <div class="workflow-step active">1. تسليم العهدة</div>
      <div class="workflow-step active">2. إقرار الاستلام</div>
      <div class="workflow-step ${emp.returnedItems > 0 ? 'active' : ''}">3. إرجاع/تحويل</div>
      <div class="workflow-step ${emp.returnedItems > 0 ? 'active' : ''}">4. فحص وتوثيق</div>
      <div class="workflow-step">5. إخلاء طرف</div>
    </div>

    <div class="sigs">
      <div>توقيع الموظف<br/><small>${emp.name}</small></div>
      <div>المشرف المباشر</div>
      <div>إدارة الأصول والعُهد</div>
    </div>
    <p class="footer">طُبع بتاريخ ${new Date().toLocaleDateString("ar-SA")} — ${new Date().toLocaleTimeString("ar-SA")} — نظام إدارة العُهد المؤسسية — جمعية أبناء</p>
    </body></html>`
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(html); w.document.close(); w.print()
  }

  const exportCSV = () => {
    const headers = "رقم الموظف,الاسم,القسم,عهد نشطة,مُرجعة,تحويلات,تالف/مفقود,إجمالي,متوسط المدة,الامتثال%,تنبيهات\n"
    const rows = employees.map(e =>
      `${e.id},${e.name},${e.department},${e.activeItems},${e.returnedItems},${e.transferredItems},${e.damagedItems},${e.totalItems},${e.avgDays},${e.complianceRate},${e.alerts}`
    ).join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "employee_custody_cards.csv"; link.click()
    toast.success("تم التصدير")
  }

  const getEmployeeTransfers = (emp: EmployeeCard) => {


    return (custodyTransfers as any[]).filter(t => (t.from_employee_id || t.fromEmployeeId) === emp.id || (t.to_employee_id || t.toEmployeeId) === emp.id)
  }

  const getEmployeeReturns = (emp: EmployeeCard) => {
    return (custodyReturns as any[]).filter(r => emp.items.some(h => h.id === (r.handover_id || r.handoverId)))
  }

  const getEmployeeAlerts = (emp: EmployeeCard) => {
    return (custodyAlerts as any[]).filter(a => emp.items.some(h => h.id === (a.handover_id || a.handoverId)))
  }

  return (
    <Layout title="سجل العهد الفردي" subtitle="بطاقة عهد شاملة لكل موظف مع تتبع التحويلات والمدة والامتثال">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible">
        {/* KPIs */}
        <motion.div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" variants={item}>
          <StatCard title="إجمالي الموظفين" value={employees.length} icon={UserCheck} variant="blue" />
          <StatCard title="عهد نشطة" value={totalActive} icon={Package} variant="green" />
          <StatCard title="تحويلات" value={custodyTransfers.length} icon={ArrowRightLeft} variant="yellow" />
          <StatCard title="موظفين بتنبيهات" value={totalEmployeesWithAlerts} icon={AlertTriangle} variant="peach" />
          <StatCard title="معدل الامتثال" value={`${avgCompliance}%`} icon={Shield} variant="green" />
          <StatCard title="أعلى عُهد" value={maxCustodyEmployee ? maxCustodyEmployee.activeItems : 0} icon={TrendingUp} variant="blue" />
        </motion.div>

        {/* Filters */}
        <motion.div variants={item} className="flex flex-wrap gap-2 items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center flex-1">
            <div className="relative max-w-xs flex-1 min-w-[180px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالاسم أو الرقم..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="القسم" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأقسام</SelectItem>
                {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="active">لديه عهد نشطة</SelectItem>
                <SelectItem value="alert">لديه تنبيهات</SelectItem>
                <SelectItem value="clean">بدون عهد نشطة</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
              <SelectTrigger className="w-[130px]"><SelectValue placeholder="ترتيب" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">الأكثر عهداً</SelectItem>
                <SelectItem value="total">الأكثر إجمالياً</SelectItem>
                <SelectItem value="avg">الأطول مدة</SelectItem>
                <SelectItem value="name">الاسم</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5"><Download className="h-3.5 w-3.5" /> تصدير</Button>
        </motion.div>

        {/* Employee Table */}
        <motion.div variants={item}>
          <Card className="shadow-sm"><CardContent className="pt-5">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right text-xs">رقم الموظف</TableHead>
                <TableHead className="text-right text-xs">الاسم</TableHead>
                <TableHead className="text-right text-xs">القسم</TableHead>
                <TableHead className="text-right text-xs">نشطة</TableHead>
                <TableHead className="text-right text-xs">مُرجعة</TableHead>
                <TableHead className="text-right text-xs">تحويلات</TableHead>
                <TableHead className="text-right text-xs">متوسط المدة</TableHead>
                <TableHead className="text-right text-xs">الامتثال</TableHead>
                <TableHead className="text-right text-xs">تنبيهات</TableHead>
                <TableHead className="text-right text-xs">إجراءات</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {employees.length === 0 && (
                  <TableRow><TableCell colSpan={10} className="text-center py-10 text-muted-foreground">لا توجد نتائج</TableCell></TableRow>
                )}
                {employees.map((e, i) => (
                  <motion.tr key={e.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                    className="border-b transition-colors hover:bg-muted/50 cursor-pointer" onClick={() => setSelectedEmployee(e)}>
                    <TableCell className="font-mono text-primary text-xs">{e.id}</TableCell>
                    <TableCell className="font-medium text-sm">{e.name}</TableCell>
                    <TableCell className="text-xs">{e.department}</TableCell>
                    <TableCell><Badge className="bg-success/15 text-success text-[10px]">{e.activeItems}</Badge></TableCell>
                    <TableCell><Badge variant="secondary" className="text-[10px]">{e.returnedItems}</Badge></TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px]">{e.transferredItems}</Badge></TableCell>
                    <TableCell className="text-xs">{e.avgDays > 0 ? `${e.avgDays} يوم` : "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <Progress value={e.complianceRate} className="h-1.5 w-12" />
                        <span className="text-[10px] font-medium">{e.complianceRate}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {e.alerts > 0 ? <Badge variant="destructive" className="text-[10px]">{e.alerts}</Badge> : <span className="text-xs text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-0.5" onClick={ev => ev.stopPropagation()}>
                        <Button size="icon" variant="ghost" onClick={() => setSelectedEmployee(e)}><Eye className="h-3.5 w-3.5" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => handlePrint(e)}><Printer className="h-3.5 w-3.5" /></Button>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </motion.div>
      </motion.div>

      {/* Employee Detail Sheet */}
      <Sheet open={!!selectedEmployee} onOpenChange={() => setSelectedEmployee(null)}>
        <SheetContent side="left" className="w-[520px] overflow-y-auto p-0">
          {selectedEmployee && (
            <div className="flex flex-col h-full">
              <div className="p-6 pb-0">
                <SheetHeader><SheetTitle className="text-right text-base">بطاقة عهد — {selectedEmployee.name}</SheetTitle></SheetHeader>
              </div>

              {/* Employee Info Card */}
              <div className="px-6 mt-3">
                <Card className="bg-muted/30 border-dashed">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold">{selectedEmployee.name}</p>
                        <p className="text-[10px] text-muted-foreground">{selectedEmployee.department} — {selectedEmployee.id}</p>
                      </div>
                      <div className="text-left">
                        <p className={`text-lg font-bold ${selectedEmployee.complianceRate >= 80 ? "text-success" : selectedEmployee.complianceRate >= 50 ? "text-warning" : "text-destructive"}`}>{selectedEmployee.complianceRate}%</p>
                        <p className="text-[9px] text-muted-foreground">امتثال</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2 mt-3">
                      <div className="text-center p-1.5 rounded bg-background border">
                        <p className="text-sm font-bold text-primary">{selectedEmployee.totalItems}</p>
                        <p className="text-[8px] text-muted-foreground">إجمالي</p>
                      </div>
                      <div className="text-center p-1.5 rounded bg-background border">
                        <p className="text-sm font-bold text-success">{selectedEmployee.activeItems}</p>
                        <p className="text-[8px] text-muted-foreground">نشطة</p>
                      </div>
                      <div className="text-center p-1.5 rounded bg-background border">
                        <p className="text-sm font-bold">{selectedEmployee.returnedItems}</p>
                        <p className="text-[8px] text-muted-foreground">مُرجعة</p>
                      </div>
                      <div className="text-center p-1.5 rounded bg-background border">
                        <p className="text-sm font-bold text-warning">{selectedEmployee.transferredItems}</p>
                        <p className="text-[8px] text-muted-foreground">تحويلات</p>
                      </div>
                      <div className="text-center p-1.5 rounded bg-background border">
                        <p className="text-sm font-bold text-primary">{selectedEmployee.avgDays}</p>
                        <p className="text-[8px] text-muted-foreground">يوم</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Tabs */}
              <div className="flex-1 px-6 mt-3">
                <Tabs defaultValue="items" className="space-y-3">
                  <TabsList className="w-full">
                    <TabsTrigger value="items" className="flex-1 text-[10px]">العهد ({selectedEmployee.items.length})</TabsTrigger>
                    <TabsTrigger value="transfers" className="flex-1 text-[10px]">التحويلات ({selectedEmployee.transfers.length})</TabsTrigger>
                    <TabsTrigger value="timeline" className="flex-1 text-[10px]">الجدول الزمني</TabsTrigger>
                    <TabsTrigger value="stats" className="flex-1 text-[10px]">إحصائيات</TabsTrigger>
                    <TabsTrigger value="alerts" className="flex-1 text-[10px]">التنبيهات</TabsTrigger>
                  </TabsList>

                  {/* Items Tab */}
                  <TabsContent value="items" className="space-y-2 max-h-[50vh] overflow-y-auto">
                    {selectedEmployee.items.map(h => {
                      const days = Math.floor((Date.now() - new Date(h.handoverDate).getTime()) / 86400000)
                      return (
                        <motion.div key={h.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                          className="p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono text-[10px] text-primary">{h.id}</span>
                            <Badge className={`${getHandoverStatusColor(h.status)} text-[9px]`}>{h.status}</Badge>
                          </div>
                          <p className="text-sm font-medium">{h.assetName}</p>
                          <div className="flex gap-2 mt-1.5 flex-wrap">
                            <Badge variant="outline" className="text-[9px]">{h.assetType}</Badge>
                            {h.serialNumber && <Badge variant="outline" className="text-[9px]">SN: {h.serialNumber}</Badge>}
                            <Badge className={`${getConditionColor(h.condition)} text-[9px]`}>{h.condition}</Badge>
                          </div>
                          <div className="flex gap-3 mt-1.5 text-[10px] text-muted-foreground">
                            {h.location && <span className="flex items-center gap-0.5"><MapPin className="h-2.5 w-2.5" /> {h.location}</span>}
                            <span className="flex items-center gap-0.5"><Calendar className="h-2.5 w-2.5" /> {formatDate(h.handoverDate)}</span>
                            {h.status === "نشط" && <span className="flex items-center gap-0.5"><Clock className="h-2.5 w-2.5" /> {days} يوم</span>}
                          </div>
                          {h.approvedBy && <p className="text-[9px] text-muted-foreground mt-1">اعتمد: {h.approvedBy}</p>}
                        </motion.div>
                      )
                    })}
                  </TabsContent>

                  {/* Transfers Tab */}
                  <TabsContent value="transfers" className="space-y-2 max-h-[50vh] overflow-y-auto">
                    {getEmployeeTransfers(selectedEmployee).length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">لا توجد تحويلات</p>
                    ) : getEmployeeTransfers(selectedEmployee).map(t => {
                      const isOutgoing = (t as any).from_employee_id === selectedEmployee.id || (t as any).fromEmployeeId === selectedEmployee.id
                      return (
                        <div key={t.id} className="p-3 rounded-lg border">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-mono text-[10px] text-primary">{t.id}</span>
                            <Badge variant={isOutgoing ? "destructive" : "default"} className="text-[9px]">
                              {isOutgoing ? "صادر" : "وارد"}
                            </Badge>
                          </div>
                          <p className="text-sm font-medium">{(t as any).asset_name || (t as any).assetName}</p>
                          <div className="flex items-center gap-2 mt-1.5 text-xs">
                            <span className={isOutgoing ? "text-destructive" : "text-muted-foreground"}>{(t as any).from_employee_name || (t as any).fromEmployeeName}</span>
                            <ArrowRightLeft className="h-3 w-3 text-muted-foreground" />
                            <span className={!isOutgoing ? "text-success" : "text-muted-foreground"}>{(t as any).to_employee_name || (t as any).toEmployeeName}</span>
                          </div>
                          <div className="flex gap-2 mt-1.5 flex-wrap">
                            <Badge variant="outline" className="text-[9px]">{t.reason}</Badge>
                            <Badge className={`${getConditionColor(t.condition)} text-[9px]`}>{t.condition}</Badge>
                            <span className="text-[9px] text-muted-foreground">{formatDate(t.transferDate)}</span>
                          </div>
                          {t.notes && <p className="text-[9px] text-muted-foreground mt-1">{t.notes}</p>}
                        </div>
                      )
                    })}
                  </TabsContent>

                  {/* Timeline Tab */}
                  <TabsContent value="timeline" className="max-h-[50vh] overflow-y-auto">
                    <div className="space-y-0">
                      {(() => {
                        const events: { date: string; type: string; title: string; detail: string; color: string }[] = []
                        selectedEmployee.items.forEach(h => {
                          events.push({ date: h.handoverDate, type: "تسليم", title: h.assetName, detail: `${h.assetType} — ${h.condition}`, color: "bg-success" })
                        })
                        getEmployeeReturns(selectedEmployee).forEach(r => {
                          events.push({ date: r.returnDate, type: "إرجاع", title: r.assetName, detail: `${r.conditionBefore} → ${r.conditionAfter}`, color: "bg-primary" })
                        })
                        getEmployeeTransfers(selectedEmployee).forEach(t => {
                          const dir = t.fromEmployeeId === selectedEmployee.id ? "صادر" : "وارد"
                          events.push({ date: t.transferDate, type: `تحويل ${dir}`, title: t.assetName, detail: t.reason, color: "bg-warning" })
                        })
                        return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((ev, i) => (
                          <div key={i} className="flex gap-3 pb-3">
                            <div className="flex flex-col items-center">
                              <div className={`w-3 h-3 rounded-full ${ev.color} shrink-0`} />
                              {i < events.length - 1 && <div className="w-0.5 flex-1 bg-border" />}
                            </div>
                            <div className="pb-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-[9px]">{ev.type}</Badge>
                                <span className="text-[9px] text-muted-foreground">{formatDate(ev.date)}</span>
                              </div>
                              <p className="text-sm font-medium mt-0.5">{ev.title}</p>
                              <p className="text-[10px] text-muted-foreground">{ev.detail}</p>
                            </div>
                          </div>
                        ))
                      })()}
                    </div>
                  </TabsContent>

                  {/* Stats Tab */}
                  <TabsContent value="stats" className="space-y-4">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={Object.entries(
                            selectedEmployee.items.reduce((acc, h) => { acc[h.assetType] = (acc[h.assetType] || 0) + 1; return acc }, {} as Record<string, number>)
                          ).map(([name, value]) => ({ name, value }))}
                          cx="50%" cy="50%" outerRadius={65} innerRadius={25} dataKey="value"
                        >
                          {selectedEmployee.items.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip /><Legend wrapperStyle={{ fontSize: 10 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <ResponsiveContainer width="100%" height={150}>
                      <BarChart data={Object.entries(
                        selectedEmployee.items.reduce((acc, h) => { acc[h.status] = (acc[h.status] || 0) + 1; return acc }, {} as Record<string, number>)
                      ).map(([name, value]) => ({ name, value }))}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </TabsContent>

                  {/* Alerts Tab */}
                  <TabsContent value="alerts" className="space-y-2 max-h-[50vh] overflow-y-auto">
                    {(() => {
                      const empAlerts = getEmployeeAlerts(selectedEmployee)
                      if (empAlerts.length === 0) return <p className="text-sm text-muted-foreground text-center py-8">✓ لا توجد تنبيهات</p>
                      return empAlerts.map(a => (
                        <div key={a.id} className={`p-3 rounded-lg border ${a.severity === "عالي" ? "bg-destructive/5 border-destructive/20" : a.severity === "متوسط" ? "bg-warning/5 border-warning/20" : "bg-muted/50"}`}>
                          <div className="flex items-center justify-between mb-1">
                            <Badge variant="outline" className="text-[9px]">{a.type}</Badge>
                            <Badge variant={a.severity === "عالي" ? "destructive" : "outline"} className="text-[9px]">{a.severity}</Badge>
                          </div>
                          <p className="text-sm font-medium">{a.assetName}</p>
                          <p className="text-[10px] text-muted-foreground">{a.message}</p>
                          <p className="text-[9px] text-muted-foreground mt-1">{formatDate(a.dueDate)}</p>
                          {a.escalated && <Badge variant="destructive" className="text-[9px] mt-1">مُصعّد إلى: {a.escalatedTo}</Badge>}
                        </div>
                      ))
                    })()}
                  </TabsContent>
                </Tabs>
              </div>

              {/* Actions */}
              <div className="p-6 pt-3 space-y-2 border-t mt-3">
                <Button className="w-full gap-2" variant="outline" onClick={() => handlePrint(selectedEmployee)}>
                  <Printer className="h-4 w-4" /> طباعة البطاقة الرسمية الشاملة
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <CustodyAIPanel context={`سجل فردي: ${employees.length} موظف, عهد نشطة: ${totalActive}, تحويلات: ${custodyTransfers.length}, معدل امتثال: ${avgCompliance}%, موظفين بتنبيهات: ${totalEmployeesWithAlerts}. ${selectedEmployee ? `الموظف المحدد: ${selectedEmployee.name} - ${selectedEmployee.activeItems} عهد نشطة - ${selectedEmployee.complianceRate}% امتثال - ${selectedEmployee.avgDays} يوم متوسط - ${selectedEmployee.alerts} تنبيهات` : ""}`} />
      </Layout>
  )
}
