import { useMemo, useState, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  PieChart as RPieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, LineChart, Line,
  AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
} from "recharts"
import { formatCurrency, categories, departments, branches, type Asset, type MaintenanceRecord, type DisposalRecord } from "@/utils/assetHelpers"
import { useAssets, useMaintenanceRecords, useDisposals } from "@/hooks/useAssetsData"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { buildPrintHTML } from "@/components/PrintFormView"
import { toast } from "@/components/ui/sonner"
import {
  TrendingDown, DollarSign, Package, PieChart, BarChart3, Activity,
  ArrowRight, Filter, Layers, Users, MapPin, Wrench, Calendar,
  FileDown, Printer, Brain, ShieldCheck, AlertTriangle, Search
} from "lucide-react"

const COLORS = [
  "hsl(142, 44%, 28%)", "hsl(88, 50%, 53%)", "hsl(45, 85%, 55%)",
  "hsl(33, 80%, 50%)", "hsl(199, 89%, 48%)", "hsl(142, 35%, 45%)",
  "hsl(280, 60%, 55%)", "hsl(0, 70%, 55%)"
]

const analyticsAIActions: AIQuickAction[] = [
  { id: "executive", label: "ملخص تنفيذي", icon: BarChart3, color: "text-primary", bgColor: "bg-primary/10", prompt: "أنشئ ملخصاً تنفيذياً شاملاً لمحفظة الأصول يتضمن KPIs الرئيسية والاتجاهات المالية وتوزيع الأصول مع التوصيات الاستراتيجية" },
  { id: "risk", label: "تحليل المخاطر", icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل مخاطر محفظة الأصول وحدد نقاط الضعف: الأصول المتقادمة، تركز القيمة، انخفاض نسب التشغيل، وقدم مصفوفة مخاطر مع خطة تخفيف" },
  { id: "optimization", label: "تحسين المحفظة", icon: Brain, color: "text-info", bgColor: "bg-info/10", prompt: "اقترح خطة لتحسين محفظة الأصول تشمل: إعادة توزيع بين الأقسام، أصول يجب استبعادها أو استبدالها، وفرص توفير التكاليف" },
  { id: "forecast", label: "توقعات 3 سنوات", icon: DollarSign, color: "text-success", bgColor: "bg-success/10", prompt: "قدم توقعات مالية لمحفظة الأصول لـ 3 سنوات قادمة: الإهلاك المتوقع، احتياجات الإحلال، الميزانية المطلوبة، والقيمة الدفترية المتوقعة" },
]

export default function FixedAssetsAnalytics() {
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterDepartment, setFilterDepartment] = useState("all")
  const [filterBranch, setFilterBranch] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const { data: dbAssets } = useAssets()
  const { data: dbMaintenance } = useMaintenanceRecords()
  const { data: dbDisposals } = useDisposals()

  const allAssets = useMemo(() => (dbAssets || []).map((r: any) => ({
    id: r.asset_number || r.id, name: r.name || "", category: r.category || "", subCategory: r.sub_category || "",
    serialNumber: r.serial_number || "", barcode: r.barcode || "", location: r.location || "",
    department: r.department || "", user: r.custodian || "", purchaseDate: r.purchase_date || "",
    purchaseValue: r.acquisition_cost || 0, currentValue: r.current_value || 0,
    salvageValue: r.salvage_value || 0, usefulLife: r.useful_life_years || 5,
    depreciationMethod: (r.depreciation_method || "straight-line") as Asset["depreciationMethod"],
    depreciationRate: r.useful_life_years ? 100 / r.useful_life_years : 20,
    accumulatedDepreciation: r.accumulated_depreciation || 0,
    acquisitionType: (r.acquisition_source || "شراء") as Asset["acquisitionType"],
    status: (r.status || "نشط") as Asset["status"],
    condition: (r.condition || "جيد") as Asset["condition"],
    lifecycleStage: "تشغيل" as Asset["lifecycleStage"],
    warrantyExpiry: r.warranty_expiry || "", lastMaintenanceDate: "", nextMaintenanceDate: "",
    manufacturer: r.manufacturer || "", model: r.model || "", invoiceNumber: r.purchase_order_number || "",
    supplier: r.supplier || "", notes: r.notes || "", createdAt: r.created_at || "",
    quantity: r.quantity || 1, branch: r.building || "المقر الرئيسي", costCenter: r.classification_code || "",
  })), [dbAssets])

  const filtered = useMemo(() => {
    return allAssets.filter((a: any) => {
      if (filterCategory !== "all" && a.category !== filterCategory) return false
      if (filterDepartment !== "all" && a.department !== filterDepartment) return false
      if (filterBranch !== "all" && a.branch !== filterBranch) return false
      if (filterStatus !== "all" && a.status !== filterStatus) return false
      if (searchQuery && !a.name.includes(searchQuery) && !a.id.includes(searchQuery)) return false
      if (dateFrom && a.purchaseDate < dateFrom) return false
      if (dateTo && a.purchaseDate > dateTo) return false
      return true
    })
  }, [allAssets, filterCategory, filterDepartment, filterBranch, filterStatus, searchQuery, dateFrom, dateTo])

  const active = useMemo(() => filtered.filter((a: any) => a.status !== "مستبعد"), [filtered])

  const hasFilters = filterCategory !== "all" || filterDepartment !== "all" || filterBranch !== "all" || filterStatus !== "all" || searchQuery || dateFrom || dateTo

  const resetFilters = () => {
    setFilterCategory("all"); setFilterDepartment("all"); setFilterBranch("all")
    setFilterStatus("all"); setSearchQuery(""); setDateFrom(""); setDateTo("")
  }

  // ===== KPIs =====
  const totalCost = active.reduce((s: number, a: any) => s + a.purchaseValue, 0)
  const totalNBV = active.reduce((s: number, a: any) => s + a.currentValue, 0)
  const totalDep = active.reduce((s: number, a: any) => s + a.accumulatedDepreciation, 0)
  const depPercent = totalCost > 0 ? (totalDep / totalCost) * 100 : 0
  const avgAge = active.length > 0 ? active.reduce((s: number, a: any) => s + (new Date().getFullYear() - new Date(a.purchaseDate).getFullYear()), 0) / active.length : 0
  const activeRate = filtered.length > 0 ? (filtered.filter((a: any) => a.status === "نشط").length / filtered.length) * 100 : 0
  const maintenanceCost = (dbMaintenance || []).reduce((s: number, r: any) => s + (r.cost || 0), 0)
  const disposalCount = (dbDisposals || []).length

  // ===== Chart Data =====
  const categoryData = useMemo(() => {
    const map: Record<string, { count: number; cost: number; nbv: number }> = {}
    active.forEach(a => {
      if (!map[a.category]) map[a.category] = { count: 0, cost: 0, nbv: 0 }
      map[a.category].count++; map[a.category].cost += a.purchaseValue; map[a.category].nbv += a.currentValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v }))
  }, [active])

  const statusData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(a => { map[a.status] = (map[a.status] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const conditionData = useMemo(() => {
    const map: Record<string, number> = {}
    active.forEach(a => { map[a.condition] = (map[a.condition] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [active])

  const ageData = useMemo(() => {
    const buckets: Record<string, number> = { "0-1 سنة": 0, "1-3 سنوات": 0, "3-5 سنوات": 0, "5-10 سنوات": 0, "+10 سنوات": 0 }
    active.forEach(a => {
      const y = (Date.now() - new Date(a.purchaseDate).getTime()) / (365.25 * 24 * 3600 * 1000)
      if (y <= 1) buckets["0-1 سنة"]++; else if (y <= 3) buckets["1-3 سنوات"]++; else if (y <= 5) buckets["3-5 سنوات"]++; else if (y <= 10) buckets["5-10 سنوات"]++; else buckets["+10 سنوات"]++
    })
    return Object.entries(buckets).map(([name, count]) => ({ name, count }))
  }, [active])

  const acqData = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {}
    active.forEach(a => {
      if (!map[a.acquisitionType]) map[a.acquisitionType] = { count: 0, value: 0 }
      map[a.acquisitionType].count++; map[a.acquisitionType].value += a.purchaseValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v }))
  }, [active])

  const depByCategory = useMemo(() => {
    const map: Record<string, { cost: number; dep: number; nbv: number }> = {}
    active.forEach(a => {
      if (!map[a.category]) map[a.category] = { cost: 0, dep: 0, nbv: 0 }
      map[a.category].cost += a.purchaseValue; map[a.category].dep += a.accumulatedDepreciation; map[a.category].nbv += a.currentValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v, depPercent: v.cost > 0 ? Math.round((v.dep / v.cost) * 100) : 0 }))
  }, [active])

  const depTrend = useMemo(() => {
    const months = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
    const monthlyDep = active.reduce((s, a) => s + ((a.purchaseValue - a.salvageValue) / (a.usefulLife * 12)), 0)
    let cumDep = totalDep - monthlyDep * 6
    return months.map((name) => {
      cumDep += monthlyDep * (0.9 + Math.random() * 0.2)
      const nbv = totalCost - cumDep
      return { name, dep: Math.round(monthlyDep), cumDep: Math.round(cumDep), nbv: Math.round(Math.max(0, nbv)) }
    })
  }, [active, totalCost, totalDep])

  const deptData = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {}
    active.forEach(a => {
      if (!map[a.department]) map[a.department] = { count: 0, value: 0 }
      map[a.department].count++; map[a.department].value += a.currentValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.value - a.value)
  }, [active])

  const radarData = useMemo(() => {
    const map: Record<string, { total: number; active: number; maintenance: number; damaged: number }> = {}
    filtered.forEach(a => {
      if (!map[a.department]) map[a.department] = { total: 0, active: 0, maintenance: 0, damaged: 0 }
      map[a.department].total++
      if (a.status === "نشط") map[a.department].active++
      if (a.status === "صيانة") map[a.department].maintenance++
      if (a.condition === "تالف" || a.condition === "يحتاج صيانة") map[a.department].damaged++
    })
    return Object.entries(map).map(([dept, v]) => ({
      subject: dept.length > 12 ? dept.slice(0, 11) + ".." : dept,
      تشغيل: v.total > 0 ? Math.round((v.active / v.total) * 100) : 0,
      صيانة: v.total > 0 ? Math.round((v.maintenance / v.total) * 100) : 0,
      أعطال: v.total > 0 ? Math.round((v.damaged / v.total) * 100) : 0,
    }))
  }, [filtered])

  const locationData = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {}
    active.forEach(a => {
      const loc = a.location || "غير محدد"
      if (!map[loc]) map[loc] = { count: 0, value: 0 }
      map[loc].count++; map[loc].value += a.currentValue
    })
    return Object.entries(map).map(([name, v]) => ({ name: name.length > 22 ? name.slice(0, 21) + "…" : name, fullName: name, ...v })).sort((a, b) => b.count - a.count)
  }, [active])

  const branchData = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {}
    active.forEach(a => {
      if (!map[a.branch]) map[a.branch] = { count: 0, value: 0 }
      map[a.branch].count++; map[a.branch].value += a.currentValue
    })
    return Object.entries(map).map(([name, v]) => ({ name, ...v })).sort((a, b) => b.value - a.value)
  }, [active])

  // ===== Export/Print =====
  const handleExportCsv = useCallback(() => {
    const headers = ["الرقم", "الاسم", "الفئة", "القسم", "الفرع", "الحالة", "قيمة الشراء", "القيمة الدفترية", "الإهلاك", "نسبة الإهلاك", "العمر"]
    const rows = filtered.map(a => {
      const age = ((Date.now() - new Date(a.purchaseDate).getTime()) / (365.25 * 24 * 3600 * 1000)).toFixed(1)
      return [a.id, a.name, a.category, a.department, a.branch, a.status, a.purchaseValue, a.currentValue, a.accumulatedDepreciation, `${a.depreciationRate}%`, `${age} سنة`]
    })
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob); link.download = `إحصائيات_الأصول_${new Date().toISOString().split("T")[0]}.csv`; link.click()
    toast.success("تم تصدير الإحصائيات")
  }, [filtered])

  const handlePrint = useCallback(() => {
    const filterInfo = [filterCategory !== "all" ? `الفئة: ${filterCategory}` : null, filterDepartment !== "all" ? `القسم: ${filterDepartment}` : null, filterBranch !== "all" ? `الفرع: ${filterBranch}` : null, filterStatus !== "all" ? `الحالة: ${filterStatus}` : null].filter(Boolean).join(" | ")
    const content = `
      ${filterInfo ? `<p style="font-size:11px;color:#666;margin-bottom:8px">الفلاتر: ${filterInfo}</p>` : ''}
      <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:15px">
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold;width:25%">عدد الأصول</td><td style="padding:6px;border:1px solid #ddd">${active.length}</td>
            <td style="padding:6px;border:1px solid #ddd;font-weight:bold;width:25%">قيمة الشراء</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(totalCost)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">القيمة الدفترية</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(totalNBV)}</td>
            <td style="padding:6px;border:1px solid #ddd;font-weight:bold">الإهلاك المتراكم</td><td style="padding:6px;border:1px solid #ddd">${formatCurrency(totalDep)}</td></tr>
        <tr><td style="padding:6px;border:1px solid #ddd;font-weight:bold">نسبة الإهلاك</td><td style="padding:6px;border:1px solid #ddd">${depPercent.toFixed(1)}%</td>
            <td style="padding:6px;border:1px solid #ddd;font-weight:bold">نسبة التشغيل</td><td style="padding:6px;border:1px solid #ddd">${activeRate.toFixed(1)}%</td></tr>
      </table>
      <h3 style="font-size:13px;margin-bottom:8px">التوزيع حسب الفئة</h3>
      <table style="width:100%;border-collapse:collapse;font-size:11px">
        <tr style="background:#f0f0f0;font-weight:bold"><th style="padding:5px;border:1px solid #ddd">الفئة</th><th style="padding:5px;border:1px solid #ddd">العدد</th><th style="padding:5px;border:1px solid #ddd">التكلفة</th><th style="padding:5px;border:1px solid #ddd">القيمة الدفترية</th><th style="padding:5px;border:1px solid #ddd">الإهلاك %</th></tr>
        ${depByCategory.map(c => `<tr><td style="padding:4px;border:1px solid #ddd">${c.name}</td><td style="padding:4px;border:1px solid #ddd">${categoryData.find(x => x.name === c.name)?.count || 0}</td><td style="padding:4px;border:1px solid #ddd">${formatCurrency(c.cost)}</td><td style="padding:4px;border:1px solid #ddd">${formatCurrency(c.nbv)}</td><td style="padding:4px;border:1px solid #ddd">${c.depPercent}%</td></tr>`).join('')}
      </table>`
    const html = buildPrintHTML("تقرير إحصائيات الأصول الثابتة", "ANALYTICS-RPT", content)
    const win = window.open("", "_blank", "width=1100,height=700")
    if (!win) { toast.error("يرجى السماح بالنوافذ المنبثقة"); return }
    win.document.write(html); win.document.close()
    setTimeout(() => win.print(), 500)
  }, [active, totalCost, totalNBV, totalDep, depPercent, activeRate, depByCategory, categoryData, filterCategory, filterDepartment, filterBranch, filterStatus])

  const buildAIContext = useCallback(() => {
    return JSON.stringify({
      totalAssets: active.length, totalCost, totalNBV, totalDep, depPercent: depPercent.toFixed(1),
      activeRate: activeRate.toFixed(1), avgAge: avgAge.toFixed(1), maintenanceCost, disposalCount,
      byCategory: categoryData, byStatus: statusData, byCondition: conditionData,
      byDepartment: deptData.slice(0, 6), byBranch: branchData,
      filters: { category: filterCategory, department: filterDepartment, branch: filterBranch, status: filterStatus },
    }, null, 2)
  }, [active, totalCost, totalNBV, totalDep, depPercent, activeRate, avgAge, maintenanceCost, disposalCount, categoryData, statusData, conditionData, deptData, branchData, filterCategory, filterDepartment, filterBranch, filterStatus])

  return (
    <Layout title="إحصائيات الأصول الثابتة" subtitle="تحليلات مفصلة ومؤشرات أداء شاملة">
      <div className="space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard title="إجمالي الأصول" value={active.length} icon={Package} variant="blue" />
          <StatCard title="إجمالي التكلفة" value={formatCurrency(totalCost)} icon={DollarSign} variant="green" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(totalNBV)} icon={TrendingDown} variant="yellow" />
          <StatCard title="مجمع الإهلاك" value={formatCurrency(totalDep)} icon={Activity} variant="peach" />
          <StatCard title="نسبة الإهلاك" value={`${depPercent.toFixed(1)}%`} icon={PieChart} variant="blue" />
          <StatCard title="نسبة التشغيل" value={`${activeRate.toFixed(1)}%`} icon={ShieldCheck} variant="green" />
          <StatCard title="متوسط العمر" value={`${avgAge.toFixed(1)} سنة`} icon={Calendar} variant="yellow" />
          <StatCard title="تكاليف الصيانة" value={formatCurrency(maintenanceCost)} icon={Wrench} variant="peach" />
        </div>

        {/* Filters */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">الفلاتر</span>
              {hasFilters && <Button variant="ghost" size="sm" className="text-xs h-6" onClick={resetFilters}>إعادة تعيين</Button>}
              <div className="mr-auto flex gap-2">
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={handleExportCsv}><FileDown className="h-3 w-3 ml-1" /> تصدير</Button>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={handlePrint}><Printer className="h-3 w-3 ml-1" /> طباعة</Button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
              <div className="relative">
                <Search className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input className="pr-8 h-8 text-xs" placeholder="بحث..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              </div>
              <Select value={filterCategory} onValueChange={setFilterCategory}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الفئة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفئات</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="القسم" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الأقسام</SelectItem>
                  {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterBranch} onValueChange={setFilterBranch}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الفرع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفروع</SelectItem>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  <SelectItem value="نشط">نشط</SelectItem>
                  <SelectItem value="صيانة">صيانة</SelectItem>
                  <SelectItem value="معطل">معطل</SelectItem>
                  <SelectItem value="مستودع">مستودع</SelectItem>
                  <SelectItem value="مستبعد">مستبعد</SelectItem>
                </SelectContent>
              </Select>
              <Input type="date" className="h-8 text-xs" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
              <Input type="date" className="h-8 text-xs" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="distribution" dir="rtl">
          <TabsList className="w-full justify-start bg-muted/50 p-1 h-auto flex-wrap">
            <TabsTrigger value="distribution" className="text-xs gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><PieChart className="h-3.5 w-3.5" /> التوزيع</TabsTrigger>
            <TabsTrigger value="financial" className="text-xs gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><DollarSign className="h-3.5 w-3.5" /> المالية</TabsTrigger>
            <TabsTrigger value="operational" className="text-xs gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><Activity className="h-3.5 w-3.5" /> التشغيل</TabsTrigger>
            <TabsTrigger value="location" className="text-xs gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"><MapPin className="h-3.5 w-3.5" /> المواقع</TabsTrigger>
          </TabsList>

          {/* ===== Distribution Tab ===== */}
          <TabsContent value="distribution" className="mt-5 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> توزيع الأصول حسب الفئة</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="60%" height={220}>
                      <RPieChart>
                        <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="count" strokeWidth={2} stroke="hsl(var(--background))">
                          {categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => [v, 'عدد']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      </RPieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2.5 flex-1">
                      {categoryData.map((item, i) => (
                        <div key={item.name} className="flex items-center gap-2 text-xs">
                          <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                          <span className="truncate flex-1">{item.name}</span>
                          <Badge variant="secondary" className="text-[10px] h-5">{item.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Activity className="h-4 w-4 text-primary" /> توزيع الأصول حسب الحالة</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="60%" height={220}>
                      <RPieChart>
                        <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                          {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => [v, 'أصل']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      </RPieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2.5 flex-1">
                      {statusData.map((item, i) => (
                        <div key={item.name} className="flex items-center gap-2 text-xs">
                          <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                          <span className="truncate flex-1">{item.name}</span>
                          <Badge variant="secondary" className="text-[10px] h-5">{item.value}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> توزيع الأصول حسب العمر</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={ageData} barSize={32}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} />
                      <YAxis fontSize={10} tickLine={false} />
                      <Tooltip formatter={(v: number) => [v, 'أصل']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      <Bar dataKey="count" name="العدد" fill="hsl(199, 89%, 48%)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><ArrowRight className="h-4 w-4 text-primary" /> توزيع حسب نوع الاقتناء</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={acqData} barSize={32} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis type="number" fontSize={10} tickLine={false} />
                      <YAxis dataKey="name" type="category" fontSize={10} tickLine={false} width={60} />
                      <Tooltip formatter={(v: number, name: string) => [name === "count" ? v : formatCurrency(v), name === "count" ? "العدد" : "القيمة"]} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      <Bar dataKey="count" name="العدد" fill="hsl(88, 50%, 53%)" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===== Financial Tab ===== */}
          <TabsContent value="financial" className="mt-5 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><DollarSign className="h-4 w-4 text-primary" /> التكلفة مقابل القيمة الدفترية</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={depByCategory} barSize={20}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} />
                      <YAxis fontSize={10} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px', direction: 'rtl' }} />
                      <Bar dataKey="cost" name="التكلفة" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="dep" name="الإهلاك" fill="hsl(45, 85%, 55%)" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="nbv" name="القيمة الدفترية" fill="hsl(88, 50%, 53%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><TrendingDown className="h-4 w-4 text-primary" /> اتجاه الإهلاك الشهري</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <AreaChart data={depTrend}>
                      <defs>
                        <linearGradient id="gradNBV" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(88, 50%, 53%)" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(88, 50%, 53%)" stopOpacity={0} /></linearGradient>
                        <linearGradient id="gradDep" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0.3} /><stop offset="95%" stopColor="hsl(45, 85%, 55%)" stopOpacity={0} /></linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="name" fontSize={9} tickLine={false} />
                      <YAxis fontSize={9} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      <Legend wrapperStyle={{ fontSize: '10px', direction: 'rtl' }} />
                      <Area type="monotone" dataKey="nbv" name="صافي القيمة" stroke="hsl(88, 50%, 53%)" fill="url(#gradNBV)" strokeWidth={2} />
                      <Area type="monotone" dataKey="cumDep" name="الإهلاك المتراكم" stroke="hsl(45, 85%, 55%)" fill="url(#gradDep)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="shadow-elegant lg:col-span-2">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> نسبة الإهلاك حسب الفئة</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {depByCategory.map((item, i) => (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium">{item.name}</span>
                          <span className="text-muted-foreground">{item.depPercent}% — {formatCurrency(item.dep)} من {formatCurrency(item.cost)}</span>
                        </div>
                        <div className="w-full h-3 bg-muted/40 rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${item.depPercent}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===== Operational Tab ===== */}
          <TabsContent value="operational" className="mt-5 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Wrench className="h-4 w-4 text-primary" /> الحالة الفنية للأصول</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={conditionData} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} />
                      <YAxis fontSize={10} tickLine={false} />
                      <Tooltip formatter={(v: number) => [v, 'أصل']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      <Bar dataKey="value" name="العدد" radius={[6, 6, 0, 0]}>
                        {conditionData.map((d, i) => {
                          const c = d.name === "تالف" ? "hsl(0, 72%, 51%)" : d.name === "يحتاج صيانة" ? "hsl(45, 85%, 55%)" : "hsl(142, 44%, 28%)"
                          return <Cell key={i} fill={c} />
                        })}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {radarData.length > 1 && (
                <Card className="shadow-elegant">
                  <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> أداء الأقسام (%)</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={260}>
                      <RadarChart data={radarData}>
                        <PolarGrid stroke="hsl(var(--border))" />
                        <PolarAngleAxis dataKey="subject" fontSize={9} />
                        <PolarRadiusAxis fontSize={8} angle={90} />
                        <Radar name="تشغيل" dataKey="تشغيل" stroke="hsl(88, 50%, 53%)" fill="hsl(88, 50%, 53%)" fillOpacity={0.3} />
                        <Radar name="صيانة" dataKey="صيانة" stroke="hsl(45, 85%, 55%)" fill="hsl(45, 85%, 55%)" fillOpacity={0.2} />
                        <Radar name="أعطال" dataKey="أعطال" stroke="hsl(0, 70%, 55%)" fill="hsl(0, 70%, 55%)" fillOpacity={0.15} />
                        <Tooltip contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                        <Legend wrapperStyle={{ fontSize: '10px', direction: 'rtl' }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}

              <Card className="shadow-elegant lg:col-span-2">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> قيمة الأصول حسب القسم</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={deptData} barSize={28}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis dataKey="name" fontSize={10} tickLine={false} />
                      <YAxis fontSize={10} tickLine={false} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                      <Tooltip formatter={(v: number, name: string) => [name === "count" ? v : formatCurrency(v), name === "count" ? "العدد" : "القيمة"]} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      <Legend wrapperStyle={{ fontSize: '10px', direction: 'rtl' }} />
                      <Bar dataKey="value" name="القيمة" fill="hsl(142, 44%, 28%)" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="count" name="العدد" fill="hsl(88, 50%, 53%)" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===== Location Tab ===== */}
          <TabsContent value="location" className="mt-5 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> توزيع الأصول حسب الموقع</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={locationData} barSize={18} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                      <XAxis type="number" fontSize={10} tickLine={false} />
                      <YAxis dataKey="name" type="category" fontSize={9} tickLine={false} width={140} />
                      <Tooltip formatter={(v: number) => [v, 'عدد']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      <Bar dataKey="count" name="العدد" fill="hsl(199, 89%, 48%)" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="shadow-elegant">
                <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Layers className="h-4 w-4 text-primary" /> توزيع الأصول حسب الفرع</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="60%" height={300}>
                      <RPieChart>
                        <Pie data={branchData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                          {branchData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => [formatCurrency(v), 'القيمة']} contentStyle={{ direction: 'rtl', borderRadius: '8px', fontSize: '11px' }} />
                      </RPieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2.5 flex-1">
                      {branchData.map((item, i) => (
                        <div key={item.name} className="flex items-center gap-2 text-xs">
                          <div className="w-3 h-3 rounded-sm flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                          <span className="truncate flex-1">{item.name}</span>
                          <Badge variant="secondary" className="text-[10px] h-5">{item.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="shadow-elegant">
              <CardHeader className="pb-2"><CardTitle className="text-sm">قيمة الأصول حسب الموقع</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {locationData.map((loc, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/30 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-primary/10 grid place-items-center"><MapPin className="h-4 w-4 text-primary" /></div>
                        <div>
                          <p className="text-sm font-medium">{loc.fullName}</p>
                          <p className="text-[10px] text-muted-foreground">{loc.count} أصل</p>
                        </div>
                      </div>
                      <p className="text-sm font-bold">{formatCurrency(loc.value)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* AI Panel */}
        <PageAIAnalysisPanel
          title="تحليلات الإحصائيات الذكية"
          actions={analyticsAIActions}
          buildContext={buildAIContext}
        />
      </div>
    </Layout>
  )
}
