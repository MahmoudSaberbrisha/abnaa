import { useState, useMemo, useEffect } from "react"
import { Layout } from "@/components/Layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Shield, Search, Plus, Eye, CheckCircle2, AlertTriangle, XCircle,
  ClipboardCheck, FireExtinguisher, DoorOpen, Lightbulb, AlertCircle,
  Calendar, Clock, FileText, Users, Printer, Pencil, Trash2, Copy,
  Filter, X, SlidersHorizontal, MapPin, Building, TrendingUp, BarChart3} from "lucide-react"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { StatCard } from "@/components/StatCard"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildApprovalsHTML, buildChecklistHTML, buildSignaturesHTML, buildTableHTML } from "@/components/PrintFormView"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { AttachmentDialog } from "@/components/AttachmentDialog"
import { DailyInspectionReport } from "@/components/facilities/DailyInspectionReport"
import { useSafetyInspections, useAddSafetyInspection, useFireEquipment, useD3Inspections, useDailyInspections } from "@/hooks/useFacilitiesData"
import { EquipmentDetailsDialog, EquipmentFormDialog } from "@/components/facilities/EquipmentDialogs"
import { RoundFormDialog } from "@/components/facilities/RoundDialogs"
import { FindingDetailsDialog, FindingFormDialog } from "@/components/facilities/FindingDialogs"
import { D3DetailsDialog, D3FormDialog } from "@/components/facilities/D3Dialogs"
import type { AttachmentInfo } from "@/components/facilities/AttachmentManager"
import { PageAIAnalysisPanel, type AIQuickAction } from "@/components/fixed-assets/PageAIAnalysisPanel"

// أنواع البيانات
interface SafetyRound {
  id: string
  facility: string
  inspector: string
  date: string
  type: "دورية" | "مفاجئة" | "متابعة"
  status: "مكتمل" | "قيد التنفيذ" | "مجدول"
  items: SafetyCheckItem[]
  findings: SafetyFinding[]
  score: number
}

interface SafetyCheckItem {
  category: string
  item: string
  status: "مطابق" | "غير مطابق" | "ملاحظة" | "لم يُفحص"
  notes?: string
}

interface SafetyFinding {
  id: string
  description: string
  severity: "حرج" | "متوسط" | "بسيط"
  location: string
  status: "مفتوح" | "قيد المعالجة" | "مغلق"
  assignedTo: string
  dueDate: string
  capaAction?: string
  closedDate?: string
}

interface FireEquipment {
  id: string
  type: "طفاية حريق" | "كاشف دخان" | "إنارة طوارئ" | "مخرج طوارئ" | "نظام رش"
  location: string
  facility: string
  lastInspection: string
  nextInspection: string
  status: "صالح" | "يحتاج صيانة" | "منتهي" | "معيب"
  expiryDate?: string
}

interface DailyInspectionRecord {
  id: string
  refNumber: string
  facility: string
  inspector: string
  date: string
  shift: "صباحي" | "مسائي"
  items: { category: string; item: string; status: "مطابق" | "غير مطابق" | "لا ينطبق"; notes?: string }[]
  overallResult: "مطابق" | "غير مطابق"
  signature: string
  remarks: string
}

// بيانات تجريبية
const initialRounds: SafetyRound[] = [
  {
    id: "تف-001", facility: "المبنى الرئيسي", inspector: "م. سلطان الشهري",
    date: "2026-02-25", type: "دورية", status: "مكتمل", score: 87,
    items: [
      { category: "مخارج الطوارئ", item: "مخرج الطوارئ الرئيسي - الطابق الأرضي", status: "مطابق" },
      { category: "مخارج الطوارئ", item: "مخرج الطوارئ - الطابق الأول", status: "مطابق" },
      { category: "مخارج الطوارئ", item: "مخرج الطوارئ - الطابق الثاني", status: "ملاحظة", notes: "لافتة الإرشاد باهتة" },
      { category: "طفايات الحريق", item: "طفاية الممر الرئيسي - ط.أ", status: "مطابق" },
      { category: "طفايات الحريق", item: "طفاية المطبخ - ط.أ", status: "غير مطابق", notes: "منتهية الصلاحية" },
      { category: "إنارة الطوارئ", item: "إنارة طوارئ - الممر الرئيسي", status: "مطابق" },
      { category: "إنارة الطوارئ", item: "إنارة طوارئ - السلم", status: "غير مطابق", notes: "لا تعمل" },
      { category: "كواشف الدخان", item: "كاشف دخان - غرفة الخوادم", status: "مطابق" },
      { category: "كواشف الدخان", item: "كاشف دخان - المستودع", status: "مطابق" },
      { category: "معدات الوقاية", item: "توفر معدات الوقاية الشخصية", status: "مطابق" },
      { category: "مخاطر عامة", item: "أسلاك كهربائية مكشوفة", status: "لم يُفحص" },
      { category: "مخاطر عامة", item: "مواد كيميائية مخزنة بشكل آمن", status: "مطابق" },
    ],
    findings: [
      { id: "ملا-001", description: "طفاية حريق المطبخ منتهية الصلاحية", severity: "حرج", location: "الطابق الأرضي - المطبخ", status: "قيد المعالجة", assignedTo: "شركة الأمان للحريق", dueDate: "2026-03-01", capaAction: "استبدال فوري + مراجعة جدول الصيانة" },
      { id: "ملا-002", description: "إنارة طوارئ السلم لا تعمل", severity: "متوسط", location: "سلم الطوارئ الرئيسي", status: "مفتوح", assignedTo: "ماجد الكهربائي", dueDate: "2026-03-05" },
      { id: "ملا-003", description: "لافتة مخرج طوارئ باهتة", severity: "بسيط", location: "الطابق الثاني", status: "مغلق", assignedTo: "فريق الصيانة", dueDate: "2026-02-28", closedDate: "2026-02-26" },
    ],
  },
  {
    id: "تف-002", facility: "مبنى الأكاديمية", inspector: "أ. نورة السعيد",
    date: "2026-02-20", type: "دورية", status: "مكتمل", score: 94,
    items: [
      { category: "مخارج الطوارئ", item: "مخرج الطوارئ الرئيسي", status: "مطابق" },
      { category: "مخارج الطوارئ", item: "مخرج الطوارئ الخلفي", status: "مطابق" },
      { category: "طفايات الحريق", item: "طفاية القاعة الكبرى", status: "مطابق" },
      { category: "إنارة الطوارئ", item: "إنارة طوارئ القاعات", status: "مطابق" },
      { category: "كواشف الدخان", item: "كاشف دخان - المختبر", status: "مطابق" },
    ],
    findings: [],
  },
  {
    id: "تف-003", facility: "المبنى الرئيسي", inspector: "م. سلطان الشهري",
    date: "2026-03-10", type: "دورية", status: "مجدول", score: 0,
    items: [], findings: [],
  },
]

interface D3InspectionRecord {
  id: string
  extinguisherId: string
  location: string
  type: string
  weight: string
  inspectionDate: string
  inspector: string
  pressureGauge: "سليم" | "غير سليم"
  safetyPin: "سليم" | "غير سليم"
  hose: "سليم" | "غير سليم"
  body: "سليم" | "غير سليم"
  label: "واضح" | "غير واضح"
  expiryDate: string
  accessible: "نعم" | "لا"
  signage: "موجود" | "غير موجود"
  result: "مطابق" | "غير مطابق"
  notes: string
}

const initialD3Records: D3InspectionRecord[] = [
  { id: "D3-001", extinguisherId: "ط ح-001", location: "الممر الرئيسي - ط.أ", type: "بودرة جافة", weight: "6 كجم", inspectionDate: "2026-02-25", inspector: "م. سلطان الشهري", pressureGauge: "سليم", safetyPin: "سليم", hose: "سليم", body: "سليم", label: "واضح", expiryDate: "2027-06-01", accessible: "نعم", signage: "موجود", result: "مطابق", notes: "" },
  { id: "D3-002", extinguisherId: "ط ح-002", location: "المطبخ - ط.أ", type: "CO2", weight: "5 كجم", inspectionDate: "2026-02-25", inspector: "م. سلطان الشهري", pressureGauge: "غير سليم", safetyPin: "سليم", hose: "سليم", body: "سليم", label: "غير واضح", expiryDate: "2026-01-01", accessible: "نعم", signage: "موجود", result: "غير مطابق", notes: "منتهية الصلاحية - مقياس الضغط لا يعمل" },
  { id: "D3-003", extinguisherId: "ط ح-003", location: "غرفة الخوادم", type: "بودرة جافة", weight: "9 كجم", inspectionDate: "2026-02-25", inspector: "م. سلطان الشهري", pressureGauge: "سليم", safetyPin: "سليم", hose: "سليم", body: "سليم", label: "واضح", expiryDate: "2027-12-01", accessible: "نعم", signage: "موجود", result: "مطابق", notes: "" },
  { id: "D3-004", extinguisherId: "ط ح-004", location: "القاعة الكبرى", type: "رغوة", weight: "6 كجم", inspectionDate: "2026-02-20", inspector: "أ. نورة السعيد", pressureGauge: "سليم", safetyPin: "غير سليم", hose: "سليم", body: "سليم", label: "واضح", expiryDate: "2027-03-01", accessible: "لا", signage: "غير موجود", result: "غير مطابق", notes: "مسمار الأمان مفقود - الطفاية خلف أثاث" },
]

// هيكل المواقع والغرف مع بنود التفتيش لكل موقع
const facilityLocations: { location: string; rooms: { room: string; items: string[] }[] }[] = [
  {
    location: "مكتب الرعاية",
    rooms: [
      { room: "المكتب الرئيسي", items: ["المكيف يعمل بشكل سليم", "الإضاءة كافية وتعمل", "تواجد الموظفين", "نظافة المكتب والأرضية", "عدم وجود مستندات سرية على الطاولات", "الأجهزة تعمل (حاسب/طابعة)", "سلامة مفاتيح الكهرباء", "سلامة الكراسي والأثاث", "ترتيب الملفات والأدراج"] },
      { room: "غرفة الاجتماعات", items: ["المكيف يعمل بشكل سليم", "الإضاءة كافية وتعمل", "نظافة الطاولة والكراسي", "شاشة العرض تعمل", "عدم وجود مستندات متروكة", "توفر أدوات العرض"] },
      { room: "منطقة الاستقبال", items: ["نظافة منطقة الاستقبال", "الإضاءة كافية", "تواجد موظف الاستقبال", "ترتيب مقاعد الانتظار", "توفر المطبوعات والنشرات"] },
    ],
  },
  {
    location: "الإدارة المالية",
    rooms: [
      { room: "مكتب المدير المالي", items: ["المكيف يعمل بشكل سليم", "الإضاءة كافية وتعمل", "تواجد الموظفين", "الأجهزة تعمل (حاسب/طابعة)", "عدم وجود مستندات سرية على الطاولات", "سلامة مفاتيح الكهرباء", "تأمين الخزنة"] },
      { room: "مكتب المحاسبة", items: ["المكيف يعمل بشكل سليم", "الإضاءة كافية وتعمل", "تواجد الموظفين", "الأجهزة تعمل", "نظافة المكتب", "عدم وجود مستندات متروكة على الطاولات"] },
    ],
  },
  {
    location: "الإدارة الإدارية",
    rooms: [
      { room: "مكتب شؤون الموظفين", items: ["المكيف يعمل بشكل سليم", "الإضاءة كافية وتعمل", "تواجد الموظفين", "الأجهزة تعمل", "نظافة المكتب", "حفظ الملفات بشكل آمن"] },
      { room: "مكتب السكرتارية", items: ["المكيف يعمل بشكل سليم", "الإضاءة كافية وتعمل", "تواجد الموظفين", "الأجهزة تعمل (حاسب/طابعة/فاكس)", "نظافة المكتب"] },
    ],
  },
  {
    location: "المرافق العامة",
    rooms: [
      { room: "المداخل والممرات", items: ["نظافة المدخل الرئيسي", "إنارة الممرات", "سلامة الأرضيات", "خلو الممرات من العوائق", "وضوح لافتات الإرشاد"] },
      { room: "دورات المياه", items: ["نظافة دورات المياه", "توفر المستلزمات (صابون/مناديل)", "عمل السباكة والمياه", "الإنارة تعمل", "التهوية مناسبة", "عدم وجود تسريبات"] },
      { room: "المطبخ/البوفيه", items: ["نظافة المطبخ", "الثلاجة تعمل ونظيفة", "الميكروويف يعمل", "سلامة الأجهزة الكهربائية", "التخلص من النفايات", "توفر أدوات النظافة"] },
      { room: "المستودع", items: ["ترتيب المستودع", "الإنارة كافية", "عدم وجود مواد خطرة مكشوفة", "سلامة الأرفف", "التهوية مناسبة", "قفل المستودع يعمل"] },
    ],
  },
  {
    location: "السلامة والطوارئ",
    rooms: [
      { room: "مخارج الطوارئ", items: ["سلامة أبواب الطوارئ", "وضوح لافتات الإرشاد", "خلو مسارات الإخلاء من العوائق", "عمل إنارة الطوارئ"] },
      { room: "معدات السلامة", items: ["توفر صندوق الإسعافات الأولية", "سلامة الطفايات المرئية", "كواشف الدخان تعمل", "توفر خطة الإخلاء المعلقة"] },
      { room: "الأنظمة الكهربائية", items: ["سلامة اللوحة الكهربائية الرئيسية", "عدم وجود أسلاك مكشوفة", "عمل لوحة الطوارئ", "سلامة القواطع الكهربائية"] },
    ],
  },
  {
    location: "المرافق الخارجية",
    rooms: [
      { room: "مواقف السيارات", items: ["نظافة المواقف", "إنارة المواقف", "وضوح خطوط المواقف", "سلامة الحواجز"] },
      { room: "الحديقة/الساحة", items: ["نظافة الساحة", "سلامة الإنارة الخارجية", "حالة المسطحات الخضراء", "سلامة الأسوار والبوابات"] },
    ],
  },
]

