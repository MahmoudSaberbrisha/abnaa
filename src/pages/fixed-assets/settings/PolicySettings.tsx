// cache-bust
import { useState } from "react"
import { Layout } from "@/components/Layout"
import ApprovalRuleFormDialog, { type ApprovalRule as ApprovalRuleType } from "@/components/policy-settings/ApprovalRuleFormDialog"
import DepreciationPolicyFormDialog, { type DepreciationPolicy as DepPolicyType } from "@/components/policy-settings/DepreciationPolicyFormDialog"
import AlertPolicyFormDialog, { type AlertPolicy as AlertPolicyType } from "@/components/policy-settings/AlertPolicyFormDialog"
import CodingPolicyFormDialog, { type CodingPolicy as CodingPolicyType } from "@/components/policy-settings/CodingPolicyFormDialog"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { toast } from "@/components/ui/sonner"
import { StatCard } from "@/components/StatCard"
import {
  FileCheck, Plus, Pencil, Eye, AlertTriangle, Shield, Clock, ArrowLeftRight,
  Users, DollarSign, Settings, CheckCircle2, XCircle, BookOpen, QrCode, Barcode,
  Radio, Tag, Hash, Building2, Calendar, RefreshCw, TrendingDown, Layers, Workflow,
  Bell, BellRing, Mail, MessageSquare, Smartphone, AlertCircle, Info,
  ChevronLeft, Zap, ShieldCheck, FileText, Timer, ArrowUpDown, Trash2, Lightbulb, TrendingUp} from "lucide-react"
// ═══════════════════════════════════════════════════════
// ─── Data Models ───
// ═══════════════════════════════════════════════════════

interface DepreciationPolicy {
  id: string
  name: string
  method: "قسط ثابت" | "قسط متناقص" | "وحدات الإنتاج" | "مجموع أرقام السنوات"
  defaultLife: number
  residualPercent: number
  category: string
  status: "مفعّل" | "معطّل"
  autoClose: "شهري" | "سنوي" | "يدوي"
  standard: "IFRS" | "GAAP" | "محلي"
  componentDep: boolean
  reviewDate: string
  description: string
}

interface CodingPolicy {
  id: string
  name: string
  pattern: string
  example: string
  segments: { name: string; length: number; type: "ثابت" | "تسلسلي" | "تصنيف" }[]
  autoGenerate: boolean
  supportedTags: ("Barcode" | "QR Code" | "RFID" | "NFC")[]
  status: "مفعّل" | "معطّل"
  duplicateCheck: boolean
  description: string
}

interface ApprovalRule {
  id: string
  operation: string
  category: "مالية" | "تشغيلية" | "إدارية"
  preparer: string
  reviewer: string
  approver: string
  finalApprover: string
  threshold: string
  sla: string
  escalation: string
  delegation: boolean
}

interface AlertPolicy {
  id: string
  event: string
  category: "صيانة" | "مالية" | "جرد" | "عهدة" | "ضمان" | "امتثال"
  severity: "حرج" | "تحذيري" | "معلوماتي"
  triggerBefore: string
  channels: ("بريد إلكتروني" | "إشعار نظام" | "رسالة SMS" | "واتساب")[]
  recipients: string[]
  frequency: string
  status: "مفعّل" | "معطّل"
  escalateAfter?: string
}

// ═══════════════════════════════════════════════════════
// ─── Mock Data ───
// ═══════════════════════════════════════════════════════

const mockDepPolicies: DepreciationPolicy[] = [
  { id: "DEP-001", name: "سياسة إهلاك الأجهزة الإلكترونية", method: "قسط ثابت", defaultLife: 5, residualPercent: 5, category: "أجهزة إلكترونية", status: "مفعّل", autoClose: "شهري", standard: "IFRS", componentDep: false, reviewDate: "2025-01-15", description: "تطبق على كافة الأجهزة الإلكترونية والحاسبات" },
  { id: "DEP-002", name: "سياسة إهلاك الأثاث المكتبي", method: "قسط ثابت", defaultLife: 10, residualPercent: 10, category: "أثاث مكتبي", status: "مفعّل", autoClose: "شهري", standard: "IFRS", componentDep: false, reviewDate: "2025-01-15", description: "تشمل الأثاث المكتبي والمقاعد والطاولات" },
  { id: "DEP-003", name: "سياسة إهلاك المركبات", method: "قسط متناقص", defaultLife: 5, residualPercent: 15, category: "مركبات", status: "مفعّل", autoClose: "شهري", standard: "IFRS", componentDep: true, reviewDate: "2025-03-01", description: "تشمل المركبات الخفيفة والثقيلة مع إهلاك مكوّن" },
  { id: "DEP-004", name: "سياسة إهلاك المباني", method: "قسط ثابت", defaultLife: 30, residualPercent: 10, category: "مباني ومرافق", status: "مفعّل", autoClose: "سنوي", standard: "IFRS", componentDep: true, reviewDate: "2025-06-01", description: "المباني الرئيسية مع إهلاك مكوّن للتكييف والمصاعد" },
  { id: "DEP-005", name: "سياسة إهلاك المعدات الصناعية", method: "وحدات الإنتاج", defaultLife: 10, residualPercent: 5, category: "معدات وأدوات", status: "معطّل", autoClose: "يدوي", standard: "GAAP", componentDep: false, reviewDate: "2024-12-01", description: "تُحسب بناءً على ساعات التشغيل الفعلية" },
  { id: "DEP-006", name: "سياسة إهلاك البرمجيات", method: "قسط ثابت", defaultLife: 3, residualPercent: 0, category: "أصول غير ملموسة", status: "مفعّل", autoClose: "شهري", standard: "IFRS", componentDep: false, reviewDate: "2025-01-15", description: "تراخيص البرمجيات وأنظمة ERP" },
]

