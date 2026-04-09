import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import {
  ShoppingCart, Play, Wrench, RefreshCw, Trash2, ArrowLeft, Eye, Search,
  Download, Printer, Filter, ChevronDown, ChevronUp, Building2, Landmark,
  Calendar, DollarSign, BarChart3, AlertTriangle, Clock, ArrowRightLeft,
  CheckCircle2, XCircle, TrendingDown, FileText, Activity
} from "lucide-react"
import { getLifecycleColor, getStatusColor, formatCurrency, branches, costCenters, type Asset, mapDbAssetToUi } from "@/utils/assetHelpers"
import { useAssets } from "@/hooks/useAssetsData"
import { StatCard } from "@/components/StatCard"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from "recharts"

const COLORS = ["hsl(200,60%,50%)", "hsl(142,44%,28%)", "hsl(45,85%,55%)", "hsl(280,50%,55%)", "hsl(0,65%,50%)"]

const lifecycleStages = [
  { key: "شراء" as const, icon: ShoppingCart, color: "bg-blue-500", textColor: "text-blue-600", bgLight: "bg-blue-50", desc: "مرحلة الشراء والاستلام", order: 1 },
  { key: "تشغيل" as const, icon: Play, color: "bg-emerald-600", textColor: "text-emerald-600", bgLight: "bg-emerald-50", desc: "الأصل قيد الاستخدام الفعلي", order: 2 },
  { key: "صيانة" as const, icon: Wrench, color: "bg-amber-500", textColor: "text-amber-600", bgLight: "bg-amber-50", desc: "صيانة وقائية أو إصلاحية", order: 3 },
  { key: "إعادة تقييم" as const, icon: RefreshCw, color: "bg-purple-500", textColor: "text-purple-600", bgLight: "bg-purple-50", desc: "مراجعة القيمة الدفترية وفق IAS 36", order: 4 },
  { key: "استبعاد" as const, icon: Trash2, color: "bg-red-500", textColor: "text-red-600", bgLight: "bg-red-50", desc: "بيع أو إعدام أو تبرع", order: 5 },
]

type LifecycleStageKey = typeof lifecycleStages[number]["key"]

const nextStageMap: Record<string, LifecycleStageKey | null> = {
  "شراء": "تشغيل",
  "تشغيل": "صيانة",
  "صيانة": "تشغيل",
  "إعادة تقييم": "تشغيل",
  "استبعاد": null,
}

const prevStageMap: Record<string, LifecycleStageKey | null> = {
  "شراء": null,
  "تشغيل": "إعادة تقييم",
  "صيانة": "تشغيل",
  "إعادة تقييم": "تشغيل",
  "استبعاد": null,
}

function calcAssetAge(a: Asset) {
  const cy = new Date().getFullYear()
  return cy - new Date(a.purchaseDate).getFullYear()
}

function calcDepPercent(a: Asset) {
  return a.purchaseValue > 0 ? (a.accumulatedDepreciation / a.purchaseValue) * 100 : 0
}

