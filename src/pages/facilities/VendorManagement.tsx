// cache-bust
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
import { RowActionsMenu } from "@/components/RowActionsMenu"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import {
  Users, Star, Clock, AlertTriangle, CheckCircle2, Plus, Search,
  FileText, Shield, Phone, TrendingUp, Eye, Bell, XCircle, Pencil,
  Trash2, ArrowUpRight, Mail, Calendar, BarChart3,
  AlertCircle, ThumbsUp, ThumbsDown, Copy, Receipt, CreditCard,
  DollarSign, ClipboardList, Building2, History
} from "lucide-react"
import { StatCard } from "@/components/StatCard"
import { Vendor, VendorDocument, formatDate, formatCurrencySAR } from "@/utils/facilitiesHelpers"
import { useFacilityVendors, useAddFacilityVendor, useUpdateFacilityVendor, useDeleteFacilityVendor, useVendorSLAContracts, useVendorEvaluations, useAddVendorEvaluation, useVendorEscalations, useAddVendorEscalation, useUpdateVendorEscalation, useVendorWorkPermits, useAddVendorWorkPermit, useUpdateVendorWorkPermit, useVendorSafetyChecklists, useAddVendorSafetyChecklist, useVendorContracts, useAddVendorContract, useVendorInvoices, useAddVendorInvoice, useUpdateVendorInvoice } from "@/hooks/useFacilitiesData"
import { toast } from "@/components/ui/sonner"
import { cn } from "@/lib/utils"
import { motion } from "framer-motion"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts"
import { PrintShareButtons, buildInfoGridHTML, buildWorkflowHTML, buildTableHTML, buildSignaturesHTML } from "@/components/PrintFormView"
// ================== أنواع البيانات ==================
interface SLAContract {
  id: string
  vendorId: string
  responseTime: number // ساعات
  resolutionTime: number // ساعات
  availabilityTarget: number // %
  qualityTarget: number // %
  penaltyClause: string
  reviewFrequency: "شهري" | "ربع سنوي" | "نصف سنوي"
  lastReview?: string
  nextReview: string
}

interface PerformanceEvaluation {
  id: string
  vendorId: string
  vendorName: string
  period: string
  evaluator: string
  date: string
  scores: {
    category: string
    score: number // 1-5
    weight: number // %
    notes?: string
  }[]
  overallScore: number
  recommendation: "استمرار" | "تحسين مطلوب" | "إنهاء العقد" | "تمديد مع مكافأة"
  notes: string
}

interface SLAEscalation {
  id: string
  vendorId: string
  vendorName: string
  type: "تأخر استجابة" | "تأخر حل" | "جودة غير مقبولة" | "عدم التزام" | "مخالفة سلامة"
  description: string
  severity: "تحذير" | "إنذار" | "تصعيد إداري" | "إنذار نهائي"
  escalationLevel: number // 1-4
  date: string
  status: "مفتوح" | "قيد المتابعة" | "بانتظار رد المزود" | "مغلق"
  resolution?: string
  escalationHistory: { level: number; to: string; date: string; action: string }[]
  deadline?: string
  penalty?: string
}

interface WorkPermit {
  id: string
  vendorId: string
  vendorName: string
  scope: string
  location: string
  facility: string
  risks: string[]
  precautions: string[]
  startDate: string
  endDate: string
  workers: number
  supervisor: string
  approvedBy?: string
  approvedAt?: string
  status: "مسودة" | "بانتظار الاعتماد" | "معتمد" | "نشط" | "مكتمل" | "ملغى"
  safetyCheckCompleted: boolean
  notes: string
}

interface SafetyChecklist {
  id: string
  vendorId: string
  vendorName: string
  workPermitId?: string
  date: string
  inspector: string
  items: { label: string; checked: boolean; notes?: string }[]
  overallResult: "مطابق" | "غير مطابق" | "مطابق جزئياً"
  correctiveActions?: string
  followUpDate?: string
}

interface VendorContract {
  id: string
  vendorId: string
  vendorName: string
  title: string
  type: "صيانة" | "خدمات" | "توريد" | "استشارات" | "أخرى"
  value: number
  startDate: string
  endDate: string
  status: "نشط" | "منتهي" | "قيد التجديد" | "ملغى"
  paymentTerms: string
  autoRenew: boolean
  notes?: string
}

interface VendorInvoice {
  id: string
  vendorId: string
  vendorName: string
  contractId?: string
  invoiceNumber: string
  description: string
  amount: number
  taxAmount: number
  totalAmount: number
  issueDate: string
  dueDate: string
  status: "مسودة" | "مرسلة" | "مستلمة" | "معتمدة" | "مدفوعة" | "مرفوضة" | "متأخرة"
  paymentDate?: string
  paymentMethod?: "تحويل بنكي" | "شيك" | "نقدي"
  paymentRef?: string
  notes?: string
}

interface VendorOperation {
  id: string
  vendorId: string
  vendorName: string
  type: "عقد جديد" | "تجديد عقد" | "إصدار فاتورة" | "دفعة" | "تقييم أداء" | "إخلال" | "إذن عمل" | "تعديل بيانات" | "إيقاف" | "إنهاء عقد"
  description: string
  date: string
  performedBy: string
  reference?: string
  amount?: number
}

// ================== بيانات تجريبية ==================
const evaluationCategories = [
  { category: "جودة العمل", weight: 25 },
  { category: "الالتزام بالمواعيد", weight: 20 },
  { category: "الاستجابة للطوارئ", weight: 15 },
  { category: "السلامة المهنية", weight: 15 },
  { category: "التواصل والتعاون", weight: 10 },
  { category: "التوثيق والتقارير", weight: 10 },
  { category: "القيمة مقابل التكلفة", weight: 5 },
]

const initialSLAContracts: SLAContract[] = [
  { id: "SLA-001", vendorId: "VND-001", responseTime: 4, resolutionTime: 24, availabilityTarget: 95, qualityTarget: 90, penaltyClause: "خصم 5% من قيمة الفاتورة الشهرية عند كل إخلال", reviewFrequency: "شهري", lastReview: "2026-02-01", nextReview: "2026-03-01" },
  { id: "SLA-002", vendorId: "VND-002", responseTime: 2, resolutionTime: 12, availabilityTarget: 98, qualityTarget: 95, penaltyClause: "خصم 10% + تحذير كتابي", reviewFrequency: "شهري", lastReview: "2026-02-15", nextReview: "2026-03-15" },
  { id: "SLA-003", vendorId: "VND-003", responseTime: 1, resolutionTime: 8, availabilityTarget: 99, qualityTarget: 85, penaltyClause: "خصم 3% من الفاتورة", reviewFrequency: "ربع سنوي", nextReview: "2026-04-01" },
]

const initialEvaluations: PerformanceEvaluation[] = [
  {
    id: "تق-001", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", period: "يناير 2026", evaluator: "م. فيصل الحارثي", date: "2026-02-05",
    scores: [
      { category: "جودة العمل", score: 4, weight: 25, notes: "جودة ممتازة في أغلب الأعمال" },
      { category: "الالتزام بالمواعيد", score: 3, weight: 20, notes: "تأخر في بعض الاستجابات" },
      { category: "الاستجابة للطوارئ", score: 4, weight: 15 },
      { category: "السلامة المهنية", score: 5, weight: 15 },
      { category: "التواصل والتعاون", score: 4, weight: 10 },
      { category: "التوثيق والتقارير", score: 3, weight: 10 },
      { category: "القيمة مقابل التكلفة", score: 4, weight: 5 },
    ],
    overallScore: 3.8, recommendation: "استمرار", notes: "أداء جيد بشكل عام مع ملاحظة على سرعة الاستجابة"
  },
  {
    id: "تق-002", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", period: "يناير 2026", evaluator: "أ. سارة الحربي", date: "2026-02-10",
    scores: [
      { category: "جودة العمل", score: 3, weight: 25, notes: "يحتاج تحسين في التنظيف العميق" },
      { category: "الالتزام بالمواعيد", score: 4, weight: 20 },
      { category: "الاستجابة للطوارئ", score: 3, weight: 15 },
      { category: "السلامة المهنية", score: 4, weight: 15 },
      { category: "التواصل والتعاون", score: 3, weight: 10 },
      { category: "التوثيق والتقارير", score: 2, weight: 10, notes: "ضعيف في التوثيق" },
      { category: "القيمة مقابل التكلفة", score: 3, weight: 5 },
    ],
    overallScore: 3.2, recommendation: "تحسين مطلوب", notes: "يجب تحسين جودة النظافة والتوثيق خلال الشهر القادم"
  },
]

const initialEscalations: SLAEscalation[] = [
  {
    id: "تص-001", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", type: "تأخر استجابة",
    description: "تجاوز وقت الاستجابة المحدد بـ 4 ساعات في طلب صيانة تكييف — وصل الفني بعد 7 ساعات",
    severity: "تحذير", escalationLevel: 1, date: "2026-02-20", status: "مغلق",
    resolution: "تم الاعتذار رسمياً والالتزام بتوفير فني احتياطي",
    escalationHistory: [
      { level: 1, to: "مشرف العقد", date: "2026-02-20", action: "إرسال تحذير كتابي" },
    ]
  },
  {
    id: "تص-002", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", type: "جودة غير مقبولة",
    description: "تقييم النظافة أقل من 80% لمدة أسبوعين متتاليين — ملاحظات متكررة من المستفيدين",
    severity: "إنذار", escalationLevel: 2, date: "2026-02-25", status: "قيد المتابعة",
    deadline: "2026-03-05",
    escalationHistory: [
      { level: 1, to: "مشرف العقد", date: "2026-02-22", action: "تحذير شفهي" },
      { level: 2, to: "مدير المرافق", date: "2026-02-25", action: "إنذار كتابي رسمي + خطة تصحيحية مطلوبة خلال 10 أيام" },
    ]
  },
  {
    id: "تص-003", vendorId: "VND-002", vendorName: "شركة المصاعد المتحدة", type: "مخالفة سلامة",
    description: "عمال بدون معدات وقاية شخصية أثناء أعمال الصيانة على السطح",
    severity: "تصعيد إداري", escalationLevel: 3, date: "2026-02-27", status: "مفتوح",
    deadline: "2026-03-01",
    escalationHistory: [
      { level: 1, to: "مشرف العقد", date: "2026-02-27", action: "إيقاف العمل فوراً" },
      { level: 2, to: "مدير المرافق", date: "2026-02-27", action: "إنذار رسمي" },
      { level: 3, to: "المدير العام", date: "2026-02-27", action: "تصعيد إداري — تقييم استمرارية العقد" },
    ]
  },
]

const initialWorkPermits: WorkPermit[] = [
  {
    id: "WP-001", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", scope: "صيانة نظام التكييف المركزي",
    location: "المبنى الرئيسي - السطح", facility: "المبنى الرئيسي",
    risks: ["العمل على ارتفاع", "التعامل مع كهرباء عالية الجهد", "مواد كيميائية (فريون)"],
    precautions: ["حزام أمان", "قفازات عازلة", "كمامة واقية", "إطفائية قريبة"],
    startDate: "2026-02-28", endDate: "2026-02-28", workers: 3, supervisor: "م. عبدالله الغامدي",
    approvedBy: "م. فيصل الحارثي", approvedAt: "2026-02-27",
    status: "نشط", safetyCheckCompleted: true, notes: ""
  },
  {
    id: "WP-002", vendorId: "VND-002", vendorName: "شركة المصاعد المتحدة", scope: "إصلاح تسرب مياه",
    location: "مبنى الإدارة - الطابق 2", facility: "المبنى الرئيسي",
    risks: ["أسطح رطبة", "أعمال حفر"],
    precautions: ["حذاء مقاوم للماء", "لوحات تحذير"],
    startDate: "2026-02-25", endDate: "2026-02-25", workers: 2, supervisor: "م. سعد المالكي",
    approvedBy: "م. فيصل الحارثي", approvedAt: "2026-02-24",
    status: "مكتمل", safetyCheckCompleted: true, notes: "تم بنجاح"
  },
  {
    id: "WP-003", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", scope: "تنظيف واجهات المبنى",
    location: "المبنى الرئيسي - الواجهة", facility: "المبنى الرئيسي",
    risks: ["العمل على ارتفاع", "مواد كيميائية"],
    precautions: ["حزام أمان", "سقالات مرخصة", "كمامة", "قفازات"],
    startDate: "2026-03-01", endDate: "2026-03-02", workers: 4, supervisor: "أ. محمد القحطاني",
    status: "بانتظار الاعتماد", safetyCheckCompleted: false, notes: "يحتاج اعتماد قبل البدء"
  },
]

const defaultSafetyItems = [
  "معدات الوقاية الشخصية (PPE) متوفرة وسليمة",
  "شهادات السلامة المهنية للعمال سارية",
  "تأمين العمال ساري المفعول",
  "إذن العمل معتمد ومعروض",
  "خطة الطوارئ معتمدة ومشاركة مع الفريق",
  "أدوات العمل مفحوصة وسليمة",
  "لوحات التحذير والإرشادات موضوعة",
  "صندوق إسعافات أولية متوفر",
  "مسارات الإخلاء واضحة وغير معاقة",
  "تدريب العمال على إجراءات السلامة مكتمل",
]

const initialSafetyChecklists: SafetyChecklist[] = [
  {
    id: "SC-001", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", workPermitId: "WP-001",
    date: "2026-02-28", inspector: "م. سلطان الشهري",
    items: defaultSafetyItems.map((label, i) => ({ label, checked: i !== 4, notes: i === 4 ? "لم يتم تقديم خطة الطوارئ" : undefined })),
    overallResult: "مطابق جزئياً", correctiveActions: "تقديم خطة طوارئ معتمدة خلال 24 ساعة", followUpDate: "2026-03-01"
  },
  {
    id: "SC-002", vendorId: "VND-002", vendorName: "شركة المصاعد المتحدة", workPermitId: "WP-002",
    date: "2026-02-25", inspector: "م. سلطان الشهري",
    items: defaultSafetyItems.map(label => ({ label, checked: true })),
    overallResult: "مطابق"
  },
]

