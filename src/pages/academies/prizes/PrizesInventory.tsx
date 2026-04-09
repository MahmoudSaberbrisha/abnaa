import { useState, useMemo } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { StatCard } from "@/components/StatCard"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { PreviewSheet, PreviewField, PreviewGrid } from "@/components/ui/preview-sheet"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/sonner"
import { FormTabs, type FormTabItem } from "@/components/ui/form-tabs"
import { usePrizesInventory, useAddPrizeItem, useUpdatePrizeItem, useDeletePrizeItem, usePrizesReceipts, usePrizesDispensing } from "@/hooks/useAcademyPrizes"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"
import { supabase } from "@/integrations/supabase/client"
import {
  Package, Plus, Search, Edit, Trash2, Gift, AlertTriangle, RefreshCw, Archive,
  ArrowDownToLine, Send, Calculator, Download, Printer, Filter, Eye,
  Brain, ShieldCheck, Target, Lightbulb, BarChart3, Wand2, Loader2,
  FileText, Settings, StickyNote, Sparkles
} from "lucide-react"
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip"

const categories = ["جوائز", "هدايا", "شهادات", "ميداليات", "كؤوس", "قسائم", "أخرى"]
const statuses = ["نشط", "منخفض", "نفد", "معلق"]
const units = ["قطعة", "علبة", "صندوق", "مجموعة", "كرتون"]

const statusColor: Record<string, string> = {
  "نشط": "bg-emerald-100 text-emerald-700",
  "منخفض": "bg-amber-100 text-amber-700",
  "نفد": "bg-red-100 text-red-700",
  "معلق": "bg-gray-100 text-gray-700",
}

const emptyForm = {
  item_code: "", item_name: "", category: "جوائز", description: "", unit: "قطعة",
  total_quantity: 0, min_quantity: 0, max_quantity: 0, unit_cost: 0, supplier: "",
  storage_location: "", status: "نشط", notes: ""
}

const formTabs: FormTabItem[] = [
  { id: "basic", label: "البيانات الأساسية", icon: FileText },
  { id: "details", label: "التفاصيل والكميات", icon: Settings },
  { id: "notes", label: "الملاحظات", icon: StickyNote },
]

const aiActions: AIQuickAction[] = [
  { id: "overview", label: "تحليل شامل", icon: Brain, color: "text-primary", bgColor: "bg-primary/10", prompt: "قدم تحليلاً شاملاً لمخزون الجوائز والهدايا مع مؤشرات الأداء وحالة كل صنف وتوصيات التحسين" },
  { id: "risk", label: "تحليل المخاطر", icon: ShieldCheck, color: "text-destructive", bgColor: "bg-destructive/10", prompt: "حلل مخاطر المخزون: أصناف منخفضة، أصناف بدون حركة، فجوات التوريد، مع خطط معالجة مفصلة" },
  { id: "optimization", label: "تحسين المخزون", icon: Target, color: "text-emerald-600", bgColor: "bg-emerald-50", prompt: "قدم توصيات عملية لتحسين إدارة المخزون: حدود إعادة الطلب المثلى، تقليل الهدر، تحسين معدل الدوران" },
  { id: "forecast", label: "التنبؤ والتخطيط", icon: Lightbulb, color: "text-amber-600", bgColor: "bg-amber-50", prompt: "بناءً على الأرصدة الحالية ومعدلات الصرف، قدم تنبؤات للاحتياجات المستقبلية وخطة إعادة طلب مثلى" },
]

