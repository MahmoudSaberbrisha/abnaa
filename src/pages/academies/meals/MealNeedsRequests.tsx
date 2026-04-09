import { useState, useMemo } from "react"
import { format } from "date-fns"
import { WorkflowMapButton } from "@/components/WorkflowMapButton"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { FormTabs } from "@/components/ui/form-tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Users, Search, Plus, Eye, Printer, CheckCircle2, Send, FileText,
  AlertTriangle, Clock, Calendar as CalendarIcon, ClipboardList, Package,
  Building2, UtensilsCrossed, ArrowLeft, BarChart3, Lightbulb, TrendingUp} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAcademyMealNeeds } from "@/hooks/useAcademyMeals"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// ─── Academy student data ───
const academyStudentData = [
  { name: "أكاديمية البنين", totalStudents: 130, presentToday: 120, absentToday: 10 },
  { name: "أكاديمية البنات", totalStudents: 105, presentToday: 95, absentToday: 10 },
]

// ─── Workflow ───
const needsWorkflow = [
  { key: "estimate", label: "تقدير الاحتياج", responsible: "مشرف الأكاديمية" },
  { key: "review", label: "مراجعة الطلب", responsible: "مسؤول التشغيل" },
  { key: "approve", label: "اعتماد الطلب", responsible: "مدير القسم" },
  { key: "notify", label: "مخاطبة المورد", responsible: "مسؤول التشغيل" },
  { key: "confirm", label: "تأكيد التوريد", responsible: "شركة التغذية" },
  { key: "handoff", label: "الانتقال للاستلام", responsible: "المشرف الميداني" },
]

// ─── Types ───
type NeedRequest = {
  id: string
  date: string
  mealItems: string[]
  academies: { name: string; students: number; present: number; absent: number; reserve: number; total: number }[]
  totalMeals: number
  supplier: string
  status: string
  requestedBy: string
  approvedBy: string
  supplierNotifiedAt: string
  supplierConfirmedAt: string
  specialNotes: string
  createdAt: string
}

const statusColor = (s: string) => {
  const map: Record<string, string> = {
    "مسودة": "bg-slate-100 text-slate-700",
    "بانتظار الاعتماد": "bg-amber-100 text-amber-700",
    "معتمد": "bg-blue-100 text-blue-700",
    "تم مخاطبة المورد": "bg-indigo-100 text-indigo-700",
    "مؤكد من المورد": "bg-emerald-100 text-emerald-700",
    "جاهز للاستلام": "bg-primary/10 text-primary",
    "مرتبط باستلام": "bg-emerald-100 text-emerald-700",
  }
  return map[s] || "bg-muted text-muted-foreground"
}

// ─── Data loaded from DB via hook ───

