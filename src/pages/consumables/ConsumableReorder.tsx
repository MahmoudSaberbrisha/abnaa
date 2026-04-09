import React, { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Bell, AlertTriangle, CheckCircle, ShoppingCart, Truck, Download, Search, Filter, TrendingDown, Clock, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { getAlertLevelColor, formatCurrency, ReorderAlert } from "@/utils/consumableHelpers"
import { useReorderAlertsConsumables } from "@/hooks/useConsumablesData"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"
import { Progress } from "@/components/ui/progress"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

export default function ConsumableReorder() {
  const { data: dbAlerts = [] } = useReorderAlertsConsumables()
  const [alerts, setAlerts] = useState<ReorderAlert[]>([])
  React.useEffect(() => { if (dbAlerts.length > 0) setAlerts(dbAlerts) }, [dbAlerts])
  const [orderItem, setOrderItem] = useState<ReorderAlert | null>(null)
  const [bulkConfirm, setBulkConfirm] = useState(false)
  const [search, setSearch] = useState("")
  const [levelFilter, setLevelFilter] = useState("all")

  const filtered = useMemo(() => {
    return alerts.filter(a => {
      const matchSearch = !search || a.consumableName.includes(search) || a.supplier.includes(search)
      const matchLevel = levelFilter === "all" || a.alertLevel === levelFilter
      return matchSearch && matchLevel
    })
  }, [alerts, search, levelFilter])

  const totalCost = alerts.reduce((s, a) => s + a.estimatedCost, 0)
  const avgDaysToStockout = alerts.length > 0 ? Math.round(alerts.reduce((s, a) => s + a.daysUntilStockout, 0) / alerts.length) : 0

  const handleCreateOrder = () => {
    if (!orderItem) return
    toast.success(`تم إنشاء طلب شراء: ${orderItem.suggestedOrderQty} وحدة من ${orderItem.consumableName} بتكلفة ${formatCurrency(orderItem.estimatedCost)}`)
    setAlerts(prev => prev.filter(a => a.id !== orderItem.id))
    setOrderItem(null)
  }

  const createAllOrders = () => {
    toast.success(`تم إنشاء ${alerts.length} طلبات شراء بقيمة إجمالية ${formatCurrency(totalCost)}`)
    setAlerts([])
    setBulkConfirm(false)
  }

  const exportAlerts = () => {
    const headers = "المستهلك,المخزون,نقطة الطلب,أيام حتى النفاد,المستوى,الكمية المقترحة,التكلفة,المورد,مهلة التوريد\n"
    const rows = filtered.map(a => `${a.consumableName},${a.currentStock},${a.reorderLevel},${a.daysUntilStockout},${a.alertLevel},${a.suggestedOrderQty},${a.estimatedCost},${a.supplier},${a.leadTimeDays}`).join('\n')
    const blob = new Blob(["\uFEFF" + headers + rows], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = "reorder-alerts.csv"; a.click()
    toast.success("تم تصدير التنبيهات")
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل المستهلكات", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المستهلكات" },
    { id: "consumption", label: "تحليل الاستهلاك", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل أنماط الاستهلاك وحدد الهدر" },
    { id: "forecast", label: "تنبؤات الطلب", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "تنبأ باحتياجات المستهلكات المستقبلية" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات إعادة الطلب`



  return (
    <Layout title="مستويات إعادة الطلب" subtitle="تنبيهات النفاد وإنشاء طلبات الشراء التلقائية (Reorder Points)">
      <div className="space-y-6">
        <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          <motion.div variants={item}><StatCard title="تنبيهات نشطة" value={alerts.length} icon={Bell} variant="yellow" /></motion.div>
          <motion.div variants={item}><StatCard title="حرج" value={alerts.filter(a => a.alertLevel === "حرج").length} icon={AlertTriangle} variant="peach" /></motion.div>
          <motion.div variants={item}><StatCard title="التكلفة المقدرة" value={formatCurrency(totalCost)} icon={ShoppingCart} variant="blue" /></motion.div>
          <motion.div variants={item}><StatCard title="متوسط أيام النفاد" value={`${avgDaysToStockout} يوم`} icon={Clock} variant="green" /></motion.div>
          <motion.div variants={item}><StatCard title="عادي" value={alerts.filter(a => a.alertLevel === "عادي").length} icon={CheckCircle} variant="green" /></motion.div>
        </motion.div>

        {/* Toolbar */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }} className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2 items-center flex-1 min-w-0">
            <div className="relative max-w-xs flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالصنف أو المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Select value={levelFilter} onValueChange={setLevelFilter}>
              <SelectTrigger className="w-[120px]"><Filter className="h-3.5 w-3.5 ml-1" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="حرج">حرج</SelectItem>
                <SelectItem value="تحذير">تحذير</SelectItem>
                <SelectItem value="عادي">عادي</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportAlerts}><Download className="h-4 w-4 ml-1" />تصدير</Button>
            {alerts.length > 0 && (
              <Button size="sm" onClick={() => setBulkConfirm(true)}><ShoppingCart className="h-4 w-4 ml-1" />إنشاء جميع الطلبات ({alerts.length})</Button>
            )}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card><CardContent className="pt-6">
            <Table>
              <TableHeader><TableRow>
                <TableHead className="text-right">المستهلك</TableHead>
                <TableHead className="text-right">المخزون / الأقصى</TableHead>
                <TableHead className="text-right">نقطة الطلب</TableHead>
                <TableHead className="text-right">أيام حتى النفاد</TableHead>
                <TableHead className="text-right">المستوى</TableHead>
                <TableHead className="text-right">الكمية المقترحة</TableHead>
                <TableHead className="text-right">التكلفة المقدرة</TableHead>
                <TableHead className="text-right">المورد</TableHead>
                <TableHead className="text-right">مهلة التوريد</TableHead>
                <TableHead className="text-right">إجراء</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                <AnimatePresence>
                  {filtered.map((a, i) => (
                    <motion.tr key={a.id} initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }}
                      transition={{ delay: i * 0.05 }} className="group hover:bg-muted/30 transition-colors">
                      <TableCell className="font-medium">{a.consumableName}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <span className={a.currentStock <= a.reorderLevel ? "text-destructive font-bold" : "font-bold"}>{a.currentStock}</span>
                          <span className="text-muted-foreground text-xs"> / {a.maxStock}</span>
                          <Progress value={(a.currentStock / a.maxStock) * 100} className="h-1.5" />
                        </div>
                      </TableCell>
                      <TableCell>{a.reorderLevel}</TableCell>
                      <TableCell className={a.daysUntilStockout <= 14 ? "text-destructive font-bold" : ""}>{a.daysUntilStockout} يوم</TableCell>
                      <TableCell><Badge className={getAlertLevelColor(a.alertLevel)}>{a.alertLevel}</Badge></TableCell>
                      <TableCell className="font-bold">{a.suggestedOrderQty}</TableCell>
                      <TableCell className="font-bold text-primary">{formatCurrency(a.estimatedCost)}</TableCell>
                      <TableCell className="text-xs">{a.supplier}</TableCell>
                      <TableCell><div className="flex items-center gap-1"><Truck className="h-3 w-3 text-muted-foreground" />{a.leadTimeDays} أيام</div></TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setOrderItem(a)}>
                          <ShoppingCart className="h-3 w-3 ml-1" />طلب شراء
                        </Button>
                      </TableCell>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
            {filtered.length === 0 && alerts.length === 0 && <p className="text-center text-success py-8 font-bold">✅ لا توجد تنبيهات — جميع المستويات ضمن الحدود الآمنة</p>}
            {filtered.length === 0 && alerts.length > 0 && <p className="text-center text-muted-foreground py-8">لا توجد تنبيهات مطابقة للفلتر</p>}
          </CardContent></Card>
        </motion.div>
      </div>

      <ConfirmDialog open={!!orderItem} onOpenChange={() => setOrderItem(null)} title="إنشاء طلب شراء"
        description={orderItem ? `إنشاء طلب شراء ${orderItem.suggestedOrderQty} وحدة من "${orderItem.consumableName}" بتكلفة تقديرية ${formatCurrency(orderItem.estimatedCost)} من ${orderItem.supplier}؟` : ""}
        onConfirm={handleCreateOrder} />
      <ConfirmDialog open={bulkConfirm} onOpenChange={() => setBulkConfirm(false)} title="إنشاء جميع الطلبات"
        description={`سيتم إنشاء ${alerts.length} طلبات شراء بقيمة إجمالية ${formatCurrency(totalCost)}. هل تريد المتابعة؟`}
        onConfirm={createAllOrders} />
        <PageAIAnalysisPanel title="تحليلات إعادة الطلب" actions={aiActions} buildContext={buildContext} />
      </Layout>
  )
}
