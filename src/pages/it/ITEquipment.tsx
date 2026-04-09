import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo, useCallback } from "react"
import { Layout } from "@/components/Layout"
import { StatCard } from "@/components/StatCard"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ScrollArea } from "@/components/ui/scroll-area"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import {
  Monitor, Plus, Search, Filter, Laptop, Printer, Server, Smartphone,
  Wifi, HardDrive, CheckCircle2, AlertTriangle, Wrench, Package,
  Eye, Pencil, Trash2, Brain, Download, Printer as PrinterIcon,
  RefreshCw, X, Loader2, MapPin, Calendar, DollarSign, Shield, Cpu,
  BarChart3, Wand2, Sparkles, Upload, Paperclip, File, Image as ImageIcon
} from "lucide-react"
import { useITEquipment, useCreateITEquipment, useUpdateITEquipment, useDeleteITEquipment, type ITEquipmentItem } from "@/hooks/useITEquipmentData"
import { supabase } from "@/integrations/supabase/client"
import { AIResultSheet } from "@/components/events/AIResultSheet"
import { ITEquipmentDetailSheet } from "@/components/it/ITEquipmentDetailSheet"

const categories = ["حاسب مكتبي", "حاسب محمول", "طابعة", "خادم", "شبكات", "هاتف IP", "شاشة", "ماسح ضوئي", "أخرى"]
const statuses = ["نشط", "في الصيانة", "معطل", "مخزن", "مستبعد"]
const conditions = ["ممتاز", "جيد جداً", "جيد", "مقبول", "سيئ"]
const departments = ["تقنية المعلومات", "المالية", "الموارد البشرية", "الإدارة العامة", "التشغيل", "التسويق", "الأكاديمية", "المشتريات"]

const statusColors: Record<string, string> = {
  "نشط": "bg-success/15 text-success",
  "في الصيانة": "bg-warning/15 text-warning",
  "معطل": "bg-destructive/15 text-destructive",
  "مخزن": "bg-info/15 text-info",
  "مستبعد": "bg-muted text-muted-foreground",
}

const conditionColors: Record<string, string> = {
  "ممتاز": "text-success", "جيد جداً": "text-success", "جيد": "text-info",
  "مقبول": "text-warning", "سيئ": "text-destructive",
}

const typeIcons: Record<string, React.ElementType> = {
  "حاسب مكتبي": Monitor, "حاسب محمول": Laptop, "طابعة": Printer,
  "خادم": Server, "شبكات": Wifi, "هاتف IP": Smartphone,
  "شاشة": Monitor, "ماسح ضوئي": Printer, "أخرى": HardDrive,
}

const emptyForm = {
  equipment_number: "", name: "", name_en: "", category: "حاسب مكتبي",
  brand: "", model: "", serial_number: "", barcode: "", status: "نشط",
  condition: "جيد", location: "", building: "", floor: "", room: "",
  department: "", assignee: "", purchase_date: "", purchase_cost: "",
  supplier: "", warranty_start: "", warranty_end: "", ip_address: "",
  mac_address: "", os: "", notes: "",
}

const osSuggestions: Record<string, string[]> = {
  "حاسب مكتبي": ["Windows 11 Pro", "Windows 10 Pro", "Ubuntu 22.04", "macOS Ventura"],
  "حاسب محمول": ["Windows 11 Pro", "Windows 10 Pro", "macOS Sonoma", "Chrome OS"],
  "خادم": ["Windows Server 2022", "Ubuntu Server 22.04", "Red Hat Enterprise Linux 9", "VMware ESXi"],
  "طابعة": ["مدمج"], "شبكات": ["Cisco IOS", "FortiOS", "مدمج"],
  "هاتف IP": ["مدمج"], "شاشة": ["لا يوجد"], "ماسح ضوئي": ["مدمج"], "أخرى": ["أخرى"],
}

