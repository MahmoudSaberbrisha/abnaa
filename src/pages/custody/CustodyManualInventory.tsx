import { useState, useMemo } from "react"
import { motion } from "framer-motion"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import {
  Search, Plus, ClipboardList, UserCheck, Package, Save, Printer, Download,
  Trash2, Edit, Eye, FileText, Clock, BarChart3, Users, Loader2, FolderOpen, Lock, AlertTriangle, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { CustodyAIPanel } from "@/components/custody/CustodyAIPanel"
import {
  useCustodyInventoryCampaigns, useCreateCustodyInventoryCampaign, useUpdateCustodyInventoryCampaign,
  useCustodyInventoryItems, useCreateCustodyInventoryItem, useUpdateCustodyInventoryItem, useDeleteCustodyInventoryItem
} from "@/hooks/useCustodyInventoryData"

const container = { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } }
const item = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200 } } }

const mainCategories = ["أجهزة إلكترونية", "أثاث مكتبي", "أدوات ومعدات", "مركبات", "مفاتيح وبطاقات", "أخرى"]
const subCategories: Record<string, string[]> = {
  "أجهزة إلكترونية": ["حاسب محمول", "حاسب مكتبي", "طابعة", "شاشة", "جهاز عرض", "هاتف", "أخرى"],
  "أثاث مكتبي": ["مكتب", "كرسي", "خزانة", "طاولة اجتماعات", "أخرى"],
  "أدوات ومعدات": ["أداة يدوية", "معدة كهربائية", "أخرى"],
  "مركبات": ["سيارة", "شاحنة", "أخرى"],
  "مفاتيح وبطاقات": ["مفتاح", "بطاقة دخول", "أخرى"],
  "أخرى": ["أخرى"]
}
const conditions = ["ممتاز", "جيد جداً", "جيد", "مقبول", "تالف"]
const departments = ["تقنية المعلومات", "الشؤون الإدارية", "المالية", "الموارد البشرية", "التشغيل", "الخدمات"]

const emptyItem = {
  item_name: "", serial_number: "", category: "",
  sub_category: "", brand: "", model: "",
  condition: "جيد", building: "", floor: "", room: "", quantity: 1,
  handover_date: "", notes: ""
}

const emptyEmployee = {
  employee_id: "", employee_name: "", department: "", job_title: ""
}

