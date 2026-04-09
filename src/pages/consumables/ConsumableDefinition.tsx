import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, FileType, Package2, Plus, Edit, Trash2, Eye, Download, Barcode, Copy, Printer, LayoutGrid, List, AlertTriangle, TrendingUp, DollarSign, MapPin, Truck, ChevronDown, SlidersHorizontal, Brain } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { formatCurrency, Consumable, CONSUMABLE_CATEGORIES, ConsumableCategory } from "@/utils/consumableHelpers"
import { useConsumables, useDispenseRequests, useReorderAlertsConsumables } from "@/hooks/useConsumablesData"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"
import ConsumableFormDialog from "@/components/consumables/ConsumableFormDialog"
import ConsumableDetailSheet from "@/components/consumables/ConsumableDetailSheet"
import ConsumablesAIPanel from "@/components/consumables/ConsumablesAIPanel"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { Progress } from "@/components/ui/progress"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

const container = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

type ViewMode = "table" | "cards"
type StockFilter = "all" | "low" | "ok" | "expired"

export default function ConsumableDefinition() {
  const { data: dbConsumables = [] } = useConsumables()
  const { data: dbReorderAlerts = [] } = useReorderAlertsConsumables()
  const { data: dbDispenseRequests = [] } = useDispenseRequests()
  const [consumables, setConsumables] = useState<Consumable[]>([])
  useEffect(() => { if (dbConsumables.length > 0) setConsumables(dbConsumables) }, [dbConsumables])
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [stockFilter, setStockFilter] = useState<StockFilter>("all")
  const [supplierFilter, setSupplierFilter] = useState<string>("all")
  const [formOpen, setFormOpen] = useState(false)
  const [editItem, setEditItem] = useState<Consumable | null>(null)
  const [detailItem, setDetailItem] = useState<Consumable | null>(null)
  const [deleteItem, setDeleteItem] = useState<Consumable | null>(null)
  const [showAI, setShowAI] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>("table")
  const [sortBy, setSortBy] = useState<string>("name")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")

  const suppliers = useMemo(() => [...new Set(consumables.map(c => c.supplier))], [consumables])

  const filtered = useMemo(() => {
    let result = consumables.filter(c => {
      const matchSearch = c.name.includes(search) || c.id.includes(search) || c.supplier.includes(search) || c.barcode.includes(search)
      const matchCategory = categoryFilter === "all" || c.category === categoryFilter
      const matchSupplier = supplierFilter === "all" || c.supplier === supplierFilter
      let matchStock = true
      if (stockFilter === "low") matchStock = c.currentStock <= c.reorderLevel
      else if (stockFilter === "ok") matchStock = c.currentStock > c.reorderLevel
      else if (stockFilter === "expired") matchStock = !!c.expiryDate && new Date(c.expiryDate) < new Date()
      return matchSearch && matchCategory && matchSupplier && matchStock
    })

    result.sort((a, b) => {
      let cmp = 0
      if (sortBy === "name") cmp = a.name.localeCompare(b.name, "ar")
      else if (sortBy === "stock") cmp = a.currentStock - b.currentStock
      else if (sortBy === "cost") cmp = (a.currentStock * a.unitCost) - (b.currentStock * b.unitCost)
      else if (sortBy === "category") cmp = a.category.localeCompare(b.category, "ar")
      return sortDir === "asc" ? cmp : -cmp
    })
    return result
  }, [consumables, search, categoryFilter, supplierFilter, stockFilter, sortBy, sortDir])

  const totalValue = useMemo(() => consumables.reduce((s, c) => s + c.currentStock * c.unitCost, 0), [consumables])
  const lowStock = useMemo(() => consumables.filter(c => c.currentStock <= c.reorderLevel).length, [consumables])
  const expiredCount = useMemo(() => consumables.filter(c => c.expiryDate && new Date(c.expiryDate) < new Date()).length, [consumables])
  const avgTurnover = useMemo(() => {
    const rates = consumables.filter(c => c.currentStock > 0).map(c => c.monthlyRate / c.currentStock)
    return rates.length > 0 ? (rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(1) : "0"
  }, [consumables])

  const handleSave = (savedItem: Consumable) => {
    setConsumables(prev => {
      const exists = prev.find(c => c.id === savedItem.id)
      if (exists) {
        toast.success("تم تحديث المستهلك بنجاح")
        return prev.map(c => c.id === savedItem.id ? savedItem : c)
      }
      toast.success("تم إضافة المستهلك بنجاح")
      return [...prev, savedItem]
    })
    setEditItem(null)
  }

  const handleDelete = () => {
    if (!deleteItem) return
    setConsumables(prev => prev.filter(c => c.id !== deleteItem.id))
    toast.success("تم حذف المستهلك بنجاح")
    setDeleteItem(null)
  }

  const handleDuplicate = (c: Consumable) => {
    const newItem: Consumable = {
      ...c,
      id: `CSM-${String(Math.floor(Math.random() * 900) + 100).padStart(3, '0')}`,
      name: `نسخة: ${c.name}`,
    }
    setConsumables(prev => [...prev, newItem])
    toast.success(`تم نسخ "${c.name}" بنجاح`)
  }

  const exportCSV = () => {
    const headers = "الرمز,الاسم,الفئة,الوحدة,المخزون,نقطة إعادة الطلب,الحد الأقصى,التكلفة,المورد,الموقع,الباركود,تاريخ الانتهاء\n"
    const rows = filtered.map(c =>
      `${c.id},${c.name},${c.category},${c.unit},${c.currentStock},${c.reorderLevel},${c.maxStock},${c.unitCost},${c.supplier},${c.location},${c.barcode},${c.expiryDate || ""}`
    ).join('\n')
    const blob = new Blob(["\uFEFF" + headers + rows], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = "consumables_definition.csv"; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  const printList = () => {
    const printContent = `
      <html dir="rtl"><head><title>سجل المستهلكات</title>
      <style>body{font-family:sans-serif;padding:20px}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:12px}th{background:#f5f5f5;font-weight:bold}.header{text-align:center;margin-bottom:20px}h1{font-size:18px}.low{color:red;font-weight:bold}</style></head>
      <body><div class="header"><h1>سجل تعريف المستهلكات</h1><p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p><p>عدد الأصناف: ${filtered.length}</p></div>
      <table><thead><tr><th>الرمز</th><th>الاسم</th><th>الفئة</th><th>الوحدة</th><th>المخزون</th><th>ROP</th><th>التكلفة</th><th>المورد</th><th>الموقع</th></tr></thead>
      <tbody>${filtered.map(c => `<tr><td>${c.id}</td><td>${c.name}</td><td>${c.category}</td><td>${c.unit}</td><td class="${c.currentStock <= c.reorderLevel ? 'low' : ''}">${c.currentStock}</td><td>${c.reorderLevel}</td><td>${formatCurrency(c.unitCost)}</td><td>${c.supplier}</td><td>${c.location}</td></tr>`).join('')}</tbody></table></body></html>`
    const w = window.open('', '_blank')
    if (w) { w.document.write(printContent); w.document.close(); w.print() }
  }

  const clearFilters = () => {
    setSearch(""); setCategoryFilter("all"); setStockFilter("all"); setSupplierFilter("all")
  }

  const hasActiveFilters = search || categoryFilter !== "all" || stockFilter !== "all" || supplierFilter !== "all"

  return (
    <Layout title="تعريف المستهلكات" subtitle="بطاقات المستهلكات ومعدلات الاستهلاك والتصنيف">
      <div className="space-y-6">
        {/* KPI Stats */}
        <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {[
            { title: "إجمالي الأصناف", value: consumables.length, icon: Package2, variant: "blue" as const },
            { title: "الفئات", value: new Set(consumables.map(c => c.category)).size, icon: FileType, variant: "green" as const },
            { title: "القيمة الإجمالية", value: formatCurrency(totalValue), icon: DollarSign, variant: "yellow" as const },
            { title: "تحت نقطة الطلب", value: lowStock, icon: AlertTriangle, variant: "peach" as const },
            { title: "منتهية الصلاحية", value: expiredCount, icon: AlertTriangle, variant: "peach" as const },
            { title: "معدل الدوران", value: `${avgTurnover}x`, icon: TrendingUp, variant: "blue" as const },
          ].map((s, i) => (
            <motion.div key={i} variants={item}>
              <StatCard {...s} />
            </motion.div>
          ))}
        </motion.div>

        {/* Toolbar */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex gap-2 items-center flex-1 min-w-0 flex-wrap">
            <div className="relative max-w-xs flex-1 min-w-[200px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالاسم، الرمز، الباركود..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="الفئة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الفئات</SelectItem>
                {CONSUMABLE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={stockFilter} onValueChange={v => setStockFilter(v as StockFilter)}>
              <SelectTrigger className="w-[150px]"><SelectValue placeholder="حالة المخزون" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                <SelectItem value="low">تحت نقطة الطلب</SelectItem>
                <SelectItem value="ok">مخزون كافي</SelectItem>
                <SelectItem value="expired">منتهية الصلاحية</SelectItem>
              </SelectContent>
            </Select>
            <Select value={supplierFilter} onValueChange={setSupplierFilter}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="المورد" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الموردين</SelectItem>
                {suppliers.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs text-muted-foreground">
                مسح الفلاتر
              </Button>
            )}
          </div>
          <div className="flex gap-2 items-center">
            <div className="flex border rounded-md overflow-hidden">
              <Button variant={viewMode === "table" ? "default" : "ghost"} size="icon" className="h-8 w-8 rounded-none" onClick={() => setViewMode("table")}>
                <List className="h-4 w-4" />
              </Button>
              <Button variant={viewMode === "cards" ? "default" : "ghost"} size="icon" className="h-8 w-8 rounded-none" onClick={() => setViewMode("cards")}>
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
            <Button variant="outline" size="sm" onClick={() => setShowAI(!showAI)}>
              <Brain className="h-4 w-4 ml-1" />{showAI ? "إخفاء AI" : "مساعد AI"}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm"><Download className="h-4 w-4 ml-1" />تصدير <ChevronDown className="h-3 w-3 mr-1" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={exportCSV}><Download className="h-4 w-4 ml-2" />تصدير CSV</DropdownMenuItem>
                <DropdownMenuItem onClick={printList}><Printer className="h-4 w-4 ml-2" />طباعة</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" onClick={() => { setEditItem(null); setFormOpen(true) }}>
              <Plus className="h-4 w-4 ml-1" />إضافة مستهلك
            </Button>
          </div>
        </motion.div>

        {/* Sort Controls */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}
          className="flex gap-2 items-center text-xs text-muted-foreground">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>ترتيب:</span>
          {[
            { key: "name", label: "الاسم" },
            { key: "stock", label: "المخزون" },
            { key: "cost", label: "القيمة" },
            { key: "category", label: "الفئة" },
          ].map(s => (
            <Button key={s.key} variant={sortBy === s.key ? "secondary" : "ghost"} size="sm" className="h-6 text-xs px-2"
              onClick={() => { if (sortBy === s.key) setSortDir(d => d === "asc" ? "desc" : "asc"); else { setSortBy(s.key); setSortDir("asc") } }}>
              {s.label} {sortBy === s.key && (sortDir === "asc" ? "↑" : "↓")}
            </Button>
          ))}
          <span className="mr-auto text-muted-foreground">{filtered.length} من {consumables.length} صنف</span>
        </motion.div>

        {/* AI Panel */}
        <AnimatePresence>
          {showAI && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <ConsumablesAIPanel consumables={consumables} requests={dbDispenseRequests} alerts={dbReorderAlerts} />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Content */}
        {viewMode === "table" ? (
          <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader><TableRow>
                    <TableHead className="text-right">الرمز</TableHead>
                    <TableHead className="text-right">الاسم</TableHead>
                    <TableHead className="text-right">الفئة</TableHead>
                    <TableHead className="text-right">الوحدة</TableHead>
                    <TableHead className="text-right">المعدل الشهري</TableHead>
                    <TableHead className="text-right">المخزون</TableHead>
                    <TableHead className="text-right">مستوى التعبئة</TableHead>
                    <TableHead className="text-right">التكلفة</TableHead>
                    <TableHead className="text-right">المورد</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    <AnimatePresence>
                      {filtered.map((c, i) => {
                        const isLow = c.currentStock <= c.reorderLevel
                        const stockPct = Math.min((c.currentStock / c.maxStock) * 100, 100)
                        const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date()
                        return (
                          <motion.tr key={c.id} initial={{ opacity: 0, x: 15 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                            transition={{ delay: i * 0.02 }} className="group hover:bg-muted/30 transition-colors cursor-pointer"
                            onClick={() => setDetailItem(c)}>
                            <TableCell className="font-mono text-primary text-xs">{c.id}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{c.name}</span>
                                {isExpired && <Badge variant="destructive" className="text-[9px] px-1 py-0">منتهي</Badge>}
                              </div>
                            </TableCell>
                            <TableCell><Badge variant="outline" className="text-xs">{c.category}</Badge></TableCell>
                            <TableCell className="text-xs">{c.unit}</TableCell>
                            <TableCell className="text-xs">{c.monthlyRate}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2 min-w-[100px]">
                                <span className={`text-sm font-bold ${isLow ? "text-destructive" : ""}`}>
                                  {c.currentStock}
                                  {isLow && <span className="text-[10px] mr-0.5">⚠️</span>}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div className="w-20">
                                    <Progress value={stockPct} className="h-2" />
                                    <span className="text-[10px] text-muted-foreground">{Math.round(stockPct)}%</span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent>{c.currentStock} / {c.maxStock}</TooltipContent>
                              </Tooltip>
                            </TableCell>
                            <TableCell className="text-xs">{formatCurrency(c.unitCost)}</TableCell>
                            <TableCell className="text-xs max-w-[120px] truncate">{c.supplier}</TableCell>
                            <TableCell onClick={e => e.stopPropagation()}>
                              <RowActionsMenu
                                onView={() => setDetailItem(c)}
                                onEdit={() => { setEditItem(c); setFormOpen(true) }}
                                onDelete={() => setDeleteItem(c)}
                                extraActions={[
                                  { label: "نسخ", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => handleDuplicate(c) }
                                ]}
                              />
                            </TableCell>
                          </motion.tr>
                        )
                      })}
                    </AnimatePresence>
                  </TableBody>
                </Table>
                {filtered.length === 0 && <p className="text-center text-muted-foreground py-8">لا توجد نتائج مطابقة للفلاتر المحددة</p>}
              </CardContent>
            </Card>
          </motion.div>
        ) : (
          <motion.div variants={container} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filtered.map(c => {
              const isLow = c.currentStock <= c.reorderLevel
              const stockPct = Math.min((c.currentStock / c.maxStock) * 100, 100)
              const isExpired = c.expiryDate && new Date(c.expiryDate) < new Date()
              const daysSupply = c.monthlyRate > 0 ? Math.round((c.currentStock / c.monthlyRate) * 30) : 999
              return (
                <motion.div key={c.id} variants={item}>
                  <Card className={`cursor-pointer hover:shadow-lg transition-all duration-300 hover:-translate-y-1 group relative overflow-hidden ${isLow ? "border-destructive/40" : ""}`}
                    onClick={() => setDetailItem(c)}>
                    {isLow && <div className="absolute top-0 left-0 right-0 h-1 bg-destructive" />}
                    {isExpired && <div className="absolute top-0 left-0 right-0 h-1 bg-warning" />}
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-mono text-xs text-primary mb-0.5">{c.id}</p>
                          <h3 className="font-bold text-sm leading-tight">{c.name}</h3>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost" className="h-7 w-7 opacity-0 group-hover:opacity-100" onClick={e => e.stopPropagation()}>
                              <SlidersHorizontal className="h-3.5 w-3.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={e => { e.stopPropagation(); setEditItem(c); setFormOpen(true) }}><Edit className="h-4 w-4 ml-2" />تعديل</DropdownMenuItem>
                            <DropdownMenuItem onClick={e => { e.stopPropagation(); handleDuplicate(c) }}><Copy className="h-4 w-4 ml-2" />نسخ</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={e => { e.stopPropagation(); setDeleteItem(c) }} className="text-destructive"><Trash2 className="h-4 w-4 ml-2" />حذف</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <div className="flex gap-1 flex-wrap">
                        <Badge variant="outline" className="text-[10px]">{c.category}</Badge>
                        {isLow && <Badge variant="destructive" className="text-[10px]">مخزون منخفض</Badge>}
                        {isExpired && <Badge className="text-[10px] bg-warning/15 text-warning border-warning/30">منتهي الصلاحية</Badge>}
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">المخزون</span>
                          <span className={`font-bold ${isLow ? "text-destructive" : ""}`}>{c.currentStock} / {c.maxStock}</span>
                        </div>
                        <Progress value={stockPct} className="h-1.5" />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <DollarSign className="h-3 w-3" />
                          {formatCurrency(c.unitCost)}
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <TrendingUp className="h-3 w-3" />
                          {c.monthlyRate} {c.unit}/شهر
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Truck className="h-3 w-3" />
                          <span className="truncate">{c.supplier.split(' ').slice(0, 2).join(' ')}</span>
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          <span className="truncate">{daysSupply} يوم تغطية</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )
            })}
            {filtered.length === 0 && (
              <div className="col-span-full text-center text-muted-foreground py-12">لا توجد نتائج مطابقة</div>
            )}
          </motion.div>
        )}
      </div>

      <ConsumableFormDialog open={formOpen} onOpenChange={setFormOpen} consumable={editItem} onSave={handleSave} />
      <ConsumableDetailSheet
        open={!!detailItem}
        onOpenChange={() => setDetailItem(null)}
        consumable={detailItem}
        onEdit={c => { setDetailItem(null); setEditItem(c); setFormOpen(true) }}
        onDuplicate={c => { setDetailItem(null); handleDuplicate(c) }}
        onDelete={c => { setDetailItem(null); setDeleteItem(c) }}
      />
      <ConfirmDialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)} title="حذف مستهلك" description={`هل أنت متأكد من حذف "${deleteItem?.name}"؟ سيتم حذف جميع بيانات هذا الصنف نهائياً.`} onConfirm={handleDelete} />
    </Layout>
  )
}