const mockCodingPolicies: CodingPolicy[] = [
  { id: "COD-001", name: "تكويد الأجهزة الإلكترونية", pattern: "[فئة]-[فرعي]-[موقع]-[تسلسلي]", example: "ELC-PC-RYD-0001", segments: [{ name: "الفئة", length: 3, type: "تصنيف" }, { name: "النوع", length: 2, type: "تصنيف" }, { name: "الموقع", length: 3, type: "ثابت" }, { name: "تسلسلي", length: 4, type: "تسلسلي" }], autoGenerate: true, supportedTags: ["Barcode", "QR Code"], status: "مفعّل", duplicateCheck: true, description: "نظام تكويد شامل يربط الأصل بالفئة والموقع" },
  { id: "COD-002", name: "تكويد الأثاث", pattern: "[فئة]-[فرعي]-[موقع]-[تسلسلي]", example: "FRN-DK-RYD-0001", segments: [{ name: "الفئة", length: 3, type: "تصنيف" }, { name: "النوع", length: 2, type: "تصنيف" }, { name: "الموقع", length: 3, type: "ثابت" }, { name: "تسلسلي", length: 4, type: "تسلسلي" }], autoGenerate: true, supportedTags: ["Barcode", "QR Code", "RFID"], status: "مفعّل", duplicateCheck: true, description: "يدعم RFID للجرد السريع" },
  { id: "COD-003", name: "تكويد المركبات", pattern: "[فئة]-[لوحة]", example: "VHC-ABC1234", segments: [{ name: "الفئة", length: 3, type: "تصنيف" }, { name: "اللوحة", length: 7, type: "ثابت" }], autoGenerate: false, supportedTags: ["QR Code"], status: "مفعّل", duplicateCheck: true, description: "يعتمد على رقم اللوحة كمعرّف فريد" },
  { id: "COD-004", name: "تكويد المباني والمرافق", pattern: "[فئة]-[فرعي]-[تسلسلي]", example: "BLD-OF-001", segments: [{ name: "الفئة", length: 3, type: "تصنيف" }, { name: "النوع", length: 2, type: "تصنيف" }, { name: "تسلسلي", length: 3, type: "تسلسلي" }], autoGenerate: true, supportedTags: ["QR Code", "NFC"], status: "مفعّل", duplicateCheck: true, description: "يدعم NFC للوصول الذكي" },
]

