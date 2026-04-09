import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Search, Eye, FolderTree, Package, AlertTriangle, TrendingDown, Plus, Edit, Trash2, Bell, Download, Printer, ShoppingCart, Brain, Calendar, Copy, BarChart3, Clock, ArrowUpDown, CheckSquare, XCircle, History, Layers, Shield, Zap, Target, RotateCcw, FileText, TrendingUp } from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { getItemStatusColor, getConditionColor, formatCurrency, type InventoryItem } from "@/utils/inventoryHelpers"
import { useInventoryItems, useStockMovements } from "@/hooks/useInventoryData"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }
const itemVariants = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } } }

const CATEGORIES: InventoryItem["category"][] = ["مستلزمات مكتبية", "مواد صيانة", "قطع غيار", "مواد نظافة", "أجهزة", "أثاث"]

const aiActions: AIQuickAction[] = [
  { id: "rop", label: "تحليل ROP", icon: Target, color: "text-warning", bgColor: "bg-warning/10", prompt: "حلل نقاط إعادة الطلب الحالية واقترح تعديلات بناءً على معدلات الاستهلاك الفعلية ومهل التوريد (Lead Time) مع حساب Safety Stock لكل صنف حرج" },
  { id: "obsolete", label: "تحليل الراكد والتالف", icon: TrendingDown, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حدد الأصناف الراكدة والمتقادمة والتالفة واحسب تكلفة الاحتفاظ واقترح خطة تصريف أو شطب مع الأثر المالي" },
  { id: "abc", label: "تحليل ABC", icon: BarChart3, color: "text-primary", bgColor: "bg-primary/10", prompt: "صنف الأصناف وفق تحليل ABC (القيمة-الحركة) وحدد الفئة A (20% من الأصناف = 80% من القيمة) واقترح سياسات تخزين مختلفة لكل فئة" },
  { id: "forecast", label: "تنبؤ الاستهلاك", icon: TrendingUp, color: "text-success", bgColor: "bg-success/10", prompt: "توقع الاستهلاك للربع القادم بناءً على البيانات التاريخية وحدد الأصناف التي ستنفد والكميات المطلوبة لتغطية 3 أشهر" },
  { id: "optimize", label: "تحسين المستويات", icon: Zap, color: "text-accent-foreground", bgColor: "bg-accent/30", prompt: "حلل مستويات Min/Max/ROP الحالية وقارنها بأفضل الممارسات (EOQ, Safety Stock) واقترح تعديلات لتقليل تكلفة التخزين مع ضمان التوفر" },
]

const getMovementTypeColor = (type: string) => {
  const map: Record<string, string> = {
    "استلام": "bg-success/15 text-success border-success/30",
    "صرف": "bg-destructive/15 text-destructive border-destructive/30",
    "تحويل": "bg-primary/15 text-primary border-primary/30",
    "إرجاع": "bg-warning/15 text-warning border-warning/30",
    "تسوية": "bg-muted text-muted-foreground",
  }
  return map[type] || ""
}

export default function Items() {
  const { items, loading: itemsLoading, addItem, updateItem, deleteItem: deleteItemDb } = useInventoryItems()
  const { movements: allMovements } = useStockMovements()
  const [search, setSearch] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterCondition, setFilterCondition] = useState("all")
  const [filterWarehouse, setFilterWarehouse] = useState("all")
  const [filterCritical, setFilterCritical] = useState("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [sortBy, setSortBy] = useState<"name" | "stock" | "value" | "rop">("name")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [selected, setSelected] = useState<InventoryItem | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [editItemState, setEditItemState] = useState<InventoryItem | null>(null)
  const [deleteItemState, setDeleteItemState] = useState<InventoryItem | null>(null)
  const [bulkSelected, setBulkSelected] = useState<Set<string>>(new Set())
  const [showBulkDelete, setShowBulkDelete] = useState(false)
  const [activeTab, setActiveTab] = useState("all")
  const [page, setPage] = useState(1)
  const perPage = 12

  // Computed stats
  const stats = useMemo(() => ({
    total: items.length,
    available: items.filter(i => i.status === "متوفر").length,
    low: items.filter(i => i.status === "منخفض").length,
    out: items.filter(i => i.status === "نفد").length,
    totalValue: items.reduce((s, i) => s + i.currentStock * i.unitCost, 0),
    obsolete: items.filter(i => i.condition === "راكد" || i.condition === "تالف" || i.condition === "منتهي الصلاحية").length,
    critical: items.filter(i => i.isCritical).length,
    ropAlerts: items.filter(i => i.currentStock <= i.reorderPoint && i.reorderPoint > 0).length,
    avgUtilization: items.length > 0 ? Math.round(items.reduce((s, i) => s + (i.maxLevel > 0 ? (i.currentStock / i.maxLevel) * 100 : 0), 0) / items.length) : 0,
    obsoleteValue: items.filter(i => i.condition !== "سليم").reduce((s, i) => s + i.currentStock * i.unitCost, 0),
  }), [items])

  const ropAlerts = useMemo(() => items.filter(i => i.currentStock <= i.reorderPoint && i.reorderPoint > 0), [items])
  const criticalNfad = useMemo(() => items.filter(i => i.isCritical && i.status === "نفد"), [items])
  const obsoleteItems = useMemo(() => items.filter(i => i.condition === "راكد" || i.condition === "تالف" || i.condition === "منتهي الصلاحية"), [items])
  const warehouses = useMemo(() => [...new Set(items.map(i => i.warehouse))], [items])

  // Tab-based pre-filter
  const tabFiltered = useMemo(() => {
    switch (activeTab) {
      case "rop": return items.filter(i => i.currentStock <= i.reorderPoint && i.reorderPoint > 0)
      case "obsolete": return items.filter(i => i.condition !== "سليم")
      case "critical": return items.filter(i => i.isCritical)
      case "out": return items.filter(i => i.status === "نفد")
      default: return items
    }
  }, [items, activeTab])

  // Filters + search + sort
  const filtered = useMemo(() => {
    let result = tabFiltered.filter(i => {
      const matchSearch = !search || i.name.includes(search) || i.sku.includes(search) || i.id.includes(search)
      const matchCat = filterCategory === "all" || i.category === filterCategory
      const matchStatus = filterStatus === "all" || i.status === filterStatus
      const matchCond = filterCondition === "all" || i.condition === filterCondition
      const matchWH = filterWarehouse === "all" || i.warehouse === filterWarehouse
      const matchCritical = filterCritical === "all" || (filterCritical === "yes" ? i.isCritical : !i.isCritical)
      const matchDateFrom = !dateFrom || (i.lastReceived && i.lastReceived >= dateFrom)
      const matchDateTo = !dateTo || (i.lastReceived && i.lastReceived <= dateTo)
      return matchSearch && matchCat && matchStatus && matchCond && matchWH && matchCritical && matchDateFrom && matchDateTo
    })
    result.sort((a, b) => {
      let cmp = 0
      switch (sortBy) {
        case "name": cmp = a.name.localeCompare(b.name, "ar"); break
        case "stock": cmp = a.currentStock - b.currentStock; break
        case "value": cmp = (a.currentStock * a.unitCost) - (b.currentStock * b.unitCost); break
        case "rop": cmp = (a.currentStock - a.reorderPoint) - (b.currentStock - b.reorderPoint); break
      }
      return sortDir === "desc" ? -cmp : cmp
    })
    return result
  }, [tabFiltered, search, filterCategory, filterStatus, filterCondition, filterWarehouse, filterCritical, dateFrom, dateTo, sortBy, sortDir])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  // Stock level indicator
  const getStockLevel = (item: InventoryItem) => {
    if (item.maxLevel <= 0) return 0
    return Math.min(100, Math.round((item.currentStock / item.maxLevel) * 100))
  }
  const getStockLevelColor = (item: InventoryItem) => {
    const pct = getStockLevel(item)
    if (pct <= 10) return "bg-destructive"
    if (pct <= 30) return "bg-warning"
    if (pct >= 90) return "bg-primary"
    return "bg-success"
  }

  // Days since last movement
  const getDaysSince = (dateStr: string) => {
    if (!dateStr) return null
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000)
    return diff
  }

  // CRUD
  const handleNewItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const currentStock = Number(fd.get("currentStock"))
    const minLevel = Number(fd.get("minLevel"))
    const reorderPoint = Number(fd.get("reorderPoint"))
    await addItem({
      name: fd.get("name") as string,
      sku: fd.get("sku") as string,
      category: fd.get("category") as InventoryItem["category"],
      unit: fd.get("unit") as string,
      currentStock,
      minLevel,
      maxLevel: Number(fd.get("maxLevel")),
      reorderPoint,
      warehouseId: fd.get("warehouseId") as string,
      warehouse: fd.get("warehouse") as string,
      unitCost: Number(fd.get("unitCost")),
      lastReceived: "",
      lastDispensed: "",
      status: currentStock <= 0 ? "نفد" : currentStock <= minLevel ? "منخفض" : currentStock <= reorderPoint ? "منخفض" : "متوفر",
      condition: fd.get("condition") as InventoryItem["condition"] || "سليم",
      isCritical: fd.get("isCritical") === "on",
      expiryDate: fd.get("expiryDate") as string || undefined,
    })
    setShowNew(false)
    toast.success("تم إضافة الصنف بنجاح")
  }

  const handleEditItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editItemState) return
    const fd = new FormData(e.currentTarget)
    const currentStock = Number(fd.get("currentStock") || editItemState.currentStock)
    const minLevel = Number(fd.get("minLevel"))
    const reorderPoint = Number(fd.get("reorderPoint"))
    await updateItem(editItemState.id, {
      name: fd.get("name") as string,
      sku: fd.get("sku") as string,
      category: fd.get("category") as InventoryItem["category"],
      unit: fd.get("unit") as string,
      minLevel,
      maxLevel: Number(fd.get("maxLevel")),
      reorderPoint,
      unitCost: Number(fd.get("unitCost")),
      isCritical: fd.get("isCritical") === "on",
      condition: fd.get("condition") as InventoryItem["condition"] || editItemState.condition,
      expiryDate: fd.get("expiryDate") as string || editItemState.expiryDate,
      status: currentStock <= 0 ? "نفد" : currentStock <= minLevel ? "منخفض" : "متوفر",
    })
    setEditItemState(null)
    toast.success("تم حفظ التعديلات بنجاح")
  }

  const handleDelete = async () => {
    if (!deleteItemState) return
    await deleteItemDb(deleteItemState.id)
    setBulkSelected(prev => { const n = new Set(prev); n.delete(deleteItemState.id); return n })
    setDeleteItemState(null)
    toast.error(`تم حذف الصنف "${deleteItemState.name}"`)
  }

  const handleDuplicate = async (item: InventoryItem) => {
    await addItem({
      ...item,
      name: `نسخة: ${item.name}`,
      sku: `${item.sku}-DUP`,
      currentStock: 0,
      lastReceived: "",
      lastDispensed: "",
      status: "نفد",
    })
    toast.success(`تم نسخ الصنف "${item.name}"`)
  }

  // Bulk actions
  const toggleBulk = (id: string) => {
    setBulkSelected(prev => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }
  const toggleAllBulk = () => {
    if (bulkSelected.size === paginated.length) {
      setBulkSelected(new Set())
    } else {
      setBulkSelected(new Set(paginated.map(i => i.id)))
    }
  }
  const handleBulkDelete = async () => {
    for (const id of bulkSelected) {
      await deleteItemDb(id)
    }
    toast.error(`تم حذف ${bulkSelected.size} صنف`)
    setBulkSelected(new Set())
    setShowBulkDelete(false)
  }
  const handleBulkExport = () => {
    const selectedItems = items.filter(i => bulkSelected.has(i.id))
    const bom = "\uFEFF"
    const headers = "الرمز,الصنف,SKU,الفئة,المخزون,الوحدة,الحد الأدنى,الحد الأقصى,ROP,المستودع,التكلفة,الحالة,المادية,حرج,آخر استلام,آخر صرف,الصلاحية\n"
    const rows = selectedItems.map(i => `${i.id},${i.name},${i.sku},${i.category},${i.currentStock},${i.unit},${i.minLevel},${i.maxLevel},${i.reorderPoint},${i.warehouse},${i.unitCost},${i.status},${i.condition},${i.isCritical ? "نعم" : "لا"},${i.lastReceived || "—"},${i.lastDispensed || "—"},${i.expiryDate || "—"}`).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `inventory-selected-${bulkSelected.size}.csv`; a.click()
    toast.success(`تم تصدير ${bulkSelected.size} صنف`)
  }

  // Export & Print
  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const headers = "الرمز,الصنف,SKU,الفئة,المخزون,الوحدة,الحد الأدنى,الحد الأقصى,ROP,المستودع,التكلفة,القيمة,الحالة,المادية,حرج,آخر استلام,آخر صرف,الصلاحية\n"
    const rows = filtered.map(i => `${i.id},${i.name},${i.sku},${i.category},${i.currentStock},${i.unit},${i.minLevel},${i.maxLevel},${i.reorderPoint},${i.warehouse},${i.unitCost},${i.currentStock * i.unitCost},${i.status},${i.condition},${i.isCritical ? "نعم" : "لا"},${i.lastReceived || "—"},${i.lastDispensed || "—"},${i.expiryDate || "—"}`).join("\n")
    const blob = new Blob([bom + headers + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "inventory-items.csv"; a.click()
    toast.success(`تم تصدير ${filtered.length} صنف`)
  }

  const handlePrint = () => {
    const printContent = `<html dir="rtl"><head><title>سجل الأصناف المخزنية</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;padding:20px;color:#1a1a1a;font-size:11px}
      .header{text-align:center;border-bottom:3px double #333;padding-bottom:15px;margin-bottom:15px}
      .header h1{font-size:18px;margin-bottom:4px}
      .header p{font-size:10px;color:#666}
      .stats-row{display:flex;gap:12px;justify-content:center;margin-bottom:15px;flex-wrap:wrap}
      .stat-box{padding:6px 14px;border:1px solid #ddd;border-radius:6px;text-align:center;min-width:90px}
      .stat-box .num{font-size:16px;font-weight:bold;color:#2563eb}
      .stat-box .lbl{font-size:9px;color:#666}
      .alert-box{background:#fff3cd;border:1px solid #ffc107;border-radius:6px;padding:8px 12px;margin-bottom:12px;font-size:10px}
      .danger-box{background:#f8d7da;border:1px solid #dc3545;border-radius:6px;padding:8px 12px;margin-bottom:12px;font-size:10px}
      table{width:100%;border-collapse:collapse;margin-top:10px}
      th{background:#f0f4f8;font-weight:600;font-size:9px;padding:6px 4px;text-align:right;border:1px solid #d0d0d0}
      td{padding:5px 4px;text-align:right;border:1px solid #e0e0e0;font-size:10px}
      tr:nth-child(even){background:#fafafa}
      .critical-row{background:#fff0f0!important}
      .low{color:#d97706;font-weight:bold}
      .out{color:#dc2626;font-weight:bold}
      .footer{text-align:center;margin-top:20px;font-size:9px;color:#999;border-top:1px solid #ddd;padding-top:10px}
      .stock-bar{width:50px;height:6px;background:#e5e7eb;border-radius:3px;display:inline-block;vertical-align:middle;margin-right:4px}
      .stock-fill{height:100%;border-radius:3px}
      @media print{body{padding:10px}}
    </style></head><body>
    <div class="header">
      <h1>📦 سجل الأصناف المخزنية</h1>
      <p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} | إجمالي الأصناف: ${filtered.length} | ${activeTab !== "all" ? `تبويب: ${activeTab === "rop" ? "تنبيهات ROP" : activeTab === "obsolete" ? "راكد/تالف" : activeTab === "critical" ? "حرجة" : "نفد"}` : "جميع الأصناف"}</p>
    </div>
    <div class="stats-row">
      <div class="stat-box"><div class="num">${stats.total}</div><div class="lbl">إجمالي</div></div>
      <div class="stat-box"><div class="num" style="color:#16a34a">${stats.available}</div><div class="lbl">متوفر</div></div>
      <div class="stat-box"><div class="num" style="color:#d97706">${stats.low}</div><div class="lbl">منخفض</div></div>
      <div class="stat-box"><div class="num" style="color:#dc2626">${stats.out}</div><div class="lbl">نفد</div></div>
      <div class="stat-box"><div class="num" style="color:#7c3aed">${stats.obsolete}</div><div class="lbl">راكد/تالف</div></div>
      <div class="stat-box"><div class="num">${formatCurrency(stats.totalValue)}</div><div class="lbl">القيمة</div></div>
    </div>
    ${ropAlerts.length > 0 ? `<div class="alert-box">⚠️ تنبيهات ROP (${ropAlerts.length}): ${ropAlerts.map(i => `${i.name} (${i.currentStock}/${i.reorderPoint})`).join(" | ")}</div>` : ""}
    ${criticalNfad.length > 0 ? `<div class="danger-box">⛔ أصناف حرجة نفدت: ${criticalNfad.map(i => i.name).join("، ")}</div>` : ""}
    <table>
      <thead><tr><th>#</th><th>الرمز</th><th>الصنف</th><th>SKU</th><th>الفئة</th><th>المخزون</th><th>مستوى</th><th>Min</th><th>Max</th><th>ROP</th><th>المستودع</th><th>التكلفة</th><th>القيمة</th><th>الحالة</th><th>المادية</th><th>حرج</th></tr></thead>
      <tbody>${filtered.map((i, idx) => {
        const pct = i.maxLevel > 0 ? Math.round(i.currentStock / i.maxLevel * 100) : 0
        const barColor = pct <= 10 ? "#dc2626" : pct <= 30 ? "#d97706" : "#16a34a"
        return `<tr class="${i.isCritical && i.status === "نفد" ? "critical-row" : ""}">
          <td>${idx + 1}</td><td style="font-family:monospace;color:#2563eb">${i.id}</td><td style="font-weight:500">${i.name}</td><td style="font-family:monospace;font-size:9px">${i.sku}</td><td>${i.category}</td>
          <td class="${i.status === "نفد" ? "out" : i.status === "منخفض" ? "low" : ""}">${i.currentStock} ${i.unit}</td>
          <td><div class="stock-bar"><div class="stock-fill" style="width:${pct}%;background:${barColor}"></div></div> ${pct}%</td>
          <td>${i.minLevel}</td><td>${i.maxLevel}</td><td>${i.reorderPoint}</td><td>${i.warehouse}</td>
          <td>${formatCurrency(i.unitCost)}</td><td style="font-weight:bold">${formatCurrency(i.currentStock * i.unitCost)}</td>
          <td>${i.status}</td><td>${i.condition}</td><td>${i.isCritical ? "⚠️ نعم" : "لا"}</td>
        </tr>`
      }).join("")}</tbody>
    </table>
    <div class="footer">
      <p>تم إنشاء هذا التقرير بواسطة نظام إدارة المخزون | ${new Date().toLocaleString("ar-SA")} | صفحة 1 من 1</p>
    </div>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(printContent); w.document.close(); w.print() }
  }

  const handlePrintItemCard = (item: InventoryItem) => {
    const movements = allMovements.filter(m => m.itemId === item.id)
    const pct = item.maxLevel > 0 ? Math.round(item.currentStock / item.maxLevel * 100) : 0
    const barColor = pct <= 10 ? "#dc2626" : pct <= 30 ? "#d97706" : "#16a34a"
    const printContent = `<html dir="rtl"><head><title>بطاقة صنف - ${item.name}</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;padding:25px;color:#1a1a1a;font-size:12px;max-width:800px;margin:0 auto}
      .header{text-align:center;border-bottom:3px double #2563eb;padding-bottom:12px;margin-bottom:20px}
      .header h1{font-size:20px;color:#2563eb}
      .header .sub{font-size:11px;color:#666;margin-top:4px}
      .section{margin-bottom:18px}
      .section-title{font-size:13px;font-weight:bold;color:#2563eb;border-bottom:1px solid #ddd;padding-bottom:4px;margin-bottom:10px}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 20px}
      .field{display:flex;gap:6px}
      .field .lbl{color:#666;min-width:100px}
      .field .val{font-weight:500}
      .stock-visual{text-align:center;padding:15px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0}
      .stock-bar{width:100%;height:20px;background:#e5e7eb;border-radius:10px;overflow:hidden;margin:8px 0}
      .stock-fill{height:100%;border-radius:10px;transition:width .3s}
      .alert{background:#fff3cd;border:1px solid #ffc107;border-radius:6px;padding:8px;margin-top:10px;text-align:center;font-size:11px}
      .danger{background:#f8d7da;border:1px solid #dc3545}
      table{width:100%;border-collapse:collapse;margin-top:8px}
      th{background:#f0f4f8;font-size:10px;padding:5px;text-align:right;border:1px solid #d0d0d0}
      td{padding:4px 5px;text-align:right;border:1px solid #e0e0e0;font-size:10px}
      .footer{text-align:center;margin-top:25px;font-size:9px;color:#999;border-top:1px solid #ddd;padding-top:8px}
      @media print{body{padding:15px}}
    </style></head><body>
    <div class="header">
      <h1>📋 بطاقة صنف مخزني</h1>
      <div class="sub">${item.id} | تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")}</div>
    </div>
    <div class="section">
      <div class="section-title">المعلومات الأساسية</div>
      <div class="grid">
        <div class="field"><span class="lbl">اسم الصنف:</span><span class="val">${item.name}</span></div>
        <div class="field"><span class="lbl">الرمز:</span><span class="val" style="font-family:monospace">${item.id}</span></div>
        <div class="field"><span class="lbl">SKU:</span><span class="val" style="font-family:monospace">${item.sku}</span></div>
        <div class="field"><span class="lbl">الفئة:</span><span class="val">${item.category}</span></div>
        <div class="field"><span class="lbl">الوحدة:</span><span class="val">${item.unit}</span></div>
        <div class="field"><span class="lbl">المستودع:</span><span class="val">${item.warehouse}</span></div>
        <div class="field"><span class="lbl">صنف حرج:</span><span class="val">${item.isCritical ? "نعم ⚠️" : "لا"}</span></div>
        ${item.expiryDate ? `<div class="field"><span class="lbl">الصلاحية:</span><span class="val" style="${new Date(item.expiryDate) < new Date() ? "color:red;font-weight:bold" : ""}">${item.expiryDate}</span></div>` : ""}
      </div>
    </div>
    <div class="section">
      <div class="section-title">مستويات المخزون</div>
      <div class="stock-visual">
        <div style="font-size:28px;font-weight:bold;color:${barColor}">${item.currentStock} ${item.unit}</div>
        <div class="stock-bar"><div class="stock-fill" style="width:${pct}%;background:${barColor}"></div></div>
        <div style="font-size:11px;color:#666">${pct}% من السعة القصوى (${item.maxLevel})</div>
      </div>
      <div class="grid" style="margin-top:10px">
        <div class="field"><span class="lbl">الحد الأدنى:</span><span class="val">${item.minLevel}</span></div>
        <div class="field"><span class="lbl">الحد الأقصى:</span><span class="val">${item.maxLevel}</span></div>
        <div class="field"><span class="lbl">نقطة إعادة الطلب:</span><span class="val" style="${item.currentStock <= item.reorderPoint ? "color:red;font-weight:bold" : ""}">${item.reorderPoint}</span></div>
        <div class="field"><span class="lbl">تكلفة الوحدة:</span><span class="val">${formatCurrency(item.unitCost)}</span></div>
        <div class="field"><span class="lbl">القيمة الإجمالية:</span><span class="val" style="font-weight:bold">${formatCurrency(item.currentStock * item.unitCost)}</span></div>
        <div class="field"><span class="lbl">الحالة:</span><span class="val">${item.status}</span></div>
        <div class="field"><span class="lbl">الحالة المادية:</span><span class="val">${item.condition}</span></div>
        <div class="field"><span class="lbl">آخر استلام:</span><span class="val">${item.lastReceived || "—"}</span></div>
        <div class="field"><span class="lbl">آخر صرف:</span><span class="val">${item.lastDispensed || "—"}</span></div>
      </div>
      ${item.currentStock <= item.reorderPoint && item.reorderPoint > 0 ? `<div class="alert">⚠️ المخزون أقل من نقطة إعادة الطلب — يجب إصدار أمر شراء</div>` : ""}
      ${item.isCritical && item.status === "نفد" ? `<div class="alert danger">⛔ صنف حرج نفد — إجراء عاجل مطلوب</div>` : ""}
    </div>
    ${movements.length > 0 ? `
    <div class="section">
      <div class="section-title">سجل الحركات (${movements.length})</div>
      <table>
        <thead><tr><th>الرقم</th><th>النوع</th><th>الكمية</th><th>قبل</th><th>بعد</th><th>المرجع</th><th>التاريخ</th><th>المنفذ</th></tr></thead>
        <tbody>${movements.map(m => `<tr>
          <td style="font-family:monospace">${m.id}</td>
          <td>${m.type}</td>
          <td style="color:${m.type === "صرف" || m.quantity < 0 ? "red" : "green"};font-weight:bold">${m.type === "صرف" ? "-" : "+"}${Math.abs(m.quantity)}</td>
          <td>${m.balanceBefore ?? "—"}</td><td>${m.balanceAfter ?? "—"}</td>
          <td style="font-family:monospace">${m.reference}</td>
          <td>${new Date(m.date).toLocaleDateString("ar-SA")}</td>
          <td>${m.performedBy}</td>
        </tr>`).join("")}</tbody>
      </table>
    </div>` : ""}
    <div class="footer">
      <p>بطاقة صنف مخزني — تم إنشاؤها بواسطة نظام إدارة المخزون | ${new Date().toLocaleString("ar-SA")}</p>
    </div>
    </body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(printContent); w.document.close(); w.print() }
  }

  const clearFilters = () => {
    setSearch(""); setFilterCategory("all"); setFilterStatus("all"); setFilterCondition("all"); setFilterWarehouse("all"); setFilterCritical("all"); setDateFrom(""); setDateTo(""); setPage(1); setSortBy("name"); setSortDir("asc")
  }

  const hasFilters = search || filterCategory !== "all" || filterStatus !== "all" || filterCondition !== "all" || filterWarehouse !== "all" || filterCritical !== "all" || dateFrom || dateTo

  const itemMovements = selected ? allMovements.filter(m => m.itemId === selected.id) : []

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) { setSortDir(d => d === "asc" ? "desc" : "asc") }
    else { setSortBy(col); setSortDir("asc") }
    setPage(1)
  }

  const buildContext = useCallback(() => {
    const categoryBreakdown = CATEGORIES.map(c => {
      const catItems = items.filter(i => i.category === c)
      return `${c}: ${catItems.length} صنف, قيمة ${formatCurrency(catItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0))}`
    }).join("\n")
    const warehouseBreakdown = warehouses.map(w => {
      const wItems = items.filter(i => i.warehouse === w)
      return `${w}: ${wItems.length} صنف, قيمة ${formatCurrency(wItems.reduce((s, i) => s + i.currentStock * i.unitCost, 0))}`
    }).join("\n")
    return `=== إحصائيات المخزون ===
إجمالي الأصناف: ${stats.total}
متوفر: ${stats.available} | منخفض: ${stats.low} | نفد: ${stats.out}
أصناف حرجة: ${stats.critical} | تنبيهات ROP: ${stats.ropAlerts}
راكد/تالف/منتهي: ${stats.obsolete}
القيمة الإجمالية: ${formatCurrency(stats.totalValue)}
قيمة الراكد/التالف: ${formatCurrency(stats.obsoleteValue)}
متوسط الإشغال: ${stats.avgUtilization}%

=== توزيع حسب الفئة ===
${categoryBreakdown}

=== توزيع حسب المستودع ===
${warehouseBreakdown}

=== تفاصيل الأصناف ===
${items.map(i => `${i.id} | ${i.name} | SKU:${i.sku} | مخزون:${i.currentStock}/${i.maxLevel} (${i.maxLevel > 0 ? Math.round(i.currentStock / i.maxLevel * 100) : 0}%) | ROP:${i.reorderPoint} | حالة:${i.status} | مادية:${i.condition} | تكلفة:${formatCurrency(i.unitCost)} | قيمة:${formatCurrency(i.currentStock * i.unitCost)}${i.isCritical ? " [حرج]" : ""}${i.expiryDate ? ` صلاحية:${i.expiryDate}` : ""} | آخر استلام:${i.lastReceived || "—"} | آخر صرف:${i.lastDispensed || "—"}`).join("\n")}`
  }, [items, stats, warehouses])

  return (
    <Layout title="تعريف الأصناف" subtitle="بطاقات المخزون مع تنبيهات ROP والراكد والتالف">
      <motion.div className="space-y-5" initial="hidden" animate="visible" variants={containerVariants}>

        {/* KPI Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          <StatCard title="إجمالي الأصناف" value={stats.total} icon={FolderTree} variant="blue" />
          <StatCard title="متوفر" value={stats.available} icon={Package} variant="green" />
          <StatCard title="منخفض" value={stats.low} icon={TrendingDown} variant="yellow" />
          <StatCard title="نفد" value={stats.out} icon={AlertTriangle} variant="peach" />
          <StatCard title="حرجة" value={stats.critical} icon={Shield} variant="yellow" />
          <StatCard title="تنبيهات ROP" value={stats.ropAlerts} icon={Bell} variant="peach" />
          <StatCard title="راكد/تالف" value={stats.obsolete} icon={XCircle} variant="peach" />
          <StatCard title="قيمة المخزون" value={formatCurrency(stats.totalValue)} icon={BarChart3} variant="blue" />
        </motion.div>

        {/* Alerts Panel */}
        {(ropAlerts.length > 0 || obsoleteItems.length > 0) && (
          <motion.div variants={itemVariants} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ropAlerts.length > 0 && (
              <Card className="border-warning/40 bg-warning/5">
                <CardContent className="pt-4 pb-3">
                  <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
                    <Bell className="h-4 w-4 text-warning" />تنبيهات إعادة الطلب ({ropAlerts.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {ropAlerts.map(i => (
                      <Badge key={i.id} variant="outline" className={cn("cursor-pointer text-[10px] transition-colors hover:bg-warning/20", i.isCritical ? "border-destructive/60 text-destructive" : "border-warning/50 text-warning")} onClick={() => setSelected(i)}>
                        {i.name}: {i.currentStock}/{i.reorderPoint} {i.isCritical && "⚠️"}
                      </Badge>
                    ))}
                  </div>
                  {criticalNfad.length > 0 && (
                    <div className="mt-2 p-2 bg-destructive/10 rounded text-xs">
                      <p className="text-destructive font-bold">⛔ حرجة نفدت: {criticalNfad.map(i => i.name).join("، ")}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
            {obsoleteItems.length > 0 && (
              <Card className="border-destructive/30 bg-destructive/5">
                <CardContent className="pt-4 pb-3">
                  <h3 className="font-bold text-sm mb-2 flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-destructive" />أصناف راكدة/تالفة/منتهية ({obsoleteItems.length})
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {obsoleteItems.map(i => (
                      <Badge key={i.id} variant="outline" className="border-destructive/40 text-destructive cursor-pointer text-[10px] hover:bg-destructive/10" onClick={() => setSelected(i)}>
                        {i.name} ({i.condition}) — {formatCurrency(i.currentStock * i.unitCost)}
                      </Badge>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">القيمة المتأثرة: <span className="font-bold text-destructive">{formatCurrency(stats.obsoleteValue)}</span></p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {/* Quick Tabs */}
        <motion.div variants={itemVariants}>
          <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); setPage(1); setBulkSelected(new Set()) }}>
            <TabsList className="h-9">
              <TabsTrigger value="all" className="text-xs gap-1"><Layers className="h-3 w-3" />الكل ({items.length})</TabsTrigger>
              <TabsTrigger value="rop" className="text-xs gap-1"><Target className="h-3 w-3" />ROP ({ropAlerts.length})</TabsTrigger>
              <TabsTrigger value="obsolete" className="text-xs gap-1"><TrendingDown className="h-3 w-3" />راكد/تالف ({obsoleteItems.length})</TabsTrigger>
              <TabsTrigger value="critical" className="text-xs gap-1"><Shield className="h-3 w-3" />حرجة ({stats.critical})</TabsTrigger>
              <TabsTrigger value="out" className="text-xs gap-1"><AlertTriangle className="h-3 w-3" />نفد ({stats.out})</TabsTrigger>
            </TabsList>
          </Tabs>
        </motion.div>

        {/* Filters */}
        <motion.div variants={itemVariants} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالاسم، SKU، الرمز..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9 h-9" />
            </div>
            <Select value={filterCategory} onValueChange={v => { setFilterCategory(v); setPage(1) }}>
              <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="الفئة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الفئات</SelectItem>
                {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={v => { setFilterStatus(v); setPage(1) }}>
              <SelectTrigger className="w-[120px] h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الحالات</SelectItem>
                <SelectItem value="متوفر">متوفر</SelectItem>
                <SelectItem value="منخفض">منخفض</SelectItem>
                <SelectItem value="نفد">نفد</SelectItem>
                <SelectItem value="فائض">فائض</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterCondition} onValueChange={v => { setFilterCondition(v); setPage(1) }}>
              <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="المادية" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="سليم">سليم</SelectItem>
                <SelectItem value="راكد">راكد</SelectItem>
                <SelectItem value="تالف">تالف</SelectItem>
                <SelectItem value="منتهي الصلاحية">منتهي الصلاحية</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterWarehouse} onValueChange={v => { setFilterWarehouse(v); setPage(1) }}>
              <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="المستودع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المستودعات</SelectItem>
                {warehouses.map(w => <SelectItem key={w} value={w}>{w}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterCritical} onValueChange={v => { setFilterCritical(v); setPage(1) }}>
              <SelectTrigger className="w-[100px] h-9"><SelectValue placeholder="الأهمية" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                <SelectItem value="yes">حرج</SelectItem>
                <SelectItem value="no">عادي</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-[130px] h-8 text-xs" />
              <span className="text-muted-foreground text-xs">—</span>
              <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-[130px] h-8 text-xs" />
            </div>
            {hasFilters && <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs h-8"><RotateCcw className="h-3 w-3 ml-1" />مسح</Button>}
            <div className="flex-1" />
            {bulkSelected.size > 0 && (
              <div className="flex items-center gap-1.5">
                <Badge variant="secondary" className="text-xs">{bulkSelected.size} محدد</Badge>
                <Button variant="outline" size="sm" className="h-8 text-xs" onClick={handleBulkExport}><Download className="h-3 w-3 ml-1" />تصدير</Button>
                <Button variant="destructive" size="sm" className="h-8 text-xs" onClick={() => setShowBulkDelete(true)}><Trash2 className="h-3 w-3 ml-1" />حذف</Button>
              </div>
            )}
            <Button variant="outline" size="sm" className="h-8" onClick={handlePrint}><Printer className="h-3.5 w-3.5 ml-1" />طباعة</Button>
            <Button variant="outline" size="sm" className="h-8" onClick={handleExportCSV}><Download className="h-3.5 w-3.5 ml-1" />CSV</Button>
            <Button size="sm" className="h-8" onClick={() => setShowNew(true)}><Plus className="h-3.5 w-3.5 ml-1" />صنف جديد</Button>
          </div>
        </motion.div>

        {/* Items Table */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="pt-4 pb-2 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8"><Checkbox checked={paginated.length > 0 && bulkSelected.size === paginated.length} onCheckedChange={toggleAllBulk} /></TableHead>
                    <TableHead className="text-right">الرمز</TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("name")}>
                      <span className="flex items-center gap-1">الصنف <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right">SKU</TableHead>
                    <TableHead className="text-right">الفئة</TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("stock")}>
                      <span className="flex items-center gap-1">المخزون <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right">المستوى</TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("rop")}>
                      <span className="flex items-center gap-1">ROP <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right">المستودع</TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("value")}>
                      <span className="flex items-center gap-1">القيمة <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right">الحالة</TableHead>
                    <TableHead className="text-right">المادية</TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map(i => {
                    const stockPct = getStockLevel(i)
                    const daysSinceReceived = getDaysSince(i.lastReceived)
                    const daysSinceDispensed = getDaysSince(i.lastDispensed)
                    return (
                      <TableRow
                        key={i.id}
                        className={cn(
                          "cursor-pointer transition-colors",
                          i.isCritical && i.status === "نفد" && "bg-destructive/5 hover:bg-destructive/10",
                          i.condition !== "سليم" && "bg-warning/5",
                          bulkSelected.has(i.id) && "bg-primary/5"
                        )}
                        onClick={() => setSelected(i)}
                      >
                        <TableCell onClick={e => e.stopPropagation()}>
                          <Checkbox checked={bulkSelected.has(i.id)} onCheckedChange={() => toggleBulk(i.id)} />
                        </TableCell>
                        <TableCell className="font-mono text-primary text-xs">
                          {i.id}{i.isCritical && <span className="mr-1">⚠️</span>}
                        </TableCell>
                        <TableCell>
                          <div>
                            <span className="font-medium text-sm">{i.name}</span>
                            <div className="flex gap-2 mt-0.5">
                              {daysSinceReceived !== null && <span className="text-[9px] text-muted-foreground">استلام: {daysSinceReceived}ي</span>}
                              {daysSinceDispensed !== null && <span className="text-[9px] text-muted-foreground">صرف: {daysSinceDispensed}ي</span>}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-[10px] text-muted-foreground">{i.sku}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{i.category}</Badge></TableCell>
                        <TableCell className={cn("font-bold text-sm", i.currentStock <= i.reorderPoint && i.reorderPoint > 0 && "text-destructive")}>
                          {i.currentStock} <span className="text-[10px] font-normal text-muted-foreground">{i.unit}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 min-w-[70px]">
                            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className={cn("h-full rounded-full", getStockLevelColor(i))} style={{ width: `${stockPct}%` }} />
                            </div>
                            <span className="text-[10px] text-muted-foreground w-7">{stockPct}%</span>
                          </div>
                        </TableCell>
                        <TableCell className={cn("text-xs", i.currentStock <= i.reorderPoint && i.reorderPoint > 0 && "text-destructive font-bold")}>
                          {i.reorderPoint}
                        </TableCell>
                        <TableCell className="text-[11px]">{i.warehouse}</TableCell>
                        <TableCell className="text-[11px] font-medium">{formatCurrency(i.currentStock * i.unitCost)}</TableCell>
                        <TableCell><Badge className={cn(getItemStatusColor(i.status), "text-[10px]")}>{i.status}</Badge></TableCell>
                        <TableCell><Badge className={cn(getConditionColor(i.condition), "text-[10px]")}>{i.condition}</Badge></TableCell>
                        <TableCell>
                          <div className="flex gap-0.5" onClick={e => e.stopPropagation()}>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setSelected(i)} title="عرض"><Eye className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditItemState(i)} title="تعديل"><Edit className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDuplicate(i)} title="نسخ"><Copy className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handlePrintItemCard(i)} title="طباعة بطاقة"><FileText className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteItemState(i)} title="حذف"><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {paginated.length === 0 && (
                    <TableRow><TableCell colSpan={13} className="text-center py-10 text-muted-foreground">
                      <Package className="h-8 w-8 mx-auto mb-2 opacity-40" />
                      <p>لا توجد نتائج</p>
                    </TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                  <span className="text-xs text-muted-foreground">عرض {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} من {filtered.length} صنف</span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" className="h-7 text-xs" disabled={page <= 1} onClick={() => setPage(1)}>الأول</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
                      const start = Math.max(1, Math.min(page - 2, totalPages - 4))
                      const pg = start + idx
                      if (pg > totalPages) return null
                      return <Button key={pg} size="sm" variant={pg === page ? "default" : "outline"} className="h-7 w-7 text-xs p-0" onClick={() => setPage(pg)}>{pg}</Button>
                    })}
                    <Button size="sm" variant="outline" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>التالي</Button>
                    <Button size="sm" variant="outline" className="h-7 text-xs" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>الأخير</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Detail Dialog */}
        <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
          <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
            {selected && (() => {
              const stockPct = getStockLevel(selected)
              const movements = allMovements.filter(m => m.itemId === selected.id)
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-primary">{selected.id}</span>
                      <span className="font-bold">{selected.name}</span>
                      <Badge className={getItemStatusColor(selected.status)}>{selected.status}</Badge>
                      <Badge className={getConditionColor(selected.condition)}>{selected.condition}</Badge>
                      {selected.isCritical && <Badge variant="destructive" className="text-[10px]">⚠️ حرج</Badge>}
                    </DialogTitle>
                  </DialogHeader>
                  <Tabs defaultValue="card">
                    <FormTabs
                      tabs={[
                        { id: "card", label: "بطاقة الصنف", icon: Package },
                        { id: "levels", label: "المستويات", icon: BarChart3 },
                        { id: "movements", label: `الحركات (${movements.length})`, icon: History },
                        { id: "alerts", label: "التنبيهات", icon: Bell },
                      ]}
                      activeTab={"card"}
                      onTabChange={() => {}}
                    />

                    <TabsContent value="card" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">SKU</span><p className="font-mono font-medium">{selected.sku}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">الفئة</span><p>{selected.category}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">الوحدة</span><p>{selected.unit}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">المستودع</span><p>{selected.warehouse}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">تكلفة الوحدة</span><p className="font-medium">{formatCurrency(selected.unitCost)}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">القيمة الإجمالية</span><p className="font-bold text-primary">{formatCurrency(selected.currentStock * selected.unitCost)}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">آخر استلام</span><p>{selected.lastReceived || "—"}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">آخر صرف</span><p>{selected.lastDispensed || "—"}</p></div>
                        {selected.expiryDate && (
                          <div className="space-y-0.5">
                            <span className="text-xs text-muted-foreground">انتهاء الصلاحية</span>
                            <p className={cn(new Date(selected.expiryDate) < new Date() && "text-destructive font-bold")}>{selected.expiryDate}</p>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button size="sm" variant="outline" onClick={() => { setSelected(null); setEditItemState(selected) }}><Edit className="h-3.5 w-3.5 ml-1" />تعديل</Button>
                        <Button size="sm" variant="outline" onClick={() => handleDuplicate(selected)}><Copy className="h-3.5 w-3.5 ml-1" />نسخ</Button>
                        <Button size="sm" variant="outline" onClick={() => handlePrintItemCard(selected)}><Printer className="h-3.5 w-3.5 ml-1" />طباعة البطاقة</Button>
                        <Button size="sm" variant="destructive" onClick={() => { setSelected(null); setDeleteItemState(selected) }}><Trash2 className="h-3.5 w-3.5 ml-1" />حذف</Button>
                      </div>
                    </TabsContent>

                    <TabsContent value="levels" className="space-y-4 mt-4">
                      <div className="bg-muted/30 rounded-lg p-5 text-center">
                        <div className={cn("text-4xl font-bold mb-1", stockPct <= 10 ? "text-destructive" : stockPct <= 30 ? "text-warning" : "text-success")}>
                          {selected.currentStock} <span className="text-base font-normal text-muted-foreground">{selected.unit}</span>
                        </div>
                        <div className="w-full max-w-md mx-auto h-4 bg-muted rounded-full overflow-hidden mt-3">
                          <div className={cn("h-full rounded-full transition-all", getStockLevelColor(selected))} style={{ width: `${stockPct}%` }} />
                        </div>
                        <p className="text-sm text-muted-foreground mt-2">{stockPct}% من السعة القصوى ({selected.maxLevel})</p>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <Card className="text-center p-3"><p className="text-lg font-bold">{selected.minLevel}</p><p className="text-[10px] text-muted-foreground">الحد الأدنى</p></Card>
                        <Card className="text-center p-3"><p className="text-lg font-bold">{selected.maxLevel}</p><p className="text-[10px] text-muted-foreground">الحد الأقصى</p></Card>
                        <Card className={cn("text-center p-3", selected.currentStock <= selected.reorderPoint && "border-destructive/40")}>
                          <p className={cn("text-lg font-bold", selected.currentStock <= selected.reorderPoint && "text-destructive")}>{selected.reorderPoint}</p>
                          <p className="text-[10px] text-muted-foreground">نقطة إعادة الطلب</p>
                        </Card>
                        <Card className="text-center p-3">
                          <p className="text-lg font-bold">{selected.currentStock > selected.reorderPoint ? selected.currentStock - selected.reorderPoint : 0}</p>
                          <p className="text-[10px] text-muted-foreground">هامش الأمان</p>
                        </Card>
                      </div>
                      {selected.lastStocktakeQty !== undefined && (
                        <Card className="p-3">
                          <p className="text-xs text-muted-foreground mb-1">آخر جرد فعلي</p>
                          <div className="flex items-center gap-3">
                            <span className="font-bold">{selected.lastStocktakeQty}</span>
                            {selected.lastStocktakeQty !== selected.currentStock && (
                              <Badge variant="outline" className="text-destructive border-destructive/40 text-[10px]">
                                فرق: {selected.currentStock - selected.lastStocktakeQty}
                              </Badge>
                            )}
                          </div>
                        </Card>
                      )}
                    </TabsContent>

                    <TabsContent value="movements" className="mt-4">
                      {movements.length > 0 ? (
                        <div className="space-y-2">
                          {movements.map(m => (
                            <Card key={m.id} className="p-3">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Badge className={cn(getMovementTypeColor(m.type), "text-[10px]")}>{m.type}</Badge>
                                  <span className="font-mono text-xs text-muted-foreground">{m.id}</span>
                                </div>
                                <span className={cn("font-bold", m.type === "صرف" || m.quantity < 0 ? "text-destructive" : "text-success")}>
                                  {m.type === "صرف" || m.quantity < 0 ? "-" : "+"}{Math.abs(m.quantity)}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-muted-foreground">
                                <span><Clock className="inline h-3 w-3 ml-0.5" />{new Date(m.date).toLocaleDateString("ar-SA")}</span>
                                <span>المرجع: <span className="font-mono">{m.reference}</span></span>
                                {m.performedBy && <span>المنفذ: {m.performedBy}</span>}
                                {m.department && <span>القسم: {m.department}</span>}
                                {m.balanceBefore !== undefined && <span>الرصيد: {m.balanceBefore} → {m.balanceAfter}</span>}
                              </div>
                              {m.notes && <p className="text-xs text-muted-foreground mt-1 bg-muted/30 rounded p-1.5">{m.notes}</p>}
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8 text-muted-foreground">
                          <History className="h-8 w-8 mx-auto mb-2 opacity-30" />
                          <p className="text-sm">لا توجد حركات مسجلة لهذا الصنف</p>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="alerts" className="mt-4 space-y-3">
                      {selected.currentStock <= selected.reorderPoint && selected.reorderPoint > 0 && (
                        <Card className="border-warning/40 bg-warning/5 p-4">
                          <div className="flex items-center gap-2 mb-1"><ShoppingCart className="h-4 w-4 text-warning" /><span className="font-bold text-sm">تنبيه إعادة الطلب</span></div>
                          <p className="text-xs text-muted-foreground">المخزون الحالي ({selected.currentStock}) أقل من أو يساوي نقطة إعادة الطلب ({selected.reorderPoint}). يجب إصدار أمر شراء لتجنب النفاد.</p>
                          <p className="text-xs mt-2">الكمية المقترحة للطلب: <span className="font-bold text-primary">{selected.maxLevel - selected.currentStock} {selected.unit}</span></p>
                        </Card>
                      )}
                      {selected.isCritical && selected.status === "نفد" && (
                        <Card className="border-destructive/40 bg-destructive/5 p-4">
                          <div className="flex items-center gap-2 mb-1"><AlertTriangle className="h-4 w-4 text-destructive" /><span className="font-bold text-sm text-destructive">نفاد صنف حرج</span></div>
                          <p className="text-xs text-muted-foreground">هذا الصنف مصنف كحرج وقد نفد. يجب اتخاذ إجراء عاجل لتوفيره.</p>
                        </Card>
                      )}
                      {selected.condition === "راكد" && (
                        <Card className="border-warning/40 bg-warning/5 p-4">
                          <div className="flex items-center gap-2 mb-1"><TrendingDown className="h-4 w-4 text-warning" /><span className="font-bold text-sm">صنف راكد</span></div>
                          <p className="text-xs text-muted-foreground">لم تسجل حركة على هذا الصنف منذ فترة طويلة. تكلفة الاحتفاظ: {formatCurrency(selected.currentStock * selected.unitCost)}. يُنصح بمراجعة الحاجة الفعلية أو التصريف.</p>
                        </Card>
                      )}
                      {selected.condition === "تالف" && (
                        <Card className="border-destructive/40 bg-destructive/5 p-4">
                          <div className="flex items-center gap-2 mb-1"><XCircle className="h-4 w-4 text-destructive" /><span className="font-bold text-sm text-destructive">صنف تالف</span></div>
                          <p className="text-xs text-muted-foreground">يجب شطب هذا الصنف أو إتلافه وفق الإجراءات. القيمة المتأثرة: {formatCurrency(selected.currentStock * selected.unitCost)}</p>
                        </Card>
                      )}
                      {selected.expiryDate && new Date(selected.expiryDate) < new Date() && (
                        <Card className="border-destructive/40 bg-destructive/5 p-4">
                          <div className="flex items-center gap-2 mb-1"><Clock className="h-4 w-4 text-destructive" /><span className="font-bold text-sm text-destructive">منتهي الصلاحية</span></div>
                          <p className="text-xs text-muted-foreground">تاريخ الصلاحية: {selected.expiryDate}. يجب سحب هذا الصنف من التداول والتخلص منه وفق الإجراءات.</p>
                        </Card>
                      )}
                      {selected.currentStock > selected.reorderPoint && selected.condition === "سليم" && !(selected.expiryDate && new Date(selected.expiryDate) < new Date()) && (
                        <div className="text-center py-6 text-muted-foreground">
                          <CheckSquare className="h-8 w-8 mx-auto mb-2 opacity-30 text-success" />
                          <p className="text-sm">لا توجد تنبيهات - الصنف بحالة جيدة</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* New Item Dialog */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
            <DialogHeader><DialogTitle>إضافة صنف جديد</DialogTitle></DialogHeader>
            <form onSubmit={handleNewItem} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>اسم الصنف *</Label><Input name="name" required placeholder="مثال: ورق طباعة A4" /></div>
                <div className="space-y-1.5"><Label>SKU *</Label><Input name="sku" required placeholder="مثال: PAP-A4-80" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>الفئة</Label>
                  <Select name="category" defaultValue="مستلزمات مكتبية">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>الوحدة *</Label><Input name="unit" required placeholder="رزمة، عبوة..." /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>المخزون الحالي</Label><Input name="currentStock" type="number" min={0} defaultValue={0} /></div>
                <div className="space-y-1.5"><Label>تكلفة الوحدة *</Label><Input name="unitCost" type="number" min={0} step="0.01" required /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>الحد الأدنى</Label><Input name="minLevel" type="number" min={0} defaultValue={0} /></div>
                <div className="space-y-1.5"><Label>الحد الأقصى</Label><Input name="maxLevel" type="number" min={0} defaultValue={100} /></div>
                <div className="space-y-1.5"><Label>ROP</Label><Input name="reorderPoint" type="number" min={0} defaultValue={0} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>رمز المستودع</Label><Input name="warehouseId" defaultValue="WH-001" /></div>
                <div className="space-y-1.5"><Label>اسم المستودع</Label><Input name="warehouse" defaultValue="المستودع الرئيسي" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>الحالة المادية</Label>
                  <Select name="condition" defaultValue="سليم">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="سليم">سليم</SelectItem>
                      <SelectItem value="راكد">راكد</SelectItem>
                      <SelectItem value="تالف">تالف</SelectItem>
                      <SelectItem value="منتهي الصلاحية">منتهي الصلاحية</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5"><Label>تاريخ الصلاحية</Label><Input name="expiryDate" type="date" /></div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" name="isCritical" id="isCritical" className="accent-primary" />
                <Label htmlFor="isCritical">صنف حرج (يمنع النفاد)</Label>
              </div>
              <Button type="submit" className="w-full">إضافة الصنف</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Item Dialog */}
        <Dialog open={!!editItemState} onOpenChange={() => setEditItemState(null)}>
          <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
            {editItemState && (
              <>
                <DialogHeader><DialogTitle>تعديل الصنف {editItemState.id}</DialogTitle></DialogHeader>
                <form onSubmit={handleEditItem} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><Label>الاسم *</Label><Input name="name" defaultValue={editItemState.name} required /></div>
                    <div className="space-y-1.5"><Label>SKU *</Label><Input name="sku" defaultValue={editItemState.sku} required /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>الفئة</Label>
                      <Select name="category" defaultValue={editItemState.category}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5"><Label>الوحدة</Label><Input name="unit" defaultValue={editItemState.unit} /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5"><Label>الحد الأدنى</Label><Input name="minLevel" type="number" defaultValue={editItemState.minLevel} /></div>
                    <div className="space-y-1.5"><Label>الحد الأقصى</Label><Input name="maxLevel" type="number" defaultValue={editItemState.maxLevel} /></div>
                    <div className="space-y-1.5"><Label>ROP</Label><Input name="reorderPoint" type="number" defaultValue={editItemState.reorderPoint} /></div>
                  </div>
                  <div className="space-y-1.5"><Label>تكلفة الوحدة</Label><Input name="unitCost" type="number" step="0.01" defaultValue={editItemState.unitCost} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>الحالة المادية</Label>
                      <Select name="condition" defaultValue={editItemState.condition}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="سليم">سليم</SelectItem>
                          <SelectItem value="راكد">راكد</SelectItem>
                          <SelectItem value="تالف">تالف</SelectItem>
                          <SelectItem value="منتهي الصلاحية">منتهي الصلاحية</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5"><Label>تاريخ الصلاحية</Label><Input name="expiryDate" type="date" defaultValue={editItemState.expiryDate || ""} /></div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" name="isCritical" id="editCritical" defaultChecked={editItemState.isCritical} className="accent-primary" />
                    <Label htmlFor="editCritical">صنف حرج</Label>
                  </div>
                  <Button type="submit" className="w-full">حفظ التعديلات</Button>
                </form>
              </>
            )}
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteItemState} onOpenChange={() => setDeleteItemState(null)} title="حذف الصنف" description={`هل أنت متأكد من حذف "${deleteItemState?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`} onConfirm={handleDelete} confirmText="حذف نهائي" variant="danger" />
        <ConfirmDialog open={showBulkDelete} onOpenChange={setShowBulkDelete} title="حذف أصناف متعددة" description={`هل أنت متأكد من حذف ${bulkSelected.size} صنف محدد؟`} onConfirm={handleBulkDelete} confirmText="حذف الكل" variant="danger" />

        <PageAIAnalysisPanel title="تحليلات المخزون الذكية" actions={aiActions} buildContext={buildContext} />
      </motion.div>
    </Layout>
  )
}