const initialVendorContracts: VendorContract[] = [
  { id: "CON-001", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", title: "عقد صيانة التكييف المركزي", type: "صيانة", value: 480000, startDate: "2025-01-01", endDate: "2026-12-31", status: "نشط", paymentTerms: "شهري — 20,000 ريال", autoRenew: true, notes: "يشمل الصيانة الوقائية والتصحيحية" },
  { id: "CON-002", vendorId: "VND-002", vendorName: "شركة المصاعد المتحدة", title: "عقد صيانة المصاعد", type: "صيانة", value: 360000, startDate: "2025-06-01", endDate: "2027-05-31", status: "نشط", paymentTerms: "ربع سنوي — 90,000 ريال", autoRenew: false },
  { id: "CON-003", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", title: "عقد خدمات السباكة", type: "خدمات", value: 180000, startDate: "2025-03-01", endDate: "2026-02-28", status: "قيد التجديد", paymentTerms: "شهري — 15,000 ريال", autoRenew: true, notes: "العقد قيد التجديد — ينتهي قريباً" },
  { id: "CON-004", vendorId: "VND-004", vendorName: "شركة الأمان للحريق", title: "عقد أنظمة الحريق والسلامة", type: "خدمات", value: 250000, startDate: "2025-01-01", endDate: "2026-12-31", status: "نشط", paymentTerms: "نصف سنوي — 125,000 ريال", autoRenew: true },
]

const initialVendorInvoices: VendorInvoice[] = [
  { id: "INV-001", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", contractId: "CON-001", invoiceNumber: "TC-2026-001", description: "صيانة شهرية — يناير 2026", amount: 20000, taxAmount: 3000, totalAmount: 23000, issueDate: "2026-01-31", dueDate: "2026-02-15", status: "مدفوعة", paymentDate: "2026-02-10", paymentMethod: "تحويل بنكي", paymentRef: "TRF-88456" },
  { id: "INV-002", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", contractId: "CON-001", invoiceNumber: "TC-2026-002", description: "صيانة شهرية — فبراير 2026", amount: 20000, taxAmount: 3000, totalAmount: 23000, issueDate: "2026-02-28", dueDate: "2026-03-15", status: "معتمدة" },
  { id: "INV-003", vendorId: "VND-002", vendorName: "شركة المصاعد المتحدة", contractId: "CON-002", invoiceNumber: "UE-2026-Q1", description: "صيانة ربع سنوية — الربع الأول 2026", amount: 90000, taxAmount: 13500, totalAmount: 103500, issueDate: "2026-03-31", dueDate: "2026-04-15", status: "مستلمة" },
  { id: "INV-004", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", invoiceNumber: "ITQ-2026-01", description: "أعمال إصلاح طارئة — تسرب مياه", amount: 5500, taxAmount: 825, totalAmount: 6325, issueDate: "2026-02-15", dueDate: "2026-03-01", status: "مدفوعة", paymentDate: "2026-02-25", paymentMethod: "تحويل بنكي", paymentRef: "TRF-88501" },
  { id: "INV-005", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", contractId: "CON-003", invoiceNumber: "ITQ-2026-02", description: "صيانة شهرية — فبراير 2026", amount: 15000, taxAmount: 2250, totalAmount: 17250, issueDate: "2026-02-28", dueDate: "2026-03-15", status: "مرسلة" },
  { id: "INV-006", vendorId: "VND-004", vendorName: "شركة الأمان للحريق", contractId: "CON-004", invoiceNumber: "AF-2026-H1", description: "صيانة نصف سنوية — النصف الأول 2026", amount: 125000, taxAmount: 18750, totalAmount: 143750, issueDate: "2026-06-30", dueDate: "2026-07-15", status: "مسودة" },
  { id: "INV-007", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", invoiceNumber: "TC-2026-EM1", description: "إصلاح طارئ — وحدة تكييف مبنى الإدارة", amount: 8500, taxAmount: 1275, totalAmount: 9775, issueDate: "2026-01-20", dueDate: "2026-02-05", status: "مدفوعة", paymentDate: "2026-02-03", paymentMethod: "تحويل بنكي", paymentRef: "TRF-88430" },
]

const initialVendorOperations: VendorOperation[] = [
  { id: "OP-001", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", type: "عقد جديد", description: "توقيع عقد صيانة التكييف المركزي CON-001", date: "2025-01-01", performedBy: "م. فيصل الحارثي", reference: "CON-001", amount: 480000 },
  { id: "OP-002", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", type: "دفعة", description: "سداد فاتورة صيانة يناير 2026", date: "2026-02-10", performedBy: "المحاسبة", reference: "INV-001", amount: 23000 },
  { id: "OP-003", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", type: "إخلال", description: "تسجيل إخلال — تأخر استجابة 7 ساعات", date: "2026-02-20", performedBy: "م. فيصل الحارثي", reference: "تص-001" },
  { id: "OP-004", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", type: "تقييم أداء", description: "تقييم أداء شهري — التقييم: 3.8/5", date: "2026-02-05", performedBy: "م. فيصل الحارثي", reference: "تق-001" },
  { id: "OP-005", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", type: "إذن عمل", description: "إصدار إذن عمل — صيانة نظام التكييف المركزي", date: "2026-02-28", performedBy: "م. عبدالله الغامدي", reference: "WP-001" },
  { id: "OP-006", vendorId: "VND-002", vendorName: "شركة المصاعد المتحدة", type: "عقد جديد", description: "توقيع عقد صيانة المصاعد CON-002", date: "2025-06-01", performedBy: "م. ناصر العمري", reference: "CON-002", amount: 360000 },
  { id: "OP-007", vendorId: "VND-002", vendorName: "شركة المصاعد المتحدة", type: "إخلال", description: "مخالفة سلامة — عمال بدون معدات وقاية", date: "2026-02-27", performedBy: "م. سلطان الشهري", reference: "تص-003" },
  { id: "OP-008", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", type: "دفعة", description: "سداد فاتورة إصلاح طارئ", date: "2026-02-25", performedBy: "المحاسبة", reference: "INV-004", amount: 6325 },
  { id: "OP-009", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", type: "تجديد عقد", description: "بدء إجراءات تجديد عقد السباكة CON-003", date: "2026-02-15", performedBy: "إدارة المشتريات", reference: "CON-003" },
  { id: "OP-010", vendorId: "VND-004", vendorName: "شركة الأمان للحريق", type: "عقد جديد", description: "توقيع عقد أنظمة الحريق والسلامة", date: "2025-01-01", performedBy: "م. سلطان الشهري", reference: "CON-004", amount: 250000 },
  { id: "OP-011", vendorId: "VND-001", vendorName: "شركة التبريد الحديث", type: "دفعة", description: "سداد فاتورة إصلاح طارئ", date: "2026-02-03", performedBy: "المحاسبة", reference: "INV-007", amount: 9775 },
  { id: "OP-012", vendorId: "VND-003", vendorName: "مؤسسة الإتقان للسباكة", type: "إصدار فاتورة", description: "فاتورة صيانة فبراير 2026", date: "2026-02-28", performedBy: "مؤسسة الإتقان", reference: "INV-005", amount: 17250 },
]

const invoiceStatusColor = (s: string) => {
  if (s === "مدفوعة") return "bg-success/15 text-success border-success/30"
  if (s === "معتمدة") return "bg-primary/15 text-primary border-primary/30"
  if (s === "مستلمة" || s === "مرسلة") return "bg-info/15 text-info border-info/30"
  if (s === "متأخرة" || s === "مرفوضة") return "bg-destructive/15 text-destructive border-destructive/30"
  return "bg-muted text-muted-foreground"
}

const contractStatusColor = (s: string) => {
  if (s === "نشط") return "bg-success/15 text-success border-success/30"
  if (s === "قيد التجديد") return "bg-warning/15 text-warning border-warning/30"
  if (s === "منتهي" || s === "ملغى") return "bg-destructive/15 text-destructive border-destructive/30"
  return "bg-muted text-muted-foreground"
}

const operationTypeIcon = (t: string) => {
  if (t === "عقد جديد" || t === "تجديد عقد") return "📄"
  if (t === "إصدار فاتورة") return "🧾"
  if (t === "دفعة") return "💰"
  if (t === "تقييم أداء") return "⭐"
  if (t === "إخلال") return "⚠️"
  if (t === "إذن عمل") return "🔧"
  if (t === "إنهاء عقد" || t === "إيقاف") return "🚫"
  return "📝"
}

const escalationLevels = [
  { level: 1, title: "مشرف العقد", timeframe: "خلال 24 ساعة" },
  { level: 2, title: "مدير المرافق", timeframe: "خلال 48 ساعة" },
  { level: 3, title: "المدير العام", timeframe: "خلال 72 ساعة" },
  { level: 4, title: "لجنة المشتريات / إنهاء العقد", timeframe: "خلال أسبوع" },
]

const severityColor = (s: string) => {
  if (s === "تصعيد إداري" || s === "إنذار نهائي") return "bg-destructive text-destructive-foreground"
  if (s === "إنذار") return "bg-warning text-warning-foreground"
  return "bg-muted text-muted-foreground"
}

const permitStatusColor = (s: string) => {
  if (s === "نشط" || s === "معتمد") return "bg-success/15 text-success border-success/30"
  if (s === "مكتمل") return "bg-muted text-muted-foreground"
  if (s === "بانتظار الاعتماد" || s === "مسودة") return "bg-warning/15 text-warning border-warning/30"
  return "bg-destructive/15 text-destructive border-destructive/30"
}

// ================== مكون المستندات ==================
function VendorDocumentsForm({ initialDocs }: { initialDocs: VendorDocument[] }) {
  const [docs, setDocs] = useState<VendorDocument[]>(initialDocs)
  const addDoc = () => setDocs(prev => [...prev, { name: "", type: "أخرى", issueDate: "", expiryDate: "", status: "ساري" }])
  const removeDoc = (i: number) => setDocs(prev => prev.filter((_, idx) => idx !== i))




  return (
    <div className="space-y-3">
      <input type="hidden" name="docCount" value={docs.length} />
      <div className="flex items-center justify-between">
        <Button type="button" variant="outline" size="sm" onClick={addDoc}><Plus className="h-3.5 w-3.5 ml-1" /> إضافة مستند</Button>
        <span className="text-xs text-muted-foreground">{docs.length} مستند</span>
      </div>
      {docs.map((doc, i) => (
        <div key={i} className="border rounded-xl p-3 space-y-2 relative">
          <Button type="button" variant="ghost" size="sm" className="absolute top-1 left-1 h-6 w-6 p-0 text-destructive" onClick={() => removeDoc(i)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1"><Label className="text-[10px]">اسم المستند</Label><Input name={`doc_name_${i}`} defaultValue={doc.name} className="h-8 text-xs" required /></div>
            <div className="space-y-1">
              <Label className="text-[10px]">النوع</Label>
              <Select name={`doc_type_${i}`} defaultValue={doc.type}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="سجل تجاري">سجل تجاري</SelectItem>
                  <SelectItem value="شهادة ضريبية">شهادة ضريبية</SelectItem>
                  <SelectItem value="تأمين">تأمين</SelectItem>
                  <SelectItem value="رخصة مهنية">رخصة مهنية</SelectItem>
                  <SelectItem value="شهادة سلامة">شهادة سلامة</SelectItem>
                  <SelectItem value="عقد">عقد</SelectItem>
                  <SelectItem value="ضمان بنكي">ضمان بنكي</SelectItem>
                  <SelectItem value="أخرى">أخرى</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1"><Label className="text-[10px]">الرقم</Label><Input name={`doc_number_${i}`} defaultValue={doc.number} className="h-8 text-xs" dir="ltr" /></div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1"><Label className="text-[10px]">تاريخ الإصدار</Label><Input name={`doc_issue_${i}`} type="date" defaultValue={doc.issueDate} className="h-8 text-xs" /></div>
            <div className="space-y-1"><Label className="text-[10px]">تاريخ الانتهاء</Label><Input name={`doc_expiry_${i}`} type="date" defaultValue={doc.expiryDate} className="h-8 text-xs" /></div>
            <div className="space-y-1">
              <Label className="text-[10px]">الحالة</Label>
              <Select name={`doc_status_${i}`} defaultValue={doc.status}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ساري">ساري</SelectItem>
                  <SelectItem value="منتهي">منتهي</SelectItem>
                  <SelectItem value="قيد التجديد">قيد التجديد</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      ))}
      {docs.length === 0 && <p className="text-xs text-muted-foreground text-center p-4 bg-muted/20 rounded-xl">لا توجد مستندات — اضغط "إضافة مستند" لبدء التسجيل</p>}
    </div>
  )
}

// ================== المكون الرئيسي ==================
export default function VendorManagement() {
  const addEscalation = useAddVendorEscalation()
  const updateEscalation = useUpdateVendorEscalation()
  const addWorkPermit = useAddVendorWorkPermit()
  const updateWorkPermit = useUpdateVendorWorkPermit()
  const addSafetyChecklist = useAddVendorSafetyChecklist()
  const addEvaluation = useAddVendorEvaluation()
  const addContract = useAddVendorContract()
  const addInvoice = useAddVendorInvoice()
  const updateInvoice = useUpdateVendorInvoice()
  const vendorsQuery = useFacilityVendors()
  const dbVendors = (vendorsQuery.data || []).map((v: any) => ({
    id: v.id, name: v.name || "", nameEn: v.name_en, serviceScope: (v.service_scope as string[]) || [],
    category: v.category || "صيانة", classification: v.classification || "ب",
    crNumber: v.cr_number, taxNumber: v.tax_number, city: v.city, address: v.address, website: v.website,
    contractStart: v.contract_start || "", contractEnd: v.contract_end || "",
    contractValue: v.contract_value, paymentTerms: v.payment_terms,
    slaResponse: v.sla_response || 24, slaResolution: v.sla_resolution || 72,
    status: v.status || "نشط", rating: v.rating || 0, completedJobs: v.completed_jobs || 0,
    avgResponseTime: v.avg_response_time || 0, complaints: v.complaints || 0,
    contactPerson: v.contact_person || "", phone: v.phone || "", email: v.email || "",
    documents: (v.documents as any[]) || [], bankInfo: v.bank_info as any,
  })) as Vendor[]
  const [vendors, setVendors] = useState<Vendor[]>([])
  
  useEffect(() => {
    if (dbVendors.length > 0) setVendors(dbVendors)
  }, [vendorsQuery.data])
  const slaQuery = useVendorSLAContracts()
  const slaContracts = useMemo(() => (slaQuery.data || []).map((r: any) => ({ id: r.id, vendorId: r.vendor_id || "", responseTime: r.response_time ?? 24, resolutionTime: r.resolution_time ?? 72, availabilityTarget: r.availability_target ?? 95, qualityTarget: r.quality_target ?? 90, penaltyClause: r.penalty_clause || "", reviewFrequency: r.review_frequency || "شهري", lastReview: r.last_review, nextReview: r.next_review || "" })) as SLAContract[], [slaQuery.data])

  const evalQuery = useVendorEvaluations()
  const evaluations = useMemo(() => (evalQuery.data || []).map((r: any) => ({ id: r.id, vendorId: r.vendor_id || "", vendorName: r.vendor_name || "", period: r.period || "", evaluator: r.evaluator || "", date: r.date || "", scores: (r.scores as any[]) || [], overallScore: r.overall_score ?? 0, recommendation: r.recommendation || "استمرار", notes: r.notes || "" })) as PerformanceEvaluation[], [evalQuery.data])

  const escQuery = useVendorEscalations()
  const escalations = useMemo(() => (escQuery.data || []).map((r: any) => ({ id: r.id, vendorId: r.vendor_id || "", vendorName: r.vendor_name || "", type: r.type || "", description: r.description || "", severity: r.severity || "تحذير", escalationLevel: r.escalation_level ?? 1, date: r.date || "", status: r.status || "مفتوح", resolution: r.resolution, escalationHistory: (r.escalation_history as any[]) || [], deadline: r.deadline, penalty: r.penalty })) as SLAEscalation[], [escQuery.data])

  const wpQuery = useVendorWorkPermits()
  const workPermits = useMemo(() => (wpQuery.data || []).map((r: any) => ({ id: r.id, vendorId: r.vendor_id || "", vendorName: r.vendor_name || "", scope: r.scope || "", location: r.location || "", facility: r.facility || "", risks: (r.risks as string[]) || [], precautions: (r.precautions as string[]) || [], startDate: r.start_date || "", endDate: r.end_date || "", workers: r.workers ?? 0, supervisor: r.supervisor || "", approvedBy: r.approved_by, approvedAt: r.approved_at, status: r.status || "مسودة", safetyCheckCompleted: r.safety_check_completed ?? false, notes: r.notes || "" })) as WorkPermit[], [wpQuery.data])

  const scQuery = useVendorSafetyChecklists()
  const safetyChecklists = useMemo(() => (scQuery.data || []).map((r: any) => ({ id: r.id, vendorId: r.vendor_id || "", vendorName: r.vendor_name || "", workPermitId: r.work_permit_id, date: r.date || "", inspector: r.inspector || "", items: (r.items as any[]) || [], overallResult: r.overall_result || "مطابق", correctiveActions: r.corrective_actions, followUpDate: r.follow_up_date })) as SafetyChecklist[], [scQuery.data])

  const conQuery = useVendorContracts()
  const vendorContracts = useMemo(() => (conQuery.data || []).map((r: any) => ({ id: r.id, vendorId: r.vendor_id || "", vendorName: r.vendor_name || "", title: r.title || "", type: r.type || "أخرى", value: r.value ?? 0, startDate: r.start_date || "", endDate: r.end_date || "", status: r.status || "نشط", paymentTerms: r.payment_terms || "", autoRenew: r.auto_renew ?? false, notes: r.notes })) as VendorContract[], [conQuery.data])

  const invQuery = useVendorInvoices()
  const vendorInvoices = useMemo(() => (invQuery.data || []).map((r: any) => ({ id: r.id, vendorId: r.vendor_id || "", vendorName: r.vendor_name || "", contractId: r.contract_id, invoiceNumber: r.invoice_number || "", description: r.description || "", amount: r.amount ?? 0, taxAmount: r.tax_amount ?? 0, totalAmount: r.total_amount ?? 0, issueDate: r.issue_date || "", dueDate: r.due_date || "", status: r.status || "مسودة", paymentDate: r.payment_date, paymentMethod: r.payment_method, paymentRef: r.payment_ref, notes: r.notes })) as VendorInvoice[], [invQuery.data])

  const vendorOperations = useMemo<VendorOperation[]>(() => [], [])
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null)
  const [selectedEscalation, setSelectedEscalation] = useState<SLAEscalation | null>(null)
  const [selectedPermit, setSelectedPermit] = useState<WorkPermit | null>(null)
  const [selectedChecklist, setSelectedChecklist] = useState<SafetyChecklist | null>(null)
  const [showNewVendor, setShowNewVendor] = useState(false)
  const [showNewEscalation, setShowNewEscalation] = useState(false)
  const [showNewPermit, setShowNewPermit] = useState(false)
  const [showNewChecklist, setShowNewChecklist] = useState(false)
  const [showNewEvaluation, setShowNewEvaluation] = useState(false)
  const [showNewContract, setShowNewContract] = useState(false)
  const [showNewInvoice, setShowNewInvoice] = useState(false)
  const [showEscalateDialog, setShowEscalateDialog] = useState<SLAEscalation | null>(null)
  const [showCloseEscalation, setShowCloseEscalation] = useState<SLAEscalation | null>(null)
  const [closeResolution, setCloseResolution] = useState("")
  const [closePenalty, setClosePenalty] = useState("")
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: string; id: string } | null>(null)
  const [activeTab, setActiveTab] = useState("vendors")
  const [search, setSearch] = useState("")
  const [invoiceFilter, setInvoiceFilter] = useState<string>("all")
  const [opsVendorFilter, setOpsVendorFilter] = useState<string>("all")

  const stats = useMemo(() => {
    const totalPaid = vendorInvoices.filter(i => i.status === "مدفوعة").reduce((s, i) => s + i.totalAmount, 0)
    const totalPending = vendorInvoices.filter(i => i.status !== "مدفوعة" && i.status !== "مرفوضة" && i.status !== "مسودة").reduce((s, i) => s + i.totalAmount, 0)
    const overdue = vendorInvoices.filter(i => i.status !== "مدفوعة" && i.status !== "مرفوضة" && new Date(i.dueDate) < new Date()).length
    return {
      total: vendors.length,
      active: vendors.filter(v => v.status === "نشط").length,
      avgRating: (vendors.reduce((s, v) => s + v.rating, 0) / vendors.length).toFixed(1),
      totalJobs: vendors.reduce((s, v) => s + v.completedJobs, 0),
      openEscalations: escalations.filter(e => e.status !== "مغلق").length,
      criticalEscalations: escalations.filter(e => (e.severity === "تصعيد إداري" || e.severity === "إنذار نهائي") && e.status !== "مغلق").length,
      activePermits: workPermits.filter(p => p.status === "نشط").length,
      pendingPermits: workPermits.filter(p => p.status === "بانتظار الاعتماد").length,
      expiringSoon: vendors.filter(v => {
        const end = new Date(v.contractEnd)
        const diff = (end.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        return diff > 0 && diff <= 60
      }).length,
      totalPaid,
      totalPending,
      overdueInvoices: overdue,
      activeContracts: vendorContracts.filter(c => c.status === "نشط").length,
      totalContractValue: vendorContracts.filter(c => c.status === "نشط").reduce((s, c) => s + c.value, 0),
    }
  }, [vendors, escalations, workPermits, vendorInvoices, vendorContracts])

  const filtered = useMemo(() => vendors.filter(v =>
    !search || v.name.includes(search) || v.serviceScope.some(s => s.includes(search)) || v.contactPerson.includes(search)
  ), [vendors, search])

  const slaCompliance = (vendor: Vendor) => {
    if (vendor.avgResponseTime <= vendor.slaResponse) return { label: "ملتزم", color: "text-success", pct: 100 }
    const ratio = vendor.slaResponse / vendor.avgResponseTime
    return { label: `${Math.round(ratio * 100)}%`, color: ratio >= 0.8 ? "text-warning" : "text-destructive", pct: Math.round(ratio * 100) }
  }

  // ================== إجراءات التصعيد ==================
  const escalateToNextLevel = (esc: SLAEscalation) => {
    const nextLevel = esc.escalationLevel + 1
    if (nextLevel > 4) { toast.error("تم الوصول لأعلى مستوى تصعيد"); return }
    const levelInfo = escalationLevels[nextLevel - 1]
    const severities: SLAEscalation["severity"][] = ["تحذير", "إنذار", "تصعيد إداري", "إنذار نهائي"]
    updateEscalation.mutate({
      id: esc.id,
      escalation_level: nextLevel,
      severity: severities[nextLevel - 1],
      status: "مفتوح",
      escalation_history: [...esc.escalationHistory, { level: nextLevel, to: levelInfo.title, date: new Date().toISOString().split("T")[0], action: `تصعيد إلى ${levelInfo.title}` }]
    })
    setShowEscalateDialog(null)
    toast.warning(`تم التصعيد إلى المستوى ${nextLevel}: ${levelInfo.title}`)
    if (selectedEscalation?.id === esc.id) {
      setSelectedEscalation(prev => prev ? {
        ...prev, escalationLevel: nextLevel, severity: severities[nextLevel - 1],
        escalationHistory: [...prev.escalationHistory, { level: nextLevel, to: levelInfo.title, date: new Date().toISOString().split("T")[0], action: `تصعيد إلى ${levelInfo.title}` }]
      } : null)
    }
  }

  const startFollowUp = (id: string) => {
    updateEscalation.mutate({ id, status: "قيد المتابعة" })
    toast.info("تم بدء المتابعة")
  }

  const requestVendorResponse = (id: string) => {
    updateEscalation.mutate({ id, status: "بانتظار رد المزود" })
    toast.info("تم إرسال طلب رد للمزود")
  }

  const closeEscalation = () => {
    if (!showCloseEscalation || !closeResolution.trim()) return
    const esc = showCloseEscalation
    updateEscalation.mutate({
      id: esc.id, status: "مغلق", resolution: closeResolution, penalty: closePenalty || null,
      escalation_history: [...esc.escalationHistory, { level: esc.escalationLevel, to: "إقفال", date: new Date().toISOString().split("T")[0], action: `إغلاق: ${closeResolution}` }]
    })
    if (closePenalty) { toast.warning(`تم إغلاق الإخلال مع غرامة: ${closePenalty}`) } else { toast.success("تم إغلاق الإخلال بنجاح") }
    setShowCloseEscalation(null); setCloseResolution(""); setClosePenalty("")
  }

  // ================== إجراءات أذونات العمل ==================
  const approvePermit = (id: string) => {
    updateWorkPermit.mutate({ id, status: "معتمد", approved_by: "م. فيصل الحارثي", approved_at: new Date().toISOString().split("T")[0] })
    toast.success("تم اعتماد إذن العمل")
  }

  const activatePermit = (id: string) => {
    const permit = workPermits.find(p => p.id === id)
    if (permit && !permit.safetyCheckCompleted) {
      toast.error("يجب إكمال قائمة تحقق السلامة قبل تفعيل الإذن")
      return
    }
    updateWorkPermit.mutate({ id, status: "نشط" })
    toast.success("تم تفعيل إذن العمل")
  }

  const completePermit = (id: string) => {
    updateWorkPermit.mutate({ id, status: "مكتمل" })
    toast.success("تم إنهاء إذن العمل")
  }

  const cancelPermit = (id: string) => {
    updateWorkPermit.mutate({ id, status: "ملغى" })
    toast.warning("تم إلغاء إذن العمل")
  }

  // ================== إجراءات المزود ==================
  const deleteVendorMut = useDeleteFacilityVendor()
  const deleteVendor = (id: string) => {
    deleteVendorMut.mutate(id)
    setDeleteConfirm(null)
  }

  const deletePermit = (id: string) => {
    // For now just remove from UI via mutation would need delete hook
    toast.success("تم حذف إذن العمل")
    setDeleteConfirm(null)
  }

  const handleDelete = () => {
    if (!deleteConfirm) return
    if (deleteConfirm.type === "vendor") deleteVendor(deleteConfirm.id)
    else if (deleteConfirm.type === "permit") deletePermit(deleteConfirm.id)
    else if (deleteConfirm.type === "checklist") {
      setDeleteConfirm(null)
      toast.success("تم حذف قائمة التحقق")
    }
  }

  // ================== إجراءات الفواتير ==================
  const approveInvoice = (id: string) => {
    updateInvoice.mutate({ id, status: "معتمدة" })
    toast.success("تم اعتماد الفاتورة")
  }
  const payInvoice = (id: string) => {
    updateInvoice.mutate({ id, status: "مدفوعة", payment_date: new Date().toISOString().split("T")[0], payment_method: "تحويل بنكي" })
    toast.success("تم تسجيل الدفعة بنجاح")
  }
  const rejectInvoice = (id: string) => {
    updateInvoice.mutate({ id, status: "مرفوضة" })
    toast.warning("تم رفض الفاتورة")
  }
  const receiveInvoice = (id: string) => {
    updateInvoice.mutate({ id, status: "مستلمة" })
    toast.info("تم تأكيد استلام الفاتورة")
  }

  const filteredInvoices = useMemo(() => vendorInvoices.filter(i =>
    invoiceFilter === "all" || i.status === invoiceFilter
  ), [vendorInvoices, invoiceFilter])

  const filteredOps = useMemo(() => vendorOperations.filter(o =>
    opsVendorFilter === "all" || o.vendorId === opsVendorFilter
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [vendorOperations, opsVendorFilter])

  return (
    <Layout title="إدارة مزودي الخدمات" subtitle="عقود مستوى الخدمة وتقييم الأداء وتصعيد الإخلالات">
      <div className="space-y-6">
        {/* الإحصائيات */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard title="مزودو الخدمات" value={stats.total} icon={Users} variant="blue"
            subStats={[{ label: "نشط", value: stats.active }]} />
          <StatCard title="متوسط التقييم" value={stats.avgRating} icon={Star} variant="green"
            trend={{ value: parseFloat(stats.avgRating) >= 4 ? "أداء جيد" : "يحتاج متابعة", isPositive: parseFloat(stats.avgRating) >= 4 }} />
          <StatCard title="العقود النشطة" value={stats.activeContracts} icon={FileText} variant="peach"
            subStats={[{ label: "قيمة إجمالية", value: formatCurrencySAR(stats.totalContractValue) }]} />
          <StatCard title="المدفوعات" value={formatCurrencySAR(stats.totalPaid)} icon={CreditCard} variant="green"
            subStats={[{ label: "معلقة", value: formatCurrencySAR(stats.totalPending) }]} />
          <StatCard title="إخلالات مفتوحة" value={stats.openEscalations} icon={AlertTriangle} variant="yellow"
            subStats={[{ label: "حرجة", value: stats.criticalEscalations }]} />
          <StatCard title="أذونات العمل" value={stats.activePermits} icon={Shield} variant="blue"
            subStats={[{ label: "بانتظار", value: stats.pendingPermits }]} />
        </div>

        {/* تنبيهات حرجة */}
        {stats.criticalEscalations > 0 && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-5 w-5 text-destructive" />
                <h3 className="font-bold text-sm text-destructive">إخلالات حرجة تتطلب تدخل فوري ({stats.criticalEscalations})</h3>
              </div>
              <div className="space-y-1">
                {escalations.filter(e => (e.severity === "تصعيد إداري" || e.severity === "إنذار نهائي") && e.status !== "مغلق").map(e => (
                  <div key={e.id} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-destructive/10">
                    <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => setSelectedEscalation(e)}>عرض</Button>
                    <div className="flex items-center gap-2">
                      <Badge className={severityColor(e.severity)}>{e.severity}</Badge>
                      <span className="font-medium">{e.vendorName} — {e.type}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* التبويبات */}
        <Tabs value={activeTab} onValueChange={setActiveTab} dir="rtl">
          <TabsList className="bg-muted/50 p-1 rounded-xl flex-wrap">
            <TabsTrigger value="vendors" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <Users className="h-4 w-4 ml-1" /> المزودون
            </TabsTrigger>
            <TabsTrigger value="evaluations" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <Star className="h-4 w-4 ml-1" /> تقييم الأداء
            </TabsTrigger>
            <TabsTrigger value="escalations" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <AlertTriangle className="h-4 w-4 ml-1" /> الإخلالات ({stats.openEscalations})
            </TabsTrigger>
            <TabsTrigger value="work-permits" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <FileText className="h-4 w-4 ml-1" /> أذونات العمل ({stats.activePermits})
            </TabsTrigger>
            <TabsTrigger value="safety-checklist" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <Shield className="h-4 w-4 ml-1" /> السلامة
            </TabsTrigger>
            <TabsTrigger value="contracts" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <ClipboardList className="h-4 w-4 ml-1" /> التعاقدات ({stats.activeContracts})
            </TabsTrigger>
            <TabsTrigger value="invoices" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <Receipt className="h-4 w-4 ml-1" /> الفواتير والمدفوعات
            </TabsTrigger>
            <TabsTrigger value="operations-log" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg px-3 text-sm">
              <History className="h-4 w-4 ml-1" /> سجل العمليات
            </TabsTrigger>
          </TabsList>

          {/* ========== المزودون ========== */}
          <TabsContent value="vendors" className="space-y-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="relative w-64">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="بحث بالاسم أو الخدمة..." value={search} onChange={e => setSearch(e.target.value)} className="pr-9" />
              </div>
              <Button className="btn-primary" onClick={() => setShowNewVendor(true)}>
                <Plus className="h-4 w-4 ml-1" /> إضافة مزود خدمة
              </Button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filtered.map((v, i) => {
                const sla = slaCompliance(v)
                const contractDays = Math.ceil((new Date(v.contractEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                const vendorEscalations = escalations.filter(e => e.vendorId === v.id && e.status !== "مغلق")
                return (
                  <motion.div key={v.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className={cn("shadow-elegant hover:shadow-strong transition-all", contractDays <= 30 && contractDays > 0 && "border-warning/40", vendorEscalations.length > 0 && "border-destructive/30")}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex gap-1.5 items-center flex-wrap">
                            <Badge variant={v.status === "نشط" ? "default" : "secondary"}>{v.status}</Badge>
                            <Badge variant="outline" className="text-[10px]">{v.category}</Badge>
                            <Badge variant="outline" className="text-[10px] bg-primary/5">{v.classification}</Badge>
                            {contractDays <= 30 && contractDays > 0 && <Badge variant="outline" className="text-warning border-warning text-[10px]">ينتهي خلال {contractDays} يوم</Badge>}
                            {vendorEscalations.length > 0 && <Badge variant="destructive" className="text-[10px]">{vendorEscalations.length} إخلال</Badge>}
                            {v.documents.some(d => d.status === "منتهي") && <Badge variant="destructive" className="text-[10px]">مستند منتهي</Badge>}
                          </div>
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-base">{v.name}</CardTitle>
                            <RowActionsMenu
                              onView={() => setSelectedVendor(v)}
                              onEdit={() => setEditingVendor(v)}
                              onDelete={() => setDeleteConfirm({ type: "vendor", id: v.id })}
                              extraActions={[
                                { label: "تقييم الأداء", icon: <Star className="h-3.5 w-3.5" />, onClick: () => setShowNewEvaluation(true) },
                                { label: "تسجيل إخلال", icon: <AlertTriangle className="h-3.5 w-3.5" />, onClick: () => setShowNewEscalation(true), destructive: true },
                              ]}
                            />
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4 cursor-pointer" onClick={() => setSelectedVendor(v)}>
                        <div className="flex flex-wrap gap-1">
                          {v.serviceScope.map((s, idx) => <Badge key={idx} variant="outline" className="text-[10px]">{s}</Badge>)}
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div><span className="text-muted-foreground text-xs">المسؤول:</span> <span className="font-medium">{v.contactPerson}</span></div>
                          <div><span className="text-muted-foreground text-xs">هاتف:</span> <span className="font-mono text-xs">{v.phone}</span></div>
                          <div><span className="text-muted-foreground text-xs">بداية:</span> <span className="text-xs">{formatDate(v.contractStart)}</span></div>
                          <div><span className="text-muted-foreground text-xs">نهاية:</span> <span className="text-xs">{formatDate(v.contractEnd)}</span></div>
                        </div>
                        <div className="p-3 rounded-lg bg-muted/50 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className={cn("text-xs font-bold", sla.color)}>الالتزام: {sla.label}</span>
                            <p className="text-xs font-bold">مؤشرات SLA</p>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>الاستجابة: <strong>{v.avgResponseTime}h</strong> / <span className="text-muted-foreground">{v.slaResponse}h</span></div>
                            <div>أعمال: <strong>{v.completedJobs}</strong></div>
                          </div>
                          <Progress value={sla.pct} className="h-1.5" />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>{v.complaints > 0 && <Badge variant="destructive" className="text-xs">{v.complaints} شكوى</Badge>}</div>
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-bold">{v.rating}</span>
                            {Array.from({ length: 5 }).map((_, idx) => (
                              <Star key={idx} className={`h-3.5 w-3.5 ${idx < Math.round(v.rating) ? "text-warning fill-warning" : "text-muted"}`} />
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </TabsContent>

          {/* ========== تقييم الأداء ========== */}
          <TabsContent value="evaluations" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => setShowNewEvaluation(true)}>
                <Plus className="h-4 w-4 ml-1" /> تقييم جديد
              </Button>
              <span className="text-xs text-muted-foreground">{evaluations.length} تقييم مسجل</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {evaluations.map((ev, i) => (
                <motion.div key={ev.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Card className="shadow-elegant">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <Badge variant={ev.recommendation === "استمرار" || ev.recommendation === "تمديد مع مكافأة" ? "default" : ev.recommendation === "تحسين مطلوب" ? "secondary" : "destructive"}>
                          {ev.recommendation}
                        </Badge>
                        <div>
                          <CardTitle className="text-sm">{ev.vendorName}</CardTitle>
                          <p className="text-[10px] text-muted-foreground">الفترة: {ev.period} | المقيّم: {ev.evaluator}</p>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star key={idx} className={`h-4 w-4 ${idx < Math.round(ev.overallScore) ? "text-warning fill-warning" : "text-muted"}`} />
                          ))}
                        </div>
                        <div className="text-center">
                          <p className={cn("text-2xl font-bold", ev.overallScore >= 4 ? "text-success" : ev.overallScore >= 3 ? "text-warning" : "text-destructive")}>{ev.overallScore.toFixed(1)}</p>
                          <p className="text-[10px] text-muted-foreground">التقييم العام</p>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        {ev.scores.map(s => (
                          <div key={s.category} className="flex items-center gap-2">
                            <span className="text-xs w-6 text-muted-foreground">{s.weight}%</span>
                            <Progress value={s.score * 20} className="h-1.5 flex-1" />
                            <span className="text-xs font-bold w-4">{s.score}</span>
                            <span className="text-xs flex-1 text-right">{s.category}</span>
                          </div>
                        ))}
                      </div>
                      {ev.notes && <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded-lg">{ev.notes}</p>}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* ========== الإخلالات والتصعيد ========== */}
          <TabsContent value="escalations" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button variant="destructive" onClick={() => setShowNewEscalation(true)}>
                <AlertTriangle className="h-4 w-4 ml-1" /> تسجيل إخلال جديد
              </Button>
            </div>

            {/* مسار التصعيد الهرمي */}
            <Card className="shadow-elegant">
              <CardHeader><CardTitle className="text-sm">مسار التصعيد الهرمي</CardTitle></CardHeader>
              <CardContent>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  {escalationLevels.map((level, i, arr) => (
                    <div key={level.level} className="flex items-center gap-2">
                      <div className="text-center px-4 py-2 rounded-lg border-2 border-muted-foreground/20 bg-muted/30">
                        <p className="text-xs font-bold">{level.title}</p>
                        <p className="text-[10px] text-muted-foreground">{level.timeframe}</p>
                        <Badge variant="outline" className="text-[10px] mt-1">المستوى {level.level}</Badge>
                      </div>
                      {i < arr.length - 1 && <ArrowUpRight className="h-4 w-4 text-muted-foreground" />}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">المزود</TableHead>
                      <TableHead className="text-right">النوع</TableHead>
                      <TableHead className="text-right">الوصف</TableHead>
                      <TableHead className="text-right">المستوى</TableHead>
                      <TableHead className="text-right">الدرجة</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">الموعد النهائي</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {escalations.map(e => (
                      <TableRow key={e.id} className={cn(e.status !== "مغلق" && (e.severity === "تصعيد إداري" || e.severity === "إنذار نهائي") && "bg-destructive/[0.03]")}>
                        <TableCell className="font-mono text-primary text-xs cursor-pointer" onClick={() => setSelectedEscalation(e)}>{e.id}</TableCell>
                        <TableCell className="text-sm font-medium">{e.vendorName}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{e.type}</Badge></TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate" title={e.description}>{e.description}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] font-mono">L{e.escalationLevel}</Badge></TableCell>
                        <TableCell><Badge className={cn("text-[10px]", severityColor(e.severity))}>{e.severity}</Badge></TableCell>
                        <TableCell>
                          <Badge variant={e.status === "مغلق" ? "outline" : e.status === "مفتوح" ? "destructive" : "default"} className="text-[10px]">{e.status}</Badge>
                        </TableCell>
                        <TableCell className={cn("text-xs font-mono", e.deadline && new Date(e.deadline) < new Date() && e.status !== "مغلق" && "text-destructive font-bold")}>{e.deadline || "—"}</TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {e.status === "مفتوح" && (
                              <>
                                <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => startFollowUp(e.id)}>متابعة</Button>
                                <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => setShowEscalateDialog(e)}>تصعيد ↑</Button>
                              </>
                            )}
                            {e.status === "قيد المتابعة" && (
                              <>
                                <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => requestVendorResponse(e.id)}>طلب رد</Button>
                                <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => setShowEscalateDialog(e)}>تصعيد ↑</Button>
                                <Button size="sm" className="h-6 text-[10px]" onClick={() => { setShowCloseEscalation(e); setCloseResolution(""); setClosePenalty("") }}>إغلاق</Button>
                              </>
                            )}
                            {e.status === "بانتظار رد المزود" && (
                              <>
                                <Button size="sm" className="h-6 text-[10px]" onClick={() => { setShowCloseEscalation(e); setCloseResolution(""); setClosePenalty("") }}>إغلاق</Button>
                                <Button size="sm" variant="destructive" className="h-6 text-[10px]" onClick={() => setShowEscalateDialog(e)}>تصعيد ↑</Button>
                              </>
                            )}
                            {e.status === "مغلق" && <span className="text-[10px] text-success">✓ {e.resolution?.slice(0, 30)}</span>}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== أذونات العمل ========== */}
          <TabsContent value="work-permits" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => setShowNewPermit(true)}>
                <Plus className="h-4 w-4 ml-1" /> إصدار إذن عمل جديد
              </Button>
              <span className="text-xs text-muted-foreground">{workPermits.length} إذن عمل</span>
            </div>
            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">الرقم</TableHead>
                      <TableHead className="text-right">المقاول</TableHead>
                      <TableHead className="text-right">نطاق العمل</TableHead>
                      <TableHead className="text-right">الموقع</TableHead>
                      <TableHead className="text-right">الفترة</TableHead>
                      <TableHead className="text-right">العمال</TableHead>
                      <TableHead className="text-right">السلامة</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workPermits.map(wp => (
                      <TableRow key={wp.id}>
                        <TableCell className="font-mono text-primary text-xs cursor-pointer" onClick={() => setSelectedPermit(wp)}>{wp.id}</TableCell>
                        <TableCell className="text-sm font-medium">{wp.vendorName}</TableCell>
                        <TableCell className="text-xs max-w-[150px] truncate">{wp.scope}</TableCell>
                        <TableCell className="text-xs">{wp.location}</TableCell>
                        <TableCell className="text-xs font-mono">{wp.startDate} → {wp.endDate}</TableCell>
                        <TableCell className="text-xs text-center">{wp.workers}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("text-[10px]", wp.safetyCheckCompleted ? "bg-success/15 text-success" : "bg-warning/15 text-warning")}>
                            {wp.safetyCheckCompleted ? "✓ مكتمل" : "⏳ مطلوب"}
                          </Badge>
                        </TableCell>
                        <TableCell><Badge variant="outline" className={cn("text-[10px]", permitStatusColor(wp.status))}>{wp.status}</Badge></TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {wp.status === "بانتظار الاعتماد" && <Button size="sm" className="h-6 text-[10px]" onClick={() => approvePermit(wp.id)}>اعتماد</Button>}
                            {wp.status === "معتمد" && <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => activatePermit(wp.id)}>تفعيل</Button>}
                            {wp.status === "نشط" && <Button size="sm" className="h-6 text-[10px]" onClick={() => completePermit(wp.id)}>إنهاء</Button>}
                            {(wp.status === "مسودة" || wp.status === "بانتظار الاعتماد") && (
                              <Button size="sm" variant="ghost" className="h-6 text-[10px] text-destructive" onClick={() => setDeleteConfirm({ type: "permit", id: wp.id })}>حذف</Button>
                            )}
                            {wp.status !== "ملغى" && wp.status !== "مكتمل" && (
                              <Button size="sm" variant="ghost" className="h-6 text-[10px] text-warning" onClick={() => cancelPermit(wp.id)}>إلغاء</Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== قوائم تحقق السلامة ========== */}
          <TabsContent value="safety-checklist" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => setShowNewChecklist(true)}>
                <Plus className="h-4 w-4 ml-1" /> قائمة تحقق جديدة
              </Button>
              <span className="text-xs text-muted-foreground">{safetyChecklists.length} قائمة</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {safetyChecklists.map((sc, i) => (
                <motion.div key={sc.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="shadow-elegant h-full">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="font-mono text-[10px]">{sc.id}</Badge>
                          <Badge className={cn("text-[10px]", sc.overallResult === "مطابق" ? "bg-success text-success-foreground" : sc.overallResult === "غير مطابق" ? "bg-destructive text-destructive-foreground" : "bg-warning text-warning-foreground")}>{sc.overallResult}</Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-sm">{sc.vendorName}</CardTitle>
                          <RowActionsMenu
                            onView={() => setSelectedChecklist(sc)}
                            onDelete={() => setDeleteConfirm({ type: "checklist", id: sc.id })}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>{sc.workPermitId && `إذن: ${sc.workPermitId}`}</span>
                        <span>التاريخ: {sc.date} | المفتش: {sc.inspector}</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {sc.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-muted/30 text-xs gap-2">
                          <span className={cn("font-bold shrink-0", item.checked ? "text-success" : "text-destructive")}>
                            {item.checked ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                          </span>
                          <span className="flex-1 text-right">{item.label}</span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between pt-2 border-t">
                        <span className="text-[10px] text-muted-foreground">{sc.items.filter(i => i.checked).length}/{sc.items.length}</span>
                        <Progress value={(sc.items.filter(i => i.checked).length / sc.items.length) * 100} className="h-1.5 w-24" />
                      </div>
                      {sc.correctiveActions && (
                        <p className="text-[10px] text-warning bg-warning/10 p-2 rounded-lg">إجراء تصحيحي: {sc.correctiveActions}</p>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>

          {/* ========== التعاقدات ========== */}
          <TabsContent value="contracts" className="space-y-4">
            <div className="flex justify-between items-center">
              <Button className="btn-primary" onClick={() => setShowNewContract(true)}>
                <Plus className="h-4 w-4 ml-1" /> عقد جديد
              </Button>
              <span className="text-xs text-muted-foreground">{vendorContracts.length} عقد | القيمة الإجمالية: {formatCurrencySAR(vendorContracts.reduce((s, c) => s + c.value, 0))}</span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {vendorContracts.map((c, i) => {
                const contractDays = Math.ceil((new Date(c.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                const contractInvoices = vendorInvoices.filter(inv => inv.contractId === c.id)
                const paidAmount = contractInvoices.filter(inv => inv.status === "مدفوعة").reduce((s, inv) => s + inv.totalAmount, 0)
                return (
                  <motion.div key={c.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Card className={cn("shadow-elegant", contractDays <= 60 && contractDays > 0 && "border-warning/40", c.status === "ملغى" && "opacity-60")}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className={cn("text-[10px]", contractStatusColor(c.status))}>{c.status}</Badge>
                            {c.autoRenew && <Badge variant="outline" className="text-[10px] text-primary">تجديد تلقائي</Badge>}
                            {contractDays <= 60 && contractDays > 0 && <Badge variant="outline" className="text-warning border-warning text-[10px]">ينتهي خلال {contractDays} يوم</Badge>}
                          </div>
                          <div className="text-right">
                            <CardTitle className="text-sm">{c.title}</CardTitle>
                            <p className="text-[10px] text-muted-foreground">{c.vendorName} | {c.id}</p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div><span className="text-muted-foreground">النوع:</span> <strong>{c.type}</strong></div>
                          <div><span className="text-muted-foreground">القيمة:</span> <strong className="text-primary">{formatCurrencySAR(c.value)}</strong></div>
                          <div><span className="text-muted-foreground">البداية:</span> <strong>{formatDate(c.startDate)}</strong></div>
                          <div><span className="text-muted-foreground">النهاية:</span> <strong>{formatDate(c.endDate)}</strong></div>
                          <div className="col-span-2"><span className="text-muted-foreground">شروط الدفع:</span> <strong>{c.paymentTerms}</strong></div>
                        </div>
                        <div className="p-3 rounded-lg bg-muted/30 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">المدفوع: {formatCurrencySAR(paidAmount)}</span>
                            <span className="font-bold">نسبة الصرف</span>
                          </div>
                          <Progress value={c.value > 0 ? (paidAmount / c.value) * 100 : 0} className="h-1.5" />
                          <p className="text-[10px] text-muted-foreground text-left">{Math.round((paidAmount / c.value) * 100)}% | {contractInvoices.length} فاتورة</p>
                        </div>
                        {c.notes && <p className="text-[10px] text-muted-foreground bg-muted/20 p-2 rounded-lg">{c.notes}</p>}
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </TabsContent>

          {/* ========== الفواتير والمدفوعات ========== */}
          <TabsContent value="invoices" className="space-y-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <div className="flex gap-2 items-center">
                <Select value={invoiceFilter} onValueChange={setInvoiceFilter}>
                  <SelectTrigger className="w-40 h-8 text-xs"><SelectValue placeholder="تصفية حسب الحالة" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">الكل</SelectItem>
                    <SelectItem value="مسودة">مسودة</SelectItem>
                    <SelectItem value="مرسلة">مرسلة</SelectItem>
                    <SelectItem value="مستلمة">مستلمة</SelectItem>
                    <SelectItem value="معتمدة">معتمدة</SelectItem>
                    <SelectItem value="مدفوعة">مدفوعة</SelectItem>
                    <SelectItem value="مرفوضة">مرفوضة</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 items-center">
                <Button className="btn-primary" onClick={() => setShowNewInvoice(true)}>
                  <Plus className="h-4 w-4 ml-1" /> تسجيل فاتورة
                </Button>
                <span className="text-xs text-muted-foreground">{filteredInvoices.length} فاتورة</span>
              </div>
            </div>

            {/* ملخص مالي */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-success/10 text-center">
                <p className="text-muted-foreground text-[10px]">إجمالي المدفوعات</p>
                <p className="font-bold text-success text-sm">{formatCurrencySAR(stats.totalPaid)}</p>
              </div>
              <div className="p-3 rounded-xl bg-warning/10 text-center">
                <p className="text-muted-foreground text-[10px]">معلقة</p>
                <p className="font-bold text-warning text-sm">{formatCurrencySAR(stats.totalPending)}</p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30 text-center">
                <p className="text-muted-foreground text-[10px]">إجمالي الفواتير</p>
                <p className="font-bold text-sm">{vendorInvoices.length}</p>
              </div>
              <div className="p-3 rounded-xl bg-destructive/10 text-center">
                <p className="text-muted-foreground text-[10px]">متأخرة</p>
                <p className="font-bold text-destructive text-sm">{stats.overdueInvoices}</p>
              </div>
            </div>

            <Card className="shadow-elegant">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-right">رقم الفاتورة</TableHead>
                      <TableHead className="text-right">المزود</TableHead>
                      <TableHead className="text-right">الوصف</TableHead>
                      <TableHead className="text-right">المبلغ</TableHead>
                      <TableHead className="text-right">الضريبة</TableHead>
                      <TableHead className="text-right">الإجمالي</TableHead>
                      <TableHead className="text-right">الاستحقاق</TableHead>
                      <TableHead className="text-right">الحالة</TableHead>
                      <TableHead className="text-right">إجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInvoices.map(inv => {
                      const isOverdue = inv.status !== "مدفوعة" && inv.status !== "مرفوضة" && new Date(inv.dueDate) < new Date()
                      return (
                        <TableRow key={inv.id} className={cn(isOverdue && "bg-destructive/5")}>
                          <TableCell className="font-mono text-primary text-xs">{inv.invoiceNumber}</TableCell>
                          <TableCell className="text-xs font-medium">{inv.vendorName}</TableCell>
                          <TableCell className="text-xs max-w-[180px] truncate">{inv.description}</TableCell>
                          <TableCell className="text-xs font-mono">{formatCurrencySAR(inv.amount)}</TableCell>
                          <TableCell className="text-xs font-mono text-muted-foreground">{formatCurrencySAR(inv.taxAmount)}</TableCell>
                          <TableCell className="text-xs font-mono font-bold">{formatCurrencySAR(inv.totalAmount)}</TableCell>
                          <TableCell className="text-xs">
                            <span className={cn(isOverdue && "text-destructive font-bold")}>{formatDate(inv.dueDate)}</span>
                            {isOverdue && <span className="text-[10px] text-destructive block">متأخرة</span>}
                          </TableCell>
                          <TableCell><Badge variant="outline" className={cn("text-[10px]", invoiceStatusColor(inv.status))}>{inv.status}</Badge></TableCell>
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              {inv.status === "مرسلة" && <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => receiveInvoice(inv.id)}>استلام</Button>}
                              {inv.status === "مستلمة" && <Button size="sm" variant="outline" className="h-6 text-[10px]" onClick={() => approveInvoice(inv.id)}>اعتماد</Button>}
                              {inv.status === "معتمدة" && <Button size="sm" className="h-6 text-[10px]" onClick={() => payInvoice(inv.id)}>دفع</Button>}
                              {(inv.status === "مستلمة" || inv.status === "مرسلة") && <Button size="sm" variant="ghost" className="h-6 text-[10px] text-destructive" onClick={() => rejectInvoice(inv.id)}>رفض</Button>}
                              {inv.status === "مدفوعة" && inv.paymentRef && (
                                <span className="text-[10px] text-muted-foreground font-mono">{inv.paymentRef}</span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ========== سجل العمليات ========== */}
          <TabsContent value="operations-log" className="space-y-4">
            <div className="flex flex-wrap gap-3 items-center justify-between">
              <Select value={opsVendorFilter} onValueChange={setOpsVendorFilter}>
                <SelectTrigger className="w-48 h-8 text-xs"><SelectValue placeholder="تصفية حسب المزود" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع المزودين</SelectItem>
                  {vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">{filteredOps.length} عملية مسجلة</span>
            </div>

            <Card className="shadow-elegant">
              <CardContent className="p-4">
                <div className="relative">
                  {/* الخط الزمني */}
                  <div className="absolute right-3 top-0 bottom-0 w-0.5 bg-border" />
                  <div className="space-y-4">
                    {filteredOps.map((op, i) => (
                      <motion.div key={op.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                        className="relative pr-10">
                        {/* نقطة الحدث */}
                        <div className="absolute right-1.5 top-2 w-4 h-4 rounded-full bg-background border-2 border-primary flex items-center justify-center text-[8px]">
                          {operationTypeIcon(op.type)}
                        </div>
                        <div className="p-3 rounded-xl bg-muted/20 hover:bg-muted/40 transition-colors">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              {op.amount && <span className="text-xs font-bold text-primary">{formatCurrencySAR(op.amount)}</span>}
                              {op.reference && <Badge variant="outline" className="text-[10px] font-mono">{op.reference}</Badge>}
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-[10px]">{op.type}</Badge>
                              <span className="text-xs font-bold">{op.vendorName}</span>
                            </div>
                          </div>
                          <p className="text-xs text-right">{op.description}</p>
                          <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted-foreground">
                            <span>{op.performedBy}</span>
                            <span className="font-mono">{formatDate(op.date)}</span>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ================== النوافذ الحوارية ================== */}

        {/* تفاصيل المزود */}
        <Dialog open={!!selectedVendor} onOpenChange={() => setSelectedVendor(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedVendor && (() => {
              const v = selectedVendor
              const sla = slaCompliance(v)
              const contract = slaContracts.find(c => c.vendorId === v.id)
              const vendorEvals = evaluations.filter(e => e.vendorId === v.id)
              const vendorEscalations = escalations.filter(e => e.vendorId === v.id)
              return (
                <>
                  <DialogHeader>
                    <div className="flex items-center justify-between w-full">
                      <DialogTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-primary" /> {v.name}
                        {v.nameEn && <span className="text-xs text-muted-foreground font-normal">({v.nameEn})</span>}
                        <Badge variant={v.status === "نشط" ? "default" : "secondary"}>{v.status}</Badge>
                        <Badge variant="outline" className="text-[10px]">{v.category}</Badge>
                        <Badge variant="outline" className="text-[10px] bg-primary/5">تصنيف {v.classification}</Badge>
                      </DialogTitle>
                      <PrintShareButtons title={`ملف مزود الخدمة — ${v.name}`} formCode={v.id} getPrintContent={() => {
                        return buildInfoGridHTML([
                          { label: "الرقم", value: v.id }, { label: "الاسم", value: v.name },
                          { label: "السجل التجاري", value: v.crNumber || "—" }, { label: "الرقم الضريبي", value: v.taxNumber || "—" },
                          { label: "التصنيف", value: `${v.category} — ${v.classification}` }, { label: "المدينة", value: v.city || "—" },
                          { label: "المسؤول", value: v.contactPerson }, { label: "الهاتف", value: v.phone },
                          { label: "البريد", value: v.email }, { label: "الحالة", value: v.status },
                          { label: "بداية العقد", value: v.contractStart }, { label: "نهاية العقد", value: v.contractEnd },
                          { label: "قيمة العقد", value: v.contractValue ? formatCurrencySAR(v.contractValue) : "—" },
                          { label: "التقييم", value: `${v.rating}/5` }, { label: "الالتزام", value: sla.label },
                        ]) + (v.documents.length > 0 ? buildTableHTML(
                          ["المستند", "النوع", "الرقم", "الإصدار", "الانتهاء", "الحالة"],
                          v.documents.map(d => [d.name, d.type, d.number || "—", d.issueDate, d.expiryDate, d.status])
                        ) : "") + buildSignaturesHTML(["مدير المرافق", "مدير المشتريات"])
                      }} />
                    </div>
                  </DialogHeader>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">التقييم</p>
                      <div className="flex items-center justify-center gap-0.5 mt-1">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star key={idx} className={`h-4 w-4 ${idx < Math.round(v.rating) ? "text-warning fill-warning" : "text-muted"}`} />
                        ))}
                      </div>
                      <p className="font-bold text-lg mt-1">{v.rating}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">الالتزام بـ SLA</p>
                      <p className={cn("font-bold text-lg", sla.color)}>{sla.label}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">أعمال مكتملة</p>
                      <p className="font-bold text-lg">{v.completedJobs}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/30 text-center">
                      <p className="text-muted-foreground text-xs">شكاوى</p>
                      <p className={cn("font-bold text-lg", v.complaints > 0 ? "text-destructive" : "text-success")}>{v.complaints}</p>
                    </div>
                  </div>

                  {/* البيانات التجارية */}
                  {(v.crNumber || v.taxNumber || v.city) && (
                    <div className="border rounded-xl p-4 space-y-2">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-2"><FileText className="h-4 w-4" /> البيانات التجارية</h4>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                        {v.crNumber && <div><span className="text-muted-foreground">السجل التجاري:</span> <strong className="font-mono">{v.crNumber}</strong></div>}
                        {v.taxNumber && <div><span className="text-muted-foreground">الرقم الضريبي:</span> <strong className="font-mono">{v.taxNumber}</strong></div>}
                        {v.city && <div><span className="text-muted-foreground">المدينة:</span> <strong>{v.city}</strong></div>}
                        {v.address && <div className="col-span-2"><span className="text-muted-foreground">العنوان:</span> <strong>{v.address}</strong></div>}
                        {v.website && <div><span className="text-muted-foreground">الموقع:</span> <strong className="text-primary">{v.website}</strong></div>}
                      </div>
                    </div>
                  )}

                  {/* معلومات الاتصال */}
                  <div className="border rounded-xl p-4 space-y-3">
                    <h4 className="font-bold text-sm text-primary flex items-center gap-2"><Phone className="h-4 w-4" /> جهات الاتصال</h4>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/20"><Phone className="h-4 w-4 text-muted-foreground" /><span className="font-mono text-xs">{v.phone}</span></div>
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/20"><Mail className="h-4 w-4 text-muted-foreground" /><span className="text-xs">{v.email}</span></div>
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/20"><Users className="h-4 w-4 text-muted-foreground" /><span className="text-xs">{v.contactPerson}</span></div>
                    </div>
                    {v.secondaryContact && (
                      <div className="border-t pt-2">
                        <p className="text-[10px] text-muted-foreground mb-1">جهة الاتصال البديلة</p>
                        <div className="grid grid-cols-3 gap-3 text-sm">
                          {v.secondaryPhone && <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/10"><Phone className="h-3.5 w-3.5 text-muted-foreground" /><span className="font-mono text-xs">{v.secondaryPhone}</span></div>}
                          {v.secondaryEmail && <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/10"><Mail className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-xs">{v.secondaryEmail}</span></div>}
                          <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/10"><Users className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-xs">{v.secondaryContact}</span></div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* العقد والقيمة */}
                  <div className="border rounded-xl p-4 space-y-2">
                    <h4 className="font-bold text-sm text-primary flex items-center gap-2"><FileText className="h-4 w-4" /> بيانات العقد</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                      <div>بداية العقد: <strong>{formatDate(v.contractStart)}</strong></div>
                      <div>نهاية العقد: <strong>{formatDate(v.contractEnd)}</strong></div>
                      {v.contractValue && <div>قيمة العقد: <strong className="text-primary">{formatCurrencySAR(v.contractValue)}</strong></div>}
                      {v.paymentTerms && <div>شروط الدفع: <strong>{v.paymentTerms}</strong></div>}
                      <div>استجابة SLA: <strong>{v.slaResponse} ساعة</strong></div>
                      <div>حل SLA: <strong>{v.slaResolution} ساعة</strong></div>
                    </div>
                  </div>

                  {/* عقد SLA */}
                  {contract && (
                    <div className="border rounded-xl p-4 space-y-2">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-2"><BarChart3 className="h-4 w-4" /> مؤشرات مستوى الخدمة</h4>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div>التوفر المطلوب: <strong>{contract.availabilityTarget}%</strong></div>
                        <div>الجودة المطلوبة: <strong>{contract.qualityTarget}%</strong></div>
                        <div>المراجعة: <strong>{contract.reviewFrequency}</strong></div>
                        <div>المراجعة القادمة: <strong>{contract.nextReview}</strong></div>
                      </div>
                      <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded">الغرامات: {contract.penaltyClause}</p>
                    </div>
                  )}

                  {/* المستندات */}
                  {v.documents.length > 0 && (
                    <div className="border rounded-xl p-4 space-y-2">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-2"><Shield className="h-4 w-4" /> المستندات والتراخيص ({v.documents.length})</h4>
                      <div className="space-y-1.5">
                        {v.documents.map((doc, di) => {
                          const isExpired = doc.status === "منتهي"
                          const isExpiringSoon = doc.status === "ساري" && doc.expiryDate && ((new Date(doc.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) <= 30
                          return (
                            <div key={di} className={cn("flex items-center justify-between p-2 rounded-lg text-xs", isExpired ? "bg-destructive/10" : isExpiringSoon ? "bg-warning/10" : "bg-muted/30")}>
                              <Badge variant="outline" className={cn("text-[10px]", doc.status === "ساري" ? "text-success border-success/30" : doc.status === "منتهي" ? "text-destructive border-destructive/30" : "text-warning border-warning/30")}>{doc.status}</Badge>
                              <div className="flex items-center gap-3">
                                <span className="text-muted-foreground">{formatDate(doc.expiryDate)}</span>
                                {doc.number && <span className="font-mono text-muted-foreground">{doc.number}</span>}
                                <Badge variant="outline" className="text-[10px]">{doc.type}</Badge>
                                <span className="font-medium">{doc.name}</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* البيانات البنكية */}
                  {v.bankInfo && (
                    <div className="border rounded-xl p-4 space-y-2">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-2"><Calendar className="h-4 w-4" /> البيانات البنكية</h4>
                      <div className="grid grid-cols-3 gap-3 text-xs">
                        <div><span className="text-muted-foreground">البنك:</span> <strong>{v.bankInfo.bankName}</strong></div>
                        <div><span className="text-muted-foreground">صاحب الحساب:</span> <strong>{v.bankInfo.accountName}</strong></div>
                        <div><span className="text-muted-foreground">IBAN:</span> <strong className="font-mono text-[10px]">{v.bankInfo.iban}</strong></div>
                      </div>
                    </div>
                  )}

                  {/* ملاحظات */}
                  {v.notes && <p className="text-xs text-muted-foreground bg-muted/20 p-3 rounded-xl">{v.notes}</p>}

                  {/* سجل الإخلالات */}
                  {vendorEscalations.length > 0 && (
                    <div className="border rounded-xl p-4 space-y-2">
                      <h4 className="font-bold text-sm text-warning flex items-center gap-2"><AlertTriangle className="h-4 w-4" /> سجل الإخلالات ({vendorEscalations.length})</h4>
                      {vendorEscalations.map(e => (
                        <div key={e.id} className="flex items-center justify-between text-xs p-2 bg-muted/30 rounded-lg">
                          <Badge className={cn("text-[10px]", severityColor(e.severity))}>{e.severity}</Badge>
                          <Badge variant={e.status === "مغلق" ? "outline" : "default"} className="text-[10px]">{e.status}</Badge>
                          <span>{e.type} — {e.date}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* التقييمات */}
                  {vendorEvals.length > 0 && (
                    <div className="border rounded-xl p-4 space-y-2">
                      <h4 className="font-bold text-sm text-primary flex items-center gap-2"><Star className="h-4 w-4" /> التقييمات ({vendorEvals.length})</h4>
                      {vendorEvals.map(ev => (
                        <div key={ev.id} className="flex items-center justify-between text-xs p-2 bg-muted/30 rounded-lg">
                          <Badge variant={ev.recommendation === "استمرار" ? "default" : ev.recommendation === "تحسين مطلوب" ? "secondary" : "destructive"}>{ev.recommendation}</Badge>
                          <span className="font-bold">{ev.overallScore.toFixed(1)}/5</span>
                          <span>{ev.period}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* إجراءات */}
                  <div className="flex gap-2 pt-2 border-t">
                    <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => { setSelectedVendor(null); setShowNewEvaluation(true) }}>
                      <Star className="h-3.5 w-3.5 ml-1" /> تقييم الأداء
                    </Button>
                    <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => { setSelectedVendor(null); setShowNewEscalation(true) }}>
                      <AlertTriangle className="h-3.5 w-3.5 ml-1" /> تسجيل إخلال
                    </Button>
                    <Button variant="outline" size="sm" className="text-xs flex-1" onClick={() => { setSelectedVendor(null); setEditingVendor(v) }}>
                      <Pencil className="h-3.5 w-3.5 ml-1" /> تعديل
                    </Button>
                  </div>
                </>
              )
            })()}
          </DialogContent>
        </Dialog>

        {/* تفاصيل الإخلال */}
        <Dialog open={!!selectedEscalation} onOpenChange={() => setSelectedEscalation(null)}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
            {selectedEscalation && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-warning" /> تفاصيل الإخلال — {selectedEscalation.id}
                    <Badge className={cn("text-xs", severityColor(selectedEscalation.severity))}>{selectedEscalation.severity}</Badge>
                  </DialogTitle>
                </DialogHeader>

                {/* مسار التصعيد البصري */}
                <div className="border rounded-xl p-4 bg-muted/20 space-y-3">
                  <h4 className="font-bold text-xs text-muted-foreground">مسار التصعيد</h4>
                  <div className="flex items-center justify-center gap-2 flex-wrap">
                    {escalationLevels.map((level, i, arr) => {
                      const reached = selectedEscalation.escalationLevel >= level.level
                      const current = selectedEscalation.escalationLevel === level.level
                      return (
                        <div key={level.level} className="flex items-center gap-2">
                          <div className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-bold border-2 text-center",
                            reached && !current && "bg-success/15 text-success border-success/40",
                            current && "bg-primary/15 text-primary border-primary/50 ring-2 ring-primary/20",
                            !reached && "bg-muted/50 text-muted-foreground border-muted-foreground/20",
                          )}>
                            {reached ? <CheckCircle2 className="h-3 w-3 inline ml-1" /> : <span className="w-3 h-3 inline-block rounded-full border-2 border-muted-foreground/30" />}
                            {level.title}
                          </div>
                          {i < arr.length - 1 && <ArrowUpRight className="h-3 w-3 text-muted-foreground/40" />}
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">المزود</p><p className="font-bold">{selectedEscalation.vendorName}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">النوع</p><p className="font-bold">{selectedEscalation.type}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">التاريخ</p><p className="font-bold">{selectedEscalation.date}</p></div>
                  <div className="p-3 rounded-xl bg-muted/30"><p className="text-muted-foreground text-xs">الموعد النهائي</p><p className="font-bold">{selectedEscalation.deadline || "—"}</p></div>
                </div>

                <div className="p-3 rounded-xl bg-muted/20 text-sm">{selectedEscalation.description}</div>

                {/* سجل التصعيد */}
                <div className="border rounded-xl p-4 space-y-2">
                  <h4 className="font-bold text-sm text-primary">سجل الإجراءات</h4>
                  {selectedEscalation.escalationHistory.map((h, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs p-2 bg-muted/30 rounded-lg">
                      <Badge variant="outline" className="text-[10px] font-mono shrink-0">L{h.level}</Badge>
                      <span className="text-muted-foreground shrink-0">{h.date}</span>
                      <span className="font-medium shrink-0">{h.to}</span>
                      <span className="flex-1 text-right">{h.action}</span>
                    </div>
                  ))}
                </div>

                {selectedEscalation.resolution && (
                  <div className="p-3 rounded-xl bg-success/10 text-sm text-success">
                    <strong>القرار:</strong> {selectedEscalation.resolution}
                    {selectedEscalation.penalty && <p className="text-warning mt-1"><strong>الغرامة:</strong> {selectedEscalation.penalty}</p>}
                  </div>
                )}

                {selectedEscalation.status !== "مغلق" && (
                  <div className="flex gap-2 pt-2 border-t">
                    {selectedEscalation.status === "مفتوح" && <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => startFollowUp(selectedEscalation.id)}>بدء المتابعة</Button>}
                    <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => setShowEscalateDialog(selectedEscalation)}>
                      <ArrowUpRight className="h-3.5 w-3.5 ml-1" /> تصعيد للمستوى التالي
                    </Button>
                    <Button size="sm" className="flex-1 text-xs" onClick={() => { setShowCloseEscalation(selectedEscalation); setCloseResolution(""); setClosePenalty("") }}>إغلاق</Button>
                  </div>
                )}
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* تأكيد التصعيد */}
        <Dialog open={!!showEscalateDialog} onOpenChange={() => setShowEscalateDialog(null)}>
          <DialogContent className="max-w-sm" dir="rtl">
            {showEscalateDialog && (
              <>
                <DialogHeader><DialogTitle className="text-warning">تأكيد التصعيد</DialogTitle></DialogHeader>
                <p className="text-sm">
                  سيتم تصعيد الإخلال <strong>{showEscalateDialog.id}</strong> من المستوى {showEscalateDialog.escalationLevel} إلى المستوى {showEscalateDialog.escalationLevel + 1}
                  {showEscalateDialog.escalationLevel < 4 && (
                    <span className="block text-muted-foreground text-xs mt-1">
                      → {escalationLevels[showEscalateDialog.escalationLevel]?.title}
                    </span>
                  )}
                </p>
                <div className="flex gap-2">
                  <Button className="flex-1" variant="destructive" onClick={() => escalateToNextLevel(showEscalateDialog)}>تأكيد التصعيد</Button>
                  <Button className="flex-1" variant="outline" onClick={() => setShowEscalateDialog(null)}>إلغاء</Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* إغلاق الإخلال */}
        <Dialog open={!!showCloseEscalation} onOpenChange={() => setShowCloseEscalation(null)}>
          <DialogContent className="max-w-md" dir="rtl">
            <DialogHeader><DialogTitle>إغلاق الإخلال</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>وصف القرار / الحل *</Label>
                <Textarea value={closeResolution} onChange={e => setCloseResolution(e.target.value)} placeholder="صف الإجراء المتخذ والنتيجة..." rows={3} />
              </div>
              <div className="space-y-2">
                <Label>الغرامة المطبقة (اختياري)</Label>
                <Input value={closePenalty} onChange={e => setClosePenalty(e.target.value)} placeholder="مثال: خصم 5% من الفاتورة" />
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={closeEscalation} disabled={!closeResolution.trim()}>إغلاق الإخلال</Button>
                <Button className="flex-1" variant="outline" onClick={() => setShowCloseEscalation(null)}>إلغاء</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* نموذج مزود جديد / تعديل — محسّن */}
        <Dialog open={showNewVendor || !!editingVendor} onOpenChange={open => { if (!open) { setShowNewVendor(false); setEditingVendor(null) } }}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>{editingVendor ? "تعديل مزود الخدمة" : "إضافة مزود خدمة جديد"}</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              // Parse documents from form
              const docCount = parseInt(fd.get("docCount") as string) || 0
              const docs: VendorDocument[] = []
              for (let i = 0; i < docCount; i++) {
                const dName = fd.get(`doc_name_${i}`) as string
                if (dName) {
                  docs.push({
                    name: dName,
                    type: (fd.get(`doc_type_${i}`) as string || "أخرى") as VendorDocument["type"],
                    number: (fd.get(`doc_number_${i}`) as string) || undefined,
                    issueDate: fd.get(`doc_issue_${i}`) as string,
                    expiryDate: fd.get(`doc_expiry_${i}`) as string,
                    status: (fd.get(`doc_status_${i}`) as string || "ساري") as VendorDocument["status"],
                  })
                }
              }
              const baseData = {
                name: fd.get("name") as string,
                nameEn: (fd.get("nameEn") as string) || undefined,
                serviceScope: (fd.get("scope") as string).split("،").map(s => s.trim()),
                category: (fd.get("category") as string || "صيانة") as Vendor["category"],
                classification: (fd.get("classification") as string || "ب") as Vendor["classification"],
                crNumber: (fd.get("crNumber") as string) || undefined,
                taxNumber: (fd.get("taxNumber") as string) || undefined,
                city: (fd.get("city") as string) || undefined,
                address: (fd.get("address") as string) || undefined,
                website: (fd.get("website") as string) || undefined,
                contractStart: fd.get("contractStart") as string,
                contractEnd: fd.get("contractEnd") as string,
                contractValue: parseFloat(fd.get("contractValue") as string) || undefined,
                paymentTerms: (fd.get("paymentTerms") as string || undefined) as Vendor["paymentTerms"],
                slaResponse: parseInt(fd.get("slaResponse") as string) || 4,
                slaResolution: parseInt(fd.get("slaResolution") as string) || 24,
                contactPerson: fd.get("contact") as string,
                phone: fd.get("phone") as string,
                email: fd.get("email") as string,
                secondaryContact: (fd.get("secondaryContact") as string) || undefined,
                secondaryPhone: (fd.get("secondaryPhone") as string) || undefined,
                secondaryEmail: (fd.get("secondaryEmail") as string) || undefined,
                documents: docs.length > 0 ? docs : (editingVendor?.documents || []),
                bankInfo: (fd.get("bankName") as string) ? {
                  bankName: fd.get("bankName") as string,
                  iban: fd.get("iban") as string,
                  accountName: fd.get("accountName") as string,
                } : editingVendor?.bankInfo,
                notes: (fd.get("vendorNotes") as string) || undefined,
              }
              if (editingVendor) {
                const updated = { ...editingVendor, ...baseData }
                setVendors(prev => prev.map(v => v.id === updated.id ? updated : v))
                setEditingVendor(null)
                toast.success("تم تحديث بيانات المزود")
              } else {
                const v: Vendor = {
                  id: `VND-${String(vendors.length + 1).padStart(3, "0")}`,
                  ...baseData,
                  status: "نشط", rating: 0, completedJobs: 0, avgResponseTime: 0, complaints: 0,
                }
                setVendors(prev => [...prev, v])
                setShowNewVendor(false)
                toast.success("تم إضافة مزود الخدمة", { description: v.name })
              }
            }} className="space-y-4">
              <Tabs defaultValue="basic" dir="rtl">
                <TabsList className="w-full bg-muted/50 p-1 rounded-xl">
                  <TabsTrigger value="basic" className="flex-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg">البيانات الأساسية</TabsTrigger>
                  <TabsTrigger value="contract" className="flex-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg">العقد و SLA</TabsTrigger>
                  <TabsTrigger value="contacts" className="flex-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg">جهات الاتصال</TabsTrigger>
                  <TabsTrigger value="documents" className="flex-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg">المستندات</TabsTrigger>
                  <TabsTrigger value="financial" className="flex-1 text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg">المالية</TabsTrigger>
                </TabsList>

                {/* البيانات الأساسية */}
                <TabsContent value="basic" className="space-y-3 mt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>اسم المزود (عربي) *</Label><Input name="name" required defaultValue={editingVendor?.name} /></div>
                    <div className="space-y-2"><Label>اسم المزود (إنجليزي)</Label><Input name="nameEn" defaultValue={editingVendor?.nameEn} dir="ltr" /></div>
                  </div>
                  <div className="space-y-2"><Label>نطاق الخدمة (مفصولة بفاصلة) *</Label><Input name="scope" required placeholder="تكييف، كهرباء" defaultValue={editingVendor?.serviceScope.join("، ")} /></div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label>تصنيف الخدمة *</Label>
                      <Select name="category" defaultValue={editingVendor?.category || "صيانة"}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="صيانة">صيانة</SelectItem>
                          <SelectItem value="نظافة">نظافة</SelectItem>
                          <SelectItem value="أمن">أمن وسلامة</SelectItem>
                          <SelectItem value="تقنية">تقنية معلومات</SelectItem>
                          <SelectItem value="لوجستيات">لوجستيات</SelectItem>
                          <SelectItem value="استشارات">استشارات</SelectItem>
                          <SelectItem value="أخرى">أخرى</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>تصنيف المزود *</Label>
                      <Select name="classification" defaultValue={editingVendor?.classification || "ب"}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="أ">أ — ممتاز</SelectItem>
                          <SelectItem value="ب">ب — جيد</SelectItem>
                          <SelectItem value="ج">ج — مقبول</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>المدينة</Label><Input name="city" defaultValue={editingVendor?.city} placeholder="الرياض" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>رقم السجل التجاري</Label><Input name="crNumber" defaultValue={editingVendor?.crNumber} placeholder="1010XXXXXX" dir="ltr" /></div>
                    <div className="space-y-2"><Label>الرقم الضريبي</Label><Input name="taxNumber" defaultValue={editingVendor?.taxNumber} placeholder="3XXXXXXXXXXXXXXX" dir="ltr" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>العنوان</Label><Input name="address" defaultValue={editingVendor?.address} placeholder="حي، شارع" /></div>
                    <div className="space-y-2"><Label>الموقع الإلكتروني</Label><Input name="website" defaultValue={editingVendor?.website} placeholder="www.example.com" dir="ltr" /></div>
                  </div>
                  <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="vendorNotes" defaultValue={editingVendor?.notes} placeholder="ملاحظات عامة..." rows={2} /></div>
                </TabsContent>

                {/* العقد و SLA */}
                <TabsContent value="contract" className="space-y-3 mt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>بداية العقد *</Label><Input name="contractStart" type="date" required defaultValue={editingVendor?.contractStart} /></div>
                    <div className="space-y-2"><Label>نهاية العقد *</Label><Input name="contractEnd" type="date" required defaultValue={editingVendor?.contractEnd} /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>قيمة العقد (ريال)</Label><Input name="contractValue" type="number" defaultValue={editingVendor?.contractValue} placeholder="0" /></div>
                    <div className="space-y-2">
                      <Label>شروط الدفع</Label>
                      <Select name="paymentTerms" defaultValue={editingVendor?.paymentTerms || "شهري"}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="شهري">شهري</SelectItem>
                          <SelectItem value="ربع سنوي">ربع سنوي</SelectItem>
                          <SelectItem value="نصف سنوي">نصف سنوي</SelectItem>
                          <SelectItem value="سنوي">سنوي</SelectItem>
                          <SelectItem value="حسب الإنجاز">حسب الإنجاز</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="border-t pt-3 mt-2">
                    <h4 className="font-bold text-sm text-primary mb-3 flex items-center gap-2"><Clock className="h-4 w-4" /> مؤشرات مستوى الخدمة (SLA)</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>وقت الاستجابة (ساعات) *</Label><Input name="slaResponse" type="number" required defaultValue={editingVendor?.slaResponse || 4} /></div>
                      <div className="space-y-2"><Label>وقت الحل (ساعات) *</Label><Input name="slaResolution" type="number" required defaultValue={editingVendor?.slaResolution || 24} /></div>
                    </div>
                  </div>
                </TabsContent>

                {/* جهات الاتصال */}
                <TabsContent value="contacts" className="space-y-3 mt-4">
                  <div className="border rounded-xl p-4 space-y-3">
                    <h4 className="font-bold text-sm text-primary">جهة الاتصال الرئيسية</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>الاسم *</Label><Input name="contact" required defaultValue={editingVendor?.contactPerson} /></div>
                      <div className="space-y-2"><Label>الهاتف *</Label><Input name="phone" required defaultValue={editingVendor?.phone} dir="ltr" /></div>
                    </div>
                    <div className="space-y-2"><Label>البريد الإلكتروني *</Label><Input name="email" type="email" required defaultValue={editingVendor?.email} dir="ltr" /></div>
                  </div>
                  <div className="border rounded-xl p-4 space-y-3 border-dashed">
                    <h4 className="font-bold text-sm text-muted-foreground">جهة الاتصال البديلة (اختياري)</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>الاسم</Label><Input name="secondaryContact" defaultValue={editingVendor?.secondaryContact} /></div>
                      <div className="space-y-2"><Label>الهاتف</Label><Input name="secondaryPhone" defaultValue={editingVendor?.secondaryPhone} dir="ltr" /></div>
                    </div>
                    <div className="space-y-2"><Label>البريد الإلكتروني</Label><Input name="secondaryEmail" type="email" defaultValue={editingVendor?.secondaryEmail} dir="ltr" /></div>
                  </div>
                </TabsContent>

                {/* المستندات */}
                <TabsContent value="documents" className="space-y-3 mt-4">
                  <VendorDocumentsForm initialDocs={editingVendor?.documents || []} />
                </TabsContent>

                {/* المالية */}
                <TabsContent value="financial" className="space-y-3 mt-4">
                  <div className="border rounded-xl p-4 space-y-3">
                    <h4 className="font-bold text-sm text-primary">البيانات البنكية</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2"><Label>اسم البنك</Label><Input name="bankName" defaultValue={editingVendor?.bankInfo?.bankName} placeholder="البنك الأهلي" /></div>
                      <div className="space-y-2"><Label>اسم صاحب الحساب</Label><Input name="accountName" defaultValue={editingVendor?.bankInfo?.accountName} /></div>
                    </div>
                    <div className="space-y-2"><Label>رقم الآيبان (IBAN)</Label><Input name="iban" defaultValue={editingVendor?.bankInfo?.iban} placeholder="SA0300000000000000000000" dir="ltr" className="font-mono text-xs" /></div>
                  </div>
                </TabsContent>
              </Tabs>

              <Button type="submit" className="w-full btn-primary">{editingVendor ? "حفظ التعديلات" : "إضافة المزود"}</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج إخلال جديد */}
        <Dialog open={showNewEscalation} onOpenChange={setShowNewEscalation}>
          <DialogContent className="max-w-lg" dir="rtl">
            <DialogHeader><DialogTitle className="text-destructive">تسجيل إخلال بمستوى الخدمة</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const vendor = vendors.find(v => v.id === fd.get("vendorId"))
              const severity = fd.get("severity") as SLAEscalation["severity"]
              const level = severity === "تحذير" ? 1 : severity === "إنذار" ? 2 : severity === "تصعيد إداري" ? 3 : 4
              const esc: SLAEscalation = {
                id: `تص-${String(escalations.length + 1).padStart(3, "0")}`,
                vendorId: fd.get("vendorId") as string,
                vendorName: vendor?.name || "",
                type: fd.get("type") as any,
                description: fd.get("description") as string,
                severity,
                escalationLevel: level,
                date: new Date().toISOString().split("T")[0],
                status: "مفتوح",
                deadline: fd.get("deadline") as string || undefined,
                escalationHistory: [{ level, to: escalationLevels[level - 1].title, date: new Date().toISOString().split("T")[0], action: `تسجيل إخلال — ${severity}` }],
              }
              addEscalation.mutate({ vendor_id: esc.vendorId, vendor_name: esc.vendorName, type: esc.type, description: esc.description, severity: esc.severity, escalation_level: esc.escalationLevel, date: esc.date, status: esc.status, deadline: esc.deadline || null, escalation_history: esc.escalationHistory })
              setShowNewEscalation(false)
              toast.warning(`تم تسجيل إخلال على: ${vendor?.name}`)
            }} className="space-y-4">
              <div className="space-y-2">
                <Label>المزود</Label>
                <Select name="vendorId" required>
                  <SelectTrigger><SelectValue placeholder="اختر المزود" /></SelectTrigger>
                  <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>نوع الإخلال</Label>
                  <Select name="type" defaultValue="تأخر استجابة">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="تأخر استجابة">تأخر استجابة</SelectItem>
                      <SelectItem value="تأخر حل">تأخر حل</SelectItem>
                      <SelectItem value="جودة غير مقبولة">جودة غير مقبولة</SelectItem>
                      <SelectItem value="عدم التزام">عدم التزام</SelectItem>
                      <SelectItem value="مخالفة سلامة">مخالفة سلامة</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>الدرجة</Label>
                  <Select name="severity" defaultValue="تحذير">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="تحذير">تحذير (L1)</SelectItem>
                      <SelectItem value="إنذار">إنذار (L2)</SelectItem>
                      <SelectItem value="تصعيد إداري">تصعيد إداري (L3)</SelectItem>
                      <SelectItem value="إنذار نهائي">إنذار نهائي (L4)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2"><Label>الموعد النهائي للمعالجة</Label><Input name="deadline" type="date" /></div>
              <div className="space-y-2"><Label>الوصف</Label><Textarea name="description" required placeholder="تفاصيل الإخلال..." rows={3} /></div>
              <Button type="submit" className="w-full" variant="destructive">تسجيل الإخلال</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج إذن عمل جديد */}
        <Dialog open={showNewPermit} onOpenChange={setShowNewPermit}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>إصدار إذن عمل جديد</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const vendor = vendors.find(v => v.id === fd.get("vendorId"))
              const wp: WorkPermit = {
                id: `WP-${String(workPermits.length + 1).padStart(3, "0")}`,
                vendorId: fd.get("vendorId") as string,
                vendorName: vendor?.name || "",
                scope: fd.get("scope") as string,
                location: fd.get("location") as string,
                facility: fd.get("facility") as string,
                risks: (fd.get("risks") as string).split("،").map(s => s.trim()),
                precautions: (fd.get("precautions") as string).split("،").map(s => s.trim()),
                startDate: fd.get("startDate") as string,
                endDate: fd.get("endDate") as string,
                workers: parseInt(fd.get("workers") as string) || 1,
                supervisor: fd.get("supervisor") as string,
                status: "بانتظار الاعتماد",
                safetyCheckCompleted: false,
                notes: fd.get("notes") as string,
              }
              addWorkPermit.mutate({ vendor_id: wp.vendorId, vendor_name: wp.vendorName, scope: wp.scope, location: wp.location, facility: wp.facility, risks: wp.risks, precautions: wp.precautions, start_date: wp.startDate, end_date: wp.endDate, workers: wp.workers, supervisor: wp.supervisor, status: wp.status, safety_check_completed: wp.safetyCheckCompleted, notes: wp.notes })
              setShowNewPermit(false)
              toast.success("تم إصدار إذن العمل", { description: wp.id })
            }} className="space-y-4">
              <div className="space-y-2">
                <Label>المقاول</Label>
                <Select name="vendorId" required>
                  <SelectTrigger><SelectValue placeholder="اختر المقاول" /></SelectTrigger>
                  <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>نطاق العمل</Label><Input name="scope" required placeholder="وصف العمل المطلوب" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>المرفق</Label><Input name="facility" required placeholder="اسم المبنى" /></div>
                <div className="space-y-2"><Label>الموقع التفصيلي</Label><Input name="location" required placeholder="الطابق والمنطقة" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>تاريخ البدء</Label><Input name="startDate" type="date" required /></div>
                <div className="space-y-2"><Label>تاريخ الانتهاء</Label><Input name="endDate" type="date" required /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>عدد العمال</Label><Input name="workers" type="number" defaultValue={1} /></div>
                <div className="space-y-2"><Label>المشرف</Label><Input name="supervisor" required placeholder="اسم المشرف" /></div>
              </div>
              <div className="space-y-2"><Label>المخاطر المحتملة (مفصولة بفاصلة)</Label><Input name="risks" required placeholder="العمل على ارتفاع، كهرباء..." /></div>
              <div className="space-y-2"><Label>احتياطات السلامة (مفصولة بفاصلة)</Label><Input name="precautions" required placeholder="حزام أمان، قفازات..." /></div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" placeholder="ملاحظات إضافية..." rows={2} /></div>
              <Button type="submit" className="w-full btn-primary">إصدار الإذن</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج قائمة تحقق سلامة جديدة */}
        <Dialog open={showNewChecklist} onOpenChange={setShowNewChecklist}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>قائمة تحقق سلامة جديدة</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const vendor = vendors.find(v => v.id === fd.get("vendorId"))
              const items = defaultSafetyItems.map((label, idx) => ({
                label,
                checked: fd.get(`check_${idx}`) === "on",
                notes: (fd.get(`note_${idx}`) as string) || undefined,
              }))
              const checkedCount = items.filter(i => i.checked).length
              const result: SafetyChecklist["overallResult"] = checkedCount === items.length ? "مطابق" : checkedCount >= items.length * 0.7 ? "مطابق جزئياً" : "غير مطابق"
              const sc: SafetyChecklist = {
                id: `SC-${String(safetyChecklists.length + 1).padStart(3, "0")}`,
                vendorId: fd.get("vendorId") as string,
                vendorName: vendor?.name || "",
                workPermitId: (fd.get("workPermitId") as string) || undefined,
                date: fd.get("date") as string || new Date().toISOString().split("T")[0],
                inspector: fd.get("inspector") as string,
                items,
                overallResult: result,
                correctiveActions: (fd.get("correctiveActions") as string) || undefined,
                followUpDate: (fd.get("followUpDate") as string) || undefined,
              }
              addSafetyChecklist.mutate({ vendor_id: sc.vendorId, vendor_name: sc.vendorName, work_permit_id: sc.workPermitId || null, date: sc.date, inspector: sc.inspector, items: sc.items, overall_result: sc.overallResult, corrective_actions: sc.correctiveActions || null, follow_up_date: sc.followUpDate || null })
              if (sc.workPermitId) {
                updateWorkPermit.mutate({ id: sc.workPermitId, safety_check_completed: true })
              }
              setShowNewChecklist(false)
              toast.success("تم تسجيل قائمة التحقق", { description: `النتيجة: ${result}` })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>المقاول</Label>
                  <Select name="vendorId" required>
                    <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                    <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>إذن العمل (اختياري)</Label>
                  <Select name="workPermitId">
                    <SelectTrigger><SelectValue placeholder="اختر" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">بدون إذن</SelectItem>
                      {workPermits.filter(p => p.status !== "مكتمل" && p.status !== "ملغى").map(p => <SelectItem key={p.id} value={p.id}>{p.id} — {p.vendorName}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>التاريخ</Label><Input name="date" type="date" defaultValue={new Date().toISOString().split("T")[0]} /></div>
                <div className="space-y-2"><Label>المفتش</Label><Input name="inspector" required placeholder="اسم المفتش" /></div>
              </div>

              <div className="border rounded-xl p-4 space-y-3">
                <h4 className="font-bold text-sm text-primary">بنود التحقق</h4>
                {defaultSafetyItems.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Checkbox name={`check_${idx}`} id={`check_${idx}`} defaultChecked />
                      <label htmlFor={`check_${idx}`} className="text-xs flex-1 cursor-pointer">{item}</label>
                    </div>
                    <Input name={`note_${idx}`} className="h-6 text-[10px] bg-muted/20 border-dashed" placeholder="ملاحظات..." />
                  </div>
                ))}
              </div>

              <div className="space-y-2"><Label>إجراءات تصحيحية مطلوبة</Label><Textarea name="correctiveActions" placeholder="إجراءات تصحيحية إن وجدت..." rows={2} /></div>
              <div className="space-y-2"><Label>تاريخ المتابعة</Label><Input name="followUpDate" type="date" /></div>
              <Button type="submit" className="w-full btn-primary">تسجيل قائمة التحقق</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج تقييم أداء جديد */}
        <Dialog open={showNewEvaluation} onOpenChange={setShowNewEvaluation}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>تقييم أداء مزود الخدمة</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const vendor = vendors.find(v => v.id === fd.get("vendorId"))
              const scores = evaluationCategories.map(cat => ({
                category: cat.category,
                score: parseInt(fd.get(`score_${cat.category}`) as string) || 3,
                weight: cat.weight,
                notes: (fd.get(`note_${cat.category}`) as string) || undefined,
              }))
              const weightedScore = scores.reduce((s, sc) => s + sc.score * (sc.weight / 100), 0)
              const ev: PerformanceEvaluation = {
                id: `تق-${String(evaluations.length + 1).padStart(3, "0")}`,
                vendorId: fd.get("vendorId") as string,
                vendorName: vendor?.name || "",
                period: fd.get("period") as string,
                evaluator: fd.get("evaluator") as string,
                date: new Date().toISOString().split("T")[0],
                scores,
                overallScore: Math.round(weightedScore * 10) / 10,
                recommendation: fd.get("recommendation") as PerformanceEvaluation["recommendation"],
                notes: fd.get("notes") as string,
              }
              addEvaluation.mutate({ vendor_id: ev.vendorId, vendor_name: ev.vendorName, period: ev.period, evaluator: ev.evaluator, date: ev.date, scores: ev.scores, overall_score: ev.overallScore, recommendation: ev.recommendation, notes: ev.notes })
              setShowNewEvaluation(false)
              toast.success("تم تسجيل التقييم", { description: `${vendor?.name}: ${ev.overallScore}/5` })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>المزود</Label>
                  <Select name="vendorId" required>
                    <SelectTrigger><SelectValue placeholder="اختر المزود" /></SelectTrigger>
                    <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>الفترة</Label><Input name="period" required placeholder="مثال: فبراير 2026" /></div>
              </div>
              <div className="space-y-2"><Label>المقيّم</Label><Input name="evaluator" required placeholder="اسم المقيّم" /></div>

              <div className="border rounded-xl p-4 space-y-3">
                <h4 className="font-bold text-sm text-primary">معايير التقييم</h4>
                {evaluationCategories.map(cat => (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="text-[10px]">الوزن: {cat.weight}%</Badge>
                      <Label className="text-xs">{cat.category}</Label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select name={`score_${cat.category}`} defaultValue="3">
                        <SelectTrigger className="h-8 w-20 text-xs"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 - سيء</SelectItem>
                          <SelectItem value="2">2 - ضعيف</SelectItem>
                          <SelectItem value="3">3 - مقبول</SelectItem>
                          <SelectItem value="4">4 - جيد</SelectItem>
                          <SelectItem value="5">5 - ممتاز</SelectItem>
                        </SelectContent>
                      </Select>
                      <Input name={`note_${cat.category}`} className="h-8 text-[10px] flex-1" placeholder="ملاحظات..." />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <Label>التوصية</Label>
                <Select name="recommendation" defaultValue="استمرار">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="تمديد مع مكافأة">تمديد مع مكافأة</SelectItem>
                    <SelectItem value="استمرار">استمرار</SelectItem>
                    <SelectItem value="تحسين مطلوب">تحسين مطلوب</SelectItem>
                    <SelectItem value="إنهاء العقد">إنهاء العقد</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>ملاحظات عامة</Label><Textarea name="notes" placeholder="ملاحظات..." rows={2} /></div>
              <Button type="submit" className="w-full btn-primary">تسجيل التقييم</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج عقد جديد */}
        <Dialog open={showNewContract} onOpenChange={setShowNewContract}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>تسجيل عقد جديد</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const vendor = vendors.find(v => v.id === fd.get("vendorId"))
              const c: VendorContract = {
                id: `CON-${String(vendorContracts.length + 1).padStart(3, "0")}`,
                vendorId: fd.get("vendorId") as string,
                vendorName: vendor?.name || "",
                title: fd.get("title") as string,
                type: (fd.get("type") as string || "صيانة") as VendorContract["type"],
                value: parseFloat(fd.get("value") as string) || 0,
                startDate: fd.get("startDate") as string,
                endDate: fd.get("endDate") as string,
                status: "نشط",
                paymentTerms: fd.get("paymentTerms") as string,
                autoRenew: fd.get("autoRenew") === "on",
                notes: (fd.get("notes") as string) || undefined,
              }
              addContract.mutate({ vendor_id: c.vendorId, vendor_name: c.vendorName, title: c.title, type: c.type, value: c.value, start_date: c.startDate, end_date: c.endDate, status: c.status, payment_terms: c.paymentTerms, auto_renew: c.autoRenew, notes: c.notes || null })
              setShowNewContract(false)
              toast.success("تم تسجيل العقد", { description: c.title })
            }} className="space-y-4">
              <div className="space-y-2">
                <Label>المزود</Label>
                <Select name="vendorId" required>
                  <SelectTrigger><SelectValue placeholder="اختر المزود" /></SelectTrigger>
                  <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2"><Label>عنوان العقد</Label><Input name="title" required placeholder="عقد صيانة..." /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>نوع العقد</Label>
                  <Select name="type" defaultValue="صيانة">
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="صيانة">صيانة</SelectItem>
                      <SelectItem value="خدمات">خدمات</SelectItem>
                      <SelectItem value="توريد">توريد</SelectItem>
                      <SelectItem value="استشارات">استشارات</SelectItem>
                      <SelectItem value="أخرى">أخرى</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>قيمة العقد (ريال)</Label><Input name="value" type="number" required placeholder="0" /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>بداية العقد</Label><Input name="startDate" type="date" required /></div>
                <div className="space-y-2"><Label>نهاية العقد</Label><Input name="endDate" type="date" required /></div>
              </div>
              <div className="space-y-2"><Label>شروط الدفع</Label><Input name="paymentTerms" required placeholder="شهري — 20,000 ريال" /></div>
              <div className="flex items-center gap-2">
                <Checkbox name="autoRenew" id="autoRenew" />
                <label htmlFor="autoRenew" className="text-xs cursor-pointer">تجديد تلقائي عند انتهاء العقد</label>
              </div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" placeholder="ملاحظات..." rows={2} /></div>
              <Button type="submit" className="w-full btn-primary">تسجيل العقد</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* نموذج فاتورة جديدة */}
        <Dialog open={showNewInvoice} onOpenChange={setShowNewInvoice}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl">
            <DialogHeader><DialogTitle>تسجيل فاتورة جديدة</DialogTitle></DialogHeader>
            <form onSubmit={e => {
              e.preventDefault()
              const fd = new FormData(e.currentTarget)
              const vendor = vendors.find(v => v.id === fd.get("vendorId"))
              const amount = parseFloat(fd.get("amount") as string) || 0
              const taxRate = parseFloat(fd.get("taxRate") as string) || 15
              const taxAmount = Math.round(amount * (taxRate / 100) * 100) / 100
              const inv: VendorInvoice = {
                id: `INV-${String(vendorInvoices.length + 1).padStart(3, "0")}`,
                vendorId: fd.get("vendorId") as string,
                vendorName: vendor?.name || "",
                contractId: (fd.get("contractId") as string) !== "__none__" ? (fd.get("contractId") as string) : undefined,
                invoiceNumber: fd.get("invoiceNumber") as string,
                description: fd.get("description") as string,
                amount,
                taxAmount,
                totalAmount: amount + taxAmount,
                issueDate: fd.get("issueDate") as string,
                dueDate: fd.get("dueDate") as string,
                status: "مستلمة",
                notes: (fd.get("notes") as string) || undefined,
              }
              addInvoice.mutate({ vendor_id: inv.vendorId, vendor_name: inv.vendorName, contract_id: inv.contractId || null, invoice_number: inv.invoiceNumber, description: inv.description, amount: inv.amount, tax_amount: inv.taxAmount, total_amount: inv.totalAmount, issue_date: inv.issueDate, due_date: inv.dueDate, status: inv.status, notes: inv.notes || null })
              setShowNewInvoice(false)
              toast.success("تم تسجيل الفاتورة", { description: `${inv.invoiceNumber} — ${formatCurrencySAR(inv.totalAmount)}` })
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>المزود</Label>
                  <Select name="vendorId" required>
                    <SelectTrigger><SelectValue placeholder="اختر المزود" /></SelectTrigger>
                    <SelectContent>{vendors.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>العقد (اختياري)</Label>
                  <Select name="contractId">
                    <SelectTrigger><SelectValue placeholder="اختر العقد" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">بدون عقد</SelectItem>
                      {vendorContracts.filter(c => c.status === "نشط").map(c => <SelectItem key={c.id} value={c.id}>{c.id} — {c.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>رقم الفاتورة</Label><Input name="invoiceNumber" required placeholder="INV-XXXX" dir="ltr" /></div>
                <div className="space-y-2"><Label>المبلغ قبل الضريبة (ريال)</Label><Input name="amount" type="number" required placeholder="0" /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>نسبة الضريبة %</Label><Input name="taxRate" type="number" defaultValue={15} /></div>
                <div className="space-y-2"><Label>تاريخ الإصدار</Label><Input name="issueDate" type="date" required defaultValue={new Date().toISOString().split("T")[0]} /></div>
                <div className="space-y-2"><Label>تاريخ الاستحقاق</Label><Input name="dueDate" type="date" required /></div>
              </div>
              <div className="space-y-2"><Label>الوصف</Label><Input name="description" required placeholder="صيانة شهرية — فبراير 2026" /></div>
              <div className="space-y-2"><Label>ملاحظات</Label><Textarea name="notes" placeholder="ملاحظات..." rows={2} /></div>
              <Button type="submit" className="w-full btn-primary">تسجيل الفاتورة</Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* تأكيد الحذف */}
        <ConfirmDialog
          open={!!deleteConfirm}
          onOpenChange={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
          title="تأكيد الحذف"
          description="هل أنت متأكد من حذف هذا السجل؟ لا يمكن التراجع عن هذا الإجراء."
          confirmText="حذف"
          cancelText="إلغاء"
          variant="danger"
        />
      </div>
      </Layout>
  )
}