export default function ITEquipment() {
  const { data: equipment = [], isLoading } = useITEquipment()
  const createMutation = useCreateITEquipment()
  const updateMutation = useUpdateITEquipment()
  const deleteMutation = useDeleteITEquipment()

  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [filterCategory, setFilterCategory] = useState("all")
  const [filterDepartment, setFilterDepartment] = useState("all")
  const [showFilters, setShowFilters] = useState(false)

  const [showForm, setShowForm] = useState(false)
  const [editItem, setEditItem] = useState<ITEquipmentItem | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [formTab, setFormTab] = useState("basic")
  const [formAttachments, setFormAttachments] = useState<{ file: File; label: string }[]>([])
  const [attachmentLabels, setAttachmentLabels] = useState([
    "صورة الجهاز", "ملصق الأصل", "فاتورة الشراء", "شهادة الضمان",
    "محضر استلام", "تقرير فحص", "صورة الرقم التسلسلي", "عقد الصيانة", "أخرى"
  ])
  const [newLabelInput, setNewLabelInput] = useState("")
  const [showNewLabel, setShowNewLabel] = useState(false)

  const [detailItem, setDetailItem] = useState<ITEquipmentItem | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // AI
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState("")
  const [showAiSheet, setShowAiSheet] = useState(false)
  const [aiFillLoading, setAiFillLoading] = useState(false)

  // Filtered
  const filtered = useMemo(() => {
    return equipment.filter(e => {
      const matchSearch = !search ||
        e.name.includes(search) || e.equipmentNumber.includes(search) ||
        (e.serialNumber || "").includes(search) || (e.brand || "").includes(search) ||
        (e.assignee || "").includes(search)
      const matchTab = activeTab === "all" ||
        (activeTab === "active" && e.status === "نشط") ||
        (activeTab === "maintenance" && e.status === "في الصيانة") ||
        (activeTab === "broken" && e.status === "معطل") ||
        (activeTab === "stored" && e.status === "مخزن")
      const matchCat = filterCategory === "all" || e.category === filterCategory
      const matchDept = filterDepartment === "all" || e.department === filterDepartment
      return matchSearch && matchTab && matchCat && matchDept
    })
  }, [equipment, search, activeTab, filterCategory, filterDepartment])

  // Stats
  const stats = useMemo(() => {
    const total = equipment.length
    const active = equipment.filter(e => e.status === "نشط").length
    const maintenance = equipment.filter(e => e.status === "في الصيانة").length
    const broken = equipment.filter(e => e.status === "معطل").length
    const totalCost = equipment.reduce((s, e) => s + (e.purchaseCost || 0), 0)
    const warrantyExpiring = equipment.filter(e => {
      if (!e.warrantyEnd) return false
      const diff = (new Date(e.warrantyEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      return diff > 0 && diff < 90
    }).length
    return { total, active, maintenance, broken, totalCost, warrantyExpiring }
  }, [equipment])

  // Category breakdown
  const catBreakdown = useMemo(() => {
    const counts: Record<string, number> = {}
    equipment.forEach(e => { counts[e.category] = (counts[e.category] || 0) + 1 })
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [equipment])

  // Generate number
  const generateNumber = () => {
    const year = new Date().getFullYear()
    const count = equipment.length + 1
    return `EQ-${year}-${String(count).padStart(3, "0")}`
  }

  // Open form
  const openNewForm = () => {
    setEditItem(null)
    setForm({ ...emptyForm, equipment_number: generateNumber() })
    setFormTab("basic")
    setFormAttachments([])
    setShowForm(true)
  }

  const openEditForm = (item: ITEquipmentItem) => {
    setEditItem(item)
    setForm({
      equipment_number: item.equipmentNumber,
      name: item.name,
      name_en: item.nameEn || "",
      category: item.category,
      brand: item.brand || "",
      model: item.model || "",
      serial_number: item.serialNumber || "",
      barcode: item.barcode || "",
      status: item.status,
      condition: item.condition || "جيد",
      location: item.location || "",
      building: item.building || "",
      floor: item.floor || "",
      room: item.room || "",
      department: item.department || "",
      assignee: item.assignee || "",
      purchase_date: item.purchaseDate || "",
      purchase_cost: item.purchaseCost?.toString() || "",
      supplier: item.supplier || "",
      warranty_start: item.warrantyStart || "",
      warranty_end: item.warrantyEnd || "",
      ip_address: item.ipAddress || "",
      mac_address: item.macAddress || "",
      os: item.os || "",
      notes: item.notes || "",
    })
    setFormTab("basic")
    setShowForm(true)
  }

  // Save
  const handleSave = async () => {
    if (!form.name.trim()) return toast.error("يرجى إدخال اسم الجهاز")
    const payload: Record<string, unknown> = {
      equipment_number: form.equipment_number || generateNumber(),
      name: form.name,
      name_en: form.name_en || null,
      category: form.category,
      brand: form.brand || null,
      model: form.model || null,
      serial_number: form.serial_number || null,
      barcode: form.barcode || null,
      status: form.status,
      condition: form.condition || null,
      location: form.location || null,
      building: form.building || null,
      floor: form.floor || null,
      room: form.room || null,
      department: form.department || null,
      assignee: form.assignee || null,
      purchase_date: form.purchase_date || null,
      purchase_cost: form.purchase_cost ? parseFloat(form.purchase_cost) : null,
      supplier: form.supplier || null,
      warranty_start: form.warranty_start || null,
      warranty_end: form.warranty_end || null,
      ip_address: form.ip_address || null,
      mac_address: form.mac_address || null,
      os: form.os || null,
      notes: form.notes || null,
      updated_at: new Date().toISOString(),
    }
    let equipmentId: string | null = null
    if (editItem) {
      await updateMutation.mutateAsync({ id: editItem.id, ...payload })
      equipmentId = editItem.id
    } else {
      const result = await createMutation.mutateAsync(payload)
      equipmentId = (result as any)?.id || null
    }

    // Upload attachments
    if (equipmentId && formAttachments.length > 0) {
      for (const att of formAttachments) {
        const path = `equipment/${equipmentId}/${Date.now()}_${att.label}_${att.file.name}`
        await supabase.storage.from("it-ticket-attachments").upload(path, att.file)
      }
      setFormAttachments([])
    }

    setShowForm(false)
  }

  // Delete
  const handleDelete = async (id: string) => {
    await deleteMutation.mutateAsync(id)
    setDeleteId(null)
  }

  // AI Smart Fill
  const handleAIFill = async () => {
    setAiFillLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: { type: "fill_equipment_form", context: { category: form.category } }
      })
      if (error) {
        if (error.message?.includes("429")) toast.error("تم تجاوز حد الطلبات، حاول لاحقاً")
        else if (error.message?.includes("402")) toast.error("يرجى إضافة رصيد لاستخدام الذكاء الاصطناعي")
        else toast.error("حدث خطأ أثناء التوليد")
        return
      }
      if (data?.fields) {
        const f = data.fields
        setForm(prev => ({
          ...prev,
          name: f.name || prev.name,
          name_en: f.name_en || prev.name_en,
          brand: f.brand || prev.brand,
          model: f.model || prev.model,
          serial_number: f.serial_number || prev.serial_number,
          condition: f.condition || prev.condition,
          department: f.department || prev.department,
          assignee: f.assignee || prev.assignee,
          building: f.building || prev.building,
          floor: f.floor || prev.floor,
          room: f.room || prev.room,
          location: f.location || prev.location,
          purchase_cost: f.purchase_cost || prev.purchase_cost,
          supplier: f.supplier || prev.supplier,
          ip_address: f.ip_address || prev.ip_address,
          mac_address: f.mac_address || prev.mac_address,
          os: f.os || prev.os,
          notes: f.notes || prev.notes,
        }))
        toast.success("تم ملء النموذج بمساعدة الذكاء الاصطناعي")
      }
    } catch {
      toast.error("فشل الاتصال بالذكاء الاصطناعي")
    } finally {
      setAiFillLoading(false)
    }
  }

  const handleAI = async (type: string) => {
    setAiLoading(true)
    setShowAiSheet(true)
    setAiResult("")
    try {
      const summary = equipment.map(e =>
        `${e.equipmentNumber}: ${e.name} | النوع: ${e.category} | الحالة: ${e.status} | الحالة الفنية: ${e.condition} | الموقع: ${e.location || '-'} | المستخدم: ${e.assignee || '-'} | التكلفة: ${e.purchaseCost || 0} ر.س | الضمان: ${e.warrantyEnd || '-'}`
      ).join("\n")

      const kpis = `إجمالي الأجهزة: ${stats.total} | نشطة: ${stats.active} | في الصيانة: ${stats.maintenance} | معطلة: ${stats.broken} | إجمالي التكاليف: ${stats.totalCost} ر.س | ضمان ينتهي قريباً: ${stats.warrantyExpiring}`

      const prompts: Record<string, string> = {
        summary: `أنشئ ملخصاً تنفيذياً شاملاً لحالة الأجهزة التقنية يتضمن: 1) نظرة عامة 2) توزيع الأجهزة 3) نقاط القوة 4) نقاط الضعف 5) التوصيات. استخدم الجداول.\n\nمؤشرات: ${kpis}`,
        lifecycle: `حلل دورة حياة الأجهزة: 1) الأجهزة التي تحتاج استبدال 2) جدول الصيانة الوقائية 3) تحليل تكاليف الصيانة vs الاستبدال 4) خطة التحديث المقترحة.\n\nمؤشرات: ${kpis}`,
        optimization: `قدم خطة تحسين تتضمن: 1) إعادة توزيع الأجهزة 2) تحسين الاستخدام 3) خفض التكاليف 4) أفضل الممارسات.\n\nمؤشرات: ${kpis}`,
        risk: `حلل المخاطر: 1) أجهزة بدون ضمان 2) أجهزة قديمة 3) نقاط الفشل المحتملة 4) خطة الطوارئ.\n\nمؤشرات: ${kpis}`,
      }

      const { data, error } = await supabase.functions.invoke("it-support-ai", {
        body: { prompt: prompts[type] || prompts.summary, context: summary, type: "analyze" }
      })
      if (error) throw error
      setAiResult(data?.result || "لم يتم الحصول على نتائج")
    } catch {
      toast.error("فشل في إنشاء التحليل")
      setAiResult("")
      setShowAiSheet(false)
    } finally {
      setAiLoading(false)
    }
  }

  // Export CSV
  const handleExportCSV = () => {
    if (filtered.length === 0) return toast.error("لا توجد بيانات")
    const headers = ["رقم الجهاز", "الاسم", "النوع", "العلامة", "الموديل", "الرقم التسلسلي", "الحالة", "الموقع", "المستخدم", "القسم", "التكلفة", "الضمان"]
    const rows = filtered.map(e => [
      e.equipmentNumber, `"${e.name}"`, e.category, e.brand || "", e.model || "",
      e.serialNumber || "", e.status, e.location || "", e.assignee || "",
      e.department || "", e.purchaseCost || "", e.warrantyEnd || ""
    ])
    const csv = "\uFEFF" + [headers, ...rows].map(r => r.join(",")).join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url; a.download = `سجل_الأجهزة_${new Date().toISOString().slice(0, 10)}.csv`
    a.click(); URL.revokeObjectURL(url)
    toast.success("تم التصدير")
  }

  // Print
  const handlePrint = () => {
    const win = window.open("", "_blank")
    if (!win) return
    win.document.write(`<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>سجل الأجهزة التقنية</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;font-size:12px;color:#333}
    h1{font-size:18px;color:#2d5016;border-bottom:3px solid #82a532;padding-bottom:8px}
    .stats{display:flex;gap:16px;margin:16px 0;flex-wrap:wrap}.stat{padding:10px 18px;background:#f0f4e8;border-radius:8px;text-align:center;min-width:80px}
    .stat-val{font-size:20px;font-weight:bold;color:#2d5016}.stat-lbl{font-size:10px;color:#666;margin-top:2px}
    table{width:100%;border-collapse:collapse;margin-top:12px;font-size:11px}
    th{background:#f0f4e8;border:1px solid #d4ddc4;padding:6px 10px;text-align:right;color:#2d5016}
    td{border:1px solid #e0e0e0;padding:6px 10px;text-align:right}
    @media print{body{padding:15px}}</style></head><body>
    <h1>📋 سجل الأجهزة التقنية</h1>
    <p>تاريخ التقرير: ${new Date().toLocaleDateString("ar-SA")}</p>
    <div class="stats">
      <div class="stat"><div class="stat-val">${stats.total}</div><div class="stat-lbl">إجمالي</div></div>
      <div class="stat"><div class="stat-val">${stats.active}</div><div class="stat-lbl">نشطة</div></div>
      <div class="stat"><div class="stat-val">${stats.maintenance}</div><div class="stat-lbl">صيانة</div></div>
      <div class="stat"><div class="stat-val">${stats.broken}</div><div class="stat-lbl">معطلة</div></div>
    </div>
    <table><thead><tr><th>الرقم</th><th>الجهاز</th><th>النوع</th><th>الرقم التسلسلي</th><th>الحالة</th><th>الموقع</th><th>المستخدم</th><th>الضمان</th></tr></thead>
    <tbody>${filtered.map(e => `<tr><td>${e.equipmentNumber}</td><td>${e.name}</td><td>${e.category}</td><td>${e.serialNumber || '-'}</td><td>${e.status}</td><td>${e.location || '-'}</td><td>${e.assignee || '-'}</td><td>${e.warrantyEnd || '-'}</td></tr>`).join("")}</tbody></table>
    </body></html>`)
    win.document.close()
    setTimeout(() => win.print(), 500)
  }

  const hasFilters = filterCategory !== "all" || filterDepartment !== "all"

  if (isLoading) {
    return (
      <Layout title="التجهيزات التقنية">
        <div className="p-6 space-y-4" dir="rtl">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-28" />)}</div>
          <Skeleton className="h-96" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="سجل الأجهزة">
      <div className="p-6 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-info/10"><HardDrive className="h-6 w-6 text-info" /></div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">سجل الأجهزة</h1>
              <p className="text-sm text-muted-foreground">إدارة الأجهزة والمعدات التقنية</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="sm" className="gap-2" onClick={handleExportCSV}>
              <Download className="h-4 w-4" /> تصدير
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={handlePrint}>
              <PrinterIcon className="h-4 w-4" /> طباعة
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAI("summary")}>
              <Brain className="h-4 w-4 text-warning" /> ملخص تنفيذي
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAI("lifecycle")}>
              <RefreshCw className="h-4 w-4 text-info" /> دورة الحياة
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => handleAI("risk")}>
              <Shield className="h-4 w-4 text-destructive" /> تحليل المخاطر
            </Button>
            <Button className="gap-2" onClick={openNewForm}>
              <Plus className="h-4 w-4" /> إضافة جهاز
            </Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard title="إجمالي الأجهزة" value={stats.total} icon={Monitor} variant="blue" />
          <StatCard title="أجهزة نشطة" value={stats.active} icon={CheckCircle2} variant="green" />
          <StatCard title="في الصيانة" value={stats.maintenance} icon={Wrench} variant="warning" />
          <StatCard title="معطلة" value={stats.broken} icon={AlertTriangle} variant="rose" />
          <StatCard title="إجمالي التكاليف" value={stats.totalCost.toLocaleString()} unit="ر.س" icon={DollarSign} variant="amber" />
          <StatCard title="ضمان ينتهي قريباً" value={stats.warrantyExpiring} icon={Calendar} variant="cyan" />
        </div>

        {/* Category breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {catBreakdown.map(([cat, count]) => {
            const Icon = typeIcons[cat] || HardDrive
            return (
              <Card key={cat} className="border-border/50 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setFilterCategory(filterCategory === cat ? "all" : cat)}>
                <CardContent className="p-3 text-center space-y-1.5">
                  <Icon className={cn("h-7 w-7 mx-auto", filterCategory === cat ? "text-primary" : "text-info")} />
                  <p className="text-xs font-medium text-foreground">{cat}</p>
                  <Badge variant={filterCategory === cat ? "default" : "secondary"} className="text-xs">{count}</Badge>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Table Card */}
        <Card className="border-border/50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <CardTitle className="text-lg">سجل الأجهزة</CardTitle>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="بحث بالاسم أو الرقم التسلسلي أو المستخدم..." className="pr-9 w-72" value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <Button variant={showFilters ? "default" : "outline"} size="icon" onClick={() => setShowFilters(!showFilters)}>
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Filters */}
            {showFilters && (
              <div className="mt-3 pt-3 border-t border-border/50 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs font-bold mb-1">النوع</Label>
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs font-bold mb-1">القسم</Label>
                  <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">الكل</SelectItem>
                      {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {hasFilters && (
                  <div className="flex items-end">
                    <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => { setFilterCategory("all"); setFilterDepartment("all") }}>
                      <X className="h-3 w-3" /> مسح الفلاتر
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
              <TabsList className="mb-4 grid grid-cols-5 w-full">
                <TabsTrigger value="all" className="text-xs gap-1">الكل <Badge variant="secondary" className="text-[10px] mr-1">{equipment.length}</Badge></TabsTrigger>
                <TabsTrigger value="active" className="text-xs gap-1">نشط <Badge variant="secondary" className="text-[10px] mr-1">{stats.active}</Badge></TabsTrigger>
                <TabsTrigger value="maintenance" className="text-xs gap-1">صيانة <Badge variant="secondary" className="text-[10px] mr-1">{stats.maintenance}</Badge></TabsTrigger>
                <TabsTrigger value="broken" className="text-xs gap-1">معطل <Badge variant="secondary" className="text-[10px] mr-1">{stats.broken}</Badge></TabsTrigger>
                <TabsTrigger value="stored" className="text-xs gap-1">مخزن <Badge variant="secondary" className="text-[10px] mr-1">{equipment.filter(e => e.status === "مخزن").length}</Badge></TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab}>
                {filtered.length > 0 ? (
                  <div className="rounded-lg border border-border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="text-right text-xs">الرقم</TableHead>
                          <TableHead className="text-right text-xs">الجهاز</TableHead>
                          <TableHead className="text-right text-xs">النوع</TableHead>
                          <TableHead className="text-right text-xs">الماركة</TableHead>
                          <TableHead className="text-right text-xs">الرقم التسلسلي</TableHead>
                          <TableHead className="text-right text-xs">الإدارة</TableHead>
                          <TableHead className="text-right text-xs">المستخدم</TableHead>
                          <TableHead className="text-right text-xs">الحالة</TableHead>
                          <TableHead className="text-right text-xs">الضمان</TableHead>
                          <TableHead className="text-right text-xs w-28">الإجراءات</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filtered.map(eq => {
                          const TypeIcon = typeIcons[eq.category] || Monitor
                          const warrantyExpired = eq.warrantyEnd && new Date(eq.warrantyEnd) < new Date()
                          return (
                            <TableRow key={eq.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => setDetailItem(eq)}>
                              <TableCell className="font-mono text-xs font-medium">{eq.equipmentNumber}</TableCell>
                              <TableCell>
                                <p className="text-sm font-medium">{eq.name}</p>
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1.5 text-xs">
                                  <TypeIcon className="h-4 w-4 text-muted-foreground" />
                                  {eq.category}
                                </div>
                              </TableCell>
                              <TableCell className="text-xs">{eq.brand ? `${eq.brand}${eq.model ? ` ${eq.model}` : ''}` : "-"}</TableCell>
                              <TableCell className="font-mono text-xs">{eq.serialNumber || "-"}</TableCell>
                              <TableCell className="text-xs">{eq.department || "-"}</TableCell>
                              <TableCell className="text-xs">{eq.assignee || "-"}</TableCell>
                              <TableCell><Badge className={cn("text-[10px]", statusColors[eq.status])}>{eq.status}</Badge></TableCell>
                              <TableCell>
                                <span className={cn("text-xs", warrantyExpired ? "text-destructive" : "text-muted-foreground")}>
                                  {eq.warrantyEnd || "-"}
                                </span>
                              </TableCell>
                              <TableCell onClick={e => e.stopPropagation()}>
                                <RowActionsMenu
                                  onView={() => setDetailItem(eq)}
                                  onEdit={() => openEditForm(eq)}
                                  onDelete={() => setDeleteId(eq.id)}
                                  onPrint={() => {
                                    const win = window.open("", "_blank")
                                    if (!win) return
                                    win.document.write(`<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>${eq.equipmentNumber}</title><style>body{font-family:'Segoe UI',sans-serif;padding:30px;font-size:13px}h2{color:#2d5016;border-bottom:2px solid #82a532;padding-bottom:8px}.row{display:flex;gap:8px;margin:6px 0}.lbl{font-weight:bold;min-width:120px;color:#555}.val{color:#222}</style></head><body>
                                    <h2>بطاقة جهاز: ${eq.name}</h2>
                                    <div class="row"><span class="lbl">الرقم:</span><span class="val">${eq.equipmentNumber}</span></div>
                                    <div class="row"><span class="lbl">النوع:</span><span class="val">${eq.category}</span></div>
                                    <div class="row"><span class="lbl">الماركة:</span><span class="val">${eq.brand || '-'} ${eq.model || ''}</span></div>
                                    <div class="row"><span class="lbl">الرقم التسلسلي:</span><span class="val">${eq.serialNumber || '-'}</span></div>
                                    <div class="row"><span class="lbl">الحالة:</span><span class="val">${eq.status}</span></div>
                                    <div class="row"><span class="lbl">الإدارة:</span><span class="val">${eq.department || '-'}</span></div>
                                    <div class="row"><span class="lbl">المستخدم:</span><span class="val">${eq.assignee || '-'}</span></div>
                                    <div class="row"><span class="lbl">الموقع:</span><span class="val">${eq.location || '-'}</span></div>
                                    <div class="row"><span class="lbl">الضمان:</span><span class="val">${eq.warrantyEnd || '-'}</span></div>
                                    </body></html>`)
                                    win.document.close()
                                    setTimeout(() => win.print(), 400)
                                  }}
                                />
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <Monitor className="h-12 w-12 mx-auto mb-3 text-muted-foreground/30" />
                    <p className="text-muted-foreground">لا توجد أجهزة مطابقة</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Add/Edit Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[85vh] p-0 gap-0 flex flex-col overflow-hidden" dir="rtl">
            <DialogHeader className="p-5 pb-3 bg-gradient-to-l from-info/10 via-primary/5 to-transparent border-b shrink-0">
              <div className="flex items-center justify-between">
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  {(() => { const Icon = typeIcons[form.category] || Monitor; return <Icon className="h-5 w-5 text-info" /> })()}
                  {editItem ? "تعديل جهاز" : "إضافة جهاز جديد"}
                </DialogTitle>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAIFill}
                  disabled={aiFillLoading}
                  className="h-8 gap-1.5 rounded-lg text-xs font-bold bg-secondary/20 text-secondary hover:bg-secondary/30 border border-secondary/30"
                >
                  {aiFillLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  ملء ذكي
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">أدخل بيانات الجهاز أو استخدم الملء الذكي بالذكاء الاصطناعي</p>
            </DialogHeader>

            <Tabs value={formTab} onValueChange={setFormTab} className="flex-1 flex flex-col min-h-0" dir="rtl">
              <div className="px-5 pt-3 shrink-0">
                <FormTabs
                  tabs={[
                    { id: "basic", label: "البيانات الأساسية", icon: Monitor },
                    { id: "location", label: "الموقع والتعيين", icon: MapPin },
                    { id: "technical", label: "التفاصيل الفنية", icon: Cpu },
                    { id: "attachments", label: "المرفقات", icon: Paperclip, badge: formAttachments.length },
                  ] as FormTabItem[]}
                  activeTab={formTab}
                  onTabChange={setFormTab}
                />
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto">
                <div className="px-5 py-4 space-y-4">
                  <TabsContent value="basic" className="mt-0 space-y-4">
                    <div className="form-section-header primary">1. بيانات التعريف</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">النوع *</Label>
                        <Select value={form.category} onValueChange={v => setForm({ ...form, category: v })}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">رقم الجهاز</Label>
                        <Input className="mt-1" value={form.equipment_number} onChange={e => setForm({ ...form, equipment_number: e.target.value })} readOnly={!!editItem} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">اسم الجهاز (عربي) *</Label>
                        <Input className="mt-1" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="مثال: جهاز حاسب مكتبي ديل" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">اسم الجهاز (إنجليزي)</Label>
                        <Input className="mt-1" dir="ltr" value={form.name_en} onChange={e => setForm({ ...form, name_en: e.target.value })} placeholder="Dell OptiPlex 7090" />
                      </div>
                    </div>

                    <div className="form-section-header secondary">2. معلومات الشركة المصنعة</div>
                    <div className="grid grid-cols-3 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">العلامة التجارية</Label>
                        <Input className="mt-1" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} placeholder="Dell, HP, Lenovo..." />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الموديل</Label>
                        <Input className="mt-1" value={form.model} onChange={e => setForm({ ...form, model: e.target.value })} placeholder="OptiPlex 7090" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الرقم التسلسلي</Label>
                        <Input className="mt-1" dir="ltr" value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} placeholder="SN-XXXXXXXXXX" />
                      </div>
                    </div>

                    <div className="form-section-header secondary">3. الحالة والتكلفة</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">الحالة التشغيلية</Label>
                        <Select value={form.status} onValueChange={v => setForm({ ...form, status: v })}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الحالة الفنية</Label>
                        <Select value={form.condition} onValueChange={v => setForm({ ...form, condition: v })}>
                          <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                          <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">تاريخ الشراء</Label>
                        <Input type="date" className="mt-1" value={form.purchase_date} onChange={e => setForm({ ...form, purchase_date: e.target.value })} />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">التكلفة (ر.س)</Label>
                        <Input type="number" className="mt-1" dir="ltr" value={form.purchase_cost} onChange={e => setForm({ ...form, purchase_cost: e.target.value })} placeholder="0.00" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">المورد</Label>
                        <Input className="mt-1" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="location" className="mt-0 space-y-4">
                    <div className="form-section-header primary">1. الإدارة والمستخدم</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">الإدارة / القسم</Label>
                        <Select value={form.department} onValueChange={v => setForm({ ...form, department: v })}>
                          <SelectTrigger className="mt-1"><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                          <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">المستخدم / العهدة</Label>
                        <Input className="mt-1" value={form.assignee} onChange={e => setForm({ ...form, assignee: e.target.value })} placeholder="اسم الموظف المسؤول" />
                      </div>
                    </div>

                    <div className="form-section-header secondary">2. الموقع الفعلي</div>
                    <div className="grid grid-cols-3 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">المبنى</Label>
                        <Input className="mt-1" value={form.building} onChange={e => setForm({ ...form, building: e.target.value })} placeholder="المبنى الرئيسي" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الطابق</Label>
                        <Input className="mt-1" value={form.floor} onChange={e => setForm({ ...form, floor: e.target.value })} placeholder="الطابق 2" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الغرفة / المكتب</Label>
                        <Input className="mt-1" value={form.room} onChange={e => setForm({ ...form, room: e.target.value })} placeholder="مكتب 205" />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs font-bold">الموقع الكامل</Label>
                      <Input className="mt-1" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="يُملأ تلقائياً أو أدخل يدوياً" />
                    </div>

                    <div className="form-section-header secondary">3. فترة الضمان</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">بداية الضمان</Label>
                        <Input type="date" className="mt-1" value={form.warranty_start} onChange={e => setForm({ ...form, warranty_start: e.target.value })} />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">نهاية الضمان</Label>
                        <Input type="date" className="mt-1" value={form.warranty_end} onChange={e => setForm({ ...form, warranty_end: e.target.value })} />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="technical" className="mt-0 space-y-4">
                    <div className="form-section-header primary">1. معلومات الشبكة</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">عنوان IP</Label>
                        <Input className="mt-1" value={form.ip_address} onChange={e => setForm({ ...form, ip_address: e.target.value })} placeholder="192.168.1.x" dir="ltr" />
                      </div>
                      <div>
                        <Label className="text-xs font-bold">عنوان MAC</Label>
                        <Input className="mt-1" value={form.mac_address} onChange={e => setForm({ ...form, mac_address: e.target.value })} placeholder="AA:BB:CC:DD:EE:FF" dir="ltr" />
                      </div>
                    </div>

                    <div className="form-section-header secondary">2. البرمجيات والتعريف</div>
                    <div className="grid grid-cols-2 gap-4" dir="rtl">
                      <div>
                        <Label className="text-xs font-bold">نظام التشغيل</Label>
                        <Select value={form.os || ""} onValueChange={v => setForm({ ...form, os: v })}>
                          <SelectTrigger className="mt-1"><SelectValue placeholder="اختر النظام" /></SelectTrigger>
                          <SelectContent>
                            {(osSuggestions[form.category] || osSuggestions["أخرى"]).map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                            <SelectItem value="أخرى">أخرى</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs font-bold">الباركود</Label>
                        <Input className="mt-1" dir="ltr" value={form.barcode} onChange={e => setForm({ ...form, barcode: e.target.value })} placeholder="رقم الباركود" />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs font-bold">ملاحظات</Label>
                      <Textarea className="mt-1" rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="ملاحظات إضافية حول الجهاز..." />
                    </div>
                  </TabsContent>

                  <TabsContent value="attachments" className="mt-0 space-y-4">
                    <div className="form-section-header primary">المرفقات والصور</div>
                    <div dir="rtl">
                      <label className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-border/60 rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all">
                        <Upload className="h-8 w-8 text-muted-foreground/50" />
                        <div className="text-center">
                          <p className="text-sm font-bold text-foreground">اسحب الملفات هنا أو انقر للاختيار</p>
                          <p className="text-xs text-muted-foreground mt-1">PDF, صور, مستندات (حد أقصى 10 ميجابايت لكل ملف)</p>
                        </div>
                        <input
                          type="file"
                          className="hidden"
                          multiple
                          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp"
                          onChange={e => {
                            if (e.target.files) {
                              const newFiles = Array.from(e.target.files)
                                .filter(f => f.size <= 10 * 1024 * 1024)
                                .map(f => ({ file: f, label: "أخرى" }))
                              setFormAttachments(prev => [...prev, ...newFiles])
                            }
                          }}
                        />
                      </label>
                    </div>

                    {/* Add custom label */}
                    <div className="flex items-center gap-2" dir="rtl">
                      {showNewLabel ? (
                        <>
                          <Input
                            className="flex-1 h-8 text-xs"
                            placeholder="اسم التصنيف الجديد..."
                            value={newLabelInput}
                            onChange={e => setNewLabelInput(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === "Enter" && newLabelInput.trim()) {
                                setAttachmentLabels(prev => [...prev.filter(l => l !== "أخرى"), newLabelInput.trim(), "أخرى"])
                                setNewLabelInput("")
                                setShowNewLabel(false)
                              }
                            }}
                          />
                          <Button size="sm" className="h-8 text-xs" onClick={() => {
                            if (newLabelInput.trim()) {
                              setAttachmentLabels(prev => [...prev.filter(l => l !== "أخرى"), newLabelInput.trim(), "أخرى"])
                              setNewLabelInput("")
                              setShowNewLabel(false)
                            }
                          }}>إضافة</Button>
                          <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => { setShowNewLabel(false); setNewLabelInput("") }}>إلغاء</Button>
                        </>
                      ) : (
                        <Button variant="outline" size="sm" className="h-8 text-xs gap-1" onClick={() => setShowNewLabel(true)}>
                          <Plus className="h-3.5 w-3.5" /> إضافة تصنيف جديد
                        </Button>
                      )}
                    </div>

                    {formAttachments.length > 0 && (
                      <div className="space-y-2" dir="rtl">
                        {formAttachments.map((att, i) => {
                          const isImage = att.file.type.startsWith("image/")
                          const preview = isImage ? URL.createObjectURL(att.file) : null
                          return (
                            <div key={i} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 p-3 border border-border/50 rounded-lg bg-muted/20">
                              {preview ? (
                                <img src={preview} alt="" className="h-10 w-10 rounded-lg object-cover shrink-0" />
                              ) : (
                                <div className="h-10 w-10 rounded-lg bg-muted/50 flex items-center justify-center shrink-0">
                                  <File className="h-5 w-5 text-muted-foreground" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{att.file.name}</p>
                                <p className="text-[10px] text-muted-foreground">{(att.file.size / 1024).toFixed(1)} KB</p>
                              </div>
                              <Select value={att.label} onValueChange={v => {
                                setFormAttachments(prev => prev.map((a, idx) => idx === i ? { ...a, label: v } : a))
                              }}>
                                <SelectTrigger className="h-8 w-[140px] text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {attachmentLabels.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                                </SelectContent>
                              </Select>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-destructive hover:text-destructive shrink-0"
                                onClick={() => setFormAttachments(prev => prev.filter((_, idx) => idx !== i))}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </TabsContent>
                </div>
              </div>
            </Tabs>

            <DialogFooter className="p-4 border-t bg-muted/20 flex items-center justify-between shrink-0">
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowForm(false)}>إلغاء</Button>
                <Button variant="outline" onClick={() => { setForm({ ...emptyForm, equipment_number: generateNumber() }); setFormTab("basic"); setFormAttachments([]) }} className="gap-1 text-xs">
                  <RefreshCw className="h-3.5 w-3.5" /> مسح
                </Button>
              </div>
              <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending} className="gap-2">
                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                {editItem ? "حفظ التعديلات" : "إضافة الجهاز"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Detail Sheet */}
        <ITEquipmentDetailSheet
          item={detailItem}
          open={!!detailItem}
          onClose={() => setDetailItem(null)}
          onEdit={(eq) => { openEditForm(eq); setDetailItem(null) }}
          onDelete={(id) => { setDeleteId(id); setDetailItem(null) }}
        />

        {/* AI Result */}
        <AIResultSheet
          open={showAiSheet}
          onOpenChange={setShowAiSheet}
          title="تحليل ذكي - الأجهزة التقنية"
          subtitle="تقرير تحليلي مدعوم بالذكاء الاصطناعي"
          result={aiResult}
          loading={aiLoading}
          loadingContext="جاري تحليل بيانات الأجهزة..."
        />

        {/* Confirm Delete */}
        <ConfirmDialog
          open={!!deleteId}
          onOpenChange={open => !open && setDeleteId(null)}
          title="حذف الجهاز"
          description="هل أنت متأكد من حذف هذا الجهاز؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          variant="danger"
          onConfirm={() => deleteId && handleDelete(deleteId)}
        />
      </div>
    </Layout>
  )
}
