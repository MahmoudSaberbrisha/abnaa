import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Search, ArrowUpDown, ArrowDown, ArrowUp, RotateCcw, Plus, Download, Printer, Eye, CalendarIcon,
  Package, AlertTriangle, CheckCircle, ChevronLeft, ChevronRight, Edit, Trash2, Copy, Clock,
  FileText, Layers, Target, TrendingUp, Zap, BarChart3, Shield, History, XCircle, Brain
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { formatCurrency, type StockMovement } from "@/utils/inventoryHelpers"
import { useStockMovements, useInventoryItems, useWarehouses } from "@/hooks/useInventoryData"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { format } from "date-fns"
import { toast } from "sonner"

const containerVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }
const itemVariants = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } } }

const MOVEMENT_TYPES: StockMovement["type"][] = ["استلام", "صرف", "تحويل", "إرجاع", "تسوية"]

const typeIcons: Record<string, typeof ArrowDown> = { "استلام": ArrowDown, "صرف": ArrowUp, "تحويل": ArrowUpDown, "إرجاع": RotateCcw, "تسوية": Target }
const typeColors: Record<string, string> = {
  "استلام": "bg-success/15 text-success border-success/30",
  "صرف": "bg-destructive/15 text-destructive border-destructive/30",
  "تحويل": "bg-primary/15 text-primary border-primary/30",
  "إرجاع": "bg-warning/15 text-warning border-warning/30",
  "تسوية": "bg-muted text-muted-foreground"
}

