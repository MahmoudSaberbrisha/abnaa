import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { StatCard } from "@/components/StatCard"
import { Progress } from "@/components/ui/progress"
import { 
  Plus, Search, Eye, Wrench, Zap, Droplets, 
  ArrowUpDown, Thermometer, AlertTriangle, CheckCircle2, Clock,
  Building, Calendar, BarChart3, TrendingUp} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { useMEPSystems, useAddMEPSystem } from "@/hooks/useFacilitiesData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

type MEPCategory = "تكييف وتبريد" | "كهرباء" | "سباكة" | "مصاعد" | "إنذار حريق" | "مولدات"

interface MEPSystem {
  id: string
  name: string
  category: MEPCategory
  facility: string
  location: string
  manufacturer: string
  model: string
  installDate: string
  usefulLifeYears: number
  currentAge: number // calculated
  condition: "ممتاز" | "جيد" | "مقبول" | "يحتاج صيانة" | "متهالك"
  lastMaintenance: string
  nextMaintenance: string
  maintenanceFrequency: string
  status: "يعمل" | "متوقف" | "صيانة" | "مستبدل"
  warranty: string
  notes: string
}

const categoryIcon = (c: MEPCategory) => {
  if (c === "تكييف وتبريد") return Thermometer
  if (c === "كهرباء") return Zap
  if (c === "سباكة") return Droplets
  if (c === "مصاعد") return ArrowUpDown
  if (c === "إنذار حريق") return AlertTriangle
  return Wrench
}

const categoryColor: Record<string, string> = {
  "تكييف وتبريد": "bg-info/15 text-info border-info/30",
  "كهرباء": "bg-warning/15 text-warning border-warning/30",
  "سباكة": "bg-primary/15 text-primary border-primary/30",
  "مصاعد": "bg-secondary/15 text-secondary border-secondary/30",
  "إنذار حريق": "bg-destructive/15 text-destructive border-destructive/30",
  "مولدات": "bg-accent/15 text-accent-foreground border-accent/30",
}

const conditionColor = (c: string) => {
  if (c === "ممتاز") return "bg-success/15 text-success border-success/30"
  if (c === "جيد") return "bg-info/15 text-info border-info/30"
  if (c === "مقبول") return "bg-warning/15 text-warning border-warning/30"
  if (c === "يحتاج صيانة" || c === "متهالك") return "bg-destructive/15 text-destructive border-destructive/30"
  return "bg-muted text-muted-foreground"
}

const statusColor = (s: string) => {
  if (s === "يعمل") return "bg-success/15 text-success border-success/30"
  if (s === "صيانة") return "bg-warning/15 text-warning border-warning/30"
  if (s === "متوقف") return "bg-destructive/15 text-destructive border-destructive/30"
  return "bg-muted text-muted-foreground"
}

const categories: MEPCategory[] = ["تكييف وتبريد", "كهرباء", "سباكة", "مصاعد", "إنذار حريق", "مولدات"]

