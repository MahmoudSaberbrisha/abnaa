import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Textarea } from "@/components/ui/textarea"
import { Plus, Search, Building, Warehouse as WarehouseIcon, Package, Edit, Trash2, Download, Printer, MapPin, Users, AlertTriangle, Phone, Clock, Ruler, Layers, Grid3X3, Copy, Eye } from "lucide-react"
import { PieChart as RPieChart, Pie, Cell, Tooltip as RTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { getWarehouseStatusColor, getItemStatusColor, formatCurrency, type Warehouse, type WarehouseZone } from "@/utils/inventoryHelpers"
import { useWarehouses, useInventoryItems, useStockMovements } from "@/hooks/useInventoryData"
import { WarehouseZoneMap } from "@/components/inventory/WarehouseZoneMap"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } }
const itemVariants = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } } }

const aiActions: AIQuickAction[] = [
  { id: "optimize", label: "تحسين الإشغال", icon: WarehouseIcon, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل نسب إشغال المستودعات والمناطق وقدم توصيات لتحسين استخدام المساحات وإعادة توزيع الأصناف بين المناطق" },
  { id: "forecast", label: "توقعات المخزون", icon: Package, color: "text-success", bgColor: "bg-success/10", prompt: "توقع احتياجات المخزون القادمة بناءً على حركات الصرف والاستلام التاريخية واقترح توسعات مطلوبة" },
  { id: "risk", label: "تحليل المخاطر", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "حدد مخاطر المخزون: تركز مخزني، مناطق مشبعة، مستودعات تحتاج صيانة، وعدم توازن التوزيع" },
  { id: "layout", label: "تحسين التخطيط", icon: Grid3X3, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل تخطيط المناطق والممرات والأرفف واقترح إعادة هيكلة لتحسين كفاءة التخزين والوصول" },
]

const getZoneTypeColor = (type: string) => {
  const map: Record<string, string> = {
    "تخزين عام": "bg-primary/15 text-primary border-primary/30",
    "تبريد": "bg-blue-500/15 text-blue-600 border-blue-500/30",
    "مواد خطرة": "bg-destructive/15 text-destructive border-destructive/30",
    "تخزين ثقيل": "bg-warning/15 text-warning border-warning/30",
    "مواد حساسة": "bg-purple-500/15 text-purple-600 border-purple-500/30",
  }
  return map[type] || "bg-muted text-muted-foreground"
}

export default function Warehouses() {
  const { warehouses, loading: whLoading, addWarehouse, updateWarehouse, deleteWarehouse, addZone, updateZone, deleteZone } = useWarehouses()
  const { items: allItems } = useInventoryItems()
  const { movements: allMovements } = useStockMovements()
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterType, setFilterType] = useState("all")
  const [showNew, setShowNew] = useState(false)
  const [selected, setSelected] = useState<Warehouse | null>(null)
  const [editWH, setEditWH] = useState<Warehouse | null>(null)
  const [deleteWHState, setDeleteWHState] = useState<Warehouse | null>(null)
  const [showAddZone, setShowAddZone] = useState<string | null>(null)
  const [editZoneState, setEditZoneState] = useState<{ whId: string; zone: WarehouseZone } | null>(null)
  const [deleteZoneState, setDeleteZoneState] = useState<{ whId: string; zoneId: string; zoneName: string } | null>(null)

  const filtered = useMemo(() => warehouses.filter(w => {
    const matchSearch = w.name.includes(search) || w.id.includes(search) || w.location.includes(search) || w.manager.includes(search)
    const matchStatus = filterStatus === "all" || w.status === filterStatus
    const matchType = filterType === "all" || w.type === filterType
    return matchSearch && matchStatus && matchType
  }), [warehouses, search, filterStatus, filterType])

  const stats = {
    total: warehouses.length,
    active: warehouses.filter(w => w.status === "نشط").length,
    totalItems: warehouses.reduce((s, w) => s + w.itemCount, 0),
    avgUtil: warehouses.length ? Math.round(warehouses.reduce((s, w) => s + w.utilization, 0) / warehouses.length) : 0,
    totalCapacity: warehouses.reduce((s, w) => s + w.capacity, 0),
    totalShelves: warehouses.reduce((s, w) => s + w.shelves, 0),
    totalArea: warehouses.reduce((s, w) => s + (w.area || 0), 0),
    totalZones: warehouses.reduce((s, w) => s + w.zones.length, 0),
    highUtil: warehouses.filter(w => w.utilization > 85).length,
    totalValue: warehouses.reduce((s, w) => {
      const items = allItems.filter(i => i.warehouse === w.name)
      return s + items.reduce((v, i) => v + i.currentStock * i.unitCost, 0)
    }, 0),
  }

  const handleNew = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    await addWarehouse({
      name: fd.get("name") as string,
      location: fd.get("location") as string,
      manager: fd.get("manager") as string,
      managerPhone: fd.get("managerPhone") as string,
      status: "نشط",
      type: fd.get("type") as Warehouse["type"],
      capacity: Number(fd.get("capacity")),
      utilization: 0,
      itemCount: 0,
      shelves: Number(fd.get("shelves")),
      area: Number(fd.get("area")) || undefined,
      operatingHours: fd.get("operatingHours") as string,
      notes: fd.get("notes") as string,
    })
    setShowNew(false)
    toast.success("تم إضافة المستودع")
  }

  const handleEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editWH) return
    const fd = new FormData(e.currentTarget)
    await updateWarehouse(editWH.id, {
      name: fd.get("name") as string,
      location: fd.get("location") as string,
      manager: fd.get("manager") as string,
      managerPhone: fd.get("managerPhone") as string,
      capacity: Number(fd.get("capacity")),
      shelves: Number(fd.get("shelves")),
      area: Number(fd.get("area")) || undefined,
      operatingHours: fd.get("operatingHours") as string,
      notes: fd.get("notes") as string,
      status: fd.get("status") as Warehouse["status"],
      type: fd.get("type") as Warehouse["type"],
    })
    setEditWH(null)
    toast.success("تم حفظ التعديلات")
  }

  const handleDelete = async () => {
    if (!deleteWHState) return
    await deleteWarehouse(deleteWHState.id)
    setDeleteWHState(null)
    toast.error(`تم حذف المستودع ${deleteWHState.name}`)
  }

  const handleAddZone = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!showAddZone) return
    const fd = new FormData(e.currentTarget)
    await addZone(showAddZone, {
      name: fd.get("name") as string,
      type: fd.get("type") as WarehouseZone["type"],
      aisles: Number(fd.get("aisles")),
      shelvesPerAisle: Number(fd.get("shelvesPerAisle")),
      capacity: Number(fd.get("capacity")),
      currentLoad: 0,
      temperature: fd.get("temperature") as string || undefined,
    })
    if (selected?.id === showAddZone) setSelected(null)
    setShowAddZone(null)
    toast.success("تم إضافة المنطقة")
  }

  const handleEditZone = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editZoneState) return
    const fd = new FormData(e.currentTarget)
    await updateZone(editZoneState.zone.id, {
      name: fd.get("name") as string,
      type: fd.get("type") as WarehouseZone["type"],
      aisles: Number(fd.get("aisles")),
      shelvesPerAisle: Number(fd.get("shelvesPerAisle")),
      capacity: Number(fd.get("capacity")),
      currentLoad: Number(fd.get("currentLoad")),
      temperature: fd.get("temperature") as string || undefined,
    })
    if (selected?.id === editZoneState.whId) setSelected(null)
    setEditZoneState(null)
    toast.success("تم تعديل المنطقة")
  }

  const handleDeleteZone = async () => {
    if (!deleteZoneState) return
    await deleteZone(deleteZoneState.zoneId)
    if (selected?.id === deleteZoneState.whId) setSelected(null)
    setDeleteZoneState(null)
    toast.error("تم حذف المنطقة")
  }

  const handleDuplicate = async (w: Warehouse) => {
    const result = await addWarehouse({
      ...w,
      name: `نسخة: ${w.name}`,
      utilization: 0,
      itemCount: 0,
    })
    if (result) toast.success("تم نسخ المستودع")
  }

  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const h = "الرمز,الاسم,النوع,الموقع,المسؤول,الحالة,السعة,الإشغال%,الأصناف,الأرفف,المساحة,المناطق\n"
    const rows = filtered.map(w => `${w.id},${w.name},${w.type},${w.location},${w.manager},${w.status},${w.capacity},${w.utilization},${w.itemCount},${w.shelves},${w.area || "—"},${w.zones.length}`).join("\n")
    const blob = new Blob([bom + h + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "warehouses.csv"; a.click()
    toast.success("تم تصدير CSV")
  }

  const handlePrint = () => {
    const html = `<html dir="rtl"><head><title>سجل المستودعات</title>
    <style>body{font-family:Arial;padding:20px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #ddd;padding:6px;text-align:right}th{background:#f5f5f5}.header{text-align:center;margin-bottom:20px}.stats{display:flex;gap:15px;justify-content:center;margin-bottom:15px;flex-wrap:wrap}.stat{padding:8px 16px;background:#f0f0f0;border-radius:6px;font-size:12px}.high{color:red;font-weight:bold}</style></head><body>
    <div class="header"><h2>سجل المستودعات والمناطق</h2><p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</p></div>
    <div class="stats"><div class="stat">إجمالي: ${filtered.length}</div><div class="stat">نشط: ${stats.active}</div><div class="stat">الإشغال: ${stats.avgUtil}%</div><div class="stat">القيمة: ${formatCurrency(stats.totalValue)}</div></div>
    <table><thead><tr><th>الرمز</th><th>الاسم</th><th>النوع</th><th>الموقع</th><th>المسؤول</th><th>السعة</th><th>الإشغال</th><th>الأصناف</th><th>الأرفف</th><th>المناطق</th><th>الحالة</th></tr></thead>
    <tbody>${filtered.map(w => `<tr><td>${w.id}</td><td>${w.name}</td><td>${w.type}</td><td>${w.location}</td><td>${w.manager}</td><td>${w.capacity}</td><td class="${w.utilization > 85 ? "high" : ""}">${w.utilization}%</td><td>${w.itemCount}</td><td>${w.shelves}</td><td>${w.zones.length}</td><td>${w.status}</td></tr>`).join("")}</tbody></table>
    ${filtered.map(w => w.zones.length > 0 ? `<h4 style="margin-top:15px">${w.name} - المناطق:</h4><table><thead><tr><th>المنطقة</th><th>النوع</th><th>الممرات</th><th>الأرفف/ممر</th><th>السعة</th><th>الحمل</th><th>الإشغال</th></tr></thead><tbody>${w.zones.map(z => `<tr><td>${z.name}</td><td>${z.type}</td><td>${z.aisles}</td><td>${z.shelvesPerAisle}</td><td>${z.capacity}</td><td>${z.currentLoad}</td><td class="${z.capacity > 0 && (z.currentLoad / z.capacity * 100) > 85 ? "high" : ""}">${z.capacity > 0 ? Math.round(z.currentLoad / z.capacity * 100) : 0}%</td></tr>`).join("")}</tbody></table>` : "").join("")}
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const getWarehouseItems = (wh: Warehouse) => allItems.filter(i => i.warehouse === wh.name)
  const getWarehouseMovements = (wh: Warehouse) => allMovements.filter(m => m.fromWarehouse === wh.name || m.toWarehouse === wh.name)

  const clearFilters = () => { setSearch(""); setFilterStatus("all"); setFilterType("all") }
  const hasFilters = search || filterStatus !== "all" || filterType !== "all"

  const buildContext = useCallback(() => `المستودعات: ${warehouses.length} (نشطة: ${stats.active})\nإجمالي الأصناف: ${stats.totalItems}\nمتوسط الإشغال: ${stats.avgUtil}%\nإجمالي المناطق: ${stats.totalZones}\nمستودعات فوق 85%: ${stats.highUtil}\nالقيمة الكلية: ${formatCurrency(stats.totalValue)}\nالتفاصيل:\n${warehouses.map(w => `${w.id} ${w.name} (${w.type}): إشغال ${w.utilization}%, أصناف ${w.itemCount}, سعة ${w.capacity}, مناطق ${w.zones.length}\n  المناطق: ${w.zones.map(z => `${z.name} [${z.type}]: ${z.currentLoad}/${z.capacity} (${z.capacity > 0 ? Math.round(z.currentLoad / z.capacity * 100) : 0}%)`).join(" | ")}`).join("\n")}`, [warehouses, stats])

  const ZoneForm = ({ zone, onSubmit, onCancel }: { zone?: WarehouseZone; onSubmit: (e: React.FormEvent<HTMLFormElement>) => void; onCancel: () => void }) => (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2"><Label>اسم المنطقة</Label><Input name="name" defaultValue={zone?.name} required /></div>
        <div className="space-y-2">
          <Label>نوع التخزين</Label>
          <Select name="type" defaultValue={zone?.type || "تخزين عام"}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="تخزين عام">تخزين عام</SelectItem>
              <SelectItem value="تبريد">تبريد</SelectItem>
              <SelectItem value="مواد خطرة">مواد خطرة</SelectItem>
              <SelectItem value="تخزين ثقيل">تخزين ثقيل</SelectItem>
              <SelectItem value="مواد حساسة">مواد حساسة</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2"><Label>عدد الممرات</Label><Input name="aisles" type="number" min={1} defaultValue={zone?.aisles || 1} required /></div>
        <div className="space-y-2"><Label>أرفف/ممر</Label><Input name="shelvesPerAisle" type="number" min={1} defaultValue={zone?.shelvesPerAisle || 2} required /></div>
        <div className="space-y-2"><Label>السعة</Label><Input name="capacity" type="number" min={1} defaultValue={zone?.capacity} required /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {zone && <div className="space-y-2"><Label>الحمل الحالي</Label><Input name="currentLoad" type="number" defaultValue={zone.currentLoad} /></div>}
        <div className="space-y-2"><Label>درجة الحرارة (اختياري)</Label><Input name="temperature" defaultValue={zone?.temperature} placeholder="مثال: 18-22°C" /></div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" className="flex-1">{zone ? "حفظ" : "إضافة المنطقة"}</Button>
        <Button type="button" variant="outline" onClick={onCancel}>إلغاء</Button>
      </div>
    </form>
  )

  return (
    <Layout title="إدارة المستودعات" subtitle="تعريف المستودعات والمناطق والأرفف مع مراقبة الإشغال">
      <motion.div className="space-y-6" initial="hidden" animate="visible" variants={containerVariants}>
        {/* KPIs */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard title="عدد المستودعات" value={stats.total} icon={WarehouseIcon} variant="blue" />
          <StatCard title="مستودعات نشطة" value={stats.active} icon={Building} variant="green" />
          <StatCard title="متوسط الإشغال" value={`${stats.avgUtil}%`} icon={WarehouseIcon} variant={stats.avgUtil > 80 ? "peach" : "green"} />
          <StatCard title="إجمالي المناطق" value={stats.totalZones} icon={Grid3X3} variant="yellow" />
          <StatCard title="قيمة المخزون" value={formatCurrency(stats.totalValue)} icon={Package} variant="green" />
        </motion.div>

        {/* Utilization Alerts */}
        {stats.highUtil > 0 && (
          <motion.div variants={itemVariants}>
            <Card className="border-destructive/30 bg-destructive/5">
              <CardContent className="pt-4">
                <h3 className="font-bold text-sm mb-2 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-destructive" />تنبيه إشغال مرتفع</h3>
                <div className="flex flex-wrap gap-2">
                  {warehouses.filter(w => w.utilization > 85).map(w => (
                    <Badge key={w.id} variant="outline" className="border-destructive/50 text-destructive cursor-pointer" onClick={() => setSelected(w)}>
                      {w.name}: {w.utilization}% ⚠️
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Filters */}
        <motion.div variants={itemVariants} className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو الموقع أو المسؤول..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الحالات</SelectItem>
              <SelectItem value="نشط">نشط</SelectItem>
              <SelectItem value="غير نشط">غير نشط</SelectItem>
              <SelectItem value="قيد الصيانة">قيد الصيانة</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[150px]"><SelectValue placeholder="النوع" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل الأنواع</SelectItem>
              <SelectItem value="مستودع رئيسي">مستودع رئيسي</SelectItem>
              <SelectItem value="مستودع فرعي">مستودع فرعي</SelectItem>
              <SelectItem value="مخزن مؤقت">مخزن مؤقت</SelectItem>
              <SelectItem value="مستودع خارجي">مستودع خارجي</SelectItem>
            </SelectContent>
          </Select>
          {hasFilters && <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">مسح الفلاتر</Button>}
          <div className="flex-1" />
          <Button variant="outline" size="sm" onClick={handlePrint}><Printer className="h-4 w-4 ml-1" />طباعة</Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV}><Download className="h-4 w-4 ml-1" />تصدير</Button>
          <Button onClick={() => setShowNew(true)}><Plus className="h-4 w-4 ml-1" />مستودع جديد</Button>
        </motion.div>

        {/* Warehouse Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(w => {
            const whItems = getWarehouseItems(w)
            const lowItems = whItems.filter(i => i.status === "منخفض" || i.status === "نفد")
            const whValue = whItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0)
            return (
              <Card key={w.id} className="cursor-pointer hover:shadow-md transition-all group" onClick={() => setSelected(w)}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className={getWarehouseStatusColor(w.status)}>{w.status}</Badge>
                      <Badge variant="outline" className="text-xs">{w.type}</Badge>
                      {lowItems.length > 0 && <Badge variant="outline" className="text-warning border-warning/30 text-[10px]"><AlertTriangle className="h-3 w-3 ml-0.5" />{lowItems.length}</Badge>}
                    </div>
                    <div className="text-right">
                      <h3 className="font-bold">{w.name}</h3>
                      <p className="text-xs text-muted-foreground font-mono">{w.id}</p>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />الموقع</span><span className="text-xs">{w.location}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3" />المسؤول</span><span>{w.manager}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">الأصناف / الأرفف</span><span className="font-bold">{w.itemCount} / {w.shelves}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground flex items-center gap-1"><Layers className="h-3 w-3" />المناطق</span><span className="font-bold">{w.zones.length}</span></div>
                    <div>
                      <div className="flex justify-between mb-1"><span className="text-muted-foreground">الإشغال</span><span className={cn("font-bold", w.utilization > 85 ? "text-destructive" : w.utilization > 70 ? "text-warning" : "text-success")}>{w.utilization}%</span></div>
                      <Progress value={w.utilization} className={cn("h-2", w.utilization > 85 ? "[&>div]:bg-destructive" : w.utilization > 70 ? "[&>div]:bg-warning" : "[&>div]:bg-success")} />
                    </div>
                    <div className="flex justify-between"><span className="text-muted-foreground">قيمة المخزون</span><span className="font-bold text-primary">{formatCurrency(whValue)}</span></div>
                  </div>
                  <div className="flex gap-1 mt-3 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                    <Button size="sm" variant="ghost" onClick={() => setSelected(w)}><Eye className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditWH(w)}><Edit className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDuplicate(w)}><Copy className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => setDeleteWHState(w)}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
          {filtered.length === 0 && <div className="col-span-2 text-center py-12 text-muted-foreground">لا توجد نتائج</div>}
        </motion.div>

        {/* Detail Dialog */}
        <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            {selected && (() => {
              const whItems = getWarehouseItems(selected)
              const whMovements = getWarehouseMovements(selected)
              const whValue = whItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0)
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3 flex-wrap">
                      <WarehouseIcon className="h-5 w-5 text-primary" />
                      <span className="font-mono text-primary">{selected.id}</span>
                      <span className="font-bold">{selected.name}</span>
                      <Badge className={getWarehouseStatusColor(selected.status)}>{selected.status}</Badge>
                      <Badge variant="outline">{selected.type}</Badge>
                    </DialogTitle>
                  </DialogHeader>
                  <Tabs defaultValue="info">
                    <FormTabs
                      tabs={[
                        { id: "info", label: "البيانات", icon: WarehouseIcon },
                        { id: "zones", label: `المناطق (${selected.zones.length})`, icon: Grid3X3 },
                        { id: "items", label: `الأصناف (${whItems.length})`, icon: Package },
                        { id: "movements", label: `الحركات (${whMovements.length})`, icon: Clock },
                      ]}
                      activeTab={"info"}
                      onTabChange={() => {}}
                    />

                    {/* Info Tab */}
                    <TabsContent value="info" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                        <div><span className="text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />الموقع:</span> <span className="font-medium">{selected.location}</span></div>
                        <div><span className="text-muted-foreground flex items-center gap-1"><Users className="h-3 w-3" />المسؤول:</span> <span className="font-medium">{selected.manager}</span></div>
                        {selected.managerPhone && <div><span className="text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />الهاتف:</span> <span className="font-mono">{selected.managerPhone}</span></div>}
                        <div><span className="text-muted-foreground">السعة:</span> <span className="font-bold">{selected.capacity}</span></div>
                        <div><span className="text-muted-foreground">الأرفف:</span> <span className="font-bold">{selected.shelves}</span></div>
                        {selected.area && <div><span className="text-muted-foreground flex items-center gap-1"><Ruler className="h-3 w-3" />المساحة:</span> <span className="font-bold">{selected.area} م²</span></div>}
                        {selected.operatingHours && <div><span className="text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" />ساعات العمل:</span> {selected.operatingHours}</div>}
                        {selected.lastInspection && <div><span className="text-muted-foreground">آخر تفتيش:</span> {selected.lastInspection}</div>}
                      </div>
                      {selected.notes && <div className="text-sm p-3 bg-muted/50 rounded"><span className="text-muted-foreground">ملاحظات:</span> {selected.notes}</div>}
                      <div className="space-y-2">
                        <div className="flex justify-between"><span>نسبة الإشغال</span><span className="font-bold">{selected.utilization}%</span></div>
                        <Progress value={selected.utilization} className={cn("h-3", selected.utilization > 85 ? "[&>div]:bg-destructive" : "[&>div]:bg-success")} />
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <Card className="bg-primary/5 border-primary/20"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">الأصناف</p><p className="text-xl font-bold text-primary">{whItems.length}</p></CardContent></Card>
                        <Card className="bg-warning/5 border-warning/20"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">منخفض/نفد</p><p className="text-xl font-bold text-warning">{whItems.filter(i => i.status === "منخفض" || i.status === "نفد").length}</p></CardContent></Card>
                        <Card className="bg-success/5 border-success/20"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">قيمة المخزون</p><p className="text-lg font-bold text-success">{formatCurrency(whValue)}</p></CardContent></Card>
                        <Card className="bg-primary/5 border-primary/20"><CardContent className="p-3 text-center"><p className="text-xs text-muted-foreground">المناطق</p><p className="text-xl font-bold text-primary">{selected.zones.length}</p></CardContent></Card>
                      </div>

                      {/* Charts Section */}
                      {selected.zones.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                          {/* Pie Chart - Zone Type Distribution */}
                          <Card>
                            <CardContent className="p-4">
                              <h4 className="text-sm font-semibold mb-3 text-center">توزيع المناطق حسب النوع</h4>
                              {(() => {
                                const typeMap: Record<string, number> = {}
                                selected.zones.forEach(z => { typeMap[z.type] = (typeMap[z.type] || 0) + 1 })
                                const pieData = Object.entries(typeMap).map(([name, value]) => ({ name, value }))
                                const COLORS = ["hsl(var(--primary))", "hsl(199, 89%, 48%)", "hsl(var(--warning))", "hsl(var(--destructive))", "hsl(270, 50%, 55%)"]
                                return (
                                  <ResponsiveContainer width="100%" height={200}>
                                    <RPieChart>
                                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                                        {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                                      </Pie>
                                      <RTooltip formatter={(v: number) => [v, 'مناطق']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }} />
                                    </RPieChart>
                                  </ResponsiveContainer>
                                )
                              })()}
                              <div className="flex flex-wrap justify-center gap-3 mt-2">
                                {(() => {
                                  const typeMap: Record<string, number> = {}
                                  selected.zones.forEach(z => { typeMap[z.type] = (typeMap[z.type] || 0) + 1 })
                                  const COLORS = ["hsl(var(--primary))", "hsl(199, 89%, 48%)", "hsl(var(--warning))", "hsl(var(--destructive))", "hsl(270, 50%, 55%)"]
                                  return Object.entries(typeMap).map(([name, count], i) => (
                                    <div key={name} className="flex items-center gap-1.5 text-xs">
                                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                                      <span className="text-muted-foreground">{name}</span>
                                      <span className="font-bold">({count})</span>
                                    </div>
                                  ))
                                })()}
                              </div>
                            </CardContent>
                          </Card>

                          {/* Bar Chart - Zone Occupancy Comparison */}
                          <Card>
                            <CardContent className="p-4">
                              <h4 className="text-sm font-semibold mb-3 text-center">مقارنة الإشغال بين المناطق</h4>
                              {(() => {
                                const barData = selected.zones.map(z => ({
                                  name: z.name.length > 10 ? z.name.slice(0, 10) + '…' : z.name,
                                  occupancy: z.capacity > 0 ? Math.round((z.currentLoad / z.capacity) * 100) : 0,
                                  capacity: z.capacity,
                                  stock: z.currentLoad,
                                }))
                                return (
                                  <ResponsiveContainer width="100%" height={200}>
                                    <BarChart data={barData} barSize={28}>
                                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                                      <XAxis dataKey="name" fontSize={10} tickLine={false} />
                                      <YAxis fontSize={10} tickLine={false} domain={[0, 100]} tickFormatter={v => `${v}%`} />
                                      <RTooltip
                                        formatter={(v: number, name: string) => [`${v}%`, 'نسبة الإشغال']}
                                        contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '12px' }}
                                      />
                                      <Bar dataKey="occupancy" name="الإشغال" radius={[4, 4, 0, 0]}>
                                        {barData.map((entry, i) => (
                                          <Cell key={i} fill={entry.occupancy > 85 ? "hsl(var(--destructive))" : entry.occupancy > 70 ? "hsl(var(--warning))" : "hsl(var(--success))"} />
                                        ))}
                                      </Bar>
                                    </BarChart>
                                  </ResponsiveContainer>
                                )
                              })()}
                            </CardContent>
                          </Card>
                        </div>
                      )}
                    </TabsContent>

                    {/* Zones Tab - Interactive Map */}
                    <TabsContent value="zones" className="mt-4">
                      <WarehouseZoneMap
                        warehouse={selected}
                        onAddZone={() => setShowAddZone(selected.id)}
                        onEditZone={(z) => setEditZoneState({ whId: selected.id, zone: z })}
                        onDeleteZone={(zId, zName) => setDeleteZoneState({ whId: selected.id, zoneId: zId, zoneName: zName })}
                      />
                    </TabsContent>

                    {/* Items Tab */}
                    <TabsContent value="items" className="mt-4">
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead className="text-right">الرمز</TableHead>
                          <TableHead className="text-right">الصنف</TableHead>
                          <TableHead className="text-right">المخزون</TableHead>
                          <TableHead className="text-right">ROP</TableHead>
                          <TableHead className="text-right">التكلفة</TableHead>
                          <TableHead className="text-right">الحالة</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {whItems.map(i => (
                            <TableRow key={i.id}>
                              <TableCell className="font-mono text-xs text-primary">{i.id}</TableCell>
                              <TableCell className="font-medium text-sm">{i.name}</TableCell>
                              <TableCell className={cn("font-bold", i.currentStock <= i.reorderPoint && "text-destructive")}>{i.currentStock} {i.unit}</TableCell>
                              <TableCell className="text-xs">{i.reorderPoint}</TableCell>
                              <TableCell>{formatCurrency(i.unitCost)}</TableCell>
                              <TableCell><Badge className={getItemStatusColor(i.status)}>{i.status}</Badge></TableCell>
                            </TableRow>
                          ))}
                          {whItems.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">لا توجد أصناف</TableCell></TableRow>}
                        </TableBody>
                      </Table>
                    </TabsContent>

                    {/* Movements Tab */}
                    <TabsContent value="movements" className="mt-4">
                      <Table>
                        <TableHeader><TableRow>
                          <TableHead className="text-right">الرقم</TableHead>
                          <TableHead className="text-right">النوع</TableHead>
                          <TableHead className="text-right">الصنف</TableHead>
                          <TableHead className="text-right">الكمية</TableHead>
                          <TableHead className="text-right">المنفذ</TableHead>
                          <TableHead className="text-right">التاريخ</TableHead>
                        </TableRow></TableHeader>
                        <TableBody>
                          {whMovements.map(m => (
                            <TableRow key={m.id}>
                              <TableCell className="font-mono text-xs">{m.id}</TableCell>
                              <TableCell><Badge variant="outline">{m.type}</Badge></TableCell>
                              <TableCell className="text-sm">{m.itemName}</TableCell>
                              <TableCell className="font-bold">{m.quantity}</TableCell>
                              <TableCell className="text-sm">{m.performedBy}</TableCell>
                              <TableCell className="text-xs">{new Date(m.date).toLocaleDateString("ar-SA")}</TableCell>
                            </TableRow>
                          ))}
                          {whMovements.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-6 text-muted-foreground">لا توجد حركات</TableCell></TableRow>}
                        </TableBody>
                      </Table>
                    </TabsContent>
                  </Tabs>
                  <DialogFooter className="gap-2">
                    <Button variant="outline" onClick={() => { setSelected(null); setEditWH(selected) }}>تعديل</Button>
                    <Button variant="outline" onClick={() => handleDuplicate(selected)}>نسخ</Button>
                    <Button variant="destructive" onClick={() => { setSelected(null); setDeleteWHState(selected) }}>حذف</Button>
                  </DialogFooter>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* New Warehouse */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>إضافة مستودع جديد</DialogTitle></DialogHeader>
            <form onSubmit={handleNew} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>اسم المستودع</Label><Input name="name" required /></div>
                <div className="space-y-2">
                  <Label>النوع</Label>
                  <Select name="type" defaultValue="مستودع رئيسي">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="مستودع رئيسي">مستودع رئيسي</SelectItem>
                      <SelectItem value="مستودع فرعي">مستودع فرعي</SelectItem>
                      <SelectItem value="مخزن مؤقت">مخزن مؤقت</SelectItem>
                      <SelectItem value="مستودع خارجي">مستودع خارجي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>الموقع</Label><Input name="location" required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المسؤول</Label><Input name="manager" required /></div>
                <div className="space-y-2"><Label>هاتف المسؤول</Label><Input name="managerPhone" /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>السعة</Label><Input name="capacity" type="number" required /></div>
                <div className="space-y-2"><Label>عدد الأرفف</Label><Input name="shelves" type="number" required /></div>
                <div className="space-y-2"><Label>المساحة (م²)</Label><Input name="area" type="number" /></div>
              </div>
              <div className="space-y-2"><Label>ساعات العمل</Label><Input name="operatingHours" placeholder="مثال: 07:00 - 16:00" /></div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" /></div>
              <Button type="submit" className="w-full">إضافة المستودع</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Warehouse */}
        <Dialog open={!!editWH} onOpenChange={() => setEditWH(null)}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
            {editWH && (
              <>
                <DialogHeader><DialogTitle>تعديل المستودع {editWH.id}</DialogTitle></DialogHeader>
                <form onSubmit={handleEdit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>اسم المستودع</Label><Input name="name" defaultValue={editWH.name} required /></div>
                    <div className="space-y-2">
                      <Label>النوع</Label>
                      <Select name="type" defaultValue={editWH.type}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="مستودع رئيسي">مستودع رئيسي</SelectItem>
                          <SelectItem value="مستودع فرعي">مستودع فرعي</SelectItem>
                          <SelectItem value="مخزن مؤقت">مخزن مؤقت</SelectItem>
                          <SelectItem value="مستودع خارجي">مستودع خارجي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2"><Label>الموقع</Label><Input name="location" defaultValue={editWH.location} required /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>المسؤول</Label><Input name="manager" defaultValue={editWH.manager} required /></div>
                    <div className="space-y-2"><Label>هاتف المسؤول</Label><Input name="managerPhone" defaultValue={editWH.managerPhone} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>السعة</Label><Input name="capacity" type="number" defaultValue={editWH.capacity} required /></div>
                    <div className="space-y-2"><Label>عدد الأرفف</Label><Input name="shelves" type="number" defaultValue={editWH.shelves} required /></div>
                    <div className="space-y-2"><Label>المساحة (م²)</Label><Input name="area" type="number" defaultValue={editWH.area} /></div>
                  </div>
                  <div className="space-y-2"><Label>ساعات العمل</Label><Input name="operatingHours" defaultValue={editWH.operatingHours} /></div>
                  <div className="space-y-2">
                    <Label>الحالة</Label>
                    <Select name="status" defaultValue={editWH.status}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="نشط">نشط</SelectItem>
                        <SelectItem value="غير نشط">غير نشط</SelectItem>
                        <SelectItem value="قيد الصيانة">قيد الصيانة</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editWH.notes} /></div>
                  <Button type="submit" className="w-full">حفظ التعديلات</Button>
                </form>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Add Zone */}
        <Dialog open={!!showAddZone} onOpenChange={() => setShowAddZone(null)}>
          <DialogContent><DialogHeader><DialogTitle>إضافة منطقة تخزين جديدة</DialogTitle></DialogHeader>
            <ZoneForm onSubmit={handleAddZone} onCancel={() => setShowAddZone(null)} />
          </DialogContent>
        </Dialog>

        {/* Edit Zone */}
        <Dialog open={!!editZoneState} onOpenChange={() => setEditZoneState(null)}>
          <DialogContent><DialogHeader><DialogTitle>تعديل المنطقة</DialogTitle></DialogHeader>
            {editZoneState && <ZoneForm zone={editZoneState.zone} onSubmit={handleEditZone} onCancel={() => setEditZoneState(null)} />}
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteWHState} onOpenChange={() => setDeleteWHState(null)} title="حذف المستودع" description={`هل تريد حذف "${deleteWHState?.name}"؟ لا يمكن التراجع.`} onConfirm={handleDelete} confirmText="حذف" variant="danger" />
        <ConfirmDialog open={!!deleteZoneState} onOpenChange={() => setDeleteZoneState(null)} title="حذف المنطقة" description={`هل تريد حذف المنطقة "${deleteZoneState?.zoneName}"؟`} onConfirm={handleDeleteZone} confirmText="حذف" variant="danger" />

        <PageAIAnalysisPanel title="تحليلات المستودعات الذكية" actions={aiActions} buildContext={buildContext} />
      </motion.div>
    </Layout>
  )
}