export default function MealNeedsRequests() {
  const navigate = useNavigate()
  const { needs: dbNeeds, updateNeed: updateNeedMut, createNeed: createNeedMut } = useAcademyMealNeeds()
  const requests: NeedRequest[] = useMemo(() => dbNeeds.map(n => ({
    id: n.id, date: n.date, mealItems: n.meal_description ? n.meal_description.split("، ") : [],
    academies: [{ name: n.academy, students: n.students_count || 0, present: n.students_count || 0, absent: 0, reserve: Math.ceil((n.students_count || 0) * (n.reserve_percent || 5) / 100), total: n.total_quantity || 0 }],
    totalMeals: n.total_quantity || 0, supplier: n.supplier || "",
    status: n.status || "مسودة", requestedBy: n.requested_by || "", approvedBy: n.approved_by || "",
    supplierNotifiedAt: "", supplierConfirmedAt: "",
    specialNotes: n.notes || "", createdAt: n.created_at || "",
  })), [dbNeeds])
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("all")
  const [selected, setSelected] = useState<NeedRequest | null>(null)
  const [showNew, setShowNew] = useState(false)
  const [tabFilter, setTabFilter] = useState("all")
  const [selectedAcademies, setSelectedAcademies] = useState<string[]>(academyStudentData.map(a => a.name))
  const [newMealItems, setNewMealItems] = useState<string[]>([])
  const [newMealItemInput, setNewMealItemInput] = useState("")

  const addMealItem = () => {
    const item = newMealItemInput.trim()
    if (!item) return
    if (newMealItems.includes(item)) { toast.error("هذا الصنف مضاف مسبقاً"); return }
    setNewMealItems(prev => [...prev, item])
    setNewMealItemInput("")
  }
  const removeMealItem = (item: string) => setNewMealItems(prev => prev.filter(i => i !== item))

  const toggleAcademy = (name: string) => {
    setSelectedAcademies(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name])
  }
  const filteredAcademyData = academyStudentData.filter(a => selectedAcademies.includes(a.name))

  const filtered = useMemo(() => requests.filter(r => {
    if (search && !r.id.includes(search) && !r.supplier.includes(search) && !r.date.includes(search)) return false
    if (tabFilter !== "all" && r.status !== tabFilter) return false
    return true
  }), [requests, search, tabFilter])

  const stats = useMemo(() => ({
    total: requests.length,
    draft: requests.filter(r => r.status === "مسودة").length,
    pending: requests.filter(r => r.status === "بانتظار الاعتماد").length,
    confirmed: requests.filter(r => r.status === "مؤكد من المورد" || r.status === "جاهز للاستلام").length,
    totalMeals: requests.reduce((s, r) => s + r.totalMeals, 0),
  }), [requests])

  const handleApprove = (r: NeedRequest) => {
    updateNeedMut.mutate({ id: r.id, status: "معتمد", approved_by: "أحمد السالم" })
  }

  const handleNotifySupplier = (r: NeedRequest) => {
    if (r.status !== "معتمد") { toast.error("يجب اعتماد الطلب أولاً"); return }
    updateNeedMut.mutate({ id: r.id, status: "تم مخاطبة المورد" })
  }

  const handleSupplierConfirm = (r: NeedRequest) => {
    updateNeedMut.mutate({ id: r.id, status: "مؤكد من المورد" })
  }

  const handleMoveToDelivery = (r: NeedRequest) => {
    updateNeedMut.mutate({ id: r.id, status: "جاهز للاستلام" })
    toast.success(`الطلب جاهز للاستلام — يمكنك الانتقال لصفحة الاستلام`)
  }

  const handlePrint = (r: NeedRequest) => {
    const rows = r.academies.map(a =>
      `<tr><td>${a.name}</td><td>${a.students}</td><td>${a.present}</td><td>${a.absent}</td><td>${a.reserve}</td><td><strong>${a.total}</strong></td></tr>`
    ).join("")
    const html = `<!DOCTYPE html><html dir="rtl"><head><meta charset="utf-8"><title>طلب احتياج وجبات - ${r.id}</title>
    <style>body{font-family:'Segoe UI',Tahoma,sans-serif;padding:40px;direction:rtl}
    h1{color:#1a5632;border-bottom:3px solid #d4af37;padding-bottom:10px}
    table{width:100%;border-collapse:collapse;margin-top:20px}
    th,td{border:1px solid #ddd;padding:10px;text-align:right}
    th{background:#f0f9f0;font-weight:bold}
    .header{display:flex;justify-content:space-between;align-items:center}
    .logo{font-size:24px;font-weight:bold;color:#1a5632}
    .form-code{background:#f0f9f0;padding:4px 12px;border-radius:4px;font-size:12px;color:#1a5632}
    .summary{background:#f0f9f0;border-radius:8px;padding:15px;margin-top:15px}
    @media print{body{padding:20px}}</style></head>
    <body>
    <div class="header"><span class="logo">جمعية أبناء الخيرية</span><div><span class="form-code">AC-ML-00</span><br/><span style="color:#666;font-size:13px">${new Date().toLocaleDateString("ar-SA")}</span></div></div>
    <h1>طلب احتياج وجبات يومي - ${r.id}</h1>
    <table><tr><th>التاريخ</th><td>${r.date}</td><th>وصف الوجبة</th><td>${r.mealItems.join("، ")}</td></tr>
    <tr><th>المورد</th><td>${r.supplier}</td><th>الحالة</th><td>${r.status}</td></tr>
    <tr><th>مُعد الطلب</th><td>${r.requestedBy}</td><th>المعتمد</th><td>${r.approvedBy || "—"}</td></tr></table>
    <h2 style="margin-top:25px">تفاصيل الاحتياج</h2>
    <table><tr><th>الأكاديمية</th><th>إجمالي الطلاب</th><th>الحضور</th><th>الغياب</th><th>احتياط 5%</th><th>الإجمالي</th></tr>${rows}
    <tr style="background:#f0f9f0;font-weight:bold"><td>الإجمالي</td><td>${r.academies.reduce((s, a) => s + a.students, 0)}</td><td>${r.academies.reduce((s, a) => s + a.present, 0)}</td><td>${r.academies.reduce((s, a) => s + a.absent, 0)}</td><td>${r.academies.reduce((s, a) => s + a.reserve, 0)}</td><td>${r.totalMeals}</td></tr></table>
    <div class="summary"><strong>إجمالي الوجبات المطلوبة: ${r.totalMeals} وجبة</strong></div>
    ${r.specialNotes ? `<div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:12px;margin-top:15px"><strong>ملاحظات خاصة:</strong> ${r.specialNotes}</div>` : ""}
    <div style="margin-top:40px;display:flex;justify-content:space-between">
    <div style="text-align:center"><div style="border-top:1px solid #999;width:150px;margin-top:40px;padding-top:5px">توقيع مُعد الطلب</div></div>
    <div style="text-align:center"><div style="border-top:1px solid #999;width:150px;margin-top:40px;padding-top:5px">توقيع المعتمد</div></div>
    <div style="text-align:center"><div style="border-top:1px solid #999;width:150px;margin-top:40px;padding-top:5px">توقيع مدير التشغيل</div></div>
    </div></body></html>`
    const w = window.open("", "_blank")
    if (w) { w.document.write(html); w.document.close(); w.print() }
  }

  const handleSaveNew = () => {
    if (selectedAcademies.length === 0) { toast.error("يرجى اختيار أكاديمية واحدة على الأقل"); return }
    if (newMealItems.length === 0) { toast.error("يرجى إضافة صنف واحد على الأقل لوصف الوجبة"); return }
    const totalPresent = filteredAcademyData.reduce((s, a) => s + a.presentToday, 0)
    const totalReserve = filteredAcademyData.reduce((s, a) => s + Math.ceil(a.presentToday * 0.05), 0)
    createNeedMut.mutate({
      request_number: `MNR-${String(requests.length + 1).padStart(3, "0")}`,
      date: format(new Date(), "yyyy-MM-dd"),
      academy: selectedAcademies[0],
      meal_description: newMealItems.join("، "),
      students_count: totalPresent,
      reserve_percent: 5,
      total_quantity: totalPresent + totalReserve,
      supplier: "شركة الغذاء المتكامل",
      status: "مسودة",
      requested_by: "محمد العلي",
    })
    setShowNew(false)
    setNewMealItems([])
    setNewMealItemInput("")
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "تحليل شامل", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات الأكاديميات" },
    { id: "performance", label: "تحليل الأداء", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل مؤشرات أداء العمليات" },
    { id: "recommendations", label: "توصيات ذكية", icon: Lightbulb, color: "text-amber-500", bgColor: "bg-amber-500/10", prompt: "قدم توصيات لتحسين العمليات" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات طلبات الوجبات`



  return (
    <Layout title="طلبات احتياج الوجبات" subtitle="تقدير الاحتياج اليومي ومخاطبة المورد قبل التوريد">
      <div className="space-y-5" dir="rtl">
        <WorkflowMapButton title="خريطة تدفق طلب الاحتياج (AC-ML-00)" stages={needsWorkflow} />

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard title="إجمالي الطلبات" value={stats.total} icon={ClipboardList} variant="sky" subtitle="جميع الطلبات" unit="طلب" />
          <StatCard title="بانتظار الاعتماد" value={stats.pending} icon={Clock} variant="amber" subtitle="تحتاج موافقة" unit="طلب" />
          <StatCard title="مؤكد من المورد" value={stats.confirmed} icon={CheckCircle2} variant="emerald" subtitle="جاهزة للتوريد" unit="طلب" />
          <StatCard title="إجمالي الوجبات" value={stats.totalMeals} icon={UtensilsCrossed} variant="green" subtitle="مطلوبة" unit="وجبة" />
        </div>

        {/* Filters */}
        <Card className="shadow-sm">
          <CardContent className="py-3 px-4">
            <div className="grid grid-cols-[auto_1fr] items-center gap-3" dir="rtl">
              <div className="relative min-w-[200px]">
                <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالرقم أو المورد أو التاريخ..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 h-9 text-sm" />
              </div>
              <Tabs value={tabFilter} onValueChange={setTabFilter} dir="rtl">
                <TabsList className="grid grid-cols-4" dir="rtl">
                  <TabsTrigger value="مؤكد من المورد" className="text-xs">مؤكد <Badge variant="secondary" className="mr-1 text-[10px] px-1.5">{stats.confirmed}</Badge></TabsTrigger>
                  <TabsTrigger value="بانتظار الاعتماد" className="text-xs">بانتظار الاعتماد <Badge variant="secondary" className="mr-1 text-[10px] px-1.5">{stats.pending}</Badge></TabsTrigger>
                  <TabsTrigger value="مسودة" className="text-xs">مسودة <Badge variant="secondary" className="mr-1 text-[10px] px-1.5">{stats.draft}</Badge></TabsTrigger>
                  <TabsTrigger value="all" className="text-xs">الكل <Badge variant="secondary" className="mr-1 text-[10px] px-1.5">{requests.length}</Badge></TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardContent>
        </Card>

        {/* Main Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2"><ClipboardList className="h-5 w-5 text-primary" /> سجل طلبات الاحتياج</CardTitle>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => navigate("/academies/meals/deliveries")} className="gap-1">
                  <ArrowLeft className="h-3.5 w-3.5" /> الانتقال للاستلام
                </Button>
                <Button size="sm" onClick={() => setShowNew(true)} className="gap-1"><Plus className="h-3.5 w-3.5" /> طلب احتياج جديد</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>الرقم</TableHead>
                   <TableHead>التاريخ</TableHead>
                    <TableHead>وصف الوجبة</TableHead>
                  <TableHead>المورد</TableHead>
                  <TableHead>الوجبات المطلوبة</TableHead>
                  <TableHead>مُعد الطلب</TableHead>
                  <TableHead>الحالة</TableHead>
                  <TableHead>إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs">{r.id}</TableCell>
                    <TableCell className="font-mono text-xs">{r.date}</TableCell>
                    <TableCell><div className="flex flex-wrap gap-1">{r.mealItems.map(item => <Badge key={item} variant="outline" className="text-[10px]">{item}</Badge>)}</div></TableCell>
                    <TableCell>{r.supplier}</TableCell>
                    <TableCell><Badge variant="outline" className="font-mono">{r.totalMeals} وجبة</Badge></TableCell>
                    <TableCell>{r.requestedBy}</TableCell>
                    <TableCell><Badge className={statusColor(r.status)}>{r.status}</Badge></TableCell>
                    <TableCell>
                      <RowActionsMenu
                        onView={() => setSelected(r)}
                        onPrint={() => handlePrint(r)}
                        extraActions={[
                          ...(r.status === "مسودة" || r.status === "بانتظار الاعتماد" ? [
                            { label: "اعتماد", icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, onClick: () => handleApprove(r) },
                          ] : []),
                          ...(r.status === "معتمد" ? [
                            { label: "مخاطبة المورد", icon: <Send className="h-4 w-4 text-blue-500" />, onClick: () => handleNotifySupplier(r) },
                          ] : []),
                          ...(r.status === "تم مخاطبة المورد" ? [
                            { label: "تأكيد المورد", icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, onClick: () => handleSupplierConfirm(r) },
                          ] : []),
                          ...(r.status === "مؤكد من المورد" ? [
                            { label: "جاهز للاستلام", icon: <Package className="h-4 w-4 text-primary" />, onClick: () => handleMoveToDelivery(r) },
                          ] : []),
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Detail Sheet */}
        <Sheet open={!!selected} onOpenChange={() => setSelected(null)}>
          <SheetContent side="left" className="w-[480px] sm:w-[540px]">
            <SheetHeader><SheetTitle className="text-right pt-4">تفاصيل طلب الاحتياج {selected?.id}</SheetTitle></SheetHeader>
            {selected && (
              <ScrollArea className="h-[calc(100vh-120px)] mt-4" dir="ltr">
                <div className="space-y-4 px-1" dir="rtl">
                  {/* Status Timeline */}
                  <div className="flex items-center gap-1 flex-wrap">
                    {needsWorkflow.map((step, i) => {
                      const stepStatuses: Record<string, number> = {
                        "مسودة": 0, "بانتظار الاعتماد": 0,
                        "معتمد": 2, "تم مخاطبة المورد": 3,
                        "مؤكد من المورد": 4, "جاهز للاستلام": 5, "مرتبط باستلام": 5,
                      }
                      const currentStep = stepStatuses[selected.status] ?? 0
                      const isActive = i <= currentStep
                      return (
                        <div key={step.key} className="flex items-center gap-1">
                          <div className={cn(
                            "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold",
                            isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                          )}>{i + 1}</div>
                          <span className={cn("text-[10px]", isActive ? "text-foreground font-medium" : "text-muted-foreground")}>{step.label}</span>
                          {i < needsWorkflow.length - 1 && <div className={cn("w-4 h-0.5", isActive ? "bg-primary" : "bg-border")} />}
                        </div>
                      )
                    })}
                  </div>

                  <Separator />

                  {[
                    ["رقم الطلب", selected.id],
                    ["التاريخ", selected.date],
                    ["وصف الوجبة", selected.mealItems.join("، ")],
                    ["المورد", selected.supplier],
                    ["إجمالي الوجبات", `${selected.totalMeals} وجبة`],
                    ["مُعد الطلب", selected.requestedBy],
                    ["المعتمد", selected.approvedBy || "—"],
                    ["تاريخ مخاطبة المورد", selected.supplierNotifiedAt || "—"],
                    ["تاريخ تأكيد المورد", selected.supplierConfirmedAt || "—"],
                    ["الحالة", selected.status],
                  ].map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b pb-2">
                      <span className="text-sm text-muted-foreground">{k}</span>
                      <span className="text-sm font-medium">{v}</span>
                    </div>
                  ))}

                  <Separator />
                  <div className="text-sm font-semibold flex items-center gap-2"><Building2 className="h-4 w-4 text-primary" /> تفاصيل الاحتياج بالأكاديمية</div>

                  <div className="rounded-lg border overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/50">
                          <TableHead className="text-xs">الأكاديمية</TableHead>
                          <TableHead className="text-xs text-center">الطلاب</TableHead>
                          <TableHead className="text-xs text-center">حضور</TableHead>
                          <TableHead className="text-xs text-center">غياب</TableHead>
                          <TableHead className="text-xs text-center">احتياط</TableHead>
                          <TableHead className="text-xs text-center font-bold">الإجمالي</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {selected.academies.map(a => (
                          <TableRow key={a.name}>
                            <TableCell className="text-sm">{a.name}</TableCell>
                            <TableCell className="text-center font-mono text-sm">{a.students}</TableCell>
                            <TableCell className="text-center font-mono text-sm text-emerald-600">{a.present}</TableCell>
                            <TableCell className="text-center font-mono text-sm text-rose-500">{a.absent}</TableCell>
                            <TableCell className="text-center font-mono text-sm text-amber-600">+{a.reserve}</TableCell>
                            <TableCell className="text-center font-mono text-sm font-bold text-primary">{a.total}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {selected.specialNotes && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg text-sm">
                      <AlertTriangle className="h-4 w-4 text-amber-500 inline me-1" />{selected.specialNotes}
                    </div>
                  )}

                  <Separator />
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(selected.status === "مسودة" || selected.status === "بانتظار الاعتماد") && (
                      <Button size="sm" className="flex-1 gap-1" onClick={() => { handleApprove(selected); setSelected(null) }}>
                        <CheckCircle2 className="h-4 w-4" /> اعتماد
                      </Button>
                    )}
                    {selected.status === "معتمد" && (
                      <Button size="sm" className="flex-1 gap-1" onClick={() => { handleNotifySupplier(selected); setSelected(null) }}>
                        <Send className="h-4 w-4" /> مخاطبة المورد
                      </Button>
                    )}
                    {selected.status === "تم مخاطبة المورد" && (
                      <Button size="sm" className="flex-1 gap-1" onClick={() => { handleSupplierConfirm(selected); setSelected(null) }}>
                        <CheckCircle2 className="h-4 w-4" /> تأكيد المورد
                      </Button>
                    )}
                    {selected.status === "مؤكد من المورد" && (
                      <Button size="sm" className="flex-1 gap-1" onClick={() => { handleMoveToDelivery(selected); setSelected(null) }}>
                        <Package className="h-4 w-4" /> جاهز للاستلام
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => handlePrint(selected)}>
                      <Printer className="h-4 w-4" /> طباعة
                    </Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </SheetContent>
        </Sheet>

        {/* New Request Dialog */}
        <Dialog open={showNew} onOpenChange={setShowNew}>
          <DialogContent className="max-w-2xl" dir="rtl">
            <DialogHeader className="dialog-header-brand"><DialogTitle className="flex items-center gap-2"><ClipboardList className="h-5 w-5" /> طلب احتياج وجبات جديد</DialogTitle></DialogHeader>
            <Tabs defaultValue="estimation" className="w-full" dir="rtl">
              <FormTabs
                tabs={[
                  { id: "estimation", label: "تقدير الاحتياج", icon: Users },
                  { id: "details", label: "تفاصيل الطلب", icon: FileText },
                ]}
                activeTab={"estimation"}
                onTabChange={() => {}}
              />

              <TabsContent value="estimation">
                <div className="overflow-y-auto max-h-[calc(90vh-320px)]" dir="rtl">
                  <div className="space-y-4 p-1">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label>التاريخ</Label>
                        <Input type="date" defaultValue={format(new Date(), "yyyy-MM-dd")} />
                      </div>
                      <div>
                        <Label className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-primary" /> اختيار الأكاديميات</Label>
                        <div className="flex flex-wrap gap-3 p-2.5 rounded-md border bg-muted/30 mt-1">
                          {academyStudentData.map(a => (
                            <label key={a.name} className="flex items-center gap-2 cursor-pointer select-none">
                              <Checkbox
                                checked={selectedAcademies.includes(a.name)}
                                onCheckedChange={() => toggleAcademy(a.name)}
                              />
                              <span className="text-sm">{a.name}</span>
                              <Badge variant="outline" className="text-[10px] px-1.5">{a.totalStudents} طالب</Badge>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>

                    <Separator />
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground"><UtensilsCrossed className="h-4 w-4 text-primary" /> وصف الوجبة (الأصناف)</div>
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-2 p-3 rounded-lg border bg-muted/30">
                        {[
                          "أرز بالدجاج", "أرز باللحم", "كبسة", "مندي", "برياني",
                          "ساندويش شاورما", "ساندويش فلافل", "برجر", "بيتزا",
                          "فطائر", "كرواسون", "معجنات",
                          "سلطة خضراء", "سلطة فواكه",
                          "عصير طبيعي", "ماء", "لبن",
                          "حلا", "كيك", "فواكه طازجة",
                        ].map(item => (
                          <label key={item} className="flex items-center gap-1.5 cursor-pointer select-none">
                            <Checkbox
                              checked={newMealItems.includes(item)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setNewMealItems(prev => [...prev, item])
                                } else {
                                  setNewMealItems(prev => prev.filter(i => i !== item))
                                }
                              }}
                            />
                            <span className="text-sm">{item}</span>
                          </label>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Input
                          placeholder="أضف صنف آخر غير مدرج..."
                          value={newMealItemInput}
                          onChange={e => setNewMealItemInput(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addMealItem() } }}
                          className="flex-1"
                        />
                        <Button type="button" size="sm" variant="outline" onClick={addMealItem} className="gap-1 shrink-0">
                          <Plus className="h-3.5 w-3.5" /> إضافة
                        </Button>
                      </div>
                      {newMealItems.length > 0 && (
                        <div className="p-2 rounded-lg border border-primary/20 bg-primary/5">
                          <p className="text-xs text-muted-foreground mb-1.5">الأصناف المختارة ({newMealItems.length}):</p>
                          <div className="flex flex-wrap gap-1.5">
                            {newMealItems.map(item => (
                              <Badge key={item} variant="secondary" className="gap-1 text-xs px-2 py-1">
                                {item}
                                <button type="button" onClick={() => removeMealItem(item)} className="mr-0.5 hover:text-destructive transition-colors">✕</button>
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {newMealItems.length === 0 && (
                        <p className="text-xs text-muted-foreground">لم يتم اختيار أصناف بعد</p>
                      )}
                    </div>

                    {selectedAcademies.length > 0 && <>
                    <div className="flex items-center gap-2 text-sm font-semibold text-foreground"><Users className="h-4 w-4 text-primary" /> تقدير الاحتياج بناءً على أعداد الطلاب</div>

                    <div className="rounded-lg border overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead className="text-xs">الأكاديمية</TableHead>
                            <TableHead className="text-xs text-center">إجمالي الطلاب</TableHead>
                            <TableHead className="text-xs text-center">الحضور المتوقع</TableHead>
                            <TableHead className="text-xs text-center">الغياب</TableHead>
                            <TableHead className="text-xs text-center">احتياط (5%)</TableHead>
                            <TableHead className="text-xs text-center font-bold">الإجمالي</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredAcademyData.map(a => {
                            const reserve = Math.ceil(a.presentToday * 0.05)
                            const total = a.presentToday + reserve
                            return (
                              <TableRow key={a.name}>
                                <TableCell className="text-sm font-medium">{a.name}</TableCell>
                                <TableCell className="text-center font-mono text-sm">{a.totalStudents}</TableCell>
                                <TableCell className="text-center font-mono text-sm text-emerald-600">{a.presentToday}</TableCell>
                                <TableCell className="text-center font-mono text-sm text-rose-500">{a.absentToday}</TableCell>
                                <TableCell className="text-center font-mono text-sm text-amber-600">+{reserve}</TableCell>
                                <TableCell className="text-center font-mono text-sm font-bold text-primary">{total}</TableCell>
                              </TableRow>
                            )
                          })}
                          <TableRow className="bg-muted/30 font-bold">
                            <TableCell>الإجمالي</TableCell>
                            <TableCell className="text-center font-mono">{filteredAcademyData.reduce((s, a) => s + a.totalStudents, 0)}</TableCell>
                            <TableCell className="text-center font-mono text-emerald-600">{filteredAcademyData.reduce((s, a) => s + a.presentToday, 0)}</TableCell>
                            <TableCell className="text-center font-mono text-rose-500">{filteredAcademyData.reduce((s, a) => s + a.absentToday, 0)}</TableCell>
                            <TableCell className="text-center font-mono text-amber-600">+{filteredAcademyData.reduce((s, a) => s + Math.ceil(a.presentToday * 0.05), 0)}</TableCell>
                            <TableCell className="text-center font-mono font-bold text-primary">{filteredAcademyData.reduce((s, a) => s + a.presentToday + Math.ceil(a.presentToday * 0.05), 0)}</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>

                    <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 text-sm space-y-1">
                      <div className="flex items-center gap-2 font-semibold text-primary"><Package className="h-4 w-4" /> ملخص الاحتياج</div>
                      <p className="text-muted-foreground">الأكاديميات المختارة: <strong className="text-foreground">{selectedAcademies.length}</strong> — إجمالي الوجبات المطلوبة: <strong className="text-foreground">{filteredAcademyData.reduce((s, a) => s + a.presentToday + Math.ceil(a.presentToday * 0.05), 0)} وجبة</strong> (شامل احتياط 5%)</p>
                    </div>
                    </>}
                    {selectedAcademies.length === 0 && (
                      <div className="p-4 text-center text-sm text-muted-foreground border rounded-lg bg-muted/20">
                        <AlertTriangle className="h-5 w-5 mx-auto mb-1 text-amber-500" />
                        يرجى اختيار أكاديمية واحدة على الأقل لتقدير الاحتياج
                      </div>
                    )}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="details">
                <div className="overflow-y-auto max-h-[calc(90vh-320px)]" dir="rtl">
                  <div className="space-y-3 p-1">
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>المورد المتعاقد</Label><Input defaultValue="شركة الغذاء المتكامل" /></div>
                      <div><Label>مُعد الطلب</Label><Input defaultValue="محمد العلي" /></div>
                    </div>
                    <div><Label>ملاحظات خاصة (حساسية طعام، وجبات خاصة، إلخ)</Label><Textarea placeholder="مثال: 3 طلاب بحساسية جلوتين، 2 وجبات نباتية..." className="mt-1" /></div>

                    <Separator />
                    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-sm space-y-1">
                      <div className="flex items-center gap-2 font-semibold text-blue-700 dark:text-blue-300"><Send className="h-4 w-4" /> مسار الطلب</div>
                      <p className="text-muted-foreground">بعد حفظ الطلب:</p>
                      <ol className="text-muted-foreground list-decimal list-inside space-y-0.5 text-xs">
                        <li>يتم رفع الطلب للاعتماد من مدير القسم</li>
                        <li>بعد الاعتماد يتم مخاطبة المورد المتعاقد</li>
                        <li>بعد تأكيد المورد ينتقل الطلب لصفحة الاستلام</li>
                      </ol>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNew(false)}>إلغاء</Button>
              <Button onClick={handleSaveNew} className="gap-1"><CheckCircle2 className="h-4 w-4" /> حفظ الطلب</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <PageAIAnalysisPanel title="تحليلات طلبات الوجبات" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