// تحويل هيكل المواقع إلى التنسيق المسطح للتوافق مع الكود القائم
const dailyInspectionCategories = facilityLocations.flatMap(loc =>
  loc.rooms.map(room => ({
    category: `${loc.location} — ${room.room}`,
    items: room.items,
  }))
)

const initialDailyInspections: DailyInspectionRecord[] = [
  {
    id: "DI-001", refNumber: "INS-2026-0225-AM", facility: "المبنى الرئيسي", inspector: "م. سلطان الشهري",
    date: "2026-02-25", shift: "صباحي", signature: "م. سلطان الشهري", remarks: "",
    overallResult: "مطابق",
    items: dailyInspectionCategories.flatMap(c => c.items.map(item => ({ category: c.category, item, status: "مطابق" as const }))),
  },
  {
    id: "DI-002", refNumber: "INS-2026-0226-AM", facility: "المبنى الرئيسي", inspector: "م. سلطان الشهري",
    date: "2026-02-26", shift: "صباحي", signature: "م. سلطان الشهري", remarks: "ملاحظة على إنارة الممر الجانبي",
    overallResult: "غير مطابق",
    items: [
      ...dailyInspectionCategories.slice(0, 3).flatMap(c => c.items.map(item => ({ category: c.category, item, status: "مطابق" as const }))),
      { category: "المرافق العامة — المداخل والممرات", item: "إنارة الممرات", status: "غير مطابق" as const, notes: "لمبة معطلة في الممر الجانبي" },
      { category: "مكتب الرعاية — المكتب الرئيسي", item: "المكيف يعمل بشكل سليم", status: "غير مطابق" as const, notes: "المكيف لا يبرد بشكل كافٍ" },
      ...dailyInspectionCategories.slice(3).flatMap(c => c.items.map(item => ({ category: c.category, item, status: "مطابق" as const }))),
    ],
  },
  {
    id: "DI-003", refNumber: "INS-2026-0227-PM", facility: "مبنى الأكاديمية", inspector: "أ. نورة السعيد",
    date: "2026-02-27", shift: "مسائي", signature: "أ. نورة السعيد", remarks: "",
    overallResult: "مطابق",
    items: dailyInspectionCategories.flatMap(c => c.items.map(item => ({ category: c.category, item, status: "مطابق" as const }))),
  },
]

const initialEquipment: FireEquipment[] = [
  { id: "ط ح-001", type: "طفاية حريق", location: "الممر الرئيسي - ط.أ", facility: "المبنى الرئيسي", lastInspection: "2026-02-25", nextInspection: "2026-03-25", status: "صالح", expiryDate: "2027-06-01" },
  { id: "ط ح-002", type: "طفاية حريق", location: "المطبخ - ط.أ", facility: "المبنى الرئيسي", lastInspection: "2026-02-25", nextInspection: "2026-03-25", status: "منتهي", expiryDate: "2026-01-01" },
  { id: "ط ح-003", type: "طفاية حريق", location: "غرفة الخوادم", facility: "المبنى الرئيسي", lastInspection: "2026-02-25", nextInspection: "2026-03-25", status: "صالح", expiryDate: "2027-12-01" },
  { id: "ك د-001", type: "كاشف دخان", location: "غرفة الخوادم", facility: "المبنى الرئيسي", lastInspection: "2026-02-01", nextInspection: "2026-03-01", status: "صالح" },
  { id: "ك د-002", type: "كاشف دخان", location: "المستودع", facility: "المبنى الرئيسي", lastInspection: "2026-02-01", nextInspection: "2026-03-01", status: "يحتاج صيانة" },
  { id: "إ ط-001", type: "إنارة طوارئ", location: "الممر الرئيسي - ط.أ", facility: "المبنى الرئيسي", lastInspection: "2026-02-25", nextInspection: "2026-03-25", status: "صالح" },
  { id: "إ ط-002", type: "إنارة طوارئ", location: "سلم الطوارئ", facility: "المبنى الرئيسي", lastInspection: "2026-02-25", nextInspection: "2026-03-25", status: "معيب" },
  { id: "م ط-001", type: "مخرج طوارئ", location: "الطابق الأرضي - رئيسي", facility: "المبنى الرئيسي", lastInspection: "2026-02-25", nextInspection: "2026-03-25", status: "صالح" },
  { id: "م ط-002", type: "مخرج طوارئ", location: "الطابق الأول", facility: "المبنى الرئيسي", lastInspection: "2026-02-25", nextInspection: "2026-03-25", status: "صالح" },
  { id: "ن ر-001", type: "نظام رش", location: "جميع الطوابق", facility: "المبنى الرئيسي", lastInspection: "2026-02-01", nextInspection: "2026-03-01", status: "صالح" },
]

const severityColor = (s: string) => {
  if (s === "حرج") return "bg-destructive text-destructive-foreground"
  if (s === "متوسط") return "bg-warning text-warning-foreground"
  return "bg-muted text-muted-foreground"
}

const statusColor = (s: string) => {
  if (s === "مغلق" || s === "صالح" || s === "مطابق") return "bg-success/15 text-success border-success/30"
  if (s === "مفتوح" || s === "معيب" || s === "منتهي" || s === "غير مطابق") return "bg-destructive/15 text-destructive border-destructive/30"
  if (s === "قيد المعالجة" || s === "يحتاج صيانة" || s === "ملاحظة") return "bg-warning/15 text-warning border-warning/30"
  return "bg-muted text-muted-foreground"
}

const equipTypeIcon = (t: string) => {
  if (t === "طفاية حريق") return FireExtinguisher
  if (t === "مخرج طوارئ") return DoorOpen
  if (t === "إنارة طوارئ") return Lightbulb
  return AlertCircle
}