const mockApprovalMatrix: ApprovalRule[] = [
  { id: "APR-001", operation: "اقتناء أصل جديد", category: "مالية", preparer: "طالب الشراء", reviewer: "مدير القسم", approver: "المدير المالي", finalApprover: "المدير العام", threshold: "> 50,000 ر.س", sla: "5 أيام عمل", escalation: "تصعيد بعد 3 أيام", delegation: true },
  { id: "APR-002", operation: "اقتناء أصل (أقل من الحد)", category: "مالية", preparer: "طالب الشراء", reviewer: "مدير القسم", approver: "المدير المالي", finalApprover: "—", threshold: "≤ 50,000 ر.س", sla: "3 أيام عمل", escalation: "تصعيد بعد 2 يوم", delegation: true },
  { id: "APR-003", operation: "استبعاد / شطب أصل", category: "مالية", preparer: "مدير الأصول", reviewer: "لجنة الفحص", approver: "المدير المالي", finalApprover: "المدير العام", threshold: "جميع القيم", sla: "10 أيام عمل", escalation: "تصعيد بعد 5 أيام", delegation: false },
  { id: "APR-004", operation: "نقل أصل بين المواقع", category: "تشغيلية", preparer: "مدير القسم المصدر", reviewer: "مدير الأصول", approver: "مدير العمليات", finalApprover: "—", threshold: "—", sla: "2 يوم عمل", escalation: "تصعيد بعد يوم", delegation: true },
  { id: "APR-005", operation: "تسليم / إرجاع عهدة", category: "تشغيلية", preparer: "الموظف", reviewer: "مدير القسم", approver: "مدير الأصول", finalApprover: "—", threshold: "—", sla: "يوم عمل", escalation: "—", delegation: true },
  { id: "APR-006", operation: "تعديل قيمة أصل (CapEx)", category: "مالية", preparer: "مدير المشروع", reviewer: "المحاسب", approver: "المدير المالي", finalApprover: "المدير العام", threshold: "> 10,000 ر.س", sla: "5 أيام عمل", escalation: "تصعيد بعد 3 أيام", delegation: false },
  { id: "APR-007", operation: "اعتماد نتائج الجرد", category: "إدارية", preparer: "لجنة الجرد", reviewer: "مدير الأصول", approver: "المدير المالي", finalApprover: "—", threshold: "—", sla: "7 أيام عمل", escalation: "تصعيد بعد 5 أيام", delegation: false },
  { id: "APR-008", operation: "إعادة تقييم أصل", category: "مالية", preparer: "المُقيّم المعتمد", reviewer: "مدير الأصول", approver: "المدير المالي", finalApprover: "المدير العام", threshold: "جميع القيم", sla: "10 أيام عمل", escalation: "تصعيد بعد 7 أيام", delegation: false },
]

const mockAlertPolicies: AlertPolicy[] = [
  { id: "ALR-001", event: "انتهاء الضمان", category: "ضمان", severity: "تحذيري", triggerBefore: "90 يوم", channels: ["بريد إلكتروني", "إشعار نظام"], recipients: ["مدير الأصول", "مدير المشتريات"], frequency: "مرة واحدة", status: "مفعّل", escalateAfter: "30 يوم بدون إجراء" },
  { id: "ALR-002", event: "استحقاق صيانة وقائية", category: "صيانة", severity: "تحذيري", triggerBefore: "14 يوم", channels: ["إشعار نظام"], recipients: ["مدير الصيانة", "فني الصيانة"], frequency: "يومي حتى التنفيذ", status: "مفعّل" },
  { id: "ALR-003", event: "تجاوز العمر الإنتاجي", category: "مالية", severity: "حرج", triggerBefore: "فوري", channels: ["بريد إلكتروني", "إشعار نظام"], recipients: ["المدير المالي", "مدير الأصول"], frequency: "مرة واحدة", status: "مفعّل" },
  { id: "ALR-004", event: "أصل بدون عهدة نشطة", category: "عهدة", severity: "معلوماتي", triggerBefore: "7 أيام", channels: ["إشعار نظام"], recipients: ["مدير الأصول"], frequency: "أسبوعي", status: "مفعّل" },
  { id: "ALR-005", event: "أصل بدون موقع محدد", category: "جرد", severity: "تحذيري", triggerBefore: "فوري", channels: ["بريد إلكتروني"], recipients: ["مدير الأصول"], frequency: "مرة واحدة", status: "معطّل" },
  { id: "ALR-006", event: "موعد الجرد الدوري", category: "جرد", severity: "معلوماتي", triggerBefore: "30 يوم", channels: ["بريد إلكتروني", "إشعار نظام"], recipients: ["لجنة الجرد", "مدير الأصول"], frequency: "أسبوعي", status: "مفعّل" },
  { id: "ALR-007", event: "تأخر اعتماد طلب معلّق", category: "امتثال", severity: "حرج", triggerBefore: "يومان بعد SLA", channels: ["بريد إلكتروني", "رسالة SMS"], recipients: ["المدير الأعلى", "مدير العمليات"], frequency: "يومي", status: "مفعّل", escalateAfter: "يوم واحد" },
  { id: "ALR-008", event: "انخفاض القيمة الدفترية عن الحد", category: "مالية", severity: "معلوماتي", triggerBefore: "فوري", channels: ["إشعار نظام"], recipients: ["المدير المالي"], frequency: "مرة واحدة", status: "مفعّل" },
]

// ═══════════════════════════════════════════════════════
// ─── Helpers ───
// ═══════════════════════════════════════════════════════

const statusBadge = (status: string) => (
  <Badge variant="outline" className={status === "مفعّل"
    ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400"
    : "bg-muted text-muted-foreground"
  }>
    {status === "مفعّل" ? <CheckCircle2 className="h-3 w-3 ml-1" /> : <XCircle className="h-3 w-3 ml-1" />}
    {status}
  </Badge>
)