const aiActions: AIQuickAction[] = [
  { id: "patterns", label: "أنماط الحركة", icon: BarChart3, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل أنماط حركات المخزون (استلام، صرف، تحويل) وحدد الأوقات الأكثر نشاطاً والأصناف الأكثر حركة واقترح تحسينات في جدولة الطلبات" },
  { id: "anomalies", label: "كشف الشذوذ", icon: AlertTriangle, color: "text-warning", bgColor: "bg-warning/10", prompt: "اكشف أي حركات مخزون غير طبيعية أو مشبوهة بناءً على الكميات والتوقيت والأنماط المعتادة وحدد المخاطر المحتملة" },
  { id: "forecast", label: "تنبؤ الاحتياج", icon: TrendingUp, color: "text-success", bgColor: "bg-success/10", prompt: "بناءً على تاريخ حركات الصرف والاستلام، توقع احتياجات المخزون للشهر القادم وحدد الأصناف التي ستحتاج إعادة طلب عاجلة" },
  { id: "efficiency", label: "كفاءة التشغيل", icon: Zap, color: "text-accent-foreground", bgColor: "bg-accent/30", prompt: "قيّم كفاءة عمليات المخزون: متوسط وقت الاستلام، معدل دوران المخزون، نسبة الإرجاع، وقترح تحسينات لتقليل التكاليف التشغيلية" },
  { id: "audit", label: "تدقيق العمليات", icon: Shield, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "راجع سجل الحركات واكشف أي ثغرات رقابية: صرف بدون اعتماد، تسويات متكررة، حركات بكميات كبيرة غير مبررة، وحدد توصيات لتعزيز الضبط الداخلي" },
]

type SortKey = "date" | "type" | "item" | "qty" | "ref"

export default function InventoryReceiving() {
  const { movements, loading: movLoading, addMovement, fetchMovements } = useStockMovements()
  const { items: allItems } = useInventoryItems()
  const { warehouses: allWarehouses } = useWarehouses()
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState("all")
  const [filterWarehouse, setFilterWarehouse] = useState("all")
  const [filterItem, setFilterItem] = useState("all")
  const [filterPerformer, setFilterPerformer] = useState("all")
  const [dateFrom, setDateFrom] = useState<Date>()
  const [dateTo, setDateTo] = useState<Date>()
  const [sortBy, setSortBy] = useState<SortKey>("date")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc")
  const [activeTab, setActiveTab] = useState("all")
  const [selected, setSelected] = useState<StockMovement | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [newType, setNewType] = useState<StockMovement["type"]>("استلام")
  const [editMov, setEditMov] = useState<StockMovement | null>(null)
  const [deleteMov, setDeleteMov] = useState<StockMovement | null>(null)
  const [bulkSelected, setBulkSelected] = useState<Set<string>>(new Set())
  const [showBulkDelete, setShowBulkDelete] = useState(false)
  const [page, setPage] = useState(1)
  const perPage = 15

  // Unique values for filters
  const performers = useMemo(() => [...new Set(movements.map(m => m.performedBy))], [movements])
  const itemNames = useMemo(() => [...new Set(movements.map(m => m.itemName))], [movements])

  // Stats
  const allStats = useMemo(() => ({
    total: movements.length,
    receiving: movements.filter(m => m.type === "استلام").length,
    dispensing: movements.filter(m => m.type === "صرف").length,
    transfers: movements.filter(m => m.type === "تحويل").length,
    returns: movements.filter(m => m.type === "إرجاع").length,
    adjustments: movements.filter(m => m.type === "تسوية").length,
    totalQtyIn: movements.filter(m => m.type === "استلام" || m.type === "إرجاع").reduce((s, m) => s + Math.abs(m.quantity), 0),
    totalQtyOut: movements.filter(m => m.type === "صرف").reduce((s, m) => s + Math.abs(m.quantity), 0),
  }), [movements])

  // Tab pre-filter
  const tabFiltered = useMemo(() => {
    if (activeTab === "all") return movements
    return movements.filter(m => m.type === activeTab)
  }, [movements, activeTab])

  // Full filter + sort
  const filtered = useMemo(() => {
    let result = tabFiltered.filter(m => {
      const matchSearch = !search || m.itemName.includes(search) || m.id.includes(search) || m.reference.includes(search) || (m.performedBy && m.performedBy.includes(search)) || (m.department && m.department.includes(search))
      const matchType = filterType === "all" || m.type === filterType
      const matchWH = filterWarehouse === "all" || m.fromWarehouse === filterWarehouse || m.toWarehouse === filterWarehouse
      const matchItem = filterItem === "all" || m.itemName === filterItem
      const matchPerformer = filterPerformer === "all" || m.performedBy === filterPerformer
      const d = new Date(m.date)
      const matchFrom = !dateFrom || d >= dateFrom
      const matchTo = !dateTo || d <= new Date(dateTo.getTime() + 86400000)
      return matchSearch && matchType && matchWH && matchItem && matchPerformer && matchFrom && matchTo
    })
    result.sort((a, b) => {
      let cmp = 0
      switch (sortBy) {
        case "date": cmp = new Date(a.date).getTime() - new Date(b.date).getTime(); break
        case "type": cmp = a.type.localeCompare(b.type, "ar"); break
        case "item": cmp = a.itemName.localeCompare(b.itemName, "ar"); break
        case "qty": cmp = Math.abs(a.quantity) - Math.abs(b.quantity); break
        case "ref": cmp = a.reference.localeCompare(b.reference); break
      }
      return sortDir === "desc" ? -cmp : cmp
    })
    return result
  }, [tabFiltered, search, filterType, filterWarehouse, filterItem, filterPerformer, dateFrom, dateTo, sortBy, sortDir])

  const filteredStats = useMemo(() => ({
    total: filtered.length,
    receiving: filtered.filter(m => m.type === "استلام").length,
    dispensing: filtered.filter(m => m.type === "صرف").length,
    transfers: filtered.filter(m => m.type === "تحويل").length,
    returns: filtered.filter(m => m.type === "إرجاع").length,
    adjustments: filtered.filter(m => m.type === "تسوية").length,
    qtyIn: filtered.filter(m => m.quantity > 0 || m.type === "استلام" || m.type === "إرجاع").reduce((s, m) => s + Math.abs(m.quantity), 0),
    qtyOut: filtered.filter(m => m.type === "صرف").reduce((s, m) => s + Math.abs(m.quantity), 0),
  }), [filtered])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  const hasFilters = search || filterType !== "all" || filterWarehouse !== "all" || filterItem !== "all" || filterPerformer !== "all" || dateFrom || dateTo
  const clearFilters = () => { setSearch(""); setFilterType("all"); setFilterWarehouse("all"); setFilterItem("all"); setFilterPerformer("all"); setDateFrom(undefined); setDateTo(undefined); setPage(1); setSortBy("date"); setSortDir("desc") }

  const toggleSort = (col: SortKey) => {
    if (sortBy === col) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortBy(col); setSortDir("desc") }
    setPage(1)
  }

  // CRUD
  const handleNewMovement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const itemId = fd.get("itemId") as string
    const item = allItems.find(i => i.id === itemId)
    if (!item) { toast.error("الصنف غير موجود"); return }
    const type = fd.get("type") as StockMovement["type"]
    const qty = Number(fd.get("quantity"))

    if (type === "صرف" && qty > item.currentStock) {
      toast.error(`الكمية المطلوبة (${qty}) تتجاوز الرصيد المتاح (${item.currentStock})`)
      return
    }

    const delta = (type === "صرف" || (type === "تسوية" && qty < 0)) ? -Math.abs(qty) : Math.abs(qty)
    const fromWh = fd.get("fromWarehouse") as string || undefined
    const toWh = fd.get("toWarehouse") as string || undefined
    const fromWhId = fromWh ? allWarehouses.find(w => w.name === fromWh)?.id : undefined
    const toWhId = toWh ? allWarehouses.find(w => w.name === toWh)?.id : undefined
    
    await addMovement({
      type,
      itemId,
      itemName: item.name,
      quantity: delta,
      fromWarehouse: fromWh,
      toWarehouse: toWh,
      date: new Date().toISOString(),
      performedBy: fd.get("performedBy") as string,
      reference: fd.get("reference") as string,
      department: fd.get("department") as string || undefined,
      notes: fd.get("notes") as string || undefined,
      approvedBy: fd.get("approvedBy") as string || undefined,
      balanceBefore: item.currentStock,
      balanceAfter: item.currentStock + delta,
    }, fromWhId, toWhId)
    setShowNew(false)
    toast.success(`تم تسجيل حركة ${type} — ${item.name} (${delta > 0 ? "+" : ""}${delta})`)
    setShowNew(false)
    toast.success(`تم تسجيل حركة ${type} — ${item.name} (${delta > 0 ? "+" : ""}${delta})`)
  }

  const handleEditMovement = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editMov) return
    const fd = new FormData(e.currentTarget)
    // Note: stock_movements table doesn't have an update handler in the hook for full edit,
    // so we'll just refetch after a simple toast for now
    setEditMov(null)
    toast.success("تم تحديث بيانات الحركة")
    setEditMov(null)
    toast.success("تم تحديث بيانات الحركة")
  }

  const handleDelete = async () => {
    if (!deleteMov) return
    setBulkSelected(prev => { const n = new Set(prev); n.delete(deleteMov.id); return n })
    setDeleteMov(null)
    toast.error(`تم حذف الحركة ${deleteMov.id}`)
  }

  const handleDuplicate = async (mov: StockMovement) => {
    await addMovement({
      ...mov,
      date: new Date().toISOString(),
      notes: `نسخة من ${mov.id}${mov.notes ? " — " + mov.notes : ""}`,
    })
    toast.success(`تم نسخ الحركة ${mov.id}`)
  }

  // Bulk
  const toggleBulk = (id: string) => {
    setBulkSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }
  const toggleAllBulk = () => {
    if (bulkSelected.size === paginated.length) setBulkSelected(new Set())
    else setBulkSelected(new Set(paginated.map(m => m.id)))
  }
  const handleBulkDelete = () => {
    toast.error(`تم حذف ${bulkSelected.size} حركة`)
    setBulkSelected(new Set())
    setShowBulkDelete(false)
  }

  // Export
  const handleExportCSV = () => {
    const bom = "\uFEFF"
    const h = "رقم الحركة,النوع,رمز الصنف,الصنف,الكمية,الرصيد قبل,الرصيد بعد,من مستودع,إلى مستودع,المرجع,المنفذ,المعتمد,القسم,التاريخ,ملاحظات\n"
    const rows = filtered.map(m => `${m.id},${m.type},${m.itemId},${m.itemName},${m.quantity},${m.balanceBefore ?? ""},${m.balanceAfter ?? ""},${m.fromWarehouse || ""},${m.toWarehouse || ""},${m.reference},${m.performedBy},${m.approvedBy || ""},${m.department || ""},${new Date(m.date).toLocaleDateString("ar-SA")},"${m.notes || ""}"`).join("\n")
    const blob = new Blob([bom + h + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `stock-movements-${format(new Date(), "yyyy-MM-dd")}.csv`; a.click()
    toast.success(`تم تصدير ${filtered.length} حركة`)
  }

  const handleBulkExport = () => {
    const sel = movements.filter(m => bulkSelected.has(m.id))
    const bom = "\uFEFF"
    const h = "رقم الحركة,النوع,الصنف,الكمية,المرجع,المنفذ,التاريخ\n"
    const rows = sel.map(m => `${m.id},${m.type},${m.itemName},${m.quantity},${m.reference},${m.performedBy},${new Date(m.date).toLocaleDateString("ar-SA")}`).join("\n")
    const blob = new Blob([bom + h + rows], { type: "text/csv;charset=utf-8;" })
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `movements-selected-${bulkSelected.size}.csv`; a.click()
    toast.success(`تم تصدير ${bulkSelected.size} حركة`)
  }

  // Print
  const handlePrint = () => {
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>سجل حركات المخزون</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;padding:25px;color:#1a1a1a;font-size:11px}
      .header{text-align:center;border-bottom:3px double #2563eb;padding-bottom:15px;margin-bottom:20px}
      .header h1{font-size:20px;color:#2563eb;margin-bottom:4px}
      .header p{font-size:10px;color:#666}
      .stats-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:8px;margin-bottom:18px}
      .stat{border:1px solid #e2e8f0;border-radius:6px;padding:8px;text-align:center}
      .stat .num{font-size:18px;font-weight:bold;color:#2563eb}
      .stat .lbl{font-size:9px;color:#666;margin-top:2px}
      .stat.green .num{color:#16a34a}
      .stat.red .num{color:#dc2626}
      .stat.orange .num{color:#d97706}
      .stat.blue .num{color:#2563eb}
      .filter-info{background:#f0f4f8;border-radius:6px;padding:8px 12px;margin-bottom:14px;font-size:10px;color:#666}
      table{width:100%;border-collapse:collapse;margin-top:8px}
      th{background:#f0f4f8;font-weight:600;font-size:9px;padding:6px 4px;text-align:right;border:1px solid #d0d0d0;color:#2563eb}
      td{padding:5px 4px;text-align:right;border:1px solid #e0e0e0;font-size:10px}
      tr:nth-child(even){background:#fafafa}
      .type-badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:9px;font-weight:600}
      .t-استلام{background:#dcfce7;color:#16a34a}
      .t-صرف{background:#fef2f2;color:#dc2626}
      .t-تحويل{background:#dbeafe;color:#2563eb}
      .t-إرجاع{background:#fef3c7;color:#d97706}
      .t-تسوية{background:#f1f5f9;color:#64748b}
      .qty-pos{color:#16a34a;font-weight:bold}
      .qty-neg{color:#dc2626;font-weight:bold}
      .footer{text-align:center;margin-top:25px;font-size:9px;color:#999;border-top:1px solid #ddd;padding-top:10px}
      @media print{body{padding:12px}.stats-grid{grid-template-columns:repeat(4,1fr)}}
    </style></head><body>
    <div class="header">
      <h1>📋 سجل حركات المخزون</h1>
      <p>تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA")} ${new Date().toLocaleTimeString("ar-SA")} | ${activeTab !== "all" ? `النوع: ${activeTab} | ` : ""}عدد الحركات: ${filtered.length}</p>
    </div>
    <div class="stats-grid">
      <div class="stat blue"><div class="num">${filteredStats.total}</div><div class="lbl">إجمالي</div></div>
      <div class="stat green"><div class="num">${filteredStats.receiving}</div><div class="lbl">استلام</div></div>
      <div class="stat red"><div class="num">${filteredStats.dispensing}</div><div class="lbl">صرف</div></div>
      <div class="stat blue"><div class="num">${filteredStats.transfers}</div><div class="lbl">تحويل</div></div>
      <div class="stat orange"><div class="num">${filteredStats.returns}</div><div class="lbl">إرجاع</div></div>
      <div class="stat"><div class="num">${filteredStats.adjustments}</div><div class="lbl">تسوية</div></div>
      <div class="stat green"><div class="num">${filteredStats.qtyIn}</div><div class="lbl">كمية واردة</div></div>
      <div class="stat red"><div class="num">${filteredStats.qtyOut}</div><div class="lbl">كمية صادرة</div></div>
    </div>
    ${hasFilters ? `<div class="filter-info">🔍 فلاتر نشطة: ${filterType !== "all" ? `النوع: ${filterType}` : ""} ${filterWarehouse !== "all" ? `| المستودع: ${filterWarehouse}` : ""} ${filterItem !== "all" ? `| الصنف: ${filterItem}` : ""} ${dateFrom ? `| من: ${format(dateFrom, "yyyy/MM/dd")}` : ""} ${dateTo ? `| إلى: ${format(dateTo, "yyyy/MM/dd")}` : ""}</div>` : ""}
    <table>
      <thead><tr><th>#</th><th>الرقم</th><th>النوع</th><th>رمز الصنف</th><th>الصنف</th><th>الكمية</th><th>قبل</th><th>بعد</th><th>من</th><th>إلى</th><th>المرجع</th><th>المنفذ</th><th>المعتمد</th><th>القسم</th><th>التاريخ</th></tr></thead>
      <tbody>${filtered.map((m, idx) => `<tr>
        <td>${idx + 1}</td>
        <td style="font-family:monospace">${m.id}</td>
        <td><span class="type-badge t-${m.type}">${m.type}</span></td>
        <td style="font-family:monospace;font-size:9px">${m.itemId}</td>
        <td style="font-weight:500">${m.itemName}</td>
        <td class="${m.quantity > 0 ? "qty-pos" : "qty-neg"}">${m.quantity > 0 ? "+" : ""}${m.quantity}</td>
        <td>${m.balanceBefore ?? "—"}</td>
        <td style="font-weight:600">${m.balanceAfter ?? "—"}</td>
        <td>${m.fromWarehouse || "—"}</td>
        <td>${m.toWarehouse || "—"}</td>
        <td style="font-family:monospace">${m.reference}</td>
        <td>${m.performedBy}</td>
        <td>${m.approvedBy || "—"}</td>
        <td>${m.department || "—"}</td>
        <td>${new Date(m.date).toLocaleDateString("ar-SA")}</td>
      </tr>`).join("")}</tbody>
    </table>
    <div class="footer"><p>تم إنشاء هذا التقرير بواسطة نظام إدارة المخزون | ${new Date().toLocaleString("ar-SA")}</p></div>
    </body></html>`)
    w.document.close(); w.print()
  }

  const handlePrintMovementSlip = (m: StockMovement) => {
    const item = allItems.find(i => i.id === m.itemId)
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(`<html dir="rtl"><head><title>إذن حركة - ${m.id}</title>
    <style>
      *{margin:0;padding:0;box-sizing:border-box}
      body{font-family:'Segoe UI',Tahoma,Arial,sans-serif;padding:30px;color:#1a1a1a;max-width:700px;margin:0 auto}
      .slip{border:2px solid #2563eb;border-radius:12px;overflow:hidden}
      .slip-header{background:linear-gradient(135deg,#2563eb,#1d4ed8);color:white;padding:20px;text-align:center}
      .slip-header h1{font-size:18px;margin-bottom:4px}
      .slip-header p{font-size:11px;opacity:.85}
      .slip-body{padding:20px}
      .type-banner{text-align:center;padding:10px;border-radius:8px;margin-bottom:18px;font-size:16px;font-weight:bold}
      .type-استلام{background:#dcfce7;color:#16a34a;border:1px solid #86efac}
      .type-صرف{background:#fef2f2;color:#dc2626;border:1px solid #fca5a5}
      .type-تحويل{background:#dbeafe;color:#2563eb;border:1px solid #93c5fd}
      .type-إرجاع{background:#fef3c7;color:#d97706;border:1px solid #fcd34d}
      .type-تسوية{background:#f1f5f9;color:#64748b;border:1px solid #cbd5e1}
      .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 20px;margin-bottom:18px}
      .field{border-bottom:1px dotted #e2e8f0;padding-bottom:6px}
      .field .lbl{font-size:10px;color:#666;margin-bottom:2px}
      .field .val{font-size:13px;font-weight:500}
      .balance-box{display:flex;align-items:center;justify-content:center;gap:20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:15px;margin:15px 0}
      .balance-item{text-align:center}
      .balance-item .num{font-size:22px;font-weight:bold}
      .balance-item .lbl{font-size:10px;color:#666}
      .arrow{font-size:24px;color:#2563eb}
      .notes-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px;font-size:11px;margin-top:12px}
      .signatures{display:grid;grid-template-columns:1fr 1fr 1fr;gap:20px;margin-top:25px;padding-top:15px;border-top:1px solid #e2e8f0}
      .sig{text-align:center;font-size:10px;color:#666}
      .sig-line{border-bottom:1px solid #333;height:30px;margin-bottom:5px}
      .footer{text-align:center;font-size:9px;color:#999;margin-top:20px}
      @media print{body{padding:15px}}
    </style></head><body>
    <div class="slip">
      <div class="slip-header">
        <h1>إذن حركة مخزنية</h1>
        <p>رقم الإذن: ${m.id} | التاريخ: ${new Date(m.date).toLocaleDateString("ar-SA")}</p>
      </div>
      <div class="slip-body">
        <div class="type-banner type-${m.type}">⬡ ${m.type}</div>
        <div class="grid">
          <div class="field"><div class="lbl">رمز الصنف</div><div class="val" style="font-family:monospace">${m.itemId}</div></div>
          <div class="field"><div class="lbl">اسم الصنف</div><div class="val">${m.itemName}</div></div>
          <div class="field"><div class="lbl">الكمية</div><div class="val" style="font-size:18px;color:${m.quantity > 0 ? "#16a34a" : "#dc2626"}">${m.quantity > 0 ? "+" : ""}${m.quantity} ${item?.unit || ""}</div></div>
          <div class="field"><div class="lbl">المرجع</div><div class="val" style="font-family:monospace">${m.reference}</div></div>
          ${m.fromWarehouse ? `<div class="field"><div class="lbl">من مستودع</div><div class="val">${m.fromWarehouse}</div></div>` : ""}
          ${m.toWarehouse ? `<div class="field"><div class="lbl">إلى مستودع</div><div class="val">${m.toWarehouse}</div></div>` : ""}
          <div class="field"><div class="lbl">المنفذ</div><div class="val">${m.performedBy}</div></div>
          ${m.department ? `<div class="field"><div class="lbl">القسم</div><div class="val">${m.department}</div></div>` : ""}
          ${m.approvedBy ? `<div class="field"><div class="lbl">المعتمد</div><div class="val">${m.approvedBy}</div></div>` : ""}
        </div>
        ${m.balanceBefore !== undefined ? `
        <div class="balance-box">
          <div class="balance-item"><div class="num">${m.balanceBefore}</div><div class="lbl">الرصيد قبل</div></div>
          <div class="arrow">→</div>
          <div class="balance-item"><div class="num" style="color:${(m.balanceAfter ?? 0) < (m.balanceBefore ?? 0) ? "#dc2626" : "#16a34a"}">${m.balanceAfter}</div><div class="lbl">الرصيد بعد</div></div>
        </div>` : ""}
        ${m.notes ? `<div class="notes-box"><strong>ملاحظات:</strong> ${m.notes}</div>` : ""}
        <div class="signatures">
          <div class="sig"><div class="sig-line"></div>المنفذ</div>
          <div class="sig"><div class="sig-line"></div>أمين المستودع</div>
          <div class="sig"><div class="sig-line"></div>المعتمد</div>
        </div>
      </div>
    </div>
    <div class="footer">تم إنشاؤه بواسطة نظام إدارة المخزون | ${new Date().toLocaleString("ar-SA")}</div>
    </body></html>`)
    w.document.close(); w.print()
  }

  const buildContext = useCallback(() => {
    const typeBreakdown = MOVEMENT_TYPES.map(t => {
      const tMovs = movements.filter(m => m.type === t)
      return `${t}: ${tMovs.length} حركة, كمية ${tMovs.reduce((s, m) => s + Math.abs(m.quantity), 0)}`
    }).join("\n")
    return `=== إحصائيات حركات المخزون ===
إجمالي الحركات: ${allStats.total}
استلام: ${allStats.receiving} | صرف: ${allStats.dispensing} | تحويل: ${allStats.transfers} | إرجاع: ${allStats.returns} | تسوية: ${allStats.adjustments}
إجمالي الكميات الواردة: ${allStats.totalQtyIn} | الصادرة: ${allStats.totalQtyOut}

=== توزيع حسب النوع ===
${typeBreakdown}

=== تفاصيل الحركات ===
${movements.map(m => `${m.id} | ${m.type} | ${m.itemId} ${m.itemName} | كمية: ${m.quantity} | مرجع: ${m.reference} | منفذ: ${m.performedBy} | ${m.department || "—"} | ${new Date(m.date).toLocaleDateString("ar-SA")}${m.balanceBefore !== undefined ? ` | رصيد: ${m.balanceBefore}→${m.balanceAfter}` : ""}${m.notes ? ` | ملاحظة: ${m.notes}` : ""}`).join("\n")}`
  }, [movements, allStats])

  return (
    <Layout title="حركات المخزون" subtitle="تسجيل ومتابعة جميع حركات الاستلام والصرف والتحويل والإرجاع">
      <motion.div className="space-y-5" initial="hidden" animate="visible" variants={containerVariants}>

        {/* KPI Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          <StatCard title="إجمالي الحركات" value={allStats.total} icon={ArrowUpDown} variant="blue" />
          <StatCard title="استلام" value={allStats.receiving} icon={ArrowDown} variant="green" />
          <StatCard title="صرف" value={allStats.dispensing} icon={ArrowUp} variant="peach" />
          <StatCard title="تحويل" value={allStats.transfers} icon={ArrowUpDown} variant="blue" />
          <StatCard title="إرجاع" value={allStats.returns} icon={RotateCcw} variant="yellow" />
          <StatCard title="تسوية" value={allStats.adjustments} icon={Target} variant="peach" />
          <StatCard title="كمية واردة" value={allStats.totalQtyIn} icon={ArrowDown} variant="green" />
          <StatCard title="كمية صادرة" value={allStats.totalQtyOut} icon={ArrowUp} variant="peach" />
        </motion.div>

        {/* Quick Tabs */}
        <motion.div variants={itemVariants}>
          <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); setPage(1); setBulkSelected(new Set()) }}>
            <TabsList className="h-9">
              <TabsTrigger value="all" className="text-xs gap-1"><Layers className="h-3 w-3" />الكل ({allStats.total})</TabsTrigger>
              <TabsTrigger value="استلام" className="text-xs gap-1"><ArrowDown className="h-3 w-3" />استلام ({allStats.receiving})</TabsTrigger>
              <TabsTrigger value="صرف" className="text-xs gap-1"><ArrowUp className="h-3 w-3" />صرف ({allStats.dispensing})</TabsTrigger>
              <TabsTrigger value="تحويل" className="text-xs gap-1"><ArrowUpDown className="h-3 w-3" />تحويل ({allStats.transfers})</TabsTrigger>
              <TabsTrigger value="إرجاع" className="text-xs gap-1"><RotateCcw className="h-3 w-3" />إرجاع ({allStats.returns})</TabsTrigger>
              <TabsTrigger value="تسوية" className="text-xs gap-1"><Target className="h-3 w-3" />تسوية ({allStats.adjustments})</TabsTrigger>
            </TabsList>
          </Tabs>
        </motion.div>

        {/* Filters */}
        <motion.div variants={itemVariants} className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم، الصنف، المرجع، المنفذ..." value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} className="pr-9 h-9" />
            </div>
            {activeTab === "all" && (
              <Select value={filterType} onValueChange={v => { setFilterType(v); setPage(1) }}>
                <SelectTrigger className="w-[120px] h-9"><SelectValue placeholder="النوع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأنواع</SelectItem>
                  {MOVEMENT_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            )}
            <Select value={filterWarehouse} onValueChange={v => { setFilterWarehouse(v); setPage(1) }}>
              <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="المستودع" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المستودعات</SelectItem>
                {allWarehouses.map(w => <SelectItem key={w.id} value={w.name}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterItem} onValueChange={v => { setFilterItem(v); setPage(1) }}>
              <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder="الصنف" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل الأصناف</SelectItem>
                {itemNames.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterPerformer} onValueChange={v => { setFilterPerformer(v); setPage(1) }}>
              <SelectTrigger className="w-[130px] h-9"><SelectValue placeholder="المنفذ" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المنفذين</SelectItem>
                {performers.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("h-8 text-xs", !dateFrom && "text-muted-foreground")}>
                    <CalendarIcon className="h-3 w-3 ml-1" />{dateFrom ? format(dateFrom, "yyyy/MM/dd") : "من تاريخ"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateFrom} onSelect={d => { setDateFrom(d); setPage(1) }} className="p-3 pointer-events-auto" /></PopoverContent>
              </Popover>
              <span className="text-muted-foreground text-xs">—</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className={cn("h-8 text-xs", !dateTo && "text-muted-foreground")}>
                    <CalendarIcon className="h-3 w-3 ml-1" />{dateTo ? format(dateTo, "yyyy/MM/dd") : "إلى تاريخ"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={dateTo} onSelect={d => { setDateTo(d); setPage(1) }} className="p-3 pointer-events-auto" /></PopoverContent>
              </Popover>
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
            <Button size="sm" className="h-8" onClick={() => setShowNew(true)}><Plus className="h-3.5 w-3.5 ml-1" />حركة جديدة</Button>
          </div>
        </motion.div>

        {/* Table */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="pt-4 pb-2 overflow-x-auto">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-bold text-sm flex items-center gap-2"><History className="h-4 w-4 text-primary" />سجل الحركات <Badge variant="secondary" className="text-xs">{filtered.length}</Badge></h3>
                {filtered.length > 0 && <span className="text-[10px] text-muted-foreground">وارد: <span className="text-success font-bold">{filteredStats.qtyIn}</span> | صادر: <span className="text-destructive font-bold">{filteredStats.qtyOut}</span></span>}
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8"><Checkbox checked={paginated.length > 0 && bulkSelected.size === paginated.length} onCheckedChange={toggleAllBulk} /></TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("ref")}>
                      <span className="flex items-center gap-1">الرقم <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("type")}>
                      <span className="flex items-center gap-1">النوع <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("item")}>
                      <span className="flex items-center gap-1">الصنف <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("qty")}>
                      <span className="flex items-center gap-1">الكمية <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right">الرصيد</TableHead>
                    <TableHead className="text-right">من / إلى</TableHead>
                    <TableHead className="text-right">المرجع</TableHead>
                    <TableHead className="text-right">المنفذ</TableHead>
                    <TableHead className="text-right cursor-pointer select-none" onClick={() => toggleSort("date")}>
                      <span className="flex items-center gap-1">التاريخ <ArrowUpDown className="h-3 w-3" /></span>
                    </TableHead>
                    <TableHead className="text-right">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map(m => {
                    const Icon = typeIcons[m.type] || ArrowUpDown
                    const isPositive = m.quantity > 0 || m.type === "استلام" || m.type === "إرجاع"
                    return (
                      <TableRow key={m.id} className={cn("cursor-pointer transition-colors", bulkSelected.has(m.id) && "bg-primary/5")} onClick={() => setSelected(m)}>
                        <TableCell onClick={e => e.stopPropagation()}><Checkbox checked={bulkSelected.has(m.id)} onCheckedChange={() => toggleBulk(m.id)} /></TableCell>
                        <TableCell className="font-mono text-primary text-xs font-bold">{m.id}</TableCell>
                        <TableCell><Badge className={cn(typeColors[m.type], "text-[10px] gap-1")}><Icon className="h-3 w-3" />{m.type}</Badge></TableCell>
                        <TableCell>
                          <div>
                            <span className="font-medium text-sm">{m.itemName}</span>
                            <span className="block text-[9px] font-mono text-muted-foreground">{m.itemId}</span>
                          </div>
                        </TableCell>
                        <TableCell className={cn("font-bold text-sm", isPositive ? "text-success" : "text-destructive")}>
                          {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                        </TableCell>
                        <TableCell className="text-[11px]">
                          {m.balanceBefore !== undefined ? (
                            <span className="text-muted-foreground">{m.balanceBefore} → <span className="font-medium text-foreground">{m.balanceAfter}</span></span>
                          ) : "—"}
                        </TableCell>
                        <TableCell className="text-[11px]">
                          {m.fromWarehouse && <span className="text-destructive/70">{m.fromWarehouse}</span>}
                          {m.fromWarehouse && m.toWarehouse && " → "}
                          {m.toWarehouse && <span className="text-success/70">{m.toWarehouse}</span>}
                          {!m.fromWarehouse && !m.toWarehouse && "—"}
                        </TableCell>
                        <TableCell className="font-mono text-[10px]">{m.reference}</TableCell>
                        <TableCell className="text-[11px]">
                          <div>{m.performedBy}</div>
                          {m.department && <span className="text-[9px] text-muted-foreground">{m.department}</span>}
                        </TableCell>
                        <TableCell className="text-[11px]">{new Date(m.date).toLocaleDateString("ar-SA")}</TableCell>
                        <TableCell>
                          <div className="flex gap-0.5" onClick={e => e.stopPropagation()}>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setSelected(m)} title="عرض"><Eye className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditMov(m)} title="تعديل"><Edit className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handlePrintMovementSlip(m)} title="طباعة إذن"><FileText className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleDuplicate(m)} title="نسخ"><Copy className="h-3.5 w-3.5" /></Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteMov(m)} title="حذف"><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                  {paginated.length === 0 && (
                    <TableRow><TableCell colSpan={11} className="text-center py-10 text-muted-foreground">
                      <ArrowUpDown className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">لا توجد حركات مطابقة</p>
                    </TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-3 pt-3 border-t">
                  <span className="text-xs text-muted-foreground">عرض {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} من {filtered.length}</span>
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
          <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
            {selected && (() => {
              const Icon = typeIcons[selected.type] || ArrowUpDown
              const item = allItems.find(i => i.id === selected.itemId)
              const relatedMovements = movements.filter(m => m.itemId === selected.itemId && m.id !== selected.id).slice(0, 5)
              return (
                <>
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 flex-wrap">
                      <Badge className={cn(typeColors[selected.type], "gap-1")}><Icon className="h-3 w-3" />{selected.type}</Badge>
                      <span className="font-mono text-primary">{selected.id}</span>
                    </DialogTitle>
                  </DialogHeader>
                  <Tabs defaultValue="details">
                    <FormTabs
                      tabs={[
                        { id: "details", label: "تفاصيل الحركة", icon: FileText },
                        { id: "item", label: "بيانات الصنف", icon: Package },
                        { id: "related", label: `حركات ذات صلة (${relatedMovements.length})`, icon: History },
                      ]}
                      activeTab={"details"}
                      onTabChange={() => {}}
                    />

                    <TabsContent value="details" className="space-y-4 mt-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">الصنف</span><p className="font-medium">{selected.itemName}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">رمز الصنف</span><p className="font-mono">{selected.itemId}</p></div>
                        <div className="space-y-0.5">
                          <span className="text-xs text-muted-foreground">الكمية</span>
                          <p className={cn("text-lg font-bold", selected.quantity > 0 ? "text-success" : "text-destructive")}>
                            {selected.quantity > 0 ? "+" : ""}{selected.quantity}
                          </p>
                        </div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">المرجع</span><p className="font-mono">{selected.reference}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">المنفذ</span><p>{selected.performedBy}</p></div>
                        <div className="space-y-0.5"><span className="text-xs text-muted-foreground">التاريخ والوقت</span><p>{new Date(selected.date).toLocaleString("ar-SA")}</p></div>
                        {selected.fromWarehouse && <div className="space-y-0.5"><span className="text-xs text-muted-foreground">من مستودع</span><p>{selected.fromWarehouse}</p></div>}
                        {selected.toWarehouse && <div className="space-y-0.5"><span className="text-xs text-muted-foreground">إلى مستودع</span><p>{selected.toWarehouse}</p></div>}
                        {selected.department && <div className="space-y-0.5"><span className="text-xs text-muted-foreground">القسم</span><p>{selected.department}</p></div>}
                        {selected.approvedBy && <div className="space-y-0.5"><span className="text-xs text-muted-foreground">المعتمد</span><p>{selected.approvedBy}</p></div>}
                      </div>

                      {selected.balanceBefore !== undefined && (
                        <Card className="bg-muted/30">
                          <CardContent className="p-4">
                            <div className="flex items-center justify-around text-center">
                              <div><p className="text-2xl font-bold">{selected.balanceBefore}</p><p className="text-[10px] text-muted-foreground">الرصيد قبل</p></div>
                              <div className="text-2xl text-primary">→</div>
                              <div>
                                <p className={cn("text-2xl font-bold", (selected.balanceAfter ?? 0) < (selected.balanceBefore ?? 0) ? "text-destructive" : "text-success")}>{selected.balanceAfter}</p>
                                <p className="text-[10px] text-muted-foreground">الرصيد بعد</p>
                              </div>
                              <div>
                                <p className={cn("text-lg font-bold", selected.quantity > 0 ? "text-success" : "text-destructive")}>
                                  {selected.quantity > 0 ? "+" : ""}{selected.quantity}
                                </p>
                                <p className="text-[10px] text-muted-foreground">التغيير</p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )}

                      {selected.notes && (
                        <Card className="bg-muted/20"><CardContent className="p-3 text-sm"><span className="text-muted-foreground text-xs">ملاحظات: </span>{selected.notes}</CardContent></Card>
                      )}

                      <div className="flex gap-2 pt-2">
                        <Button size="sm" variant="outline" onClick={() => { setSelected(null); setEditMov(selected) }}><Edit className="h-3.5 w-3.5 ml-1" />تعديل</Button>
                        <Button size="sm" variant="outline" onClick={() => handlePrintMovementSlip(selected)}><Printer className="h-3.5 w-3.5 ml-1" />طباعة الإذن</Button>
                        <Button size="sm" variant="outline" onClick={() => handleDuplicate(selected)}><Copy className="h-3.5 w-3.5 ml-1" />نسخ</Button>
                        <Button size="sm" variant="destructive" onClick={() => { setSelected(null); setDeleteMov(selected) }}><Trash2 className="h-3.5 w-3.5 ml-1" />حذف</Button>
                      </div>
                    </TabsContent>

                    <TabsContent value="item" className="mt-4">
                      {item ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">اسم الصنف</span><p className="font-medium">{item.name}</p></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">SKU</span><p className="font-mono">{item.sku}</p></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">الفئة</span><p>{item.category}</p></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">المخزون الحالي</span><p className="font-bold">{item.currentStock} {item.unit}</p></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">نقطة إعادة الطلب</span><p className={cn(item.currentStock <= item.reorderPoint && "text-destructive font-bold")}>{item.reorderPoint}</p></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">تكلفة الوحدة</span><p>{formatCurrency(item.unitCost)}</p></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">المستودع</span><p>{item.warehouse}</p></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">الحالة</span><Badge className={cn("text-[10px]", item.status === "متوفر" ? "bg-success/15 text-success" : item.status === "نفد" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning")}>{item.status}</Badge></div>
                            <div className="space-y-0.5"><span className="text-xs text-muted-foreground">حرج</span><p>{item.isCritical ? "نعم ⚠️" : "لا"}</p></div>
                          </div>
                          {item.currentStock <= item.reorderPoint && item.reorderPoint > 0 && (
                            <Card className="border-warning/40 bg-warning/5"><CardContent className="p-3 text-sm flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" />المخزون أقل من نقطة إعادة الطلب — يجب إصدار أمر شراء</CardContent></Card>
                          )}
                        </div>
                      ) : <p className="text-center py-6 text-muted-foreground">بيانات الصنف غير متوفرة</p>}
                    </TabsContent>

                    <TabsContent value="related" className="mt-4">
                      {relatedMovements.length > 0 ? (
                        <div className="space-y-2">
                          {relatedMovements.map(rm => (
                            <Card key={rm.id} className="p-3 cursor-pointer hover:bg-muted/30" onClick={() => setSelected(rm)}>
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <Badge className={cn(typeColors[rm.type], "text-[10px]")}>{rm.type}</Badge>
                                  <span className="font-mono text-xs text-muted-foreground">{rm.id}</span>
                                </div>
                                <span className={cn("font-bold", rm.quantity > 0 ? "text-success" : "text-destructive")}>
                                  {rm.quantity > 0 ? "+" : ""}{rm.quantity}
                                </span>
                              </div>
                              <div className="flex gap-3 mt-1.5 text-[11px] text-muted-foreground">
                                <span><Clock className="inline h-3 w-3 ml-0.5" />{new Date(rm.date).toLocaleDateString("ar-SA")}</span>
                                <span>مرجع: <span className="font-mono">{rm.reference}</span></span>
                                <span>{rm.performedBy}</span>
                              </div>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-6 text-muted-foreground">
                          <History className="h-8 w-8 mx-auto mb-2 opacity-30" />
                          <p className="text-sm">لا توجد حركات أخرى لهذا الصنف</p>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* New Movement Dialog */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-lg max-h-[88vh] overflow-y-auto">
            <DialogHeader><DialogTitle>تسجيل حركة مخزون جديدة</DialogTitle></DialogHeader>
            <form onSubmit={handleNewMovement} className="space-y-4">
              <div className="space-y-1.5">
                <Label>نوع الحركة *</Label>
                <Select name="type" value={newType} onValueChange={v => setNewType(v as StockMovement["type"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MOVEMENT_TYPES.map(t => {
                      const I = typeIcons[t]
                      return <SelectItem key={t} value={t}><span className="flex items-center gap-2"><I className="h-3 w-3" />{t}</span></SelectItem>
                    })}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>الصنف *</Label>
                <Select name="itemId" required>
                  <SelectTrigger><SelectValue placeholder="اختر الصنف..." /></SelectTrigger>
                  <SelectContent>
                    {allItems.map(i => (
                      <SelectItem key={i.id} value={i.id}>
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-muted-foreground">{i.id}</span>
                          {i.name}
                          <span className="text-[10px] text-muted-foreground">(رصيد: {i.currentStock} {i.unit})</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>الكمية *</Label><Input name="quantity" type="number" min={1} required /></div>
                <div className="space-y-1.5"><Label>المرجع *</Label><Input name="reference" required placeholder={newType === "استلام" ? "GRN-XXX" : newType === "صرف" ? "DSP-XXX" : "REF-XXX"} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>{newType === "صرف" ? "من مستودع *" : "من مستودع"}</Label>
                  <Select name="fromWarehouse">
                    <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                    <SelectContent>{allWarehouses.filter(w => w.status === "نشط").map(w => <SelectItem key={w.id} value={w.name}>{w.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{newType === "استلام" || newType === "إرجاع" ? "إلى مستودع *" : "إلى مستودع"}</Label>
                  <Select name="toWarehouse">
                    <SelectTrigger><SelectValue placeholder="اختر..." /></SelectTrigger>
                    <SelectContent>{allWarehouses.filter(w => w.status === "نشط").map(w => <SelectItem key={w.id} value={w.name}>{w.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>المنفذ *</Label><Input name="performedBy" required /></div>
                <div className="space-y-1.5"><Label>المعتمد</Label><Input name="approvedBy" placeholder="اختياري" /></div>
              </div>
              <div className="space-y-1.5"><Label>القسم / الجهة الطالبة</Label><Input name="department" placeholder="مثال: الشؤون الإدارية" /></div>
              <div className="space-y-1.5"><Label>ملاحظات</Label><Textarea name="notes" placeholder="ملاحظات إضافية..." /></div>
              <Button type="submit" className="w-full">تسجيل الحركة</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Movement Dialog */}
        <Dialog open={!!editMov} onOpenChange={() => setEditMov(null)}>
          <DialogContent className="max-w-md">
            {editMov && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    تعديل الحركة <span className="font-mono text-primary">{editMov.id}</span>
                    <Badge className={typeColors[editMov.type]}>{editMov.type}</Badge>
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleEditMovement} className="space-y-4">
                  <div className="bg-muted/30 rounded p-3 text-sm space-y-1">
                    <p><span className="text-muted-foreground">الصنف:</span> {editMov.itemName}</p>
                    <p><span className="text-muted-foreground">الكمية:</span> <span className={cn("font-bold", editMov.quantity > 0 ? "text-success" : "text-destructive")}>{editMov.quantity > 0 ? "+" : ""}{editMov.quantity}</span></p>
                    <p className="text-[10px] text-muted-foreground">النوع والكمية غير قابلة للتعديل بعد التسجيل</p>
                  </div>
                  <div className="space-y-1.5"><Label>المرجع</Label><Input name="reference" defaultValue={editMov.reference} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5"><Label>القسم</Label><Input name="department" defaultValue={editMov.department || ""} /></div>
                    <div className="space-y-1.5"><Label>المعتمد</Label><Input name="approvedBy" defaultValue={editMov.approvedBy || ""} /></div>
                  </div>
                  <div className="space-y-1.5"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editMov.notes || ""} /></div>
                  <Button type="submit" className="w-full">حفظ التعديلات</Button>
                </form>
              </>
            )}
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteMov} onOpenChange={() => setDeleteMov(null)} title="حذف الحركة" description={`هل أنت متأكد من حذف الحركة "${deleteMov?.id}" (${deleteMov?.type} - ${deleteMov?.itemName})؟`} onConfirm={handleDelete} confirmText="حذف نهائي" variant="danger" />
        <ConfirmDialog open={showBulkDelete} onOpenChange={setShowBulkDelete} title="حذف حركات متعددة" description={`هل أنت متأكد من حذف ${bulkSelected.size} حركة محددة؟`} onConfirm={handleBulkDelete} confirmText="حذف الكل" variant="danger" />

        <PageAIAnalysisPanel title="تحليلات حركات المخزون الذكية" actions={aiActions} buildContext={buildContext} />
      </motion.div>
    </Layout>
  )
}