const lifecycleAIActions: AIQuickAction[] = [
  { id: "health", label: "تحليل صحة المحفظة", icon: Activity, color: "text-primary", bgColor: "bg-primary/10", prompt: "حلل صحة محفظة الأصول بناءً على توزيع مراحل دورة الحياة والعمر والحالة وقدم توصيات لتحسين كفاءة الاستخدام" },
  { id: "risk", label: "مخاطر دورة الحياة", icon: AlertTriangle, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حدد الأصول المعرضة لمخاطر عالية بناءً على عمرها وحالتها ومرحلة دورة حياتها ونسبة إهلاكها وقدم توصيات للتعامل معها" },
  { id: "optimization", label: "تحسين دورة الحياة", icon: RefreshCw, color: "text-success", bgColor: "bg-success/10", prompt: "اقترح تحسينات لإدارة دورة حياة الأصول بما يتوافق مع IAS 16 وIFRS وأفضل الممارسات العالمية لإدارة الأصول" },
  { id: "disposal", label: "توصيات الاستبعاد", icon: Trash2, color: "text-warning", bgColor: "bg-warning/10", prompt: "حدد الأصول المرشحة للاستبعاد بناءً على العمر والحالة ونسبة الإهلاك والقيمة الدفترية وقدم توصيات بطريقة الاستبعاد المثلى لكل أصل" },
]

export default function AssetLifecycle() {
  const { data: dbAssets } = useAssets()
  const allAssets = useMemo(() => (dbAssets || []).map(mapDbAssetToUi), [dbAssets])
  const [filterStage, setFilterStage] = useState("")
  const [filterBranch, setFilterBranch] = useState("")
  const [filterCC, setFilterCC] = useState("")
  const [filterCategory, setFilterCategory] = useState("")
  const [filterCondition, setFilterCondition] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [sortField, setSortField] = useState<string>("id")
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc")
  const [page, setPage] = useState(1)
  const [perPage, setPerPage] = useState(15)
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null)
  const [transitionAsset, setTransitionAsset] = useState<Asset | null>(null)
  const [transitionTarget, setTransitionTarget] = useState<LifecycleStageKey | "">("")
  const [transitionNotes, setTransitionNotes] = useState("")
  const [transitionLog, setTransitionLog] = useState<{ assetId: string; from: string; to: string; date: string; notes: string }[]>([])
  const [assetsState, setAssetsState] = useState<Asset[]>([])
  useMemo(() => { if (allAssets.length > 0 && assetsState.length === 0) setAssetsState([...allAssets]) }, [allAssets])

  const categories = useMemo(() => [...new Set(assetsState.map(a => a.category))], [assetsState])
  const conditions = ["ممتاز", "جيد جداً", "جيد", "مقبول", "يحتاج صيانة", "تالف"]

  const filtered = useMemo(() => {
    let r = [...assetsState]
    if (filterStage) r = r.filter(a => a.lifecycleStage === filterStage)
    if (filterBranch) r = r.filter(a => a.branch === filterBranch)
    if (filterCC) r = r.filter(a => a.costCenter === filterCC)
    if (filterCategory) r = r.filter(a => a.category === filterCategory)
    if (filterCondition) r = r.filter(a => a.condition === filterCondition)
    if (searchTerm) {
      const s = searchTerm.toLowerCase()
      r = r.filter(a => a.id.toLowerCase().includes(s) || a.name.toLowerCase().includes(s) || a.serialNumber.toLowerCase().includes(s))
    }
    r.sort((a, b) => {
      let va: any, vb: any
      if (sortField === "id") { va = a.id; vb = b.id }
      else if (sortField === "name") { va = a.name; vb = b.name }
      else if (sortField === "currentValue") { va = a.currentValue; vb = b.currentValue }
      else if (sortField === "purchaseDate") { va = a.purchaseDate; vb = b.purchaseDate }
      else if (sortField === "age") { va = calcAssetAge(a); vb = calcAssetAge(b) }
      else { va = a.id; vb = b.id }
      if (va < vb) return sortDir === "asc" ? -1 : 1
      if (va > vb) return sortDir === "asc" ? 1 : -1
      return 0
    })
    return r
  }, [assetsState, filterStage, filterBranch, filterCC, filterCategory, filterCondition, searchTerm, sortField, sortDir])

  const totalPages = Math.ceil(filtered.length / perPage)
  const paged = filtered.slice((page - 1) * perPage, page * perPage)

  const stageCounts = useMemo(() => lifecycleStages.map(s => ({
    ...s,
    count: assetsState.filter(a => a.lifecycleStage === s.key).length,
    totalValue: assetsState.filter(a => a.lifecycleStage === s.key).reduce((sum, a) => sum + a.currentValue, 0),
  })), [assetsState])

  const stats = useMemo(() => {
    const avgAge = filtered.length > 0 ? filtered.reduce((s, a) => s + calcAssetAge(a), 0) / filtered.length : 0
    const avgDep = filtered.length > 0 ? filtered.reduce((s, a) => s + calcDepPercent(a), 0) / filtered.length : 0
    const criticalCount = filtered.filter(a => a.condition === "تالف" || a.condition === "يحتاج صيانة").length
    const totalValue = filtered.reduce((s, a) => s + a.currentValue, 0)
    return { avgAge: Math.round(avgAge * 10) / 10, avgDep: Math.round(avgDep * 10) / 10, criticalCount, totalValue, count: filtered.length }
  }, [filtered])

  // Charts data
  const stageDistribution = useMemo(() => stageCounts.map(s => ({ name: s.key, value: s.count })), [stageCounts])
  const conditionData = useMemo(() => {
    const map: Record<string, number> = {}
    filtered.forEach(a => { map[a.condition] = (map[a.condition] || 0) + 1 })
    return Object.entries(map).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const handleSort = (field: string) => {
    if (sortField === field) setSortDir(d => d === "asc" ? "desc" : "asc")
    else { setSortField(field); setSortDir("asc") }
  }
  const SortIcon = ({ field }: { field: string }) => (
    sortField === field ? (sortDir === "asc" ? <ChevronUp className="h-3 w-3 inline ml-1" /> : <ChevronDown className="h-3 w-3 inline ml-1" />) : null
  )

  const handleTransition = () => {
    if (!transitionAsset || !transitionTarget) return
    const from = transitionAsset.lifecycleStage
    setAssetsState(prev => prev.map(a => a.id === transitionAsset.id ? { ...a, lifecycleStage: transitionTarget as any } : a))
    setTransitionLog(prev => [...prev, { assetId: transitionAsset.id, from, to: transitionTarget, date: new Date().toISOString().slice(0, 10), notes: transitionNotes }])
    setTransitionAsset(null)
    setTransitionTarget("")
    setTransitionNotes("")
  }

  const openTransition = (asset: Asset, target?: LifecycleStageKey) => {
    setTransitionAsset(asset)
    setTransitionTarget(target || (nextStageMap[asset.lifecycleStage] || ""))
    setTransitionNotes("")
  }

  const clearFilters = () => { setFilterStage(""); setFilterBranch(""); setFilterCC(""); setFilterCategory(""); setFilterCondition(""); setSearchTerm("") }
  const hasFilters = filterStage || filterBranch || filterCC || filterCategory || filterCondition || searchTerm

  const exportCsv = () => {
    const BOM = "\uFEFF"
    const headers = ["الكود", "الأصل", "التصنيف", "الفرع", "مركز التكلفة", "تاريخ الشراء", "القيمة الحالية", "المرحلة", "الحالة", "العمر"]
    const csv = [headers.join(","), ...filtered.map(a =>
      [a.id, a.name, a.category, a.branch, a.costCenter, a.purchaseDate, a.currentValue, a.lifecycleStage, a.status, calcAssetAge(a)].join(",")
    )].join("\n")
    const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url; link.download = `lifecycle_${new Date().toISOString().slice(0, 10)}.csv`; link.click()
    URL.revokeObjectURL(url)
  }

  const handlePrint = () => {
    const win = window.open("", "_blank")
    if (!win) return
    const rows = filtered.map(a => `<tr><td>${a.id}</td><td>${a.name}</td><td>${a.category}</td><td>${a.branch}</td><td>${formatCurrency(a.currentValue)}</td><td>${a.lifecycleStage}</td><td>${a.condition}</td><td>${calcAssetAge(a)} سنة</td></tr>`).join("")
    win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>دورة حياة الأصول</title>
      <style>* { margin:0; padding:0; box-sizing:border-box; } body { font-family:'Segoe UI',Tahoma,sans-serif; padding:24px; font-size:11px; direction:rtl; }
      .header { text-align:center; margin-bottom:16px; border-bottom:2px solid #1B6B3A; padding-bottom:12px; }
      .header h1 { font-size:18px; color:#1B6B3A; } .header p { font-size:11px; color:#666; }
      table { width:100%; border-collapse:collapse; } th { background:#f0f7f0; font-weight:600; padding:6px 8px; border:1px solid #d0d0d0; font-size:10px; }
      td { padding:5px 8px; border:1px solid #e0e0e0; font-size:10px; } tr:nth-child(even) { background:#fafafa; }
      .footer { text-align:center; margin-top:16px; font-size:9px; color:#999; border-top:1px solid #e0e0e0; padding-top:8px; }
      @media print { body { padding:12px; } }</style></head><body>
      <div class="header"><h1>جمعية أبناء</h1><p>تقرير دورة حياة الأصول - ${new Date().toLocaleDateString("ar-SA")}</p></div>
      <table><thead><tr><th>الكود</th><th>الأصل</th><th>التصنيف</th><th>الفرع</th><th>القيمة</th><th>المرحلة</th><th>الحالة</th><th>العمر</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="footer">تم التوليد بواسطة نظام إدارة الأصول - ${new Date().toLocaleString("ar-SA")}</div></body></html>`)
    win.document.close()
    setTimeout(() => { win.print(); win.close() }, 400)
  }

  const buildAIContext = useCallback(() => {
    const stageMap: Record<string, number> = {}
    const condMap: Record<string, number> = {}
    assetsState.forEach(a => {
      stageMap[a.lifecycleStage] = (stageMap[a.lifecycleStage] || 0) + 1
      condMap[a.condition] = (condMap[a.condition] || 0) + 1
    })
    return JSON.stringify({
      totalAssets: assetsState.length,
      stageDistribution: stageMap,
      conditionDistribution: condMap,
      avgAge: stats.avgAge,
      avgDepreciation: stats.avgDep + "%",
      criticalAssets: stats.criticalCount,
      totalPortfolioValue: stats.totalValue,
      transitionHistory: transitionLog.length,
    }, null, 2)
  }, [assetsState, stats, transitionLog])

  return (
    <Layout title="دورة حياة الأصل" subtitle="شراء – تشغيل – صيانة – إعادة تقييم – استبعاد | وفق IAS 16 / IFRS">
      <div className="space-y-6">

        {/* ===== PIPELINE ===== */}
        <Card className="shadow-elegant overflow-hidden">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-5 w-5 text-primary" />
              <h3 className="text-base font-bold">مراحل دورة حياة الأصول</h3>
            </div>
            <div className="flex items-stretch justify-between gap-3 overflow-x-auto pb-2">
              {stageCounts.map((stage, i) => (
                <div key={stage.key} className="flex items-center flex-1 min-w-[150px]">
                  <button
                    onClick={() => setFilterStage(prev => prev === stage.key ? "" : stage.key)}
                    className={`flex-1 p-4 rounded-xl text-center transition-all duration-200 hover:scale-[1.03] border-2 ${
                      filterStage === stage.key ? "border-primary shadow-lg ring-2 ring-primary/20" : "border-border/50 hover:border-primary/30"
                    }`}
                  >
                    <div className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-3 ${stage.color} text-white shadow-md`}>
                      <stage.icon className="h-7 w-7" />
                    </div>
                    <p className="text-sm font-bold">{stage.key}</p>
                    <p className="text-3xl font-black mt-1 text-foreground">{stage.count}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">{stage.desc}</p>
                    <p className="text-xs font-medium mt-2 text-primary">{formatCurrency(stage.totalValue)}</p>
                  </button>
                  {i < stageCounts.length - 1 && (
                    <div className="flex flex-col items-center mx-1 shrink-0">
                      <div className="w-8 h-[2px] bg-border" />
                      <ArrowLeft className="h-4 w-4 text-muted-foreground -my-1" />
                      <div className="w-8 h-[2px] bg-border" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ===== KPIs ===== */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="إجمالي الأصول" value={stats.count} icon={BarChart3} variant="blue" />
          <StatCard title="القيمة الدفترية" value={formatCurrency(stats.totalValue)} icon={DollarSign} variant="green" />
          <StatCard title="متوسط العمر" value={`${stats.avgAge} سنة`} icon={Clock} variant="primary" />
          <StatCard title="متوسط الإهلاك" value={`${stats.avgDep}%`} icon={TrendingDown} variant="yellow" />
          <StatCard title="حالة حرجة" value={stats.criticalCount} icon={AlertTriangle} variant="warning" />
          <StatCard title="سجل التحولات" value={transitionLog.length} icon={ArrowRightLeft} variant="peach" />
        </div>

        {/* ===== CHARTS ===== */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="shadow-elegant">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" /> توزيع الأصول حسب المرحلة
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={stageDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" strokeWidth={2} stroke="hsl(var(--background))">
                    {stageDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, direction: "rtl", fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {stageDistribution.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-1.5 text-xs">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span>{s.name}: <strong>{s.value}</strong></span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-elegant">
            <CardContent className="p-4">
              <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" /> توزيع الأصول حسب الحالة الفنية
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={conditionData} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, direction: "rtl", fontSize: 11 }} />
                  <Bar dataKey="value" name="عدد الأصول" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* ===== FILTERS & ACTIONS ===== */}
        <Card className="shadow-elegant">
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Filter className="h-4 w-4" /> فلترة:
              </div>
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالكود أو الاسم..." value={searchTerm} onChange={e => { setSearchTerm(e.target.value); setPage(1) }} className="w-[200px] pr-9" />
              </div>
              <Select value={filterCategory || "all"} onValueChange={v => { setFilterCategory(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[160px]"><SelectValue placeholder="التصنيف" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل التصنيفات</SelectItem>
                  {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCondition || "all"} onValueChange={v => { setFilterCondition(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[140px]"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الحالات</SelectItem>
                  {conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterBranch || "all"} onValueChange={v => { setFilterBranch(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[160px]"><Building2 className="h-4 w-4 ml-1 text-muted-foreground" /><SelectValue placeholder="الفرع" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل الفروع</SelectItem>
                  {branches.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={filterCC || "all"} onValueChange={v => { setFilterCC(v === "all" ? "" : v); setPage(1) }}>
                <SelectTrigger className="w-[180px]"><Landmark className="h-4 w-4 ml-1 text-muted-foreground" /><SelectValue placeholder="م. التكلفة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">كل المراكز</SelectItem>
                  {costCenters.map(c => <SelectItem key={c.code} value={c.code}>{c.code} - {c.name}</SelectItem>)}
                </SelectContent>
              </Select>
              {hasFilters && <Badge variant="secondary" className="cursor-pointer" onClick={clearFilters}>مسح الفلاتر ✕</Badge>}

              <div className="mr-auto flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={exportCsv}><Download className="h-4 w-4 ml-1" /> تصدير</Button>
                <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="h-4 w-4 ml-1" /> طباعة</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ===== ASSETS TABLE ===== */}
        <Card className="shadow-elegant overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-border/30 bg-muted/20">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              سجل الأصول {filterStage && `- ${filterStage}`} ({filtered.length})
            </h3>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>عرض</span>
              <Select value={String(perPage)} onValueChange={v => { setPerPage(+v); setPage(1) }}>
                <SelectTrigger className="w-[70px] h-7"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[10, 15, 25, 50].map(n => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right font-semibold cursor-pointer" onClick={() => handleSort("id")}>الكود <SortIcon field="id" /></TableHead>
                  <TableHead className="text-right font-semibold cursor-pointer" onClick={() => handleSort("name")}>الأصل <SortIcon field="name" /></TableHead>
                  <TableHead className="text-right font-semibold">التصنيف</TableHead>
                  <TableHead className="text-right font-semibold">الفرع</TableHead>
                  <TableHead className="text-right font-semibold cursor-pointer" onClick={() => handleSort("currentValue")}>القيمة <SortIcon field="currentValue" /></TableHead>
                  <TableHead className="text-right font-semibold cursor-pointer" onClick={() => handleSort("age")}>العمر <SortIcon field="age" /></TableHead>
                  <TableHead className="text-right font-semibold">الإهلاك</TableHead>
                  <TableHead className="text-right font-semibold">المرحلة</TableHead>
                  <TableHead className="text-right font-semibold">الحالة الفنية</TableHead>
                  <TableHead className="text-right font-semibold">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.map(asset => {
                  const age = calcAssetAge(asset)
                  const depPct = calcDepPercent(asset)
                  const next = nextStageMap[asset.lifecycleStage]
                  return (
                    <TableRow key={asset.id} className="hover:bg-muted/20">
                      <TableCell className="font-mono text-primary text-xs">{asset.id}</TableCell>
                      <TableCell className="font-medium max-w-[180px] truncate">{asset.name}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[10px]">{asset.category}</Badge></TableCell>
                      <TableCell className="text-xs">{asset.branch}</TableCell>
                      <TableCell className="font-medium text-xs">{formatCurrency(asset.currentValue)}</TableCell>
                      <TableCell className="text-xs">{age} سنة</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <Progress value={depPct} className="h-1.5 w-12" />
                          <span className="text-[10px]">{depPct.toFixed(0)}%</span>
                        </div>
                      </TableCell>
                      <TableCell><Badge className={getLifecycleColor(asset.lifecycleStage)}>{asset.lifecycleStage}</Badge></TableCell>
                      <TableCell><Badge className={getStatusColor(asset.status)} variant="outline">{asset.condition}</Badge></TableCell>
                      <TableCell>
                        <RowActionsMenu
                          onView={() => setSelectedAsset(asset)}
                          hide={["edit", "delete", "attachments", "print"]}
                          extraActions={next ? [
                            { label: `نقل إلى: ${next}`, icon: <ArrowRightLeft className="h-3.5 w-3.5" />, onClick: () => openTransition(asset, next) }
                          ] : []}
                        />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-border/30 bg-muted/10">
              <span className="text-xs text-muted-foreground">صفحة {page} من {totalPages}</span>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>السابق</Button>
                <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>التالي</Button>
              </div>
            </div>
          )}
        </Card>

        {/* ===== TRANSITION LOG ===== */}
        {transitionLog.length > 0 && (
          <Card className="shadow-elegant overflow-hidden">
            <div className="flex items-center gap-2 p-4 border-b border-border/30 bg-muted/20">
              <ArrowRightLeft className="h-4 w-4 text-primary" />
              <h3 className="text-base font-semibold">سجل تحولات دورة الحياة ({transitionLog.length})</h3>
            </div>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="text-right font-semibold">الأصل</TableHead>
                    <TableHead className="text-right font-semibold">من</TableHead>
                    <TableHead className="text-right font-semibold">إلى</TableHead>
                    <TableHead className="text-right font-semibold">التاريخ</TableHead>
                    <TableHead className="text-right font-semibold">ملاحظات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transitionLog.slice().reverse().map((log, i) => (
                    <TableRow key={i} className="hover:bg-muted/20">
                      <TableCell className="font-mono text-primary text-xs">{log.assetId}</TableCell>
                      <TableCell><Badge variant="outline">{log.from}</Badge></TableCell>
                      <TableCell><Badge className={getLifecycleColor(log.to as any)}>{log.to}</Badge></TableCell>
                      <TableCell className="text-xs">{log.date}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">{log.notes || "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* ===== AI PANEL ===== */}
        <PageAIAnalysisPanel
          title="تحليلات دورة الحياة الذكية"
          actions={lifecycleAIActions}
          buildContext={buildAIContext}
        />

        {/* ===== DETAIL DIALOG ===== */}
        <Dialog open={!!selectedAsset} onOpenChange={() => setSelectedAsset(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                بطاقة دورة حياة الأصل: {selectedAsset?.name}
              </DialogTitle>
            </DialogHeader>
            {selectedAsset && <AssetDetailContent asset={selectedAsset} onTransition={(target) => { setSelectedAsset(null); openTransition(selectedAsset, target) }} />}
          </DialogContent>
        </Dialog>

        {/* ===== TRANSITION DIALOG ===== */}
        <Dialog open={!!transitionAsset} onOpenChange={() => setTransitionAsset(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-primary" />
                نقل مرحلة دورة الحياة
              </DialogTitle>
            </DialogHeader>
            {transitionAsset && (
              <div className="space-y-4">
                <div className="bg-muted/30 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">الأصل:</span>
                    <span className="font-medium">{transitionAsset.id} - {transitionAsset.name}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">المرحلة الحالية:</span>
                    <Badge className={getLifecycleColor(transitionAsset.lifecycleStage)}>{transitionAsset.lifecycleStage}</Badge>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">المرحلة المستهدفة</label>
                  <Select value={transitionTarget} onValueChange={v => setTransitionTarget(v as LifecycleStageKey)}>
                    <SelectTrigger><SelectValue placeholder="اختر المرحلة" /></SelectTrigger>
                    <SelectContent>
                      {lifecycleStages.filter(s => s.key !== transitionAsset.lifecycleStage).map(s => (
                        <SelectItem key={s.key} value={s.key}>{s.key} — {s.desc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">ملاحظات التحويل</label>
                  <Textarea value={transitionNotes} onChange={e => setTransitionNotes(e.target.value)} placeholder="أدخل سبب النقل أو أي ملاحظات..." rows={3} />
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <Button variant="outline" onClick={() => setTransitionAsset(null)}>إلغاء</Button>
                  <Button onClick={handleTransition} disabled={!transitionTarget}>
                    <CheckCircle2 className="h-4 w-4 ml-1" /> تأكيد النقل
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  )
}

/* ===== ASSET DETAIL CONTENT ===== */
function AssetDetailContent({ asset, onTransition }: { asset: Asset; onTransition: (target: LifecycleStageKey) => void }) {
  const age = calcAssetAge(asset)
  const depPct = calcDepPercent(asset)
  const annualDep = asset.usefulLife > 0 ? (asset.purchaseValue - asset.salvageValue) / asset.usefulLife : 0
  const remaining = Math.max(0, asset.usefulLife - age)
  const movements: any[] = []
  const currentStageIdx = lifecycleStages.findIndex(s => s.key === asset.lifecycleStage)

  return (
    <ScrollArea className="max-h-[70vh]">
      <div className="space-y-5 p-1">
        {/* Lifecycle Progress */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {lifecycleStages.map((s, i) => {
            const isPast = i < currentStageIdx
            const isCurrent = i === currentStageIdx
            return (
              <div key={s.key} className="flex items-center">
                <div className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 transition-all ${
                  isCurrent ? "border-primary bg-primary/10 shadow-md" : isPast ? "border-success/50 bg-success/5" : "border-border/30 bg-muted/20"
                }`}>
                  {isPast && <CheckCircle2 className="h-4 w-4 text-success" />}
                  {isCurrent && <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />}
                  {!isPast && !isCurrent && <div className="w-3 h-3 rounded-full bg-muted-foreground/30" />}
                  <span className={`text-xs font-medium ${isCurrent ? "text-primary" : isPast ? "text-success" : "text-muted-foreground"}`}>{s.key}</span>
                </div>
                {i < lifecycleStages.length - 1 && <div className={`w-6 h-[2px] mx-0.5 ${isPast ? "bg-success" : "bg-border"}`} />}
              </div>
            )
          })}
        </div>

        <Tabs defaultValue="info">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="info">البيانات الأساسية</TabsTrigger>
            <TabsTrigger value="financial">البيانات المالية</TabsTrigger>
            <TabsTrigger value="history">سجل العمليات</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                ["الكود", asset.id], ["الاسم", asset.name], ["التصنيف", asset.category],
                ["الفرع", asset.branch], ["مركز التكلفة", asset.costCenter], ["الموقع", asset.location],
                ["القسم", asset.department], ["المستخدم", asset.user], ["المورد", asset.supplier],
                ["الشركة المصنعة", asset.manufacturer], ["الموديل", asset.model], ["الحالة", asset.condition],
                ["الرقم التسلسلي", asset.serialNumber], ["تاريخ الشراء", asset.purchaseDate],
              ].map(([label, val]) => (
                <div key={label} className="bg-muted/20 rounded-lg p-2.5">
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p className="text-sm font-medium mt-0.5">{val}</p>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="financial" className="space-y-4 mt-4">
            <div className="grid grid-cols-2 gap-3">
              {[
                ["تكلفة الاقتناء", formatCurrency(asset.purchaseValue)],
                ["القيمة الدفترية", formatCurrency(asset.currentValue)],
                ["مجمع الإهلاك", formatCurrency(asset.accumulatedDepreciation)],
                ["القيمة التخريدية", formatCurrency(asset.salvageValue)],
                ["الإهلاك السنوي", formatCurrency(annualDep)],
                ["طريقة الإهلاك", asset.depreciationMethod === "straight-line" ? "القسط الثابت" : asset.depreciationMethod === "declining-balance" ? "القسط المتناقص" : "وحدات الإنتاج"],
                ["العمر الإنتاجي", `${asset.usefulLife} سنة`],
                ["العمر الفعلي", `${age} سنة`],
                ["المتبقي", `${remaining} سنة`],
                ["نسبة الإهلاك", `${depPct.toFixed(1)}%`],
              ].map(([label, val]) => (
                <div key={label} className="bg-muted/20 rounded-lg p-2.5">
                  <p className="text-[10px] text-muted-foreground">{label}</p>
                  <p className="text-sm font-bold mt-0.5">{val}</p>
                </div>
              ))}
            </div>
            <div>
              <p className="text-xs font-medium mb-1.5">نسبة الإهلاك</p>
              <Progress value={depPct} className="h-3" />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>المستهلك: {formatCurrency(asset.accumulatedDepreciation)}</span>
                <span>المتبقي: {formatCurrency(asset.currentValue)}</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-3 mt-4">
            {movements.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">لا توجد حركات مسجلة</p>
            ) : (
              <div className="space-y-2">
                {movements.map(m => (
                  <div key={m.id} className="flex gap-3 items-start border rounded-lg p-3 bg-muted/10">
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      {m.type === "تسليم" && <Play className="h-4 w-4 text-primary" />}
                      {m.type === "استرجاع" && <ArrowRightLeft className="h-4 w-4 text-amber-600" />}
                      {m.type === "نقل" && <ArrowRightLeft className="h-4 w-4 text-blue-600" />}
                      {m.type === "صيانة" && <Wrench className="h-4 w-4 text-orange-600" />}
                      {m.type === "جرد" && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">{m.type}</Badge>
                        <span className="text-xs text-muted-foreground">{m.date}</span>
                        <Badge variant={m.status === "مكتمل" ? "default" : "secondary"} className="text-[10px] mr-auto">{m.status}</Badge>
                      </div>
                      {m.toEmployee && <p className="text-xs mt-1">إلى: {m.toEmployee} {m.toDepartment ? `(${m.toDepartment})` : ""}</p>}
                      {m.notes && <p className="text-[11px] text-muted-foreground mt-1">{m.notes}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Transition Actions */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border/30">
          <p className="text-xs font-medium text-muted-foreground w-full mb-1">نقل إلى مرحلة:</p>
          {lifecycleStages.filter(s => s.key !== asset.lifecycleStage).map(s => (
            <Button key={s.key} size="sm" variant="outline" onClick={() => onTransition(s.key)} className="text-xs">
              <s.icon className="h-3.5 w-3.5 ml-1" /> {s.key}
            </Button>
          ))}
        </div>
      </div>
    </ScrollArea>
  )
}