const severityBadge = (severity: string) => {
  const map: Record<string, string> = {
    "حرج": "bg-destructive/10 text-destructive border-destructive/20",
    "تحذيري": "bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400",
    "معلوماتي": "bg-sky-500/10 text-sky-600 border-sky-500/20 dark:text-sky-400",
  }
  const icons: Record<string, any> = {
    "حرج": AlertCircle,
    "تحذيري": AlertTriangle,
    "معلوماتي": Info,
  }
  const Icon = icons[severity] || Info


  return (
    <Badge variant="outline" className={map[severity] || ""}>
      <Icon className="h-3 w-3 ml-1" />
      {severity}
    </Badge>
  )
}

const categoryBadge = (cat: string) => {
  const colors: Record<string, string> = {
    "مالية": "bg-primary/10 text-primary border-primary/20",
    "تشغيلية": "bg-amber-500/10 text-amber-600 border-amber-500/20",
    "إدارية": "bg-sky-500/10 text-sky-600 border-sky-500/20",
    "صيانة": "bg-orange-500/10 text-orange-600 border-orange-500/20",
    "جرد": "bg-violet-500/10 text-violet-600 border-violet-500/20",
    "عهدة": "bg-teal-500/10 text-teal-600 border-teal-500/20",
    "ضمان": "bg-rose-500/10 text-rose-600 border-rose-500/20",
    "امتثال": "bg-red-500/10 text-red-600 border-red-500/20",
  }
  return <Badge variant="outline" className={`text-[10px] ${colors[cat] || ""}`}>{cat}</Badge>
}

const tagIcon = (tag: string) => {
  const icons: Record<string, any> = { "Barcode": Barcode, "QR Code": QrCode, "RFID": Radio, "NFC": Smartphone }
  const Icon = icons[tag] || Tag
  return <Icon className="h-3 w-3" />
}

const standardBadge = (std: string) => {
  const colors: Record<string, string> = {
    "IFRS": "bg-sky-500/10 text-sky-700 border-sky-500/20",
    "GAAP": "bg-violet-500/10 text-violet-700 border-violet-500/20",
    "محلي": "bg-muted text-muted-foreground",
  }
  return <Badge variant="outline" className={`text-[10px] ${colors[std] || ""}`}>{std}</Badge>
}

// ═══════════════════════════════════════════════════════
// ─── Main Component ───
// ═══════════════════════════════════════════════════════

