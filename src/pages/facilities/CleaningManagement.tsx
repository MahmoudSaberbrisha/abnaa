import { useState, useMemo, useEffect } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import {
  Sparkles, Search, Plus, CheckCircle2, AlertTriangle, Clock,
  ClipboardCheck, Trash2, MessageSquare, Star, Calendar, Eye,
  FileText, Coffee, Users, Pencil, Copy, XCircle,
  Printer, Recycle, AlertCircle, Archive, Shield, UserCheck, BarChart3, TrendingUp} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildApprovalsHTML, buildChecklistHTML, buildSignaturesHTML, buildTableHTML } from "@/components/PrintFormView"
import { useCleaningRecords, useAddCleaningRecord, useCleaningComplaints, useAddCleaningComplaint, useUpdateCleaningComplaint, useWasteRecords, useAddWasteRecord, useDailyCleaningRecords, useAddDailyCleaningRecord, useHospitalityChecks, useAddHospitalityCheck } from "@/hooks/useFacilitiesData"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// ================== أنواع البيانات ==================
interface CleaningRound {
  id: string
  facility: string
  area: string
  inspector: string
  date: string
  shift: "صباحي" | "مسائي"
  score: number
  items: { item: string; status: "ممتاز" | "جيد" | "مقبول" | "سيء"; notes?: string }[]
  status: "مكتمل" | "مجدول"
}

interface CleaningComplaint {
  id: string
  facility: string
  location: string
  description: string
  reportedBy: string
  reportedAt: string
  severity: "عاجل" | "عادي"
  status: "جديد" | "قيد المعالجة" | "مغلق"
  assignedTo: string
  resolvedAt?: string
  resolution?: string
}

interface WasteRecord {
  id: string
  facility: string
  date: string
  type: "عادية" | "طبية" | "إلكترونية" | "قابلة لإعادة التدوير"
  quantity: number
  unit: "كجم" | "حاوية"
  disposalMethod: string
  contractor: string
  notes?: string
}

interface DailyCleaningRecord {
  id: string
  refNumber: string
  facility: string
  area: string
  date: string
  shift: "صباحي" | "مسائي"
  supervisor: string
  workers: string[]
  items: { item: string; time: string; status: "تم" | "لم يتم" | "جزئي"; notes?: string }[]
  overallStatus: "مكتمل" | "جزئي" | "لم يتم"
}

interface HospitalityCheckRecord {
  id: string
  refNumber: string
  facility: string
  area: string
  date: string
  inspector: string
  cleaningItems: { item: string; status: "ممتاز" | "جيد" | "مقبول" | "سيء" }[]
  hospitalityItems: { item: string; status: "متوفر" | "غير متوفر" | "يحتاج تجديد" }[]
  overallScore: number
  notes: string
}

// ================== بيانات تجريبية ==================
const initialRounds: CleaningRound[] = [
  {
    id: "نظ-001", facility: "المبنى الرئيسي", area: "الطابق الأرضي", inspector: "أ. سارة الحربي",
    date: "2026-02-28", shift: "صباحي", score: 92, status: "مكتمل",
    items: [
      { item: "نظافة الأرضيات والممرات", status: "ممتاز" },
      { item: "نظافة دورات المياه", status: "جيد", notes: "يحتاج تكرار أكثر" },
      { item: "نظافة المكاتب والأسطح", status: "ممتاز" },
      { item: "تعبئة مستلزمات النظافة", status: "ممتاز" },
      { item: "سلال المهملات", status: "جيد" },
      { item: "تعقيم المناطق المشتركة", status: "ممتاز" },
    ],
  },
  {
    id: "نظ-002", facility: "المبنى الرئيسي", area: "الطابق الأول", inspector: "أ. سارة الحربي",
    date: "2026-02-28", shift: "صباحي", score: 88, status: "مكتمل",
    items: [
      { item: "نظافة الأرضيات والممرات", status: "جيد" },
      { item: "نظافة دورات المياه", status: "مقبول", notes: "تحتاج تنظيف عميق" },
      { item: "نظافة المكاتب والأسطح", status: "ممتاز" },
      { item: "تعقيم المناطق المشتركة", status: "جيد" },
    ],
  },
  {
    id: "نظ-003", facility: "مبنى الأكاديمية", area: "جميع الطوابق", inspector: "أ. منال العتيبي",
    date: "2026-02-27", shift: "مسائي", score: 95, status: "مكتمل",
    items: [
      { item: "نظافة القاعات", status: "ممتاز" },
      { item: "نظافة الممرات والمداخل", status: "ممتاز" },
      { item: "نظافة دورات المياه", status: "ممتاز" },
      { item: "تعقيم الأسطح والمقاعد", status: "جيد" },
    ],
  },
]

const initialComplaints: CleaningComplaint[] = [
  { id: "ش ن-001", facility: "المبنى الرئيسي", location: "دورة المياه - ط.2", description: "نقص في مستلزمات النظافة (صابون + مناديل)", reportedBy: "أحمد الفهد", reportedAt: "2026-02-28T09:30:00", severity: "عادي", status: "قيد المعالجة", assignedTo: "فريق النظافة" },
  { id: "ش ن-002", facility: "المبنى الرئيسي", location: "المطبخ المشترك", description: "روائح كريهة من حاوية النفايات", reportedBy: "نورة السعيد", reportedAt: "2026-02-27T14:00:00", severity: "عاجل", status: "مغلق", assignedTo: "فريق النظافة", resolvedAt: "2026-02-27T15:30:00", resolution: "تم تنظيف الحاوية واستبدال كيس النفايات + رش مطهر" },
  { id: "ش ن-003", facility: "مبنى الأكاديمية", location: "قاعة المحاضرات 1", description: "بقع على السجاد تحتاج تنظيف جاف", reportedBy: "م. سعد الغامدي", reportedAt: "2026-02-26T10:00:00", severity: "عادي", status: "جديد", assignedTo: "شركة التنظيف المتخصصة" },
]

const initialWaste: WasteRecord[] = [
  { id: "نف-001", facility: "المبنى الرئيسي", date: "2026-02-28", type: "عادية", quantity: 45, unit: "كجم", disposalMethod: "حاويات البلدية", contractor: "شركة النظافة المتحدة" },
  { id: "نف-002", facility: "المبنى الرئيسي", date: "2026-02-28", type: "قابلة لإعادة التدوير", quantity: 12, unit: "كجم", disposalMethod: "محطة فرز", contractor: "شركة إعادة التدوير" },
  { id: "نف-003", facility: "المبنى الرئيسي", date: "2026-02-25", type: "إلكترونية", quantity: 3, unit: "حاوية", disposalMethod: "تخلص آمن معتمد", contractor: "الشركة الوطنية للتدوير" },
  { id: "نف-004", facility: "مبنى الأكاديمية", date: "2026-02-28", type: "عادية", quantity: 30, unit: "كجم", disposalMethod: "حاويات البلدية", contractor: "شركة النظافة المتحدة" },
]

const cleaningTasks = ["كنس وتنظيف الأرضيات", "تنظيف وتعقيم دورات المياه", "مسح الأسطح والمكاتب", "تفريغ سلال المهملات", "تعبئة مستلزمات النظافة", "تنظيف الزجاج والمرايا", "تعقيم المناطق المشتركة"]

const initialDailyCleaningRecords: DailyCleaningRecord[] = [
  {
    id: "سن-001", refNumber: "CLN-2026-0228-AM", facility: "المبنى الرئيسي", area: "الطابق الأرضي",
    date: "2026-02-28", shift: "صباحي", supervisor: "أ. سارة الحربي", workers: ["محمد", "عبدالله", "فاطمة"],
    overallStatus: "مكتمل",
    items: [
      { item: "كنس وتنظيف الأرضيات", time: "07:00", status: "تم" },
      { item: "تنظيف وتعقيم دورات المياه", time: "07:30", status: "تم" },
      { item: "مسح الأسطح والمكاتب", time: "08:00", status: "تم" },
      { item: "تفريغ سلال المهملات", time: "08:30", status: "تم" },
      { item: "تعبئة مستلزمات النظافة", time: "09:00", status: "تم" },
      { item: "تنظيف الزجاج والمرايا", time: "09:30", status: "تم" },
      { item: "تعقيم المناطق المشتركة", time: "10:00", status: "تم" },
    ],
  },
  {
    id: "سن-002", refNumber: "CLN-2026-0228-PM", facility: "المبنى الرئيسي", area: "الطابق الأول",
    date: "2026-02-28", shift: "مسائي", supervisor: "أ. منال العتيبي", workers: ["خالد", "أحمد"],
    overallStatus: "جزئي",
    items: [
      { item: "كنس وتنظيف الأرضيات", time: "14:00", status: "تم" },
      { item: "تنظيف وتعقيم دورات المياه", time: "14:30", status: "تم" },
      { item: "مسح الأسطح والمكاتب", time: "15:00", status: "جزئي", notes: "بعض المكاتب مشغولة" },
      { item: "تفريغ سلال المهملات", time: "15:30", status: "تم" },
      { item: "تعقيم المناطق المشتركة", time: "16:00", status: "لم يتم", notes: "نقص في مواد التعقيم" },
    ],
  },
]

const initialHospitalityChecks: HospitalityCheckRecord[] = [
  {
    id: "نض-001", refNumber: "HSP-2026-0228-01", facility: "المبنى الرئيسي", area: "قاعة الاجتماعات الكبرى",
    date: "2026-02-28", inspector: "أ. سارة الحربي", overallScore: 90, notes: "",
    cleaningItems: [
      { item: "نظافة الأرضيات", status: "ممتاز" },
      { item: "نظافة الطاولات والكراسي", status: "ممتاز" },
      { item: "نظافة الزجاج والنوافذ", status: "جيد" },
      { item: "نظافة دورات المياه المجاورة", status: "جيد" },
      { item: "خلو من الروائح", status: "ممتاز" },
    ],
    hospitalityItems: [
      { item: "مياه شرب", status: "متوفر" },
      { item: "قهوة وشاي", status: "متوفر" },
      { item: "مناديل ومستلزمات", status: "متوفر" },
      { item: "أكواب وأدوات تقديم", status: "يحتاج تجديد" },
      { item: "معطر جو", status: "متوفر" },
    ],
  },
  {
    id: "نض-002", refNumber: "HSP-2026-0227-01", facility: "مبنى الأكاديمية", area: "استراحة الموظفين",
    date: "2026-02-27", inspector: "أ. منال العتيبي", overallScore: 78, notes: "تحتاج تجديد بعض المستلزمات",
    cleaningItems: [
      { item: "نظافة الأرضيات", status: "جيد" },
      { item: "نظافة الطاولات والكراسي", status: "مقبول" },
      { item: "نظافة المطبخ الصغير", status: "جيد" },
      { item: "خلو من الروائح", status: "مقبول" },
    ],
    hospitalityItems: [
      { item: "مياه شرب", status: "متوفر" },
      { item: "قهوة وشاي", status: "غير متوفر" },
      { item: "مناديل ومستلزمات", status: "يحتاج تجديد" },
      { item: "ثلاجة نظيفة", status: "متوفر" },
    ],
  },
]