export default function SafetyInspection() {
  const safetyQuery = useSafetyInspections()
  const addInspection = useAddSafetyInspection()
  const fireEquipmentQuery = useFireEquipment()
  const d3Query = useD3Inspections()
  const dailyQuery = useDailyInspections()

  const [rounds, setRounds] = useState(initialRounds)
  const [equipment, setEquipment] = useState(initialEquipment)
  const [d3Records, setD3Records] = useState(initialD3Records)
  const [dailyInspections, setDailyInspections] = useState(initialDailyInspections)

  useEffect(() => {
    if (safetyQuery.data && safetyQuery.data.length > 0) {
      const dbRounds = safetyQuery.data.map((r: any) => ({
        id: r.inspection_number || r.id,
        facility: r.facility || "",
        inspector: r.inspector || "",
        date: r.inspection_date || r.created_at?.split("T")[0] || "",
        type: r.inspection_type || "دورية",
        status: r.status || "مكتمل",
        items: Array.isArray(r.checklist) ? r.checklist : [],
        findings: Array.isArray(r.findings) ? r.findings : [],
        score: r.overall_score || 0,
      }))
      setRounds(dbRounds)
    }
  }, [safetyQuery.data])

  useEffect(() => {
    if (fireEquipmentQuery.data && fireEquipmentQuery.data.length > 0) {
      const dbEquip: FireEquipment[] = fireEquipmentQuery.data.map((e: any) => ({
        id: e.equipment_id || e.id,
        type: e.type || "طفاية حريق",
        location: e.location || "",
        facility: e.facility || "",
        lastInspection: e.last_inspection || "",
        nextInspection: e.next_inspection || "",
        status: e.status || "صالح",
        expiryDate: e.expiry_date || undefined,
      }))
      setEquipment(dbEquip)
    }
  }, [fireEquipmentQuery.data])

  useEffect(() => {
    if (d3Query.data && d3Query.data.length > 0) {
      const dbD3: D3InspectionRecord[] = d3Query.data.map((r: any) => ({
        id: r.id,
        extinguisherId: r.extinguisher_id || "",
        location: r.location || "",
        type: r.type || "",
        weight: r.weight || "",
        inspectionDate: r.inspection_date || "",
        inspector: r.inspector || "",
        pressureGauge: r.pressure_gauge || "سليم",
        safetyPin: r.safety_pin || "سليم",
        hose: r.hose || "سليم",
        body: r.body || "سليم",
        label: r.label || "واضح",
        expiryDate: r.expiry_date || "",
        accessible: r.accessible || "نعم",
        signage: r.signage || "موجود",
        result: r.result || "مطابق",
        notes: r.notes || "",
      }))
      setD3Records(dbD3)
    }
  }, [d3Query.data])

  useEffect(() => {
    if (dailyQuery.data && dailyQuery.data.length > 0) {
      const dbDaily: DailyInspectionRecord[] = dailyQuery.data.map((r: any) => ({
        id: r.id,
        refNumber: r.ref_number || "",
        facility: r.facility || "",
        inspector: r.inspector || "",
        date: r.date || "",
        shift: r.shift || "صباحي",
        items: Array.isArray(r.items) ? r.items : [],
        overallResult: r.overall_result || "مطابق",
        signature: r.signature || "",
        remarks: r.remarks || "",
      }))
      setDailyInspections(dbDaily)
    }
  }, [dailyQuery.data])
  const [selectedRound, setSelectedRound] = useState<SafetyRound | null>(null)
  const [selectedDailyInspection, setSelectedDailyInspection] = useState<DailyInspectionRecord | null>(null)
  const [activeTab, setActiveTab] = useState("rounds")
  const [search, setSearch] = useState("")
  const [filterFacility, setFilterFacility] = useState("")
  const [filterInspector, setFilterInspector] = useState("")
  const [filterDateFrom, setFilterDateFrom] = useState("")
  const [filterDateTo, setFilterDateTo] = useState("")
  const [filterResult, setFilterResult] = useState("")
  const [showFilters, setShowFilters] = useState(false)
  const [showNewRound, setShowNewRound] = useState(false)
  const [showNewFinding, setShowNewFinding] = useState(false)
  const [showNewD3, setShowNewD3] = useState(false)
  const [showNewDailyInspection, setShowNewDailyInspection] = useState(false)
  const [customItems, setCustomItems] = useState<{ category: string; item: string }[]>([])
  const [newCustomCategory, setNewCustomCategory] = useState("")
  const [newCustomItem, setNewCustomItem] = useState("")
  const [editingDailyInspection, setEditingDailyInspection] = useState<DailyInspectionRecord | null>(null)
  const [editCustomItems, setEditCustomItems] = useState<{ category: string; item: string }[]>([])
  const [editNewCustomCategory, setEditNewCustomCategory] = useState("")
  const [editNewCustomItem, setEditNewCustomItem] = useState("")
  const [selectedLocations, setSelectedLocations] = useState<string[]>(facilityLocations.map(l => l.location))
  const [editSelectedLocations, setEditSelectedLocations] = useState<string[]>(facilityLocations.map(l => l.location))
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null)
  const [attachmentTarget, setAttachmentTarget] = useState<{ id: string; label: string } | null>(null)
  const [safetyAttachments, setSafetyAttachments] = useState<Record<string, AttachmentInfo[]>>({})
  const [viewEquipment, setViewEquipment] = useState<FireEquipment | null>(null)
  const [editEquipment, setEditEquipment] = useState<FireEquipment | null>(null)
  const [showAddEquipment, setShowAddEquipment] = useState(false)
  const [deleteEquipmentId, setDeleteEquipmentId] = useState<string | null>(null)
  // Rounds dialogs
  const [editRound, setEditRound] = useState<SafetyRound | null>(null)
  const [deleteRoundId, setDeleteRoundId] = useState<string | null>(null)
  // Findings dialogs
  const [viewFinding, setViewFinding] = useState<SafetyFinding | null>(null)
  const [editFinding, setEditFinding] = useState<SafetyFinding | null>(null)
  const [showAddFinding, setShowAddFinding] = useState(false)
  const [deleteFindingId, setDeleteFindingId] = useState<string | null>(null)
  // D3 dialogs
  const [viewD3, setViewD3] = useState<D3InspectionRecord | null>(null)
  const [editD3, setEditD3] = useState<D3InspectionRecord | null>(null)
  const [deleteD3Id, setDeleteD3Id] = useState<string | null>(null)
  const allFindings = useMemo(() => rounds.flatMap(r => r.findings), [rounds])

  // Unique values for filter dropdowns
  const allFacilities = useMemo(() => [...new Set([
    ...rounds.map(r => r.facility),
    ...dailyInspections.map(r => r.facility),
    ...equipment.map(e => e.facility),
  ])], [rounds, dailyInspections, equipment])

  const allInspectors = useMemo(() => [...new Set([
    ...rounds.map(r => r.inspector),
    ...dailyInspections.map(r => r.inspector),
    ...d3Records.map(r => r.inspector),
  ])], [rounds, dailyInspections, d3Records])

  const activeFiltersCount = useMemo(() => {
    let count = 0
    if (search) count++
    if (filterFacility) count++
    if (filterInspector) count++
    if (filterDateFrom) count++
    if (filterDateTo) count++
    if (filterResult) count++
    return count
  }, [search, filterFacility, filterInspector, filterDateFrom, filterDateTo, filterResult])

  const clearAllFilters = () => {
    setSearch("")
    setFilterFacility("")
    setFilterInspector("")
    setFilterDateFrom("")
    setFilterDateTo("")
    setFilterResult("")
  }

  // Generic date range check
  const inDateRange = (date: string) => {
    if (filterDateFrom && date < filterDateFrom) return false
    if (filterDateTo && date > filterDateTo) return false
    return true
  }

  // Filtered data for each tab
  const filteredRounds = useMemo(() => rounds.filter(r => {
    if (search && !r.facility.includes(search) && !r.id.includes(search) && !r.inspector.includes(search)) return false
    if (filterFacility && r.facility !== filterFacility) return false
    if (filterInspector && r.inspector !== filterInspector) return false
    if (!inDateRange(r.date)) return false
    if (filterResult === "مطابق" && r.score < 85) return false
    if (filterResult === "غير مطابق" && r.score >= 85) return false
    if (filterResult && ["مكتمل", "مجدول", "قيد التنفيذ"].includes(filterResult) && r.status !== filterResult) return false
    return true
  }), [rounds, search, filterFacility, filterInspector, filterDateFrom, filterDateTo, filterResult])

  const filteredFindings = useMemo(() => allFindings.filter(f => {
    if (search && !f.description.includes(search) && !f.id.includes(search) && !f.location.includes(search) && !f.assignedTo.includes(search)) return false
    if (filterResult && ["مفتوح", "قيد المعالجة", "مغلق"].includes(filterResult) && f.status !== filterResult) return false
    if (!inDateRange(f.dueDate)) return false
    return true
  }), [allFindings, search, filterResult, filterDateFrom, filterDateTo])

  const filteredEquipment = useMemo(() => equipment.filter(e => {
    if (search && !e.id.includes(search) && !e.type.includes(search) && !e.location.includes(search)) return false
    if (filterFacility && e.facility !== filterFacility) return false
    if (filterResult && ["صالح", "يحتاج صيانة", "منتهي", "معيب"].includes(filterResult) && e.status !== filterResult) return false
    if (!inDateRange(e.lastInspection)) return false
    return true
  }), [equipment, search, filterFacility, filterResult, filterDateFrom, filterDateTo])

  const filteredD3Records = useMemo(() => d3Records.filter(r => {
    if (search && !r.id.includes(search) && !r.extinguisherId.includes(search) && !r.location.includes(search)) return false
    if (filterInspector && r.inspector !== filterInspector) return false
    if (filterResult && r.result !== filterResult) return false
    if (!inDateRange(r.inspectionDate)) return false
    return true
  }), [d3Records, search, filterInspector, filterResult, filterDateFrom, filterDateTo])

  const filteredDailyInspections = useMemo(() => dailyInspections.filter(r => {
    if (search && !r.facility.includes(search) && !r.refNumber.includes(search) && !r.inspector.includes(search)) return false
    if (filterFacility && r.facility !== filterFacility) return false
    if (filterInspector && r.inspector !== filterInspector) return false
    if (filterResult && r.overallResult !== filterResult) return false
    if (!inDateRange(r.date)) return false
    return true
  }), [dailyInspections, search, filterFacility, filterInspector, filterResult, filterDateFrom, filterDateTo])

  const stats = useMemo(() => ({
    totalRounds: rounds.filter(r => r.status === "مكتمل").length,
    scheduledRounds: rounds.filter(r => r.status === "مجدول").length,
    avgScore: Math.round(rounds.filter(r => r.status === "مكتمل").reduce((s, r) => s + r.score, 0) / Math.max(rounds.filter(r => r.status === "مكتمل").length, 1)),
    openFindings: allFindings.filter(f => f.status !== "مغلق").length,
    criticalFindings: allFindings.filter(f => f.severity === "حرج" && f.status !== "مغلق").length,
    closedFindings: allFindings.filter(f => f.status === "مغلق").length,
    equipmentOk: equipment.filter(e => e.status === "صالح").length,
    equipmentIssues: equipment.filter(e => e.status !== "صالح").length,
  }), [rounds, allFindings, equipment])
  const closeFinding = (roundId: string, findingId: string) => {
    setRounds(prev => prev.map(r => r.id === roundId ? {
      ...r,
      findings: r.findings.map(f => f.id === findingId ? { ...f, status: "مغلق" as const, closedDate: new Date().toISOString().split("T")[0] } : f)
    } : r))
    toast.success("تم إغلاق الملاحظة بنجاح")
    if (selectedRound?.id === roundId) {
      setSelectedRound(prev => prev ? {
        ...prev,
        findings: prev.findings.map(f => f.id === findingId ? { ...f, status: "مغلق" as const, closedDate: new Date().toISOString().split("T")[0] } : f)
      } : null)
    }
  }

  const startProcessing = (roundId: string, findingId: string) => {
    setRounds(prev => prev.map(r => r.id === roundId ? {
      ...r, findings: r.findings.map(f => f.id === findingId ? { ...f, status: "قيد المعالجة" as const } : f)
    } : r))
    toast.info("تم بدء معالجة الملاحظة")
  }

  const deleteDailyInspection = (id: string) => {
    setDailyInspections(prev => prev.filter(r => r.id !== id))
    if (selectedDailyInspection?.id === id) setSelectedDailyInspection(null)
    setDeleteConfirmId(null)
    toast.success("تم حذف سجل التفتيش اليومي")
  }

  const duplicateDailyInspection = (record: DailyInspectionRecord) => {
    const today = new Date().toISOString().split("T")[0]
    const newRecord: DailyInspectionRecord = {
      ...record,
      id: `DI-${String(dailyInspections.length + 1).padStart(3, "0")}`,
      refNumber: `INS-${today.replace(/-/g, "").slice(0, 8)}-${record.shift === "صباحي" ? "AM" : "PM"}`,
      date: today,
      items: record.items.map(it => ({ ...it, status: "مطابق" as const, notes: undefined })),
      overallResult: "مطابق",
      remarks: "",
    }
    setDailyInspections(prev => [newRecord, ...prev])
    toast.success("تم نسخ سجل التفتيش", { description: newRecord.refNumber })
  }

  const openEditDailyInspection = (record: DailyInspectionRecord) => {
    setSelectedDailyInspection(null)
    // Separate predefined items from custom items
    const predefinedItemNames = dailyInspectionCategories.flatMap(c => c.items)
    const customs = record.items.filter(it => !predefinedItemNames.includes(it.item))
    setEditCustomItems(customs.map(c => ({ category: c.category, item: c.item })))
    setEditingDailyInspection(record)
  }

  const aiActions: AIQuickAction[] = [
    { id: "overview", label: "نظرة عامة", icon: TrendingUp, color: "text-blue-500", bgColor: "bg-blue-500/10", prompt: "قدم تحليلاً شاملاً لبيانات المرافق مع توصيات" },
    { id: "efficiency", label: "تحليل الكفاءة", icon: BarChart3, color: "text-emerald-500", bgColor: "bg-emerald-500/10", prompt: "حلل كفاءة العمليات وحدد فرص التحسين" },
    { id: "risks", label: "تقييم المخاطر", icon: AlertTriangle, color: "text-red-500", bgColor: "bg-red-500/10", prompt: "حدد المخاطر المحتملة وقدم خطط التخفيف" },
  ]
  const buildContext = (actionId: string) => `الصفحة: تحليلات فحوصات السلامة`




  return (
    <Layout title="السلامة والصحة المهنية" subtitle="جولات التفتيش ومتابعة الملاحظات وإدارة معدات السلامة">
      <div className="space-y-6">
        {/* الإحصائيات */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="جولات التفتيش" value={stats.totalRounds} icon={ClipboardCheck} variant="blue"
            subStats={[{ label: "مجدولة", value: stats.scheduledRounds }]} />
          <StatCard title="متوسط التقييم" value={`${stats.avgScore}%`} icon={Shield} variant="green"
            trend={{ value: stats.avgScore >= 90 ? "ممتاز" : stats.avgScore >= 75 ? "جيد" : "يحتاج تحسين", isPositive: stats.avgScore >= 85 }} />
          <StatCard title="ملاحظات مفتوحة" value={stats.openFindings} icon={AlertTriangle} variant="yellow"
            subStats={[{ label: "حرجة", value: stats.criticalFindings }]}
            trend={stats.criticalFindings > 0 ? { value: "تتطلب معالجة فورية", isPositive: false } : undefined} />
          <StatCard title="معدات السلامة" value={`${stats.equipmentOk}/${equipment.length}`} icon={FireExtinguisher} variant="peach"
            subStats={[{ label: "تحتاج متابعة", value: stats.equipmentIssues }]} />
        </div>

        {/* تنبيهات */}
        {stats.criticalFindings > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <h3 className="font-bold text-sm text-destructive">ملاحظات حرجة مفتوحة ({stats.criticalFindings})</h3>
              </div>
              <div className="space-y-1">
                {allFindings.filter(f => f.severity === "حرج" && f.status !== "مغلق").map(f => (
                  <div key={f.id} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-destructive/10">
                    <Badge variant="destructive" className="text-[10px]">{f.severity}</Badge>
                    <span className="font-medium">{f.description} — {f.location}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* شريط البحث والتصفية المتقدم */}
        <Card className="shadow-elegant border-primary/10">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث شامل في جميع السجلات..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Button variant={showFilters ? "default" : "outline"} size="sm" className="gap-1.5" onClick={() => setShowFilters(!showFilters)}>
                <SlidersHorizontal className="h-4 w-4" />
                تصفية متقدمة
                {activeFiltersCount > 0 && <Badge className="bg-primary-foreground text-primary h-5 w-5 p-0 flex items-center justify-center text-[10px] rounded-full">{activeFiltersCount}</Badge>}
              </Button>
              {activeFiltersCount > 0 && (
                <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive gap-1" onClick={clearAllFilters}>
                  <X className="h-3.5 w-3.5" /> مسح الكل
                </Button>
              )}
            </div>

            {showFilters && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-2 border-t">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">المرفق</Label>
                  <Select value={filterFacility || "__all__"} onValueChange={v => setFilterFacility(v === "__all__" ? "" : v)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الكل" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">جميع المرافق</SelectItem>
                      {allFacilities.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">المفتش</Label>
                  <Select value={filterInspector || "__all__"} onValueChange={v => setFilterInspector(v === "__all__" ? "" : v)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الكل" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">جميع المفتشين</SelectItem>
                      {allInspectors.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">من تاريخ</Label>
                  <Input type="date" className="h-8 text-xs" value={filterDateFrom} onChange={e => setFilterDateFrom(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">إلى تاريخ</Label>
                  <Input type="date" className="h-8 text-xs" value={filterDateTo} onChange={e => setFilterDateTo(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">النتيجة / الحالة</Label>
                  <Select value={filterResult || "__all__"} onValueChange={v => setFilterResult(v === "__all__" ? "" : v)}>
                    <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="الكل" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__all__">الكل</SelectItem>
                      <SelectItem value="مطابق">مطابق</SelectItem>
                      <SelectItem value="غير مطابق">غير مطابق</SelectItem>
                      <SelectItem value="مكتمل">مكتمل</SelectItem>
                      <SelectItem value="مجدول">مجدول</SelectItem>
                      <SelectItem value="صالح">صالح</SelectItem>
                      <SelectItem value="معيب">معيب</SelectItem>
                      <SelectItem value="منتهي">منتهي</SelectItem>
                      <SelectItem value="مفتوح">مفتوح</SelectItem>
                      <SelectItem value="مغلق">مغلق</SelectItem>
                      <SelectItem value="قيد المعالجة">قيد المعالجة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {activeFiltersCount > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground">المرشحات النشطة:</span>
                {search && <Badge variant="secondary" className="text-[10px] gap-1">بحث: {search} <X className="h-3 w-3 cursor-pointer" onClick={() => setSearch("")} /></Badge>}
                {filterFacility && <Badge variant="secondary" className="text-[10px] gap-1">{filterFacility} <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterFacility("")} /></Badge>}
                {filterInspector && <Badge variant="secondary" className="text-[10px] gap-1">{filterInspector} <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterInspector("")} /></Badge>}
                {filterDateFrom && <Badge variant="secondary" className="text-[10px] gap-1">من: {filterDateFrom} <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterDateFrom("")} /></Badge>}
                {filterDateTo && <Badge variant="secondary" className="text-[10px] gap-1">إلى: {filterDateTo} <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterDateTo("")} /></Badge>}
                {filterResult && <Badge variant="secondary" className="text-[10px] gap-1">{filterResult} <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterResult("")} /></Badge>}
              </div>
            )}
          </CardContent>
        </Card>


        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl">
            <TabsTrigger value="rounds" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <ClipboardCheck className="h-4 w-4 ml-1" /> جولات التفتيش
            </TabsTrigger>
            <TabsTrigger value="findings" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <AlertTriangle className="h-4 w-4 ml-1" /> الملاحظات والإجراءات التصحيحية
            </TabsTrigger>
            <TabsTrigger value="equipment" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <FireExtinguisher className="h-4 w-4 ml-1" /> معدات السلامة
            </TabsTrigger>
            <TabsTrigger value="d3" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <FileText className="h-4 w-4 ml-1" /> سجل تفتيش الطفايات D3
            </TabsTrigger>
            <TabsTrigger value="daily-inspection" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <Calendar className="h-4 w-4 ml-1" /> التفتيش اليومي
            </TabsTrigger>
            <TabsTrigger value="daily-report" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-4 text-sm">
              <TrendingUp className="h-4 w-4 ml-1" /> تقرير التفتيش اليومي
            </TabsTrigger>
          </TabsList>

          <TabsContent value="rounds" className="space-y-4">
            <div className="flex items-center justify-between">
              <Button className="btn-primary" onClick={() => setShowNewRound(true)}>
                <Plus className="h-4 w-4 ml-1" /> جولة تفتيش جديدة
              </Button>
              <span className="text-xs text-muted-foreground">{filteredRounds.length} من {rounds.length} جولة</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRounds.map((round, i) => {
                const findingsOpen = round.findings.filter(f => f.status !== "مغلق").length
                return (
                  <motion.div key={round.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className="shadow-elegant hover:shadow-strong transition-all">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <Badge variant={round.status === "مكتمل" ? "default" : round.status === "مجدول" ? "secondary" : "outline"}>{round.status}</Badge>
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-xs text-primary">{round.id}</span>
                            <RowActionsMenu
                              onView={() => setSelectedRound(round)}
                              onEdit={() => setEditRound(round)}
                              onDelete={() => setDeleteRoundId(round.id)}
                              onAttachments={() => setAttachmentTarget({ id: round.id, label: `جولة ${round.id}` })}
                              printConfig={{
                                title: `جولة تفتيش السلامة — ${round.facility}`,
                                formCode: round.id,
                                getContentHTML: () => buildInfoGridHTML([
                                  { label: "رقم الجولة", value: round.id },
                                  { label: "المرفق", value: round.facility },
                                  { label: "المفتش", value: round.inspector },
                                  { label: "التاريخ", value: round.date },
                                  { label: "النوع", value: round.type },
                                  { label: "الحالة", value: round.status },
                                  { label: "التقييم", value: `${round.score}%` },
                                ]) + (round.items.length > 0 ? buildChecklistHTML(round.items.map(it => ({ item: `${it.category}: ${it.item}`, completed: it.status === "مطابق" }))) : "")
                              }}
                            />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3 cursor-pointer" onClick={() => setSelectedRound(round)}>
                        <h3 className="font-bold text-sm">{round.facility}</h3>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p className="flex justify-between"><span>{round.inspector}</span><span>المفتش</span></p>
                          <p className="flex justify-between"><span>{round.date}</span><span>التاريخ</span></p>
                          <p className="flex justify-between"><Badge variant="outline" className="text-[10px]">{round.type}</Badge><span>النوع</span></p>
                        </div>
                        {round.status === "مكتمل" && (
                          <>
                            <div>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="font-medium">{round.score}%</span>
                                <span className="text-muted-foreground">التقييم</span>
                              </div>
                              <Progress value={round.score} className="h-2" />
                            </div>
                            <div className="flex justify-between text-xs pt-1 border-t">
                              <div className="flex gap-1.5">
                                {findingsOpen > 0 && <Badge variant="destructive" className="text-[10px]">{findingsOpen} مفتوحة</Badge>}
                                {round.findings.length > 0 && <Badge variant="outline" className="text-[10px]">{round.findings.length} ملاحظة</Badge>}
                              </div>
                              <span className="text-muted-foreground">{round.items.length} بند</span>
                            </div>
                          </>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </TabsContent>

          {/* الملاحظات */}
          <TabsContent value="findings" className="space-y-4">
            <Card className="shadow-elegant">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-warning" /> سجل الملاحظات والإجراءات التصحيحية ({filteredFindings.length} من {allFindings.length})
                </CardTitle>
                <Button className="btn-primary" onClick={() => setShowAddFinding(true)}>
                  <Plus className="h-4 w-4 ml-1" /> إضافة ملاحظة
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">الوصف</TableHead>
                      <TableHead className="text-right">الخطورة</TableHead>
                      <TableHead className="text-right">الموقع</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">المسؤول</TableHead>
                      <TableHead className="text-right">الموعد</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredFindings.map(f => {
                      const parentRound = rounds.find(r => r.findings.some(rf => rf.id === f.id))
                      return (
                        <TableRow key={f.id}>
                          <TableCell className="font-mono text-primary text-xs">{f.id}</TableCell>
                          <TableCell>
                            <div className="text-sm font-medium">{f.description}</div>
                            {f.capaAction && <div className="text-xs text-muted-foreground mt-0.5">الإجراء: {f.capaAction}</div>}
                          </TableCell>
                          <TableCell><Badge className={severityColor(f.severity)}>{f.severity}</Badge></TableCell>
                          <TableCell className="text-xs">{f.location}</TableCell>
                          <TableCell><Badge variant="outline" className={statusColor(f.status)}>{f.status}</Badge></TableCell>
                          <TableCell className="text-xs">{f.assignedTo}</TableCell>
                          <TableCell className="text-xs">{f.dueDate}</TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setViewFinding(f)}
                              onEdit={() => setEditFinding(f)}
                              onDelete={() => setDeleteFindingId(f.id)}
                              onAttachments={() => setAttachmentTarget({ id: f.id, label: `ملاحظة ${f.id}` })}
                              extraActions={[
                                ...(f.status === "مفتوح" && parentRound ? [{
                                  label: "بدء المعالجة",
                                  icon: <Clock className="h-3.5 w-3.5" />,
                                  onClick: () => startProcessing(parentRound.id, f.id),
                                }] : []),
                                ...(f.status === "قيد المعالجة" && parentRound ? [{
                                  label: "إغلاق الملاحظة",
                                  icon: <CheckCircle2 className="h-3.5 w-3.5" />,
                                  onClick: () => closeFinding(parentRound.id, f.id),
                                }] : []),
                              ]}
                              printConfig={{
                                title: `ملاحظة السلامة — ${f.id}`,
                                formCode: f.id,
                                getContentHTML: () => buildInfoGridHTML([
                                  { label: "الرقم", value: f.id },
                                  { label: "الوصف", value: f.description },
                                  { label: "الخطورة", value: f.severity },
                                  { label: "الموقع", value: f.location },
                                  { label: "الحالة", value: f.status },
                                  { label: "المسؤول", value: f.assignedTo },
                                  { label: "الموعد", value: f.dueDate },
                                  ...(f.capaAction ? [{ label: "الإجراء التصحيحي", value: f.capaAction }] : []),
                                ])
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* معدات السلامة */}
          <TabsContent value="equipment" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {["طفاية حريق", "كاشف دخان", "إنارة طوارئ", "مخرج طوارئ"].map(type => {
                const items = equipment.filter(e => e.type === type)
                const ok = items.filter(e => e.status === "صالح").length
                const Icon = equipTypeIcon(type)
                return (
                  <Card key={type} className="shadow-elegant">
                    <CardContent className="p-4 text-center">
                      <Icon className="h-8 w-8 mx-auto mb-2 text-primary" />
                      <p className="font-bold text-lg">{ok}/{items.length}</p>
                      <p className="text-xs text-muted-foreground">{type}</p>
                      <Progress value={(ok / Math.max(items.length, 1)) * 100} className="h-1.5 mt-2" />
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            <Card className="shadow-elegant">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">سجل معدات السلامة والإطفاء</CardTitle>
                <Button className="btn-primary" onClick={() => setShowAddEquipment(true)}>
                  <Plus className="h-4 w-4 ml-1" /> إضافة معدة
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">الموقع</TableHead>
                      <TableHead className="text-right">المرفق</TableHead>
                      <TableHead className="text-right">آخر فحص</TableHead>
                      <TableHead className="text-right">الفحص القادم</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEquipment.map(e => (
                      <TableRow key={e.id}>
                        <TableCell className="font-mono text-primary text-xs">{e.id}</TableCell>
                        <TableCell className="text-sm">{e.type}</TableCell>
                        <TableCell className="text-xs">{e.location}</TableCell>
                        <TableCell className="text-xs">{e.facility}</TableCell>
                        <TableCell className="text-xs">{e.lastInspection}</TableCell>
                        <TableCell className="text-xs">{e.nextInspection}</TableCell>
                        <TableCell><Badge variant="outline" className={cn("text-[10px]", statusColor(e.status))}>{e.status}</Badge></TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onView={() => setViewEquipment(e)}
                            onEdit={() => setEditEquipment(e)}
                            onDelete={() => setDeleteEquipmentId(e.id)}
                            onAttachments={() => setAttachmentTarget({ id: e.id, label: `${e.type} — ${e.id}` })}
                            extraActions={e.status !== "صالح" ? [
                              { label: "تأكيد الإصلاح", icon: <CheckCircle2 className="h-4 w-4 text-success" />, onClick: () => {
                                setEquipment(prev => prev.map(eq => eq.id === e.id ? { ...eq, status: "صالح" as const, lastInspection: new Date().toISOString().split("T")[0] } : eq))
                                toast.success(`تم تحديث حالة ${e.type} إلى صالح`)
                              }}
                            ] : []}
                            printConfig={{
                              title: `معدة سلامة: ${e.type}`,
                              formCode: e.id,
                              getContentHTML: () => buildInfoGridHTML([
                                { label: "الرقم", value: e.id },
                                { label: "النوع", value: e.type },
                                { label: "الموقع", value: e.location },
                                { label: "المرفق", value: e.facility },
                                { label: "آخر فحص", value: e.lastInspection },
                                { label: "الفحص القادم", value: e.nextInspection },
                                { label: "الحالة", value: e.status },
                                { label: "تاريخ الانتهاء", value: e.expiryDate || "—" },
                              ]),
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* سجل تفتيش طفايات الحريق D3 */}
          <TabsContent value="d3" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-xs font-mono bg-primary/10 text-primary border-primary/30">نموذج D3</Badge>
                <h3 className="font-bold text-sm">سجل تفتيش طفايات الحريق</h3>
              </div>
              <Button className="btn-primary" onClick={() => setShowNewD3(true)}>
                <Plus className="h-4 w-4 ml-1" /> تسجيل فحص جديد
              </Button>
            </div>

            {/* ملخص حالة الطفايات */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <FireExtinguisher className="h-6 w-6 mx-auto mb-1 text-primary" />
                  <p className="font-bold text-lg">{d3Records.length}</p>
                  <p className="text-xs text-muted-foreground">إجمالي السجلات</p>
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <CheckCircle2 className="h-6 w-6 mx-auto mb-1 text-success" />
                  <p className="font-bold text-lg text-success">{d3Records.filter(r => r.result === "مطابق").length}</p>
                  <p className="text-xs text-muted-foreground">مطابق</p>
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <XCircle className="h-6 w-6 mx-auto mb-1 text-destructive" />
                  <p className="font-bold text-lg text-destructive">{d3Records.filter(r => r.result === "غير مطابق").length}</p>
                  <p className="text-xs text-muted-foreground">غير مطابق</p>
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <Calendar className="h-6 w-6 mx-auto mb-1 text-warning" />
                  <p className="font-bold text-lg text-warning">{d3Records.filter(r => new Date(r.expiryDate) < new Date()).length}</p>
                  <p className="text-xs text-muted-foreground">منتهية الصلاحية</p>
                </CardContent>
              </Card>
            </div>

            {/* جدول سجلات الفحص */}
            <Card className="shadow-elegant">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" /> سجلات فحص الطفايات
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">رقم السجل</TableHead>
                        <TableHead className="text-right">رقم الطفاية</TableHead>
                        <TableHead className="text-right">الموقع</TableHead>
                        <TableHead className="text-right">النوع</TableHead>
                        <TableHead className="text-right">الوزن</TableHead>
                        <TableHead className="text-right">تاريخ الفحص</TableHead>
                        <TableHead className="text-right">المفتش</TableHead>
                        <TableHead className="text-right">مقياس الضغط</TableHead>
                        <TableHead className="text-right">مسمار الأمان</TableHead>
                        <TableHead className="text-right">الخرطوم</TableHead>
                        <TableHead className="text-right">الجسم</TableHead>
                        <TableHead className="text-right">الملصق</TableHead>
                        <TableHead className="text-right">قابل للوصول</TableHead>
                        <TableHead className="text-right">اللوحة الإرشادية</TableHead>
                        <TableHead className="text-right">الصلاحية</TableHead>
                        <TableHead className="text-right">النتيجة</TableHead>
                        <TableHead className="text-right">ملاحظات</TableHead>
                        <TableHead className="text-right">إجراءات</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredD3Records.map(r => (
                        <TableRow key={r.id}>
                          <TableCell className="font-mono text-primary text-xs">{r.id}</TableCell>
                          <TableCell className="font-mono text-xs">{r.extinguisherId}</TableCell>
                          <TableCell className="text-xs">{r.location}</TableCell>
                          <TableCell className="text-xs">{r.type}</TableCell>
                          <TableCell className="text-xs">{r.weight}</TableCell>
                          <TableCell className="text-xs">{r.inspectionDate}</TableCell>
                          <TableCell className="text-xs">{r.inspector}</TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.pressureGauge === "سليم" ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{r.pressureGauge}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.safetyPin === "سليم" ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{r.safetyPin}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.hose === "سليم" ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{r.hose}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.body === "سليم" ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{r.body}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.label === "واضح" ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{r.label}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.accessible === "نعم" ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{r.accessible}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", r.signage === "موجود" ? "bg-success/15 text-success border-success/30" : "bg-destructive/15 text-destructive border-destructive/30")}>{r.signage}</Badge></TableCell>
                          <TableCell className={cn("text-xs font-medium", new Date(r.expiryDate) < new Date() ? "text-destructive" : "text-foreground")}>{r.expiryDate}</TableCell>
                          <TableCell><Badge className={cn("text-[10px]", r.result === "مطابق" ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground")}>{r.result}</Badge></TableCell>
                          <TableCell className="text-xs max-w-[150px] truncate" title={r.notes}>{r.notes || "—"}</TableCell>
                          <TableCell>
                            <RowActionsMenu
                              onView={() => setViewD3(r)}
                              onEdit={() => setEditD3(r)}
                              onDelete={() => setDeleteD3Id(r.id)}
                              onAttachments={() => setAttachmentTarget({ id: r.id, label: `فحص طفاية ${r.id}` })}
                              printConfig={{
                                title: `فحص طفاية حريق — ${r.extinguisherId}`,
                                formCode: r.id,
                                getContentHTML: () => buildInfoGridHTML([
                                  { label: "رقم السجل", value: r.id },
                                  { label: "رقم الطفاية", value: r.extinguisherId },
                                  { label: "الموقع", value: r.location },
                                  { label: "النوع", value: r.type },
                                  { label: "الوزن", value: r.weight },
                                  { label: "المفتش", value: r.inspector },
                                  { label: "تاريخ الفحص", value: r.inspectionDate },
                                  { label: "الصلاحية", value: r.expiryDate },
                                  { label: "النتيجة", value: r.result },
                                ]) + buildChecklistHTML([
                                  { item: "مقياس الضغط", completed: r.pressureGauge === "سليم" },
                                  { item: "مسمار الأمان", completed: r.safetyPin === "سليم" },
                                  { item: "الخرطوم", completed: r.hose === "سليم" },
                                  { item: "الجسم", completed: r.body === "سليم" },
                                  { item: "الملصق", completed: r.label === "واضح" },
                                  { item: "قابلية الوصول", completed: r.accessible === "نعم" },
                                  { item: "اللوحة الإرشادية", completed: r.signage === "موجود" },
                                ])
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* نموذج التفتيش اليومي */}
          <TabsContent value="daily-inspection" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Badge variant="outline" className="text-xs font-mono bg-primary/10 text-primary border-primary/30">نموذج رسمي</Badge>
                <h3 className="font-bold text-sm">قائمة تحقق التفتيش اليومي</h3>
              </div>
              <Button className="btn-primary" onClick={() => setShowNewDailyInspection(true)}>
                <Plus className="h-4 w-4 ml-1" /> تسجيل تفتيش يومي
              </Button>
            </div>

            {/* ملخص */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <Calendar className="h-6 w-6 mx-auto mb-1 text-primary" />
                  <p className="font-bold text-lg">{dailyInspections.length}</p>
                  <p className="text-xs text-muted-foreground">إجمالي السجلات</p>
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <CheckCircle2 className="h-6 w-6 mx-auto mb-1 text-success" />
                  <p className="font-bold text-lg text-success">{dailyInspections.filter(r => r.overallResult === "مطابق").length}</p>
                  <p className="text-xs text-muted-foreground">مطابق</p>
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <XCircle className="h-6 w-6 mx-auto mb-1 text-destructive" />
                  <p className="font-bold text-lg text-destructive">{dailyInspections.filter(r => r.overallResult === "غير مطابق").length}</p>
                  <p className="text-xs text-muted-foreground">غير مطابق</p>
                </CardContent>
              </Card>
              <Card className="shadow-elegant">
                <CardContent className="p-4 text-center">
                  <Users className="h-6 w-6 mx-auto mb-1 text-muted-foreground" />
                  <p className="font-bold text-lg">{new Set(dailyInspections.map(r => r.inspector)).size}</p>
                  <p className="text-xs text-muted-foreground">مفتشون</p>
                </CardContent>
              </Card>
            </div>

            {/* بطاقات السجلات */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredDailyInspections.map((record, i) => {
                const conformCount = record.items.filter(it => it.status === "مطابق").length
                const nonConformCount = record.items.filter(it => it.status === "غير مطابق").length
                return (
                  <motion.div key={record.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className="shadow-elegant hover:shadow-strong transition-all">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <Badge className={cn("text-[10px]", record.overallResult === "مطابق" ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground")}>{record.overallResult}</Badge>
                          <div className="flex items-center gap-1">
                            <span className="font-mono text-xs text-primary">{record.refNumber}</span>
                            <RowActionsMenu
                              onView={() => setSelectedDailyInspection(record)}
                              onEdit={() => openEditDailyInspection(record)}
                              onDelete={() => setDeleteConfirmId(record.id)}
                              onAttachments={() => setAttachmentTarget({ id: record.id, label: `تفتيش ${record.refNumber}` })}
                              extraActions={[
                                { label: "نسخ كقالب", icon: <Copy className="h-3.5 w-3.5" />, onClick: () => duplicateDailyInspection(record) }
                              ]}
                              printConfig={{
                                title: `جولة تفتيش السلامة — ${record.refNumber}`,
                                formCode: record.refNumber,
                                getContentHTML: () => buildInfoGridHTML([
                                  { label: "المرفق", value: record.facility },
                                  { label: "المفتش", value: record.inspector },
                                  { label: "التاريخ", value: record.date },
                                  { label: "الفترة", value: record.shift },
                                  { label: "النتيجة", value: record.overallResult },
                                ]) + buildChecklistHTML(record.items.map(it => ({ item: it.item, completed: it.status === "مطابق", completedBy: it.notes }))) +
                                buildSignaturesHTML(["المفتش", "مشرف السلامة", "مدير المرافق"])
                              }}
                            />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2 cursor-pointer" onClick={() => setSelectedDailyInspection(record)}>
                        <h3 className="font-bold text-sm">{record.facility}</h3>
                        <div className="text-xs text-muted-foreground space-y-1">
                          <p className="flex justify-between"><span>{record.inspector}</span><span>المفتش</span></p>
                          <p className="flex justify-between"><span>{record.date}</span><span>التاريخ</span></p>
                          <p className="flex justify-between"><Badge variant="outline" className="text-[10px]">{record.shift}</Badge><span>الفترة</span></p>
                        </div>
                        <div className="flex gap-2 pt-1 border-t">
                          <Badge variant="outline" className="text-[10px] bg-success/15 text-success">{conformCount} مطابق</Badge>
                          {nonConformCount > 0 && <Badge variant="outline" className="text-[10px] bg-destructive/15 text-destructive">{nonConformCount} غير مطابق</Badge>}
                        </div>
                        {record.remarks && <p className="text-[10px] text-muted-foreground truncate">{record.remarks}</p>}
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </TabsContent>

          {/* تقرير التفتيش اليومي */}
          <TabsContent value="daily-report" className="space-y-4">
            <DailyInspectionReport inspections={filteredDailyInspections} />
          </TabsContent>
        </Tabs>

        {/* نافذة تفاصيل الجولة */}
        <Dialog open={!!selectedRound} onOpenChange={() => setSelectedRound(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedRound && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between w-full">
                    <DialogTitle className="flex items-center gap-2 flex-wrap">
                      <ClipboardCheck className="h-5 w-5 text-primary" />
                      جولة تفتيش — {selectedRound.facility}
                      <Badge variant={selectedRound.status === "مكتمل" ? "default" : "secondary"}>{selectedRound.status}</Badge>
                      <Badge variant="outline">{selectedRound.type}</Badge>
                    </DialogTitle>
                    <PrintShareButtons
                      title={`جولة تفتيش السلامة — ${selectedRound.facility}`}
                      formCode={selectedRound.id}
                      getPrintContent={() => {
                        const r = selectedRound
                        let html = buildInfoGridHTML([
                          { label: "رقم الجولة", value: r.id },
                          { label: "المرفق", value: r.facility },
                          { label: "المفتش", value: r.inspector },
                          { label: "التاريخ", value: r.date },
                          { label: "النوع", value: r.type },
                          { label: "الحالة", value: r.status },
                          { label: "التقييم", value: `${r.score}%` },
                          { label: "عدد البنود", value: `${r.items.length}` },
                        ])
                        const wfStatus = (s: string): "done" | "current" | "pending" => {
                          if (s === "مكتمل") return "done"
                          if (s === "قيد التنفيذ") return "current"
                          return "pending"
                        }
                        html += buildWorkflowHTML([
                          { label: "إعداد", status: r.status !== "مجدول" ? "done" : "current" },
                          { label: "مراجعة", status: r.status === "مكتمل" ? "done" : r.status === "قيد التنفيذ" ? "current" : "pending" },
                          { label: "اعتماد", status: r.status === "مكتمل" ? "done" : "pending" },
                          { label: "تنفيذ", status: r.status === "مكتمل" ? "done" : "pending" },
                          { label: "إقفال", status: r.status === "مكتمل" ? "done" : "pending" },
                        ])
                        if (r.items.length > 0) {
                          html += buildChecklistHTML(r.items.map(it => ({
                            item: `${it.category}: ${it.item}`,
                            completed: it.status === "مطابق",
                            completedBy: it.status === "مطابق" ? r.inspector : undefined,
                          })))
                        }
                        if (r.findings.length > 0) {
                          html += `<div class="section"><h3 class="section-title">الملاحظات والإجراءات التصحيحية</h3>`
                          html += buildTableHTML(
                            ["الرقم", "الوصف", "الخطورة", "الموقع", "الحالة", "المسؤول", "الموعد"],
                            r.findings.map(f => [f.id, f.description, f.severity, f.location, f.status, f.assignedTo, f.dueDate])
                          )
                          html += `</div>`
                        }
                        html += buildApprovalsHTML([
                          { stage: "المفتش", name: r.inspector, role: "مفتش السلامة", date: r.date, status: r.status === "مكتمل" ? "معتمد" : "بانتظار" },
                          { stage: "مدير السلامة", name: "—", role: "مدير إدارة السلامة", status: "بانتظار" },
                          { stage: "مدير المرافق", name: "—", role: "مدير عام المرافق", status: "بانتظار" },
                        ])
                        html += buildSignaturesHTML(["المفتش", "مدير السلامة", "مدير المرافق", "المدير العام"])
                        return html
                      }}
                    />
                  </div>
                </DialogHeader>

                {/* خريطة التدفق البصرية */}
                <div className="border rounded-xl p-4 bg-muted/20">
                  <h4 className="font-bold text-xs mb-3 text-muted-foreground">خريطة التدفق</h4>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {[
                      { label: "إعداد", status: selectedRound.status !== "مجدول" ? "done" : "current" },
                      { label: "مراجعة", status: selectedRound.status === "مكتمل" ? "done" : selectedRound.status === "قيد التنفيذ" ? "current" : "pending" },
                      { label: "اعتماد", status: selectedRound.status === "مكتمل" ? "done" : "pending" },
                      { label: "تنفيذ", status: selectedRound.status === "مكتمل" ? "done" : "pending" },
                      { label: "إقفال", status: selectedRound.status === "مكتمل" ? "done" : "pending" },
                    ].map((step, i, arr) => (
                      <div key={step.label} className="flex items-center gap-2">
                        <div className={cn(
                          "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-all",
                          step.status === "done" && "bg-success/15 text-success border-success/40",
                          step.status === "current" && "bg-primary/15 text-primary border-primary/50 ring-2 ring-primary/20",
                          step.status === "pending" && "bg-muted/50 text-muted-foreground border-muted-foreground/20",
                        )}>
                          {step.status === "done" ? <CheckCircle2 className="h-3.5 w-3.5" /> : step.status === "current" ? <Clock className="h-3.5 w-3.5" /> : <span className="w-3.5 h-3.5 rounded-full border-2 border-muted-foreground/30" />}
                          {step.label}
                        </div>
                        {i < arr.length - 1 && <span className="text-muted-foreground/40">←</span>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">الرقم</p><p className="font-bold font-mono text-primary">{selectedRound.id}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">المفتش</p><p className="font-bold">{selectedRound.inspector}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">التاريخ</p><p className="font-bold">{selectedRound.date}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">التقييم</p><p className="font-bold text-primary">{selectedRound.score}%</p></div>
                </div>

                {selectedRound.items.length > 0 && (
                  <div>
                    <h4 className="font-bold text-sm mb-2">بنود الفحص ({selectedRound.items.length})</h4>
                    <div className="border rounded-xl overflow-hidden">
                      {Object.entries(selectedRound.items.reduce((acc, item) => {
                        if (!acc[item.category]) acc[item.category] = []
                        acc[item.category].push(item)
                        return acc
                      }, {} as Record<string, SafetyCheckItem[]>)).map(([cat, items]) => (
                        <div key={cat}>
                          <div className="bg-muted/30 px-4 py-2 font-bold text-xs text-right">{cat}</div>
                          {items.map((item, i) => (
                            <div key={i} className="flex items-center justify-between px-4 py-2 border-t text-sm">
                              <Badge variant="outline" className={cn("text-[10px]", statusColor(item.status))}>{item.status}</Badge>
                              <div className="flex-1 text-right mr-3">
                                <span>{item.item}</span>
                                {item.notes && <p className="text-[10px] text-muted-foreground">{item.notes}</p>}
                              </div>
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedRound.findings.length > 0 && (
                  <div>
                    <h4 className="font-bold text-sm mb-2">الملاحظات ({selectedRound.findings.length})</h4>
                    <div className="space-y-2">
                      {selectedRound.findings.map(f => (
                        <div key={f.id} className="p-3 border rounded-xl space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex gap-1.5">
                              <Badge className={severityColor(f.severity)}>{f.severity}</Badge>
                              <Badge variant="outline" className={statusColor(f.status)}>{f.status}</Badge>
                            </div>
                            <span className="font-mono text-xs text-primary">{f.id}</span>
                          </div>
                          <p className="text-sm font-medium">{f.description}</p>
                          <div className="text-xs text-muted-foreground grid grid-cols-2 gap-1">
                            <p>الموقع: {f.location}</p>
                            <p>المسؤول: {f.assignedTo}</p>
                            <p>الموعد: {f.dueDate}</p>
                            {f.closedDate && <p>تاريخ الإغلاق: {f.closedDate}</p>}
                          </div>
                          {f.capaAction && <p className="text-xs bg-info/10 p-2 rounded-lg"><strong>الإجراء التصحيحي:</strong> {f.capaAction}</p>}
                          <div className="flex gap-1">
                            {f.status === "مفتوح" && <Button size="sm" variant="outline" className="text-xs" onClick={() => startProcessing(selectedRound.id, f.id)}>بدء المعالجة</Button>}
                            {f.status === "قيد المعالجة" && <Button size="sm" className="text-xs" onClick={() => closeFinding(selectedRound.id, f.id)}>إغلاق الملاحظة</Button>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* جدول الاعتمادات والتواقيع */}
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
                      {[
                        { stage: "المفتش", name: selectedRound.inspector, role: "مفتش السلامة", date: selectedRound.date, approved: selectedRound.status === "مكتمل" },
                        { stage: "مدير السلامة", name: "—", role: "مدير إدارة السلامة", date: "—", approved: false },
                        { stage: "مدير المرافق", name: "—", role: "مدير عام المرافق", date: "—", approved: false },
                      ].map(a => (
                        <TableRow key={a.stage}>
                          <TableCell className="font-bold text-xs">{a.stage}</TableCell>
                          <TableCell className="text-xs">
                            {a.name}
                            <span className="block text-[10px] text-muted-foreground">{a.role}</span>
                          </TableCell>
                          <TableCell>
                            {a.approved ? <Badge className="bg-success/15 text-success text-[10px]">✓ موقّع</Badge> : <span className="text-muted-foreground text-xs">—</span>}
                          </TableCell>
                          <TableCell className="text-xs">{a.date}</TableCell>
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
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* نموذج جولة جديدة / تعديل */}
        <RoundFormDialog
          open={showNewRound || !!editRound}
          onOpenChange={(open) => { if (!open) { setShowNewRound(false); setEditRound(null) } }}
          round={editRound}
          onSave={(r) => {
            if (editRound) {
              setRounds(prev => prev.map(rd => rd.id === r.id ? r : rd))
              toast.success("تم تحديث جولة التفتيش", { description: r.id })
            } else {
              setRounds(prev => [r, ...prev])
              toast.success("تم جدولة جولة التفتيش", { description: r.id })
            }
          }}
          existingIds={rounds.map(r => r.id)}
        />

        {/* تأكيد حذف جولة */}
        <ConfirmDialog
          open={!!deleteRoundId}
          onOpenChange={() => setDeleteRoundId(null)}
          onConfirm={() => {
            if (deleteRoundId) {
              setRounds(prev => prev.filter(r => r.id !== deleteRoundId))
              if (selectedRound?.id === deleteRoundId) setSelectedRound(null)
              toast.success("تم حذف جولة التفتيش")
              setDeleteRoundId(null)
            }
          }}
          title="حذف جولة التفتيش"
          description="هل أنت متأكد من حذف هذه الجولة؟ سيتم حذف جميع الملاحظات المرتبطة بها."
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* حوارات الملاحظات */}
        <FindingDetailsDialog
          finding={viewFinding}
          open={!!viewFinding}
          onOpenChange={() => setViewFinding(null)}
        />
        <FindingFormDialog
          open={showAddFinding || !!editFinding}
          onOpenChange={(open) => { if (!open) { setShowAddFinding(false); setEditFinding(null) } }}
          finding={editFinding}
          onSave={(f, roundId) => {
            if (editFinding) {
              setRounds(prev => prev.map(r => ({
                ...r,
                findings: r.findings.map(rf => rf.id === f.id ? f : rf),
              })))
              toast.success("تم تحديث الملاحظة", { description: f.id })
            } else {
              if (roundId) {
                setRounds(prev => prev.map(r =>
                  r.id === roundId
                    ? { ...r, findings: [...r.findings, f] }
                    : r
                ))
                toast.success("تم إضافة الملاحظة", { description: `${f.id} → ${roundId}` })
              }
            }
          }}
          existingIds={allFindings.map(f => f.id)}
          rounds={rounds.map(r => ({ id: r.id, facility: r.facility, date: r.date }))}
        />
        <ConfirmDialog
          open={!!deleteFindingId}
          onOpenChange={() => setDeleteFindingId(null)}
          onConfirm={() => {
            if (deleteFindingId) {
              setRounds(prev => prev.map(r => ({
                ...r,
                findings: r.findings.filter(f => f.id !== deleteFindingId),
              })))
              toast.success("تم حذف الملاحظة")
              setDeleteFindingId(null)
            }
          }}
          title="حذف الملاحظة"
          description="هل أنت متأكد من حذف هذه الملاحظة؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* حوارات فحص طفايات D3 */}
        <D3DetailsDialog
          record={viewD3}
          open={!!viewD3}
          onOpenChange={() => setViewD3(null)}
        />
        <D3FormDialog
          open={showNewD3 || !!editD3}
          onOpenChange={(open) => { if (!open) { setShowNewD3(false); setEditD3(null) } }}
          record={editD3}
          onSave={(r) => {
            if (editD3) {
              setD3Records(prev => prev.map(d => d.id === r.id ? r : d))
              toast.success("تم تحديث فحص الطفاية", { description: r.id })
            } else {
              setD3Records(prev => [r, ...prev])
              toast.success("تم تسجيل فحص الطفاية", { description: r.id })
            }
          }}
          existingIds={d3Records.map(r => r.id)}
        />
        <ConfirmDialog
          open={!!deleteD3Id}
          onOpenChange={() => setDeleteD3Id(null)}
          onConfirm={() => {
            if (deleteD3Id) {
              setD3Records(prev => prev.filter(r => r.id !== deleteD3Id))
              toast.success("تم حذف سجل فحص الطفاية")
              setDeleteD3Id(null)
            }
          }}
          title="حذف سجل الفحص"
          description="هل أنت متأكد من حذف سجل فحص الطفاية هذا؟"
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* تفاصيل التفتيش اليومي */}
        <Dialog open={!!selectedDailyInspection} onOpenChange={() => setSelectedDailyInspection(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedDailyInspection && (
              <>
                <DialogHeader>
                  <div className="flex items-center justify-between w-full">
                    <DialogTitle className="flex items-center gap-2 flex-wrap">
                      <Calendar className="h-5 w-5 text-primary" />
                      تفتيش يومي — {selectedDailyInspection.facility}
                      <Badge className={cn("text-[10px]", selectedDailyInspection.overallResult === "مطابق" ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground")}>{selectedDailyInspection.overallResult}</Badge>
                    </DialogTitle>
                    <PrintShareButtons
                      title={`تفتيش يومي — ${selectedDailyInspection.facility}`}
                      formCode={selectedDailyInspection.refNumber}
                      getPrintContent={() => {
                        const r = selectedDailyInspection
                        let html = buildInfoGridHTML([
                          { label: "الرقم المرجعي", value: r.refNumber },
                          { label: "المرفق", value: r.facility },
                          { label: "المفتش", value: r.inspector },
                          { label: "التاريخ", value: r.date },
                          { label: "الفترة", value: r.shift },
                          { label: "النتيجة", value: r.overallResult },
                        ])
                        html += buildChecklistHTML(r.items.map(it => ({
                          item: `${it.category}: ${it.item}`,
                          completed: it.status === "مطابق",
                          completedBy: r.inspector,
                        })))
                        if (r.remarks) html += `<div class="section"><h3 class="section-title">ملاحظات</h3><p>${r.remarks}</p></div>`
                        html += buildSignaturesHTML(["المفتش", "مشرف السلامة", "مدير المرافق"])
                        return html
                      }}
                    />
                  </div>
                </DialogHeader>

                {/* خريطة التدفق */}
                <div className="border rounded-xl p-3 bg-muted/20">
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {[
                      { label: "تسجيل", status: "done" as const },
                      { label: "مراجعة", status: "done" as const },
                      { label: "اعتماد", status: selectedDailyInspection.overallResult === "مطابق" ? "done" as const : "current" as const },
                      { label: "متابعة", status: selectedDailyInspection.overallResult === "غير مطابق" ? "current" as const : "done" as const },
                      { label: "إقفال", status: selectedDailyInspection.overallResult === "مطابق" ? "done" as const : "pending" as const },
                    ].map((step, i, arr) => (
                      <div key={step.label} className="flex items-center gap-2">
                        <div className={cn(
                          "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border-2",
                          step.status === "done" && "bg-success/15 text-success border-success/40",
                          step.status === "current" && "bg-primary/15 text-primary border-primary/50 ring-2 ring-primary/20",
                          step.status === "pending" && "bg-muted/50 text-muted-foreground border-muted-foreground/20",
                        )}>
                          {step.status === "done" ? <CheckCircle2 className="h-3 w-3" /> : step.status === "current" ? <Clock className="h-3 w-3" /> : <span className="w-3 h-3 rounded-full border-2 border-muted-foreground/30" />}
                          {step.label}
                        </div>
                        {i < arr.length - 1 && <span className="text-muted-foreground/40 text-xs">←</span>}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">الرقم المرجعي</p><p className="font-bold font-mono text-primary text-xs">{selectedDailyInspection.refNumber}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">المفتش</p><p className="font-bold">{selectedDailyInspection.inspector}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">التاريخ</p><p className="font-bold">{selectedDailyInspection.date}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30 text-center"><p className="text-muted-foreground text-xs">الفترة</p><p className="font-bold">{selectedDailyInspection.shift}</p></div>
                </div>
                <div className="border rounded-xl overflow-hidden">
                  {Object.entries(selectedDailyInspection.items.reduce((acc, item) => {
                    if (!acc[item.category]) acc[item.category] = []
                    acc[item.category].push(item)
                    return acc
                  }, {} as Record<string, typeof selectedDailyInspection.items>)).map(([cat, items]) => (
                    <div key={cat}>
                      <div className="bg-muted/30 px-4 py-2 font-bold text-xs text-right">{cat}</div>
                      {items.map((item, i) => (
                        <div key={i} className="flex items-center justify-between px-4 py-2 border-t text-sm">
                          <Badge variant="outline" className={cn("text-[10px]", item.status === "مطابق" ? "bg-success/15 text-success border-success/30" : item.status === "غير مطابق" ? "bg-destructive/15 text-destructive border-destructive/30" : "bg-muted text-muted-foreground")}>{item.status}</Badge>
                          <div className="flex-1 text-right mr-3">
                            <span>{item.item}</span>
                            {item.notes && <p className="text-[10px] text-muted-foreground">{item.notes}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
                {selectedDailyInspection.remarks && (
                  <div className="p-3 rounded-xl bg-warning/10 text-sm">
                    <strong className="text-xs">ملاحظات:</strong> {selectedDailyInspection.remarks}
                  </div>
                )}

                {/* جدول الاعتمادات */}
                <div className="border rounded-xl p-4 space-y-3">
                  <h4 className="font-bold text-xs text-primary">الاعتمادات</h4>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">المرحلة</TableHead>
                        <TableHead className="text-right">الاسم</TableHead>
                        <TableHead className="text-right">التوقيع</TableHead>
                        <TableHead className="text-right">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[
                        { stage: "المفتش", name: selectedDailyInspection.inspector, approved: true },
                        { stage: "مشرف السلامة", name: "—", approved: false },
                        { stage: "مدير المرافق", name: "—", approved: false },
                      ].map(a => (
                        <TableRow key={a.stage}>
                          <TableCell className="font-bold text-xs">{a.stage}</TableCell>
                          <TableCell className="text-xs">{a.name}</TableCell>
                          <TableCell>{a.approved ? <Badge className="bg-success/15 text-success text-[10px]">✓ موقّع</Badge> : "—"}</TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", a.approved ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>{a.approved ? "معتمد" : "بانتظار"}</Badge></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* أزرار الإجراءات */}
                <div className="flex gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => openEditDailyInspection(selectedDailyInspection)}>
                    <Pencil className="h-3.5 w-3.5 ml-1" /> تعديل
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => { duplicateDailyInspection(selectedDailyInspection); setSelectedDailyInspection(null) }}>
                    <Copy className="h-3.5 w-3.5 ml-1" /> نسخ كقالب
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs flex-1 text-destructive hover:text-destructive" onClick={() => setDeleteConfirmId(selectedDailyInspection.id)}>
                    <Trash2 className="h-3.5 w-3.5 ml-1" /> حذف
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* نموذج تفتيش يومي جديد */}
        <Dialog open={showNewDailyInspection} onOpenChange={(open) => { setShowNewDailyInspection(open); if (!open) { setCustomItems([]); setSelectedLocations(facilityLocations.map(l => l.location)) } }}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                تسجيل تفتيش يومي جديد
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const date = fd.get("date") as string
              const shift = fd.get("shift") as "صباحي" | "مسائي"
              const activeCats = dailyInspectionCategories.filter(c => {
                const loc = facilityLocations.find(l => c.category.startsWith(l.location))
                return loc && selectedLocations.includes(loc.location)
              })
              const predefinedItems = activeCats.flatMap(c =>
                c.items.map(item => ({
                  category: c.category,
                  item,
                  status: (fd.get(`item_${c.category}_${item}`) || "مطابق") as "مطابق" | "غير مطابق" | "لا ينطبق",
                  notes: (fd.get(`notes_${c.category}_${item}`) as string) || undefined,
                }))
              )
              const customItemsData = customItems.map((ci, idx) => ({
                category: ci.category,
                item: ci.item,
                status: (fd.get(`custom_item_${idx}`) || "مطابق") as "مطابق" | "غير مطابق" | "لا ينطبق",
                notes: (fd.get(`custom_notes_${idx}`) as string) || undefined,
              }))
              const allItems = [...predefinedItems, ...customItemsData]
              const hasNonConform = allItems.some(it => it.status === "غير مطابق")
              const newRecord: DailyInspectionRecord = {
                id: `DI-${String(dailyInspections.length + 1).padStart(3, "0")}`,
                refNumber: `INS-${date.replace(/-/g, "").slice(0, 8)}-${shift === "صباحي" ? "AM" : "PM"}`,
                facility: fd.get("facility") as string,
                inspector: fd.get("inspector") as string,
                date,
                shift,
                items: allItems,
                overallResult: hasNonConform ? "غير مطابق" : "مطابق",
                signature: fd.get("inspector") as string,
                remarks: fd.get("remarks") as string,
              }
              setDailyInspections(prev => [newRecord, ...prev])
              setShowNewDailyInspection(false)
              setCustomItems([])
              setSelectedLocations(facilityLocations.map(l => l.location))
              toast.success("تم تسجيل التفتيش اليومي", { description: newRecord.refNumber })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
                <div className="space-y-2"><Label>المفتش</Label><Input name="inspector" required placeholder="اسم المفتش" /></div>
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

              {/* اختيار المواقع */}
              <div className="border rounded-xl p-4 space-y-3 bg-muted/10">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-primary flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" /> المواقع المشمولة بالتفتيش
                  </h4>
                  <div className="flex gap-1.5">
                    <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setSelectedLocations(facilityLocations.map(l => l.location))}>تحديد الكل</Button>
                    <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setSelectedLocations([])}>إلغاء الكل</Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {facilityLocations.map(loc => (
                    <Badge
                      key={loc.location}
                      variant={selectedLocations.includes(loc.location) ? "default" : "outline"}
                      className={cn("cursor-pointer text-xs px-3 py-1.5 transition-all", selectedLocations.includes(loc.location) ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
                      onClick={() => setSelectedLocations(prev => prev.includes(loc.location) ? prev.filter(l => l !== loc.location) : [...prev, loc.location])}
                    >
                      {loc.location}
                      <span className="mr-1 text-[9px] opacity-70">({loc.rooms.length} غرف)</span>
                    </Badge>
                  ))}
                </div>
              </div>

              {/* بنود التفتيش مجمعة حسب الموقع والغرفة */}
              {facilityLocations.filter(loc => selectedLocations.includes(loc.location)).map(loc => (
                <div key={loc.location} className="border rounded-xl overflow-hidden">
                  <div className="bg-primary/10 px-4 py-2.5 flex items-center gap-2">
                    <Building className="h-4 w-4 text-primary" />
                    <h4 className="font-bold text-sm text-primary">{loc.location}</h4>
                    <Badge variant="outline" className="text-[9px] mr-auto">{loc.rooms.reduce((s, r) => s + r.items.length, 0)} بند</Badge>
                  </div>
                  <div className="p-4 space-y-4">
                    {loc.rooms.map(room => {
                      const catName = `${loc.location} — ${room.room}`
                      return (
                        <div key={room.room}>
                          <p className="font-bold text-xs mb-2 text-muted-foreground flex items-center gap-1.5">
                            <DoorOpen className="h-3.5 w-3.5" /> {room.room}
                          </p>
                          <div className="space-y-2 mr-4">
                            {room.items.map(item => (
                              <div key={item} className="flex items-center gap-2">
                                <span className="text-xs flex-1">{item}</span>
                                <Select name={`item_${catName}_${item}`} defaultValue="مطابق">
                                  <SelectTrigger className="h-7 w-28 text-[10px]"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="مطابق">مطابق ✓</SelectItem>
                                    <SelectItem value="غير مطابق">غير مطابق ✗</SelectItem>
                                    <SelectItem value="لا ينطبق">لا ينطبق —</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Input name={`notes_${catName}_${item}`} className="h-7 w-36 text-[10px] bg-muted/20 border-dashed" placeholder="ملاحظة..." />
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}

              {/* بنود إضافية مخصصة */}
              <div className="border rounded-xl p-4 space-y-3 border-dashed border-primary/40">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-primary flex items-center gap-1.5">
                    <Plus className="h-4 w-4" /> بنود إضافية
                  </h4>
                  <Badge variant="outline" className="text-[10px]">{customItems.length} بند مضاف</Badge>
                </div>

                {customItems.length > 0 && (
                  <div className="space-y-2">
                    {customItems.map((ci, idx) => (
                      <div key={idx} className="bg-muted/30 rounded-lg p-2 space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] shrink-0">{ci.category}</Badge>
                          <span className="text-xs flex-1">{ci.item}</span>
                          <Select name={`custom_item_${idx}`} defaultValue="مطابق">
                            <SelectTrigger className="h-7 w-28 text-[10px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="مطابق">مطابق</SelectItem>
                              <SelectItem value="غير مطابق">غير مطابق</SelectItem>
                              <SelectItem value="لا ينطبق">لا ينطبق</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => setCustomItems(prev => prev.filter((_, i) => i !== idx))}>
                            <XCircle className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <Input name={`custom_notes_${idx}`} className="h-6 text-[10px] bg-background/50 border-dashed" placeholder="ملاحظات (اختياري)..." />
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <div className="space-y-1 flex-1">
                    <Label className="text-[10px]">الموقع / الغرفة</Label>
                    <Select value={newCustomCategory} onValueChange={setNewCustomCategory}>
                      <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="اختر موقع" /></SelectTrigger>
                      <SelectContent>
                        {facilityLocations.flatMap(loc => loc.rooms.map(r => `${loc.location} — ${r.room}`)).map(c => (
                          <SelectItem key={c} value={c}>{c}</SelectItem>
                        ))}
                        <SelectItem value="أخرى">أخرى</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1 flex-[2]">
                    <Label className="text-[10px]">البند</Label>
                    <Input className="h-8 text-xs" placeholder="مثال: المكيف لا يعمل، مستندات على الطاولة..." value={newCustomItem} onChange={e => setNewCustomItem(e.target.value)} />
                  </div>
                  <Button type="button" variant="outline" size="sm" className="h-8 text-xs shrink-0" disabled={!newCustomCategory || !newCustomItem.trim()} onClick={() => {
                    setCustomItems(prev => [...prev, { category: newCustomCategory, item: newCustomItem.trim() }])
                    setNewCustomItem("")
                  }}>
                    <Plus className="h-3.5 w-3.5 ml-1" /> إضافة
                  </Button>
                </div>
              </div>

              <div className="space-y-2"><Label>ملاحظات عامة</Label><Textarea name="remarks" placeholder="أي ملاحظات..." rows={2} /></div>
              <Button type="submit" className="w-full btn-primary">تسجيل التفتيش</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج تعديل تفتيش يومي */}
        <Dialog open={!!editingDailyInspection} onOpenChange={(open) => { if (!open) { setEditingDailyInspection(null); setEditCustomItems([]); setEditNewCustomCategory(""); setEditNewCustomItem(""); setEditSelectedLocations(facilityLocations.map(l => l.location)) } }}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {editingDailyInspection && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Pencil className="h-5 w-5 text-primary" />
                    تعديل التفتيش اليومي — {editingDailyInspection.refNumber}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={e => {
                  e.preventDefault()
                  const fd = new FormData(e.currentTarget)
                  const date = fd.get("date") as string
                  const shift = fd.get("shift") as "صباحي" | "مسائي"
                  const activeCats = dailyInspectionCategories.filter(c => {
                    const loc = facilityLocations.find(l => c.category.startsWith(l.location))
                    return loc && editSelectedLocations.includes(loc.location)
                  })
                  const predefinedItems = activeCats.flatMap(c =>
                    c.items.map(item => ({
                      category: c.category,
                      item,
                      status: (fd.get(`edit_item_${c.category}_${item}`) || "مطابق") as "مطابق" | "غير مطابق" | "لا ينطبق",
                      notes: (fd.get(`edit_notes_${c.category}_${item}`) as string) || undefined,
                    }))
                  )
                  const customItemsData = editCustomItems.map((ci, idx) => ({
                    category: ci.category,
                    item: ci.item,
                    status: (fd.get(`edit_custom_item_${idx}`) || "مطابق") as "مطابق" | "غير مطابق" | "لا ينطبق",
                    notes: (fd.get(`edit_custom_notes_${idx}`) as string) || undefined,
                  }))
                  const allItems = [...predefinedItems, ...customItemsData]
                  const hasNonConform = allItems.some(it => it.status === "غير مطابق")
                  const updated: DailyInspectionRecord = {
                    ...editingDailyInspection,
                    facility: fd.get("facility") as string,
                    inspector: fd.get("inspector") as string,
                    date,
                    shift,
                    refNumber: `INS-${date.replace(/-/g, "").slice(0, 8)}-${shift === "صباحي" ? "AM" : "PM"}`,
                    items: allItems,
                    overallResult: hasNonConform ? "غير مطابق" : "مطابق",
                    signature: fd.get("inspector") as string,
                    remarks: fd.get("remarks") as string,
                  }
                  setDailyInspections(prev => prev.map(r => r.id === updated.id ? updated : r))
                  setEditingDailyInspection(null)
                  setEditCustomItems([])
                  setEditSelectedLocations(facilityLocations.map(l => l.location))
                  toast.success("تم تحديث التفتيش اليومي", { description: updated.refNumber })
                }} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required defaultValue={editingDailyInspection.facility} /></div>
                    <div className="space-y-2"><Label>المفتش</Label><Input name="inspector" required defaultValue={editingDailyInspection.inspector} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" required defaultValue={editingDailyInspection.date} /></div>
                    <div className="space-y-2">
                      <Label>الفترة</Label>
                      <Select name="shift" defaultValue={editingDailyInspection.shift}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="صباحي">صباحي</SelectItem>
                          <SelectItem value="مسائي">مسائي</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* اختيار المواقع */}
                  <div className="border rounded-xl p-4 space-y-3 bg-muted/10">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-1.5">
                        <MapPin className="h-4 w-4" /> المواقع المشمولة
                      </h4>
                      <div className="flex gap-1.5">
                        <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setEditSelectedLocations(facilityLocations.map(l => l.location))}>تحديد الكل</Button>
                        <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setEditSelectedLocations([])}>إلغاء الكل</Button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {facilityLocations.map(loc => (
                        <Badge
                          key={loc.location}
                          variant={editSelectedLocations.includes(loc.location) ? "default" : "outline"}
                          className={cn("cursor-pointer text-xs px-3 py-1.5 transition-all", editSelectedLocations.includes(loc.location) ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
                          onClick={() => setEditSelectedLocations(prev => prev.includes(loc.location) ? prev.filter(l => l !== loc.location) : [...prev, loc.location])}
                        >
                          {loc.location}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* بنود التفتيش مجمعة حسب الموقع والغرفة */}
                  {facilityLocations.filter(loc => editSelectedLocations.includes(loc.location)).map(loc => (
                    <div key={loc.location} className="border rounded-xl overflow-hidden">
                      <div className="bg-primary/10 px-4 py-2.5 flex items-center gap-2">
                        <Building className="h-4 w-4 text-primary" />
                        <h4 className="font-bold text-sm text-primary">{loc.location}</h4>
                      </div>
                      <div className="p-4 space-y-4">
                        {loc.rooms.map(room => {
                          const catName = `${loc.location} — ${room.room}`
                          return (
                            <div key={room.room}>
                              <p className="font-bold text-xs mb-2 text-muted-foreground flex items-center gap-1.5">
                                <DoorOpen className="h-3.5 w-3.5" /> {room.room}
                              </p>
                              <div className="space-y-2 mr-4">
                                {room.items.map(item => {
                                  const existing = editingDailyInspection.items.find(it => it.item === item && it.category === catName)
                                  return (
                                    <div key={item} className="flex items-center gap-2">
                                      <span className="text-xs flex-1">{item}</span>
                                      <Select name={`edit_item_${catName}_${item}`} defaultValue={existing?.status || "مطابق"}>
                                        <SelectTrigger className="h-7 w-28 text-[10px]"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="مطابق">مطابق ✓</SelectItem>
                                          <SelectItem value="غير مطابق">غير مطابق ✗</SelectItem>
                                          <SelectItem value="لا ينطبق">لا ينطبق —</SelectItem>
                                        </SelectContent>
                                      </Select>
                                      <Input name={`edit_notes_${catName}_${item}`} className="h-7 w-36 text-[10px] bg-muted/20 border-dashed" placeholder="ملاحظة..." defaultValue={existing?.notes || ""} />
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}

                  {/* بنود إضافية مخصصة */}
                  <div className="border rounded-xl p-4 space-y-3 border-dashed border-primary/40">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-1.5">
                        <Plus className="h-4 w-4" /> بنود إضافية
                      </h4>
                      <Badge variant="outline" className="text-[10px]">{editCustomItems.length} بند مضاف</Badge>
                    </div>

                    {editCustomItems.length > 0 && (
                      <div className="space-y-2">
                        {editCustomItems.map((ci, idx) => {
                          const existing = editingDailyInspection.items.find(it => it.item === ci.item && it.category === ci.category)
                          return (
                            <div key={idx} className="bg-muted/30 rounded-lg p-2 space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-[10px] shrink-0">{ci.category}</Badge>
                                <span className="text-xs flex-1">{ci.item}</span>
                                <Select name={`edit_custom_item_${idx}`} defaultValue={existing?.status || "مطابق"}>
                                  <SelectTrigger className="h-7 w-28 text-[10px]"><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="مطابق">مطابق</SelectItem>
                                    <SelectItem value="غير مطابق">غير مطابق</SelectItem>
                                    <SelectItem value="لا ينطبق">لا ينطبق</SelectItem>
                                  </SelectContent>
                                </Select>
                                <Button type="button" variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive hover:text-destructive" onClick={() => setEditCustomItems(prev => prev.filter((_, i) => i !== idx))}>
                                  <XCircle className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                              <Input name={`edit_custom_notes_${idx}`} className="h-6 text-[10px] bg-background/50 border-dashed" placeholder="ملاحظات (اختياري)..." defaultValue={existing?.notes || ""} />
                            </div>
                          )
                        })}
                      </div>
                    )}

                    <div className="flex items-end gap-2">
                      <div className="space-y-1 flex-1">
                        <Label className="text-[10px]">الموقع / الغرفة</Label>
                        <Select value={editNewCustomCategory} onValueChange={setEditNewCustomCategory}>
                          <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="اختر موقع" /></SelectTrigger>
                          <SelectContent>
                            {facilityLocations.flatMap(loc => loc.rooms.map(r => `${loc.location} — ${r.room}`)).map(c => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                            <SelectItem value="أخرى">أخرى</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1 flex-[2]">
                        <Label className="text-[10px]">البند</Label>
                        <Input className="h-8 text-xs" placeholder="مثال: المكيف لا يعمل، مستندات على الطاولة..." value={editNewCustomItem} onChange={e => setEditNewCustomItem(e.target.value)} />
                      </div>
                      <Button type="button" variant="outline" size="sm" className="h-8 text-xs shrink-0" disabled={!editNewCustomCategory || !editNewCustomItem.trim()} onClick={() => {
                        setEditCustomItems(prev => [...prev, { category: editNewCustomCategory, item: editNewCustomItem.trim() }])
                        setEditNewCustomItem("")
                      }}>
                        <Plus className="h-3.5 w-3.5 ml-1" /> إضافة
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2"><Label>ملاحظات عامة</Label><Textarea name="remarks" defaultValue={editingDailyInspection.remarks} rows={2} /></div>
                  <div className="flex gap-2">
                    <Button type="submit" className="flex-1 btn-primary">حفظ التعديلات</Button>
                    <Button type="button" variant="outline" className="flex-1" onClick={() => { setEditingDailyInspection(null); setEditCustomItems([]) }}>إلغاء</Button>
                  </div>
                </form>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* تأكيد الحذف */}
        <ConfirmDialog
          open={!!deleteConfirmId}
          onOpenChange={() => setDeleteConfirmId(null)}
          onConfirm={() => deleteConfirmId && deleteDailyInspection(deleteConfirmId)}
          title="حذف سجل التفتيش"
          description="هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />

        {/* حوارات معدات السلامة */}
        <EquipmentDetailsDialog
          equipment={viewEquipment}
          open={!!viewEquipment}
          onOpenChange={() => setViewEquipment(null)}
        />
        <EquipmentFormDialog
          open={showAddEquipment}
          onOpenChange={setShowAddEquipment}
          onSave={(data) => {
            setEquipment(prev => [...prev, data])
            toast.success(`تم إضافة ${data.type} — ${data.id}`)
          }}
          existingIds={equipment.map(e => e.id)}
          facilities={allFacilities}
        />
        <EquipmentFormDialog
          open={!!editEquipment}
          onOpenChange={() => setEditEquipment(null)}
          equipment={editEquipment}
          onSave={(data) => {
            setEquipment(prev => prev.map(eq => eq.id === data.id ? data : eq))
            toast.success(`تم تحديث ${data.type} — ${data.id}`)
          }}
          existingIds={equipment.map(e => e.id)}
          facilities={allFacilities}
        />
        <ConfirmDialog
          open={!!deleteEquipmentId}
          onOpenChange={() => setDeleteEquipmentId(null)}
          onConfirm={() => {
            if (deleteEquipmentId) {
              setEquipment(prev => prev.filter(eq => eq.id !== deleteEquipmentId))
              toast.success("تم حذف المعدة بنجاح")
              setDeleteEquipmentId(null)
            }
          }}
          title="حذف معدة السلامة"
          description="هل أنت متأكد من حذف هذه المعدة؟ لا يمكن التراجع عن هذا الإجراء."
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
          attachments={safetyAttachments[attachmentTarget?.id || ""] || []}
          onAttachmentsChange={(atts) => {
            if (attachmentTarget) setSafetyAttachments(prev => ({ ...prev, [attachmentTarget.id]: atts }))
          }}
        />

        <PageAIAnalysisPanel title="تحليلات فحوصات السلامة" actions={aiActions} buildContext={buildContext} />

      </div>
      </Layout>
  )
}
