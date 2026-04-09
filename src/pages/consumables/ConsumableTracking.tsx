import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatCard } from "@/components/StatCard"
import { Eye, TrendingDown, TrendingUp, Download, Users, Building2, FolderKanban, Filter } from "lucide-react"
import { formatCurrency, ConsumptionRecord } from "@/utils/consumableHelpers"
import { useConsumables, useDispenseRequests, useConsumptionRecords, useReorderAlertsConsumables } from "@/hooks/useConsumablesData"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart, PieChart, Pie, Cell } from "recharts"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { motion } from "framer-motion"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import ConsumablesAIPanel from "@/components/consumables/ConsumablesAIPanel"

const COLORS = ["hsl(var(--primary))", "hsl(var(--warning))", "hsl(var(--info))", "hsl(var(--destructive))", "hsl(var(--success))", "hsl(var(--accent))"]

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function ConsumableTracking() {
  const [period, setPeriod] = useState("all")
  const [showAI, setShowAI] = useState(false)

  const { data: consumables = [] } = useConsumables()
  const { data: dispenseRequests = [] } = useDispenseRequests()
  const { data: consumptionRecords = [] } = useConsumptionRecords()
  const { data: reorderAlerts = [] } = useReorderAlertsConsumables()

  const categories = [...new Set(consumptionRecords.map(r => r.category))]
  const dispensedRequests = dispenseRequests.filter(r => r.status === "مصروف")

  // Department breakdown
  const departmentData = useMemo(() => {
    const map: Record<string, { total: number; items: Record<string, number> }> = {}
    dispensedRequests.forEach(r => {
      if (!map[r.department]) map[r.department] = { total: 0, items: {} }
      map[r.department].total += r.quantity
      map[r.department].items[r.consumableName] = (map[r.department].items[r.consumableName] || 0) + r.quantity
    })
    return Object.entries(map).map(([dept, data]) => ({
      department: dept,
      total: data.total,
      items: Object.entries(data.items).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty),
      cost: dispensedRequests.filter(r => r.department === dept).reduce((s, r) => {
        const c = consumables.find(c => c.id === r.consumableId)
        return s + r.quantity * (c?.unitCost || 0)
      }, 0)
    })).sort((a, b) => b.total - a.total)
  }, [])

  // Employee breakdown
  const employeeData = useMemo(() => {
    const map: Record<string, { total: number; department: string; requests: number; cost: number }> = {}
    dispensedRequests.forEach(r => {
      if (!map[r.requester]) map[r.requester] = { total: 0, department: r.department, requests: 0, cost: 0 }
      map[r.requester].total += r.quantity
      map[r.requester].requests += 1
      const c = consumables.find(c => c.id === r.consumableId)
      map[r.requester].cost += r.quantity * (c?.unitCost || 0)
    })
    return Object.entries(map).map(([name, data]) => ({ name, ...data })).sort((a, b) => b.cost - a.cost)
  }, [])

  // Project/purpose breakdown
  const projectData = useMemo(() => {
    const purposeMap: Record<string, { count: number; qty: number; cost: number }> = {}
    dispensedRequests.forEach(r => {
      const purpose = r.justification || "غير محدد"
      if (!purposeMap[purpose]) purposeMap[purpose] = { count: 0, qty: 0, cost: 0 }
      purposeMap[purpose].count += 1
      purposeMap[purpose].qty += r.quantity
      const c = consumables.find(c => c.id === r.consumableId)
      purposeMap[purpose].cost += r.quantity * (c?.unitCost || 0)
    })
    return Object.entries(purposeMap).map(([purpose, data]) => ({ purpose, ...data })).sort((a, b) => b.cost - a.cost)
  }, [])

  const categoryGroups = categories.map(cat => ({
    title: cat,
    data: consumptionRecords.filter(r => r.category === cat)
  }))

  const deviations = categories.map(cat => {
    const records = consumptionRecords.filter(r => r.category === cat)
    const avgVariance = records.reduce((s, r) => s + r.variance, 0) / records.length
    const maxVariance = Math.max(...records.map(r => Math.abs(r.variance)))
    return { category: cat, avgVariance: avgVariance.toFixed(1), maxVariance: maxVariance.toFixed(1) }
  })

  const totalDispensedCost = dispensedRequests.reduce((s, r) => {
    const c = consumables.find(c => c.id === r.consumableId)
    return s + r.quantity * (c?.unitCost || 0)
  }, 0)

  const exportData = () => {
    const headers = "الفئة,الشهر,المخطط,الفعلي,الانحراف %\n"
    const rows = consumptionRecords.map(r => `${r.category},${r.month},${r.planned},${r.actual},${r.variance}`).join('\n')
    const blob = new Blob(["\uFEFF" + headers + rows], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = "consumption-tracking.csv"; a.click()
    toast.success("تم تصدير البيانات")
  }

  return (
    <Layout title="تتبع الاستهلاك" subtitle="تحليل شامل حسب القسم والموظف والمشروع">
      <div className="space-y-6">
        {/* KPIs */}
        <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <motion.div variants={item}><StatCard title="فئات متتبعة" value={categories.length} icon={Eye} variant="blue" /></motion.div>
          <motion.div variants={item}><StatCard title="إجمالي التكلفة المصروفة" value={formatCurrency(totalDispensedCost)} icon={TrendingUp} variant="yellow" /></motion.div>
          <motion.div variants={item}><StatCard title="الأقسام النشطة" value={departmentData.length} icon={Building2} variant="green" /></motion.div>
          <motion.div variants={item}><StatCard title="الموظفون" value={employeeData.length} icon={Users} variant="peach" /></motion.div>
        </motion.div>

        {/* Toolbar */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex gap-2 justify-between items-center">
          <div className="flex gap-2">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[140px]"><Filter className="h-3.5 w-3.5 ml-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الفترات</SelectItem>
                <SelectItem value="يناير">يناير</SelectItem>
                <SelectItem value="فبراير">فبراير</SelectItem>
                <SelectItem value="مارس">مارس</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowAI(!showAI)}>🤖 {showAI ? "إخفاء" : "مساعد AI"}</Button>
            <Button variant="outline" size="sm" onClick={exportData}><Download className="h-4 w-4 ml-1" />تصدير</Button>
          </div>
        </motion.div>

        {showAI && <ConsumablesAIPanel consumables={consumables} requests={dispenseRequests} alerts={reorderAlerts} />}

        {/* Tabs */}
        <Tabs defaultValue="department" className="space-y-4">
          <TabsList className="flex-wrap">
            <TabsTrigger value="department"><Building2 className="h-3.5 w-3.5 ml-1" />حسب القسم</TabsTrigger>
            <TabsTrigger value="employee"><Users className="h-3.5 w-3.5 ml-1" />حسب الموظف</TabsTrigger>
            <TabsTrigger value="project"><FolderKanban className="h-3.5 w-3.5 ml-1" />حسب الغرض/المشروع</TabsTrigger>
            <TabsTrigger value="category">حسب الفئة</TabsTrigger>
            <TabsTrigger value="variance">تحليل الانحرافات</TabsTrigger>
          </TabsList>

          {/* BY DEPARTMENT */}
          <TabsContent value="department">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader><CardTitle className="text-base">توزيع الاستهلاك حسب الأقسام</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={departmentData.map(d => ({ name: d.department, value: d.cost }))} cx="50%" cy="50%" outerRadius={100} innerRadius={45} dataKey="value" label={({ name }) => name}>
                        {departmentData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">تفاصيل الاستهلاك حسب القسم</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">القسم</TableHead>
                      <TableHead className="text-right">الكمية الإجمالية</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                      <TableHead className="text-right">أكثر صنف استهلاكاً</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {departmentData.map((d, i) => (
                        <motion.tr key={d.department} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                          className="hover:bg-muted/30 transition-colors">
                          <TableCell className="font-medium">{d.department}</TableCell>
                          <TableCell className="font-bold">{d.total}</TableCell>
                          <TableCell className="text-primary font-bold">{formatCurrency(d.cost)}</TableCell>
                          <TableCell><Badge variant="outline" className="text-xs">{d.items[0]?.name || "-"}</Badge></TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* BY EMPLOYEE */}
          <TabsContent value="employee">
            <Card>
              <CardHeader><CardTitle className="text-base">استهلاك الموظفين</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={employeeData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" width={100} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                      <Bar dataKey="cost" name="التكلفة" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>

                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">الموظف</TableHead>
                      <TableHead className="text-right">القسم</TableHead>
                      <TableHead className="text-right">عدد الطلبات</TableHead>
                      <TableHead className="text-right">الكمية</TableHead>
                      <TableHead className="text-right">التكلفة</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {employeeData.map((e, i) => (
                        <motion.tr key={e.name} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                          className="hover:bg-muted/30 transition-colors">
                          <TableCell className="font-medium">{e.name}</TableCell>
                          <TableCell>{e.department}</TableCell>
                          <TableCell className="font-bold">{e.requests}</TableCell>
                          <TableCell>{e.total}</TableCell>
                          <TableCell className="text-primary font-bold">{formatCurrency(e.cost)}</TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* BY PROJECT/PURPOSE */}
          <TabsContent value="project">
            <Card>
              <CardHeader><CardTitle className="text-base flex items-center gap-2"><FolderKanban className="h-4 w-4 text-primary" />تتبع حسب الغرض / المشروع</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-right">الغرض / المشروع</TableHead>
                    <TableHead className="text-right">عدد الطلبات</TableHead>
                    <TableHead className="text-right">الكمية</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                    <TableHead className="text-right">النسبة</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {projectData.map((p, i) => (
                      <motion.tr key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                        className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium max-w-[250px]">{p.purpose}</TableCell>
                        <TableCell>{p.count}</TableCell>
                        <TableCell className="font-bold">{p.qty}</TableCell>
                        <TableCell className="text-primary font-bold">{formatCurrency(p.cost)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">{totalDispensedCost > 0 ? ((p.cost / totalDispensedCost) * 100).toFixed(1) : 0}%</Badge>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* BY CATEGORY */}
          <TabsContent value="category">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {categoryGroups.map(({ title, data }, i) => (
                <motion.div key={title} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <Card>
                    <CardHeader><CardTitle className="text-base flex items-center justify-between">
                      {title} — المخطط vs الفعلي
                      <Badge variant="outline" className="text-[10px]">{data.length} أشهر</Badge>
                    </CardTitle></CardHeader>
                    <CardContent>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={data}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="month" />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="planned" name="المخطط" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="actual" name="الفعلي" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* VARIANCE ANALYSIS */}
          <TabsContent value="variance">
            <div className="space-y-6">
              <Card>
                <CardHeader><CardTitle className="text-base">اتجاه الانحرافات عبر الأشهر</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <AreaChart data={[
                      { month: "يناير", ...Object.fromEntries(categories.map(c => [c, consumptionRecords.find(r => r.month === "يناير" && r.category === c)?.variance || 0])) },
                      { month: "فبراير", ...Object.fromEntries(categories.map(c => [c, consumptionRecords.find(r => r.month === "فبراير" && r.category === c)?.variance || 0])) },
                      { month: "مارس", ...Object.fromEntries(categories.map(c => [c, consumptionRecords.find(r => r.month === "مارس" && r.category === c)?.variance || 0])) },
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis unit="%" />
                      <Tooltip formatter={(v: number) => `${v}%`} />
                      <Legend />
                      {categories.map((c, i) => (
                        <Area key={c} type="monotone" dataKey={c} name={c} fill={COLORS[i % COLORS.length]} fillOpacity={0.2} stroke={COLORS[i % COLORS.length]} />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle className="text-base">ملخص أداء الفئات</CardTitle></CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {deviations.map((d, i) => (
                      <motion.div key={d.category} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.05 }}
                        className="rounded-xl border p-4 text-center hover:shadow-lg transition-shadow">
                        <p className="font-bold text-sm mb-2">{d.category}</p>
                        <p className="text-2xl font-black text-primary">{d.avgVariance}%</p>
                        <p className="text-xs text-muted-foreground">متوسط الانحراف</p>
                        <p className="text-sm mt-2">أقصى انحراف: <span className="font-bold">{d.maxVariance}%</span></p>
                        <Badge className={Math.abs(+d.avgVariance) <= 5 ? "bg-success/15 text-success mt-2" : Math.abs(+d.avgVariance) <= 10 ? "bg-warning/15 text-warning mt-2" : "bg-destructive/15 text-destructive mt-2"}>
                          {Math.abs(+d.avgVariance) <= 5 ? "ممتاز" : Math.abs(+d.avgVariance) <= 10 ? "مقبول" : "يحتاج مراجعة"}
                        </Badge>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Detailed variance table */}
              <Card>
                <CardHeader><CardTitle className="text-base">جدول المقارنة التفصيلي</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader><TableRow>
                      <TableHead className="text-right">الفئة</TableHead>
                      <TableHead className="text-right">الشهر</TableHead>
                      <TableHead className="text-right">المخطط</TableHead>
                      <TableHead className="text-right">الفعلي</TableHead>
                      <TableHead className="text-right">الانحراف</TableHead>
                      <TableHead className="text-right">التقييم</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {consumptionRecords.map((r, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-medium">{r.category}</TableCell>
                          <TableCell>{r.month}</TableCell>
                          <TableCell>{r.planned.toLocaleString()}</TableCell>
                          <TableCell className="font-bold">{r.actual.toLocaleString()}</TableCell>
                          <TableCell className={r.variance > 5 ? "text-destructive font-bold" : r.variance < -5 ? "text-success font-bold" : ""}>
                            {r.variance > 0 ? "+" : ""}{r.variance}%
                          </TableCell>
                          <TableCell>
                            <Badge className={Math.abs(r.variance) <= 5 ? "bg-success/15 text-success" : Math.abs(r.variance) <= 10 ? "bg-warning/15 text-warning" : "bg-destructive/15 text-destructive"}>
                              {Math.abs(r.variance) <= 5 ? "ممتاز" : Math.abs(r.variance) <= 10 ? "مقبول" : "يحتاج مراجعة"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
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