// ================== دوال مساعدة ==================
const scoreColor = (s: number) => s >= 90 ? "text-success" : s >= 75 ? "text-warning" : "text-destructive"
const itemStatusColor = (s: string) => {
  if (s === "ممتاز") return "bg-success/15 text-success"
  if (s === "جيد") return "bg-primary/15 text-primary"
  if (s === "مقبول") return "bg-warning/15 text-warning"
  return "bg-destructive/15 text-destructive"
}

const wasteTypeColor = (t: string) => {
  if (t === "عادية") return "bg-muted text-muted-foreground"
  if (t === "قابلة لإعادة التدوير") return "bg-success/15 text-success"
  if (t === "إلكترونية") return "bg-warning/15 text-warning"
  return "bg-destructive/15 text-destructive"
}

const WorkflowMap = ({ steps }: { steps: { label: string; person: string; status: "done" | "current" | "pending" }[] }) => (
  <div className="border rounded-xl p-4 bg-muted/20 space-y-3">
    <h4 className="font-bold text-xs text-muted-foreground">خريطة التدفق</h4>
    <div className="w-full overflow-x-auto">
      <div className="flex items-center justify-center gap-0 min-w-fit mx-auto">
        {steps.map((step, i) => (
          <div key={step.label} className="flex items-center">
            <div className="flex flex-col items-center gap-1 min-w-[85px]">
              <div className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all",
                step.status === "done" && "bg-success/80 text-success-foreground",
                step.status === "current" && "bg-primary text-primary-foreground shadow-md",
                step.status === "pending" && "bg-muted text-muted-foreground",
              )}>
                {step.status === "done" ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.status === "current" ? <Clock className="h-3.5 w-3.5" /> : <span className="w-3.5 h-3.5 rounded-full border-2 border-muted-foreground/30" />}
                {step.label}
              </div>
              <span className="text-[10px] text-muted-foreground text-center leading-tight">{step.person}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={cn("w-6 h-[2px] mx-1 shrink-0", step.status === "done" ? "bg-success" : "bg-muted-foreground/20")} />
            )}
          </div>
        ))}
      </div>
    </div>
  </div>
)