export default function PolicySettings() {
  const activeDepCount = mockDepPolicies.filter(p => p.status === "مفعّل").length
  const activeAlertCount = mockAlertPolicies.filter(p => p.status === "مفعّل").length
  const criticalAlerts = mockAlertPolicies.filter(p => p.severity === "حرج").length

  const [approvalFormOpen, setApprovalFormOpen] = useState(false)
  const [editingApproval, setEditingApproval] = useState<ApprovalRuleType | null>(null)
  const [depFormOpen, setDepFormOpen] = useState(false)
  const [editingDep, setEditingDep] = useState<DepPolicyType | null>(null)
  const [alertFormOpen, setAlertFormOpen] = useState(false)
  const [editingAlert, setEditingAlert] = useState<AlertPolicyType | null>(null)
  const [codingFormOpen, setCodingFormOpen] = useState(false)
  const [editingCoding, setEditingCoding] = useState<CodingPolicyType | null>(null)

  // Delete confirmation state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ type: string; id: string; name: string } | null>(null)

  const handleDeleteClick = (type: string, id: string, name: string) => {
    setDeleteTarget({ type, id, name })
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = () => {


    if (deleteTarget) {
      toast.success(`تم حذف "${deleteTarget.name}" بنجاح`)
      console.log("Deleted:", deleteTarget)
    }
    setDeleteDialogOpen(false)
    setDeleteTarget(null)
  }

  return (
    <Layout title="سياسات الأصول الثابتة" subtitle="سياسات التكويد، الإهلاك، مصفوفة الصلاحيات، والتنبيهات وفق أفضل الممارسات">
      <div className="space-y-6" dir="rtl">
        {/* ─── Stats ─── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="سياسات الإهلاك"
            value={mockDepPolicies.length}
            icon={TrendingDown}
            variant="blue"
            subStats={[
              { label: "مفعّلة", value: activeDepCount },
              { label: "معطّلة", value: mockDepPolicies.length - activeDepCount },
            ]}
          />
          <StatCard
            title="سياسات التكويد"
            value={mockCodingPolicies.length}
            icon={QrCode}
            variant="green"
            subStats={[
              { label: "توليد تلقائي", value: mockCodingPolicies.filter(p => p.autoGenerate).length },
              { label: "يدوي", value: mockCodingPolicies.filter(p => !p.autoGenerate).length },
            ]}
          />
          <StatCard
            title="قواعد الموافقات"
            value={mockApprovalMatrix.length}
            icon={ShieldCheck}
            variant="yellow"
            subStats={[
              { label: "مالية", value: mockApprovalMatrix.filter(r => r.category === "مالية").length },
              { label: "تشغيلية", value: mockApprovalMatrix.filter(r => r.category === "تشغيلية").length },
            ]}
          />
          <StatCard
            title="سياسات التنبيهات"
            value={mockAlertPolicies.length}
            icon={BellRing}
            variant="warning"
            subStats={[
              { label: "مفعّلة", value: activeAlertCount },
              { label: "حرجة", value: criticalAlerts },
            ]}
          />
        </div>

        {/* ─── Tabs ─── */}
        <Tabs defaultValue="depreciation" className="space-y-4">
          <TabsList className="grid w-full grid-cols-4 h-auto">
            <TabsTrigger value="depreciation" className="gap-2 py-2.5">
              <TrendingDown className="h-4 w-4" /> سياسات الإهلاك
            </TabsTrigger>
            <TabsTrigger value="coding" className="gap-2 py-2.5">
              <QrCode className="h-4 w-4" /> سياسات التكويد
            </TabsTrigger>
            <TabsTrigger value="approvals" className="gap-2 py-2.5">
              <ShieldCheck className="h-4 w-4" /> مصفوفة الصلاحيات
            </TabsTrigger>
            <TabsTrigger value="alerts" className="gap-2 py-2.5">
              <BellRing className="h-4 w-4" /> التنبيهات
            </TabsTrigger>
          </TabsList>

          {/* ═══ TAB 1: Depreciation ═══ */}
          <TabsContent value="depreciation" className="space-y-4">
            <div className="grid grid-cols-[1fr_auto] items-center gap-4" dir="rtl">
              <p className="text-sm text-muted-foreground">
                إدارة سياسات الإهلاك وربطها بفئات الأصول وفقاً لمعايير IFRS/GAAP
              </p>
              <Button onClick={() => { setEditingDep(null); setDepFormOpen(true) }}>
                <Plus className="h-4 w-4 ml-1" /> إضافة سياسة
              </Button>
            </div>
            <Card>
              <CardContent className="p-0">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right w-[70px]">الكود</TableHead>
                      <TableHead className="text-right">اسم السياسة</TableHead>
                      <TableHead className="text-right">الفئة</TableHead>
                      <TableHead className="text-right">المعيار</TableHead>
                      <TableHead className="text-right">طريقة الإهلاك</TableHead>
                      <TableHead className="text-right">العمر</TableHead>
                      <TableHead className="text-right">المتبقية</TableHead>
                      <TableHead className="text-right">الإقفال</TableHead>
                      <TableHead className="text-right">مكوّن</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right w-[70px]">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockDepPolicies.map(p => (
                      <TableRow key={p.id}>
                        <TableCell className="font-mono text-primary text-xs">{p.id}</TableCell>
                        <TableCell>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="font-medium text-sm cursor-help">{p.name}</span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="max-w-xs text-right">
                                <p className="text-xs">{p.description}</p>
                                <p className="text-[10px] text-muted-foreground mt-1">آخر مراجعة: {p.reviewDate}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                        <TableCell className="text-sm">{p.category}</TableCell>
                        <TableCell>{standardBadge(p.standard)}</TableCell>
                        <TableCell><Badge variant="outline">{p.method}</Badge></TableCell>
                        <TableCell className="text-sm font-mono">{p.defaultLife} سنة</TableCell>
                        <TableCell className="text-sm font-mono">{p.residualPercent}%</TableCell>
                        <TableCell><Badge variant="secondary" className="text-[10px]">{p.autoClose}</Badge></TableCell>
                        <TableCell>
                          {p.componentDep
                            ? <Badge variant="outline" className="text-[10px] bg-primary/5 text-primary border-primary/15"><Layers className="h-2.5 w-2.5 ml-0.5" />نعم</Badge>
                            : <span className="text-muted-foreground text-xs">—</span>
                          }
                        </TableCell>
                        <TableCell>{statusBadge(p.status)}</TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onView={() => toast.info("عرض التفاصيل قيد التطوير")}
                            onEdit={() => { setEditingDep(p as DepPolicyType); setDepFormOpen(true) }}
                            onDelete={() => handleDeleteClick("depreciation", p.id, p.name)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Best practice note */}
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4 grid grid-cols-[auto_1fr] items-start gap-3">
                <BookOpen className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">أفضل الممارسات — IFRS 16 & IAS 16</p>
                  <ul className="text-xs text-muted-foreground space-y-0.5 list-disc pr-4">
                    <li>مراجعة العمر الإنتاجي والقيمة المتبقية سنوياً على الأقل</li>
                    <li>تفعيل إهلاك المكوّنات للأصول المركّبة (المباني، المركبات)</li>
                    <li>توحيد طريقة الإهلاك لكل فئة لضمان الاتساق في التقارير المالية</li>
                    <li>ربط سياسة الإقفال الشهري بالفترة المحاسبية لتجنب الفجوات</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ TAB 2: Coding ═══ */}
          <TabsContent value="coding" className="space-y-4">
            <div className="grid grid-cols-[1fr_auto] items-center gap-4" dir="rtl">
              <p className="text-sm text-muted-foreground">
                أنماط تكويد الأصول وربطها بأنظمة التعريف (Barcode / QR / RFID / NFC)
              </p>
              <Button onClick={() => { setEditingCoding(null); setCodingFormOpen(true) }}>
                <Plus className="h-4 w-4 ml-1" /> إضافة سياسة
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mockCodingPolicies.map(p => (
                <Card key={p.id} className="hover:shadow-md transition-shadow" dir="rtl">
                  <CardHeader className="pb-3">
                    <div className="grid grid-cols-[1fr_auto] items-start gap-2">
                      <div>
                        <CardTitle className="text-sm grid grid-flow-col auto-cols-max items-center gap-2">
                          <Hash className="h-4 w-4 text-primary" />
                          {p.name}
                        </CardTitle>
                        <CardDescription className="mt-1">{p.description}</CardDescription>
                      </div>
                      {statusBadge(p.status)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {/* Pattern & Example */}
                    <div className="bg-muted/40 rounded-lg p-3 space-y-2 border border-border/30">
                      <div className="grid grid-cols-[auto_1fr] items-center gap-2 text-sm">
                        <span className="text-muted-foreground text-xs">النمط:</span>
                        <code className="bg-background px-2 py-0.5 rounded text-xs font-mono border">{p.pattern}</code>
                      </div>
                      <div className="grid grid-cols-[auto_1fr] items-center gap-2 text-sm">
                        <span className="text-muted-foreground text-xs">مثال:</span>
                        <Badge variant="outline" className="font-mono text-xs bg-primary/5 text-primary border-primary/20">{p.example}</Badge>
                      </div>
                    </div>

                    {/* Segments */}
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-muted-foreground">المقاطع:</span>
                      <div className="grid grid-flow-col auto-cols-max gap-1.5">
                        {p.segments.map((seg, i) => (
                          <Badge key={i} variant="secondary" className="text-[10px] gap-1">
                            {seg.name}
                            <span className="text-muted-foreground">({seg.length})</span>
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {/* Features */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                        <RefreshCw className="h-3 w-3 text-muted-foreground" />
                        <span className="text-muted-foreground">توليد تلقائي:</span>
                        <Badge variant={p.autoGenerate ? "default" : "secondary"} className="text-[10px] h-4">
                          {p.autoGenerate ? "نعم" : "لا"}
                        </Badge>
                      </div>
                      <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                        <ShieldCheck className="h-3 w-3 text-muted-foreground" />
                        <span className="text-muted-foreground">فحص التكرار:</span>
                        <Badge variant={p.duplicateCheck ? "default" : "secondary"} className="text-[10px] h-4">
                          {p.duplicateCheck ? "نعم" : "لا"}
                        </Badge>
                      </div>
                    </div>

                    {/* Tags */}
                    <div className="grid grid-flow-col auto-cols-max items-center gap-2">
                      <span className="text-xs text-muted-foreground">الوسوم:</span>
                      <div className="grid grid-flow-col auto-cols-max gap-1.5">
                        {p.supportedTags.map(t => (
                          <Badge key={t} variant="outline" className="text-[10px] gap-1 px-2">
                            {tagIcon(t)}
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <Separator />

                    <div className="grid grid-flow-col auto-cols-max justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setEditingCoding(p as CodingPolicyType); setCodingFormOpen(true) }}>
                        <Pencil className="h-3 w-3 ml-1" /> تعديل
                      </Button>
                      <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive hover:text-destructive" onClick={() => handleDeleteClick("coding", p.id, p.name)}>
                        <Trash2 className="h-3 w-3 ml-1" /> حذف
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* ═══ TAB 3: Approval Matrix (DoA) ═══ */}
          <TabsContent value="approvals" className="space-y-4">
            <div className="grid grid-cols-[1fr_auto] items-center gap-4" dir="rtl">
              <div className="space-y-1">
                <p className="text-sm text-muted-foreground">
                  مصفوفة الصلاحيات والموافقات (DoA) لعمليات الأصول الثابتة
                </p>
                <div className="grid grid-flow-col auto-cols-max gap-4 text-xs text-muted-foreground">
                  <span className="grid grid-flow-col auto-cols-max items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-sky-500" /> مالية
                  </span>
                  <span className="grid grid-flow-col auto-cols-max items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-amber-500" /> تشغيلية
                  </span>
                  <span className="grid grid-flow-col auto-cols-max items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-violet-500" /> إدارية
                  </span>
                </div>
              </div>
              <Button onClick={() => { setEditingApproval(null); setApprovalFormOpen(true) }}>
                <Plus className="h-4 w-4 ml-1" /> إضافة قاعدة
              </Button>
            </div>

            {/* Visual flow legend */}
            <Card className="border-border/30">
              <CardContent className="p-3">
                <div className="grid grid-flow-col auto-cols-max justify-center items-center gap-2 text-xs">
                  <Badge variant="outline" className="bg-sky-500/10 text-sky-600 border-sky-500/20 gap-1"><FileText className="h-3 w-3" />المُعد <span className="text-[9px] opacity-60">1</span></Badge>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                  <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1"><Eye className="h-3 w-3" />المراجع <span className="text-[9px] opacity-60">2</span></Badge>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 gap-1"><CheckCircle2 className="h-3 w-3" />المعتمد <span className="text-[9px] opacity-60">3</span></Badge>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                  <Badge variant="outline" className="bg-rose-500/10 text-rose-600 border-rose-500/20 gap-1"><Shield className="h-3 w-3" />المعتمد النهائي <span className="text-[9px] opacity-60">4</span></Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-0">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">العملية</TableHead>
                      <TableHead className="text-right">التصنيف</TableHead>
                      <TableHead className="text-right">المُعد</TableHead>
                      <TableHead className="text-right">المراجع</TableHead>
                      <TableHead className="text-right">المعتمد</TableHead>
                      <TableHead className="text-right">المعتمد النهائي</TableHead>
                      <TableHead className="text-right">الحد المالي</TableHead>
                      <TableHead className="text-right">SLA</TableHead>
                      <TableHead className="text-right">التفويض</TableHead>
                      <TableHead className="text-right w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockApprovalMatrix.map(r => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium text-sm">{r.operation}</TableCell>
                        <TableCell>{categoryBadge(r.category)}</TableCell>
                        <TableCell><Badge variant="outline" className="bg-sky-500/5 text-xs">{r.preparer}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className="bg-amber-500/5 text-xs">{r.reviewer}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className="bg-emerald-500/5 text-xs">{r.approver}</Badge></TableCell>
                        <TableCell>
                          {r.finalApprover === "—"
                            ? <span className="text-muted-foreground text-xs">—</span>
                            : <Badge variant="outline" className="bg-rose-500/5 text-xs">{r.finalApprover}</Badge>
                          }
                        </TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">{r.threshold}</TableCell>
                        <TableCell>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="secondary" className="text-[10px] gap-0.5 cursor-help">
                                  <Timer className="h-2.5 w-2.5" />
                                  {r.sla}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent side="top">
                                <p className="text-xs">{r.escalation}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </TableCell>
                        <TableCell>
                          {r.delegation
                            ? <Badge variant="outline" className="text-[10px] bg-emerald-500/5 text-emerald-600 border-emerald-500/15">مسموح</Badge>
                            : <span className="text-muted-foreground text-[10px]">غير مسموح</span>
                          }
                        </TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onEdit={() => { setEditingApproval(r as ApprovalRuleType); setApprovalFormOpen(true) }}
                            onDelete={() => handleDeleteClick("approval", r.id, r.operation)}
                            hide={["view", "attachments", "print"]}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ TAB 4: Alert Policies ═══ */}
          <TabsContent value="alerts" className="space-y-4">
            <div className="grid grid-cols-[1fr_auto] items-center gap-4" dir="rtl">
              <p className="text-sm text-muted-foreground">
                إدارة التنبيهات والإشعارات الآلية مع مستويات الخطورة والتصعيد
              </p>
              <Button onClick={() => { setEditingAlert(null); setAlertFormOpen(true) }}>
                <Plus className="h-4 w-4 ml-1" /> إضافة تنبيه
              </Button>
            </div>

            {/* Summary mini-cards */}
            <div className="grid grid-cols-3 gap-3">
              <Card className="border-destructive/20 bg-destructive/5">
                <CardContent className="p-3 grid grid-cols-[auto_1fr] items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-destructive" />
                  <div>
                    <p className="text-lg font-bold text-foreground">{mockAlertPolicies.filter(a => a.severity === "حرج").length}</p>
                    <p className="text-[10px] text-muted-foreground">تنبيهات حرجة</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-amber-500/20 bg-amber-500/5">
                <CardContent className="p-3 grid grid-cols-[auto_1fr] items-center gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                  <div>
                    <p className="text-lg font-bold text-foreground">{mockAlertPolicies.filter(a => a.severity === "تحذيري").length}</p>
                    <p className="text-[10px] text-muted-foreground">تنبيهات تحذيرية</p>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-sky-500/20 bg-sky-500/5">
                <CardContent className="p-3 grid grid-cols-[auto_1fr] items-center gap-3">
                  <Info className="h-5 w-5 text-sky-600" />
                  <div>
                    <p className="text-lg font-bold text-foreground">{mockAlertPolicies.filter(a => a.severity === "معلوماتي").length}</p>
                    <p className="text-[10px] text-muted-foreground">تنبيهات معلوماتية</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="p-0">
                <Table dir="rtl">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right w-[70px]">الكود</TableHead>
                      <TableHead className="text-right">الحدث</TableHead>
                      <TableHead className="text-right">الفئة</TableHead>
                      <TableHead className="text-right">الخطورة</TableHead>
                      <TableHead className="text-right">التنبيه</TableHead>
                      <TableHead className="text-right">التكرار</TableHead>
                      <TableHead className="text-right">قنوات الإرسال</TableHead>
                      <TableHead className="text-right">المستلمون</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right w-[70px]">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockAlertPolicies.map(a => (
                      <TableRow key={a.id}>
                        <TableCell className="font-mono text-primary text-xs">{a.id}</TableCell>
                        <TableCell>
                          <div>
                            <span className="font-medium text-sm">{a.event}</span>
                            {a.escalateAfter && (
                              <p className="text-[10px] text-destructive mt-0.5 grid grid-flow-col auto-cols-max items-center gap-0.5">
                                <Zap className="h-2.5 w-2.5" />
                                تصعيد: {a.escalateAfter}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{categoryBadge(a.category)}</TableCell>
                        <TableCell>{severityBadge(a.severity)}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[10px] gap-0.5">
                            <Clock className="h-2.5 w-2.5" />
                            {a.triggerBefore}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{a.frequency}</TableCell>
                        <TableCell>
                          <div className="grid grid-flow-col auto-cols-max gap-1">
                            {a.channels.map(c => {
                              const chIcons: Record<string, any> = { "بريد إلكتروني": Mail, "إشعار نظام": Bell, "رسالة SMS": MessageSquare, "واتساب": Smartphone }
                              const ChIcon = chIcons[c] || Bell
                              return (
                                <TooltipProvider key={c}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <div className="w-6 h-6 rounded-md bg-muted/60 grid place-items-center cursor-help border border-border/30">
                                        <ChIcon className="h-3 w-3 text-muted-foreground" />
                                      </div>
                                    </TooltipTrigger>
                                    <TooltipContent><p className="text-xs">{c}</p></TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              )
                            })}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="grid grid-flow-col auto-cols-max gap-1">
                            {a.recipients.map(r => (
                              <Badge key={r} variant="outline" className="text-[10px] bg-primary/5">{r}</Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>{statusBadge(a.status)}</TableCell>
                        <TableCell>
                          <RowActionsMenu
                            onEdit={() => { setEditingAlert(a as AlertPolicyType); setAlertFormOpen(true) }}
                            onDelete={() => handleDeleteClick("alert", a.id, a.event)}
                            hide={["view", "attachments", "print"]}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
</div>

      <ApprovalRuleFormDialog
        open={approvalFormOpen}
        onOpenChange={setApprovalFormOpen}
        onSave={(data) => { console.log("Approval rule saved:", data) }}
        editData={editingApproval}
      />
      <DepreciationPolicyFormDialog
        open={depFormOpen}
        onOpenChange={setDepFormOpen}
        onSave={(data) => { console.log("Depreciation policy saved:", data) }}
        editData={editingDep}
      />
      <AlertPolicyFormDialog
        open={alertFormOpen}
        onOpenChange={setAlertFormOpen}
        onSave={(data) => { console.log("Alert policy saved:", data) }}
        editData={editingAlert}
      />
      <CodingPolicyFormDialog
        open={codingFormOpen}
        onOpenChange={setCodingFormOpen}
        onSave={(data) => { console.log("Coding policy saved:", data) }}
        editData={editingCoding}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="grid grid-flow-col auto-cols-max items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" />
              تأكيد الحذف
            </AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف <strong>"{deleteTarget?.name}"</strong>؟ لا يمكن التراجع عن هذا الإجراء.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </Layout>
  )
}
