// cache-bust
import { FormTabs, FormTabItem } from "@/components/ui/form-tabs"
import { useState, useMemo, useRef, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import {
  Shield, Plus, Search, Clock, CheckCircle2, Eye, ArrowRight,
  UserCheck, Printer, User, LogIn, LogOut, Users, Briefcase,
  MapPin, Calendar, Phone, Hash, FileText, X, Trash2, Package, AlertTriangle, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildTableHTML, buildSignaturesHTML } from "@/components/PrintFormView"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { useAfterHoursAccess, useAddAfterHoursAccess, useUpdateAfterHoursAccess } from "@/hooks/useFacilitiesData"
// ───────── Types ─────────
interface Companion {
  name: string
  employeeId: string
  department: string
}

interface Equipment {
  name: string
  quantity: number
}

interface AfterHoursRecord {
  id: string
  permitNumber: string
  employeeName: string
  employeeId: string
  department: string
  jobTitle: string
  phone: string
  facility: string
  reason: string
  date: string
  expectedEntry: string
  expectedExit: string
  actualEntry?: string
  actualExit?: string
  directManager: string
  approver: string
  securityPermitNumber?: string
  approvalNotes?: string
  companions: Companion[]
  equipment: Equipment[]
  notes?: string
  status: "مسودة" | "بانتظار الاعتماد" | "معتمد" | "داخل المبنى" | "خرج" | "مرفوض"
  timeline: { date: string; action: string; by: string }[]
}

// ───────── Workflow Stages ─────────
const workflowStages = [
  { key: "مسودة", label: "مسودة", icon: FileText, color: "bg-muted" },
  { key: "بانتظار الاعتماد", label: "بانتظار الاعتماد", icon: Clock, color: "bg-warning" },
  { key: "معتمد", label: "معتمد", icon: CheckCircle2, color: "bg-success" },
  { key: "داخل المبنى", label: "داخل المبنى", icon: LogIn, color: "bg-primary" },
  { key: "خرج", label: "خرج", icon: LogOut, color: "bg-muted" },
  { key: "مرفوض", label: "مرفوض", icon: X, color: "bg-destructive" },
]

// ───────── Mock Data ─────────
const initialRecords: AfterHoursRecord[] = [
  {
    id: "AH-001", permitNumber: "AH-2026-001",
    employeeName: "أحمد الشمري", employeeId: "EMP-1045", department: "تقنية المعلومات",
    jobTitle: "مهندس أنظمة", phone: "0551234567", facility: "المبنى الرئيسي",
    reason: "صيانة طارئة للسيرفرات", date: "2026-03-10",
    expectedEntry: "20:00", expectedExit: "23:00",
    actualEntry: "20:15", actualExit: "22:45",
    directManager: "خالد القحطاني", approver: "المدير العام",
    securityPermitNumber: "SEC-4521", approvalNotes: "تمت الموافقة للضرورة التشغيلية",
    companions: [
      { name: "سعيد الدوسري", employeeId: "EMP-1089", department: "تقنية المعلومات" }
    ],
    equipment: [{ name: "جهاز لابتوب", quantity: 2 }, { name: "هارد ديسك خارجي", quantity: 1 }],
    notes: "تم إنجاز المهمة بنجاح",
    status: "خرج",
    timeline: [
      { date: "2026-03-10 14:00", action: "إنشاء الطلب", by: "أحمد الشمري" },
      { date: "2026-03-10 14:30", action: "اعتماد المدير المباشر", by: "خالد القحطاني" },
      { date: "2026-03-10 15:00", action: "اعتماد نهائي", by: "المدير العام" },
      { date: "2026-03-10 20:15", action: "تسجيل دخول فعلي", by: "حارس الأمن" },
      { date: "2026-03-10 22:45", action: "تسجيل خروج فعلي", by: "حارس الأمن" },
    ]
  },
  {
    id: "AH-002", permitNumber: "AH-2026-002",
    employeeName: "محمد العتيبي", employeeId: "EMP-1023", department: "المرافق",
    jobTitle: "مشرف صيانة", phone: "0559876543", facility: "مبنى الأكاديمية",
    reason: "جولة تفتيشية لأعمال المقاول", date: "2026-03-12",
    expectedEntry: "19:00", expectedExit: "21:00",
    actualEntry: "19:10",
    directManager: "سالم الحربي", approver: "مدير المرافق",
    companions: [],
    equipment: [{ name: "كاميرا تصوير", quantity: 1 }],
    status: "داخل المبنى",
    timeline: [
      { date: "2026-03-12 10:00", action: "إنشاء الطلب", by: "محمد العتيبي" },
      { date: "2026-03-12 11:00", action: "اعتماد", by: "مدير المرافق" },
      { date: "2026-03-12 19:10", action: "تسجيل دخول فعلي", by: "حارس الأمن" },
    ]
  },
  {
    id: "AH-003", permitNumber: "AH-2026-003",
    employeeName: "نورة الحربي", employeeId: "EMP-2015", department: "الموارد البشرية",
    jobTitle: "أخصائية موارد بشرية", phone: "0541112233", facility: "المبنى الرئيسي",
    reason: "تجهيز ملفات التوظيف العاجلة", date: "2026-03-14",
    expectedEntry: "18:00", expectedExit: "20:00",
    directManager: "فاطمة الزهراني", approver: "المدير العام",
    companions: [],
    equipment: [],
    status: "بانتظار الاعتماد",
    timeline: [
      { date: "2026-03-14 09:00", action: "إنشاء الطلب", by: "نورة الحربي" },
    ]
  },
  {
    id: "AH-004", permitNumber: "AH-2026-004",
    employeeName: "عبدالله السبيعي", employeeId: "EMP-1078", department: "المالية",
    jobTitle: "محاسب", phone: "0553334455", facility: "المبنى الرئيسي",
    reason: "إقفال حسابات نهاية الشهر", date: "2026-03-13",
    expectedEntry: "17:30", expectedExit: "22:00",
    directManager: "ماجد الغامدي", approver: "المدير المالي",
    approvalNotes: "مرفوض - يمكن إنجاز العمل خلال ساعات الدوام",
    companions: [],
    equipment: [],
    status: "مرفوض",
    timeline: [
      { date: "2026-03-13 08:00", action: "إنشاء الطلب", by: "عبدالله السبيعي" },
      { date: "2026-03-13 10:00", action: "رفض الطلب", by: "المدير المالي" },
    ]
  },
]

// ───────── Workflow Map ─────────
function WorkflowMap({ currentStatus }: { currentStatus: string }) {
  const stages = workflowStages.filter(s => s.key !== "مرفوض")
  const currentIdx = stages.findIndex(s => s.key === currentStatus)
  const isRejected = currentStatus === "مرفوض"




  return (
    <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
      {stages.map((stage, i) => {
        const Icon = stage.icon
        const isActive = !isRejected && i === currentIdx
        const isPast = !isRejected && i < currentIdx
        return (
          <div key={stage.key} className="flex items-center gap-1 flex-1 min-w-0">
            <motion.div
              initial={{ scale: 0.9, opacity: 0.5 }}
              animate={{ scale: isActive ? 1.05 : 1, opacity: isActive || isPast ? 1 : 0.4 }}
              className={cn(
                "flex flex-col items-center gap-1 px-2 py-2 rounded-lg border-2 transition-all flex-1 min-w-[80px]",
                isActive ? "border-primary bg-primary/10 shadow-md" : isPast ? "border-primary/30 bg-primary/5" : "border-border bg-muted/30"
              )}
            >
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center",
                isActive ? "bg-primary text-primary-foreground" : isPast ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
              )}>
                {isPast ? <CheckCircle2 className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </div>
              <span className={cn("text-[9px] text-center font-medium leading-tight", isActive ? "text-primary" : "text-muted-foreground")}>
                {stage.label}
              </span>
            </motion.div>
            {i < stages.length - 1 && (
              <ArrowRight className={cn("h-3 w-3 shrink-0", i < currentIdx && !isRejected ? "text-primary" : "text-muted-foreground/30")} />
            )}
          </div>
        )
      })}
      {isRejected && (
        <div className="flex items-center gap-1 min-w-0">
          <ArrowRight className="h-3 w-3 shrink-0 text-destructive/30" />
          <div className="flex flex-col items-center gap-1 px-2 py-2 rounded-lg border-2 border-destructive bg-destructive/10 shadow-md min-w-[80px]">
            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-destructive text-destructive-foreground">
              <X className="h-4 w-4" />
            </div>
            <span className="text-[9px] text-center font-medium leading-tight text-destructive">مرفوض</span>
          </div>
        </div>
      )}
    </div>
  )
}

