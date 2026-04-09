import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { Package2, TrendingUp, AlertTriangle, ShoppingCart, Clock, DollarSign, BarChart3, Activity, Layers, Truck, Calendar, FileText, ArrowUpDown } from "lucide-react"
import { formatCurrency } from "@/utils/consumableHelpers"
import { useConsumables, useDispenseRequests, useReorderAlertsConsumables, useConsumptionRecords } from "@/hooks/useConsumablesData"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area } from "recharts"
import { motion } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useNavigate } from "react-router-dom"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import ConsumablesAIPanel from "@/components/consumables/ConsumablesAIPanel"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--destructive))", "hsl(var(--success))"]

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06 } } }
const item = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function ConsumablesDashboard() {
  const navigate = useNavigate()
  const [showAI, setShowAI] = useState(false)
  const [period, setPeriod] = useState("30")
  const [categoryFilter, setCategoryFilter] = useState("all")

  const { data: allConsumables = [] } = useConsumables()
  const { data: allDispenseRequests = [] } = useDispenseRequests()
  const { data: allReorderAlerts = [] } = useReorderAlertsConsumables()
  const { data: allConsumptionRecords = [] } = useConsumptionRecords()

  const filtered = useMemo(() => {
    if (categoryFilter === "all") return allConsumables
    return allConsumables.filter(c => c.category === categoryFilter)
  }, [categoryFilter, allConsumables])

  const totalValue = filtered.reduce((s, c) => s + c.currentStock * c.unitCost, 0)
  const totalMonthly = filtered.reduce((s, c) => s + c.monthlyRate * c.unitCost, 0)
  const lowStock = filtered.filter(c => c.currentStock <= c.reorderLevel)
  const pendingRequests = allDispenseRequests.filter(r => r.status === "جديد")
  const criticalAlerts = allReorderAlerts.filter(a => a.alertLevel === "حرج")
  const avgTurnover = filtered.length > 0 ? filtered.reduce((s, c) => s + (c.monthlyRate / Math.max(c.currentStock, 1)), 0) / filtered.length : 0
  const avgDaysSupply = filtered.length > 0 ? filtered.reduce((s, c) => s + (c.monthlyRate > 0 ? (c.currentStock / c.monthlyRate) * 30 : 90), 0) / filtered.length : 0
  const categories = [...new Set(allConsumables.map(c => c.category))]

  const categoryData = Object.entries(
    filtered.reduce((acc, c) => { acc[c.category] = (acc[c.category] || 0) + c.currentStock * c.unitCost; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }))

  const stockStatus = [
    { name: "كافي", value: filtered.filter(c => c.currentStock > c.reorderLevel * 1.5).length, fill: "hsl(var(--success))" },
    { name: "منخفض", value: filtered.filter(c => c.currentStock > c.reorderLevel && c.currentStock <= c.reorderLevel * 1.5).length, fill: "hsl(var(--warning))" },
    { name: "حرج", value: lowStock.length, fill: "hsl(var(--destructive))" },
  ]

  const departmentConsumption = Object.entries(
    allDispenseRequests.filter(r => r.status === "مصروف").reduce((acc, r) => { acc[r.department] = (acc[r.department] || 0) + r.quantity; return acc }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value)

  // Operation logs from dispense requests
  const operationLogs = [...allDispenseRequests]
    .sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime())
    .slice(0, 8)

  return (
    <Layout title="لوحة تحكم المستهلكات" subtitle="نظرة شاملة على إدارة المستهلكات والإمداد">
      <div className="space-y-6">
        {/* Filters Bar */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2 items-center">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[140px]"><Calendar className="h-3.5 w-3.5 ml-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="7">آخر 7 أيام</SelectItem>
                <SelectItem value="30">آخر 30 يوم</SelectItem>
                <SelectItem value="90">آخر 3 أشهر</SelectItem>
                <SelectItem value="365">سنة كاملة</SelectItem>
              </SelectContent>
            </Select>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[160px]"><Layers className="h-3.5 w-3.5 ml-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الفئات</SelectItem>
                {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowAI(!showAI)}>🤖 {showAI ? "إخفاء AI" : "مساعد AI"}</Button>
          </div>
        </motion.div>

        {showAI && <ConsumablesAIPanel consumables={allConsumables} requests={allDispenseRequests} alerts={allReorderAlerts} />}

        {/* KPIs - 8 cards */}
        <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-4">
          <motion.div variants={item}><StatCard title="قيمة المخزون" value={formatCurrency(totalValue)} icon={DollarSign} variant="blue" subStats={[{ label: "أصناف", value: filtered.length }]} /></motion.div>
          <motion.div variants={item}><StatCard title="التكلفة الشهرية" value={formatCurrency(totalMonthly)} icon={TrendingUp} variant="yellow" /></motion.div>
          <motion.div variants={item}><StatCard title="تنبيهات حرجة" value={criticalAlerts.length} icon={AlertTriangle} variant="peach" subStats={[{ label: "إجمالي", value: allReorderAlerts.length }]} /></motion.div>
          <motion.div variants={item}><StatCard title="طلبات معلقة" value={pendingRequests.length} icon={Clock} variant="green" subStats={[{ label: "إجمالي", value: allDispenseRequests.length }]} /></motion.div>
        </motion.div>

        <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <motion.div variants={item}><StatCard title="معدل الدوران" value={`${(avgTurnover * 100).toFixed(0)}%`} icon={ArrowUpDown} variant="blue" /></motion.div>
          <motion.div variants={item}><StatCard title="أيام التغطية" value={`${Math.round(avgDaysSupply)} يوم`} icon={Calendar} variant="green" /></motion.div>
          <motion.div variants={item}><StatCard title="أصناف تحت ROP" value={lowStock.length} icon={AlertTriangle} variant="peach" /></motion.div>
          <motion.div variants={item}><StatCard title="الموردين" value={new Set(filtered.map(c => c.supplier)).size} icon={Truck} variant="yellow" /></motion.div>
        </motion.div>

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => navigate("/consumables/definition")}><Package2 className="h-4 w-4 ml-1" />الأصناف</Button>
          <Button size="sm" variant="outline" onClick={() => navigate("/consumables/requests")}><ShoppingCart className="h-4 w-4 ml-1" />طلب صرف</Button>
          <Button size="sm" variant="outline" onClick={() => navigate("/consumables/reorder")}><AlertTriangle className="h-4 w-4 ml-1" />التنبيهات</Button>
          <Button size="sm" variant="outline" onClick={() => navigate("/consumables/tracking")}><Activity className="h-4 w-4 ml-1" />تتبع الاستهلاك</Button>
          <Button size="sm" variant="outline" onClick={() => navigate("/consumables/reports")}><BarChart3 className="h-4 w-4 ml-1" />التقارير</Button>
        </motion.div>

        {/* Tabs: Charts / Alerts / Operations */}
        <Tabs defaultValue="charts" className="space-y-4">
          <TabsList>
            <TabsTrigger value="charts">الرسوم البيانية</TabsTrigger>
            <TabsTrigger value="alerts">التنبيهات</TabsTrigger>
            <TabsTrigger value="operations">سجل العمليات</TabsTrigger>
          </TabsList>

          <TabsContent value="charts">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Category Pie */}
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <Card className="h-full">
                  <CardHeader><CardTitle className="text-base">توزيع القيمة حسب الفئة</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="value">
                          {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Stock Health */}
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Card className="h-full">
                  <CardHeader><CardTitle className="text-base">صحة المخزون</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <PieChart>
                        <Pie data={stockStatus} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                          {stockStatus.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Department Consumption */}
              <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                <Card className="h-full">
                  <CardHeader><CardTitle className="text-base">الاستهلاك حسب القسم</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={departmentConsumption} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="value" name="الكمية المصروفة" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Consumption Trend */}
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-6">
              <Card>
                <CardHeader><CardTitle className="text-base">اتجاه الاستهلاك (المخطط vs الفعلي)</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={[
                      { month: "يناير", مخطط: allConsumptionRecords.filter(r => r.month === "يناير").reduce((s, r) => s + r.planned, 0), فعلي: allConsumptionRecords.filter(r => r.month === "يناير").reduce((s, r) => s + r.actual, 0) },
                      { month: "فبراير", مخطط: allConsumptionRecords.filter(r => r.month === "فبراير").reduce((s, r) => s + r.planned, 0), فعلي: allConsumptionRecords.filter(r => r.month === "فبراير").reduce((s, r) => s + r.actual, 0) },
                      { month: "مارس", مخطط: allConsumptionRecords.filter(r => r.month === "مارس").reduce((s, r) => s + r.planned, 0), فعلي: allConsumptionRecords.filter(r => r.month === "مارس").reduce((s, r) => s + r.actual, 0) },
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip formatter={(v: number) => v.toLocaleString()} />
                      <Legend />
                      <Area type="monotone" dataKey="مخطط" fill="hsl(var(--primary))" fillOpacity={0.15} stroke="hsl(var(--primary))" strokeWidth={2} />
                      <Area type="monotone" dataKey="فعلي" fill="hsl(var(--warning))" fillOpacity={0.15} stroke="hsl(var(--warning))" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="alerts">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Critical Alerts */}
              <Card>
                <CardHeader><CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-destructive" />تنبيهات عاجلة ({allReorderAlerts.length})
                </CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {allReorderAlerts.map((a, i) => (
                    <motion.div key={a.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors cursor-pointer"
                      onClick={() => navigate("/consumables/reorder")}>
                      <div>
                        <p className="text-sm font-medium">{a.consumableName}</p>
                        <p className="text-xs text-muted-foreground">{a.daysUntilStockout} يوم حتى النفاد • مورد: {a.supplier}</p>
                      </div>
                      <div className="text-left space-y-1">
                        <Badge className={a.alertLevel === "حرج" ? "bg-destructive/15 text-destructive" : a.alertLevel === "تحذير" ? "bg-warning/15 text-warning" : "bg-success/15 text-success"}>{a.alertLevel}</Badge>
                        <Progress value={(a.currentStock / a.maxStock) * 100} className="h-1 w-16" />
                      </div>
                    </motion.div>
                  ))}
                </CardContent>
              </Card>

              {/* Low Stock Items */}
              <Card className={lowStock.length > 0 ? "border-destructive/20" : ""}>
                <CardHeader><CardTitle className="text-base text-destructive flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />أصناف تحت نقطة إعادة الطلب ({lowStock.length})
                </CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {lowStock.map((c, i) => (
                      <motion.div key={c.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.05 }}
                        className="rounded-xl border border-destructive/20 bg-destructive/5 p-3 hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => navigate("/consumables/definition")}>
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-bold text-sm">{c.name}</p>
                            <p className="text-xs text-muted-foreground">{c.category} • {c.supplier}</p>
                          </div>
                          <div className="text-left">
                            <span className="text-destructive font-bold text-lg">{c.currentStock}</span>
                            <span className="text-xs text-muted-foreground"> / ROP: {c.reorderLevel}</span>
                          </div>
                        </div>
                        <Progress value={(c.currentStock / c.maxStock) * 100} className="h-1.5 mt-2" />
                      </motion.div>
                    ))}
                    {lowStock.length === 0 && <p className="text-center text-success py-4">✅ جميع الأصناف ضمن المستويات الآمنة</p>}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="operations">
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />سجل العمليات الأخيرة
              </CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-right">الرقم</TableHead>
                    <TableHead className="text-right">العملية</TableHead>
                    <TableHead className="text-right">المستهلك</TableHead>
                    <TableHead className="text-right">القسم</TableHead>
                    <TableHead className="text-right">الكمية</TableHead>
                    <TableHead className="text-right">الأولوية</TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">التاريخ</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {operationLogs.map((r, i) => (
                      <motion.tr key={r.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                        className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-mono text-xs text-primary">{r.id}</TableCell>
                        <TableCell><Badge variant="outline" className="text-xs">طلب صرف</Badge></TableCell>
                        <TableCell className="font-medium text-sm">{r.consumableName}</TableCell>
                        <TableCell className="text-sm">{r.department}</TableCell>
                        <TableCell className="font-bold">{r.quantity} {r.unit}</TableCell>
                        <TableCell>
                          <Badge className={r.priority === "طارئ" ? "bg-destructive/15 text-destructive" : r.priority === "عاجل" ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground"}>{r.priority}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={r.status === "مصروف" ? "bg-success/15 text-success" : r.status === "معتمد" ? "bg-warning/15 text-warning" : r.status === "مرفوض" ? "bg-destructive/15 text-destructive" : "bg-primary/15 text-primary"}>{r.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">{new Date(r.requestDate).toLocaleDateString("ar-SA")}</TableCell>
                      </motion.tr>
                    ))}
                  </TableBody>
                </Table>
                <div className="mt-3 text-center">
                  <Button variant="link" size="sm" onClick={() => navigate("/consumables/requests")}>عرض جميع الطلبات →</Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  )
}