const initialSystems: MEPSystem[] = [
  { id: "MEP-001", name: "وحدة تكييف مركزي", category: "تكييف وتبريد", facility: "المبنى الرئيسي", location: "سطح المبنى", manufacturer: "Carrier", model: "38AUZ", installDate: "2020-06-01", usefulLifeYears: 15, currentAge: 6, condition: "جيد", lastMaintenance: "2026-02-01", nextMaintenance: "2026-05-01", maintenanceFrequency: "ربع سنوي", status: "يعمل", warranty: "2025-06-01", notes: "" },
  { id: "MEP-002", name: "لوحة كهرباء رئيسية", category: "كهرباء", facility: "المبنى الرئيسي", location: "غرفة الكهرباء - ط.أ", manufacturer: "Schneider", model: "Prisma P", installDate: "2018-01-15", usefulLifeYears: 25, currentAge: 8, condition: "ممتاز", lastMaintenance: "2026-01-15", nextMaintenance: "2026-07-15", maintenanceFrequency: "نصف سنوي", status: "يعمل", warranty: "-", notes: "" },
  { id: "MEP-003", name: "مصعد ركاب - 1", category: "مصاعد", facility: "المبنى الرئيسي", location: "بئر المصعد الرئيسي", manufacturer: "OTIS", model: "Gen2", installDate: "2019-03-10", usefulLifeYears: 20, currentAge: 7, condition: "جيد", lastMaintenance: "2026-02-20", nextMaintenance: "2026-03-20", maintenanceFrequency: "شهري", status: "يعمل", warranty: "2029-03-10", notes: "عقد صيانة شامل مع OTIS" },
  { id: "MEP-004", name: "نظام إنذار حريق مركزي", category: "إنذار حريق", facility: "المبنى الرئيسي", location: "غرفة التحكم", manufacturer: "Honeywell", model: "Notifier NFS-320", installDate: "2019-03-10", usefulLifeYears: 15, currentAge: 7, condition: "جيد", lastMaintenance: "2026-01-10", nextMaintenance: "2026-04-10", maintenanceFrequency: "ربع سنوي", status: "يعمل", warranty: "-", notes: "" },
  { id: "MEP-005", name: "مولد كهربائي احتياطي", category: "مولدات", facility: "المبنى الرئيسي", location: "غرفة المولدات", manufacturer: "Caterpillar", model: "C15", installDate: "2018-06-01", usefulLifeYears: 20, currentAge: 8, condition: "مقبول", lastMaintenance: "2026-02-15", nextMaintenance: "2026-05-15", maintenanceFrequency: "ربع سنوي", status: "يعمل", warranty: "-", notes: "يحتاج تغيير فلتر الزيت قريباً" },
  { id: "MEP-006", name: "مضخة مياه رئيسية", category: "سباكة", facility: "المبنى الرئيسي", location: "غرفة المضخات - بدروم", manufacturer: "Grundfos", model: "CR 15-3", installDate: "2021-01-20", usefulLifeYears: 12, currentAge: 5, condition: "ممتاز", lastMaintenance: "2026-01-20", nextMaintenance: "2026-07-20", maintenanceFrequency: "نصف سنوي", status: "يعمل", warranty: "2026-01-20", notes: "" },
  { id: "MEP-007", name: "وحدة تكييف سبليت - الأكاديمية", category: "تكييف وتبريد", facility: "مبنى الأكاديمية", location: "القاعة الكبرى", manufacturer: "Daikin", model: "FXMQ-P", installDate: "2022-09-01", usefulLifeYears: 10, currentAge: 4, condition: "جيد", lastMaintenance: "2026-02-10", nextMaintenance: "2026-05-10", maintenanceFrequency: "ربع سنوي", status: "يعمل", warranty: "2027-09-01", notes: "" },
  { id: "MEP-008", name: "مصعد خدمة", category: "مصاعد", facility: "المبنى الرئيسي", location: "بئر المصعد الخلفي", manufacturer: "Schindler", model: "3300", installDate: "2015-01-01", usefulLifeYears: 20, currentAge: 11, condition: "يحتاج صيانة", lastMaintenance: "2025-12-01", nextMaintenance: "2026-01-01", maintenanceFrequency: "شهري", status: "صيانة", warranty: "-", notes: "تأخر في الصيانة - بحاجة لفحص شامل" },
]

