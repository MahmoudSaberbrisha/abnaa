import { useState, useMemo, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Search, Plus, ClipboardList, UserCheck, Package, Save, Printer, Download,
  CheckCircle2, XCircle, AlertTriangle, Trash2, Edit, Eye, 
  ScanLine, Clock, Shield, BarChart3, Users, Loader2, FolderOpen, Lock,
  Smartphone, ArrowRight, Home, Menu, X, Lightbulb, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { Toaster as Sonner } from "@/components/ui/sonner"
import {
  useCustodyInventoryCampaigns, useCreateCustodyInventoryCampaign, useUpdateCustodyInventoryCampaign,
  useCustodyInventoryItems, useCreateCustodyInventoryItem, useUpdateCustodyInventoryItem, useDeleteCustodyInventoryItem
} from "@/hooks/useCustodyInventoryData"
import { useNavigate } from "react-router-dom"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import logoImg from "@/assets/logo.png"

const categories = ["أجهزة إلكترونية", "أثاث مكتبي", "أدوات ومعدات", "مركبات", "مفاتيح وبطاقات", "أخرى"]
const conditions = ["ممتاز", "جيد جداً", "جيد", "مقبول", "تالف"]
const departments = ["تقنية المعلومات", "الشؤون الإدارية", "المالية", "الموارد البشرية", "التشغيل", "الخدمات"]
const statuses = ["مطابق", "مفقود", "تالف", "منقول", "بانتظار التحقق"] as const

const emptyForm = {
  employee_id: "", employee_name: "", department: "", job_title: "",
  item_name: "", item_code: "", serial_number: "", category: "أجهزة إلكترونية",
  condition: "جيد", location: "", quantity: 1, estimated_value: 0,
  handover_date: "", notes: "", status: "مطابق", verified_by: ""
}

type ViewMode = "home" | "register" | "records" | "summary"

function FieldInventoryApp() {
  const navigate = useNavigate()
  const [activeCampaignId, setActiveCampaignId] = useState<string>("")
  const [showCampaignDialog, setShowCampaignDialog] = useState(false)
  const [selectedItem, setSelectedItem] = useState<any>(null)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [viewMode, setViewMode] = useState<ViewMode>("home")
  const [form, setForm] = useState({ ...emptyForm })
  const [campaignForm, setCampaignForm] = useState({ name: "", date: new Date().toISOString().split("T")[0], notes: "" })
  const [showMenu, setShowMenu] = useState(false)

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
  const isCampaignClosed = activeCampaign?.status === "مكتملة"

  // Filtered
  const filteredItems = useMemo(() => {
    return inventoryItems.filter(i => {
      const matchSearch = !search || i.employee_name?.includes(search) || i.employee_id?.includes(search) || i.item_name?.includes(search)
      const matchStatus = statusFilter === "all" || i.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [inventoryItems, search, statusFilter])

  // Stats
  const totalItems = inventoryItems.length
  const matched = inventoryItems.filter(i => i.status === "مطابق").length
  const missing = inventoryItems.filter(i => i.status === "مفقود").length
  const damaged = inventoryItems.filter(i => i.status === "تالف").length
  const pending = inventoryItems.filter(i => i.status === "بانتظار التحقق").length
  const uniqueEmployees = new Set(inventoryItems.map(i => i.employee_id)).size
  const matchRate = totalItems > 0 ? Math.round((matched / totalItems) * 100) : 0
  const totalValue = inventoryItems.reduce((s, i) => s + (i.estimated_value || 0), 0)

  const resetForm = () => setForm({ ...emptyForm })

  const handleAddItem = () => {


    if (!form.employee_id || !form.employee_name || !form.item_name) {
      toast.error("يرجى تعبئة الحقول المطلوبة"); return
    }
    if (!effectiveCampaignId) { toast.error("يرجى إنشاء حملة جرد أولاً"); return }
    createItem.mutate({
      campaign_id: effectiveCampaignId,
      employee_id: form.employee_id, employee_name: form.employee_name,
      department: form.department || undefined, job_title: form.job_title || undefined,
      item_name: form.item_name, item_code: form.item_code || undefined,
      serial_number: form.serial_number || undefined, category: form.category,
      condition: form.condition, location: form.location || undefined,
      quantity: form.quantity, estimated_value: form.estimated_value,
      handover_date: form.handover_date || undefined, notes: form.notes || undefined,
      status: form.status, verified_by: form.verified_by || undefined
    }, { onSuccess: () => resetForm() })
  }

  const handleUpdateItem = () => {
    if (!editingItem) return
    const { id, created_at, updated_at, campaign_id, inventory_date, ...updates } = editingItem
    updateItem.mutate({ id, ...updates }, { onSuccess: () => setEditingItem(null) })
  }

  const handleCreateCampaign = () => {
    if (!campaignForm.name) { toast.error("يرجى إدخال اسم الحملة"); return }
    createCampaign.mutate({
      name: campaignForm.name, campaign_date: campaignForm.date, notes: campaignForm.notes || undefined
    }, {
      onSuccess: (data) => {
        setActiveCampaignId(data.id)
        setShowCampaignDialog(false)
        setCampaignForm({ name: "", date: new Date().toISOString().split("T")[0], notes: "" })
      }
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "مطابق": return "bg-emerald-100 text-emerald-800"
      case "مفقود": return "bg-red-100 text-red-800"
      case "تالف": return "bg-orange-100 text-orange-800"
      case "منقول": return "bg-blue-100 text-blue-800"
      default: return "bg-yellow-100 text-yellow-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "مطابق": return <CheckCircle2 className="h-4 w-4 text-emerald-600" />
      case "مفقود": return <XCircle className="h-4 w-4 text-red-600" />
      case "تالف": return <AlertTriangle className="h-4 w-4 text-orange-600" />
      default: return <Clock className="h-4 w-4 text-yellow-600" />
    }
  }

  // Install PWA prompt
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  useEffect(() => {
    const handler = (e: any) => { e.preventDefault(); setDeferredPrompt(e) }
    window.addEventListener("beforeinstallprompt", handler)


    return () => window.removeEventListener("beforeinstallprompt", handler)
  }, [])

  const installPWA = async () => {
    if (!deferredPrompt) {
      toast.info("لتثبيت التطبيق: افتح قائمة المتصفح ← 'أضف إلى الشاشة الرئيسية'")
      return
    }
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === "accepted") toast.success("تم تثبيت التطبيق بنجاح!")
    setDeferredPrompt(null)
  }

  if (loadingCampaigns) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center" dir="rtl">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <Sonner />
      
      {/* Mobile Header */}
      <header className="sticky top-0 z-50 bg-[hsl(var(--primary))] text-primary-foreground shadow-lg">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <img src={logoImg} alt="Logo" className="h-8 w-8 rounded-lg" />
            <div>
              <h1 className="text-sm font-bold">حصر وتسجيل العُهد</h1>
              <p className="text-[10px] opacity-75">{activeCampaign?.name || "لا توجد حملة"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/10" onClick={() => setShowMenu(!showMenu)}>
              {showMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Dropdown Menu */}
        <AnimatePresence>
          {showMenu && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-primary-foreground/20">
              <div className="p-3 space-y-2">
                <Select value={effectiveCampaignId} onValueChange={v => { setActiveCampaignId(v); setShowMenu(false) }}>
                  <SelectTrigger className="bg-primary-foreground/10 border-primary-foreground/20 text-primary-foreground text-xs">
                    <SelectValue placeholder="اختر حملة الجرد" />
                  </SelectTrigger>
                  <SelectContent>
                    {campaigns.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" variant="secondary" className="text-xs gap-1" onClick={() => { setShowCampaignDialog(true); setShowMenu(false) }}>
                    <Plus className="h-3 w-3" /> حملة جديدة
                  </Button>
                  <Button size="sm" variant="secondary" className="text-xs gap-1" onClick={installPWA}>
                    <Smartphone className="h-3 w-3" /> تثبيت التطبيق
                  </Button>
                  {activeCampaign?.status === "جارية" && (
                    <Button size="sm" variant="destructive" className="text-xs gap-1 col-span-2" onClick={() => { updateCampaign.mutate({ id: effectiveCampaignId, status: "مكتملة" }); setShowMenu(false) }}>
                      <Lock className="h-3 w-3" /> إقفال الحملة
                    </Button>
                  )}
                  <Button size="sm" variant="outline" className="text-xs gap-1 col-span-2" onClick={() => navigate("/")}>
                    <Home className="h-3 w-3" /> العودة للنظام الرئيسي
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Campaign Closed Banner */}
      {isCampaignClosed && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center gap-2 text-amber-800 text-xs">
          <Lock className="h-3.5 w-3.5" />
          <span>هذه الحملة مكتملة ومقفلة</span>
        </div>
      )}

      {/* Stats Bar */}
      {campaigns.length > 0 && (
        <div className="px-3 py-2 bg-muted/50 border-b overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {[
              { label: "الأصناف", value: totalItems, color: "text-primary" },
              { label: "مطابقة", value: matched, color: "text-emerald-600" },
              { label: "مفقودة", value: missing, color: "text-red-600" },
              { label: "تالفة", value: damaged, color: "text-orange-600" },
              { label: "المطابقة", value: `${matchRate}%`, color: matchRate >= 80 ? "text-emerald-600" : "text-amber-600" },
            ].map((s, i) => (
              <div key={i} className="bg-background rounded-lg px-3 py-1.5 border text-center min-w-[70px]">
                <p className={`text-base font-bold ${s.color}`}>{s.value}</p>
                <p className="text-[9px] text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="pb-20">
        {/* No Campaigns */}
        {campaigns.length === 0 && viewMode === "home" && (
          <div className="p-6 text-center space-y-4 mt-10">
            <FolderOpen className="h-16 w-16 text-muted-foreground mx-auto" />
            <h2 className="text-lg font-bold">لا توجد حملات جرد</h2>
            <p className="text-sm text-muted-foreground">ابدأ بإنشاء حملة جرد جديدة</p>
            <Button onClick={() => setShowCampaignDialog(true)} className="gap-2">
              <Plus className="h-4 w-4" /> إنشاء حملة جرد
            </Button>
          </div>
        )}

        {/* Home View */}
        {campaigns.length > 0 && viewMode === "home" && (
          <div className="p-4 space-y-4">
            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3">
              <Card className="border-primary/30 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewMode("register")}>
                <CardContent className="p-4 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                    <ClipboardList className="h-6 w-6 text-primary" />
                  </div>
                  <p className="text-sm font-bold">تسجيل عهدة</p>
                  <p className="text-[10px] text-muted-foreground">نموذج تسجيل جديد</p>
                </CardContent>
              </Card>
              <Card className="border-emerald-300/30 cursor-pointer hover:shadow-md transition-shadow" onClick={() => setViewMode("records")}>
                <CardContent className="p-4 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto">
                    <Search className="h-6 w-6 text-emerald-600" />
                  </div>
                  <p className="text-sm font-bold">السجلات</p>
                  <p className="text-[10px] text-muted-foreground">{totalItems} سجل</p>
                </CardContent>
              </Card>
            </div>

            {/* Summary Cards */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">ملخص الحملة</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">نسبة المطابقة</span>
                  <span className="text-sm font-bold">{matchRate}%</span>
                </div>
                <Progress value={matchRate} className="h-2" />
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <div className="flex items-center gap-2 text-xs"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />{matched} مطابقة</div>
                  <div className="flex items-center gap-2 text-xs"><XCircle className="h-3.5 w-3.5 text-red-600" />{missing} مفقودة</div>
                  <div className="flex items-center gap-2 text-xs"><AlertTriangle className="h-3.5 w-3.5 text-orange-600" />{damaged} تالفة</div>
                  <div className="flex items-center gap-2 text-xs"><Users className="h-3.5 w-3.5 text-primary" />{uniqueEmployees} موظف</div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Records */}
            {inventoryItems.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">آخر السجلات</CardTitle>
                    <Button variant="link" size="sm" className="text-xs h-auto p-0" onClick={() => setViewMode("records")}>
                      عرض الكل <ArrowRight className="h-3 w-3 mr-1" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {inventoryItems.slice(0, 5).map(it => (
                    <div key={it.id} className="flex items-center justify-between py-2 border-b last:border-0" onClick={() => setSelectedItem(it)}>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(it.status)}
                        <div>
                          <p className="text-xs font-medium">{it.item_name}</p>
                          <p className="text-[10px] text-muted-foreground">{it.employee_name}</p>
                        </div>
                      </div>
                      <Badge className={`${getStatusColor(it.status)} text-[9px]`}>{it.status}</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Register View */}
        {viewMode === "register" && (
          <div className="p-4 space-y-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-primary" /> بيانات الموظف
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px]">رقم الموظف *</Label>
                    <Input placeholder="EMP-001" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">الاسم *</Label>
                    <Input placeholder="الاسم الكامل" value={form.employee_name} onChange={e => setForm(f => ({ ...f, employee_name: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px]">القسم</Label>
                    <Select value={form.department} onValueChange={v => setForm(f => ({ ...f, department: v }))} disabled={isCampaignClosed}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="القسم" /></SelectTrigger>
                      <SelectContent>{departments.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">المسمى الوظيفي</Label>
                    <Input placeholder="المسمى" value={form.job_title} onChange={e => setForm(f => ({ ...f, job_title: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Package className="h-4 w-4 text-primary" /> بيانات العهدة
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-[10px]">اسم الصنف *</Label>
                  <Input placeholder="مثال: لابتوب Dell" value={form.item_name} onChange={e => setForm(f => ({ ...f, item_name: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px]">كود الصنف</Label>
                    <Input placeholder="AST-0001" value={form.item_code} onChange={e => setForm(f => ({ ...f, item_code: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">الرقم التسلسلي</Label>
                    <Input placeholder="S/N" value={form.serial_number} onChange={e => setForm(f => ({ ...f, serial_number: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px]">الفئة</Label>
                    <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))} disabled={isCampaignClosed}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">الحالة</Label>
                    <Select value={form.condition} onValueChange={v => setForm(f => ({ ...f, condition: v }))} disabled={isCampaignClosed}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px]">الموقع</Label>
                    <Input placeholder="المكان" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">الكمية</Label>
                    <Input type="number" min={1} value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: parseInt(e.target.value) || 1 }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">القيمة (ر.س)</Label>
                    <Input type="number" min={0} value={form.estimated_value} onChange={e => setForm(f => ({ ...f, estimated_value: parseFloat(e.target.value) || 0 }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <ScanLine className="h-4 w-4 text-primary" /> نتيجة الجرد
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-[10px]">النتيجة</Label>
                    <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))} disabled={isCampaignClosed}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="مطابق">✅ مطابق</SelectItem>
                        <SelectItem value="مفقود">❌ مفقود</SelectItem>
                        <SelectItem value="تالف">⚠️ تالف</SelectItem>
                        <SelectItem value="منقول">🔄 منقول</SelectItem>
                        <SelectItem value="بانتظار التحقق">⏳ بانتظار</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">المحقق</Label>
                    <Input placeholder="اسم المسؤول" value={form.verified_by} onChange={e => setForm(f => ({ ...f, verified_by: e.target.value }))} disabled={isCampaignClosed} className="h-9 text-xs" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px]">ملاحظات</Label>
                  <Textarea placeholder="ملاحظات إضافية..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} disabled={isCampaignClosed} rows={2} className="text-xs" />
                </div>
                <Button onClick={handleAddItem} className="w-full gap-2" disabled={isCampaignClosed || createItem.isPending}>
                  {createItem.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  تسجيل العهدة
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Records View */}
        {viewMode === "records" && (
          <div className="p-4 space-y-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-xs" />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[110px] h-9 text-xs"><SelectValue placeholder="الحالة" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">الكل</SelectItem>
                  {statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {loadingItems ? (
              <div className="flex justify-center py-12"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">لا توجد سجلات</div>
            ) : (
              <div className="space-y-2">
                {filteredItems.map(it => (
                  <motion.div key={it.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedItem(it)}>
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-2">
                            {getStatusIcon(it.status)}
                            <div>
                              <p className="text-xs font-bold">{it.item_name}</p>
                              <p className="text-[10px] text-muted-foreground">{it.employee_name} — {it.department || "بدون قسم"}</p>
                              <p className="text-[10px] text-muted-foreground font-mono">{it.item_code || "بدون كود"} • {it.serial_number || "بدون S/N"}</p>
                            </div>
                          </div>
                          <div className="text-left">
                            <Badge className={`${getStatusColor(it.status)} text-[8px]`}>{it.status}</Badge>
                            <p className="text-[9px] text-muted-foreground mt-1">{it.inventory_date}</p>
                          </div>
                        </div>
                        {!isCampaignClosed && (
                          <div className="flex gap-1 mt-2 pt-2 border-t">
                            <Button size="sm" variant="ghost" className="h-6 text-[10px] flex-1" onClick={e => { e.stopPropagation(); setEditingItem({ ...it }) }}>
                              <Edit className="h-3 w-3 ml-1" /> تعديل
                            </Button>
                            <Button size="sm" variant="ghost" className="h-6 text-[10px] flex-1 text-destructive" onClick={e => { e.stopPropagation(); deleteItem.mutate(it.id) }}>
                              <Trash2 className="h-3 w-3 ml-1" /> حذف
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-background border-t shadow-lg z-50">
        <div className="flex justify-around py-2">
          {[
            { mode: "home" as ViewMode, icon: Home, label: "الرئيسية" },
            { mode: "register" as ViewMode, icon: ClipboardList, label: "تسجيل" },
            { mode: "records" as ViewMode, icon: Search, label: "السجلات" },
          ].map(nav => (
            <button key={nav.mode} onClick={() => setViewMode(nav.mode)}
              className={`flex flex-col items-center gap-0.5 px-4 py-1 rounded-lg transition-colors ${viewMode === nav.mode ? "text-primary" : "text-muted-foreground"}`}>
              <nav.icon className={`h-5 w-5 ${viewMode === nav.mode ? "text-primary" : ""}`} />
              <span className="text-[10px] font-medium">{nav.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Item Detail Sheet */}
      <Sheet open={!!selectedItem} onOpenChange={() => setSelectedItem(null)}>
        <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl overflow-y-auto">
          {selectedItem && (
            <div className="space-y-4 pb-6">
              <SheetHeader>
                <SheetTitle className="text-right text-sm flex items-center gap-2">
                  {getStatusIcon(selectedItem.status)} تفاصيل العهدة
                </SheetTitle>
              </SheetHeader>
              <div className="space-y-3">
                <Card className="bg-muted/30">
                  <CardContent className="p-3 space-y-2">
                    <h4 className="text-xs font-bold text-primary">بيانات الموظف</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div><p className="text-[9px] text-muted-foreground">رقم الموظف</p><p className="text-xs font-mono font-bold">{selectedItem.employee_id}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">الاسم</p><p className="text-xs font-bold">{selectedItem.employee_name}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">القسم</p><p className="text-xs">{selectedItem.department || "—"}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">المسمى</p><p className="text-xs">{selectedItem.job_title || "—"}</p></div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="p-3 space-y-2">
                    <h4 className="text-xs font-bold text-primary">بيانات العهدة</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div><p className="text-[9px] text-muted-foreground">الصنف</p><p className="text-xs font-bold">{selectedItem.item_name}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">الكود</p><p className="text-xs font-mono">{selectedItem.item_code || "—"}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">S/N</p><p className="text-xs font-mono">{selectedItem.serial_number || "—"}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">الفئة</p><p className="text-xs">{selectedItem.category || "—"}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">الحالة</p><p className="text-xs">{selectedItem.condition || "—"}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">الموقع</p><p className="text-xs">{selectedItem.location || "—"}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">الكمية</p><p className="text-xs">{selectedItem.quantity}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">القيمة</p><p className="text-xs">{(selectedItem.estimated_value || 0).toLocaleString()} ر.س</p></div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-muted/30">
                  <CardContent className="p-3 space-y-2">
                    <h4 className="text-xs font-bold text-primary">نتيجة الجرد</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div><p className="text-[9px] text-muted-foreground">النتيجة</p><Badge className={`${getStatusColor(selectedItem.status)} text-[9px]`}>{selectedItem.status}</Badge></div>
                      <div><p className="text-[9px] text-muted-foreground">تاريخ الجرد</p><p className="text-xs">{selectedItem.inventory_date}</p></div>
                      <div><p className="text-[9px] text-muted-foreground">المحقق</p><p className="text-xs">{selectedItem.verified_by || "—"}</p></div>
                    </div>
                    {selectedItem.notes && (
                      <div className="pt-1"><p className="text-[9px] text-muted-foreground">ملاحظات</p><p className="text-xs">{selectedItem.notes}</p></div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* Edit Dialog */}
      <Dialog open={!!editingItem} onOpenChange={() => setEditingItem(null)}>
        <DialogContent className="max-w-[95vw] rounded-xl">
          <DialogHeader><DialogTitle className="text-right text-sm">تعديل السجل</DialogTitle></DialogHeader>
          {editingItem && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1"><Label className="text-[10px]">الاسم</Label><Input value={editingItem.employee_name} onChange={e => setEditingItem({ ...editingItem, employee_name: e.target.value })} className="h-9 text-xs" /></div>
                <div className="space-y-1"><Label className="text-[10px]">الصنف</Label><Input value={editingItem.item_name} onChange={e => setEditingItem({ ...editingItem, item_name: e.target.value })} className="h-9 text-xs" /></div>
                <div className="space-y-1"><Label className="text-[10px]">النتيجة</Label>
                  <Select value={editingItem.status} onValueChange={v => setEditingItem({ ...editingItem, status: v })}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1"><Label className="text-[10px]">الحالة</Label>
                  <Select value={editingItem.condition || "جيد"} onValueChange={v => setEditingItem({ ...editingItem, condition: v })}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1"><Label className="text-[10px]">ملاحظات</Label><Textarea value={editingItem.notes || ""} onChange={e => setEditingItem({ ...editingItem, notes: e.target.value })} rows={2} className="text-xs" /></div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditingItem(null)}>إلغاء</Button>
            <Button size="sm" onClick={handleUpdateItem} disabled={updateItem.isPending} className="gap-1">
              {updateItem.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />} حفظ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* New Campaign Dialog */}
      <Dialog open={showCampaignDialog} onOpenChange={setShowCampaignDialog}>
        <DialogContent className="max-w-[95vw] rounded-xl">
          <DialogHeader><DialogTitle className="text-right text-sm">حملة جرد جديدة</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1"><Label className="text-[10px]">اسم الحملة *</Label><Input placeholder="جرد الربع الثاني..." value={campaignForm.name} onChange={e => setCampaignForm(f => ({ ...f, name: e.target.value }))} className="h-9 text-xs" /></div>
            <div className="space-y-1"><Label className="text-[10px]">التاريخ</Label><Input type="date" value={campaignForm.date} onChange={e => setCampaignForm(f => ({ ...f, date: e.target.value }))} className="h-9 text-xs" /></div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowCampaignDialog(false)}>إلغاء</Button>
            <Button size="sm" onClick={handleCreateCampaign} disabled={createCampaign.isPending} className="gap-1">
              {createCampaign.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />} إنشاء
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    )
}

export default FieldInventoryApp