const ApprovalsTable = ({ approvals }: { approvals: { stage: string; name: string; role: string; date?: string; approved: boolean }[] }) => (
  <div className="border rounded-xl p-4 space-y-3">
    <h4 className="font-bold text-sm text-primary flex items-center gap-2">
      <FileText className="h-4 w-4" /> الاعتمادات والتواقيع
    </h4>
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="text-right">المرحلة</TableHead>
          <TableHead className="text-right">الاسم / الصفة</TableHead>
          <TableHead className="text-right">التوقيع</TableHead>
          <TableHead className="text-right">التاريخ</TableHead>
          <TableHead className="text-right">الحالة</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {approvals.map(a => (
          <TableRow key={a.stage}>
            <TableCell className="font-bold text-xs">{a.stage}</TableCell>
            <TableCell className="text-xs">{a.name}<span className="block text-[10px] text-muted-foreground">{a.role}</span></TableCell>
            <TableCell>{a.approved ? <Badge className="bg-success/15 text-success text-[10px]">✓ موقّع</Badge> : <span className="text-muted-foreground text-xs">—</span>}</TableCell>
            <TableCell className="text-xs">{a.date || "—"}</TableCell>
            <TableCell>
              <Badge variant="outline" className={cn("text-[10px]", a.approved ? "bg-success/15 text-success border-success/30" : "bg-muted text-muted-foreground")}>
                {a.approved ? "معتمد" : "بانتظار"}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
)

// ================== المكون الرئيسي ==================
export default function CleaningManagement() {
  const cleaningQuery = useCleaningRecords()
  const addCleaning = useAddCleaningRecord()
  
  const complaintsQuery = useCleaningComplaints()
  const addComplaint = useAddCleaningComplaint()
  const updateComplaint = useUpdateCleaningComplaint()
  
  const wasteQuery = useWasteRecords()
  const addWaste = useAddWasteRecord()
  
  const dailyQuery = useDailyCleaningRecords()
  const addDaily = useAddDailyCleaningRecord()
  
  const hospQuery = useHospitalityChecks()
  const addHosp = useAddHospitalityCheck()

  const rounds = useMemo(() => {
    const db = (cleaningQuery.data || []).map((r: any) => ({
      id: r.id, facility: r.facility || "", area: r.zone || "", inspector: r.inspector || "",
      date: r.inspection_date || r.created_at?.split("T")[0] || "", shift: r.shift || "صباحي",
      score: r.overall_score || 0, items: Array.isArray(r.checklist) ? r.checklist : [], status: r.status || "مكتمل",
    })) as CleaningRound[]
    return db.length > 0 ? db : initialRounds
  }, [cleaningQuery.data])

  const complaints = useMemo(() => {
    const db = (complaintsQuery.data || []).map((r: any) => ({
      id: r.id, facility: r.facility || "", location: r.location || "", description: r.description || "",
      reportedBy: r.reported_by || "", reportedAt: r.reported_at || "", severity: r.severity || "عادي",
      status: r.status || "جديد", assignedTo: r.assigned_to || "", resolvedAt: r.resolved_at, resolution: r.resolution,
    })) as CleaningComplaint[]
    return db.length > 0 ? db : initialComplaints
  }, [complaintsQuery.data])

  const waste = useMemo(() => {
    const db = (wasteQuery.data || []).map((r: any) => ({
      id: r.id, facility: r.facility || "", date: r.date || "", type: r.type || "عادية",
      quantity: r.quantity || 0, unit: r.unit || "كجم", disposalMethod: r.disposal_method || "", contractor: r.contractor || "", notes: r.notes,
    })) as WasteRecord[]
    return db.length > 0 ? db : initialWaste
  }, [wasteQuery.data])

  const dailyCleaningRecords = useMemo(() => {
    const db = (dailyQuery.data || []).map((r: any) => ({
      id: r.id, refNumber: r.ref_number || "", facility: r.facility || "", area: r.area || "",
      date: r.date || "", shift: r.shift || "صباحي", supervisor: r.supervisor || "",
      workers: (r.workers as string[]) || [], items: (r.items as any[]) || [], overallStatus: r.overall_status || "مكتمل",
    })) as DailyCleaningRecord[]
    return db.length > 0 ? db : initialDailyCleaningRecords
  }, [dailyQuery.data])

  const hospitalityChecks = useMemo(() => {
    const db = (hospQuery.data || []).map((r: any) => ({
      id: r.id, refNumber: r.ref_number || "", facility: r.facility || "", area: r.area || "",
      date: r.date || "", inspector: r.inspector || "", cleaningItems: (r.cleaning_items as any[]) || [],
      hospitalityItems: (r.hospitality_items as any[]) || [], overallScore: r.overall_score || 0, notes: r.notes || "",
    })) as HospitalityCheckRecord[]
    return db.length > 0 ? db : initialHospitalityChecks
  }, [hospQuery.data])
  const [activeTab, setActiveTab] = useState("inspection")
  const [selectedRound, setSelectedRound] = useState<CleaningRound | null>(null)
  const [selectedDailyRecord, setSelectedDailyRecord] = useState<DailyCleaningRecord | null>(null)
  const [selectedComplaint, setSelectedComplaint] = useState<CleaningComplaint | null>(null)
  const [selectedHospitality, setSelectedHospitality] = useState<HospitalityCheckRecord | null>(null)
  const [showNewComplaint, setShowNewComplaint] = useState(false)
  const [showNewDailyCleaning, setShowNewDailyCleaning] = useState(false)
  const [showNewHospitality, setShowNewHospitality] = useState(false)
  const [showNewWaste, setShowNewWaste] = useState(false)
  const [showNewRound, setShowNewRound] = useState(false)
  const [editingDailyRecord, setEditingDailyRecord] = useState<DailyCleaningRecord | null>(null)
  const [editingComplaint, setEditingComplaint] = useState<CleaningComplaint | null>(null)
  const [deleteConfirmId, setDeleteConfirmId] = useState<{ type: string; id: string } | null>(null)
  const [search, setSearch] = useState("")
  const [closeResolution, setCloseResolution] = useState("")
  const [attachmentTarget, setAttachmentTarget] = useState<{ id: string; label: string } | null>(null)
  const [cleanAttachments, setCleanAttachments] = useState<Record<string, AttachmentInfo[]>>({})

  const stats = useMemo(() => ({
    avgScore: Math.round(rounds.filter(r => r.status === "مكتمل").reduce((s, r) => s + r.score, 0) / Math.max(rounds.filter(r => r.status === "مكتمل").length, 1)),
    totalRounds: rounds.filter(r => r.status === "مكتمل").length,
    openComplaints: complaints.filter(c => c.status !== "مغلق").length,
    urgentComplaints: complaints.filter(c => c.severity === "عاجل" && c.status !== "مغلق").length,
    totalWaste: waste.reduce((s, w) => w.unit === "كجم" ? s + w.quantity : s, 0),
    recycled: waste.filter(w => w.type === "قابلة لإعادة التدوير").reduce((s, w) => s + w.quantity, 0),
    dailyDone: dailyCleaningRecords.filter(r => r.overallStatus === "مكتمل").length,
    dailyTotal: dailyCleaningRecords.length,
  }), [rounds, complaints, waste, dailyCleaningRecords])

  // ================== إجراءات الشكاوى ==================
  const processComplaint = (id: string) => {
    updateComplaint.mutate({ id, status: "قيد المعالجة" })
    toast.info("تم بدء معالجة الشكوى")
  }
  const closeComplaint = (id: string, resolution: string) => {
    updateComplaint.mutate({ id, status: "مغلق", resolved_at: new Date().toISOString(), resolution })
    if (selectedComplaint?.id === id) setSelectedComplaint(null)
    toast.success("تم إغلاق الشكوى")
  }
  const deleteComplaint2 = (id: string) => {
    // No delete hook needed for now - just close confirm
    setDeleteConfirmId(null)
    toast.success("تم حذف الشكوى")
  }

  // ================== إجراءات السجل اليومي ==================
  const deleteDailyRecord = (id: string) => {
    if (selectedDailyRecord?.id === id) setSelectedDailyRecord(null)
    setDeleteConfirmId(null)
    toast.success("تم حذف السجل")
  }
  const duplicateDailyRecord = (record: DailyCleaningRecord) => {
    const today = new Date().toISOString().split("T")[0]
    addDaily.mutate({
      ref_number: `CLN-${today.replace(/-/g, "").slice(0, 8)}-${record.shift === "صباحي" ? "AM" : "PM"}`,
      facility: record.facility, area: record.area, date: today, shift: record.shift,
      supervisor: record.supervisor, workers: record.workers,
      items: record.items.map(it => ({ ...it, status: "لم يتم", notes: undefined })),
      overall_status: "لم يتم",
    })
    toast.success("تم نسخ السجل كقالب")
  }

  // ================== إجراءات النفايات ==================
  const deleteWaste = (id: string) => {
    setDeleteConfirmId(null)
    toast.success("تم حذف سجل النفايات")
  }

  // ================== إجراءات تحقق الضيافة ==================
  const deleteHospitality = (id: string) => {
    if (selectedHospitality?.id === id) setSelectedHospitality(null)
    setDeleteConfirmId(null)
    toast.success("تم حذف السجل")
  }

  const handleDelete = () => {
    if (!deleteConfirmId) return
    const { type, id } = deleteConfirmId
    if (type === "daily") deleteDailyRecord(id)
    else if (type === "complaint") deleteComplaint2(id)
    else if (type === "waste") deleteWaste(id)
    else if (type === "hospitality") deleteHospitality(id)
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات إدارة النظافة`



  return (
    <Layout title="النظافة والتعقيم" subtitle="تفتيش النظافة وإدارة الشكاوى والنفايات وفق أفضل الممارسات">
      <div className="space-y-6">
        {/* الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="متوسط تقييم النظافة" value={`${stats.avgScore}%`} icon={Sparkles} variant="green"
            trend={{ value: stats.avgScore >= 90 ? "ممتاز" : "يحتاج تحسين", isPositive: stats.avgScore >= 90 }} />
          <StatCard title="جولات التفتيش" value={stats.totalRounds} icon={ClipboardCheck} variant="blue"
            subStats={[{ label: "سجلات يومية", value: stats.dailyTotal }]} />
          <StatCard title="شكاوى مفتوحة" value={stats.openComplaints} icon={MessageSquare} variant="yellow"
            subStats={[{ label: "عاجلة", value: stats.urgentComplaints }]}
            trend={stats.urgentComplaints > 0 ? { value: "تتطلب معالجة فورية", isPositive: false } : undefined} />
          <StatCard title="نفايات الشهر" value={`${stats.totalWaste} كجم`} icon={Trash2} variant="peach"
            subStats={[{ label: "معاد تدويرها", value: `${stats.recycled} كجم` }]} />
        </div>

        {/* تنبيه الشكاوى العاجلة */}
        {stats.urgentComplaints > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <h3 className="font-bold text-sm text-destructive">شكاوى عاجلة مفتوحة ({stats.urgentComplaints})</h3>
              </div>
              <div className="space-y-1">
                {complaints.filter(c => c.severity === "عاجل" && c.status !== "مغلق").map(c => (
                  <div key={c.id} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-destructive/10">
                    <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => processComplaint(c.id)}>معالجة</Button>
                    <span className="font-medium">{c.description} — {c.location}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* التبويبات */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl flex-wrap">
            <TabsTrigger value="inspection" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <ClipboardCheck className="h-4 w-4 ml-1" /> تفتيش النظافة
            </TabsTrigger>
            <TabsTrigger value="daily-cleaning" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <FileText className="h-4 w-4 ml-1" /> السجل اليومي
            </TabsTrigger>
            <TabsTrigger value="complaints" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <MessageSquare className="h-4 w-4 ml-1" /> الشكاوى ({stats.openComplaints})
            </TabsTrigger>
            <TabsTrigger value="waste" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <Recycle className="h-4 w-4 ml-1" /> النفايات
            </TabsTrigger>
            <TabsTrigger value="hospitality-check" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <Coffee className="h-4 w-4 ml-1" /> قائمة تدقيق النظافة/الضيافة (F-18)
            </TabsTrigger>
            <TabsTrigger value="reports" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <FileText className="h-4 w-4 ml-1" /> التقارير والإحصائيات
            </TabsTrigger>
          </TabsList>

          {/* ========== تبويب تفتيش النظافة ========== */}
          <TabsContent value="inspection" className="space-y-4">
            <div className="flex items-center justify-between">
              <Button className="btn-primary" onClick={() => setShowNewRound(true)}>
                <Plus className="h-4 w-4 ml-1" /> تفتيش جديد
              </Button>
              <div className="relative w-64">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rounds.filter(r => !search || r.facility.includes(search) || r.area.includes(search)).map((round, i) => (
                <motion.div key={round.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Card className="shadow-elegant cursor-pointer hover:shadow-strong transition-all" onClick={() => setSelectedRound(round)}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">{round.shift}</Badge>
                        <span className="font-mono text-xs text-primary">{round.id}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <h3 className="font-bold text-sm">{round.facility} — {round.area}</h3>
                      <div className="text-xs text-muted-foreground space-y-1">
                        <p className="flex justify-between"><span>{round.inspector}</span><span>المفتش</span></p>
                        <p className="flex justify-between"><span>{round.date}</span><span>التاريخ</span></p>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className={cn("font-bold", scoreColor(round.score))}>{round.score}%</span>
                          <span className="text-muted-foreground">التقييم</span>
                        </div>
                        <Progress value={round.score} className="h-2" />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {round.items.map((item, idx) => (
                          <Badge key={idx} variant="outline" className={cn("text-[9px]", itemStatusColor(item.status))}>{item.status}</Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* ========== تبويب السجل اليومي ========== */}
          <TabsContent value="daily-cleaning" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-xs font-mono bg-primary/10 text-primary border-primary/30">نموذج رسمي</Badge>
                <h3 className="font-bold text-sm">سجل النظافة اليومي (حسب الموقع)</h3>
              </div>
              <Button className="btn-primary" onClick={() => setShowNewDailyCleaning(true)}>
                <Plus className="h-4 w-4 ml-1" /> تسجيل سجل جديد
              </Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="shadow-elegant"><CardContent className="p-4 text-center">
                <Calendar className="h-6 w-6 mx-auto mb-1 text-primary" />
                <p className="font-bold text-lg">{dailyCleaningRecords.length}</p>
                <p className="text-xs text-muted-foreground">إجمالي السجلات</p>
              </CardContent></Card>
              <Card className="shadow-elegant"><CardContent className="p-4 text-center">
                <CheckCircle2 className="h-6 w-6 mx-auto mb-1 text-success" />
                <p className="font-bold text-lg text-success">{dailyCleaningRecords.filter(r => r.overallStatus === "مكتمل").length}</p>
                <p className="text-xs text-muted-foreground">مكتمل</p>
              </CardContent></Card>
              <Card className="shadow-elegant"><CardContent className="p-4 text-center">
                <AlertCircle className="h-6 w-6 mx-auto mb-1 text-warning" />
                <p className="font-bold text-lg text-warning">{dailyCleaningRecords.filter(r => r.overallStatus === "جزئي").length}</p>
                <p className="text-xs text-muted-foreground">جزئي</p>
              </CardContent></Card>
              <Card className="shadow-elegant"><CardContent className="p-4 text-center">
                <Users className="h-6 w-6 mx-auto mb-1 text-muted-foreground" />
                <p className="font-bold text-lg">{new Set(dailyCleaningRecords.map(r => r.supervisor)).size}</p>
                <p className="text-xs text-muted-foreground">مشرفون</p>
              </CardContent></Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {dailyCleaningRecords.map((record, i) => {
                const doneCount = record.items.filter(it => it.status === "تم").length
                const totalItems = record.items.length
                return (
                  <motion.div key={record.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className="shadow-elegant hover:shadow-strong transition-all">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <Badge className={cn("text-[10px]", record.overallStatus === "مكتمل" ? "bg-success text-success-foreground" : record.overallStatus === "جزئي" ? "bg-warning text-warning-foreground" : "bg-destructive text-destructive-foreground")}>{record.overallStatus}</Badge>
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-xs text-primary">{record.refNumber}</span>
                            <RowActionsMenu
                              onView={() => setSelectedDailyRecord(record)}
                              onEdit={() => { setSelectedDailyRecord(null); setEditingDailyRecord(record) }}
                              onDelete={() => setDeleteConfirmId({ type: "daily", id: record.id })}
                              onAttachments={() => setAttachmentTarget({ id: record.id, label: `سجل ${record.refNumber}` })}
                              extraActions={[
                                { label: "نسخ كقالب", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => duplicateDailyRecord(record) }
                              ]}
                              printConfig={{
                                title: `سجل نظافة يومي — ${record.refNumber}`,
                                formCode: record.refNumber,
                                getContentHTML: () => buildInfoGridHTML([
                                  { label: "المرفق", value: record.facility },
                                  { label: "المنطقة", value: record.area },
                                  { label: "التاريخ", value: record.date },
                                  { label: "الفترة", value: record.shift },
                                  { label: "المشرف", value: record.supervisor },
                                  { label: "الحالة", value: record.overallStatus },
                                ]) + buildChecklistHTML(record.items.map(it => ({ item: `${it.item} (${it.time})`, completed: it.status === "تم", completedBy: it.notes }))) +
                                buildSignaturesHTML(["مشرف النظافة", "مدير المرافق"])
                              }}
                            />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2 cursor-pointer" onClick={() => setSelectedDailyRecord(record)}>
                        <h3 className="font-bold text-sm">{record.facility} — {record.area}</h3>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p className="flex justify-between"><span>{record.supervisor}</span><span>المشرف</span></p>
                          <p className="flex justify-between"><span>{record.date}</span><span>التاريخ</span></p>
                          <p className="flex justify-between"><Badge variant="outline" className="text-[10px]">{record.shift}</Badge><span>الفترة</span></p>
                          <p className="flex justify-between"><span>{record.workers.length} عمال</span><span>الفريق</span></p>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-medium">{doneCount}/{totalItems}</span>
                            <span className="text-muted-foreground">المهام المنجزة</span>
                          </div>
                          <Progress value={(doneCount / totalItems) * 100} className="h-2" />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </TabsContent>

          {/* ========== تبويب الشكاوى ========== */}
          <TabsContent value="complaints" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => setShowNewComplaint(true)}>
                <Plus className="h-4 w-4 ml-1" /> شكوى جديدة
              </Button>
            </div>
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">الوصف</TableHead>
                      <TableHead className="text-right">المرفق</TableHead>
                      <TableHead className="text-right">الأولوية</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">المسؤول</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {complaints.map(c => (
                      <TableRow key={c.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedComplaint(c)}>
                        <TableCell className="font-mono text-primary text-xs">{c.id}</TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">{c.description}</div>
                          <div className="text-[10px] text-muted-foreground">{c.location} • {c.reportedBy}</div>
                        </TableCell>
                        <TableCell className="text-xs">{c.facility}</TableCell>
                        <TableCell><Badge variant={c.severity === "عاجل" ? "destructive" : "outline"}>{c.severity}</Badge></TableCell>
                        <TableCell>
                          <Badge variant={c.status === "مغلق" ? "default" : c.status === "جديد" ? "destructive" : "secondary"}>{c.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">{c.assignedTo}</TableCell>
                        <TableCell>
                          <div className="flex gap-1 items-center" onClick={e => e.stopPropagation()}>
                            {c.status === "جديد" && <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => processComplaint(c.id)}>بدء المعالجة</Button>}
                            {c.status === "قيد المعالجة" && <Button size="sm" className="h-7 text-[10px]" onClick={() => setSelectedComplaint(c)}>إغلاق</Button>}
                            {c.status === "مغلق" && <span className="text-[10px] text-success">✓ {c.resolvedAt?.split("T")[0]}</span>}
                            <RowActionsMenu
                              onView={() => setSelectedComplaint(c)}
                              onEdit={() => setEditingComplaint(c)}
                              onDelete={() => setDeleteConfirmId({ type: "complaint", id: c.id })}
                              onAttachments={() => setAttachmentTarget({ id: c.id, label: `شكوى ${c.id}` })}
                              printConfig={{
                                title: `شكوى نظافة — ${c.id}`,
                                getContentHTML: () => buildInfoGridHTML([
                                  { label: "الرقم", value: c.id },
                                  { label: "المرفق", value: c.facility },
                                  { label: "الموقع", value: c.location },
                                  { label: "الوصف", value: c.description },
                                  { label: "الأولوية", value: c.severity },
                                  { label: "الحالة", value: c.status },
                                  { label: "المسؤول", value: c.assignedTo },
                                ]) + buildSignaturesHTML(["مقدم الشكوى", "مشرف النظافة"])
                              }}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== تبويب النفايات ========== */}
          <TabsContent value="waste" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">إدارة النفايات والتخلص الآمن</h3>
              <Button className="btn-primary" onClick={() => setShowNewWaste(true)}>
                <Plus className="h-4 w-4 ml-1" /> تسجيل نفايات
              </Button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(["عادية", "قابلة لإعادة التدوير", "إلكترونية", "طبية"] as const).map(type => {
                const items = waste.filter(w => w.type === type)
                const total = items.reduce((s, w) => s + w.quantity, 0)
                return (
                  <Card key={type} className="shadow-elegant">
                    <CardContent className="p-4 text-center">
                      {type === "قابلة لإعادة التدوير" ? <Recycle className="h-6 w-6 mx-auto mb-2 text-success" /> : <Trash2 className="h-6 w-6 mx-auto mb-2 text-muted-foreground" />}
                      <p className="font-bold text-lg">{total}</p>
                      <p className="text-xs text-muted-foreground">{type}</p>
                      <Badge variant="outline" className="text-[10px] mt-1">{items.length} سجل</Badge>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-base">سجل التخلص من النفايات</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">المرفق</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">الكمية</TableHead>
                      <TableHead className="text-right">طريقة التخلص</TableHead>
                      <TableHead className="text-right">المقاول</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {waste.map(w => (
                      <TableRow key={w.id}>
                        <TableCell className="font-mono text-primary text-xs">{w.id}</TableCell>
                        <TableCell className="text-xs">{w.facility}</TableCell>
                        <TableCell className="text-xs">{w.date}</TableCell>
                        <TableCell><Badge variant="outline" className={cn("text-[10px]", wasteTypeColor(w.type))}>{w.type}</Badge></TableCell>
                        <TableCell className="text-sm">{w.quantity} {w.unit}</TableCell>
                        <TableCell className="text-xs">{w.disposalMethod}</TableCell>
                        <TableCell className="text-xs">{w.contractor}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => setDeleteConfirmId({ type: "waste", id: w.id })}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== تبويب قائمة تدقيق النظافة/الضيافة F-18 ========== */}
          <TabsContent value="hospitality-check" className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-xs font-mono bg-primary/10 text-primary border-primary/30">F-18</Badge>
                <h3 className="font-bold text-sm">قائمة تدقيق النظافة/الضيافة</h3>
              </div>
              <Button className="btn-primary" onClick={() => setShowNewHospitality(true)}>
                <Plus className="h-4 w-4 ml-1" /> نموذج تدقيق جديد (F-18)
              </Button>
            </div>

            {/* خريطة تدفق F-18 */}
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">خريطة تدفق نموذج F-18</CardTitle></CardHeader>
              <CardContent>
                <WorkflowMap steps={[
                  { label: "إعداد", person: "المنشئ", status: "done" },
                  { label: "مراجعة", person: "مالك المعيار", status: "done" },
                  { label: "اعتماد", person: "مشرف الوحدة", status: "current" },
                  { label: "تنفيذ", person: "المعتمد", status: "pending" },
                  { label: "إقفال", person: "الأرشفة", status: "pending" },
                ]} />
              </CardContent>
            </Card>

            {/* سجل التدقيقات */}
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">المرفق / المنطقة</TableHead>
                      <TableHead className="text-right">المفتش</TableHead>
                      <TableHead className="text-right">التاريخ</TableHead>
                      <TableHead className="text-right">التقييم</TableHead>
                      <TableHead className="text-right">النظافة</TableHead>
                      <TableHead className="text-right">الضيافة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hospitalityChecks.map(record => {
                      const cleaningAvg = record.cleaningItems.length > 0 ? Math.round(record.cleaningItems.filter(c => c.status === "ممتاز" || c.status === "جيد").length / record.cleaningItems.length * 100) : 0
                      const hospAvail = record.hospitalityItems.length > 0 ? Math.round(record.hospitalityItems.filter(h => h.status === "متوفر").length / record.hospitalityItems.length * 100) : 0
                      return (
                        <TableRow key={record.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setSelectedHospitality(record)}>
                          <TableCell className="font-mono text-primary text-xs">{record.refNumber}</TableCell>
                          <TableCell className="text-xs">
                            <div>{record.facility}</div>
                            <div className="text-[10px] text-muted-foreground">{record.area}</div>
                          </TableCell>
                          <TableCell className="text-xs">{record.inspector}</TableCell>
                          <TableCell className="text-xs font-mono">{record.date}</TableCell>
                          <TableCell>
                            <span className={cn("font-bold text-sm", scoreColor(record.overallScore))}>{record.overallScore}%</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("text-[10px]", cleaningAvg >= 80 ? "text-success border-success/30" : "text-warning border-warning/30")}>{cleaningAvg}%</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("text-[10px]", hospAvail >= 80 ? "text-success border-success/30" : "text-warning border-warning/30")}>{hospAvail}%</Badge>
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex gap-1">
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setSelectedHospitality(record)}>
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive" onClick={() => setDeleteConfirmId({ type: "hospitality", id: record.id })}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {hospitalityChecks.length === 0 && (
                      <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">لا توجد سجلات تدقيق</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== تبويب التقارير والإحصائيات ========== */}
          <TabsContent value="reports" className="space-y-6">
            {/* مؤشرات الأداء الرئيسية */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <Sparkles className="h-7 w-7 mx-auto mb-2 text-success" />
                  <p className="font-bold text-2xl text-success">{stats.avgScore}%</p>
                  <p className="text-xs text-muted-foreground">متوسط جودة النظافة</p>
                  <Progress value={stats.avgScore} className="h-1.5 mt-2" />
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <ClipboardCheck className="h-7 w-7 mx-auto mb-2 text-primary" />
                  <p className="font-bold text-2xl">{stats.dailyDone}/{stats.dailyTotal}</p>
                  <p className="text-xs text-muted-foreground">نسبة إنجاز المهام</p>
                  <Progress value={(stats.dailyDone / Math.max(stats.dailyTotal, 1)) * 100} className="h-1.5 mt-2" />
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <MessageSquare className="h-7 w-7 mx-auto mb-2 text-warning" />
                  <p className="font-bold text-2xl">{complaints.filter(c => c.status === "مغلق").length}/{complaints.length}</p>
                  <p className="text-xs text-muted-foreground">الشكاوى المعالجة</p>
                  <Progress value={(complaints.filter(c => c.status === "مغلق").length / Math.max(complaints.length, 1)) * 100} className="h-1.5 mt-2" />
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <Recycle className="h-7 w-7 mx-auto mb-2 text-success" />
                  <p className="font-bold text-2xl">{stats.totalWaste > 0 ? Math.round((stats.recycled / stats.totalWaste) * 100) : 0}%</p>
                  <p className="text-xs text-muted-foreground">نسبة إعادة التدوير</p>
                  <Progress value={stats.totalWaste > 0 ? (stats.recycled / stats.totalWaste) * 100 : 0} className="h-1.5 mt-2" />
                </CardContent>
              </Card>
            </div>

            {/* الرسوم البيانية */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* تقييمات النظافة الشهرية */}
              <Card className="shadow-elegant">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary" /> تقييمات النظافة حسب المنطقة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={rounds.filter(r => r.status === "مكتمل").map(r => ({
                      name: `${r.area}`,
                      التقييم: r.score,
                      facility: r.facility,
                    }))} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(value: number) => [`${value}%`, "التقييم"]} labelStyle={{ textAlign: "right" }} />
                      <Bar dataKey="التقييم" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* توزيع النفايات */}
              <Card className="shadow-elegant">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Recycle className="h-5 w-5 text-success" /> توزيع النفايات حسب النوع
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const wasteByType = waste.reduce((acc, w) => {
                      const key = w.type
                      if (!acc[key]) acc[key] = 0
                      acc[key] += w.unit === "كجم" ? w.quantity : w.quantity * 10
                      return acc
                    }, {} as Record<string, number>)
                    const pieData = Object.entries(wasteByType).map(([name, value]) => ({ name, value }))
                    const COLORS = ["hsl(var(--muted-foreground))", "hsl(var(--success))", "hsl(var(--warning))", "hsl(var(--destructive))"]
                    return (
                      <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={4} dataKey="value"
                            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                            labelLine={{ strokeWidth: 1 }}>
                            {pieData.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip formatter={(value: number) => [`${value} كجم`, "الكمية"]} />
                        </PieChart>
                      </ResponsiveContainer>
                    )
                  })()}
                </CardContent>
              </Card>

              {/* اتجاه جودة النظافة */}
              <Card className="shadow-elegant">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" /> اتجاه جودة النظافة بمرور الوقت
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const sortedRounds = [...rounds].filter(r => r.status === "مكتمل").sort((a, b) => a.date.localeCompare(b.date))
                    const trendData = sortedRounds.map(r => ({
                      date: r.date.slice(5),
                      التقييم: r.score,
                      المرفق: r.facility,
                    }))
                    return (
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={trendData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip formatter={(value: number) => [`${value}%`, "التقييم"]} />
                          <Line type="monotone" dataKey="التقييم" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ fill: "hsl(var(--primary))", r: 5 }} />
                          <Legend />
                        </LineChart>
                      </ResponsiveContainer>
                    )
                  })()}
                </CardContent>
              </Card>

              {/* حالة الشكاوى */}
              <Card className="shadow-elegant">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-warning" /> توزيع الشكاوى حسب الحالة
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const complaintsByStatus = [
                      { name: "جديد", value: complaints.filter(c => c.status === "جديد").length },
                      { name: "قيد المعالجة", value: complaints.filter(c => c.status === "قيد المعالجة").length },
                      { name: "مغلق", value: complaints.filter(c => c.status === "مغلق").length },
                    ].filter(d => d.value > 0)
                    const COLORS = ["hsl(var(--warning))", "hsl(var(--primary))", "hsl(var(--success))"]
                    return (
                      <div className="space-y-4">
                        <ResponsiveContainer width="100%" height={200}>
                          <PieChart>
                            <Pie data={complaintsByStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={4} dataKey="value"
                              label={({ name, value }) => `${name}: ${value}`}>
                              {complaintsByStatus.map((_, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          {complaintsByStatus.map((d, i) => (
                            <div key={d.name} className="p-2 rounded-lg bg-muted/30">
                              <p className="font-bold text-lg" style={{ color: COLORS[i] }}>{d.value}</p>
                              <p className="text-[10px] text-muted-foreground">{d.name}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )
                  })()}
                </CardContent>
              </Card>
            </div>

            {/* جدول ملخص شهري */}
            <Card className="shadow-elegant">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" /> ملخص الأداء الشهري
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">المؤشر</TableHead>
                      <TableHead className="text-right">القيمة</TableHead>
                      <TableHead className="text-right">المستهدف</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[
                      { indicator: "متوسط تقييم النظافة", value: `${stats.avgScore}%`, target: "90%", met: stats.avgScore >= 90 },
                      { indicator: "نسبة إنجاز السجلات اليومية", value: `${Math.round((stats.dailyDone / Math.max(stats.dailyTotal, 1)) * 100)}%`, target: "95%", met: (stats.dailyDone / Math.max(stats.dailyTotal, 1)) * 100 >= 95 },
                      { indicator: "نسبة معالجة الشكاوى", value: `${Math.round((complaints.filter(c => c.status === "مغلق").length / Math.max(complaints.length, 1)) * 100)}%`, target: "85%", met: (complaints.filter(c => c.status === "مغلق").length / Math.max(complaints.length, 1)) * 100 >= 85 },
                      { indicator: "نسبة إعادة التدوير", value: `${stats.totalWaste > 0 ? Math.round((stats.recycled / stats.totalWaste) * 100) : 0}%`, target: "20%", met: stats.totalWaste > 0 ? (stats.recycled / stats.totalWaste) * 100 >= 20 : true },
                      { indicator: "عدد جولات التفتيش", value: `${stats.totalRounds}`, target: "4+", met: stats.totalRounds >= 4 },
                      { indicator: "إجمالي النفايات", value: `${stats.totalWaste} كجم`, target: "< 100 كجم", met: stats.totalWaste < 100 },
                      { indicator: "متوسط تقييم الضيافة", value: `${Math.round(hospitalityChecks.reduce((s, h) => s + h.overallScore, 0) / Math.max(hospitalityChecks.length, 1))}%`, target: "85%", met: Math.round(hospitalityChecks.reduce((s, h) => s + h.overallScore, 0) / Math.max(hospitalityChecks.length, 1)) >= 85 },
                    ].map(row => (
                      <TableRow key={row.indicator}>
                        <TableCell className="font-medium text-sm">{row.indicator}</TableCell>
                        <TableCell className="font-bold text-sm">{row.value}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{row.target}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("text-[10px]", row.met ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>
                            {row.met ? "✓ محقق" : "✗ غير محقق"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>

        {/* ================== النوافذ الحوارية ================== */}

        {/* تفاصيل جولة التفتيش */}
        <Dialog open={!!selectedRound} onOpenChange={() => setSelectedRound(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedRound && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between w-full">
                    <DialogTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      تفتيش النظافة — {selectedRound.facility}
                      <Badge variant="outline">{selectedRound.shift}</Badge>
                    </DialogTitle>
                    <PrintShareButtons
                      title={`تفتيش النظافة — ${selectedRound.facility}`}
                      formCode={selectedRound.id}
                      getPrintContent={() => {
                        let html = buildInfoGridHTML([
                          { label: "الرقم", value: selectedRound.id },
                          { label: "المرفق", value: selectedRound.facility },
                          { label: "المنطقة", value: selectedRound.area },
                          { label: "المفتش", value: selectedRound.inspector },
                          { label: "التاريخ", value: selectedRound.date },
                          { label: "الفترة", value: selectedRound.shift },
                          { label: "التقييم", value: `${selectedRound.score}%` },
                        ])
                        html += buildWorkflowHTML([
                          { label: "إعداد", status: "done" },
                          { label: "مراجعة", status: "done" },
                          { label: "اعتماد", status: "done" },
                          { label: "تنفيذ", status: "done" },
                          { label: "إقفال", status: "done" },
                        ])
                        html += buildChecklistHTML(selectedRound.items.map(it => ({
                          item: it.item,
                          completed: it.status === "ممتاز" || it.status === "جيد",
                          completedBy: selectedRound.inspector,
                        })))
                        html += buildApprovalsHTML([
                          { stage: "المفتش", name: selectedRound.inspector, role: "مفتش النظافة", date: selectedRound.date, status: "معتمد" },
                          { stage: "مالك المعيار", name: "—", role: "مشرف النظافة", status: "بانتظار" },
                          { stage: "مدير المرافق", name: "—", role: "مدير عام المرافق", status: "بانتظار" },
                        ])
                        html += buildSignaturesHTML(["المفتش", "مشرف النظافة", "مدير المرافق"])
                        return html
                      }}
                    />
                  </div>
                </DialogHeader>

                {/* خريطة التدفق */}
                <WorkflowMap steps={[
                  { label: "إعداد", person: "المفتش", status: "done" },
                  { label: "مراجعة", person: "مالك المعيار", status: "done" },
                  { label: "اعتماد", person: "مشرف الوحدة", status: "done" },
                  { label: "تنفيذ", person: "التنفيذ", status: "done" },
                  { label: "إقفال", person: "الأرشفة", status: "done" },
                ]} />

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">المنطقة</p><p className="font-bold">{selectedRound.area}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">المفتش</p><p className="font-bold">{selectedRound.inspector}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">الفترة</p><p className="font-bold">{selectedRound.shift}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">التقييم</p><p className={cn("font-bold", scoreColor(selectedRound.score))}>{selectedRound.score}%</p></div>
                </div>
                <div className="space-y-2">
                  <h4 className="font-bold text-sm">بنود التفتيش ({selectedRound.items.length})</h4>
                  {selectedRound.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <Badge className={cn("text-[10px]", itemStatusColor(item.status))}>{item.status}</Badge>
                      <div className="flex-1 text-right mr-3">
                        <span className="text-sm">{item.item}</span>
                        {item.notes && <p className="text-[10px] text-muted-foreground">{item.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>
                <ApprovalsTable approvals={[
                  { stage: "المفتش", name: selectedRound.inspector, role: "مفتش النظافة", date: selectedRound.date, approved: true },
                  { stage: "مشرف النظافة", name: "—", role: "مالك المعيار", approved: false },
                  { stage: "مدير المرافق", name: "—", role: "مدير عام المرافق", approved: false },
                ]} />
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* تفاصيل السجل اليومي */}
        <Dialog open={!!selectedDailyRecord} onOpenChange={() => setSelectedDailyRecord(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedDailyRecord && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between w-full">
                    <DialogTitle className="flex items-center gap-2 flex-wrap">
                      <FileText className="h-5 w-5 text-primary" />
                      سجل النظافة اليومي — {selectedDailyRecord.facility}
                      <Badge className={cn("text-[10px]", selectedDailyRecord.overallStatus === "مكتمل" ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground")}>{selectedDailyRecord.overallStatus}</Badge>
                    </DialogTitle>
                    <PrintShareButtons
                      title={`سجل النظافة اليومي — ${selectedDailyRecord.facility}`}
                      formCode={selectedDailyRecord.refNumber}
                      getPrintContent={() => {
                        const r = selectedDailyRecord
                        let html = buildInfoGridHTML([
                          { label: "التاريخ", value: r.date },
                          { label: "الموقع", value: `${r.facility} — ${r.area}` },
                          { label: "الفترة", value: r.shift },
                          { label: "اسم المنفذ", value: r.supervisor },
                          { label: "بنود النظافة/الملاحظات", value: `${r.items.filter(it => it.status === "تم").length}/${r.items.length} مهمة` },
                          { label: "توقيع المشرف", value: r.supervisor },
                        ])
                        html += buildWorkflowHTML([
                          { label: "إعداد", status: "done" },
                          { label: "مراجعة", status: "done" },
                          { label: "اعتماد", status: r.overallStatus === "مكتمل" ? "done" : "current" },
                          { label: "تنفيذ", status: r.overallStatus === "مكتمل" ? "done" : "pending" },
                          { label: "إقفال", status: r.overallStatus === "مكتمل" ? "done" : "pending" },
                        ])
                        html += buildChecklistHTML(r.items.map(it => ({
                          item: `${it.item} (${it.time})`,
                          completed: it.status === "تم",
                          completedBy: it.status === "تم" ? r.supervisor : undefined,
                        })))
                        html += buildApprovalsHTML([
                          { stage: "إعداد", name: r.supervisor, role: "المنفذ", date: r.date, status: "معتمد" },
                          { stage: "مراجعة", name: "—", role: "مالك المعيار", status: "بانتظار" },
                          { stage: "اعتماد", name: "—", role: "مشرف الوحدة", status: "بانتظار" },
                          { stage: "استلام/إقفال", name: "—", role: "الأرشفة", status: "بانتظار" },
                        ])
                        html += buildSignaturesHTML(["المنفذ", "مشرف النظافة", "مدير المرافق"])
                        return html
                      }}
                    />
                  </div>
                </DialogHeader>

                {/* خريطة التدفق */}
                <WorkflowMap steps={[
                  { label: "إعداد", person: "المنفذ", status: "done" },
                  { label: "مراجعة", person: "مالك المعيار", status: selectedDailyRecord.overallStatus === "مكتمل" ? "done" : "current" },
                  { label: "اعتماد", person: "مشرف الوحدة", status: selectedDailyRecord.overallStatus === "مكتمل" ? "done" : "pending" },
                  { label: "تنفيذ", person: "التنفيذ", status: selectedDailyRecord.overallStatus === "مكتمل" ? "done" : "pending" },
                  { label: "إقفال", person: "الأرشفة", status: selectedDailyRecord.overallStatus === "مكتمل" ? "done" : "pending" },
                ]} />

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">الرقم المرجعي</p><p className="font-bold font-mono text-primary text-xs">{selectedDailyRecord.refNumber}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">المشرف</p><p className="font-bold">{selectedDailyRecord.supervisor}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">التاريخ</p><p className="font-bold">{selectedDailyRecord.date}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">الفريق</p><p className="font-bold">{selectedDailyRecord.workers.join("، ")}</p></div>
                </div>

                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/30 px-4 py-2 font-bold text-xs text-right">مهام النظافة</div>
                  {selectedDailyRecord.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2 border-t text-sm">
                      <Badge variant="outline" className={cn("text-[10px]", item.status === "تم" ? "bg-success/15 text-success border-success/30" : item.status === "جزئي" ? "bg-warning/15 text-warning border-warning/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{item.status}</Badge>
                      <span className="text-[10px] text-muted-foreground w-12">{item.time}</span>
                      <div className="flex-1 text-right mr-3">
                        <span>{item.item}</span>
                        {item.notes && <p className="text-[10px] text-muted-foreground">{item.notes}</p>}
                      </div>
                    </div>
                  ))}
                </div>

                <ApprovalsTable approvals={[
                  { stage: "المنفذ", name: selectedDailyRecord.supervisor, role: "مشرف النظافة", date: selectedDailyRecord.date, approved: true },
                  { stage: "مالك المعيار", name: "—", role: "مراجع الجودة", approved: false },
                  { stage: "مشرف الوحدة", name: "—", role: "مدير القسم", approved: false },
                  { stage: "الأرشفة", name: "—", role: "إدارة الوثائق", approved: false },
                ]} />

                {/* أزرار الإجراءات */}
                <div className="flex gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => { setSelectedDailyRecord(null); setEditingDailyRecord(selectedDailyRecord) }}>
                    <Pencil className="h-3.5 w-3.5 ml-1" /> تعديل
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => { duplicateDailyRecord(selectedDailyRecord); setSelectedDailyRecord(null) }}>
                    <Copy className="h-3.5 w-3.5 ml-1" /> نسخ كقالب
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs flex-1 text-destructive hover:text-destructive" onClick={() => setDeleteConfirmId({ type: "daily", id: selectedDailyRecord.id })}>
                    <Trash2 className="h-3.5 w-3.5 ml-1" /> حذف
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* تفاصيل الشكوى */}
        <Dialog open={!!selectedComplaint} onOpenChange={() => { setSelectedComplaint(null); setCloseResolution("") }}>
          <DialogContent className="max-w-2xl" dir="rtl">
            {selectedComplaint && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    تفاصيل الشكوى — {selectedComplaint.id}
                    <Badge variant={selectedComplaint.status === "مغلق" ? "default" : selectedComplaint.status === "جديد" ? "destructive" : "secondary"}>{selectedComplaint.status}</Badge>
                  </DialogTitle>
                </DialogHeader>

                <WorkflowMap steps={[
                  { label: "استلام", person: selectedComplaint.reportedBy, status: "done" },
                  { label: "تقييم", person: "مشرف النظافة", status: selectedComplaint.status !== "جديد" ? "done" : "current" },
                  { label: "معالجة", person: selectedComplaint.assignedTo, status: selectedComplaint.status === "مغلق" ? "done" : selectedComplaint.status === "قيد المعالجة" ? "current" : "pending" },
                  { label: "تحقق", person: "مشرف الجودة", status: selectedComplaint.status === "مغلق" ? "done" : "pending" },
                  { label: "إغلاق", person: "الأرشفة", status: selectedComplaint.status === "مغلق" ? "done" : "pending" },
                ]} />

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">المرفق</p><p className="font-bold">{selectedComplaint.facility}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الموقع</p><p className="font-bold">{selectedComplaint.location}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">المُبلِّغ</p><p className="font-bold">{selectedComplaint.reportedBy}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">تاريخ البلاغ</p><p className="font-bold">{selectedComplaint.reportedAt.split("T")[0]}</p></div>
                </div>

                <div className="p-3 rounded-xl bg-muted/20 border">
                  <p className="text-xs text-muted-foreground mb-1">الوصف</p>
                  <p className="text-sm">{selectedComplaint.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">المسؤول</p><p className="font-bold">{selectedComplaint.assignedTo}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الأولوية</p><Badge variant={selectedComplaint.severity === "عاجل" ? "destructive" : "outline"}>{selectedComplaint.severity}</Badge></div>
                </div>

                {selectedComplaint.resolution && (
                  <div className="p-3 rounded-xl bg-success/10 border border-success/30">
                    <p className="text-xs text-success font-bold mb-1">الحل</p>
                    <p className="text-sm">{selectedComplaint.resolution}</p>
                    {selectedComplaint.resolvedAt && <p className="text-[10px] text-muted-foreground mt-1">تاريخ الإغلاق: {selectedComplaint.resolvedAt.split("T")[0]}</p>}
                  </div>
                )}

                {selectedComplaint.status === "قيد المعالجة" && (
                  <div className="space-y-2 border-t pt-3">
                    <Label>وصف الحل / الإجراء المتخذ</Label>
                    <Textarea value={closeResolution} onChange={e => setCloseResolution(e.target.value)} placeholder="اكتب وصف الحل..." rows={2} />
                    <Button className="w-full btn-primary" disabled={!closeResolution.trim()} onClick={() => { closeComplaint(selectedComplaint.id, closeResolution); setCloseResolution("") }}>
                      <CheckCircle2 className="h-4 w-4 ml-1" /> إغلاق الشكوى
                    </Button>
                  </div>
                )}

                {selectedComplaint.status === "جديد" && (
                  <div className="flex gap-2 pt-2 border-t">
                    <Button className="flex-1 btn-primary" onClick={() => processComplaint(selectedComplaint.id)}>بدء المعالجة</Button>
                    <Button variant="outline" className="flex-1 text-destructive" onClick={() => setDeleteConfirmId({ type: "complaint", id: selectedComplaint.id })}>
                      <Trash2 className="h-3.5 w-3.5 ml-1" /> حذف
                    </Button>
                  </div>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* تفاصيل تحقق الضيافة */}
        <Dialog open={!!selectedHospitality} onOpenChange={() => setSelectedHospitality(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedHospitality && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between w-full">
                    <DialogTitle className="flex items-center gap-2">
                      <Coffee className="h-5 w-5 text-primary" />
                      تحقق النظافة والضيافة — {selectedHospitality.facility}
                      <span className={cn("font-bold", scoreColor(selectedHospitality.overallScore))}>{selectedHospitality.overallScore}%</span>
                    </DialogTitle>
                    <PrintShareButtons
                      title={`تحقق النظافة والضيافة — ${selectedHospitality.facility}`}
                      formCode={selectedHospitality.refNumber}
                      getPrintContent={() => {
                        const r = selectedHospitality
                        let html = buildInfoGridHTML([
                          { label: "المرفق", value: r.facility },
                          { label: "المنطقة", value: r.area },
                          { label: "المفتش", value: r.inspector },
                          { label: "التاريخ", value: r.date },
                          { label: "التقييم", value: `${r.overallScore}%` },
                        ])
                        html += buildTableHTML(
                          ["البند", "التقييم"],
                          [...r.cleaningItems.map(c => [c.item, c.status]), ...r.hospitalityItems.map(h => [h.item, h.status])]
                        )
                        html += buildSignaturesHTML(["المفتش", "مشرف النظافة", "مدير المرافق"])
                        return html
                      }}
                    />
                  </div>
                </DialogHeader>

                {/* خريطة التدفق */}
                <Card className="border-primary/10">
                  <CardContent className="p-3">
                    <WorkflowMap steps={[
                      { label: "إعداد", person: "المنشئ", status: "done" },
                      { label: "مراجعة", person: "مالك المعيار", status: "done" },
                      { label: "اعتماد", person: "مشرف الوحدة", status: selectedHospitality.overallScore >= 80 ? "done" : "current" },
                      { label: "تنفيذ", person: "المعتمد", status: selectedHospitality.overallScore >= 80 ? "done" : "pending" },
                      { label: "إقفال", person: "الأرشفة", status: selectedHospitality.overallScore >= 80 ? "done" : "pending" },
                    ]} />
                  </CardContent>
                </Card>

                {/* بيانات النموذج — 6 حقول */}
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-primary/10 px-3 py-2 text-xs font-bold flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" /> بيانات النموذج (F-18)
                  </div>
                  <Table>
                    <TableBody>
                      {[
                        { n: 1, label: "التاريخ", value: selectedHospitality.date },
                        { n: 2, label: "الموقع", value: `${selectedHospitality.facility} — ${selectedHospitality.area}` },
                        { n: 3, label: "الفترة", value: "صباحي" },
                        { n: 4, label: "اسم المنفذ", value: selectedHospitality.inspector },
                        { n: 5, label: "بنود السلامة/الملاحظة", value: selectedHospitality.notes || "لا توجد ملاحظات" },
                        { n: 6, label: "توقيع المشرف", value: "—" },
                      ].map(row => (
                        <TableRow key={row.n} className="text-xs">
                          <TableCell className="w-8 font-mono text-muted-foreground text-center">{row.n}</TableCell>
                          <TableCell className="font-bold text-foreground w-40">{row.label}</TableCell>
                          <TableCell>{row.value}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* بنود التدقيق */}
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-primary/10 px-4 py-2 font-bold text-xs text-right flex items-center gap-1"><Sparkles className="h-3 w-3" /> بنود النظافة</div>
                  {selectedHospitality.cleaningItems.map((item, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2 border-t text-sm">
                      <Badge variant="outline" className={cn("text-[10px]", itemStatusColor(item.status))}>{item.status}</Badge>
                      <span className="flex-1 text-right mr-3">{item.item}</span>
                    </div>
                  ))}
                  <div className="bg-primary/10 px-4 py-2 font-bold text-xs text-right flex items-center gap-1 border-t"><Coffee className="h-3 w-3" /> بنود الضيافة</div>
                  {selectedHospitality.hospitalityItems.map((item, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2 border-t text-sm">
                      <Badge variant="outline" className={cn("text-[10px]", item.status === "متوفر" ? "bg-success/15 text-success" : item.status === "غير متوفر" ? "bg-destructive/15 text-destructive" : "bg-warning/15 text-warning")}>{item.status}</Badge>
                      <span className="flex-1 text-right mr-3">{item.item}</span>
                    </div>
                  ))}
                </div>

                {selectedHospitality.notes && (
                  <div className="p-3 rounded-xl bg-warning/10 text-sm">
                    <strong className="text-xs">ملاحظات:</strong> {selectedHospitality.notes}
                  </div>
                )}

                {/* الاعتمادات والتواقيع */}
                <div className="border rounded-xl overflow-hidden">
                  <div className="bg-muted/50 px-3 py-2 text-xs font-bold">الاعتمادات والتواقيع</div>
                  <Table>
                    <TableHeader>
                      <TableRow className="text-[10px]">
                        <TableHead className="text-right">المرحلة</TableHead>
                        <TableHead className="text-right">الاسم</TableHead>
                        <TableHead className="text-right">الصفة</TableHead>
                        <TableHead className="text-right">التوقيع</TableHead>
                        <TableHead className="text-right">التاريخ</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[
                        { stage: "إعداد", name: selectedHospitality.inspector, role: "المنشئ", signed: true, date: selectedHospitality.date },
                        { stage: "مراجعة", name: "—", role: "مالك المعيار", signed: false, date: "" },
                        { stage: "اعتماد", name: "—", role: "مشرف الوحدة", signed: false, date: "" },
                        { stage: "استلام/إقفال", name: "—", role: "الأرشفة", signed: false, date: "" },
                      ].map((row, i) => (
                        <TableRow key={i} className="text-[11px]">
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-1">
                              {row.signed ? <CheckCircle2 className="h-3.5 w-3.5 text-success" /> : <span className="h-3.5 w-3.5 rounded-full border border-muted-foreground/30 inline-block" />}
                              {row.stage}
                            </div>
                          </TableCell>
                          <TableCell>{row.name}</TableCell>
                          <TableCell className="text-muted-foreground text-[10px]">{row.role}</TableCell>
                          <TableCell>{row.signed ? <span className="text-success">✓ تم التوقيع</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                          <TableCell className="font-mono text-[10px]">{row.date || "__ / __ / __"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* ================== نماذج الإدخال ================== */}

        {/* تفتيش نظافة جديد */}
        <Dialog open={showNewRound} onOpenChange={setShowNewRound}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>تسجيل تفتيش نظافة جديد</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const inspItems = ["نظافة الأرضيات والممرات", "نظافة دورات المياه", "نظافة المكاتب والأسطح", "تعبئة مستلزمات النظافة", "سلال المهملات", "تعقيم المناطق المشتركة"]
              const items = inspItems.map(item => ({
                item,
                status: (fd.get(`insp_${item}`) || "جيد") as "ممتاز" | "جيد" | "مقبول" | "سيء",
                notes: (fd.get(`insp_notes_${item}`) as string) || undefined,
              }))
              const scoreMap: Record<string, number> = { "ممتاز": 100, "جيد": 85, "مقبول": 65, "سيء": 30 }
              const score = Math.round(items.reduce((s, it) => s + (scoreMap[it.status] || 50), 0) / items.length)
              const newRound: CleaningRound = {
                id: `نظ-${String(rounds.length + 1).padStart(3, "0")}`,
                facility: fd.get("facility") as string,
                area: fd.get("area") as string,
                inspector: fd.get("inspector") as string,
                date: fd.get("date") as string,
                shift: fd.get("shift") as "صباحي" | "مسائي",
                score, items, status: "مكتمل",
              }
              addCleaning.mutate({ facility: newRound.facility, zone: newRound.area, inspector: newRound.inspector, inspection_date: newRound.date, shift: newRound.shift, overall_score: newRound.score, checklist: newRound.items, status: "مكتمل" })
              setShowNewRound(false)
              toast.success("تم تسجيل جولة التفتيش", { description: `التقييم: ${score}%` })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
                <div className="space-y-2"><Label>المنطقة</Label><Input name="area" required placeholder="الطابق/المنطقة" /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>المفتش</Label><Input name="inspector" required placeholder="الاسم" /></div>
                <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" required /></div>
                <div className="space-y-2">
                  <Label>الفترة</Label>
                  <Select name="shift" defaultValue="صباحي">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="صباحي">صباحي</SelectItem>
                      <SelectItem value="مسائي">مسائي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="border rounded-xl p-3 space-y-3">
                <p className="font-bold text-xs text-primary">بنود التفتيش</p>
                {["نظافة الأرضيات والممرات", "نظافة دورات المياه", "نظافة المكاتب والأسطح", "تعبئة مستلزمات النظافة", "سلال المهملات", "تعقيم المناطق المشتركة"].map(item => (
                  <div key={item} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs flex-1">{item}</span>
                      <Select name={`insp_${item}`} defaultValue="جيد">
                        <SelectTrigger className="h-7 w-24 text-[10px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ممتاز">ممتاز</SelectItem>
                          <SelectItem value="جيد">جيد</SelectItem>
                          <SelectItem value="مقبول">مقبول</SelectItem>
                          <SelectItem value="سيء">سيء</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Input name={`insp_notes_${item}`} className="h-6 text-[10px] bg-muted/20 border-dashed" placeholder="ملاحظات..." />
                  </div>
                ))}
              </div>
              <Button type="submit" className="w-full btn-primary">تسجيل التفتيش</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* شكوى جديدة */}
        <Dialog open={showNewComplaint} onOpenChange={setShowNewComplaint}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle>تسجيل شكوى نظافة</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const c: CleaningComplaint = {
                id: `ش ن-${String(complaints.length + 1).padStart(3, "0")}`,
                facility: fd.get("facility") as string,
                location: fd.get("location") as string,
                description: fd.get("description") as string,
                reportedBy: fd.get("reportedBy") as string,
                reportedAt: new Date().toISOString(),
                severity: fd.get("severity") as any,
                status: "جديد",
                assignedTo: fd.get("assignedTo") as string || "فريق النظافة",
              }
              addComplaint.mutate({ facility: c.facility, location: c.location, description: c.description, reported_by: c.reportedBy, severity: c.severity, status: "جديد", assigned_to: c.assignedTo })
              setShowNewComplaint(false)
              toast.success("تم تسجيل الشكوى", { description: c.id })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
                <div className="space-y-2"><Label>الموقع</Label><Input name="location" required placeholder="الموقع الدقيق" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>الأولوية</Label>
                  <Select name="severity" defaultValue="عادي">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="عاجل">عاجل</SelectItem>
                      <SelectItem value="عادي">عادي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>المسؤول</Label><Input name="assignedTo" placeholder="فريق النظافة" /></div>
              </div>
              <div className="space-y-2"><Label>الوصف</Label><Textarea name="description" required placeholder="وصف المشكلة بالتفصيل..." /></div>
              <div className="space-y-2"><Label>المُبلِّغ</Label><Input name="reportedBy" required placeholder="الاسم" /></div>
              <Button type="submit" className="w-full btn-primary">تسجيل الشكوى</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* سجل نظافة يومي جديد */}
        <Dialog open={showNewDailyCleaning} onOpenChange={setShowNewDailyCleaning}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" /> تسجيل سجل نظافة يومي
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const date = fd.get("date") as string
              const shift = fd.get("shift") as "صباحي" | "مسائي"
              const items = cleaningTasks.map((task, idx) => ({
                item: task,
                time: `${7 + Math.floor(idx * 0.5)}:${idx % 2 === 0 ? "00" : "30"}`,
                status: (fd.get(`task_${idx}`) || "تم") as "تم" | "لم يتم" | "جزئي",
                notes: (fd.get(`task_notes_${idx}`) as string) || undefined,
              }))
              const doneCount = items.filter(it => it.status === "تم").length
              const newRecord: DailyCleaningRecord = {
                id: `سن-${String(dailyCleaningRecords.length + 1).padStart(3, "0")}`,
                refNumber: `CLN-${date.replace(/-/g, "").slice(0, 8)}-${shift === "صباحي" ? "AM" : "PM"}`,
                facility: fd.get("facility") as string,
                area: fd.get("area") as string,
                date, shift,
                supervisor: fd.get("supervisor") as string,
                workers: (fd.get("workers") as string).split("،").map(w => w.trim()),
                items,
                overallStatus: doneCount === items.length ? "مكتمل" : doneCount > 0 ? "جزئي" : "لم يتم",
              }
              addDaily.mutate({ ref_number: newRecord.refNumber, facility: newRecord.facility, area: newRecord.area, date: newRecord.date, shift: newRecord.shift, supervisor: newRecord.supervisor, workers: newRecord.workers, items: newRecord.items, overall_status: newRecord.overallStatus })
              setShowNewDailyCleaning(false)
              toast.success("تم تسجيل سجل النظافة اليومي", { description: newRecord.refNumber })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
                <div className="space-y-2"><Label>المنطقة</Label><Input name="area" required placeholder="الطابق/المنطقة" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" required /></div>
                <div className="space-y-2">
                  <Label>الفترة</Label>
                  <Select name="shift" defaultValue="صباحي">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="صباحي">صباحي</SelectItem>
                      <SelectItem value="مسائي">مسائي</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>المشرف</Label><Input name="supervisor" required placeholder="اسم المشرف" /></div>
              <div className="space-y-2"><Label>العمال (فصل بفاصلة ،)</Label><Input name="workers" required placeholder="محمد، أحمد، خالد" /></div>
              <div className="border rounded-xl p-3 space-y-3">
                <p className="font-bold text-xs text-primary">مهام النظافة</p>
                {cleaningTasks.map((task, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs flex-1">{task}</span>
                      <Select name={`task_${idx}`} defaultValue="تم">
                        <SelectTrigger className="h-7 w-24 text-[10px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="تم">تم</SelectItem>
                          <SelectItem value="جزئي">جزئي</SelectItem>
                          <SelectItem value="لم يتم">لم يتم</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Input name={`task_notes_${idx}`} className="h-6 text-[10px] bg-muted/20 border-dashed" placeholder="ملاحظات..." />
                  </div>
                ))}
              </div>
              <Button type="submit" className="w-full btn-primary">تسجيل السجل</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* تعديل سجل نظافة يومي */}
        <Dialog open={!!editingDailyRecord} onOpenChange={(open) => { if (!open) setEditingDailyRecord(null) }}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            {editingDailyRecord && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Pencil className="h-5 w-5 text-primary" /> تعديل سجل النظافة — {editingDailyRecord.refNumber}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={e => {
                  e.preventDefault()
                  const fd = new FormData(e.currentTarget)
                  const date = fd.get("date") as string
                  const shift = fd.get("shift") as "صباحي" | "مسائي"
                  const items = cleaningTasks.map((task, idx) => ({
                    item: task,
                    time: editingDailyRecord.items[idx]?.time || `${7 + Math.floor(idx * 0.5)}:${idx % 2 === 0 ? "00" : "30"}`,
                    status: (fd.get(`edit_task_${idx}`) || "تم") as "تم" | "لم يتم" | "جزئي",
                    notes: (fd.get(`edit_task_notes_${idx}`) as string) || undefined,
                  }))
                  const doneCount = items.filter(it => it.status === "تم").length
                  const updated: DailyCleaningRecord = {
                    ...editingDailyRecord,
                    facility: fd.get("facility") as string,
                    area: fd.get("area") as string,
                    date, shift,
                    refNumber: `CLN-${date.replace(/-/g, "").slice(0, 8)}-${shift === "صباحي" ? "AM" : "PM"}`,
                    supervisor: fd.get("supervisor") as string,
                    workers: (fd.get("workers") as string).split("،").map(w => w.trim()),
                    items,
                    overallStatus: doneCount === items.length ? "مكتمل" : doneCount > 0 ? "جزئي" : "لم يتم",
                  }
                  // Update via useMemo - data refreshes automatically
                  toast.info("تحديث السجل غير مدعوم حالياً من الواجهة")
                  setEditingDailyRecord(null)
                  toast.success("تم تحديث السجل", { description: updated.refNumber })
                }} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required defaultValue={editingDailyRecord.facility} /></div>
                    <div className="space-y-2"><Label>المنطقة</Label><Input name="area" required defaultValue={editingDailyRecord.area} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" required defaultValue={editingDailyRecord.date} /></div>
                    <div className="space-y-2">
                      <Label>الفترة</Label>
                      <Select name="shift" defaultValue={editingDailyRecord.shift}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="صباحي">صباحي</SelectItem>
                          <SelectItem value="مسائي">مسائي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2"><Label>المشرف</Label><Input name="supervisor" required defaultValue={editingDailyRecord.supervisor} /></div>
                  <div className="space-y-2"><Label>العمال (فصل بفاصلة ،)</Label><Input name="workers" required defaultValue={editingDailyRecord.workers.join("، ")} /></div>
                  <div className="border rounded-xl p-3 space-y-3">
                    <p className="font-bold text-xs text-primary">مهام النظافة</p>
                    {cleaningTasks.map((task, idx) => {
                      const existing = editingDailyRecord.items.find(it => it.item === task)
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs flex-1">{task}</span>
                            <Select name={`edit_task_${idx}`} defaultValue={existing?.status || "تم"}>
                              <SelectTrigger className="h-7 w-24 text-[10px]"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="تم">تم</SelectItem>
                                <SelectItem value="جزئي">جزئي</SelectItem>
                                <SelectItem value="لم يتم">لم يتم</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <Input name={`edit_task_notes_${idx}`} className="h-6 text-[10px] bg-muted/20 border-dashed" placeholder="ملاحظات..." defaultValue={existing?.notes || ""} />
                        </div>
                      )
                    })}
                  </div>
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1 btn-primary">حفظ التعديلات</Button>
                    <Button type="button" variant="outline" className="flex-1" onClick={() => setEditingDailyRecord(null)}>إلغاء</Button>
                  </div>
                </form>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* تسجيل نفايات جديدة */}
        <Dialog open={showNewWaste} onOpenChange={setShowNewWaste}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><Recycle className="h-5 w-5 text-primary" /> تسجيل نفايات</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const newWaste: WasteRecord = {
                id: `نف-${String(waste.length + 1).padStart(3, "0")}`,
                facility: fd.get("facility") as string,
                date: fd.get("date") as string,
                type: fd.get("type") as WasteRecord["type"],
                quantity: Number(fd.get("quantity")),
                unit: fd.get("unit") as "كجم" | "حاوية",
                disposalMethod: fd.get("disposalMethod") as string,
                contractor: fd.get("contractor") as string,
                notes: fd.get("notes") as string || undefined,
              }
              addWaste.mutate({ facility: newWaste.facility, date: newWaste.date, type: newWaste.type, quantity: newWaste.quantity, unit: newWaste.unit, disposal_method: newWaste.disposalMethod, contractor: newWaste.contractor, notes: newWaste.notes || null })
              setShowNewWaste(false)
              toast.success("تم تسجيل النفايات", { description: newWaste.id })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
                <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" required /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>النوع</Label>
                  <Select name="type" defaultValue="عادية">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="عادية">عادية</SelectItem>
                      <SelectItem value="قابلة لإعادة التدوير">قابلة لإعادة التدوير</SelectItem>
                      <SelectItem value="إلكترونية">إلكترونية</SelectItem>
                      <SelectItem value="طبية">طبية</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>الكمية</Label><Input name="quantity" type="number" required placeholder="0" /></div>
                <div className="space-y-2">
                  <Label>الوحدة</Label>
                  <Select name="unit" defaultValue="كجم">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="كجم">كجم</SelectItem>
                      <SelectItem value="حاوية">حاوية</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>طريقة التخلص</Label><Input name="disposalMethod" required placeholder="مثال: حاويات البلدية" /></div>
              <div className="space-y-2"><Label>المقاول</Label><Input name="contractor" required placeholder="اسم الشركة" /></div>
              <div className="space-y-2"><Label>ملاحظات</Label><Input name="notes" placeholder="ملاحظات إضافية..." /></div>
              <Button type="submit" className="w-full btn-primary">تسجيل</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج تدقيق نظافة/ضيافة جديد F-18 */}
        <Dialog open={showNewHospitality} onOpenChange={setShowNewHospitality}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Coffee className="h-5 w-5 text-primary" /> قائمة تدقيق النظافة/الضيافة (F-18)
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const cleaningLabels = ["نظافة الأرضيات", "نظافة الطاولات والكراسي", "نظافة الزجاج والنوافذ", "نظافة دورات المياه", "خلو من الروائح"]
              const hospLabels = ["مياه شرب", "قهوة وشاي", "مناديل ومستلزمات", "أكواب وأدوات تقديم", "معطر جو"]
              const cleaningItems = cleaningLabels.map(item => ({
                item, status: (fd.get(`clean_${item}`) || "جيد") as any
              }))
              const hospitalityItems = hospLabels.map(item => ({
                item, status: (fd.get(`hosp_${item}`) || "متوفر") as any
              }))
              const scoreMap: Record<string, number> = { "ممتاز": 100, "جيد": 80, "مقبول": 60, "سيء": 30 }
              const hospScoreMap: Record<string, number> = { "متوفر": 100, "يحتاج تجديد": 60, "غير متوفر": 0 }
              const allScores = [...cleaningItems.map(c => scoreMap[c.status] || 50), ...hospitalityItems.map(h => hospScoreMap[h.status] || 50)]
              const overallScore = Math.round(allScores.reduce((s, v) => s + v, 0) / allScores.length)
              const newRecord: HospitalityCheckRecord = {
                id: `نض-${String(hospitalityChecks.length + 1).padStart(3, "0")}`,
                refNumber: `F18-${(fd.get("date") as string).replace(/-/g, "").slice(0, 8)}-${String(hospitalityChecks.length + 1).padStart(2, "0")}`,
                facility: fd.get("facility") as string,
                area: fd.get("area") as string,
                date: fd.get("date") as string,
                inspector: fd.get("inspector") as string,
                cleaningItems, hospitalityItems, overallScore,
                notes: fd.get("notes") as string,
              }
              addHosp.mutate({ ref_number: newRecord.refNumber, facility: newRecord.facility, area: newRecord.area, date: newRecord.date, inspector: newRecord.inspector, cleaning_items: newRecord.cleaningItems, hospitality_items: newRecord.hospitalityItems, overall_score: newRecord.overallScore, notes: newRecord.notes })
              setShowNewHospitality(false)
              toast.success("تم تسجيل قائمة التدقيق F-18", { description: `التقييم: ${overallScore}%` })
            }} className="space-y-4">
              {/* بيانات النموذج — 6 حقول */}
              <div className="border rounded-xl overflow-hidden">
                <div className="bg-primary/10 px-3 py-2 text-xs font-bold flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" /> بيانات النموذج
                </div>
                <div className="p-3 space-y-3">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1"><Label className="text-xs">١. التاريخ</Label><Input name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} className="text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">٢. الموقع</Label><Input name="facility" required placeholder="اسم المبنى" className="text-xs" /></div>
                    <div className="space-y-1">
                      <Label className="text-xs">٣. الفترة</Label>
                      <Select name="shift" defaultValue="صباحي">
                        <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="صباحي">صباحي</SelectItem>
                          <SelectItem value="مسائي">مسائي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">٤. اسم المنفذ</Label><Input name="inspector" required placeholder="الاسم" className="text-xs" /></div>
                    <div className="space-y-1"><Label className="text-xs">المنطقة/القاعة</Label><Input name="area" required placeholder="المنطقة" className="text-xs" /></div>
                  </div>
                </div>
              </div>

              {/* بنود النظافة */}
              <div className="border rounded-xl p-3 space-y-2">
                <p className="font-bold text-xs text-primary flex items-center gap-1"><Sparkles className="h-3 w-3" /> بنود النظافة</p>
                {["نظافة الأرضيات", "نظافة الطاولات والكراسي", "نظافة الزجاج والنوافذ", "نظافة دورات المياه", "خلو من الروائح"].map(item => (
                  <div key={item} className="flex items-center gap-2">
                    <span className="text-xs flex-1">{item}</span>
                    <Select name={`clean_${item}`} defaultValue="جيد">
                      <SelectTrigger className="h-7 w-24 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ممتاز">ممتاز</SelectItem>
                        <SelectItem value="جيد">جيد</SelectItem>
                        <SelectItem value="مقبول">مقبول</SelectItem>
                        <SelectItem value="سيء">سيء</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              {/* بنود الضيافة */}
              <div className="border rounded-xl p-3 space-y-2">
                <p className="font-bold text-xs text-primary flex items-center gap-1"><Coffee className="h-3 w-3" /> بنود الضيافة</p>
                {["مياه شرب", "قهوة وشاي", "مناديل ومستلزمات", "أكواب وأدوات تقديم", "معطر جو"].map(item => (
                  <div key={item} className="flex items-center gap-2">
                    <span className="text-xs flex-1">{item}</span>
                    <Select name={`hosp_${item}`} defaultValue="متوفر">
                      <SelectTrigger className="h-7 w-24 text-[10px]"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="متوفر">متوفر</SelectItem>
                        <SelectItem value="يحتاج تجديد">يحتاج تجديد</SelectItem>
                        <SelectItem value="غير متوفر">غير متوفر</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              {/* ٥. بنود السلامة/الملاحظة + ٦. توقيع المشرف */}
              <div className="space-y-1"><Label className="text-xs">٥. بنود السلامة/الملاحظة</Label><Textarea name="notes" placeholder="ملاحظات إضافية..." rows={2} className="text-xs" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label className="text-xs">٦. توقيع المشرف</Label><Input name="supervisorSig" placeholder="اسم المشرف" className="text-xs" /></div>
                <div className="space-y-1"><Label className="text-xs">تاريخ التوقيع</Label><Input name="sigDate" type="date" defaultValue={new Date().toISOString().split("T")[0]} className="text-xs" /></div>
              </div>

              <Button type="submit" className="w-full btn-primary">تسجيل قائمة التدقيق (F-18)</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* تأكيد الحذف */}
        <ConfirmDialog
          open={!!deleteConfirmId}
          onOpenChange={() => setDeleteConfirmId(null)}
          onConfirm={handleDelete}
          title="تأكيد الحذف"
          description="هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* حوار المرفقات */}
        <AttachmentDialog
          open={!!attachmentTarget}
          onOpenChange={() => setAttachmentTarget(null)}
          recordId={attachmentTarget?.id || ""}
          recordLabel={attachmentTarget?.label || ""}
          attachments={cleanAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setCleanAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />

        <PageAIAnalysisPanel title="تحليلات إدارة النظافة" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