export default function PrizesInventory() {
  const { data: items, isLoading: l1, refetch } = usePrizesInventory()
  const { data: receipts, isLoading: l2 } = usePrizesReceipts()
  const { data: dispensing, isLoading: l3 } = usePrizesDispensing()
  const addItem = useAddPrizeItem()
  const updateItem = useUpdatePrizeItem()
  const deleteItem = useDeletePrizeItem()

  const isLoading = l1 || l2 || l3
  const [search, setSearch] = useState("")
  const [catFilter, setCatFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [viewItem, setViewItem] = useState<any>(null)
  const [activeTab, setActiveTab] = useState("basic")
  const [aiFilling, setAiFilling] = useState(false)

  // Calculate incoming/dispensed per item
  const itemMovements = useMemo(() => {
    const map: Record<string, { incoming: number; dispensed: number }> = {}
    receipts?.forEach((r: any) => {
      try {
        const rItems = typeof r.items === 'string' ? JSON.parse(r.items || '[]') : (r.items || [])
        if (Array.isArray(rItems)) rItems.forEach((it: any) => {
          const code = it.item_code || it.code || ""
          if (!code) return
          if (!map[code]) map[code] = { incoming: 0, dispensed: 0 }
          map[code].incoming += (it.quantity || it.qty || 0)
        })
      } catch {}
    })
    dispensing?.forEach((d: any) => {
      try {
        const dItems = typeof d.items === 'string' ? JSON.parse(d.items || '[]') : (d.items || [])
        if (Array.isArray(dItems)) dItems.forEach((it: any) => {
          const code = it.item_code || it.code || ""
          if (!code) return
          if (!map[code]) map[code] = { incoming: 0, dispensed: 0 }
          map[code].dispensed += (it.quantity || it.qty || 0)
        })
      } catch {}
    })
    return map
  }, [receipts, dispensing])

  const filtered = useMemo(() => {
    if (!items) return []
    return items.filter((i: any) => {
      if (search && !i.item_name?.includes(search) && !i.item_code?.includes(search) && !i.supplier?.includes(search)) return false
      if (catFilter !== "all" && i.category !== catFilter) return false
      if (statusFilter !== "all" && i.status !== statusFilter) return false
      return true
    })
  }, [items, search, catFilter, statusFilter])

  const stats = useMemo(() => {
    if (!items) return { total: 0, active: 0, low: 0, totalValue: 0, totalIncoming: 0, totalDispensed: 0, totalRemaining: 0 }
    const totalIncoming = Object.values(itemMovements).reduce((s, m) => s + m.incoming, 0)
    const totalDispensed = Object.values(itemMovements).reduce((s, m) => s + m.dispensed, 0)
    const totalStock = items.reduce((s: number, i: any) => s + (i.total_quantity || 0), 0)
    return {
      total: items.length,
      active: items.filter((i: any) => i.status === "نشط").length,
      low: items.filter((i: any) => (i.total_quantity || 0) <= (i.min_quantity || 0) && (i.min_quantity || 0) > 0).length,
      totalValue: items.reduce((s: number, i: any) => s + (i.total_quantity || 0) * (i.unit_cost || 0), 0),
      totalIncoming, totalDispensed, totalRemaining: totalStock,
    }
  }, [items, itemMovements])

  const openAdd = () => { setEditingId(null); setForm(emptyForm); setActiveTab("basic"); setDialogOpen(true) }
  const openEdit = (item: any) => {
    setEditingId(item.id)
    setForm({
      item_code: item.item_code || "", item_name: item.item_name || "", category: item.category || "جوائز",
      description: item.description || "", unit: item.unit || "قطعة", total_quantity: item.total_quantity || 0,
      min_quantity: item.min_quantity || 0, max_quantity: item.max_quantity || 0, unit_cost: item.unit_cost || 0,
      supplier: item.supplier || "", storage_location: item.storage_location || "", status: item.status || "نشط",
      notes: item.notes || "",
    })
    setActiveTab("basic")
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.item_code || !form.item_name) { toast.error("الرمز والاسم مطلوبان"); return }
    if (editingId) {
      updateItem.mutate({ id: editingId, ...form })
    } else {
      addItem.mutate(form)
    }
    setDialogOpen(false)
  }

  const handleDelete = (id: string) => {
    if (confirm("هل أنت متأكد من الحذف؟")) deleteItem.mutate(id)
  }

  const handleAIFill = async () => {
    setAiFilling(true)
    try {
      const { data, error } = await supabase.functions.invoke("prizes-ai", {
        body: { type: "fill_form", context: "أنشئ بيانات صنف جوائز أو هدايا واقعي ومناسب للأكاديمية" }
      })
      if (error) {
        if (error.message?.includes("429")) { toast.error("تم تجاوز حد الطلبات، حاول لاحقاً"); return }
        if (error.message?.includes("402")) { toast.error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي"); return }
        toast.error("حدث خطأ أثناء التوليد"); return
      }
      if (data?.fields) {
        setForm(f => ({
          ...f,
          item_code: data.fields.item_code || f.item_code,
          item_name: data.fields.item_name || f.item_name,
          category: data.fields.category || f.category,
          description: data.fields.description || f.description,
          unit: data.fields.unit || f.unit,
          total_quantity: data.fields.total_quantity ?? f.total_quantity,
          min_quantity: data.fields.min_quantity ?? f.min_quantity,
          max_quantity: data.fields.max_quantity ?? f.max_quantity,
          unit_cost: data.fields.unit_cost ?? f.unit_cost,
          supplier: data.fields.supplier || f.supplier,
          storage_location: data.fields.storage_location || f.storage_location,
          notes: data.fields.notes || f.notes,
        }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      }
    } catch {
      toast.error("فشل الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiFilling(false)
    }
  }

  const clearFilters = () => { setSearch(""); setCatFilter("all"); setStatusFilter("all") }
  const hasFilters = search || catFilter !== "all" || statusFilter !== "all"

  // Export CSV
  const handleExport = () => {
    const headers = ["الرمز", "الصنف", "الفئة", "الوحدة", "الوارد", "المصروف", "المتبقي", "الحد الأدنى", "الحد الأقصى", "سعر الوحدة", "القيمة", "المورد", "موقع التخزين", "الحالة"]
    const rows = filtered.map((i: any) => {
      const mov = itemMovements[i.item_code] || { incoming: 0, dispensed: 0 }
      return [i.item_code, i.item_name, i.category, i.unit, mov.incoming, mov.dispensed, i.total_quantity, i.min_quantity, i.max_quantity, i.unit_cost, (i.total_quantity || 0) * (i.unit_cost || 0), i.supplier, i.storage_location, i.status]
    })
    const csv = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a"); a.href = url; a.download = `مخزون_الجوائز_${new Date().toISOString().split("T")[0]}.csv`; a.click()
    URL.revokeObjectURL(url)
    toast.success("تم تصدير البيانات بنجاح")
  }

  // Print
  const handlePrint = () => {
    const printContent = `
      <html dir="rtl"><head><meta charset="utf-8"><title>مخزون الجوائز والهدايا</title>
      <style>body{font-family:Arial,sans-serif;padding:30px;direction:rtl}h1{color:#16a34a;border-bottom:3px solid #16a34a;padding-bottom:10px}table{width:100%;border-collapse:collapse;margin:15px 0}th,td{border:1px solid #ddd;padding:8px;text-align:right;font-size:12px}th{background:#f5f5f5;font-weight:bold}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:15px;margin:15px 0}.stat-box{border:1px solid #ddd;border-radius:8px;padding:15px;text-align:center}.stat-box h3{margin:0;font-size:22px;color:#16a34a}.stat-box p{margin:5px 0 0;color:#666;font-size:12px}.formula{background:#f0fdf4;border:2px solid #16a34a;border-radius:8px;padding:12px;text-align:center;font-weight:bold;margin:15px 0}@media print{body{padding:15px}}</style></head><body>
      <h1>📦 مخزون الجوائز والهدايا</h1>
      <p>التاريخ: ${new Date().toLocaleDateString("ar-SA")}</p>
      <div class="formula">المعادلة: الرصيد الحالي = الوارد − المصروف</div>
      <div class="stats">
        <div class="stat-box"><h3>${stats.total}</h3><p>إجمالي الأصناف</p></div>
        <div class="stat-box"><h3>${stats.totalIncoming}</h3><p>الكمية الواردة</p></div>
        <div class="stat-box"><h3>${stats.totalDispensed}</h3><p>الكمية المصروفة</p></div>
        <div class="stat-box"><h3>${stats.totalRemaining}</h3><p>المتبقي</p></div>
        <div class="stat-box"><h3>${stats.low}</h3><p>أصناف منخفضة</p></div>
        <div class="stat-box"><h3>${stats.totalValue.toLocaleString()} ر.س</h3><p>القيمة الإجمالية</p></div>
      </div>
      <table><tr><th>الرمز</th><th>الصنف</th><th>الفئة</th><th>الوارد</th><th>المصروف</th><th>المتبقي</th><th>الحد الأدنى</th><th>سعر الوحدة</th><th>الحالة</th></tr>
      ${filtered.map((i: any) => {
        const mov = itemMovements[i.item_code] || { incoming: 0, dispensed: 0 }
        return `<tr><td>${i.item_code}</td><td>${i.item_name}</td><td>${i.category}</td><td style="color:green">${mov.incoming || "—"}</td><td style="color:red">${mov.dispensed || "—"}</td><td style="font-weight:bold;color:#2563eb">${i.total_quantity}</td><td>${i.min_quantity}</td><td>${(i.unit_cost || 0).toLocaleString()} ر.س</td><td>${i.status}</td></tr>`
      }).join("")}</table>
      <p style="margin-top:40px;text-align:center;color:#999;font-size:11px">تم إنشاء هذا التقرير آلياً بواسطة نظام إدارة الجوائز والهدايا</p>
      </body></html>`
    const win = window.open("", "_blank")
    if (win) { win.document.write(printContent); win.document.close(); win.print() }
  }

  // AI context
  const buildAIContext = (_actionId: string) => {
    const ctx = [
      `إجمالي الأصناف: ${stats.total}`, `أصناف نشطة: ${stats.active}`, `أصناف منخفضة: ${stats.low}`,
      `الوارد: ${stats.totalIncoming}`, `المصروف: ${stats.totalDispensed}`, `الرصيد: ${stats.totalRemaining}`,
      `القيمة الإجمالية: ${stats.totalValue.toLocaleString()} ر.س`,
    ]
    if (filtered.length > 0) {
      ctx.push("\nتفاصيل الأصناف:")
      filtered.slice(0, 15).forEach((i: any) => {
        const mov = itemMovements[i.item_code] || { incoming: 0, dispensed: 0 }
        ctx.push(`- ${i.item_name} (${i.item_code}): كمية ${i.total_quantity}, أدنى ${i.min_quantity}, أقصى ${i.max_quantity}, فئة: ${i.category}, سعر: ${i.unit_cost} ر.س, مورد: ${i.supplier || "—"}, وارد: ${mov.incoming}, مصروف: ${mov.dispensed}, حالة: ${i.status}`)
      })
    }
    const lowItems = (items || []).filter((i: any) => (i.total_quantity || 0) <= (i.min_quantity || 0) && (i.min_quantity || 0) > 0)
    if (lowItems.length > 0) {
      ctx.push("\nأصناف تحت الحد الأدنى:")
      lowItems.forEach((i: any) => ctx.push(`- ${i.item_name}: كمية ${i.total_quantity} / أدنى ${i.min_quantity}`))
    }
    return ctx.join("\n")
  }

  if (isLoading) {
    return (
      <Layout title="مخزون الجوائز والهدايا" subtitle="المسار 2: إدارة المخزون - الرصيد الحالي = الوارد - المصروف">
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="مخزون الجوائز والهدايا" subtitle="المسار 2: إدارة المخزون - معرفة الحالة الفعلية لكل صنف">
      <div className="space-y-6">

        {/* Formula Banner */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="py-3 px-5">
            <div className="flex items-center gap-3 justify-center flex-wrap">
              <Calculator className="h-5 w-5 text-primary" />
              <span className="text-sm font-bold text-foreground">المعادلة الأساسية:</span>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <span className="text-primary">الرصيد الحالي</span>
                <span className="text-muted-foreground">=</span>
                <span className="text-emerald-600">الوارد</span>
                <span className="text-muted-foreground">−</span>
                <span className="text-destructive">المصروف</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="إجمالي الأصناف" value={stats.total} icon={Package} variant="blue" />
          <StatCard title="أصناف نشطة" value={stats.active} icon={Gift} variant="green" />
          <StatCard title="الكمية الواردة" value={stats.totalIncoming} icon={ArrowDownToLine} variant="success" />
          <StatCard title="الكمية المصروفة" value={stats.totalDispensed} icon={Send} variant="yellow" />
          <StatCard title="المتبقي (الرصيد)" value={stats.totalRemaining} icon={Archive} variant="info" />
          <StatCard title="أصناف منخفضة" value={stats.low} icon={AlertTriangle} variant="warning" />
        </div>

        {/* Toolbar */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-3 items-end justify-between">
              <div className="flex gap-3 items-end flex-wrap">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرمز أو المورد..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 w-52 h-9" />
                </div>
                <Select value={catFilter} onValueChange={setCatFilter}>
                  <SelectTrigger className="w-32 h-9"><SelectValue placeholder="الفئة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الفئات</SelectItem>
                    {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-28 h-9"><SelectValue placeholder="الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الحالات</SelectItem>
                    {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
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
                <Button variant="outline" size="sm" onClick={handleExport} className="h-9"><Download className="h-3.5 w-3.5 me-1" />تصدير</Button>
                <Button variant="outline" size="sm" onClick={() => refetch()} className="h-9"><RefreshCw className="h-3.5 w-3.5 me-1" />تحديث</Button>
                <Button size="sm" onClick={openAdd} className="h-9"><Plus className="h-3.5 w-3.5 me-1" />إضافة صنف</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm flex items-center gap-2"><Archive className="h-4 w-4 text-primary" />نموذج المخزون ({filtered.length})</CardTitle>
              <Badge variant="outline" className="text-xs">الرصيد الحالي = الوارد − المصروف</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="p-3 text-right font-medium">الرمز</th>
                    <th className="p-3 text-right font-medium">الصنف</th>
                    <th className="p-3 text-right font-medium">الفئة</th>
                    <th className="p-3 text-center font-medium text-emerald-600">الوارد</th>
                    <th className="p-3 text-center font-medium text-destructive">المصروف</th>
                    <th className="p-3 text-center font-medium text-primary">المتبقي</th>
                    <th className="p-3 text-center font-medium">الحد الأدنى</th>
                    <th className="p-3 text-right font-medium">سعر الوحدة</th>
                    <th className="p-3 text-right font-medium">القيمة</th>
                    <th className="p-3 text-center font-medium">الحالة</th>
                    <th className="p-3 text-center font-medium">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={11} className="p-8 text-center text-muted-foreground">لا توجد أصناف</td></tr>
                  ) : filtered.map((item: any) => {
                    const mov = itemMovements[item.item_code] || { incoming: 0, dispensed: 0 }
                    const remaining = item.total_quantity || 0
                    const value = remaining * (item.unit_cost || 0)
                    const isLow = remaining <= (item.min_quantity || 0) && (item.min_quantity || 0) > 0
                    return (
                      <tr key={item.id} className={`border-b hover:bg-muted/20 transition-colors ${isLow ? "bg-destructive/5" : ""}`}>
                        <td className="p-3 font-mono text-xs">{item.item_code}</td>
                        <td className="p-3 font-medium">{item.item_name}</td>
                        <td className="p-3">{item.category}</td>
                        <td className="p-3 text-center font-semibold text-emerald-600">{mov.incoming || "—"}</td>
                        <td className="p-3 text-center font-semibold text-destructive">{mov.dispensed || "—"}</td>
                        <td className="p-3 text-center font-bold text-primary">{remaining}</td>
                        <td className="p-3 text-center">{item.min_quantity}</td>
                        <td className="p-3">{(item.unit_cost || 0).toLocaleString()} ر.س</td>
                        <td className="p-3 font-medium">{value.toLocaleString()} ر.س</td>
                        <td className="p-3 text-center">
                          <Badge className={`${statusColor[item.status] || "bg-gray-100 text-gray-700"} border-0 text-[10px]`}>{item.status}</Badge>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex gap-1 justify-center">
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setViewItem(item)} title="معاينة"><Eye className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(item)} title="تعديل"><Edit className="h-3.5 w-3.5" /></Button>
                            <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive" onClick={() => handleDelete(item.id)} title="حذف"><Trash2 className="h-3.5 w-3.5" /></Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Value Summary */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="py-3 px-5">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-primary" />
                <span className="text-sm font-bold text-foreground">ملخص القيمة</span>
              </div>
              <div className="flex gap-6 text-sm">
                <span>إجمالي القيمة: <strong className="text-primary">{stats.totalValue.toLocaleString()} ر.س</strong></span>
                <span>عدد الأصناف: <strong>{filtered.length}</strong></span>
                <span>متوسط سعر الوحدة: <strong>{filtered.length > 0 ? Math.round(stats.totalValue / Math.max(stats.totalRemaining, 1)).toLocaleString() : 0} ر.س</strong></span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Separator />

        {/* AI Analysis Panel */}
        <PageAIAnalysisPanel title="التحليل الذكي - مخزون الجوائز والهدايا" actions={aiActions} buildContext={buildAIContext} aiType="analyze" />

        {/* ═══════════ Add/Edit Dialog with FormTabs ═══════════ */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0">
            {/* Header with AI button */}
            <div className="px-6 pt-6 pb-4 border-b bg-gradient-to-l from-primary/10 via-primary/5 to-transparent" dir="rtl">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Package className="h-4 w-4 text-primary" />
                  </div>
                  {editingId ? "تعديل صنف" : "إضافة صنف جديد"}
                </DialogTitle>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleAIFill}
                        disabled={aiFilling}
                        className="h-8 gap-1.5 rounded-lg text-xs font-bold"
                        style={{ background: 'linear-gradient(135deg, hsl(82 53% 49%), hsl(82 45% 38%))', color: 'white', border: '1px solid hsl(82 60% 65% / 0.3)' }}
                      >
                        {aiFilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                        ملء ذكي
                        <Badge variant="outline" className="text-[9px] bg-white/20 text-white border-white/30 px-1 py-0">AI</Badge>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <p className="text-xs">سيقوم الذكاء الاصطناعي بتوليد بيانات نموذجية احترافية</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            </div>

            {/* Tabs */}
            <div className="px-6 pt-4" dir="rtl">
              <FormTabs tabs={formTabs} activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            {/* Content */}
            <ScrollArea className="flex-1 px-6 py-4" dir="rtl">
              {activeTab === "basic" && (
                <div className="space-y-4">
                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</span>
                      <h3 className="text-sm font-bold text-foreground">معلومات التعريف</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">رمز الصنف *</Label>
                        <Input value={form.item_code} onChange={e => setForm(f => ({ ...f, item_code: e.target.value }))} placeholder="مثال: PRZ-001" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">اسم الصنف *</Label>
                        <Input value={form.item_name} onChange={e => setForm(f => ({ ...f, item_name: e.target.value }))} placeholder="اسم الصنف" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الفئة</Label>
                        <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الوحدة</Label>
                        <Select value={form.unit} onValueChange={v => setForm(f => ({ ...f, unit: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{units.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الحالة</Label>
                        <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الوصف</Label>
                        <Input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="وصف مختصر" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "details" && (
                <div className="space-y-4">
                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</span>
                      <h3 className="text-sm font-bold text-foreground">الكميات والأسعار</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الكمية الحالية</Label>
                        <Input type="number" value={form.total_quantity} onChange={e => setForm(f => ({ ...f, total_quantity: +e.target.value }))} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">سعر الوحدة (ر.س)</Label>
                        <Input type="number" value={form.unit_cost} onChange={e => setForm(f => ({ ...f, unit_cost: +e.target.value }))} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الحد الأدنى</Label>
                        <Input type="number" value={form.min_quantity} onChange={e => setForm(f => ({ ...f, min_quantity: +e.target.value }))} />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">الحد الأقصى</Label>
                        <Input type="number" value={form.max_quantity} onChange={e => setForm(f => ({ ...f, max_quantity: +e.target.value }))} />
                      </div>
                    </div>
                  </div>

                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">3</span>
                      <h3 className="text-sm font-bold text-foreground">المورد والتخزين</h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">المورد</Label>
                        <Input value={form.supplier} onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} placeholder="اسم المورد" />
                      </div>
                      <div className="grid gap-1.5">
                        <Label className="text-sm font-semibold text-foreground">موقع التخزين</Label>
                        <Input value={form.storage_location} onChange={e => setForm(f => ({ ...f, storage_location: e.target.value }))} placeholder="المستودع / الرف" />
                      </div>
                    </div>
                  </div>

                  {/* Value preview */}
                  <div className="border border-primary/30 bg-primary/5 rounded-xl p-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-muted-foreground">القيمة الإجمالية المقدرة:</span>
                      <span className="font-bold text-primary text-lg">{(form.total_quantity * form.unit_cost).toLocaleString()} ر.س</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "notes" && (
                <div className="space-y-4">
                  <div className="border border-border/60 rounded-xl p-4 space-y-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">4</span>
                      <h3 className="text-sm font-bold text-foreground">ملاحظات إضافية</h3>
                    </div>
                    <Textarea
                      value={form.notes}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="أضف أي ملاحظات أو تعليمات خاصة بالصنف..."
                      rows={6}
                      className="resize-none"
                    />
                  </div>
                </div>
              )}
            </ScrollArea>

            {/* Footer */}
            <div className="px-6 py-4 border-t bg-muted/20 flex items-center justify-between" dir="rtl">
              <div className="text-xs text-muted-foreground">
                {form.item_code && form.item_name ? (
                  <span className="text-primary font-medium">✓ جاهز للحفظ</span>
                ) : (
                  <span>الرمز والاسم مطلوبان *</span>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>إلغاء</Button>
                <Button onClick={handleSave} disabled={addItem.isPending || updateItem.isPending || !form.item_code || !form.item_name}>
                  {(addItem.isPending || updateItem.isPending) && <Loader2 className="h-3.5 w-3.5 me-1 animate-spin" />}
                  {editingId ? "تحديث" : "حفظ"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* View Sheet */}
        <PreviewSheet
          open={!!viewItem}
          onOpenChange={(o) => { if (!o) setViewItem(null) }}
          title="تفاصيل الصنف"
          onEdit={() => { if (viewItem) { openEdit(viewItem); setViewItem(null) } }}
        >
          {viewItem && (
            <>
              <PreviewGrid>
                <PreviewField label="الرمز" value={<span className="font-mono">{viewItem.item_code}</span>} />
                <PreviewField label="الاسم" value={viewItem.item_name} />
                <PreviewField label="الفئة" value={viewItem.category} />
                <PreviewField label="الوحدة" value={viewItem.unit} />
                <PreviewField label="الكمية الحالية" value={<span className="text-primary text-lg">{viewItem.total_quantity}</span>} />
                <PreviewField label="سعر الوحدة" value={`${(viewItem.unit_cost || 0).toLocaleString()} ر.س`} />
                <PreviewField label="الحد الأدنى" value={viewItem.min_quantity} />
                <PreviewField label="الحد الأقصى" value={viewItem.max_quantity} />
                <PreviewField label="المورد" value={viewItem.supplier} />
                <PreviewField label="موقع التخزين" value={viewItem.storage_location} />
                <PreviewField label="الحالة" value={<Badge className={`${statusColor[viewItem.status] || ""} border-0`}>{viewItem.status}</Badge>} />
                <PreviewField label="القيمة" value={`${((viewItem.total_quantity || 0) * (viewItem.unit_cost || 0)).toLocaleString()} ر.س`} />
              </PreviewGrid>
              {viewItem.notes && <PreviewField label="ملاحظات" value={viewItem.notes} />}
              {viewItem.description && <PreviewField label="الوصف" value={viewItem.description} />}
            </>
          )}
        </PreviewSheet>
      </div>
    </Layout>
  )
}