export default function CustodyManualInventory() {
  const [activeCampaignId, setActiveCampaignId] = useState<string>("")
  const [showCampaignDialog, setShowCampaignDialog] = useState(false)
  const [selectedItem, setSelectedItem] = useState<any>(null)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [search, setSearch] = useState("")
  const [deptFilter, setDeptFilter] = useState("all")
  const [activeTab, setActiveTab] = useState("form")
  const [employeeForm, setEmployeeForm] = useState({ ...emptyEmployee })
  const [itemsForm, setItemsForm] = useState([{ ...emptyItem, _key: Date.now() }])
  const [campaignForm, setCampaignForm] = useState({ name: "", date: new Date().toISOString().split("T")[0], notes: "" })

  // Data hooks
  const { data: campaigns = [], isLoading: loadingCampaigns } = useCustodyInventoryCampaigns()
  const createCampaign = useCreateCustodyInventoryCampaign()
  const updateCampaign = useUpdateCustodyInventoryCampaign()
  
  const effectiveCampaignId = activeCampaignId || campaigns[0]?.id || ""
  const { data: inventoryItems = [], isLoading: loadingItems } = useCustodyInventoryItems(effectiveCampaignId)
  const createItem = useCreateCustodyInventoryItem()
  const updateItem = useUpdateCustodyInventoryItem()
  const deleteItem = useDeleteCustodyInventoryItem()

  const activeCampaign = campaigns.find(c => c.id === effectiveCampaignId)

  // Filtered items
  const filteredItems = useMemo(() => {
    return inventoryItems.filter(i => {
      const matchSearch = !search || i.employee_name?.includes(search) || i.employee_id?.includes(search) || i.item_name?.includes(search) || i.serial_number?.includes(search)
      const matchDept = deptFilter === "all" || i.department === deptFilter
      return matchSearch && matchDept
    })
  }, [inventoryItems, search, deptFilter])

  // Stats
  const totalItems = inventoryItems.length
  const uniqueEmployees = new Set(inventoryItems.map(i => i.employee_id)).size
  const totalQty = inventoryItems.reduce((s, i) => s + (i.quantity || 1), 0)
  const uniqueDepts = new Set(inventoryItems.map(i => i.department).filter(Boolean)).size

  const resetForm = () => {
    setEmployeeForm({ ...emptyEmployee })
    setItemsForm([{ ...emptyItem, _key: Date.now() }])
  }

  const updateItemField = (index: number, field: string, value: any) => {
    setItemsForm(prev => prev.map((it, i) => i === index ? { ...it, [field]: value } : it))
  }

  const addItemRow = () => {
    setItemsForm(prev => [...prev, { ...emptyItem, _key: Date.now() + Math.random() }])
  }

  const removeItemRow = (index: number) => {


    if (itemsForm.length <= 1) return
    setItemsForm(prev => prev.filter((_, i) => i !== index))
  }

  const handleAddItem = () => {
    if (!employeeForm.employee_id || !employeeForm.employee_name) {
      toast.error("يرجى تعبئة بيانات الموظف (رقم الموظف، الاسم)")
      return
    }
    const validItems = itemsForm.filter(it => it.item_name.trim())
    if (validItems.length === 0) {
      toast.error("يرجى إدخال اسم صنف واحد على الأقل")
      return
    }
    if (!effectiveCampaignId) {
      toast.error("يرجى إنشاء حملة جرد أولاً")
      return
    }

    let completed = 0
    validItems.forEach(itemData => {
      createItem.mutate({
        campaign_id: effectiveCampaignId,
        employee_id: employeeForm.employee_id,
        employee_name: employeeForm.employee_name,
        department: employeeForm.department || undefined,
        job_title: employeeForm.job_title || undefined,
        item_name: itemData.item_name,
        serial_number: itemData.serial_number || undefined,
        category: itemData.category || undefined,
        condition: itemData.condition,
        location: [itemData.building, itemData.floor, itemData.room].filter(Boolean).join(" - ") || undefined,
        quantity: itemData.quantity,
        handover_date: itemData.handover_date || undefined,
        notes: [
          itemData.sub_category ? `التصنيف الفرعي: ${itemData.sub_category}` : "",
          itemData.brand ? `الماركة: ${itemData.brand}` : "",
          itemData.model ? `الموديل: ${itemData.model}` : "",
          itemData.notes || ""
        ].filter(Boolean).join(" | ") || undefined,
        status: "مسجّل"
      }, {
        onSuccess: () => {
          completed++
          if (completed === validItems.length) resetForm()
        }
      })
    })
  }

  const handleUpdateItem = () => {
    if (!editingItem) return
    const { id, created_at, updated_at, campaign_id, inventory_date, ...updates } = editingItem
    updateItem.mutate({ id, ...updates }, { onSuccess: () => setEditingItem(null) })
  }

  const handleDeleteItem = (id: string) => deleteItem.mutate(id)

  const handleCreateCampaign = () => {
    if (!campaignForm.name) { toast.error("يرجى إدخال اسم الحملة"); return }
    createCampaign.mutate({
      name: campaignForm.name,
      campaign_date: campaignForm.date,
      notes: campaignForm.notes || undefined
    }, {
      onSuccess: (data) => {
        setActiveCampaignId(data.id)
        setShowCampaignDialog(false)
        setCampaignForm({ name: "", date: new Date().toISOString().split("T")[0], notes: "" })
      }
    })
  }

  const handleCloseCampaign = () => {
    if (!effectiveCampaignId) return
    updateCampaign.mutate({ id: effectiveCampaignId, status: "مكتملة" })
  }

  const handlePrintReport = () => {
    const rows = filteredItems.map((it, i) =>
      `<tr><td>${i + 1}</td><td>${it.employee_id}</td><td>${it.employee_name}</td><td>${it.department || "—"}</td><td>${it.job_title || "—"}</td><td>${it.item_name}</td><td>${it.serial_number || "—"}</td><td>${it.category || "—"}</td><td>${it.condition || "—"}</td><td>${it.quantity}</td><td>${it.location || "—"}</td><td>${it.handover_date || "—"}</td><td>${it.notes || "—"}</td></tr>`
    ).join("")

    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>سجل حصر العُهد - ${activeCampaign?.name}</title>
    <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Segoe UI',Tahoma,sans-serif;padding:30px;max-width:1200px;margin:0 auto;color:#1a1a1a;font-size:11px}
    .header{text-align:center;border-bottom:3px double #1a365d;padding-bottom:14px;margin-bottom:20px}
    .header h2{color:#1a365d;font-size:18px;margin-bottom:4px}
    .header p{color:#888;font-size:10px}
    .info-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:12px 0}
    .info-box{padding:10px;border:1px solid #e5e5e5;border-radius:6px;text-align:center;background:#fafafa}
    .info-box label{display:block;font-size:9px;color:#888;margin-bottom:3px}
    .info-box span{font-weight:700;font-size:15px;color:#1a365d}
    table{width:100%;border-collapse:collapse;margin:12px 0;font-size:10px}
    th,td{border:1px solid #ddd;padding:5px 6px;text-align:right}
    th{background:#f0f4f8;font-weight:700;font-size:9px}
    .sigs{margin-top:30px;display:grid;grid-template-columns:repeat(3,1fr);gap:30px;text-align:center}
    .sigs div{border-top:2px solid #333;padding-top:8px;font-size:10px}
    .footer{text-align:center;margin-top:20px;font-size:9px;color:#aaa;border-top:1px dashed #ddd;padding-top:8px}
    @media print{body{padding:15px}}
    </style></head><body>
    <div class="header">
      <h2>سجل حصر وتسجيل العُهد على الموظفين</h2>
      <p>${activeCampaign?.name} — ${activeCampaign?.campaign_date}</p>
    </div>
    <div class="info-grid">
      <div class="info-box"><label>إجمالي الأصناف المسجلة</label><span>${totalItems}</span></div>
      <div class="info-box"><label>إجمالي الكميات</label><span>${totalQty}</span></div>
      <div class="info-box"><label>عدد الموظفين</label><span>${uniqueEmployees}</span></div>
      <div class="info-box"><label>عدد الأقسام</label><span>${uniqueDepts}</span></div>
    </div>
    <table>
      <tr><th>#</th><th>رقم الموظف</th><th>الاسم</th><th>القسم</th><th>المسمى الوظيفي</th><th>الصنف</th><th>الرقم التسلسلي</th><th>الفئة</th><th>الحالة</th><th>الكمية</th><th>الموقع</th><th>تاريخ التسليم</th><th>ملاحظات</th></tr>
      ${rows}
    </table>
    <div class="sigs">
      <div>مسؤول الحصر</div>
      <div>المشرف المباشر</div>
      <div>إدارة الأصول والعُهد</div>
    </div>
    <p class="footer">طُبع بتاريخ ${new Date().toLocaleDateString("ar-SA")} — نظام إدارة العُهد المؤسسية</p>
    </body></html>`
    const w = window.open("", "_blank")
    if (!w) return
    w.document.write(html); w.document.close(); w.print()
  }

  const exportCSV = () => {
    const headers = "رقم الموظف,الاسم,القسم,المسمى الوظيفي,اسم الصنف,الرقم التسلسلي,الفئة,حالة الصنف,الموقع,الكمية,تاريخ التسليم,تاريخ التسجيل,ملاحظات\n"
    const rows = filteredItems.map(i =>
      `${i.employee_id},${i.employee_name},${i.department || ""},${i.job_title || ""},${i.item_name},${i.serial_number || ""},${i.category || ""},${i.condition || ""},${i.location || ""},${i.quantity},${i.handover_date || ""},${i.inventory_date},${i.notes || ""}`
    ).join("\n")
    const blob = new Blob(["\ufeff" + headers + rows], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `custody_register_${effectiveCampaignId}.csv`; link.click()
    toast.success("تم التصدير")
  }

  const isCampaignClosed = activeCampaign?.status === "مكتملة"

  if (loadingCampaigns) {


    return (
      <Layout title="حصر وتسجيل العُهد" subtitle="نموذج تسجيل وحصر جميع الأصول الحالية المسلّمة للموظفين والإدارات">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="حصر وتسجيل العُهد" subtitle="نموذج تسجيل وحصر جميع الأصول الحالية المسلّمة للموظفين والإدارات">
      <motion.div className="space-y-5" variants={container} initial="hidden" animate="visible" dir="rtl" style={{ direction: "rtl" }}>

        {/* Campaign Selector */}
        <motion.div variants={item} className="flex flex-wrap gap-3 items-center justify-between" style={{ direction: "rtl" }}>
          <div className="flex items-center gap-3">
            <Select value={effectiveCampaignId} onValueChange={setActiveCampaignId}>
              <SelectTrigger className="w-[320px]"><SelectValue placeholder="اختر حملة الحصر" /></SelectTrigger>
              <SelectContent>
                {campaigns.map(c => (
                  <SelectItem key={c.id} value={c.id}>
                    <div className="flex items-center gap-2">
                      <Badge variant={c.status === "جارية" ? "default" : "secondary"} className="text-[9px]">{c.status}</Badge>
                      {c.name}
                    </div>
                  </SelectItem>
                ))}
                {campaigns.length === 0 && <div className="p-3 text-xs text-muted-foreground text-center">لا توجد حملات — أنشئ حملة جديدة</div>}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setShowCampaignDialog(true)} className="gap-1.5">
              <Plus className="h-3.5 w-3.5" /> حملة جديدة
            </Button>
          </div>
          <div className="flex gap-2">
            {activeCampaign?.status === "جارية" && (
              <Button variant="outline" size="sm" onClick={handleCloseCampaign} disabled={updateCampaign.isPending}
                className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10">
                {updateCampaign.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Lock className="h-3.5 w-3.5" />} إقفال الحملة
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={handlePrintReport} className="gap-1.5" disabled={totalItems === 0}>
              <Printer className="h-3.5 w-3.5" /> طباعة السجل
            </Button>
            <Button variant="outline" size="sm" onClick={exportCSV} className="gap-1.5" disabled={totalItems === 0}>
              <Download className="h-3.5 w-3.5" /> تصدير CSV
            </Button>
          </div>
        </motion.div>

        {/* Campaign Closed Banner */}
        {isCampaignClosed && (
          <motion.div variants={item}>
            <Card className="border-amber-300 bg-amber-50 dark:bg-amber-950/20">
              <CardContent className="p-3 flex items-center gap-2 text-amber-800 dark:text-amber-300">
                <Lock className="h-4 w-4" />
                <span className="text-sm font-medium">هذه الحملة مكتملة ومقفلة — لا يمكن إضافة أو تعديل السجلات</span>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* KPIs */}
        <motion.div className="grid grid-cols-2 sm:grid-cols-4 gap-3" variants={item}>
          <StatCard title="أصناف مسجلة" value={totalItems} icon={Package} variant="blue" />
          <StatCard title="إجمالي الكميات" value={totalQty} icon={ClipboardList} variant="green" />
          <StatCard title="موظفين" value={uniqueEmployees} icon={Users} variant="yellow" />
          <StatCard title="أقسام" value={uniqueDepts} icon={BarChart3} variant="peach" />
        </motion.div>

        {/* No Campaign State */}
        {campaigns.length === 0 && (
          <motion.div variants={item}>
            <Card className="border-dashed">
              <CardContent className="p-10 text-center space-y-3">
                <FolderOpen className="h-12 w-12 text-muted-foreground mx-auto" />
                <h3 className="text-lg font-semibold">لا توجد حملات حصر</h3>
                <p className="text-sm text-muted-foreground">ابدأ بإنشاء حملة حصر جديدة لتسجيل العُهد الحالية على الموظفين</p>
                <Button onClick={() => setShowCampaignDialog(true)} className="gap-2">
                  <Plus className="h-4 w-4" /> إنشاء حملة حصر
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Main Tabs */}
        {campaigns.length > 0 && (
          <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
            <TabsList className="w-full max-w-lg" style={{ direction: "rtl" }}>
              <TabsTrigger value="form" className="flex-1 gap-1.5"><ClipboardList className="h-3.5 w-3.5" /> نموذج التسجيل</TabsTrigger>
              <TabsTrigger value="records" className="flex-1 gap-1.5"><FileText className="h-3.5 w-3.5" /> السجلات ({totalItems})</TabsTrigger>
              <TabsTrigger value="summary" className="flex-1 gap-1.5"><BarChart3 className="h-3.5 w-3.5" /> ملخص</TabsTrigger>
            </TabsList>

            {/* Registration Form */}
            <TabsContent value="form">
              <motion.div variants={item}>
                <Card className="shadow-sm border-primary/20">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <ClipboardList className="h-5 w-5 text-primary" />
                      نموذج حصر وتسجيل العُهد
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">يستخدم هذا النموذج لتسجيل جميع الأصول والعُهد الحالية المسلّمة للموظفين كحصر أوّلي</p>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    {/* Employee Info */}
                    <div>
                      <h4 className="text-sm font-bold text-primary mb-3 flex items-center gap-2">
                        <UserCheck className="h-4 w-4" /> بيانات الموظف / المستلم
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs">رقم الموظف <span className="text-destructive">*</span></Label>
                          <Input placeholder="مثال: EMP-001" value={employeeForm.employee_id} onChange={e => setEmployeeForm(f => ({ ...f, employee_id: e.target.value }))} disabled={isCampaignClosed} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">اسم الموظف <span className="text-destructive">*</span></Label>
                          <Input placeholder="الاسم الكامل" value={employeeForm.employee_name} onChange={e => setEmployeeForm(f => ({ ...f, employee_name: e.target.value }))} disabled={isCampaignClosed} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">القسم / الإدارة</Label>
                          <Select value={employeeForm.department} onValueChange={v => setEmployeeForm(f => ({ ...f, department: v }))} disabled={isCampaignClosed}>
                            <SelectTrigger><SelectValue placeholder="اختر القسم" /></SelectTrigger>
                            <SelectContent>
                              {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">المسمى الوظيفي</Label>
                          <Input placeholder="المسمى الوظيفي" value={employeeForm.job_title} onChange={e => setEmployeeForm(f => ({ ...f, job_title: e.target.value }))} disabled={isCampaignClosed} />
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {/* Items - Multiple */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-primary flex items-center gap-2">
                          <Package className="h-4 w-4" /> الأصناف / العُهد المسجلة
                          <Badge variant="secondary" className="text-[10px]">{itemsForm.length} صنف</Badge>
                        </h4>
                        <Button type="button" variant="outline" size="sm" onClick={addItemRow} disabled={isCampaignClosed} className="gap-1.5">
                          <Plus className="h-3.5 w-3.5" /> إضافة صنف آخر
                        </Button>
                      </div>

                      <div className="space-y-4">
                        {itemsForm.map((itm, idx) => (
                          <Card key={itm._key} className="border-dashed border-border/60 bg-muted/20">
                            <CardContent className="p-4 space-y-4">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-muted-foreground">صنف #{idx + 1}</span>
                                {itemsForm.length > 1 && (
                                  <Button type="button" variant="ghost" size="sm" onClick={() => removeItemRow(idx)} disabled={isCampaignClosed}
                                    className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10">
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="space-y-1.5">
                                  <Label className="text-xs">اسم الصنف <span className="text-destructive">*</span></Label>
                                  <Input placeholder="مثال: لابتوب Dell" value={itm.item_name} onChange={e => updateItemField(idx, "item_name", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">الرقم التسلسلي</Label>
                                  <Input placeholder="S/N" value={itm.serial_number} onChange={e => updateItemField(idx, "serial_number", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">التصنيف</Label>
                                  <Select value={itm.category} onValueChange={v => { updateItemField(idx, "category", v); updateItemField(idx, "sub_category", "") }} disabled={isCampaignClosed}>
                                    <SelectTrigger><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                                    <SelectContent>
                                      {mainCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="space-y-1.5">
                                  <Label className="text-xs">التصنيف الفرعي</Label>
                                  <Select value={itm.sub_category} onValueChange={v => updateItemField(idx, "sub_category", v)} disabled={isCampaignClosed || !itm.category}>
                                    <SelectTrigger><SelectValue placeholder="اختر التصنيف الفرعي" /></SelectTrigger>
                                    <SelectContent>
                                      {(subCategories[itm.category] || []).map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">الماركة</Label>
                                  <Input placeholder="مثال: Dell, HP" value={itm.brand} onChange={e => updateItemField(idx, "brand", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">الموديل</Label>
                                  <Input placeholder="مثال: Latitude 5520" value={itm.model} onChange={e => updateItemField(idx, "model", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="space-y-1.5">
                                  <Label className="text-xs">حالة الصنف</Label>
                                  <Select value={itm.condition} onValueChange={v => updateItemField(idx, "condition", v)} disabled={isCampaignClosed}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                      {conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">المبنى</Label>
                                  <Input placeholder="اسم المبنى" value={itm.building} onChange={e => updateItemField(idx, "building", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">الطابق</Label>
                                  <Input placeholder="مثال: الأول" value={itm.floor} onChange={e => updateItemField(idx, "floor", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">الغرفة</Label>
                                  <Input placeholder="مثال: 101" value={itm.room} onChange={e => updateItemField(idx, "room", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div className="space-y-1.5">
                                  <Label className="text-xs">الكمية</Label>
                                  <Input type="number" min={1} value={itm.quantity} onChange={e => updateItemField(idx, "quantity", parseInt(e.target.value) || 1)} disabled={isCampaignClosed} />
                                </div>
                                <div className="space-y-1.5">
                                  <Label className="text-xs">تاريخ تسليم العهدة</Label>
                                  <Input type="date" value={itm.handover_date} onChange={e => updateItemField(idx, "handover_date", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                                <div className="space-y-1.5 md:col-span-2">
                                  <Label className="text-xs">ملاحظات</Label>
                                  <Input placeholder="ملاحظات إضافية..." value={itm.notes} onChange={e => updateItemField(idx, "notes", e.target.value)} disabled={isCampaignClosed} />
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                      <Button onClick={handleAddItem} className="gap-2 flex-1 md:flex-none" disabled={isCampaignClosed || createItem.isPending}>
                        {createItem.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} تسجيل الأصناف ({itemsForm.length})
                      </Button>
                      <Button variant="ghost" onClick={resetForm} className="gap-2" disabled={isCampaignClosed}>
                        إعادة تعيين
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* Records Tab */}
            <TabsContent value="records">
              <motion.div variants={item} className="space-y-3">
                <div className="flex flex-wrap gap-2 items-center">
                  <div className="relative max-w-xs flex-1 min-w-[180px]">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="بحث بالاسم أو الرقم التسلسلي أو الصنف..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
                  </div>
                  <Select value={deptFilter} onValueChange={setDeptFilter}>
                    <SelectTrigger className="w-[140px]"><SelectValue placeholder="القسم" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">كل الأقسام</SelectItem>
                      {departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                <Card className="shadow-sm">
                  <CardContent className="pt-5">
                    {loadingItems ? (
                      <div className="flex items-center justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-right text-xs">رقم الموظف</TableHead>
                            <TableHead className="text-right text-xs">الاسم</TableHead>
                            <TableHead className="text-right text-xs">القسم</TableHead>
                            <TableHead className="text-right text-xs">الصنف</TableHead>
                            <TableHead className="text-right text-xs">الرقم التسلسلي</TableHead>
                            <TableHead className="text-right text-xs">الحالة</TableHead>
                            <TableHead className="text-right text-xs">الكمية</TableHead>
                            <TableHead className="text-right text-xs">الموقع</TableHead>
                            <TableHead className="text-right text-xs">تاريخ التسجيل</TableHead>
                            <TableHead className="text-right text-xs">إجراءات</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredItems.length === 0 ? (
                            <TableRow><TableCell colSpan={11} className="text-center py-10 text-muted-foreground">لا توجد سجلات — ابدأ بتسجيل العُهد من تبويب النموذج</TableCell></TableRow>
                          ) : filteredItems.map((it, i) => (
                            <motion.tr key={it.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }}
                              className="border-b transition-colors hover:bg-muted/50">
                              <TableCell className="font-mono text-xs">{it.employee_id}</TableCell>
                              <TableCell className="text-sm font-medium">{it.employee_name}</TableCell>
                              <TableCell className="text-xs">{it.department || "—"}</TableCell>
                              <TableCell className="text-xs">{it.item_name}</TableCell>
                              <TableCell className="text-xs">{it.condition || "—"}</TableCell>
                              <TableCell className="text-xs text-center">{it.quantity}</TableCell>
                              <TableCell className="text-xs">{it.location || "—"}</TableCell>
                              <TableCell className="text-[10px] text-muted-foreground">{it.inventory_date}</TableCell>
                              <TableCell>
                                <RowActionsMenu
                                  onView={() => setSelectedItem(it)}
                                  onEdit={!isCampaignClosed ? () => setEditingItem({ ...it }) : undefined}
                                  onDelete={!isCampaignClosed ? () => handleDeleteItem(it.id) : undefined}
                                  hide={["attachments", "print"]}
                                />
                              </TableCell>
                            </motion.tr>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* Summary Tab */}
            <TabsContent value="summary">
              <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* By Department */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع العُهد حسب القسم</CardTitle></CardHeader>
                  <CardContent>
                    {departments.map(dept => {
                      const deptItems = inventoryItems.filter(i => i.department === dept)
                      if (deptItems.length === 0) return null
                      const deptQty = deptItems.reduce((s, i) => s + (i.quantity || 1), 0)
                      return (
                        <div key={dept} className="flex items-center justify-between py-2 border-b last:border-0">
                          <span className="text-xs font-medium">{dept}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-[9px]">{deptItems.length} صنف</Badge>
                            <span className="text-[10px] text-muted-foreground">{deptQty} وحدة</span>
                          </div>
                        </div>
                      )
                    })}
                    {inventoryItems.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">لا توجد بيانات</p>}
                  </CardContent>
                </Card>

                {/* By Employee */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">ملخص حسب الموظف</CardTitle></CardHeader>
                  <CardContent>
                    {(() => {
                      const empMap = new Map<string, { name: string; total: number; qty: number }>()
                      inventoryItems.forEach(i => {
                        const existing = empMap.get(i.employee_id) || { name: i.employee_name, total: 0, qty: 0 }
                        existing.total++
                        existing.qty += (i.quantity || 1)
                        empMap.set(i.employee_id, existing)
                      })
                      const entries = Array.from(empMap.entries())
                      if (entries.length === 0) return <p className="text-sm text-muted-foreground text-center py-8">لا توجد بيانات</p>
                      return entries.map(([id, emp]) => (
                        <div key={id} className="flex items-center justify-between py-2 border-b last:border-0">
                          <div>
                            <span className="text-xs font-medium">{emp.name}</span>
                            <span className="text-[10px] text-muted-foreground mr-2">({id})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-[9px]">{emp.total} صنف</Badge>
                            <span className="text-[10px] text-muted-foreground">{emp.qty} وحدة</span>
                          </div>
                        </div>
                      ))
                    })()}
                  </CardContent>
                </Card>

                {/* By Category */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">توزيع العُهد حسب الفئة</CardTitle></CardHeader>
                  <CardContent>
                    {mainCategories.map(cat => {
                      const catItems = inventoryItems.filter(i => i.category === cat)
                      if (catItems.length === 0) return null
                      const catQty = catItems.reduce((s, i) => s + (i.quantity || 1), 0)
                      return (
                        <div key={cat} className="flex items-center justify-between py-2 border-b last:border-0">
                          <span className="text-xs font-medium">{cat}</span>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-[9px]">{catItems.length} صنف</Badge>
                            <span className="text-[10px] text-muted-foreground">{catQty} وحدة</span>
                          </div>
                        </div>
                      )
                    })}
                    {inventoryItems.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">لا توجد بيانات</p>}
                  </CardContent>
                </Card>

                {/* Campaign History */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm">سجل حملات الحصر</CardTitle></CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-right text-xs">الاسم</TableHead>
                          <TableHead className="text-right text-xs">التاريخ</TableHead>
                          <TableHead className="text-right text-xs">الحالة</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {campaigns.map(c => (
                          <TableRow key={c.id} className={c.id === effectiveCampaignId ? "bg-primary/5" : ""} onClick={() => setActiveCampaignId(c.id)} style={{ cursor: "pointer" }}>
                            <TableCell className="text-xs font-medium">{c.name}</TableCell>
                            <TableCell className="text-[10px] text-muted-foreground">{c.campaign_date}</TableCell>
                            <TableCell><Badge variant={c.status === "جارية" ? "default" : "secondary"} className="text-[9px]">{c.status}</Badge></TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>
          </Tabs>
        )}
      </motion.div>

      {/* Item Detail Sheet */}
      <Sheet open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <SheetContent side="left" className="w-[450px] overflow-y-auto">
          {selectedItem && (
            <div className="space-y-4">
              <SheetHeader><SheetTitle className="text-right text-base">تفاصيل العهدة المسجلة</SheetTitle></SheetHeader>
              <Card className="bg-muted/30 border-dashed">
                <CardContent className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div><p className="text-[9px] text-muted-foreground">رقم الموظف</p><p className="text-sm font-mono font-bold">{selectedItem.employee_id}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">الاسم</p><p className="text-sm font-bold">{selectedItem.employee_name}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">القسم</p><p className="text-sm">{selectedItem.department || "—"}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">المسمى</p><p className="text-sm">{selectedItem.job_title || "—"}</p></div>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-2 gap-3">
                    <div><p className="text-[9px] text-muted-foreground">اسم الصنف</p><p className="text-sm font-bold">{selectedItem.item_name}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">الرقم التسلسلي</p><p className="text-sm font-mono">{selectedItem.serial_number || "—"}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">الفئة</p><p className="text-sm">{selectedItem.category || "—"}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">حالة الصنف</p><p className="text-sm">{selectedItem.condition || "—"}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">الموقع</p><p className="text-sm">{selectedItem.location || "—"}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">الكمية</p><p className="text-sm">{selectedItem.quantity}</p></div>
                    <div><p className="text-[9px] text-muted-foreground">تاريخ التسليم</p><p className="text-sm">{selectedItem.handover_date || "—"}</p></div>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-2 gap-3">
                    <div><p className="text-[9px] text-muted-foreground">تاريخ التسجيل</p><p className="text-sm">{selectedItem.inventory_date}</p></div>
                  </div>
                  {selectedItem.notes && (
                    <>
                      <Separator />
                      <div><p className="text-[9px] text-muted-foreground">ملاحظات</p><p className="text-sm">{selectedItem.notes}</p></div>
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Edit Dialog */}
      <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle className="text-right">تعديل سجل العهدة</DialogTitle></DialogHeader>
          {editingItem && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label className="text-xs">اسم الموظف</Label><Input value={editingItem.employee_name} onChange={e => setEditingItem({ ...editingItem, employee_name: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">القسم</Label>
                  <Select value={editingItem.department || ""} onValueChange={v => setEditingItem({ ...editingItem, department: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label className="text-xs">اسم الصنف</Label><Input value={editingItem.item_name} onChange={e => setEditingItem({ ...editingItem, item_name: e.target.value })} /></div>
                
                <div className="space-y-1"><Label className="text-xs">الرقم التسلسلي</Label><Input value={editingItem.serial_number || ""} onChange={e => setEditingItem({ ...editingItem, serial_number: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">حالة الصنف</Label>
                  <Select value={editingItem.condition || "جيد"} onValueChange={v => setEditingItem({ ...editingItem, condition: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label className="text-xs">الموقع</Label><Input value={editingItem.location || ""} onChange={e => setEditingItem({ ...editingItem, location: e.target.value })} /></div>
                <div className="space-y-1"><Label className="text-xs">الكمية</Label><Input type="number" min={1} value={editingItem.quantity} onChange={e => setEditingItem({ ...editingItem, quantity: parseInt(e.target.value) || 1 })} /></div>
              </div>
              <div className="space-y-1"><Label className="text-xs">ملاحظات</Label><Textarea value={editingItem.notes || ""} onChange={e => setEditingItem({ ...editingItem, notes: e.target.value })} rows={2} /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingItem(null)}>إلغاء</Button>
            <Button onClick={handleUpdateItem} className="gap-1.5" disabled={updateItem.isPending}>
              {updateItem.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Campaign Dialog */}
      <Dialog open={showCampaignDialog} onOpenChange={setShowCampaignDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-right">إنشاء حملة حصر جديدة</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><Label className="text-xs">اسم الحملة <span className="text-destructive">*</span></Label><Input placeholder="مثال: حصر العُهد الأولي - 2026" value={campaignForm.name} onChange={e => setCampaignForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label className="text-xs">التاريخ</Label><Input type="date" value={campaignForm.date} onChange={e => setCampaignForm(f => ({ ...f, date: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label className="text-xs">ملاحظات</Label><Textarea placeholder="وصف أو ملاحظات للحملة..." value={campaignForm.notes} onChange={e => setCampaignForm(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
          
</div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCampaignDialog(false)}>إلغاء</Button>
            <Button onClick={handleCreateCampaign} className="gap-1.5" disabled={createCampaign.isPending}>
              {createCampaign.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />} إنشاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <CustodyAIPanel context={`حصر أولي للعُهد: حملة ${activeCampaign?.name || ""}, أصناف مسجلة: ${totalItems}, كميات: ${totalQty}, موظفين: ${uniqueEmployees}, أقسام: ${uniqueDepts}`} />
      </Layout>
  )
}