// ───────── Info Field ─────────
function InfoField({ icon: Icon, label, value }: { icon: any; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 p-2 bg-muted/30 rounded-lg border">
      <Icon className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <div className="text-xs font-medium text-foreground truncate">{value}</div>
      </div>
    </div>
  )
}

// ───────── Main Component ─────────
export default function AfterHoursAccess() {
  const accessQuery = useAfterHoursAccess()
  const addAccess = useAddAfterHoursAccess()
  const updateAccess = useUpdateAfterHoursAccess()
  const [records, setRecords] = useState(initialRecords)

  useEffect(() => {
    if (accessQuery.data && accessQuery.data.length > 0) {
      const dbRecords: AfterHoursRecord[] = accessQuery.data.map((r: any) => ({
        id: r.id,
        permitNumber: r.request_number || r.id.slice(0, 8),
        employeeName: r.employee_name || "",
        employeeId: r.employee_id || "",
        department: r.department || "",
        jobTitle: "",
        phone: "",
        facility: r.facility || "",
        reason: r.purpose || "",
        date: r.access_date || r.created_at?.split("T")[0] || "",
        expectedEntry: r.expected_entry || "",
        expectedExit: r.expected_exit || "",
        actualEntry: r.actual_entry || undefined,
        actualExit: r.actual_exit || undefined,
        directManager: "",
        approver: r.approved_by || "",
        companions: Array.isArray(r.companions) ? r.companions : [],
        equipment: Array.isArray(r.equipment) ? r.equipment : [],
        notes: r.notes || "",
        status: (r.status || "مسودة") as AfterHoursRecord["status"],
        timeline: [],
      }))
      setRecords(dbRecords)
    }
  }, [accessQuery.data])
  const [showNewForm, setShowNewForm] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<AfterHoursRecord | null>(null)
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState<string>("الكل")
  const [newFormTab, setNewFormTab] = useState("employee")

  // Companions state for new form
  const [companions, setCompanions] = useState<Companion[]>([])
  const [newCompanion, setNewCompanion] = useState<Companion>({ name: "", employeeId: "", department: "" })
  const [equipment, setEquipment] = useState<Equipment[]>([])
  const [newEquipment, setNewEquipment] = useState<Equipment>({ name: "", quantity: 1 })

  const stats = useMemo(() => ({
    total: records.length,
    active: records.filter(r => r.status === "داخل المبنى").length,
    pending: records.filter(r => r.status === "بانتظار الاعتماد").length,
    rejected: records.filter(r => r.status === "مرفوض").length,
  }), [records])

  const filtered = useMemo(() => records.filter(r => {
    if (search && !r.permitNumber.includes(search) && !r.employeeName.includes(search) && !r.employeeId.includes(search)) return false
    if (filterStatus !== "الكل" && r.status !== filterStatus) return false
    return true
  }), [records, search, filterStatus])

  const statusBadge = (s: string) => {
    const map: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      "مسودة": "outline",
      "بانتظار الاعتماد": "secondary",
      "معتمد": "default",
      "داخل المبنى": "default",
      "خرج": "outline",
      "مرفوض": "destructive",
    }
    return map[s] || "outline"
  }

  const statusColorClass = (s: string) => {
    if (s === "داخل المبنى") return "bg-primary text-primary-foreground"
    if (s === "معتمد") return "bg-success/80 text-success-foreground"
    return ""
  }

  const handleCheckIn = (id: string) => {
    const now = new Date()
    const timeStr = now.toTimeString().slice(0, 5)
    setRecords(prev => prev.map(r => {
      if (r.id !== id || r.status !== "معتمد") return r
      return {
        ...r,
        status: "داخل المبنى" as const,
        actualEntry: timeStr,
        timeline: [...r.timeline, { date: `${r.date} ${timeStr}`, action: "تسجيل دخول فعلي", by: "حارس الأمن" }]
      }
    }))
    toast.success("تم تسجيل الدخول بنجاح")
  }

  const handleCheckOut = (id: string) => {
    const now = new Date()
    const timeStr = now.toTimeString().slice(0, 5)
    setRecords(prev => prev.map(r => {
      if (r.id !== id || r.status !== "داخل المبنى") return r
      return {
        ...r,
        status: "خرج" as const,
        actualExit: timeStr,
        timeline: [...r.timeline, { date: `${r.date} ${timeStr}`, action: "تسجيل خروج فعلي", by: "حارس الأمن" }]
      }
    }))
    toast.success("تم تسجيل الخروج بنجاح")
  }

  const handleApprove = (id: string) => {
    setRecords(prev => prev.map(r => {
      if (r.id !== id || r.status !== "بانتظار الاعتماد") return r
      return {
        ...r,
        status: "معتمد" as const,
        timeline: [...r.timeline, { date: new Date().toISOString().replace("T", " ").slice(0, 16), action: "تم الاعتماد", by: r.approver }]
      }
    }))
    toast.success("تم اعتماد التصريح")
  }

  const handleDelete = (id: string) => {
    setRecords(prev => prev.filter(r => r.id !== id))
    toast.success("تم حذف التصريح")
  }

  const handleSubmitNew = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const num = records.length + 1
    const permitNum = `AH-2026-${String(num).padStart(3, "0")}`
    const rec: AfterHoursRecord = {
      id: `AH-${String(num).padStart(3, "0")}`,
      permitNumber: permitNum,
      employeeName: fd.get("employeeName") as string,
      employeeId: fd.get("employeeId") as string,
      department: fd.get("department") as string,
      jobTitle: fd.get("jobTitle") as string || "",
      phone: fd.get("phone") as string || "",
      facility: fd.get("facility") as string,
      reason: fd.get("reason") as string,
      date: fd.get("date") as string,
      expectedEntry: fd.get("expectedEntry") as string,
      expectedExit: fd.get("expectedExit") as string,
      directManager: fd.get("directManager") as string,
      approver: fd.get("approver") as string,
      securityPermitNumber: fd.get("securityPermitNumber") as string || undefined,
      approvalNotes: fd.get("approvalNotes") as string || undefined,
      companions: [...companions],
      equipment: [...equipment],
      notes: fd.get("notes") as string || undefined,
      status: "بانتظار الاعتماد",
      timeline: [{ date: `${fd.get("date")} ${new Date().toTimeString().slice(0, 5)}`, action: "إنشاء الطلب", by: fd.get("employeeName") as string }],
    }
    // Save to DB
    addAccess.mutate({
      request_number: permitNum,
      employee_name: rec.employeeName,
      employee_id: rec.employeeId,
      department: rec.department,
      facility: rec.facility,
      purpose: rec.reason,
      access_date: rec.date,
      expected_entry: rec.expectedEntry,
      expected_exit: rec.expectedExit,
      approved_by: rec.approver,
      status: "بانتظار الاعتماد",
      companions: rec.companions as any,
      equipment: rec.equipment as any,
      notes: rec.notes || null,
    })
    setRecords(prev => [...prev, rec])
    setShowNewForm(false)
    setNewFormTab("employee")
    setCompanions([])
    setEquipment([])
    toast.success("تم إنشاء تصريح جديد", { description: rec.permitNumber })
  }

  const addCompanion = () => {
    if (!newCompanion.name) return
    setCompanions(prev => [...prev, { ...newCompanion }])
    setNewCompanion({ name: "", employeeId: "", department: "" })
  }

  const addEquipment = () => {
    if (!newEquipment.name) return
    setEquipment(prev => [...prev, { ...newEquipment }])
    setNewEquipment({ name: "", quantity: 1 })
  }

  return (
    <Layout title="سجل الدخول والخروج خارج أوقات العمل" subtitle="تسجيل ومتابعة التصاريح الأمنية للدخول والخروج خارج ساعات الدوام الرسمي">
      <div className="space-y-6">

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="إجمالي التصاريح" value={stats.total} icon={Shield} variant="blue" />
          <StatCard title="داخل المبنى حالياً" value={stats.active} icon={LogIn} variant="green"
            trend={stats.active > 0 ? { value: "نشط", isPositive: true } : undefined} />
          <StatCard title="بانتظار الاعتماد" value={stats.pending} icon={Clock} variant="yellow" />
          <StatCard title="مرفوضة" value={stats.rejected} icon={X} variant="peach" />
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative w-56">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="بحث بالرقم أو اسم الموظف..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9 text-xs" />
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40 text-xs h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="الكل">كل الحالات</SelectItem>
                {workflowStages.map(s => <SelectItem key={s.key} value={s.key}>{s.key}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => setShowNewForm(true)}>
            <Plus className="h-4 w-4 ml-1" /> تصريح جديد
          </Button>
        </div>

        {/* Records Table */}
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-right text-xs">رقم التصريح</TableHead>
                  <TableHead className="text-right text-xs">اسم الموظف</TableHead>
                  <TableHead className="text-right text-xs">القسم</TableHead>
                  <TableHead className="text-right text-xs">المرفق</TableHead>
                  <TableHead className="text-right text-xs">السبب</TableHead>
                  <TableHead className="text-right text-xs">التاريخ</TableHead>
                  <TableHead className="text-right text-xs">الدخول/الخروج</TableHead>
                  <TableHead className="text-right text-xs">المرافقين</TableHead>
                  <TableHead className="text-right text-xs">الحالة</TableHead>
                  <TableHead className="text-right text-xs">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 && (
                  <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">لا توجد تصاريح مطابقة</TableCell></TableRow>
                )}
                {filtered.map(r => (
                  <TableRow key={r.id} className="cursor-pointer hover:bg-muted/40" onClick={() => setSelectedRecord(r)}>
                    <TableCell className="font-mono text-primary text-xs font-bold">{r.permitNumber}</TableCell>
                    <TableCell className="text-xs font-medium">{r.employeeName}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.department}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.facility}</TableCell>
                    <TableCell className="text-xs max-w-[140px] truncate">{r.reason}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{r.date}</TableCell>
                    <TableCell className="text-xs font-mono">
                      <span className="text-success">{r.actualEntry || r.expectedEntry}</span>
                      {" - "}
                      <span className="text-destructive">{r.actualExit || r.expectedExit}</span>
                    </TableCell>
                    <TableCell className="text-xs text-center">
                      {r.companions.length > 0 ? (
                        <Badge variant="outline" className="text-[9px]">{r.companions.length}</Badge>
                      ) : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusBadge(r.status)} className={cn("text-[9px]", statusColorClass(r.status))}>
                        {r.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 items-center" onClick={e => e.stopPropagation()}>
                        <button className="action-icon view" title="معاينة" onClick={() => setSelectedRecord(r)}>
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {r.status === "بانتظار الاعتماد" && (
                          <button className="action-icon start" title="اعتماد" onClick={() => handleApprove(r.id)}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {r.status === "معتمد" && (
                          <button className="action-icon start" title="تسجيل دخول" onClick={() => handleCheckIn(r.id)}>
                            <LogIn className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {r.status === "داخل المبنى" && (
                          <button className="action-icon end" title="تسجيل خروج" onClick={() => handleCheckOut(r.id)}>
                            <LogOut className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <RowActionsMenu
                          onView={() => setSelectedRecord(r)}
                          onDelete={r.status === "مسودة" || r.status === "مرفوض" ? () => handleDelete(r.id) : undefined}
                          printConfig={{
                            title: `تصريح دخول خارج الدوام — ${r.permitNumber}`,
                            formCode: "AH",
                            getContentHTML: () => buildInfoGridHTML([
                              { label: "رقم التصريح", value: r.permitNumber },
                              { label: "الموظف", value: r.employeeName },
                              { label: "الرقم الوظيفي", value: r.employeeId },
                              { label: "القسم", value: r.department },
                              { label: "المرفق", value: r.facility },
                              { label: "السبب", value: r.reason },
                              { label: "التاريخ", value: r.date },
                              { label: "الدخول المتوقع", value: r.expectedEntry },
                              { label: "الخروج المتوقع", value: r.expectedExit },
                              { label: "الدخول الفعلي", value: r.actualEntry || "-" },
                              { label: "الخروج الفعلي", value: r.actualExit || "-" },
                              { label: "الحالة", value: r.status },
                            ]) +
                            (r.companions.length > 0 ? buildTableHTML(["الاسم", "الرقم الوظيفي", "القسم"], r.companions.map(c => [c.name, c.employeeId, c.department])) : "") +
                            (r.equipment.length > 0 ? buildTableHTML(["المعدة/الأداة", "الكمية"], r.equipment.map(eq => [eq.name, String(eq.quantity)])) : "") +
                            buildSignaturesHTML(["الموظف", "المدير المباشر", "المعتمد", "الأمن"])
                          }}
                          hide={["edit"]}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* ═══════ Detail Sheet ═══════ */}
        <Sheet open={!!selectedRecord} onOpenChange={() => setSelectedRecord(null)}>
          <SheetContent side="left" className="w-full sm:max-w-2xl overflow-y-auto" dir="rtl">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                تفاصيل التصريح {selectedRecord?.permitNumber}
                {selectedRecord && <Badge variant={statusBadge(selectedRecord.status)} className={cn("mr-2", statusColorClass(selectedRecord.status))}>{selectedRecord.status}</Badge>}
              </SheetTitle>
            </SheetHeader>
            {selectedRecord && (
              <div className="space-y-4 mt-4">
                {/* Print */}
                <div className="flex justify-end">
                  <PrintShareButtons
                    title={`تصريح دخول خارج الدوام — ${selectedRecord.permitNumber}`}
                    formCode={selectedRecord.permitNumber}
                    getPrintContent={() => buildInfoGridHTML([
                      { label: "رقم التصريح", value: selectedRecord.permitNumber },
                      { label: "الموظف", value: selectedRecord.employeeName },
                      { label: "الرقم الوظيفي", value: selectedRecord.employeeId },
                      { label: "القسم", value: selectedRecord.department },
                      { label: "المسمى الوظيفي", value: selectedRecord.jobTitle },
                      { label: "المرفق", value: selectedRecord.facility },
                      { label: "السبب", value: selectedRecord.reason },
                      { label: "التاريخ", value: selectedRecord.date },
                      { label: "المدير المباشر", value: selectedRecord.directManager },
                      { label: "المعتمد", value: selectedRecord.approver },
                    ]) +
                    buildTableHTML(["البيان", "المتوقع", "الفعلي"], [
                      ["وقت الدخول", selectedRecord.expectedEntry, selectedRecord.actualEntry || "-"],
                      ["وقت الخروج", selectedRecord.expectedExit, selectedRecord.actualExit || "-"],
                    ]) +
                    (selectedRecord.companions.length > 0 ? `<h3 style="margin-top:12px;font-size:13px;font-weight:bold">المرافقون</h3>` + buildTableHTML(["الاسم", "الرقم الوظيفي", "القسم"], selectedRecord.companions.map(c => [c.name, c.employeeId, c.department])) : "") +
                    (selectedRecord.equipment.length > 0 ? `<h3 style="margin-top:12px;font-size:13px;font-weight:bold">المعدات والأدوات</h3>` + buildTableHTML(["المعدة/الأداة", "الكمية"], selectedRecord.equipment.map(eq => [eq.name, String(eq.quantity)])) : "") +
                    buildSignaturesHTML(["الموظف", "المدير المباشر", "المعتمد", "مسؤول الأمن"])}
                  />
                </div>

                {/* Workflow */}
                <WorkflowMap currentStatus={selectedRecord.status} />

                {/* Actions */}
                <div className="flex gap-2 justify-center">
                  {selectedRecord.status === "بانتظار الاعتماد" && (
                    <Button size="sm" onClick={() => { handleApprove(selectedRecord.id); setSelectedRecord(null) }}>
                      <CheckCircle2 className="h-4 w-4 ml-1" /> اعتماد
                    </Button>
                  )}
                  {selectedRecord.status === "معتمد" && (
                    <Button size="sm" onClick={() => { handleCheckIn(selectedRecord.id); setSelectedRecord(null) }}>
                      <LogIn className="h-4 w-4 ml-1" /> تسجيل دخول
                    </Button>
                  )}
                  {selectedRecord.status === "داخل المبنى" && (
                    <Button size="sm" variant="destructive" onClick={() => { handleCheckOut(selectedRecord.id); setSelectedRecord(null) }}>
                      <LogOut className="h-4 w-4 ml-1" /> تسجيل خروج
                    </Button>
                  )}
                </div>

                {/* Info Tabs */}
                <Tabs defaultValue="info">
                  <TabsList className="grid grid-cols-4 w-full">
                    <TabsTrigger value="info" className="text-xs">البيانات</TabsTrigger>
                    <TabsTrigger value="approvals" className="text-xs">الاعتمادات</TabsTrigger>
                    <TabsTrigger value="companions" className="text-xs">المرافقون ({selectedRecord.companions.length})</TabsTrigger>
                    <TabsTrigger value="timeline" className="text-xs">السجل الزمني</TabsTrigger>
                  </TabsList>

                  <TabsContent value="info" className="space-y-3 mt-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      <InfoField icon={Hash} label="رقم التصريح" value={selectedRecord.permitNumber} />
                      <InfoField icon={User} label="اسم الموظف" value={selectedRecord.employeeName} />
                      <InfoField icon={Hash} label="الرقم الوظيفي" value={selectedRecord.employeeId} />
                      <InfoField icon={Briefcase} label="القسم" value={selectedRecord.department} />
                      <InfoField icon={UserCheck} label="المسمى الوظيفي" value={selectedRecord.jobTitle} />
                      <InfoField icon={Phone} label="الجوال" value={selectedRecord.phone} />
                      <InfoField icon={MapPin} label="المرفق" value={selectedRecord.facility} />
                      <InfoField icon={Calendar} label="التاريخ" value={selectedRecord.date} />
                      <InfoField icon={FileText} label="السبب" value={selectedRecord.reason} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-3 bg-success/5 rounded-lg border border-success/20 text-center">
                        <p className="text-[10px] text-muted-foreground">الدخول</p>
                        <p className="text-sm font-bold font-mono">متوقع: {selectedRecord.expectedEntry}</p>
                        {selectedRecord.actualEntry && <p className="text-xs text-success font-mono">فعلي: {selectedRecord.actualEntry}</p>}
                      </div>
                      <div className="p-3 bg-destructive/5 rounded-lg border border-destructive/20 text-center">
                        <p className="text-[10px] text-muted-foreground">الخروج</p>
                        <p className="text-sm font-bold font-mono">متوقع: {selectedRecord.expectedExit}</p>
                        {selectedRecord.actualExit && <p className="text-xs text-destructive font-mono">فعلي: {selectedRecord.actualExit}</p>}
                      </div>
                    </div>
                    {selectedRecord.notes && (
                      <div className="p-3 bg-muted/30 rounded-lg border">
                        <p className="text-xs font-bold mb-1">ملاحظات:</p>
                        <p className="text-sm">{selectedRecord.notes}</p>
                      </div>
                    )}

                    {/* Equipment */}
                    {selectedRecord.equipment.length > 0 && (
                      <div>
                        <p className="text-xs font-bold mb-2 flex items-center gap-1"><Package className="h-3 w-3" /> المعدات والأدوات المصاحبة</p>
                        <Table>
                          <TableHeader>
                            <TableRow><TableHead className="text-right text-xs">المعدة/الأداة</TableHead><TableHead className="text-right text-xs">الكمية</TableHead></TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedRecord.equipment.map((eq, i) => (
                              <TableRow key={i}><TableCell className="text-xs">{eq.name}</TableCell><TableCell className="text-xs">{eq.quantity}</TableCell></TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="approvals" className="space-y-3 mt-3">
                    <div className="grid grid-cols-2 gap-3">
                      <InfoField icon={User} label="المدير المباشر" value={selectedRecord.directManager} />
                      <InfoField icon={UserCheck} label="المعتمد" value={selectedRecord.approver} />
                    </div>
                    {selectedRecord.securityPermitNumber && (
                      <InfoField icon={Shield} label="رقم التصريح الأمني" value={selectedRecord.securityPermitNumber} />
                    )}
                    {selectedRecord.approvalNotes && (
                      <div className="p-3 bg-muted/30 rounded-lg border">
                        <p className="text-xs font-bold mb-1">ملاحظات الاعتماد:</p>
                        <p className="text-sm">{selectedRecord.approvalNotes}</p>
                      </div>
                    )}
                  </TabsContent>

                  <TabsContent value="companions" className="mt-3">
                    {selectedRecord.companions.length === 0 ? (
                      <p className="text-center text-muted-foreground text-sm py-6">لا يوجد مرافقون</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-right text-xs">الاسم</TableHead>
                            <TableHead className="text-right text-xs">الرقم الوظيفي</TableHead>
                            <TableHead className="text-right text-xs">القسم</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedRecord.companions.map((c, i) => (
                            <TableRow key={i}>
                              <TableCell className="text-xs font-medium">{c.name}</TableCell>
                              <TableCell className="text-xs font-mono">{c.employeeId}</TableCell>
                              <TableCell className="text-xs">{c.department}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </TabsContent>

                  <TabsContent value="timeline" className="mt-3">
                    <div className="space-y-3">
                      {selectedRecord.timeline.map((t, i) => (
                        <div key={i} className="flex gap-3 items-start">
                          <div className="flex flex-col items-center">
                            <div className={cn("w-3 h-3 rounded-full", i === 0 ? "bg-primary" : "bg-muted-foreground/40")} />
                            {i < selectedRecord.timeline.length - 1 && <div className="w-0.5 h-8 bg-border" />}
                          </div>
                          <div className="flex-1 pb-2">
                            <p className="text-sm font-medium">{t.action}</p>
                            <div className="flex gap-3 text-[10px] text-muted-foreground mt-0.5">
                              <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{t.date}</span>
                              <span className="flex items-center gap-1"><User className="h-3 w-3" />{t.by}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* ═══════ New Permit Dialog ═══════ */}
        <Dialog open={showNewForm} onOpenChange={v => { if (!v) { setShowNewForm(false); setNewFormTab("employee"); setCompanions([]); setEquipment([]) } }}>
          <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col" dir="rtl">
            <DialogHeader className="shrink-0">
              <DialogTitle className="flex items-center gap-2 text-base">
                <Shield className="h-5 w-5 text-primary" />
                نموذج تصريح دخول خارج أوقات العمل الرسمية
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmitNew} className="flex-1 overflow-y-auto space-y-0">
              <Tabs value={newFormTab} onValueChange={setNewFormTab}>
                <FormTabs
                  tabs={[
                    { id: "employee", label: "بيانات الموظف والتصريح", icon: User },
                    { id: "approval", label: "الاعتمادات", icon: CheckCircle2 },
                    { id: "companions", label: "المرافقون والمعدات", icon: Users },
                  ] as FormTabItem[]}
                  activeTab={newFormTab}
                  onTabChange={setNewFormTab}
                  className="mb-4 sticky top-0 z-10"
                />

                {/* Tab 1: Employee & Permit */}
                <TabsContent value="employee" className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">اسم الموظف *</Label><Input name="employeeName" required className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">الرقم الوظيفي *</Label><Input name="employeeId" required className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">القسم *</Label><Input name="department" required className="text-xs" /></div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">المسمى الوظيفي</Label><Input name="jobTitle" className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">رقم الجوال</Label><Input name="phone" type="tel" className="text-xs" /></div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">المرفق / المبنى *</Label>
                      <Select name="facility" defaultValue="المبنى الرئيسي">
                        <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="المبنى الرئيسي">المبنى الرئيسي</SelectItem>
                          <SelectItem value="مبنى الأكاديمية">مبنى الأكاديمية</SelectItem>
                          <SelectItem value="المستودعات">المستودعات</SelectItem>
                          <SelectItem value="المبنى الإداري">المبنى الإداري</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5"><Label className="text-xs">سبب الدخول *</Label><Textarea name="reason" required rows={2} className="text-xs" placeholder="اذكر سبب الحاجة للدخول خارج أوقات العمل الرسمية" /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">تاريخ الدخول *</Label><Input name="date" type="date" required className="text-xs" defaultValue={new Date().toISOString().split("T")[0]} /></div>
                    <div className="space-y-1.5"><Label className="text-xs">وقت الدخول المتوقع *</Label><Input name="expectedEntry" type="time" required className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">وقت الخروج المتوقع *</Label><Input name="expectedExit" type="time" required className="text-xs" /></div>
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("approval")}>التالي ← الاعتمادات</Button>
                  </div>
                </TabsContent>

                {/* Tab 2: Approvals */}
                <TabsContent value="approval" className="space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5"><Label className="text-xs">المدير المباشر *</Label><Input name="directManager" required className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">المعتمد *</Label><Input name="approver" required className="text-xs" /></div>
                    <div className="space-y-1.5"><Label className="text-xs">رقم التصريح الأمني</Label><Input name="securityPermitNumber" className="text-xs" /></div>
                  </div>
                  <div className="space-y-1.5"><Label className="text-xs">ملاحظات الاعتماد</Label><Textarea name="approvalNotes" rows={2} className="text-xs" /></div>
                  <div className="flex justify-between pt-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setNewFormTab("employee")}>→ السابق</Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setNewFormTab("companions")}>التالي ← المرافقون</Button>
                  </div>
                </TabsContent>

                {/* Tab 3: Companions & Equipment */}
                <TabsContent value="companions" className="space-y-4">
                  {/* Companions */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold flex items-center gap-1"><Users className="h-3.5 w-3.5 text-primary" /> المرافقون</p>
                    <div className="grid grid-cols-4 gap-2 items-end">
                      <div className="space-y-1"><Label className="text-[10px]">الاسم</Label><Input value={newCompanion.name} onChange={e => setNewCompanion(p => ({ ...p, name: e.target.value }))} className="text-xs h-8" /></div>
                      <div className="space-y-1"><Label className="text-[10px]">الرقم الوظيفي</Label><Input value={newCompanion.employeeId} onChange={e => setNewCompanion(p => ({ ...p, employeeId: e.target.value }))} className="text-xs h-8" /></div>
                      <div className="space-y-1"><Label className="text-[10px]">القسم</Label><Input value={newCompanion.department} onChange={e => setNewCompanion(p => ({ ...p, department: e.target.value }))} className="text-xs h-8" /></div>
                      <Button type="button" size="sm" variant="outline" className="h-8" onClick={addCompanion}><Plus className="h-3 w-3 ml-1" /> إضافة</Button>
                    </div>
                    {companions.length > 0 && (
                      <Table>
                        <TableHeader><TableRow><TableHead className="text-right text-[10px]">الاسم</TableHead><TableHead className="text-right text-[10px]">الرقم</TableHead><TableHead className="text-right text-[10px]">القسم</TableHead><TableHead className="text-right text-[10px] w-10"></TableHead></TableRow></TableHeader>
                        <TableBody>
                          {companions.map((c, i) => (
                            <TableRow key={i}>
                              <TableCell className="text-xs">{c.name}</TableCell>
                              <TableCell className="text-xs font-mono">{c.employeeId}</TableCell>
                              <TableCell className="text-xs">{c.department}</TableCell>
                              <TableCell><button type="button" onClick={() => setCompanions(prev => prev.filter((_, idx) => idx !== i))} className="action-icon delete"><Trash2 className="h-3 w-3" /></button></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </div>

                  {/* Equipment */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold flex items-center gap-1"><Package className="h-3.5 w-3.5 text-primary" /> المعدات والأدوات المصاحبة</p>
                    <div className="grid grid-cols-3 gap-2 items-end">
                      <div className="space-y-1"><Label className="text-[10px]">اسم المعدة/الأداة</Label><Input value={newEquipment.name} onChange={e => setNewEquipment(p => ({ ...p, name: e.target.value }))} className="text-xs h-8" /></div>
                      <div className="space-y-1"><Label className="text-[10px]">الكمية</Label><Input type="number" min="1" value={newEquipment.quantity} onChange={e => setNewEquipment(p => ({ ...p, quantity: parseInt(e.target.value) || 1 }))} className="text-xs h-8" /></div>
                      <Button type="button" size="sm" variant="outline" className="h-8" onClick={addEquipment}><Plus className="h-3 w-3 ml-1" /> إضافة</Button>
                    </div>
                    {equipment.length > 0 && (
                      <Table>
                        <TableHeader><TableRow><TableHead className="text-right text-[10px]">المعدة</TableHead><TableHead className="text-right text-[10px]">الكمية</TableHead><TableHead className="text-right text-[10px] w-10"></TableHead></TableRow></TableHeader>
                        <TableBody>
                          {equipment.map((eq, i) => (
                            <TableRow key={i}>
                              <TableCell className="text-xs">{eq.name}</TableCell>
                              <TableCell className="text-xs">{eq.quantity}</TableCell>
                              <TableCell><button type="button" onClick={() => setEquipment(prev => prev.filter((_, idx) => idx !== i))} className="action-icon delete"><Trash2 className="h-3 w-3" /></button></TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </div>

                  {/* Notes */}
                  <div className="space-y-1.5"><Label className="text-xs">ملاحظات عامة</Label><Textarea name="notes" rows={2} className="text-xs" /></div>

                  <div className="flex justify-between pt-2">
                    <Button type="button" variant="ghost" size="sm" onClick={() => setNewFormTab("approval")}>→ السابق</Button>
                    <Button type="submit" size="sm"><Plus className="h-4 w-4 ml-1" /> إنشاء التصريح</Button>
                  </div>
                </TabsContent>
              </Tabs>
            </form>
          </DialogContent>
        </Dialog>

      </div>
      </Layout>
  )
}