export default function MEPSystems() {
  const mepQuery = useMEPSystems()
  const addMEP = useAddMEPSystem()
  const [systems, setSystems] = useState(initialSystems)

  useEffect(() => {
    if (mepQuery.data && mepQuery.data.length > 0) {
      const dbSystems = mepQuery.data.map((s: any) => {
        const installDate = s.install_date || ""
        const currentAge = installDate ? Math.round((Date.now() - new Date(installDate).getTime()) / (365.25 * 24 * 60 * 60 * 1000)) : 0
        return {
          id: s.system_code || s.id,
          name: s.name || "",
          category: (s.system_type || "كهرباء") as MEPCategory,
          facility: s.facility || "",
          location: s.location_detail || "",
          manufacturer: s.manufacturer || "",
          model: s.model || "",
          installDate,
          usefulLifeYears: 15,
          currentAge,
          condition: (s.condition || "جيد") as MEPSystem["condition"],
          lastMaintenance: s.last_maintenance || "",
          nextMaintenance: s.next_maintenance || "",
          maintenanceFrequency: "ربع سنوي",
          status: (s.status || "يعمل") as MEPSystem["status"],
          warranty: s.warranty_end || "-",
          notes: s.notes || "",
        }
      })
      setSystems(dbSystems)
    }
  }, [mepQuery.data])
  const [search, setSearch] = useState("")
  const [filterCategory, setFilterCategory] = useState("all")
  const [selectedSystem, setSelectedSystem] = useState<MEPSystem | null>(null)
  const [showDetails, setShowDetails] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editSystem, setEditSystem] = useState<MEPSystem | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return systems.filter(s => {
      if (search && !s.name.includes(search) && !s.id.includes(search) && !s.manufacturer.includes(search)) return false
      if (filterCategory !== "all" && s.category !== filterCategory) return false
      return true
    })
  }, [systems, search, filterCategory])

  const stats = useMemo(() => {
    const working = systems.filter(s => s.status === "يعمل").length
    const needsMaint = systems.filter(s => s.condition === "يحتاج صيانة" || s.condition === "متهالك").length
    const overdue = systems.filter(s => new Date(s.nextMaintenance) < new Date()).length
    const byCat: Record<string, number> = {}
    systems.forEach(s => { byCat[s.category] = (byCat[s.category] || 0) + 1 })
    return { total: systems.length, working, needsMaint, overdue, byCat }
  }, [systems])

  const handleSave = (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    const sysId = editSystem?.id || `MEP-${String(systems.length + 1).padStart(3, '0')}`
    const sys: MEPSystem = {
      id: sysId,
      name: fd.get("name") as string,
      category: fd.get("category") as MEPCategory,
      facility: fd.get("facility") as string,
      location: fd.get("location") as string,
      manufacturer: fd.get("manufacturer") as string,
      model: fd.get("model") as string,
      installDate: fd.get("installDate") as string,
      usefulLifeYears: Number(fd.get("usefulLifeYears")) || 15,
      currentAge: Math.round((Date.now() - new Date(fd.get("installDate") as string).getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
      condition: fd.get("condition") as MEPSystem["condition"],
      lastMaintenance: fd.get("lastMaintenance") as string,
      nextMaintenance: fd.get("nextMaintenance") as string,
      maintenanceFrequency: fd.get("maintenanceFrequency") as string,
      status: fd.get("status") as MEPSystem["status"],
      warranty: fd.get("warranty") as string || "-",
      notes: fd.get("notes") as string || "",
    }
    if (editSystem) {
      setSystems(prev => prev.map(s => s.id === editSystem.id ? sys : s))
      toast.success("تم تحديث النظام بنجاح")
    } else {
      addMEP.mutate({
        system_code: sysId,
        name: sys.name,
        system_type: sys.category,
        facility: sys.facility,
        location_detail: sys.location,
        manufacturer: sys.manufacturer,
        model: sys.model,
        install_date: sys.installDate,
        warranty_end: sys.warranty !== "-" ? sys.warranty : null,
        last_maintenance: sys.lastMaintenance,
        next_maintenance: sys.nextMaintenance,
        condition: sys.condition,
        status: sys.status,
        notes: sys.notes,
      })
      setSystems(prev => [sys, ...prev])
      toast.success("تم إضافة النظام بنجاح")
    }
    setShowForm(false)
    setEditSystem(null)
  }

  const lifePercent = (s: MEPSystem) => Math.min(100, Math.round((s.currentAge / s.usefulLifeYears) * 100))

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات الأنظمة الميكانيكية`



  return (
    <Layout title="سجل أنظمة المباني (MEP)" subtitle="إدارة ومتابعة الأنظمة الميكانيكية والكهربائية والسباكة">
      <div className="space-y-6" dir="rtl">
        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي الأنظمة" value={stats.total} icon={Building} variant="blue"
            subStats={[{ label: "يعمل", value: stats.working }, { label: "صيانة", value: stats.total - stats.working }]}
          />
          <StatCard title="تحتاج صيانة" value={stats.needsMaint} icon={Wrench} variant="yellow" />
          <StatCard title="صيانة متأخرة" value={stats.overdue} icon={AlertTriangle} variant="peach"
            trend={stats.overdue > 0 ? { value: "تحتاج متابعة", isPositive: false } : undefined}
          />
          <StatCard title="نسبة التشغيل" value={stats.total > 0 ? `${Math.round((stats.working / stats.total) * 100)}%` : '-'} icon={CheckCircle2} variant="green" />
        </div>

        {/* Controls */}
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="بحث بالاسم أو الرقم أو الشركة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
          </div>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الفئات</SelectItem>
              {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button onClick={() => { setEditSystem(null); setShowForm(true) }}><Plus className="h-4 w-4 ml-1" /> نظام جديد</Button>
        </div>

        {/* Table */}
        <Card className="shadow-elegant">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">الرقم</TableHead>
                  <TableHead className="text-right">الاسم</TableHead>
                  <TableHead className="text-right">الفئة</TableHead>
                  <TableHead className="text-right">المرفق</TableHead>
                  <TableHead className="text-right">الحالة</TableHead>
                  <TableHead className="text-right">العمر الافتراضي</TableHead>
                  <TableHead className="text-right">الصيانة القادمة</TableHead>
                  <TableHead className="text-right">الوضع</TableHead>
                  <TableHead className="text-right w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(s => {
                  const lp = lifePercent(s)
                  const isOverdue = new Date(s.nextMaintenance) < new Date()
                  return (
                    <TableRow key={s.id} className="cursor-pointer hover:bg-muted/40" onClick={() => { setSelectedSystem(s); setShowDetails(true) }}>
                      <TableCell className="font-mono text-xs">{s.id}</TableCell>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell><Badge variant="outline" className={cn("text-xs", categoryColor[s.category])}>{s.category}</Badge></TableCell>
                      <TableCell className="text-xs">{s.facility}</TableCell>
                      <TableCell><Badge variant="outline" className={cn("text-xs", conditionColor(s.condition))}>{s.condition}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={lp} className="h-2 w-16" />
                          <span className="text-xs text-muted-foreground">{s.currentAge}/{s.usefulLifeYears} سنة</span>
                        </div>
                      </TableCell>
                      <TableCell className={cn("text-xs", isOverdue && "text-destructive font-bold")}>{s.nextMaintenance} {isOverdue && "⚠"}</TableCell>
                      <TableCell><Badge variant="outline" className={cn("text-xs", statusColor(s.status))}>{s.status}</Badge></TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <RowActionsMenu onView={() => { setSelectedSystem(s); setShowDetails(true) }} onEdit={() => { setEditSystem(s); setShowForm(true) }} onDelete={() => setDeleteId(s.id)} />
                      </TableCell>
                    </TableRow>
                  )
                })}
                {filtered.length === 0 && <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">لا توجد أنظمة</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Details */}
        <Dialog open={showDetails} onOpenChange={setShowDetails}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تفاصيل النظام — {selectedSystem?.id}</DialogTitle></DialogHeader>
            {selectedSystem && (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-xs text-muted-foreground">الاسم</p><p className="font-medium">{selectedSystem.name}</p></div>
                  <div><p className="text-xs text-muted-foreground">الفئة</p><Badge variant="outline" className={categoryColor[selectedSystem.category]}>{selectedSystem.category}</Badge></div>
                  <div><p className="text-xs text-muted-foreground">المرفق</p><p className="font-medium">{selectedSystem.facility}</p></div>
                  <div><p className="text-xs text-muted-foreground">الموقع</p><p className="font-medium">{selectedSystem.location}</p></div>
                  <div><p className="text-xs text-muted-foreground">الشركة المصنعة</p><p className="font-medium">{selectedSystem.manufacturer}</p></div>
                  <div><p className="text-xs text-muted-foreground">الموديل</p><p className="font-medium">{selectedSystem.model}</p></div>
                  <div><p className="text-xs text-muted-foreground">تاريخ التركيب</p><p className="font-medium">{selectedSystem.installDate}</p></div>
                  <div><p className="text-xs text-muted-foreground">العمر الافتراضي</p><p className="font-medium">{selectedSystem.usefulLifeYears} سنة ({selectedSystem.currentAge} سنة حالياً)</p></div>
                  <div><p className="text-xs text-muted-foreground">الحالة</p><Badge variant="outline" className={conditionColor(selectedSystem.condition)}>{selectedSystem.condition}</Badge></div>
                  <div><p className="text-xs text-muted-foreground">الوضع</p><Badge variant="outline" className={statusColor(selectedSystem.status)}>{selectedSystem.status}</Badge></div>
                  <div><p className="text-xs text-muted-foreground">آخر صيانة</p><p className="font-medium">{selectedSystem.lastMaintenance}</p></div>
                  <div><p className="text-xs text-muted-foreground">الصيانة القادمة</p><p className="font-medium">{selectedSystem.nextMaintenance}</p></div>
                  <div><p className="text-xs text-muted-foreground">دورية الصيانة</p><p className="font-medium">{selectedSystem.maintenanceFrequency}</p></div>
                  <div><p className="text-xs text-muted-foreground">الضمان</p><p className="font-medium">{selectedSystem.warranty}</p></div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">نسبة الاستهلاك من العمر الافتراضي</p>
                  <Progress value={lifePercent(selectedSystem)} className="h-3" />
                  <p className="text-xs text-muted-foreground mt-1">{lifePercent(selectedSystem)}% — المتبقي {selectedSystem.usefulLifeYears - selectedSystem.currentAge} سنة</p>
                </div>
                {selectedSystem.notes && <div><p className="text-xs text-muted-foreground mb-1">ملاحظات</p><p>{selectedSystem.notes}</p></div>}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Form */}
        <Dialog open={showForm} onOpenChange={v => { setShowForm(v); if (!v) setEditSystem(null) }}>
          <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>{editSystem ? "تعديل النظام" : "إضافة نظام جديد"}</DialogTitle></DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>اسم النظام *</Label><Input name="name" defaultValue={editSystem?.name} required /></div>
                <div className="space-y-2"><Label>الفئة *</Label>
                  <Select name="category" defaultValue={editSystem?.category || "تكييف وتبريد"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>المرفق *</Label><Input name="facility" defaultValue={editSystem?.facility} required /></div>
                <div className="space-y-2"><Label>الموقع</Label><Input name="location" defaultValue={editSystem?.location} /></div>
                <div className="space-y-2"><Label>الشركة المصنعة</Label><Input name="manufacturer" defaultValue={editSystem?.manufacturer} /></div>
                <div className="space-y-2"><Label>الموديل</Label><Input name="model" defaultValue={editSystem?.model} /></div>
                <div className="space-y-2"><Label>تاريخ التركيب</Label><Input name="installDate" type="date" defaultValue={editSystem?.installDate} /></div>
                <div className="space-y-2"><Label>العمر الافتراضي (سنة)</Label><Input name="usefulLifeYears" type="number" defaultValue={editSystem?.usefulLifeYears || 15} /></div>
                <div className="space-y-2"><Label>الحالة</Label>
                  <Select name="condition" defaultValue={editSystem?.condition || "جيد"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["ممتاز", "جيد", "مقبول", "يحتاج صيانة", "متهالك"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>الوضع</Label>
                  <Select name="status" defaultValue={editSystem?.status || "يعمل"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {["يعمل", "متوقف", "صيانة", "مستبدل"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>آخر صيانة</Label><Input name="lastMaintenance" type="date" defaultValue={editSystem?.lastMaintenance} /></div>
                <div className="space-y-2"><Label>الصيانة القادمة</Label><Input name="nextMaintenance" type="date" defaultValue={editSystem?.nextMaintenance} /></div>
                <div className="space-y-2"><Label>دورية الصيانة</Label><Input name="maintenanceFrequency" defaultValue={editSystem?.maintenanceFrequency || "ربع سنوي"} /></div>
                <div className="space-y-2"><Label>انتهاء الضمان</Label><Input name="warranty" defaultValue={editSystem?.warranty} /></div>
              </div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" defaultValue={editSystem?.notes} rows={2} /></div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">{editSystem ? "حفظ" : "إضافة النظام"}</Button>
                <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowForm(false); setEditSystem(null) }}>إلغاء</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <ConfirmDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)} title="حذف النظام" description="هل أنت متأكد من حذف هذا النظام؟"
          onConfirm={() => { setSystems(prev => prev.filter(s => s.id !== deleteId)); setDeleteId(null); toast.success("تم الحذف") }}
        />

        <PageAIAnalysisPanel title="تحليلات الأنظمة الميكانيكية" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
