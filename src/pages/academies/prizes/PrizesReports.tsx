import { useMemo, useState } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { StatCard } from "@/components/StatCard"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { usePrizesInventory, usePrizesReceipts, usePrizesDispensing, usePrizesAudit } from "@/hooks/useAcademyPrizes"
import { PageAIAnalysisPanel, AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts"
import {
  Package, ArrowDownToLine, Send, TrendingUp, BarChart3, RefreshCw, Download,
  AlertTriangle, PackageX, ShieldAlert, Scale,
  ClipboardList, Building2, Search, Star, Wallet, Filter,
  Brain, ShieldCheck, Target, Lightbulb, Printer
} from "lucide-react"

const COLORS = ["hsl(var(--primary))", "hsl(var(--secondary))", "#10b981", "#f59e0b", "#ef4444", "#6366f1", "#ec4899"]

// AI Actions
const aiActions: AIQuickAction[] = [
  { id: "overview", label: "تحليل شامل", icon: Brain, color: "text-primary", bgColor: "bg-primary/10", prompt: "قدم تحليلاً شاملاً لمخزون الجوائز والهدايا وحركة الوارد والصادر مع توصيات لتحسين الأداء" },
  { id: "risk", label: "تحليل المخاطر", icon: ShieldCheck, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل المخاطر المتعلقة بمخزون الجوائز: نقص المخزون، فروقات الجرد، الصرف غير المنتظم، مع تصنيف المخاطر وخطط المعالجة" },
  { id: "optimization", label: "توصيات التحسين", icon: Target, color: "text-emerald-600", bgColor: "bg-emerald-50", prompt: "قدم توصيات عملية لتحسين إدارة مخزون الجوائز والهدايا: أفضل الممارسات، تحسين معدل الدوران، تقليل الهدر، وتحسين التوزيع" },
  { id: "forecast", label: "التنبؤ والتخطيط", icon: Lightbulb, color: "text-amber-600", bgColor: "bg-amber-50", prompt: "بناءً على أنماط الصرف والاستلام، قدم تنبؤات للاحتياجات المستقبلية وخطة إعادة الطلب المثلى لكل صنف" },
]

export default function PrizesReports() {
  const { data: inventory, isLoading: l1, refetch: r1 } = usePrizesInventory()
  const { data: receipts, isLoading: l2, refetch: r2 } = usePrizesReceipts()
  const { data: dispensing, isLoading: l3, refetch: r3 } = usePrizesDispensing()
  const { data: audits, isLoading: l4, refetch: r4 } = usePrizesAudit()

  const isLoading = l1 || l2 || l3 || l4
  const refetchAll = () => { r1(); r2(); r3(); r4() }

  // Filters
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [academyFilter, setAcademyFilter] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")

  // Unique categories & academies
  const categories = useMemo(() => {
    const set = new Set<string>()
    inventory?.forEach((i: any) => { if (i.category) set.add(i.category) })
    return Array.from(set)
  }, [inventory])

  const academies = useMemo(() => {
    const set = new Set<string>()
    dispensing?.forEach((d: any) => { if (d.academy) set.add(d.academy) })
    receipts?.forEach((r: any) => { if (r.academy) set.add(r.academy) })
    return Array.from(set)
  }, [dispensing, receipts])

  // Filtered data
  const filteredInventory = useMemo(() => {
    if (!inventory) return []
    return inventory.filter((i: any) => {
      if (categoryFilter !== "all" && i.category !== categoryFilter) return false
      if (searchTerm && !i.item_name?.includes(searchTerm) && !i.item_code?.includes(searchTerm)) return false
      return true
    })
  }, [inventory, categoryFilter, searchTerm])

  const filteredReceipts = useMemo(() => {
    if (!receipts) return []
    return receipts.filter((r: any) => {
      if (dateFrom && r.receipt_date && r.receipt_date < dateFrom) return false
      if (dateTo && r.receipt_date && r.receipt_date > dateTo) return false
      if (academyFilter !== "all" && r.academy !== academyFilter) return false
      return true
    })
  }, [receipts, dateFrom, dateTo, academyFilter])

  const filteredDispensing = useMemo(() => {
    if (!dispensing) return []
    return dispensing.filter((d: any) => {
      if (dateFrom && d.dispensing_date && d.dispensing_date < dateFrom) return false
      if (dateTo && d.dispensing_date && d.dispensing_date > dateTo) return false
      if (academyFilter !== "all" && d.academy !== academyFilter) return false
      return true
    })
  }, [dispensing, dateFrom, dateTo, academyFilter])

  const filteredAudits = useMemo(() => {
    if (!audits) return []
    return audits.filter((a: any) => {
      if (dateFrom && a.audit_date && a.audit_date < dateFrom) return false
      if (dateTo && a.audit_date && a.audit_date > dateTo) return false
      if (academyFilter !== "all" && a.academy !== academyFilter) return false
      return true
    })
  }, [audits, dateFrom, dateTo, academyFilter])

  const stats = useMemo(() => {
    const totalStock = filteredInventory.reduce((s: number, i: any) => s + (i.total_quantity || 0), 0)
    const totalReceived = filteredReceipts.reduce((s: number, r: any) => s + (r.total_quantity || 0), 0)
    const totalOut = filteredDispensing.reduce((s: number, d: any) => s + (d.total_quantity || 0), 0)
    const lowStockItems = filteredInventory.filter((i: any) => (i.total_quantity || 0) <= (i.min_quantity || 0) && (i.min_quantity || 0) > 0)
    const noMovementItems = filteredInventory.filter((i: any) => {
      const hasReceipt = filteredReceipts.some((r: any) => {
        try {
          const items = typeof r.items === 'string' ? JSON.parse(r.items || '[]') : (r.items || [])
          return Array.isArray(items) && items.some((it: any) => it.item_code === i.item_code)
        } catch { return false }
      })
      const hasDispensing = filteredDispensing.some((d: any) => {
        try {
          const items = typeof d.items === 'string' ? JSON.parse(d.items || '[]') : (d.items || [])
          return Array.isArray(items) && items.some((it: any) => it.item_code === i.item_code)
        } catch { return false }
      })
      return !hasReceipt && !hasDispensing
    })

    return {
      totalItems: filteredInventory.length,
      totalReceipts: filteredReceipts.length,
      totalDispensed: filteredDispensing.filter((d: any) => d.status === "تم الصرف").length,
      totalAudits: filteredAudits.length,
      totalStock, totalReceived, totalOut,
      totalValue: filteredInventory.reduce((s: number, i: any) => s + (i.total_quantity || 0) * (i.unit_cost || 0), 0),
      lowStockItems, noMovementItems,
    }
  }, [filteredInventory, filteredReceipts, filteredDispensing, filteredAudits])

  // Alerts
  const alerts = useMemo(() => {
    const list: { text: string; severity: "destructive" | "warning" }[] = []
    if (stats.lowStockItems.length > 0) list.push({ text: `انخفاض المخزون (${stats.lowStockItems.length} صنف)`, severity: "destructive" })
    const abnormal = filteredDispensing.filter((d: any) => (d.total_quantity || 0) > stats.totalStock * 0.5 && stats.totalStock > 0)
    if (abnormal.length > 0) list.push({ text: `صرف غير طبيعي (${abnormal.length} عملية)`, severity: "destructive" })
    const withVariance = filteredAudits.filter((a: any) => (a.variance || 0) !== 0)
    if (withVariance.length > 0) list.push({ text: `فرق في الجرد (${withVariance.length} سجل)`, severity: "warning" })
    const noReceipt = filteredInventory.filter((i: any) => !filteredReceipts.some((r: any) => {
      try { const items = typeof r.items === 'string' ? JSON.parse(r.items || '[]') : (r.items || []); return Array.isArray(items) && items.some((it: any) => it.item_code === i.item_code) } catch { return false }
    }))
    if (noReceipt.length > 0) list.push({ text: `صنف بدون تسجيل استلام (${noReceipt.length})`, severity: "warning" })
    const noRequest = filteredDispensing.filter((d: any) => !d.requested_by && !d.occasion)
    if (noRequest.length > 0) list.push({ text: `صرف بدون طلب (${noRequest.length})`, severity: "warning" })
    return list
  }, [stats, filteredDispensing, filteredAudits, filteredInventory, filteredReceipts])

  // Chart data
  const categoryData = useMemo(() => {
    const map: Record<string, number> = {}
    filteredInventory.forEach((i: any) => { map[i.category || "أخرى"] = (map[i.category || "أخرى"] || 0) + (i.total_quantity || 0) })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [filteredInventory])

  const monthlyFlow = useMemo(() => {
    const months: Record<string, { month: string; received: number; dispensed: number }> = {}
    filteredReceipts.forEach((r: any) => {
      const m = r.receipt_date?.substring(0, 7) || "غير محدد"
      if (!months[m]) months[m] = { month: m, received: 0, dispensed: 0 }
      months[m].received += r.total_quantity || 0
    })
    filteredDispensing.forEach((d: any) => {
      const m = d.dispensing_date?.substring(0, 7) || "غير محدد"
      if (!months[m]) months[m] = { month: m, received: 0, dispensed: 0 }
      months[m].dispensed += d.total_quantity || 0
    })
    return Object.values(months).sort((a, b) => a.month.localeCompare(b.month)).slice(-6)
  }, [filteredReceipts, filteredDispensing])

  const academyData = useMemo(() => {
    const map: Record<string, number> = {}
    filteredDispensing.forEach((d: any) => { if (d.academy) map[d.academy] = (map[d.academy] || 0) + (d.total_quantity || 0) })
    return Object.entries(map).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 8)
  }, [filteredDispensing])

  const topDispensedItems = useMemo(() => {
    const map: Record<string, number> = {}
    filteredDispensing.forEach((d: any) => {
      try {
        const items = typeof d.items === 'string' ? JSON.parse(d.items || '[]') : (d.items || [])
        if (Array.isArray(items)) items.forEach((it: any) => {
          const name = it.item_name || it.name || "غير محدد"
          map[name] = (map[name] || 0) + (it.quantity || it.qty || 0)
        })
      } catch {}
    })
    return Object.entries(map).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 5)
  }, [filteredDispensing])

  // AI context builder
  const buildAIContext = (actionId: string) => {
    const ctx = [
      `إجمالي الأصناف: ${stats.totalItems}`,
      `إجمالي الكميات الواردة: ${stats.totalReceived}`,
      `إجمالي الكميات المصروفة: ${stats.totalOut}`,
      `الرصيد الحالي: ${stats.totalStock}`,
      `القيمة الإجمالية: ${stats.totalValue.toLocaleString()} ر.س`,
      `أصناف منخفضة المخزون: ${stats.lowStockItems.length}`,
      `أصناف بدون حركة: ${stats.noMovementItems.length}`,
      `عمليات جرد: ${stats.totalAudits}`,
      `فروقات جرد: ${filteredAudits.filter((a: any) => (a.variance || 0) !== 0).length}`,
    ]
    if (filteredInventory.length > 0) {
      ctx.push("\nتفاصيل الأصناف:")
      filteredInventory.slice(0, 10).forEach((i: any) => ctx.push(`- ${i.item_name} (${i.item_code}): الكمية ${i.total_quantity}, الحد الأدنى ${i.min_quantity}, الفئة: ${i.category}, سعر الوحدة: ${i.unit_cost} ر.س`))
    }
    if (academyData.length > 0) {
      ctx.push("\nتوزيع الصرف حسب الأكاديمية:")
      academyData.forEach(a => ctx.push(`- ${a.name}: ${a.qty} وحدة`))
    }
    if (alerts.length > 0) {
      ctx.push("\nالتنبيهات:")
      alerts.forEach(a => ctx.push(`- [${a.severity === "destructive" ? "حرج" : "تنبيه"}] ${a.text}`))
    }
    return ctx.join("\n")
  }

  // Export handlers
  const handleExport = () => {
    const headers = ["الصنف", "الرمز", "الفئة", "الكمية", "سعر الوحدة", "القيمة", "الحالة"]
    const rows = filteredInventory.map((i: any) => [i.item_name, i.item_code, i.category, i.total_quantity, i.unit_cost, (i.total_quantity || 0) * (i.unit_cost || 0), i.status])
    exportCSV(`تقرير_الجوائز_${new Date().toISOString().split("T")[0]}`, headers, rows)
  }

  const handleExportReport = (reportName: string) => {
    let headers: string[] = []
    let rows: any[][] = []
    switch (reportName) {
      case "حركة المخزون":
        headers = ["الصنف", "الرمز", "الفئة", "الكمية الحالية", "سعر الوحدة", "القيمة"]
        rows = filteredInventory.map((i: any) => [i.item_name, i.item_code, i.category, i.total_quantity, i.unit_cost, (i.total_quantity || 0) * (i.unit_cost || 0)])
        break
      case "الصرف حسب الأكاديمية":
        headers = ["الأكاديمية", "الكمية المصروفة"]
        rows = academyData.map(a => [a.name, a.qty])
        break
      case "الجرد والفروقات":
        headers = ["رقم الجرد", "التاريخ", "النوع", "كمية النظام", "الكمية الفعلية", "الفرق", "الحالة"]
        rows = filteredAudits.map((a: any) => [a.audit_number, a.audit_date, a.audit_type, a.total_system_qty, a.total_actual_qty, a.variance, a.status])
        break
      case "الأصناف الأكثر صرفاً":
        headers = ["الصنف", "الكمية المصروفة"]
        rows = topDispensedItems.map(t => [t.name, t.qty])
        break
      case "الرصيد الحالي":
        headers = ["الصنف", "الرمز", "الفئة", "الكمية", "الحد الأدنى", "الحالة"]
        rows = filteredInventory.map((i: any) => [i.item_name, i.item_code, i.category, i.total_quantity, i.min_quantity, i.status])
        break
    }
    exportCSV(`${reportName}_${new Date().toISOString().split("T")[0]}`, headers, rows)
  }

  const exportCSV = (filename: string, headers: string[], rows: any[][]) => {
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `${filename}.csv`; a.click()
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    const printContent = `
      <html dir="rtl"><head><meta charset="utf-8"><title>التقارير الرقابية - الجوائز والهدايا</title>
      <style>body{font-family:Arial,sans-serif;padding:30px;direction:rtl}h1{color:#16a34a;border-bottom:3px solid #16a34a;padding-bottom:10px}h2{color:#333;margin-top:25px}table{width:100%;border-collapse:collapse;margin:15px 0}th,td{border:1px solid #ddd;padding:8px;text-align:right}th{background:#f5f5f5;font-weight:bold}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;margin:15px 0}.stat-box{border:1px solid #ddd;border-radius:8px;padding:15px;text-align:center}.stat-box h3{margin:0;font-size:24px;color:#16a34a}.stat-box p{margin:5px 0 0;color:#666;font-size:13px}.alert{padding:8px 12px;margin:5px 0;border-radius:6px;font-size:13px}.alert-critical{background:#fef2f2;border:1px solid #fca5a5;color:#991b1b}.alert-warning{background:#fffbeb;border:1px solid #fcd34d;color:#92400e}@media print{body{padding:15px}}</style></head><body>
      <h1>📊 التقارير الرقابية - الجوائز والهدايا</h1>
      <p>التاريخ: ${new Date().toLocaleDateString("ar-SA")}${dateFrom ? ` | من: ${dateFrom}` : ""}${dateTo ? ` | إلى: ${dateTo}` : ""}</p>
      <div class="stats">
        <div class="stat-box"><h3>${stats.totalReceived}</h3><p>إجمالي الوارد</p></div>
        <div class="stat-box"><h3>${stats.totalOut}</h3><p>إجمالي المصروف</p></div>
        <div class="stat-box"><h3>${stats.totalStock}</h3><p>الرصيد الحالي</p></div>
        <div class="stat-box"><h3>${stats.lowStockItems.length}</h3><p>أصناف منخفضة</p></div>
        <div class="stat-box"><h3>${stats.noMovementItems.length}</h3><p>بدون حركة</p></div>
        <div class="stat-box"><h3>${stats.totalValue.toLocaleString()} ر.س</h3><p>القيمة الإجمالية</p></div>
      </div>
      ${alerts.length > 0 ? `<h2>⚠️ التنبيهات الرقابية</h2>${alerts.map(a => `<div class="alert ${a.severity === "destructive" ? "alert-critical" : "alert-warning"}">${a.text}</div>`).join("")}` : ""}
      <h2>📦 الرصيد الحالي</h2>
      <table><tr><th>الصنف</th><th>الرمز</th><th>الفئة</th><th>الكمية</th><th>الحد الأدنى</th><th>سعر الوحدة</th></tr>
      ${filteredInventory.map((i: any) => `<tr><td>${i.item_name}</td><td>${i.item_code}</td><td>${i.category}</td><td>${i.total_quantity}</td><td>${i.min_quantity}</td><td>${(i.unit_cost || 0).toLocaleString()} ر.س</td></tr>`).join("")}</table>
      ${academyData.length > 0 ? `<h2>🏫 الصرف حسب الأكاديمية</h2><table><tr><th>الأكاديمية</th><th>الكمية</th></tr>${academyData.map(a => `<tr><td>${a.name}</td><td>${a.qty}</td></tr>`).join("")}</table>` : ""}
      <p style="margin-top:40px;text-align:center;color:#999;font-size:11px">تم إنشاء هذا التقرير آلياً بواسطة نظام إدارة الجوائز والهدايا</p>
      </body></html>`
    const win = window.open("", "_blank")
    if (win) { win.document.write(printContent); win.document.close(); win.print() }
  }

  const clearFilters = () => { setDateFrom(""); setDateTo(""); setCategoryFilter("all"); setAcademyFilter("all"); setSearchTerm("") }
  const hasFilters = dateFrom || dateTo || categoryFilter !== "all" || academyFilter !== "all" || searchTerm

  if (isLoading) {
    return (
      <Layout title="التقارير الرقابية - الجوائز والهدايا" subtitle="لوحة التحكم الرقابية والتنبيهات والتقارير">
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{[1, 2].map(i => <Skeleton key={i} className="h-72 rounded-xl" />)}</div>
        </div>
      </Layout>
    )
  }

  const reports = [
    { num: 1, label: "تقرير حركة المخزون", key: "حركة المخزون", icon: ClipboardList },
    { num: 2, label: "تقرير الصرف حسب الأكاديمية", key: "الصرف حسب الأكاديمية", icon: Building2 },
    { num: 3, label: "تقرير الجرد والفروقات", key: "الجرد والفروقات", icon: Search },
    { num: 4, label: "تقرير الأصناف الأكثر صرفاً", key: "الأصناف الأكثر صرفاً", icon: Star },
    { num: 5, label: "تقرير الرصيد الحالي", key: "الرصيد الحالي", icon: Wallet },
  ]

  return (
    <Layout title="التقارير الرقابية - الجوائز والهدايا" subtitle="لوحة التحكم الرقابية والتنبيهات والتقارير">
      <div className="space-y-8">

        {/* ═══════════ Filters & Toolbar ═══════════ */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-end justify-between">
              <div className="flex gap-3 items-end flex-wrap">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرمز..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pr-9 w-44 h-9" />
                </div>
                <div className="grid gap-1">
                  <span className="text-[10px] text-muted-foreground">من</span>
                  <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="w-36 h-9" />
                </div>
                <div className="grid gap-1">
                  <span className="text-[10px] text-muted-foreground">إلى</span>
                  <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="w-36 h-9" />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-32 h-9"><SelectValue placeholder="الفئة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الفئات</SelectItem>
                    {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={academyFilter} onValueChange={setAcademyFilter}>
                  <SelectTrigger className="w-36 h-9"><SelectValue placeholder="الأكاديمية" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الأكاديميات</SelectItem>
                    {academies.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                  </SelectContent>
                </Select>
                {hasFilters && (
                  <Button variant="ghost" size="sm" className="h-9 text-xs text-destructive" onClick={clearFilters}>
                    <Filter className="h-3.5 w-3.5 me-1" />مسح الفلاتر
                  </Button>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handlePrint} className="h-9"><Printer className="h-3.5 w-3.5 me-1" />طباعة</Button>
                <Button variant="outline" size="sm" onClick={refetchAll} className="h-9"><RefreshCw className="h-3.5 w-3.5 me-1" />تحديث</Button>
                <Button variant="outline" size="sm" onClick={handleExport} className="h-9"><Download className="h-3.5 w-3.5 me-1" />تصدير عام</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ═══════════ Section 5: لوحة التحكم الرقابية ═══════════ */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge className="bg-primary text-primary-foreground font-bold text-sm px-3 py-1">5</Badge>
            <h2 className="text-lg font-bold text-foreground">لوحة التحكم الرقابية</h2>
            <Badge variant="outline" className="text-xs">Dashboard (رقابي) 📊</Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <StatCard title="إجمالي الكميات الواردة" value={stats.totalReceived} icon={ArrowDownToLine} variant="green" subStats={[{ label: "خلال الفترة", value: stats.totalReceipts + " إذن" }]} />
            <StatCard title="إجمالي الكميات المصروفة" value={stats.totalOut} icon={Send} variant="yellow" subStats={[{ label: "خلال الفترة", value: stats.totalDispensed + " عملية" }]} />
            <StatCard title="الرصيد الحالي" value={stats.totalStock} icon={Package} variant="blue" subStats={[{ label: "المتبقي", value: stats.totalItems + " صنف" }]} />
            <StatCard title="أصناف منخفضة المخزون" value={stats.lowStockItems.length} icon={AlertTriangle} variant="warning" subStats={[{ label: "تنبيه", value: stats.lowStockItems.length > 0 ? "يتطلب إجراء" : "لا يوجد" }]} />
            <StatCard title="أصناف بدون حركة" value={stats.noMovementItems.length} icon={PackageX} variant="peach" subStats={[{ label: "تحليل", value: stats.noMovementItems.length > 0 ? "مراجعة" : "نشط" }]} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" />توزيع المخزون حسب الفئة</CardTitle>
              </CardHeader>
              <CardContent>
                {categoryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={categoryData} cx="50%" cy="50%" labelLine={false} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} outerRadius={90} dataKey="value">
                        {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><TrendingUp className="h-4 w-4 text-primary" />حركة الوارد والصادر الشهرية</CardTitle>
              </CardHeader>
              <CardContent>
                {monthlyFlow.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={monthlyFlow}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip />
                      <Bar dataKey="received" name="وارد" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="dispensed" name="صادر" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات</p>}
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2"><Package className="h-4 w-4 text-primary" />توزيع الصرف حسب الأكاديمية</CardTitle>
              </CardHeader>
              <CardContent>
                {academyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={academyData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" fontSize={11} />
                      <YAxis dataKey="name" type="category" fontSize={11} width={100} />
                      <Tooltip />
                      <Bar dataKey="qty" name="الكمية" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : <p className="text-center text-muted-foreground py-12">لا توجد بيانات صرف</p>}
              </CardContent>
            </Card>
          </div>
        </div>

        <Separator />

        {/* ═══════════ Section 6: التنبيهات الرقابية ═══════════ */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge className="bg-primary text-primary-foreground font-bold text-sm px-3 py-1">6</Badge>
            <h2 className="text-lg font-bold text-foreground">التنبيهات الرقابية</h2>
          </div>

          <Card>
            <CardContent className="pt-5">
              {alerts.length > 0 ? (
                <div className="space-y-3">
                  {alerts.map((alert, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className={`h-5 w-5 ${alert.severity === "destructive" ? "text-destructive" : "text-yellow-500"}`} />
                        <span className="text-sm font-medium">{alert.text}</span>
                      </div>
                      <Badge variant={alert.severity === "destructive" ? "destructive" : "outline"} className="text-xs">
                        {alert.severity === "destructive" ? "حرج" : "تنبيه"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <ShieldAlert className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p className="text-sm">لا توجد تنبيهات رقابية حالياً ✅</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Separator />

        {/* ═══════════ Section 7: التقارير الرقابية ═══════════ */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <Badge className="bg-primary text-primary-foreground font-bold text-sm px-3 py-1">7</Badge>
            <h2 className="text-lg font-bold text-foreground">التقارير الرقابية</h2>
          </div>

          <Card>
            <CardContent className="pt-5">
              <div className="space-y-2">
                {reports.map(report => {
                  const Icon = report.icon
                  return (
                    <div key={report.num} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors group cursor-pointer" onClick={() => handleExportReport(report.key)}>
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary" className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold p-0">
                          {report.num}
                        </Badge>
                        <Icon className="h-4 w-4 text-primary" />
                        <span className="text-sm font-medium">{report.label}</span>
                      </div>
                      <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <Download className="h-3.5 w-3.5 me-1" />تصدير
                      </Button>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <Separator />

        {/* ═══════════ AI Analysis Panel ═══════════ */}
        <PageAIAnalysisPanel
          title="التحليل الذكي - الجوائز والهدايا"
          actions={aiActions}
          buildContext={buildAIContext}
          aiType="analyze"
        />
      </div>
    </Layout>
  )
}
