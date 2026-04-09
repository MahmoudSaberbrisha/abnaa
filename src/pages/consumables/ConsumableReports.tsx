import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { PieChart as PieIcon, BarChart3, Download, TrendingUp, DollarSign, Calendar, Layers, Users, Building2, Printer } from "lucide-react"
import { formatCurrency, CONSUMABLE_CATEGORIES } from "@/utils/consumableHelpers"
import { useConsumables, useDispenseRequests, useConsumptionRecords, useReorderAlertsConsumables } from "@/hooks/useConsumablesData"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import ConsumablesAIPanel from "@/components/consumables/ConsumablesAIPanel"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--destructive))", "hsl(var(--success))"]

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function ConsumableReports() {
  const [showAI, setShowAI] = useState(false)
  const [period, setPeriod] = useState("all")
  const [categoryFilter, setCategoryFilter] = useState("all")

  const { data: allConsumables = [] } = useConsumables()
  const { data: allDispenseRequests = [] } = useDispenseRequests()
  const { data: allConsumptionRecords = [] } = useConsumptionRecords()
  const { data: allReorderAlerts = [] } = useReorderAlertsConsumables()

  const filtered = useMemo(() => {
    if (categoryFilter === "all") return allConsumables
    return allConsumables.filter(c => c.category === categoryFilter)
  }, [categoryFilter])

  const totalValue = filtered.reduce((s, c) => s + c.currentStock * c.unitCost, 0)
  const totalMonthly = filtered.reduce((s, c) => s + c.monthlyRate * c.unitCost, 0)
  const dispensedRequests = allDispenseRequests.filter(r => r.status === "مصروف")

  const categoryData = Object.entries(
    filtered.reduce((acc, c) => { acc[c.category] = (acc[c.category] || 0) + c.currentStock * c.unitCost; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))

  const supplierData = Object.entries(
    filtered.reduce((acc, c) => { acc[c.supplier] = (acc[c.supplier] || 0) + c.currentStock * c.unitCost; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name: name.length > 15 ? name.slice(0, 15) + "..." : name, value }))

  const stockHealth = [
    { name: "كافي", value: filtered.filter(c => c.currentStock > c.reorderLevel * 1.5).length, fill: "hsl(var(--success))" },
    { name: "قريب من ROP", value: filtered.filter(c => c.currentStock > c.reorderLevel && c.currentStock <= c.reorderLevel * 1.5).length, fill: "hsl(var(--warning))" },
    { name: "تحت ROP", value: filtered.filter(c => c.currentStock <= c.reorderLevel).length, fill: "hsl(var(--destructive))" },
  ]

  const topConsumed = [...filtered].sort((a, b) => b.monthlyRate * b.unitCost - a.monthlyRate * a.unitCost).slice(0, 5)
    .map(c => ({ name: c.name, value: c.monthlyRate * c.unitCost }))

  // Department cost report
  const deptCostData = Object.entries(
    dispensedRequests.reduce((acc, r) => {
      const c = allConsumables.find(c => c.id === r.consumableId)
      acc[r.department] = (acc[r.department] || 0) + r.quantity * (c?.unitCost || 0)
      return acc
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)

  const exportReport = (type: string) => {
    let headers = "", rows = ""
    if (type === "detailed") {
      headers = "الصنف,الفئة,المخزون,القيمة,الاستهلاك الشهري,أيام التغطية,الحالة\n"
      rows = filtered.map(c => {
        const days = c.monthlyRate > 0 ? Math.round((c.currentStock / c.monthlyRate) * 30) : 999
        const status = c.currentStock <= c.reorderLevel ? "حرج" : days <= 45 ? "منخفض" : "جيد"
        return `${c.name},${c.category},${c.currentStock} ${c.unit},${c.currentStock * c.unitCost},${c.monthlyRate * c.unitCost},${days},${status}`
      }).join('\n')
    } else if (type === "department") {
      headers = "القسم,التكلفة\n"
      rows = deptCostData.map(d => `${d.name},${d.value}`).join('\n')
    } else {
      headers = "الصنف,الفئة,المخزون,التكلفة\n"
      rows = filtered.map(c => `${c.name},${c.category},${c.currentStock},${c.currentStock * c.unitCost}`).join('\n')
    }
    const blob = new Blob(["\uFEFF" + headers + rows], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `consumable-report-${type}.csv`; a.click()
    toast.success("تم تصدير التقرير")
  }

  const printReport = () => {
    window.print()
    toast.success("جاري الطباعة...")
  }

  return (
    <Layout title="تقارير الاستهلاك" subtitle="تحليلات شاملة — الأكثر استخداماً — التكلفة — المشاريع المرتبطة">
      <div className="space-y-6">
        {/* KPIs */}
        <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <motion.div variants={item}><StatCard title="قيمة المخزون" value={formatCurrency(totalValue)} icon={DollarSign} variant="blue" /></motion.div>
          <motion.div variants={item}><StatCard title="التكلفة الشهرية" value={formatCurrency(totalMonthly)} icon={TrendingUp} variant="yellow" /></motion.div>
          <motion.div variants={item}><StatCard title="طلبات مصروفة" value={dispensedRequests.length} icon={BarChart3} variant="green" /></motion.div>
          <motion.div variants={item}><StatCard title="تنبيهات نشطة" value={allReorderAlerts.length} icon={PieIcon} variant="peach" /></motion.div>
        </motion.div>

        {/* Toolbar */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex flex-wrap gap-2 justify-between items-center">
          <div className="flex gap-2">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[140px]"><Calendar className="h-3.5 w-3.5 ml-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الفترات</SelectItem>
                <SelectItem value="30">آخر 30 يوم</SelectItem>
                <SelectItem value="90">آخر 3 أشهر</SelectItem>
                <SelectItem value="365">سنة كاملة</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px]"><Layers className="h-3.5 w-3.5 ml-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الفئات</SelectItem>
                {CONSUMABLE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowAI(!showAI)}>🤖 {showAI ? "إخفاء" : "تحليل AI"}</Button>
            <Button variant="outline" size="sm" onClick={printReport}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
            <Button variant="outline" size="sm" onClick={() => exportReport("overview")}><Download className="h-4 w-4 ml-1" />تصدير</Button>
          </div>
        </motion.div>

        {showAI && <ConsumablesAIPanel consumables={allConsumables} requests={allDispenseRequests} alerts={allReorderAlerts} />}

        {/* Report Tabs */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
            <TabsTrigger value="top-consumed">الأكثر استهلاكاً</TabsTrigger>
            <TabsTrigger value="cost-analysis">تحليل التكاليف</TabsTrigger>
            <TabsTrigger value="detailed">تقرير تفصيلي</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Card>
                  <CardHeader><CardTitle className="text-base">توزيع القيمة حسب الفئة</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" outerRadius={100} innerRadius={50} dataKey="value" label={({ name }) => name}>
                          {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <Card>
                  <CardHeader><CardTitle className="text-base">صحة المخزون</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={stockHealth} cx="50%" cy="50%" outerRadius={100} innerRadius={50} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                          {stockHealth.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <Card>
                  <CardHeader><CardTitle className="text-base">توزيع القيمة حسب المورد</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={supplierData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Bar dataKey="value" name="القيمة" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
                <Card>
                  <CardHeader><CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4" />التكلفة حسب القسم</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={deptCostData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Bar dataKey="value" name="التكلفة" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </TabsContent>

          <TabsContent value="top-consumed">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader><CardTitle className="text-base">أعلى 5 أصناف استهلاكاً (شهرياً بالقيمة)</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={topConsumed} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="value" name="التكلفة الشهرية" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">أعلى 5 أصناف بالكمية</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={[...filtered].sort((a, b) => b.monthlyRate - a.monthlyRate).slice(0, 5).map(c => ({ name: c.name, value: c.monthlyRate }))} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="value" name="المعدل الشهري" fill="hsl(var(--warning))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="cost-analysis">
            <div className="space-y-6">
              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => exportReport("department")}><Download className="h-4 w-4 ml-1" />تصدير تقرير الأقسام</Button>
              </div>
              <Card>
                <CardHeader><CardTitle className="text-base">تحليل التكاليف حسب القسم والمشروع</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">القسم</TableHead>
                      <TableHead className="text-right">عدد الطلبات</TableHead>
                      <TableHead className="text-right">التكلفة الإجمالية</TableHead>
                      <TableHead className="text-right">النسبة من الإجمالي</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {deptCostData.map((d, i) => {
                        const totalCost = deptCostData.reduce((s, x) => s + x.value, 0)
                        return (
                          <motion.tr key={d.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                            className="hover:bg-muted/30">
                            <TableCell className="font-medium">{d.name}</TableCell>
                            <TableCell>{dispensedRequests.filter(r => r.department === d.name).length}</TableCell>
                            <TableCell className="text-primary font-bold">{formatCurrency(d.value)}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{totalCost > 0 ? ((d.value / totalCost) * 100).toFixed(1) : 0}%</Badge>
                            </TableCell>
                          </motion.tr>
                        )
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="detailed">
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => exportReport("detailed")}><Download className="h-4 w-4 ml-1" />تصدير التقرير التفصيلي</Button>
              </div>
              <Card>
                <CardHeader><CardTitle className="text-base">تقرير تفصيلي لجميع الأصناف</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">الصنف</TableHead>
                      <TableHead className="text-right">الفئة</TableHead>
                      <TableHead className="text-right">المخزون</TableHead>
                      <TableHead className="text-right">القيمة</TableHead>
                      <TableHead className="text-right">الاستهلاك الشهري</TableHead>
                      <TableHead className="text-right">أيام التغطية</TableHead>
                      <TableHead className="text-right">المورد</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {filtered.map((c, i) => {
                        const days = c.monthlyRate > 0 ? Math.round((c.currentStock / c.monthlyRate) * 30) : 999
                        return (
                          <motion.tr key={c.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                            className="hover:bg-muted/30">
                            <TableCell className="font-medium">{c.name}</TableCell>
                            <TableCell><Badge variant="outline" className="text-xs">{c.category}</Badge></TableCell>
                            <TableCell className="font-bold">{c.currentStock} {c.unit}</TableCell>
                            <TableCell>{formatCurrency(c.currentStock * c.unitCost)}</TableCell>
                            <TableCell>{formatCurrency(c.monthlyRate * c.unitCost)}</TableCell>
                            <TableCell className={days <= 30 ? "text-destructive font-bold" : ""}>{days} يوم</TableCell>
                            <TableCell className="text-xs max-w-[120px] truncate">{c.supplier}</TableCell>
                            <TableCell>
                              <Badge className={c.currentStock <= c.reorderLevel ? "bg-destructive/15 text-destructive" : days <= 45 ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}>
                                {c.currentStock <= c.reorderLevel ? "حرج" : days <= 45 ? "منخفض" : "جيد"}
                              </Badge>
                            </TableCell>
                          </motion.tr>
                        )
                      })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  )
}
